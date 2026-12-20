/* Bobbin Bay - procedural felt-and-thread artist, part 1: tools, patterns and all 45 fish.
   Everything on screen is drawn with canvas paths; there are no image files. */
(function (BB) {
  'use strict';
  var TAU = Math.PI * 2;

  // ---------- colour helpers ----------
  function rgb(h) { var n = parseInt(h.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; }
  function mix(a, b, t) {
    var x = rgb(a), y = rgb(b);
    return '#' + [0, 1, 2].map(function (i) { return Math.round(x[i] + (y[i] - x[i]) * t).toString(16).padStart(2, '0'); }).join('');
  }
  function dark(c, t) { return mix(c, '#2b1d3a', t); }
  function light(c, t) { return mix(c, '#ffffff', t); }
  function alpha(c, a) { var r = rgb(c); return 'rgba(' + r[0] + ',' + r[1] + ',' + r[2] + ',' + a + ')'; }
  function seeded(n) { return function () { n = n * 16807 % 2147483647; return (n - 1) / 2147483646; }; }
  function makeCanvas(w, h) { var c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; }

  // ---------- path helpers ----------
  function P(d) { return new Path2D(d); }
  function ell(cx, cy, rx, ry, rot) { var p = new Path2D(); p.ellipse(cx, cy, rx, ry, rot || 0, 0, TAU); return p; }
  function rrect(x, y, w, h, r) {
    var p = new Path2D(); r = Math.min(r, w / 2, h / 2);
    p.moveTo(x + r, y); p.arcTo(x + w, y, x + w, y + h, r); p.arcTo(x + w, y + h, x, y + h, r);
    p.arcTo(x, y + h, x, y, r); p.arcTo(x, y, x + w, y, r); p.closePath(); return p;
  }
  function star(cx, cy, r1, r2, n, rot) {
    var p = new Path2D();
    for (var i = 0; i < n * 2; i++) { var a = (rot || 0) - Math.PI / 2 + i * Math.PI / n, r = i % 2 ? r2 : r1; p[i ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * r, cy + Math.sin(a) * r); }
    p.closePath(); return p;
  }

  /* One piece of felt: fill, optional pattern, dashed seam inside a hem, soft shading, darker edge. */
  function felt(ctx, path, color, o) {
    o = o || {};
    var inset = o.inset === undefined ? 3 : o.inset, sw = o.sw || 1.3;
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.fillStyle = color; ctx.fill(path);
    ctx.save(); ctx.clip(path);
    if (o.pattern) { ctx.save(); o.pattern(ctx); ctx.restore(); }
    if (o.stitch !== false) {
      ctx.strokeStyle = o.stitch || light(color, 0.6); ctx.lineWidth = 2 * (inset + sw); ctx.setLineDash(o.dash || [4.2, 3]); ctx.stroke(path);
      ctx.setLineDash([]); ctx.strokeStyle = o.hem || color; ctx.lineWidth = 2 * inset; ctx.stroke(path);
    }
    if (o.shade !== false) {
      var y0 = o.top === undefined ? -30 : o.top, y1 = o.bottom === undefined ? 30 : o.bottom, g = ctx.createLinearGradient(0, y0, 0, y1);
      g.addColorStop(0, 'rgba(255,255,255,0.28)'); g.addColorStop(0.45, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(50,20,70,0.22)');
      ctx.fillStyle = g; ctx.fillRect(-3000, y0 - 80, 6000, y1 - y0 + 400);
    }
    ctx.restore();
    if (o.edge !== false) { ctx.strokeStyle = o.edge || dark(color, 0.32); ctx.lineWidth = o.ew || 1.6; ctx.stroke(path); }
    ctx.restore();
  }
  function thread(ctx, d, color, w, dash) {
    ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = w || 1.6; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    if (dash) ctx.setLineDash(dash);
    ctx.stroke(typeof d === 'string' ? P(d) : d); ctx.restore();
  }

  // ---------- face parts ----------
  function bead(ctx, x, y, r) {
    ctx.fillStyle = '#2a1a33'; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x + r * 0.32, y - r * 0.36, r * 0.36, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.65)'; ctx.beginPath(); ctx.arc(x - r * 0.35, y + r * 0.38, r * 0.16, 0, TAU); ctx.fill();
  }
  function button(ctx, x, y, r, color, holes) {
    ctx.save(); ctx.translate(x, y);
    ctx.fillStyle = dark(color, 0.3); ctx.beginPath(); ctx.arc(0, r * 0.1, r, 0, TAU); ctx.fill();
    ctx.fillStyle = color; ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill();
    ctx.strokeStyle = light(color, 0.45); ctx.lineWidth = r * 0.12; ctx.beginPath(); ctx.arc(0, 0, r * 0.76, 0, TAU); ctx.stroke();
    ctx.fillStyle = dark(color, 0.14); ctx.beginPath(); ctx.arc(0, 0, r * 0.62, 0, TAU); ctx.fill();
    var n = holes || 4, k = r * 0.25; ctx.fillStyle = dark(color, 0.65);
    for (var i = 0; i < n; i++) { var a = Math.PI / 4 + i * TAU / n; ctx.beginPath(); ctx.arc(Math.cos(a) * k * 1.1, Math.sin(a) * k * 1.1, r * 0.12, 0, TAU); ctx.fill(); }
    ctx.strokeStyle = light(color, 0.7); ctx.lineWidth = r * 0.09; ctx.lineCap = 'round';
    if (n === 4) { ctx.beginPath(); ctx.moveTo(-k * 0.78, -k * 0.78); ctx.lineTo(k * 0.78, k * 0.78); ctx.moveTo(k * 0.78, -k * 0.78); ctx.lineTo(-k * 0.78, k * 0.78); ctx.stroke(); }
    ctx.restore();
  }
  function cheek(ctx, x, y, r) { ctx.fillStyle = 'rgba(255,105,130,0.42)'; ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.68, 0, 0, TAU); ctx.fill(); }
  function smile(ctx, x, y, w, c) { ctx.strokeStyle = c || '#4a2b45'; ctx.lineWidth = 1.5; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(x, y, w, 0.25, Math.PI - 0.25); ctx.stroke(); }
  function glowDot(x, px, py, r, c) { var g = x.createRadialGradient(px, py, 0, px, py, r); g.addColorStop(0, alpha(c, 0.9)); g.addColorStop(1, alpha(c, 0)); x.fillStyle = g; x.beginPath(); x.arc(px, py, r, 0, TAU); x.fill(); }
  function pom(x, px, py, r, c) {
    x.fillStyle = c; x.beginPath(); x.arc(px, py, r * 0.86, 0, TAU); x.fill(); x.lineCap = 'round'; x.lineWidth = Math.max(0.9, r * 0.13);
    var q = seeded(Math.abs(Math.round(px * 7 + py * 13 + r * 31)) + 900);
    for (var i = 0; i < 46; i++) {
      var a = q() * TAU, k = r * (0.35 + q() * 0.65); x.strokeStyle = q() < 0.5 ? light(c, 0.35) : dark(c, 0.14);
      x.beginPath(); x.moveTo(px + Math.cos(a) * k * 0.6, py + Math.sin(a) * k * 0.6); x.lineTo(px + Math.cos(a) * k, py + Math.sin(a) * k); x.stroke();
    }
  }

  // ---------- fabric patterns (drawn inside a clipped body, unit space about -60..60) ----------
  var PAT = {
    none: function () {},
    dots: function (x, c) { x.fillStyle = c[1]; for (var j = -3; j < 4; j++) for (var i = -5; i < 6; i++) { x.beginPath(); x.arc(i * 12 + (j & 1) * 6, j * 10.5, 3.1, 0, TAU); x.fill(); } },
    fuzz: function (x, c) {
      var r = seeded(11); x.lineWidth = 1.1; x.lineCap = 'round';
      for (var i = 0; i < 190; i++) { var px = r() * 110 - 55, py = r() * 80 - 40; x.strokeStyle = r() < 0.55 ? alpha(c[1], 0.8) : alpha(c[2], 0.55); x.beginPath(); x.moveTo(px, py); x.lineTo(px - 3 - r() * 3, py + r() * 4 - 2); x.stroke(); }
    },
    gingham: function (x, c) { x.fillStyle = alpha(c[1], 0.62); for (var i = -6; i < 7; i++) { x.fillRect(i * 12, -60, 6, 120); x.fillRect(-70, i * 12, 140, 6); } },
    stripes: function (x, c) { x.fillStyle = c[1]; for (var i = -4; i < 5; i++) { x.beginPath(); x.moveTo(i * 15, -50); x.lineTo(i * 15 + 7, -50); x.quadraticCurveTo(i * 15 + 1, 0, i * 15 + 7, 50); x.lineTo(i * 15, 50); x.quadraticCurveTo(i * 15 - 6, 0, i * 15, -50); x.fill(); } },
    bars: function (x, c) { x.strokeStyle = c[1]; x.lineWidth = 3.6; for (var i = -4; i < 3; i++) { x.beginPath(); x.moveTo(i * 10 + 4, -40); x.quadraticCurveTo(i * 10 + 12, -14, i * 10 + 2, 0); x.stroke(); } },
    zigzag: function (x, c) { x.strokeStyle = c[1]; x.lineWidth = 3.4; x.lineJoin = 'round'; for (var j = -2; j < 3; j++) { x.beginPath(); for (var i = -8; i < 9; i++) x[i === -8 ? 'moveTo' : 'lineTo'](i * 7.5, j * 11 + (i & 1 ? 4 : -4)); x.stroke(); } },
    knit: function (x, c) {
      x.strokeStyle = alpha(c[1], 0.95); x.lineWidth = 2.6; x.lineCap = 'round'; var i, j;
      for (j = -1; j < 2; j += 2) for (i = -8; i < 9; i++) { x.beginPath(); x.moveTo(i * 8 - 3, j * 11 - 3); x.lineTo(i * 8, j * 11 + 2); x.lineTo(i * 8 + 3, j * 11 - 3); x.stroke(); }
      x.fillStyle = c[1]; for (i = -5; i < 6; i++) x.fill(star(i * 14, 0, 5, 1.8, 4));
    },
    doily: function (x, c) {
      x.strokeStyle = c[1]; x.lineWidth = 1.7;
      [9, 18, 27, 36].forEach(function (r, k) { x.beginPath(); x.arc(0, 0, r, 0, TAU); x.stroke(); var n = 8 + k * 5; for (var i = 0; i < n; i++) { var a = i / n * TAU; x.beginPath(); x.arc(Math.cos(a) * (r + 4), Math.sin(a) * (r + 4), 2.6, 0, TAU); x.stroke(); } });
    },
    snow: function (x, c) {
      x.strokeStyle = c[1]; x.lineWidth = 2.4; x.lineCap = 'round';
      for (var i = 0; i < 6; i++) { x.save(); x.translate(-8, 2); x.rotate(i * Math.PI / 3); x.beginPath(); x.moveTo(0, 0); x.lineTo(0, -21); x.moveTo(-6, -18); x.lineTo(0, -12); x.lineTo(6, -18); x.moveTo(-4, -10); x.lineTo(0, -6); x.lineTo(4, -10); x.stroke(); x.restore(); }
    },
    beads: function (x, c) { for (var j = -1; j < 2; j++) for (var i = -8; i < 9; i++) { x.fillStyle = (i + j + 30) % 3 ? c[1] : '#ffb3c7'; x.beginPath(); x.arc(i * 7 + j * 3, j * 8, 2.5, 0, TAU); x.fill(); } },
    denim: function (x, c) {
      x.strokeStyle = alpha(c[1], 0.3); x.lineWidth = 1; for (var i = -40; i < 40; i++) { x.beginPath(); x.moveTo(i * 4, -60); x.lineTo(i * 4 + 50, 60); x.stroke(); }
      x.strokeStyle = c[2]; x.lineWidth = 1.5; x.setLineDash([4, 2.6]); x.beginPath(); x.moveTo(-8, -50); x.quadraticCurveTo(-16, 0, -8, 50); x.moveTo(-5, -50); x.quadraticCurveTo(-13, 0, -5, 50); x.stroke();
    },
    rivets: function (x, c) { for (var j = -1; j < 2; j++) for (var i = -3; i < 2; i++) { var px = i * 13 + (j & 1) * 6, py = j * 13 - 2; x.fillStyle = c[2]; x.beginPath(); x.arc(px, py, 3, 0, TAU); x.fill(); x.fillStyle = '#fff6d9'; x.beginPath(); x.arc(px - 0.8, py - 0.9, 1.1, 0, TAU); x.fill(); } },
    zipper: function (x, c) {
      x.fillStyle = c[1]; x.beginPath(); x.ellipse(6, 20, 50, 16, 0, 0, TAU); x.fill();
      x.strokeStyle = '#f0c25a'; x.lineWidth = 1.6; x.beginPath(); x.moveTo(-40, 3); x.lineTo(24, 3); x.stroke();
      for (var i = -13; i < 8; i++) { x.fillStyle = '#f0c25a'; x.fillRect(i * 3.1, i & 1 ? 0.4 : 3, 1.8, 3); } x.fill(rrect(21, 1, 7, 10, 2));
    },
    cord: function (x, c) { x.strokeStyle = alpha(c[1], 0.45); x.lineWidth = 1.6; for (var i = -14; i < 15; i++) { x.beginPath(); x.moveTo(i * 4.2, -60); x.lineTo(i * 4.2, 60); x.stroke(); } },
    scales: function (x, c) { x.strokeStyle = alpha(c[1], 0.85); x.lineWidth = 1.4; for (var j = -5; j < 6; j++) for (var i = -8; i < 9; i++) { x.beginPath(); x.arc(i * 9 + (j & 1) * 4.5, j * 6, 4.6, 0, Math.PI); x.stroke(); } },
    sequins: function (x, c) {
      for (var j = -5; j < 6; j++) for (var i = -8; i < 9; i++) {
        var px = i * 8 + (j & 1) * 4, py = j * 7; x.fillStyle = [c[1], '#7fb6ff', '#c8a8ff'][Math.abs(i * 2 + j * 3) % 3]; x.globalAlpha = 0.75; x.beginPath(); x.arc(px, py, 2.9, 0, TAU); x.fill();
        x.globalAlpha = 1; x.fillStyle = 'rgba(255,255,255,0.85)'; x.beginPath(); x.arc(px - 1, py - 1, 0.8, 0, TAU); x.fill();
      }
    },
    moons: function (x, c) { [[-20, -9, 8], [-2, 9, 6], [-28, 10, 5], [6, -15, 5]].forEach(function (m) { x.fillStyle = c[1]; x.beginPath(); x.arc(m[0], m[1], m[2], 0.9, TAU - 0.9); x.quadraticCurveTo(m[0] - m[2] * 0.35, m[1], m[0] + m[2] * 0.62, m[1] + m[2] * 0.78); x.fill(); }); },
    stars: function (x, c) { var r = seeded(5); for (var i = 0; i < 26; i++) { x.fillStyle = i % 4 ? c[1] : '#9fe8ff'; var s = 1.4 + r() * 2.8; x.fill(star(r() * 110 - 55, r() * 70 - 35, s * 1.5, s * 0.6, 5, r())); } },
    pocket: function (x, c) {
      x.fillStyle = c[1]; var p = P('M-22,-6 L8,-6 L8,8 Q8,18 -7,20 Q-22,18 -22,8 Z'); x.fill(p);
      x.strokeStyle = c[2]; x.lineWidth = 1.5; x.setLineDash([3.4, 2.6]); x.stroke(P('M-19,-2 L5,-2 M-19,1 L-19,7 Q-19,15 -7,17 Q5,15 5,7 L5,1')); x.setLineDash([]); button(x, -7, -2, 3.2, '#e8a14a');
    },
    patches: function (x, c) {
      [['M-34,-24 L-6,-22 L-10,2 L-36,0 Z', c[1]], ['M6,-26 L30,-18 L26,-2 L4,-6 Z', c[2]], ['M-22,6 L2,4 L4,26 L-18,26 Z', '#7fb9b1'], ['M14,4 L34,6 L30,22 L12,22 Z', c[1]]].forEach(function (q) {
        var p = P(q[0]); x.fillStyle = q[1]; x.fill(p); x.strokeStyle = dark(q[1], 0.35); x.lineWidth = 1.3; x.setLineDash([3, 2.4]); x.stroke(p); x.setLineDash([]);
      });
    },
    quilt: function (x, c) {
      var cols = [c[1], '#f3c76a', '#7fb9b1', '#f7efe0', '#b493d6', '#f2a0a8'];
      for (var j = -3; j < 3; j++) for (var i = -4; i < 4; i++) { x.fillStyle = cols[(i * 3 + j * 5 + 60) % 6]; x.fillRect(i * 14, j * 14, 14, 14); x.strokeStyle = 'rgba(60,30,60,0.4)'; x.lineWidth = 1; x.setLineDash([2.6, 2]); x.strokeRect(i * 14, j * 14, 14, 14); }
      x.setLineDash([]);
    },
    rainbow: function (x) { ['#ff8fa3', '#ffbe76', '#ffe38a', '#9fe0a3', '#8fd0f5', '#c7a6f0'].forEach(function (q, i) { var k = 12 - i * 10; x.fillStyle = q; x.beginPath(); x.moveTo(k, -50); x.lineTo(k + 10, -50); x.quadraticCurveTo(k - 1, 0, k + 10, 50); x.lineTo(k, 50); x.quadraticCurveTo(k - 11, 0, k, -50); x.fill(); }); },
    lace: function (x, c) { x.strokeStyle = c[1]; x.lineWidth = 2; for (var i = -8; i < 9; i++) { x.beginPath(); x.moveTo(i * 10, -40); x.lineTo(i * 10 + 10, 40); x.moveTo(i * 10 + 10, -40); x.lineTo(i * 10, 40); x.stroke(); } }
  };

  // ---------- generic fish bodies: outline + where the parts go ----------
  var BODY = {
    slim: { d: 'M46,1 C36,-15 4,-20 -36,-5 L-36,5 C4,20 36,16 46,1 Z', eye: [28, -3, 4.6], tail: [-34, 0, 1], top: [2, -15, 1], bot: [-6, 14, 0.8], fin: [8, 5], cheek: [27, 6] },
    oval: { d: 'M44,2 C40,-20 18,-28 -6,-25 C-24,-22 -34,-10 -37,-2 L-37,4 C-34,14 -22,24 -4,26 C18,28 40,22 44,2 Z', eye: [25, -5, 5.6], tail: [-35, 1, 1.05], top: [-2, -24, 1.1], bot: [-8, 25, 0.8], fin: [4, 8], cheek: [26, 7] },
    round: { d: 'M38,2 C38,-20 20,-32 0,-32 C-22,-32 -36,-18 -36,1 C-36,20 -22,33 0,33 C20,33 38,22 38,2 Z', eye: [20, -6, 6], tail: [-34, 1, 0.9], top: [-4, -31, 0.8], bot: [-6, 32, 0.6], fin: [0, 9], cheek: [22, 7] },
    boxy: { d: 'M42,0 C42,-18 34,-26 16,-26 L-18,-25 C-32,-24 -37,-12 -37,0 C-37,14 -32,24 -18,25 L16,27 C34,27 42,18 42,0 Z', eye: [25, -8, 5.6], tail: [-35, 0, 1], top: [-6, -25, 1], bot: [-8, 25, 0.7], fin: [18, 11], cheek: [29, 3] },
    tall: { d: 'M42,2 C34,-18 18,-38 -8,-38 C-22,-34 -34,-14 -37,-3 L-37,4 C-34,16 -22,36 -8,39 C18,38 34,20 42,2 Z', eye: [23, -5, 5.2], tail: [-35, 1, 0.95], top: [-12, -35, 1], bot: [-14, 36, 0.9], fin: [2, 8], cheek: [23, 6] },
    disc: { d: 'M36,0 A36,36 0 1 1 -36,0 A36,36 0 1 1 36,0 Z', eye: [23, -7, 5], tail: [-34, 0, 0.9], top: [-2, -34, 1], bot: [-2, 34, 0.8], fin: [10, 12], cheek: [24, 4] },
    koi: { d: 'M47,2 C42,-16 16,-24 -8,-20 C-24,-17 -34,-8 -40,-3 L-40,4 C-32,10 -20,18 -4,21 C18,24 42,18 47,2 Z', eye: [30, -4, 5], tail: [-38, 0, 1.25], top: [0, -20, 1.2], bot: [-12, 18, 0.9], fin: [10, 10], cheek: [31, 6] },
    tuna: { d: 'M48,1 C38,-20 10,-27 -14,-20 C-26,-15 -36,-6 -42,-2 L-42,3 C-34,8 -24,17 -10,22 C12,28 38,20 48,1 Z', eye: [30, -5, 4.8], tail: [-40, 0, 1.2], top: [0, -23, 1.1], bot: [-10, 21, 0.9], fin: [12, 7], cheek: [31, 4] },
    pike: { d: 'M54,3 C42,-4 34,-13 8,-14 C-12,-15 -30,-9 -42,-4 L-42,4 C-28,10 -8,15 14,14 C34,12 46,9 54,3 Z', eye: [27, -4, 4.4], tail: [-40, 0, 1.1], top: [-22, -11, 0.9], bot: [-22, 11, 0.8], fin: [8, 6], cheek: [27, 5] },
    long: { d: 'M48,0 C46,-12 34,-14 18,-13 C-4,-12 -24,-10 -42,-5 L-42,5 C-24,11 -4,13 18,13 C36,14 46,12 48,0 Z', eye: [33, -4, 4.4], tail: [-40, 0, 0.8], top: [-14, -11, 0.8], bot: [-16, 11, 0.6], fin: [14, 6], cheek: [33, 5] },
    cat: { d: 'M46,3 C46,-16 30,-22 10,-20 C-10,-18 -28,-9 -40,-4 L-40,5 C-28,14 -8,20 12,21 C34,22 46,18 46,3 Z', eye: [28, -7, 4.8], tail: [-38, 0, 1], top: [-8, -17, 0.9], bot: [-14, 16, 0.7], fin: [8, 9], cheek: [30, 4] },
    angel: { d: 'M40,0 C30,-18 14,-28 -6,-28 C-22,-24 -32,-10 -35,-3 L-35,4 C-32,12 -22,26 -6,29 C14,30 30,18 40,0 Z', eye: [21, -5, 5], tail: [-33, 0, 1.1], top: null, bot: null, fin: [4, 7], cheek: [22, 6] },
    shark: { d: 'M50,-2 C40,-18 12,-24 -12,-17 C-26,-13 -36,-6 -44,-3 L-44,3 C-30,8 -14,17 8,18 C30,18 46,10 50,-2 Z', eye: [28, -6, 4.4], tail: [-42, 0, 1.25], top: null, bot: null, fin: null, cheek: [25, 3] },
    angler: { d: 'M44,6 C42,-18 24,-30 0,-29 C-22,-27 -34,-12 -37,-3 L-37,4 C-34,18 -20,30 2,31 C26,32 46,26 44,6 Z', eye: [20, -10, 5.4], tail: [-35, 1, 0.95], top: [-12, -27, 0.9], bot: [-10, 29, 0.7], fin: [-6, 10], cheek: [12, 0] }
  };
  var TAIL = {
    fork: 'M4,0 C-8,-6 -16,-18 -26,-20 C-22,-10 -20,-4 -19,0 C-20,4 -22,10 -26,20 C-16,18 -8,6 4,0 Z',
    fan: 'M5,0 C-4,-10 -14,-20 -24,-18 C-30,-10 -30,10 -24,18 C-14,20 -4,10 5,0 Z',
    round: 'M5,0 C-2,-12 -14,-16 -20,-11 C-27,-5 -27,5 -20,11 C-14,16 -2,12 5,0 Z',
    veil: 'M5,0 C-4,-14 -18,-26 -32,-22 C-28,-14 -30,-8 -36,-3 C-30,2 -30,10 -33,22 C-18,24 -4,12 5,0 Z',
    ribbon: 'M5,0 C-4,-12 -14,-18 -22,-12 C-28,-8 -32,-14 -38,-12 C-34,-4 -28,-2 -20,0 C-28,2 -34,6 -38,14 C-32,14 -28,8 -22,12 C-14,18 -4,12 5,0 Z',
    mitten: 'M5,0 C0,-12 -12,-18 -22,-14 C-30,-10 -30,6 -24,12 C-18,16 -12,10 -12,6 C-10,14 -2,12 5,0 Z',
    shark: 'M6,0 C-6,-8 -14,-22 -22,-26 C-20,-14 -17,-6 -15,0 C-16,6 -18,10 -20,16 C-12,12 -4,6 6,0 Z'
  };

  function drawTail(x, k, type, c) {
    if (!TAIL[type]) return;
    x.save(); x.translate(k[0], k[1]); x.scale(k[2], k[2]);
    felt(x, P(TAIL[type]), c[2], { inset: 2.2, top: -20, bottom: 20 });
    thread(x, 'M-6,-3 L-19,-9 M-7,0 L-20,0 M-6,3 L-19,9', alpha(light(c[2], 0.55), 0.8), 1.3);
    if (type === 'mitten') { x.fillStyle = c[1]; x.fill(rrect(-5, -8, 7, 16, 3)); }
    x.restore();
  }

  function genericFish(x, a, t) {
    var b = BODY[a.body], c = a.c, body = P(b.d), i;
    if (a.body === 'angel') {
      felt(x, P('M8,-24 C0,-40 -14,-50 -34,-48 C-26,-38 -22,-28 -20,-18 Z'), c[2], { inset: 2.2, top: -50, bottom: -18 });
      felt(x, P('M8,25 C0,42 -14,50 -34,49 C-26,38 -22,28 -20,18 Z'), c[2], { inset: 2.2, top: 18, bottom: 50 });
    }
    if (a.body === 'shark') {
      felt(x, P('M10,-19 C6,-32 -2,-42 -12,-44 C-12,-32 -14,-24 -18,-13 Z'), c[0], { inset: 2.2, top: -44, bottom: -14 });
      felt(x, P('M-22,-11 C-25,-18 -30,-22 -34,-22 C-33,-16 -34,-11 -36,-5 Z'), c[0], { inset: 1.6 });
    }
    if (a.spikes) for (i = 0; i < 14; i++) { var an = i / 14 * TAU; x.save(); x.translate(Math.cos(an) * 35, Math.sin(an) * 31); x.rotate(an); felt(x, P('M-4,-4 L9,0 L-4,4 Z'), c[2], { stitch: false, shade: false }); x.restore(); }
    drawTail(x, b.tail, a.tail, c);
    if (b.top) { x.save(); x.translate(b.top[0], b.top[1]); x.scale(b.top[2], b.top[2]); felt(x, P('M16,4 C10,-10 -4,-16 -18,-13 C-14,-6 -14,0 -16,6 Z'), c[2], { inset: 2, top: -16, bottom: 6 }); thread(x, 'M4,-2 L0,-9 M-4,-1 L-9,-9', alpha(light(c[2], 0.5), 0.8), 1.2); x.restore(); }
    if (b.bot) { x.save(); x.translate(b.bot[0], b.bot[1]); x.scale(b.bot[2], b.bot[2]); felt(x, P('M14,-5 C8,6 -2,12 -14,11 C-11,4 -12,-1 -13,-6 Z'), c[2], { inset: 2, top: -6, bottom: 12 }); x.restore(); }
    felt(x, body, c[0], { pattern: function (q) {
      PAT[a.pat](q, c);
      if (a.body === 'shark') { q.fillStyle = c[1]; q.beginPath(); q.ellipse(14, 18, 50, 14, -0.12, 0, TAU); q.fill(); }
      else if (a.pat === 'none' || a.pat === 'bars' || a.pat === 'fuzz') { q.fillStyle = alpha(c[1], 0.75); q.beginPath(); q.ellipse(8, 24, 44, 17, 0, 0, TAU); q.fill(); }
      else { q.fillStyle = c[0]; q.beginPath(); q.ellipse(b.eye[0] + 8, b.eye[1] + 5, 18, 17, 0, 0, TAU); q.fill(); } // keep the face clear of the pattern
    } });
    if (b.fin) { x.save(); x.translate(b.fin[0], b.fin[1]); x.rotate(0.2 + Math.sin((t || 0) * 5) * 0.16); felt(x, P('M4,-5 C-4,-9 -16,-6 -20,3 C-12,9 0,8 4,3 Z'), c[2], { inset: 1.8, top: -8, bottom: 9 }); x.restore(); }
    if (a.body === 'shark') {
      felt(x, P('M12,10 C6,20 -4,28 -14,29 C-12,20 -8,13 -2,9 Z'), c[0], { inset: 2 });
      thread(x, 'M15,-7 Q12,0 15,6 M10,-7 Q7,0 10,6', dark(c[0], 0.4), 1.4);
    }
    // face
    if (a.buttonEye) button(x, b.eye[0], b.eye[1], b.eye[2] * 1.3, '#5aa9b8'); else bead(x, b.eye[0], b.eye[1], b.eye[2]);
    cheek(x, b.cheek[0], b.cheek[1], 4.4);
    if (a.body === 'angler') {
      x.strokeStyle = dark(c[0], 0.5); x.lineWidth = 2; x.beginPath(); x.moveTo(42, 4); x.quadraticCurveTo(30, 16, 12, 11); x.stroke();
      x.fillStyle = '#fff8ea'; [[35, 9.5], [28, 12], [21, 12.4]].forEach(function (q) { x.fill(P('M' + (q[0] - 2.6) + ',' + (q[1] - 1) + ' l5,0 l-2.5,-6 Z')); });
      thread(x, 'M8,-28 C16,-50 38,-50 42,-34', dark(c[0], 0.2), 2.2);
      glowDot(x, 42, -31, 15, '#ffe98a'); button(x, 42, -30, 5.5, '#ffd84f');
    } else if (a.body === 'shark') {
      thread(x, 'M30,7 Q38,9 44,3', '#4a2b45', 1.6); x.fillStyle = '#fff'; x.fill(P('M32,7.4 l4,0.2 l-2,4 Z M38,7 l3.4,-1.4 l-0.6,4 Z'));
    } else smile(x, b.eye[0] + 11, b.eye[1] + 6, 3.4);
    // accessories
    if (a.whisker) thread(x, 'M42,6 Q48,12 46,18 M39,8 Q42,15 38,20', dark(c[0], 0.25), 1.5);
    if (a.tassel) {
      felt(x, P('M26,-18 L30,-31 L37,-12 Z'), c[0], { inset: 1.4 }); felt(x, P('M12,-20 L13,-33 L24,-18 Z'), c[0], { inset: 1.4 });
      [[42, 8, 0.4], [35, 12, 0.1]].forEach(function (q) {
        x.save(); x.translate(q[0], q[1]); x.rotate(q[2]); thread(x, 'M0,0 Q4,6 2,12', c[2], 1.6); x.translate(2, 12); x.fillStyle = a.tassel; x.beginPath(); x.arc(0, 1, 2.6, 0, TAU); x.fill();
        thread(x, 'M-2,3 L-3,11 M0,3 L0,12 M2,3 L3,11', a.tassel, 1.6); x.restore();
      });
    }
    if (a.bow) {
      x.save(); x.translate(13, 17); felt(x, P('M0,0 L-11,-8 L-11,8 Z'), a.bow, { inset: 1.8, top: -8, bottom: 8 }); felt(x, P('M0,0 L11,-8 L11,8 Z'), a.bow, { inset: 1.8, top: -8, bottom: 8 });
      x.fillStyle = dark(a.bow, 0.2); x.beginPath(); x.arc(0, 0, 3.4, 0, TAU); x.fill(); x.restore();
    }
    if (a.earmuff) { x.strokeStyle = dark(a.earmuff, 0.3); x.lineWidth = 3.4; x.beginPath(); x.arc(4, -8, 27, -Math.PI + 0.35, -0.25); x.stroke(); pom(x, 2, -9, 10, a.earmuff); }
    if (a.crown) { x.save(); x.translate(10, -27); x.rotate(0.3); felt(x, P('M-11,3 L-13,-11 L-6,-4 L0,-14 L6,-4 L13,-11 L11,3 Z'), '#ffd24a', { inset: 1.8, top: -14, bottom: 4 }); x.fillStyle = '#e8608f'; x.beginPath(); x.arc(0, -3, 2, 0, TAU); x.fill(); x.restore(); }
  }

  // ---------- special creatures ----------
  var SPECIAL = {
    tadpole: function (x, c) {
      felt(x, P('M-4,-8 C-20,-16 -30,6 -48,-6 C-40,10 -22,14 -4,10 Z'), c[2], { inset: 2.4 });
      felt(x, ell(14, 0, 27, 24), c[0], { pattern: function (q) { PAT.fuzz(q, c); q.fillStyle = c[1]; q.beginPath(); q.ellipse(18, 18, 22, 13, 0, 0, TAU); q.fill(); } });
      bead(x, 25, -6, 5.6); bead(x, 8, -7, 5.2); cheek(x, 31, 3, 4); cheek(x, 3, 2, 3.6); smile(x, 17, 1, 4.6);
      felt(x, P('M2,20 C0,30 8,32 11,24 Z'), c[0], { inset: 1.4 }); pom(x, 14, -27, 7, '#ff9fb0');
    },
    snail: function (x, c) {
      felt(x, P('M-42,26 C-30,16 -10,20 10,18 C22,16 24,0 26,-10 C28,-20 44,-20 46,-8 C48,8 40,26 24,30 C0,33 -30,33 -42,26 Z'), c[0], { top: -16, bottom: 32 });
      thread(x, 'M33,-17 Q32,-28 28,-32 M40,-16 Q44,-26 47,-29', c[0], 3.2); bead(x, 28, -33, 3.6); bead(x, 47, -30, 3.6);
      cheek(x, 40, 2, 3.8); smile(x, 41, -5, 3.4);
      felt(x, P('M-30,20 L-24,-28 Q-5,-38 14,-28 L20,20 Q-5,27 -30,20 Z'), c[1], { inset: 3, top: -34, bottom: 24, pattern: function (q) {
        q.fillStyle = alpha(c[2], 0.75); for (var j = 0; j < 5; j++) for (var i = -4; i < 5; i++) { q.beginPath(); q.arc(-5 + i * 8 + (j & 1) * 4, -20 + j * 8, 1.9, 0, TAU); q.fill(); }
      } });
      felt(x, rrect(-33, 14, 56, 9, 4), light(c[1], 0.2), { stitch: false, top: 12, bottom: 24 });
      felt(x, ell(-5, -31, 19, 5), light(c[1], 0.35), { stitch: false, top: -36, bottom: -26 });
    },
    turtle: function (x, c, t) {
      var w = Math.sin((t || 0) * 3) * 0.15;
      [[16, 16, 0.5 + w], [-22, 16, 1 - w]].forEach(function (q) { x.save(); x.translate(q[0], q[1]); x.rotate(q[2]); felt(x, P('M-8,-6 C-4,12 10,24 22,22 C24,10 12,-6 6,-10 Z'), c[0], { inset: 2 }); x.restore(); });
      felt(x, P('M-34,8 L-50,14 L-36,16 Z'), c[0], { inset: 1.4 });
      felt(x, P('M24,6 C28,-14 46,-18 50,-4 C52,10 40,18 26,16 Z'), c[0], { top: -16, bottom: 18 });
      bead(x, 41, -4, 4.4); cheek(x, 42, 5, 3.8); smile(x, 47, 1, 2.8);
      felt(x, P('M-38,14 C-38,-18 -18,-32 -2,-32 C18,-32 34,-16 32,14 Q-2,24 -38,14 Z'), c[1], { inset: 3.4, hem: '#f3c76a', stitch: '#8a4a3a', top: -32, bottom: 22, pattern: function (q) { PAT.quilt(q, c); } });
      x.strokeStyle = '#8a6a4a'; x.lineWidth = 1.5; x.beginPath(); x.arc(41, -4, 6.4, 0, TAU); x.stroke(); x.beginPath(); x.moveTo(34.6, -5); x.lineTo(30, -7); x.stroke();
    },
    eel: function (x, c) {
      var p = P('M46,-14 C36,-26 18,-18 14,-4 C10,10 -6,12 -10,0 C-14,-14 -32,-14 -36,2 C-38,10 -44,14 -50,12 C-46,24 -30,24 -25,10 C-22,2 -19,4 -18,8 C-12,26 16,24 24,4 C26,-2 30,0 36,0 C46,0 52,-6 46,-14 Z');
      felt(x, p, c[0], { inset: 2.2, top: -24, bottom: 24, stitch: c[2], pattern: function (q) { PAT.lace(q, c); q.fillStyle = c[0]; q.fillRect(26, -30, 40, 34); } });
      bead(x, 38, -12, 4.2); cheek(x, 36, -4.5, 3.4); smile(x, 45, -8, 2.6);
      felt(x, rrect(-54, 10, 12, 6, 2), '#8d8676', { stitch: false });
      thread(x, 'M30,-16 C20,-34 36,-38 34,-20 C40,-36 54,-30 38,-17', c[1], 2.6);
    },
    crayfish: function (x, c, t) {
      var w = Math.sin((t || 0) * 4) * 0.1, i;
      [-1, 1].forEach(function (s) { x.save(); x.translate(20, s * 12); x.rotate(s * (0.5 + w)); felt(x, rrect(-2, -4, 18, 8, 4), c[2], { inset: 1.6, stitch: false }); x.translate(14, 0); felt(x, P('M0,-7 C10,-16 24,-12 26,-3 L14,-1 L26,3 C24,12 8,14 0,7 Z'), c[0], { inset: 2 }); x.restore(); });
      [-14, -4, 6].forEach(function (q) { thread(x, 'M' + q + ',12 l-5,14 M' + q + ',-12 l-5,-14', c[2], 3); });
      felt(x, P('M-34,0 L-50,-14 L-44,0 L-50,14 Z'), c[2], { inset: 1.6 });
      for (i = 0; i < 4; i++) felt(x, ell(-32 + i * 10, 0, 9, 9 + i * 1.6), i % 2 ? c[0] : light(c[0], 0.2), { inset: 2 });
      felt(x, P('M-2,-16 C16,-20 34,-12 38,0 C34,12 16,20 -2,16 Z'), c[0], { pattern: function (q) { q.strokeStyle = alpha(c[1], 0.8); q.lineWidth = 1.5; for (var i = -3; i < 6; i++) for (var j = -3; j < 4; j++) { q.beginPath(); q.arc(i * 7, j * 7, 3, 0, Math.PI); q.stroke(); } } });
      bead(x, 27, -6, 4.2); bead(x, 27, 7, 4.2); cheek(x, 18, 0, 3.6); thread(x, 'M36,-4 Q48,-16 46,-26 M36,4 Q50,10 52,20', c[2], 1.6);
    },
    dragon: function (x, c, t) {
      var w = Math.sin((t || 0) * 5) * 0.22;
      x.save(); x.translate(-4, -8); x.rotate(-0.2 + w);
      felt(x, P('M0,0 C-6,-18 -22,-32 -40,-34 C-36,-26 -38,-20 -44,-16 C-36,-14 -32,-10 -34,-4 C-24,-6 -12,-2 0,6 Z'), c[1], { inset: 2.2, top: -34, bottom: 6 }); thread(x, 'M-4,-2 L-34,-28 M-5,0 L-36,-14', c[2], 1.3); x.restore();
      felt(x, P('M34,-20 C18,-24 8,-12 4,0 C0,14 -14,14 -20,4 C-26,-6 -40,-2 -42,10 C-43,18 -50,20 -54,18 C-52,28 -38,28 -34,18 C-30,8 -28,14 -24,20 C-12,34 12,28 20,8 C24,0 30,2 38,0 Z'), c[0], { inset: 2.4, top: -22, bottom: 28, pattern: function (q) { PAT.scales(q, c); } });
      felt(x, P('M-51,21 L-60,13 L-58,22 L-64,29 L-50,28 Z'), c[1], { inset: 1.4 });
      felt(x, P('M20,-10 C18,-26 34,-30 42,-24 C50,-22 56,-12 54,-6 C50,2 34,4 26,0 Z'), c[0], { top: -28, bottom: 2 });
      felt(x, P('M28,-24 C22,-34 16,-38 10,-38 C12,-32 16,-24 22,-18 Z'), c[1], { inset: 1.6 }); felt(x, P('M36,-26 C33,-36 28,-42 22,-44 C23,-36 26,-28 30,-23 Z'), c[1], { inset: 1.6 });
      bead(x, 39, -15, 4.8); cheek(x, 36, -6, 4); smile(x, 47, -10, 3.4); thread(x, 'M52,-10 Q60,-14 63,-8 M51,-6 Q58,-2 60,4', c[1], 1.8);
    },
    axolotl: function (x, c, t) {
      var w = Math.sin((t || 0) * 4) * 0.12;
      felt(x, P('M-14,-6 C-30,-16 -46,-14 -54,0 C-46,12 -30,14 -14,9 Z'), c[2], { inset: 2.2 });
      [[-14, 12], [8, 14]].forEach(function (q) { felt(x, rrect(q[0], q[1], 8, 13, 4), c[0], { inset: 1.4, stitch: false }); });
      felt(x, P('M14,-12 C-4,-16 -20,-12 -26,0 C-20,14 -2,18 16,14 Z'), c[0], {});
      [-0.9, -0.45, 0].forEach(function (a) { x.save(); x.translate(12, -10); x.rotate(a - 1.5 + w); felt(x, P('M0,-4 C10,-8 20,-6 25,0 C20,6 10,7 0,4 Z'), c[1], { inset: 1.6 }); x.restore(); });
      [0.35, 0.8].forEach(function (a) { x.save(); x.translate(38, -10); x.rotate(a - 1.3 - w); felt(x, P('M0,-4 C8,-7 16,-5 20,0 C16,5 8,6 0,4 Z'), c[1], { inset: 1.4 }); x.restore(); });
      felt(x, P('M48,2 C48,-16 34,-22 22,-21 C8,-20 2,-10 3,2 C4,14 14,19 26,19 C38,19 48,14 48,2 Z'), c[0], { top: -22, bottom: 20 });
      bead(x, 36, -3, 4.4); bead(x, 16, -3, 4.2); cheek(x, 41, 5, 4); cheek(x, 11, 5, 4); smile(x, 26, 1, 6);
    },
    crab: function (x, c, t) {
      var w = Math.sin((t || 0) * 4) * 0.12;
      [-1, 1].forEach(function (s) {
        x.save(); x.scale(s, 1);
        thread(x, 'M22,12 L38,18 L40,30 M18,17 L30,26 L30,35 M12,20 L20,31 L18,38', c[2], 3.4);
        x.save(); x.translate(27, -4); x.rotate(-0.7 + w * s); felt(x, rrect(-2, -4, 18, 8, 4), c[2], { stitch: false }); x.translate(15, 0); felt(x, P('M0,-8 C10,-18 24,-12 25,-3 L14,-1 L25,4 C22,13 8,14 0,8 Z'), c[0], { inset: 2 }); x.restore(); x.restore();
      });
      felt(x, P('M-32,4 C-32,-16 -16,-22 0,-22 C16,-22 32,-16 32,4 C30,20 14,24 0,24 C-14,24 -30,20 -32,4 Z'), c[0], { top: -22, bottom: 24 });
      [-20, 8].forEach(function (q) { var p = rrect(q, 5, 13, 12, 3); x.fillStyle = c[1]; x.fill(p); x.strokeStyle = c[2]; x.lineWidth = 1.2; x.setLineDash([2.4, 2]); x.stroke(p); x.setLineDash([]); x.fillStyle = c[2]; x.fillRect(q, 5, 13, 3.4); });
      thread(x, 'M-8,-20 L-9,-28 M8,-20 L9,-28', c[2], 3); bead(x, -9, -30, 4.8); bead(x, 9, -30, 4.8); cheek(x, -17, -4, 4); cheek(x, 17, -4, 4); smile(x, 0, -9, 5);
    },
    seahorse: function (x, c, t) {
      x.translate(-4, 2);
      x.save(); x.translate(-13, 2); x.rotate(Math.sin((t || 0) * 8) * 0.2); felt(x, P('M2,-8 C-10,-14 -20,-6 -20,2 C-18,10 -8,12 2,8 Z'), c[1], { inset: 1.8 }); x.restore();
      felt(x, P('M8,-32 C24,-30 22,-14 16,-8 C24,2 20,18 8,24 C0,28 -2,34 4,37 C9,39 13,34 10,31 C18,32 18,44 6,45 C-8,46 -14,34 -8,24 C-18,14 -16,0 -8,-8 C-16,-14 -12,-32 8,-32 Z'), c[0], { top: -34, bottom: 46, pattern: function (q) { q.strokeStyle = c[1]; q.lineWidth = 2.4; for (var i = 0; i < 9; i++) { q.beginPath(); q.moveTo(0, -4 + i * 5); q.lineTo(26, -6 + i * 5); q.stroke(); } } });
      felt(x, P('M14,-24 C24,-25 34,-22 36,-18 C35,-14 24,-13 14,-14 Z'), c[0], { inset: 1.8 });
      bead(x, 9, -21, 4.6); cheek(x, 12, -13, 3.6);
      felt(x, P('M-9,-35 C-8,-45 10,-47 13,-38 Z'), '#f4f7ff', { inset: 1.6, stitch: '#4f79b8', top: -46, bottom: -32 }); felt(x, ell(2, -34, 15, 4.5, -0.15), '#4f79b8', { inset: 1.4, stitch: false, top: -38, bottom: -30 });
    },
    octopus: function (x, c, t) {
      for (var i = 0; i < 6; i++) {
        var px = -25 + i * 10, w = Math.sin((t || 0) * 3 + i) * 4, s = i < 3 ? -1 : 1, p = P('M' + px + ',10 C' + (px + s * 2) + ',26 ' + (px + s * 10 + w) + ',26 ' + (px + s * 9 + w) + ',38');
        x.lineCap = 'round'; x.strokeStyle = dark(c[0], 0.3); x.lineWidth = 10.5; x.stroke(p); x.strokeStyle = i % 2 ? c[0] : light(c[0], 0.14); x.lineWidth = 7.5; x.stroke(p); x.strokeStyle = c[1]; x.lineWidth = 1.4; x.setLineDash([2.5, 3]); x.stroke(p); x.setLineDash([]);
      }
      felt(x, P('M0,-38 C24,-38 34,-20 32,-2 C31,12 18,20 0,20 C-18,20 -31,12 -32,-2 C-34,-20 -24,-38 0,-38 Z'), c[0], { top: -38, bottom: 20, pattern: function (q) { PAT.cord(q, c); } });
      bead(x, 13, -4, 5.2); bead(x, -9, -4, 5.2); cheek(x, 21, 5, 4.4); cheek(x, -17, 5, 4.4); smile(x, 2, 2, 5);
      felt(x, rrect(-21, -31, 14, 13, 3), '#e8a14a', { inset: 1.4, top: -30, bottom: -18 });
    },
    whale: function (x, c, t) {
      var w = Math.sin((t || 0) * 3) * 0.12;
      x.save(); x.translate(-40, -8); x.rotate(0.35 + w); felt(x, P('M6,4 C-4,-2 -8,-16 -20,-20 C-22,-12 -18,-6 -16,0 C-22,2 -26,8 -24,16 C-14,16 -4,12 6,8 Z'), c[0], { inset: 2.2 }); x.restore();
      felt(x, P('M52,2 C52,-22 30,-32 6,-30 C-18,-28 -30,-14 -44,-10 C-46,0 -38,10 -26,18 C-10,28 14,30 32,26 C46,22 52,14 52,2 Z'), c[0], { top: -32, bottom: 30, pattern: function (q) {
        PAT.denim(q, c); q.fillStyle = c[1]; q.beginPath(); q.ellipse(22, 27, 46, 17, -0.06, 0, TAU); q.fill(); q.strokeStyle = alpha(c[0], 0.5); q.lineWidth = 1.5; for (var i = 0; i < 4; i++) { q.beginPath(); q.moveTo(-14, 17 + i * 4); q.lineTo(50, 13 + i * 4); q.stroke(); }
      } });
      var p = rrect(-26, -14, 18, 17, 4); x.fillStyle = light(c[0], 0.2); x.fill(p); x.strokeStyle = c[2]; x.lineWidth = 1.4; x.setLineDash([3, 2.2]); x.stroke(p); x.setLineDash([]); button(x, -17, -9, 3.4, c[2]);
      felt(x, P('M10,16 C4,28 -8,36 -18,35 C-16,26 -10,17 -2,13 Z'), c[0], { inset: 2 });
      bead(x, 33, -3, 5); cheek(x, 36, 6, 4.8); thread(x, 'M51,7 Q44,13 38,11', '#33214a', 1.7);
      thread(x, 'M12,-32 C10,-42 2,-46 -4,-42 M14,-32 C16,-44 24,-46 29,-41 M13,-32 L13,-45', '#9fd4ff', 2.4);
    },
    squid: function (x, c, t) {
      x.rotate(-0.18);
      for (var i = 0; i < 5; i++) { var w = Math.sin((t || 0) * 4 + i) * 3, p = 'M16,' + (-9 + i * 4.5) + ' C28,' + (-14 + i * 7 + w) + ' 36,' + (-12 + i * 6) + ' 46,' + (-16 + i * 8 + w); thread(x, p, dark(c[0], 0.25), 5.4); thread(x, p, i % 2 ? c[1] : c[0], 3.4); }
      felt(x, P('M-28,-6 C-36,-22 -50,-18 -52,0 C-50,18 -36,22 -28,6 Z'), c[2], { inset: 2 });
      felt(x, P('M-50,0 C-36,-18 -8,-20 12,-16 C24,-12 24,12 12,16 C-8,20 -36,18 -50,0 Z'), c[0], { pattern: function (q) { q.fillStyle = alpha(c[1], 0.7); [[-30, -4, 3], [-20, 5, 2.4], [-12, -8, 2.8], [-26, 8, 1.8]].forEach(function (d) { q.beginPath(); q.arc(d[0], d[1], d[2], 0, TAU); q.fill(); }); } });
      bead(x, 8, -6, 5); bead(x, 6, 7, 4.6); cheek(x, -1, 0, 3.8); smile(x, 15, 0, 2.6);
    },
    jelly: function (x, c, t) {
      glowDot(x, 0, -6, 50, c[0]);
      for (var i = 0; i < 6; i++) { var px = -20 + i * 8, w = Math.sin((t || 0) * 3 + i * 0.9) * 5; thread(x, 'M' + px + ',6 C' + (px + w) + ',18 ' + (px - w) + ',28 ' + (px + w * 0.6) + ',42', i % 2 ? c[1] : c[2], i % 2 ? 3.4 : 2.4, i % 2 ? null : [4, 3]); }
      felt(x, P('M-32,6 C-34,-24 -16,-38 0,-38 C16,-38 34,-24 32,6 C27,12 22,4 16,9 C10,13 6,5 0,9 C-6,13 -10,5 -16,9 C-22,12 -27,12 -32,6 Z'), c[0], { top: -38, bottom: 12, pattern: function (q) { q.strokeStyle = c[1]; q.lineWidth = 2; for (var i = -2; i < 3; i++) { q.beginPath(); q.moveTo(i * 4, -38); q.quadraticCurveTo(i * 13, -18, i * 13, 12); q.stroke(); } } });
      bead(x, 11, -8, 4.8); bead(x, -9, -8, 4.8); cheek(x, 18, -1, 4); cheek(x, -16, -1, 4); smile(x, 1, -4, 4);
    },
    urchin: function (x, c) {
      var cols = ['#ffd24a', '#7fd6e8', '#fff3df', '#b8e08a', '#ffb06b'];
      for (var i = 0; i < 22; i++) {
        var a = i / 22 * TAU + 0.07, l = 42 + (i % 3) * 4, ex = Math.cos(a) * l, ey = Math.sin(a) * l;
        x.strokeStyle = '#c9ccd8'; x.lineWidth = 1.7; x.beginPath(); x.moveTo(Math.cos(a) * 22, Math.sin(a) * 22); x.lineTo(ex, ey); x.stroke();
        x.fillStyle = cols[i % 5]; x.beginPath(); x.arc(ex, ey, 3.4, 0, TAU); x.fill(); x.fillStyle = 'rgba(255,255,255,0.7)'; x.beginPath(); x.arc(ex - 1, ey - 1, 1.1, 0, TAU); x.fill();
      }
      felt(x, ell(0, 0, 29, 27), c[0], { pattern: function (q) { q.strokeStyle = alpha(c[2], 0.6); q.lineWidth = 2; for (var i = 0; i < 4; i++) { q.save(); q.rotate(i * Math.PI / 4); q.beginPath(); q.ellipse(0, 0, 11, 30, 0, 0, TAU); q.stroke(); q.restore(); } } });
      felt(x, star(0, -22, 13, 5, 5, 0.2), '#7fb069', { inset: 1.4, stitch: false, top: -34, bottom: -12 });
      bead(x, 10, 0, 5.2); bead(x, -10, 0, 5.2); cheek(x, 18, 8, 4.2); cheek(x, -18, 8, 4.2); smile(x, 0, 5, 4.4);
    },
    nautilus: function (x, c, t) {
      for (var i = 0; i < 5; i++) { var w = Math.sin((t || 0) * 4 + i) * 3, p = 'M24,' + (8 + i * 3) + ' C34,' + (8 + i * 5 + w) + ' 42,' + (10 + i * 4) + ' 48,' + (4 + i * 8 + w); thread(x, p, dark(c[0], 0.2), 5); thread(x, p, '#ff9fb8', 3); }
      felt(x, P('M14,2 C30,-4 38,6 36,16 C34,26 20,30 8,26 Z'), '#ffc2cf', { inset: 2 });
      felt(x, P('M20,26 C-6,42 -42,26 -42,-4 C-42,-30 -16,-42 6,-36 C26,-30 32,-10 22,6 C18,12 20,20 20,26 Z'), c[1], { top: -40, bottom: 36, stitch: c[0], pattern: function (q) {
        q.strokeStyle = c[0]; q.lineWidth = 4; q.beginPath(); for (var a = 0; a < 15; a += 0.2) { var r = 2 + a * 2.6; q[a ? 'lineTo' : 'moveTo'](-8 + Math.cos(a + 0.6) * r, -4 + Math.sin(a + 0.6) * r); } q.stroke();
        var s = seeded(9); q.fillStyle = '#ffe48a'; for (var i = 0; i < 15; i++) q.fill(star(s() * 70 - 44, s() * 70 - 38, 3.4, 1.4, 5, s()));
      } });
      bead(x, 26, 11, 4.8); cheek(x, 19, 20, 3.6); smile(x, 33, 15, 2.8);
    },
    manta: function (x, c, t) {
      var w = Math.sin((t || 0) * 2.4) * 5;
      thread(x, 'M-22,4 C-36,8 -46,0 -58,10', c[0], 4); button(x, -59, 10, 4, c[1]);
      felt(x, P('M44,-4 C34,-14 22,-18 10,-20 C-2,' + (-36 - w) + ' -22,' + (-44 - w) + ' -38,' + (-44 - w) + ' C-32,-34 -26,-16 -26,0 C-26,14 -30,28 -36,' + (40 + w * 0.6) + ' C-20,' + (38 + w * 0.6) + ' 0,30 10,16 C22,14 36,10 44,-4 Z'), c[0], { top: -48, bottom: 44, stitch: c[1], pattern: function (q) {
        q.fillStyle = '#453d96'; q.fillRect(-40, -60, 22, 120); q.fillStyle = '#3a2f7d'; q.fillRect(0, -60, 18, 120); PAT.stars(q, c);
        q.strokeStyle = alpha(c[1], 0.7); q.lineWidth = 1; q.beginPath(); q.moveTo(-28, -30); q.lineTo(-14, -18); q.lineTo(2, -14); q.lineTo(-6, 4); q.lineTo(-20, 14); q.stroke();
      } });
      felt(x, P('M40,-10 C50,-16 56,-14 58,-10 C54,-6 48,-4 42,-4 Z'), c[0], { inset: 1.4, stitch: false }); felt(x, P('M40,2 C48,6 54,6 57,2 C54,-2 48,-4 42,-4 Z'), c[0], { inset: 1.4, stitch: false });
      x.fillStyle = '#fff'; x.beginPath(); x.arc(31, -8, 5.6, 0, TAU); x.arc(31, 3, 5.2, 0, TAU); x.fill();
      bead(x, 31.6, -8, 4.4); bead(x, 31.6, 3, 4); cheek(x, 23, -3, 4); smile(x, 41, -4, 2.8, '#ffd86b');
      x.save(); x.translate(8, -20); x.rotate(-0.15); felt(x, P('M-9,3 L-11,-8 L-5,-3 L0,-11 L5,-3 L11,-8 L9,3 Z'), '#ffd86b', { inset: 1.4, top: -11, bottom: 3 }); x.restore();
    }
  };

  /* Draw a fish facing right, centred at 0,0, about `size` pixels long. */
  function drawFish(ctx, f, size, t) {
    ctx.save(); ctx.scale(size / 108, size / 108);
    if (f.art.glow && f.art.body !== 'jelly') glowDot(ctx, 0, 0, 58, f.art.glow);
    if (SPECIAL[f.art.body]) SPECIAL[f.art.body](ctx, f.art.c, t); else genericFish(ctx, f.art, t);
    ctx.restore();
  }

  // ---------- sprite cache ----------
  /* Keeps at most about maxPx pixels. The older half is dropped when full; anything still in use moves to the new half. */
  function pixelCache(maxPx) {
    var now = {}, old = {}, px = 0;
    function put(k, c) { if (px > maxPx / 2) { old = now; now = {}; px = 0; } now[k] = c; px += c.width * c.height; return c; }
    return { put: put, get: function (k) { if (now[k]) return now[k]; var c = old[k]; if (c) { delete old[k]; put(k, c); } return c; }, size: function () { var n = 0; [now, old].forEach(function (o) { for (var k in o) n += o[k].width * o[k].height; }); return n; } };
  }
  var cache = pixelCache(5e6), waves = pixelCache(14e6);     // 4 bytes a pixel: about 76 MB at the very most
  /* mode: n = normal, s = silhouette, g = glitter */
  function fishSprite(id, px, mode) {
    px = Math.ceil(px / 16) * 16; var k = id + '|' + px + '|' + (mode || 'n');
    var hit = cache.get(k); if (hit) return hit;
    var f = BB.logic.fishById[id], c = makeCanvas(px * 1.3, px * 1.12), x = c.getContext('2d');
    x.translate(c.width / 2, c.height / 2);
    if (mode === 's' && f.art.glow) { var plain = { art: Object.assign({}, f.art, { glow: null }) }; drawFish(x, plain, px, 0.6); } else drawFish(x, f, px, 0.6);
    x.setTransform(1, 0, 0, 1, 0, 0);
    if (mode === 's') { x.globalCompositeOperation = 'source-in'; x.fillStyle = '#39305a'; x.fillRect(0, 0, c.width, c.height); }
    if (mode === 'g') {
      x.globalCompositeOperation = 'source-atop';
      var g = x.createLinearGradient(0, 0, c.width, c.height); g.addColorStop(0, 'rgba(255,240,150,0.55)'); g.addColorStop(0.35, 'rgba(255,170,220,0.38)'); g.addColorStop(0.7, 'rgba(140,220,255,0.42)'); g.addColorStop(1, 'rgba(255,240,150,0.55)');
      x.fillStyle = g; x.fillRect(0, 0, c.width, c.height);
      var r = seeded(31); for (var i = 0; i < 70; i++) { x.fillStyle = r() < 0.5 ? 'rgba(255,255,255,0.95)' : 'rgba(255,246,170,0.95)'; x.fill(star(r() * c.width, r() * c.height, px * (0.012 + r() * 0.022), px * 0.006, 4)); }
    }
    return cache.put(k, c);
  }

  /* Swimming frames: the sprite bent into a travelling wave, column by column at 1:1 scale so no seams show. */
  var FRAMES = 10;
  function swimFrame(id, px, mode, phase) {
    var n = ((Math.floor(phase / TAU * FRAMES) % FRAMES) + FRAMES) % FRAMES, src = fishSprite(id, px, mode), k = id + '|' + src.width + '|' + (mode || 'n') + '|' + n;
    var hit = waves.get(k); if (hit) return hit;
    var c = makeCanvas(src.width, src.height), x = c.getContext('2d'), step = 2, w = src.width, size = w / 1.3;
    for (var i = 0; i < w; i += step) { var u = i / w; x.drawImage(src, i, 0, step, src.height, i, Math.round(Math.sin(n / FRAMES * TAU - u * 5.5) * size * 0.065 * (1 - u * 0.85)), step, src.height); }
    return waves.put(k, c);
  }

  BB.art = {
    TAU: TAU, PAT: PAT, makeCanvas: makeCanvas, felt: felt, thread: thread, button: button, star: star, rrect: rrect, ell: ell, P: P, pom: pom,
    glowDot: glowDot, bead: bead, cheek: cheek, smile: smile, mix: mix, dark: dark, light: light, alpha: alpha, seeded: seeded,
    drawFish: drawFish, fishSprite: fishSprite, swimFrame: swimFrame, cachedPixels: function () { return cache.size() + waves.size(); }
  };
})(window.BB);
