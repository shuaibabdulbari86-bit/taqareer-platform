import crypto from 'node:crypto';
import { Client, Storage } from 'node-appwrite';
import { InputFile } from 'node-appwrite/file';
import { createCleanupJobStore, executeCleanupJob, isAppwriteNotFoundError } from './cleanup-jobs.js';
import { deleteReportFromStorageSafely } from './report-delete.js';
import { createTrackedFile, createUploadTracker } from './upload-rollback.js';

const PROJECT_ID = process.env.APPWRITE_PROJECT_ID || process.env.APPWRITE_FUNCTION_PROJECT_ID;
const ENDPOINT = process.env.APPWRITE_ENDPOINT || process.env.APPWRITE_FUNCTION_API_ENDPOINT;
const BUCKET_ID = process.env.EVIDENCE_BUCKET_ID || 'reports-evidence';
const MAX_FILE_BYTES = 50_000_000;
const MAX_FILES_PER_UPLOAD = 20;
const MAX_TOTAL_UPLOAD_BYTES = 100_000_000;
const MAX_REQUEST_BYTES = MAX_TOTAL_UPLOAD_BYTES + 2_000_000;

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}
const MIME_BY_EXTENSION = {
  jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', gif: 'image/gif', webp: 'image/webp', bmp: 'image/bmp',
  mp4: 'video/mp4', webm: 'video/webm', mov: 'video/quicktime', m4v: 'video/x-m4v', avi: 'video/x-msvideo',
  mp3: 'audio/mpeg', wav: 'audio/wav', m4a: 'audio/mp4', ogg: 'audio/ogg',
  pdf: 'application/pdf', doc: 'application/msword',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  xls: 'application/vnd.ms-excel',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', zip: 'application/zip', json: 'application/json'
};
const ALLOWED_EXTENSIONS = new Set([
  'jpg', 'jpeg', 'png', 'gif', 'webp', 'bmp',
  'mp4', 'webm', 'mov', 'm4v', 'avi',
  'mp3', 'wav', 'm4a', 'ogg',
  'pdf', 'doc', 'docx', 'xls', 'xlsx', 'zip', 'json'
]);

function publicOrigin(req, url) {
  const protoHeader = (req?.headers?.get?.('x-forwarded-proto') || '').split(',')[0].trim().toLowerCase();
  const hostHeader = (req?.headers?.get?.('x-forwarded-host') || req?.headers?.get?.('host') || url.host).split(',')[0].trim();
  const isLocal = /^(localhost|127\.0\.0\.1)(:\d+)?$/i.test(hostHeader);
  const proto = (protoHeader === 'https' || protoHeader === 'http')
    ? protoHeader
    : (isLocal ? url.protocol.replace(':', '') : 'https');
  return `${proto}://${hostHeader}`;
}

function corsOriginFor(req) {
  const configured = (process.env.ALLOWED_ORIGINS || '')
    .split(',').map((item) => item.trim()).filter(Boolean);
  if (!configured.length) return { 'Access-Control-Allow-Origin': '*' };
  const origin = req?.headers?.get?.('origin') || '';
  if (origin && configured.includes(origin)) {
    return { 'Access-Control-Allow-Origin': origin, 'Vary': 'Origin' };
  }
  return { 'Access-Control-Allow-Origin': configured[0], 'Vary': 'Origin' };
}

function response(body, status = 200, headers = {}, req = null) {
  return new Response(body, {
    status,
    headers: {
      ...corsOriginFor(req),
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
      'Access-Control-Max-Age': '86400',
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'no-referrer',
      ...headers,
    },
  });
}

function json(data, status = 200, req = null) {
  return response(JSON.stringify(data), status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  }, req);
}

function cleanText(value, max = 160) {
  return String(value || '').replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, max);
}

function cleanName(value) {
  const leaf = String(value || 'evidence-file').split(/[\\/]/).pop();
  return leaf.replace(/[\u0000-\u001f\u007f]/g, '').replace(/[<>:"|?*]/g, '_').slice(0, 180) || 'evidence-file';
}

function getExtension(name) {
  const match = /\.([a-z0-9]{1,12})$/i.exec(name);
  return match ? match[1].toLowerCase() : '';
}

function inferKind(name, mime) {
  const ext = getExtension(name);
  if (['jpg','jpeg','png','gif','webp','bmp'].includes(ext)) return 'img';
  if (['mp4','webm','mov','m4v','avi'].includes(ext)) return 'vid';
  if (ext === 'pdf') return 'pdf';
  if (['mp3','wav','m4a','ogg'].includes(ext)) return 'aud';
  return 'doc';
}

function detectRasterImageMime(buf) {
  if (!buf || buf.length < 2) return '';
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'image/jpeg';
  if (buf.length >= 8 && buf.subarray(0, 8).toString('hex') === '89504e470d0a1a0a') return 'image/png';
  if (buf.length >= 6 && (buf.subarray(0, 6).toString('ascii') === 'GIF87a' || buf.subarray(0, 6).toString('ascii') === 'GIF89a')) return 'image/gif';
  if (buf.length >= 12 && buf.subarray(0, 4).toString('ascii') === 'RIFF' && buf.subarray(8, 12).toString('ascii') === 'WEBP') return 'image/webp';
  if (buf.subarray(0, 2).toString('hex') === '424d') return 'image/bmp';
  return '';
}

function matchesMagicBytes(buf, ext) {
  if (!buf || !buf.length) return false;
  const h4 = buf.length >= 4 ? buf.subarray(0, 4).toString('hex') : '';
  const ascii4 = buf.length >= 4 ? buf.subarray(0, 4).toString('ascii') : '';
  if (['jpg', 'jpeg', 'png', 'gif', 'webp', 'bmp'].includes(ext)) {
    return Boolean(detectRasterImageMime(buf));
  }
  if (ext === 'pdf') return buf.length >= 5 && buf.subarray(0, 5).toString('ascii') === '%PDF-';
  if (ext === 'mp4' || ext === 'mov' || ext === 'm4v' || ext === 'm4a') {
    if (buf.length < 8) return false;
    const box = buf.subarray(4, 8).toString('ascii');
    return ['ftyp', 'moov', 'mdat', 'wide', 'free', 'skip'].includes(box);
  }
  if (ext === 'webm') return h4 === '1a45dfa3';
  if (ext === 'avi') return buf.length >= 12 && ascii4 === 'RIFF' && buf.subarray(8, 12).toString('ascii') === 'AVI ';
  if (ext === 'wav') return buf.length >= 12 && ascii4 === 'RIFF' && buf.subarray(8, 12).toString('ascii') === 'WAVE';
  if (ext === 'ogg') return ascii4 === 'OggS';
  if (ext === 'mp3') {
    if (buf.length >= 3 && buf.subarray(0, 3).toString('ascii') === 'ID3') return true;
    return buf.length >= 2 && buf[0] === 0xff && (buf[1] & 0xe0) === 0xe0;
  }
  if (ext === 'zip' || ext === 'docx' || ext === 'xlsx') {
    return h4 === '504b0304' || h4 === '504b0506' || h4 === '504b0708';
  }
  if (ext === 'doc' || ext === 'xls') {
    const h8 = buf.length >= 8 ? buf.subarray(0, 8).toString('hex') : '';
    if (h8 === 'd0cf11e0a1b11ae1') return true; // OLE2 binary
    if (h4 === '504b0304') return true; // OOXML saved with legacy extension
    const head = buf.subarray(0, 64).toString('utf8').trimStart();
    return head.startsWith('{\\rtf') || head.startsWith('<?xml');
  }
  if (ext === 'json') {
    try { JSON.parse(buf.toString('utf8')); return true; } catch { return false; }
  }
  return false;
}

function manifestIdFor(token) {
  return crypto.createHash('sha256').update(`reports-evidence:${token}`).digest('hex').slice(0, 32);
}

function manifestAuxiliaryId(kind, manifestId) {
  return crypto.createHash('sha256').update(`reports-evidence:manifest:${kind}:${manifestId}`).digest('hex').slice(0, 32);
}

function manifestAuxiliaryName(kind, manifestId) {
  return `report-${manifestId.slice(0, 8)}-manifest.${kind}.json`;
}

function evidenceFileId() {
  // node-appwrite@32.5.0's ID.unique() is the `unique()` server sentinel; it
  // does not give this function the final ID needed for an ambiguous rollback.
  // A 32-character hexadecimal custom UID is within Appwrite's UID constraints.
  return crypto.randomBytes(16).toString('hex');
}

function newSecret() {
  return crypto.randomBytes(32).toString('base64url');
}

function hashSecret(secret) {
  return crypto.createHash('sha256').update(String(secret)).digest('hex');
}

function safeEqual(a, b) {
  const left = Buffer.from(String(a || ''), 'hex');
  const right = Buffer.from(String(b || ''), 'hex');
  return left.length === right.length && left.length > 0 && crypto.timingSafeEqual(left, right);
}

function isOwnerAdmin(secret) {
  const configured = process.env.OWNER_ADMIN_TOKEN || '';
  return configured.length >= 32 && String(secret || '').length >= 32
    && safeEqual(hashSecret(secret), hashSecret(configured));
}

async function readJsonBody(req) {
  const rawText = await req.text();
  if (!rawText || !rawText.trim()) return {};
  let parsed;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw new HttpError(400, 'تعذّر قراءة بيانات الطلب (صيغة JSON غير صالحة).');
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new HttpError(400, 'بيانات الطلب يجب أن تكون كائن JSON صالح.');
  }
  return parsed;
}

function makeClient(req) {
  const key = req.headers.get('x-appwrite-key');
  if (!PROJECT_ID || !ENDPOINT || !key) throw new Error('Function Appwrite credentials are unavailable');
  const client = new Client().setEndpoint(ENDPOINT).setProject(PROJECT_ID).setKey(key);
  return { client, storage: new Storage(client), key };
}

async function fetchStoredFileResponse(fileId, key, range = '') {
  const url = `${ENDPOINT.replace(/\/$/, '')}/storage/buckets/${encodeURIComponent(BUCKET_ID)}/files/${encodeURIComponent(fileId)}/download?project=${encodeURIComponent(PROJECT_ID)}`;
  const headers = { 'X-Appwrite-Project': PROJECT_ID, 'X-Appwrite-Key': key };
  if (range) headers.Range = range;
  return fetch(url, { headers });
}

async function downloadStoredFile(fileId, key) {
  const result = await fetchStoredFileResponse(fileId, key);
  if (!result.ok) {
    if (result.status === 404) return null;
    throw new Error(`Storage download failed (${result.status})`);
  }
  return Buffer.from(await result.arrayBuffer());
}

function createDurableCleanupStore(storage, key) {
  return createCleanupJobStore({
    storage,
    bucketId: BUCKET_ID,
    inputFile: (bytes, name) => InputFile.fromBuffer(bytes, name),
    readEventFile: (fileId) => downloadStoredFile(fileId, key),
  });
}

async function listManifestReferences(storage, key, { strict = false } = {}) {
  const references = [];
  let offset = 0;
  let seenFiles = 0;
  while (true) {
    const page = await storage.listFiles({ bucketId: BUCKET_ID, search: 'manifest', limit: 100, offset });
    const pageFiles = Array.isArray(page) ? page : (page?.files || []);
    seenFiles += pageFiles.length;
    for (const file of pageFiles) {
      if (!/-manifest\.json$/i.test(file.name || '')) continue;
      const manifestId = file.$id || file.id;
      await recoverManifestReplacement(storage, manifestId, key);
      const bytes = await downloadStoredFile(manifestId, key);
      if (!bytes) {
        if (strict) {
          throw new Error(`Could not read manifest ${manifestId} during cleanup ownership verification`);
        }
        continue;
      }
      try {
        const manifest = JSON.parse(bytes.toString('utf8'));
        if (manifest?.version === 1 && Array.isArray(manifest.files)) {
          references.push({ manifestId, files: manifest.files });
        }
      } catch (error) {
        const readError = new Error(`Could not parse manifest ${manifestId} during cleanup ownership verification`);
        readError.cause = error;
        throw readError;
      }
    }
    const total = Number(page?.total);
    if (!pageFiles.length || (Number.isFinite(total) && seenFiles >= total) || pageFiles.length < 100) break;
    offset += pageFiles.length;
  }
  return references;
}

async function readLatestCleanupManifest(storage, key, manifestId) {
  if (!/^[a-f0-9]{32}$/.test(String(manifestId || ''))) {
    throw new Error('Cleanup Job has no valid original report manifest binding');
  }
  await recoverManifestReplacement(storage, manifestId, key);
  try {
    await storage.getFile({ bucketId: BUCKET_ID, fileId: manifestId });
  } catch (error) {
    if (isAppwriteNotFoundError(error)) return { exists: false, manifest: null };
    throw error;
  }
  const bytes = await downloadStoredFile(manifestId, key);
  if (!bytes) throw new Error(`Could not read original report manifest ${manifestId}`);
  let manifest;
  try {
    manifest = JSON.parse(bytes.toString('utf8'));
  } catch (error) {
    const readError = new Error(`Could not parse original report manifest ${manifestId}`);
    readError.cause = error;
    throw readError;
  }
  if (!manifest || manifest.version !== 1 || !Array.isArray(manifest.files)) {
    throw new Error(`Original report manifest ${manifestId} is invalid`);
  }
  return { exists: true, manifest };
}

function reportCleanupOwnership({ storage, key, manifestId, files }) {
  const expectedEvidenceIds = new Set(files.map((file) => file.id));
  return async (target, jobState = null) => {
    if (jobState) {
      const jobTarget = jobState.targets?.find((item) => item.id === target.id);
      if (!jobTarget || jobTarget.ownership?.reportId !== manifestId) return { owned: false, notOwned: true };
    }
    try {
      await storage.getFile({ bucketId: BUCKET_ID, fileId: target.id });
    } catch (error) {
      if (isAppwriteNotFoundError(error)) return { owned: false, absent: true };
      throw error;
    }
    if (target.role === 'manifest') return { owned: target.id === manifestId };
    if (!expectedEvidenceIds.has(target.id)) return { owned: false, notOwned: true };
    // Re-read all manifests for the final ownership decision. A scan from an
    // earlier preflight is not evidence for a destructive operation.
    const references = await listManifestReferences(storage, key);
    const shared = references.some((reference) => reference.manifestId !== manifestId
      && reference.files.some((file) => file.id === target.id));
    return shared ? { owned: false, notOwned: true } : { owned: true };
  };
}

function savedCleanupOwnership({ storage, key }) {
  return async (target, jobState) => {
    const jobTarget = jobState?.targets?.find((item) => item.id === target.id);
    if (!jobTarget || !jobTarget.ownership || jobTarget.ownership.reportId !== jobState.reportId
      || jobTarget.cleanupJobId !== jobState.jobId
      || jobTarget.originalReportId !== jobState.reportId
      || jobTarget.originalManifestId !== jobState.manifestId) {
      return { owned: false, notOwned: true };
    }
    try {
      await storage.getFile({ bucketId: BUCKET_ID, fileId: target.id });
    } catch (error) {
      if (isAppwriteNotFoundError(error)) return { owned: false, absent: true };
      throw error;
    }
    if (target.role === 'manifest') {
      return { owned: target.id === jobState.manifestId && jobTarget.ownership.ownerType === 'report-manifest' };
    }
    if (jobState.operation === 'upload-rollback') {
      if (jobTarget.cleanupOperation !== 'upload-rollback'
        || jobTarget.ownership.ownerType !== 'upload-operation') {
        return { owned: false, blocked: true, error: new Error('Upload rollback target binding is invalid') };
      }
      try {
        const latest = await readLatestCleanupManifest(storage, key, jobState.manifestId);
        const references = await listManifestReferences(storage, key, { strict: true });
        const referencedByLatest = latest.manifest?.files.some((file) => file.id === target.id) || false;
        const referencedByAnyReport = references.some((reference) =>
          reference.files.some((file) => file.id === target.id));
        if (referencedByLatest || referencedByAnyReport) {
          return {
            owned: false,
            preserved: true,
            result: { reason: 'manifest-reference', reportId: jobState.reportId },
          };
        }
        return { owned: true };
      } catch (error) {
        return { owned: false, blocked: true, error };
      }
    }
    if (!jobState.operation?.includes('report') && jobState.operation !== 'replace-old-files-cleanup') {
      return { owned: false, notOwned: true };
    }
    // The deleted report's manifest may be gone. Only other currently stored
    // manifests are consulted for sharing; the target list comes from the Job.
    const references = await listManifestReferences(storage, key);
    const shared = references.some((reference) => reference.manifestId !== jobState.manifestId
      && reference.files.some((file) => file.id === target.id));
    return shared ? { owned: false, notOwned: true } : { owned: true };
  };
}

function cleanupAuthorizationAllowed(job, credential) {
  if (isOwnerAdmin(credential)) return true;
  const authorization = job?.authorization;
  return authorization?.type === 'owner'
    && typeof authorization.ownerHash === 'string'
    && safeEqual(authorization.ownerHash, hashSecret(credential));
}

async function verifyCleanupTargetAbsent(storage, target) {
  try {
    await storage.getFile({ bucketId: BUCKET_ID, fileId: target.id });
    return false;
  } catch (error) {
    if (isAppwriteNotFoundError(error)) return true;
    throw error;
  }
}

async function handleCleanupJobRetry(req, jobId) {
  const body = await readJsonBody(req);
  if (Object.prototype.hasOwnProperty.call(body, 'fileIds') || Object.prototype.hasOwnProperty.call(body, 'targets')) {
    return json({ error: 'لا يمكن تحديد ملفات أو أهداف الاستعادة من الطلب.' }, 400, req);
  }
  const credential = cleanText(body.ownerToken || body.adminToken, 120);
  const { storage, key } = makeClient(req);
  const cleanupStore = createDurableCleanupStore(storage, key);
  let job;
  try {
    job = await cleanupStore.loadJob(jobId);
  } catch (error) {
    return json({ error: error.message || 'تعذّر قراءة سجل عملية التنظيف.', cleanupJobId: jobId }, 502, req);
  }
  if (!job) return json({ error: 'cleanup_job_not_found' }, 404, req);
  if (!cleanupAuthorizationAllowed(job, credential)) {
    return json({ error: 'غير مخول لاستعادة عملية التنظيف.' }, 403, req);
  }
  try {
    const result = await executeCleanupJob({
      jobStore: cleanupStore,
      jobId,
      // Targets are deliberately omitted: executeCleanupJob uses only the
      // immutable target snapshot restored from this Job.
      blockOnUnowned: true,
      reconcileBeforeDelete: true,
      verifyOwnership: savedCleanupOwnership({ storage, key }),
      deleteTarget: (target) => storage.deleteFile({ bucketId: BUCKET_ID, fileId: target.id }),
      verifyAbsent: (target) => verifyCleanupTargetAbsent(storage, target),
    });
    return json({ ok: true, cleanupJobId: jobId, ...cleanupResultSummary(result), status: result.status }, 200, req);
  } catch (error) {
    return json({
      error: error.message || 'تعذّرت استعادة عملية التنظيف.',
      cleanupJobId: jobId,
      retryable: true,
    }, error instanceof HttpError ? error.status : 502, req);
  }
}

async function readStorageBytes(storage, fileId, key) {
  if (key) return downloadStoredFile(fileId, key);
  if (typeof storage?.getFileDownload !== 'function') return null;
  try {
    return Buffer.from(await storage.getFileDownload({ bucketId: BUCKET_ID, fileId }));
  } catch (error) {
    if (isAppwriteNotFoundError(error)) return null;
    throw error;
  }
}

function equalBytes(left, right) {
  return Buffer.isBuffer(left) && Buffer.isBuffer(right) && left.equals(right);
}

function manifestSha(bytes) {
  return crypto.createHash('sha256').update(bytes).digest('hex');
}

function validManifestBytes(bytes) {
  if (!bytes) return false;
  try {
    const parsed = JSON.parse(bytes.toString('utf8'));
    return parsed?.version === 1 && Array.isArray(parsed.files);
  } catch {
    return false;
  }
}

async function deleteManifestAuxiliary(storage, fileId) {
  try {
    await storage.deleteFile({ bucketId: BUCKET_ID, fileId });
  } catch (error) {
    if (!isAppwriteNotFoundError(error)) return;
  }
}

async function putVerifiedManifestFile(storage, fileId, bytes, name, key) {
  const existing = await readStorageBytes(storage, fileId, key);
  if (existing) {
    if (equalBytes(existing, bytes)) return;
    throw new Error(`Manifest protocol file ${fileId} contains unexpected content`);
  }
  let createError = null;
  try {
    await storage.createFile({ bucketId: BUCKET_ID, fileId, file: InputFile.fromBuffer(bytes, name) });
  } catch (error) {
    createError = error;
  }
  const stored = await readStorageBytes(storage, fileId, key);
  if (equalBytes(stored, bytes)) return;
  throw createError || new Error(`Manifest protocol file ${fileId} could not be verified`);
}

async function recoverManifestReplacement(storage, manifestId, key) {
  if (!storage) return null;
  const backupId = manifestAuxiliaryId('backup', manifestId);
  const candidateId = manifestAuxiliaryId('candidate', manifestId);
  const markerId = manifestAuxiliaryId('marker', manifestId);
  const canonical = await readStorageBytes(storage, manifestId, key);
  const backup = await readStorageBytes(storage, backupId, key);
  const candidate = await readStorageBytes(storage, candidateId, key);
  const markerBytes = await readStorageBytes(storage, markerId, key);

  if (!markerBytes) {
    if (canonical) {
      // An orphaned candidate/backup means the process stopped before the
      // protocol marker was durable. The canonical manifest is still the
      // authoritative version, so remove only the protocol artifacts.
      await deleteManifestAuxiliary(storage, backupId);
      await deleteManifestAuxiliary(storage, candidateId);
      return canonical;
    }
    if (validManifestBytes(candidate)) {
      await putVerifiedManifestFile(storage, manifestId, candidate, `report-${manifestId.slice(0, 8)}-manifest.json`, key);
      await deleteManifestAuxiliary(storage, backupId);
      await deleteManifestAuxiliary(storage, candidateId);
      return candidate;
    }
    if (validManifestBytes(backup)) {
      await putVerifiedManifestFile(storage, manifestId, backup, `report-${manifestId.slice(0, 8)}-manifest.json`, key);
      await deleteManifestAuxiliary(storage, backupId);
      return backup;
    }
    return null;
  }

  let marker;
  try { marker = JSON.parse(markerBytes.toString('utf8')); } catch { throw new Error(`Manifest replacement marker ${markerId} is invalid`); }
  if (marker?.manifestId !== manifestId || !marker.previousSha256 || !marker.nextSha256) {
    throw new Error(`Manifest replacement marker ${markerId} is invalid`);
  }
  const previousValid = validManifestBytes(backup) && manifestSha(backup) === marker.previousSha256;
  const nextValid = validManifestBytes(candidate) && manifestSha(candidate) === marker.nextSha256;
  if (!previousValid && !nextValid) throw new Error(`Manifest replacement ${manifestId} has no recoverable version`);

  if (canonical && manifestSha(canonical) === marker.nextSha256) {
    await deleteManifestAuxiliary(storage, backupId);
    await deleteManifestAuxiliary(storage, candidateId);
    await deleteManifestAuxiliary(storage, markerId);
    return canonical;
  }
  if (nextValid) {
    if (canonical) await deleteManifestAuxiliary(storage, manifestId);
    await putVerifiedManifestFile(storage, manifestId, candidate, `report-${manifestId.slice(0, 8)}-manifest.json`, key);
    const verified = await readStorageBytes(storage, manifestId, key);
    if (!equalBytes(verified, candidate)) throw new Error(`Manifest replacement ${manifestId} could not verify its new canonical version`);
    await deleteManifestAuxiliary(storage, backupId);
    await deleteManifestAuxiliary(storage, candidateId);
    await deleteManifestAuxiliary(storage, markerId);
    return verified;
  }
  if (!canonical) {
    await putVerifiedManifestFile(storage, manifestId, backup, `report-${manifestId.slice(0, 8)}-manifest.json`, key);
    await deleteManifestAuxiliary(storage, markerId);
    return backup;
  }
  throw new Error(`Manifest replacement ${manifestId} is inconsistent and was not changed`);
}

async function readManifestWithBytes(token, key, storage = null) {
  const manifestId = manifestIdFor(token);
  if (storage) await recoverManifestReplacement(storage, manifestId, key);
  if (!/^[A-Za-z0-9_-]{40,50}$/.test(token)) return null;
  const bytes = await downloadStoredFile(manifestId, key);
  if (!bytes) return null;
  let manifest;
  try { manifest = JSON.parse(bytes.toString('utf8')); } catch { return null; }
  if (!manifest || manifest.version !== 1 || manifest.shareTokenHash !== hashSecret(token) || (manifest.shareToken && manifest.shareToken !== token)) return null;
  if (!Array.isArray(manifest.files)) manifest.files = [];
  return { manifest, bytes };
}

async function readManifest(token, key, storage = null) {
  const loaded = await readManifestWithBytes(token, key, storage);
  return loaded ? loaded.manifest : null;
}

// Admin-only access to legacy manifests whose original share token was not stored in the manifest.
// The 32-character manifest ID is never exposed by the public routes; every use is guarded by OWNER_ADMIN_TOKEN.
async function readManifestByIdWithBytes(manifestId, key, storage = null) {
  if (!/^[a-f0-9]{32}$/.test(String(manifestId || ''))) return null;
  if (storage) await recoverManifestReplacement(storage, manifestId, key);
  const bytes = await downloadStoredFile(manifestId, key);
  if (!bytes) return null;
  let manifest;
  try { manifest = JSON.parse(bytes.toString('utf8')); } catch { return null; }
  if (!manifest || manifest.version !== 1 || !Array.isArray(manifest.files)) return null;
  if (!manifest.shareTokenHash || !/^[a-f0-9]{64}$/.test(String(manifest.shareTokenHash))) return null;
  return { manifest, bytes };
}

async function readManifestById(manifestId, key, storage = null) {
  const loaded = await readManifestByIdWithBytes(manifestId, key, storage);
  return loaded ? loaded.manifest : null;
}

async function saveManifestById(storage, manifestId, manifest, previousBytes = null, key = '') {
  if (!/^[a-f0-9]{32}$/.test(String(manifestId || ''))) throw new Error('Invalid manifest identifier');
  const buffer = Buffer.from(JSON.stringify(manifest), 'utf8');
  const name = `report-${manifestId.slice(0, 8)}-manifest.json`;
  await recoverManifestReplacement(storage, manifestId, key);
  if (!previousBytes) {
    await putVerifiedManifestFile(storage, manifestId, buffer, name, key);
    return;
  }
  const current = await readStorageBytes(storage, manifestId, key);
  if (!equalBytes(current, previousBytes)) throw new Error('Manifest changed before it could be safely replaced');
  const backupId = manifestAuxiliaryId('backup', manifestId);
  const candidateId = manifestAuxiliaryId('candidate', manifestId);
  const markerId = manifestAuxiliaryId('marker', manifestId);
  const marker = Buffer.from(JSON.stringify({
    version: 1,
    manifestId,
    previousSha256: manifestSha(previousBytes),
    nextSha256: manifestSha(buffer),
  }), 'utf8');
  await putVerifiedManifestFile(storage, backupId, previousBytes, manifestAuxiliaryName('backup', manifestId), key);
  await putVerifiedManifestFile(storage, candidateId, buffer, manifestAuxiliaryName('candidate', manifestId), key);
  await putVerifiedManifestFile(storage, markerId, marker, manifestAuxiliaryName('marker', manifestId), key);
  try {
    await storage.deleteFile({ bucketId: BUCKET_ID, fileId: manifestId });
  } catch (error) {
    const recovered = await recoverManifestReplacement(storage, manifestId, key);
    if (equalBytes(recovered, buffer)) return;
    throw error;
  }
  try {
    await putVerifiedManifestFile(storage, manifestId, buffer, name, key);
  } catch (error) {
    await recoverManifestReplacement(storage, manifestId, key);
    throw error;
  }
  const verified = await readStorageBytes(storage, manifestId, key);
  if (!equalBytes(verified, buffer)) throw new Error('Manifest replacement was not verified after creation');
  await deleteManifestAuxiliary(storage, backupId);
  await deleteManifestAuxiliary(storage, candidateId);
  await deleteManifestAuxiliary(storage, markerId);
}

async function saveManifest(storage, token, manifest, previousBytes = null, key = '') {
  await saveManifestById(storage, manifestIdFor(token), manifest, previousBytes, key);
}

async function legacyRollbackHelperDisabled(storage, key, files, commit) {
  const backups = await Promise.all(files.map(async (file) => ({ file, bytes: await downloadStoredFile(file.id, key) })));
  if (backups.some((item) => !item.bytes)) throw new HttpError(502, 'تعذّر التحقق من نسخة إحدى الشواهد قبل حذفها.');
  const deleted = [];
  try {
    for (const item of backups) {
      try {
        throw new Error('Legacy rollback deletion helper is disabled; use executeCleanupJob.');
        deleted.push(item);
      } catch (error) {
        // A connection can fail after Appwrite has completed the deletion.
        // Check the file before deciding whether it needs rollback.
        let stillStored;
        try {
          stillStored = await downloadStoredFile(item.file.id, key);
        } catch {
          deleted.push(item);
          throw new Error('Could not verify a file after an uncertain Appwrite deletion.');
        }
        if (!stillStored) deleted.push(item);
        throw error;
      }
    }
    await commit();
  } catch (error) {
    const restored = await Promise.allSettled(deleted.map((item) =>
      storage.createFile({ bucketId: BUCKET_ID, fileId: item.file.id, file: InputFile.fromBuffer(item.bytes, cleanName(item.file.name || 'evidence-file')) })
    ));
    if (restored.some((result) => result.status === 'rejected')) {
      throw new HttpError(502, 'تعذّر تأكيد الحذف أو استعادة كل الشواهد؛ لم يُؤكَّد الحذف في المحرر. راجع التقرير قبل إعادة المحاولة.');
    }
    throw error;
  }
}

function cleanupResultSummary(result) {
  const results = result?.results || [];
  const remainingFileIds = results
    .filter((item) => ['failed', 'blocked', 'notOwned'].includes(item.status))
    .map((item) => item.fileId);
  return {
    results,
    remainingFileIds,
    cleanupPending: result?.cleanupPending || 0,
    storageDeleted: result?.status === 'completed' && remainingFileIds.length === 0,
  };
}

async function verifyCleanupOwnershipBeforeManifestSave({ cleanupStore, cleanupJobId, files, verifyOwnership }) {
  const results = [];
  for (const file of files) {
    let verification;
    try {
      verification = await verifyOwnership(file);
    } catch (error) {
      verification = { owned: false, blocked: true, error };
    }
    if (verification?.absent) {
      results.push({ fileId: file.id, status: 'absent' });
    } else if (!verification?.owned) {
      results.push({ fileId: file.id, status: verification?.notOwned ? 'notOwned' : 'blocked' });
    }
  }
  if (results.some((result) => result.status !== 'absent')) {
    await cleanupStore.record(cleanupJobId, 'blocked', { results });
    throw new HttpError(403, 'لا يحق لك حذف ملف لا يملكه هذا التقرير.');
  }
}

async function verifyAbsentFromStorage(fileId, key) {
  return !(await downloadStoredFile(fileId, key));
}

async function handleReportUpdate(req, token) {
  const body = await readJsonBody(req);
  const { storage, key } = makeClient(req);
  const loaded = await readManifestWithBytes(token, key, storage);
  const manifest = loaded ? loaded.manifest : null;
  if (!manifest || !body.ownerToken || !safeEqual(manifest.ownerHash, hashSecret(body.ownerToken))) {
    return json({ error: 'غير مصرح بتعديل هذا التقرير.' }, 403, req);
  }
  const previousBytes = loaded.bytes;
  let removed = [];
  if (body.action === 'delete_report') {
    removed = manifest.files.slice();
    const manifestId = manifestIdFor(token);
    const cleanupStore = createDurableCleanupStore(storage, key);
    const cleanupFiles = [
      { id: manifestId, role: 'manifest', name: `manifest-${manifestId}`, ownership: { ownerType: 'report-manifest', reportId: manifestId } },
      ...removed.map((file) => ({ ...file, ownership: { ownerType: 'report', reportId: manifestId } })),
    ];
    let cleanupJob;
    try {
      cleanupJob = await cleanupStore.createJob({
        operation: 'report-delete',
        reportId: manifestId,
        manifestId,
        files: cleanupFiles,
        ownership: { ownerType: 'report-manifest', reportId: manifestId },
        authorization: { type: 'owner', ownerHash: manifest.ownerHash },
      });
      const result = await deleteReportFromStorageSafely({
        storage,
        bucketId: BUCKET_ID,
        manifestId,
        key,
        files: removed,
        downloadStoredFile,
        cleanupJobStore: cleanupStore,
        cleanupJobId: cleanupJob.jobId,
        verifyOwnership: reportCleanupOwnership({ storage, key, manifestId, files: removed }),
      });
      const summary = cleanupResultSummary(result);
      return json({ ok: true, deletedReport: true, removed: removed.length, ...summary, cleanupJobId: cleanupJob.jobId }, 200, req);
    } catch (error) {
      return json({ error: error.message || 'تعذّر حذف التقرير من Appwrite.' }, error instanceof HttpError ? error.status : 502, req);
    }
  }
  if (body.action === 'delete_file' || body.action === 'delete_all') {
    if (body.action === 'delete_file') {
      const fileId = cleanText(body.fileId, 64);
      const file = manifest.files.find((item) => item.id === fileId);
      if (!file) return json({ error: 'الشاهد غير موجود.' }, 404, req);
      removed = [file];
      manifest.files = manifest.files.filter((item) => item.id !== fileId);
    } else {
      removed = manifest.files.slice();
      manifest.files = [];
    }
    manifest.shareToken = token;
    manifest.updatedAt = new Date().toISOString();
    try {
      const manifestId = manifestIdFor(token);
      const cleanupStore = createDurableCleanupStore(storage, key);
      const cleanupJob = await cleanupStore.createJob({
        operation: 'report-delete',
        reportId: manifestId,
        manifestId,
        files: removed.map((file) => ({
          id: file.id,
          role: 'evidence',
          name: file.name || 'evidence-file',
          size: Number(file.size) || 0,
          ownership: { ownerType: 'report', reportId: manifestId },
        })),
        ownership: { ownerType: 'report', reportId: manifestId },
        authorization: { type: 'owner', ownerHash: manifest.ownerHash },
      });
      const verify = reportCleanupOwnership({ storage, key, manifestId, files: removed });
      const targetMap = new Map();
      for (const file of removed) {
        targetMap.set(file.id, file);
      }
      await verifyCleanupOwnershipBeforeManifestSave({
        cleanupStore,
        cleanupJobId: cleanupJob.jobId,
        files: removed.map((file) => ({ id: file.id, role: 'evidence' })),
        verifyOwnership: verify,
      });
      await saveManifest(storage, token, manifest, previousBytes, key);
      const cleanupResult = await executeCleanupJob({
        jobStore: cleanupStore,
        jobId: cleanupJob.jobId,
        targets: removed.map((file) => ({ id: file.id, role: 'evidence' })),
        blockOnUnowned: true,
        verifyOwnership: async (target, state) => {
          const file = targetMap.get(target.id);
          if (!file) return { owned: false, notOwned: true };
          return verify({ id: target.id, role: 'evidence' }, state);
        },
        deleteTarget: (target) => storage.deleteFile({ bucketId: BUCKET_ID, fileId: target.id }),
        verifyAbsent: (target) => verifyAbsentFromStorage(target.id, key),
      });
      const summary = cleanupResultSummary(cleanupResult);
      return json({ ok: true, files: manifest.files.length, removed: removed.length, ...summary, deletedFileId: removed.length === 1 ? removed[0].id : undefined, updatedAt: manifest.updatedAt, cleanupJobId: cleanupJob.jobId }, 200, req);
    } catch (error) {
      if (error instanceof HttpError) throw error;
      return json({ error: error.message || 'تعذّر حذف الشواهد من التخزين السحابي.' }, error instanceof HttpError ? error.status : 502, req);
    }
  }
  manifest.title = cleanText(body.title, 140) || 'شواهد التقرير';
  manifest.school = cleanText(body.school, 140);
  manifest.type = cleanText(body.type, 100);
  manifest.date = cleanText(body.date, 40);
  manifest.shareToken = token;
  manifest.updatedAt = new Date().toISOString();
  await saveManifest(storage, token, manifest, previousBytes, key);
  return json({ ok: true, title: manifest.title, files: manifest.files.length, removed: 0, cleanupPending: 0, updatedAt: manifest.updatedAt }, 200, req);
}

async function listBucketFiles(key, cursor = '') {
  const params = new URLSearchParams();
  params.set('search', 'manifest'); // Only list manifest records, not evidence binaries.
  params.append('queries[]', JSON.stringify({ method: 'limit', values: [50] }));
  if (cursor && /^[A-Za-z0-9._-]{1,64}$/.test(cursor)) {
    params.append('queries[]', JSON.stringify({ method: 'cursorAfter', values: [cursor] }));
  }
  const response0 = await fetch(`${ENDPOINT.replace(/\/$/, '')}/storage/buckets/${encodeURIComponent(BUCKET_ID)}/files?${params}`, {
    headers: { 'X-Appwrite-Project': PROJECT_ID, 'X-Appwrite-Key': key },
  });
  if (!response0.ok) throw new Error(`Storage listing failed (${response0.status})`);
  const data = await response0.json();
  const files = Array.isArray(data.files) ? data.files : [];
  const nextCursor = files.length === 50 ? String(files[files.length - 1]?.$id || '') : '';
  if (cursor && nextCursor === cursor) throw new Error('Storage pagination did not advance; refusing to return an incomplete owner report list.');
  return { files, nextCursor, total: Number(data.total) || 0 };
}

async function handleAdminReports(req) {
  const body = await readJsonBody(req);
  if (!process.env.OWNER_ADMIN_TOKEN) return json({ error: 'لم يتم تفعيل صلاحيات المالك بعد. أضف OWNER_ADMIN_TOKEN إلى متغيرات الدالة في Appwrite.' }, 503);
  if (!isOwnerAdmin(body.ownerToken)) return json({ error: 'بيانات دخول المالك غير صحيحة.' }, 403);
  const { key } = makeClient(req);
  const knownTokens = Array.isArray(body.knownTokens)
    ? body.knownTokens.filter((token) => typeof token === 'string' && /^[A-Za-z0-9_-]{40,50}$/.test(token)).slice(0, 500)
    : [];
  const tokenByHash = new Map(knownTokens.map((token) => [hashSecret(token), token]));
  const page = await listBucketFiles(key, cleanText(body.cursor, 64));
  const candidates = page.files.filter((file) => /-manifest\.json$/i.test(file.name || ''));
  const reports = [];
  for (let index = 0; index < candidates.length; index += 10) {
    const batch = candidates.slice(index, index + 10);
    const parsed = await Promise.all(batch.map(async (candidate) => {
      try {
        const bytes = await downloadStoredFile(candidate.$id, key);
        if (!bytes) return null;
        const manifest = JSON.parse(bytes.toString('utf8'));
        if (!manifest || manifest.version !== 1 || !Array.isArray(manifest.files)) return null;
        const storedToken = manifest.shareToken && manifest.shareTokenHash === hashSecret(manifest.shareToken) ? manifest.shareToken : '';
        const token = storedToken || tokenByHash.get(manifest.shareTokenHash) || '';
        const tokenValid = token && manifest.shareTokenHash === hashSecret(token);
        return {
          manifestId: candidate.$id,
          token: tokenValid ? token : '',
          legacy: !tokenValid,
          title: cleanText(manifest.title, 140) || 'شواهد التقرير',
          school: cleanText(manifest.school, 140),
          type: cleanText(manifest.type, 100),
          date: cleanText(manifest.date, 40),
          createdAt: manifest.createdAt || '',
          updatedAt: manifest.updatedAt || '',
          files: manifest.files.map((file) => ({ id: file.id, name: file.name, mimeType: file.mimeType, size: file.size, kind: file.kind })),
          totalSize: manifest.files.reduce((sum, file) => sum + (Number(file.size) || 0), 0),
        };
      } catch { return null; }
    }));
    parsed.filter(Boolean).forEach((report) => reports.push(report));
  }
  reports.sort((a, b) => String(b.updatedAt || b.createdAt).localeCompare(String(a.updatedAt || a.createdAt)));
  return json({ ok: true, reports, total: page.total || reports.length, nextCursor: page.nextCursor, inaccessibleLegacy: reports.filter((r) => r.legacy).length });
}

async function handleAdminMutation(req, manifestId, token = '') {
  const body = await readJsonBody(req);
  if (!process.env.OWNER_ADMIN_TOKEN) return json({ error: 'لم يتم تفعيل صلاحيات المالك بعد. أضف OWNER_ADMIN_TOKEN إلى متغيرات الدالة في Appwrite.' }, 503);
  if (!isOwnerAdmin(body.ownerToken)) return json({ error: 'بيانات دخول المالك غير صحيحة.' }, 403);
  if (!/^[a-f0-9]{32}$/.test(manifestId)) return json({ error: 'معرّف سجل التقرير غير صالح.' }, 400);
  const { storage, key } = makeClient(req);
  const loaded = token ? await readManifestWithBytes(token, key, storage) : await readManifestByIdWithBytes(manifestId, key, storage);
  const manifest = loaded ? loaded.manifest : null;
  if (!manifest) return json({ error: 'التقرير غير موجود.' }, 404, req);
  const previousBytes = loaded.bytes;
  const action = cleanText(body.action, 30);
  let removed = [];
  if (action === 'delete_report') {
    removed = manifest.files.slice();
    const cleanupStore = createDurableCleanupStore(storage, key);
    let cleanupJob;
    try {
      cleanupJob = await cleanupStore.createJob({
        operation: 'admin-report-delete',
        reportId: manifestId,
        manifestId,
        files: [
          { id: manifestId, role: 'manifest', name: `manifest-${manifestId}`, ownership: { ownerType: 'report-manifest', reportId: manifestId } },
          ...removed.map((file) => ({ ...file, ownership: { ownerType: 'report', reportId: manifestId } })),
        ],
        ownership: { ownerType: 'report-manifest', reportId: manifestId },
        authorization: { type: 'admin' },
      });
      const result = await deleteReportFromStorageSafely({
        storage,
        bucketId: BUCKET_ID,
        manifestId,
        key,
        files: removed,
        downloadStoredFile,
        cleanupJobStore: cleanupStore,
        cleanupJobId: cleanupJob.jobId,
        verifyOwnership: reportCleanupOwnership({ storage, key, manifestId, files: removed }),
      });
      const summary = cleanupResultSummary(result);
      return json({ ok: true, deletedReport: true, removed: removed.length, ...summary, cleanupJobId: cleanupJob.jobId });
    } catch (error) {
      return json({ error: error.message || 'تعذّر حذف التقرير الإداري من Appwrite.' }, error instanceof HttpError ? error.status : 502, req);
    }
  }

  if (action === 'metadata') {
    manifest.title = cleanText(body.title, 140) || 'شواهد التقرير';
    manifest.school = cleanText(body.school, 140);
    manifest.type = cleanText(body.type, 100);
    manifest.date = cleanText(body.date, 40);
  } else if (action === 'rename') {
    const file = manifest.files.find((item) => item.id === body.fileId);
    if (!file) return json({ error: 'الشاهد غير موجود.' }, 404);
    const name = cleanName(body.name);
    const ext = getExtension(name);
    if (!ext || !ALLOWED_EXTENSIONS.has(ext)) return json({ error: 'اسم الملف يجب أن يحتفظ بامتداد مدعوم.' }, 400);
    file.name = name;
    file.mimeType = MIME_BY_EXTENSION[ext] || file.mimeType;
    file.kind = inferKind(name, file.mimeType);
  } else if (action === 'delete_file') {
    const index = manifest.files.findIndex((item) => item.id === body.fileId);
    if (index < 0) return json({ error: 'الشاهد غير موجود.' }, 404);
    removed = [manifest.files[index]];
    manifest.files.splice(index, 1);
  } else if (action === 'delete_all') {
    removed = manifest.files.slice();
    manifest.files = [];
  } else {
    return json({ error: 'الإجراء غير معروف.' }, 400);
  }

  if (token) manifest.shareToken = token;
  manifest.updatedAt = new Date().toISOString();
  if (action === 'metadata' || action === 'rename') {
    await saveManifestById(storage, manifestId, manifest, previousBytes, key);
    return json({ ok: true, files: manifest.files.length, removed: 0, cleanupPending: 0, updatedAt: manifest.updatedAt });
  }
  try {
    const adminManifestId = manifestId;
    const cleanupStore = createDurableCleanupStore(storage, key);
    const cleanupJob = await cleanupStore.createJob({
      operation: 'admin-report-delete-file',
      reportId: adminManifestId,
      manifestId: adminManifestId,
      files: removed.map((file) => ({
        id: file.id,
        role: 'evidence',
        name: file.name || 'evidence-file',
        size: Number(file.size) || 0,
        ownership: { ownerType: 'admin-report', reportId: adminManifestId },
      })),
      ownership: { ownerType: 'admin-report', reportId: adminManifestId },
      authorization: { type: 'admin' },
    });
    const verify = reportCleanupOwnership({ storage, key, manifestId: adminManifestId, files: removed });
    const targetMap = new Map();
    for (const file of removed) targetMap.set(file.id, file);
    await verifyCleanupOwnershipBeforeManifestSave({
      cleanupStore,
      cleanupJobId: cleanupJob.jobId,
      files: removed.map((file) => ({ id: file.id, role: 'evidence' })),
      verifyOwnership: verify,
    });
    await saveManifestById(storage, manifestId, manifest, previousBytes, key);
    const cleanupResult = await executeCleanupJob({
      jobStore: cleanupStore,
      jobId: cleanupJob.jobId,
      targets: removed.map((file) => ({ id: file.id, role: 'evidence' })),
      blockOnUnowned: true,
      verifyOwnership: async (target, state) => {
        const file = targetMap.get(target.id);
        if (!file) return { owned: false, notOwned: true };
        return verify({ id: target.id, role: 'evidence' }, state);
      },
      deleteTarget: (target) => storage.deleteFile({ bucketId: BUCKET_ID, fileId: target.id }),
      verifyAbsent: (target) => verifyAbsentFromStorage(target.id, key),
    });
    const summary = cleanupResultSummary(cleanupResult);
    return json({ ok: true, files: manifest.files.length, removed: removed.length, ...summary, updatedAt: manifest.updatedAt, cleanupJobId: cleanupJob.jobId });
  } catch (error) {
    if (error instanceof HttpError) throw error;
    return json({ error: error.message || 'تعذّر حذف الشواهد من التخزين السحابي.' }, error instanceof HttpError ? error.status : 502, req);
  }
}

async function handleAdminReport(req, token) {
  return handleAdminMutation(req, manifestIdFor(token), token);
}

async function handleAdminManifest(req, manifestId) {
  return handleAdminMutation(req, manifestId);
}

async function handleAdminFile(req, manifestId, fileId) {
  const body = await readJsonBody(req);
  if (!process.env.OWNER_ADMIN_TOKEN) return json({ error: 'لم يتم تفعيل صلاحيات المالك بعد.' }, 503);
  if (!isOwnerAdmin(body.ownerToken)) return json({ error: 'بيانات دخول المالك غير صحيحة.' }, 403);
  if (!/^[a-f0-9]{32}$/.test(manifestId) || !/^[A-Za-z0-9._-]{1,64}$/.test(fileId)) return response('Not found', 404);
  const { key } = makeClient(req);
  const manifest = await readManifestById(manifestId, key);
  if (!manifest) return response('Not found', 404);
  const file = manifest.files.find((item) => item.id === fileId);
  if (!file) return response('Not found', 404);
  return streamEvidenceFile(req, file, key, false);
}

function viewerPage(token) {
  const safeToken = JSON.stringify(token);
  return `<!doctype html>
<html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="referrer" content="no-referrer"><meta name="theme-color" content="#102b36"><title>شواهد التقرير</title>
<style>
:root{font-family:"IBM Plex Sans Arabic",Tahoma,Arial,sans-serif;color:#172d35;background:#f3f6f5;font-synthesis:none;text-rendering:optimizeLegibility}*{box-sizing:border-box}body{margin:0;min-height:100vh;background:radial-gradient(ellipse at 90% 0%,rgba(16,145,127,.12),transparent 38%),#f3f6f5;color:#172d35}.wrap{width:min(1120px,100%);margin:auto;padding:26px 20px 50px}.topline{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:17px}.brand{display:flex;align-items:center;gap:10px;color:#557078;font-size:12px;font-weight:700}.brandmark{width:37px;height:37px;border-radius:13px;background:#123d46;color:#d8f1e9;display:grid;place-items:center;font-size:18px;box-shadow:0 7px 18px #123d4622}.readonly{border:1px solid #d8e5e1;background:#ffffffb8;color:#54746d;padding:7px 12px;border-radius:99px;font-size:11px;font-weight:700}.head{position:relative;overflow:hidden;background:linear-gradient(125deg,#123d46,#1e625e);color:white;border-radius:24px;padding:25px 27px;margin-bottom:20px;box-shadow:0 14px 35px #173f3d18}.head:after{content:"";position:absolute;width:230px;height:230px;border:1px solid #ffffff20;border-radius:50%;left:-90px;top:-145px;box-shadow:0 0 0 25px #ffffff08,0 0 0 55px #ffffff06}.eyebrow{font-size:11px;font-weight:700;color:#a8ded0;letter-spacing:.04em}.title{font-size:clamp(21px,3.5vw,30px);line-height:1.5;margin:7px 0 8px;font-weight:800;position:relative;z-index:1}.meta{display:flex;flex-wrap:wrap;gap:7px;color:#d0e5df;font-size:12px;line-height:1.8}.meta span{padding:3px 9px;border-radius:8px;background:#ffffff12}.sectionbar{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:23px 2px 12px}.sectionbar h2{font-size:16px;margin:0;font-weight:800}.count{font-size:11px;color:#53736d;background:#e5f0ed;padding:6px 10px;border-radius:99px;font-weight:700}.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,245px),1fr));gap:14px}.item{min-width:0;overflow:hidden;background:#fff;border:1px solid #e0e9e6;border-radius:17px;box-shadow:0 5px 15px #1b4b4410;cursor:pointer;transition:transform .18s,border-color .18s,box-shadow .18s;outline:none}.item:hover,.item:focus-visible{transform:translateY(-2px);border-color:#7bb9aa;box-shadow:0 12px 25px #1b4b4417}.preview{height:190px;background:linear-gradient(140deg,#edf3f0,#e6eeeb);display:flex;align-items:center;justify-content:center;overflow:hidden;position:relative}.preview img,.preview video{width:100%;height:100%;object-fit:contain}.preview:after{content:"معاينة";position:absolute;bottom:9px;left:9px;background:#102f36d9;color:white;border-radius:99px;padding:4px 9px;font-size:10px;font-weight:700;opacity:0;transform:translateY(3px);transition:.18s;pointer-events:none}.item:hover .preview:after,.item:focus-visible .preview:after{opacity:1;transform:none}.filetile{width:70px;height:82px;border-radius:14px;background:white;border:1px solid #dce8e3;display:grid;place-items:center;color:#2b7b70;font-weight:900;font-size:17px;box-shadow:0 7px 16px #194e4512}.cap{padding:13px 14px 14px}.name{font-size:13px;font-weight:700;word-break:break-word;line-height:1.6;min-height:40px}.sub{font-size:11px;color:#82928e;margin:5px 0 10px}.cardactions{display:flex;align-items:center;justify-content:flex-end;border-top:1px solid #eff3f1;padding-top:9px}.download{display:inline-flex;align-items:center;gap:5px;color:#147b6d;text-decoration:none;font-size:11px;font-weight:800;padding:6px 10px;border-radius:9px}.download:hover{background:#e9f4f0}.empty,.err{background:#fff;border:1px dashed #cfddd7;border-radius:16px;padding:28px 18px;text-align:center;color:#667b75;line-height:1.8}.foot{text-align:center;color:#91a09b;font-size:11px;margin-top:25px}.viewer{position:fixed;inset:0;z-index:50;background:#0b1b20ed;backdrop-filter:blur(8px);display:flex;align-items:center;justify-content:center;padding:16px}.viewer[hidden]{display:none}.vpanel{width:min(1050px,100%);height:min(88vh,850px);display:flex;flex-direction:column;background:#132a30;border:1px solid #42605e;border-radius:19px;overflow:hidden;box-shadow:0 25px 80px #0008}.vhead{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 15px;color:#f3faf7;border-bottom:1px solid #ffffff18}.vname{font-size:13px;font-weight:700;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.vtools{display:flex;align-items:center;gap:7px;flex:none}.vtools a,.vclose{height:34px;display:inline-flex;align-items:center;justify-content:center;padding:0 11px;border-radius:9px;border:1px solid #ffffff2b;color:#e9f5ef;background:#ffffff0b;text-decoration:none;font:700 11px inherit;cursor:pointer}.vclose{width:35px;padding:0;font-size:18px}.vbody{flex:1;min-height:0;display:grid;place-items:center;padding:12px;background:#0b171b}.vbody img,.vbody video,.vbody iframe{width:100%;height:100%;max-width:100%;max-height:100%;object-fit:contain;border:0;background:#0b171b}.vbody audio{width:min(500px,100%)}.unsupported{max-width:430px;text-align:center;color:#d5e4de;line-height:1.9;font-size:13px}.unsupported strong{display:block;font-size:16px;margin-bottom:7px}.pdfopen{display:inline-flex;align-items:center;justify-content:center;margin-top:14px;padding:10px 20px;border-radius:11px;background:#167b6c;color:#fff;text-decoration:none;font-weight:700;font-size:13px}.vfoot{padding:8px 14px;color:#a9beb6;font-size:10px;text-align:center;border-top:1px solid #ffffff16}
@media(max-width:600px){.wrap{padding:15px 13px 34px}.topline{margin-bottom:12px}.head{padding:20px 18px;border-radius:19px}.grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:9px}.preview{height:145px}.cap{padding:10px}.name{font-size:12px;min-height:38px}.sectionbar{margin-top:18px}.vpanel{height:94vh;border-radius:14px}.viewer{padding:7px}.vhead{padding:10px}.vtools a{padding:0 8px}.item{border-radius:14px}}
@media(max-width:360px){.grid{grid-template-columns:1fr}.preview{height:190px}}
</style></head><body><main class="wrap"><div class="topline"><div class="brand"><span class="brandmark">ش</span><span>مساحة الشواهد الرقمية</span></div><span class="readonly">رابط عرض خاص بالتقرير</span></div><header class="head"><div class="eyebrow">ملف توثيق إلكتروني</div><h1 class="title" id="title">جارٍ تحميل الشواهد…</h1><div class="meta" id="meta"></div></header><div class="sectionbar"><h2>الشواهد والمرفقات</h2><span class="count" id="count">—</span></div><section class="grid" id="grid"></section><div class="foot">هذا الرابط يتيح عرض شواهد هذا التقرير فقط.</div></main>
<div class="viewer" id="viewer" hidden role="dialog" aria-modal="true" aria-label="معاينة الشاهد"><div class="vpanel"><div class="vhead"><div class="vname" id="vname"></div><div class="vtools"><a id="vopen" href="#" target="_blank" rel="noopener noreferrer">فتح</a><a id="vdownload" href="#">تنزيل</a><button class="vclose" id="vclose" type="button" aria-label="إغلاق">×</button></div></div><div class="vbody" id="vbody"></div><div class="vfoot">اضغط خارج نافذة المعاينة أو زر الإغلاق للعودة إلى الشواهد</div></div></div>
<script>
(function(){'use strict';var token=${safeToken},grid=document.getElementById('grid'),viewer=document.getElementById('viewer'),vbody=document.getElementById('vbody');function el(tag,cls,txt){var n=document.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=txt;return n;}function size(n){if(!n)return '';var u=['بايت','KB','MB','GB'],i=0;while(n>=1024&&i<u.length-1){n/=1024;i++;}return n.toFixed(i?1:0)+' '+u[i];}function fileUrl(id,download){return '/api/file/'+encodeURIComponent(token)+'/'+encodeURIComponent(id)+(download?'?download=1':'')};function close(){viewer.hidden=true;vbody.innerHTML='';}function preview(f){var url=fileUrl(f.id,false),isMob=/Android|iPhone|iPad|iPod/i.test(navigator.userAgent||'');document.getElementById('vname').textContent=(f.kind==='img'?'معاينة الصورة':f.name);document.getElementById('vopen').href=url;document.getElementById('vdownload').href=fileUrl(f.id,true);vbody.innerHTML='';var node;if(f.kind==='img'){node=el('img');node.src=url;node.alt=f.name;}else if(f.kind==='vid'){node=el('video');node.src=url;node.controls=true;node.autoplay=true;node.playsInline=true;}else if(f.kind==='aud'){node=el('audio');node.src=url;node.controls=true;node.autoplay=true;}else if(f.kind==='pdf'){if(isMob){var pm=el('div','unsupported');pm.appendChild(el('strong','',f.name));pm.appendChild(el('span','','متصفحات الهاتف تعرض ملفات PDF بشكل أفضل عند فتحها مباشرة في عارض الجهاز.'));var op=el('a','pdfopen','فتح ومعاينة ملف PDF');op.href=url;op.target='_blank';op.rel='noopener noreferrer';pm.appendChild(op);vbody.appendChild(pm);}else{node=el('iframe');node.src=url;node.title=f.name;}}else{var u=el('div','unsupported');u.appendChild(el('strong','', 'المعاينة غير متاحة لهذا النوع من الملفات'));u.appendChild(el('span','', 'يمكنك تنزيل الملف وفتحه باستخدام التطبيق المناسب على جهازك.'));vbody.appendChild(u);}if(node)vbody.appendChild(node);viewer.hidden=false;document.getElementById('vclose').focus();}function cardFor(f){var card=el('article','item');card.tabIndex=0;card.setAttribute('role','button');card.setAttribute('aria-label',f.kind==='img'?'معاينة صورة شاهد':('معاينة '+f.name));var box=el('div','preview');if(f.kind==='img'){var im=el('img');im.loading='lazy';im.alt=f.name;im.src=fileUrl(f.id,false);box.appendChild(im);}else{var label=f.kind==='vid'?'فيديو':f.kind==='pdf'?'PDF':f.kind==='aud'?'صوت':'ملف';box.appendChild(el('div','filetile',label));}var cap=el('div','cap');if(f.kind!=='img'){cap.appendChild(el('div','name',f.name));}cap.appendChild(el('div','sub',size(f.size)));var actions=el('div','cardactions'),dl=el('a','download','تنزيل الملف ↓');dl.href=fileUrl(f.id,true);dl.addEventListener('click',function(e){e.stopPropagation();});actions.appendChild(dl);cap.appendChild(actions);card.appendChild(box);card.appendChild(cap);card.addEventListener('click',function(){preview(f)});card.addEventListener('keydown',function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();preview(f)}});return card;}document.getElementById('vclose').addEventListener('click',close);viewer.addEventListener('click',function(e){if(e.target===viewer)close()});document.addEventListener('keydown',function(e){if(e.key==='Escape'&&!viewer.hidden)close()});fetch('/api/report/'+encodeURIComponent(token),{cache:'no-store'}).then(function(r){if(!r.ok)throw Error('not-found');return r.json();}).then(function(data){document.getElementById('title').textContent=data.title||'شواهد التقرير';document.title=data.title||'شواهد التقرير';var meta=[data.school,data.type,data.date].filter(Boolean);meta.forEach(function(x){document.getElementById('meta').appendChild(el('span','',x));});document.getElementById('count').textContent=data.files.length+' شواهد';if(!data.files.length){grid.appendChild(el('div','empty','لا توجد شواهد مرفقة بهذا التقرير حتى الآن.'));return;}data.files.forEach(function(f){grid.appendChild(cardFor(f));});}).catch(function(){document.getElementById('title').textContent='تعذّر فتح التقرير';grid.appendChild(el('div','err','الرابط غير صحيح أو لم يعد التقرير متاحاً.'));});})();
</script></body></html>`;
}

async function handleUpload(req, url, context) {
  const contentLength = Number(req.headers.get('content-length') || 0);
  if (Number.isFinite(contentLength) && contentLength > MAX_REQUEST_BYTES) {
    return json({ error: 'إجمالي حجم الطلب يتجاوز الحد المسموح (100 ميجابايت).' }, 413, req);
  }
  const { storage, key } = makeClient(req);
  const form = await req.formData();
  const incoming = form.getAll('files').filter((item) => item && typeof item.arrayBuffer === 'function');
  if (!incoming.length) return json({ error: 'اختر ملفاً واحداً على الأقل.' }, 400, req);
  if (incoming.length > MAX_FILES_PER_UPLOAD) return json({ error: `الحد الأقصى ${MAX_FILES_PER_UPLOAD} ملفاً في الرفع الواحد.` }, 400, req);
  const totalBytes = incoming.reduce((sum, item) => sum + (Number(item.size) || 0), 0);
  if (totalBytes > MAX_TOTAL_UPLOAD_BYTES) return json({ error: 'إجمالي حجم الدفعة الواحدة يجب ألا يتجاوز 100 ميجابايت.' }, 413, req);
  for (const item of incoming) {
    const checkName = cleanName(item.name || 'evidence-file');
    const checkExt = getExtension(checkName);
    if (!checkExt || !ALLOWED_EXTENSIONS.has(checkExt)) {
      return json({ error: `امتداد الملف ${checkName} غير مدعوم حالياً.` }, 400, req);
    }
    if ((Number(item.size) || 0) > MAX_FILE_BYTES) {
      return json({ error: `حجم الملف ${checkName} يتجاوز 50 ميجابايت.` }, 413, req);
    }
  }

  const shareTokenInput = cleanText(form.get('shareToken'), 80);
  const manifestIdInput = cleanText(form.get('manifestId'), 64);
  const ownerToken = cleanText(form.get('ownerToken'), 100);
  const adminToken = cleanText(form.get('adminToken'), 120);
  if (shareTokenInput && manifestIdInput) return json({ error: 'أرسل رمز المشاركة أو معرّف السجل، وليس كليهما.' }, 400);
  const adminUpdate = Boolean(shareTokenInput && isOwnerAdmin(adminToken));
  const adminManifestUpdate = Boolean(manifestIdInput && isOwnerAdmin(adminToken));
  const isUpdate = Boolean((shareTokenInput && (ownerToken || adminUpdate)) || adminManifestUpdate);
  const requestedMode = cleanText(form.get('uploadMode'), 20);
  const uploadMode = requestedMode === 'replace' ? 'replace' : (requestedMode === 'replace_one' ? 'replace_one' : 'append');
  const replaceFileId = cleanText(form.get('replaceFileId'), 64);
  if ((shareTokenInput || manifestIdInput) && !isUpdate) return json({ error: 'لا يمكن تعديل هذا التقرير دون مفتاح مالكه أو مصادقة المالك.' }, 403);
  let shareToken = shareTokenInput;
  let manifestId = '';
  let manifest = null;
  let previousManifestBytes = null;
  let filesToDeleteAfterCommit = [];

  if (adminManifestUpdate) {
    if (!/^[a-f0-9]{32}$/.test(manifestIdInput)) return json({ error: 'معرّف سجل التقرير غير صالح.' }, 400, req);
    manifestId = manifestIdInput;
    const loaded = await readManifestByIdWithBytes(manifestId, key, storage);
    if (!loaded) return json({ error: 'التقرير غير موجود.' }, 404, req);
    manifest = loaded.manifest;
    previousManifestBytes = loaded.bytes;
    shareToken = manifest.shareToken && manifest.shareTokenHash === hashSecret(manifest.shareToken) ? manifest.shareToken : '';
    if (uploadMode === 'replace_one') {
      if (incoming.length !== 1 || !replaceFileId) return json({ error: 'لاستبدال شاهد محدد اختر ملفاً واحداً فقط.' }, 400, req);
      if (!manifest.files.some((file) => file.id === replaceFileId)) return json({ error: 'الشاهد المطلوب استبداله غير موجود في هذا التقرير.' }, 404, req);
    }
  } else if (isUpdate) {
    if (!/^[A-Za-z0-9_-]{40,50}$/.test(shareToken)) return json({ error: 'رابط التقرير غير صالح.' }, 400, req);
    manifestId = manifestIdFor(shareToken);
    const loaded = await readManifestWithBytes(shareToken, key, storage);
    manifest = loaded ? loaded.manifest : null;
    const ownerAllowed = manifest && ownerToken && safeEqual(manifest.ownerHash, hashSecret(ownerToken));
    if (!manifest || (!ownerAllowed && !adminUpdate)) {
      return json({ error: 'تعذّر التحقق من صلاحية إضافة الشواهد لهذا التقرير. افتح التقرير من الجهاز الذي أنشأه أو سجّل دخول المالك.' }, 403, req);
    }
    previousManifestBytes = loaded.bytes;
    if (uploadMode === 'replace_one') {
      if (incoming.length !== 1 || !replaceFileId) return json({ error: 'لاستبدال شاهد محدد اختر ملفاً واحداً فقط.' }, 400, req);
      if (!manifest.files.some((file) => file.id === replaceFileId)) return json({ error: 'الشاهد المطلوب استبداله غير موجود في هذا التقرير.' }, 404, req);
    }
  } else if (uploadMode !== 'append') {
    return json({ error: 'هذا النوع من الاستبدال يتطلب تقريراً محفوظاً مسبقاً.' }, 400);
  } else {
    shareToken = newSecret();
    const freshOwner = newSecret();
    manifest = {
      version: 1,
      shareToken,
      shareTokenHash: hashSecret(shareToken),
      ownerHash: hashSecret(freshOwner),
      title: cleanText(form.get('title'), 140) || 'شواهد التقرير',
      school: cleanText(form.get('school'), 140),
      type: cleanText(form.get('type'), 100),
      date: cleanText(form.get('date'), 40),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      files: [],
    };
    manifest.__newOwnerToken = freshOwner;
    manifestId = manifestIdFor(shareToken);
  }

  const rollbackFileIds = incoming.map(() => evidenceFileId());
  const cleanupStore = createDurableCleanupStore(storage, key);
  let uploadJob;
  try {
    uploadJob = await cleanupStore.createJob({
      operation: 'upload-rollback',
      reportId: manifestId,
      manifestId,
      files: rollbackFileIds.map((id, index) => ({
        id,
        role: 'evidence',
        name: cleanName(incoming[index].name || 'evidence-file'),
        size: Number(incoming[index].size) || 0,
        ownership: { ownerType: 'upload-operation', reportId: manifestId },
      })),
      ownership: { ownerType: 'upload-operation', reportId: manifestId },
      authorization: adminUpdate || adminManifestUpdate
        ? { type: 'admin' }
        : { type: 'owner', ownerHash: manifest.ownerHash },
    });
  } catch (error) {
    return json({ error: error.message || 'تعذّر حفظ سجل عملية الرفع قبل البدء.' }, 502, req);
  }
  const uploadOwnershipState = {
    ...uploadJob,
    jobId: uploadJob.jobId,
    operation: 'upload-rollback',
    reportId: manifestId,
    manifestId,
    targets: uploadJob.targets,
  };
  const uploadTracker = createUploadTracker({
    jobStore: cleanupStore,
    jobId: uploadJob.jobId,
    fileIds: rollbackFileIds,
    ownershipVerifier: (target) => savedCleanupOwnership({ storage, key })(target, uploadOwnershipState),
  });
  let uploadCommitted = false;
  try {
    const addedFiles = new Array(incoming.length);
    let nextIndex = 0;
    let uploadFailure = null;
    const uploadWorker = async () => {
      while (!uploadFailure) {
        const index = nextIndex++;
        if (index >= incoming.length) return;
        const item = incoming[index];
        const name = cleanName(item.name || 'evidence-file');
        const ext = getExtension(name);
        try {
          const buffer = Buffer.from(await item.arrayBuffer());
          if (buffer.length > MAX_FILE_BYTES) {
            uploadFailure = new HttpError(413, `حجم الملف ${name} يتجاوز 50 ميجابايت.`);
            return;
          }
          if (!matchesMagicBytes(buffer, ext)) {
            uploadFailure = new HttpError(400, `محتوى الملف ${name} لا يتطابق مع امتداده (.${ext}).`);
            return;
          }
          const fileId = rollbackFileIds[index];
          await createTrackedFile({
            storage,
            bucketId: BUCKET_ID,
            fileId,
            file: InputFile.fromBuffer(buffer, name),
            tracker: uploadTracker,
          });
          const detectedImgMime = ['jpg', 'jpeg', 'png', 'gif', 'webp', 'bmp'].includes(ext) ? detectRasterImageMime(buffer) : '';
          addedFiles[index] = {
            id: fileId,
            name,
            mimeType: detectedImgMime || MIME_BY_EXTENSION[ext] || 'application/octet-stream',
            size: buffer.length,
            kind: inferKind(name, item.type),
            addedAt: new Date().toISOString(),
          };
        } catch (error) {
          uploadFailure = error;
          return;
        }
      }
    };
    await Promise.all(Array.from({ length: Math.min(4, incoming.length) }, uploadWorker));
    if (uploadFailure) throw uploadFailure;

    // Re-read the latest manifest immediately before committing to narrow the
    // read-modify-write window during long uploads. (Note: Storage delete+create
    // is still not strictly atomic under exact-millisecond concurrent commits.)
    if (isUpdate) {
      const latestLoaded = adminManifestUpdate
        ? await readManifestByIdWithBytes(manifestId, key, storage)
        : await readManifestWithBytes(shareToken, key, storage);
      if (!latestLoaded) throw new HttpError(404, 'تعذّر العثور على سجل التقرير عند الحفظ.');
      manifest = latestLoaded.manifest;
      previousManifestBytes = latestLoaded.bytes;
      const incomingTitle = cleanText(form.get('title'), 140);
      const incomingSchool = cleanText(form.get('school'), 140);
      const incomingType = cleanText(form.get('type'), 100);
      const incomingDate = cleanText(form.get('date'), 40);
      if (incomingTitle) manifest.title = incomingTitle;
      if (form.has('school')) manifest.school = incomingSchool;
      if (form.has('type')) manifest.type = incomingType;
      if (form.has('date')) manifest.date = incomingDate;
    }

    if (isUpdate && uploadMode === 'replace') {
      filesToDeleteAfterCommit = manifest.files.slice();
      manifest.files = addedFiles;
    } else if (isUpdate && uploadMode === 'replace_one') {
      const targetIndex = manifest.files.findIndex((file) => file.id === replaceFileId);
      if (targetIndex < 0) throw new HttpError(404, 'الشاهد المطلوب استبداله لم يعد موجوداً.');
      filesToDeleteAfterCommit = [manifest.files[targetIndex]];
      manifest.files.splice(targetIndex, 1, addedFiles[0]);
    } else {
      manifest.files.push(...addedFiles);
    }

    if (shareToken) manifest.shareToken = shareToken;
    manifest.updatedAt = new Date().toISOString();
    const firstOwnerToken = manifest.__newOwnerToken;
    delete manifest.__newOwnerToken;
    let oldCleanupSummary = { cleanupPending: 0, results: [], remainingFileIds: [], storageDeleted: true };
    if (filesToDeleteAfterCommit.length) {
      const oldCleanupStore = createDurableCleanupStore(storage, key);
      const oldCleanupJob = await oldCleanupStore.createJob({
        operation: 'replace-old-files-cleanup',
        reportId: manifestId,
        manifestId,
        files: filesToDeleteAfterCommit.map((file) => ({
          id: file.id,
          role: 'evidence',
          name: file.name || 'evidence-file',
          size: Number(file.size) || 0,
          ownership: { ownerType: 'report', reportId: manifestId },
        })),
        ownership: { ownerType: 'report', reportId: manifestId },
        authorization: adminUpdate || adminManifestUpdate
          ? { type: 'admin' }
          : { type: 'owner', ownerHash: manifest.ownerHash },
      });
      const oldVerify = reportCleanupOwnership({ storage, key, manifestId, files: filesToDeleteAfterCommit });
      const oldTargetMap = new Map();
      for (const file of filesToDeleteAfterCommit) oldTargetMap.set(file.id, file);
      await verifyCleanupOwnershipBeforeManifestSave({
        cleanupStore: oldCleanupStore,
        cleanupJobId: oldCleanupJob.jobId,
        files: filesToDeleteAfterCommit.map((file) => ({ id: file.id, role: 'evidence' })),
        verifyOwnership: oldVerify,
      });
      await saveManifestById(storage, manifestId, manifest, previousManifestBytes, key);
      const oldCleanupResult = await executeCleanupJob({
        jobStore: oldCleanupStore,
        jobId: oldCleanupJob.jobId,
        targets: filesToDeleteAfterCommit.map((file) => ({ id: file.id, role: 'evidence' })),
        verifyOwnership: async (target, state) => {
          const file = oldTargetMap.get(target.id);
          if (!file) return { owned: false, notOwned: true };
          return oldVerify({ id: target.id, role: 'evidence' }, state);
        },
        deleteTarget: (target) => storage.deleteFile({ bucketId: BUCKET_ID, fileId: target.id }),
        blockOnUnowned: true,
        verifyAbsent: (target) => verifyAbsentFromStorage(target.id, key),
      });
      oldCleanupSummary = cleanupResultSummary(oldCleanupResult);
    } else {
      await saveManifestById(storage, manifestId, manifest, previousManifestBytes, key);
    }
    uploadCommitted = true;

    const result = {
      ok: true,
      files: manifest.files.length,
      added: incoming.length,
      appended: isUpdate && uploadMode === 'append',
      replaced: isUpdate && uploadMode === 'replace',
      replacedOne: isUpdate && uploadMode === 'replace_one',
      deletedOld: filesToDeleteAfterCommit.length,
      deletedOldCleanupPending: oldCleanupSummary.cleanupPending,
      deletedOldCleanupResults: oldCleanupSummary.results,
      remainingOldFileIds: oldCleanupSummary.remainingFileIds,
      oldFilesStorageDeleted: oldCleanupSummary.storageDeleted,
    };
    if (shareToken) {
      result.url = `${publicOrigin(req, url)}/s/${shareToken}`;
      result.shareToken = shareToken;
    }
    if (firstOwnerToken) result.ownerToken = firstOwnerToken;
    await cleanupStore.record(uploadJob.jobId, 'completed', {
      results: rollbackFileIds.map((fileId) => ({ fileId, status: 'completed' })),
    });
    return json(result, 201, req);
  } catch (error) {
    if (uploadCommitted) {
      context.error(`Evidence upload committed but cleanup job completion could not be recorded: ${error?.message || error}`);
      return json({ error: 'تم حفظ التقرير، لكن تعذّر تثبيت حالة سجل العملية. لا تُعد المحاولة تلقائيًا.', cleanupJobId: uploadJob.jobId }, 502, req);
    }
    const cleanup = await uploadTracker.cleanup(storage, BUCKET_ID);
    const cleanupSummary = cleanup.outcomes.map(({ fileId, status }) => `${fileId}:${status}`).join(',');
    context.error(`Evidence upload failed: ${error?.message || error}; cleanup=${cleanupSummary || 'none'}; cleanupPending=${cleanup.cleanupPending}`);
    const cleanupPending = cleanup.cleanupPending;
    const errorStatus = cleanupPending ? 502 : (error instanceof HttpError ? error.status : 500);
    if (error instanceof HttpError) {
      return json({ error: error.message, cleanupPending }, errorStatus, req);
    }
    const message = String(error?.message || 'تعذّر رفع الملفات.');
    return json({ error: message.includes('امتداد') || message.includes('حجم الملف') ? message : 'تعذّر رفع الشواهد إلى التخزين السحابي. راجع إعدادات التخزين وحاول مرة أخرى.', cleanupPending }, errorStatus, req);
  }
}

async function handleReport(req, token) {
  const { key, storage } = makeClient(req);
  const manifest = await readManifest(token, key, storage);
  if (!manifest) return json({ error: 'report_not_found' }, 404);
  return json({
    title: manifest.title,
    school: manifest.school,
    type: manifest.type,
    date: manifest.date,
    createdAt: manifest.createdAt,
    updatedAt: manifest.updatedAt,
    files: manifest.files.map((file) => ({ id: file.id, name: file.name, mimeType: file.mimeType, size: file.size, kind: file.kind })),
  });
}

async function streamEvidenceFile(req, file, key, forceDownload = false) {
  const upstream = await fetchStoredFileResponse(file.id, key, req.headers.get('range') || '');
  if (!upstream.ok && upstream.status !== 206) {
    const status = upstream.status === 404 ? 404 : upstream.status;
    return response(status === 404 ? 'Not found' : 'Unable to retrieve file', status, { 'Content-Type': 'text/plain; charset=utf-8' });
  }
  const safeFilename = encodeURIComponent(file.name).replace(/['()*]/g, (c) => '%' + c.charCodeAt(0).toString(16).toUpperCase());
  const asciiFallback = file.name.replace(/[^ -~]/g, '_').replace(/["\;]/g, '_') || 'evidence-file';
  const inline = !forceDownload && ['img', 'vid', 'pdf', 'aud'].includes(file.kind);
  // Chromium/Safari built-in PDF viewer uses internal extension/plugin frames that break under
  // `sandbox` or `default-src 'none'`. Restrict framing to 'self' for inline PDFs, and sandbox all other files.
  const fileCsp = file.kind === 'pdf' && inline
    ? "frame-ancestors 'self'"
    : "default-src 'none'; sandbox; frame-ancestors 'self'";
  const headers = {
    'Content-Type': file.mimeType || MIME_BY_EXTENSION[getExtension(file.name)] || 'application/octet-stream',
    'Content-Disposition': `${inline ? 'inline' : 'attachment'}; filename="${asciiFallback}"; filename*=UTF-8''${safeFilename}`,
    'Cache-Control': 'private, max-age=300',
    'Accept-Ranges': upstream.headers.get('accept-ranges') || 'bytes',
    'Content-Security-Policy': fileCsp,
    'X-Frame-Options': 'SAMEORIGIN',
  };
  const contentLength = upstream.headers.get('content-length');
  const contentRange = upstream.headers.get('content-range');
  if (contentLength) headers['Content-Length'] = contentLength;
  if (contentRange) headers['Content-Range'] = contentRange;
  return response(upstream.body, upstream.status, headers);
}

async function handleFile(req, token, fileId, forceDownload = false) {
  const { key, storage } = makeClient(req);
  const manifest = await readManifest(token, key, storage);
  if (!manifest) return response('Not found', 404, { 'Content-Type': 'text/plain; charset=utf-8' });
  const file = manifest.files.find((item) => item.id === fileId);
  if (!file) return response('Not found', 404, { 'Content-Type': 'text/plain; charset=utf-8' });
  return streamEvidenceFile(req, file, key, forceDownload);
}

export default async ({ req, res, log, error }) => {
  try {
    const raw = req.raw;
    if (!raw) return res.json({ error: 'This runtime requires native Request support.' }, 500);
    const url = new URL(raw.url);
    const path = url.pathname.replace(/\/+$/, '') || '/';
    if (raw.method === 'OPTIONS') return response(null, 204, {}, raw);

    if (raw.method === 'GET' && path === '/health') {
      return json({ ok: true, service: 'reports-evidence-api', version: '8.1.0', storage: 'private' });
    }
    if (raw.method === 'POST' && path === '/api/upload') {
      return await handleUpload(raw, url, { error });
    }
    const shareMatch = path.match(/^\/s\/([A-Za-z0-9_-]{40,50})$/);
    if (raw.method === 'GET' && shareMatch) {
      const { key, storage } = makeClient(raw);
      const manifest = await readManifest(shareMatch[1], key, storage);
      if (!manifest) return response('الرابط غير صحيح أو لم يعد التقرير متاحاً.', 404, { 'Content-Type': 'text/plain; charset=utf-8' });
      return response(viewerPage(shareMatch[1]), 200, {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'no-store',
        'Content-Security-Policy': "default-src 'none'; img-src 'self' data: blob:; media-src 'self' blob:; style-src 'unsafe-inline'; script-src 'unsafe-inline'; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-src 'self'; frame-ancestors 'none'",
      });
    }
    if (raw.method === 'POST' && path === '/api/admin/reports') return await handleAdminReports(raw);
    const cleanupRetryMatch = path.match(/^\/api\/cleanup-job\/([A-Za-z0-9_-]{1,64})\/retry$/);
    if (raw.method === 'POST' && cleanupRetryMatch) return await handleCleanupJobRetry(raw, cleanupRetryMatch[1]);
    const adminReportMatch = path.match(/^\/api\/admin\/report\/([A-Za-z0-9_-]{40,50})$/);
    if (raw.method === 'POST' && adminReportMatch) return await handleAdminReport(raw, adminReportMatch[1]);
    const adminManifestMatch = path.match(/^\/api\/admin\/manifest\/([a-f0-9]{32})$/);
    if (raw.method === 'POST' && adminManifestMatch) return await handleAdminManifest(raw, adminManifestMatch[1]);
    const adminFileMatch = path.match(/^\/api\/admin\/file\/([a-f0-9]{32})\/([A-Za-z0-9._-]{1,64})$/);
    if (raw.method === 'POST' && adminFileMatch) return await handleAdminFile(raw, adminFileMatch[1], adminFileMatch[2]);
    const reportMatch = path.match(/^\/api\/report\/([A-Za-z0-9_-]{40,50})$/);
    if (raw.method === 'GET' && reportMatch) return await handleReport(raw, reportMatch[1]);
    if (raw.method === 'POST' && reportMatch) return await handleReportUpdate(raw, reportMatch[1]);
    const fileMatch = path.match(/^\/api\/file\/([A-Za-z0-9_-]{40,50})\/([A-Za-z0-9._-]{1,64})$/);
    if (raw.method === 'GET' && fileMatch) return await handleFile(raw, fileMatch[1], fileMatch[2], url.searchParams.get('download') === '1');

    return json({ error: 'not_found' }, 404);
  } catch (e) {
    if (e instanceof HttpError) {
      return json({ error: e.message }, e.status, req?.raw || null);
    }
    error(`Unhandled function error: ${e?.stack || e}`);
    return json({ error: 'حدث خطأ غير متوقع في خدمة الشواهد.' }, 500, req?.raw || null);
  }
};
