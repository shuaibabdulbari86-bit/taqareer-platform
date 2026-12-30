# Durable Cleanup Jobs

`src/cleanup-jobs.js` stores one JSON file per job event in the existing evidence bucket. The first event is a verified `pending` job snapshot containing the operation, target file IDs, roles, and ownership data. Later state changes append new event files; no event file is edited or deleted.

The upload rollback path creates its job before the first evidence `createFile`. The full report deletion paths (public owner and admin) create a job before deleting the manifest or any evidence. Every target is ownership-checked before deletion. A shared evidence ID, an unavailable ownership proof, or an unverified event write blocks the destructive operation. Appwrite SDK error codes `404` and `409` are handled as absent and conflict/blocked respectively.

Jobs are recoverable by listing and replaying their event files, including after the manifest has been deleted. Cleanup is at-least-once and deliberately does not claim exactly-once semantics. Remaining concurrency risks are:

Recovery is explicit, not an automatic worker: `POST /api/cleanup-job/:jobId/retry` loads the saved Job and uses only its persisted targets. The request must provide the original owner token or the configured admin token. Client-supplied `fileIds` and `targets` are rejected. Before retrying a delete, the endpoint checks the actual file: a 404 becomes `absent`, an existing file is ownership-checked and deleted, and an unavailable check records a blocked/retryable state without deleting. A failed event write returns a retryable error; it does not make the Job unrecoverable.

Manifest replacement is a separate protocol from evidence cleanup. It writes and verifies a backup, candidate, and recovery marker before deleting the canonical manifest; a later request can finish the replacement or restore the old version after an interruption. Evidence is deleted only by a verified durable cleanup job. If that job cannot be created or loaded, the path stops without calling `storage.deleteFile`.

The runner performs an ownership preflight and then re-reads ownership immediately before each delete. A job target also carries its report ownership proof, including evidence removed from the manifest for replacement. These checks prevent known sharing and unverifiable ownership from becoming deletes, but they do not make the check and delete atomic.

- There is no CAS, lock, or PostgreSQL coordination yet. Two workers can replay the same pending job; ownership checks reduce the risk, but do not provide a single-writer guarantee.
- Ownership scans and deletes are separate operations, so a concurrent manifest update can create a time-of-check/time-of-use race.
- A worker can lose the response after a delete. The runner verifies absence where possible; if verification is unavailable, the target remains failed/blocked for retry rather than being declared deleted.
- Append events themselves have no global sequence allocator. Per-job sequence numbers are derived from the observed event count, so concurrent writers can share a sequence; event IDs remain independent and recovery is deterministic by sequence/time/ID ordering, not exactly-once execution.
