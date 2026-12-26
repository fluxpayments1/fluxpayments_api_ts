/**
 * CMMT and the AWS WAF browser token (change tickets fluxpayments1/flux_container#248, #297).
 *
 * Runs the real src/ajax/lib/CMMT.ts (compiled here with the project's own TypeScript) in a fake browser with a
 * fake network, and checks that the browser calls:
 *   - send the token header from the page's loader (window.fluxWafToken);
 *   - on the firewall refusing the token (a 403 with x-flux-waf: token) get a brand-new token and are sent
 *     exactly once more, and never on any other answer or on a network error;
 *   - go out once with no header when there is no loader, or with the header only for an older loader;
 * and that the websocket handshake gets one more try with a brand-new token when it fails before opening.
 *
 * With the superproject's loader beside it (../hosted_fields/src/coordinator/waf-token.js, or the path in
 * WAF_LOADER) every case also runs with the real loader; without it, those cases are skipped and named.
 *
 * Run: npm ci, then node tests/cmmt-waf.test.js
 */
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const ts = require('typescript');

const ROOT = path.resolve(__dirname, '..');
const CMMT_TS = path.join(ROOT, 'src/ajax/lib/CMMT.ts');
const LOADER = process.env.WAF_LOADER || path.resolve(ROOT, '../hosted_fields/src/coordinator/waf-token.js');
const REFUSAL = { 'x-flux-waf': 'token' };

const compiled = ts.transpileModule(fs.readFileSync(CMMT_TS, 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2017, esModuleInterop: true,
    experimentalDecorators: true, emitDecoratorMetadata: true },
  fileName: 'CMMT.ts',
}).outputText;

/** A fresh fake browser with CMMT in it. `loader`: 'real', 'stub', 'old' (get only) or 'none'. */
function browser(loader, { answers = [], sockets = [] } = {}) {
  const sent = [];
  const opened = [];
  const aws = { current: 'tok-0', forced: 0 };
  const stub = { refreshes: 0 };

  class FakeAxios {
    request(cfg) {
      sent.push(cfg);
      const next = answers.shift();
      if (!next) return Promise.reject(new Error('no answer scripted'));
      if (next instanceof Error) return Promise.reject(next);
      return Promise.resolve(next);
    }
  }
  class AjaxRequestHandle {
    constructor(req, res, sec) {
      this.securityHandler = sec;
      this.request = { loadClientData() {}, getRequestAsString: () => '{"objectType":"x"}' };
      this.response = { setResponseJSON: (d) => ({ getClientReturnValue: () => d }) };
    }
  }
  class FakeSocket {
    constructor(url) {
      this.url = url;
      opened.push(this);
      const outcome = sockets.shift() || 'error';
      Promise.resolve().then(() => (outcome === 'open' ? this.onopen() : this.onerror(new Error('handshake failed'))));
    }
    send(m) { this.loginMessage = m; }
  }

  const listeners = {};
  const win = {
    console: { log() {} },
    Promise, Object, JSON, Error, Map, Array, String,
    setTimeout: () => 0, clearTimeout: () => {},
    Date,
    location: { hostname: 'portal.fluxpayments.com' },
    WebSocket: FakeSocket,
    addEventListener: (t, fn) => { (listeners[t] = listeners[t] || []).push(fn); },
  };
  win.window = win;
  win.document = { cookie: '', visibilityState: 'visible', addEventListener: win.addEventListener, createElement: () => ({}), head: { appendChild() {} } };
  win.AwsWafIntegration = {
    getToken: async () => aws.current,
    forceRefreshToken: async () => { aws.forced++; aws.current = `new-${aws.forced}`; win.document.cookie = `aws-waf-token=${aws.current}`; return aws.current; },
  };
  vm.createContext(win);

  if (loader === 'real') {
    vm.runInContext(fs.readFileSync(LOADER, 'utf8'), win, { filename: 'waf-token.js' });
  } else if (loader === 'stub' || loader === 'old') {
    // The loader's contract (hosted_fields/test/waf-token.test.js checks the real one): send() retries once
    // on x-flux-waf: token; refresh() gives a brand-new token.
    let token = 'tok-0';
    const hdr = (t) => (t ? { 'x-aws-waf-token': t } : {});
    const refused = (r) => !!r && r.status === 403 && !!r.headers && (r.headers['x-flux-waf'] === 'token' || (typeof r.headers.get === 'function' && r.headers.get('x-flux-waf') === 'token'));
    win.fluxWafToken = { get: async () => token, header: 'x-aws-waf-token' };
    if (loader === 'stub') {
      win.fluxWafToken.refresh = async () => { stub.refreshes++; token = `new-${stub.refreshes}`; return token; };
      win.fluxWafToken.send = async (fn) => {
        const res = await fn(hdr(token));
        if (!refused(res)) return res;
        return fn(hdr(await win.fluxWafToken.refresh()));
      };
    }
  }

  const modules = {
    axios: { Axios: FakeAxios, HttpStatusCode: {}, AxiosHeaders: class {} },
    'lodash/cloneDeep': (x) => JSON.parse(JSON.stringify(x)),
    ws: { WebSocket: class {}, WebSocketServer: class {} },
    https: { Agent: class { constructor() {} } },
    '../../env.json': { API_CONNECTION_ENDPOINT_PROD: 'https://api.fluxpayments.com/api/post/', AI_CONNECTION_ENDPOINT_PROD: 'https://ai.fluxpayments.com/', WEBSOCKET_CONNECTION_ENDPOINT_PROD: 'wss://ws.fluxpayments.com/', MODE: 'PROD' },
    './AjaxRequestHandle': { AjaxRequestHandle },
  };
  const req = (name) => {
    if (name in modules) return modules[name];
    return {}; // type-only imports (SecurityHandler, RequestBody, ResponseBody, IFlux)
  };
  const mod = { exports: {} };
  vm.runInContext(`(function (exports, require, module) {${compiled}\n})`, win)(mod.exports, req, mod);
  const CMMT = mod.exports.CMMT;
  const sec = {
    createHeaders: async () => new Map([['x-flux-session', 's1']]),
    encodeRequest: async (body) => body,
    decodeResponse: async (data) => data,
  };
  const forced = () => (loader === 'real' ? aws.forced : stub.refreshes);
  return {
    CMMT, sent, opened, forced, win,
    call: () => CMMT.fetch(class {}, class {}, 'getPartnerDashboard', 'POST', sec),
    callGeneric: () => CMMT.fetchGeneric(class {}, class {}, class {}, 'listMemberships', 'POST', sec),
    socket: () => CMMT.initializeBrowserWebsocketConnection('subscribe', { login: 1 }),
  };
}

const ok = (data = 'fine') => ({ status: 200, data, headers: {} });
const answer = (status, headers = {}) => ({ status, data: `status ${status}`, headers });
const axiosHeaders = (h) => ({ get: (n) => h[n.toLowerCase()] ?? null }); // AxiosHeaders answers get()
const token = (cfg) => cfg.headers['x-aws-waf-token'];
const outcome = (p) => p.then((v) => ({ value: v }), (e) => ({ error: e }));

const scenarios = [];
const scenario = (name, loaders, fn) => { for (const l of loaders) scenarios.push({ name: `${name} [${l} loader]`, loader: l, fn }); };
function assert(cond, msg) { if (!cond) throw new Error(msg); }

scenario('a call sends the token, the session headers and the Web endpoint', ['real', 'stub'], async (l) => {
  const b = browser(l, { answers: [ok('dash')] });
  const r = await b.call();
  assert(r === 'dash', `got ${r}`);
  assert(b.sent.length === 1 && token(b.sent[0]) === 'tok-0', `headers: ${JSON.stringify(b.sent.map((c) => c.headers))}`);
  assert(b.sent[0].headers['x-flux-session'] === 's1' && b.sent[0].headers['Content-Type'] === 'application/json', 'lost the session or content headers');
  assert(b.sent[0].url === 'https://api.fluxpayments.com/api/post/getPartnerDashboardWeb', `url ${b.sent[0].url}`);
  assert(b.forced() === 0, 'asked for a new token with no refusal');
});

scenario('the firewall refuses the token: one brand-new token and exactly one more try', ['real', 'stub'], async (l) => {
  for (const headers of [REFUSAL, axiosHeaders(REFUSAL)]) {
    const b = browser(l, { answers: [answer(403, headers), ok('after retry')] });
    const r = await b.call();
    assert(r === 'after retry', `got ${r}`);
    assert(b.sent.length === 2 && token(b.sent[0]) === 'tok-0' && token(b.sent[1]) === 'new-1', `tokens sent: ${b.sent.map(token)}`);
    assert(b.sent[1].data === b.sent[0].data && b.sent[1].headers['x-flux-session'] === 's1', 'the retry must send the same call');
    assert(b.forced() === 1, `brand-new tokens: ${b.forced()}`);
  }
  const g = browser(l, { answers: [answer(403, REFUSAL), ok(['m1'])] });
  const list = await g.callGeneric();
  assert(g.sent.length === 2 && token(g.sent[1]) === 'new-1' && JSON.stringify(list) === '["m1"]', 'fetchGeneric did not retry the refusal');
});

scenario('refused twice: the second refusal comes back as an error with its status, no third try', ['real', 'stub'], async (l) => {
  const b = browser(l, { answers: [answer(403, REFUSAL), answer(403, REFUSAL), ok()] });
  const r = await outcome(b.call());
  assert(r.error && r.error.status === 403, `expected the 403 back, got ${JSON.stringify(r)}`);
  assert(b.sent.length === 2, `tries: ${b.sent.length}`);
});

scenario('no retry on any other answer or on a network error (a call that may have reached Flux is never sent twice)', ['real', 'stub'], async (l) => {
  for (const a of [answer(403), answer(403, { 'x-flux-waf': 'rate' }), answer(401, REFUSAL), answer(500), answer(410), new Error('Network Error')]) {
    const b = browser(l, { answers: [a, ok()] });
    const r = await outcome(b.call());
    assert(r.error, `expected an error for ${a.status || a.message}`);
    assert(b.sent.length === 1, `${a.status || a.message}: sent ${b.sent.length} times`);
    assert(b.forced() === 0, `${a.status || a.message}: asked for a new token`);
  }
});

scenario('no loader: one try, no header, as before', ['none'], async (l) => {
  const b = browser(l, { answers: [answer(403, REFUSAL), ok()] });
  const r = await outcome(b.call());
  assert(r.error && r.error.status === 403 && b.sent.length === 1 && token(b.sent[0]) === undefined, `sent ${b.sent.length}, header ${token(b.sent[0])}`);
});

scenario('an older loader (get only): the header, one try', ['old'], async (l) => {
  const b = browser(l, { answers: [answer(403, REFUSAL), ok()] });
  const r = await outcome(b.call());
  assert(r.error && b.sent.length === 1 && token(b.sent[0]) === 'tok-0', `sent ${b.sent.length}, header ${token(b.sent[0])}`);
});

scenario('websocket: a handshake that fails before opening gets a brand-new token and one more try', ['real', 'stub'], async (l) => {
  const b = browser(l, { sockets: ['error', 'open'] });
  const ws = await b.socket();
  assert(b.opened.length === 2 && ws === b.opened[1], `sockets opened: ${b.opened.length}`);
  assert(b.opened[1].url === 'wss://ws.fluxpayments.com/subscribe' && b.opened[1].loginMessage === '{"login":1}', 'the retry is not the same handshake');
  assert(b.forced() === 1, `brand-new tokens: ${b.forced()}`);
  const twice = browser(l, { sockets: ['error', 'error', 'open'] });
  const r = await outcome(twice.socket());
  assert(r.error && twice.opened.length === 2, `failing twice: expected an error after 2 tries, got ${twice.opened.length}`);
  const fine = browser(l, { sockets: ['open'] });
  await fine.socket();
  assert(fine.opened.length === 1 && fine.forced() === 0, 'a handshake that opened was tried again');
});

scenario('websocket without the loader (or an older one): fails as before, one try', ['none', 'old'], async (l) => {
  const b = browser(l, { sockets: ['error', 'open'] });
  const r = await outcome(b.socket());
  assert(r.error && b.opened.length === 1, `tries: ${b.opened.length}`);
});

// ---- a request the server holds back for a passkey (change ticket fluxpayments1/flux_container#359)
const held = (need, action) => ({ status: 412, headers: {}, data: JSON.stringify({ passkey: need, action, message: 'Confirm with your passkey to continue.' }) });

scenario('held for a passkey: the page confirms and the same call goes out exactly once more', ['stub', 'none'], async (l) => {
  for (const make of ['call', 'callGeneric']) {
    const b = browser(l, { answers: [held('confirm', 'TRANSFERS'), ok('done')] });
    const asked = [];
    b.CMMT.passkeyHandler = async (h) => { asked.push(h); return true; };
    const r = await b[make]();
    assert(r === 'done' && b.sent.length === 2 && b.sent[1].data === b.sent[0].data && b.sent[1].url === b.sent[0].url, `${make}: ${r}, sent ${b.sent.length}`);
    assert(asked.length === 1 && asked[0].need === 'confirm' && asked[0].action === 'TRANSFERS', JSON.stringify(asked));
  }
});

scenario('held for a passkey: not confirmed, no page to ask, or held again: the sentence comes back, no further try', ['stub'], async (l) => {
  for (const [handler, answers, tries] of [
    [async () => false, [held('confirm', 'TRANSFERS'), ok()], 1],
    [null, [held('confirm', 'TRANSFERS'), ok()], 1],
    [async () => true, [held('confirm', 'TRANSFERS'), held('rest', 'TRANSFERS'), ok()], 2],
  ]) {
    const b = browser(l, { answers });
    b.CMMT.passkeyHandler = handler;
    const r = await outcome(b.call());
    assert(r.error && r.error.status === 412 && r.error.message === 'Confirm with your passkey to continue.', `error: ${r.error && r.error.message}`);
    assert(b.sent.length === tries, `tries: ${b.sent.length}`);
  }
});

scenario('any other refusal never asks for a passkey', ['stub'], async (l) => {
  for (const a of [answer(412), { status: 412, headers: {}, data: '{"error":"x"}' }, { status: 401, headers: {}, data: held('confirm').data }, answer(500)]) {
    const b = browser(l, { answers: [a, ok()] });
    let asked = 0;
    b.CMMT.passkeyHandler = async () => { asked++; return true; };
    const r = await outcome(b.call());
    assert(r.error && r.error.message === a.data && b.sent.length === 1 && asked === 0, `${a.status}: asked ${asked}, sent ${b.sent.length}`);
  }
});

(async () => {
  const haveReal = fs.existsSync(LOADER);
  let failed = 0, skipped = 0, ran = 0;
  for (const s of scenarios) {
    if (s.loader === 'real' && !haveReal) { skipped++; console.log(`  SKIP ${s.name}: no loader at ${LOADER}`); continue; }
    ran++;
    try { await s.fn(s.loader); console.log(`  ok   ${s.name}`); }
    catch (e) { failed++; console.log(`  FAIL ${s.name}\n       ${e.message}`); }
  }
  console.log(failed ? `\n${failed} of ${ran} failed` : `\nall ${ran} passed${skipped ? `, ${skipped} skipped` : ''}`);
  process.exit(failed ? 1 : 0);
})();
