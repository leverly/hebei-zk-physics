/* ==========================================================
   站点外壳：设计变量 / 顶栏 / 导航 / 主题 —— 全站唯一来源
   任何页面都用这里的 TOKENS + HEAD_CSS + headerHtml
   ========================================================== */

export const SITE = {
  name: '河北中考领航',
  subject: '物理',
  full: '河北中考领航 · 物理',
  tagline: '初三物理总复习 · 知识点 × 能力点',
  exam: '河北省初中学业水平考试（物理）',
};

export const NAV = [
  { href: 'index.html', label: '首页', key: 'home' },
  { href: 'map.html', label: '知识地图', key: 'map' },
  { href: 'drill.html', label: '练题', key: 'drill' },
  { href: 'experiment.html', label: '实验', key: 'experiment' },
  { href: 'calc.html', label: '计算', key: 'calc' },
  { href: 'draw.html', label: '作图', key: 'draw' },
  { href: 'wrong.html', label: '错题本', key: 'wrong' },
  { href: 'stats.html', label: '学情诊断', key: 'stats' },
];

export const THEME_KEY = 'hbzk-phy-theme-v1';

export const TOKENS = `
:root{
  --r:16px; --r-sm:10px; --r-lg:22px; --r-pill:999px;
  --max:1140px;
  --ease:cubic-bezier(.22,.61,.36,1);
  --sans:-apple-system,BlinkMacSystemFont,"SF Pro Text","PingFang SC","Hiragino Sans GB","Microsoft YaHei",system-ui,sans-serif;
  --display:-apple-system,BlinkMacSystemFont,"SF Pro Display","PingFang SC","Hiragino Sans GB","Microsoft YaHei",system-ui,sans-serif;
  --mono:ui-monospace,"SF Mono",Menlo,Consolas,monospace;

  --bg:#f6f8fc; --bg-2:#fff; --bg-3:#edf2f9;
  --surface:#fff; --surface-2:#f8fafd;
  --border:rgba(15,23,42,.085); --border-2:rgba(15,23,42,.16);
  --text:#0f172a; --text-2:#475569; --text-3:#64748b;

  --accent:#2563eb; --accent-h:#1d4ed8;
  --accent-soft:rgba(37,99,235,.08); --accent-soft-2:rgba(37,99,235,.14);
  --accent-grad:linear-gradient(135deg,#2563eb 0%,#4f46e5 100%);

  --purple:#7c3aed; --purple-soft:rgba(124,58,237,.09);
  --gold:#d97706; --gold-soft:rgba(245,158,11,.12);
  --gold-grad:linear-gradient(135deg,#f59e0b 0%,#d97706 100%);
  --ok:#059669; --ok-soft:rgba(16,185,129,.10);
  --rose:#e11d48; --rose-soft:rgba(225,29,72,.085);
  /* 物理专属：力学/电学/热学/声光 四条分支各一个色，用于知识地图 */
  --c-mech:#2563eb;  --c-mech-soft:rgba(37,99,235,.10);
  --c-elec:#7c3aed;  --c-elec-soft:rgba(124,58,237,.10);
  --c-heat:#dc2626;  --c-heat-soft:rgba(220,38,38,.10);
  --c-wave:#0891b2;  --c-wave-soft:rgba(8,145,178,.10);

  --shadow-1:0 1px 2px rgba(15,23,42,.04),0 1px 3px rgba(15,23,42,.03);
  --shadow-2:0 4px 12px -2px rgba(15,23,42,.06),0 2px 4px -1px rgba(15,23,42,.04);
  --shadow-3:0 16px 36px -10px rgba(15,23,42,.11),0 4px 12px -2px rgba(15,23,42,.05);
  --shadow-accent:0 10px 26px -8px rgba(37,99,235,.36);
  --hero-glow:radial-gradient(ellipse 80% 55% at 50% -10%,rgba(37,99,235,.11),transparent 70%);

  --track:#e2e8f0; --mute:#cbd5e1;
  --seg-bg:#eef3f8; --seg-fg:#3a5a78;
  --head-bg:rgba(246,248,252,.86);

  color-scheme:light;
}

[data-theme="dark"]{
  --bg:#0b1120; --bg-2:#111827; --bg-3:#182234;
  --surface:#111a2c; --surface-2:#162136;
  --border:rgba(148,163,184,.12); --border-2:rgba(148,163,184,.22);
  --text:#f1f5f9; --text-2:#94a3b8; --text-3:#64748b;

  --accent:#60a5fa; --accent-h:#93c5fd;
  --accent-soft:rgba(96,165,250,.13); --accent-soft-2:rgba(96,165,250,.20);
  --accent-grad:linear-gradient(135deg,#3b82f6 0%,#6366f1 100%);

  --purple:#a78bfa; --purple-soft:rgba(167,139,250,.14);
  --gold:#fbbf24; --gold-soft:rgba(251,191,36,.14);
  --gold-grad:linear-gradient(135deg,#f59e0b 0%,#eab308 100%);
  --ok:#34d399; --ok-soft:rgba(52,211,153,.13);
  --rose:#fb7185; --rose-soft:rgba(251,113,133,.14);
  --c-mech:#60a5fa;  --c-mech-soft:rgba(96,165,250,.14);
  --c-elec:#a78bfa;  --c-elec-soft:rgba(167,139,250,.14);
  --c-heat:#f87171;  --c-heat-soft:rgba(248,113,113,.14);
  --c-wave:#22d3ee;  --c-wave-soft:rgba(34,211,238,.13);

  --shadow-1:0 1px 2px rgba(0,0,0,.35);
  --shadow-2:0 6px 16px -4px rgba(0,0,0,.45);
  --shadow-3:0 20px 40px -12px rgba(0,0,0,.60);
  --shadow-accent:0 10px 28px -8px rgba(59,130,246,.45);
  --hero-glow:radial-gradient(ellipse 80% 55% at 50% -10%,rgba(59,130,246,.18),transparent 70%);

  --track:rgba(148,163,184,.22); --mute:rgba(148,163,184,.32);
  --seg-bg:rgba(148,163,184,.14); --seg-fg:#94a3b8;
  --head-bg:rgba(11,17,32,.82);

  color-scheme:dark;
}
*{box-sizing:border-box;margin:0;padding:0}
html{-webkit-text-size-adjust:100%;scroll-behavior:smooth;background:var(--bg)}
body{
  font-family:var(--sans); background:var(--bg); color:var(--text);
  line-height:1.72; font-size:15px; overflow-x:hidden;
  -webkit-font-smoothing:antialiased;
  transition:background .25s var(--ease),color .25s var(--ease);
}
h1,h2,h3,h4{font-family:var(--display);font-weight:700;line-height:1.24;letter-spacing:-.02em}
a{color:inherit}
.wrap{max-width:var(--max);margin:0 auto;padding:0 24px}
img,svg{max-width:100%}
`;

export const HEAD_CSS = `
.hdr{position:sticky;top:0;z-index:60;background:var(--head-bg);
  backdrop-filter:saturate(180%) blur(14px);border-bottom:1px solid var(--border)}
.hdr-in{max-width:var(--max);margin:0 auto;padding:0 24px;height:64px;
  display:flex;align-items:center;gap:14px}
.logo{display:flex;align-items:center;gap:9px;text-decoration:none;
  font-weight:750;font-size:15px;letter-spacing:-.01em;white-space:nowrap}
.logo-mark{width:30px;height:30px;border-radius:9px;background:var(--accent-grad);
  display:grid;place-items:center;color:#fff;font-size:15px;font-weight:800;
  box-shadow:var(--shadow-accent);flex:none}
.logo-badge{font-size:.68rem;font-weight:700;color:var(--accent);
  background:var(--accent-soft);padding:2px 6px;border-radius:5px;margin-left:2px}
.hdr-nav{display:flex;gap:2px;margin-left:auto;overflow-x:auto;scrollbar-width:none}
.hdr-nav::-webkit-scrollbar{display:none}
.hdr-nav a{padding:7px 13px;border-radius:9px;color:var(--text-2);text-decoration:none;
  font-size:14px;font-weight:550;white-space:nowrap;transition:.16s var(--ease)}
.hdr-nav a:hover{background:var(--accent-soft);color:var(--accent)}
.hdr-nav a.on{background:var(--accent);color:#fff;font-weight:650;box-shadow:var(--shadow-accent)}
.theme-btn{flex:none;display:grid;place-items:center;width:32px;height:32px;
  margin-left:4px;border:1px solid var(--border);border-radius:50%;
  background:var(--surface);color:var(--text-2);font-size:15px;line-height:1;
  cursor:pointer;transition:.16s var(--ease)}
.theme-btn:hover{background:var(--accent-soft);border-color:var(--border-2);color:var(--accent)}
@media(max-width:1100px){.hdr-nav a{padding:6px 9px;font-size:13.2px}.hdr-in{gap:10px}}
@media(max-width:900px){.hdr-nav a{padding:5px 7px;font-size:12.6px}.logo{font-size:14px}}
@media(max-width:760px){
  .logo span:not(.logo-mark):not(.logo-badge){display:none}
  .hdr-nav a{padding:5px 8px;font-size:12.4px}
  .hdr-in{padding:0 14px;gap:6px}
}
`;

/* 通用组件样式：卡片、按钮、标签、表格、页头 */
export const COMMON_CSS = `
.page-head{padding:38px 0 20px}
.crumb{font-size:12.5px;color:var(--text-3);margin-bottom:10px}
.crumb a{color:var(--text-3);text-decoration:none}
.crumb a:hover{color:var(--accent)}
.page-head h1{font-size:clamp(1.6rem,3.4vw,2.15rem);font-weight:700;letter-spacing:-.025em;line-height:1.2}
/* 说明文字不再卡宽度：全站 lede 都只有 50–85 字，1092px 容器内一行就放得下，
   限死 760px 会在右侧留出 330px 空白。 */
.page-head .lede{margin-top:12px;font-size:15px;color:var(--text-2);line-height:1.8}
.kicker{display:inline-block;font-family:var(--mono);font-size:.72rem;font-weight:600;
  letter-spacing:.1em;text-transform:uppercase;color:var(--accent);margin-bottom:8px}
.section{margin:64px 0}
.section-head{display:flex;align-items:flex-end;justify-content:space-between;
  gap:16px;margin-bottom:24px;flex-wrap:wrap}
.section-head h2{font-size:clamp(1.38rem,2.6vw,1.72rem);font-weight:700}
.section-head .sub{display:block;margin-top:4px;font-size:.92rem;color:var(--text-2);line-height:1.6}

.card{background:var(--surface);border:1px solid var(--border);border-radius:var(--r);
  padding:22px;box-shadow:var(--shadow-1);transition:.18s var(--ease)}
.card:hover{box-shadow:var(--shadow-2);border-color:var(--border-2)}
.card h3{font-size:16.5px;font-weight:720;letter-spacing:-.01em;margin-bottom:7px}
.card p{font-size:13.5px;color:var(--text-2);line-height:1.72}

.btn{display:inline-flex;align-items:center;gap:6px;padding:8px 16px;border-radius:var(--r-sm);
  border:1px solid var(--border-2);background:var(--surface);color:var(--text);
  font-size:13.5px;font-weight:600;text-decoration:none;cursor:pointer;
  transition:.16s var(--ease);font-family:inherit}
.btn:hover{border-color:var(--accent);color:var(--accent);background:var(--accent-soft)}
.btn.primary{background:var(--accent-grad);color:#fff;border:none;box-shadow:var(--shadow-accent)}
.btn.primary:hover{filter:brightness(1.06);color:#fff}
.btn.sm{padding:5px 12px;font-size:12.5px}

.tag{display:inline-flex;align-items:center;gap:4px;padding:2px 8px;border-radius:var(--r-pill);
  font-size:11.5px;font-weight:650;background:var(--accent-soft);color:var(--accent);
  white-space:nowrap}
.tag.k{background:var(--accent-soft);color:var(--accent)}
.tag.e{background:var(--purple-soft);color:var(--purple)}
.tag.x{background:var(--ok-soft);color:var(--ok)}
.tag.c{background:var(--gold-soft);color:var(--gold)}
.tag.d{background:var(--rose-soft);color:var(--rose)}

.note{background:var(--bg-3);border-left:3px solid var(--accent);border-radius:0 var(--r-sm) var(--r-sm) 0;
  padding:12px 16px;font-size:13.2px;color:var(--text-2);line-height:1.75}
.note b{color:var(--text)}

.gtable{width:100%;border-collapse:collapse;font-size:13.5px}
.gtable th,.gtable td{padding:9px 12px;text-align:left;border-bottom:1px solid var(--border)}
.gtable th{font-size:12px;font-weight:700;color:var(--text-3);text-transform:uppercase;
  letter-spacing:.05em;background:var(--surface-2)}
.gtable tr:last-child td{border-bottom:none}
.gtable td.num{text-align:right;font-variant-numeric:tabular-nums}

.kv{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:12px}
.kv .k{background:var(--surface);border:1px solid var(--border);border-radius:var(--r-sm);
  padding:14px 16px;text-align:center}
.kv .k b{display:block;font-size:22px;font-weight:800;letter-spacing:-.02em;line-height:1.2}
.kv .k span{display:block;font-size:12px;color:var(--text-3);margin-top:3px}

.foot{border-top:1px solid var(--border);margin-top:60px;padding:30px 0 40px;
  background:transparent}
.foot-in{max-width:var(--max);margin:0 auto;padding:0 24px;
  font-size:12.5px;color:var(--text-3);line-height:1.9}
.foot a{color:var(--text-3);text-decoration:none}
.foot a:hover{color:var(--accent)}
`;

/* ---------- 主题初始化：必须内联在 head，避免暗色闪白 ---------- */
export const THEME_INIT = `<script>
(function(){try{
  var m=localStorage.getItem('${THEME_KEY}');
  var h=new Date().getHours();
  var t=(m==='light'||m==='dark')?m:((h>=19||h<6)?'dark':'light');
  document.documentElement.setAttribute('data-theme',t);
}catch(e){
  var h2=new Date().getHours();
  document.documentElement.setAttribute('data-theme',(h2>=19||h2<6)?'dark':'light');
}})();
</script>`;

export const THEME_SCRIPT = `<script>
(function(){
  var K='${THEME_KEY}';
  var btn=document.querySelector('[data-theme-toggle]');
  function paint(){
    var t=document.documentElement.getAttribute('data-theme');
    if(btn) btn.textContent = t==='dark' ? '☀' : '☾';
  }
  paint();
  if(btn) btn.addEventListener('click',function(){
    var t=document.documentElement.getAttribute('data-theme');
    var n=t==='dark'?'light':'dark';
    document.documentElement.setAttribute('data-theme',n);
    try{localStorage.setItem(K,n);}catch(e){}
    paint();
  });
})();
</script>`;

export function headerHtml(base, active) {
  return `<header class="hdr"><div class="hdr-in">
  <a class="logo" href="${base}index.html">
    <span class="logo-mark">物理</span>
    <span>${SITE.name}</span>
    <span class="logo-badge">${SITE.subject}</span>
  </a>
  <nav class="hdr-nav">
    ${NAV.map((n) => `<a href="${base}${n.href}"${n.key === active ? ' class="on"' : ''}>${n.label}</a>`).join('')}
  </nav>
  <button class="theme-btn" data-theme-toggle aria-label="切换主题">☾</button>
</div></header>`;
}

export function footerHtml(base) {
  return `<footer class="foot"><div class="foot-in">
  <div><b style="color:var(--text-2)">${SITE.full}</b> · ${SITE.tagline}</div>
  <div style="margin-top:6px">
    依据《义务教育物理课程标准（2022 年版）》与河北省初中学业水平考试试卷结构整理。
    考点表尚未用真题逐题校准，粒度与权重为课标推定。
  </div>
  <div style="margin-top:6px">
    <a href="${base}index.html">首页</a> ·
    <a href="${base}map.html">知识地图</a> ·
    <a href="${base}drill.html">练题</a> ·
    <a href="${base}experiment.html">实验</a> ·
    <a href="${base}stats.html">学情诊断</a>
  </div>
</div></footer>`;
}

/* 页面骨架 */
export function page({ base = '', active = '', title, desc = '', body, script = '', dataJson = '', clientScript = '' }) {
  const full = title.includes(SITE.name) ? title : `${title} · ${SITE.full}`;
  const esc = (s) => String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light dark">
<title>${esc(full)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Cdefs%3E%3ClinearGradient id='g' x1='0' y1='0' x2='1' y2='1'%3E%3Cstop offset='0' stop-color='%232563eb'/%3E%3Cstop offset='1' stop-color='%234f46e5'/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect width='32' height='32' rx='9' fill='url(%23g)'/%3E%3Ctext x='16' y='23' font-family='system-ui,sans-serif' font-size='15' font-weight='800' fill='%23fff' text-anchor='middle'%3E⚛%3C/text%3E%3C/svg%3E">
<link rel="stylesheet" href="${base}assets/style.css">
${THEME_INIT}
</head>
<body data-base="${base}">
${headerHtml(base, active)}
<main class="wrap">
${body}
</main>
${footerHtml(base)}
${dataJson ? `<script>window.PHY=${dataJson};</script>` : ''}
<script src="${base}assets/app.js"></script>
${clientScript ? `<script>${clientScript}</script>` : ''}
${script ? `<script>${script}</script>` : ''}
${THEME_SCRIPT}
</body>
</html>`;
}
