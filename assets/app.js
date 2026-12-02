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

  /* ---------- 选项/填空的判题 ---------- */
  P.judgeSel = function (q, picked) { return picked === q.ans; };
  P.judgeFill = function (q, input) {
    var val = String(input == null ? '' : input).trim()
      .replace(/[，,]/g, '').replace(/\s+/g, '').replace(/[−–—]/g, '-');
    var targets = (q.ans || []).map(function (a) {
      return String(a).trim().replace(/\s+/g, '').replace(/[−–—]/g, '-');
    });
    return targets.indexOf(val) !== -1;
  };
})();
