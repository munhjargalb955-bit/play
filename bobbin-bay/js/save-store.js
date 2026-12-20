/* Save store (reusable). localStorage with try/catch, a backup slot and an in-memory fallback. */
(function (root) {
  'use strict';
  var BB = root.BB = root.BB || {};
  var memory = null, broken = false;

  function get(key) { try { return root.localStorage.getItem(key); } catch (e) { broken = true; return null; } }
  function set(key, text) {
    try { root.localStorage.setItem(key, text); broken = false; return true; }
    catch (e) { broken = true; return false; }
  }
  function parse(text) { if (!text) return null; try { var o = JSON.parse(text); return o && typeof o === 'object' ? o : null; } catch (e) { return null; } }

  BB.store = {
    load: function (key) { return parse(get(key)) || parse(get(key + '.bak')) || memory; },
    save: function (key, obj) { var t = JSON.stringify(obj); memory = JSON.parse(t); return set(key, t); },
    backup: function (key) { var t = get(key); if (parse(t)) set(key + '.bak', t); },
    clear: function (key) { memory = null; try { root.localStorage.removeItem(key); root.localStorage.removeItem(key + '.bak'); } catch (e) { broken = true; } },
    isBroken: function () { return broken; }
  };
})(window);
