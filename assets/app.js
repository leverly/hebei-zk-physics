/* ==========================================================
   前端共享逻辑：本地存储 / 判分 / 错题本 / 诊断
   纯前端，localStorage 持久化，file:// 可直接打开
   ========================================================== */
(function () {
  var P = window.PHY = window.PHY || {};

  var K = {
    stats: 'hbzk-phy-stats-v1',   // { [qid]: { seen, ok, wrong, last } }
    wrong: 'hbzk-phy-wrong-v1',   // { [qid]: { streak, added, lastWrong } }
  };

  function load(k, d) {
    try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : d; }
    catch (e) { return d; }
  }
  function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }

  /* ---------- 作答统计 ---------- */
  P.stats = function () { return load(K.stats, {}); };
  P.statOf = function (qid) {
    var s = load(K.stats, {})[qid];
    return s || { seen: 0, ok: 0, wrong: 0, last: 0 };
  };
  P.record = function (qid, ok) {
    var s = load(K.stats, {});
    var r = s[qid] || { seen: 0, ok: 0, wrong: 0, last: 0 };
    r.seen++; r.last = Date.now();
    if (ok) r.ok++; else r.wrong++;
    s[qid] = r; save(K.stats, s);
    return r;
  };
  /* ---------- 今日进度 ----------
     stats 只存 seen/ok/wrong/last（累计 + 最近一次时间戳），没有按天分桶，
     所以**不能**算出「今天对了几题」。这里只报可派生的四个数：
       today   = 最后一次作答落在今天的题目数
       covered = 做过的不同题目数（去重）
       seen/ok = 累计作答次数与答对次数
     宁可少报，也不编一个算不出来的数。 */
  P.todayStats = function () {
    var st = load(K.stats, {});
    var now = new Date();
    var start = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    var today = 0, covered = 0, seen = 0, ok = 0;
    Object.keys(st).forEach(function (qid) {
      var s = st[qid];
      if (s.last >= start) today++;
      if ((s.seen || 0) > 0) covered++;
      seen += s.seen || 0; ok += s.ok || 0;
    });
    return { today: today, covered: covered, seen: seen, ok: ok, rate: seen ? ok / seen : 0 };
  };

  P.resetAll = function () {
    try { localStorage.removeItem(K.stats); localStorage.removeItem(K.wrong); } catch (e) {}
  };

  /* ---------- 错题本 ----------
     规则（与英语站一致）：连续答对 3 次才移出。 */
  P.wrongAll = function () { return load(K.wrong, {}); };
  P.wrongCount = function () { return Object.keys(load(K.wrong, {})).length; };
  P.isWrong = function (qid) { return !!load(K.wrong, {})[qid]; };
  P.markWrong = function (qid) {
    var w = load(K.wrong, {});
    var r = w[qid] || { streak: 0, added: Date.now(), lastWrong: 0 };
    r.streak = 0; r.lastWrong = Date.now();
    if (!r.added) r.added = Date.now();
    w[qid] = r; save(K.wrong, w);
    return r;
  };
  P.markRight = function (qid) {
    var w = load(K.wrong, {});
    if (!w[qid]) return null;
    w[qid].streak = (w[qid].streak || 0) + 1;
    if (w[qid].streak >= 3) { delete w[qid]; save(K.wrong, w); return 'mastered'; }
    save(K.wrong, w);
    return w[qid].streak;
  };
  P.clearWrong = function () { save(K.wrong, {}); };

  /* ---------- 二维诊断 ----------
     输入：题目记录 + 考点表
     输出：按考点的掌握度、按能力点的掌握度
     防护：rate 一律夹在 [0,1]。历史数据可能被污染（比如导入的旧档案里
     ok 记成了累计次数而非 0/1），不夹的话会出现「120%」这种页面。 */
  P.diagnose = function (questions, topics, capName) {
    var st = load(K.stats, {});
    var byTopic = {}, byCap = {};

    var clampRate = function (ok, seen) {
      if (!seen) return 0;
      var r = ok / seen;
      if (!isFinite(r) || r < 0) return 0;
      return r > 1 ? 1 : r;
    };

    questions.forEach(function (q) {
      var s = st[q.id];
      if (!s) return;
      if (!byTopic[q.topic]) byTopic[q.topic] = { seen: 0, ok: 0, caps: {} };
      var t = byTopic[q.topic];
      t.seen += s.seen; t.ok += s.ok;
      if (!t.caps[q.cap]) t.caps[q.cap] = { seen: 0, ok: 0 };
      t.caps[q.cap].seen += s.seen;
      t.caps[q.cap].ok += s.ok;

      if (!byCap[q.cap]) byCap[q.cap] = { seen: 0, ok: 0, name: capName[q.cap] || q.cap };
      byCap[q.cap].seen += s.seen; byCap[q.cap].ok += s.ok;
    });

    function tier(seen, ok) {
      if (seen < 2) return 'insufficient';
      var r = clampRate(ok, seen);
      if (r < 0.6) return 'weak';
      if (r < 0.85) return 'shaky';
      return 'solid';
    }

    var topicRows = Object.keys(byTopic).map(function (id) {
      var t = byTopic[id], meta = topics.find(function (x) { return x.id === id; }) || {};
      return {
        id: id, name: meta.name || id, theme: meta.theme || '',
        seen: t.seen, ok: t.ok, rate: clampRate(t.ok, t.seen),
        tier: tier(t.seen, t.ok), caps: t.caps,
      };
    }).sort(function (a, b) {
      var o = { weak: 0, shaky: 1, insufficient: 2, solid: 3 };
      return (o[a.tier] - o[b.tier]) || (a.rate - b.rate);
    });

    var capRows = Object.keys(byCap).map(function (k) {
      var c = byCap[k];
      return {
        key: k, name: c.name, seen: c.seen, ok: c.ok,
        rate: clampRate(c.ok, c.seen), tier: tier(c.seen, c.ok),
      };
    }).sort(function (a, b) {
      var o = { weak: 0, shaky: 1, insufficient: 2, solid: 3 };
      return (o[a.tier] - o[b.tier]) || (a.rate - b.rate);
    });

    return { topics: topicRows, caps: capRows, totalSeen: Object.keys(st).length };
  };

  /* ---------- 工具 ---------- */
  P.esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };
  P.pct = function (r) { return r == null ? '—' : Math.round(r * 100) + '%'; };
  P.tierName = function (t) {
    return { weak: '待补', shaky: '不稳', insufficient: '样本不足', solid: '已稳' }[t] || t;
  };
  P.tierCls = function (t) {
    return { weak: 'rose', shaky: 'gold', insufficient: 'mute', solid: 'ok' }[t] || 'mute';
  };

  /* ---------- 选项/填空的判题与归一化 ---------- */
  var SUP_MAP = {
    '⁰': '0', '¹': '1', '²': '2', '³': '3', '⁴': '4',
    '⁵': '5', '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9',
    '⁻': '-', '⁺': '+'
  };
  var SUB_MAP = {
    '₀': '0', '₁': '1', '₂': '2', '₃': '3', '₄': '4',
    '₅': '5', '₆': '6', '₇': '7', '₈': '8', '₉': '9'
  };
  P.normBlank = function (s) {
    var str = String(s == null ? '' : s).trim();
    // 全角 ASCII 转半角
    str = str.replace(/[\uFF01-\uFF5E]/g, function (ch) {
      return String.fromCharCode(ch.charCodeAt(0) - 0xFEE0);
    });
    // 下标数字转普通数字（如 m₁ -> m1）
    str = str.replace(/[₀₁₂₃₄₅₆₇₈₉]/g, function (ch) { return SUB_MAP[ch] || ch; });
    // 上标数字序列转 ^...（如 10⁵ -> 10^5, 10⁻⁴ -> 10^-4）
    str = str.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁻⁺]+/g, function (seq) {
      var out = '^';
      for (var i = 0; i < seq.length; i++) out += SUP_MAP[seq[i]] || seq[i];
      return out;
    });
    return str
      .replace(/[，,\s]/g, '')
      .replace(/[−–—－]/g, '-')
      .replace(/[×✕✖·•]/g, '*');
  };

  P.parseNum = function (raw) {
    var s = P.normBlank(raw);
    if (!s) return NaN;
    var m = /^([+-]?\d+(?:\.\d+)?)[*xX]10\^([+-]?\d+)$/.exec(s);
    if (m) return parseFloat(m[1]) * Math.pow(10, parseInt(m[2], 10));
    m = /^([+-])?10\^([+-]?\d+)$/.exec(s);
    if (m) return (m[1] === '-' ? -1 : 1) * Math.pow(10, parseInt(m[2], 10));
    if (/^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/.test(s)) return Number(s);
    m = /^([+-]?\d+(?:\.\d+)?)\/([+-]?\d+(?:\.\d+)?)$/.exec(s);
    if (m) {
      var d = parseFloat(m[2]);
      return d !== 0 ? parseFloat(m[1]) / d : NaN;
    }
    return NaN;
  };

  P.matchBlank = function (expected, userInput) {
    var cands = Array.isArray(expected) ? expected : [expected];
    var nu = P.normBlank(userInput);
    if (!nu) return false;
    for (var i = 0; i < cands.length; i++) {
      var nt = P.normBlank(cands[i]);
      if (!nt) continue;
      if (nt.toLowerCase() === nu.toLowerCase()) return true;
      var bothPct = /%$/.test(nt) && /%$/.test(nu);
      var tn = P.parseNum(bothPct ? nt.slice(0, -1) : nt);
      var un = P.parseNum(bothPct ? nu.slice(0, -1) : nu);
      if (isFinite(tn) && isFinite(un)) {
        var tol = Math.max(1e-9, Math.abs(tn) * 1e-6);
        if (Math.abs(tn - un) <= tol) return true;
      }
    }
    return false;
  };

  P.formatAns = function (q) {
    if (!q) return '';
    if (q.form === 'sel') return 'ABCD'[q.ans];
    var ans = q.ans || [];
    var primary = function (a) { return Array.isArray(a) ? a[0] : String(a); };
    if (ans.length <= 1) return ans.length ? primary(ans[0]) : '';
    return ans.map(function (a, i) { return '第 ' + (i + 1) + ' 空：' + primary(a); }).join('；');
  };

  P.judgeSel = function (q, picked) { return picked === q.ans; };
  P.judgeFillDetail = function (q, inputs) {
    var ans = q.ans || [];
    var arr = Array.isArray(inputs) ? inputs : [inputs];
    if (q.unordered && ans.length > 1) {
      var used = ans.map(function () { return false; });
      var perBlank = ans.map(function (_, i) {
        var val = arr[i] == null ? '' : arr[i];
        for (var j = 0; j < ans.length; j++) {
          if (!used[j] && P.matchBlank(ans[j], val)) {
            used[j] = true;
            return true;
          }
        }
        return false;
      });
      return { ok: ans.length > 0 && perBlank.every(Boolean), perBlank: perBlank };
    }
    var perBlank = ans.map(function (exp, i) {
      return P.matchBlank(exp, arr[i] == null ? '' : arr[i]);
    });
    return { ok: ans.length > 0 && perBlank.every(Boolean), perBlank: perBlank };
  };
  P.judgeFill = function (q, inputs) {
    return P.judgeFillDetail(q, inputs).ok;
  };
  P.findFillTrap = function (q, vals, perBlank) {
    if (!q || !q.traps) return '';
    var keys = Object.keys(q.traps);
    var arr = Array.isArray(vals) ? vals : [vals];
    for (var i = 0; i < arr.length; i++) {
      if (perBlank && perBlank[i]) continue;
      var v = arr[i];
      if (!v) continue;
      for (var j = 0; j < keys.length; j++) {
        var k = keys[j];
        var m = /^(\d+):(.*)$/.exec(k);
        if (m) {
          if (parseInt(m[1], 10) !== i) continue;
          if (P.matchBlank(m[2], v)) return q.traps[k];
        } else if (P.matchBlank(k, v)) {
          return q.traps[k];
        }
      }
    }
    return '';
  };
})();
