import fs from 'node:fs';
import { setTimeout as sleep } from 'node:timers/promises';

const base = 'http://127.0.0.1:9333';
const rootUrl = 'file:///C:/Users/Erin%20Xu/Desktop/web/';
const outDir = 'C:/Users/Erin Xu/Desktop/web/.tmp-audit';
fs.mkdirSync(outDir, { recursive: true });

const targets = await (await fetch(base + '/json/list')).json();
const page = targets.find((t) => t.type === 'page');
const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = () => reject(new Error('ws connect failed')); });
let seq = 0;
const pending = new Map();
const exceptions = [];
ws.onmessage = (ev) => {
  const msg = JSON.parse(ev.data);
  if (msg.id && pending.has(msg.id)) {
    const p = pending.get(msg.id); pending.delete(msg.id);
    if (msg.error) p.reject(new Error(JSON.stringify(msg.error))); else p.resolve(msg.result);
    return;
  }
  if (msg.method === 'Runtime.exceptionThrown') {
    const d = msg.params.exceptionDetails;
    exceptions.push(`${d.text} ${d.exception?.description || ''}`);
  }
};
function rawSend(method, params = {}, sessionId) {
  return new Promise((resolve, reject) => {
    const id = ++seq; pending.set(id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) }));
  });
}
const timeouts = [];
function send(method, params = {}, sessionId, ms = 15000) {
  return Promise.race([
    rawSend(method, params, sessionId),
    new Promise((_, reject) => setTimeout(() => { timeouts.push(method); reject(new Error('timeout: ' + method)); }, ms)),
  ]);
}
async function evalJs(expression, ms = 15000) {
  const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }, sessionId, ms);
  if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails));
  return r.result.value;
}
async function shot(name, ms = 20000) {
  const s = await send('Page.captureScreenshot', { format: 'png' }, sessionId, ms);
  fs.writeFileSync(outDir + '/' + name, Buffer.from(s.data, 'base64'));
  console.log('shot:', name);
}

const { sessionId } = await send('Target.attachToTarget', { targetId: page.id, flatten: true });
await send('Page.enable', {}, sessionId);
await send('Runtime.enable', {}, sessionId);
await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true, screenWidth: 390, screenHeight: 844 }, sessionId);
await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] }, sessionId);

async function goto(url) {
  await send('Page.navigate', { url }, sessionId);
  await sleep(500);
  for (let i = 0; i < 80; i++) {
    await sleep(200);
    try { if ((await evalJs('document.readyState')) === 'complete') break; } catch {}
  }
  await sleep(2000);
}

const AUDIT_JS = `(() => {
  const vw = window.innerWidth;
  const doc = document.documentElement;
  const offenders = [];
  const tiny = [];
  const smallTargets = [];
  const scrollableAncestor = (el) => {
    let p = el.parentElement;
    while (p && p !== document.body) {
      const cs = getComputedStyle(p);
      if (['auto', 'scroll'].includes(cs.overflowX) || ['auto', 'scroll'].includes(cs.overflow)) return true;
      p = p.parentElement;
    }
    return false;
  };
  document.querySelectorAll('body *').forEach((el) => {
    if (!(el instanceof HTMLElement)) return;
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden' || cs.opacity === '0') return;
    const r = el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) return;
    if ((r.right > vw + 1 || r.left < -1) && !scrollableAncestor(el)) {
      offenders.push({ tag: el.tagName.toLowerCase(), cls: (el.className || '').toString().slice(0, 70), left: Math.round(r.left), right: Math.round(r.right), w: Math.round(r.width) });
    }
    const fs = parseFloat(cs.fontSize);
    const txt = (el.textContent || '').trim();
    if (fs && fs < 10.5 && txt.length > 1 && el.children.length === 0 && !el.closest('.marquee')) {
      tiny.push({ tag: el.tagName.toLowerCase(), cls: (el.className || '').toString().slice(0, 50), fs, txt: txt.slice(0, 24) });
    }
    if (el.matches('button, .btn, .pin, .zoom-btn, .lb-arrow, .lb-close, .pv-arrow, .pv-close, .cuisine-tab, .nav-toggle')) {
      if (r.width < 32 || r.height < 32) smallTargets.push({ tag: el.tagName.toLowerCase(), cls: (el.className || '').toString().slice(0, 50), w: Math.round(r.width), h: Math.round(r.height), txt: (el.textContent || '').trim().slice(0, 18) });
    }
  });
  const header = document.querySelector('.site-header, .rpt-bar');
  const tabs = document.querySelector('.cuisine-tabs');
  const tabInfo = tabs ? (() => { const cs = getComputedStyle(tabs); return { overflowX: cs.overflowX, scrollW: tabs.scrollWidth, clientW: tabs.clientWidth, scrollable: tabs.scrollWidth > tabs.clientWidth + 1 }; })() : null;
  const stats = document.querySelector('.reports-stats');
  const statsCols = stats ? getComputedStyle(stats).gridTemplateColumns : null;
  return {
    vw, innerW: innerWidth, scrollW: doc.scrollWidth, clientW: doc.clientWidth,
    overflow: doc.scrollWidth > doc.clientWidth + 1,
    bodyH: document.body.scrollHeight,
    headerH: header ? Math.round(header.getBoundingClientRect().height) : 0,
    sectionPadTop: getComputedStyle(document.querySelector('section')).paddingTop,
    bodyFont: getComputedStyle(document.body).fontSize,
    offenders: offenders.slice(0, 12),
    tinyCount: tiny.length, tiny: tiny.slice(0, 8),
    smallTargets: smallTargets.slice(0, 12),
    tabInfo, statsCols,
    broken: Array.from(document.images).filter(i => i.complete && i.naturalWidth === 0).map(i => i.getAttribute('src'))
  };
})()`;

const results = {};

for (const p of ['index.html', 'index-en.html', 'reports/yue-cai.html', 'reports/yue-cai-en.html', 'reports/zhe-cai.html', 'reports/lu-cai.html']) {
  await goto(rootUrl + p);
  await evalJs(AUDIT_JS);
  // scroll through to force lazy loads
  await evalJs(`(() => { const h = document.body.scrollHeight; let y = 0; const step = 900; while (y < h) { window.scrollTo(0, y); y += step; } window.scrollTo(0, 0); })()`);
  await sleep(1200);
  const audit = await evalJs(AUDIT_JS);
  results[p] = audit;

  const name = p.replace(/[\/.]/g, '_');
  if (p === 'index.html') {
    for (const [slug, sel] of [['hero', '.hero'], ['cuisines', '#cuisines'], ['reports', '#reports'], ['journey', '#journey'], ['results', '#results'], ['footer', '.site-footer']]) {
      await evalJs(`(() => { const el = document.querySelector('${sel}'); window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - ${audit.headerH + 6}); })()`);
      await sleep(500);
      const top = await evalJs(`Math.round(document.querySelector('${sel}').getBoundingClientRect().top)`);
      await shot('home2-' + slug + '.png');
      console.log(slug, 'top after scroll:', top);
    }
    // reports stats specifically
    await evalJs(`(() => { const el = document.querySelector('.reports-stats'); window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 120); })()`);
    await sleep(500);
    await shot('home2-stats.png');
    // open nav
    await evalJs('window.scrollTo(0, 0)');
    await sleep(500);
    await evalJs('document.getElementById("navToggle").click()');
    await sleep(600);
    await shot('home2-nav.png');
  } else if (p === 'index-en.html') {
    await evalJs(`(() => { const el = document.querySelector('#artifacts'); window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - ${audit.headerH + 6}); })()`);
    await sleep(500);
    await shot('en-artifacts.png');
  } else {
    await shot(name + '-top.png');
    const h = audit.bodyH;
    await evalJs(`window.scrollTo(0, Math.round(${h} * 0.45))`);
    await sleep(600);
    await shot(name + '-mid.png');
  }
}

console.log(JSON.stringify({ results, exceptions, timeouts }, null, 2));
ws.close();
