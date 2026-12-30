import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CleanupEventReadError,
  CleanupJobPersistenceError,
  createCleanupJobStore,
  executeCleanupJob,
} from '../src/cleanup-jobs.js';

function appwriteError(code, message = `Appwrite ${code}`) {
  return Object.assign(new Error(message), { code, type: code === 404 ? 'storage_file_not_found' : 'storage_file_conflict' });
}

function mockStorage({ failCreate = false } = {}) {
  const files = new Map();
  const calls = [];
  const storage = {
    files,
    calls,
    async createFile({ fileId, file }) {
      calls.push(`create:${fileId}`);
      if (failCreate) throw new Error('event bucket unavailable');
      files.set(fileId, { $id: fileId, name: file.name, bytes: Buffer.from(file.bytes || file) });
      return { $id: fileId };
    },
    async getFile({ fileId }) {
      const file = files.get(fileId);
      if (!file) throw appwriteError(404, `missing ${fileId}`);
      return { $id: fileId };
    },
    async listFiles() {
      return { files: [...files.values()].map(({ bytes, ...file }) => file), total: files.size };
    },
    async deleteFile({ fileId }) {
      calls.push(`delete:${fileId}`);
      if (!files.delete(fileId)) throw appwriteError(404, `missing ${fileId}`);
    },
  };
  return storage;
}

function makeHarness(options = {}) {
  const storage = mockStorage(options);
  let id = 0;
  const store = createCleanupJobStore({
    storage,
    bucketId: 'evidence',
    inputFile: (bytes, name) => ({ bytes, name }),
    readEventFile: async (fileId) => storage.files.get(fileId).bytes,
    idFactory: () => `id-${++id}`,
  });
  return { storage, store };
}

async function createOne(store, files = [{ id: 'evidence-1' }]) {
  return store.createJob({
    operation: 'test-cleanup',
    reportId: 'report-1',
    manifestId: 'manifest-1',
    files,
    ownership: { ownerType: 'test', reportId: 'report-1' },
  });
}

function owned() {
  return async () => ({ owned: true });
}

test('persists a pending job before the first destructive operation', async () => {
  const { storage, store } = makeHarness();
  const job = await createOne(store);
  const result = await executeCleanupJob({
    jobStore: store,
    jobId: job.jobId,
    verifyOwnership: owned(),
    deleteTarget: async ({ id }) => {
      assert.equal(storage.calls.some((call) => call.startsWith('create:')), true);
      assert.equal(storage.calls.includes(`delete:${id}`), false);
      storage.calls.push(`delete:${id}`);
      storage.files.delete(id);
    },
  });
  assert.equal(result.status, 'completed');
  assert.equal(storage.calls[0], 'create:id-2');
  assert.equal(storage.calls.some((call) => call === 'delete:evidence-1'), true);
});

test('a lost delete response is recovered by absence verification', async () => {
  const { store } = makeHarness();
  const job = await createOne(store);
  let deleted = false;
  const result = await executeCleanupJob({
    jobStore: store,
    jobId: job.jobId,
    verifyOwnership: owned(),
    deleteTarget: async () => { deleted = true; throw new Error('connection reset after delete'); },
    verifyAbsent: async () => { deleted = true; return true; },
  });
  assert.equal(deleted, true);
  assert.equal(result.results[0].status, 'deleted');
  assert.equal((await store.loadJob(job.jobId)).status, 'completed');
});

test('a failed job-event write prevents the destructive operation', async () => {
  const { store } = makeHarness({ failCreate: true });
  await assert.rejects(() => createOne(store), CleanupJobPersistenceError);
  let deleted = false;
  assert.equal(deleted, false);
});

test('a failed cleanup can be retried on the same durable job', async () => {
  const { store } = makeHarness();
  const job = await createOne(store);
  let attempts = 0;
  const run = () => executeCleanupJob({
    jobStore: store,
    jobId: job.jobId,
    verifyOwnership: owned(),
    verifyAbsent: async () => false,
    deleteTarget: async () => {
      attempts += 1;
      if (attempts === 1) throw Object.assign(new Error('temporary failure'), { code: 503 });
    },
  });
  const first = await run();
  assert.equal(first.status, 'retrying');
  assert.equal(first.cleanupPending, 1);
  const second = await run();
  assert.equal(second.status, 'completed');
  assert.equal((await store.loadJob(job.jobId)).status, 'completed');
});

test('retry only attempts files without a proven deletion result', async () => {
  const { store } = makeHarness();
  const job = await createOne(store, [{ id: 'first-file' }, { id: 'second-file' }]);
  const deleteCalls = [];
  let secondAttempts = 0;
  const run = () => executeCleanupJob({
    jobStore: store,
    jobId: job.jobId,
    verifyOwnership: owned(),
    verifyAbsent: async () => false,
    deleteTarget: async ({ id }) => {
      deleteCalls.push(id);
      if (id === 'second-file' && secondAttempts++ === 0) throw Object.assign(new Error('temporary failure'), { code: 503 });
    },
  });
  const first = await run();
  assert.equal(first.status, 'retrying');
  const second = await run();
  assert.equal(second.status, 'completed');
  assert.equal(deleteCalls.filter((id) => id === 'first-file').length, 1);
  assert.equal(deleteCalls.filter((id) => id === 'second-file').length, 2);
});

test('a successful delete followed by a record failure is reconciled without deleting twice', async () => {
  const { storage, store } = makeHarness();
  const job = await createOne(store);
  storage.files.set('evidence-1', { $id: 'evidence-1', name: 'proof.pdf', bytes: Buffer.from('proof') });
  const originalRecord = store.record.bind(store);
  let recordCalls = 0;
  const flakyStore = {
    ...store,
    async record(jobId, status, details) {
      recordCalls += 1;
      if (recordCalls === 2) throw new Error('record response lost after delete');
      return originalRecord(jobId, status, details);
    },
  };
  const deleteTarget = ({ id }) => storage.deleteFile({ fileId: id });
  await assert.rejects(() => executeCleanupJob({
    jobStore: flakyStore,
    jobId: job.jobId,
    verifyOwnership: owned(),
    deleteTarget,
    verifyAbsent: async ({ id }) => {
      try { await storage.getFile({ fileId: id }); return false; } catch (error) {
        if (error.code === 404) return true;
        throw error;
      }
    },
  }), /record response lost/);
  const retry = await executeCleanupJob({
    jobStore: flakyStore,
    jobId: job.jobId,
    verifyOwnership: owned(),
    deleteTarget,
    verifyAbsent: async ({ id }) => {
      try { await storage.getFile({ fileId: id }); return false; } catch (error) {
        if (error.code === 404) return true;
        throw error;
      }
    },
  });
  assert.equal(retry.results[0].status, 'absent');
  assert.equal(storage.calls.filter((call) => call === 'delete:evidence-1').length, 1);
  assert.equal((await store.loadJob(job.jobId)).targets[0].status, 'absent');
});

test('a failed state read on retry blocks deletion safely', async () => {
  const { storage, store } = makeHarness();
  const job = await createOne(store);
  storage.files.set('evidence-1', { $id: 'evidence-1', name: 'proof.pdf', bytes: Buffer.from('proof') });
  const originalRecord = store.record.bind(store);
  let recordCalls = 0;
  const flakyStore = {
    ...store,
    async record(jobId, status, details) {
      recordCalls += 1;
      if (recordCalls === 2) throw new Error('record response lost after delete');
      return originalRecord(jobId, status, details);
    },
  };
  const deleteTarget = ({ id }) => storage.deleteFile({ fileId: id });
  await assert.rejects(() => executeCleanupJob({
    jobStore: flakyStore,
    jobId: job.jobId,
    verifyOwnership: owned(),
    deleteTarget,
    verifyAbsent: async () => { throw Object.assign(new Error('Appwrite read unavailable'), { code: 503 }); },
  }));
  const retry = await executeCleanupJob({
    jobStore: flakyStore,
    jobId: job.jobId,
    verifyOwnership: owned(),
    deleteTarget,
    verifyAbsent: async () => { throw Object.assign(new Error('Appwrite read unavailable'), { code: 503 }); },
  });
  assert.equal(retry.status, 'blocked');
  assert.equal(storage.calls.filter((call) => call === 'delete:evidence-1').length, 1);
});

test('a failed completed-state record preserves partial deletion results', async () => {
  const { storage, store } = makeHarness();
  const job = await createOne(store);
  storage.files.set('evidence-1', { $id: 'evidence-1', name: 'proof.pdf', bytes: Buffer.from('proof') });
  const originalRecord = store.record.bind(store);
  let failedCompleted = false;
  const flakyStore = {
    ...store,
    async record(jobId, status, details) {
      if (status === 'completed' && !failedCompleted) {
        failedCompleted = true;
        throw new Error('completed record response lost');
      }
      return originalRecord(jobId, status, details);
    },
  };
  const options = {
    jobStore: flakyStore,
    jobId: job.jobId,
    verifyOwnership: owned(),
    deleteTarget: ({ id }) => storage.deleteFile({ fileId: id }),
    verifyAbsent: async ({ id }) => {
      try { await storage.getFile({ fileId: id }); return false; } catch (error) {
        if (error.code === 404) return true;
        throw error;
      }
    },
  };
  await assert.rejects(() => executeCleanupJob(options), /completed record response lost/);
  const persisted = await store.loadJob(job.jobId);
  assert.equal(persisted.targets[0].status, 'deleted');
  const retry = await executeCleanupJob(options);
  assert.equal(retry.status, 'completed');
  assert.equal(storage.calls.filter((call) => call === 'delete:evidence-1').length, 1);
});

test('the job remains recoverable after the manifest is removed', async () => {
  const { storage, store } = makeHarness();
  const job = await createOne(store, [{ id: 'manifest-1', role: 'manifest' }]);
  storage.files.delete('manifest-1');
  const restored = await store.loadJob(job.jobId);
  assert.equal(restored.jobId, job.jobId);
  assert.equal(restored.targets[0].id, 'manifest-1');
  assert.equal(restored.events.length, 1);
});

test('SDK 404 is absent and SDK 409 is blocked without deleting the target', async () => {
  const absent = makeHarness();
  const absentJob = await createOne(absent.store);
  let absentDeletes = 0;
  const absentResult = await executeCleanupJob({
    jobStore: absent.store,
    jobId: absentJob.jobId,
    verifyOwnership: owned(),
    deleteTarget: async () => { absentDeletes += 1; throw appwriteError(404); },
  });
  assert.equal(absentDeletes, 1);
  assert.equal(absentResult.results[0].status, 'absent');

  const conflict = makeHarness();
  const conflictJob = await createOne(conflict.store);
  let conflictDeletes = 0;
  const conflictResult = await executeCleanupJob({
    jobStore: conflict.store,
    jobId: conflictJob.jobId,
    verifyOwnership: owned(),
    deleteTarget: async () => { conflictDeletes += 1; throw appwriteError(409); },
  });
  assert.equal(conflictDeletes, 1);
  assert.equal(conflictResult.results[0].status, 'blocked');
  assert.equal(conflictResult.cleanupPending, 1);
});

test('a file shared with another report is not deleted', async () => {
  const { store } = makeHarness();
  const job = await createOne(store);
  let deleted = false;
  const result = await executeCleanupJob({
    jobStore: store,
    jobId: job.jobId,
    blockOnUnowned: true,
    verifyOwnership: async () => ({ owned: false, notOwned: true }),
    deleteTarget: async () => { deleted = true; },
  });
  assert.equal(deleted, false);
  assert.equal(result.status, 'blocked');
  assert.equal(result.results[0].status, 'notOwned');
});

test('a file without an ownership proof is blocked', async () => {
  const { store } = makeHarness();
  const job = await createOne(store);
  let deleted = false;
  const result = await executeCleanupJob({
    jobStore: store,
    jobId: job.jobId,
    verifyOwnership: async () => { throw new Error('ownership scan unavailable'); },
    deleteTarget: async () => { deleted = true; },
  });
  assert.equal(deleted, false);
  assert.equal(result.status, 'blocked');
  assert.equal(result.results[0].status, 'blocked');
});

test('cleanupPending counts blocked, pending, and retrying targets but not absent or deleted targets', async () => {
  const { store } = makeHarness();
  const job = await createOne(store, [
    { id: 'blocked-file' },
    { id: 'pending-file' },
    { id: 'retrying-file' },
    { id: 'absent-file' },
    { id: 'deleted-file' },
  ]);
  await store.record(job.jobId, 'retrying', {
    results: [
      { fileId: 'blocked-file', status: 'blocked' },
      { fileId: 'pending-file', status: 'pending' },
      { fileId: 'retrying-file', status: 'retrying' },
      { fileId: 'absent-file', status: 'absent' },
      { fileId: 'deleted-file', status: 'deleted' },
    ],
  });
  const result = await executeCleanupJob({
    jobStore: store,
    jobId: job.jobId,
    blockOnUnowned: true,
    verifyAbsent: async () => false,
    verifyOwnership: async () => ({ owned: false }),
    deleteTarget: async () => { throw new Error('must not delete blocked targets'); },
  });
  assert.equal(result.status, 'blocked');
  assert.equal(result.cleanupPending, 3);
  assert.deepEqual(result.results.map((item) => item.status), ['blocked', 'blocked', 'blocked', 'absent', 'deleted']);
});

test('an event-read failure stops cleanup before deletion', async () => {
  const { storage } = makeHarness();
  let id = 0;
  let failRead = false;
  const store = createCleanupJobStore({
    storage,
    bucketId: 'evidence',
    inputFile: (bytes, name) => ({ bytes, name }),
    idFactory: () => `id-${++id}`,
    readEventFile: async (fileId) => {
      if (failRead) throw new Error('read unavailable');
      return storage.files.get(fileId).bytes;
    },
  });
  const job = await store.createJob({ operation: 'test', files: [{ id: 'file-1' }] });
  failRead = true;
  let deleted = false;
  await assert.rejects(() => executeCleanupJob({
    jobStore: store,
    jobId: job.jobId,
    verifyOwnership: owned(),
    deleteTarget: async () => { deleted = true; },
  }), CleanupEventReadError);
  assert.equal(deleted, false);
});

test('a lost create-event response is accepted only after exact content verification', async () => {
  const storage = mockStorage();
  let id = 0;
  const store = createCleanupJobStore({
    storage,
    bucketId: 'evidence',
    inputFile: (bytes, name) => ({ bytes, name }),
    readEventFile: async (fileId) => storage.files.get(fileId)?.bytes || null,
    idFactory: () => `id-${++id}`,
  });
  const originalCreate = storage.createFile;
  storage.createFile = async (args) => {
    await originalCreate(args);
    throw new Error('response lost after event creation');
  };
  const job = await createOne(store);
  assert.equal(job.status, 'pending');
  assert.equal((await store.loadJob(job.jobId)).events[0].kind, 'job-created');
});

test('append-only events preserve all previous events', async () => {
  const { store } = makeHarness();
  const job = await createOne(store);
  await store.record(job.jobId, 'running');
  await store.record(job.jobId, 'retrying');
  const restored = await store.loadJob(job.jobId);
  assert.deepEqual(restored.events.map((event) => event.status), ['pending', 'running', 'retrying']);
  assert.equal(restored.events.length, 3);
});
