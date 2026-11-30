// CDP probe: layout metrics of selected selectors.
const { spawn } = require('child_process');
const fs = require('fs');

const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const PORT = 9334;
const PROFILE = 'C:\\Temp\\edge-cdp2';
const url = process.argv[2];
const W = parseInt(process.argv[3] || '1440', 10);
const H = parseInt(process.argv[4] || '900', 10);
const selectors = JSON.parse(process.argv[5] || '["body",".hero",".hero-inner",".hero-copy",".hero-visual",".hero-title",".seal-orbit",".hero-side"]');

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function main() {
  const edge = spawn(EDGE, [
    '--headless', '--disable-gpu', '--no-sandbox', '--no-first-run', '--disable-extensions',
    '--remote-debugging-port=' + PORT, '--user-data-dir=' + PROFILE,
    '--window-size=' + W + ',' + H, 'about:blank',
  ], { stdio: 'ignore' });

  let target = null;
  for (let i = 0; i < 80; i++) {
    try {
      const r = await fetch('http://127.0.0.1:' + PORT + '/json/new?about:blank', { method: 'PUT' });
      target = await r.json();
      break;
    } catch (e) { await sleep(250); }
  }
  if (!target) throw new Error('no CDP');

  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  let id = 1;
  const pending = new Map();
  const events = new Map();
  ws.onmessage = (ev) => {
    const m = JSON.parse(ev.data);
    if (m.id && pending.has(m.id)) {
      const { res, rej } = pending.get(m.id); pending.delete(m.id);
      m.error ? rej(new Error(JSON.stringify(m.error))) : res(m.result); return;
    }
    if (m.method) { (events.get(m.method) || []).forEach((f) => f(m.params)); events.set(m.method, []); }
  };
  const send = (method, params = {}) => new Promise((res, rej) => {
    const i = id++; pending.set(i, { res, rej });
    ws.send(JSON.stringify({ id: i, method, params }));
  });
  const once = (method, t = 20000) => new Promise((res, rej) => {
    const arr = events.get(method) || []; arr.push(res); events.set(method, arr);
    setTimeout(() => rej(new Error('timeout ' + method)), t);
  });
  const evaluate = async (expression) => {
    const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    return r.result ? r.result.value : undefined;
  };

  await send('Page.enable');
  await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: false });
  const loaded = once('Page.loadEventFired');
  await send('Page.navigate', { url });
  await loaded.catch(() => {});
  await sleep(3000);

  const out = await evaluate(`(() => {
    const sels = ${JSON.stringify(selectors)};
    const data = {};
    for (const s of sels) {
      const els = document.querySelectorAll(s);
      data[s] = Array.from(els).slice(0, 3).map((el) => {
        const r = el.getBoundingClientRect();
        const cs = getComputedStyle(el);
        return {
          rect: { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) },
          display: cs.display, grid: cs.gridTemplateColumns, font: cs.fontFamily,
          fontSize: cs.fontSize, writingMode: cs.writingMode, transform: cs.transform,
          position: cs.position, opacity: cs.opacity, display2: cs.display,
        };
      });
    }
    return {
      innerWidth: window.innerWidth, innerHeight: window.innerHeight,
      docWidth: document.documentElement.scrollWidth,
      bodyClass: document.body.className,
      ready: document.body.classList.contains('is-ready'),
      sheets: Array.from(document.styleSheets).map((s) => s.href || 'inline'),
      fonts: Array.from(document.fonts).filter(f => f.status === 'loaded').map(f => f.family + ' ' + f.weight),
      data,
    };
  })()`);
  console.log(JSON.stringify(out, null, 1));
  ws.close();
  try { edge.kill(); } catch (e) {}
  process.exit(0);
}
main().catch((e) => { console.error('PROBE ERROR:', e.message); process.exit(1); });
