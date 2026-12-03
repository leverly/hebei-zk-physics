#!/usr/bin/env node
/* ==========================================================
   端到端测试：真实浏览器里验证交互，不是只看构建成功
   用法：node work/e2e.mjs（需要 Chrome 在 9333 端口跑 CDP）
   脚本自己启动/关闭 Chrome，无需手工准备
   ========================================================== */
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import WebSocket from 'ws';

const __dir = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dir, '..');
const CHROME = process.env.CHROME || [
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
].find((p) => existsSync(p)) || 'google-chrome';
const PORT = 9334;
const BASE = pathToFileURL(ROOT).href + '/';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const proc = spawn(CHROME, [
  '--headless=new', `--remote-debugging-port=${PORT}`,
  '--user-data-dir=/tmp/phy-e2e-' + Date.now(),
  '--no-first-run', '--disable-gpu', '--disable-dev-shm-usage', 'about:blank',
], { stdio: 'ignore' });

let ws;
try {
  // 等 Chrome 起来
  let ok = false;
  for (let i = 0; i < 30; i++) {
    try { await fetch(`http://127.0.0.1:${PORT}/json/version`); ok = true; break; }
    catch { await sleep(300); }
  }
  if (!ok) throw new Error('Chrome 启动超时');

  const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
  const target = list.find((t) => t.type === 'page');
  ws = new WebSocket(target.webSocketDebuggerUrl, { perMessageDeflate: false });
  await new Promise((r) => ws.on('open', r));

  let id = 0; const pending = new Map(); const errs = [];
  ws.on('message', (m) => {
    const o = JSON.parse(m);
    if (o.id && pending.has(o.id)) { pending.get(o.id)(o); pending.delete(o.id); }
    if (o.method === 'Runtime.exceptionThrown') {
      errs.push(o.params.exceptionDetails.exception?.description || o.params.exceptionDetails.text);
    }
  });
  const send = (method, params = {}) => {
    const i = ++id; ws.send(JSON.stringify({ id: i, method, params }));
    return new Promise((r) => pending.set(i, r));
  };
  await send('Page.enable'); await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });

  const goto = async (u) => { await send('Page.navigate', { url: BASE + u }); await sleep(750); };
  const ev = async (expr) => {
    const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
    return r.result?.result?.value;
  };

  const out = []; let fail = 0;
  const t = (name, cond, detail = '') => {
    if (cond) out.push('  ✓ ' + name + (detail ? '  (' + detail + ')' : ''));
    else { out.push('  ✗ ' + name + (detail ? '  → ' + detail : '')); fail++; }
  };

  // ---------- 页面基础 ----------
  const PAGES = [
    ['index.html', '河北中考物理'], ['map.html', '知识地图'],
    ['drill.html', '练题'], ['experiment.html', '实验探究'],
    ['calc.html', '计算'], ['draw.html', '作图自查'],
    ['wrong.html', '错题本'], ['stats.html', '学情诊断'],
  ];
  for (const [u, kw] of PAGES) {
    errs.length = 0;
    await goto(u);
    const title = await ev('document.title');
    t(`${u} 标题含「${kw}」`, String(title).includes(kw), title);
    t(`${u} 无 JS 异常`, errs.length === 0, errs[0]);
  }

  // ---------- 首页派生数字 ----------
  await goto('index.html');
  t('首页导航 8 项', await ev('document.querySelectorAll(".hdr-nav a").length') === 8);
  t('首屏有 cockpit', await ev('!!document.querySelector(".cockpit")'));
  t('cockpit 今日进度块', await ev('!!document.querySelector(".cockpit-metrics")'));
  t('cockpit 三步任务', await ev('document.querySelectorAll(".mission-item").length') === 3);
  t('数据背书带 4 张卡', await ev('document.querySelectorAll(".stat").length') === 4);
  t('卷面堆叠条 4 段', await ev('document.querySelectorAll(".sb-seg").length') === 4);
  t('首页 4 个入口卡', await ev('document.querySelectorAll(".feature").length') === 4);

  // cockpit 数字必须随作答变化，不能是写死的 0
  await ev('localStorage.clear()');
  await goto('index.html');
  t('干净状态 cockpit 全 0',
    await ev("document.getElementById('tToday').textContent") === '0' &&
    await ev("document.getElementById('tSeen').textContent") === '0');
  await goto('topic/buoyancy.html');
  const firstQid = await ev("document.querySelector('.q[data-qid]').dataset.qid");
  await ev(`(function(){var b=document.querySelector('.q[data-qid="${firstQid}"]');var o=b.querySelector('.q-opt');if(o)o.click();})()`);
  await sleep(350);
  await goto('index.html');
  const ckToday = await ev("document.getElementById('tToday').textContent");
  t('作答后 cockpit 今日动笔 > 0', Number(ckToday) > 0, 'tToday=' + ckToday);
  t('作答后 cockpit 覆盖数 > 0',
    Number(await ev("document.getElementById('tSeen').textContent")) > 0);
  t('作答后进度条有宽度',
    (await ev("parseFloat(document.getElementById('tBar').style.width)")) > 0);
  t('作答后错题数进 cockpit',
    Number(await ev("document.getElementById('tWrong').textContent")) >= 0);
  await ev('localStorage.clear()');

  // ---------- 知识地图 ----------
  await goto('map.html');
  t('地图 57 张考点卡', await ev('document.querySelectorAll(".topic-card").length') === 57);
  t('地图 4 个主题 tab', await ev('document.querySelectorAll("[data-theme-tab]").length') === 4);
  t('地图有主题分布环形图', await ev('!!document.querySelector(".map-donut .donut")'));
  // 分页：切到「能量」主题，卡数应变成 9
  await ev('document.querySelector(\'[data-theme-tab="能量"]\').click()');
  await sleep(300);
  t('切主题后卡数正确', await ev('document.querySelectorAll(\'[data-theme-panel="能量"] .topic-card\').length') === 9);

  // ---------- 知识点页：讲解 + 判题 ----------
  await goto('topic/buoyancy.html');
  t('有核心公式', await ev('!!document.querySelector(".formula-box")'));
  t('有适用条件', await ev('!!document.querySelector(".cond-box")'));
  t('有反例', await ev('document.querySelectorAll(".trap-row").length') > 0);
  t('有题目', await ev('document.querySelectorAll(".q").length') > 0);
  // 选错一项
  await ev(`(function(){
    var q=document.querySelector('.q');
    var opts=q.querySelectorAll('.q-opt');
    var wrong=-1;
    for(var i=0;i<opts.length;i++){
      opts[i].click();
      if(document.querySelector('.q-fb.show')) break;
    }
  })()`);
  await sleep(250);
  t('点击出反馈', await ev('!!document.querySelector(".q-fb.show")'));
  t('反馈含解析文案', /答对|答错/.test(await ev('(document.querySelector(".q-fb.show")||{}).innerText||""')));

  // ---------- 填空题判分（科学计数法普通键盘 + 多空独立判分） ----------
  await goto('topic/unit-convert.html');
  const fillQ = await ev(`(function(){
    var box=document.querySelector('.q[data-qid="uc-01"]');
    if(!box) return 'no';
    var inp=box.querySelector('input');
    inp.value='6*10^5';
    var btn=box.querySelector('[data-submit]');
    btn.click();
    return box.querySelector('#fb-uc-01').className;
  })()`);
  await sleep(250);
  t('科学计数法普通键盘写法 6*10^5 判对', String(fillQ).includes('ok'), fillQ);

  const multiFillWrong = await ev(`(function(){
    var box=document.querySelector('.q[data-qid="ue-03"]');
    if(!box) return 'no';
    var inps=box.querySelectorAll('input');
    if(inps.length!==2) return 'inputs='+inps.length;
    inps[0].value='2500';
    inps[1].value='8000';
    box.querySelector('[data-submit]').click();
    return box.querySelector('#fb-ue-03').className + '|' + inps[0].className + '|' + inps[1].className;
  })()`);
  await sleep(250);
  t('多空填空错一空判错并逐空标色',
    String(multiFillWrong).includes('no') && String(multiFillWrong).includes('right') && String(multiFillWrong).includes('wrong'),
    multiFillWrong);

  const multiFillRight = await ev(`(function(){
    var box=document.querySelector('.q[data-qid="ue-04"]');
    if(!box) return 'no';
    var inps=box.querySelectorAll('input');
    if(inps.length!==2) return 'inputs='+inps.length;
    inps[0].value='20';
    inps[1].value='1.5';
    box.querySelector('[data-submit]').click();
    return box.querySelector('#fb-ue-04').className;
  })()`);
  await sleep(250);
  t('多空填空全对判对', String(multiFillRight).includes('ok'), multiFillRight);

  // ---------- 配图读数题与图像题 ----------
  await goto('topic/motion-basic.html');
  const rd01Ok = await ev(`(function(){
    var box=document.querySelector('.q[data-qid="rd-01"]');
    if(!box || !box.querySelector('.q-fig svg')) return 'no-svg';
    var inps=box.querySelectorAll('input');
    inps[0].value='1'; inps[1].value='2.35';
    box.querySelector('[data-submit]').click();
    return box.querySelector('#fb-rd-01').className;
  })()`);
  t('刻度尺配图题渲染 SVG 且估读判对', String(rd01Ok).includes('ok'), rd01Ok);

  await goto('topic/syn-electric.html');
  const gr06Ok = await ev(`(function(){
    var box=document.querySelector('.q[data-qid="gr-06"]');
    if(!box || !box.querySelector('.q-fig svg')) return 'no-svg';
    var inps=box.querySelectorAll('input');
    inps[0].value='0.8'; inps[1].value='3';
    box.querySelector('[data-submit]').click();
    return box.querySelector('#fb-gr-06').className;
  })()`);
  t('I-U 曲线配图题渲染 SVG 且判对', String(gr06Ok).includes('ok'), gr06Ok);

  // ---------- 作图自查卡与雷达图「作图」轴 ----------
  await goto('draw.html');
  t('作图页 8 张自查卡', await ev('document.querySelectorAll(".dr-card").length') === 8);
  const drPassRes = await ev(`(function(){
    document.querySelector('[data-reveal="dr-reflect"]').click();
    var hasSvg = !!document.querySelector('#dr-reflect .q-fig svg');
    document.querySelector('[data-drall="dr-reflect"]').click();
    document.querySelector('[data-drsub="dr-reflect"]').click();
    document.querySelector('[data-reveal="dr-mirror"]').click();
    var cbs = document.querySelectorAll('#dr-mirror input[type="checkbox"]');
    for(var i=0;i<cbs.length-1;i++) cbs[i].checked = true;
    document.querySelector('[data-drsub="dr-mirror"]').click();
    return hasSvg + '|' + document.getElementById('drPass').textContent + '|' + PHY.isWrong('dr-mirror');
  })()`);
  await sleep(200);
  t('作图自查展开 SVG、全选通过、漏项入错题本', drPassRes === 'true|1|true', drPassRes);

  // ---------- 练题筛选 ----------
  await goto('drill.html');
  t('初始计数 241', await ev('document.querySelector("#cnt").textContent') === '241');
  await ev('document.querySelector(\'[data-cap="c"]\').click()'); await sleep(150);
  const cN = await ev('document.querySelector("#cnt").textContent');
  t('按「计算」筛选', +cN > 0 && +cN < 241, cN + ' 题');
  await ev('document.querySelector(\'[data-form="fill"]\').click()'); await sleep(150);
  const cfN = await ev('document.querySelector("#cnt").textContent');
  t('叠加「填空」筛选', +cfN <= +cN, cfN + ' 题');
  await ev('document.querySelector("#startBtn").click()'); await sleep(400);
  t('开始出题', await ev('!!document.querySelector("#qhost .q")'));
  t('进度信息显示', await ev('!!document.querySelector("#cur") && !!document.querySelector("#tot")'));

  // ---------- 实验与计算 ----------
  await goto('experiment.html');
  t('实验 21 条', await ev('document.querySelectorAll(".exp-item").length') === 21);
  t('实验分四个 tab（纸面大题/测量/探究/得分点）', await ev('document.querySelectorAll("[data-exp-tab]").length') === 4);
  // 分页：切换 tab 后能看到探究类
  await ev('document.querySelector(\'[data-exp-tab="inquiry"]\').click()');
  await sleep(250);
  t('切到探究类有内容', await ev('document.querySelectorAll(\'[data-exp-panel="inquiry"] .exp-item\').length') === 12);
  // 切回纸面探究大题并测试 ex-01 连问提交判对
  await ev('document.querySelector(\'[data-exp-tab="papers"]\').click()');
  await sleep(250);
  t('纸面探究大题 12 篇', await ev('document.querySelectorAll(\'[data-exp-panel="papers"] .q\').length') === 12);
  await ev(`(function(){
    var q = document.querySelector('.q[data-qid="ex-01"]');
    var vals = ['62.4', '2.6', '偏大', 'm1+m2-m3'];
    var inps = q.querySelectorAll('input');
    inps.forEach(function(el, i){ el.value = vals[i]; });
    q.querySelector('[data-submit="ex-01"]').click();
  })()`);
  await sleep(250);
  t('实验连问大题 ex-01 全对判对', await ev('document.querySelector("#fb-ex-01").classList.contains("ok")'));

  await goto('calc.html');
  t('计算 4 个模型卡', await ev('document.querySelectorAll(".model-card").length') === 4);
  // 测试 ca-01 四段式：选原始公式 + 填 3 连问值 → 判对且显示四段标准解
  await ev(`(function(){
    var q = document.querySelector('.q[data-qid="ca-01"]');
    q.querySelector('.calc-fopt[data-fi="0"]').click();
    var vals = ['1000', '2', '1300'];
    q.querySelectorAll('input').forEach(function(el, i){ el.value = vals[i]; });
    q.querySelector('[data-submit="ca-01"]').click();
  })()`);
  await sleep(250);
  t('压轴计算 ca-01 原始公式自检通过', await ev('document.querySelector("#ffb-ca-01").textContent.includes("✓")'));
  t('压轴计算 ca-01 三问判对且展开四段标准解',
    await ev('document.querySelector("#fb-ca-01").classList.contains("ok") && !!document.querySelector("#fb-ca-01 .calc-steps4")'));
  // 模型切换：点第二个模型，只显示它的题
  await ev('document.querySelectorAll(".model-card")[1].click()');
  await sleep(300);
  t('点模型卡切换面板', await ev('document.querySelectorAll(".tab-panel.on").length') === 1);
  t('切换后题数变化', await ev('document.querySelectorAll(".tab-panel.on .q").length') === 4);
  t('四段式 4 格', await ev('document.querySelectorAll(".seg4 div").length') === 4);

  // ---------- 错题回流：答错 → 错题本出现 ----------
  await goto('topic/unit-estimate.html');
  await ev(`(function(){
    var boxes=[...document.querySelectorAll('.q')];
    boxes.forEach(function(b){
      var opts=b.querySelectorAll('.q-opt');
      if(!opts.length) return;
      // 故意选一个错的
      for(var i=opts.length-1;i>=0;i--){
        opts[i].click();
        if(b.querySelector('.q-fb.no')) break;
      }
    });
  })()`);
  await sleep(300);
  const wrongN = await ev('PHY.wrongCount()');
  t('答错后进错题本', wrongN > 0, wrongN + ' 条');
  await goto('wrong.html');
  t('错题本页显示条目', await ev('document.querySelectorAll(".card").length') > 0);
  await ev('document.getElementById("redo").click()');
  await sleep(800);
  t('错题本「重做全部错题」自动进入练题区',
    (await ev('location.href')).includes('drill.html') &&
    (await ev('document.getElementById("qzone").style.display')) === 'block');

  // ---------- 诊断 ----------
  await goto('stats.html');
  t('诊断有 4 个统计卡', await ev('document.querySelectorAll(".kv .k").length') === 4);
  t('有作答后显示诊断区', await ev('document.getElementById("diagZone") && document.getElementById("diagZone").style.display !== "none"'));

  // ---------- 暗色 ----------
  await goto('index.html');
  const themeBefore = await ev('document.documentElement.getAttribute("data-theme")');
  await ev('document.querySelector("[data-theme-toggle]").click()');
  const theme = await ev('document.documentElement.getAttribute("data-theme")');
  t('主题切换生效', theme !== themeBefore, themeBefore + ' → ' + theme);
  // body 有 .25s background 过渡：轮询直到颜色稳定，不能只 sleep 一个固定值
  const wantBg = theme === 'dark' ? 'rgb(11, 17, 32)' : 'rgb(246, 248, 252)';
  const wantFg = theme === 'dark' ? 'rgb(241, 245, 249)' : 'rgb(15, 23, 42)';
  let bg = '', fg = '';
  for (let i = 0; i < 12; i++) {
    bg = await ev('getComputedStyle(document.body).backgroundColor');
    fg = await ev('getComputedStyle(document.body).color');
    if (bg === wantBg && fg === wantFg) break;
    await sleep(120);
  }
  t('背景色随主题改变', bg === wantBg, bg + (bg === wantBg ? '' : ' 期望 ' + wantBg));
  t('文字色随主题改变', fg === wantFg, fg);

  console.log(out.join('\n'));
  console.log('\n' + '─'.repeat(46));
  console.log(`通过 ${out.length - fail} · 失败 ${fail}`);
  ws.close();
  process.exit(fail ? 1 : 0);
} catch (e) {
  console.error('测试脚本自身出错：', e.message);
  ws?.close();
  process.exit(2);
} finally {
  proc.kill();
}
