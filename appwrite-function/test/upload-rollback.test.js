import test from 'node:test';
import assert from 'node:assert/strict';
import { createTrackedFile, createUploadTracker } from '../src/upload-rollback.js';

const bucketId = 'mock-bucket';

test('missing cleanupJobStore prevents any direct rollback delete', async () => {
  const calls = [];
  const tracker = createUploadTracker();
  tracker.trackAttempt('untracked-durable-delete');
  await assert.rejects(() => tracker.cleanup({
    async deleteFile(args) { calls.push(args); },
  }, bucketId), /durable cleanup job/);
  assert.deepEqual(calls, []);
});

function makeDurableTracker() {
  let tracker;
  const statuses = new Map();
  const state = { jobId: 'upload-job', status: 'pending', targets: [] };
  const jobStore = {
    async loadJob() {
      for (const fileId of tracker.attemptedFileIds()) {
        if (!statuses.has(fileId)) statuses.set(fileId, 'pending');
      }
      state.targets = [...statuses].map(([id, status]) => ({ id, role: 'evidence', status }));
      return state;
    },
    async record(_jobId, status, details = {}) {
      state.status = status;
      for (const result of details.results || []) {
        if (statuses.has(result.fileId)) statuses.set(result.fileId, result.status);
      }
    },
  };
  tracker = createUploadTracker({
    jobStore,
    jobId: state.jobId,
    ownershipVerifier: async () => ({ owned: true }),
    absenceVerifier: async () => false,
  });
  return tracker;
}

function notFound() {
  return Object.assign(new Error('File not found'), { code: 404, type: 'storage_file_not_found' });
}

test('createFile failure before creation is classified as not-created', async () => {
  const calls = [];
  const tracker = makeDurableTracker();
  const storage = {
    async createFile() { throw new Error('connection failed before create'); },
    async deleteFile(args) { calls.push(args); throw notFound(); },
  };

  await assert.rejects(() => createTrackedFile({ storage, bucketId, fileId: 'file-before-failure', file: {}, tracker }));
  const cleanup = await tracker.cleanup(storage, bucketId);

  assert.deepEqual(calls.map((call) => call.fileId), ['file-before-failure']);
  assert.equal(cleanup.outcomes[0].status, 'not-created');
  assert.equal(cleanup.cleanupPending, 0);
});

test('a file created before the response is lost is identified and cleaned', async () => {
  const files = new Set();
  const tracker = makeDurableTracker();
  const storage = {
    async createFile({ fileId }) { files.add(fileId); throw new Error('connection reset after create'); },
    async deleteFile({ fileId }) { files.delete(fileId); },
  };

  await assert.rejects(() => createTrackedFile({ storage, bucketId, fileId: 'lost-response', file: {}, tracker }));
  const cleanup = await tracker.cleanup(storage, bucketId);

  assert.deepEqual([...files], []);
  assert.equal(cleanup.outcomes[0].status, 'created-response-lost');
  assert.equal(cleanup.cleanupPending, 0);
});

test('rollback success after a lost response does not report pending cleanup', async () => {
  const deleted = [];
  const tracker = makeDurableTracker();
  const storage = {
    async createFile() { throw new Error('lost response'); },
    async deleteFile({ fileId }) { deleted.push(fileId); },
  };

  await assert.rejects(() => createTrackedFile({ storage, bucketId, fileId: 'rollback-ok', file: {}, tracker }));
  const cleanup = await tracker.cleanup(storage, bucketId);

  assert.deepEqual(deleted, ['rollback-ok']);
  assert.equal(cleanup.cleanupPending, 0);
});

test('rollback failure is exposed as cleanupPending', async () => {
  const tracker = makeDurableTracker();
  const storage = {
    async createFile({ fileId }) { throw Object.assign(new Error(`lost response for ${fileId}`), { code: 500 }); },
    async deleteFile() { throw Object.assign(new Error('delete unavailable'), { code: 503 }); },
  };

  await assert.rejects(() => createTrackedFile({ storage, bucketId, fileId: 'rollback-failed', file: {}, tracker }));
  const cleanup = await tracker.cleanup(storage, bucketId);

  assert.equal(cleanup.outcomes[0].status, 'cleanup-failed');
  assert.deepEqual(cleanup.pendingFileIds, ['rollback-failed']);
  assert.equal(cleanup.cleanupPending, 1);
});

test('SDK 404 means the file needs no cleanup', async () => {
  const tracker = makeDurableTracker();
  const storage = {
    async deleteFile() { throw notFound(); },
  };

  tracker.trackAttempt('missing-file');
  const cleanup = await tracker.cleanup(storage, bucketId);

  assert.equal(cleanup.outcomes[0].status, 'not-created');
  assert.equal(cleanup.cleanupPending, 0);
});

test('a 409 existing-file failure never deletes the colliding outside file', async () => {
  const deleteCalls = [];
  const tracker = makeDurableTracker();
  const storage = {
    async createFile() { throw Object.assign(new Error('File already exists'), { code: 409 }); },
    async deleteFile({ fileId }) { deleteCalls.push(fileId); },
  };

  await assert.rejects(() => createTrackedFile({ storage, bucketId, fileId: 'outside-file', file: {}, tracker }));
  const cleanup = await tracker.cleanup(storage, bucketId);

  assert.deepEqual(deleteCalls, []);
  assert.equal(cleanup.outcomes[0].status, 'not-created');
  assert.equal(cleanup.cleanupPending, 0);
});

test('a second file failure rolls back the first successful file and the second attempt', async () => {
  const files = new Set();
  const deleteCalls = [];
  const tracker = makeDurableTracker();
  const storage = {
    async createFile({ fileId }) {
      if (fileId === 'second') {
        files.add(fileId);
        throw new Error('lost response on second file');
      }
      files.add(fileId);
      return { $id: fileId };
    },
    async deleteFile({ fileId }) {
      deleteCalls.push(fileId);
      if (!files.delete(fileId)) throw notFound();
    },
  };

  await createTrackedFile({ storage, bucketId, fileId: 'first', file: {}, tracker });
  await assert.rejects(() => createTrackedFile({ storage, bucketId, fileId: 'second', file: {}, tracker }));
  const cleanup = await tracker.cleanup(storage, bucketId);

  assert.deepEqual(deleteCalls, ['first', 'second']);
  assert.deepEqual([...files], []);
  assert.deepEqual(cleanup.outcomes.map((item) => item.status), ['deleted', 'created-response-lost']);
  assert.equal(cleanup.cleanupPending, 0);
});

test('cleanup only addresses IDs owned by the current upload operation', async () => {
  const deleteCalls = [];
  const tracker = makeDurableTracker();
  const storage = {
    async deleteFile({ fileId }) { deleteCalls.push(fileId); },
  };

  tracker.trackAttempt('current-operation-file');
  const cleanup = await tracker.cleanup(storage, bucketId);

  assert.deepEqual(deleteCalls, ['current-operation-file']);
  assert.equal(deleteCalls.includes('old-report-file'), false);
  assert.equal(cleanup.cleanupPending, 0);
});

test('a failed create cannot add an incomplete file reference to the manifest', async () => {
  const manifestFiles = [];
  const tracker = makeDurableTracker();
  const storage = {
    async createFile() { throw new Error('create failed'); },
    async deleteFile() { throw notFound(); },
  };

  try {
    await createTrackedFile({ storage, bucketId, fileId: 'not-in-manifest', file: {}, tracker });
    manifestFiles.push({ id: 'not-in-manifest' });
  } catch {
    // Production adds the manifest entry only after createTrackedFile resolves.
  }

  assert.deepEqual(manifestFiles, []);
});
