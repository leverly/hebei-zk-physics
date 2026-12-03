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
import { QUESTIONS_VISUAL } from './src/questions-visual.mjs';
import { QUESTIONS_EXP } from './src/questions-exp.mjs';
import { QUESTIONS_CALC } from './src/questions-calc.mjs';
import { QUESTIONS_HARD } from './src/questions-hard.mjs';
import { DRAWINGS } from './src/drawings.mjs';
import { LESSONS } from './src/lessons.mjs';
import {
  donutChart, radarChart, stackedBar, barChart, miniRing,
  CHART_CSS, CLIENT_CHARTS, CLIENT_TABS,
} from './work/charts.mjs';
import { renderDiagram, DIAGRAM_CSS } from './work/diagrams.mjs';

const QUESTIONS = [...QUESTIONS1, ...QUESTIONS2, ...QUESTIONS_VISUAL, ...QUESTIONS_EXP, ...QUESTIONS_CALC, ...QUESTIONS_HARD];
const SVG_MAP = {};
for (const q of QUESTIONS) {
  if (q.diagram) SVG_MAP[q.id] = renderDiagram(q.diagram);
}
const DRAWINGS_BY_TOPIC = new Map();
for (const d of DRAWINGS) {
  if (!DRAWINGS_BY_TOPIC.has(d.topic)) DRAWINGS_BY_TOPIC.set(d.topic, []);
  DRAWINGS_BY_TOPIC.get(d.topic).push(d);
}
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

/* 站点 CSS = 四块拼起来 */
const CSS = TOKENS + HEAD_CSS + COMMON_CSS + CHART_CSS + DIAGRAM_CSS + localCss();
function localCss() {
  return `
/* ---------- 首页 ---------- */
.hero{padding:52px 0 28px;position:relative}
.hero::before{content:"";position:absolute;inset:0;background:var(--hero-glow);pointer-events:none}
.hero h1{font-size:clamp(2rem,4.2vw,3rem);font-weight:700;letter-spacing:-.03em;line-height:1.16;position:relative}
.hero h1 .accent{background:var(--accent-grad);-webkit-background-clip:text;background-clip:text;color:transparent}
.hero .lede{margin-top:18px;font-size:1.01rem;color:var(--text-2);max-width:600px;line-height:1.75;position:relative}
.hero-cta{display:flex;gap:12px;margin-top:26px;flex-wrap:wrap;position:relative}

/* 首屏徽标：给「这套内容凭什么可信」一个具体锚点 */
.hero-badge{display:inline-flex;align-items:center;gap:8px;font-size:.78rem;font-weight:600;
  color:var(--accent);border:1px solid rgba(37,99,235,.24);
  background:var(--surface);padding:5px 13px;border-radius:var(--r-pill);margin-bottom:20px;
  box-shadow:var(--shadow-1);position:relative}
.dot-live{width:7px;height:7px;border-radius:50%;background:var(--ok);flex:none;
  box-shadow:0 0 0 3px var(--ok-soft)}

/* 信任行：四条具体事实，不写形容词 */
.hero-trust{display:flex;gap:16px;margin-top:22px;flex-wrap:wrap;font-size:.82rem;
  color:var(--text-3);position:relative}
.hero-trust span{display:inline-flex;align-items:center;gap:5px}
.hero-trust b{color:var(--ok);font-weight:700}

/* 首屏两栏：文案 + 今日驾驶舱 */
.hero-split{display:grid;grid-template-columns:1.15fr .95fr;gap:36px;align-items:center;position:relative}
@media(max-width:880px){.hero-split{grid-template-columns:1fr;gap:28px}}

/* cockpit：不是数据展示，是「今天该干什么」 */
.cockpit{background:var(--surface);border:1px solid var(--border);border-radius:var(--r-lg);
  padding:24px;box-shadow:var(--shadow-3);position:relative;overflow:hidden}
.cockpit::before{content:"";position:absolute;inset:0 0 auto 0;height:4px;background:var(--accent-grad)}
.cockpit-top{display:flex;align-items:center;justify-content:space-between;gap:10px;
  margin-bottom:16px;flex-wrap:wrap}
.level-pill{display:inline-flex;align-items:center;gap:6px;font-size:.78rem;font-weight:650;
  color:var(--accent);background:var(--accent-soft);padding:4px 11px;border-radius:var(--r-pill)}
.countdown-pill{display:inline-flex;align-items:center;gap:6px;font-size:.78rem;font-weight:550;
  color:var(--text-2);background:var(--surface-2);border:1px dashed var(--border-2);
  padding:4px 11px;border-radius:var(--r-pill)}

.cockpit-metrics{display:grid;grid-template-columns:auto 1fr;gap:18px;align-items:center;
  padding:16px;border-radius:var(--r);background:var(--surface-2);
  border:1px solid var(--border);margin-bottom:16px}
.streak-box{display:flex;flex-direction:column;align-items:center;justify-content:center;
  min-width:78px;padding:8px 12px;border-radius:12px;text-align:center}
.streak-box b{font-family:var(--display);font-size:1.75rem;line-height:1.05;font-weight:750}
.streak-box span{font-size:.72rem;font-weight:600;margin-top:2px}
.today-goal{min-width:0}
.today-goal-row{display:flex;justify-content:space-between;align-items:baseline;
  font-size:.85rem;color:var(--text-2);margin-bottom:8px}
.today-goal-row b{font-family:var(--mono);font-size:.95rem;color:var(--text)}
.today-pct{font-family:var(--mono);font-size:.82rem;font-weight:700;color:var(--accent)}
.bar{height:6px;border-radius:var(--r-pill);background:var(--track);overflow:hidden}
.bar i{display:block;height:100%;border-radius:var(--r-pill);background:var(--accent-grad);
  transition:width .5s var(--ease)}
.cockpit-sub{font-size:.76rem;color:var(--text-3);margin-top:7px;
  display:flex;justify-content:space-between;gap:8px}
.cockpit-sub a{color:var(--accent)}

.mission-list{display:grid;gap:9px}
.mission-item{display:flex;align-items:center;gap:12px;padding:12px 14px;border-radius:12px;
  border:1px solid var(--border);background:var(--surface);text-decoration:none;
  transition:.16s var(--ease)}
.mission-item:hover{border-color:var(--accent);background:var(--accent-soft);transform:translateX(2px)}
.mi-ico{width:34px;height:34px;border-radius:10px;display:grid;place-items:center;
  font-size:.95rem;flex:none}
.mi-ico.blue{background:var(--accent-soft);color:var(--accent)}
.mi-ico.purple{background:var(--purple-soft);color:var(--purple)}
.mi-ico.rose{background:var(--rose-soft);color:var(--rose)}
.mi-main{display:flex;flex-direction:column;gap:2px;min-width:0;flex:1}
.mi-main b{font-size:.92rem;font-weight:700;color:var(--text);line-height:1.3}
.mi-main small{font-size:.77rem;color:var(--text-3);line-height:1.45}
.mi-go{color:var(--text-3);font-weight:600;font-size:.82rem;flex:none}

/* 数据背书带：四张带副标题的白卡 */
.stats{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin-top:34px;position:relative}
@media(max-width:1024px){.stats{grid-template-columns:repeat(2,1fr)}}
@media(max-width:560px){.stats{grid-template-columns:1fr}}
.stat{background:var(--surface);border:1px solid var(--border);border-radius:var(--r);
  padding:18px;box-shadow:var(--shadow-1);transition:transform .18s var(--ease),box-shadow .18s}
.stat:hover{transform:translateY(-2px);box-shadow:var(--shadow-2)}
.stat b{display:block;font-family:var(--display);font-size:1.75rem;font-weight:750;
  letter-spacing:-.025em;color:var(--text);line-height:1.15;font-variant-numeric:tabular-nums}
.stat span{display:block;font-size:.8rem;color:var(--text-2);margin-top:4px;font-weight:500}
.stat small{display:block;font-size:.72rem;color:var(--text-3);margin-top:2px}

/* ---------- 知识地图 ---------- */
.map-overview{display:grid;grid-template-columns:auto 1fr 1fr;gap:24px;align-items:center;
  background:var(--surface);border:1px solid var(--border);border-radius:var(--r);
  padding:20px 24px;margin-bottom:22px;box-shadow:var(--shadow-1)}
@media(max-width:820px){.map-overview{grid-template-columns:1fr;gap:16px}}
.map-donut{display:flex;justify-content:center}
.map-legend{display:grid;gap:9px}
.ml-row{display:flex;align-items:center;gap:9px;font-size:13px;color:var(--text-2)}
.ml-row b{margin-left:auto;color:var(--text);font-variant-numeric:tabular-nums}
.map-caps{border-left:1px solid var(--border);padding-left:22px}
@media(max-width:820px){.map-caps{border-left:none;padding-left:0;border-top:1px solid var(--border);padding-top:14px}}
.mc-title{font-size:11.5px;font-weight:700;color:var(--text-3);letter-spacing:.05em;
  text-transform:uppercase;margin-bottom:9px}

.theme-banner{display:flex;align-items:center;gap:14px;padding:14px 18px;
  background:var(--surface-2);border:1px solid var(--border);border-left:4px solid var(--tc);
  border-radius:var(--r-sm);margin-bottom:16px}
.tb-icon{font-size:22px;flex:none}
.theme-banner b{font-size:16px;font-weight:780;display:block;letter-spacing:-.015em}
.theme-banner p{font-size:12.5px;color:var(--text-3);margin-top:2px}
.tb-cnt{margin-left:auto;font-size:22px;font-weight:800;color:var(--tc);
  font-variant-numeric:tabular-nums;flex:none;text-align:right;line-height:1}
.tb-cnt small{display:block;font-size:10.5px;font-weight:500;color:var(--text-3);margin-top:3px}

.topic-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(228px,1fr));gap:10px}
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
.tp-head h1{font-size:clamp(1.5rem,3.2vw,2rem);font-weight:700;letter-spacing:-.025em}
.tp-note{margin-top:12px;font-size:14.5px;color:var(--text-2);line-height:1.8}
.tp-caps{display:flex;gap:6px;margin-top:14px;flex-wrap:wrap}
.tp-sec{margin-top:28px}
.tp-sec h2{font-size:18px;font-weight:760;letter-spacing:-.015em;margin-bottom:12px;
  display:flex;align-items:center;gap:8px}
.tp-sec h2::before{content:"";width:4px;height:17px;border-radius:2px;background:var(--accent)}

/* 两栏布局：主内容 + 右侧信息卡 */
.tp-layout{display:grid;grid-template-columns:1fr 264px;gap:28px;align-items:start;margin-top:8px}
@media(max-width:940px){.tp-layout{grid-template-columns:1fr}}
.tp-main{min-width:0}
.tp-side{position:sticky;top:80px;display:grid;gap:14px}
@media(max-width:940px){.tp-side{position:static;grid-template-columns:1fr 1fr}}
@media(max-width:600px){.tp-side{grid-template-columns:1fr}}
.tp-side-card{background:var(--surface);border:1px solid var(--border);border-radius:var(--r-sm);
  padding:15px 17px}
.tsc-title{font-size:11.5px;font-weight:700;color:var(--text-3);letter-spacing:.05em;
  text-transform:uppercase;margin-bottom:10px}
.tsc-row{display:flex;justify-content:space-between;align-items:center;font-size:12.8px;
  color:var(--text-2);padding:5px 0;border-bottom:1px dashed var(--border)}
.tsc-row:last-of-type{border-bottom:none}
.tsc-row b{color:var(--text);font-variant-numeric:tabular-nums}
.tsc-link{display:block;font-size:12.8px;color:var(--text-2);text-decoration:none;
  padding:6px 0;border-bottom:1px dashed var(--border);transition:.14s}
.tsc-link:last-child{border-bottom:none}
.tsc-link:hover{color:var(--accent);padding-left:3px}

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
.q-fill{display:flex;gap:10px;align-items:center;flex-wrap:wrap}
.q-blank{display:inline-flex;align-items:center;gap:6px}
.q-blab{font-size:12px;font-weight:650;color:var(--text-3);white-space:nowrap}
.q-fill input{padding:9px 13px;border:1px solid var(--border-2);border-radius:var(--r-sm);
  font-size:14px;font-family:inherit;background:var(--surface);color:var(--text);min-width:130px}
.q-fill input:focus{outline:2px solid var(--accent);outline-offset:1px}
.q-fill input.right{border-color:var(--ok);background:var(--ok-soft)}
.q-fill input.wrong{border-color:var(--rose);background:var(--rose-soft)}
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
.diag-radar-row{display:grid;grid-template-columns:auto 1fr;gap:28px;align-items:center;
  background:var(--surface);border:1px solid var(--border);border-radius:var(--r);
  padding:22px 26px;box-shadow:var(--shadow-1)}
@media(max-width:760px){.diag-radar-row{grid-template-columns:1fr;gap:18px}}
.radar-host{display:flex;justify-content:center}
.radar-bars{min-width:0}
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
.exp-overview{display:grid;grid-template-columns:auto 1fr;gap:24px;align-items:center;
  background:var(--surface);border:1px solid var(--border);border-radius:var(--r);
  padding:20px 24px;margin-bottom:22px;box-shadow:var(--shadow-1)}
@media(max-width:720px){.exp-overview{grid-template-columns:1fr}}
.exp-op-note{min-width:0}
.exp-list{display:grid;gap:9px}
.exp-item{display:flex;gap:13px;padding:14px 17px;background:var(--surface);
  border:1px solid var(--border);border-radius:var(--r-sm);transition:.18s var(--ease)}
.exp-item:hover{border-color:var(--border-2);box-shadow:var(--shadow-1)}
.exp-item.exp-flash{border-color:var(--accent);background:var(--accent-soft);
  box-shadow:0 0 0 3px var(--accent-soft)}
.exp-no{flex:none;width:30px;height:30px;border-radius:8px;background:var(--accent-soft);
  color:var(--accent);display:grid;place-items:center;font-size:12px;font-weight:800;
  font-family:var(--mono)}
.exp-body{min-width:0;flex:1}
.exp-body b{font-size:14.5px;font-weight:700}
.exp-body p{font-size:12.5px;color:var(--text-2);margin-top:3px;line-height:1.6}
.exp-body a{font-size:12.5px;color:var(--accent);font-weight:600;text-decoration:none;
  display:inline-block;margin-top:7px}
.exp-tips{margin-top:8px;display:grid;gap:5px}
.exp-tip{font-size:12px;color:var(--rose);line-height:1.6;padding-left:2px}
.et-x{font-weight:800;margin-right:5px}
.et-good{color:var(--ok);font-weight:600;margin-left:6px}

/* ---------- 计算页 ---------- */
.seg4{display:grid;grid-template-columns:repeat(4,1fr);gap:0;margin-top:16px;
  border:1px solid var(--border);border-radius:var(--r);background:var(--surface);
  overflow:hidden;box-shadow:var(--shadow-1)}
@media(max-width:640px){.seg4{grid-template-columns:1fr 1fr}}
.seg4 div{padding:14px 16px;border-right:1px solid var(--border)}
.seg4 div:last-child{border-right:none}
@media(max-width:640px){
  .seg4 div:nth-child(2n){border-right:none}
  .seg4 div:nth-child(-n+2){border-bottom:1px solid var(--border)}
}
.seg4 b{font-size:.8rem;display:flex;align-items:center;gap:6px;color:var(--accent);
  margin-bottom:5px;font-weight:700}
.seg4 span{font-size:.78rem;color:var(--text-2);line-height:1.55}

/* ---------- 阶段三：连问实验探究 & 四段式多问计算 ---------- */
.q-title{font-size:15px;font-weight:720;margin-bottom:6px;color:var(--text)}
.q-parts{display:grid;gap:10px;margin-top:12px}
.q-part{padding:11px 14px;border:1px solid var(--border);border-radius:var(--r-sm);background:var(--bg-2)}
.q-part-p{font-size:13.5px;line-height:1.75;color:var(--text);margin-bottom:8px}
.q-part-lab{display:inline-block;font-family:var(--mono);font-weight:750;color:var(--accent);margin-right:6px}
.q-part-inps{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
.q-part-inps input{flex:1;min-width:120px;max-width:220px;padding:7px 11px;border:1px solid var(--border-2);
  border-radius:8px;background:var(--surface);color:var(--text);font-size:13.5px}
.q-part-inps input.right{border-color:var(--ok);background:var(--ok-soft)}
.q-part-inps input.wrong{border-color:var(--rose);background:var(--rose-soft)}
.calc-stage{margin-top:12px;padding:11px 14px;border:1px solid var(--border);border-radius:var(--r-sm);background:var(--bg-2)}
.calc-st-h{font-size:12px;font-weight:720;color:var(--accent);letter-spacing:.02em;margin-bottom:7px}
.calc-fopts{display:grid;gap:7px}
.calc-fopt{text-align:left;padding:8px 12px;border:1px solid var(--border-2);border-radius:8px;
  background:var(--surface);color:var(--text);font-size:13px;font-family:var(--mono);cursor:pointer;
  transition:.15s var(--ease)}
.calc-fopt:hover{border-color:var(--accent)}
.calc-fopt.right{border-color:var(--ok);background:var(--ok-soft);color:var(--ok);font-weight:650}
.calc-fopt.wrong{border-color:var(--rose);background:var(--rose-soft);color:var(--rose)}
.calc-ffb{font-size:12px;margin-top:6px;line-height:1.5}
.calc-unit{margin-top:10px;padding:9px 13px;border-left:3px solid var(--gold);border-radius:6px;
  background:var(--bg-2);font-size:12.5px;color:var(--text-2);line-height:1.65}
.calc-unit b{color:var(--gold);margin-right:4px}
.calc-steps4{margin-top:10px;padding:11px 13px;border:1px solid var(--border);border-radius:8px;
  background:var(--surface);display:grid;gap:5px;font-size:12.8px;line-height:1.65;color:var(--text-2)}
.calc-steps4 b{color:var(--accent);margin-right:6px}
.calc-var{margin-top:8px;padding:8px 12px;border-radius:8px;background:var(--accent-soft);
  font-size:12.5px;line-height:1.6;color:var(--text)}
.calc-var b{color:var(--accent);margin-right:4px}

/* ---------- 首页模块卡 ---------- */
.feature-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(250px,1fr));gap:14px}
.feature{display:block;text-decoration:none;background:var(--surface);border:1px solid var(--border);
  border-radius:var(--r);padding:20px 22px;box-shadow:var(--shadow-1);transition:.18s var(--ease)}
.feature:hover{box-shadow:var(--shadow-2);transform:translateY(-2px);border-color:var(--border-2)}
.feature .ico{width:32px;height:32px;border-radius:9px;display:grid;place-items:center;
  font-size:15px;font-weight:800;margin-bottom:11px;background:var(--accent-soft);color:var(--accent)}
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

/* ---------- 首页：卷面题型表 ---------- */
.paper-table{margin-top:18px;border:1px solid var(--border);border-radius:var(--r);
  background:var(--surface);overflow:hidden}
.pt-row{display:grid;grid-template-columns:190px 64px 1fr 110px;gap:14px;align-items:center;
  padding:12px 18px;border-bottom:1px solid var(--border);font-size:13.2px}
.pt-row:last-child{border-bottom:none}
.pt-head{background:var(--surface-2);font-size:11.5px;font-weight:700;color:var(--text-3);
  letter-spacing:.05em;text-transform:uppercase;padding:9px 18px}
.pt-name{display:flex;align-items:center;gap:8px;font-weight:650;color:var(--text)}
.pt-name i{width:8px;height:8px;border-radius:2px;flex:none}
.pt-score{font-weight:780;color:var(--text);font-variant-numeric:tabular-nums}
.pt-why{color:var(--text-2);font-size:12.8px}
.pt-go{font-size:12.5px;font-weight:650;color:var(--accent);text-decoration:none;text-align:right}
.pt-go:hover{text-decoration:underline}
@media(max-width:720px){
  .pt-row{grid-template-columns:1fr 48px;gap:8px;padding:11px 14px}
  .pt-why{grid-column:1/-1;padding-left:16px;font-size:12.2px}
  .pt-go{display:none}
  .pt-head{display:none}
}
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
  <div class="hero-split">
    <div>
      <div class="hero-badge"><span class="dot-live"></span>河北统考 · 按课标 2022 三级主题铺开</div>
      <h1>公式都会背，<br><span class="accent">大题还是扣分</span></h1>
      <p class="lede">
        河北物理卷 ${PAPER_TOTAL} 分里，<b>选择题只占 ${PAPER[0].score} 分</b>，
        剩下 <b>${PAPER_TOTAL - PAPER[0].score} 分全要动手写</b>。
        丢分的大头不是「不会」，是<b>单位没换、结论没答全、公式没写</b>。
      </p>
      <div class="hero-cta">
        <a class="btn primary" href="drill.html">开始练题 →</a>
        <a class="btn" href="map.html">看知识地图</a>
      </div>
      <div class="hero-trust">
        <span><b>✓</b>卷面结构已逐题核实</span>
        <span><b>✓</b>无需注册</span>
        <span><b>✓</b>记录只存本地</span>
        <span><b>✓</b>每题带解析</span>
      </div>
    </div>
    <aside class="cockpit" id="today">
      <div class="cockpit-top">
        <span class="level-pill" id="cLevel">🔄 今日进度</span>
        <span class="countdown-pill" id="cCountdown">卷面 ${PAPER_TOTAL} 分</span>
      </div>
      <div class="cockpit-metrics">
        <div class="streak-box" style="background:var(--accent-soft);color:var(--accent)">
          <b id="tToday">0</b>
          <span>今日动笔</span>
        </div>
        <div class="today-goal">
          <div class="today-goal-row">
            <span>已覆盖 <b id="tSeen">0</b> / <b>${totalQ}</b> 题</span>
            <span class="today-pct" id="tRate">—</span>
          </div>
          <div class="bar"><i id="tBar" style="width:0%"></i></div>
          <div class="cockpit-sub">
            <span>右侧为累计正确率</span>
            <a href="stats.html">学情诊断 →</a>
          </div>
        </div>
      </div>
      <div class="mission-list">
        <a class="mission-item" href="drill.html">
          <span class="mi-ico blue">✏️</span>
          <span class="mi-main"><b>第一步：按薄弱项练题</b><small>${totalQ} 道 · 可按知识点/能力点/题型筛</small></span>
          <span class="mi-go">开始 →</span>
        </a>
        <a class="mission-item" href="experiment.html">
          <span class="mi-ico purple">🔬</span>
          <span class="mi-main"><b>第二步：对照必做实验</b><small>${EXPERIMENTS.length} 个 · 实验题 12 分的主战场</small></span>
          <span class="mi-go">查看 →</span>
        </a>
        <a class="mission-item" href="wrong.html">
          <span class="mi-ico rose">🎯</span>
          <span class="mi-main"><b>第三步：清空错题本</b><small>连对 3 次才出本，当前 <span id="tWrong">0</span> 道待清</small></span>
          <span class="mi-go">查看 →</span>
        </a>
      </div>
    </aside>
  </div>

  <div class="stats">
    <div class="stat"><b>${TOPIC_STATS.total}</b><span>个知识点</span><small>课标三级主题全覆盖</small></div>
    <div class="stat"><b>${EXPERIMENTS.length}</b><span>个必做实验</span><small>测量 ${EXPERIMENTS.filter(e => e.kind === 'measure').length} + 探究 ${EXPERIMENTS.filter(e => e.kind === 'inquiry').length}</small></div>
    <div class="stat"><b>${totalQ}</b><span>道精选题</span><small>每个考点至少 1 题</small></div>
    <div class="stat"><b>${Object.keys(CAP_NAME).length}</b><span>个能力点</span><small>识记 / 理解 / 实验 / 计算 / 作图</small></div>
  </div>
</section>

<section class="section">
  <div class="section-head">
    <div>
      <span class="kicker">卷面结构</span>
      <h2>主战场是填空，不是压轴题</h2>
      <span class="sub">2025 年起物理独立成卷，60 分钟；另有实验操作 8 分现场考</span>
    </div>
  </div>
  ${stackedBar([
    { label: '选择 10 题', value: PAPER[0].score, color: '--c-mech' },
    { label: '填空 5 题', value: PAPER[1].score, color: '--c-wave' },
    { label: '实验 3 题', value: PAPER[2].score, color: '--c-elec' },
    { label: '计算 2 题', value: PAPER[3].score, color: '--c-heat' },
  ], { height: 52, legend: false })}
  <div class="paper-table">
    <div class="pt-row pt-head">
      <span>题型</span><span>分值</span><span>丢分点</span><span>去哪练</span>
    </div>
    <div class="pt-row">
      <span class="pt-name"><i style="background:var(--c-mech)"></i>选择 10 题</span>
      <span class="pt-score">${PAPER[0].score}</span>
      <span class="pt-why">概念辨析、估测、单位陷阱</span>
      <a class="pt-go" href="drill.html">练题 →</a>
    </div>
    <div class="pt-row">
      <span class="pt-name"><i style="background:var(--c-wave)"></i>填空 5 题</span>
      <span class="pt-score">${PAPER[1].score}</span>
      <span class="pt-why">单位没换、读数没估读、术语不准</span>
      <a class="pt-go" href="topic/unit-convert.html">单位换算 →</a>
    </div>
    <div class="pt-row">
      <span class="pt-name"><i style="background:var(--c-elec)"></i>实验 3 题</span>
      <span class="pt-score">${PAPER[2].score}</span>
      <span class="pt-why">控制变量、结论句式、数据记录</span>
      <a class="pt-go" href="experiment.html">实验 →</a>
    </div>
    <div class="pt-row">
      <span class="pt-name"><i style="background:var(--c-heat)"></i>计算 2 题</span>
      <span class="pt-score">${PAPER[3].score}</span>
      <span class="pt-why">公式没写、代入没带单位、答非所问</span>
      <a class="pt-go" href="calc.html">计算 →</a>
    </div>
  </div>
  <div class="note" style="margin-top:16px">
    <b>这个配比说明一件事：</b>填空 ${PAPER[1].score} 分比计算 ${PAPER[3].score} 分多得多。
    所以本站把<b>单位换算、读数、估测、术语</b>单独拎出来当主战场，而不是只盯大题。
  </div>
</section>

<section class="section">
  <div class="section-head">
    <div>
      <span class="kicker">知识分布</span>
      <h2>四条主干，力学最粗</h2>
      <span class="sub">按考点个数：运动与相互作用 ${themeCnt['运动与相互作用']} 个，占 ${Math.round(themeCnt['运动与相互作用'] / TOPIC_STATS.total * 100)}%</span>
    </div>
    <a class="btn sm" href="map.html">看完整地图 →</a>
  </div>
  ${barChart([
    { label: '运动和相互作用', value: themeCnt['运动与相互作用'] || 0, color: '--c-mech', unit: ' 个' },
    { label: '物质', value: themeCnt['物质'] || 0, color: '--c-wave', unit: ' 个' },
    { label: '能量', value: themeCnt['能量'] || 0, color: '--c-elec', unit: ' 个' },
    { label: '综合', value: themeCnt['综合'] || 0, color: '--c-heat', unit: ' 个' },
  ])}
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
      <span class="ico">图</span>
      <b>知识地图 · ${TOPIC_STATS.total} 个知识点</b>
      <p>按课标三级主题铺开。每个知识点标出要考的能力点、在哪种题型里出现、挂哪个必做实验。</p>
      <span class="go">从知识树进入 →</span>
    </a>
    <a class="feature" href="drill.html">
      <span class="ico">练</span>
      <b>练题 · ${totalQ} 道</b>
      <p>可按知识点、能力点、题型三个维度筛。每题答完给「为什么对 + 另外三个错在哪」。</p>
      <span class="go">按薄弱项练 →</span>
    </a>
    <a class="feature" href="experiment.html">
      <span class="ico">验</span>
      <b>实验 · ${EXPERIMENTS.length} 个必做</b>
      <p>课标要求的 ${EXPERIMENTS.length} 个学生实验，按考点挂靠，附操作考要点与易错点。</p>
      <span class="go">查实验清单 →</span>
    </a>
    <a class="feature" href="stats.html">
      <span class="ico">诊</span>
      <b>学情诊断 · 知识点 × 能力点</b>
      <p>不告诉你「物理弱」，而是告诉你「浮力这个知识点的实验探究弱、计算也弱」。</p>
      <span class="go">看我的薄弱项 →</span>
    </a>
  </div>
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
    script: cockpitScript(totalQ),
  });
}

/* 首页 cockpit：把「今天该干什么」变成可读状态。
 * 只读 localStorage，不改任何数据；没有记录时显示 0 与引导语。 */
const cockpitScript = (totalQ) => `
(function(){
  if(!window.PHY) return;
  var t = PHY.todayStats ? PHY.todayStats() : null;
  var wrong = PHY.wrongCount ? PHY.wrongCount() : 0;
  var set = function(id, v){ var el=document.getElementById(id); if(el) el.textContent = v; };
  if(t){
    set('tToday', t.today);
    set('tSeen', t.covered);
    set('tRate', t.seen ? Math.round(t.rate*100)+'%' : '—');
    /* 进度条表示「题池覆盖度」，不是正确率——
       只做过几题时正确率会是 0%，进度条不动，看起来像坏的。 */
    var pct = t.covered ? Math.max(1, Math.round(t.covered / ${totalQ} * 100)) : 0;
    var bar = document.getElementById('tBar');
    if(bar) bar.style.width = Math.min(100, pct) + '%';
  }
  set('tWrong', wrong);
  var lv = document.getElementById('cLevel');
  if(lv){
    var n = t ? t.covered : 0;
    lv.textContent = n === 0 ? '🔄 还没开始'
      : n < 20 ? '🌱 刚起步 · ' + n + ' 题'
      : n < 80 ? '📈 进行中 · ' + n + ' 题'
      : '🔥 已覆盖 ' + n + ' 题';
  }
})();
`;

/* ==========================================================
   2. 知识地图
   ========================================================== */
function buildMap() {
  const themeOrder = ['物质', '运动与相互作用', '能量', '综合'];
  const themeInfo = {
    '物质': { color: '--c-wave', icon: '🧊', desc: '密度、物态变化、分子与内能、新材料' },
    '运动与相互作用': { color: '--c-mech', icon: '⚙️', desc: '力学主干 + 声光 + 电和磁' },
    '能量': { color: '--c-elec', icon: '⚡', desc: '功和能、电功率、热机、能量守恒' },
    '综合': { color: '--c-heat', icon: '🔗', desc: '跨章节综合题、跨学科实践' },
  };

  /* 主题分页：每个一级主题一个 tab */
  const tabs = themeOrder.map((theme, i) => {
    const ts = TOPICS.filter((t) => t.theme === theme);
    return `<button class="tab-btn${i === 0 ? ' on' : ''}" data-theme-tab="${theme}">
      <span style="color:var(${themeInfo[theme].color})">${themeInfo[theme].icon}</span>
      ${theme}<span class="cnt">${ts.length}</span>
    </button>`;
  }).join('');

  const panels = themeOrder.map((theme, pi) => {
    const ts = TOPICS.filter((t) => t.theme === theme);
    const info = themeInfo[theme];
    // 按二级主题分组 → 手风琴（默认第一个打开）
    const subs = {};
    for (const t of ts) {
      if (!subs[t.sub]) subs[t.sub] = [];
      subs[t.sub].push(t);
    }
    const accs = Object.keys(subs).map((sub, si) => `
      <div class="acc${si === 0 ? ' open' : ''}">
        <div class="acc-head">
          <span class="acc-arrow">▸</span>
          <span class="acc-title">${esc(sub)}</span>
          <span class="acc-meta">${subs[sub].length} 个知识点</span>
        </div>
        <div class="acc-body">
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
        </div>
      </div>`).join('');

    return `<div class="tab-panel${pi === 0 ? ' on' : ''}" data-theme-panel="${theme}">
      <div class="theme-banner" style="--tc:var(${info.color})">
        <span class="tb-icon">${info.icon}</span>
        <div>
          <b>${esc(theme)}</b>
          <p>${esc(info.desc)}</p>
        </div>
        <span class="tb-cnt">${ts.length}<small>个知识点</small></span>
      </div>
      ${accs}
    </div>`;
  }).join('');

  /* 顶部概览：主题分布环形图 */
  const themeDist = themeOrder.map((theme) => ({
    label: theme,
    value: TOPICS.filter((t) => t.theme === theme).length,
    color: themeInfo[theme].color,
  }));

  const body = `
<div class="page-head" style="padding-bottom:12px">
  <div class="crumb"><a href="index.html">首页</a> / 知识地图</div>
  <h1>知识地图</h1>
  <p class="lede">${TOPIC_STATS.total} 个知识点按课标三级主题铺开。每个知识点标出要练的能力点、在哪种题型里出现、挂着哪个必做实验。</p>
</div>

<div class="map-overview">
  <div class="map-donut">
    ${donutChart(themeDist, { size: 168, stroke: 24, legend: false })}
  </div>
  <div class="map-legend">
    ${themeDist.map((d) => `
      <div class="ml-row">
        <span class="dl-dot" style="background:var(${d.color})"></span>
        <span>${esc(d.label)}</span>
        <b>${d.value}</b>
      </div>`).join('')}
  </div>
  <div class="map-caps">
    <div class="mc-title">能力点图例</div>
    <div class="stat-strip">
      ${Object.keys(CAP_NAME).map((c) => `<span class="stat-pill"><i style="background:var(--${c === 'k' ? 'accent' : c === 'e' ? 'purple' : c === 'x' ? 'ok' : c === 'c' ? 'gold' : 'rose'})"></i>${CAP_NAME[c]}</span>`).join('')}
    </div>
  </div>
</div>

<div id="mapTabs">
  <div class="tabs">${tabs}</div>
  ${panels}
</div>

<div class="note" style="margin-top:22px">
  同一个知识点可能对应多项能力。练的时候要分清是哪一项弱——识记弱就回去看图表，
  实验弱就去对照实验卡，计算弱就练四段式写全。
</div>
`;
  return page({
    title: '知识地图',
    desc: `${TOPIC_STATS.total} 个知识点按课标三级主题组织，标出能力点、题型与挂靠实验。`,
    active: 'map', body, base: '',
    script: `initTabs('#mapTabs'); initAcc('.acc');`,
    clientScript: CLIENT_TABS,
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

  const qHtml = qs.length ? `
    <details class="q-collapse" open>
      <summary>开始练（${qs.length} 题）· 每题答完给解析</summary>
      ${qs.map((q) => renderQuestion(q)).join('')}
    </details>` :
    '<div class="empty">这个知识点暂无配套题目。</div>';

  const body = `
<div class="page-head tp-head" style="padding-bottom:10px">
  <div class="crumb"><a href="../index.html">首页</a> / <a href="../map.html">知识地图</a> / ${esc(t.name)}</div>
  <h1>${esc(t.name)}</h1>
  <p class="tp-note">${esc(t.note)}</p>
  <div class="tp-caps">
    <span class="tag" style="background:var(${THEME_SOFT[t.theme]});color:var(${THEME_COLOR[t.theme]})">${esc(t.theme)} · ${esc(t.sub)}</span>
    ${t.caps.map((c) => `<span class="tag ${c}">${CAP_NAME[c]}</span>`).join('')}
    ${t.forms.map((f) => `<span class="tag" style="background:var(--seg-bg);color:var(--seg-fg)">${FORM_NAME[f]}</span>`).join('')}
  </div>
</div>

<div class="tp-layout">
  <div class="tp-main">
    ${formulaHtml ? `<div class="tp-sec" style="margin-top:6px"><h2>核心公式</h2>${formulaHtml}</div>` : ''}
    ${keysHtml ? `<div class="tp-sec"><h2>关键结论</h2>${keysHtml}</div>` : ''}
    ${condHtml}
    ${trapsHtml}
    ${expHtml}
  </div>
  <aside class="tp-side">
    <div class="tp-side-card">
      <div class="tsc-title">这个知识点</div>
      <div class="tsc-row"><span>能力点</span><b>${t.caps.length} 项</b></div>
      <div class="tsc-row"><span>卷面形式</span><b>${t.forms.length} 种</b></div>
      <div class="tsc-row"><span>配套题量</span><b>${qs.length} 题</b></div>
      <div class="tsc-row"><span>必做实验</span><b>${exps.length} 个</b></div>
      <a class="btn primary sm" href="#practice" style="margin-top:12px;width:100%;justify-content:center">直接练这 ${qs.length} 题</a>
    </div>
    <div class="tp-side-card">
      <div class="tsc-title">同主题考点</div>
      ${TOPICS.filter((x) => x.theme === t.theme && x.id !== t.id).slice(0, 6).map((x) =>
        `<a class="tsc-link" href="${x.id}.html">${esc(x.name)}</a>`).join('')}
    </div>
  </aside>
</div>

<div class="tp-sec" id="practice" style="margin-top:26px">
  ${qHtml}
</div>
${(() => {
  const tds = DRAWINGS_BY_TOPIC.get(t.id) || [];
  if (!tds.length) return '';
  return `<div class="tp-sec" id="drawing" style="margin-top:26px">
    <div class="sec-h" style="margin-bottom:14px"><div>
      <span class="kicker">DRAWING SELF-CHECK</span>
      <h2>本考点作图自查（${tds.length} 张）</h2>
    </div><a class="btn ghost sm" href="../draw.html">全部 ${DRAWINGS.length} 类作图 →</a></div>
    ${tds.map((d) => renderDrawingCard(d, '../')).join('')}
  </div>`;
})()}
`;
  const topicDrawings = DRAWINGS_BY_TOPIC.get(t.id) || [];
  return page({
    title: t.name, desc: t.note,
    active: 'map', base: '../', body,
    script: questionScript(qs) + (topicDrawings.length ? drawingCardScript(topicDrawings) : ''),
  });
}

/* 作图自查卡 HTML（draw.html 与知识点页共用） */
function renderDrawingCard(d, base = '') {
  const t = TOPIC_BY_ID.get(d.topic) || {};
  return `<div class="dr-card" id="${d.id}" data-drid="${d.id}">
    <div class="dr-head">
      <span class="q-id">${d.id}</span>
      <span class="tag d">作图</span>
      <span class="tag" style="background:var(--seg-bg);color:var(--seg-fg)">${esc(d.cat)}</span>
      <a class="tag" href="${base}topic/${d.topic}.html" style="background:var(--bg-3);color:var(--text-2);text-decoration:none">${esc(t.name || d.topic)}</a>
      <span class="dr-status" data-status="${d.id}" style="display:none"></span>
    </div>
    <h3 class="dr-title">${esc(d.title)}</h3>
    <p class="dr-prompt">${esc(d.prompt)}</p>
    <div class="dr-given">${renderDiagram({ ...d.diagram, mode: 'prompt', caption: '已知条件底图（先在草稿纸上作图，再展开标准图核对）' })}</div>
    <div class="dr-act">
      <button class="btn sm" type="button" data-reveal="${d.id}">展开标准图与评分点</button>
    </div>
    <div class="dr-reveal" data-panel="${d.id}" style="display:none">
      ${renderDiagram(d.diagram)}
      <div class="dr-pit"><b>河北阅卷扣分点：</b>${esc(d.pitfall)}</div>
      <div class="dr-checks">
        ${d.checks.map((c, i) => `<label class="dr-chk"><input type="checkbox" data-dr="${d.id}" data-ci="${i}"><span>${esc(c)}</span></label>`).join('')}
      </div>
      <div class="dr-act">
        <button class="btn primary sm" type="button" data-drsub="${d.id}">提交自查（记入学情）</button>
        <button class="btn ghost sm" type="button" data-drall="${d.id}">全部画对 · 一键全选</button>
      </div>
      <div class="q-fb" id="fb-${d.id}"></div>
    </div>
  </div>`;
}

/* 作图自查卡交互脚本 */
function drawingCardScript(cards) {
  return `
(function(){
  var CARDS = ${JSON.stringify(cards.map((d) => ({ id: d.id, title: d.title, checks: d.checks, pitfall: d.pitfall })))};
  function escH(s){ return String(s==null?'':s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];}); }
  CARDS.forEach(function(d){
    var box = document.querySelector('.dr-card[data-drid="'+d.id+'"]');
    if(!box) return;
    var revBtn = box.querySelector('[data-reveal="'+d.id+'"]');
    var panel = box.querySelector('[data-panel="'+d.id+'"]');
    var subBtn = box.querySelector('[data-drsub="'+d.id+'"]');
    var allBtn = box.querySelector('[data-drall="'+d.id+'"]');
    var stBadge = box.querySelector('[data-status="'+d.id+'"]');
    var fb = document.getElementById('fb-'+d.id);

    function syncBadge(){
      if(!window.PHY || !stBadge) return;
      var s = PHY.statOf(d.id);
      if(!s.seen) return;
      stBadge.style.display = 'inline-block';
      if(PHY.isWrong(d.id)){
        stBadge.className = 'dr-status no';
        stBadge.textContent = '待补画（已入错题本）';
      } else {
        stBadge.className = 'dr-status ok';
        stBadge.textContent = '已自查通过 · ' + s.ok + '/' + s.seen;
      }
    }
    syncBadge();

    if(revBtn && panel){
      revBtn.addEventListener('click', function(){
        var open = panel.style.display !== 'none';
        panel.style.display = open ? 'none' : 'block';
        revBtn.textContent = open ? '展开标准图与评分点' : '收起标准图';
      });
    }
    if(allBtn){
      allBtn.addEventListener('click', function(){
        box.querySelectorAll('input[type="checkbox"]').forEach(function(cb){ cb.checked = true; });
      });
    }
    if(subBtn){
      subBtn.addEventListener('click', function(){
        var cbs = Array.prototype.slice.call(box.querySelectorAll('input[type="checkbox"]'));
        var missed = [];
        cbs.forEach(function(cb, i){
          var lab = cb.closest('.dr-chk');
          if(lab){ lab.classList.remove('hit','miss'); lab.classList.add(cb.checked ? 'hit' : 'miss'); }
          if(!cb.checked) missed.push(d.checks[i]);
        });
        var ok = missed.length === 0;
        if(window.PHY){
          PHY.record(d.id, ok);
          if(ok){ if(PHY.isWrong(d.id)) PHY.markRight(d.id); }
          else PHY.markWrong(d.id);
        }
        fb.className = 'q-fb show ' + (ok ? 'ok' : 'no');
        fb.innerHTML = ok
          ? '<b>✓ 本张作图自查全部达标</b>已记入学情诊断「作图」能力轴。'
          : '<b>✗ 漏了 ' + missed.length + ' 条评分点（已记入错题本）</b>漏项：' + escH(missed.join('；'));
        syncBadge();
        if(window.__onDrawUpdate) window.__onDrawUpdate();
      });
    }
  });
})();
`;
}

/* 单题 HTML（知识点页、实验页、计算页共用结构） */
function renderQuestion(q) {
  let bodyHtml = '';
  if (q.form === 'sel') {
    bodyHtml = `<div class="q-opts">${q.opts.map((o, i) => `
        <div class="q-opt" data-i="${i}" data-q="${q.id}">
          <span class="oi">${'ABCD'[i]}</span><span>${esc(o)}</span>
        </div>`).join('')}</div>`;
  } else if (q.form === 'exp' || q.form === 'calc') {
    let bi = 0;
    const partsHtml = (q.parts || []).map((p) => {
      const nBlanks = Math.max(1, (p.prompt.match(/_{3,}/g) || []).length);
      const inps = Array.from({ length: nBlanks }, (_, k) => {
        const idx = bi++;
        const ph = nBlanks > 1 ? `填第 ${k + 1} 空` : `填 ${p.label} 答案`;
        return `<input type="text" placeholder="${ph}" data-q="${q.id}" data-bi="${idx}" autocomplete="off">`;
      }).join('');
      return `<div class="q-part">
        <div class="q-part-p"><span class="q-part-lab">${esc(p.label)}</span>${esc(p.prompt)}</div>
        <div class="q-part-inps">${inps}</div>
      </div>`;
    }).join('');
    const calcTop = q.form === 'calc' ? `
      <div class="calc-stage">
        <div class="calc-st-h">① 先选原始公式（点击自检）</div>
        <div class="calc-fopts">${(q.formulaOpts || []).map((f, i) =>
          `<button type="button" class="calc-fopt" data-fq="${q.id}" data-fi="${i}">${esc(f)}</button>`
        ).join('')}</div>
        <div class="calc-ffb" id="ffb-${q.id}"></div>
      </div>
      ${q.unitCheck ? `<div class="calc-unit"><b>② 单位自检：</b>${esc(q.unitCheck)}</div>` : ''}
      <div class="calc-st-h" style="margin-top:12px">③ 分问填值（提交后核对 ④ 四段标准解）</div>` : '';
    bodyHtml = `${calcTop}<div class="q-parts">${partsHtml}</div>
      <div class="q-fill" style="margin-top:12px">
        <button class="btn primary sm" data-submit="${q.id}">提交全部小问</button>
      </div>`;
  } else {
    const fillCount = Math.max(1, (q.ans || []).length);
    const fillInputs = fillCount > 1
      ? Array.from({ length: fillCount }, (_, i) =>
          `<label class="q-blank"><span class="q-blab">第 ${i + 1} 空</span><input type="text" placeholder="填第 ${i + 1} 空" data-q="${q.id}" data-bi="${i}" autocomplete="off"></label>`
        ).join('')
      : `<input type="text" placeholder="填答案" data-q="${q.id}" data-bi="0" autocomplete="off">`;
    bodyHtml = `<div class="q-fill">
        ${fillInputs}
        <button class="btn primary sm" data-submit="${q.id}">提交</button>
      </div>`;
  }
  return `<div class="q" data-qid="${q.id}">
    <div class="q-head">
      <span class="q-id">${q.id}</span>
      <span class="tag ${q.cap}">${CAP_NAME[q.cap]}</span>
      <span class="tag" style="background:var(--seg-bg);color:var(--seg-fg)">${FORM_NAME[q.form]}</span>
    </div>
    ${q.title ? `<div class="q-title">${esc(q.title)}</div>` : ''}
    <div class="q-stem">${esc(q.stem)}</div>
    ${q.diagram ? renderDiagram(q.diagram) : ''}
    ${bodyHtml}
    <div class="q-fb" id="fb-${q.id}"></div>
  </div>`;
}

/* 页面内初始化与判分逻辑
 * 拆两半：定义段在调用前、初始化段在目标 DOM 之后 —— 曾因顺序颠倒导致点击无反应。
 */
const questionScriptBody = (qs) => `
(function(){
  var BY = {};
  (${JSON.stringify(qs)}).forEach(function(q){ BY[q.id]=q; });
  window.__QS = BY;

  function escH(s){ return String(s==null?'':s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];}); }
  function norm(x){ return String(x).trim().replace(/[，,\\s]/g,'').replace(/[−–—]/g,'-'); }

  window.initQ = function(qid){
    var q = BY[qid]; if(!q) return;
    var box = document.querySelector('.q[data-qid="'+qid+'"]'); if(!box) return;
    var fb = document.getElementById('fb-'+qid);
    var done = false;

    function findFillTrap(q, vals, perBlank){
      if(window.PHY && PHY.findFillTrap) return PHY.findFillTrap(q, vals, perBlank);
      if(!q.traps) return '';
      var keys = Object.keys(q.traps);
      for(var i=0;i<vals.length;i++){
        if(perBlank && perBlank[i]) continue;
        var v = vals[i];
        if(!v) continue;
        for(var j=0;j<keys.length;j++){
          var k = keys[j], m = /^(\d+):(.*)$/.exec(k);
          if(m){ if(+m[1]!==i) continue; if(norm(m[2])===norm(v)) return q.traps[k]; }
          else if(norm(k)===norm(v)) return q.traps[k];
        }
      }
      return '';
    }

    function show(ok, picked, perBlank){
      done = true;
      if(window.PHY){
        PHY.record(qid, ok);
        if(ok){ if(PHY.isWrong(qid)) PHY.markRight(qid); }
        else PHY.markWrong(qid);
      }
      fb.className = 'q-fb show ' + (ok?'ok':'no');
      var html = '<b>' + (ok?'✓ 答对了':'✗ 答错了') + '</b>' + escH(q.why);
      if(!ok && q.traps){
        var tip = (q.form==='sel' && typeof picked==='number')
          ? q.traps[picked]
          : findFillTrap(q, Array.isArray(picked)?picked:[picked], perBlank);
        if(tip) html += '<div class="trap"><b>你这一项：</b>' + escH(tip) + '</div>';
      }
      if(!ok && q.form!=='sel'){
        var ansTxt = (window.PHY && PHY.formatAns) ? PHY.formatAns(q) : q.ans.join(' / ');
        html += '<div class="trap"><b>正确答案：</b>' + escH(ansTxt) + '</div>';
      }
      if(q.form==='calc' && q.steps4){
        html += '<div class="calc-steps4">'
          + '<div><b>① 公式</b>' + escH(q.steps4.formula) + '</div>'
          + '<div><b>② 代入</b>' + escH(q.steps4.sub) + '</div>'
          + '<div><b>③ 结果</b>' + escH(q.steps4.result) + '</div>'
          + '<div><b>④ 答</b>' + escH(q.steps4.answer) + '</div>'
          + '</div>';
        if(q.variant) html += '<div class="calc-var"><b>变式思考：</b>' + escH(q.variant) + '</div>';
      }
      fb.innerHTML = html;
    }

    if(q.form==='calc'){
      var fbtns = box.querySelectorAll('.calc-fopt');
      var ffb = document.getElementById('ffb-'+qid);
      fbtns.forEach(function(b){
        b.addEventListener('click', function(){
          var fi = +b.dataset.fi;
          var fok = (fi === q.formulaAns);
          fbtns.forEach(function(x, k){
            x.classList.remove('right','wrong');
            if(k===q.formulaAns) x.classList.add('right');
            else if(k===fi) x.classList.add('wrong');
          });
          if(ffb){
            ffb.style.color = fok ? 'var(--ok)' : 'var(--rose)';
            ffb.textContent = fok ? '✓ 原始公式选对了，继续核对单位并填值。' : '✗ 公式有误，已标绿正确原始公式组合。';
          }
        });
      });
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
      var inps = Array.prototype.slice.call(box.querySelectorAll('input'));
      var btn = box.querySelector('[data-submit]');
      function submit(){
        if(done) return;
        for(var k=0;k<inps.length;k++){
          if(!inps[k].value.trim()){ inps[k].focus(); return; }
        }
        var vals = inps.map(function(el){ return el.value; });
        var res = (window.PHY && PHY.judgeFillDetail)
          ? PHY.judgeFillDetail(q, vals)
          : { ok: (q.ans||[]).every(function(a,i){ return norm(Array.isArray(a)?a[0]:a)===norm(vals[i]||''); }),
              perBlank: (q.ans||[]).map(function(a,i){ return norm(Array.isArray(a)?a[0]:a)===norm(vals[i]||''); }) };
        inps.forEach(function(el, i){
          el.setAttribute('disabled','');
          el.classList.add(res.perBlank[i] ? 'right' : 'wrong');
        });
        if(btn) btn.style.display='none';
        show(res.ok, vals, res.perBlank);
      }
      if(btn) btn.addEventListener('click', submit);
      inps.forEach(function(inp, idx){
        inp.addEventListener('keydown', function(e){
          if(e.key!=='Enter') return;
          if(idx < inps.length - 1 && !inps[idx + 1].value.trim()){ inps[idx + 1].focus(); return; }
          submit();
        });
      });
    }
  };
})();
`;

/* 定义段 + 立即初始化本页所有题 */
const questionScript = (qs) => questionScriptBody(qs) + `
(function(){
  var qids = Object.keys(window.__QS || {});
  qids.forEach(function(id){ window.initQ(id); });
})();
`;

/* ==========================================================
   4. 练题页
   ========================================================== */
function buildDrill() {
  const themeOpts = ['全部', '物质', '运动与相互作用', '能量', '综合'];
  const capOpts = [['all', '全部'], ['k', '识记辨析'], ['e', '理解应用'], ['x', '实验探究'], ['c', '计算'], ['d', '作图']];
  const formOpts = [['all', '全部'], ['sel', '选择'], ['fill', '填空'], ['exp', '实验探究'], ['calc', '计算']];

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
  var SVG_MAP = ${JSON.stringify(SVG_MAP)};
  var TOPICS = ${JSON.stringify(TOPICS.map((t) => ({ id: t.id, name: t.name, theme: t.theme })))};
  var TMAP = {}; TOPICS.forEach(function(t){ TMAP[t.id]=t; });
  var CAP = ${JSON.stringify(CAP_NAME)};
  var FORM = ${JSON.stringify(FORM_NAME)};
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
    var optsHtml = '';
    if(q.form==='sel'){
      optsHtml = '<div class="q-opts">'+q.opts.map(function(o,i){
        return '<div class="q-opt" data-i="'+i+'"><span class="oi">'+'ABCD'[i]+'</span><span>'+esc(o)+'</span></div>';
      }).join('')+'</div>';
    } else if(q.form==='exp' || q.form==='calc'){
      var bi = 0;
      var partsHtml = (q.parts||[]).map(function(p){
        var ms = p.prompt.match(/_{3,}/g);
        var nb = Math.max(1, ms ? ms.length : 0);
        var inpsH = '';
        for(var k=0;k<nb;k++){
          var ph = nb>1 ? ('填第 '+(k+1)+' 空') : ('填 '+p.label+' 答案');
          inpsH += '<input type="text" placeholder="'+ph+'" data-bi="'+(bi++)+'" autocomplete="off">';
        }
        return '<div class="q-part"><div class="q-part-p"><span class="q-part-lab">'+esc(p.label)+'</span>'+esc(p.prompt)+'</div><div class="q-part-inps">'+inpsH+'</div></div>';
      }).join('');
      var calcTop = q.form==='calc'
        ? '<div class="calc-stage"><div class="calc-st-h">① 先选原始公式（点击自检）</div><div class="calc-fopts">'
          + (q.formulaOpts||[]).map(function(f,i){ return '<button type="button" class="calc-fopt" data-fi="'+i+'">'+esc(f)+'</button>'; }).join('')
          + '</div><div class="calc-ffb" id="ffbx"></div></div>'
          + (q.unitCheck ? '<div class="calc-unit"><b>② 单位自检：</b>'+esc(q.unitCheck)+'</div>' : '')
          + '<div class="calc-st-h" style="margin-top:12px">③ 分问填值（提交后核对 ④ 四段标准解）</div>'
        : '';
      optsHtml = calcTop + '<div class="q-parts">'+partsHtml+'</div><div class="q-fill" style="margin-top:12px"><button class="btn primary sm" id="subBtn">提交全部小问</button></div>';
    } else {
      var fillCount = Math.max(1, (q.ans||[]).length);
      var fillHtml = fillCount > 1
        ? (q.ans||[]).map(function(_, i){
            return '<label class="q-blank"><span class="q-blab">第 '+(i+1)+' 空</span><input type="text" placeholder="填第 '+(i+1)+' 空" data-bi="'+i+'" autocomplete="off"></label>';
          }).join('')
        : '<input type="text" placeholder="填答案" data-bi="0" autocomplete="off">';
      optsHtml = '<div class="q-fill">'+fillHtml+'<button class="btn primary sm" id="subBtn">提交</button></div>';
    }

    $('#qhost').innerHTML = '<div class="q"><div class="q-head">'
      + '<span class="q-id">'+q.id+'</span>'
      + '<span class="tag '+q.cap+'">'+CAP[q.cap]+'</span>'
      + '<span class="tag" style="background:var(--seg-bg);color:var(--seg-fg)">'+(FORM[q.form]||q.form)+'</span>'
      + '<a class="tag" href="topic/'+q.topic+'.html" style="background:var(--bg-3);color:var(--text-2);text-decoration:none">'+esc(t.name||q.topic)+'</a>'
      + '</div>'+(q.title?'<div class="q-title">'+esc(q.title)+'</div>':'')+'<div class="q-stem">'+esc(q.stem)+'</div>'+(SVG_MAP[q.id]||'')+optsHtml
      + '<div class="q-fb" id="fbx"></div></div>';

    if(q.form==='calc'){
      var fbtns = document.querySelectorAll('#qhost .calc-fopt');
      var ffb = $('#ffbx');
      fbtns.forEach(function(b){
        b.addEventListener('click', function(){
          var fi = +b.dataset.fi, fok = (fi === q.formulaAns);
          fbtns.forEach(function(x, k){
            x.classList.remove('right','wrong');
            if(k===q.formulaAns) x.classList.add('right');
            else if(k===fi) x.classList.add('wrong');
          });
          if(ffb){
            ffb.style.color = fok ? 'var(--ok)' : 'var(--rose)';
            ffb.textContent = fok ? '✓ 原始公式选对了，继续核对单位并填值。' : '✗ 公式有误，已标绿正确原始公式组合。';
          }
        });
      });
    }

    var fb = $('#fbx');
    function findFillTrap(vals, perBlank){
      return (window.PHY && PHY.findFillTrap) ? PHY.findFillTrap(q, vals, perBlank) : '';
    }
    function finish(ok, picked, perBlank){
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
        var tip = (q.form==='sel'&&typeof picked==='number')
          ? q.traps[picked]
          : findFillTrap(Array.isArray(picked)?picked:[picked], perBlank);
        if(tip) h += '<div class="trap"><b>你这一项：</b>'+esc(tip)+'</div>';
      }
      if(!ok && q.form!=='sel'){
        var ansTxt = (window.PHY && PHY.formatAns) ? PHY.formatAns(q) : q.ans.join(' / ');
        h += '<div class="trap"><b>正确答案：</b>'+esc(ansTxt)+'</div>';
      }
      if(q.form==='calc' && q.steps4){
        h += '<div class="calc-steps4">'
          + '<div><b>① 公式</b>' + esc(q.steps4.formula) + '</div>'
          + '<div><b>② 代入</b>' + esc(q.steps4.sub) + '</div>'
          + '<div><b>③ 结果</b>' + esc(q.steps4.result) + '</div>'
          + '<div><b>④ 答</b>' + esc(q.steps4.answer) + '</div>'
          + '</div>';
        if(q.variant) h += '<div class="calc-var"><b>变式思考：</b>' + esc(q.variant) + '</div>';
      }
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
      var inps = Array.prototype.slice.call(document.querySelectorAll('#qhost input'));
      function submit(){
        if(state.answered) return;
        for(var k=0;k<inps.length;k++){
          if(!inps[k].value.trim()){ inps[k].focus(); return; }
        }
        var vals = inps.map(function(el){ return el.value; });
        var res = (window.PHY && PHY.judgeFillDetail)
          ? PHY.judgeFillDetail(q, vals)
          : { ok: false, perBlank: vals.map(function(){ return false; }) };
        inps.forEach(function(el, i){
          el.setAttribute('disabled','');
          el.classList.add(res.perBlank[i] ? 'right' : 'wrong');
        });
        var sb = $('#subBtn'); if(sb) sb.style.display='none';
        finish(res.ok, vals, res.perBlank);
      }
      var sb2 = $('#subBtn'); if(sb2) sb2.addEventListener('click', submit);
      inps.forEach(function(inp, idx){
        inp.addEventListener('keydown', function(e){
          if(e.key!=='Enter') return;
          if(idx < inps.length - 1 && !inps[idx + 1].value.trim()){ inps[idx + 1].focus(); return; }
          submit();
        });
      });
      if(inps[0]) inps[0].focus();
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
  try {
    var redoRaw = sessionStorage.getItem('phy-redo');
    if(redoRaw){
      sessionStorage.removeItem('phy-redo');
      var redoIds = JSON.parse(redoRaw);
      if(Array.isArray(redoIds) && redoIds.length){
        var redoList = ALL.filter(function(q){ return redoIds.indexOf(q.id)!==-1; });
        if(redoList.length) start(redoList);
      }
    }
  } catch(e){}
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
  var DR_ALL = ${JSON.stringify(DRAWINGS)};
  var SVG_MAP = ${JSON.stringify(SVG_MAP)};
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
    var qItems = ALL.filter(function(q){ return ids.indexOf(q.id)!==-1; })
      .map(function(q){ return { kind:'q', item:q, added:w[q.id].added||0 }; });
    var dItems = DR_ALL.filter(function(d){ return ids.indexOf(d.id)!==-1; })
      .map(function(d){ return { kind:'d', item:d, added:w[d.id].added||0 }; });
    var merged = qItems.concat(dItems).sort(function(a,b){ return a.added - b.added; });
    host.innerHTML = merged.map(function(entry){
      if(entry.kind==='d'){
        var d = entry.item, td = TMAP[d.topic]||{}, rd = w[d.id];
        return '<div class="card" style="margin-bottom:11px">'
          + '<div style="display:flex;align-items:center;gap:8px;margin-bottom:7px;flex-wrap:wrap">'
          + '<span class="q-id">'+d.id+'</span>'
          + '<span class="tag d">作图</span>'
          + '<a class="tag" href="topic/'+d.topic+'.html" style="background:var(--bg-3);color:var(--text-2);text-decoration:none">'+esc(td.name||d.topic)+'</a>'
          + '<span style="font-size:11.5px;color:var(--gold);margin-left:auto">已连对 '+(rd.streak||0)+'/3</span>'
          + '</div>'
          + '<div style="font-size:14px;font-weight:700;margin-bottom:4px">'+esc(d.title)+'</div>'
          + '<div style="font-size:13.5px;line-height:1.75">'+esc(d.prompt)+'</div>'
          + '<div style="margin-top:9px;display:flex;align-items:center;gap:12px;flex-wrap:wrap">'
          + '<a class="btn sm primary" href="draw.html#'+d.id+'">去作图自查卡重画 →</a>'
          + '<span style="font-size:12px;color:var(--text-3)">'+esc(d.pitfall)+'</span>'
          + '</div></div>';
      }
      var q = entry.item;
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
        + (SVG_MAP[q.id]||'')
        + '<details style="margin-top:9px"><summary style="font-size:12.5px;color:var(--accent);cursor:pointer">看答案与解析</summary>'
        + '<div style="font-size:12.5px;color:var(--text-2);margin-top:8px;line-height:1.75">'
        + '<b style="color:var(--ok)">答案：</b>'+esc(window.PHY && PHY.formatAns ? PHY.formatAns(q) : (q.form==='sel'?'ABCD'[q.ans]:q.ans.join(' / ')))
        + '<br>'+esc(q.why)+'</div></details>'
        + '</div>';
    }).join('');
  }
  document.getElementById('redo').addEventListener('click', function(){
    var w = window.PHY ? PHY.wrongAll() : {};
    var allIds = Object.keys(w);
    if(!allIds.length){ alert('错题本是空的'); return; }
    var qIds = allIds.filter(function(id){ return ALL.some(function(q){ return q.id===id; }); });
    if(!qIds.length){ location.href = 'draw.html'; return; }
    sessionStorage.setItem('phy-redo', JSON.stringify(qIds));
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
  <section class="section" style="margin-top:0">
    <div class="section-head"><div>
      <span class="kicker">能力画像</span>
      <h2>五项能力，形状说明强弱</h2>
      <span class="sub">越靠外的边越强。缺角的地方就是要补的</span>
    </div></div>
    <div class="diag-radar-row">
      <div id="radarHost" class="radar-host"></div>
      <div id="capBars" class="radar-bars"></div>
    </div>
  </section>

  <section class="section">
    <div class="section-head"><div>
      <span class="kicker">知识点明细</span>
      <h2>具体是哪个知识点</h2>
      <span class="sub">按掌握度从低到高排。样本不足 2 题的标「样本不足」，不给结论</span>
    </div></div>
    <div id="topicBars"></div>
  </section>

  <section class="section">
    <div class="section-head"><div>
      <span class="kicker">下一步</span>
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
  var ALL = ${JSON.stringify([
    ...QUESTIONS.map((q) => ({ id: q.id, topic: q.topic, cap: q.cap })),
    ...DRAWINGS.map((d) => ({ id: d.id, topic: d.topic, cap: d.cap })),
  ])};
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
    document.getElementById('sRate').textContent = seen? (function(){
      // 夹在 0–100：历史/导入数据可能被污染，不夹会出现 120% 这种页面
      var r = ok/seen; if(!isFinite(r)||r<0) r=0; if(r>1) r=1;
      return Math.round(r*100)+'%';
    })() : '—';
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

    // 雷达图：五个能力点按固定顺序（缺的补 0），用固定 5 轴保证形状可比
    var CAP_ORDER = ['k','e','x','c','d'];
    var capMap = {};
    d.caps.forEach(function(c){ capMap[c.key]=c; });
    var axes = CAP_ORDER.map(function(k){
      var c = capMap[k];
      return { label: CAP[k], value: (c && c.tier!=='insufficient') ? c.rate : 0 };
    });
    drawRadar(document.getElementById('radarHost'), axes, 260);

    document.getElementById('topicBars').innerHTML = (function(){
      var enough = d.topics.filter(function(t){ return t.tier !== 'insufficient'; });
      var notEnough = d.topics.filter(function(t){ return t.tier === 'insufficient'; });
      var html = enough.length
        ? enough.map(function(t){ return bar(t.name, t.rate, t.tier, t.seen+' 题'); }).join('')
        : '<div class="empty" style="padding:22px">还没有任何知识点做过 2 题以上。多做几组，诊断才有意义。</div>';
      if(notEnough.length){
        html += '<details class="q-collapse" style="margin-top:14px"><summary>还有 '
          + notEnough.length + ' 个知识点样本不足（各做了 ' + (notEnough[0]?notEnough[0].seen:1) + ' 题）</summary>'
          + '<div style="padding:12px 16px">'
          + notEnough.map(function(t){ return bar(t.name, t.rate, t.tier, t.seen+' 题'); }).join('')
          + '</div></details>';
      }
      return html;
    })();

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
    clientScript: CLIENT_CHARTS,
  });
}

/* ==========================================================
   7. 实验总览
   ========================================================== */
function buildExperiment() {
  const measure = EXPERIMENTS.filter((e) => e.kind === 'measure');
  const inquiry = EXPERIMENTS.filter((e) => e.kind === 'inquiry');
  const expQs = QUESTIONS.filter((q) => q.form === 'exp');

  const item = (e, idx) => {
    const t = TOPIC_BY_ID.get(e.topic);
    const L = t ? LESSONS[t.id] : null;
    /* 从讲解里取这个实验相关的要点 */
    const tips = (L && L.traps ? L.traps.slice(0, 2) : []);
    return `<div class="exp-item" id="${e.id}">
      <span class="exp-no">${idx}</span>
      <div class="exp-body">
        <b>${esc(e.name)}</b>
        <p>${t ? `挂靠考点：${esc(t.name)} · ${esc(t.theme)}` : ''}</p>
        ${tips.length ? `<div class="exp-tips">
          ${tips.map((tr) => `<div class="exp-tip"><span class="et-x">✗</span>${esc(tr.bad)}<span class="et-good">→ ${esc(tr.good)}</span></div>`).join('')}
        </div>` : ''}
        ${t ? `<a href="topic/${t.id}.html">去练这个考点 →</a>` : ''}
      </div>
    </div>`;
  };

  const panel = (list, kind, color, icon, desc, startIdx) => `
    <div class="theme-banner" style="--tc:var(${color})">
      <span class="tb-icon">${icon}</span>
      <div><b>${kind}</b><p>${desc}</p></div>
      <span class="tb-cnt">${list.length}<small>个实验</small></span>
    </div>
    <div class="exp-list">${list.map((e, i) => item(e, startIdx + i)).join('')}</div>`;

  const body = `
<div class="page-head" style="padding-bottom:14px">
  <div class="crumb"><a href="index.html">首页</a> / 实验</div>
  <h1>${EXPERIMENTS.length} 个必做实验</h1>
  <p class="lede">课标要求的学生必做实验：<b>测量类 ${measure.length} + 探究类 ${inquiry.length} = ${EXPERIMENTS.length} 个</b>。
  每个实验都挂在对应考点下——实验不是独立模块，是知识点的载体。</p>
</div>

<div class="exp-overview">
  ${donutChart([
    { label: '测量类', value: measure.length, color: '--c-mech' },
    { label: '探究类', value: inquiry.length, color: '--c-elec' },
  ], { size: 140, stroke: 20, center: EXPERIMENTS.length, centerSub: '个必做' })}
  <div class="exp-op-note">
    <div class="note" style="margin:0">
      <b>纸面实验探究 12 分 + 现场操作考 8 分</b>：
      下方「纸面探究大题（${expQs.length} 篇）」支持连问在线作答与逐空判分，覆盖电路故障、滑变选型、误差分析与 2025 卷特殊法拓展问；
      另附 ${EXPERIMENTS.length} 个课标必做实验清单与操作考通用得分点。
    </div>
  </div>
</div>

<div id="expTabs">
  <div class="tabs">
    <button class="tab-btn on" data-exp-tab="papers">纸面探究大题<span class="cnt">${expQs.length}</span></button>
    <button class="tab-btn" data-exp-tab="measure">测量类<span class="cnt">${measure.length}</span></button>
    <button class="tab-btn" data-exp-tab="inquiry">探究类<span class="cnt">${inquiry.length}</span></button>
    <button class="tab-btn" data-exp-tab="points">通用得分点</button>
  </div>
  <div class="tab-panel on" data-exp-panel="papers">
    <div class="theme-banner" style="--tc:var(--c-elec)">
      <span class="tb-icon">📝</span>
      <div><b>河北中考纸面实验探究大题（连问在线作答）</b><p>每篇 3–4 连问，全部填完后统一提交，逐空标绿/标红并记录错题本与学情诊断。</p></div>
      <span class="tb-cnt">${expQs.length}<small>篇大题</small></span>
    </div>
    ${expQs.map((q) => renderQuestion(q)).join('')}
  </div>
  <div class="tab-panel" data-exp-panel="measure">
    ${panel(measure, '测量类', '--c-mech', '📏', '用仪器测出某个物理量的值。考读数规则与数据处理。', 1)}
  </div>
  <div class="tab-panel" data-exp-panel="inquiry">
    ${panel(inquiry, '探究类', '--c-elec', '🔬', '控制变量、记录数据、得出结论。考结论句式与变量控制。', measure.length + 1)}
  </div>
  <div class="tab-panel" data-exp-panel="points">
    <table class="gtable">
      <thead><tr><th>题型</th><th>评分点</th><th>常见丢分</th></tr></thead>
      <tbody>
        <tr><td>测量类</td><td>器材选型、读数规则、数据处理</td><td>读数没估读到最小分度值的下一位；多次测量没求平均</td></tr>
        <tr><td>探究类</td><td>变量控制、数据表设计、结论句式</td><td>结论只说「越大越大」，没写「在___不变时」</td></tr>
        <tr><td>设计类</td><td>限定器材下的方案、步骤排序、表达式推导</td><td>步骤漏了「用天平测质量」这类关键动作</td></tr>
      </tbody>
    </table>
    <div class="note" style="margin-top:14px">
      <b>结论句式是探究题的分数命脉。</b>「在 ___ 不变时，___ 越大，___ 越大」——
      控制变量那句话不写，结论分直接丢掉一半。
    </div>
  </div>
</div>
`;
  const script = `
(function(){
  var btns = document.querySelectorAll('[data-exp-tab]');
  var panels = document.querySelectorAll('[data-exp-panel]');
  btns.forEach(function(b){
    b.addEventListener('click', function(){
      var k = b.dataset.expTab;
      btns.forEach(function(x){ x.classList.remove('on'); });
      b.classList.add('on');
      panels.forEach(function(p){ p.classList.toggle('on', p.dataset.expPanel === k); });
    });
  });
  // 支持 #E13 这种锚点直接跳到对应实验
  if(location.hash){
    var id = location.hash.slice(1);
    var el = document.getElementById(id);
    if(el){
      var isInquiry = parseInt(id.slice(1), 10) > ${measure.length};
      var target = isInquiry ? 'inquiry' : 'measure';
      btns.forEach(function(x){ x.classList.toggle('on', x.dataset.expTab === target); });
      panels.forEach(function(p){ p.classList.toggle('on', p.dataset.expPanel === target); });
      setTimeout(function(){ el.scrollIntoView({block:'center'}); el.classList.add('exp-flash');
        setTimeout(function(){ el.classList.remove('exp-flash'); }, 1600); }, 120);
    }
  }
})();
`;
  return page({
    title: '实验探究与必做实验', desc: `${expQs.length} 篇河北中考完整连问实验探究大题 + ${EXPERIMENTS.length} 个课标必做实验清单。`,
    active: 'experiment', body, base: '', script: questionScript(expQs) + script,
    clientScript: CLIENT_TABS,
  });
}

/* ==========================================================
   8. 计算专题
   ========================================================== */
function buildCalc() {
  /* 四个计算模型，每个模型下面挂自己的题 */
  const MODELS = [
    {
      id: 'mech', name: '力学：压强与浮力', icon: '⚖️', color: '--c-mech',
      note: '2025 卷计算第 19 题的实际形态。先求固体压强，再求液体压强，最后求浮力。',
      topics: ['syn-pressure-buoyancy'],
      steps: ['分清哪个面积：容器对桌面用底面积', '分清哪个深度：液体用 ρgh，深度从液面量', '分清哪个体积：浮力用 V排，不是 V物'],
    },
    {
      id: 'elec', name: '电学：滑变 + 图像', icon: '⚡', color: '--c-elec',
      note: '2025 卷计算第 20 题的实际形态。图像上找点、串联分压、电源电压范围。',
      topics: ['syn-electric'],
      steps: ['先从 I-U 图像上读出某个电压对应的电流', '串联电流处处相等，据此分配电压', '求范围时用滑变的最大值和最小值各算一次'],
    },
    {
      id: 'heat', name: '电热综合', icon: '🔥', color: '--c-heat',
      note: 'W=Q，结合 cmΔt 求效率或时间。多档位电路按功率高低判高低温档。',
      topics: ['syn-heat-electric'],
      steps: ['电能 W=Pt，热量 Q=cmΔt', '效率 η = Q吸/W（有用的除以总的）', '多档位看电阻：电阻小的是高温档'],
    },
    {
      id: 'force', name: '力与功的综合', icon: '🔧', color: '--c-wave',
      note: '斜面、滑轮组 + 浮力。先受力分析，再算功，最后算效率。',
      topics: ['syn-force-work'],
      steps: ['斜面：W总=Fs（斜面长），W有=Gh（高度）', '滑轮组：s=nh，绳端走 n 倍距离', '效率 η=W有/W总，永远小于 1'],
    },
  ];

  /* 每个模型对应的真·四段式多问计算题 */
  for (const m of MODELS) {
    m.qs = QUESTIONS.filter((q) => q.form === 'calc' && q.model === m.id);
    if (!m.qs.length) m.qs = QUESTIONS.filter((q) => m.topics.includes(q.topic));
  }
  const allCalcQ = QUESTIONS.filter((q) => q.cap === 'c');

  const modelCards = MODELS.map((m, i) => `
    <div class="model-card${i === 0 ? ' on' : ''}" data-model="${m.id}">
      <b><span style="color:var(${m.color})">${m.icon}</span> ${esc(m.name)}</b>
      <p>${esc(m.note)}</p>
      <span class="mc-n">${m.qs.length} 题 →</span>
    </div>`).join('');

  const panels = MODELS.map((m, i) => `
    <div class="tab-panel${i === 0 ? ' on' : ''}" data-model-panel="${m.id}">
      <div class="cond-box" style="margin-top:0;margin-bottom:16px">
        <div class="cond-title" style="color:var(${m.color})">这个模型的解题顺序</div>
        <ul>${m.steps.map((s) => `<li>${esc(s)}</li>`).join('')}</ul>
      </div>
      ${m.qs.map((q) => renderQuestion(q)).join('')}
    </div>`).join('');

  const allIds = [...new Set(MODELS.flatMap((m) => m.qs.map((q) => q.id)))];
  const allQs = QUESTIONS.filter((q) => allIds.includes(q.id));

  const body = `
<div class="page-head" style="padding-bottom:14px">
  <div class="crumb"><a href="index.html">首页</a> / 计算</div>
  <h1>计算题：按四段写</h1>
  <p class="lede">河北物理计算题只有 <b>2 道、8 分</b>，但每道按步给分。
  丢分往往不是算错，是公式没写、单位没换、答非所问。</p>
</div>

<div class="seg4" style="margin-top:0;margin-bottom:24px">
  <div><b>① 公式</b><span>写原始公式，如 p=F/S。不要直接写数字。</span></div>
  <div><b>② 代入</b><span>数值连单位代入，单位已统一。</span></div>
  <div><b>③ 结果</b><span>算出数值，注意有效数字。</span></div>
  <div><b>④ 答</b><span>单位正确，回答题目问的那个量。</span></div>
</div>

<section class="section" style="margin-top:0">
  <div class="section-head"><div>
    <span class="kicker">选一个模型</span>
    <h2>河北卷计算题就这四类</h2>
    <span class="sub">点一个模型，下面只显示这个模型的解题顺序和题目</span>
  </div></div>
  <div id="calcTabs">
    <div class="model-grid">${modelCards}</div>
    ${panels}
  </div>
</section>

<div class="note">
  <b>最常见的三个丢分：</b>
  ① 直接写「p=20/0.01=2000 Pa」——跳过了公式，丢公式分；
  ② 面积用 cm² 没换成 m²，结果差 10000 倍；
  ③ 题目问「质量」，你算了「重力」还写得挺对。
</div>
`;
  const modelScript = `
(function(){
  var ALL = ${JSON.stringify(allQs)};
  var BY = {}; ALL.forEach(function(q){ BY[q.id]=q; });
  window.__QS = BY;
  ALL.forEach(function(q){ initQ(q.id); });

  // 模型卡切换
  var cards = document.querySelectorAll('.model-card');
  var panels = document.querySelectorAll('[data-model-panel]');
  cards.forEach(function(c){
    c.addEventListener('click', function(){
      var id = c.dataset.model;
      cards.forEach(function(x){ x.classList.remove('on'); });
      c.classList.add('on');
      panels.forEach(function(p){
        p.classList.toggle('on', p.dataset.modelPanel === id);
      });
    });
  });
})();
`;
  return page({
    title: '计算专题', desc: '河北物理计算题四段式（公式/代入/结果/答）与四类常考模型。',
    active: 'calc', body, base: '', script: questionScriptBody(allQs) + modelScript,
    clientScript: CLIENT_TABS,
  });
}

/* ==========================================================
   9. 作图自查页（光学 / 力学 / 电学 8 类河北必考作图）
   ========================================================== */
function buildDraw() {
  const cats = ['全部', '光学', '力学', '电学'];
  const tabsHtml = cats.map((cat, idx) => {
    const cnt = cat === '全部' ? DRAWINGS.length : DRAWINGS.filter((d) => d.cat === cat).length;
    return `<button class="chip${idx === 0 ? ' on' : ''}" data-cat="${cat}">${cat}（${cnt}）</button>`;
  }).join('');

  const body = `
<div class="page-head">
  <div class="crumb"><a href="index.html">首页</a> / 作图自查</div>
  <h1>物理作图自查</h1>
  <p class="lede">中考作图题不能靠机判代替动笔：先在草稿纸上画完，再展开标准图逐条勾选阅卷评分点。自查结果写入本机记录，直接点亮学情诊断里的<b>「作图」</b>能力轴。</p>
  <div class="stat-strip" style="margin-top:14px">
    <span class="stat-pill"><i style="background:var(--accent)"></i>共 <b>${DRAWINGS.length}</b> 类必考作图</span>
    <span class="stat-pill"><i style="background:var(--ok)"></i>已通过 <b id="drPass">0</b> / ${DRAWINGS.length}</span>
  </div>
</div>

<div id="drawTabs" style="margin-top:8px">
  <div class="chips" style="margin-bottom:14px">${tabsHtml}</div>
  <div id="drawList">
    ${DRAWINGS.map((d) => `<div data-drcat="${esc(d.cat)}">${renderDrawingCard(d, '')}</div>`).join('')}
  </div>
</div>
`;
  const pageScript = `
(function(){
  var IDS = ${JSON.stringify(DRAWINGS.map((d) => d.id))};
  function updateCount(){
    if(!window.PHY) return;
    var pass = 0;
    IDS.forEach(function(id){
      var s = PHY.statOf(id);
      if(s.seen && !PHY.isWrong(id) && s.ok > 0) pass++;
    });
    var el = document.getElementById('drPass');
    if(el) el.textContent = pass;
  }
  window.__onDrawUpdate = updateCount;
  updateCount();
  var btns = document.querySelectorAll('#drawTabs .chip');
  var rows = document.querySelectorAll('#drawList [data-drcat]');
  btns.forEach(function(btn){
    btn.addEventListener('click', function(){
      var cat = btn.dataset.cat;
      btns.forEach(function(b){ b.classList.remove('on'); });
      btn.classList.add('on');
      rows.forEach(function(r){
        r.style.display = (cat === '全部' || r.dataset.drcat === cat) ? 'block' : 'none';
      });
    });
  });
})();
`;
  return page({
    title: '作图自查', desc: '河北中考光学、力学、电学 8 类必考作图标准图与阅卷评分点自查卡。',
    active: 'draw', body, base: '', script: drawingCardScript(DRAWINGS) + pageScript,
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
  write('draw.html', buildDraw());

  for (const t of TOPICS) write(`topic/${t.id}.html`, buildTopicPage(t));

  console.log(`✓ 构建完成：${written} 个文件`);
  console.log(`  知识点 ${TOPICS.length} · 实验 ${EXPERIMENTS.length} · 题目 ${QUESTIONS.length}`);
  const byForm = {};
  for (const q of QUESTIONS) byForm[q.form] = (byForm[q.form] || 0) + 1;
  console.log(`  题型：选择 ${byForm.sel || 0} / 填空 ${byForm.fill || 0}`);
}

main();
