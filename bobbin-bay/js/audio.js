/* Bobbin Bay - all sound is synthesised with WebAudio: effects plus a gentle music-box loop.
   The context is suspended whenever the game is paused, so nothing can play in the background. */
(function (BB) {
  'use strict';
  var ctx = null, master, sfxBus, musBus, noiseBuf, opts = { mute: false, music: true, sfx: true }, paused = false;
  var nextT = 0, step = 0, area = 0, melody = [];

  // Scales as semitones from A3, one mood per fishing area.
  var MOOD = [
    { root: 3, scale: [0, 2, 4, 7, 9], bpm: 92, chords: [0, 7, 9, 5] },
    { root: 5, scale: [0, 2, 4, 7, 9], bpm: 100, chords: [0, 5, 7, 5] },
    { root: 0, scale: [0, 2, 4, 6, 7, 11], bpm: 80, chords: [0, 2, 9, 7] },
    { root: 8, scale: [0, 2, 4, 5, 7, 9], bpm: 96, chords: [0, 5, 9, 7] },
    { root: 1, scale: [0, 3, 5, 7, 10], bpm: 72, chords: [0, 8, 3, 10] }
  ];
  function hz(semi) { return 220 * Math.pow(2, semi / 12); }

  function unlock() {
    if (!ctx) {
      var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      try {
        ctx = new AC(); master = ctx.createGain(); var comp = ctx.createDynamicsCompressor(); master.connect(comp); comp.connect(ctx.destination);
        sfxBus = ctx.createGain(); musBus = ctx.createGain(); sfxBus.connect(master); musBus.connect(master);
        noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); var d = noiseBuf.getChannelData(0); for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
        compose(); apply();
      } catch (e) { ctx = null; return; }
    }
    if (!paused && ctx.state !== 'running') { var p = ctx.resume(); if (p && p.catch) p.catch(function () {}); }
  }
  function apply() {
    if (!ctx) return; var n = ctx.currentTime;
    master.gain.cancelScheduledValues(n); master.gain.setValueAtTime(opts.mute || paused ? 0 : 0.8, n);
    sfxBus.gain.setValueAtTime(opts.sfx ? 0.9 : 0, n); musBus.gain.setValueAtTime(opts.music ? 0.34 : 0, n);
  }
  function setPaused(p) {
    if (p === paused) return; paused = p; if (!ctx) return; apply();
    var q = p ? ctx.suspend() : ctx.resume(); if (q && q.catch) q.catch(function () {}); nextT = 0;
  }

  function tone(f, at, dur, type, vol, slide, bus) {
    var o = ctx.createOscillator(), g = ctx.createGain(), s = ctx.currentTime + at; o.type = type; o.frequency.setValueAtTime(f, s); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, slide), s + dur);
    g.gain.setValueAtTime(0.0001, s); g.gain.exponentialRampToValueAtTime(vol, s + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, s + dur); o.connect(g); g.connect(bus || sfxBus); o.start(s); o.stop(s + dur + 0.02);
  }
  function hiss(at, dur, f0, f1, vol, q) {
    var b = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), g = ctx.createGain(), s = ctx.currentTime + at; b.buffer = noiseBuf; b.loop = true; fl.type = 'bandpass'; fl.Q.value = q || 1; fl.frequency.setValueAtTime(f0, s); fl.frequency.exponentialRampToValueAtTime(f1, s + dur);
    g.gain.setValueAtTime(0.0001, s); g.gain.exponentialRampToValueAtTime(vol, s + dur * 0.25); g.gain.exponentialRampToValueAtTime(0.0001, s + dur); b.connect(fl); fl.connect(g); g.connect(sfxBus); b.start(s); b.stop(s + dur + 0.02);
  }
  function bell(semi, at, vol, bus) { var f = hz(semi); tone(f, at, 1.1, 'sine', vol, 0, bus); tone(f * 2.01, at, 0.5, 'sine', vol * 0.35, 0, bus); tone(f * 4.1, at, 0.16, 'sine', vol * 0.16, 0, bus); }
  function run(notes, gap, vol) { notes.forEach(function (n, i) { bell(n, i * gap, vol); }); }

  var SFX = {
    cast: function () { hiss(0, 0.26, 500, 2600, 0.16, 1.2); },
    plop: function () { tone(420, 0, 0.13, 'sine', 0.26, 130); hiss(0.01, 0.16, 1800, 500, 0.08); },
    bite: function () { tone(880, 0, 0.07, 'square', 0.07); tone(1170, 0.08, 0.1, 'square', 0.07); },
    wiggle: function () { tone(300 + Math.random() * 60, 0, 0.05, 'triangle', 0.13, 420); },
    reel: function () { for (var i = 0; i < 5; i++) tone(640 + i * 60, i * 0.035, 0.03, 'square', 0.035); hiss(0, 0.3, 900, 3000, 0.12); },
    perfect: function () { run([15, 22], 0.06, 0.16); },
    catch0: function () { run([12, 15], 0.07, 0.15); }, catch1: function () { run([12, 15, 19], 0.07, 0.16); }, catch2: function () { run([12, 16, 19, 24], 0.07, 0.17); },
    catch3: function () { run([12, 16, 19, 24, 28], 0.075, 0.19); }, catch4: function () { run([7, 12, 16, 19, 24, 28, 31, 36], 0.085, 0.2); hiss(0.1, 1.2, 3000, 7000, 0.05); },
    discover: function () { run([19, 24, 28], 0.09, 0.18); }, glitter: function () { run([31, 34, 36, 43], 0.05, 0.1); },
    sell: function () { for (var i = 0; i < 5; i++) tone(1150 + Math.random() * 700, i * 0.045, 0.07, 'triangle', 0.12, 900); },
    buy: function () { tone(520, 0, 0.09, 'triangle', 0.2, 760); bell(24, 0.05, 0.13); }, deny: function () { tone(210, 0, 0.12, 'triangle', 0.16, 150); },
    click: function () { tone(700, 0, 0.04, 'triangle', 0.1, 520); }, star: function () { run([24, 28, 31], 0.06, 0.12); },
    goal: function () { run([12, 19, 24, 28], 0.08, 0.18); }, gift: function () { run([24, 19, 24, 31], 0.06, 0.16); },
    unlock: function () { run([0, 7, 12, 16, 19, 24], 0.1, 0.2); }, page: function () { run([0, 4, 7, 12, 16, 19, 24, 28, 31], 0.1, 0.19); }, prestige: function () { run([36, 31, 28, 24, 19, 16, 12, 7, 12, 19, 24, 31, 36], 0.09, 0.18); hiss(0, 1.4, 4000, 400, 0.08); }
  };
  var last = {};
  function play(name) {
    if (!ctx || paused || opts.mute || !opts.sfx || ctx.state !== 'running') return;
    if (last[name] && ctx.currentTime - last[name] < 0.05) return; last[name] = ctx.currentTime;
    try { SFX[name](); } catch (e) { /* sound is never worth a crash */ }
  }

  // ---------- music box: a composed 8-bar tune per area (A A B A), softly varied ----------
  function compose() {
    var m = MOOD[area], r = BB.art.seeded(area * 101 + 43), phrase = function () { var out = [], i = 3 + Math.floor(r() * 3); for (var n = 0; n < 16; n++) { if (n % 2 === 0 ? r() < 0.82 : r() < 0.28) { i = Math.max(0, Math.min(m.scale.length * 2 - 1, i + Math.floor(r() * 5) - 2)); out.push(m.scale[i % m.scale.length] + 12 * Math.floor(i / m.scale.length)); } else out.push(null); } return out; };
    var a = phrase(), b = phrase(), c = phrase(); melody = [].concat(a, b, a, c); step = 0;
  }
  function tick() {
    if (!ctx || paused || ctx.state !== 'running' || opts.mute || !opts.music) { nextT = 0; return; }
    var m = MOOD[area], sp = 60 / m.bpm / 2; if (!nextT || nextT < ctx.currentTime - 0.3) nextT = ctx.currentTime + 0.08;
    while (nextT < ctx.currentTime + 0.22) {
      var at = nextT - ctx.currentTime, n = step % melody.length, bar = Math.floor(n / 8) % 4, ch = m.chords[bar], note = melody[n];
      if (note !== null) bell(m.root + note + 12, at, 0.2, musBus);
      if (n % 8 === 0) { tone(hz(m.root + ch - 24), at, 1.5, 'triangle', 0.3, 0, musBus); tone(hz(m.root + ch - 12), at, 2.2, 'sine', 0.12, 0, musBus); }
      if (n % 8 === 4) tone(hz(m.root + ch - 17), at, 0.9, 'triangle', 0.16, 0, musBus);
      if (n % 4 === 2) tone(hz(m.root + ch + (n % 8 === 2 ? 4 : 7)), at, 0.5, 'sine', 0.1, 0, musBus);
      step++; nextT += sp * (step % 2 ? 1.08 : 0.92);
    }
  }

  BB.audio = {
    unlock: unlock, play: play, tick: tick, setPaused: setPaused,
    setOpts: function (o) { opts.mute = o.mute; opts.music = o.music; opts.sfx = o.sfx; apply(); },
    setArea: function (a) { if (a !== area) { area = a; compose(); } },
    state: function () { return { ctx: ctx ? ctx.state : 'none', gain: ctx ? master.gain.value : 0, paused: paused }; }
  };
})(window.BB);
