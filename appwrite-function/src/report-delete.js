/**
 * Delete a report manifest before cleaning up its evidence. A failed delete
 * response is ambiguous, so verify the manifest state before touching evidence.
 */
export async function deleteReportSafely({ files, deleteManifest, manifestExists, deleteEvidence }) {
  try {
    await deleteManifest();
  } catch (deleteError) {
    let exists;
    try {
      exists = await manifestExists();
    } catch (verificationError) {
      const error = new Error('Could not verify report deletion; evidence was left untouched.');
      error.cause = verificationError;
      throw error;
    }
    if (exists) throw deleteError;
    // The request failed after Appwrite removed the manifest. Continue cleanup;
    // never restore evidence into a report that no longer exists.
  }

  const results = await Promise.allSettled(files.map((file) => deleteEvidence(file)));
  return { cleanupPending: results.filter((result) => result.status === 'rejected').length };
}

export async function deleteReportFromStorageSafely({ storage, bucketId, manifestId, key, files, downloadStoredFile }) {
  return deleteReportSafely({
    files,
    deleteManifest: () => storage.deleteFile({ bucketId, fileId: manifestId }),
    manifestExists: async () => Boolean(await downloadStoredFile(manifestId, key)),
    deleteEvidence: (file) => storage.deleteFile({ bucketId, fileId: file.id }),
  });
}
