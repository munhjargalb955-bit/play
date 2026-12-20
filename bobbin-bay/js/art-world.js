/* Bobbin Bay - procedural artist, part 2: Pip, the spool raft, landscapes, logo and UI icons. */
(function (BB) {
  'use strict';
  var A = BB.art, TAU = A.TAU, felt = A.felt, thread = A.thread, P = A.P, ell = A.ell, rrect = A.rrect, star = A.star, button = A.button,
    bead = A.bead, cheek = A.cheek, smile = A.smile, dark = A.dark, light = A.light, pom = A.pom, glowDot = A.glowDot, seeded = A.seeded;

  // ---------- felt texture laid over whole landscapes ----------
  var feltTile = null;
  function getFelt() {
    if (feltTile) return feltTile;
    var c = A.makeCanvas(160, 160), x = c.getContext('2d'), r = seeded(77);
    x.lineCap = 'round';
    for (var i = 0; i < 1500; i++) {
      var px = r() * 160, py = r() * 160, a = r() * TAU, l = 2 + r() * 4;
      x.strokeStyle = r() < 0.5 ? 'rgba(255,255,255,0.075)' : 'rgba(40,20,60,0.04)'; x.lineWidth = 0.7 + r() * 0.6;
      x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(px + Math.cos(a) * l, py + Math.sin(a) * l, px + Math.cos(a + 0.8) * l * 1.4, py + Math.sin(a + 0.8) * l * 1.4); x.stroke();
    }
    return (feltTile = c);
  }
  function feltOver(x, px, py, w, h) { x.save(); x.fillStyle = x.createPattern(getFelt(), 'repeat'); x.fillRect(px, py, w, h); x.restore(); }

  // ---------- Pip, the pincushion hedgehog. Origin = seat. p: {t, blink, happy, look} ----------
  var PINS = ['#ffd24a', '#6fcbe0', '#ff8fb0', '#fff3df', '#a6dd87', '#c5a0f0', '#ff9d5c'];
  function drawPip(x, p) {
    var t = p.t, br = Math.sin(t * 2.2) * 1.1, i;
    x.save(); x.translate(0, -br * 0.4);
    // boots
    felt(x, P('M-6,-8 L8,-8 C10,-4 18,-4 19,1 C19,4 12,5 4,5 L-6,5 Z'), '#4f9aa8', { inset: 1.8, top: -8, bottom: 6 });
    felt(x, P('M10,-8 L24,-8 C26,-4 34,-4 35,1 C35,4 28,5 20,5 L10,5 Z'), '#4f9aa8', { inset: 1.8, top: -8, bottom: 6 });
    // pins stuck in the cushion
    for (i = 0; i < 15; i++) {
      var a = -Math.PI * (0.36 + i / 14 * 0.78), l = 46 + (i % 3) * 5 + br, sx = -10 + Math.cos(a) * 26, sy = -33 + Math.sin(a) * 25, ex = -10 + Math.cos(a) * l, ey = -33 + Math.sin(a) * (l - 2);
      x.strokeStyle = '#b9bfd0'; x.lineWidth = 2; x.lineCap = 'round'; x.beginPath(); x.moveTo(sx, sy); x.lineTo(ex, ey); x.stroke();
      x.fillStyle = dark(PINS[i % 7], 0.18); x.beginPath(); x.arc(ex, ey + 0.8, 4.6, 0, TAU); x.fill(); x.fillStyle = PINS[i % 7]; x.beginPath(); x.arc(ex, ey, 4.3, 0, TAU); x.fill();
      x.fillStyle = 'rgba(255,255,255,0.75)'; x.beginPath(); x.arc(ex - 1.3, ey - 1.5, 1.4, 0, TAU); x.fill();
    }
    // tomato cushion
    felt(x, P('M-42,-28 C-44,-52 -28,-66 -8,-66 C14,-66 28,-52 26,-30 C25,-10 12,-4 -8,-4 C-28,-4 -41,-12 -42,-28 Z'), '#e2574c', { top: -66, bottom: -4, pattern: function (q) {
      q.strokeStyle = 'rgba(150,35,45,0.5)'; q.lineWidth = 2; [-26, -12, 4, 18].forEach(function (k) { q.beginPath(); q.moveTo(-8, -66); q.quadraticCurveTo(-8 + k * 1.5, -36, -8 + k * 0.9, -2); q.stroke(); });
    } });
    felt(x, P('M-8,-58 C-16,-58 -24,-64 -26,-70 C-18,-72 -13,-70 -10,-66 C-12,-72 -8,-78 -4,-80 C-1,-75 -2,-70 -4,-66 C2,-71 9,-71 13,-67 C9,-61 0,-58 -8,-58 Z'), '#7fb069', { inset: 1.6, top: -80, bottom: -58 });
    // belly, ear, face
    felt(x, P('M0,-30 C14,-34 28,-28 29,-16 C29,-6 20,-3 8,-3 C-4,-3 -10,-10 -8,-18 C-7,-24 -4,-28 0,-30 Z'), '#fff0d9', { stitch: false, top: -32, bottom: -3 });
    x.save(); x.rotate((p.look || 0) * 0.08);
    felt(x, ell(4, -55, 7, 7), '#f2c9a0', { inset: 2, stitch: false, top: -62, bottom: -48 });
    felt(x, P('M-4,-40 C-5,-54 8,-60 20,-57 C31,-55 36,-47 43,-42 C47,-39 46,-34 42,-32 C32,-27 18,-23 8,-26 C0,-28 -4,-33 -4,-40 Z'), '#ffe9cb', { top: -58, bottom: -25, stitch: '#e9bf90' });
    if (p.happy) { x.strokeStyle = '#2a1a33'; x.lineWidth = 2.6; x.lineCap = 'round'; x.beginPath(); x.arc(22, -42, 4.6, Math.PI + 0.2, -0.2); x.stroke(); }
    else if (p.blink) { x.strokeStyle = '#2a1a33'; x.lineWidth = 2.4; x.lineCap = 'round'; x.beginPath(); x.moveTo(17.5, -43); x.lineTo(26.5, -43); x.stroke(); }
    else bead(x, 22, -44, 5.4);
    cheek(x, 16, -34, 5.4);
    x.fillStyle = '#4a2b45'; x.beginPath(); x.ellipse(43.5, -38, 4.6, 3.9, 0.3, 0, TAU); x.fill(); x.fillStyle = 'rgba(255,255,255,0.7)'; x.beginPath(); x.arc(44.6, -39.6, 1.3, 0, TAU); x.fill();
    if (p.happy) { x.fillStyle = '#b5485a'; x.beginPath(); x.arc(33, -33, 4.2, 0, Math.PI); x.fill(); }
    else { x.strokeStyle = '#4a2b45'; x.lineWidth = 1.7; x.lineCap = 'round'; x.beginPath(); x.arc(33, -35.5, 4, 0.3, Math.PI - 0.5); x.stroke(); }
    x.restore();
    // tape-measure scarf
    felt(x, P('M-8,-27 C4,-19 20,-19 31,-26 L33,-20 C20,-12 2,-12 -11,-20 Z'), '#ffd75e', { stitch: false, top: -28, bottom: -12 });
    felt(x, P('M-6,-20 L3,-17 L-1,1 L-11,-1 Z'), '#ffd75e', { stitch: false, top: -20, bottom: 2 });
    thread(x, 'M0,-22 l-1,5 M7,-20.5 l-0.4,5 M14,-20.5 l0.4,5 M21,-22 l1,5 M-5,-13 l4,1 M-6,-8 l4,1 M-8,-3 l4,1', '#8a5a1f', 1.2);
    x.restore();
  }
  function drawArm(x, hx, hy) {
    x.lineCap = 'round'; x.strokeStyle = dark('#ffe9cb', 0.3); x.lineWidth = 12.5; x.beginPath(); x.moveTo(6, -18); x.quadraticCurveTo(hx * 0.6, hy + 12, hx, hy); x.stroke();
    x.strokeStyle = '#ffe9cb'; x.lineWidth = 9.6; x.stroke();
  }

  // ---------- spool raft + basket ----------
  function drawSpool(x, c1, c2) {
    felt(x, P('M-62,2 C-58,-5 58,-5 62,2 L62,38 C58,46 -58,46 -62,38 Z'), c1, { stitch: false, top: -4, bottom: 46, pattern: function (q) {
      for (var i = 0; i < 22; i++) { q.strokeStyle = i % 2 ? c2 : light(c1, 0.25); q.lineWidth = 2.6; q.beginPath(); q.moveTo(-66 + i * 6.4, -8); q.quadraticCurveTo(-58 + i * 6.4, 20, -70 + i * 6.4, 50); q.stroke(); }
    } });
    [-1, 1].forEach(function (s) {
      felt(x, rrect(s * 69 - 10, -11, 20, 64, 9), '#dcae74', { inset: 3.2, stitch: '#b98548', top: -12, bottom: 54 });
      x.strokeStyle = 'rgba(140,90,40,0.35)'; x.lineWidth = 1.4; x.beginPath(); x.moveTo(s * 69 - 3, 0); x.quadraticCurveTo(s * 69 + 2, 20, s * 69 - 3, 44); x.stroke();
    });
  }
  function drawBasket(x, peek) {
    (peek || []).slice(0, 3).forEach(function (id, i) { var s = A.fishSprite(id, 96); x.save(); x.translate(-14 + i * 14, -33 - (i === 1 ? 5 : 0)); x.rotate(-1.35 + i * 0.22); x.drawImage(s, -24, -24 * s.height / s.width, 48, 48 * s.height / s.width); x.restore(); });
    felt(x, P('M-27,-28 L27,-28 L21,0 C10,4 -10,4 -21,0 Z'), '#d9a566', { inset: 2.2, top: -28, bottom: 4, stitch: '#f7deb0', pattern: function (q) {
      q.strokeStyle = 'rgba(130,80,35,0.45)'; q.lineWidth = 2; for (var j = 0; j < 4; j++) for (var i = -5; i < 6; i++) { q.beginPath(); q.arc(i * 8 + (j & 1) * 4, -24 + j * 7, 4, 0, Math.PI); q.stroke(); }
    } });
    felt(x, rrect(-30, -33, 60, 8, 4), '#e8bd83', { stitch: false, top: -34, bottom: -24 });
  }

  // ---------- landscapes ----------
  var THEME = [
    { sky: ['#bfeaf0', '#fff6dc'], hills: ['#c4e3ae', '#9ed08f', '#74b877'], water: ['#92dccf', '#4fb0ab', '#2c7f86'], foam: '#e9fff6', yarn: ['#f28b82', '#d9615f'], ground: '#b9a06a', sun: '#ffd45c', cloud: '#ffffff', weed: ['#5fae6b', '#8ccf7e'] },
    { sky: ['#ffd9b5', '#fff3df'], hills: ['#f6cf95', '#eeac74', '#cf8258'], water: ['#93d7ee', '#4a9fd0', '#2a6ba3'], foam: '#f0fbff', yarn: ['#6cc0b4', '#469a90'], ground: '#b8895f', sun: '#ff9d6b', cloud: '#fff6ec', weed: ['#e58a5d', '#f3b867'] },
    { sky: ['#cfd6ff', '#fbf0ff'], hills: ['#dfe3fb', '#bcc6f0', '#98a6de'], water: ['#b9ccfa', '#7d92e2', '#4b59ac'], foam: '#ffffff', yarn: ['#f2a7c3', '#d97fa3'], ground: '#a9a4d4', sun: '#fff2c9', cloud: '#ffffff', weed: ['#8fb9ee', '#d4c4fb'] },
    { sky: ['#8ccbff', '#e6f6ff'], hills: ['#a9d8ea', '#7fc0d8', '#f0d9a0'], water: ['#6fabdf', '#3c73b8', '#1d3d7c'], foam: '#e9f5ff', yarn: ['#ffd36e', '#eeb040'], ground: '#e3c88f', sun: '#ffe066', cloud: '#ffffff', weed: ['#ff8f8f', '#ffc07f'] },
    { sky: ['#1d1846', '#69458f'], hills: ['#4a3678', '#382863', '#291c4d'], water: ['#5a41a0', '#2f2070', '#120b36'], foam: '#c9b8ff', yarn: ['#b28bf0', '#8a62cf'], ground: '#3a2a63', sun: '#fff1b8', cloud: '#7a5aa8', weed: ['#7be0d6', '#e38fe0'] }
  ];

  /* A rolling felt hill. Returns its height function so trees can stand on it. */
  function hill(x, W, base, amp, wl, ph, color, pat) {
    function y(px) { return base - amp * (0.5 + 0.5 * Math.sin(px / wl + ph)) - amp * 0.35 * Math.sin(px / wl * 2.3 + ph * 2); }
    var p = new Path2D(); p.moveTo(-20, base + 200); for (var px = -20; px <= W + 20; px += 8) p.lineTo(px, y(px)); p.lineTo(W + 20, base + 200); p.closePath();
    felt(x, p, color, { inset: 5, sw: 2, dash: [9, 7], top: base - amp * 1.4, bottom: base + 90, ew: 2, pattern: pat, edge: dark(color, 0.18) });
    return y;
  }
  function bigDots(c, gap, r) { return function (q) { q.fillStyle = c; for (var j = 0; j < 24; j++) for (var i = -1; i < 80; i++) { q.beginPath(); q.arc(i * gap + (j & 1) * gap / 2, 90 + j * gap * 0.86, r, 0, TAU); q.fill(); } }; }
  function bigCheck(c, gap) { return function (q) { q.fillStyle = c; var i; for (i = -1; i < 80; i++) q.fillRect(i * gap, 0, gap / 2, 620); for (i = 0; i < 24; i++) q.fillRect(-20, 60 + i * gap, 3000, gap / 2); }; }
  function bigStripe(c, gap) { return function (q) { q.strokeStyle = c; q.lineWidth = gap * 0.35; for (var i = -10; i < 80; i++) { q.beginPath(); q.moveTo(i * gap, 600); q.lineTo(i * gap + 260, 0); q.stroke(); } }; }
  function pomTree(x, px, py, s, c, trunk) {
    x.save(); x.translate(px, py); x.scale(s, s); felt(x, rrect(-5, -34, 10, 38, 4), trunk || '#a9794f', { stitch: false, top: -34, bottom: 4 });
    felt(x, ell(0, -56, 28, 30), c, { inset: 4, top: -86, bottom: -26, dash: [6, 4.4] }); button(x, 8, -50, 4, light(c, 0.5)); button(x, -10, -66, 3.4, light(c, 0.5)); x.restore();
  }
  function pine(x, px, py, s, c) {
    x.save(); x.translate(px, py); x.scale(s, s); felt(x, rrect(-4, -10, 8, 14, 3), '#8d7bb0', { stitch: false });
    [[0, 30], [-22, 24], [-42, 18]].forEach(function (k) {
      felt(x, P('M0,' + (k[0] - 42) + ' L' + k[1] + ',' + (k[0] - 4) + ' Q0,' + (k[0] + 4) + ' ' + -k[1] + ',' + (k[0] - 4) + ' Z'), c, { inset: 3, top: k[0] - 42, bottom: k[0] });
      x.fillStyle = '#fff'; for (var i = -2; i < 3; i++) { x.beginPath(); x.arc(i * k[1] / 2.4, k[0] - 3 + (i === 0 ? 2 : 0), 3.6, 0, TAU); x.fill(); }
    });
    x.restore();
  }
  function cloud(x, c) {
    felt(x, P('M-44,12 C-60,12 -60,-8 -44,-9 C-42,-24 -20,-28 -11,-17 C-2,-32 24,-28 25,-12 C42,-16 54,10 38,12 Z'), c, { inset: 4, stitch: 'rgba(120,130,170,0.5)', dash: [6, 5], top: -30, bottom: 16, edge: 'rgba(120,120,170,0.25)' });
  }

  /* Static backdrop in scene units: W wide, H high, wl = water line. */
  function backdrop(x, area, W, wl, H) {
    var T = THEME[area], g = x.createLinearGradient(0, 0, 0, wl), r = seeded(area * 91 + 17), i, f;
    g.addColorStop(0, T.sky[0]); g.addColorStop(1, T.sky[1]); x.fillStyle = g; x.fillRect(0, 0, W, H);
    if (area === 4) { for (i = 0; i < 70; i++) { x.globalAlpha = 0.4 + r() * 0.6; x.fillStyle = ['#ffffff', '#ffe9a8', '#bfe4ff'][i % 3]; x.fill(star(r() * W, r() * wl * 0.8, 2 + r() * 3.4, 1 + r(), 4)); } x.globalAlpha = 1; }
    glowDot(x, W * 0.8, 92, 110, T.sun); button(x, W * 0.8, 92, 34, T.sun);   // sun or moon is a big button
    if (area === 0) {
      hill(x, W, wl - 46, 60, 120, 0.4, T.hills[0], bigDots('rgba(255,255,255,0.35)', 30, 5));
      f = hill(x, W, wl - 20, 46, 92, 2.2, T.hills[1], bigCheck('rgba(255,255,255,0.16)', 34));
      [0.06, 0.42, 0.55, 0.93].forEach(function (k, n) { pomTree(x, W * k, f(W * k) + 8, 0.72 + (n % 2) * 0.22, ['#6db56f', '#f2a0a8', '#8ccf7e', '#f3c76a'][n]); });
      hill(x, W, wl + 6, 26, 70, 4.2, T.hills[2], bigStripe('rgba(255,255,255,0.12)', 34));
    } else if (area === 1) {
      f = hill(x, W, wl - 50, 66, 130, 1.4, T.hills[0], bigStripe('rgba(255,255,255,0.28)', 40));
      var rx0 = W * 0.5; for (var q = 0.42; q < 0.7; q += 0.02) if (f(W * q) < f(rx0)) rx0 = W * q;   // the highest point in the middle
      var ry0 = f(rx0) + 10, rib = 'M' + rx0 + ',' + ry0 + ' C' + (rx0 - 30) + ',' + (ry0 + 26) + ' ' + (rx0 + 40) + ',' + (ry0 + 52) + ' ' + (rx0 - 8) + ',' + (wl + 12);
      thread(x, rib, dark(T.water[0], 0.18), 27); thread(x, rib, T.water[0], 23); thread(x, rib, '#ffffff', 2, [8, 7]);   // ribbon stream
      f = hill(x, W, wl - 14, 44, 88, 0.2, T.hills[1], bigDots('rgba(255,255,255,0.22)', 26, 4));
      [0.05, 0.36, 0.74, 0.95].forEach(function (k, n) { pomTree(x, W * k, f(W * k) + 8, 0.7 + (n % 3) * 0.16, ['#e8694a', '#f2b84b', '#d9576b', '#ee8f4f'][n], '#8a5a3a'); });
      hill(x, W, wl + 8, 22, 64, 3.1, T.hills[2], bigCheck('rgba(255,255,255,0.10)', 28));
    } else if (area === 2) {
      [[0.16, 150, 120], [0.83, 140, 130], [0.47, 178, 160]].forEach(function (m, n) {
        var cx = W * m[0], top = wl - m[1] + 20, w = m[2]; felt(x, P('M' + cx + ',' + top + ' L' + (cx + w) + ',' + (wl + 20) + ' L' + (cx - w) + ',' + (wl + 20) + ' Z'), n === 2 ? '#aab6ea' : '#c3ccf4', { inset: 6, sw: 2, dash: [9, 7], top: top, bottom: wl, ew: 2 });
        var cap = new Path2D(), cy = top + m[1] * 0.36, cw = w * 0.36; cap.moveTo(cx, top - 3); cap.lineTo(cx + cw, cy); for (i = 5; i >= -5; i--) cap.arc(cx + i * cw / 5.5, cy, cw / 11, 0, Math.PI); cap.closePath();
        x.fillStyle = '#fff'; x.fill(cap); x.strokeStyle = '#b4bfee'; x.lineWidth = 1.6; for (i = -2; i < 3; i++) { x.beginPath(); x.arc(cx + i * cw * 0.26, cy - 9, 3.6, 0, TAU); x.stroke(); }   // lace snow caps
      });
      f = hill(x, W, wl - 4, 34, 96, 1.1, T.hills[1], bigDots('rgba(255,255,255,0.4)', 24, 3));
      [0.04, 0.3, 0.64, 0.94].forEach(function (k, n) { pine(x, W * k, f(W * k) + 6, 0.8 + (n % 2) * 0.3, ['#8fc3c9', '#7fb0cf', '#a3c9e6', '#86b8c4'][n]); });
      hill(x, W, wl + 10, 18, 60, 2.6, '#eef1ff', bigCheck('rgba(150,165,230,0.16)', 26));
    } else if (area === 3) {
      hill(x, W, wl - 6, 16, 190, 1.1, T.hills[0]);
      var ix = W * 0.55;
      felt(x, P('M' + (ix - 120) + ',' + (wl + 14) + ' C' + (ix - 80) + ',' + (wl - 46) + ' ' + (ix + 70) + ',' + (wl - 50) + ' ' + (ix + 125) + ',' + (wl + 14) + ' Z'), T.hills[2], { inset: 5, sw: 2, dash: [8, 6], top: wl - 50, bottom: wl + 14, pattern: bigDots('rgba(255,255,255,0.35)', 22, 3) });
      [[-18, -100, -0.2], [32, -76, 0.25]].forEach(function (q) {   // palms
        x.save(); x.translate(ix + q[0], wl - 26); var tr = 'M0,0 Q' + q[2] * 60 + ',' + q[1] * 0.5 + ' ' + q[2] * 30 + ',' + q[1]; thread(x, tr, '#8f623a', 12); thread(x, tr, '#c08d58', 8, [7, 4]); x.translate(q[2] * 30, q[1]);
        for (var k = 0; k < 6; k++) { x.save(); x.rotate(-Math.PI + k * Math.PI / 5 * 1.02 - 0.05); felt(x, P('M0,-5 C18,-16 40,-12 52,4 C36,8 16,8 0,5 Z'), k % 2 ? '#5fb37a' : '#79c98c', { inset: 2.4 }); x.restore(); }
        button(x, 4, 6, 6, '#a9744a'); button(x, -6, 7, 5, '#8f623a'); x.restore();
      });
      x.save(); x.translate(W * 0.92, wl - 4);   // far sailboat
      felt(x, P('M-26,0 L26,0 L18,14 L-18,14 Z'), '#e2574c', { inset: 2.4 }); felt(x, P('M-2,-4 L-2,-46 L-26,-4 Z'), '#fff6e2', { inset: 2.6, top: -46, bottom: -4 }); felt(x, P('M3,-4 L3,-38 L22,-4 Z'), '#ffd36e', { inset: 2.4, top: -38, bottom: -4 }); x.restore();
    } else {
      for (i = 0; i < 7; i++) {
        var rx = W * (i / 6) + (r() - 0.5) * 40, rh = 50 + r() * 90, rw = 46 + r() * 34 + W * 0.02;
        felt(x, P('M' + (rx - rw) + ',' + (wl + 20) + ' C' + (rx - rw * 0.7) + ',' + (wl - rh * 0.6) + ' ' + (rx - rw * 0.3) + ',' + (wl - rh) + ' ' + rx + ',' + (wl - rh) + ' C' + (rx + rw * 0.4) + ',' + (wl - rh) + ' ' + (rx + rw * 0.7) + ',' + (wl - rh * 0.5) + ' ' + (rx + rw) + ',' + (wl + 20) + ' Z'),
          T.hills[i % 3], { inset: 5, sw: 2, dash: [8, 7], stitch: '#9a7bd0', top: wl - rh, bottom: wl + 20, pattern: i % 2 ? bigDots('rgba(255,216,107,0.35)', 26, 2.4) : null });
      }
    }
    // under water
    g = x.createLinearGradient(0, wl, 0, H); g.addColorStop(0, T.water[0]); g.addColorStop(0.45, T.water[1]); g.addColorStop(1, T.water[2]); x.fillStyle = g; x.fillRect(0, wl, W, H - wl);
    x.save(); x.globalAlpha = area === 4 ? 0.05 : 0.10; x.fillStyle = '#fff'; for (i = 0; i < 6; i++) { var lx = W * (0.1 + i * 0.17); x.beginPath(); x.moveTo(lx, wl); x.lineTo(lx + 36, wl); x.lineTo(lx - 10, H); x.lineTo(lx - 80, H); x.fill(); } x.restore();
    x.save(); x.globalAlpha = 0.22; x.strokeStyle = T.foam; x.lineWidth = 2; x.setLineDash([9, 9]); for (i = 1; i < (H - wl) / 68; i++) { x.beginPath(); for (var px = -10; px < W + 20; px += 20) x[px < 0 ? 'moveTo' : 'lineTo'](px, wl + i * 68 + Math.sin(px / 60 + i * 1.7) * 9); x.stroke(); } x.restore();
    hill(x, W, H - 10, 34, 110, area, T.ground, bigDots('rgba(255,255,255,0.16)', 26, 4));
    for (i = 0; i < 7; i++) button(x, r() * W, H - 14 - r() * 10, 6 + r() * 6, ['#f28b82', '#ffd36e', '#8fd0f5', '#c7a6f0', '#9fe0a3'][i % 5]);
    feltOver(x, 0, 0, W, H);
  }

  function ribbonWeed(x, px, py, h, c, t, k) {
    x.save(); x.lineCap = 'round'; x.lineJoin = 'round'; x.beginPath(); for (var i = 0; i <= 8; i++) { var y = i / 8; x[i ? 'lineTo' : 'moveTo'](px + Math.sin(t * 1.3 + k + y * 4) * 10 * y, py - y * h); }
    x.strokeStyle = dark(c, 0.25); x.lineWidth = 12; x.stroke(); x.strokeStyle = c; x.lineWidth = 9; x.stroke(); x.strokeStyle = light(c, 0.55); x.lineWidth = 1.6; x.setLineDash([5, 5]); x.stroke(); x.restore();
  }

  // ---------- logo: every letter on its own patch ----------
  var LOGO_FONT = '"Arial Rounded MT Bold","Trebuchet MS","Segoe UI",sans-serif';
  function logo(x, text, size, colors) {
    var cols = colors || ['#f28b82', '#ffc94f', '#7cc794', '#7fbdf0', '#b795ea', '#ffa66b'], gap = size * 0.96, w = 0, i, k = 0;
    for (i = 0; i < text.length; i++) w += text[i] === ' ' ? gap * 0.45 : gap;
    var px = -w / 2 + gap / 2;
    for (i = 0; i < text.length; i++) {
      if (text[i] === ' ') { px += gap * 0.45; continue; }
      var s = size * 0.5, c = cols[k++ % cols.length], patch = rrect(-s, -s, s * 2, s * 2, s * 0.3);
      x.save(); x.translate(px, Math.sin(i * 1.9) * size * 0.06); x.rotate(Math.sin(i * 2.7) * 0.07);
      x.save(); x.shadowColor = 'rgba(50,25,70,0.35)'; x.shadowBlur = size * 0.12; x.shadowOffsetY = size * 0.06; x.fillStyle = c; x.fill(patch); x.restore();
      felt(x, patch, c, { inset: size * 0.07, sw: size * 0.03, dash: [size * 0.09, size * 0.07], stitch: '#ffffff', top: -s, bottom: s, ew: size * 0.025 });
      x.font = '900 ' + size * 0.72 + 'px ' + LOGO_FONT; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round';
      x.strokeStyle = '#4a2b5a'; x.lineWidth = size * 0.16; x.strokeText(text[i], 0, size * 0.04); x.fillStyle = '#fffaf0'; x.fillText(text[i], 0, size * 0.04); x.restore();
      px += gap;
    }
    return w;
  }

  // ---------- UI icons, drawn in an 84 x 84 space ----------
  function rodIcon(x, r) {
    x.save(); x.lineCap = 'round'; x.beginPath(); x.moveTo(-30, 30); x.quadraticCurveTo(0, 4, 28, -32);
    x.strokeStyle = dark(r.c[1], 0.35); x.lineWidth = 10; x.stroke(); x.strokeStyle = r.c[0]; x.lineWidth = 7; x.stroke(); x.strokeStyle = r.c[1]; x.setLineDash([6, 9]); x.lineCap = 'butt'; x.stroke(); x.setLineDash([]);
    x.strokeStyle = '#8f6b9e'; x.lineWidth = 1.8; x.beginPath(); x.moveTo(28, -32); x.quadraticCurveTo(34, -4, 24, 14); x.stroke(); button(x, 24, 18, 8, '#ff6f61'); button(x, -17, 18, 9, r.c[1]); x.restore();
  }
  function wheel(x) { for (var i = 0; i < 8; i++) { x.save(); x.rotate(i * TAU / 8); felt(x, rrect(-7, -36, 14, 14, 3), '#b9c3da', { stitch: false, shade: false }); x.restore(); } felt(x, ell(0, 0, 27, 27), '#cfd8ea', { inset: 4, stitch: '#7f8cab' }); }
  var ICON = {
    coin: function (x) { button(x, 0, 0, 36, '#f7b733'); },
    thread: function (x) { felt(x, rrect(-24, -34, 48, 12, 5), '#dcae74', { stitch: false }); felt(x, rrect(-24, 22, 48, 12, 5), '#dcae74', { stitch: false }); felt(x, rrect(-17, -24, 34, 48, 4), '#ffd24a', { stitch: false, pattern: function (q) { q.strokeStyle = '#d99a1c'; q.lineWidth = 2.6; for (var i = -5; i < 6; i++) { q.beginPath(); q.moveTo(-20, i * 6); q.lineTo(20, i * 6 - 5); q.stroke(); } } }); },
    gear: function (x) { rodIcon(x, { c: ['#f28fb0', '#c4557e'] }); },
    up: function (x) { felt(x, P('M0,-34 L30,-2 L13,-2 L13,32 L-13,32 L-13,-2 L-30,-2 Z'), '#7cc794', { inset: 4, top: -34, bottom: 32, stitch: '#fff' }); },
    map: function (x) { felt(x, P('M-34,-24 L-12,-32 L12,-24 L34,-32 L34,24 L12,32 L-12,24 L-34,32 Z'), '#ffe1a8', { inset: 3.6, top: -32, bottom: 32, stitch: '#d99a4f' }); thread(x, 'M-22,14 Q-8,-8 4,6 T22,-12', '#e2574c', 4, [7, 6]); button(x, 22, -13, 7, '#e2574c'); },
    book: function (x) { var c = ['#f28b82', '#ffd36e', '#8fc7f0', '#9fe0a3']; [[-34, -34], [1, -34], [-34, 1], [1, 1]].forEach(function (p, i) { felt(x, rrect(p[0], p[1], 33, 33, 5), c[i], { inset: 3.4, top: p[1], bottom: p[1] + 31, stitch: '#fff' }); }); A.drawFish(x, BB.logic.fishById.frostfelt_smelt, 52, 0); },
    haggle: function (x) { felt(x, star(0, 0, 38, 29, 12), '#ffb27a', { inset: 4, stitch: '#fff', top: -36, bottom: 36 }); button(x, 0, 0, 18, '#f7b733'); },
    quick: function (x) { felt(x, P('M-8,36 L-1,6 L-24,8 L8,-38 L5,-9 L26,-9 Z'), '#ffd84f', { inset: 3.4, top: -34, bottom: 30, stitch: '#fff', edge: '#c9962a' }); },
    auto: function (x) { wheel(x); felt(x, ell(0, 6, 12, 10), '#ff9fb0', { stitch: false }); [[-13, -7], [0, -12], [13, -7]].forEach(function (p) { felt(x, ell(p[0], p[1], 4.8, 5.8), '#ff9fb0', { stitch: false }); }); },
    gearwheel: function (x) { wheel(x); x.fillStyle = '#7f8cab'; x.beginPath(); x.arc(0, 0, 11, 0, TAU); x.fill(); },
    luck: function (x) { for (var i = 0; i < 4; i++) { x.save(); x.rotate(i * Math.PI / 2 + Math.PI / 4); felt(x, P('M0,0 C-18,-8 -20,-34 0,-28 C20,-34 18,-8 0,0 Z'), '#7fcf86', { inset: 3, top: -30, bottom: 0, stitch: '#e7ffe4' }); x.restore(); } thread(x, 'M0,4 Q6,22 18,34', '#5aa564', 5); button(x, 0, 0, 7, '#ffd84f'); },
    basket: function (x) { x.save(); x.translate(0, 22); x.scale(1.22, 1.35); drawBasket(x); x.restore(); },
    mouse: function (x) {
      felt(x, ell(-18, -18, 15, 15), '#b7b0c9', { inset: 3 }); felt(x, ell(18, -18, 15, 15), '#b7b0c9', { inset: 3 }); felt(x, P('M0,34 C-24,30 -32,6 -24,-10 C-16,-22 16,-22 24,-10 C32,6 24,30 0,34 Z'), '#cdc7dc', { top: -24, bottom: 32 });
      bead(x, -10, 0, 4.8); bead(x, 10, 0, 4.8); cheek(x, -17, 11, 4.6); cheek(x, 17, 11, 4.6); x.fillStyle = '#e8708f'; x.beginPath(); x.arc(0, 12, 4.2, 0, TAU); x.fill();
      thread(x, 'M-7,16 L-28,14 M-7,19 L-26,24 M7,16 L28,14 M7,19 L26,24', '#8f87a6', 1.5); felt(x, rrect(-17, -34, 34, 13, 4), '#4f9aa8', { stitch: false, top: -34, bottom: -20 });
    },
    twin: function (x) { [-11, 21].forEach(function (k) { var p = 'M' + k + ',-30 L' + k + ',14 A12,12 0 1 1 ' + (k - 22) + ',8'; thread(x, p, '#5a6a8f', 8); thread(x, p, '#c3cfe6', 4.4); button(x, k, -30, 7, '#ff6f61'); }); },
    gold: function (x) { felt(x, rrect(-32, -32, 64, 64, 12), '#ffd24a', { inset: 7, sw: 3, dash: [8, 6], stitch: '#fff8dc', top: -32, bottom: 32 }); button(x, 0, 0, 15, '#f0a022'); },
    swift: function (x) { ICON.thread(x); x.save(); x.translate(16, 10); x.scale(0.62, 0.62); ICON.quick(x); x.restore(); },
    clover: function (x) { felt(x, rrect(-34, -34, 68, 68, 12), '#e7f7dd', { inset: 5, stitch: '#7fcf86', top: -34, bottom: 34 }); x.save(); x.scale(0.72, 0.72); ICON.luck(x); x.restore(); },
    start: function (x) { thread(x, 'M-14,-10 C-14,-34 14,-34 14,-10', '#b5413c', 6); felt(x, rrect(-32, -12, 64, 44, 8), '#e2574c', { inset: 4, top: -12, bottom: 30, pattern: function (q) { A.PAT.gingham(q, ['', '#ffffff']); } }); button(x, 0, 8, 9, '#ffd24a'); },
    nap: function (x) { felt(x, P('M12,-32 C-18,-34 -36,-10 -28,12 C-20,34 12,38 28,20 C4,24 -12,4 12,-32 Z'), '#ffe48a', { inset: 4, top: -32, bottom: 34, stitch: '#fff', edge: '#d1a93c' }); x.fillStyle = '#7f8ce0'; x.font = '900 24px ' + LOGO_FONT; x.fillText('z', 10, -2); x.font = '900 17px ' + LOGO_FONT; x.fillText('z', 24, -16); },
    shine: function (x) { felt(x, star(0, 0, 38, 14, 4), '#c7a6f0', { inset: 3, top: -36, bottom: 36, stitch: '#fff' }); x.fillStyle = '#ffd24a'; x.fill(star(24, -22, 12, 4.4, 4)); x.fill(star(-24, 22, 10, 3.6, 4)); },
    timing: function (x) { felt(x, rrect(-7, -38, 14, 12, 3), '#e39a5f', { stitch: false }); felt(x, ell(0, 4, 31, 31), '#ffd24a', { inset: 4, stitch: '#fff' }); x.fillStyle = '#fffaf0'; x.beginPath(); x.arc(0, 4, 21, 0, TAU); x.fill(); thread(x, 'M0,4 L0,-10 M0,4 L11,10', '#4a2b5a', 4); },
    film: function (x) { felt(x, rrect(-36, -27, 72, 54, 12), '#7f6bd6', { inset: 4, stitch: '#fff', top: -24, bottom: 24 }); x.fillStyle = '#fff'; x.fill(P('M-10,-14 L16,0 L-10,14 Z')); },
    errand: function (x) { felt(x, rrect(-26, -32, 52, 66, 7), '#fffaf0', { inset: 4, stitch: '#e8a14a', top: -32, bottom: 32, edge: '#c9a06a' }); thread(x, 'M-13,-11 L13,-11 M-13,3 L13,3 M-13,17 L4,17', '#b48ac9', 5); button(x, 0, -31, 8, '#e2574c'); },
    sound: function (x) { felt(x, P('M-32,-12 L-14,-12 L6,-30 L6,30 L-14,12 L-32,12 Z'), '#7fbdf0', { inset: 3, stitch: '#fff', top: -30, bottom: 30 }); thread(x, 'M16,-12 Q24,0 16,12 M25,-21 Q39,0 25,21', '#5b7fc4', 5.5); },
    muted: function (x) { felt(x, P('M-32,-12 L-14,-12 L6,-30 L6,30 L-14,12 L-32,12 Z'), '#b9b3c9', { inset: 3, stitch: '#fff', top: -30, bottom: 30 }); thread(x, 'M15,-11 L35,11 M35,-11 L15,11', '#e2574c', 6.5); },
    lock: function (x) { thread(x, 'M-15,-4 L-15,-16 C-15,-36 15,-36 15,-16 L15,-4', '#a59bbd', 8); felt(x, rrect(-25, -6, 50, 38, 8), '#c9bfdd', { inset: 4, stitch: '#fff', top: -6, bottom: 32 }); button(x, 0, 13, 8, '#f7b733'); },
    yarn: function (x) { yarnBall(x, 34, '#ff8fb0', 0); }
  };
  function yarnBall(x, r, c, rot) {
    x.save(); x.rotate(rot); felt(x, ell(0, 0, r, r), c, { stitch: false, top: -r, bottom: r, pattern: function (q) {
      q.lineWidth = r * 0.085; for (var k = 0; k < 3; k++) { q.save(); q.rotate(k * 1.05 + 0.3); for (var i = -3; i < 4; i++) { q.strokeStyle = (i + k) & 1 ? light(c, 0.35) : dark(c, 0.16); q.beginPath(); q.ellipse(0, i * r * 0.2 - r * 0.2 * (k - 1), r * 1.1, r * 0.5, 0, 0.1, Math.PI - 0.1); q.stroke(); } q.restore(); }
    } }); x.restore();
  }

  function icon(name, px) {
    var dpr = Math.min(2.5, window.devicePixelRatio || 1), c = A.makeCanvas(px * dpr, px * dpr), x = c.getContext('2d');
    x.translate(c.width / 2, c.height / 2); x.scale(px * dpr / 84, px * dpr / 84); x.lineJoin = 'round';
    if (typeof name === 'string') ICON[name](x); else name(x);
    c.style.width = c.style.height = px + 'px'; c.className = 'ico'; c.setAttribute('aria-hidden', 'true'); return c;
  }
  function baitIcon(b) { return function (x) { felt(x, ell(0, 24, 34, 12), '#d7c2a4', { stitch: false, top: 10, bottom: 36 }); pom(x, 0, -2, 29, b.c); bead(x, -9, -4, 4.2); bead(x, 10, -4, 4.2); smile(x, 0, 2, 4.4); }; }

  Object.assign(A, {
    drawPip: drawPip, drawArm: drawArm, drawSpool: drawSpool, drawBasket: drawBasket, THEME: THEME, backdrop: backdrop, cloud: cloud,
    ribbonWeed: ribbonWeed, logo: logo, icon: icon, rodIcon: rodIcon, baitIcon: baitIcon, yarnBall: yarnBall
  });
})(window.BB);
