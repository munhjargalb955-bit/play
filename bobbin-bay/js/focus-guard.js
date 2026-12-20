/* Focus guard (reusable). One place that decides whether the game runs.
   Reasons: 'hidden' (tab switched), 'blur' (clicked outside the game), 'ad'. Any reason = paused + muted. */
(function (root) {
  'use strict';
  var BB = root.BB = root.BB || {};
  var reasons = {}, subs = [], paused = false;

  function refresh() {
    var now = Object.keys(reasons).length > 0;
    if (now !== paused) { paused = now; }
    subs.forEach(function (fn) { fn(paused, reasons); });
  }
  function add(r) { if (!reasons[r]) { reasons[r] = true; refresh(); } }
  function remove(r) { if (reasons[r]) { delete reasons[r]; refresh(); } }

  document.addEventListener('visibilitychange', function () {
    if (document.hidden) add('hidden'); else { remove('hidden'); if (document.hasFocus()) remove('blur'); }
  });
  root.addEventListener('blur', function () { add('blur'); });
  root.addEventListener('focus', function () { remove('blur'); });
  root.addEventListener('pagehide', function () { add('hidden'); });
  root.addEventListener('pageshow', function () { if (!document.hidden) remove('hidden'); });
  // A click or key press inside the game proves the player is back, even if 'focus' never fired.
  ['pointerdown', 'keydown'].forEach(function (t) { root.addEventListener(t, function () { remove('blur'); }, true); });
  if (document.hidden) reasons.hidden = true, paused = true;

  BB.focus = {
    isPaused: function () { return paused; },
    has: function (r) { return !!reasons[r]; },
    onChange: function (fn) { subs.push(fn); },
    adStart: function () { add('ad'); },
    adEnd: function () {
      // The ad iframe took focus while it was open. Give it back, or leave the tap-to-resume screen up.
      try { root.focus(); } catch (e) {}
      if (!document.hidden && document.hasFocus()) delete reasons.blur;
      remove('ad');
    }
  };
})(window);
