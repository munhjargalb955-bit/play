/* Bobbin Bay - the living picture: water, Pip, line, fish, splashes and floating numbers.
   Works in scene units; `k` converts units to device pixels. */
(function (BB) {
  'use strict';
  var A = BB.art, G = BB.game, L = BB.logic, D = BB.data, TAU = Math.PI * 2;
  var cv, x, W = 700, H = 600, k = 1, cssW = 1, cssH = 1, WL = 262, t = 0, shake = 0, happy = 0, dpr = 1;
  var bg = null, bgKey = '', swimmers = [], fx = [], clouds = [], weeds = [], snow = [];
  var calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var STIFF = { tadpole: 0, snail: 0, turtle: 0, crab: 0, seahorse: 0, octopus: 0, jelly: 0, urchin: 0, nautilus: 0, whale: 0, axolotl: 0, crayfish: 0 };
  var SIZE = [58, 66, 76, 94, 122];
  var lerp = function (a, b, u) { return a + (b - a) * u; };
  var ease = function (u) { return u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2; };

  function boat() { var bx = Math.max(118, W * 0.25), by = WL - 24 + (calm ? 0 : Math.sin(t * 1.4) * 3); return { x: bx, y: by, r: calm ? 0 : Math.sin(t * 1.1) * 0.018 }; }
  function bobberHome() { return { x: Math.min(W - 64, Math.max(118, W * 0.25) + Math.max(190, W * 0.40)), y: WL + 2 }; }

  function resize() {
    var r = cv.getBoundingClientRect(); cssW = Math.max(80, r.width); cssH = Math.max(80, r.height);
    dpr = Math.min(2, window.devicePixelRatio || 1); cv.width = Math.round(cssW * dpr); cv.height = Math.round(cssH * dpr);
    H = 600; k = cssH / 600; W = cssW / k;
    if (W < 470) { k = cssW / 470; W = 470; H = cssH / k; }       // very tall and narrow: zoom out by width
    if (W > 1150) { k = cssW / 1150; W = 1150; H = cssH / k; }    // very wide and flat: crop instead of shrinking Pip
    WL = H * (cssH < 540 ? 0.5 : 0.44); bgKey = ''; scatter();
  }
  function paintBg() {
    var key = G.s.area + '|' + cv.width + '|' + cv.height; if (key === bgKey) return; bgKey = key;
    if (!bg) bg = A.makeCanvas(1, 1); bg.width = cv.width; bg.height = cv.height;
    var b = bg.getContext('2d'); b.scale(k * dpr, k * dpr); A.backdrop(b, G.s.area, W, WL, H); scatter();
  }
  function scatter() {
    var i, r = A.seeded(G.s.area * 37 + 5); swimmers = []; weeds = []; snow = [];
    clouds = [0, 1, 2].map(function (i) { return { x: W * (0.1 + i * 0.4), y: 46 + r() * 70, s: 0.7 + r() * 0.6, v: 4 + r() * 5 }; });
    for (i = 0; i < 7; i++) swimmers.push(newSwimmer(true));
    for (i = 0; i < Math.round(W / 110); i++) weeds.push({ x: r() * W, h: 46 + r() * 80, c: i % 2, p: r() * 6 });
    for (i = 0; i < 26; i++) snow.push({ x: r() * W, y: r() * H, v: 12 + r() * 16, s: 1.4 + r() * 2.2, p: r() * 6 });
  }
  function newSwimmer(anywhere) {
    var list = L.fishByArea[G.s.area], u = Math.random(), f = u < 0.9 ? list[Math.floor(Math.random() * 7)] : list[7 + Math.floor(Math.random() * 2)], dir = Math.random() < 0.5 ? 1 : -1, sz = SIZE[f.r] * (0.62 + Math.random() * 0.2);
    return { id: f.id, dir: dir, x: anywhere ? Math.random() * W : dir > 0 ? -sz : W + sz, y: lerp(WL + 70, H - 62, Math.random()), v: 14 + Math.random() * 26, size: sz, p: Math.random() * 6 };
  }

  /* Draw a cached fish sprite with a swimming wave. */
  function fish(id, mode, px, py, size, dir, rot, wob, a) {
    var px0 = Math.min(400, Math.max(48, size * k * dpr)), stiff = L.fishById[id].art.body in STIFF, spr = stiff ? A.fishSprite(id, px0, mode) : A.swimFrame(id, px0, mode, wob), w = size * 1.3, h = w * spr.height / spr.width;
    x.save(); x.translate(px, py); if (rot) x.rotate(rot); x.scale(dir, 1); if (a !== undefined) x.globalAlpha = a;
    x.drawImage(spr, -w / 2, -h / 2 + (stiff ? Math.sin(wob * 0.5) * size * 0.03 : 0), w, h);
    x.restore();
  }

  function waveBand(y, amp, speed, len, fill, stitch) {
    var p = new Path2D(), off = (t * speed) % len, i; p.moveTo(-len, H + 10); p.lineTo(-len, y);
    for (i = -1; i * len < W + len * 2; i++) { var sx = i * len - off; p.quadraticCurveTo(sx + len * 0.5, y - amp * 2, sx + len, y); }
    p.lineTo(W + len * 2, H + 10); p.closePath(); x.fillStyle = fill; x.fill(p);
    if (stitch) { x.save(); x.strokeStyle = stitch; x.lineWidth = 2.2; x.setLineDash([8, 6]); x.beginPath(); for (i = -1; i * len < W + len * 2; i++) { var q = i * len - off; x.moveTo(q, y + 5); x.quadraticCurveTo(q + len * 0.5, y + 5 - amp * 2, q + len, y + 5); } x.stroke(); x.restore(); }
  }

  // ---------- effects ----------
  function add(p) { if (fx.length > 220) fx.shift(); p.life = p.max = p.max || 1; fx.push(p); }
  function splash(px, py, n, big) {
    var c = A.THEME[G.s.area].foam;
    for (var i = 0; i < n; i++) add({ type: 'drop', x: px + (Math.random() - 0.5) * 20, y: py, vx: (Math.random() - 0.5) * 150 * (big ? 1.5 : 1), vy: -90 - Math.random() * 170 * (big ? 1.4 : 1), r: 2 + Math.random() * 4, c: Math.random() < 0.6 ? c : A.THEME[G.s.area].water[0], max: 0.9 });
    add({ type: 'ring', x: px, y: py, r: big ? 66 : 40, c: c, flat: 0.28, max: 0.7 });
  }
  function sparks(px, py, n, c) { for (var i = 0; i < n; i++) { var a = Math.random() * TAU, v = 40 + Math.random() * 150; add({ type: 'spark', x: px, y: py, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, r: 4 + Math.random() * 7, c: c || ['#ffd24a', '#ff9fb8', '#8fd0f5', '#fff6bf'][i % 4], max: 0.7 + Math.random() * 0.5, rot: Math.random() * 6 }); } }
  function confetti(n) { for (var i = 0; i < n; i++) add({ type: 'patch', x: Math.random() * W, y: -20 - Math.random() * 120, vx: (Math.random() - 0.5) * 60, vy: 90 + Math.random() * 120, r: 5 + Math.random() * 6, c: ['#f28b82', '#ffc94f', '#7cc794', '#7fbdf0', '#b795ea', '#ffa66b'][i % 6], rot: Math.random() * 6, vr: (Math.random() - 0.5) * 8, max: 3.2 }); }
  function text(str, px, py, size, c, o) { add(Object.assign({ type: 'text', s: str, x: px, y: py, vx: 0, vy: -46, r: size, c: c || '#fffaf0', max: 1.3 }, o || {})); }
  function coins(n, px, py) { for (var i = 0; i < n; i++) add({ type: 'coin', x: px + (Math.random() - 0.5) * 40, y: py - Math.random() * 20, sx: px, sy: py, bend: (Math.random() - 0.5) * 180, r: 9, c: ['#f7b733', '#ff8fb0', '#8fc7f0', '#9fe0a3'][i % 4], delay: i * 0.035, max: 0.75 }); }

  function drawFx(dt) {
    for (var i = fx.length - 1; i >= 0; i--) {
      var p = fx[i]; if (p.delay > 0) { p.delay -= dt; continue; }
      p.life -= dt; if (p.life <= 0) { fx.splice(i, 1); continue; }
      var u = 1 - p.life / p.max; x.save();
      if (p.type === 'drop') { p.vy += 520 * dt; p.x += p.vx * dt; p.y += p.vy * dt; x.globalAlpha = Math.min(1, p.life * 3); x.fillStyle = p.c; x.beginPath(); x.arc(p.x, p.y, p.r, 0, TAU); x.fill(); }
      else if (p.type === 'ring') { x.globalAlpha = 1 - u; x.strokeStyle = p.c; x.lineWidth = 4 * (1 - u) + 1; x.setLineDash([9, 7]); x.beginPath(); x.ellipse(p.x, p.y, p.r * (0.3 + u), p.r * (0.3 + u) * (p.flat || 1), 0, 0, TAU); x.stroke(); }
      else if (p.type === 'spark') { p.vy += 120 * dt; p.x += p.vx * dt; p.y += p.vy * dt; x.globalAlpha = 1 - u * u; x.fillStyle = p.c; x.translate(p.x, p.y); x.rotate(p.rot + u * 3); x.fill(A.star(0, 0, p.r * (1 - u * 0.5), p.r * 0.35, 4)); }
      else if (p.type === 'patch') { p.x += p.vx * dt + Math.sin(t * 3 + p.rot) * 0.5; p.y += p.vy * dt; x.globalAlpha = Math.min(1, p.life * 2); x.translate(p.x, p.y); x.rotate(p.rot + t * p.vr); x.scale(1, 0.4 + Math.abs(Math.cos(t * 4 + p.rot)) * 0.6); x.fillStyle = p.c; x.fillRect(-p.r, -p.r, p.r * 2, p.r * 2); x.strokeStyle = 'rgba(255,255,255,0.8)'; x.lineWidth = 1.2; x.setLineDash([3, 2]); x.strokeRect(-p.r + 2, -p.r + 2, p.r * 2 - 4, p.r * 2 - 4); }
      else if (p.type === 'coin') { var e = ease(u), tx = 46, ty = 34; x.globalAlpha = u > 0.9 ? (1 - u) * 10 : 1; A.button(x, lerp(p.x, tx, e) + Math.sin(u * Math.PI) * p.bend, lerp(p.y, ty, e) - Math.sin(u * Math.PI) * 60, p.r, p.c); }
      else if (p.type === 'text') {
        p.y += p.vy * dt; p.vy *= 1 - dt * 1.4; var pop = u < 0.12 ? 0.5 + u / 0.12 * 0.65 : u < 0.2 ? 1.15 - (u - 0.12) / 0.08 * 0.15 : 1; x.globalAlpha = Math.min(1, p.life / p.max * 3);
        x.translate(p.x, p.y); x.scale(pop, pop); x.font = '900 ' + p.r + 'px "Arial Rounded MT Bold","Trebuchet MS","Segoe UI",sans-serif'; x.textAlign = p.align || 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round';
        x.strokeStyle = '#3d2350'; x.lineWidth = p.r * 0.26; x.strokeText(p.s, 0, 0); x.fillStyle = p.c; x.fillText(p.s, 0, 0);
      }
      x.restore();
    }
  }

  // ---------- rod, line and bobber ----------
  function rodPose(b) {
    var u = G.dur ? Math.min(1, G.t / G.dur) : 0, ang = -0.95, bend = 4;
    if (G.phase === 'cast') { if (u < 0.35) ang = lerp(-0.95, -2.15, ease(u / 0.35)); else ang = lerp(-2.15, -0.62, ease(Math.min(1, (u - 0.35) / 0.35))); bend = u < 0.35 ? -8 : 10; }
    else if (G.phase === 'wait') { ang = -0.72 + Math.sin(t * 1.7) * 0.02 - G.wiggle * 0.14; bend = 5 + G.wiggle * 10; }
    else if (G.phase === 'bite') { ang = -0.66 + Math.sin(t * 34) * 0.03; bend = 20; }
    else if (G.phase === 'reel') { ang = lerp(-0.66, -1.45, ease(Math.min(1, u * 1.8))); bend = 24 * (1 - u); }
    var S = 1.22, hx = b.x + 8 * S + 33 * S, hy = b.y - 14 * S, len = 124;
    return { hx: hx, hy: hy, tx: hx + Math.cos(ang) * len, ty: hy + Math.sin(ang) * len + bend, mx: hx + Math.cos(ang - 0.10) * len * 0.55, my: hy + Math.sin(ang - 0.10) * len * 0.55 - bend * 0.3, u: u };
  }
  function drawRod(r) {
    var rod = D.RODS[G.s.rod]; x.save(); x.lineCap = 'round';
    x.beginPath(); x.moveTo(r.hx - (r.mx - r.hx) * 0.28, r.hy - (r.my - r.hy) * 0.28); x.quadraticCurveTo(r.mx, r.my, r.tx, r.ty);
    x.strokeStyle = A.dark(rod.c[1], 0.4); x.lineWidth = 8; x.stroke(); x.strokeStyle = rod.c[0]; x.lineWidth = 5.4; x.stroke(); x.strokeStyle = rod.c[1]; x.lineCap = 'butt'; x.setLineDash([7, 11]); x.stroke(); x.setLineDash([]);
    if (G.s.rod >= 7) { x.strokeStyle = 'rgba(255,255,255,0.75)'; x.lineWidth = 1.6; x.setLineDash([3, 26]); x.lineDashOffset = -t * 30; x.stroke(); x.setLineDash([]); }
    A.button(x, r.hx + 4, r.hy + 5, 8, rod.c[1]); x.restore();
  }
  function line(ax, ay, bx, by, sag) { x.save(); x.strokeStyle = G.s.area === 4 ? '#e9dcff' : '#fffdf5'; x.lineWidth = 1.9; x.beginPath(); x.moveTo(ax, ay); x.quadraticCurveTo((ax + bx) / 2, (ay + by) / 2 + sag, bx, by); x.stroke(); x.restore(); }
  function drawBobber(px, py, rot) {
    x.save(); x.translate(px, py); x.rotate(rot || 0); A.thread(x, 'M0,-13 L0,-21', '#7a4a3a', 3);
    A.felt(x, A.ell(0, 0, 11, 13), '#fff8ea', { stitch: false, top: -13, bottom: 13 }); x.save(); x.beginPath(); x.rect(-14, -16, 28, 14); x.clip(); A.felt(x, A.ell(0, 0, 11, 13), '#f2554f', { stitch: false, top: -13, bottom: 13 }); x.restore();
    A.thread(x, 'M-10.6,-2 Q0,1.5 10.6,-2', '#fff', 1.6, [3, 2.4]); x.restore();
  }
  function glowRays(px, py, r, c, a) {
    x.save(); x.translate(px, py); x.globalAlpha = a; A.glowDot(x, 0, 0, r, c); x.rotate(t * 0.8); x.fillStyle = A.alpha(c, 0.45);
    for (var i = 0; i < 8; i++) { x.rotate(TAU / 8); x.beginPath(); x.moveTo(0, 0); x.lineTo(r * 1.15, -r * 0.14); x.lineTo(r * 1.15, r * 0.14); x.fill(); } x.restore();
  }

  function draw(dt) {
    t += dt; paintBg(); var T = A.THEME[G.s.area], b = boat(), r = rodPose(b), home = bobberHome(), i, f;
    x.setTransform(1, 0, 0, 1, 0, 0); x.drawImage(bg, 0, 0);
    var sh = shake > 0 && !calm ? shake * 7 : 0; shake = Math.max(0, shake - dt * 2.4); happy = Math.max(0, happy - dt);
    x.setTransform(k * dpr, 0, 0, k * dpr, (Math.random() - 0.5) * sh * dpr, (Math.random() - 0.5) * sh * dpr);
    // sky life
    clouds.forEach(function (c) { c.x += c.v * dt; if (c.x > W + 80) c.x = -80; x.save(); x.globalAlpha = G.s.area === 4 ? 0.4 : 0.92; x.translate(c.x, c.y); x.scale(c.s, c.s); A.cloud(x, T.cloud); x.restore(); });
    if (G.s.area === 2) snow.forEach(function (p) { p.y += p.v * dt; if (p.y > WL) p.y = -6; x.fillStyle = 'rgba(255,255,255,0.9)'; x.beginPath(); x.arc(p.x + Math.sin(t + p.p) * 8, p.y % WL, p.s, 0, TAU); x.fill(); });
    var back = x.createLinearGradient(0, WL - 14, 0, WL + 70); back.addColorStop(0, A.alpha(T.water[0], 0.95)); back.addColorStop(1, A.alpha(T.water[0], 0)); waveBand(WL - 5, 5, 16, 62, back);

    // raft, Pip and gear
    x.save(); x.translate(b.x, b.y); x.rotate(b.r); x.scale(1.22, 1.22); A.drawSpool(x, T.yarn[0], T.yarn[1]);
    var peek = G.s.basket.slice(-3).map(function (q) { return q.id; }); x.save(); x.translate(-40, 1); if (G.basketFull() && !G.d.mouse) x.rotate(Math.sin(t * 9) * 0.05); A.drawBasket(x, peek); x.restore();
    x.translate(8, 0); A.drawPip(x, { t: t, blink: (t % 4.3) < 0.14, happy: happy > 0, look: G.phase === 'bite' ? 1 : Math.sin(t * 0.7) * 0.5 }); x.restore();
    drawRod(r);
    x.save(); x.translate(b.x + 8 * 1.22, b.y); x.scale(1.22, 1.22); A.drawArm(x, 33, -14); x.restore();

    // yarn ball drifting past
    if (G.gift) { var gx = G.gift.x * W, gy = WL - 12 + Math.sin(t * 2.2) * 5; A.glowDot(x, gx, gy, 46 + Math.sin(t * 5) * 5, '#fff6bf'); x.save(); x.translate(gx, gy); A.yarnBall(x, 23, G.gift.color, t * 1.5); x.restore(); if (Math.random() < dt * 5) sparks(gx, gy, 1); }

    // bobber and line
    var bx = home.x, by = home.y, u = r.u, haul = G.haul[0], hf = haul && L.fishById[haul.id], hooked = null;
    if (G.phase === 'idle') { bx = r.tx; by = r.ty + 30 + Math.sin(t * 2) * 2; line(r.tx, r.ty, bx, by - 20, 0); drawBobber(bx, by, Math.sin(t * 2) * 0.12); }
    else if (G.phase === 'cast') {
      if (u < 0.45) { bx = r.tx - 6; by = r.ty + 24; } else { var v = (u - 0.45) / 0.55, q0 = { x: b.x + 60, y: b.y - 140 }; bx = lerp(q0.x, home.x, v); by = lerp(q0.y, home.y, v * v) - Math.sin(v * Math.PI) * 60; }
      line(r.tx, r.ty, bx, by - 16, 6); drawBobber(bx, by, t * 9);
    } else if (G.phase === 'wait' || G.phase === 'bite') {
      var bite = G.phase === 'bite', dip = bite ? 9 + Math.sin(t * 22) * 6 : Math.sin(t * 2.4) * 2.6 + G.wiggle * 5; bx += bite ? Math.sin(t * 17) * 3 : 0; by += dip;
      line(r.tx, r.ty, bx, by - 18, bite ? 4 : 26); var hy = Math.min(H - 110, WL + 128), hx = bx + Math.sin(t * 1.1) * 5;
      line(bx, by + 10, hx, hy, 0); A.pom(x, hx, hy + 6, 7, D.BAITS[G.s.bait].c); drawBobber(bx, by, Math.sin(t * 2) * 0.1 + G.wiggle * Math.sin(t * 40) * 0.3);
      if (hf) hooked = { x: hx, y: hy + 6, u: bite ? 1 : Math.min(1, G.t / G.dur) };
    }

    // under water: ribbons, passers-by, the fish that wants the bait
    weeds.forEach(function (w) { A.ribbonWeed(x, w.x, H - 14, w.h, T.weed[w.c], t, w.p); });
    swimmers.forEach(function (w, n) {
      w.x += w.v * w.dir * dt; if (w.x < -w.size * 1.2 || w.x > W + w.size * 1.2) { swimmers[n] = newSwimmer(); return; }
      fish(w.id, G.s.book[w.id] ? 'n' : 's', w.x, w.y + Math.sin(t * 0.8 + w.p) * 7, w.size, w.dir, 0, t * 7 + w.p, G.s.book[w.id] ? 0.95 : 0.5);
    });
    if (hooked) {
      f = hf; var s = SIZE[f.r] * Math.min(1.25, haul.size) * 0.92, e = ease(hooked.u), px = lerp(W + s, hooked.x + s * 0.56, e), py = lerp(Math.min(H - 70, hooked.y + 90), hooked.y, e) + Math.sin(t * 2) * 3;
      if (f.r >= 2 || haul.g) A.glowDot(x, px, py, s * 0.95, haul.g ? '#fff0a0' : D.RARITY[f.r].glow);
      fish(f.id, G.s.book[f.id] ? (haul.g ? 'g' : 'n') : 's', px, py, s, -1, 0, t * (hooked.u >= 1 ? 22 : 11), G.s.book[f.id] ? 1 : 0.85);
    }
    if (G.s.area === 4) snow.forEach(function (p) { var gy2 = WL + ((p.y * 1.7 - t * p.v * 0.4) % (H - WL) + (H - WL)) % (H - WL); x.globalAlpha = 0.35 + 0.35 * Math.sin(t * 2 + p.p); A.glowDot(x, p.x + Math.sin(t * 0.6 + p.p) * 14, gy2, p.s * 3.4, p.p > 3 ? '#8ff0e4' : '#ffb6ea'); x.globalAlpha = 1; });
    else for (i = 0; i < 12; i++) { var p = snow[i], bub = WL + ((p.y * 1.7 - t * p.v * 1.6) % (H - WL) + (H - WL)) % (H - WL); x.strokeStyle = 'rgba(255,255,255,0.55)'; x.lineWidth = 1.5; x.beginPath(); x.arc(p.x + Math.sin(t * 1.6 + p.p) * 5, bub, p.s * 1.9, 0, TAU); x.stroke(); }

    // front water over the raft
    x.save(); var g = x.createLinearGradient(0, WL, 0, WL + 84); g.addColorStop(0, A.alpha(T.water[0], 0.72)); g.addColorStop(1, A.alpha(T.water[0], 0)); waveBand(WL + 9, 6, -24, 74, g, A.alpha(T.foam, 0.85)); x.restore();

    // the catch leaps into the basket
    if (G.phase === 'reel' && haul) {
      var R = D.RARITY[hf.r], tx = b.x - 40 * 1.22, ty = b.y - 46, n2 = G.haul.length * (G.s.boost > 0 ? 2 : 1);
      for (i = Math.min(4, n2) - 1; i >= 0; i--) {
        var hc = G.haul[i % G.haul.length], ff = L.fishById[hc.id], uu = Math.max(0, Math.min(1, u * (1 + (n2 - 1) * 0.08) - i * 0.08)), fx0 = lerp(home.x, tx, uu), fy0 = lerp(home.y + 20, ty, uu) - Math.sin(uu * Math.PI) * Math.max(40, Math.min(150, WL * 0.55) - Math.max(0, SIZE[ff.r] - 58) * 0.9), size = SIZE[ff.r] * Math.min(1.3, hc.size) * (uu > 0.8 ? 1 - (uu - 0.8) * 2.2 : 1);
        if (i === 0) line(r.tx, r.ty, fx0 + 12, fy0 - 8, 0);
        if (ff.r >= 1 || hc.g) { if (ff.r >= 2 || hc.g) glowRays(fx0, fy0, size * 0.85, hc.g ? '#fff0a0' : D.RARITY[ff.r].glow, 0.85); else A.glowDot(x, fx0, fy0, size * 0.75, R.glow); }
        fish(ff.id, hc.g ? 'g' : 'n', fx0, fy0, size, -1, Math.sin(u * 9) * 0.35 + (u - 0.5) * 1.1, t * 20);
      }
      if (u < 0.5 && Math.random() < dt * 40) add({ type: 'drop', x: lerp(home.x, tx, u), y: lerp(home.y, ty, u) - Math.sin(u * Math.PI) * 120, vx: 20, vy: 0, r: 3, c: T.foam, max: 0.6 });
    }

    // timing ring
    if (G.phase === 'bite') {
      var K = D.K, win = G.t >= K.perfectFrom && G.t <= K.perfectTo, rr = 20 + 52 * Math.max(0, 1 - G.t / K.perfectTo); x.save(); x.translate(home.x, home.y + 2);
      x.lineWidth = 5; x.strokeStyle = win ? '#ffd24a' : '#ffffff'; x.globalAlpha = G.t > K.perfectTo ? 0.5 : 0.95; x.setLineDash([11, 7]); x.lineDashOffset = -t * 40; x.beginPath(); x.arc(0, 0, rr, 0, TAU); x.stroke(); x.setLineDash([]);
      if (win) { x.globalAlpha = 0.5; A.glowDot(x, 0, 0, rr * 1.4, '#ffe48a'); } x.restore();
      x.save(); x.translate(home.x, home.y - 62 - Math.abs(Math.sin(t * 9)) * 9); x.font = '900 50px "Arial Rounded MT Bold","Trebuchet MS",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; x.strokeStyle = '#3d2350'; x.lineWidth = 11; x.strokeText('!', 0, 0); x.fillStyle = win ? '#ffd24a' : '#ff6f61'; x.fillText('!', 0, 0); x.restore();
    }
    drawFx(dt);
  }

  /* Screen position (CSS pixels inside the canvas) -> did the player tap the yarn ball? */
  function hitGift(cx, cy) { if (!G.gift) return false; var gx = G.gift.x * W * k, gy = (WL - 12) * k; return Math.hypot(cx - gx, cy - gy) < Math.max(34, 44 * k); }

  G.on('phase', function (p) { var h = bobberHome(); if (p === 'wait') splash(h.x, h.y, 8); if (p === 'reel') splash(h.x, h.y, 18, true); });
  G.on('wiggle', function () { var h = bobberHome(); add({ type: 'ring', x: h.x, y: h.y + 4, r: 34, c: A.THEME[G.s.area].foam, flat: 0.3, max: 0.5 }); });
  G.on('hook', function (q) {
    var h = bobberHome(); if (q === 'perfect') { text('PERFECT!', h.x, h.y - 96, 34, '#ffd24a', { max: 1.1 }); if (G.s.streak > 1) text('streak x' + G.s.streak, h.x, h.y - 66, 20, '#ffffff', { max: 1.1 }); sparks(h.x, h.y - 30, 14, '#ffd24a'); }
    else if (q === 'early') text('A bit early', h.x, h.y - 84, 20, '#ffffff', { max: 0.9 });
  });
  G.on('land', function (e) {
    var b = boat(), R = D.RARITY[e.best.c.r], px = b.x - 30, py = b.y - 98; happy = e.quality === 'perfect' || e.best.c.r >= 2 || e.best.first ? 1.6 : 0.8;
    if (e.best.c.g) text('GLITTER!', px + 34, py + 42, 26, '#fff0a0', { max: 1.6, vy: -24 });
    text('+' + L.fmt(e.total) + (e.count > 1 ? '  x' + e.count : ''), px + 34, py + 6, 23 + e.best.c.r * 3, R.glow, { max: 1.2 + e.best.c.r * 0.15, vy: -12 });
    if (!e.best.first) text(e.best.fish.name, px + 34, py - 17 - e.best.c.r * 2, 17 + e.best.c.r, '#ffffff', { max: 1.2 + e.best.c.r * 0.15, vy: -12 });
    sparks(b.x - 48, b.y - 50, 5 + e.best.c.r * 7, e.best.c.g ? '#fff0a0' : R.glow); if (e.best.c.r === 3) shake = 0.5; if (e.best.c.r === 4) { shake = 1; confetti(70); }
  });
  G.on('sell', function (e) { var b = boat(); coins(Math.min(14, 3 + e.n), b.x - 48, b.y - 40); text('+' + L.fmt(e.v), b.x - 30, b.y - 74, e.auto ? 24 : 30, '#ffd24a', { max: 1.4 }); happy = 1; });
  G.on('gift', function (e) { sparks(W * 0.5, WL - 60, 34); text(e.type === 'buttons' ? '+' + L.fmt(e.v) : e.type === 'frenzy' ? 'Feeding frenzy!' : 'Lucky breeze!', W * 0.5, WL - 80, 32, '#ffd24a', { max: 2 }); happy = 2; });
  G.on('page', function () { confetti(120); }); G.on('travel', function () { fx = []; }); G.on('prestige', function () { fx = []; confetti(140); happy = 3; });

  BB.scene = {
    init: function (canvas) { cv = canvas; x = cv.getContext('2d', { alpha: false }); resize(); }, resize: resize, draw: draw, hitGift: hitGift, confetti: confetti,
    giftBurst: function (cx, cy) { sparks(cx / k, cy / k, 22); },
    tapRing: function (cx, cy) { add({ type: 'ring', x: cx / k, y: cy / k, r: 22, c: '#ffffff', max: 0.35 }); },
    homeCss: function () { var h = bobberHome(); return { x: h.x * k, y: h.y * k }; }
  };
})(window.BB);
