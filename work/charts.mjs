/* ==========================================================
   图表组件：全部内联 SVG，零依赖、零外部请求
   ----------------------------------------------------------
   两类：
     1. 构建时静态图表（首页/地图）——构建器直接生成 SVG 字符串
     2. 运行时动态图表（诊断页）——CLIENT_CHARTS 里的函数注入到页面
   约束：只用 var(--xxx) 颜色，暗色自动跟随。
   ========================================================== */

const esc = (s) => String(s == null ? '' : s)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/* ---------------- 环形图（donut） ----------------
   items: [{ label, value, color }]
   用于：卷面分值分布、主题知识点占比 */
export function donutChart(items, opts = {}) {
  const size = opts.size || 190;
  const stroke = opts.stroke || 26;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const total = items.reduce((a, x) => a + x.value, 0) || 1;
  let acc = 0;
  const segs = items.map((it) => {
    const frac = it.value / total;
    const dash = frac * c;
    const seg = `<circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none"
      stroke="var(${it.color})" stroke-width="${stroke}"
      stroke-dasharray="${dash.toFixed(2)} ${(c - dash).toFixed(2)}"
      stroke-dashoffset="${(-acc).toFixed(2)}"
      transform="rotate(-90 ${size / 2} ${size / 2})"
      style="transition:stroke-dasharray .6s var(--ease)"/>`;
    acc += dash;
    return seg;
  }).join('');
  const center = opts.center
    ? `<text x="${size / 2}" y="${size / 2 - 2}" text-anchor="middle"
         font-size="26" font-weight="800" fill="var(--text)"
         font-family="-apple-system,PingFang SC,sans-serif">${esc(opts.center)}</text>
       <text x="${size / 2}" y="${size / 2 + 18}" text-anchor="middle"
         font-size="11" fill="var(--text-3)"
         font-family="-apple-system,PingFang SC,sans-serif">${esc(opts.centerSub || '')}</text>`
    : '';
  const legend = opts.legend === false ? '' : `
    <div class="donut-legend">
      ${items.map((it) => `<div class="dl-row">
        <span class="dl-dot" style="background:var(${it.color})"></span>
        <span class="dl-label">${esc(it.label)}</span>
        <span class="dl-val">${it.value}</span>
      </div>`).join('')}
    </div>`;
  return `<div class="donut-wrap">
    <svg viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" class="donut">${segs}${center}</svg>
    ${legend}
  </div>`;
}

/* ---------------- 雷达图（五能力点） ----------------
   axes: [{ label, value }]  value 为 0–1
   用于：学情诊断的能力点画像 */
export function radarChart(axes, opts = {}) {
  const size = opts.size || 260;
  const cx = size / 2, cy = size / 2 + 4;
  const R = size * 0.33;
  const n = axes.length;
  const angle = (i) => (-Math.PI / 2) + (2 * Math.PI * i) / n;

  /* 网格：4 圈 */
  let grid = '';
  for (let ring = 1; ring <= 4; ring++) {
    const rr = (R * ring) / 4;
    const pts = axes.map((_, i) => {
      const a = angle(i);
      return `${(cx + rr * Math.cos(a)).toFixed(1)},${(cy + rr * Math.sin(a)).toFixed(1)}`;
    }).join(' ');
    grid += `<polygon points="${pts}" fill="none" stroke="var(--border-2)"
      stroke-width="${ring === 4 ? 1.2 : 0.7}" opacity="${ring === 4 ? 1 : 0.55}"/>`;
  }
  /* 轴线 */
  const spokes = axes.map((_, i) => {
    const a = angle(i);
    return `<line x1="${cx}" y1="${cy}" x2="${(cx + R * Math.cos(a)).toFixed(1)}"
      y2="${(cy + R * Math.sin(a)).toFixed(1)}" stroke="var(--border-2)" stroke-width="0.7"/>`;
  }).join('');
  /* 数据多边形 */
  const dataPts = axes.map((ax, i) => {
    const a = angle(i);
    const v = Math.max(0.04, Math.min(1, ax.value || 0));
    return `${(cx + R * v * Math.cos(a)).toFixed(1)},${(cy + R * v * Math.sin(a)).toFixed(1)}`;
  }).join(' ');
  /* 标签 */
  const labels = axes.map((ax, i) => {
    const a = angle(i);
    const lx = cx + (R + 26) * Math.cos(a);
    const ly = cy + (R + 26) * Math.sin(a);
    const anchor = Math.abs(Math.cos(a)) < 0.25 ? 'middle' : (Math.cos(a) > 0 ? 'start' : 'end');
    return `<text x="${lx.toFixed(1)}" y="${(ly + 4).toFixed(1)}" text-anchor="${anchor}"
      font-size="11.5" fill="var(--text-2)" font-weight="600"
      font-family="-apple-system,PingFang SC,sans-serif">${esc(ax.label)}</text>`;
  }).join('');

  return `<svg viewBox="0 0 ${size} ${size}" width="100%" style="max-width:${size}px;height:auto;display:block;margin:0 auto" class="radar">
    ${grid}${spokes}
    <polygon points="${dataPts}" fill="var(--accent)" fill-opacity="0.20"
      stroke="var(--accent)" stroke-width="2" stroke-linejoin="round"/>
    ${axes.map((ax, i) => {
      const a = angle(i);
      const v = Math.max(0.04, Math.min(1, ax.value || 0));
      return `<circle cx="${(cx + R * v * Math.cos(a)).toFixed(1)}"
        cy="${(cy + R * v * Math.sin(a)).toFixed(1)}" r="3.2"
        fill="var(--surface)" stroke="var(--accent)" stroke-width="2"/>`;
    }).join('')}
    ${labels}
  </svg>`;
}

/* ---------------- 堆叠条 ----------------
   items: [{ label, value, color }]
   用于：卷面分值构成、知识点分布 */
export function stackedBar(items, opts = {}) {
  const total = items.reduce((a, x) => a + x.value, 0) || 1;
  const h = opts.height || 46;
  let acc = 0;
  const segs = items.map((it) => {
    const frac = (it.value / total) * 100;
    const left = acc;
    acc += frac;
    const showLabel = frac > 11;
    return `<div class="sb-seg" style="left:${left.toFixed(2)}%;width:${frac.toFixed(2)}%;
      background:var(${it.color})" title="${esc(it.label)} ${it.value}">
      ${showLabel ? `<span class="sb-txt">${it.value}</span>` : ''}
    </div>`;
  }).join('');
  const legend = opts.legend === false ? '' : `
    <div class="sb-legend">
      ${items.map((it) => `<span class="sb-lg"><i style="background:var(${it.color})"></i>${esc(it.label)} <b>${it.value}</b></span>`).join('')}
    </div>`;
  return `<div class="stacked-bar-wrap">
    <div class="stacked-bar" style="height:${h}px">${segs}</div>
    ${legend}
  </div>`;
}

/* ---------------- 横向条形图 ----------------
   rows: [{ label, value, max, color, sub }] */
export function barChart(rows, opts = {}) {
  const max = opts.max || Math.max(...rows.map((r) => r.value), 1);
  return `<div class="hbars">
    ${rows.map((r) => {
      const w = Math.round((r.value / max) * 100);
      return `<div class="hbar-row">
        <span class="hbar-label" title="${esc(r.label)}">${esc(r.label)}</span>
        <span class="hbar-track">
          <i style="width:${Math.max(w, 2)}%;background:var(${r.color || '--accent'})"></i>
        </span>
        <span class="hbar-val">${esc(r.value)}${r.unit || ''}${r.sub ? `<em>${esc(r.sub)}</em>` : ''}</span>
      </div>`;
    }).join('')}
  </div>`;
}

/* ---------------- 进度环（小） ----------------
   用于知识点卡上的掌握度 */
export function miniRing(rate, size = 34) {
  const r = (size - 6) / 2;
  const c = 2 * Math.PI * r;
  const dash = (rate || 0) * c;
  const col = rate >= 0.85 ? '--ok' : rate >= 0.6 ? '--gold' : '--rose';
  return `<svg viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" class="miniring">
    <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="var(--track)" stroke-width="3.5"/>
    <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="var(${col})" stroke-width="3.5"
      stroke-dasharray="${dash.toFixed(1)} ${c.toFixed(1)}" stroke-linecap="round"
      transform="rotate(-90 ${size / 2} ${size / 2})"/>
    <text x="${size / 2}" y="${size / 2 + 3.5}" text-anchor="middle" font-size="9.5" font-weight="700"
      fill="var(${col})" font-family="-apple-system,sans-serif">${Math.round((rate || 0) * 100)}</text>
  </svg>`;
}

/* ---------------- 图表 CSS ---------------- */
export const CHART_CSS = `
.donut-wrap{display:flex;align-items:center;gap:22px;flex-wrap:wrap}
.donut{flex:none}
.donut-legend{display:grid;gap:8px;min-width:130px}
.dl-row{display:flex;align-items:center;gap:8px;font-size:12.8px}
.dl-dot{width:9px;height:9px;border-radius:3px;flex:none}
.dl-label{color:var(--text-2)}
.dl-val{margin-left:auto;font-weight:700;font-variant-numeric:tabular-nums;color:var(--text)}

.stacked-bar-wrap{width:100%}
.stacked-bar{display:flex;position:relative;border-radius:8px;overflow:hidden;background:var(--track)}
.sb-seg{position:absolute;top:0;bottom:0;display:grid;place-items:center;
  transition:.4s var(--ease);cursor:default}
.sb-seg:first-child{border-radius:8px 0 0 8px}
.sb-seg:last-child{border-radius:0 8px 8px 0}
.sb-txt{font-size:11.5px;font-weight:800;color:#fff;text-shadow:0 1px 2px rgba(0,0,0,.28)}
.sb-legend{display:flex;gap:14px;flex-wrap:wrap;margin-top:11px}
.sb-lg{display:inline-flex;align-items:center;gap:6px;font-size:12px;color:var(--text-2)}
.sb-lg i{width:9px;height:9px;border-radius:3px;display:inline-block}
.sb-lg b{color:var(--text);font-variant-numeric:tabular-nums}

.hbars{display:grid;gap:8px}
.hbar-row{display:flex;align-items:center;gap:10px}
.hbar-label{width:118px;flex:none;font-size:12.5px;color:var(--text-2);text-align:right;
  overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.hbar-track{flex:1;height:20px;background:var(--track);border-radius:5px;overflow:hidden}
.hbar-track i{display:block;height:100%;border-radius:5px;transition:width .45s var(--ease)}
.hbar-val{width:64px;flex:none;font-size:12px;font-weight:650;font-variant-numeric:tabular-nums;
  display:flex;align-items:baseline;gap:4px}
.hbar-val em{font-style:normal;font-size:10.5px;color:var(--text-3);font-weight:500}

.miniring{flex:none}
.radar{overflow:visible}

/* ---------- Tab 组件 ---------- */
.tabs{display:flex;gap:6px;margin-bottom:18px;flex-wrap:wrap;
  border-bottom:1px solid var(--border);padding-bottom:0}
.tab-btn{padding:9px 16px;border:none;background:none;color:var(--text-2);
  font-size:13.5px;font-weight:650;cursor:pointer;font-family:inherit;
  border-bottom:2px solid transparent;margin-bottom:-1px;transition:.14s var(--ease);
  display:inline-flex;align-items:center;gap:6px}
.tab-btn:hover{color:var(--accent)}
.tab-btn.on{color:var(--accent);border-bottom-color:var(--accent)}
.tab-btn .cnt{font-size:11px;font-weight:700;padding:1px 6px;border-radius:9px;
  background:var(--seg-bg);color:var(--seg-fg)}
.tab-btn.on .cnt{background:var(--accent-soft);color:var(--accent)}
.tab-panel{display:none}
.tab-panel.on{display:block;animation:fadeUp .28s var(--ease)}
@keyframes fadeUp{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}

/* ---------- 手风琴 ---------- */
.acc{border:1px solid var(--border);border-radius:var(--r);overflow:hidden;margin-bottom:12px;
  background:var(--surface)}
.acc-head{display:flex;align-items:center;gap:12px;padding:15px 18px;cursor:pointer;
  user-select:none;transition:.14s var(--ease)}
.acc-head:hover{background:var(--surface-2)}
.acc-arrow{width:18px;height:18px;flex:none;display:grid;place-items:center;
  color:var(--text-3);transition:transform .22s var(--ease);font-size:11px}
.acc.open .acc-arrow{transform:rotate(90deg)}
.acc-title{font-size:15.5px;font-weight:740;letter-spacing:-.015em}
.acc-meta{font-size:12px;color:var(--text-3);margin-left:auto;flex:none}
.acc-body{display:none;padding:0 18px 18px}
.acc.open .acc-body{display:block;animation:fadeUp .24s var(--ease)}

/* ---------- 折叠的题目列表 ---------- */
.q-collapse{border:1px solid var(--border);border-radius:var(--r-sm);margin-bottom:10px;
  background:var(--surface);overflow:hidden}
.q-collapse summary{padding:13px 16px;cursor:pointer;font-size:13.5px;font-weight:650;
  list-style:none;display:flex;align-items:center;gap:9px}
.q-collapse summary::-webkit-details-marker{display:none}
.q-collapse summary::after{content:"⌄";margin-left:auto;color:var(--text-3);font-size:15px}
.q-collapse[open] summary::after{content:"⌃"}
.q-collapse .q{margin:0;border:none;border-top:1px solid var(--border);border-radius:0}

/* ---------- 模型卡网格 ---------- */
.model-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));
  gap:12px;margin-bottom:18px}
.model-card{background:var(--surface);border:1px solid var(--border);border-radius:var(--r-sm);
  padding:16px 18px;cursor:pointer;transition:.16s var(--ease)}
.model-card:hover{border-color:var(--accent);box-shadow:var(--shadow-2);transform:translateY(-1px)}
.model-card.on{border-color:var(--accent);background:var(--accent-soft)}
.model-card b{font-size:14px;display:block;margin-bottom:5px}
.model-card p{font-size:12px;color:var(--text-2);line-height:1.65}
.model-card .mc-n{font-size:11px;color:var(--accent);font-weight:700;margin-top:8px;display:block}

/* ---------- 迷你统计条 ---------- */
.stat-strip{display:flex;gap:10px;flex-wrap:wrap}
.stat-pill{display:flex;align-items:center;gap:7px;background:var(--surface);
  border:1px solid var(--border);border-radius:var(--r-pill);padding:6px 14px;font-size:12.5px}
.stat-pill b{font-size:14px;font-weight:800;font-variant-numeric:tabular-nums}
.stat-pill i{width:8px;height:8px;border-radius:50%;display:inline-block}
`;

/* ==========================================================
   运行时图表：注入到诊断页的脚本里
   （必须自包含，不能用反引号和美元花括号）
   ========================================================== */
export const CLIENT_CHARTS = `
function drawRadar(host, axes, size){
  size = size || 260;
  var cx = size/2, cy = size/2 + 4, R = size*0.33, n = axes.length;
  function ang(i){ return (-Math.PI/2) + (2*Math.PI*i)/n; }
  var svg = '<svg viewBox="0 0 '+size+' '+size+'" width="100%" style="max-width:'+size+'px;height:auto;display:block;margin:0 auto">';
  for(var ring=1; ring<=4; ring++){
    var rr = R*ring/4, pts=[];
    for(var i=0;i<n;i++){ var a=ang(i); pts.push((cx+rr*Math.cos(a)).toFixed(1)+','+(cy+rr*Math.sin(a)).toFixed(1)); }
    svg += '<polygon points="'+pts.join(' ')+'" fill="none" stroke="var(--border-2)" stroke-width="'+(ring===4?1.2:0.7)+'" opacity="'+(ring===4?1:0.55)+'"/>';
  }
  for(var i2=0;i2<n;i2++){
    var a2=ang(i2);
    svg += '<line x1="'+cx+'" y1="'+cy+'" x2="'+(cx+R*Math.cos(a2)).toFixed(1)+'" y2="'+(cy+R*Math.sin(a2)).toFixed(1)+'" stroke="var(--border-2)" stroke-width="0.7"/>';
  }
  var dp=[];
  for(var i3=0;i3<n;i3++){
    var a3=ang(i3), v=Math.max(0.04, Math.min(1, axes[i3].value||0));
    dp.push((cx+R*v*Math.cos(a3)).toFixed(1)+','+(cy+R*v*Math.sin(a3)).toFixed(1));
  }
  svg += '<polygon points="'+dp.join(' ')+'" fill="var(--accent)" fill-opacity="0.2" stroke="var(--accent)" stroke-width="2" stroke-linejoin="round"/>';
  for(var i4=0;i4<n;i4++){
    var a4=ang(i4), v4=Math.max(0.04, Math.min(1, axes[i4].value||0));
    svg += '<circle cx="'+(cx+R*v4*Math.cos(a4)).toFixed(1)+'" cy="'+(cy+R*v4*Math.sin(a4)).toFixed(1)+'" r="3.2" fill="var(--surface)" stroke="var(--accent)" stroke-width="2"/>';
  }
  for(var i5=0;i5<n;i5++){
    var a5=ang(i5), lx=cx+(R+26)*Math.cos(a5), ly=cy+(R+26)*Math.sin(a5);
    var anchor = Math.abs(Math.cos(a5))<0.25 ? 'middle' : (Math.cos(a5)>0?'start':'end');
    svg += '<text x="'+lx.toFixed(1)+'" y="'+(ly+4).toFixed(1)+'" text-anchor="'+anchor+'" font-size="11.5" fill="var(--text-2)" font-weight="600">'+escHtml(axes[i5].label)+'</text>';
  }
  svg += '</svg>';
  host.innerHTML = svg;
}
function escHtml(s){ return String(s==null?'':s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];}); }
function drawHBars(host, rows){
  var max = 1;
  for(var i=0;i<rows.length;i++) if(rows[i].value>max) max=rows[i].value;
  var html='';
  for(var j=0;j<rows.length;j++){
    var r=rows[j], w=Math.round(r.value/max*100);
    var col = r.tier==='weak'?'--rose':r.tier==='shaky'?'--gold':r.tier==='solid'?'--ok':'--mute';
    html += '<div class="hbar-row"><span class="hbar-label" title="'+escHtml(r.label)+'">'+escHtml(r.label)+'</span>'
      + '<span class="hbar-track"><i style="width:'+Math.max(w,2)+'%;background:var('+col+')"></i></span>'
      + '<span class="hbar-val">'+(r.value===null?'—':r.value+'%')+'<em>'+(r.sub||'')+'</em></span></div>';
  }
  host.innerHTML = '<div class="hbars">'+html+'</div>';
}
function drawDonut(host, items, center, centerSub){
  var size=180, stroke=24, r=(size-stroke)/2, c=2*Math.PI*r;
  var total=0; for(var i=0;i<items.length;i++) total+=items[i].value;
  if(!total) total=1;
  var acc=0, svg='<svg viewBox="0 0 '+size+' '+size+'" width="'+size+'" height="'+size+'" style="flex:none">';
  for(var j=0;j<items.length;j++){
    var frac=items[j].value/total, dash=frac*c;
    svg += '<circle cx="'+size/2+'" cy="'+size/2+'" r="'+r+'" fill="none" stroke="var('+items[j].color+')" stroke-width="'+stroke+'" stroke-dasharray="'+dash.toFixed(2)+' '+(c-dash).toFixed(2)+'" stroke-dashoffset="'+(-acc).toFixed(2)+'" transform="rotate(-90 '+size/2+' '+size/2+')"/>';
    acc+=dash;
  }
  if(center){
    svg += '<text x="'+size/2+'" y="'+(size/2-2)+'" text-anchor="middle" font-size="24" font-weight="800" fill="var(--text)">'+escHtml(center)+'</text>';
    svg += '<text x="'+size/2+'" y="'+(size/2+18)+'" text-anchor="middle" font-size="11" fill="var(--text-3)">'+escHtml(centerSub||'')+'</text>';
  }
  svg += '</svg>';
  var lg='<div class="donut-legend">';
  for(var k=0;k<items.length;k++){
    lg += '<div class="dl-row"><span class="dl-dot" style="background:var('+items[k].color+')"></span><span class="dl-label">'+escHtml(items[k].label)+'</span><span class="dl-val">'+items[k].value+'</span></div>';
  }
  lg+='</div>';
  host.innerHTML = '<div class="donut-wrap">'+svg+lg+'</div>';
}
`;

/* ---------------- Tab / 手风琴的运行时逻辑 ---------------- */
export const CLIENT_TABS = `
function initTabs(root){
  var box = document.querySelector(root); if(!box) return;
  var btns = box.querySelectorAll('.tab-btn');
  var panels = box.querySelectorAll('.tab-panel');
  for(var i=0;i<btns.length;i++){
    (function(btn, idx){
      btn.addEventListener('click', function(){
        for(var k=0;k<btns.length;k++) btns[k].classList.remove('on');
        for(var m=0;m<panels.length;m++) panels[m].classList.remove('on');
        btn.classList.add('on');
        if(panels[idx]) panels[idx].classList.add('on');
      });
    })(btns[i], i);
  }
}
function initAcc(sel){
  var items = document.querySelectorAll(sel || '.acc');
  for(var i=0;i<items.length;i++){
    (function(it){
      var head = it.querySelector('.acc-head');
      if(!head) return;
      head.addEventListener('click', function(){ it.classList.toggle('open'); });
    })(items[i]);
  }
}
`;
