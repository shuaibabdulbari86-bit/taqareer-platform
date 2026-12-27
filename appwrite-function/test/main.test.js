import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';

const ADMIN_TOKEN = 'admin-token-for-local-tests-1234567890';
const active = {
  files: new Map(),
  calls: [],
  failEventCreate: false,
  failEventStatus: '',
  failEventAfterDelete: false,
  deletedFileIds: new Set(),
  failEvidenceId: '',
  failEvidenceAfterCreate: false,
  failCreateFileId: '',
  manifestScanCount: 0,
  injectSharedAfterManifestScan: 0,
  injectedManifest: null,
};
globalThis.__taqareerMainMockState = active;

function manifestIdFor(token) {
  return crypto.createHash('sha256').update(`reports-evidence:${token}`).digest('hex').slice(0, 32);
}

function hashSecret(secret) {
  return crypto.createHash('sha256').update(String(secret)).digest('hex');
}

function fileBytes(file) {
  return Buffer.isBuffer(file?.bytes) ? file.bytes : Buffer.from(file?.bytes || '');
}

function resetState() {
  active.files.clear();
  active.calls.length = 0;
  active.failEventCreate = false;
  active.failEventStatus = '';
  active.failEventAfterDelete = false;
  active.deletedFileIds.clear();
  active.failEvidenceId = '';
  active.failEvidenceAfterCreate = false;
  active.failCreateFileId = '';
  active.manifestScanCount = 0;
  active.injectSharedAfterManifestScan = 0;
  active.injectedManifest = null;
}

function seedReport(token, files = [{ id: 'evidence-1', name: 'one.pdf' }, { id: 'evidence-2', name: 'two.pdf' }]) {
  const manifestId = manifestIdFor(token);
  const manifest = {
    version: 1,
    shareToken: token,
    shareTokenHash: hashSecret(token),
    ownerHash: hashSecret('owner-token'),
    title: 'Test report',
    files: files.map((file) => ({ ...file, mimeType: 'application/pdf', size: 5, kind: 'pdf' })),
  };
  active.files.set(manifestId, {
    $id: manifestId,
    name: `report-${token.slice(0, 8)}-manifest.json`,
    bytes: Buffer.from(JSON.stringify(manifest)),
  });
  for (const file of files) {
    active.files.set(file.id, { $id: file.id, name: file.name, bytes: Buffer.from('%PDF-test') });
  }
  return { manifestId, manifest };
}

process.env.APPWRITE_PROJECT_ID = 'local-project';
process.env.APPWRITE_ENDPOINT = 'https://local.invalid/v1';
process.env.EVIDENCE_BUCKET_ID = 'local-bucket';
process.env.OWNER_ADMIN_TOKEN = ADMIN_TOKEN;

globalThis.fetch = async (url) => {
  const fileId = decodeURIComponent(new URL(url).pathname.split('/').at(-2));
  const file = active.files.get(fileId);
  if (!file) return new Response(null, { status: 404 });
  return new Response(file.bytes, { status: 200, headers: { 'content-length': String(file.bytes.length) } });
};

if (process.env.TAQAREER_MAIN_TEST !== '1') {
  test('main route tests require the local SDK loader', { skip: true }, () => {});
} else {
const { default: handler } = await import('../src/main.js');

async function call(path, body, headers = {}) {
  const request = new Request(`http://localhost${path}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-appwrite-key': 'local-key', ...headers },
    body: JSON.stringify(body),
  });
  return handler({ req: { raw: request }, error: () => {} });
}

async function upload(path, fields, fileName = 'replacement.pdf') {
  const form = new FormData();
  for (const [key, value] of Object.entries(fields)) form.append(key, value);
  form.append('files', new File([Buffer.from('%PDF-replacement')], fileName, { type: 'application/pdf' }));
  const request = new Request(`http://localhost${path}`, {
    method: 'POST',
    headers: { 'x-appwrite-key': 'local-key' },
    body: form,
  });
  return handler({ req: { raw: request }, error: () => {} });
}

async function jsonResponse(response) {
  return { status: response.status, body: await response.json() };
}

function uploadJobEvent(operation = 'upload-rollback') {
  return [...active.files.values()]
    .filter((file) => file.name.startsWith('cleanup-job-'))
    .map((file) => JSON.parse(file.bytes))
    .find((event) => event.kind === 'job-created' && event.operation === operation);
}

function uploadTargetId(jobEvent) {
  return jobEvent.targets[0].id;
}

test('public delete_file and delete_all use durable cleanup jobs', async () => {
  resetState();
  const token = 'public-token-for-delete-file-tests-123456';
  const seeded = seedReport(token);
  const one = await jsonResponse(await call(`/api/report/${token}`, {
    ownerToken: 'owner-token', action: 'delete_file', fileId: 'evidence-1',
  }));
  assert.equal(one.status, 200);
  assert.equal(one.body.cleanupJobId.length > 0, true);
  assert.equal(active.files.has('evidence-1'), false);
  assert.equal(JSON.parse(active.files.get(seeded.manifestId).bytes).files.length, 1);
  assert.equal(active.files.has(one.body.cleanupJobId), false);
  assert.equal([...active.files.values()].some((file) => file.name.startsWith(`cleanup-job-${one.body.cleanupJobId}-`)), true);

  const all = await jsonResponse(await call(`/api/report/${token}`, {
    ownerToken: 'owner-token', action: 'delete_all',
  }));
  assert.equal(all.status, 200);
  assert.equal(all.body.files, 0);
  assert.equal(active.files.has('evidence-2'), false);
});

test('admin delete_file and delete_all use durable cleanup jobs', async () => {
  resetState();
  const token = 'admin-token-for-delete-file-tests-123456';
  seedReport(token);
  const one = await jsonResponse(await call(`/api/admin/report/${token}`, {
    ownerToken: ADMIN_TOKEN, action: 'delete_file', fileId: 'evidence-1',
  }));
  assert.equal(one.status, 200);
  assert.equal(one.body.cleanupJobId.length > 0, true);
  assert.equal(active.files.has('evidence-1'), false);

  const all = await jsonResponse(await call(`/api/admin/report/${token}`, {
    ownerToken: ADMIN_TOKEN, action: 'delete_all',
  }));
  assert.equal(all.status, 200);
  assert.equal(all.body.files, 0);
  assert.equal(active.files.has('evidence-2'), false);
});

test('a failed event persistence prevents public deletion', async () => {
  resetState();
  const token = 'public-token-for-event-failure-tests-123456';
  seedReport(token, [{ id: 'evidence-1', name: 'one.pdf' }]);
  active.failEventCreate = true;
  const result = await jsonResponse(await call(`/api/report/${token}`, {
    ownerToken: 'owner-token', action: 'delete_file', fileId: 'evidence-1',
  }));
  assert.equal(result.status, 502);
  assert.equal(active.files.has('evidence-1'), true);
  assert.equal(active.calls.some((call) => call === 'delete:evidence-1'), false);
});

test('cleanup retry restores a job after its manifest was deleted and a result record was lost', async () => {
  resetState();
  const token = 'public-token-for-cleanup-retry-tests-123456';
  const seeded = seedReport(token, [{ id: 'retry-evidence', name: 'retry.pdf' }]);
  active.failEventStatus = 'running';
  active.failEventAfterDelete = true;
  const first = await jsonResponse(await call(`/api/report/${token}`, {
    ownerToken: 'owner-token', action: 'delete_report',
  }));
  assert.equal(first.status, 502);
  assert.equal(active.files.has(seeded.manifestId), false);
  assert.equal(active.files.has('retry-evidence'), true);
  const pendingEvent = [...active.files.values()].filter((file) => file.name.startsWith('cleanup-job-'))
    .map((file) => JSON.parse(file.bytes))
    .find((event) => event.kind === 'job-created');
  assert.ok(pendingEvent?.jobId);
  const jobId = pendingEvent.jobId;
  const manifestDeleteCount = active.calls.filter((call) => call === `delete:${seeded.manifestId}`).length;

  const unauthorized = await jsonResponse(await call(`/api/cleanup-job/${jobId}/retry`, {
    ownerToken: 'wrong-owner-token', fileIds: ['attacker-controlled-id'],
  }));
  assert.equal(unauthorized.status, 400);
  assert.equal(active.files.has('retry-evidence'), true);

  const retry = await jsonResponse(await call(`/api/cleanup-job/${jobId}/retry`, {
    ownerToken: 'owner-token',
  }));
  assert.equal(retry.status, 200);
  assert.equal(retry.body.status, 'completed');
  assert.equal(retry.body.cleanupPending, 0);
  assert.equal(active.files.has('retry-evidence'), false);
  assert.equal(active.calls.filter((call) => call === `delete:${seeded.manifestId}`).length, manifestDeleteCount);
  assert.equal(active.calls.filter((call) => call === 'delete:retry-evidence').length, 1);
});

test('cleanup retry rejects an unauthorized user before reading or deleting targets', async () => {
  resetState();
  const token = 'public-token-for-unauthorized-retry-123456';
  seedReport(token, [{ id: 'protected-retry-file', name: 'protected.pdf' }]);
  active.failEventStatus = 'running';
  active.failEventAfterDelete = true;
  const first = await jsonResponse(await call(`/api/report/${token}`, {
    ownerToken: 'owner-token', action: 'delete_report',
  }));
  const pendingEvent = [...active.files.values()].filter((file) => file.name.startsWith('cleanup-job-'))
    .map((file) => JSON.parse(file.bytes))
    .find((event) => event.kind === 'job-created');
  assert.equal(first.status, 502);
  const beforeRetryDeletes = active.calls.filter((call) => call.startsWith('delete:')).length;
  const retry = await jsonResponse(await call(`/api/cleanup-job/${pendingEvent.jobId}/retry`, {
    ownerToken: 'not-the-owner-token',
  }));
  assert.equal(retry.status, 403);
  assert.equal(active.calls.filter((call) => call.startsWith('delete:')).length, beforeRetryDeletes);
  assert.equal(active.files.has('protected-retry-file'), true);
});

test('a file referenced by another report is never deleted', async () => {
  resetState();
  const token = 'public-token-for-ownership-tests-1234567';
  seedReport(token, [{ id: 'shared-file', name: 'shared.pdf' }]);
  const otherToken = 'other-token-for-ownership-tests-123456';
  const otherId = manifestIdFor(otherToken);
  active.files.set(otherId, {
    $id: otherId,
    name: `report-${otherToken.slice(0, 8)}-manifest.json`,
    bytes: Buffer.from(JSON.stringify({ version: 1, shareTokenHash: hashSecret(otherToken), files: [{ id: 'shared-file' }] })),
  });
  const result = await jsonResponse(await call(`/api/report/${token}`, {
    ownerToken: 'owner-token', action: 'delete_file', fileId: 'shared-file',
  }));
  assert.equal(result.status, 403);
  assert.equal(active.files.has('shared-file'), true);
  assert.equal(active.calls.some((call) => call === 'delete:shared-file'), false);
});

test('the final ownership recheck catches a new shared reference', async () => {
  resetState();
  const token = 'public-token-final-owner-tests-123456789';
  const seeded = seedReport(token, [{ id: 'shared-late-file', name: 'shared-late.pdf' }]);
  const otherToken = 'other-token-final-owner-tests-123456789';
  const otherId = manifestIdFor(otherToken);
  active.injectSharedAfterManifestScan = 3;
  active.injectedManifest = {
    id: otherId,
    name: `report-${otherToken.slice(0, 8)}-manifest.json`,
    bytes: Buffer.from(JSON.stringify({ version: 1, shareTokenHash: hashSecret(otherToken), files: [{ id: 'shared-late-file' }] })),
  };
  const result = await jsonResponse(await call(`/api/report/${token}`, {
    ownerToken: 'owner-token', action: 'delete_file', fileId: 'shared-late-file',
  }));
  assert.equal(result.status, 200);
  assert.equal(result.body.cleanupPending, 1);
  assert.equal(active.files.has('shared-late-file'), true);
  assert.equal(active.manifestScanCount, 3);
  assert.equal(active.files.has(seeded.manifestId), true);
});

test('A: a completed-record failure after manifest commit preserves the upload on retry', async () => {
  resetState();
  const token = 'public-token-upload-reconcile-tests-123456';
  const seeded = seedReport(token, []);
  active.failEventStatus = 'completed';
  const first = await jsonResponse(await upload('/api/upload', {
    shareToken: token,
    ownerToken: 'owner-token',
    uploadMode: 'append',
  }, 'committed.pdf'));
  assert.equal(first.status, 502);
  const fileId = JSON.parse(active.files.get(seeded.manifestId).bytes).files[0].id;
  const job = uploadJobEvent();
  assert.ok(job?.jobId);
  assert.equal(active.files.has(fileId), true);

  const retry = await jsonResponse(await call(`/api/cleanup-job/${job.jobId}/retry`, {
    ownerToken: 'owner-token',
  }));
  assert.equal(retry.status, 200);
  assert.equal(retry.body.status, 'completed');
  assert.equal(retry.body.results[0].status, 'preserved');
  assert.equal(retry.body.cleanupPending, 0);
  assert.equal(active.files.has(fileId), true);
  assert.equal(active.calls.filter((call) => call === `delete:${fileId}`).length, 0);
});

test('B: a reference in another report preserves an uncommitted upload target', async () => {
  resetState();
  const token = 'public-token-upload-shared-tests-1234567';
  const seeded = seedReport(token, []);
  active.failEventStatus = 'completed';
  await jsonResponse(await upload('/api/upload', {
    shareToken: token,
    ownerToken: 'owner-token',
    uploadMode: 'append',
  }, 'shared-upload.pdf'));
  const fileId = JSON.parse(active.files.get(seeded.manifestId).bytes).files[0].id;
  const job = uploadJobEvent();

  const original = JSON.parse(active.files.get(seeded.manifestId).bytes);
  original.files = [];
  active.files.get(seeded.manifestId).bytes = Buffer.from(JSON.stringify(original));
  const otherToken = 'other-token-upload-shared-tests-123456';
  const otherId = manifestIdFor(otherToken);
  active.files.set(otherId, {
    $id: otherId,
    name: `report-${otherToken.slice(0, 8)}-manifest.json`,
    bytes: Buffer.from(JSON.stringify({ version: 1, shareTokenHash: hashSecret(otherToken), files: [{ id: fileId }] })),
  });

  const retry = await jsonResponse(await call(`/api/cleanup-job/${job.jobId}/retry`, {
    ownerToken: 'owner-token',
  }));
  assert.equal(retry.body.status, 'completed');
  assert.equal(retry.body.results[0].status, 'preserved');
  assert.equal(retry.body.cleanupPending, 0);
  assert.equal(active.files.has(fileId), true);
});

test('C: an unreadable report manifest blocks upload rollback without deleting the file', async () => {
  resetState();
  const token = 'public-token-upload-manifest-read-tests-123456';
  const seeded = seedReport(token, []);
  active.failEventStatus = 'completed';
  await jsonResponse(await upload('/api/upload', {
    shareToken: token,
    ownerToken: 'owner-token',
    uploadMode: 'append',
  }, 'unreadable-manifest.pdf'));
  const fileId = JSON.parse(active.files.get(seeded.manifestId).bytes).files[0].id;
  const job = uploadJobEvent();
  active.files.get(seeded.manifestId).bytes = Buffer.from('{not-json');

  const retry = await jsonResponse(await call(`/api/cleanup-job/${job.jobId}/retry`, {
    ownerToken: 'owner-token',
  }));
  assert.equal(retry.body.status, 'blocked');
  assert.equal(retry.body.results[0].status, 'blocked');
  assert.equal(retry.body.cleanupPending, 1);
  assert.equal(active.files.has(fileId), true);
  assert.equal(active.calls.filter((call) => call === `delete:${fileId}`).length, 0);
});

test('D: an owned upload that is in no manifest can be cleaned', async () => {
  resetState();
  const token = 'public-token-upload-unaccepted-tests-123456';
  seedReport(token, []);
  active.failEvidenceAfterCreate = true;
  const result = await jsonResponse(await upload('/api/upload', {
    shareToken: token,
    ownerToken: 'owner-token',
    uploadMode: 'append',
  }, 'unaccepted.pdf'));
  assert.equal(result.body.cleanupPending, 0);
  assert.equal([...active.files.values()].some((file) => file.name === 'unaccepted.pdf'), false);
});

test('E: preserved upload targets are terminal and are not retried or counted as pending', async () => {
  resetState();
  const token = 'public-token-upload-preserved-tests-123456';
  const seeded = seedReport(token, []);
  active.failEventStatus = 'completed';
  await jsonResponse(await upload('/api/upload', {
    shareToken: token,
    ownerToken: 'owner-token',
    uploadMode: 'append',
  }, 'preserved.pdf'));
  const fileId = JSON.parse(active.files.get(seeded.manifestId).bytes).files[0].id;
  const job = uploadJobEvent();

  const firstRetry = await jsonResponse(await call(`/api/cleanup-job/${job.jobId}/retry`, { ownerToken: 'owner-token' }));
  const secondRetry = await jsonResponse(await call(`/api/cleanup-job/${job.jobId}/retry`, { ownerToken: 'owner-token' }));
  assert.equal(firstRetry.body.results[0].status, 'preserved');
  assert.equal(firstRetry.body.cleanupPending, 0);
  assert.equal(secondRetry.body.cleanupPending, 0);
  assert.equal(active.files.has(fileId), true);
  assert.equal(active.calls.filter((call) => call === `delete:${fileId}`).length, 0);
});

test('full replacement commits the new manifest and cleans old files through a separate job', async () => {
  resetState();
  const token = 'public-token-for-full-replacement-tests-123456';
  const seeded = seedReport(token, [{ id: 'old-file', name: 'old.pdf' }]);
  const result = await jsonResponse(await upload('/api/upload', {
    shareToken: token,
    ownerToken: 'owner-token',
    uploadMode: 'replace',
  }, 'new.pdf'));
  assert.equal(result.status, 201);
  assert.equal(result.body.replaced, true);
  assert.equal(result.body.oldFilesStorageDeleted, true);
  assert.equal(active.files.has('old-file'), false);
  const manifest = JSON.parse(active.files.get(seeded.manifestId).bytes);
  assert.equal(manifest.files.length, 1);
  assert.notEqual(manifest.files[0].id, 'old-file');
  const events = [...active.files.values()]
    .filter((file) => file.name.startsWith('cleanup-job-'))
    .map((file) => JSON.parse(file.bytes));
  assert.equal(events.some((event) => event.operation === 'upload-rollback'), true);
  assert.equal(events.some((event) => event.operation === 'replace-old-files-cleanup'), true);
});

test('replace_one retains unrelated files and cleans only the selected old file', async () => {
  resetState();
  const token = 'public-token-for-one-replacement-tests-123456';
  const seeded = seedReport(token, [{ id: 'old-one', name: 'old-one.pdf' }, { id: 'keep-two', name: 'keep-two.pdf' }]);
  const result = await jsonResponse(await upload('/api/upload', {
    shareToken: token,
    ownerToken: 'owner-token',
    uploadMode: 'replace_one',
    replaceFileId: 'old-one',
  }, 'new-one.pdf'));
  assert.equal(result.status, 201);
  assert.equal(result.body.replacedOne, true);
  assert.equal(active.files.has('old-one'), false);
  assert.equal(active.files.has('keep-two'), true);
  const manifest = JSON.parse(active.files.get(seeded.manifestId).bytes);
  assert.equal(manifest.files.length, 2);
  assert.equal(manifest.files.some((file) => file.id === 'keep-two'), true);
});

test('manifest replacement recovers after interruption between canonical delete and create', async () => {
  resetState();
  const token = 'public-token-for-manifest-recovery-tests-123456';
  const seeded = seedReport(token, [{ id: 'old-recovery-file', name: 'old-recovery.pdf' }]);
  active.failCreateFileId = seeded.manifestId;
  const result = await jsonResponse(await upload('/api/upload', {
    shareToken: token,
    ownerToken: 'owner-token',
    uploadMode: 'replace',
  }, 'new-recovery.pdf'));
  assert.equal(result.status, 500);
  assert.equal(active.files.has(seeded.manifestId), true);
  const recovered = JSON.parse(active.files.get(seeded.manifestId).bytes);
  assert.equal(recovered.files.length, 1);
  assert.notEqual(recovered.files[0].id, 'old-recovery-file');
});
}
