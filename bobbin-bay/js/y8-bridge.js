/* Y8 SDK bridge (reusable). Wraps the official SDK loaded in index.html from cdn.y8.com.
   - IDs come only from config.js (window.GAME_CONFIG).
   - Every call is safe when the SDK is blocked, offline or not configured: the game never waits on it.
   Docs: https://docs.y8.com/sdk/intro/ and https://docs.y8.com/sdk/advertising/ */
(function (root) {
  'use strict';
  var BB = root.BB = root.BB || {};
  var cfg = root.GAME_CONFIG || {};
  var sdk = null, user = null, busy = false, listeners = [];

  function isSet(id) { return typeof id === 'string' && id.length > 0 && !/^YOUR_|PLACEHOLDER/i.test(id); }
  var configured = isSet(cfg.appId);
  var adsConfigured = configured && isSet(cfg.gameId);

  function changed() { listeners.forEach(function (fn) { fn(); }); }

  function start() {
    if (sdk || !configured) return;                 // init exactly once, and never with placeholder IDs
    try {
      sdk = root.y8.sdk();
      var app = { appId: cfg.appId, autoLogin: true };
      var ads = adsConfigured ? { gameId: cfg.gameId, preloadAdBreaks: 'on', sound: 'on', onReady: changed } : undefined;
      var p = sdk.init(app, ads);
      if (p && p.catch) p.catch(function () {});
      sdk.onAuth(function (u) { user = u || null; changed(); });
    } catch (e) { sdk = null; }
    changed();
  }

  root.addEventListener('y8sdk.ready', start, { once: true });
  // The script tag is async: if it finished first, ask it to announce itself again.
  if (root.y8 && root.y8.emitReadyEvent) root.y8.emitReadyEvent();

  /* Show a rewarded ad. Call only from a player click, after explaining the reward.
     cb.pause / cb.resume run only when an ad really shows; cb.reward only after a full view;
     cb.done(result) always runs exactly once: 'rewarded' | 'dismissed' | 'unavailable'. */
  function showRewarded(name, cb) {
    if (busy) return;
    busy = true;
    var finished = false, opened = false, rewarded = false, timer = null;
    function finish(result) {
      if (finished) return;
      finished = true; busy = false; clearTimeout(timer);
      if (opened) { opened = false; cb.resume(); }
      cb.done(result);
    }
    if (!sdk || !adsConfigured) { finish('unavailable'); return; }
    // An ad blocker can swallow the request without any callback, so never wait forever.
    function arm(ms) { clearTimeout(timer); timer = setTimeout(function () { if (!opened) finish(rewarded ? 'rewarded' : 'unavailable'); }, ms); }
    arm(9000);
    try {
      var p = sdk.showAd({
        type: 'reward',
        name: name,
        beforeReward: function (showAdFn) { if (!finished) { arm(20000); showAdFn(); } },
        beforeAd: function () { if (!finished && !opened) { opened = true; clearTimeout(timer); cb.pause(); } },
        adViewed: function () { if (!rewarded) { rewarded = true; cb.reward(); } },
        adDismissed: function () {},
        afterAd: function () { if (opened) { opened = false; cb.resume(); } if (!finished) arm(1500); },
        adBreakDone: function (info) {
          var st = info && info.breakStatus;
          finish(rewarded ? 'rewarded' : st === 'dismissed' ? 'dismissed' : 'unavailable');
        }
      });
      if (p && p.catch) p.catch(function () { finish(rewarded ? 'rewarded' : 'unavailable'); });
    } catch (e) { finish('unavailable'); }
  }

  BB.y8 = {
    showRewarded: showRewarded,
    isAdBusy: function () { return busy; },
    isReady: function () { return !!sdk; },
    playerName: function () { return user && user.nickname ? String(user.nickname) : null; },
    onChange: function (fn) { listeners.push(fn); }
  };
})(window);
