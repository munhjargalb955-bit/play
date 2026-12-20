/* Bobbin Bay - pure game rules. No DOM, no timers, so the same code runs in the
   browser and in tools/sim.cjs (economy simulator). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./data.js'));
  else { root.BB = root.BB || {}; root.BB.logic = factory(root.BB.data); }
})(typeof self !== 'undefined' ? self : this, function (D) {
  'use strict';
  var K = D.K, SAVE_VERSION = 1;

  var fishById = {}, fishByArea = [[], [], [], [], []], upById = {}, perkById = {};
  D.FISH.forEach(function (f) { fishById[f.id] = f; fishByArea[f.area].push(f); });
  D.UPGRADES.forEach(function (u) { upById[u.id] = u; });
  D.PERKS.forEach(function (p) { perkById[p.id] = p; });

  function newState() {
    return {
      v: SAVE_VERSION, seen: 0,
      coins: 0, run: 0, all: 0,
      area: 0, areas: 1, rod: 0, baits: 1, bait: 0,
      up: { quick: 0, haggle: 0, luck: 0, auto: 0, basket: 0, mouse: 0, twin: 0 },
      perks: { gold: 0, swift: 0, clover: 0, start: 0, nap: 0, shine: 0, timing: 0 },
      threads: 0, threadsAll: 0, prestiges: 0,
      book: {}, pity: [0, 0, 0, 0, 0],
      basket: [], streak: 0, boost: 0,
      goal: 0,
      stats: { casts: 0, catches: 0, sells: 0, perfect: 0, bestStreak: 0, gifts: 0, time: 0, glitter: 0, runTime: 0,
               rar: [0, 0, 0, 0, 0] },
      opts: { mute: false, music: true, sfx: true },
      tut: 0
    };
  }

  function num(v, def, min, max) {
    v = typeof v === 'number' && isFinite(v) ? v : def;
    if (min !== undefined && v < min) v = min;
    if (max !== undefined && v > max) v = max;
    return v;
  }
  function int(v, def, min, max) { return Math.floor(num(v, def, min, max)); }

  /* Rebuild a clean state from whatever was stored; unknown or broken fields fall back. */
  function sanitize(raw) {
    var s = newState();
    if (!raw || typeof raw !== 'object') return s;
    var MAX = 1e300, k;
    s.seen = num(raw.seen, 0, 0);
    s.coins = num(raw.coins, 0, 0, MAX); s.run = num(raw.run, 0, 0, MAX); s.all = num(raw.all, 0, 0, MAX);
    s.areas = int(raw.areas, 1, 1, D.AREAS.length); s.area = int(raw.area, 0, 0, s.areas - 1);
    s.rod = int(raw.rod, 0, 0, D.RODS.length - 1);
    s.baits = int(raw.baits, 1, 1, D.BAITS.length); s.bait = int(raw.bait, 0, 0, s.baits - 1);
    for (k in s.up) s.up[k] = int(raw.up && raw.up[k], 0, 0, upById[k].max);
    for (k in s.perks) s.perks[k] = int(raw.perks && raw.perks[k], 0, 0, perkById[k].max);
    s.threads = int(raw.threads, 0, 0, MAX); s.threadsAll = int(raw.threadsAll, 0, 0, MAX);
    s.prestiges = int(raw.prestiges, 0, 0, 1e9);
    D.FISH.forEach(function (f) {
      var b = raw.book && raw.book[f.id];
      if (b && b.n > 0) s.book[f.id] = { n: int(b.n, 1, 1), big: num(b.big, 1, 0, 99), g: int(b.g, 0, 0), isNew: !!b.isNew };
    });
    for (k = 0; k < 5; k++) s.pity[k] = int(raw.pity && raw.pity[k], 0, 0, 1e6);
    if (Array.isArray(raw.basket)) raw.basket.slice(0, 200).forEach(function (b) {
      if (b && fishById[b.id]) s.basket.push({ id: b.id, v: num(b.v, 1, 0, MAX), g: b.g ? 1 : 0 });
    });
    s.streak = int(raw.streak, 0, 0, 1e6); s.boost = num(raw.boost, 0, 0, 600);
    s.goal = int(raw.goal, 0, 0, D.GOALS.length);
    for (k in s.stats) if (k !== 'rar') s.stats[k] = num(raw.stats && raw.stats[k], 0, 0, MAX);
    for (k = 0; k < 5; k++) s.stats.rar[k] = int(raw.stats && raw.stats.rar && raw.stats.rar[k], 0, 0);
    for (k in s.opts) if (raw.opts && typeof raw.opts[k] === 'boolean') s.opts[k] = raw.opts[k];
    s.tut = int(raw.tut, 0, 0, 99);
    return s;
  }

  function pageDone(s, a) { return fishByArea[a].every(function (f) { return s.book[f.id]; }); }
  function pagesDone(s) { var n = 0; for (var a = 0; a < 5; a++) if (pageDone(s, a)) n++; return n; }
  function speciesCount(s) { return Object.keys(s.book).length; }
  function masteryStars(n) { var c = 0; D.MASTERY.forEach(function (m) { if (n >= m) c++; }); return c; }

  /* Everything that modifies fishing, in one place. */
  function derive(s) {
    var bait = D.BAITS[s.bait], rod = D.RODS[s.rod], page = { sell: 0, speed: 0, luck: 0 };
    for (var a = 0; a < 5; a++) if (pageDone(s, a)) page[D.AREAS[a].bonus.type] += D.AREAS[a].bonus.v;
    var d = {};
    d.speed = (1 + upById.quick.per * s.up.quick) * (1 + rod.spd) * (1 + bait.speed) *
              (1 + page.speed) * (1 + perkById.swift.per * s.perks.swift);
    d.luck = upById.luck.per * s.up.luck + bait.luck + page.luck + perkById.clover.per * s.perks.clover;
    d.catchMult = rod.val * (1 + bait.val);
    d.sell = (1 + upById.haggle.per * s.up.haggle) * (1 + page.sell) *
             (1 + perkById.gold.per * s.perks.gold) * (1 + K.threadSell * s.threadsAll);
    d.auto = s.up.auto > 0;
    d.rest = K.autoRest * Math.pow(K.autoRestStep, Math.max(0, s.up.auto - 1));
    d.hook = K.autoHook * Math.pow(0.96, Math.max(0, s.up.auto - 1));
    d.basket = K.basketStart + upById.basket.per * s.up.basket;
    d.mouse = s.up.mouse > 0;
    d.twin = upById.twin.per * s.up.twin;
    d.glitter = Math.min(0.5, (K.glitterChance + perkById.shine.per * s.perks.shine) * bait.glit);
    d.perfect = K.perfectMult + perkById.timing.per * s.perks.timing;
    d.capH = K.offCapH + perkById.nap.per * s.perks.nap;
    d.eff = K.offEff + 0.1 * s.perks.nap;
    d.anim = Math.min(2.6, Math.sqrt(d.speed));   // cast and reel animations speed up too
    return d;
  }

  function rarityWeights(luck) {
    var w = D.RARITY.map(function (r, i) { return r.weight * Math.pow(1 + luck, i * K.luckPow); });
    var sum = w.reduce(function (a, b) { return a + b; }, 0);
    return w.map(function (x) { return x / sum; });
  }

  function waitTime(s, d) { return D.AREAS[s.area].wait / d.speed; }

  /* Average buttons for one fish (before boost, perfect and twin hooks). */
  function avgFish(s, d, area) {
    var w = rarityWeights(d.luck), list = fishByArea[area === undefined ? s.area : area], by = [0, 0, 0, 0, 0], n = [0, 0, 0, 0, 0], v = 0;
    list.forEach(function (f) {
      var b = s.book[f.id];
      by[f.r] += f.f * (1 + 0.1 * masteryStars(b ? b.n : 0)); n[f.r]++;
    });
    for (var i = 0; i < 5; i++) v += w[i] * D.RARITY[i].mult * by[i] / n[i];
    return v * D.AREAS[area === undefined ? s.area : area].base * d.catchMult * d.sell * (1 + d.glitter * (K.glitterMult - 1));
  }

  function autoCycle(s, d) { return (K.castTime + K.reelTime) / d.anim + waitTime(s, d) + d.hook + d.rest; }

  /* Idle income per second with the helper fishing alone. */
  function idleRate(s, d) {
    d = d || derive(s);
    if (!d.auto) return 0;
    return avgFish(s, d) * (1 + d.twin) / autoCycle(s, d);
  }
  /* Used for errand / yarn ball rewards so that they scale before auto-fishing is owned too. */
  function refRate(s, d) {
    d = d || derive(s);
    return avgFish(s, d) * (1 + d.twin) / ((K.castTime + K.reelTime) / d.anim + waitTime(s, d) + d.hook + (d.auto ? d.rest : 1.2));
  }

  function rollCatch(s, d, rng) {
    rng = rng || Math.random;
    var a = s.area, w = rarityWeights(d.luck), x = rng(), r = 0;
    while (r < 4 && x >= w[r]) { x -= w[r]; r++; }
    if (s.pity[a] + 1 >= K.pity) r = 4;                       // a legendary is never further than K.pity fish away
    var pool = fishByArea[a].filter(function (f) { return f.r === r; });
    // Kind nudge: an undiscovered fish of that rarity is twice as likely as a known one.
    var tot = 0, ws = pool.map(function (f) { var q = s.book[f.id] ? 1 : 2; tot += q; return q; });
    var y = rng() * tot, i = 0;
    while (i < pool.length - 1 && y >= ws[i]) { y -= ws[i]; i++; }
    var f = pool[i], u = (rng() + rng() + rng()) / 3;
    var size = 0.6 + u * 0.8; if (rng() < 0.04) size *= 1.35;  // average about 1.0
    return { id: f.id, r: r, size: size, g: rng() < d.glitter ? 1 : 0 };
  }

  function catchValue(s, d, c, perfectMult) {
    var f = fishById[c.id], b = s.book[c.id];
    return D.AREAS[f.area].base * D.RARITY[f.r].mult * f.f * c.size * d.catchMult *
      (1 + 0.1 * masteryStars(b ? b.n : 0)) * (c.g ? K.glitterMult : 1) * (perfectMult || 1);
  }

  /* Put a caught fish in the basket and the book. Returns what was special about it. */
  function land(s, d, c, perfectMult) {
    var f = fishById[c.id], v = catchValue(s, d, c, perfectMult), b = s.book[c.id], out = { v: v, first: !b, star: 0, record: false, page: false };
    var before = b ? masteryStars(b.n) : 0;
    if (!b) b = s.book[c.id] = { n: 0, big: 0, g: 0, isNew: true };
    b.n++; if (c.size > b.big) { out.record = b.n > 1; b.big = c.size; } if (c.g) { b.g++; s.stats.glitter++; }
    out.star = masteryStars(b.n) > before ? masteryStars(b.n) : 0;
    s.pity[f.area] = f.r === 4 ? 0 : s.pity[f.area] + 1;
    s.stats.catches++; s.stats.rar[f.r]++;
    s.basket.push({ id: c.id, v: v, g: c.g });
    if (out.first && pageDone(s, f.area)) out.page = true;
    return out;
  }

  function basketValue(s, d) {
    d = d || derive(s);
    return s.basket.reduce(function (a, b) { return a + b.v; }, 0) * d.sell;
  }
  function earn(s, v) { s.coins += v; s.run += v; s.all += v; }
  function sellAll(s, d) {
    var v = basketValue(s, d), n = s.basket.length;
    if (!n) return { v: 0, n: 0 };
    s.basket.length = 0; s.stats.sells++; earn(s, v);
    return { v: v, n: n };
  }

  function upCost(id, lvl) { var u = upById[id]; return Math.ceil(u.cost * Math.pow(u.grow, lvl)); }
  /* Price of n levels, limited by max level and (for 'max') by the wallet. */
  function upBulk(s, id, want) {
    var u = upById[id], lvl = s.up[id], cost = 0, n = 0, limit = want === 'max' ? 999 : want;
    while (n < limit && lvl + n < u.max) {
      var c = upCost(id, lvl + n);
      if (want === 'max' && n > 0 && cost + c > s.coins) break;
      cost += c; n++;
    }
    return { n: n, cost: cost };
  }
  function buyUp(s, id, want) {
    var b = upBulk(s, id, want || 1);
    if (!b.n || s.coins < b.cost) return 0;
    s.coins -= b.cost; s.up[id] += b.n; return b.n;
  }
  function buyRod(s) {
    var r = D.RODS[s.rod + 1]; if (!r || s.coins < r.cost) return false;
    s.coins -= r.cost; s.rod++; return true;
  }
  function buyBait(s) {
    var b = D.BAITS[s.baits]; if (!b || s.coins < b.cost) return false;
    s.coins -= b.cost; s.bait = s.baits; s.baits++; return true;
  }
  function buyArea(s) {
    var a = D.AREAS[s.areas]; if (!a || s.coins < a.cost) return false;
    s.coins -= a.cost; s.area = s.areas; s.areas++; return true;
  }
  function perkCost(id, lvl) { var p = perkById[id]; return p.cost + p.step * lvl; }
  function buyPerk(s, id) {
    var p = perkById[id], l = s.perks[id]; if (l >= p.max) return false;
    var c = perkCost(id, l); if (s.threads < c) return false;
    s.threads -= c; s.perks[id]++; return true;
  }

  function threadsFor(run) { var t = Math.floor(K.threadMin * Math.pow(run / K.threadDiv, K.threadPow)); return run >= K.threadDiv ? t : 0; }
  /* Run earnings needed for t threads (for the progress bar). */
  function runForThreads(t) { return t <= K.threadMin ? K.threadDiv : K.threadDiv * Math.pow(t / K.threadMin, 1 / K.threadPow); }

  function startBonus(lvl) { return lvl > 0 ? { coins: 300 * Math.pow(9, lvl - 1), auto: 1 + lvl, basket: lvl, mouse: 1 } : null; }
  function prestige(s) {
    var t = threadsFor(s.run); if (t < 1) return 0;
    s.threads += t; s.threadsAll += t; s.prestiges++;
    var f = newState();
    ['coins', 'run', 'area', 'areas', 'rod', 'baits', 'bait', 'up', 'basket', 'streak'].forEach(function (k) { s[k] = f[k]; });
    s.stats.runTime = 0;
    applyStart(s);
    return t;
  }
  function applyStart(s) {
    var b = startBonus(s.perks.start); if (!b) return;
    s.coins = Math.max(s.coins, b.coins);
    s.up.auto = Math.max(s.up.auto, b.auto); s.up.basket = Math.max(s.up.basket, b.basket); s.up.mouse = 1;
  }

  /* Offline / away earnings. secs is already wall-clock time away. */
  function offline(s, secs) {
    var d = derive(s), cap = d.capH * 3600, used = Math.min(Math.max(0, secs), cap);
    if (!d.auto || secs < K.offMinSec) return null;
    var v = idleRate(s, d) * used * d.eff;
    return { v: v, secs: secs, used: used, capped: secs > cap, fish: Math.floor(used * d.eff * (1 + d.twin) / autoCycle(s, d)), capH: d.capH, eff: d.eff };
  }

  function goalProgress(s, g) {
    switch (g.t) {
      case 'catch': return s.stats.catches;
      case 'sell': return s.stats.sells;
      case 'up': return s.up[g.k];
      case 'rod': return s.rod;
      case 'bait': return s.baits - 1;
      case 'area': return s.areas - 1;
      case 'perfect': return s.stats.perfect;
      case 'streak': return s.stats.bestStreak;
      case 'species': return speciesCount(s);
      case 'rarity': return s.stats.rar.slice(g.r).reduce(function (a, b) { return a + b; }, 0);
      case 'gift': return s.stats.gifts;
      case 'glitter': return s.stats.glitter;
      case 'page': return pagesDone(s);
      case 'prestige': return s.prestiges;
    }
    return 0;
  }
  function goal(s) {
    var g = D.GOALS[s.goal]; if (!g) return null;
    var p = goalProgress(s, g);
    return { text: g.text, have: Math.min(p, g.n), need: g.n, done: p >= g.n, reward: Math.ceil(Math.max(g.min, refRate(s) * 25)) };
  }
  function claimGoal(s) {
    var g = goal(s); if (!g || !g.done) return 0;
    earn(s, g.reward); s.goal++; return g.reward;
  }

  var SUF = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'No', 'Dc'];
  function fmt(v) {
    if (!isFinite(v)) return '\u221e';
    if (v < 10) return (Math.floor(v * 10) / 10).toString();
    if (v < 10000) return Math.floor(v).toLocaleString('en-US');
    var e = Math.min(SUF.length - 1, Math.floor(Math.log10(v) / 3 + 1e-9)), x = v / Math.pow(1000, e);
    if (x >= 1000 && e === SUF.length - 1) return v.toExponential(2).replace('+', '');
    var t = x >= 100 ? Math.floor(x) : x >= 10 ? Math.floor(x * 10) / 10 : Math.floor(x * 100) / 100;
    return t + SUF[e];
  }
  function fmtTime(sec) {
    sec = Math.max(0, Math.floor(sec));
    var h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60), s = sec % 60;
    if (h >= 24) return Math.floor(h / 24) + 'd ' + (h % 24) + 'h';
    return h ? h + 'h ' + m + 'm' : m ? m + 'm ' + s + 's' : s + 's';
  }

  return {
    SAVE_VERSION: SAVE_VERSION, fishById: fishById, fishByArea: fishByArea, upById: upById, perkById: perkById,
    newState: newState, sanitize: sanitize, derive: derive, rarityWeights: rarityWeights, waitTime: waitTime,
    avgFish: avgFish, autoCycle: autoCycle, idleRate: idleRate, refRate: refRate,
    rollCatch: rollCatch, catchValue: catchValue, land: land, basketValue: basketValue, earn: earn, sellAll: sellAll,
    upCost: upCost, upBulk: upBulk, buyUp: buyUp, buyRod: buyRod, buyBait: buyBait, buyArea: buyArea,
    perkCost: perkCost, buyPerk: buyPerk, threadsFor: threadsFor, runForThreads: runForThreads, startBonus: startBonus, prestige: prestige,
    offline: offline, goal: goal, claimGoal: claimGoal,
    pageDone: pageDone, pagesDone: pagesDone, speciesCount: speciesCount, masteryStars: masteryStars,
    fmt: fmt, fmtTime: fmtTime
  };
});
