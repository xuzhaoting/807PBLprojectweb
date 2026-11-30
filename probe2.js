// CDP custom eval probe.
const { spawn } = require('child_process');
const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const PORT = 9335;
const PROFILE = 'C:\\Temp\\edge-cdp3';
const url = process.argv[2];
const W = parseInt(process.argv[3] || '1440', 10);
const H = parseInt(process.argv[4] || '900', 10);
const fs = require('fs');
const exprArg = process.argv[5] || '';
const expression = exprArg.startsWith('@') ? fs.readFileSync(exprArg.slice(1), 'utf8') : Buffer.from(exprArg, 'base64').toString('utf8');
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
  const once=(method,t=20000)=>new Promise((res,rej)=>{const a=evs.get(method)||[];a.push(res);evs.set(method,a);setTimeout(()=>rej(new Error('timeout '+method)),t);});
  const evaluate=async(e)=>{const r=await send('Runtime.evaluate',{expression:e,awaitPromise:true,returnByValue:true});return r.result?r.result.value:undefined;};
  await send('Page.enable'); await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride',{width:W,height:H,deviceScaleFactor:1,mobile:false});
  const loaded=once('Page.loadEventFired');
  await send('Page.navigate',{url}); await loaded.catch(()=>{}); await sleep(3000);
  const out = await evaluate(expression);
  console.log(JSON.stringify(out,null,1));
  ws.close(); try{edge.kill();}catch(e){} process.exit(0);
}
main().catch(e=>{console.error('PROBE2 ERROR:',e.message);process.exit(1);});
