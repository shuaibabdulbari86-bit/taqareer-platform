import test from 'node:test';
import assert from 'node:assert/strict';
import { deleteReportFromStorageSafely, deleteReportSafely } from '../src/report-delete.js';

test('the legacy report deletion helper fails closed instead of deleting without a durable job', async () => {
  const calls = [];
  await assert.rejects(() => deleteReportSafely({
    files: [{ id: 'evidence-1' }],
    deleteManifest: async () => calls.push('manifest'),
    manifestExists: async () => true,
    deleteEvidence: async () => calls.push('evidence'),
  }), /durable cleanup job/);
  assert.deepEqual(calls, []);
});

test('storage report deletion refuses to use a direct-delete fallback without a durable job', async () => {
  const manifestId = 'a'.repeat(32);
  const calls = [];
  const storage = {
    async deleteFile(args) { calls.push(args); },
  };
  await assert.rejects(() => deleteReportFromStorageSafely({
    storage,
    bucketId: 'mock-bucket',
    manifestId,
    key: 'mock-admin-key',
    files: [{ id: 'evidence-1', name: 'proof.pdf' }],
    downloadStoredFile: async () => Buffer.from('{}'),
  }), /durable cleanup job/);
  assert.deepEqual(calls, []);
});
