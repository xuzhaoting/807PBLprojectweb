// Headless screenshot helper via Chrome DevTools Protocol.
// Usage: node shot.js <url> <outDir> <prefix> <width> <height> [chunk] [mobile]
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const PORT = 9333;
const PROFILE = 'C:\\Temp\\edge-cdp';
const url = process.argv[2];
const outDir = process.argv[3];
const prefix = process.argv[4];
const W = parseInt(process.argv[5] || '1440', 10);
const H = parseInt(process.argv[6] || '900', 10);
const CHUNK = parseInt(process.argv[7] || '1400', 10);
const MOBILE = (process.argv[8] || '') === 'mobile';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function main() {
  fs.mkdirSync(outDir, { recursive: true });
  const edge = spawn(EDGE, [
    '--headless', '--disable-gpu', '--no-sandbox', '--no-first-run',
    '--disable-extensions', '--hide-scrollbars',
    '--remote-debugging-port=' + PORT,
    '--user-data-dir=' + PROFILE,
    '--window-size=' + W + ',' + H,
    'about:blank',
  ], { stdio: 'ignore' });

  let target = null;
  for (let i = 0; i < 80; i++) {
    try {
      const r = await fetch('http://127.0.0.1:' + PORT + '/json/new?about:blank', { method: 'PUT' });
      target = await r.json();
      break;
    } catch (e) {
      await sleep(250);
    }
  }
  if (!target) throw new Error('Edge CDP not reachable');

  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((res, rej) => {
    ws.onopen = res;
    ws.onerror = rej;
  });

  let nextId = 1;
  const pending = new Map();
  const events = new Map();
  ws.onmessage = (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.id && pending.has(msg.id)) {
      const { res, rej } = pending.get(msg.id);
      pending.delete(msg.id);
      msg.error ? rej(new Error(JSON.stringify(msg.error))) : res(msg.result);
      return;
    }
    if (msg.method) {
      const list = events.get(msg.method) || [];
      list.forEach((fn) => fn(msg.params));
      events.set(msg.method, []);
    }
  };
  const send = (method, params = {}) => new Promise((res, rej) => {
    const id = nextId++;
    pending.set(id, { res, rej });
    ws.send(JSON.stringify({ id, method, params }));
  });
  const once = (method, timeout = 20000) => new Promise((res, rej) => {
    const list = events.get(method) || [];
    list.push(res);
    events.set(method, list);
    setTimeout(() => rej(new Error('timeout waiting ' + method)), timeout);
  });
  const evaluate = async (expression) => {
    const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    return r.result ? r.result.value : undefined;
  };

  await send('Page.enable');
  await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', {
    width: W, height: H, deviceScaleFactor: 1, mobile: MOBILE,
  });
  const loaded = once('Page.loadEventFired');
  await send('Page.navigate', { url });
  await loaded.catch(() => {});
  await sleep(2600);

  const height = await evaluate(`(async () => {
    const step = Math.round(window.innerHeight * 0.75);
    const total = () => document.documentElement.scrollHeight;
    for (let y = 0; y < total(); y += step) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 110));
    }
    window.scrollTo(0, 0);
    await new Promise((r) => setTimeout(r, 600));
    for (let i = 0; i < 40; i++) {
      if (Array.from(document.images).every((im) => im.complete)) break;
      await new Promise((r) => setTimeout(r, 150));
    }
    return total();
  })()`);

  const files = [];
  for (let y = 0, i = 0; y < height; y += CHUNK, i++) {
    const h = Math.min(CHUNK, height - y);
    const shot = await send('Page.captureScreenshot', {
      format: 'png',
      captureBeyondViewport: true,
      clip: { x: 0, y, width: W, height: h, scale: 1 },
    });
    const file = path.join(outDir, prefix + '-' + String(i).padStart(2, '0') + '.png');
    fs.writeFileSync(file, Buffer.from(shot.data, 'base64'));
    files.push(file);
  }
  console.log(JSON.stringify({ height, width: W, files }));

  ws.close();
  try { edge.kill(); } catch (e) {}
  await sleep(500);
  try { process.kill(edge.pid); } catch (e) {}
  process.exit(0);
}

main().catch((e) => {
  console.error('SHOT ERROR:', e.message);
  process.exit(1);
});
