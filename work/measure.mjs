import { spawn } from 'node:child_process';
import WebSocket from 'ws';
const CHROME='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT=9350;
const proc=spawn(CHROME,['--headless=new',`--remote-debugging-port=${PORT}`,'--user-data-dir=/tmp/phy-m'+Date.now(),'--no-first-run','--disable-gpu','about:blank'],{stdio:'ignore'});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
for(let i=0;i<40;i++){try{await fetch(`http://127.0.0.1:${PORT}/json/version`);break;}catch{await sleep(300);}}
const list=await(await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
const t=list.find(x=>x.type==='page');
const ws=new WebSocket(t.webSocketDebuggerUrl,{perMessageDeflate:false});
await new Promise(r=>ws.on('open',r));
let id=0;const p=new Map();
ws.on('message',m=>{const o=JSON.parse(m);if(o.id&&p.has(o.id)){p.get(o.id)(o);p.delete(o.id);}});
const send=(m,q={})=>{const i=++id;ws.send(JSON.stringify({id:i,method:m,params:q}));return new Promise(r=>p.set(i,r));};
await send('Page.enable');
await send('Emulation.setDeviceMetricsOverride',{width:1280,height:900,deviceScaleFactor:1,mobile:false});
const B='file:///Users/sunzhidong/Desktop/thinking/hebei-zk-physics-site/';
const ev=async e=>{const r=await send('Runtime.evaluate',{expression:e,returnByValue:true});return r.result?.result?.value;};
const rows=[];
const pages=['index.html','map.html','drill.html','experiment.html','calc.html','wrong.html','stats.html',
 'topic/density.html','topic/buoyancy.html','topic/circuit-series.html','topic/density-app.html','topic/syn-electric.html','topic/unit-convert.html'];
for(const u of pages){
  await send('Page.navigate',{url:B+u}); await sleep(500);
  const h=await ev('document.documentElement.scrollHeight');
  const secs=await ev('document.querySelectorAll(".tp-sec,.section,.theme-block").length');
  const cards=await ev('document.querySelectorAll(".q,.topic-card,.exp-item,.card").length');
  rows.push({page:u,h,secs,cards,screens:(h/900).toFixed(1)});
}
console.log('页面'.padEnd(34)+'高度'.padStart(8)+'屏'.padStart(7)+'区块'.padStart(6)+'卡片/题'.padStart(8));
for(const r of rows) console.log(r.page.padEnd(34)+String(r.h).padStart(8)+String(r.screens).padStart(7)+String(r.secs).padStart(6)+String(r.cards).padStart(8));
const tot=rows.reduce((a,r)=>a+r.h,0);
console.log('\n这 13 页合计滚动高度:', tot, 'px =', (tot/900).toFixed(0), '屏');
ws.close();proc.kill();process.exit(0);
