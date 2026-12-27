// Appwrite's SDK can reject createFile after the server has already created the
// file. Keep the operation-local ownership ledger outside the SDK call so the
// cleanup decision does not depend on receiving that response.

import {
  CleanupJobRequiredError,
  executeCleanupJob,
  isAppwriteConflictError,
  isAppwriteNotFoundError,
} from './cleanup-jobs.js';

export { isAppwriteNotFoundError } from './cleanup-jobs.js';

export function createUploadTracker({ jobStore = null, jobId = '', fileIds = [], ownershipVerifier = null, absenceVerifier = null } = {}) {
  const attempts = new Map();
  for (const fileId of fileIds) {
    if (!fileId || typeof fileId !== 'string') throw new TypeError('A concrete file ID is required');
    attempts.set(fileId, { state: 'pending' });
  }

  return {
    trackAttempt(fileId) {
      if (!fileId || typeof fileId !== 'string') throw new TypeError('A concrete file ID is required');
      if (!attempts.has(fileId)) attempts.set(fileId, { state: 'pending' });
    },

    markCreated(fileId) {
      const attempt = attempts.get(fileId);
      if (!attempt) throw new Error(`Cannot mark an untracked file as created: ${fileId}`);
      attempt.state = 'created';
    },

    markNotOwned(fileId) {
      const attempt = attempts.get(fileId);
      if (!attempt) throw new Error(`Cannot mark an untracked file as not owned: ${fileId}`);
      attempt.state = 'not-owned';
    },

    attemptedFileIds() {
      return [...attempts.keys()];
    },

    async cleanup(storage, bucketId) {
      if (!jobStore || !jobId) throw new CleanupJobRequiredError();
      const targets = [...attempts.keys()].map((fileId) => ({ id: fileId, role: 'evidence' }));
      const durable = await executeCleanupJob({
        jobStore,
        jobId,
        targets,
        verifyOwnership: async (target) => {
          const attempt = attempts.get(target.id);
          if (!attempt || attempt.state === 'not-owned') return { owned: false, notOwned: true };
          if (typeof ownershipVerifier === 'function') return ownershipVerifier(target, attempt);
          try {
            await storage.getFile({ bucketId, fileId: target.id });
            return { owned: true };
          } catch (error) {
            if (isAppwriteNotFoundError(error)) return { owned: false, absent: true };
            throw error;
          }
        },
        deleteTarget: (target) => storage.deleteFile({ bucketId, fileId: target.id }),
        verifyAbsent: async (target) => {
          if (typeof absenceVerifier === 'function') return absenceVerifier(target);
          try {
            await storage.getFile({ bucketId, fileId: target.id });
            return false;
          } catch (error) {
            if (isAppwriteNotFoundError(error)) return true;
            throw error;
          }
        },
      });
      const outcomes = durable.results.map((result) => ({
        fileId: result.fileId,
        status: result.status === 'absent'
          ? (attempts.get(result.fileId)?.state === 'pending' ? 'not-created' : 'already-absent')
          : result.status === 'notOwned' ? 'not-created'
            : result.status === 'deleted' && attempts.get(result.fileId)?.state === 'pending' ? 'created-response-lost'
              : result.status === 'failed' ? 'cleanup-failed' : result.status,
      }));
      return {
        outcomes,
        pendingFileIds: durable.results.filter((result) => result.status === 'failed' || result.status === 'blocked' || result.status === 'notOwned').map((result) => result.fileId),
        cleanupPending: durable.cleanupPending,
        jobId,
        status: durable.status,
      };
    },
  };
}

export async function createTrackedFile({ storage, bucketId, fileId, file, tracker }) {
  // This must happen before awaiting Appwrite. If the response is lost, the
  // same concrete ID remains available for rollback.
  tracker.trackAttempt(fileId);
  try {
    const result = await storage.createFile({ bucketId, fileId, file });
    tracker.markCreated(fileId);
    return result;
  } catch (error) {
    // A 409 proves this concrete ID was already owned before this attempt;
    // deleting it would violate the operation-local ownership boundary.
    if (isAppwriteConflictError(error)) tracker.markNotOwned(fileId);
    throw error;
  }
}
