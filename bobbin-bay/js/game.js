/* Bobbin Bay - the fishing loop. Cast, wait, bite, reel, land. Runs on game time only:
   update(dt) is never called while paused, so nothing can tick in the background. */
(function (BB) {
  'use strict';
  var D = BB.data, L = BB.logic, K = D.K;
  var handlers = {};

  var G = {
    s: L.newState(), d: null, started: false, time: 0,
    phase: 'idle', t: 0, dur: 0, rest: 0,
    haul: [],            // fish on the hook, rolled when the line lands
    quality: 'ok',       // ok | perfect | early
    wiggle: 0, lastWiggle: -9, lastTouch: -99,
    gift: null, giftIn: 45,
    buff: null,          // {type: 'frenzy' | 'luck', left, total}
    dirty: true          // something structural changed: rebuild the panel
  };

  function on(ev, fn) { (handlers[ev] = handlers[ev] || []).push(fn); }
  function emit(ev, data) { (handlers[ev] || []).forEach(function (fn) { fn(data); }); }

  function refresh() {
    var d = L.derive(G.s);
    if (G.buff && G.buff.type === 'frenzy') { d.speed *= 3; d.anim = Math.min(2.6, Math.sqrt(d.speed)); }
    if (G.buff && G.buff.type === 'luck') d.luck += 3;
    G.d = d; return d;
  }
  function setPhase(p, dur) { G.phase = p; G.t = 0; G.dur = dur || 0; emit('phase', p); }
  function basketFull() { return G.s.basket.length >= G.d.basket; }

  function cast() {
    if (G.phase !== 'idle') return false;
    if (basketFull()) { if (G.d.mouse) sell(true); else { emit('full'); return false; } }
    G.s.stats.casts++; setPhase('cast', K.castTime / G.d.anim); return true;
  }
  function startWait() {
    var s = G.s, d = G.d, n = Math.random() < d.twin ? 2 : 1, i;
    G.haul = []; for (i = 0; i < n; i++) G.haul.push(L.rollCatch(s, d));
    var w = L.waitTime(s, d) * (0.7 + Math.random() * 0.6);
    if (s.stats.catches === 0) w = Math.min(w, 2.2);               // the very first fish is quick
    setPhase('wait', w);
  }
  function hook(quality) {
    G.quality = quality; var s = G.s;
    if (quality === 'perfect') { s.streak++; s.stats.perfect++; s.stats.bestStreak = Math.max(s.stats.bestStreak, s.streak); }
    else if (quality === 'early' || G.time - G.lastTouch < 0.5) s.streak = 0;   // the helper's own catches leave the streak alone
    emit('hook', quality); setPhase('reel', K.reelTime / G.d.anim);
  }
  function land() {
    var s = G.s, d = G.d, pm = G.quality === 'perfect' ? d.perfect + K.streakStep * Math.min(K.streakMax, s.streak) : 1, copies = s.boost > 0 ? 2 : 1, best = null, total = 0, count = 0;
    G.haul.forEach(function (c) {
      for (var i = 0; i < copies; i++) {
        var r = L.land(s, d, c, pm); r.c = c; r.fish = L.fishById[c.id]; total += r.v * d.sell; count++;
        if (!best || (r.first && !best.first) || (r.first === best.first && c.r > best.c.r)) best = r;   // a discovery beats everything
        if (r.first) emit('discover', r); else if (r.star) emit('star', r);
        if (r.page) emit('page', r.fish.area);
      }
    });
    G.d = refresh();
    emit('land', { best: best, total: total, count: count, quality: G.quality, copies: copies });
    G.haul = []; G.rest = d.auto ? d.rest : 0; setPhase('idle');
    if (d.mouse && basketFull()) sell(true);
    G.dirty = G.dirty || !!(best && (best.first || best.star));
  }
  function sell(auto) {
    if (!G.s.basket.length) return 0;
    var r = L.sellAll(G.s, G.d); emit('sell', { v: r.v, n: r.n, auto: !!auto }); return r.v;
  }

  /* The one player action: tap the water, press CAST or hit Space. */
  function act() {
    if (!G.started) return;
    var idle = G.time - G.lastTouch; G.lastTouch = G.time;
    if (G.phase === 'idle') { G.rest = 0; cast(); return; }
    if (G.phase === 'wait') {
      if (G.time - G.lastWiggle >= K.wiggleGap) { G.lastWiggle = G.time; G.wiggle = 1; G.t = Math.min(G.dur, G.t + K.wiggle); emit('wiggle'); }
      return;
    }
    if (G.phase === 'bite' && idle >= 0.05) hook(G.t < K.perfectFrom ? 'early' : G.t <= K.perfectTo ? 'perfect' : 'ok');
  }

  // ---------- drifting yarn balls ----------
  function spawnGift() {
    var r = Math.random(); G.gift = { x: -0.06, v: 1.12 / 13, type: r < 0.5 ? 'buttons' : r < 0.78 ? 'frenzy' : 'luck', color: ['#ff8fb0', '#ffc94f', '#8fc7f0', '#b795ea'][Math.floor(Math.random() * 4)] };
    emit('giftSpawn');
  }
  function popGift() {
    var g = G.gift, v = 0; if (!g) return; G.gift = null; G.s.stats.gifts++; G.lastTouch = G.time;
    if (g.type === 'buttons') { v = Math.ceil(Math.max(15, L.refRate(G.s, L.derive(G.s)) * 35)); L.earn(G.s, v); }
    else G.buff = { type: g.type, left: g.type === 'frenzy' ? 15 : 25, total: g.type === 'frenzy' ? 15 : 25 };
    refresh(); emit('gift', { type: g.type, v: v });
  }

  function update(dt) {
    var s = G.s, d = G.d; G.time += dt; s.stats.time += dt; s.stats.runTime += dt; G.t += dt; G.wiggle = Math.max(0, G.wiggle - dt * 4);
    if (s.boost > 0) { s.boost = Math.max(0, s.boost - dt); if (!s.boost) emit('boostEnd'); }
    if (G.buff) { G.buff.left -= dt; if (G.buff.left <= 0) { G.buff = null; d = refresh(); } }
    if (s.tut >= 4) {
      if (G.gift) { G.gift.x += G.gift.v * dt; if (G.gift.x > 1.06) G.gift = null; }
      else { G.giftIn -= dt; if (G.giftIn <= 0) { G.giftIn = K.giftEvery[0] + Math.random() * (K.giftEvery[1] - K.giftEvery[0]); spawnGift(); } }
    }
    switch (G.phase) {
      case 'idle': if (d.auto) { G.rest -= dt; if (G.rest <= 0 && (!basketFull() || d.mouse)) cast(); } break;
      case 'cast': if (G.t >= G.dur) startWait(); break;
      case 'wait': if (G.t >= G.dur) setPhase('bite'); break;
      case 'bite':
        // When the player is around, the helper politely leaves time for a perfect catch.
        if (d.auto && G.t >= (G.time - G.lastTouch < 8 ? Math.max(d.hook, K.perfectTo + 0.12) : d.hook)) hook('ok'); break;
      case 'reel': if (G.t >= G.dur) land(); break;
    }
  }

  /* Wrap every purchase so that stats, sound and panel stay in sync. */
  function buy(kind, id, n) {
    var s = G.s, ok = false;
    if (kind === 'up') ok = L.buyUp(s, id, n); else if (kind === 'rod') ok = L.buyRod(s); else if (kind === 'bait') ok = L.buyBait(s);
    else if (kind === 'area') { ok = L.buyArea(s); if (ok) resetLine(); } else if (kind === 'perk') ok = L.buyPerk(s, id);
    if (ok) { refresh(); G.dirty = true; emit('buy', { kind: kind, id: id }); } else emit('deny');
    return ok;
  }
  function resetLine() { G.haul = []; G.rest = 0.6; setPhase('idle'); }
  function travel(a) { if (a < G.s.areas && a !== G.s.area) { G.s.area = a; resetLine(); refresh(); G.dirty = true; emit('travel', a); } }
  function setBait(i) { if (i < G.s.baits) { G.s.bait = i; refresh(); G.dirty = true; emit('bait'); } }
  function claimGoal() { var v = L.claimGoal(G.s); if (v) { G.dirty = true; emit('goal', v); } return v; }
  function unravel() { var t = L.prestige(G.s); if (t) { G.buff = null; G.gift = null; resetLine(); refresh(); G.dirty = true; emit('prestige', t); } return t; }
  function load(state) { G.s = state; G.buff = null; G.gift = null; G.giftIn = 45; refresh(); resetLine(); G.dirty = true; }

  Object.assign(G, { on: on, emit: emit, refresh: refresh, update: update, act: act, sell: sell, popGift: popGift, buy: buy, travel: travel, setBait: setBait, claimGoal: claimGoal, unravel: unravel, load: load, basketFull: basketFull });
  refresh(); BB.game = G;
})(window.BB);
