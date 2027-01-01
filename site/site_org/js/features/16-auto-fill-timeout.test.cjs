const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const source = fs.readFileSync(new URL('./16-auto-fill.js', `file://${__filename}`), 'utf8');

function loadSandbox(fetchImpl) {
  const sandbox = {
    window: {
      REPORTS_AI_URL: 'https://worker.example.test',
      fetch: fetchImpl,
      AbortController
    },
    fetch: fetchImpl,
    AbortController,
    Response,
    setTimeout,
    clearTimeout,
    S: { type: 'تقرير تجريبي', g: 'ذكر/أنثى', l: {}, v: {} },
    get() { return ''; },
    L() { return []; },
    console
  };
  vm.createContext(sandbox);
  vm.runInContext(source, sandbox, { filename: '16-auto-fill.js' });
  return sandbox;
}

test('single and full-report timeout values are explicitly bounded', () => {
  const sandbox = loadSandbox(async () => new Response('{}'));
  assert.equal(sandbox.AI_SINGLE_REQUEST_TIMEOUT_MS, 90_000);
  assert.equal(sandbox.AI_BULK_REQUEST_TIMEOUT_MS, 150_000);
});

test('remoteFill forwards AbortController signal and returns valid sections', async () => {
  let receivedSignal;
  const sandbox = loadSandbox(async (_url, options) => {
    receivedSignal = options.signal;
    return new Response(JSON.stringify({ sections: { sample: ['اقتراح تجريبي صالح'] } }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    });
  });

  const result = await sandbox.remoteFill([['sample', 'قسم تجريبي', 'l']], { timeoutMs: 5_000 });
  assert.deepEqual(JSON.parse(JSON.stringify(result)), { sample: ['اقتراح تجريبي صالح'] });
  assert.ok(receivedSignal);
  assert.equal(receivedSignal.aborted, false);
});

test('remoteFill reports an explicit Arabic timeout and aborts the request', async () => {
  let receivedSignal;
  const sandbox = loadSandbox((_url, options) => new Promise((_resolve, reject) => {
    receivedSignal = options.signal;
    receivedSignal.addEventListener('abort', () => {
      const error = new Error('aborted');
      error.name = 'AbortError';
      reject(error);
    }, { once: true });
  }));

  await assert.rejects(
    sandbox.remoteFill([['sample', 'قسم تجريبي', 'l']], { timeoutMs: 1_000 }),
    /انتهت مهلة الاتصال بخدمة الذكاء الاصطناعي بعد 1 ثانية/
  );
  assert.ok(receivedSignal);
  assert.equal(receivedSignal.aborted, true);
});

test('user-facing AI messages no longer assume Gemini is the active provider', () => {
  assert.doesNotMatch(source, /خدمة Gemini|نتائج Gemini|رد Gemini|Gemini\./);
  assert.match(source, /تمت التعبئة بالذكاء الاصطناعي/);
});
