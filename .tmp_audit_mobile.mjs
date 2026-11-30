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
function send(method, params = {}, sessionId) {
  return new Promise((resolve, reject) => {
    const id = ++seq; pending.set(id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) }));
  });
}
async function evalJs(expression) {
  const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }, sessionId);
  if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails));
  return r.result.value;
}
async function shot(name) {
  const s = await send('Page.captureScreenshot', { format: 'png' }, sessionId);
  fs.writeFileSync(outDir + '/' + name, Buffer.from(s.data, 'base64'));
}
async function goto(url) {
  await send('Page.navigate', { url }, sessionId);
  await sleep(400);
  for (let i = 0; i < 60; i++) {
    await sleep(200);
    try { if ((await evalJs('document.readyState')) === 'complete') break; } catch {}
  }
  await sleep(2400);
}
async function scrollTo(selector, offset = 0) {
  await evalJs(`(() => { const el = document.querySelector(${JSON.stringify(selector)}); if (!el) return; const y = el.getBoundingClientRect().top + window.scrollY - ${offset}; document.documentElement.style.scrollBehavior = "auto"; window.scrollTo(0, y); document.documentElement.style.scrollBehavior = ""; })()`);
  await sleep(900);
}

const { sessionId } = await send('Target.attachToTarget', { targetId: page.id, flatten: true });
await send('Page.enable', {}, sessionId);
await send('Runtime.enable', {}, sessionId);
await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true, screenWidth: 390, screenHeight: 844 }, sessionId);

const AUDIT_JS = `(() => {
  const vw = window.innerWidth;
  const doc = document.documentElement;
  const offenders = [];
  const tiny = [];
  const smallTargets = [];
  const all = Array.from(document.querySelectorAll('body *'));
  const scrollableAncestor = (el) => {
    let p = el.parentElement;
    while (p && p !== document.body) {
      const cs = getComputedStyle(p);
      if ((cs.overflowX === 'auto' || cs.overflowX === 'scroll' || cs.overflow === 'auto' || cs.overflow === 'scroll')) return true;
      p = p.parentElement;
    }
    return false;
  };
  all.forEach((el) => {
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
    if (fs && fs < 10.5 && txt.length > 1 && cs.display !== 'inline' && el.children.length === 0) {
      tiny.push({ tag: el.tagName.toLowerCase(), cls: (el.className || '').toString().slice(0, 50), fs: fs, txt: txt.slice(0, 24) });
    }
    if (el.matches('button, .btn, .pin, .zoom-btn, .lb-arrow, .lb-close, .pv-arrow, .pv-close, .cuisine-tab, .nav-toggle, .nav a')) {
      if (r.width < 32 || r.height < 32) smallTargets.push({ tag: el.tagName.toLowerCase(), cls: (el.className || '').toString().slice(0, 50), w: Math.round(r.width), h: Math.round(r.height), txt: (el.textContent || '').trim().slice(0, 18) });
    }
  });
  const header = document.querySelector('.site-header, .rpt-bar');
  const headerH = header ? Math.round(header.getBoundingClientRect().height) : 0;
  const firstSection = document.querySelector('section[id]');
  const scrollMargin = firstSection ? getComputedStyle(firstSection).scrollMarginTop : '0px';
  const broken = Array.from(document.images).filter(i => i.complete && i.naturalWidth === 0).map(i => i.getAttribute('src'));
  return {
    url: location.pathname.split('/').slice(-1)[0],
    vw, innerWidth: window.innerWidth, scrollW: doc.scrollWidth, clientW: doc.clientWidth,
    overflow: doc.scrollWidth > doc.clientWidth + 1,
    offenders: offenders.slice(0, 12),
    tinyCount: tiny.length, tiny: tiny.slice(0, 10),
    smallTargets: smallTargets.slice(0, 12),
    headerH, scrollMargin, broken
  };
})()`;

const pages = ['index.html', 'index-en.html', 'reports/yue-cai.html', 'reports/yue-cai-en.html', 'reports/zhe-cai.html'];
const results = [];

for (const p of pages) {
  await goto(rootUrl + p);
  const audit = await evalJs(AUDIT_JS);
  results.push(audit);
  const name = p.replace(/[/.]/g, '_');

  if (p === 'index.html') {
    const ids = ['origin', 'cuisines', 'artifacts', 'reports', 'journey', 'results'];
    await shot('home-00-hero.png');
    for (const id of ids) {
      await scrollTo('#' + id, audit.headerH + 8);
      await shot('home-' + id + '.png');
    }
    await evalJs('window.scrollTo(0, document.body.scrollHeight)');
    await sleep(900);
    await shot('home-footer.png');
    await evalJs('window.scrollTo(0, 0)');
    await sleep(600);
    await evalJs('document.getElementById("navToggle").click()');
    await sleep(700);
    await shot('home-nav-open.png');
    await evalJs('document.getElementById("navToggle").click()');
  } else if (p === 'index-en.html') {
    await shot('home-en-00-hero.png');
    await scrollTo('#artifacts', audit.headerH + 8);
    await shot('home-en-artifacts.png');
  } else {
    await shot(name + '-top.png');
    const slide = await evalJs('document.querySelector(".slide-card, .rpt-section") ? true : false');
    await evalJs('window.scrollTo(0, Math.round(window.scrollY + Math.min(1400, document.body.scrollHeight - innerHeight)))');
    await sleep(900);
    await shot(name + '-mid.png');
  }
}

const report = { viewport: '390x844 dpr2', results, exceptions };
console.log(JSON.stringify(report, null, 2));
ws.close();
