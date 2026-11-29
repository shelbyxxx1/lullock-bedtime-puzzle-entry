import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { connect, createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const capture = process.argv.includes('--shots');
const temporary = mkdtempSync(join(tmpdir(), 'lullock-browser-'));
const pause = (milliseconds) => new Promise((resolvePause) => setTimeout(resolvePause, milliseconds));
const gameSources = ['main', 'breath', 'config', 'audio', 'cylinder', 'input', 'random', 'render', 'shots'];
let chrome;
let server;
let socket;
let chromeOutput = '';
let serverOutput = '';

async function freePort() {
  const listener = createServer();
  await new Promise((resolveListen) => listener.listen(0, '127.0.0.1', resolveListen));
  const port = listener.address().port;
  await new Promise((resolveClose) => listener.close(resolveClose));
  return port;
}

async function waitPort(port) {
  for (let attempt = 0; attempt < 100; attempt += 1) {
    const ready = await new Promise((resolveConnect) => {
      const probe = connect(port, '127.0.0.1');
      probe.once('connect', () => { probe.destroy(); resolveConnect(true); });
      probe.once('error', () => resolveConnect(false));
    });
    if (ready) return;
    await pause(100);
  }
  throw new Error(`port ${port} did not open\n${chromeOutput}\n${serverOutput}`);
}

try {
  const serverPort = await freePort();
  const debugPort = await freePort();
  const origin = `http://127.0.0.1:${serverPort}`;
  const policy = 'hatch-webgl-allowed-domains-v1\n';
  const policyFile = join(temporary, 'webgl-policy.txt');
  writeFileSync(policyFile, policy);
  const policyHash = createHash('sha256').update(policy).digest('hex');
  server = spawn(process.execPath, ['serve.ts', '--port', String(serverPort)], { cwd: root });
  server.stdout.on('data', (chunk) => { serverOutput += chunk; });
  server.stderr.on('data', (chunk) => { serverOutput += chunk; });
  await waitPort(serverPort);
  const chromeArgs = [
    '--headless', '--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage',
    '--disable-background-networking', '--disable-component-update', '--disable-sync',
    '--no-first-run', '--no-default-browser-check', '--window-size=1280,800',
    `--ip-address-space-overrides=127.0.0.1:${serverPort}=public`,
    `--hatch-webgl-allowed-domains-file=${policyFile}`,
    `--hatch-webgl-allowed-domains-sha256=${policyHash}`,
    `--remote-debugging-port=${debugPort}`,
    `--user-data-dir=${join(temporary, 'profile')}`,
  ];
  chromeArgs.push('about:blank');
  chrome = spawn('/opt/meta-chromium/chrome', chromeArgs, { cwd: root });
  chrome.stdout.on('data', (chunk) => { chromeOutput += chunk; });
  chrome.stderr.on('data', (chunk) => { chromeOutput += chunk; });
  await waitPort(debugPort);
  let pageTarget;
  for (let attempt = 0; attempt < 100; attempt += 1) {
    const pageList = await (await fetch(`http://127.0.0.1:${debugPort}/json/list`)).json();
    pageTarget = pageList.find((page) => page.type === 'page');
    if (pageTarget) break;
    await pause(100);
  }
  assert.ok(pageTarget, 'Chrome opens a debugging page');
  socket = new WebSocket(pageTarget.webSocketDebuggerUrl);
  await new Promise((resolveOpen, rejectOpen) => {
    socket.addEventListener('open', resolveOpen, { once: true });
    socket.addEventListener('error', rejectOpen, { once: true });
  });
  let nextId = 0;
  const pending = new Map();
  const events = [];
  socket.addEventListener('message', (event) => {
    const message = JSON.parse(event.data);
    if (!message.id) {
      events.push(message);
      return;
    }
    const request = pending.get(message.id);
    if (!request) return;
    pending.delete(message.id);
    clearTimeout(request.timeout);
    if (message.error) request.reject(new Error(JSON.stringify(message.error)));
    else request.resolve(message.result);
  });

  function call(method, params = {}) {
    return new Promise((resolveCall, rejectCall) => {
      const id = ++nextId;
      const timeout = setTimeout(() => { pending.delete(id); rejectCall(new Error(`${method} timed out`)); }, 20000);
      pending.set(id, { resolve: resolveCall, reject: rejectCall, timeout });
      socket.send(JSON.stringify({ id, method, params }));
    });
  }

  async function evaluate(expression) {
    const result = await call('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    assert.equal(result.exceptionDetails, undefined, result.exceptionDetails?.text);
    return result.result.value;
  }

  async function until(expression, label) {
    for (let attempt = 0; attempt < 100; attempt += 1) {
      if (await evaluate(expression)) return;
      await pause(50);
    }
    throw new Error(`timed out waiting for ${label}`);
  }

  async function navigate(query = '') {
    const offset = events.length;
    await call('Page.navigate', { url: `${origin}/${query}` });
    await until('Boolean(document.querySelector("canvas")?.dataset.phase)', 'first game frame');
    await pause(100);
    const requests = events.slice(offset).filter((event) => event.method === 'Network.requestWillBeSent');
    assert.equal(requests.length, 10, 'only the document and nine local modules load');
    return offset;
  }

  async function key(keyValue, code, count = 1) {
    for (let index = 0; index < count; index += 1) {
      await call('Input.dispatchKeyEvent', { type: 'keyDown', key: keyValue, code });
      await call('Input.dispatchKeyEvent', { type: 'keyUp', key: keyValue, code });
    }
  }

  async function click(selector) {
    const point = await evaluate(`(() => { const rect = document.querySelector(${JSON.stringify(selector)}).getBoundingClientRect(); return {x: rect.x + rect.width / 2, y: rect.y + rect.height / 2}; })()`);
    await call('Input.dispatchMouseEvent', { type: 'mousePressed', button: 'left', clickCount: 1, ...point });
    await call('Input.dispatchMouseEvent', { type: 'mouseReleased', button: 'left', clickCount: 1, ...point });
  }

  await call('Runtime.enable');
  await call('Log.enable');
  await call('Network.enable');
  await call('Network.setCacheDisabled', { cacheDisabled: true });
  await call('Page.enable');
  await call('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });

  const shots = JSON.parse(readFileSync(join(root, 'shots.json'), 'utf8'));
  const states = [[0, 'play'], [1, 'play'], [3, 'lullaby'], [3, 'breath']];
  if (capture) mkdirSync(join(root, 'screenshots'), { recursive: true });
  const screenshotHashes = [];
  for (const [index, shot] of shots.entries()) {
    await navigate(shot.query);
    const data = await evaluate('({...document.querySelector("canvas").dataset})');
    assert.equal(Number(data.aligned), states[index][0]);
    assert.equal(data.phase, states[index][1]);
    if (capture) {
      const options = { format: 'jpeg', quality: 85, captureBeyondViewport: false };
      const first = Buffer.from((await call('Page.captureScreenshot', options)).data, 'base64');
      await pause(120);
      const second = Buffer.from((await call('Page.captureScreenshot', options)).data, 'base64');
      assert.ok(first.equals(second), `${shot.name} must not drift with wall-clock time`);
      writeFileSync(join(root, 'screenshots', shot.name), first);
      screenshotHashes.push(createHash('sha256').update(first).digest('hex'));
      console.log(`CAPTURE ${shot.name}: ${first.length} bytes, actual Chrome Canvas render`);
    }
  }
  if (capture) assert.equal(new Set(screenshotHashes).size, 4);
  console.log('PASS: four fixed-seed preview states');

  await navigate();
  await key('1', 'Digit1');
  await key('ArrowLeft', 'ArrowLeft', 20);
  await until('document.querySelector("canvas").dataset.aligned === "1"', 'first keyboard alignment');
  await key('Tab', 'Tab');
  assert.equal(await evaluate('document.querySelector("canvas").dataset.selected'), '2');
  await key('ArrowRight', 'ArrowRight', 11);
  await until('document.querySelector("canvas").dataset.aligned === "2"', 'second keyboard alignment');
  await key('3', 'Digit3');
  await key('ArrowLeft', 'ArrowLeft', 10);
  await until('document.querySelector("canvas").dataset.phase === "lullaby"', 'lullaby');
  await until('document.querySelector("canvas").dataset.phase === "breath"', 'breathing cue');
  await until('document.querySelector("#status").textContent.startsWith("breathe out")', 'first real five-second inhale');
  console.log('PASS: real keyboard turns, Tab, three locks, lullaby, lid close, first breath');
  console.log('Waiting through the remaining three slow breaths…');
  await pause(35500);
  assert.equal(await evaluate('document.querySelector("canvas").dataset.phase'), 'rest');
  assert.equal(await evaluate('document.querySelector("#status").textContent'), 'Goodnight.');
  const restCapture = await call('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
  writeFileSync(join(tmpdir(), 'lullock-rest-validation.png'), Buffer.from(restCapture.data, 'base64'));
  console.log('PASS: all four ten-second breaths finish in near-dark goodnight');

  await click('#rewind');
  await until('document.querySelector("canvas").dataset.phase === "play"', 'wind again');
  await key('r', 'KeyR');
  assert.equal(await evaluate('document.querySelector("canvas").dataset.aligned'), '0');
  await click('#sound-toggle');
  assert.equal(await evaluate('document.querySelector("#sound-toggle").getAttribute("aria-pressed")'), 'false');
  await click('#sound-toggle');
  assert.equal(await evaluate('document.querySelector("#sound-toggle").getAttribute("aria-pressed")'), 'true');

  await call('Input.dispatchMouseEvent', { type: 'mousePressed', x: 970, y: 399, button: 'left', clickCount: 1 });
  for (let drag = 0; drag < 7; drag += 1) {
    await call('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 970 - (drag + 1) * 75, y: 399, buttons: 1 });
  }
  await call('Input.dispatchMouseEvent', { type: 'mouseReleased', x: 445, y: 399, button: 'left', clickCount: 1 });
  await pause(800);
  assert.equal(await evaluate('document.querySelector("canvas").dataset.aligned'), '0', 'one full drag only turns a band a little');
  for (let drag = 0; drag < 2; drag += 1) {
    await call('Input.dispatchMouseEvent', { type: 'mousePressed', x: 970, y: 399, button: 'left', clickCount: 1 });
    const distance = drag === 0 ? 525 : 240;
    const steps = drag === 0 ? 7 : 4;
    for (let step = 0; step < steps; step += 1) {
      await call('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 970 - (step + 1) * distance / steps, y: 399, buttons: 1 });
    }
    await call('Input.dispatchMouseEvent', { type: 'mouseReleased', x: 970 - distance, y: 399, button: 'left', clickCount: 1 });
    await pause(800);
  }
  await until('document.querySelector("canvas").dataset.aligned === "1"', 'pointer alignment');
  await key('r', 'KeyR');
  console.log('PASS: wind again, R, sound toggle, and heavily damped pointer dragging');

  const beforeSilent = events.length;
  const silentPatch = await call('Page.addScriptToEvaluateOnNewDocument', {
    source: 'Object.defineProperty(window, "AudioContext", {value: class { constructor() { throw new Error("simulated unavailable audio"); } }}); Object.defineProperty(window, "webkitAudioContext", {value: undefined});',
  });
  await navigate();
  await key('ArrowLeft', 'ArrowLeft', 20);
  await until('document.querySelector("canvas").dataset.aligned === "1"', 'silent alignment');
  await call('Page.removeScriptToEvaluateOnNewDocument', { identifier: silentPatch.identifier });
  assert.equal(events.slice(beforeSilent).filter((event) => event.method === 'Runtime.exceptionThrown').length, 0);
  console.log('PASS: audio-unavailable fallback remains playable');

  const requests = events.filter((event) => event.method === 'Network.requestWillBeSent').map((event) => event.params);
  const permitted = new Set(['/', ...gameSources.map((name) => `/src/${name}.js`)]);
  const external = requests.filter(({ request }) => !request.url.startsWith(`${origin}/`));
  const runtime = requests.filter(({ request, type }) => !permitted.has(new URL(request.url).pathname) || !['Document', 'Script'].includes(type));
  const errors = events.filter((event) => event.method === 'Runtime.exceptionThrown'
    || (event.method === 'Runtime.consoleAPICalled' && event.params.type === 'error')
    || (event.method === 'Log.entryAdded' && event.params.entry.level === 'error')
    || event.method === 'Network.loadingFailed'
    || (event.method === 'Network.responseReceived' && event.params.response.status >= 400));
  assert.deepEqual(external, [], 'no external network requests');
  assert.deepEqual(runtime, [], 'no runtime network/API requests');
  assert.deepEqual(errors, [], 'no browser console or load errors');
  const report = {
    browser: '/opt/meta-chromium/chrome',
    screenshotCapture: 'Chrome DevTools Protocol Page.captureScreenshot, JPEG quality 85',
    launchArguments: chromeArgs.filter((argument) => !argument.includes(temporary)),
    viewport: '1280x800',
    consoleErrors: errors.length,
    externalRequests: external.length,
    runtimeRequests: runtime.length,
    localDocumentAndModuleLoads: requests.length,
    fullFourBreathSession: true,
    unavailableAudioTest: true,
    screenshots: capture ? shots.map((shot) => shot.name) : [],
    requests: requests.map(({ request, type }) => ({ url: request.url, type })),
  };
  writeFileSync(join(tmpdir(), 'lullock-browser-report.json'), `${JSON.stringify(report, null, 2)}\n`);
  console.log(`PASS: zero console errors; zero external/runtime requests (${requests.length} required local document/module loads)`);
  console.log('Browser log: /tmp/lullock-browser-report.json');
} finally {
  socket?.close();
  chrome?.kill('SIGTERM');
  server?.kill('SIGTERM');
  await pause(250);
  rmSync(temporary, { recursive: true, force: true });
}
