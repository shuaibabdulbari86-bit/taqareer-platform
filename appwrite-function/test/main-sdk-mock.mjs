const state = globalThis.__taqareerMainMockState;

export class Client {
  setEndpoint() { return this; }
  setProject() { return this; }
  setKey() { return this; }
}

function fileBytes(file) {
  return Buffer.isBuffer(file?.bytes) ? file.bytes : Buffer.from(file?.bytes || '');
}

export class Storage {
  async createFile({ fileId, file }) {
    const name = file?.name || '';
    state.calls.push(`create:${fileId}`);
    if (state.failEventCreate && name.startsWith('cleanup-job-')) throw new Error('event response lost before persistence');
    if (state.failEventStatus && name.startsWith('cleanup-job-')) {
      const event = JSON.parse(fileBytes(file).toString('utf8'));
      if (event.status === state.failEventStatus
        && (!state.failEventAfterDelete || state.deletedFileIds.size > 0)) {
        state.failEventStatus = '';
        throw new Error(`event response lost for ${event.status}`);
      }
    }
    if (state.failCreateFileId === fileId) {
      state.failCreateFileId = '';
      throw new Error('manifest create interrupted after canonical delete');
    }
    state.files.set(fileId, { $id: fileId, name, bytes: fileBytes(file) });
    if (state.failEvidenceAfterCreate && !name.endsWith('.json')) {
      state.failEvidenceAfterCreate = false;
      throw new Error('evidence response lost after persistence');
    }
    return { $id: fileId };
  }

  async getFile({ fileId }) {
    if (!state.files.has(fileId)) throw Object.assign(new Error('not found'), { code: 404 });
    return { $id: fileId };
  }

  async listFiles({ search = '', offset = 0, limit = 100 } = {}) {
    if (search === 'manifest') {
      state.manifestScanCount += 1;
      if (state.injectSharedAfterManifestScan === state.manifestScanCount && state.injectedManifest) {
        const injected = state.injectedManifest;
        state.files.set(injected.id, { $id: injected.id, name: injected.name, bytes: injected.bytes });
      }
    }
    const files = [...state.files.values()]
      .filter((file) => !search || file.name.includes(search))
      .map(({ bytes, ...file }) => file);
    return { files: files.slice(offset, offset + limit), total: files.length };
  }

  async deleteFile({ fileId }) {
    state.calls.push(`delete:${fileId}`);
    if (fileId === state.failEvidenceId) throw Object.assign(new Error('temporary delete failure'), { code: 503 });
    if (!state.files.delete(fileId)) throw Object.assign(new Error('not found'), { code: 404 });
    state.deletedFileIds.add(fileId);
  }
}

export const InputFile = { fromBuffer: (bytes, name) => ({ bytes: Buffer.from(bytes), name }) };
