#!/usr/bin/env node
/* ==========================================================
   校验器：所有派生数字与结构必须自洽，否则 exit 1
   用法：node verify.mjs
   ========================================================== */
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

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
import { NAV } from './work/shell.mjs';
import { renderDiagram } from './work/diagrams.mjs';

const QUESTIONS = [...QUESTIONS1, ...QUESTIONS2, ...QUESTIONS_VISUAL, ...QUESTIONS_EXP, ...QUESTIONS_CALC, ...QUESTIONS_HARD];

const __dir = dirname(fileURLToPath(import.meta.url));
let fail = 0, pass = 0;
const ok = (cond, label, detail = '') => {
  if (cond) { pass++; console.log('  ✓ ' + label + (detail ? '  (' + detail + ')' : '')); }
  else { fail++; console.log('  ✗ ' + label + (detail ? '  → ' + detail : '')); }
};

const readHtml = (rel) => readFileSync(join(__dir, rel), 'utf8');

/* ==================== 一、考点表完整性 ==================== */
console.log('\n【一】考点表');
ok(TOPICS.length >= 50, `知识点数量 ≥ 50`, `${TOPICS.length} 个`);
const ids = TOPICS.map((t) => t.id);
ok(new Set(ids).size === ids.length, '考点 id 唯一');
ok(TOPICS.every((t) => t.name && t.theme && t.sub && t.note), '每个考点都有名称/主题/二级主题/说明');
ok(TOPICS.every((t) => t.caps.length > 0), '每个考点至少标一项能力点');
ok(TOPICS.every((t) => t.forms.length > 0), '每个考点至少标一种卷面形式');
const badCap = TOPICS.filter((t) => t.caps.some((c) => !CAP_NAME[c]));
ok(badCap.length === 0, '能力点代码全部合法', badCap.map((t) => t.id).join(','));
const badForm = TOPICS.filter((t) => t.forms.some((f) => !FORM_NAME[f]));
ok(badForm.length === 0, '卷面形式代码全部合法', badForm.map((t) => t.id).join(','));
const books = new Set(TOPICS.map((t) => t.book));
ok([...books].every((b) => ['8a', '8b', '9'].includes(b)), '教材册次取值合法', [...books].join(','));
const themes = new Set(TOPICS.map((t) => t.theme));
ok(themes.size === 4, '一级主题 4 个', [...themes].join(' / '));

/* ==================== 二、实验与考点挂靠 ==================== */
console.log('\n【二】实验挂靠');
ok(EXPERIMENTS.length === 21, '必做实验 21 个（课标 2022：测量 9 + 探究 12）', `${EXPERIMENTS.length} 个`);
const mCnt = EXPERIMENTS.filter((e) => e.kind === 'measure').length;
const iCnt = EXPERIMENTS.filter((e) => e.kind === 'inquiry').length;
ok(mCnt === 9, '测量类 9 个', `${mCnt} 个`);
ok(iCnt === 12, '探究类 12 个', `${iCnt} 个`);
const expIds = new Set(EXPERIMENTS.map((e) => e.id));
const badExpRef = [];
for (const t of TOPICS) for (const e of t.exps) if (!expIds.has(e)) badExpRef.push(`${t.id}→${e}`);
ok(badExpRef.length === 0, '考点引用的实验都存在', badExpRef.join(','));
const usedExp = new Set();
for (const t of TOPICS) for (const e of t.exps) usedExp.add(e);
const orphanExp = EXPERIMENTS.filter((e) => !usedExp.has(e.id));
ok(orphanExp.length === 0, '没有未挂靠考点的实验', orphanExp.map((e) => e.id).join(','));
const expTopicOk = EXPERIMENTS.filter((e) => !ids.includes(e.topic));
ok(expTopicOk.length === 0, '每个实验的 topic 字段指向真实考点', expTopicOk.map((e) => e.id).join(','));

/* ==================== 三、题库 ==================== */
console.log('\n【三】题库');
ok(QUESTIONS.length >= 150, `题目数 ≥ 150`, `${QUESTIONS.length} 道`);
const qids = QUESTIONS.map((q) => q.id);
ok(new Set(qids).size === qids.length, '题目 id 唯一', `${qids.length} 个`);
const badTopic = QUESTIONS.filter((q) => !ids.includes(q.topic));
ok(badTopic.length === 0, '每题的考点引用有效', badTopic.map((q) => q.id).join(','));
const covered = new Set(QUESTIONS.map((q) => q.topic));
const uncovered = ids.filter((id) => !covered.has(id));
ok(uncovered.length === 0, '每个考点都有题', uncovered.length ? '缺：' + uncovered.join(',') : `${covered.size}/${ids.length}`);
const badQCap = QUESTIONS.filter((q) => !CAP_NAME[q.cap]);
ok(badQCap.length === 0, '每题能力点合法', badQCap.map((q) => q.id).join(','));
const badQForm = QUESTIONS.filter((q) => !FORM_NAME[q.form]);
ok(badQForm.length === 0, '每题题型合法', badQForm.map((q) => q.id).join(','));
const noWhy = QUESTIONS.filter((q) => !q.why || !q.why.trim());
ok(noWhy.length === 0, '每题都有解析 why', noWhy.map((q) => q.id).join(','));

/* 题干去重：曾出现 sp-01 与 ub-01 是同一道鱼缸压强题，同一页出现两次 */
const stemKey = (s) => String(s).replace(/[\s，。、；：（）()_＿-]/g, '');
const stemSeen = new Map();
const dupStem = [];
for (const q of QUESTIONS) {
  const k = stemKey(q.stem);
  if (stemSeen.has(k)) dupStem.push(`${stemSeen.get(k)}≈${q.id}`);
  else stemSeen.set(k, q.id);
}
ok(dupStem.length === 0, '没有重复题干', dupStem.join(','));

/* 题必须能独立成卷：练题页是随机打散的、计算页按模型筛，题目会被单独抽出来。
   所以题干不能出现「上题中」「如图」这类依赖上下文/图片的表述——
   站内一张图都没有，依赖图的题学生没法做。 */
const contextDep = QUESTIONS.filter((q) =>
  /上题|上一题|同上|此题中/.test(q.stem)
  || (!q.diagram && /如图|图中|下图|上图|下表|表中/.test(q.stem))
);
ok(contextDep.length === 0, '题干不依赖上一题，无配图题不依赖图片（可独立作答）',
  contextDep.map((q) => q.id).join(','));
const badDiag = QUESTIONS.filter((q) => q.diagram).filter((q) => {
  const s = renderDiagram(q.diagram);
  return !s.includes('<svg') || s.includes('NaN') || s.includes('undefined');
});
ok(badDiag.length === 0, '所有配图题 SVG 渲染合法无 NaN/undefined', badDiag.map((q) => q.id).join(','));

/* 选择题专项 */
const sel = QUESTIONS.filter((q) => q.form === 'sel');
ok(sel.every((q) => Array.isArray(q.opts) && q.opts.length === 4), '选择题都是 4 个选项',
  `异常：${sel.filter((q) => !q.opts || q.opts.length !== 4).map((q) => q.id).join(',')}`);
const badAns = sel.filter((q) => !(Number.isInteger(q.ans) && q.ans >= 0 && q.ans < q.opts.length));
ok(badAns.length === 0, '选择题答案索引合法', badAns.map((q) => q.id).join(','));
const trapToAns = [];
for (const q of sel) {
  if (!q.traps) continue;
  for (const k of Object.keys(q.traps)) {
    if (+k === q.ans) trapToAns.push(q.id);
    if (+k < 0 || +k >= q.opts.length) trapToAns.push(q.id + '(越界)');
  }
}
ok(trapToAns.length === 0, '干扰项分析不指向正确答案', trapToAns.join(','));
const noTrap = sel.filter((q) => !q.traps || Object.keys(q.traps).length === 0);
ok(noTrap.length === 0, '选择题都配了干扰项分析', noTrap.map((q) => q.id).join(','));

/* 填空题专项 */
const fill = QUESTIONS.filter((q) => q.form === 'fill');
ok(fill.every((q) => Array.isArray(q.ans) && q.ans.length > 0), '填空题都有答案',
  fill.filter((q) => !Array.isArray(q.ans) || !q.ans.length).map((q) => q.id).join(','));
const blankMismatch = fill.filter((q) => (q.stem.match(/_{2,}/g) || []).length !== q.ans.length);
ok(blankMismatch.length === 0, '填空题题干空数与答案数组长度一致', blankMismatch.map((q) => q.id).join(','));

/* 源码静态检查：traps 对象不得有重复键 */
const dupTrapKeys = [];
for (const rel of ['src/questions.mjs', 'src/questions2.mjs', 'src/questions-visual.mjs', 'src/questions-hard.mjs']) {
  const raw = readFileSync(join(__dir, rel), 'utf8');
  for (const m of raw.matchAll(/id:\s*'([^']+)'[\s\S]*?traps:\s*\{([\s\S]*?)\}\s*\}/g)) {
    const qid = m[1], body = m[2];
    const seenKeys = new Set();
    for (const km of body.matchAll(/(?:^|[{,]\s*)(?:'([^']+)'|"([^"]+)"|(\d+))\s*:/g)) {
      const k = km[1] ?? km[2] ?? km[3];
      if (seenKeys.has(k)) dupTrapKeys.push(`${qid}:${k}`);
      seenKeys.add(k);
    }
  }
}
ok(dupTrapKeys.length === 0, 'traps 无重复键', dupTrapKeys.join(','));

/* 判题引擎自测：多空匹配、科学计数法普通键盘写法、同义词 */
const appSandbox = { window: {}, localStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} } };
vm.runInNewContext(readFileSync(join(__dir, 'assets/app.js'), 'utf8'), appSandbox);
const PHY = appSandbox.window.PHY;
ok(PHY.judgeFill({ ans: ['2500', '800'] }, ['2500', '800']) === true, '多空填空全对判对');
ok(PHY.judgeFill({ ans: ['2500', '800'] }, ['2500', '']) === false, '多空填空漏空判错');
ok(PHY.judgeFill({ ans: ['2500', '800'] }, ['2500', '8000']) === false, '多空填空错一空判错');
ok(PHY.matchBlank('4.2×10⁵', '4.2*10^5') && PHY.matchBlank('4.2×10⁵', '4.2e5') && PHY.matchBlank('4.2×10⁵', '420000'),
  '科学计数法支持 *10^ / e / 展开数值');
ok(!PHY.matchBlank('4.2×10⁵', '42000'), '科学计数法错误数量级判错');
ok(PHY.matchBlank('2×10⁻⁴', '2*10^-4') && PHY.matchBlank('2×10⁻⁴', '0.0002') && !PHY.matchBlank('2×10⁻⁴', '0.002'),
  '负指数科学计数法判分正确');
ok(PHY.judgeFill({ ans: [['安培', '右手螺旋'], 'N'] }, ['右手螺旋', 'n']) === true, '同义词与大小写归一化生效');
ok(PHY.judgeFill({ ans: ['做功', '热传递'], unordered: true }, ['热传递', '做功']) === true
  && PHY.judgeFill({ ans: ['做功', '热传递'], unordered: true }, ['做功', '做功']) === false,
  '无顺序要求的多空题支持换序且拒绝重复填写');
ok(!PHY.matchBlank('0.2', '0.2%') && PHY.matchBlank(['80', '80%'], '80%') && PHY.matchBlank(['80', '80%'], '80.0%'),
  '非百分比题拒绝带百分号，百分比空显式支持百分号及等值小数');
const se01 = QUESTIONS.find((q) => q.id === 'se-01');
ok(PHY.findFillTrap(se01, ['6', '2'], [false, true]) === ''
  && PHY.findFillTrap(se01, ['0.2', '6'], [true, false]).includes('全部电压'),
  '多空题按空位匹配错因，避免跨空误提示');
const ex01 = QUESTIONS.find((q) => q.id === 'ex-01');
ok(PHY.judgeFill(ex01, ['62.4', '2.6', '偏大', 'm1-(m3-m2)'])
  && PHY.judgeFill(ex01, ['62.4', '2.6', '偏大', 'm₁ - (m₃ - m₂)']),
  'ex-01 支持等价代数写法 m1-(m3-m2) 及下标/空格归一化');

/* 阶段三：完整连问实验探究（exp）与四段式多问计算（calc）专项校验 */
const expQs = QUESTIONS.filter((q) => q.form === 'exp');
ok(expQs.length >= 12, '完整连问实验探究大题 ≥ 12 篇', `${expQs.length} 篇`);
const badExp = expQs.filter((q) => {
  if (!Array.isArray(q.parts) || q.parts.length < 3 || q.parts.length > 4) return true;
  const blanks = q.parts.reduce((s, p) => s + Math.max(1, (p.prompt.match(/_{3,}/g) || []).length), 0);
  return blanks !== (q.ans || []).length;
});
ok(badExp.length === 0, '实验探究大题均为 3–4 连问且小问空数与答案长度一致', badExp.map((q) => q.id).join(','));

const calcQs = QUESTIONS.filter((q) => q.form === 'calc');
ok(calcQs.length >= 16, '四段式多问压轴计算题 ≥ 16 题', `${calcQs.length} 题`);
const badCalc = calcQs.filter((q) => {
  if (!['mech', 'elec', 'heat', 'force'].includes(q.model)) return true;
  if (!Array.isArray(q.formulaOpts) || q.formulaOpts.length < 3) return true;
  if (!(Number.isInteger(q.formulaAns) && q.formulaAns >= 0 && q.formulaAns < q.formulaOpts.length)) return true;
  if (!q.unitCheck || !q.steps4 || !q.steps4.formula || !q.steps4.sub || !q.steps4.result || !q.steps4.answer) return true;
  if (!Array.isArray(q.parts) || q.parts.length < 3) return true;
  const blanks = q.parts.reduce((s, p) => s + Math.max(1, (p.prompt.match(/_{3,}/g) || []).length), 0);
  return blanks !== (q.ans || []).length;
});
ok(badCalc.length === 0, '压轴计算题均含四段式字段、原始公式选项与 3 连问', badCalc.map((q) => q.id).join(','));
ok(QUESTIONS_HARD.length >= 30, '高难拉分单选与高频漏点题 ≥ 30 题', `${QUESTIONS_HARD.length} 题`);

/* 作图自查卡完整性与 SVG 合法性 */
ok(DRAWINGS.length >= 8, `作图自查卡数量充足`, `${DRAWINGS.length} 张`);
const badDrawTopic = DRAWINGS.filter((d) => !ids.includes(d.topic));
ok(badDrawTopic.length === 0, '每张作图自查卡归属知识点存在', badDrawTopic.map((d) => d.id).join(','));
const badDrawSvg = DRAWINGS.filter((d) => {
  const s = renderDiagram(d.diagram);
  return !s.includes('<svg') || s.includes('NaN') || s.includes('undefined') || !Array.isArray(d.checks) || d.checks.length < 3;
});
ok(badDrawSvg.length === 0, '所有作图自查卡 SVG 合法且评分点 ≥ 3 条', badDrawSvg.map((d) => d.id).join(','));

/* ==================== 四、页面与死链 ==================== */
console.log('\n【四】页面与死链');
const pages = ['index.html', 'map.html', 'drill.html', 'wrong.html', 'stats.html', 'experiment.html', 'calc.html', 'draw.html'];
for (const p of pages) ok(existsSync(join(__dir, p)), `${p} 存在`);
for (const t of TOPICS) ok(existsSync(join(__dir, 'topic', t.id + '.html')), `topic/${t.id}.html 存在`);

/* 遍历所有 html 里的 href，检查本地链接 */
const allHtml = [];
function walk(d, pre = '') {
  for (const f of readdirSync(join(__dir, d))) {
    const rel = pre ? pre + '/' + f : f;
    if (f.endsWith('.html')) allHtml.push(rel);
  }
}
walk('.');
const dead = [];
for (const h of allHtml) {
  const src = readHtml(h);
  const dir = h.includes('/') ? h.slice(0, h.lastIndexOf('/')) : '';
  const re = /href="([^"#:]+\.html)(#[^"]*)?"/g;
  let m;
  while ((m = re.exec(src))) {
    const target = m[1];
    if (target.startsWith('http')) continue;
    // 跳过 JS 模板字符串拼出来的动态链接（含引号或加号）
    if (target.includes("'") || target.includes('+')) continue;
    const p = target.startsWith('/') ? target.slice(1) : (dir ? dir + '/' + target : target);
    const norm = p.replace(/\/\.\//g, '/');
    if (!existsSync(join(__dir, norm))) dead.push(`${h} → ${target}`);
  }
}
ok(dead.length === 0, '无死链', dead.slice(0, 8).join(' | '));

/* ==================== 五、导航一致性 ==================== */
console.log('\n【五】导航一致性');
const navLabels = NAV.map((n) => n.label);
for (const p of pages) {
  const src = readHtml(p);
  const navHtml = /<nav class="hdr-nav">([\s\S]*?)<\/nav>/.exec(src);
  if (!navHtml) { ok(false, `${p} 有导航`); continue; }
  const labels = [...navHtml[1].matchAll(/>([^<]+)<\/a>/g)].map((m) => m[1].trim());
  ok(JSON.stringify(labels) === JSON.stringify(navLabels), `${p} 导航项与 NAV 一致`,
    labels.join('/'));
}

/* ==================== 六、派生数字（页面必须与数据一致） ==================== */
console.log('\n【六】派生数字');
const home = readHtml('index.html');
ok(home.includes(`${TOPIC_STATS.total}`), '首页出现知识点总数', `期望 ${TOPIC_STATS.total}`);
ok(home.includes(`${EXPERIMENTS.length}`), '首页出现实验总数', `期望 ${EXPERIMENTS.length}`);
ok(home.includes(`${QUESTIONS.length}`), '首页出现题目总数', `期望 ${QUESTIONS.length}`);

const map = readHtml('map.html');
const mapCards = (map.match(/class="topic-card"/g) || []).length;
ok(mapCards === TOPIC_STATS.total, '知识地图的考点卡数 = 考点总数', `${mapCards} vs ${TOPIC_STATS.total}`);

const expPage = readHtml('experiment.html');
const expItems = (expPage.match(/class="exp-item"/g) || []).length;
ok(expItems === EXPERIMENTS.length, '实验页条目数 = 实验总数', `${expItems} vs ${EXPERIMENTS.length}`);

/* 卷面分值合计必须 = 60 */
const PAPER_SCORE = FORM_SCORE.sel + FORM_SCORE.fill + FORM_SCORE.exp + FORM_SCORE.calc;
ok(PAPER_SCORE === 60, '按题型的卷面分值合计 = 60', `${PAPER_SCORE}`);
ok(FORM_SCORE.sel === 20 && FORM_SCORE.fill === 20 && FORM_SCORE.exp === 12 && FORM_SCORE.calc === 8,
  '卷面分值与 2025/2026 卷实证一致（20/20/12/8）',
  `${FORM_SCORE.sel}/${FORM_SCORE.fill}/${FORM_SCORE.exp}/${FORM_SCORE.calc}`);

/* ==================== 七、禁用表述（不存在的文件不能说） ==================== */
console.log('\n【七】禁用表述');
const FORBIDDEN = ['考试说明', '考试大纲', '必考族', '逐年拆解'];
for (const h of allHtml) {
  const src = readHtml(h);
  // 只允许出现在明确的否定语境里（「已取消…考试说明」）
  for (const w of FORBIDDEN) {
    if (!src.includes(w)) continue;
    const idx = src.indexOf(w);
    const ctx = src.slice(Math.max(0, idx - 40), idx + w.length + 10);
    const negated = /取消|不存在|没有|不做|不是官方/.test(ctx);
    if (!negated) { ok(false, `${h} 不能出现「${w}」`, ctx.replace(/\s+/g, ' ')); }
  }
}
ok(true, '禁用表述检查完成（允许出现在否定语境）');

/* ==================== 八、暗色与响应式结构 ==================== */
console.log('\n【八】主题与外壳');
const css = readFileSync(join(__dir, 'assets/style.css'), 'utf8');
ok(css.includes('[data-theme="dark"]'), 'CSS 有暗色变量块');
ok((css.match(/--track:/g) || []).length >= 2, '中性块走变量（--track 明暗各一份）');
for (const p of pages) {
  const src = readHtml(p);
  ok(src.includes('data-theme-toggle'), `${p} 有主题切换按钮`);
  ok(src.includes("localStorage.getItem('hbzk-phy-theme-v1')"), `${p} head 内有主题初始化`);
}
/* 硬编码浅色（暗色下会变亮块） */
const badHard = [];
for (const p of pages) {
  const src = readHtml(p);
  for (const c of ['#e2e8f0', '#cbd5e1', '#eef3f8', '#f6f8fc']) {
    if (src.includes(c)) badHard.push(`${p}:${c}`);
  }
}
ok(badHard.length === 0, '页面无残留浅色硬编码', badHard.slice(0, 5).join(','));

/* ==================== 九、讲解覆盖与题目注入 ==================== */
console.log('\n【九】讲解与题目注入');
const lessonIds = Object.keys(LESSONS);
const noLesson = ids.filter((id) => !lessonIds.includes(id));
ok(noLesson.length === 0, '每个考点都有「讲清楚」层', noLesson.join(','));
const orphanLesson = lessonIds.filter((id) => !ids.includes(id));
ok(orphanLesson.length === 0, '没有对不上考点的讲解', orphanLesson.join(','));
const noKey = ids.filter((id) => !LESSONS[id] || !LESSONS[id].keys || !LESSONS[id].keys.length);
ok(noKey.length === 0, '每个考点都有关键结论', noKey.join(','));
/* 物理特有：公式类考点必须有「适用条件」，否则学生会把公式当万能钥匙 */
const formulaTopics = ids.filter((id) => LESSONS[id] && LESSONS[id].formula && LESSONS[id].formula.length);
const noCond = formulaTopics.filter((id) => !LESSONS[id].cond || !LESSONS[id].cond.length);
ok(noCond.length === 0, '有公式的考点都写了适用条件', noCond.join(','));
console.log(`  （有公式的考点 ${formulaTopics.length} 个，有反例的 ${ids.filter((id) => LESSONS[id] && LESSONS[id].traps && LESSONS[id].traps.length).length} 个）`);

for (const t of TOPICS) {
  const qs = QUESTIONS.filter((q) => q.topic === t.id);
  if (!qs.length) continue;
  const src = readHtml(`topic/${t.id}.html`);
  ok(src.includes('window.initQ'), `topic/${t.id}.html 注入了判题逻辑`);
  // 只数 DOM 里的题目容器，不能数注入脚本里的选择器字符串
  const injected = (src.match(/<div class="q" data-qid="/g) || []).length;
  ok(injected === qs.length, `topic/${t.id}.html 的题数 = 该考点题数`, `${injected} vs ${qs.length}`);
  const expectedInputs = qs.filter((q) => q.form !== 'sel').reduce((a, q) => a + q.ans.length, 0);
  const actualInputs = (src.match(/data-bi="/g) || []).length;
  ok(actualInputs === expectedInputs, `topic/${t.id}.html 填空/连问输入框数 = 总空数`, `${actualInputs} vs ${expectedInputs}`);
  ok(src.includes('核心公式') || src.includes('关键结论'), `topic/${t.id}.html 有讲解内容`);
}
const drillHtml = readHtml('drill.html');
ok(drillHtml.includes("sessionStorage.getItem('phy-redo')"), 'drill.html 支持错题本 phy-redo 重做闭环');

/* ==================== 十、页面脚本自洽（调用前必须已定义） ====================
   踩过：map.html 调 initTabs 但没注入 CLIENT_TABS，构建全绿、页面加载时抛 ReferenceError。
   这类 bug 只有浏览器能发现，所以这条断言按「函数名是否在同一文件被定义」兜底。 */
console.log('\n【十】页面脚本自洽');
const REQUIRED_FNS = ['initTabs', 'initAcc', 'drawRadar', 'drawHBars', 'drawDonut', 'initQ'];
for (const p of pages) {
  const src = readHtml(p);
  const scripts = [...src.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]).join('\n');
  const missing = [];
  for (const fn of REQUIRED_FNS) {
    // 只统计「调用」形态 fn( 或 fn ('，排除定义 function fn 和 window.fn =
    const calls = new RegExp(`(?<!function\\s)(?<!window\\.)${fn}\\s*[(]`, 'g');
    const callCount = (scripts.match(calls) || []).length;
    if (!callCount) continue;
    const defPattern = new RegExp(`(function\\s+${fn}\\s*\\(|window\\.${fn}\\s*=)`);
    if (!defPattern.test(scripts)) missing.push(fn);
  }
  ok(missing.length === 0, `${p} 调用的 JS 函数都已定义`, missing.join(','));
}
/* 章节导航里的 tab 组件：页面有 .tabs 结构就必须有 initTabs 定义 */
for (const p of pages) {
  const src = readHtml(p);
  if (!src.includes('class="tabs"')) continue;
  const scripts = [...src.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]).join('\n');
  ok(/function\s+initTabs\s*\(/.test(scripts), `${p} 有 tabs 结构就必须定义 initTabs`);
}
/* ==================== 十一、设计系统一致性 ====================
   与英语站共用同一套 token 与节奏。改回小间距/去 mono 标签会让全站观感降级，
   这类退化构建器不会报错，只能在这里守。 */
console.log('\n【十一】设计系统');
ok(/\.section\{margin:64px 0\}/.test(css), '区块间距走 margin:64px（与英语站同档）');
ok(!/\.section\{padding:30px 0\}/.test(css), '区块间距没有退回 padding:30px');
ok(/\.kicker\{[^}]*font-family:var\(--mono\)/.test(css), 'kicker 用 mono 字体（编辑感来源）');
ok(/--display:/.test(css), '标题有独立 --display 字体族');
ok(/\.section-head h2\{font-size:clamp\(1\.38rem,2\.6vw,1\.72rem\)/.test(css), 'h2 字号与英语站同档');
ok(/\.foot\{[^}]*background:transparent/.test(css), '页脚无灰底带（不抢区块权重）');
ok(/\.cockpit\{[^}]*border-radius:var\(--r-lg\)/.test(css), '首屏 cockpit 用大圆角卡');
ok(/\.cockpit::before\{[^}]*height:4px/.test(css), 'cockpit 有 4px 渐变顶条');
ok(/\.stats\{display:grid;grid-template-columns:repeat\(4,1fr\)/.test(css), '数据背书带是 4 列白卡网格');
/* 说明文字不得限宽：全站 lede 只有 50–85 字，1092px 容器内一行放得下。
   卡 760px 会右侧空出 330px——参考站踩过同一个坑（见其 CSS 注释）。 */
ok(!/\.page-head \.lede\{[^}]*max-width/.test(css), 'page-head 说明文字不限宽（避免右侧留白）');
ok(!/\.tp-note\{[^}]*max-width/.test(css), '知识点页说明文字不限宽');
const homeSrc = readHtml('index.html');
ok(homeSrc.includes('class="hero-badge"'), '首屏有来源徽标');
ok(homeSrc.includes('class="hero-trust"'), '首屏信任行存在');
ok(homeSrc.includes('class="cockpit"'), '首屏右栏用 cockpit');
ok(homeSrc.includes('class="cockpit-metrics"'), 'cockpit 有今日进度块');
ok(homeSrc.includes('class="mission-list"'), 'cockpit 有三步任务列表');
ok(homeSrc.includes('class="stats"'), '首屏下方有数据背书带');
ok(!/class="ico">[\u{1F300}-\u{1FAFF}]/u.test(homeSrc), '入口卡不用 emoji');
ok(homeSrc.includes('class="paper-table"'), '卷面结构区有题型/丢分点/去向表');
/* cockpit 的数字必须来自 localStorage，不能是写死的静态数：
   页面上 0 是初值，脚本必须真的去读 PHY.todayStats / PHY.wrongCount */
ok(homeSrc.includes('PHY.todayStats'), '首页 cockpit 读取真实今日数据');
ok(homeSrc.includes('PHY.wrongCount'), '首页 cockpit 读取真实错题数');
ok(/tRate[\s\S]{0,400}Math\.round\(t\.rate\*100\)/.test(homeSrc), '正确率由数据算出而非写死');

console.log('\n' + '─'.repeat(50));
console.log(`通过 ${pass} · 失败 ${fail}`);
if (fail) { console.log('\n有失败项，构建不可发布。'); process.exit(1); }
console.log('全部通过。');
