// Find which en.css rule breaks the English homepage layout.
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const PORT = 9337;
const PROFILE = 'C:\\Temp\\edge-cdp5';
const ROOT = 'C:\\Users\\Erin Xu\\Desktop\\web';
const W = 1440, H = 900;

const html = fs.readFileSync(path.join(ROOT, 'index-en.html'), 'utf8')
  .replace('<link rel="stylesheet" href="en.css">', '')
  .replace('<head>', '<head>\n<base href="file:///C:/Users/Erin%20Xu/Desktop/web/">');
const css = fs.readFileSync(path.join(ROOT, 'en.css'), 'utf8');
const harness = `<script>
window.__cssText = ${JSON.stringify(css)};
window.__test = async function () {
  const style = document.createElement('style');
  document.head.appendChild(style);
  const hi = document.querySelector('.hero-inner');
  const w = () => Math.round(hi.getBoundingClientRect().width * 100) / 100;
  const blocks = [];
  let depth = 0, start = 0;
  const s = window.__cssText.replace(/\\/\\*[\\s\\S]*?\\*\\//g, '');
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === '{') { if (depth === 0) start = i; depth++; }
    else if (c === '}') { depth--; if (depth === 0) blocks.push(s.slice(Math.max(0, start - 90), i + 1)); }
  }
  const results = [{ block: '(none)', width: w() }];
  let current = '';
  for (const b of blocks) {
    if (/^\\s*@import/.test(b)) continue;
    current += b + '\\n';
    style.textContent = current;
    await new Promise((r) => requestAnimationFrame(r));
    results.push({ block: b.replace(/\\s+/g, ' ').trim().slice(-90), width: w() });
  }
  return results;
};
</script>`;
const out = html.replace('</body>', harness + '\n</body>');
fs.writeFileSync('C:\\Temp\\bisect.html', out, 'utf8');

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function main() {
  const edge = spawn(EDGE, ['--headless','--disable-gpu','--no-sandbox','--no-first-run','--disable-extensions',
    '--remote-debugging-port='+PORT,'--user-data-dir='+PROFILE,'--window-size='+W+','+H,'about:blank'], { stdio: 'ignore' });
  let target = null;
  for (let i=0;i<80;i++){ try { const r=await fetch('http://127.0.0.1:'+PORT+'/json/new?about:blank',{method:'PUT'}); target=await r.json(); break; } catch(e){ await sleep(250);} }
  if(!target) throw new Error('no CDP');
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((res,rej)=>{ws.onopen=res;ws.onerror=rej;});
  let nid=1; const pend=new Map(); const evs=new Map();
  ws.onmessage=(ev)=>{ const m=JSON.parse(ev.data);
    if(m.id&&pend.has(m.id)){const {res,rej}=pend.get(m.id);pend.delete(m.id);m.error?rej(new Error(JSON.stringify(m.error))):res(m.result);return;}
    if(m.method){(evs.get(m.method)||[]).forEach(f=>f(m.params));evs.set(m.method,[]);} };
  const send=(method,params={})=>new Promise((res,rej)=>{const i=nid++;pend.set(i,{res,rej});ws.send(JSON.stringify({id:i,method,params}));});
  const once=(method,t=25000)=>new Promise((res,rej)=>{const a=evs.get(method)||[];a.push(res);evs.set(method,a);setTimeout(()=>rej(new Error('timeout '+method)),t);});
  await send('Page.enable'); await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride',{width:W,height:H,deviceScaleFactor:1,mobile:false});
  const loaded=once('Page.loadEventFired');
  await send('Page.navigate',{url:'file:///C:/Temp/bisect.html'}); await loaded.catch(()=>{});
  await sleep(3000);
  const r = await send('Runtime.evaluate', { expression: 'window.__test()', awaitPromise: true, returnByValue: true });
  console.log(JSON.stringify(r.result.value, null, 1));
  ws.close(); try{edge.kill();}catch(e){} process.exit(0);
}
main().catch(e=>{console.error('BISECT ERROR:',e.message);process.exit(1);});
