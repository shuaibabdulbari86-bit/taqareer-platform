const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const ROOT = __dirname + '/..';
const TOKEN = 'A'.repeat(40);

function makeNode() {
  return {
    hidden: false,
    disabled: false,
    value: '',
    textContent: '',
    innerHTML: '',
    style: {},
    classList: { add() {}, remove() {} },
    addEventListener() {},
    appendChild() {},
    remove() {},
  };
}

function loadOwnerHelpers() {
  const html = fs.readFileSync(`${ROOT}/site/site_org/owner.html`, 'utf8');
  const source = html.slice(html.indexOf('<script>') + 8, html.lastIndexOf('</script>'));
  const instrumented = source.replace('\n})();', '\n  globalThis.__ownerTest = { parseJson, validateMutation, validateUpload };\n})();');
  const nodes = new Map();
  const context = {
    console,
    setTimeout,
    clearTimeout,
    URL,
    window: {},
    fetch: async () => { throw new Error('network disabled in local owner tests'); },
    document: {
      getElementById(id) {
        if (!nodes.has(id)) nodes.set(id, makeNode());
        return nodes.get(id);
      },
      createElement: makeNode,
      querySelectorAll() { return []; },
    },
    localStorage: {
      length: 0,
      getItem() { return null; },
      key() { return null; },
    },
  };
  context.globalThis = context;
  vm.createContext(context);
  vm.runInContext(instrumented, context, { filename: 'site/site_org/owner.html' });
  return context.__ownerTest;
}

function mutation(action, overrides = {}) {
  return {
    ok: true,
    files: 1,
    removed: 1,
    cleanupPending: 0,
    updatedAt: '2026-12-26T00:00:00.000Z',
    ...(action === 'delete_report' ? { deletedReport: true } : {}),
    ...overrides,
  };
}

function upload(mode, overrides = {}) {
  return {
    ok: true,
    files: mode === 'append' ? 3 : 2,
    added: 1,
    appended: mode === 'append',
    replaced: mode === 'replace',
    replacedOne: mode === 'replace_one',
    deletedOld: mode === 'replace_one' ? 1 : 0,
    ...overrides,
  };
}

const owner = loadOwnerHelpers();

test('delete succeeds only when cleanup is complete', () => {
  const result = owner.validateMutation(
    mutation('delete_report', { storageDeleted: true }),
    { action: 'delete_report' },
  );
  assert.equal(result.cleanupPending, 0);
  assert.equal(result.storageDeleted, true);
});

test('delete report with cleanupPending is a partial success', () => {
  const result = owner.validateMutation(
    mutation('delete_report', { cleanupPending: 2 }),
    { action: 'delete_report' },
  );
  assert.equal(result.removed, 1);
  assert.equal(result.cleanupPending, 2);
  assert.equal(result.storageDeleted, false);
});

test('real delete failure is rejected', () => {
  assert.throws(
    () => owner.validateMutation({ error: 'storage unavailable' }, { action: 'delete_report' }),
    /استجابة الحذف|حذف سجل التقرير/,
  );
});

test('valid upload response is accepted', () => {
  const result = owner.validateUpload(upload('append'), { files: [{ id: 'old' }, { id: 'old-2' }] }, 'append', 1);
  assert.equal(result.ok, true);
  assert.equal(result.added, 1);
});

test('HTTP 200 with incomplete JSON is rejected by the contract validator', () => {
  assert.throws(
    () => owner.validateUpload({ ok: true }, { files: [{ id: 'old' }] }, 'append', 1),
    /استجابة الرفع|عقد الخادم/,
  );
});

test('successful replacement requires confirmation of the old file deletion', () => {
  const oldReport = { files: [{ id: 'old-file' }] };
  const result = owner.validateUpload(upload('replace_one'), oldReport, 'replace_one', 1);
  assert.equal(result.replacedOne, true);
  assert.equal(result.deletedOld, 1);
});

test('failed replacement is rejected and leaves the old local file state untouched', () => {
  const oldFile = { id: 'old-file', name: 'old.pdf' };
  const oldReport = { files: [oldFile] };
  assert.throws(
    () => owner.validateUpload(upload('replace_one', { deletedOld: 0 }), oldReport, 'replace_one', 1),
    /استبدال الشاهد القديم/,
  );
  assert.deepEqual(oldReport.files, [oldFile]);
});
