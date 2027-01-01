import { CleanupJobRequiredError, executeCleanupJob, isAppwriteNotFoundError } from './cleanup-jobs.js';

/**
 * Delete a report manifest before cleaning up its evidence. A failed delete
 * response is ambiguous, so verify the manifest state before touching evidence.
 */
export async function deleteReportSafely({ files, deleteManifest, manifestExists, deleteEvidence }) {
  throw new CleanupJobRequiredError(
    'Direct report deletion is disabled; use a verified durable cleanup job',
  );
}

export async function deleteReportFromStorageSafely({
  storage,
  bucketId,
  manifestId,
  key,
  files,
  downloadStoredFile,
  cleanupJobStore = null,
  cleanupJobId = '',
  verifyOwnership = null,
  verifyAbsent = null,
}) {
  if (!cleanupJobStore || !cleanupJobId) throw new CleanupJobRequiredError(
    'A durable cleanup job must be created and verified before report deletion',
  );
  const targets = [
    { id: manifestId, role: 'manifest', name: `manifest-${manifestId}` },
    ...files.map((file) => ({ ...file, role: 'evidence' })),
  ];
  const result = await executeCleanupJob({
    jobStore: cleanupJobStore,
    jobId: cleanupJobId,
    targets,
    blockOnUnowned: true,
    verifyOwnership: verifyOwnership || (async (target) => {
      try {
        await storage.getFile({ bucketId, fileId: target.id });
        return { owned: true };
      } catch (error) {
        if (isAppwriteNotFoundError(error)) return { owned: false, absent: true };
        throw error;
      }
    }),
    deleteTarget: (target) => storage.deleteFile({ bucketId, fileId: target.id }),
    verifyAbsent: verifyAbsent || (async (target) => {
      try {
        await storage.getFile({ bucketId, fileId: target.id });
        return false;
      } catch (error) {
        if (isAppwriteNotFoundError(error)) return true;
        throw error;
      }
    }),
  });
  return { cleanupPending: result.cleanupPending, jobId: cleanupJobId, status: result.status, results: result.results };
}
