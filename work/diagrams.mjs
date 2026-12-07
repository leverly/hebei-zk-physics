/* ==========================================================
   物理图形库：纯内联 SVG，零依赖、暗色模式自适应
   ----------------------------------------------------------
   三大类：
     1. 仪表读数：ruler / thermometer / dynamometer / cylinder / meter / kwh
     2. 物理图像：plot（熔化沸腾、s-t、v-t、m-V、非线性 I-U）
     3. 标准作图：draw-reflect / draw-mirror / draw-lens / draw-force /
                  draw-lever / draw-pulley / draw-circuit / draw-solenoid
   所有颜色均走 var(--xxx)，不用 <marker id> 避免同页多图 ID 冲突。
   ========================================================== */

const esc = (s) => String(s == null ? '' : s)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const FONT = '-apple-system,BlinkMacSystemFont,PingFang SC,sans-serif';
const MONO = 'ui-monospace,SF Mono,Menlo,Consolas,monospace';

/* 绘制带箭头线段（可选中点箭头 mid=true，用于光路图） */
function arrow(x1, y1, x2, y2, opts = {}) {
  const col = opts.color || 'var(--accent)';
  const sw = opts.sw || 2;
  const dash = opts.dash ? ` stroke-dasharray="${opts.dash}"` : '';
  const dx = x2 - x1, dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len, uy = dy / len;
  const sz = opts.size || 7;
  const px = opts.mid ? (x1 + x2) / 2 + ux * (sz * 0.4) : x2;
  const py = opts.mid ? (y1 + y2) / 2 + uy * (sz * 0.4) : y2;
  const bx = px - ux * sz, by = py - uy * sz;
  const nx = -uy * (sz * 0.46), ny = ux * (sz * 0.46);
  return `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${col}" stroke-width="${sw}" stroke-linecap="round"${dash}/>`
    + `<polygon points="${px.toFixed(1)},${py.toFixed(1)} ${(bx + nx).toFixed(1)},${(by + ny).toFixed(1)} ${(bx - nx).toFixed(1)},${(by - ny).toFixed(1)}" fill="${col}"/>`;
}

/* 直角符号 */
function rightAngle(vx, vy, ux1, uy1, ux2, uy2, sz = 8, col = 'var(--text-3)') {
  const p1x = vx + ux1 * sz, p1y = vy + uy1 * sz;
  const p2x = p1x + ux2 * sz, p2y = p1y + uy2 * sz;
  const p3x = vx + ux2 * sz, p3y = vy + uy2 * sz;
  return `<polyline points="${p1x.toFixed(1)},${p1y.toFixed(1)} ${p2x.toFixed(1)},${p2y.toFixed(1)} ${p3x.toFixed(1)},${p3y.toFixed(1)}" fill="none" stroke="${col}" stroke-width="1.2"/>`;
}

/* ==================== 1. 仪表读数图 ==================== */

function svgRuler(spec) {
  const minCm = spec.minCm ?? 0;
  const maxCm = spec.maxCm ?? 5;
  const startCm = spec.startCm ?? 1;
  const endCm = spec.endCm ?? 3.35;
  const W = 420, H = 136;
  const padL = 34, padR = 46;
  const span = maxCm - minCm;
  const toX = (cm) => padL + ((cm - minCm) / span) * (W - padL - padR);
  const rulerY = 66, rulerH = 50;

  let ticks = '';
  const totalMm = Math.round(span * 10);
  for (let i = 0; i <= totalMm; i++) {
    const cm = minCm + i / 10;
    const x = toX(cm);
    const isCm = i % 10 === 0;
    const isHalf = i % 5 === 0 && !isCm;
    const h = isCm ? 20 : isHalf ? 14 : 9;
    ticks += `<line x1="${x.toFixed(1)}" y1="${rulerY}" x2="${x.toFixed(1)}" y2="${rulerY + h}" stroke="var(--text)" stroke-width="${isCm ? 1.5 : 1}"/>`;
    if (isCm) {
      ticks += `<text x="${x.toFixed(1)}" y="${rulerY + 35}" text-anchor="middle" font-size="12" font-weight="700" fill="var(--text)" font-family="${MONO}">${Math.round(cm)}</text>`;
    }
  }
  const x1 = toX(startCm), x2 = toX(endCm);
  return `<svg viewBox="0 0 ${W} ${H}" width="100%" style="max-width:${W}px;height:auto;display:block" role="img" aria-label="刻度尺读数图">
    <rect x="${x1.toFixed(1)}" y="24" width="${(x2 - x1).toFixed(1)}" height="42" rx="4" fill="var(--accent-soft-2)" stroke="var(--accent)" stroke-width="1.8"/>
    <text x="${((x1 + x2) / 2).toFixed(1)}" y="49" text-anchor="middle" font-size="13" font-weight="700" fill="var(--accent)" font-family="${FONT}">${esc(spec.label || '被测物体')}</text>
    <line x1="${x1.toFixed(1)}" y1="22" x2="${x1.toFixed(1)}" y2="${rulerY + 22}" stroke="var(--rose)" stroke-width="1.1" stroke-dasharray="3 2"/>
    <line x1="${x2.toFixed(1)}" y1="22" x2="${x2.toFixed(1)}" y2="${rulerY + 22}" stroke="var(--rose)" stroke-width="1.1" stroke-dasharray="3 2"/>
    <rect x="16" y="${rulerY}" width="${W - 32}" height="${rulerH}" rx="6" fill="var(--surface-2)" stroke="var(--border-2)" stroke-width="1.4"/>
    ${ticks}
    <text x="${W - 18}" y="${rulerY + 35}" text-anchor="end" font-size="11" font-weight="600" fill="var(--text-3)" font-family="${MONO}">cm</text>
  </svg>`;
}

function svgThermometer(spec) {
  const val = spec.value ?? -4;
  const min = spec.min ?? -10;
  const max = spec.max ?? 10;
  const W = 200, H = 230;
  const topY = 24, botY = 198;
  const toY = (v) => botY - ((v - min) / (max - min)) * (botY - topY);
  const cx = 86;

  let ticks = '';
  for (let v = min; v <= max; v++) {
    const y = toY(v);
    const maj = v % 5 === 0;
    ticks += `<line x1="${cx + 10}" y1="${y.toFixed(1)}" x2="${cx + (maj ? 26 : 19)}" y2="${y.toFixed(1)}" stroke="var(--text)" stroke-width="${maj ? 1.5 : 1}"/>`;
    if (maj) {
      ticks += `<text x="${cx + 32}" y="${(y + 4).toFixed(1)}" font-size="12" font-weight="700" fill="var(--text)" font-family="${MONO}">${v}</text>`;
    }
  }
  const vy = toY(val);
  return `<svg viewBox="0 0 ${W} ${H}" width="100%" style="max-width:${W}px;height:auto;display:block" role="img" aria-label="温度计读数图">
    <rect x="${cx - 12}" y="12" width="24" height="206" rx="12" fill="var(--surface-2)" stroke="var(--border-2)" stroke-width="1.4"/>
    <rect x="${cx - 4}" y="20" width="8" height="186" rx="4" fill="var(--track)"/>
    <rect x="${cx - 4}" y="${vy.toFixed(1)}" width="8" height="${(206 - vy).toFixed(1)}" rx="3" fill="var(--rose)"/>
    <circle cx="${cx}" cy="208" r="10" fill="var(--rose)"/>
    ${ticks}
    <text x="${cx + 32}" y="18" font-size="11.5" font-weight="700" fill="var(--text-3)" font-family="${MONO}">℃</text>
  </svg>`;
}

function svgDynamometer(spec) {
  const val = spec.value ?? 2.6;
  const max = spec.max ?? 5;
  const W = 210, H = 236;
  const topY = 30, botY = 204;
  const toY = (v) => topY + (v / max) * (botY - topY);
  const cx = 88;

  let ticks = '';
  const steps = Math.round(max * 5); // 分度值 0.2 N
  for (let i = 0; i <= steps; i++) {
    const v = i * 0.2;
    const y = toY(v);
    const maj = i % 5 === 0;
    ticks += `<line x1="${cx + 8}" y1="${y.toFixed(1)}" x2="${cx + (maj ? 24 : 16)}" y2="${y.toFixed(1)}" stroke="var(--text)" stroke-width="${maj ? 1.5 : 1}"/>`;
    if (maj) {
      ticks += `<text x="${cx + 30}" y="${(y + 4).toFixed(1)}" font-size="12" font-weight="700" fill="var(--text)" font-family="${MONO}">${Math.round(v)}</text>`;
    }
  }
  const py = toY(val);
  return `<svg viewBox="0 0 ${W} ${H}" width="100%" style="max-width:${W}px;height:auto;display:block" role="img" aria-label="弹簧测力计读数图">
    <circle cx="${cx}" cy="12" r="6" fill="none" stroke="var(--text-2)" stroke-width="2"/>
    <rect x="${cx - 24}" y="18" width="84" height="202" rx="10" fill="var(--surface-2)" stroke="var(--border-2)" stroke-width="1.5"/>
    <line x1="${cx}" y1="24" x2="${cx}" y2="210" stroke="var(--track)" stroke-width="5" stroke-linecap="round"/>
    <line x1="${cx}" y1="24" x2="${cx}" y2="${py.toFixed(1)}" stroke="var(--accent)" stroke-width="2.4" stroke-dasharray="4 3"/>
    <polygon points="${cx - 8},${(py - 5).toFixed(1)} ${cx + 10},${py.toFixed(1)} ${cx - 8},${(py + 5).toFixed(1)}" fill="var(--rose)"/>
    <line x1="${cx - 12}" y1="${py.toFixed(1)}" x2="${cx + 14}" y2="${py.toFixed(1)}" stroke="var(--rose)" stroke-width="1.6"/>
    ${ticks}
    <text x="${cx + 30}" y="22" font-size="11.5" font-weight="700" fill="var(--text-3)" font-family="${MONO}">N</text>
    <path d="M${cx},220 v6 a5,5 0 1,0 6,5" fill="none" stroke="var(--text-2)" stroke-width="2" stroke-linecap="round"/>
  </svg>`;
}

function svgCylinder(spec) {
  const val = spec.value ?? 46;
  const max = spec.max ?? 60;
  const W = 220, H = 230;
  const topY = 26, botY = 202;
  const toY = (v) => botY - (v / max) * (botY - topY);
  const lx = 58, rx = 132;

  let ticks = '';
  for (let v = 0; v <= max; v += 2) {
    const y = toY(v);
    const maj = v % 10 === 0;
    if (v === 0) continue;
    ticks += `<line x1="${rx - (maj ? 20 : 11)}" y1="${y.toFixed(1)}" x2="${rx}" y2="${y.toFixed(1)}" stroke="var(--text)" stroke-width="${maj ? 1.4 : 0.9}"/>`;
    if (maj) {
      ticks += `<text x="${rx + 8}" y="${(y + 4).toFixed(1)}" font-size="12" font-weight="700" fill="var(--text)" font-family="${MONO}">${v}</text>`;
    }
  }
  const wy = toY(val);
  // 凹液面：两侧高 4px，中心最低点精确落在 wy
  return `<svg viewBox="0 0 ${W} ${H}" width="100%" style="max-width:${W}px;height:auto;display:block" role="img" aria-label="量筒读数图">
    <path d="M${lx},${(wy - 4).toFixed(1)} Q${(lx + rx) / 2},${(wy + 4).toFixed(1)} ${rx},${(wy - 4).toFixed(1)} L${rx},${botY} L${lx},${botY} Z" fill="var(--c-wave-soft)"/>
    <path d="M${lx},${(wy - 4).toFixed(1)} Q${(lx + rx) / 2},${(wy + 4).toFixed(1)} ${rx},${(wy - 4).toFixed(1)}" fill="none" stroke="var(--c-wave)" stroke-width="2"/>
    <path d="M${lx - 4},${topY - 6} L${lx},${topY} L${lx},${botY} L${rx},${botY} L${rx},${topY} L${rx + 4},${topY - 6}" fill="none" stroke="var(--text)" stroke-width="1.8" stroke-linejoin="round"/>
    <rect x="${lx - 14}" y="${botY}" width="${rx - lx + 28}" height="8" rx="3" fill="var(--border-2)"/>
    ${ticks}
    <text x="${rx + 8}" y="22" font-size="11.5" font-weight="700" fill="var(--text-3)" font-family="${MONO}">mL</text>
  </svg>`;
}

function svgMeter(spec) {
  const kind = spec.kind === 'V' ? 'V' : 'A';
  const range = spec.range === 'high' ? 'high' : 'low';
  const lowMax = kind === 'A' ? 0.6 : 3;
  const highMax = kind === 'A' ? 3 : 15;
  const full = range === 'high' ? highMax : lowMax;
  const val = spec.value ?? (kind === 'A' ? 0.34 : 12.5);
  const frac = Math.max(0, Math.min(1, val / full));

  const W = 320, H = 226;
  const cx = 160, cy = 146, R = 102;
  const startDeg = -148, endDeg = -32; // 从左到右 116° 扇形
  const ang = (f) => ((startDeg + f * (endDeg - startDeg)) * Math.PI) / 180;

  let ticks = '';
  for (let i = 0; i <= 30; i++) {
    const f = i / 30;
    const a = ang(f);
    const maj = i % 10 === 0;
    const mid = i % 5 === 0 && !maj;
    const r1 = R - (maj ? 14 : mid ? 10 : 6);
    ticks += `<line x1="${(cx + r1 * Math.cos(a)).toFixed(1)}" y1="${(cy + r1 * Math.sin(a)).toFixed(1)}" x2="${(cx + R * Math.cos(a)).toFixed(1)}" y2="${(cy + R * Math.sin(a)).toFixed(1)}" stroke="var(--text)" stroke-width="${maj ? 1.6 : 1}"/>`;
    if (maj) {
      const idx = i / 10;
      const hiLbl = kind === 'A' ? String(idx) : String(idx * 5);
      const loLbl = kind === 'A' ? (idx * 0.2).toFixed(idx === 0 ? 0 : 1) : String(idx);
      const rHi = R + 14, rLo = R - 26;
      ticks += `<text x="${(cx + rHi * Math.cos(a)).toFixed(1)}" y="${(cy + rHi * Math.sin(a) + 4).toFixed(1)}" text-anchor="middle" font-size="11.5" font-weight="700" fill="${range === 'high' ? 'var(--accent)' : 'var(--text-2)'}" font-family="${MONO}">${hiLbl}</text>`;
      ticks += `<text x="${(cx + rLo * Math.cos(a)).toFixed(1)}" y="${(cy + rLo * Math.sin(a) + 4).toFixed(1)}" text-anchor="middle" font-size="11" font-weight="700" fill="${range === 'low' ? 'var(--accent)' : 'var(--text-3)'}" font-family="${MONO}">${loLbl}</text>`;
    }
  }
  const pa = ang(frac);
  const px = cx + (R - 4) * Math.cos(pa), py = cy + (R - 4) * Math.sin(pa);
  const posts = [
    { x: 96, lbl: '−', on: true },
    { x: 160, lbl: String(lowMax), on: range === 'low' },
    { x: 224, lbl: String(highMax), on: range === 'high' },
  ];
  const postSvg = posts.map((p) => `
    <text x="${p.x}" y="180" text-anchor="middle" font-size="11.5" font-weight="700" fill="${p.on ? 'var(--accent)' : 'var(--text-2)'}" font-family="${MONO}">${p.lbl}</text>
    <circle cx="${p.x}" cy="195" r="8.5" fill="${p.on ? 'var(--accent-soft-2)' : 'var(--surface)'}" stroke="${p.on ? 'var(--accent)' : 'var(--border-2)'}" stroke-width="${p.on ? 2.2 : 1.4}"/>
    <circle cx="${p.x}" cy="195" r="3" fill="${p.on ? 'var(--accent)' : 'var(--text-3)'}"/>
    ${p.on ? `<path d="M${p.x},204 C${p.x},218 ${p.x < 160 ? p.x - 24 : p.x + 24},218 ${p.x < 160 ? 36 : 284},218" fill="none" stroke="var(--accent)" stroke-width="2.4" stroke-linecap="round"/>` : ''}
  `).join('');

  const arcX1 = cx + R * Math.cos(ang(0)), arcY1 = cy + R * Math.sin(ang(0));
  const arcX2 = cx + R * Math.cos(ang(1)), arcY2 = cy + R * Math.sin(ang(1));
  return `<svg viewBox="0 0 ${W} ${H}" width="100%" style="max-width:${W}px;height:auto;display:block" role="img" aria-label="${kind === 'A' ? '电流表' : '电压表'}读数图">
    <rect x="20" y="12" width="${W - 40}" height="152" rx="14" fill="var(--surface-2)" stroke="var(--border-2)" stroke-width="1.5"/>
    <path d="M${arcX1.toFixed(1)},${arcY1.toFixed(1)} A${R},${R} 0 0,1 ${arcX2.toFixed(1)},${arcY2.toFixed(1)}" fill="none" stroke="var(--border-2)" stroke-width="1.4"/>
    ${ticks}
    <text x="${cx}" y="124" text-anchor="middle" font-size="22" font-weight="800" fill="var(--text)" font-family="${MONO}">${kind}</text>
    <line x1="${cx}" y1="${cy}" x2="${px.toFixed(1)}" y2="${py.toFixed(1)}" stroke="var(--rose)" stroke-width="2.4" stroke-linecap="round"/>
    <circle cx="${cx}" cy="${cy}" r="5.5" fill="var(--text)"/>
    ${postSvg}
  </svg>`;
}

function svgKwh(spec) {
  const digits = String(spec.digits || '013685').padStart(6, '0').slice(-6);
  const specLine = spec.spec || '220 V  10(20) A  50 Hz';
  const revs = spec.revs || '3000 r/(kW·h)';
  const W = 310, H = 176;
  const boxes = digits.split('').map((d, i) => {
    const isDec = i === digits.length - 1;
    const x = 42 + i * 38;
    return `<rect x="${x}" y="46" width="32" height="40" rx="5" fill="${isDec ? 'var(--rose-soft)' : 'var(--surface)'}" stroke="${isDec ? 'var(--rose)' : 'var(--border-2)'}" stroke-width="${isDec ? 1.8 : 1.3}"/>
      <text x="${x + 16}" y="72" text-anchor="middle" font-size="20" font-weight="800" fill="${isDec ? 'var(--rose)' : 'var(--text)'}" font-family="${MONO}">${esc(d)}</text>`;
  }).join('');
  return `<svg viewBox="0 0 ${W} ${H}" width="100%" style="max-width:${W}px;height:auto;display:block" role="img" aria-label="电能表表盘图">
    <rect x="14" y="10" width="${W - 28}" height="${H - 20}" rx="14" fill="var(--surface-2)" stroke="var(--border-2)" stroke-width="1.6"/>
    <text x="${W / 2}" y="34" text-anchor="middle" font-size="13" font-weight="700" fill="var(--text-2)" font-family="${MONO}">kW·h</text>
    ${boxes}
    <rect x="64" y="102" width="182" height="12" rx="6" fill="var(--track)"/>
    ${arrow(102, 108, 206, 108, { color: 'var(--text-2)', sw: 1.6, size: 6 })}
    <text x="${W / 2}" y="135" text-anchor="middle" font-size="12" font-weight="600" fill="var(--text)" font-family="${MONO}">${esc(specLine)}</text>
    <text x="${W / 2}" y="153" text-anchor="middle" font-size="12" font-weight="700" fill="var(--accent)" font-family="${MONO}">${esc(revs)}</text>
  </svg>`;
}

/* ==================== 2. 物理函数图像 ==================== */

function svgPlot(spec) {
  const W = 380, H = 236;
  const padL = 52, padR = 28, padT = 26, padB = 42;
  const pw = W - padL - padR, ph = H - padT - padB;
  const [xMin, xMax] = spec.xRange || [0, 10];
  const [yMin, yMax] = spec.yRange || [0, 10];
  const toX = (x) => padL + ((x - xMin) / (xMax - xMin)) * pw;
  const toY = (y) => padT + ph - ((y - yMin) / (yMax - yMin)) * ph;

  let grid = '';
  for (const xv of (spec.xTicks || [])) {
    const x = toX(xv);
    grid += `<line x1="${x.toFixed(1)}" y1="${padT}" x2="${x.toFixed(1)}" y2="${padT + ph}" stroke="var(--border)" stroke-width="1"/>`;
    grid += `<text x="${x.toFixed(1)}" y="${padT + ph + 16}" text-anchor="middle" font-size="11" fill="var(--text-2)" font-family="${MONO}">${xv}</text>`;
  }
  for (const yv of (spec.yTicks || [])) {
    const y = toY(yv);
    grid += `<line x1="${padL}" y1="${y.toFixed(1)}" x2="${padL + pw}" y2="${y.toFixed(1)}" stroke="var(--border)" stroke-width="1"/>`;
    grid += `<text x="${padL - 8}" y="${(y + 4).toFixed(1)}" text-anchor="end" font-size="11" fill="var(--text-2)" font-family="${MONO}">${yv}</text>`;
  }

  const seriesSvg = (spec.series || []).map((s, idx) => {
    const col = s.color || (idx === 0 ? 'var(--accent)' : 'var(--rose)');
    const pts = s.pts.map(([x, y]) => [toX(x), toY(y)]);
    let d = '';
    if (s.smooth && pts.length >= 3) {
      d = `M${pts[0][0].toFixed(1)},${pts[0][1].toFixed(1)}`;
      for (let i = 0; i < pts.length - 1; i++) {
        const p0 = pts[Math.max(0, i - 1)];
        const p1 = pts[i];
        const p2 = pts[i + 1];
        const p3 = pts[Math.min(pts.length - 1, i + 2)];
        const c1x = p1[0] + (p2[0] - p0[0]) / 6;
        const c1y = p1[1] + (p2[1] - p0[1]) / 6;
        const c2x = p2[0] - (p3[0] - p1[0]) / 6;
        const c2y = p2[1] - (p3[1] - p1[1]) / 6;
        d += ` C${c1x.toFixed(1)},${c1y.toFixed(1)} ${c2x.toFixed(1)},${c2y.toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)}`;
      }
    } else {
      d = pts.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
    }
    const dots = (s.mark || []).map(([x, y, lbl, dx = 6, dy = -6, anchor = 'start']) => {
      const cx = toX(x), cy = toY(y);
      return `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="3.6" fill="var(--surface)" stroke="${col}" stroke-width="2"/>`
        + (lbl ? `<text x="${(cx + dx).toFixed(1)}" y="${(cy + dy).toFixed(1)}" text-anchor="${anchor}" font-size="11" font-weight="700" fill="${col}" font-family="${FONT}" paint-order="stroke" stroke="var(--surface)" stroke-width="3" stroke-linejoin="round">${esc(lbl)}</text>` : '');
    }).join('');
    const end = pts[pts.length - 1];
    const tag = s.name
      ? `<text x="${Math.min(end[0] + 6, W - 26).toFixed(1)}" y="${Math.max(end[1] - 4, padT + 12).toFixed(1)}" font-size="12" font-weight="700" fill="${col}" font-family="${FONT}">${esc(s.name)}</text>`
      : '';
    return `<path d="${d}" fill="none" stroke="${col}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/>${dots}${tag}`;
  }).join('');

  return `<svg viewBox="0 0 ${W} ${H}" width="100%" style="max-width:${W}px;height:auto;display:block" role="img" aria-label="${esc(spec.title || '物理图像')}">
    <rect x="${padL}" y="${padT}" width="${pw}" height="${ph}" fill="var(--surface-2)" rx="4"/>
    ${grid}
    ${arrow(padL, padT + ph, padL + pw + 12, padT + ph, { color: 'var(--text)', sw: 1.6, size: 6 })}
    ${arrow(padL, padT + ph, padL, padT - 12, { color: 'var(--text)', sw: 1.6, size: 6 })}
    <text x="${padL + pw + 10}" y="${padT + ph + 30}" text-anchor="end" font-size="11.5" font-weight="700" fill="var(--text)" font-family="${FONT}">${esc(spec.xLabel || '')}</text>
    <text x="${padL + 8}" y="${padT - 8}" font-size="11.5" font-weight="700" fill="var(--text)" font-family="${FONT}">${esc(spec.yLabel || '')}</text>
    ${seriesSvg}
  </svg>`;
}

/* ==================== 3. 标准作图范例（8 种） ==================== */

function svgDrawReflect(isPrompt = false) {
  const W = 360, H = 190;
  const ox = 180, oy = 148;
  let hatch = '';
  for (let x = 44; x <= 312; x += 14) {
    hatch += `<line x1="${x}" y1="${oy}" x2="${x - 8}" y2="${oy + 10}" stroke="var(--text-3)" stroke-width="1"/>`;
  }
  const ans = isPrompt ? '' : `
    <line x1="${ox}" y1="24" x2="${ox}" y2="${oy}" stroke="var(--text-3)" stroke-width="1.4" stroke-dasharray="5 4"/>
    ${rightAngle(ox, oy, 1, 0, 0, -1, 9)}
    ${arrow(ox, oy, 278, 46, { color: 'var(--rose)', sw: 2.2, mid: true })}
    <path d="M${ox - 24},${oy - 25} A34,34 0 0,1 ${ox},${oy - 34}" fill="none" stroke="var(--accent)" stroke-width="1.3"/>
    <path d="M${ox},${oy - 34} A34,34 0 0,1 ${ox + 24},${oy - 25}" fill="none" stroke="var(--rose)" stroke-width="1.3"/>
    <text x="${ox}" y="18" text-anchor="middle" font-size="11.5" font-weight="600" fill="var(--text-3)" font-family="${FONT}">法线（虚线）</text>
    <text x="296" y="40" text-anchor="middle" font-size="11.5" font-weight="700" fill="var(--rose)" font-family="${FONT}">反射光线</text>
    <text x="${ox - 22}" y="${oy - 39}" font-size="11" font-weight="700" fill="var(--accent)" font-family="${MONO}">i</text>
    <text x="${ox + 15}" y="${oy - 39}" font-size="11" font-weight="700" fill="var(--rose)" font-family="${MONO}">r</text>`;
  return `<svg viewBox="0 0 ${W} ${H}" width="100%" style="max-width:${W}px;height:auto;display:block" role="img" aria-label="${isPrompt ? '光的反射已知条件底图' : '光的反射标准作图'}">
    <line x1="36" y1="${oy}" x2="324" y2="${oy}" stroke="var(--text)" stroke-width="2.2"/>
    ${hatch}
    ${arrow(82, 46, ox, oy, { color: 'var(--accent)', sw: 2.2, mid: true })}
    <text x="64" y="40" text-anchor="middle" font-size="11.5" font-weight="700" fill="var(--accent)" font-family="${FONT}">入射光线</text>
    ${ans}
    <text x="${ox}" y="${oy + 28}" text-anchor="middle" font-size="11.5" fill="var(--text-2)" font-family="${FONT}">O（入射点）</text>
  </svg>`;
}

function svgDrawMirror(isPrompt = false) {
  const W = 360, H = 190;
  const mx = 180;
  let hatch = '';
  for (let y = 24; y <= 162; y += 12) {
    hatch += `<line x1="${mx}" y1="${y}" x2="${mx + 8}" y2="${y + 7}" stroke="var(--text-3)" stroke-width="1"/>`;
  }
  const ans = isPrompt ? '' : `
    <line x1="92" y1="48" x2="268" y2="48" stroke="var(--text-3)" stroke-width="1.2" stroke-dasharray="4 3"/>
    <line x1="118" y1="138" x2="242" y2="138" stroke="var(--text-3)" stroke-width="1.2" stroke-dasharray="4 3"/>
    ${rightAngle(mx, 48, -1, 0, 0, 1, 8)}
    ${rightAngle(mx, 138, -1, 0, 0, -1, 8)}
    ${arrow(242, 138, 268, 48, { color: 'var(--rose)', sw: 2.2, dash: '6 4' })}
    <text x="272" y="44" font-size="12" font-weight="700" fill="var(--rose)" font-family="${MONO}">A&apos;</text>
    <text x="244" y="154" font-size="12" font-weight="700" fill="var(--rose)" font-family="${MONO}">B&apos;（虚像用虚线）</text>
    <text x="${mx}" y="184" text-anchor="middle" font-size="11" fill="var(--text-3)" font-family="${FONT}">等距 · 垂直 · 虚像</text>`;
  return `<svg viewBox="0 0 ${W} ${H}" width="100%" style="max-width:${W}px;height:auto;display:block" role="img" aria-label="${isPrompt ? '平面镜成像已知条件底图' : '平面镜成像标准作图'}">
    <line x1="${mx}" y1="18" x2="${mx}" y2="170" stroke="var(--text)" stroke-width="2.2"/>
    ${hatch}
    ${arrow(118, 138, 92, 48, { color: 'var(--accent)', sw: 2.4 })}
    <text x="80" y="44" font-size="12" font-weight="700" fill="var(--accent)" font-family="${MONO}">A</text>
    <text x="108" y="154" font-size="12" font-weight="700" fill="var(--accent)" font-family="${MONO}">B</text>
    ${ans}
  </svg>`;
}

function svgDrawLens(isPrompt = false) {
  const W = 380, H = 190;
  const cx = 190, cy = 104, f = 64;
  const ans = isPrompt ? `
    ${arrow(46, 56, cx, 56, { color: 'var(--accent)', sw: 2, mid: true })}
    ${arrow(46, 56, cx, cy, { color: 'var(--ok)', sw: 2, mid: true })}
    ${arrow(46, 56, cx, 142, { color: 'var(--rose)', sw: 2, mid: true })}
    <text x="28" y="44" font-size="11" font-weight="600" fill="var(--text-2)" font-family="${FONT}">画出 3 条入射光线经凸透镜后的折射光线</text>` : `
    ${arrow(46, 56, cx, 56, { color: 'var(--accent)', sw: 2, mid: true })}
    ${arrow(cx, 56, 332, 162, { color: 'var(--accent)', sw: 2, mid: true })}
    ${arrow(46, 56, 332, 151, { color: 'var(--ok)', sw: 2, mid: true })}
    ${arrow(46, 56, cx, 142, { color: 'var(--rose)', sw: 2, mid: true })}
    ${arrow(cx, 142, 332, 142, { color: 'var(--rose)', sw: 2, mid: true })}
    <text x="28" y="46" font-size="11" font-weight="600" fill="var(--accent)" font-family="${FONT}">① 平行→过F</text>
    <text x="268" y="42" font-size="11" font-weight="600" fill="var(--ok)" font-family="${FONT}">② 过O不变向</text>
    <text x="268" y="134" font-size="11" font-weight="600" fill="var(--rose)" font-family="${FONT}">③ 过F→平行</text>`;
  return `<svg viewBox="0 0 ${W} ${H}" width="100%" style="max-width:${W}px;height:auto;display:block" role="img" aria-label="${isPrompt ? '凸透镜三条特殊光线已知条件底图' : '凸透镜三条特殊光线标准作图'}">
    <line x1="20" y1="${cy}" x2="${W - 20}" y2="${cy}" stroke="var(--text-3)" stroke-width="1.2" stroke-dasharray="6 4"/>
    <path d="M${cx},28 Q${cx + 14},${cy} ${cx},176 Q${cx - 14},${cy} ${cx},28 Z" fill="var(--accent-soft)" stroke="var(--text)" stroke-width="1.8"/>
    <circle cx="${cx}" cy="${cy}" r="3" fill="var(--text)"/>
    <circle cx="${cx - f}" cy="${cy}" r="3" fill="var(--text)"/>
    <circle cx="${cx + f}" cy="${cy}" r="3" fill="var(--text)"/>
    <text x="${cx + 6}" y="${cy + 15}" font-size="11" font-weight="700" fill="var(--text)" font-family="${MONO}">O</text>
    <text x="${cx - f - 4}" y="${cy + 16}" font-size="11" font-weight="700" fill="var(--text)" font-family="${MONO}">F</text>
    <text x="${cx + f - 4}" y="${cy + 16}" font-size="11" font-weight="700" fill="var(--text)" font-family="${MONO}">F</text>
    ${ans}
  </svg>`;
}

function svgDrawForce(isPrompt = false) {
  const W = 360, H = 200;
  const ans = isPrompt ? '' : `
    ${arrow(180, 96, 180, 160, { color: 'var(--rose)', sw: 2.3 })}
    ${arrow(180, 96, 154, 38, { color: 'var(--accent)', sw: 2.3 })}
    ${arrow(180, 96, 232, 73, { color: 'var(--ok)', sw: 2.3 })}
    <text x="188" y="156" font-size="12.5" font-weight="700" fill="var(--rose)" font-family="${MONO}">G（竖直向下）</text>
    <text x="92" y="42" font-size="12.5" font-weight="700" fill="var(--accent)" font-family="${MONO}">F支（垂直斜面）</text>
    <text x="236" y="70" font-size="12.5" font-weight="700" fill="var(--ok)" font-family="${MONO}">f（沿斜面向上）</text>`;
  return `<svg viewBox="0 0 ${W} ${H}" width="100%" style="max-width:${W}px;height:auto;display:block" role="img" aria-label="${isPrompt ? '斜面物体已知条件底图' : '斜面物体受力示意图'}">
    <polygon points="48,168 308,168 308,54" fill="var(--surface-2)" stroke="var(--text)" stroke-width="1.8"/>
    <g transform="translate(186,108) rotate(-23.7)">
      <rect x="-26" y="-28" width="52" height="28" rx="3" fill="var(--accent-soft)" stroke="var(--text)" stroke-width="1.6"/>
    </g>
    <circle cx="180" cy="96" r="3.5" fill="var(--text)"/>
    ${ans}
  </svg>`;
}

function svgDrawLever(isPrompt = false) {
  const W = 360, H = 196;
  const ox = 72, oy = 148;
  const ax = 278, ay = 74;
  const ans = isPrompt ? '' : `
    <line x1="${ox}" y1="${oy}" x2="${ax}" y2="${ay}" stroke="var(--ok)" stroke-width="2" stroke-dasharray="5 3"/>
    ${arrow(ax, ay, 256, 18, { color: 'var(--accent)', sw: 2.4 })}
    ${rightAngle(ax, ay, -0.94, 0.34, -0.34, -0.94, 10, 'var(--ok)')}
    <text x="264" y="28" font-size="12" font-weight="700" fill="var(--accent)" font-family="${MONO}">F₁（垂直 OA 向上）</text>
    <text x="150" y="96" font-size="12" font-weight="700" fill="var(--ok)" font-family="${MONO}">最大力臂 l₁ = OA</text>`;
  return `<svg viewBox="0 0 ${W} ${H}" width="100%" style="max-width:${W}px;height:auto;display:block" role="img" aria-label="${isPrompt ? '杠杆最小动力已知条件底图' : '杠杆最小动力与力臂作图'}">
    <line x1="${ox}" y1="${oy}" x2="${ax}" y2="${ay}" stroke="var(--text)" stroke-width="5" stroke-linecap="round"/>
    <polygon points="${ox - 12},${oy + 18} ${ox + 12},${oy + 18} ${ox},${oy}" fill="var(--surface-2)" stroke="var(--text)" stroke-width="1.6"/>
    <circle cx="${ox}" cy="${oy}" r="4" fill="var(--text)"/>
    ${arrow(176, 111, 176, 166, { color: 'var(--rose)', sw: 2.2 })}
    ${ans}
    <text x="${ox - 18}" y="${oy + 4}" font-size="12.5" font-weight="700" fill="var(--text)" font-family="${MONO}">O</text>
    <text x="${ax + 8}" y="${ay + 4}" font-size="12.5" font-weight="700" fill="var(--text)" font-family="${MONO}">A</text>
    <text x="184" y="164" font-size="12" font-weight="700" fill="var(--rose)" font-family="${MONO}">F₂</text>
  </svg>`;
}

function svgDrawPulley(isPrompt = false) {
  const W = 320, H = 220;
  const cx = 148, r1 = 14, r2 = 22;
  const y1 = 64, y2 = 136;
  const ropePath = `M${cx},${y2 - r2} L${cx - r1},${y1} A${r1},${r1} 0 0,1 ${cx + r1},${y1} L${cx + r2},${y2} A${r2},${r2} 0 0,1 ${cx - r2},${y2}`;
  const ans = isPrompt ? '' : `
    <circle cx="${cx}" cy="${y2 - r2}" r="3" fill="var(--accent)"/>
    <path d="${ropePath}" fill="none" stroke="var(--accent)" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/>
    ${arrow(cx - r2, y2, cx - r2, 28, { color: 'var(--accent)', sw: 2.2 })}
    <text x="${cx - r2 - 12}" y="38" text-anchor="end" font-size="12.5" font-weight="700" fill="var(--accent)" font-family="${MONO}">F</text>
    <text x="196" y="162" font-size="11.5" font-weight="700" fill="var(--ok)" font-family="${MONO}">n = 3 段绳承重</text>`;
  return `<svg viewBox="0 0 ${W} ${H}" width="100%" style="max-width:${W}px;height:auto;display:block" role="img" aria-label="${isPrompt ? '滑轮组绕线已知条件底图' : '滑轮组 n=3 最省力绕线作图'}">
    <line x1="68" y1="18" x2="232" y2="18" stroke="var(--text)" stroke-width="3"/>
    <line x1="${cx}" y1="18" x2="${cx}" y2="${y1}" stroke="var(--text)" stroke-width="2"/>
    <circle cx="${cx}" cy="${y1}" r="${r1}" fill="var(--surface-2)" stroke="var(--text)" stroke-width="1.8"/>
    <circle cx="${cx}" cy="${y1}" r="3" fill="var(--text)"/>
    <line x1="${cx}" y1="${y2}" x2="${cx}" y2="174" stroke="var(--text)" stroke-width="2"/>
    <circle cx="${cx}" cy="${y2}" r="${r2}" fill="var(--surface-2)" stroke="var(--text)" stroke-width="1.8"/>
    <circle cx="${cx}" cy="${y2}" r="3" fill="var(--text)"/>
    <rect x="${cx - 22}" y="174" width="44" height="32" rx="4" fill="var(--accent-soft)" stroke="var(--text)" stroke-width="1.6"/>
    <text x="${cx}" y="195" text-anchor="middle" font-size="13" font-weight="700" fill="var(--text)" font-family="${MONO}">G</text>
    ${ans}
    <text x="196" y="68" font-size="11.5" fill="var(--text-2)" font-family="${FONT}">定滑轮</text>
    <text x="196" y="140" font-size="11.5" fill="var(--text-2)" font-family="${FONT}">${isPrompt ? '动滑轮' : '动滑轮（奇动偶定）'}</text>
  </svg>`;
}

function svgDrawCircuit(isPrompt = false) {
  const W = 380, H = 198;
  const ans = isPrompt ? '' : `
    <circle cx="96" cy="30" r="3" fill="var(--rose)"/>
    <polyline points="96,30 96,120 113,120" fill="none" stroke="var(--rose)" stroke-width="2"/>
    <polyline points="151,120 182,120 182,122" fill="none" stroke="var(--rose)" stroke-width="2"/>
    <polyline points="195,134 214,134 214,54" fill="none" stroke="var(--accent)" stroke-width="2"/>
    <circle cx="214" cy="54" r="3" fill="var(--accent)"/>
    <text x="166" y="184" text-anchor="middle" font-size="11" fill="var(--text-2)" font-family="${FONT}">火进开关→尾部，螺旋套→零</text>
    <polyline points="294,122 294,78" fill="none" stroke="var(--ok)" stroke-width="1.8"/>
    <circle cx="294" cy="78" r="3" fill="var(--ok)"/>
    <polyline points="278,151 278,54" fill="none" stroke="var(--accent)" stroke-width="1.8"/>
    <circle cx="278" cy="54" r="3" fill="var(--accent)"/>
    <polyline points="310,151 310,30" fill="none" stroke="var(--rose)" stroke-width="1.8"/>
    <circle cx="310" cy="30" r="3" fill="var(--rose)"/>
    <text x="294" y="184" text-anchor="middle" font-size="11" fill="var(--text-2)" font-family="${FONT}">左零 · 右火 · 上接地</text>`;
  return `<svg viewBox="0 0 ${W} ${H}" width="100%" style="max-width:${W}px;height:auto;display:block" role="img" aria-label="${isPrompt ? '家庭电路接线已知条件底图' : '家庭电路开关灯泡与三孔插座标准接法'}">
    <line x1="56" y1="30" x2="348" y2="30" stroke="var(--rose)" stroke-width="2.2"/>
    <line x1="56" y1="54" x2="348" y2="54" stroke="var(--accent)" stroke-width="2.2"/>
    <line x1="56" y1="78" x2="348" y2="78" stroke="var(--ok)" stroke-width="2" stroke-dasharray="6 3"/>
    <text x="20" y="34" font-size="11.5" font-weight="700" fill="var(--rose)" font-family="${FONT}">火线</text>
    <text x="20" y="58" font-size="11.5" font-weight="700" fill="var(--accent)" font-family="${FONT}">零线</text>
    <text x="20" y="82" font-size="11.5" font-weight="700" fill="var(--ok)" font-family="${FONT}">地线</text>
    <line x1="119" y1="119" x2="144" y2="107" stroke="var(--text)" stroke-width="2.2"/>
    <circle cx="116" cy="120" r="3" fill="var(--surface)" stroke="var(--text)" stroke-width="1.8"/>
    <circle cx="148" cy="120" r="3" fill="var(--surface)" stroke="var(--text)" stroke-width="1.8"/>
    <text x="132" y="138" text-anchor="middle" font-size="11" fill="var(--text-2)" font-family="${FONT}">开关</text>
    <rect x="174" y="126" width="16" height="14" rx="2" fill="var(--surface-2)" stroke="var(--text)" stroke-width="1.5"/>
    <line x1="175" y1="131" x2="189" y2="131" stroke="var(--text-3)" stroke-width="1.2"/>
    <line x1="175" y1="136" x2="189" y2="136" stroke="var(--text-3)" stroke-width="1.2"/>
    <circle cx="182" cy="153" r="13" fill="var(--surface-2)" stroke="var(--text)" stroke-width="1.8"/>
    <path d="M177,140 L177,151 Q182,158 187,151 L187,140" fill="none" stroke="var(--text-2)" stroke-width="1.3"/>
    <circle cx="182" cy="123" r="3" fill="var(--surface)" stroke="var(--text)" stroke-width="1.8"/>
    <circle cx="192" cy="134" r="3" fill="var(--surface)" stroke="var(--text)" stroke-width="1.8"/>
    <text x="182" y="113" text-anchor="middle" font-size="10.5" fill="var(--text-3)" font-family="${FONT}">尾部</text>
    <text x="200" y="150" font-size="10.5" fill="var(--text-3)" font-family="${FONT}">螺旋套</text>
    <rect x="256" y="114" width="76" height="54" rx="8" fill="var(--surface-2)" stroke="var(--border-2)" stroke-width="1.5"/>
    <line x1="294" y1="122" x2="294" y2="134" stroke="var(--ok)" stroke-width="3"/>
    <line x1="274" y1="146" x2="282" y2="156" stroke="var(--accent)" stroke-width="3"/>
    <line x1="314" y1="146" x2="306" y2="156" stroke="var(--rose)" stroke-width="3"/>
    ${ans}
  </svg>`;
}

function svgDrawSolenoid(isPrompt = false) {
  const W = 380, H = 190;
  let backCoils = '';
  let frontCoils = '';
  for (let i = 0; i < 6; i++) {
    const x = 112 + i * 24;
    if (i < 5) {
      backCoils += `<path d="M${x + 12},64 C${x + 18},76 ${x + 20},96 ${x + 24},108" fill="none" stroke="var(--text-3)" stroke-width="1.5" stroke-dasharray="3 3" opacity="0.7"/>`;
    }
    frontCoils += `<path d="M${x},108 C${x + 2},92 ${x + 10},80 ${x + 12},64" fill="none" stroke="var(--accent)" stroke-width="2.4" stroke-linecap="round"/>`;
    if (!isPrompt) frontCoils += arrow(x + 4, 94, x + 9, 76, { color: 'var(--accent)', sw: 1.6, size: 5 });
  }
  const ans = isPrompt ? `
    <polygon points="310,86 330,79 350,86 330,93" fill="var(--surface-2)" stroke="var(--text)" stroke-width="1.4"/>
    <text x="330" y="70" text-anchor="middle" font-size="11" fill="var(--text-3)" font-family="${FONT}">小磁针（标 N/S）</text>` : `
    <text x="84" y="91" text-anchor="middle" font-size="16" font-weight="800" fill="var(--rose)" font-family="${MONO}">N</text>
    <text x="274" y="91" text-anchor="middle" font-size="16" font-weight="800" fill="var(--accent)" font-family="${MONO}">S</text>
    <polygon points="310,86 330,79 330,93" fill="var(--rose)"/>
    <polygon points="350,86 330,79 330,93" fill="var(--surface-2)" stroke="var(--text)" stroke-width="1.3"/>
    <text x="316" y="72" font-size="11" font-weight="700" fill="var(--rose)" font-family="${MONO}">N</text>
    <text x="342" y="72" font-size="11" font-weight="700" fill="var(--text-2)" font-family="${MONO}">S</text>
    <text x="190" y="34" text-anchor="middle" font-size="11.5" fill="var(--text-2)" font-family="${FONT}">右手四指顺电流向上 → 大拇指指左（N 极）</text>`;
  return `<svg viewBox="0 0 ${W} ${H}" width="100%" style="max-width:${W}px;height:auto;display:block" role="img" aria-label="${isPrompt ? '通电螺线管已知条件底图' : '通电螺线管安培定则与小磁针标准作图'}">
    <rect x="104" y="64" width="152" height="44" rx="8" fill="var(--surface-2)" stroke="var(--border-2)" stroke-width="1.6"/>
    ${backCoils}
    <line x1="244" y1="64" x2="244" y2="108" stroke="var(--text-3)" stroke-width="1.5" stroke-dasharray="3 3" opacity="0.7"/>
    <polyline points="244,108 244,150 192,150" fill="none" stroke="var(--text-2)" stroke-width="1.8"/>
    <polyline points="112,108 112,150 168,150" fill="none" stroke="var(--text-2)" stroke-width="1.8"/>
    ${frontCoils}
    <line x1="168" y1="138" x2="168" y2="162" stroke="var(--rose)" stroke-width="2.6"/>
    <line x1="192" y1="143" x2="192" y2="157" stroke="var(--text)" stroke-width="3.6"/>
    <text x="160" y="134" font-size="12" font-weight="800" fill="var(--rose)" font-family="${MONO}">+</text>
    <text x="190" y="134" font-size="12" font-weight="800" fill="var(--text)" font-family="${MONO}">−</text>
    ${ans}
  </svg>`;
}

/* ==================== 统一分发入口 ==================== */
export function renderDiagram(spec) {
  if (!spec || typeof spec !== 'object') return '';
  const isPrompt = spec.mode === 'prompt';
  let svg = '';
  switch (spec.type) {
    case 'ruler': svg = svgRuler(spec); break;
    case 'thermometer': svg = svgThermometer(spec); break;
    case 'dynamometer': svg = svgDynamometer(spec); break;
    case 'cylinder': svg = svgCylinder(spec); break;
    case 'meter': svg = svgMeter(spec); break;
    case 'kwh': svg = svgKwh(spec); break;
    case 'plot': svg = svgPlot(spec); break;
    case 'draw-reflect': svg = svgDrawReflect(isPrompt); break;
    case 'draw-mirror': svg = svgDrawMirror(isPrompt); break;
    case 'draw-lens': svg = svgDrawLens(isPrompt); break;
    case 'draw-force': svg = svgDrawForce(isPrompt); break;
    case 'draw-lever': svg = svgDrawLever(isPrompt); break;
    case 'draw-pulley': svg = svgDrawPulley(isPrompt); break;
    case 'draw-circuit': svg = svgDrawCircuit(isPrompt); break;
    case 'draw-solenoid': svg = svgDrawSolenoid(isPrompt); break;
    default: return '';
  }
  const cap = spec.caption ? `<figcaption class="q-fig-cap">${esc(spec.caption)}</figcaption>` : '';
  return `<figure class="q-fig">${svg}${cap}</figure>`;
}

export const DIAGRAM_CSS = `
.q-fig{margin:12px 0 14px;padding:14px 16px;background:var(--surface-2);border:1px solid var(--border);
  border-radius:var(--r-sm);display:flex;flex-direction:column;align-items:center;gap:8px}
.q-fig svg{max-width:100%;height:auto}
.q-fig-cap{font-size:12px;color:var(--text-3);text-align:center}
/* 作图自查卡 */
.dr-card{background:var(--surface);border:1px solid var(--border);border-radius:var(--r);
  padding:20px 22px;margin-bottom:16px;box-shadow:var(--shadow-1)}
.dr-head{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:10px}
.dr-title{font-size:16px;font-weight:750;margin:0;letter-spacing:-.015em}
.dr-prompt{font-size:14.2px;line-height:1.75;color:var(--text);margin-bottom:14px}
.dr-reveal{margin-top:12px;padding-top:14px;border-top:1px dashed var(--border-2)}
.dr-checks{display:grid;gap:8px;margin:12px 0 14px}
.dr-chk{display:flex;align-items:flex-start;gap:10px;padding:9px 12px;border-radius:var(--r-sm);
  border:1px solid var(--border);background:var(--surface-2);cursor:pointer;font-size:13.5px;
  line-height:1.55;transition:.14s var(--ease)}
.dr-chk:hover{border-color:var(--accent)}
.dr-chk input{margin-top:3px;width:16px;height:16px;accent-color:var(--accent);flex:none}
.dr-chk.miss{border-color:var(--rose);background:var(--rose-soft)}
.dr-chk.hit{border-color:var(--ok);background:var(--ok-soft)}
.dr-pit{font-size:12.5px;color:var(--text-2);background:var(--gold-soft);border-left:3px solid var(--gold);
  padding:9px 12px;border-radius:0 8px 8px 0;margin-bottom:12px;line-height:1.65}
.dr-act{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
.dr-status{font-size:12.5px;font-weight:700;padding:3px 10px;border-radius:var(--r-pill);margin-left:auto}
.dr-status.ok{background:var(--ok-soft);color:var(--ok)}
.dr-status.no{background:var(--rose-soft);color:var(--rose)}
`;
