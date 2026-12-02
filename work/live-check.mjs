#!/usr/bin/env node
/* 线上验收：确认 GitHub Pages 上的站真能用（不是只看 200）
   本地构建通过 ≠ 线上能用：子路径、相对链接、localStorage 在 https 下行为不同。
   用法：node work/live-check.mjs [baseUrl]
*/
import { spawn } from 'node:child_process';
import WebSocket from 'ws';

const BASE = process.argv[2] || 'https://leverly.github.io/hebei-zk-physics/';
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9342;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const proc = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${PORT}`,
  '--user-data-dir=/tmp/phy-live-' + Date.now(), '--no-first-run', '--disable-gpu', 'about:blank'], { stdio: 'ignore' });

let ws;
try {
  for (let i = 0; i < 40; i++) {
    try { await fetch(`http://127.0.0.1:${PORT}/json/version`); break; } catch { await sleep(300); }
  }
  const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
  const t = list.find((x) => x.type === 'page');
  ws = new WebSocket(t.webSocketDebuggerUrl, { perMessageDeflate: false });
  await new Promise((r) => ws.on('open', r));

  let id = 0; const p = new Map(); const errs = []; const failed = [];
  ws.on('message', (m) => {
    const o = JSON.parse(m);
    if (o.id && p.has(o.id)) { p.get(o.id)(o); p.delete(o.id); }
    if (o.method === 'Runtime.exceptionThrown') errs.push(o.params.exceptionDetails.exception?.description || o.params.exceptionDetails.text);
    if (o.method === 'Network.loadingFailed') failed.push(o.params.errorText);
  });
  const send = (m, q = {}) => { const i = ++id; ws.send(JSON.stringify({ id: i, method: m, params: q })); return new Promise((r) => p.set(i, r)); };
  await send('Page.enable'); await send('Runtime.enable'); await send('Network.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });

  const ev = async (e) => { const r = await send('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true }); return r.result?.result?.value; };
  const goto = async (u) => { await send('Page.navigate', { url: BASE + u }); await sleep(1200); };

  const out = []; let fail = 0;
  const T = (n, c, d = '') => { if (c) out.push('  ✓ ' + n + (d ? '  (' + d + ')' : '')); else { out.push('  ✗ ' + n + (d ? '  → ' + d : '')); fail++; } };

  await goto('');
  T('首页标题', String(await ev('document.title')).includes('河北中考物理'), await ev('document.title'));
  T('CSS 已生效', await ev('getComputedStyle(document.querySelector(".hero h1")).fontWeight') !== '400');
  T('导航 7 项', await ev('document.querySelectorAll(".hdr-nav a").length') === 7);
  T('无 JS 异常', errs.length === 0, errs[0]);
  T('无资源加载失败', failed.length === 0, failed[0]);

  await goto('map.html');
  T('知识地图 57 卡', await ev('document.querySelectorAll(".topic-card").length') === 57);
  await ev('document.querySelector(".topic-card").click()'); await sleep(1400);
  T('点子路径页面可跳转', await ev('!!document.querySelector(".tp-head h1")'), await ev('location.pathname'));
  T('知识点页有讲解与题目', await ev('!!document.querySelector(".formula-box")||!!document.querySelector(".key-list")') && await ev('document.querySelectorAll(".q").length') > 0);

  await ev(`(function(){var b=document.querySelector('.q');var o=b&&b.querySelector('.q-opt');if(o)o.click();})()`);
  await sleep(400);
  T('判题交互可用', await ev('!!document.querySelector(".q-fb.show")'));
  T('localStorage 可写（错题本依赖）', await ev(`(function(){try{localStorage.setItem('__t','1');var v=localStorage.getItem('__t')==='1';localStorage.removeItem('__t');return v;}catch(e){return false;}})()`) === true);

  await goto('drill.html');
  T('练题 169 题', await ev('document.querySelector("#cnt").textContent') === '169');
  await ev('document.querySelector(\'[data-cap="x"]\').click()'); await sleep(200);
  const n = await ev('document.querySelector("#cnt").textContent');
  T('三维筛选可用', +n > 0 && +n < 169, n + ' 题');

  await goto('');
  await ev('localStorage.setItem("hbzk-phy-theme-v1","dark")');
  await goto(''); await sleep(400);
  T('暗色在线上生效', await ev('getComputedStyle(document.body).backgroundColor') === 'rgb(11, 17, 32)');

  console.log(out.join('\n'));
  console.log('\n通过 ' + (out.length - fail) + ' · 失败 ' + fail);
  ws.close();
  process.exit(fail ? 1 : 0);
} catch (e) {
  console.error('脚本出错：', e.message);
  ws?.close();
  process.exit(2);
} finally {
  proc.kill();
}
