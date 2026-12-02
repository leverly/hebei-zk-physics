#!/usr/bin/env node
/* ==========================================================
   构建器：生成全站 HTML
   用法：node build.mjs
   ========================================================== */
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { TOPICS, CAP_NAME, FORM_NAME, FORM_SCORE, TOPIC_STATS } from './src/topics.mjs';
import { EXPERIMENTS } from './src/exams.mjs';
import { QUESTIONS as QUESTIONS1 } from './src/questions.mjs';
import { QUESTIONS2 } from './src/questions2.mjs';
import { LESSONS } from './src/lessons.mjs';

const QUESTIONS = [...QUESTIONS1, ...QUESTIONS2];
import {
  SITE, NAV, TOKENS, HEAD_CSS, COMMON_CSS, THEME_INIT, THEME_SCRIPT,
  headerHtml, footerHtml, page,
} from './work/shell.mjs';

const __dir = dirname(fileURLToPath(import.meta.url));
const OUT = __dir;

const esc = (s) => String(s == null ? '' : s)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;');

let written = 0;
function write(rel, content) {
  const p = join(OUT, rel);
  mkdirSync(dirname(p), { recursive: true });
  writeFileSync(p, content);
  written++;
}

/* ---------------- 派生数据 ---------------- */
const Q_BY_TOPIC = new Map();
const Q_BY_EXP = new Map();
for (const q of QUESTIONS) {
  if (!Q_BY_TOPIC.has(q.topic)) Q_BY_TOPIC.set(q.topic, []);
  Q_BY_TOPIC.get(q.topic).push(q);
}
const EXP_BY_ID = new Map(EXPERIMENTS.map((e) => [e.id, e]));
const TOPIC_BY_ID = new Map(TOPICS.map((t) => [t.id, t]));

/* 主题 → 颜色变量 */
const THEME_COLOR = {
  '物质': '--c-wave',
  '运动与相互作用': '--c-mech',
  '能量': '--c-elec',
  '综合': '--c-heat',
};
const THEME_SOFT = {
  '物质': '--c-wave-soft',
  '运动与相互作用': '--c-mech-soft',
  '能量': '--c-elec-soft',
  '综合': '--c-heat-soft',
};

/* 卷面结构（2025/2026 已核实） */
const PAPER = [
  { part: '选择题', n: 10, per: 2, score: 20, form: 'sel', note: '四选一，单选，无多选' },
  { part: '填空', n: 5, per: 4, score: 20, form: 'fill', note: '单位、读数、估测、术语、简单分析' },
  { part: '实验探究', n: 3, per: 4, score: 12, form: 'exp', note: '过程与方法、结论句式' },
  { part: '计算', n: 2, per: 4, score: 8, form: 'calc', note: '多步、带单位、按格式写' },
];
const PAPER_TOTAL = PAPER.reduce((a, p) => a + p.score, 0);

/* 站点 CSS = 三块拼起来 */
const CSS = TOKENS + HEAD_CSS + COMMON_CSS + localCss();
function localCss() {
  return `
/* ---------- 首页 ---------- */
.hero{padding:44px 0 26px;position:relative}
.hero::before{content:"";position:absolute;inset:0;background:var(--hero-glow);pointer-events:none}
.hero h1{font-size:clamp(28px,4vw,42px);font-weight:820;letter-spacing:-.03em;line-height:1.2;position:relative}
.hero h1 .accent{background:var(--accent-grad);-webkit-background-clip:text;background-clip:text;color:transparent}
.hero .lede{margin-top:16px;font-size:16px;color:var(--text-2);max-width:660px;line-height:1.8;position:relative}
.hero-cta{display:flex;gap:10px;margin-top:24px;flex-wrap:wrap;position:relative}
.hero-stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:10px;margin-top:28px;position:relative}
.hero-stats div{background:var(--surface);border:1px solid var(--border);border-radius:var(--r-sm);padding:13px 14px}
.hero-stats b{font-size:21px;font-weight:800;letter-spacing:-.02em;line-height:1.2;display:block}
.hero-stats b small{font-size:12px;font-weight:600;color:var(--text-3);margin-left:3px}
.hero-stats span{font-size:12px;color:var(--text-3);display:block;margin-top:2px}

/* 卷面结构条 */
.paper-bar{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-top:16px}
.paper-seg{background:var(--surface);border:1px solid var(--border);border-radius:var(--r-sm);
  padding:14px;border-top:3px solid var(--accent)}
.paper-seg b{font-size:24px;font-weight:800;letter-spacing:-.02em;display:block;line-height:1.15}
.paper-seg .nm{font-size:13px;font-weight:650;margin-top:2px}
.paper-seg .nt{font-size:11.5px;color:var(--text-3);margin-top:4px;line-height:1.5}
@media(max-width:640px){.paper-bar{grid-template-columns:1fr 1fr}}

/* ---------- 知识地图 ---------- */
.theme-block{margin-bottom:26px}
.theme-head{display:flex;align-items:center;gap:10px;margin-bottom:12px;padding-bottom:8px;
  border-bottom:2px solid var(--border)}
.theme-dot{width:11px;height:11px;border-radius:50%;flex:none}
.theme-head h2{font-size:19px;font-weight:780;letter-spacing:-.02em}
.theme-head .cnt{font-size:12.5px;color:var(--text-3);margin-left:auto}
.sub-block{margin:12px 0 0 4px;padding-left:18px;border-left:2px solid var(--border)}
.sub-title{font-size:13px;font-weight:700;color:var(--text-2);margin:12px 0 8px}
.topic-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:10px}
.topic-card{display:block;background:var(--surface);border:1px solid var(--border);
  border-radius:var(--r-sm);padding:13px 15px;text-decoration:none;transition:.16s var(--ease)}
.topic-card:hover{border-color:var(--accent);box-shadow:var(--shadow-2);transform:translateY(-1px)}
.topic-card .nm{font-size:14.5px;font-weight:700;margin-bottom:5px;display:flex;align-items:center;gap:6px}
.topic-card .nt{font-size:12.2px;color:var(--text-2);line-height:1.6;
  display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.topic-card .meta{display:flex;gap:4px;margin-top:8px;flex-wrap:wrap}
.topic-card .qn{font-size:11px;color:var(--text-3);margin-left:auto;align-self:center}
.book-badge{font-size:10.5px;font-weight:700;padding:1px 5px;border-radius:4px;
  background:var(--bg-3);color:var(--text-3);flex:none}

/* ---------- 知识点页 ---------- */
.tp-head{padding:34px 0 18px}
.tp-head h1{font-size:clamp(24px,3.2vw,32px);font-weight:800;letter-spacing:-.025em}
.tp-note{margin-top:12px;font-size:14.5px;color:var(--text-2);line-height:1.8;max-width:800px}
.tp-caps{display:flex;gap:6px;margin-top:14px;flex-wrap:wrap}
.tp-sec{margin-top:28px}
.tp-sec h2{font-size:18px;font-weight:760;letter-spacing:-.015em;margin-bottom:12px;
  display:flex;align-items:center;gap:8px}
.tp-sec h2::before{content:"";width:4px;height:17px;border-radius:2px;background:var(--accent)}

/* 公式盒 */
.formula-box{background:var(--surface);border:1px solid var(--border);border-radius:var(--r);
  padding:6px 20px;box-shadow:var(--shadow-1)}
.formula-row{display:flex;align-items:baseline;gap:14px;padding:12px 0;
  border-bottom:1px dashed var(--border)}
.formula-row:last-child{border-bottom:none}
.formula-e{font-family:var(--mono);font-size:16px;font-weight:700;color:var(--accent);
  background:var(--accent-soft);padding:3px 10px;border-radius:6px;white-space:nowrap;flex:none}
.formula-n{font-size:13px;color:var(--text-2);line-height:1.65}
@media(max-width:560px){.formula-row{flex-direction:column;gap:5px}}

/* 关键结论 */
.key-list{list-style:none;padding:0;margin:0}
.key-list li{position:relative;padding:9px 0 9px 26px;font-size:14px;line-height:1.75;
  border-bottom:1px solid var(--border)}
.key-list li:last-child{border-bottom:none}
.key-list li::before{content:"▸";position:absolute;left:6px;color:var(--accent);font-weight:700}
.key-list code{font-family:var(--mono);font-size:.92em;background:var(--bg-3);
  padding:1px 5px;border-radius:4px;color:var(--text)}

/* 适用条件 */
.cond-box{background:var(--gold-soft);border:1px solid rgba(217,119,6,.3);
  border-radius:var(--r);padding:15px 18px;margin-top:22px}
.cond-title{font-size:13px;font-weight:750;color:var(--gold);margin-bottom:8px}
.cond-box ul{margin:0;padding-left:20px}
.cond-box li{font-size:13.2px;color:var(--text-2);line-height:1.75;margin-bottom:4px}

/* 反例 */
.trap-list{display:grid;gap:11px}
.trap-row{background:var(--surface);border:1px solid var(--border);border-radius:var(--r-sm);
  padding:14px 17px}
.trap-bad{font-size:13.5px;color:var(--rose);line-height:1.7;margin-bottom:5px}
.trap-good{font-size:13.5px;color:var(--ok);line-height:1.7;font-weight:600;margin-bottom:6px}
.trap-x,.trap-v{font-weight:800;margin-right:7px;font-size:14px}
.trap-why{font-size:12.5px;color:var(--text-2);line-height:1.7;padding-left:21px}

/* 实验挂靠 */
.exp-link{display:flex;align-items:flex-start;gap:10px;background:var(--ok-soft);
  border:1px solid rgba(16,185,129,.25);border-radius:var(--r-sm);padding:12px 15px;margin-top:10px}
.exp-link .ei{font-size:16px;flex:none}
.exp-link b{font-size:13.5px}
.exp-link p{font-size:12.5px;color:var(--text-2);margin-top:2px;line-height:1.6}
.exp-link a{font-size:12.5px;color:var(--ok);font-weight:600;text-decoration:none}

/* 题目 */
.q{background:var(--surface);border:1px solid var(--border);border-radius:var(--r);
  padding:20px 22px;margin-bottom:14px}
.q-head{display:flex;align-items:center;gap:8px;margin-bottom:10px;flex-wrap:wrap}
.q-id{font-family:var(--mono);font-size:11.5px;color:var(--text-3)}
.q-stem{font-size:15px;line-height:1.85;margin-bottom:14px}
.q-opts{display:grid;gap:8px}
.q-opt{display:flex;gap:10px;padding:11px 14px;border:1px solid var(--border);
  border-radius:var(--r-sm);cursor:pointer;transition:.14s var(--ease);font-size:14px;line-height:1.65}
.q-opt:hover{border-color:var(--accent);background:var(--accent-soft)}
.q-opt .oi{flex:none;width:20px;height:20px;border-radius:50%;background:var(--bg-3);
  display:grid;place-items:center;font-size:11.5px;font-weight:700;color:var(--text-2)}
.q-opt.right{border-color:var(--ok);background:var(--ok-soft)}
.q-opt.right .oi{background:var(--ok);color:#fff}
.q-opt.wrong{border-color:var(--rose);background:var(--rose-soft)}
.q-opt.wrong .oi{background:var(--rose);color:#fff}
.q-opt[disabled]{cursor:default;opacity:.9}
.q-fill{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
.q-fill input{padding:9px 13px;border:1px solid var(--border-2);border-radius:var(--r-sm);
  font-size:14px;font-family:inherit;background:var(--surface);color:var(--text);min-width:140px}
.q-fill input:focus{outline:2px solid var(--accent);outline-offset:1px}
.q-fb{margin-top:14px;padding:13px 16px;border-radius:var(--r-sm);font-size:13.5px;line-height:1.75;
  display:none}
.q-fb.show{display:block}
.q-fb.ok{background:var(--ok-soft);border:1px solid rgba(16,185,129,.3)}
.q-fb.no{background:var(--rose-soft);border:1px solid rgba(225,29,72,.3)}
.q-fb b{display:block;margin-bottom:4px}
.q-fb .trap{margin-top:8px;padding-left:11px;border-left:2px solid var(--border-2);
  color:var(--text-2);font-size:12.8px}
.q-fb .trap b{display:inline;margin:0;font-size:12.8px}

/* ---------- 练题页 ---------- */
.drill-setup{background:var(--surface);border:1px solid var(--border);border-radius:var(--r);
  padding:22px 24px;margin-top:8px}
.setup-row{margin-bottom:20px}
.setup-row:last-child{margin-bottom:0}
.setup-lab{font-size:12px;font-weight:700;color:var(--text-3);letter-spacing:.04em;
  text-transform:uppercase;margin-bottom:9px}
.chips{display:flex;gap:7px;flex-wrap:wrap}
.chip{padding:6px 13px;border:1px solid var(--border-2);border-radius:var(--r-pill);
  background:var(--surface);color:var(--text-2);font-size:12.8px;font-weight:600;
  cursor:pointer;transition:.14s var(--ease);font-family:inherit}
.chip:hover{border-color:var(--accent);color:var(--accent)}
.chip.on{background:var(--accent);border-color:var(--accent);color:#fff}
.drill-bar{display:flex;align-items:center;gap:14px;flex-wrap:wrap;margin-bottom:18px;
  padding:12px 16px;background:var(--surface);border:1px solid var(--border);
  border-radius:var(--r-sm);position:sticky;top:72px;z-index:20}
.drill-prog{font-size:13px;color:var(--text-2);font-variant-numeric:tabular-nums}
.drill-prog b{color:var(--text);font-size:15px}
.pbar{flex:1;min-width:120px;height:7px;background:var(--track);border-radius:4px;overflow:hidden}
.pbar i{display:block;height:100%;background:var(--accent-grad);transition:width .3s var(--ease)}

/* ---------- 诊断 ---------- */
.diag-grid{display:grid;grid-template-columns:1fr 1fr;gap:18px}
@media(max-width:820px){.diag-grid{grid-template-columns:1fr}}
.bar-row{display:flex;align-items:center;gap:10px;margin-bottom:9px}
.bar-name{width:110px;font-size:12.8px;color:var(--text-2);flex:none;text-align:right;
  overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.bar-track{flex:1;height:22px;background:var(--track);border-radius:5px;overflow:hidden;position:relative}
.bar-track i{display:block;height:100%;border-radius:5px;transition:width .4s var(--ease)}
.bar-val{width:52px;font-size:12.5px;font-weight:650;font-variant-numeric:tabular-nums;flex:none}
.bar-track .fill-ok{background:var(--ok)}
.bar-track .fill-gold{background:var(--gold)}
.bar-track .fill-rose{background:var(--rose)}
.bar-track .fill-mute{background:var(--mute)}
.empty{text-align:center;padding:44px 20px;color:var(--text-3);font-size:14px}
.empty a{color:var(--accent);font-weight:600}

/* ---------- 实验页 ---------- */
.exp-group{margin-bottom:26px}
.exp-item{display:flex;gap:13px;padding:15px 17px;background:var(--surface);
  border:1px solid var(--border);border-radius:var(--r-sm);margin-bottom:9px}
.exp-no{flex:none;width:30px;height:30px;border-radius:8px;background:var(--accent-soft);
  color:var(--accent);display:grid;place-items:center;font-size:12px;font-weight:800;
  font-family:var(--mono)}
.exp-body b{font-size:14.5px;font-weight:700}
.exp-body .kind{font-size:11px;font-weight:700;padding:1px 7px;border-radius:4px;
  background:var(--seg-bg);color:var(--seg-fg);margin-left:7px}
.exp-body p{font-size:12.5px;color:var(--text-2);margin-top:4px;line-height:1.65}
.exp-body a{font-size:12.5px;color:var(--accent);font-weight:600;text-decoration:none}

/* ---------- 计算页 ---------- */
.seg4{display:grid;grid-template-columns:repeat(4,1fr);gap:7px;margin-top:12px}
@media(max-width:640px){.seg4{grid-template-columns:1fr 1fr}}
.seg4 div{background:var(--surface-2);border:1px solid var(--border);border-radius:var(--r-sm);
  padding:11px 12px}
.seg4 b{font-size:12.5px;display:block;color:var(--accent);margin-bottom:3px}
.seg4 span{font-size:11.8px;color:var(--text-2);line-height:1.5}

/* ---------- 首页模块卡 ---------- */
.feature-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(250px,1fr));gap:14px}
.feature{display:block;text-decoration:none;background:var(--surface);border:1px solid var(--border);
  border-radius:var(--r);padding:20px 22px;box-shadow:var(--shadow-1);transition:.18s var(--ease)}
.feature:hover{box-shadow:var(--shadow-2);transform:translateY(-2px);border-color:var(--border-2)}
.feature .ico{font-size:22px;margin-bottom:9px;display:block}
.feature b{font-size:15.5px;font-weight:720;display:block;margin-bottom:6px}
.feature p{font-size:13px;color:var(--text-2);line-height:1.7}
.feature .go{font-size:12.5px;color:var(--accent);font-weight:650;margin-top:10px;display:block}

details.faq{border-bottom:1px solid var(--border);padding:14px 0}
details.faq summary{font-size:14.5px;font-weight:650;cursor:pointer;list-style:none;
  display:flex;justify-content:space-between;gap:12px}
details.faq summary::-webkit-details-marker{display:none}
details.faq summary::after{content:"+";color:var(--text-3);font-weight:400;font-size:19px;line-height:1}
details.faq[open] summary::after{content:"−"}
details.faq .ans{font-size:13.5px;color:var(--text-2);line-height:1.8;margin-top:10px}
`;
}

/* ==========================================================
   1. 首页
   ========================================================== */
function buildHome() {
  const totalQ = QUESTIONS.length;
  const themeCnt = {};
  for (const t of TOPICS) themeCnt[t.theme] = (themeCnt[t.theme] || 0) + 1;

  const body = `
<section class="hero">
  <h1>公式都会背，<br><span class="accent">大题还是扣分</span></h1>
  <p class="lede">
    河北物理卷 ${PAPER_TOTAL} 分里，<b>选择题只占 ${PAPER[0].score} 分</b>，
    剩下 <b>${PAPER_TOTAL - PAPER[0].score} 分全要动手写</b>——填空 ${PAPER[1].score}、实验 ${PAPER[2].score}、计算 ${PAPER[3].score}。
    丢分的大头不是「不会」，是<b>单位没换、结论没答全、公式没写</b>。
  </p>
  <div class="hero-cta">
    <a class="btn primary" href="drill.html">开始练题 →</a>
    <a class="btn" href="map.html">看知识地图</a>
  </div>
  <div class="hero-stats">
    <div><b>${TOPIC_STATS.total}</b><span>个知识点</span></div>
    <div><b>${EXPERIMENTS.length}</b><span>个必做实验</span></div>
    <div><b>${totalQ}</b><span>道精选题</span></div>
    <div><b>5</b><span>个能力点</span></div>
  </div>
</section>

<section class="section">
  <div class="section-head">
    <div>
      <span class="kicker">卷面结构</span>
      <h2>${PAPER_TOTAL} 分里，${PAPER_TOTAL - PAPER[0].score} 分要动笔</h2>
      <span class="sub">2025 年起物理独立成卷，60 分钟；另有实验操作 8 分现场考</span>
    </div>
  </div>
  <div class="paper-bar">
    ${PAPER.map((p, i) => `
    <div class="paper-seg" style="border-top-color:var(--c-${['mech','wave','elec','heat'][i]})">
      <b>${p.score}<small style="font-size:12px;font-weight:600;color:var(--text-3)"> 分</small></b>
      <div class="nm">${p.part} · ${p.n} 题</div>
      <div class="nt">${p.note}</div>
    </div>`).join('')}
  </div>
  <div class="note" style="margin-top:14px">
    <b>这个配比说明一件事：</b>填空 ${PAPER[1].score} 分比计算 ${PAPER[3].score} 分多得多。
    所以本站把<b>单位换算、读数、估测、术语</b>单独拎出来当主战场，而不是只盯大题。
  </div>
</section>

<section class="section">
  <div class="section-head">
    <div>
      <span class="kicker">怎么用</span>
      <h2>四个入口，对应四种动作</h2>
    </div>
  </div>
  <div class="feature-grid">
    <a class="feature" href="map.html">
      <span class="ico">🗺️</span>
      <b>知识地图 · ${TOPIC_STATS.total} 个知识点</b>
      <p>按课标三级主题铺开。每个知识点标出要考的能力点、在哪种题型里出现、挂哪个必做实验。</p>
      <span class="go">从知识树进入 →</span>
    </a>
    <a class="feature" href="drill.html">
      <span class="ico">✏️</span>
      <b>练题 · ${totalQ} 道</b>
      <p>可按知识点、能力点、题型三个维度筛。每题答完给「为什么对 + 另外三个错在哪」。</p>
      <span class="go">按薄弱项练 →</span>
    </a>
    <a class="feature" href="experiment.html">
      <span class="ico">🔬</span>
      <b>实验 · ${EXPERIMENTS.length} 个必做</b>
      <p>课标要求的 ${EXPERIMENTS.length} 个学生实验（测量 ${EXPERIMENTS.filter(e=>e.kind==='measure').length} + 探究 ${EXPERIMENTS.filter(e=>e.kind==='inquiry').length}），按考点挂靠，另附操作考要点。</p>
      <span class="go">查实验清单 →</span>
    </a>
    <a class="feature" href="stats.html">
      <span class="ico">📊</span>
      <b>学情诊断 · 知识点 × 能力点</b>
      <p>不告诉你「物理弱」，而是告诉你「浮力这个知识点的实验探究弱、计算也弱」。</p>
      <span class="go">看我的薄弱项 →</span>
    </a>
  </div>
</section>

<section class="section">
  <div class="section-head">
    <div>
      <span class="kicker">知识分布</span>
      <h2>四条主干，力学最粗</h2>
      <span class="sub">按 2025 卷实证：力学约 1/3、电学约 1/4、热学约 1/5，声光磁各 1–2 题</span>
    </div>
  </div>
  <table class="gtable">
    <thead><tr><th>一级主题</th><th class="num">知识点</th><th>说明</th></tr></thead>
    <tbody>
      <tr><td><b style="color:var(--c-mech)">运动和相互作用</b></td><td class="num">${themeCnt['运动与相互作用']||0}</td><td>力学主干 + 声光 + 电和磁</td></tr>
      <tr><td><b style="color:var(--c-wave)">物质</b></td><td class="num">${themeCnt['物质']||0}</td><td>密度、物态变化、分子与内能</td></tr>
      <tr><td><b style="color:var(--c-elec)">能量</b></td><td class="num">${themeCnt['能量']||0}</td><td>功和能、电功率、热机</td></tr>
      <tr><td><b style="color:var(--c-heat)">综合</b></td><td class="num">${themeCnt['综合']||0}</td><td>跨章节综合题、跨学科实践</td></tr>
    </tbody>
  </table>
</section>

<section class="section">
  <div class="section-head"><div><h2>常见问题</h2></div></div>
  <details class="faq"><summary>这个站依据什么编的？</summary>
    <div class="ans">依据《义务教育物理课程标准（2022 年版）》与河北省初中学业水平考试试卷结构。
    有一点要说清：<b>河北自 2022 年起已取消「中考考试说明」</b>，以课标为唯一命题依据，
    所以网上流传的「河北中考物理考试说明」都不是官方文件。
    本站考点表按课标整理，<b>尚未用真题逐题校准</b>，粒度与权重可能有偏差。</div></details>
  <details class="faq"><summary>为什么不做「近三年考了什么」这类统计？</summary>
    <div class="ans">因为 2025 年起河北物理才独立成卷，目前只有 2025、2026 两套样本。
    两套卷做频次统计得出的「必考」「占多少分」是假精度，会误导。等样本够了再做。</div></details>
  <details class="faq"><summary>60 分是怎么分配的？</summary>
    <div class="ans">笔试 60 分 = 选择 10 题 × 2 分（20）+ 填空 5 题 × 4 分（20）+
    实验探究 3 题 × 4 分（12）+ 计算 2 题 × 4 分（8）。
    另有实验操作技能考试 8 分，现场动手，物理实际总分 68 分。</div></details>
  <details class="faq"><summary>记录会丢吗？</summary>
    <div class="ans">作答记录和错题本都存在你自己的浏览器本地，不上传、不需要注册。
    换设备或清缓存会丢，可以在学情诊断页导出备份。</div></details>
</section>
`;
  return page({
    title: '河北中考物理 · 初三总复习',
    desc: `${TOPIC_STATS.total} 个知识点、${EXPERIMENTS.length} 个必做实验、${totalQ} 道精选题。按知识点 × 能力点组织，覆盖河北中考物理笔试 60 分。`,
    active: 'home', body, base: '',
  });
}

/* ==========================================================
   2. 知识地图
   ========================================================== */
function buildMap() {
  const themeOrder = ['物质', '运动与相互作用', '能量', '综合'];
  const blocks = themeOrder.map((theme) => {
    const ts = TOPICS.filter((t) => t.theme === theme);
    if (!ts.length) return '';
    // 按二级主题分组
    const subs = {};
    for (const t of ts) {
      if (!subs[t.sub]) subs[t.sub] = [];
      subs[t.sub].push(t);
    }
    const subHtml = Object.keys(subs).map((sub) => `
      <div class="sub-block">
        <div class="sub-title">${esc(sub)}</div>
        <div class="topic-grid">
          ${subs[sub].map((t) => {
            const n = (Q_BY_TOPIC.get(t.id) || []).length;
            return `<a class="topic-card" href="topic/${t.id}.html">
              <div class="nm">${esc(t.name)}<span class="book-badge">${t.book === '8a' ? '八上' : t.book === '8b' ? '八下' : '九全'}</span></div>
              <div class="nt">${esc(t.note)}</div>
              <div class="meta">
                ${t.caps.map((c) => `<span class="tag ${c}">${CAP_NAME[c]}</span>`).join('')}
                <span class="qn">${n} 题</span>
              </div>
            </a>`;
          }).join('')}
        </div>
      </div>`).join('');
    return `<section class="theme-block">
      <div class="theme-head">
        <span class="theme-dot" style="background:var(${THEME_COLOR[theme]})"></span>
        <h2>${esc(theme)}</h2>
        <span class="cnt">${ts.length} 个知识点</span>
      </div>
      ${subHtml}
    </section>`;
  }).join('');

  const body = `
<div class="page-head">
  <div class="crumb"><a href="index.html">首页</a> / 知识地图</div>
  <h1>知识地图</h1>
  <p class="lede">按课标三级主题铺开的 ${TOPIC_STATS.total} 个知识点。
  每个知识点标出<b>要练哪几项能力</b>、<b>在哪种题型里出现</b>、<b>挂着哪个必做实验</b>。
  点击进入知识点页：讲清楚 → 例题 → 练。</p>
</div>

<div class="note" style="margin-bottom:22px">
  <b>能力点图例：</b>
  <span class="tag k" style="margin:0 4px">识记辨析</span>
  <span class="tag e" style="margin:0 4px">理解应用</span>
  <span class="tag x" style="margin:0 4px">实验探究</span>
  <span class="tag c" style="margin:0 4px">计算</span>
  <span class="tag d" style="margin:0 4px">作图</span>
  —— 同一个知识点可能对应多项能力，练的时候要分清是哪一项弱。
</div>

${blocks}
`;
  return page({
    title: '知识地图',
    desc: `${TOPIC_STATS.total} 个知识点按课标三级主题组织，标出能力点、题型与挂靠实验。`,
    active: 'map', body, base: '',
  });
}

/* ==========================================================
   3. 知识点页（每个考点一页）
   ========================================================== */
function buildTopicPage(t) {
  const qs = Q_BY_TOPIC.get(t.id) || [];
  const exps = t.exps.map((id) => EXP_BY_ID.get(id)).filter(Boolean);
  const L = LESSONS[t.id];

  /* 第一层：讲清楚（公式 + 关键结论 + 适用条件） */
  const formulaHtml = L && L.formula.length ? `
    <div class="formula-box">
      ${L.formula.map((f) => `
        <div class="formula-row">
          <code class="formula-e">${esc(f.e)}</code>
          <span class="formula-n">${esc(f.note)}</span>
        </div>`).join('')}
    </div>` : '';

  const keysHtml = L && L.keys.length ? `
    <ul class="key-list">
      ${L.keys.map((k) => `<li>${k}</li>`).join('')}
    </ul>` : '';

  const condHtml = L && L.cond && L.cond.length ? `
    <div class="cond-box">
      <div class="cond-title">⚠ 适用条件（最容易被忽略）</div>
      <ul>${L.cond.map((c) => `<li>${c}</li>`).join('')}</ul>
    </div>` : '';

  /* 第二层：典型反例（物理特有） */
  const trapsHtml = L && L.traps && L.traps.length ? `
    <div class="tp-sec">
      <h2>典型反例：这样写会扣分</h2>
      <div class="trap-list">
        ${L.traps.map((tr) => `
          <div class="trap-row">
            <div class="trap-bad"><span class="trap-x">✗</span>${esc(tr.bad)}</div>
            <div class="trap-good"><span class="trap-v">✓</span>${esc(tr.good)}</div>
            <div class="trap-why">${esc(tr.why)}</div>
          </div>`).join('')}
      </div>
    </div>` : '';

  const expHtml = exps.length ? `
  <div class="tp-sec">
    <h2>挂靠的必做实验</h2>
    ${exps.map((e) => `<div class="exp-link">
      <span class="ei">🔬</span>
      <div><b>${esc(e.name)}</b>
      <p>${e.kind === 'measure' ? '测量类' : '探究类'}实验 · 考试注意「操作规范」与「数据记录」</p>
      <a href="../experiment.html#${e.id}">看实验要点 →</a></div>
    </div>`).join('')}
  </div>` : '';

  const qHtml = qs.length ? qs.map((q) => renderQuestion(q)).join('') :
    '<div class="empty">这个知识点暂无配套题目。</div>';

  const body = `
<div class="page-head tp-head">
  <div class="crumb"><a href="../index.html">首页</a> / <a href="../map.html">知识地图</a> / ${esc(t.name)}</div>
  <h1>${esc(t.name)}</h1>
  <p class="tp-note">${esc(t.note)}</p>
  <div class="tp-caps">
    <span class="tag" style="background:var(${THEME_SOFT[t.theme]});color:var(${THEME_COLOR[t.theme]})">${esc(t.theme)} · ${esc(t.sub)}</span>
    ${t.caps.map((c) => `<span class="tag ${c}">${CAP_NAME[c]}</span>`).join('')}
    ${t.forms.map((f) => `<span class="tag" style="background:var(--seg-bg);color:var(--seg-fg)">${FORM_NAME[f]}</span>`).join('')}
  </div>
</div>

${formulaHtml ? `<div class="tp-sec"><h2>核心公式</h2>${formulaHtml}</div>` : ''}

${keysHtml ? `<div class="tp-sec"><h2>关键结论</h2>${keysHtml}</div>` : ''}

${condHtml}

${trapsHtml}

${expHtml}

<div class="tp-sec">
  <h2>练一练（${qs.length} 题）</h2>
  ${qHtml}
</div>
`;
  return page({
    title: t.name, desc: t.note,
    active: 'map', base: '../', body,
    script: questionScript(qs),
  });
}

/* 单题 HTML（知识点页与练题页共用结构） */
function renderQuestion(q) {
  const optsHtml = q.form === 'sel'
    ? `<div class="q-opts">${q.opts.map((o, i) => `
        <div class="q-opt" data-i="${i}" data-q="${q.id}">
          <span class="oi">${'ABCD'[i]}</span><span>${esc(o)}</span>
        </div>`).join('')}</div>`
    : `<div class="q-fill">
        <input type="text" placeholder="填答案" data-q="${q.id}" autocomplete="off">
        <button class="btn primary sm" data-submit="${q.id}">提交</button>
      </div>`;
  return `<div class="q" data-qid="${q.id}">
    <div class="q-head">
      <span class="q-id">${q.id}</span>
      <span class="tag ${q.cap}">${CAP_NAME[q.cap]}</span>
      <span class="tag" style="background:var(--seg-bg);color:var(--seg-fg)">${FORM_NAME[q.form]}</span>
    </div>
    <div class="q-stem">${esc(q.stem)}</div>
    ${optsHtml}
    <div class="q-fb" id="fb-${q.id}"></div>
  </div>`;
}

/* 页面内初始化与判分逻辑（把题目数据直接注入，避免"先定义后赋值"的时序错误） */
const questionScript = (qs) => `
(function(){
  var BY = {};
  (${JSON.stringify(qs)}).forEach(function(q){ BY[q.id]=q; });
  window.__QS = BY;
  var qids = Object.keys(BY);

  function escH(s){ return String(s==null?'':s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];}); }
  function norm(x){ return String(x).trim().replace(/[，,\\s]/g,'').replace(/[−–—]/g,'-'); }

  function initQ(qid){
    var q = BY[qid]; if(!q) return;
    var box = document.querySelector('.q[data-qid="'+qid+'"]'); if(!box) return;
    var fb = document.getElementById('fb-'+qid);
    var done = false;

    function show(ok, picked){
      done = true;
      if(window.PHY){
        PHY.record(qid, ok);
        if(ok){ if(PHY.isWrong(qid)) PHY.markRight(qid); }
        else PHY.markWrong(qid);
      }
      fb.className = 'q-fb show ' + (ok?'ok':'no');
      var html = '<b>' + (ok?'✓ 答对了':'✗ 答错了') + '</b>' + escH(q.why);
      if(!ok && q.traps){
        var tk = (q.form==='sel' && typeof picked==='number') ? picked : norm(picked||'');
        var tip = q.traps[tk];
        if(tip) html += '<div class="trap"><b>你这一项：</b>' + escH(tip) + '</div>';
      }
      if(!ok && q.form==='fill'){
        html += '<div class="trap"><b>正确答案：</b>' + escH(q.ans.join(' / ')) + '</div>';
      }
      fb.innerHTML = html;
    }

    if(q.form==='sel'){
      var opts = box.querySelectorAll('.q-opt');
      for(var i=0;i<opts.length;i++){
        (function(el){
          el.addEventListener('click', function(){
            if(done) return;
            var idx = +el.dataset.i;
            var ok = (idx === q.ans);
            var all = box.querySelectorAll('.q-opt');
            for(var k=0;k<all.length;k++){
              all[k].setAttribute('disabled','');
              if(k===q.ans) all[k].classList.add('right');
              else if(k===idx) all[k].classList.add('wrong');
            }
            show(ok, idx);
          });
        })(opts[i]);
      }
    } else {
      var inp = box.querySelector('input');
      var btn = box.querySelector('[data-submit]');
      function submit(){
        if(done) return;
        var v = inp.value;
        if(!v.trim()) return;
        var ok = (q.ans||[]).some(function(a){ return norm(a)===norm(v); });
        inp.setAttribute('disabled','');
        if(btn) btn.style.display='none';
        show(ok, v);
      }
      if(btn) btn.addEventListener('click', submit);
      if(inp) inp.addEventListener('keydown', function(e){ if(e.key==='Enter') submit(); });
    }
  }

  window.initQ = initQ;
  qids.forEach(initQ);
})();
`;

/* ==========================================================
   4. 练题页
   ========================================================== */
function buildDrill() {
  const themeOpts = ['全部', '物质', '运动与相互作用', '能量', '综合'];
  const capOpts = [['all', '全部'], ['k', '识记辨析'], ['e', '理解应用'], ['x', '实验探究'], ['c', '计算'], ['d', '作图']];
  const formOpts = [['all', '全部'], ['sel', '选择'], ['fill', '填空']];

  const body = `
<div class="page-head">
  <div class="crumb"><a href="index.html">首页</a> / 练题</div>
  <h1>练题</h1>
  <p class="lede">按知识点 / 能力点 / 题型三维筛选。每题答完给「为什么对」，
  答错时额外给出<b>你选的那一项错在哪</b>。答错的题自动进错题本，连续答对 3 次才移出。</p>
</div>

<div class="drill-setup" id="setup">
  <div class="setup-row">
    <div class="setup-lab">按一级主题</div>
    <div class="chips" id="themeChips">
      ${themeOpts.map((t, i) => `<button class="chip${i === 0 ? ' on' : ''}" data-theme="${t === '全部' ? 'all' : t}">${t}</button>`).join('')}
    </div>
  </div>
  <div class="setup-row">
    <div class="setup-lab">按能力点</div>
    <div class="chips" id="capChips">
      ${capOpts.map(([k, n], i) => `<button class="chip${i === 0 ? ' on' : ''}" data-cap="${k}">${n}</button>`).join('')}
    </div>
  </div>
  <div class="setup-row">
    <div class="setup-lab">按题型</div>
    <div class="chips" id="formChips">
      ${formOpts.map(([k, n], i) => `<button class="chip${i === 0 ? ' on' : ''}" data-form="${k}">${n}</button>`).join('')}
    </div>
  </div>
  <div class="setup-row" style="display:flex;align-items:center;gap:12px;flex-wrap:wrap">
    <button class="btn primary" id="startBtn">开始（<span id="cnt">${QUESTIONS.length}</span> 题）</button>
    <button class="btn" id="wrongBtn">只练错题本（<span id="wcnt">0</span>）</button>
    <span style="font-size:12.5px;color:var(--text-3)" id="hint"></span>
  </div>
</div>

<div id="qzone" style="display:none;margin-top:20px">
  <div class="drill-bar">
    <span class="drill-prog">第 <b id="cur">1</b> / <span id="tot">0</span> 题</span>
    <div class="pbar"><i id="pfill" style="width:0%"></i></div>
    <span class="drill-prog">已对 <b id="okn">0</b></span>
    <button class="btn sm" id="quitBtn">结束</button>
  </div>
  <div id="qhost"></div>
  <div style="display:flex;gap:10px;margin-top:16px" id="navBtns">
    <button class="btn primary" id="nextBtn" style="display:none">下一题 →</button>
  </div>
</div>

<div id="done" style="display:none"></div>
`;

  const drillScript = `
(function(){
  var ALL = ${JSON.stringify(QUESTIONS)};
  var TOPICS = ${JSON.stringify(TOPICS.map((t) => ({ id: t.id, name: t.name, theme: t.theme })))};
  var TMAP = {}; TOPICS.forEach(function(t){ TMAP[t.id]=t; });
  var CAP = ${JSON.stringify(CAP_NAME)};
  var state = { theme:'all', cap:'all', form:'all', list:[], idx:0, ok:0, answered:false };

  function $(s){ return document.querySelector(s); }
  function esc(s){ return String(s==null?'':s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];}); }
  function filters(){
    return ALL.filter(function(q){
      if(state.theme!=='all' && (TMAP[q.topic]||{}).theme!==state.theme) return false;
      if(state.cap!=='all' && q.cap!==state.cap) return false;
      if(state.form!=='all' && q.form!==state.form) return false;
      return true;
    });
  }
  function refresh(){
    var n = filters().length;
    $('#cnt').textContent = n;
    $('#wcnt').textContent = window.PHY ? PHY.wrongCount() : 0;
    $('#hint').textContent = n===0 ? '当前筛选没有题目，换个条件试试' : '';
    $('#startBtn').disabled = n===0;
  }
  function pick(sel, attr, cb){
    document.querySelectorAll(sel+' .chip').forEach(function(c){
      c.addEventListener('click', function(){
        document.querySelectorAll(sel+' .chip').forEach(function(x){x.classList.remove('on');});
        c.classList.add('on');
        cb(c.getAttribute(attr)); refresh();
      });
    });
  }
  pick('#themeChips','data-theme',function(v){state.theme=v;});
  pick('#capChips','data-cap',function(v){state.cap=v;});
  pick('#formChips','data-form',function(v){state.form=v;});

  function shuffle(a){ for(var i=a.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1));var t=a[i];a[i]=a[j];a[j]=t;} return a; }

  function start(list){
    if(!list.length) return;
    state.list = shuffle(list.slice());
    state.idx = 0; state.ok = 0;
    $('#setup').style.display='none';
    $('#qzone').style.display='block';
    $('#done').style.display='none';
    $('#tot').textContent = state.list.length;
    render();
  }

  function render(){
    var q = state.list[state.idx];
    state.answered = false;
    $('#cur').textContent = state.idx+1;
    $('#pfill').style.width = Math.round((state.idx/state.list.length)*100)+'%';
    $('#okn').textContent = state.ok;
    $('#nextBtn').style.display='none';

    var t = TMAP[q.topic]||{};
    var optsHtml = q.form==='sel'
      ? '<div class="q-opts">'+q.opts.map(function(o,i){
          return '<div class="q-opt" data-i="'+i+'"><span class="oi">'+'ABCD'[i]+'</span><span>'+esc(o)+'</span></div>';
        }).join('')+'</div>'
      : '<div class="q-fill"><input type="text" placeholder="填答案" autocomplete="off"><button class="btn primary sm" id="subBtn">提交</button></div>';

    $('#qhost').innerHTML = '<div class="q"><div class="q-head">'
      + '<span class="q-id">'+q.id+'</span>'
      + '<span class="tag '+q.cap+'">'+CAP[q.cap]+'</span>'
      + '<span class="tag" style="background:var(--seg-bg);color:var(--seg-fg)">'+(q.form==='sel'?'选择':'填空')+'</span>'
      + '<a class="tag" href="topic/'+q.topic+'.html" style="background:var(--bg-3);color:var(--text-2);text-decoration:none">'+esc(t.name||q.topic)+'</a>'
      + '</div><div class="q-stem">'+esc(q.stem)+'</div>'+optsHtml
      + '<div class="q-fb" id="fbx"></div></div>';

    var fb = $('#fbx');
    function finish(ok, picked){
      state.answered = true;
      if(ok) state.ok++;
      if(window.PHY){
        PHY.record(q.id, ok);
        if(ok){ if(PHY.isWrong(q.id)) PHY.markRight(q.id); }
        else PHY.markWrong(q.id);
      }
      fb.className='q-fb show '+(ok?'ok':'no');
      var h = '<b>'+(ok?'✓ 答对了':'✗ 答错了')+'</b>'+esc(q.why);
      if(!ok && q.traps){
        var tk = (q.form==='sel'&&typeof picked==='number')?picked:String(picked||'').trim();
        if(q.traps[tk]) h += '<div class="trap"><b>你这一项：</b>'+esc(q.traps[tk])+'</div>';
      }
      if(!ok && q.form==='fill') h += '<div class="trap"><b>正确答案：</b>'+esc(q.ans.join(' / '))+'</div>';
      fb.innerHTML = h;
      $('#okn').textContent = state.ok;
      var nb = $('#nextBtn');
      nb.style.display='inline-flex';
      nb.textContent = (state.idx+1>=state.list.length) ? '看结果 →' : '下一题 →';
    }

    if(q.form==='sel'){
      document.querySelectorAll('#qhost .q-opt').forEach(function(el){
        el.addEventListener('click', function(){
          if(state.answered) return;
          var i = +el.dataset.i, ok = (i===q.ans);
          document.querySelectorAll('#qhost .q-opt').forEach(function(x,k){
            x.setAttribute('disabled','');
            if(k===q.ans) x.classList.add('right');
            else if(k===i) x.classList.add('wrong');
          });
          finish(ok, i);
        });
      });
    } else {
      var inp = document.querySelector('#qhost input');
      function submit(){
        if(state.answered) return;
        var v = inp.value; if(!v.trim()) return;
        var norm = function(x){ return String(x).trim().replace(/[，,\\s]/g,'').replace(/[−–—]/g,'-'); };
        var ok = (q.ans||[]).some(function(a){ return norm(a)===norm(v); });
        inp.setAttribute('disabled','');
        var sb = $('#subBtn'); if(sb) sb.style.display='none';
        finish(ok, v);
      }
      var sb2 = $('#subBtn'); if(sb2) sb2.addEventListener('click', submit);
      inp.addEventListener('keydown', function(e){ if(e.key==='Enter') submit(); });
      inp.focus();
    }
  }

  $('#nextBtn').addEventListener('click', function(){
    state.idx++;
    if(state.idx >= state.list.length) return showDone();
    render();
  });
  function showDone(){
    $('#qzone').style.display='none';
    var n = state.list.length, ok = state.ok;
    var rate = n? Math.round(ok/n*100):0;
    var d = window.PHY ? PHY.diagnose(ALL, TOPICS, CAP) : {topics:[],caps:[],totalSeen:0};
    $('#done').style.display='block';
    $('#done').innerHTML = '<div class="card" style="text-align:center;padding:36px 24px">'
      + '<div style="font-size:44px;margin-bottom:10px">'+(rate>=85?'🎉':rate>=60?'💪':'📖')+'</div>'
      + '<h2 style="font-size:24px;margin-bottom:6px">本轮 '+n+' 题，对 '+ok+' 题</h2>'
      + '<p style="font-size:15px;color:var(--text-2);margin-bottom:22px">正确率 <b style="color:var(--'+(rate>=85?'ok':rate>=60?'gold':'rose')+')">'+rate+'%</b></p>'
      + '<div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap">'
      + '<a class="btn primary" href="stats.html">看诊断 →</a>'
      + '<button class="btn" onclick="location.reload()">再练一组</button>'
      + '<a class="btn" href="wrong.html">看错题本</a>'
      + '</div></div>';
  }
  $('#startBtn').addEventListener('click', function(){ start(filters()); });
  $('#wrongBtn').addEventListener('click', function(){
    var w = window.PHY ? PHY.wrongAll() : {};
    var ids = Object.keys(w);
    var list = ALL.filter(function(q){ return ids.indexOf(q.id)!==-1; });
    if(!list.length){ alert('错题本是空的，先做几道题吧'); return; }
    start(list);
  });
  $('#quitBtn').addEventListener('click', function(){
    $('#qzone').style.display='none';
    $('#setup').style.display='block';
  });
  refresh();
})();
`;

  return page({
    title: '练题', desc: `按知识点、能力点、题型筛选，${QUESTIONS.length} 道物理精选题，每题带干扰项分析。`,
    active: 'drill', body, base: '', script: drillScript,
  });
}

/* ==========================================================
   5. 错题本
   ========================================================== */
function buildWrong() {
  const body = `
<div class="page-head">
  <div class="crumb"><a href="index.html">首页</a> / 错题本</div>
  <h1>错题本</h1>
  <p class="lede">答错的题自动收进来。<b>连续答对 3 次才移出</b>——只看过一次不算会。
  按加入时间排序，最旧的先清。</p>
</div>
<div class="kv" style="margin-bottom:22px">
  <div class="k"><b id="wN" style="color:var(--rose)">0</b><span>待清理错题</span></div>
  <div class="k"><b id="wK" style="color:var(--gold)">0</b><span>已连对 1–2 次</span></div>
  <div class="k"><b id="wAll" style="color:var(--text-2)">0</b><span>累计作答</span></div>
</div>
<div style="display:flex;gap:10px;margin-bottom:20px;flex-wrap:wrap">
  <a class="btn primary" href="drill.html">去练题</a>
  <button class="btn" id="redo">重做全部错题</button>
  <button class="btn" id="clear">清空错题本</button>
</div>
<div id="list"></div>
`;
  const script = `
(function(){
  var ALL = ${JSON.stringify(QUESTIONS)};
  var TOPICS = ${JSON.stringify(TOPICS.map((t) => ({ id: t.id, name: t.name })))};
  var TMAP = {}; TOPICS.forEach(function(t){ TMAP[t.id]=t; });
  var CAP = ${JSON.stringify(CAP_NAME)};
  function esc(s){ return String(s==null?'':s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];}); }
  function paint(){
    var w = window.PHY ? PHY.wrongAll() : {};
    var ids = Object.keys(w);
    var stats = window.PHY ? PHY.stats() : {};
    var total = 0; Object.keys(stats).forEach(function(k){ total += stats[k].seen; });
    document.getElementById('wN').textContent = ids.length;
    document.getElementById('wAll').textContent = total;
    var mid = ids.filter(function(id){ return (w[id].streak||0)>0; }).length;
    document.getElementById('wK').textContent = mid;

    var host = document.getElementById('list');
    if(!ids.length){
      host.innerHTML = '<div class="empty">错题本是空的。<a href="drill.html">去练几道题 →</a></div>';
      return;
    }
    // 按加入时间升序（旧的先清）
    var qs = ALL.filter(function(q){ return ids.indexOf(q.id)!==-1; })
      .sort(function(a,b){ return (w[a.id].added||0)-(w[b.id].added||0); });
    host.innerHTML = qs.map(function(q){
      var t = TMAP[q.topic]||{};
      var r = w[q.id];
      return '<div class="card" style="margin-bottom:11px">'
        + '<div style="display:flex;align-items:center;gap:8px;margin-bottom:7px;flex-wrap:wrap">'
        + '<span class="q-id">'+q.id+'</span>'
        + '<span class="tag '+q.cap+'">'+CAP[q.cap]+'</span>'
        + '<a class="tag" href="topic/'+q.topic+'.html" style="background:var(--bg-3);color:var(--text-2);text-decoration:none">'+esc(t.name||q.topic)+'</a>'
        + '<span style="font-size:11.5px;color:var(--gold);margin-left:auto">已连对 '+(r.streak||0)+'/3</span>'
        + '</div>'
        + '<div style="font-size:13.5px;line-height:1.75">'+esc(q.stem)+'</div>'
        + '<details style="margin-top:9px"><summary style="font-size:12.5px;color:var(--accent);cursor:pointer">看答案与解析</summary>'
        + '<div style="font-size:12.5px;color:var(--text-2);margin-top:8px;line-height:1.75">'
        + '<b style="color:var(--ok)">答案：</b>'+(q.form==='sel'?'ABCD'[q.ans]:esc(q.ans.join(' / ')))
        + '<br>'+esc(q.why)+'</div></details>'
        + '</div>';
    }).join('');
  }
  document.getElementById('redo').addEventListener('click', function(){
    var w = window.PHY ? PHY.wrongAll() : {};
    if(!Object.keys(w).length){ alert('错题本是空的'); return; }
    sessionStorage.setItem('phy-redo', JSON.stringify(Object.keys(w)));
    location.href = 'drill.html';
  });
  document.getElementById('clear').addEventListener('click', function(){
    if(confirm('确定清空错题本？此操作不可撤销。')){ PHY.clearWrong(); paint(); }
  });
  paint();
})();
`;
  return page({
    title: '错题本', desc: '答错的题自动收录，连续答对 3 次才移出。',
    active: 'wrong', body, base: '', script,
  });
}

/* ==========================================================
   6. 学情诊断
   ========================================================== */
function buildStats() {
  const body = `
<div class="page-head">
  <div class="crumb"><a href="index.html">首页</a> / 学情诊断</div>
  <h1>学情诊断</h1>
  <p class="lede">不看「物理整体弱不弱」，看<b>哪个知识点的哪项能力弱</b>。
  同样是计算失误，浮力计算和电功率计算的补法完全不同。</p>
</div>

<div class="kv" style="margin-bottom:24px">
  <div class="k"><b id="sQ" style="color:var(--accent)">0</b><span>累计作答</span></div>
  <div class="k"><b id="sRate" style="color:var(--ok)">—</b><span>综合正确率</span></div>
  <div class="k"><b id="sWrong" style="color:var(--rose)">0</b><span>错题待清</span></div>
  <div class="k"><b id="sWeak" style="color:var(--gold)">0</b><span>薄弱能力点</span></div>
</div>

<div id="empty" class="empty" style="display:none">还没有作答记录。<a href="drill.html">先练一组 →</a></div>

<div id="diagZone" style="display:none">
  <section class="section" style="padding-top:0">
    <div class="section-head"><div>
      <span class="kicker">第一步 · 能力点</span>
      <h2>五项能力，哪项最弱</h2>
      <span class="sub">每项能力对应的补救动作不同：识记弱就回去看图表，计算弱就练写全四段</span>
    </div></div>
    <div id="capBars"></div>
  </section>

  <section class="section">
    <div class="section-head"><div>
      <span class="kicker">第二步 · 知识点</span>
      <h2>具体是哪个知识点</h2>
      <span class="sub">按掌握度从低到高排。样本不足 2 题的标「样本不足」，不给结论</span>
    </div></div>
    <div id="topicBars"></div>
  </section>

  <section class="section">
    <div class="section-head"><div>
      <span class="kicker">第三步 · 下一步</span>
      <h2>先补这个</h2>
    </div></div>
    <div id="advice"></div>
  </section>
</div>

<div style="margin-top:30px;padding-top:22px;border-top:1px solid var(--border)">
  <div style="display:flex;gap:10px;flex-wrap:wrap">
    <button class="btn" id="exportBtn">⬇ 导出学情档案</button>
    <label class="btn" style="cursor:pointer">⬆ 导入恢复<input type="file" id="importFile" accept=".json" style="display:none"></label>
    <button class="btn" id="resetBtn" style="color:var(--rose)">清空全部记录</button>
  </div>
  <p style="font-size:12px;color:var(--text-3);margin-top:10px">
    记录只存本机浏览器，不上传。换设备请用「导出/导入」迁移。
  </p>
</div>
`;
  const script = `
(function(){
  var ALL = ${JSON.stringify(QUESTIONS)};
  var TOPICS = ${JSON.stringify(TOPICS.map((t) => ({ id: t.id, name: t.name, theme: t.theme })))};
  var CAP = ${JSON.stringify(CAP_NAME)};
  function esc(s){ return String(s==null?'':s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];}); }
  var TN = {}; TOPICS.forEach(function(t){ TN[t.id]=t.name; });

  function paint(){
    var st = window.PHY ? PHY.stats() : {};
    var n = Object.keys(st).length;
    var seen=0, ok=0;
    Object.keys(st).forEach(function(k){ seen+=st[k].seen; ok+=st[k].ok; });
    document.getElementById('sQ').textContent = seen;
    document.getElementById('sRate').textContent = seen? Math.round(ok/seen*100)+'%' : '—';
    document.getElementById('sWrong').textContent = window.PHY? PHY.wrongCount():0;

    if(!seen){
      document.getElementById('empty').style.display='block';
      document.getElementById('diagZone').style.display='none';
      document.getElementById('sWeak').textContent='0';
      return;
    }
    document.getElementById('empty').style.display='none';
    document.getElementById('diagZone').style.display='block';

    var d = PHY.diagnose(ALL, TOPICS, CAP);
    var weak = d.caps.filter(function(c){return c.tier==='weak';}).length;
    document.getElementById('sWeak').textContent = weak;

    function bar(name, rate, tier, extra){
      var cls = {ok:'ok',shaky:'gold',weak:'rose',insufficient:'mute'}[tier];
      var w = tier==='insufficient'? 0 : Math.round(rate*100);
      return '<div class="bar-row"><span class="bar-name" title="'+esc(name)+'">'+esc(name)+'</span>'
        + '<span class="bar-track"><i class="fill-'+cls+'" style="width:'+Math.max(w,2)+'%"></i></span>'
        + '<span class="bar-val" style="color:var(--'+cls+')">'+(tier==='insufficient'?'样本不足':w+'%')+'</span>'
        + (extra?'<span style="font-size:11px;color:var(--text-3);width:80px">'+extra+'</span>':'')
        + '</div>';
    }

    document.getElementById('capBars').innerHTML = d.caps.map(function(c){
      return bar(c.name, c.rate, c.tier, c.seen+' 题');
    }).join('');

    document.getElementById('topicBars').innerHTML = d.topics.slice(0,20).map(function(t){
      return bar(t.name, t.rate, t.tier, t.seen+' 题');
    }).join('');

    // 建议：最弱的 3 个有足够样本的知识点
    var cand = d.topics.filter(function(t){return t.tier==='weak'||t.tier==='shaky';}).slice(0,3);
    var advice = document.getElementById('advice');
    if(!cand.length){
      advice.innerHTML = '<div class="note"><b>目前没有明显薄弱项。</b>继续加量练习，样本够了诊断会更准。</div>';
    } else {
      advice.innerHTML = cand.map(function(t,i){
        var capWeak = Object.keys(t.caps).filter(function(k){ return t.caps[k].seen>=2 && t.caps[k].ok/t.caps[k].seen<0.6; });
        return '<div class="card" style="margin-bottom:10px">'
          + '<div style="display:flex;align-items:center;gap:8px;margin-bottom:5px">'
          + '<b style="font-size:15px">'+(i+1)+'. '+esc(t.name)+'</b>'
          + '<span class="tag" style="background:var(--rose-soft);color:var(--rose)">'+Math.round(t.rate*100)+'%</span>'
          + '</div>'
          + '<p style="font-size:13px;color:var(--text-2)">'
          + (capWeak.length ? '弱在：'+capWeak.map(function(k){return CAP[k];}).join('、') : '正确率偏低，建议重做该知识点的题')
          + '</p>'
          + '<a class="btn sm" style="margin-top:9px" href="topic/'+t.id+'.html">去练这个知识点 →</a>'
          + '</div>';
      }).join('');
    }
  }

  document.getElementById('exportBtn').addEventListener('click', function(){
    var data = { version: 1, at: new Date().toISOString(), stats: PHY.stats(), wrong: PHY.wrongAll() };
    var blob = new Blob([JSON.stringify(data,null,2)], {type:'application/json'});
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = '物理学情档案-'+new Date().toISOString().slice(0,10)+'.json';
    a.click();
  });
  document.getElementById('importFile').addEventListener('change', function(e){
    var f = e.target.files[0]; if(!f) return;
    var r = new FileReader();
    r.onload = function(){
      try{
        var d = JSON.parse(r.result);
        if(d.stats) localStorage.setItem('hbzk-phy-stats-v1', JSON.stringify(d.stats));
        if(d.wrong) localStorage.setItem('hbzk-phy-wrong-v1', JSON.stringify(d.wrong));
        alert('导入成功'); paint();
      }catch(err){ alert('文件格式不对'); }
    };
    r.readAsText(f);
  });
  document.getElementById('resetBtn').addEventListener('click', function(){
    if(confirm('清空全部作答记录与错题本？')){ PHY.resetAll(); paint(); }
  });
  paint();
})();
`;
  return page({
    title: '学情诊断', desc: '知识点 × 能力点二维诊断，指出具体哪项能力弱。',
    active: 'stats', body, base: '', script,
  });
}

/* ==========================================================
   7. 实验总览
   ========================================================== */
function buildExperiment() {
  const measure = EXPERIMENTS.filter((e) => e.kind === 'measure');
  const inquiry = EXPERIMENTS.filter((e) => e.kind === 'inquiry');
  const item = (e) => {
    const t = TOPIC_BY_ID.get(e.topic);
    return `<div class="exp-item" id="${e.id}">
      <span class="exp-no">${e.id.slice(1)}</span>
      <div class="exp-body">
        <b>${esc(e.name)}</b><span class="kind">${e.kind === 'measure' ? '测量类' : '探究类'}</span>
        <p>${t ? `挂靠考点：${esc(t.name)} · ${esc(t.theme)}` : ''}</p>
        ${t ? `<a href="topic/${t.id}.html">去练这个考点 →</a>` : ''}
      </div>
    </div>`;
  };

  const body = `
<div class="page-head">
  <div class="crumb"><a href="index.html">首页</a> / 实验</div>
  <h1>${EXPERIMENTS.length} 个必做实验</h1>
  <p class="lede">《义务教育物理课程标准（2022 年版）》要求的学生必做实验：
  <b>测量类 ${measure.length} 个 + 探究类 ${inquiry.length} 个 = ${EXPERIMENTS.length} 个</b>。
  每个实验都挂在对应考点下（实验不是独立模块，是知识点的载体）。</p>
</div>

<div class="note" style="margin-bottom:24px">
  <b>实验操作考（8 分）怎么考：</b>10 分钟现场动手，从省级题库抽题或各市自命题。
  考查七项——方案设计、仪器选择组装、操作规范、现象观察、数据记录处理、报告填写、过程分析反思。
  <b>不是纸面题</b>，所以本站只给清单和要点，不做模拟。
</div>

<div class="exp-group">
  <div class="theme-head"><span class="theme-dot" style="background:var(--c-mech)"></span><h2>测量类（${measure.length} 个）</h2></div>
  ${measure.map(item).join('')}
</div>

<div class="exp-group">
  <div class="theme-head"><span class="theme-dot" style="background:var(--c-elec)"></span><h2>探究类（${inquiry.length} 个）</h2></div>
  ${inquiry.map(item).join('')}
</div>

<section class="section">
  <div class="section-head"><div><h2>实验题的通用得分点</h2></div></div>
  <table class="gtable">
    <thead><tr><th>题型</th><th>评分点</th><th>常见丢分</th></tr></thead>
    <tbody>
      <tr><td>测量类</td><td>器材选型、读数规则、数据处理</td><td>读数没估读到最小分度值的下一位；多次测量没求平均</td></tr>
      <tr><td>探究类</td><td>变量控制、数据表设计、结论句式</td><td>结论只说「越大越大」，没写「在___不变时」</td></tr>
      <tr><td>设计类</td><td>限定器材下的方案、步骤排序、表达式推导</td><td>步骤漏了「用天平测质量」这类关键动作</td></tr>
    </tbody>
  </table>
</section>
`;
  return page({
    title: '必做实验', desc: `课标要求的 ${EXPERIMENTS.length} 个学生必做实验清单与操作考要点。`,
    active: 'experiment', body, base: '',
  });
}

/* ==========================================================
   8. 计算专题
   ========================================================== */
function buildCalc() {
  const calcQs = QUESTIONS.filter((q) => q.cap === 'c');
  const models = [
    { name: '力学：压强与浮力', note: '2025 卷计算第 19 题的实际形态。先求固体压强，再求液体压强，再求浮力。', href: 'topic/syn-pressure-buoyancy.html' },
    { name: '电学：滑动变阻器 + 图像', note: '2025 卷计算第 20 题的实际形态。图像上找点、串联分压、电源电压范围。', href: 'topic/syn-electric.html' },
    { name: '电热综合', note: 'W=Q，结合 cmΔt 求效率或时间。多档位电路按功率高低判高低温档。', href: 'topic/syn-heat-electric.html' },
    { name: '力与功的综合', note: '斜面、滑轮组 + 浮力。先受力分析，再算功，最后算效率。', href: 'topic/syn-force-work.html' },
  ];

  const body = `
<div class="page-head">
  <div class="crumb"><a href="index.html">首页</a> / 计算</div>
  <h1>计算题：按四段写</h1>
  <p class="lede">河北物理计算题只有 <b>2 道、8 分</b>，但每道都按步给分。
  丢分往往不是算错，是<b>公式没写、单位没换、答非所问</b>。
  这里把标准解拆成四段，照着写就能拿满格式分。</p>
</div>

<section class="section" style="padding-top:8px">
  <div class="section-head"><div>
    <span class="kicker">格式分</span>
    <h2>四段式：公式 → 代入 → 结果 → 答</h2>
  </div></div>
  <div class="seg4">
    <div><b>① 公式</b><span>写原始公式，如 p=F/S、P=UI。不要直接写数字。</span></div>
    <div><b>② 代入</b><span>数值连单位代入，且单位已统一（cm→m、g→kg）。</span></div>
    <div><b>③ 结果</b><span>算出数值。注意有效数字与科学计数法。</span></div>
    <div><b>④ 答</b><span>单位正确，回答题目问的那个量（不是问你算出来的那个）。</span></div>
  </div>
  <div class="note" style="margin-top:14px">
    <b>最常见的三个丢分：</b>
    ① 直接写「p=20/0.01=2000 Pa」——跳过了公式，丢公式分；
    ② 面积用 cm² 没换成 m²，结果差 10000 倍；
    ③ 题目问「质量」，你算了「重力」还写得挺对。
  </div>
</section>

<section class="section">
  <div class="section-head"><div>
    <span class="kicker">四类模型</span>
    <h2>河北卷计算题就这几种</h2>
    <span class="sub">2025 卷实证：一道力学（压强+浮力）、一道电学（滑变+图像）</span>
  </div></div>
  <div class="feature-grid">
    ${models.map((m) => `
    <a class="feature" href="${m.href}">
      <b>${m.name}</b>
      <p>${m.note}</p>
      <span class="go">看这个模型 →</span>
    </a>`).join('')}
  </div>
</section>

<section class="section">
  <div class="section-head"><div>
    <span class="kicker">练一练</span>
    <h2>计算相关题目（${calcQs.length} 题）</h2>
    <span class="sub">填空形式的计算，练的是「算对 + 单位对」</span>
  </div></div>
  ${calcQs.map((q) => renderQuestion(q)).join('')}
</section>
`;
  const script = questionScript(calcQs);
  return page({
    title: '计算专题', desc: '河北物理计算题四段式（公式/代入/结果/答）与四类常考模型。',
    active: 'calc', body, base: '', script,
  });
}

/* ==========================================================
   主流程
   ========================================================== */
function main() {
  writeFileSync(join(OUT, 'assets/style.css'), CSS);

  write('index.html', buildHome());
  write('map.html', buildMap());
  write('drill.html', buildDrill());
  write('wrong.html', buildWrong());
  write('stats.html', buildStats());
  write('experiment.html', buildExperiment());
  write('calc.html', buildCalc());

  for (const t of TOPICS) write(`topic/${t.id}.html`, buildTopicPage(t));

  console.log(`✓ 构建完成：${written} 个文件`);
  console.log(`  知识点 ${TOPICS.length} · 实验 ${EXPERIMENTS.length} · 题目 ${QUESTIONS.length}`);
  const byForm = {};
  for (const q of QUESTIONS) byForm[q.form] = (byForm[q.form] || 0) + 1;
  console.log(`  题型：选择 ${byForm.sel || 0} / 填空 ${byForm.fill || 0}`);
}

main();
