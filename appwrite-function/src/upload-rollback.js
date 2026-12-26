// Appwrite's SDK can reject createFile after the server has already created the
// file. Keep the operation-local ownership ledger outside the SDK call so the
// cleanup decision does not depend on receiving that response.

export function isAppwriteNotFoundError(error) {
  return Number(error?.code) === 404 || Number(error?.response?.code) === 404;
}

function isAppwriteAlreadyExistsError(error) {
  return Number(error?.code) === 409 || Number(error?.response?.code) === 409;
}

export function createUploadTracker() {
  const attempts = new Map();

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
      const outcomes = [];
      const pendingFileIds = [];

      for (const [fileId, attempt] of attempts) {
        if (attempt.state === 'not-owned') {
          outcomes.push({ fileId, status: 'not-created' });
          continue;
        }
        try {
          await storage.deleteFile({ bucketId, fileId });
          outcomes.push({
            fileId,
            status: attempt.state === 'created' ? 'deleted' : 'created-response-lost',
          });
        } catch (error) {
          if (isAppwriteNotFoundError(error)) {
            outcomes.push({
              fileId,
              status: attempt.state === 'created' ? 'already-absent' : 'not-created',
            });
            continue;
          }
          pendingFileIds.push(fileId);
          outcomes.push({ fileId, status: 'cleanup-failed' });
        }
      }

      return {
        outcomes,
        pendingFileIds,
        cleanupPending: pendingFileIds.length,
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
    if (isAppwriteAlreadyExistsError(error)) tracker.markNotOwned(fileId);
    throw error;
  }
}
