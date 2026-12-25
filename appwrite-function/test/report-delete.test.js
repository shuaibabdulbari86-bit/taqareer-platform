import test from 'node:test';
import assert from 'node:assert/strict';
import { deleteReportFromStorageSafely, deleteReportSafely } from '../src/report-delete.js';

function mockStore() {
  const state = { manifest: true, evidence: new Set(['evidence-1']), deleteEvidenceCalls: 0 };
  return {
    state,
    files: [{ id: 'evidence-1', name: 'proof.pdf' }],
    deleteEvidence: async (file) => { state.deleteEvidenceCalls += 1; state.evidence.delete(file.id); },
    manifestExists: async () => state.manifest,
  };
}

test('successful report deletion removes manifest and then evidence', async () => {
  const mock = mockStore();
  const result = await deleteReportSafely({
    files: mock.files,
    deleteManifest: async () => { mock.state.manifest = false; },
    manifestExists: mock.manifestExists,
    deleteEvidence: mock.deleteEvidence,
  });
  assert.equal(result.cleanupPending, 0);
  assert.equal(mock.state.manifest, false);
  assert.equal(mock.state.evidence.size, 0);
});

test('a real manifest deletion failure leaves evidence untouched', async () => {
  const mock = mockStore();
  await assert.rejects(deleteReportSafely({
    files: mock.files,
    deleteManifest: async () => { throw new Error('permission denied'); },
    manifestExists: mock.manifestExists,
    deleteEvidence: mock.deleteEvidence,
  }), /permission denied/);
  assert.equal(mock.state.manifest, true);
  assert.equal(mock.state.evidence.size, 1);
  assert.equal(mock.state.deleteEvidenceCalls, 0);
});

test('a lost response after manifest deletion does not restore or strand evidence', async () => {
  const mock = mockStore();
  const result = await deleteReportSafely({
    files: mock.files,
    deleteManifest: async () => { mock.state.manifest = false; throw new Error('connection reset after delete'); },
    manifestExists: mock.manifestExists,
    deleteEvidence: mock.deleteEvidence,
  });
  assert.equal(result.cleanupPending, 0);
  assert.equal(mock.state.manifest, false);
  assert.equal(mock.state.evidence.size, 0);
  assert.equal(mock.state.deleteEvidenceCalls, 1);
});

test('an unverifiable manifest outcome leaves every evidence file intact', async () => {
  const mock = mockStore();
  await assert.rejects(deleteReportSafely({
    files: mock.files,
    deleteManifest: async () => { mock.state.manifest = false; throw new Error('connection reset'); },
    manifestExists: async () => { throw new Error('verification unavailable'); },
    deleteEvidence: mock.deleteEvidence,
  }), /Could not verify report deletion/);
  assert.equal(mock.state.evidence.size, 1);
  assert.equal(mock.state.deleteEvidenceCalls, 0);
});

test('evidence cleanup failure is reported without recreating evidence', async () => {
  const mock = mockStore();
  const result = await deleteReportSafely({
    files: mock.files,
    deleteManifest: async () => { mock.state.manifest = false; },
    manifestExists: mock.manifestExists,
    deleteEvidence: async () => { throw new Error('bucket unavailable'); },
  });
  assert.equal(result.cleanupPending, 1);
  assert.equal(mock.state.manifest, false);
  assert.equal(mock.state.evidence.size, 1);
});

function mockAdminStorage() {
  const manifestId = 'a'.repeat(32);
  const state = { manifest: true, evidence: new Set(['evidence-1']), failManifestAfterDelete: false, failEvidenceCleanup: false, failVerification: false };
  const storage = {
    async deleteFile({ fileId }) {
      if (fileId === manifestId) {
        state.manifest = false;
        if (state.failManifestAfterDelete) throw new Error('connection reset after admin manifest deletion');
        return;
      }
      if (state.failEvidenceCleanup) throw new Error('admin evidence cleanup unavailable');
      state.evidence.delete(fileId);
    },
  };
  const downloadStoredFile = async (fileId, key) => {
    assert.equal(fileId, manifestId);
    assert.equal(key, 'mock-admin-key');
    if (state.failVerification) throw new Error('admin manifest verification unavailable');
    return state.manifest ? Buffer.from('{}') : null;
  };
  const run = () => deleteReportFromStorageSafely({
    storage,
    bucketId: 'mock-bucket',
    manifestId,
    key: 'mock-admin-key',
    files: [{ id: 'evidence-1', name: 'proof.pdf' }],
    downloadStoredFile,
  });
  return { state, run };
}

test('admin deletion handles a lost response after the manifest was deleted', async () => {
  const mock = mockAdminStorage();
  mock.state.failManifestAfterDelete = true;
  const result = await mock.run();
  assert.equal(result.cleanupPending, 0);
  assert.equal(mock.state.manifest, false);
  assert.equal(mock.state.evidence.size, 0);
});

test('admin deletion leaves evidence intact when manifest verification fails', async () => {
  const mock = mockAdminStorage();
  mock.state.failManifestAfterDelete = true;
  mock.state.failVerification = true;
  await assert.rejects(mock.run(), /Could not verify report deletion/);
  assert.equal(mock.state.evidence.size, 1);
});

test('admin deletion reports evidence cleanup failures without restoring files', async () => {
  const mock = mockAdminStorage();
  mock.state.failEvidenceCleanup = true;
  const result = await mock.run();
  assert.equal(mock.state.manifest, false);
  assert.equal(result.cleanupPending, 1);
  assert.equal(mock.state.evidence.size, 1);
});
