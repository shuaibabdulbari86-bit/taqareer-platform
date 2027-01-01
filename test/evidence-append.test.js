const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const ROOT = __dirname + '/..';
const TOKEN = 'A'.repeat(40);
const CLOUD_URL = `https://mock.example/s/${TOKEN}`;

function makeNode() {
  return {
    hidden: false,
    disabled: false,
    value: '',
    textContent: '',
    innerHTML: '',
    style: {},
    className: '',
    children: [],
    listeners: {},
    classList: { toggle() {}, add() {}, remove() {}, contains() { return false; } },
    addEventListener(type, fn) { this.listeners[type] = fn; },
    appendChild(child) { this.children.push(child); return child; },
    remove() {},
    setAttribute() {},
    showModal() { this.open = true; },
    close() { this.open = false; },
    click() { if (this.listeners.click) return this.listeners.click(); },
  };
}

function makeFile(name, size, type = 'application/pdf', lastModified = 1) {
  return { name, size, type, lastModified };
}

function createContext() {
  const nodes = new Map();
  const getNode = (selector) => {
    const id = String(selector).replace(/^#/, '');
    if (!nodes.has(id)) nodes.set(id, makeNode());
    return nodes.get(id);
  };
  const localValues = new Map([
    ['test-cloud', 'https://mock.example'],
    [`test-cloud-owner-${TOKEN}`, 'owner-secret'],
  ]);
  const forms = [];
  const xhrResults = [];
  let objectUrlId = 0;

  class MockFormData {
    constructor() { this.fields = []; }
    append(name, value, filename) { this.fields.push({ name, value, filename }); }
  }

  class MockXHR {
    constructor() {
      this.upload = {};
      this.status = 0;
      this.responseText = '';
    }
    open() {}
    send(form) {
      forms.push(form);
      const result = xhrResults.shift() || { type: 'error' };
      setTimeout(() => {
        if (result.type === 'error') {
          if (this.onerror) this.onerror();
          return;
        }
        this.status = result.status || 201;
        this.responseText = JSON.stringify(result.body);
        if (this.onload) this.onload();
      }, 0);
    }
  }

  class URLShim extends URL {}
  URLShim.createObjectURL = () => `blob:mock-${++objectUrlId}`;
  URLShim.revokeObjectURL = () => {};

  const context = {
    console,
    setTimeout,
    clearTimeout,
    URL: URLShim,
    FormData: MockFormData,
    XMLHttpRequest: MockXHR,
    Image: function Image() { return makeNode(); },
    document: {
      querySelectorAll() { return []; },
      getElementById: getNode,
      createElement() { return makeNode(); },
    },
    window: {},
    localStorage: {
      getItem(key) { return localValues.has(key) ? localValues.get(key) : null; },
      setItem(key, value) { localValues.set(key, String(value)); },
      removeItem(key) { localValues.delete(key); },
    },
    KEY: 'test',
    S: { url: '', school: '', type: '', fi: {}, fiManual: false },
    P: [],
    PK: [],
    PB: [],
    QR_IMG: null,
    get() { return ''; },
    libTitle() { return 'Mock report'; },
    el(tag, cls, text) {
      const node = makeNode();
      node.tagName = tag;
      node.className = cls || '';
      if (text !== undefined) node.textContent = text;
      return node;
    },
    fsz(size) { return String(size); },
    hPush() {},
    save() {},
    render() {},
    toast() {},
    dbDel() { return Promise.resolve(); },
    updateEvidenceTotal() {},
    loadCurrentCloudEvidence() {},
    openEvGallery() {},
    safe() { return true; },
    getCloudOwnerToken: undefined,
    fetch: async () => ({ ok: true, json: async () => ({ files: [] }) }),
  };
  context.$ = getNode;
  context.globalThis = context;
  vm.createContext(context);

  for (const file of [
    'site/site_org/js/evidence/20-cloud-api.js',
    'site/site_org/js/evidence/21-evidence-queue-ui.js',
    'site/site_org/js/evidence/22-evidence-events-upload.js',
  ]) {
    vm.runInContext(fs.readFileSync(`${ROOT}/${file}`, 'utf8'), context, { filename: file });
  }

  // Keep the browser-side helpers deterministic and independent of image APIs.
  context.shrink = (file) => Promise.resolve(file);
  context.__nodes = nodes;
  context.__forms = forms;
  context.__xhrResults = xhrResults;
  return context;
}

function response({ files, added, mode = 'append', shareToken = TOKEN, deletedOld }) {
  return {
    ok: true,
    url: `https://mock.example/s/${shareToken}`,
    shareToken,
    added,
    files,
    appended: mode === 'append',
    replaced: mode === 'replace',
    replacedOne: mode === 'replace_one',
    deletedOld: deletedOld ?? (mode === 'replace_one' ? 1 : 0),
  };
}

function setCloudRead(ctx, files) {
  ctx.fetch = async () => ({ ok: true, json: async () => ({ files }) });
}

async function tick() {
  await new Promise((resolve) => setTimeout(resolve, 5));
}

async function clickWithChoice(ctx, mode) {
  ctx.__nodes.get('dqOk').click();
  await tick();
  ctx.finishEvidenceChoice(mode);
  await tick();
  await tick();
}

test('Append builds one upload item from one local evidence', () => {
  const ctx = createContext();
  ctx.PK.push('p-local');
  ctx.PB.push(makeFile('local.pdf', 10));
  ctx.P.push('blob:local');

  const items = ctx.localEvidenceItems();
  assert.equal(items.length, 1);
  assert.equal(items[0].file.name, 'local.pdf');
  assert.equal(items[0].thumb, '');
});

test('Append includes several local evidence items', () => {
  const ctx = createContext();
  ctx.PK.push('p-1', 'p-2', 'p-3');
  ctx.PB.push(makeFile('one.pdf', 10), makeFile('two.pdf', 20), makeFile('three.pdf', 30));

  const merged = ctx.mergeEvidenceItems([], ctx.localEvidenceItems());
  assert.deepEqual(Array.from(merged, (item) => item.file.name), ['one.pdf', 'two.pdf', 'three.pdf']);

  const sameMetadata = createContext();
  sameMetadata.PK.push('p-a', 'p-b');
  sameMetadata.PB.push(makeFile('same.pdf', 10), makeFile('same.pdf', 10));
  assert.equal(sameMetadata.localEvidenceItems().length, 2);
});

test('Append preserves cloud evidence and uploads local plus queued evidence', async () => {
  const ctx = createContext();
  const local = makeFile('local.pdf', 10);
  const queued = makeFile('new.pdf', 20);
  ctx.PK.push('p-local');
  ctx.PB.push(local);
  ctx.P.push('blob:local');
  ctx.EV_Q.push({ file: queued, kind: 'pdf', thumb: 'blob:queued' });
  ctx.S.url = CLOUD_URL;
  setCloudRead(ctx, [{ id: 'old-1' }]);
  ctx.__xhrResults.push({ body: response({ files: 3, added: 2 }) });

  await clickWithChoice(ctx, 'append');

  const uploaded = ctx.__forms[0].fields.filter((field) => field.name === 'files');
  assert.deepEqual(Array.from(uploaded, (field) => field.filename), ['local.pdf', 'new.pdf']);
  assert.equal(ctx.PK.length, 0, 'local evidence is cleared only after confirmed append');
  assert.equal(ctx.EV_Q.length, 0);
});

test('Append removes duplicate local/queued evidence before upload', () => {
  const ctx = createContext();
  const same = makeFile('same.pdf', 10, 'application/pdf', 22);
  const other = makeFile('other.pdf', 11, 'application/pdf', 23);
  const merged = ctx.mergeEvidenceItems(
    [{ file: same, kind: 'pdf' }, { file: other, kind: 'pdf' }],
    [{ file: same, kind: 'pdf', localKey: 'p-same' }],
  );
  assert.deepEqual(Array.from(merged, (item) => item.file.name), ['same.pdf', 'other.pdf']);
});

test('failed Append keeps evidence for a retry, then clears it after success', async () => {
  const ctx = createContext();
  ctx.PK.push('p-local');
  ctx.PB.push(makeFile('local.pdf', 10));
  ctx.P.push('blob:local');
  ctx.EV_Q.push({ file: makeFile('new.pdf', 20), kind: 'pdf', thumb: 'blob:new' });
  ctx.S.url = CLOUD_URL;
  setCloudRead(ctx, [{ id: 'old-1' }]);
  ctx.__xhrResults.push({ body: response({ files: 3, added: 1 }) });

  await clickWithChoice(ctx, 'append');
  assert.equal(ctx.PK.length, 1);
  assert.equal(ctx.EV_Q.length, 1);
  assert.equal(ctx.__nodes.get('dqErr').hidden, false);

  ctx.__xhrResults.push({ body: response({ files: 3, added: 2 }) });
  await clickWithChoice(ctx, 'append');
  assert.equal(ctx.PK.length, 0);
  assert.equal(ctx.EV_Q.length, 0);
  assert.equal(ctx.__forms.length, 2);
});

test('Replace still uploads only the new queue and replaces previous evidence', async () => {
  const ctx = createContext();
  ctx.PK.push('p-old');
  ctx.PB.push(makeFile('old-local.pdf', 10));
  ctx.P.push('blob:old');
  ctx.EV_Q.push({ file: makeFile('replacement.pdf', 20), kind: 'pdf', thumb: 'blob:new' });
  ctx.S.url = CLOUD_URL;
  setCloudRead(ctx, [{ id: 'old-cloud-1' }, { id: 'old-cloud-2' }]);
  ctx.__xhrResults.push({ body: response({ files: 1, added: 1, mode: 'replace', deletedOld: 2 }) });

  await clickWithChoice(ctx, 'replace');

  const uploaded = ctx.__forms[0].fields.filter((field) => field.name === 'files');
  assert.deepEqual(Array.from(uploaded, (field) => field.filename), ['replacement.pdf']);
  assert.equal(ctx.PK.length, 0);
  assert.equal(ctx.EV_Q.length, 0);
});
