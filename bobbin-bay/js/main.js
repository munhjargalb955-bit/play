/* Bobbin Bay - start-up, main loop, saving, pausing and input. */
(function (BB) {
  'use strict';
  var G = BB.game, L = BB.logic, UI = BB.ui, KEY = 'bobbinbay.save', $ = function (id) { return document.getElementById(id); };
  var last = 0, saveIn = 10, slow = 0, pausedAt = 0, sawAd = false, warned = false, resizeT = 0, pendingOffline = null;

  // ---------- save ----------
  function save() {
    G.s.seen = Date.now(); var ok = BB.store.save(KEY, G.s);
    if (!ok && !warned && G.started) { warned = true; UI.toast('This browser is blocking saves. Progress will be lost when you close the game.'); }
    saveIn = 10;
  }
  function away(secs) {           // also used after a long pause
    var o = L.offline(G.s, secs); if (!o || o.v <= 0) return null; L.earn(G.s, o.v); save(); return o;
  }
  function reset() { BB.store.clear(KEY); var opts = G.s.opts; G.load(L.newState()); G.s.opts = opts; BB.audio.setArea(0); UI.snapCoins(); UI.openTab('up'); UI.render(); save(); }

  // ---------- pause ----------
  function onFocusChange(paused) {
    BB.audio.setPaused(paused);
    if (paused) { if (!pausedAt) { pausedAt = Date.now(); sawAd = false; if (G.started) save(); } if (BB.focus.has('ad')) sawAd = true; }
    else if (pausedAt) {
      var secs = (Date.now() - pausedAt) / 1000; pausedAt = 0; last = 0;
      // A long break counts as time away. Ad time never does.
      if (G.started && !sawAd) { var o = away(secs); if (o && !UI.modalOpen()) UI.welcome(o); }
    }
    $('pause').hidden = !(paused && G.started && BB.focus.has('blur') && !BB.focus.has('ad'));
  }

  // ---------- loop ----------
  function frame(now) {
    requestAnimationFrame(frame); if (BB.focus.isPaused()) { last = 0; return; }
    var dt = last ? Math.min(0.1, (now - last) / 1000) : 0.016; last = now;
    if (G.started) { G.update(dt); saveIn -= dt; if (saveIn <= 0) save(); UI.hud(dt); UI.tickTimers(dt); slow += dt; if (slow > 0.2) { slow = 0; if (G.dirty) UI.render(); else UI.refreshPanel(); } }
    BB.scene.draw(dt); BB.audio.tick();
  }

  function begin() {
    BB.audio.unlock(); BB.audio.setArea(G.s.area); BB.audio.play('unlock'); $('title').hidden = true; G.started = true; UI.snapCoins(); UI.render(); UI.hud(0.016); UI.pointTutorial();
    if (pendingOffline) { UI.welcome(pendingOffline); pendingOffline = null; } save();
  }

  // ---------- input ----------
  function bind() {
    var cv = $('scene');
    cv.addEventListener('pointerdown', function (e) {
      if (!G.started) return; e.preventDefault(); BB.audio.unlock(); var r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
      if (BB.scene.hitGift(x, y)) { BB.scene.giftBurst(x, y); G.popGift(); return; }
      BB.scene.tapRing(x, y); G.act();
    });
    $('btnCast').addEventListener('pointerdown', function (e) { e.preventDefault(); BB.audio.unlock(); G.act(); });
    $('btnCast').addEventListener('click', function (e) { if (e.detail === 0) { BB.audio.unlock(); G.act(); } });   // keyboard and assistive tech
    $('btnPlay').addEventListener('click', begin);
    $('pause').addEventListener('pointerdown', function () { BB.audio.unlock(); });
    window.addEventListener('keydown', function (e) {
      if (e.ctrlKey || e.metaKey || e.altKey) return; var k = e.key;
      if (k === ' ' || k === 'ArrowUp' || k === 'ArrowDown' || k === 'PageUp' || k === 'PageDown') e.preventDefault();
      if (!G.started) { if ((k === ' ' || k === 'Enter') && !e.repeat) { e.preventDefault(); begin(); } return; }
      if (UI.modalOpen()) { if (k === 'Escape') UI.closeModal(); else if (k === ' ' && !e.repeat && document.activeElement && document.activeElement.tagName === 'BUTTON') document.activeElement.click(); return; }
      if (e.repeat) return; BB.audio.unlock();
      if (k === ' ') G.act(); else if (k >= '1' && k <= '5') UI.openTab(UI.tabs[+k - 1][0]); else if (k === 'm' || k === 'M') UI.toggleMute();
    });
    window.addEventListener('keyup', function (e) { if (e.key === ' ') e.preventDefault(); });
    ['contextmenu', 'dragstart', 'selectstart', 'gesturestart'].forEach(function (t) { document.addEventListener(t, function (e) { e.preventDefault(); }); });
    document.addEventListener('wheel', function (e) { if (e.ctrlKey || !(e.target.closest && e.target.closest('#panelBody, #modalCard'))) e.preventDefault(); }, { passive: false });
    document.addEventListener('touchmove', function (e) { if (e.touches.length > 1 || !(e.target.closest && e.target.closest('#panelBody, #modalCard'))) e.preventDefault(); }, { passive: false });
    window.addEventListener('scroll', function () { window.scrollTo(0, 0); });
    window.addEventListener('resize', function () { clearTimeout(resizeT); BB.scene.resize(); resizeT = setTimeout(function () { UI.relayout(); BB.scene.resize(); if (BB.focus.isPaused()) BB.scene.draw(0); }, 120); });
    window.addEventListener('pagehide', function () { if (G.started && !pausedAt) save(); });
  }

  function start() {
    BB.store.backup(KEY); var raw = BB.store.load(KEY); G.load(L.sanitize(raw));
    if (G.s.seen > 0) pendingOffline = away((Date.now() - G.s.seen) / 1000);
    if (raw) $('btnPlay').textContent = 'Continue';
    BB.scene.init($('scene')); UI.init(); bind(); BB.focus.onChange(onFocusChange); if (BB.focus.isPaused()) onFocusChange(true);
    BB.scene.draw(0.016); requestAnimationFrame(frame);
  }
  BB.main = { save: save, reset: reset }; start();
})(window.BB);
