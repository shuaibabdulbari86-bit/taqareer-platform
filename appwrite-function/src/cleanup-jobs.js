// Durable cleanup is deliberately append-only. A job is a logical operation;
// every state change is a new JSON file in the existing evidence bucket.

import { randomBytes } from 'node:crypto';

export const CLEANUP_STATUSES = Object.freeze([
  'pending', 'running', 'retrying', 'deleted', 'absent', 'failed',
  'blocked', 'notOwned', 'preserved', 'completed',
]);

const TERMINAL_FILE_STATUSES = new Set(['deleted', 'absent', 'notOwned', 'preserved', 'completed']);
const UNRESOLVED_FILE_STATUSES = new Set(['pending', 'running', 'retrying', 'failed', 'blocked']);
const EVENT_NAME_PREFIX = 'cleanup-job-';

export class CleanupJobPersistenceError extends Error {
  constructor(message, cause) {
    super(message);
    this.name = 'CleanupJobPersistenceError';
    if (cause) this.cause = cause;
  }
}

export class CleanupEventReadError extends Error {
  constructor(message, cause) {
    super(message);
    this.name = 'CleanupEventReadError';
    if (cause) this.cause = cause;
  }
}

export class CleanupJobRequiredError extends Error {
  constructor(message = 'A durable cleanup job is required before deleting storage files') {
    super(message);
    this.name = 'CleanupJobRequiredError';
  }
}

function errorCode(error) {
  return Number(error?.code ?? error?.response?.code ?? error?.response?.status ?? error?.status);
}

export function isAppwriteNotFoundError(error) {
  return errorCode(error) === 404;
}

export function isAppwriteConflictError(error) {
  return errorCode(error) === 409;
}

function defaultIdFactory() {
  return randomBytes(16).toString('hex');
}

function defaultNow() {
  return new Date().toISOString();
}

function normalizeTargets(files = []) {
  return files.map((file) => ({
    id: String(file.id || ''),
    role: file.role || 'evidence',
    name: file.name || '',
    size: Number.isFinite(Number(file.size)) ? Number(file.size) : undefined,
    ownership: file.ownership || null,
    cleanupJobId: file.cleanupJobId || '',
    cleanupOperation: file.cleanupOperation || '',
    originalReportId: file.originalReportId || '',
    originalManifestId: file.originalManifestId || '',
  })).filter((file) => file.id);
}

function eventName(jobId, eventId) {
  return `${EVENT_NAME_PREFIX}${jobId}-${eventId}.json`;
}

function isEventFile(file, jobId) {
  return file && typeof file.name === 'string'
    && file.name.startsWith(`${EVENT_NAME_PREFIX}${jobId}-`)
    && file.name.endsWith('.json');
}

function sortEvents(events) {
  return events.sort((left, right) => {
    const sequence = Number(left.sequence || 0) - Number(right.sequence || 0);
    if (sequence) return sequence;
    const time = String(left.occurredAt || '').localeCompare(String(right.occurredAt || ''));
    return time || String(left.eventId).localeCompare(String(right.eventId));
  });
}

function stateFromEvents(events) {
  if (!events.length) return null;
  const initial = events.find((event) => event.kind === 'job-created') || events[0];
  const targets = new Map(normalizeTargets(initial.targets).map((target) => [target.id, {
    ...target,
    status: 'pending',
  }]));
  let status = initial.status || 'pending';
  let latest = initial;

  for (const event of events) {
    latest = event;
    if (CLEANUP_STATUSES.includes(event.status)) status = event.status;
    if (event.fileId && targets.has(event.fileId)) {
      const target = targets.get(event.fileId);
      if (event.fileStatus && CLEANUP_STATUSES.includes(event.fileStatus)) target.status = event.fileStatus;
      if (event.result !== undefined) target.result = event.result;
      if (event.error) target.error = event.error;
    }
    for (const result of event.results || []) {
      if (!result?.fileId || !targets.has(result.fileId)) continue;
      const target = targets.get(result.fileId);
      if (CLEANUP_STATUSES.includes(result.status)) target.status = result.status;
      if (result.result !== undefined) target.result = result.result;
      if (result.error) target.error = result.error;
    }
  }

  return {
    jobId: initial.jobId,
    operation: initial.operation,
    reportId: initial.reportId || '',
    manifestId: initial.manifestId || '',
    status,
    targets: [...targets.values()],
    createdAt: initial.occurredAt,
    updatedAt: latest.occurredAt,
    latestEventId: latest.eventId,
    ownership: initial.ownership || null,
    authorization: initial.authorization || null,
    metadata: initial.metadata || {},
    events,
  };
}

export function createCleanupJobStore({
  storage,
  bucketId,
  inputFile,
  readEventFile,
  now = defaultNow,
  idFactory = defaultIdFactory,
  listEventFiles,
  eventNameFor = eventName,
}) {
  if (!storage || !bucketId || typeof inputFile !== 'function') {
    throw new TypeError('storage, bucketId, and inputFile are required');
  }
  const read = readEventFile || (async (eventId) => {
    if (typeof storage.getFileDownload !== 'function') throw new Error('No cleanup event reader configured');
    return Buffer.from(await storage.getFileDownload({ bucketId, fileId: eventId }));
  });
  const list = listEventFiles || (async (jobId) => {
    const files = [];
    let offset = 0;
    while (true) {
      const page = await storage.listFiles({
        bucketId,
        search: `${EVENT_NAME_PREFIX}${jobId}-`,
        limit: 100,
        offset,
      });
      const pageFiles = Array.isArray(page) ? page : (page?.files || []);
      files.push(...pageFiles.filter((file) => isEventFile(file, jobId)));
      const total = Number(page?.total);
      if (!pageFiles.length || (Number.isFinite(total) && files.length >= total) || pageFiles.length < 100) break;
      offset += pageFiles.length;
    }
    return files;
  });

  async function appendEvent(event) {
    const eventId = idFactory();
    if (!eventId || typeof eventId !== 'string') throw new CleanupJobPersistenceError('Cleanup event ID generation failed');
    const payload = {
      schemaVersion: 1,
      kind: event.kind || 'job-state',
      eventId,
      jobId: event.jobId,
      sequence: event.sequence || 0,
      occurredAt: now(),
      ...event,
      eventId,
    };
    const bytes = Buffer.from(JSON.stringify(payload), 'utf8');
    const fileId = eventId;
    let createError = null;
    try {
      await storage.createFile({
        bucketId,
        fileId,
        file: inputFile(bytes, eventNameFor(payload.jobId, eventId)),
      });
    } catch (error) {
      // Appwrite may complete createFile and lose the response. The event ID
      // is deterministic, so inspect the stored JSON before treating it as a
      // failed write. Metadata alone is intentionally insufficient here.
      createError = error;
    }

    let storedBytes;
    try {
      storedBytes = await read(fileId);
    } catch (error) {
      throw new CleanupJobPersistenceError(`Could not verify cleanup event ${eventId}`, createError || error);
    }
    let storedPayload;
    try {
      if (!storedBytes) throw new Error('Cleanup event content was not found');
      storedPayload = JSON.parse(Buffer.from(storedBytes).toString('utf8'));
    } catch (error) {
      throw new CleanupJobPersistenceError(`Could not verify cleanup event ${eventId}`, createError || error);
    }
    if (JSON.stringify(storedPayload) !== JSON.stringify(payload)) {
      throw new CleanupJobPersistenceError(`Cleanup event ${eventId} content did not match the requested payload`, createError);
    }
    // Metadata may be stale or unavailable after a lost response. The bytes
    // read above are the authoritative proof that this exact event was saved.
    return payload;
  }

  return {
    async createJob({ operation, reportId = '', manifestId = '', files = [], ownership = null, authorization = null, metadata = {} }) {
      const jobId = idFactory();
      // These bindings are derived here, after the server generated the Job ID.
      // They are never accepted from a request, and let retry-time ownership
      // checks distinguish this immutable target snapshot from a later upload.
      const targets = normalizeTargets(files).map((target) => ({
        ...target,
        cleanupJobId: jobId,
        cleanupOperation: operation || '',
        originalReportId: reportId || '',
        originalManifestId: manifestId || '',
      }));
      const event = await appendEvent({
        kind: 'job-created',
        jobId,
        operation,
        reportId,
        manifestId,
        status: 'pending',
        targets,
        ownership,
        authorization,
        metadata,
        sequence: 0,
      });
      return {
        jobId,
        operation,
        reportId,
        manifestId,
        targets,
        status: 'pending',
        latestEventId: event.eventId,
      };
    },

    async append(jobId, event) {
      const current = await this.loadJob(jobId);
      const sequence = current ? current.events.length : 0;
      return appendEvent({ ...event, jobId, sequence });
    },

    async loadJob(jobId) {
      let files;
      try {
        files = await list(jobId);
      } catch (error) {
        throw new CleanupEventReadError(`Could not list cleanup events for ${jobId}`, error);
      }
      const events = [];
      for (const file of files || []) {
        if (!isEventFile(file, jobId)) continue;
        try {
          const bytes = await read(file.$id || file.id, file);
          const event = JSON.parse(Buffer.from(bytes).toString('utf8'));
          if (event.jobId === jobId && event.eventId) events.push(event);
        } catch (error) {
          throw new CleanupEventReadError(`Could not read cleanup event ${file.$id || file.id}`, error);
        }
      }
      return stateFromEvents(sortEvents(events));
    },

    async record(jobId, status, details = {}) {
      if (!CLEANUP_STATUSES.includes(status)) throw new TypeError(`Unsupported cleanup status: ${status}`);
      return appendEvent({ ...details, jobId, status });
    },
  };
}

function safeError(error) {
  return { message: String(error?.message || error || 'cleanup failed'), code: errorCode(error) || undefined };
}

function targetMap(state) {
  return new Map((state?.targets || []).map((target) => [target.id, target]));
}

function pendingCount(state, results = [], includeNotOwned = false) {
  const byId = new Map(results.map((result) => [result.fileId, result]));
  return (state?.targets || results).filter((target) => {
    const status = byId.get(target.id)?.status || target.status || 'pending';
    return UNRESOLVED_FILE_STATUSES.has(status) || (includeNotOwned && status === 'notOwned');
  }).length;
}

/**
 * Run a durable cleanup. Ownership is checked for every target before its
 * delete call. This is at-least-once/recoverable cleanup, not exactly-once.
 */
export async function executeCleanupJob({
  jobStore,
  jobId,
  targets,
  verifyOwnership,
  deleteTarget,
  verifyAbsent,
  blockOnUnowned = false,
  reconcileBeforeDelete = false,
}) {
  let state = await jobStore.loadJob(jobId);
  if (!state) throw new CleanupEventReadError(`Cleanup job ${jobId} was not found`);
  const knownTargets = targetMap(state);
  const work = (targets || state.targets).filter((target) => knownTargets.has(target.id));
  if (state.status === 'completed' && state.targets.every((target) => TERMINAL_FILE_STATUSES.has(target.status))) {
    return {
      jobId,
      status: 'completed',
      results: state.targets.map((target) => ({ fileId: target.id, status: target.status })),
      cleanupPending: 0,
    };
  }
  const results = [];
  const verifications = new Map();
  const blocked = [];

  const retrying = reconcileBeforeDelete
    || state.targets.some((target) => target.status === 'failed' || target.status === 'blocked')
    || state.status === 'retrying' || state.status === 'running';
  await jobStore.record(jobId, retrying ? 'retrying' : 'running');

  for (const target of work) {
    const prior = knownTargets.get(target.id);
    if (TERMINAL_FILE_STATUSES.has(prior.status)) {
      results.push({ fileId: target.id, status: prior.status });
      continue;
    }
    if (retrying) {
      if (typeof verifyAbsent !== 'function') {
        const error = new Error('The target state cannot be reconciled without an Appwrite absence check');
        results.push({ fileId: target.id, status: 'blocked', error: safeError(error) });
        blocked.push(target.id);
        continue;
      }
      try {
        if (await verifyAbsent(target, state)) {
          results.push({ fileId: target.id, status: 'absent' });
          continue;
        }
      } catch (error) {
        results.push({ fileId: target.id, status: 'blocked', error: safeError(error) });
        blocked.push(target.id);
        continue;
      }
    }
    let verification;
    try {
      verification = await verifyOwnership(target, state);
    } catch (error) {
      verification = { owned: false, blocked: true, error };
    }
    verifications.set(target.id, verification || {});
    if (verification?.absent) {
      results.push({ fileId: target.id, status: 'absent' });
    } else if (verification?.preserved) {
      results.push({ fileId: target.id, status: 'preserved', result: verification.result });
    } else if (!verification?.owned) {
      const status = verification?.notOwned ? 'notOwned' : 'blocked';
      results.push({ fileId: target.id, status, error: verification?.error ? safeError(verification.error) : undefined });
      if (status === 'blocked' || blockOnUnowned) blocked.push(target.id);
    }
  }

  if (blocked.length) {
    await jobStore.record(jobId, 'blocked', { results });
    return { jobId, status: 'blocked', results, cleanupPending: pendingCount(state, results, true) };
  }

  for (const target of work) {
    const prior = knownTargets.get(target.id);
    if (TERMINAL_FILE_STATUSES.has(prior.status)) continue;
    const verification = verifications.get(target.id);
    if (verification?.absent || !verification?.owned) continue;
    let finalVerification;
    try {
      // This is intentionally a second read. The first ownership scan is a
      // preflight; this read is the last ownership decision immediately before
      // the destructive call.
      finalVerification = await verifyOwnership(target, state);
    } catch (error) {
      finalVerification = { owned: false, blocked: true, error };
    }
    if (finalVerification?.absent) {
      results.push({ fileId: target.id, status: 'absent' });
      await jobStore.record(jobId, 'running', { results: [results.at(-1)] });
      continue;
    }
    if (finalVerification?.preserved) {
      const result = { fileId: target.id, status: 'preserved', result: finalVerification.result };
      results.push(result);
      await jobStore.record(jobId, 'running', { results: [result] });
      continue;
    }
    if (!finalVerification?.owned) {
      const status = finalVerification?.notOwned ? 'notOwned' : 'blocked';
      const result = { fileId: target.id, status, error: finalVerification?.error ? safeError(finalVerification.error) : undefined };
      results.push(result);
      if (status === 'blocked' || blockOnUnowned) blocked.push(target.id);
      await jobStore.record(jobId, 'running', { results: [result] });
      continue;
    }
    try {
      await deleteTarget(target, state);
      results.push({ fileId: target.id, status: 'deleted' });
    } catch (error) {
      if (isAppwriteNotFoundError(error)) {
        results.push({ fileId: target.id, status: 'absent' });
        continue;
      }
      if (isAppwriteConflictError(error)) {
        results.push({ fileId: target.id, status: 'blocked', error: safeError(error) });
        continue;
      }
      let absent = false;
      if (typeof verifyAbsent === 'function') {
        try { absent = Boolean(await verifyAbsent(target, state)); } catch { absent = false; }
      }
      results.push({ fileId: target.id, status: absent ? 'deleted' : 'failed', error: absent ? undefined : safeError(error) });
    }
    const result = results[results.length - 1];
    if (result) {
      await jobStore.record(jobId, 'running', { results: [result] });
    }
  }

  if (blocked.length) {
    await jobStore.record(jobId, 'blocked', { results });
    return { jobId, status: 'blocked', results, cleanupPending: pendingCount(state, results, true) };
  }

  const hasFailure = results.some((result) => result.status === 'failed' || result.status === 'blocked');
  const finalStatus = hasFailure ? 'retrying' : 'completed';
  await jobStore.record(jobId, finalStatus, { results });
  return {
    jobId,
    status: finalStatus,
    results,
    cleanupPending: pendingCount(state, results),
  };
}
