/* Bobbin Bay - everything that is HTML: heads-up display, shop panel, quilt book, dialogs, tutorial. */
(function (BB) {
  'use strict';
  var D = BB.data, L = BB.logic, G = BB.game, A = BB.art, K = D.K, fmt = L.fmt;
  var $ = function (id) { return document.getElementById(id); };
  var tab = 'up', bulk = 1, page = 0, watchers = [], shownCoins = 0, lastGoal = null, modalStack = [], cardTimer = 0, toastQ = [], adLoading = false;

  // ---------- tiny DOM helpers ----------
  function el(tag, attrs, kids) {
    var e = document.createElement(tag), k;
    for (k in attrs || {}) { if (k === 'cls') e.className = attrs[k]; else if (k === 'text') e.textContent = attrs[k]; else if (k === 'on') e.addEventListener('click', attrs[k]); else if (k === 'style') e.style.cssText = attrs[k]; else e.setAttribute(k, attrs[k]); }
    if (tag === 'button') e.type = 'button';
    (kids || []).forEach(function (c) { if (c) e.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); }); return e;
  }
  function setText(n, v) { if (n.textContent !== v) n.textContent = v; }
  function rem(v) { return v * parseFloat(getComputedStyle(document.documentElement).fontSize); }
  function click(fn) { return function (ev) { BB.audio.unlock(); fn(ev); }; }
  function fishCanvas(id, px, mode) { var s = A.fishSprite(id, px * Math.min(2, window.devicePixelRatio || 1), mode), c = A.makeCanvas(s.width, s.height); c.getContext('2d').drawImage(s, 0, 0); c.style.width = px * 1.3 + 'px'; c.setAttribute('aria-hidden', 'true'); return c; }
  function pct(v) { return '+' + Math.round(v * 100) + '%'; }

  // ---------- dialogs ----------
  function modal(o) {
    var card = $('modalCard'); modalStack.push(o); card.textContent = ''; card.scrollTop = 0;
    card.appendChild(el('h3', { id: 'modalTitle', text: o.title })); (o.body || []).forEach(function (b) { card.appendChild(typeof b === 'string' ? el('p', { text: b }) : b); });
    var row = el('div', { cls: 'row' }); (o.buttons || []).forEach(function (b) { row.appendChild(el('button', { cls: 'big ' + (b.cls || 'go'), text: b.text, on: click(function () { if (b.keep !== true) closeModal(); if (b.fn) b.fn(); else BB.audio.play('click'); }) })); }); card.appendChild(row);
    $('modal').hidden = false; var first = row.querySelector('button'); if (first) first.focus({ preventScroll: true });
  }
  function closeModal() { var o = modalStack.pop(); modalStack = []; $('modal').hidden = true; if (document.activeElement) document.activeElement.blur(); if (o && o.onClose) o.onClose(); }
  function modalOpen() { return !$('modal').hidden; }

  function toast(msg) {
    var box = $('toasts'); if (box.children.length > 1) box.removeChild(box.firstChild);
    var n = el('div', { cls: 'toast', text: msg }); box.appendChild(n); toastQ.push({ n: n, left: 2.6 });
  }

  // ---------- catch card ----------
  function showCard(o) {
    var box = $('catchCard'); box.textContent = ''; var R = D.RARITY[o.r], st = $('stage'), flat = window.innerHeight <= 520 || window.innerWidth <= window.innerHeight, px = flat ? Math.min(rem(8), st.clientHeight * 0.24) : Math.min(rem(11), st.clientHeight * 0.28);
    box.className = flat ? (G.s.tut < 4 ? 'flat' : 'flat low') : '';
    var c = el('div', { cls: 'card', style: '--rc:' + A.dark(R.color, 0.18) + ';--rg:' + R.glow }, [fishCanvas(o.id, px / 1.3, o.g ? 'g' : 'n'), el('div', {}, [el('span', { cls: 'tag', text: (o.g ? 'Glitter ' : '') + R.name }), el('b', { text: L.fishById[o.id].name }), el('small', { text: o.note })]), o.isNew ? el('span', { cls: 'new', text: 'NEW!' }) : null]);
    box.appendChild(c); cardTimer = o.time || 2.4;
  }
  function tickTimers(dt) {
    if (cardTimer > 0) { cardTimer -= dt; if (cardTimer <= 0.35 && $('catchCard').firstChild) $('catchCard').firstChild.classList.add('out'); if (cardTimer <= 0) $('catchCard').textContent = ''; }
    toastQ = toastQ.filter(function (t) { t.left -= dt; if (t.left < 0.3) t.n.classList.add('out'); if (t.left <= 0) { if (t.n.parentNode) t.n.parentNode.removeChild(t.n); return false; } return true; });
  }

  // ---------- heads-up display ----------
  function hud(dt) {
    var s = G.s, d = G.d, diff = s.coins - shownCoins; shownCoins = Math.abs(diff) < 0.5 + s.coins * 0.001 ? s.coins : shownCoins + diff * Math.min(1, dt * 9);
    setText($('coins'), fmt(shownCoins)); var r = L.idleRate(s, d); setText($('rate'), r > 0 ? fmt(r) + ' / sec' : 'buttons');
    $('threadPill').hidden = !(s.threadsAll > 0); setText($('threads'), fmt(s.threads));
    // basket button
    var n = s.basket.length, full = n >= d.basket; setText($('sellValue'), n ? 'Sell ' + fmt(L.basketValue(s, d)) : 'Basket empty'); setText($('sellCount'), n + '/' + d.basket + (full && !d.mouse ? ' FULL' : ' fish')); $('btnSell').classList.toggle('full', full && !d.mouse);
    // cast button follows the fishing phase
    var label = { idle: full && !d.mouse ? 'FULL' : 'CAST', cast: '...', wait: 'TUG', bite: 'HOOK!', reel: 'REEL' }[G.phase]; setText($('castText'), label); $('btnCast').classList.toggle('hot', G.phase === 'bite' && G.t >= K.perfectFrom && G.t <= K.perfectTo);
    // boost
    setText($('boostNote'), s.boost > 0 ? Math.ceil(s.boost) + 's left' : adLoading ? 'Loading...' : 'Watch ad');
    // errand
    var g = L.goal(s), e = $('errand'); e.hidden = !g || s.tut < 4; if (g) { setText($('errandText'), g.text); $('errandBar').firstChild.style.width = Math.round(100 * g.have / g.need) + '%'; setText($('errandClaim'), g.done ? 'Claim ' + fmt(g.reward) : fmt(g.have) + '/' + fmt(g.need)); e.classList.toggle('done', g.done); if (g.done && lastGoal !== s.goal) { lastGoal = s.goal; BB.audio.play('star'); } }
    // buffs
    var want = []; if (s.boost > 0) want.push(['boost', 'Double catches ' + Math.ceil(s.boost) + 's']); if (G.buff) want.push([G.buff.type, (G.buff.type === 'frenzy' ? 'Feeding frenzy ' : 'Lucky breeze ') + Math.ceil(G.buff.left) + 's']);
    var box = $('buffs'); while (box.children.length > want.length) box.removeChild(box.lastChild); want.forEach(function (w, i) { var b = box.children[i] || box.appendChild(el('div')); if (b.className !== 'buff ' + w[0]) b.className = 'buff ' + w[0]; setText(b, w[1]); });
  }

  // ---------- panel ----------
  var TABS = [['up', 'Upgrades', 'up'], ['gear', 'Gear', 'gear'], ['map', 'Map', 'map'], ['book', 'Quilt', 'book'], ['thread', 'Unravel', 'thread']];
  function buildTabs() {
    var nav = $('tabs'); nav.textContent = ''; TABS.forEach(function (t, i) { var b = el('button', { 'aria-label': t[1], on: click(function () { openTab(t[0]); BB.audio.play('click'); }) }, [A.icon(t[2], rem(2.05)), el('span', { text: t[1] })]); b.dataset.tab = t[0]; b.title = t[1] + ' (' + (i + 1) + ')'; nav.appendChild(b); });
  }
  function openTab(name) { if (tab !== name) { tab = name; $('panelBody').scrollTop = 0; } render(); }
  function affordable(name) {
    var s = G.s, c = s.coins; if (name === 'up') return D.UPGRADES.some(function (u) { return s.up[u.id] < u.max && L.upCost(u.id, s.up[u.id]) <= c; });
    if (name === 'gear') return !!(D.RODS[s.rod + 1] && D.RODS[s.rod + 1].cost <= c) || !!(D.BAITS[s.baits] && D.BAITS[s.baits].cost <= c); if (name === 'map') return !!(D.AREAS[s.areas] && D.AREAS[s.areas].cost <= c);
    if (name === 'book') return D.FISH.some(function (f) { return s.book[f.id] && s.book[f.id].isNew; }); return D.PERKS.some(function (p) { return s.perks[p.id] < p.max && L.perkCost(p.id, s.perks[p.id]) <= s.threads; });
  }
  function refreshPanel() {
    watchers.forEach(function (fn) { fn(); });
    Array.prototype.forEach.call($('tabs').children, function (b) { var on = b.dataset.tab === tab; b.classList.toggle('on', on); var need = affordable(b.dataset.tab), dot = b.querySelector('.dot'); if (need && !dot) b.appendChild(el('i', { cls: 'dot' })); else if (!need && dot) b.removeChild(dot); });
  }
  function buyButton(costFn, fn, o) {
    o = o || {}; var cost = el('span'), sub = el('small'), b = el('button', { cls: 'buy' + (o.gold ? ' gold' : ''), on: click(fn) }, [sub, cost]);
    watchers.push(function () { var c = costFn(), purse = o.gold ? G.s.threads : G.s.coins; setText(sub, c.label || 'Buy'); setText(cost, fmt(c.cost) + (o.gold ? ' thread' : '')); b.classList.toggle('no', c.cost > purse); b.setAttribute('aria-label', (c.label || 'Buy') + ' ' + (o.name || '') + ' for ' + fmt(c.cost)); }); return b;
  }
  function item(icon, name, lv, lines, right, cls) { return el('div', { cls: 'item ' + (cls || '') }, [icon, el('div', {}, [el('b', {}, [name, lv ? el('span', { cls: 'lv', text: lv }) : null])].concat(lines.filter(Boolean).map(function (l) { return typeof l === 'string' ? el('p', { text: l }) : l; }))), right]); }
  function fx(t) { return el('p', { cls: 'fx', text: t }); }

  var effect = {
    haggle: function (l) { return 'Sell price ' + pct(l * 0.10); }, quick: function (l) { return 'Cast speed ' + pct(l * 0.05); }, luck: function (l) { return 'Luck ' + pct(l * 0.06); },
    auto: function (l) { return l ? 'Rest between casts ' + (K.autoRest * Math.pow(K.autoRestStep, l - 1)).toFixed(1) + 's' : 'Fishes on its own, even offline'; },
    basket: function (l) { return 'Holds ' + (K.basketStart + l * 4) + ' fish'; }, mouse: function (l) { return l ? 'Hired!' : 'No more full baskets'; }, twin: function (l) { return (l * 2.5).toFixed(1).replace('.0', '') + '% chance'; },
    gold: function (l) { return 'Sell price ' + pct(l * 0.5); }, swift: function (l) { return 'Cast speed ' + pct(l * 0.12); }, clover: function (l) { return 'Luck ' + pct(l * 0.3); },
    start: function (l) { var b = L.startBonus(l); return b ? 'Start with ' + fmt(b.coins) + ' buttons, auto-fish ' + b.auto + ', Market Mouse' : 'Start empty-handed'; },
    nap: function (l) { return 'Offline up to ' + (K.offCapH + l * 2) + 'h at ' + Math.round((K.offEff + l * 0.1) * 100) + '%'; }, shine: function (l) { return 'Glitter chance +' + l + '%'; }, timing: function (l) { return 'Perfect catch x' + (K.perfectMult + l * 0.5); }
  };

  var VIEW = {
    up: function (box) {
      var seg = el('div', { cls: 'seg' }); [1, 10, 'max'].forEach(function (n) { seg.appendChild(el('button', { cls: bulk === n ? 'on' : '', text: n === 'max' ? 'Max' : 'x' + n, 'aria-label': 'Buy ' + n + ' at a time', on: click(function () { bulk = n; BB.audio.play('click'); render(); }) })); });
      box.appendChild(el('h2', {}, ['Upgrades', seg]));
      var na = D.AREAS[G.s.areas];
      if (na && G.s.tut >= 4) {                                   // keeps the big goal in sight, so small upgrades do not eat every button
        var bar = el('i'), tip = el('p'), nrow = item(A.icon('map', rem(3)), 'Next spot: ' + na.name, '', ['Fish there are worth ' + (na.base / D.AREAS[G.s.areas - 1].base).toFixed(1).replace('.0', '') + 'x more', el('div', { cls: 'bar' }, [bar]), tip], buyButton(function () { return { cost: na.cost, label: 'Unlock' }; }, function () { G.buy('area'); }, { name: na.name }), 'next');
        watchers.push(function () { var p = Math.min(1, G.s.coins / na.cost); bar.style.width = Math.floor(p * 100) + '%'; setText(tip, p >= 1 ? 'Ready to unlock!' : p >= 0.5 ? 'Save up! ' + Math.floor(p * 100) + '% there' : Math.floor(p * 100) + '% there'); nrow.classList.toggle('ready', p >= 1); });
        box.appendChild(nrow);
      }
      D.UPGRADES.forEach(function (u) {
        var l = G.s.up[u.id], done = l >= u.max, right = done ? el('span', { cls: 'buy max', style: 'display:grid;place-items:center', text: u.max === 1 ? 'Hired' : 'Max' }) : buyButton(function () { var b = L.upBulk(G.s, u.id, bulk); return { cost: b.cost, label: u.max === 1 || (u.id === 'auto' && l === 0) ? 'Hire' : 'Buy' + (b.n > 1 ? ' x' + b.n : '') }; }, function () { G.buy('up', u.id, bulk); }, { name: u.name });
        var row = item(A.icon(u.id, rem(3)), u.name, u.max > 1 && l ? 'Lv ' + l : '', [u.note, fx(done || !l ? effect[u.id](l || (u.id === 'auto' || u.id === 'mouse' ? 0 : 1)) : effect[u.id](l) + ' \u2192 ' + effect[u.id](l + 1).replace(/^[A-Za-z ]+(?=[+\d])/, ''))], right); row.dataset.up = u.id; box.appendChild(row);
      });
    },
    gear: function (box) {
      var s = G.s, stat = function (r) { return 'Fish value x' + r.val + (r.spd ? ', cast speed ' + pct(r.spd) : ''); }, bs = function (b) { var o = []; if (b.speed) o.push('speed ' + pct(b.speed)); if (b.luck) o.push('luck ' + pct(b.luck)); if (b.val) o.push('value ' + pct(b.val)); if (b.glit > 1) o.push('glitter x' + b.glit); var t = o.join(', '); return t ? t[0].toUpperCase() + t.slice(1) : 'No bonus'; };
      box.appendChild(el('h2', {}, ['Rods', el('small', { text: (s.rod + 1) + ' of ' + D.RODS.length })]));
      var next = D.RODS[s.rod + 1];
      if (next) { var row = item(A.icon(function (x) { A.rodIcon(x, next); }, rem(3)), next.name, '', [next.note, fx(stat(next))], buyButton(function () { return { cost: next.cost, label: 'Buy' }; }, function () { G.buy('rod'); }, { name: next.name })); row.dataset.up = 'rod'; box.appendChild(row); }
      var cur = D.RODS[s.rod]; box.appendChild(item(A.icon(function (x) { A.rodIcon(x, cur); }, rem(3)), cur.name, '', [cur.note, fx(stat(cur))], el('span', { cls: 'buy max', style: 'display:grid;place-items:center', text: next ? 'In use' : 'Best rod' }), 'on'));
      box.appendChild(el('h2', {}, ['Bait', el('small', { text: s.baits + ' of ' + D.BAITS.length })]));
      var nb = D.BAITS[s.baits]; if (nb) box.appendChild(item(A.icon(A.baitIcon(nb), rem(3)), nb.name, '', [nb.note, fx(bs(nb))], buyButton(function () { return { cost: nb.cost, label: 'Buy' }; }, function () { G.buy('bait'); }, { name: nb.name })));
      for (var i = s.baits - 1; i >= 0; i--) (function (i) { var b = D.BAITS[i], on = i === s.bait; box.appendChild(item(A.icon(A.baitIcon(b), rem(3)), b.name, '', [fx(bs(b))], on ? el('span', { cls: 'buy max', style: 'display:grid;place-items:center', text: 'In use' }) : el('button', { cls: 'buy', text: 'Use', 'aria-label': 'Use ' + b.name, on: click(function () { G.setBait(i); }) }), on ? 'on' : '')); })(i);
    },
    map: function (box) {
      box.appendChild(el('h2', {}, ['Fishing spots', el('small', { text: G.s.areas + ' of 5' })]));
      D.AREAS.forEach(function (a, i) {
        var s = G.s, open = i < s.areas, here = i === s.area, n = L.fishByArea[i].filter(function (f) { return s.book[f.id]; }).length, w = $('panelBody').clientWidth || 320, h = rem(6.4), dp = Math.min(2, window.devicePixelRatio || 1), c = A.makeCanvas(w * dp, h * dp), x = c.getContext('2d'); c.className = 'thumb'; var k = h * dp / 300; x.scale(k, k); x.translate(0, -70); A.backdrop(x, i, w * dp / k, 264, 600);
        var right = here ? el('span', { cls: 'buy max', style: 'display:grid;place-items:center', text: 'You are here' }) : open ? el('button', { cls: 'buy', text: 'Travel', 'aria-label': 'Travel to ' + a.name, on: click(function () { G.travel(i); }) }) : i === s.areas ? buyButton(function () { return { cost: a.cost, label: 'Unlock' }; }, function () { G.buy('area'); }, { name: a.name }) : el('span', { cls: 'buy max', style: 'display:grid;place-items:center', text: fmt(a.cost) });
        var card = el('div', { cls: 'area' + (here ? ' on' : '') + (open ? '' : ' locked') }, [c, el('div', { cls: 'info' }, [el('div', {}, [el('b', { text: a.name }), el('p', { text: a.kind + '. Fish worth x' + a.base + '. ' + n + '/9 species found.' })]), right])]); if (i === s.areas) card.dataset.up = 'area'; box.appendChild(card);
      });
    },
    book: function (box) {
      var s = G.s; box.appendChild(el('h2', {}, ['Quilt book', el('small', { text: L.speciesCount(s) + ' of ' + D.FISH.length + ' fish' })]));
      var nav = el('div', { cls: 'pages' }); D.AREAS.forEach(function (a, i) { var n = L.fishByArea[i].filter(function (f) { return s.book[f.id]; }).length, fresh = L.fishByArea[i].some(function (f) { return s.book[f.id] && s.book[f.id].isNew; }); nav.appendChild(el('button', { cls: (i === page ? 'on' : '') + (n === 9 ? ' full' : ''), 'aria-label': a.name + ' page', on: click(function () { page = i; BB.audio.play('click'); render(); }) }, [a.kind, el('br'), n + '/9' + (fresh && i !== page ? ' \u2022' : '')])); }); box.appendChild(nav);
      var got = L.pageDone(s, page), ar = D.AREAS[page]; box.appendChild(el('div', { cls: 'bonus' + (got ? ' got' : ''), text: got ? ar.name + ' page complete! ' + ar.bonus.text + ', forever.' : 'Sew all 9 fish of ' + ar.name + ' to get ' + ar.bonus.text + ', forever.' }));
      var q = el('div', { cls: 'quilt' }), tint = ['#ffe3e3', '#fff0cc', '#dff5e4', '#dfeeff', '#eee4ff']; L.fishByArea[page].forEach(function (f, i) {
        var b = s.book[f.id], p = el('button', { cls: 'patch' + (b ? '' : ' miss'), style: '--pc:' + tint[(i * 2 + page) % 5], 'aria-label': b ? f.name : 'Undiscovered ' + D.RARITY[f.r].name + ' fish', on: click(function () { if (s.book[f.id]) fishDialog(f); else { toast('A ' + D.RARITY[f.r].name.toLowerCase() + ' fish from ' + ar.name + '. Keep fishing!'); BB.audio.play('click'); } }) }, [fishCanvas(f.id, 88, b ? 'n' : 's'), el('span', { text: b ? f.name : '???' }), el('i', { cls: 'gem', style: 'background:' + D.RARITY[f.r].color }), b && b.isNew ? el('i', { cls: 'new', text: 'NEW', style: 'font-style:normal' }) : null]); q.appendChild(p);
      }); box.appendChild(q); box.appendChild(el('p', { style: 'font-size:.86rem;margin:.6rem .2rem', text: 'The little bar shows rarity: green common, blue uncommon, purple rare, pink epic, gold legendary.' }));
      L.fishByArea[page].forEach(function (f) { if (s.book[f.id]) s.book[f.id].isNew = false; });
    },
    thread: function (box) {
      var s = G.s, gain = el('span'), bar = el('i'), note = el('p'), btn = el('button', { cls: 'big', text: 'Unravel', on: click(askUnravel) });
      box.appendChild(el('div', { cls: 'unravel' }, [el('p', {}, [el('b', { text: 'Unravel the bay and sew it again, better.' })]), el('div', { cls: 'gain' }, [A.icon('thread', rem(2.4)), gain]), el('div', { cls: 'bar' }, [bar]), note, btn]));
      watchers.push(function () { var t = L.threadsFor(s.run), to = L.runForThreads(t < K.threadMin ? K.threadMin : t + 1); setText(gain, '+' + fmt(t) + ' golden thread'); bar.style.width = Math.min(100, 100 * s.run / to) + '%'; setText(note, t ? 'Next thread at ' + fmt(to) + ' buttons earned this run (now ' + fmt(s.run) + ').' : 'Earn ' + fmt(K.threadDiv) + ' buttons in one run to start (now ' + fmt(s.run) + ').'); btn.className = 'big ' + (t ? 'go' : 'soft'); });
      box.appendChild(el('p', { style: 'font-size:.9rem;margin:.2rem .2rem .7rem;line-height:1.35', text: 'You keep your quilt book, stars and perks. Every golden thread you ever earn also adds +5% sell price (now ' + pct(K.threadSell * s.threadsAll) + ').' }));
      box.appendChild(el('h2', {}, ['Golden perks', el('small', { text: fmt(s.threads) + ' thread to spend' })]));
      D.PERKS.forEach(function (p) { var l = s.perks[p.id], done = l >= p.max; box.appendChild(item(A.icon(p.id, rem(3)), p.name, l ? 'Lv ' + l : '', [p.note, fx(effect[p.id](l || 1))], done ? el('span', { cls: 'buy max', style: 'display:grid;place-items:center', text: 'Max' }) : buyButton(function () { return { cost: L.perkCost(p.id, l), label: l ? 'Level up' : 'Learn' }; }, function () { G.buy('perk', p.id); }, { gold: true, name: p.name }))); });
    }
  };
  function render() {
    var box = $('panelBody'), top = box.scrollTop; watchers = []; box.textContent = ''; VIEW[tab](box); box.scrollTop = top; G.dirty = false; refreshPanel(); pointTutorial();
  }

  function fishDialog(f) {
    var b = G.s.book[f.id], R = D.RARITY[f.r], st = L.masteryStars(b.n), next = D.MASTERY[st]; BB.audio.play('click');
    modal({ title: f.name, body: [fishCanvas(f.id, Math.min(230, window.innerWidth * 0.5), b.g ? 'g' : 'n'), el('p', {}, [el('span', { style: 'background:' + A.dark(R.color, 0.18) + ';color:#fff;border-radius:.6rem;padding:.15rem .8rem;font-weight:800', text: R.name }), ' ' + D.AREAS[f.area].name]), el('p', { text: '\u201c' + f.note + '\u201d' }), el('div', { cls: 'stats' }, [el('span', { text: 'Caught' }), el('b', { text: fmt(b.n) }), el('span', { text: 'Biggest' }), el('b', { text: Math.round(b.big * (14 + f.r * 9)) + ' stitches' }), el('span', { text: 'Glitter catches' }), el('b', { text: fmt(b.g) }), el('span', { text: 'Mastery' }), el('b', { cls: 'stars', text: '\u2605'.repeat(st) + '\u2606'.repeat(4 - st) })]), el('p', { text: next ? 'Next star at ' + next + ' catches. Each star makes this fish worth 10% more.' : 'Fully mastered. This fish is worth 40% more.' })], buttons: [{ text: 'Lovely' }] });
  }
  function askUnravel() {
    var t = L.threadsFor(G.s.run); if (!t) { toast('Earn ' + fmt(K.threadDiv) + ' buttons in one run first.'); BB.audio.play('deny'); return; }
    modal({ title: 'Unravel the bay?', body: [el('div', { cls: 'haul' }, [A.icon('thread', rem(3)), '+' + fmt(t)]), 'Buttons, rods, bait, upgrades and areas start over.', 'You keep the quilt book, stars, errands, perks and all golden thread.'], buttons: [{ text: 'Unravel', fn: function () { G.unravel(); openTab('thread'); } }, { text: 'Not yet', cls: 'soft' }] });
  }
  function settings() {
    var s = G.s, sw = function (label, key, inv) { var b = el('button', { cls: 'switch', role: 'switch', on: click(function () { s.opts[key] = !s.opts[key]; applySound(); paint(); BB.audio.play('click'); }) }, [label, el('i')]); function paint() { var on = inv ? !s.opts[key] : s.opts[key]; b.classList.toggle('on', on); b.setAttribute('aria-checked', on); } paint(); return b; };
    var name = BB.y8.playerName(), rows = [['Playing as', name || 'Guest'], ['Fish caught', fmt(s.stats.catches)], ['Perfect catches', fmt(s.stats.perfect)], ['Best streak', fmt(s.stats.bestStreak)], ['Buttons earned', fmt(s.all)], ['Times unravelled', fmt(s.prestiges)], ['Time fishing', L.fmtTime(s.stats.time)]], st = el('div', { cls: 'stats' }); rows.forEach(function (r) { st.appendChild(el('span', { text: r[0] })); st.appendChild(el('b', { text: r[1] })); });
    BB.audio.play('click');
    modal({ title: 'Settings', body: [sw('Sound', 'mute', true), sw('Music', 'music'), sw('Effects', 'sfx'), st, BB.store.isBroken() ? 'This browser is blocking saves, so progress will be lost when you close the game.' : 'Progress saves by itself in this browser. Keys: Space casts and hooks, 1 to 5 switch tabs, M mutes.'], buttons: [{ text: 'Done' }, { text: 'Reset progress', cls: 'soft', fn: askReset }] });
  }
  function askReset() { modal({ title: 'Start from nothing?', body: ['This deletes your fish, quilt book, golden thread and everything else.', 'It cannot be undone.'], buttons: [{ text: 'Keep my game' }, { text: 'Delete everything', cls: 'warn', fn: function () { BB.main.reset(); } }] }); }

  function welcome(o) {
    modal({ title: 'Welcome back!', body: ['Pip kept fishing for ' + L.fmtTime(o.used) + ' while you were away.', el('div', { cls: 'haul' }, [A.icon('coin', rem(3)), '+' + fmt(o.v)]), 'About ' + fmt(o.fish) + ' fish sold at ' + Math.round(o.eff * 100) + '% of the usual speed.', o.capped ? 'You were away ' + L.fmtTime(o.secs) + ', but Pip naps after ' + o.capH + ' hours. The Long Nap perk raises this.' : null].filter(Boolean), buttons: [{ text: 'Collect', fn: function () { BB.audio.play('sell'); } }] });
  }

  // ---------- rewarded ad: optional, explained, player-initiated ----------
  function askBoost() {
    if (adLoading) return; if (G.s.boost > 0) { toast('Double catches are already running.'); return; }
    BB.audio.play('click');
    modal({ title: 'Double your catches?', body: [A.icon('film', rem(5)), 'Watch a short ad, and every catch counts twice for 60 seconds.', 'This is optional. Pip will keep fishing either way.'], buttons: [{ text: 'Watch ad', fn: startAd }, { text: 'No thanks', cls: 'soft' }] });
  }
  function startAd() {
    adLoading = true;
    BB.y8.showRewarded('double-catches', {
      pause: function () { BB.focus.adStart(); }, resume: function () { BB.focus.adEnd(); },
      reward: function () { G.s.boost = K.boostSec; BB.main.save(); },
      done: function (r) { adLoading = false; if (r === 'rewarded') { toast('Double catches for 60 seconds!'); BB.audio.play('gift'); } else if (r === 'dismissed') toast('The ad was closed early, so there is no boost this time.'); else toast('No ad is available right now. Please try again later.'); }
    });
  }

  // ---------- tutorial ----------
  var STEPS = [
    { text: 'Hi, I\u2019m Pip! Press CAST to throw the line.', at: function () { return $('btnCast'); } },
    { text: 'A fish will nibble soon. Press HOOK when the ring turns gold!', at: function () { return $('btnCast'); } },
    { text: 'Got one! Your fish sits in the basket. Tap the basket to sell it.', at: function () { return $('btnSell'); } },
    { text: 'Buttons buy upgrades. Keep fishing until you can afford Quick Paws.', at: function () { return tab === 'up' ? document.querySelector('[data-up="quick"] .buy') : document.querySelector('[data-tab="up"]'); } }
  ];
  function pointTutorial() {
    Array.prototype.forEach.call(document.querySelectorAll('.point'), function (n) { n.classList.remove('point'); });
    var st = G.started && STEPS[G.s.tut]; $('bubble').hidden = !st; if (!st) return; setText($('bubbleText'), st.text); var n = st.at(); if (n) n.classList.add('point');
  }
  function tut(step) { if (G.s.tut === step - 1) { G.s.tut = step; if (step === 4) toast('Follow the errand at the top to see what to try next.'); pointTutorial(); } }

  function applySound() { var o = G.s.opts; BB.audio.setOpts(o); $('btnMute').textContent = ''; $('btnMute').appendChild(A.icon(o.mute ? 'muted' : 'sound', rem(1.9))); $('btnMute').setAttribute('aria-label', o.mute ? 'Turn sound on' : 'Mute sound'); }
  function toggleMute() { G.s.opts.mute = !G.s.opts.mute; BB.audio.unlock(); applySound(); }

  function drawIcons() {
    [['coinIco', 'coin', 2.3], ['threadIco', 'thread', 2.1], ['errandIco', 'errand', 2], ['sellIco', 'basket', 2.7], ['boostIco', 'film', 2.4]].forEach(function (q) { $(q[0]).textContent = ''; $(q[0]).appendChild(A.icon(q[1], rem(q[2]))); });
    $('btnMenu').textContent = ''; $('btnMenu').appendChild(A.icon('gearwheel', rem(1.9))); applySound(); buildTabs();
    var c = $('logo'), w = Math.min(window.innerWidth * 0.92, 620), two = window.innerWidth < 520, dp = Math.min(2, window.devicePixelRatio || 1), sz = two ? w / 6.4 : w / 9.6, h = two ? sz * 2.6 : sz * 1.5;
    c.width = w * dp; c.height = h * dp; c.style.width = w + 'px'; c.style.height = h + 'px'; var x = c.getContext('2d'); x.scale(dp, dp); x.translate(w / 2, two ? sz * 0.72 : h / 2); if (two) { A.logo(x, 'BOBBIN', sz); x.translate(0, sz * 1.12); A.logo(x, 'BAY', sz, ['#7fbdf0', '#b795ea', '#ffa66b']); } else A.logo(x, 'BOBBIN BAY', sz);
  }

  function bind() {
    $('btnSell').addEventListener('click', click(function () { if (!G.sell(false)) { toast('The basket is empty. Cast the line first!'); BB.audio.play('deny'); } }));
    $('btnBoost').addEventListener('click', click(askBoost)); $('btnMenu').addEventListener('click', click(settings)); $('btnMute').addEventListener('click', toggleMute);
    $('errand').addEventListener('click', click(function () { if (!G.claimGoal()) { var g = D.GOALS[G.s.goal]; if (g) { var to = { up: 'up', rod: 'gear', bait: 'gear', area: 'map', species: 'book', page: 'book', prestige: 'thread' }[g.t]; if (to) openTab(to); } } }));
    $('bubbleSkip').addEventListener('click', click(function () { G.s.tut = 3; tut(4); BB.audio.play('click'); }));
    $('modal').addEventListener('pointerdown', function (e) { if (e.target === $('modal') && modalStack.length) closeModal(); });

    G.on('phase', function (p) { if (p === 'cast') { BB.audio.play('cast'); tut(1); } if (p === 'wait') BB.audio.play('plop'); if (p === 'bite') BB.audio.play('bite'); if (p === 'reel') BB.audio.play('reel'); });
    G.on('wiggle', function () { BB.audio.play('wiggle'); }); G.on('hook', function (q) { if (q === 'perfect') BB.audio.play('perfect'); });
    G.on('land', function (e) { BB.audio.play('catch' + e.best.c.r); if (e.best.c.g) BB.audio.play('glitter'); tut(2); if (!e.best.first && (e.best.c.r === 4 || (e.best.c.g && e.best.c.r >= 2))) showCard({ id: e.best.c.id, r: e.best.c.r, g: e.best.c.g, note: 'Worth ' + fmt(e.total) + ' buttons!', time: 2.6 }); });
    G.on('discover', function (r) { showCard({ id: r.c.id, r: r.c.r, g: r.c.g, note: r.fish.note, isNew: true, time: r.c.r >= 3 ? 3.6 : 2.5 }); BB.audio.play('discover'); });
    G.on('star', function (r) { toast(r.fish.name + ' mastery star ' + r.star + '! It now sells for ' + r.star * 10 + '% more.'); BB.audio.play('star'); });
    G.on('page', function (a) { BB.audio.play('page'); modal({ title: 'Quilt page complete!', body: [A.icon('book', rem(6)), 'You sewed every fish of ' + D.AREAS[a].name + ' into the quilt.', el('p', {}, [el('b', { text: D.AREAS[a].bonus.text + ', forever!' })])], buttons: [{ text: 'Wonderful' }] }); });
    G.on('sell', function (e) { BB.audio.play('sell'); if (!e.auto) tut(3); }); G.on('full', function () { toast('The basket is full. Tap it to sell your fish!'); BB.audio.play('deny'); });
    G.on('buy', function (b) { BB.audio.play(b.kind === 'area' ? 'unlock' : 'buy'); if (b.kind !== 'perk') { if (G.s.tut >= 2) { G.s.tut = Math.max(G.s.tut, 3); tut(4); } } if (b.kind === 'up' && b.id === 'auto' && G.s.up.auto === 1) toast('Pip now fishes without you. Perfect catches still pay more!'); if (b.kind === 'up' && b.id === 'mouse') toast('The Market Mouse sells every full basket from now on.'); if (b.kind === 'area') { BB.audio.setArea(G.s.area); page = G.s.area; toast('Welcome to ' + D.AREAS[G.s.area].name + '!'); } BB.main.save(); });
    G.on('deny', function () { BB.audio.play('deny'); }); G.on('travel', function (a) { BB.audio.setArea(a); page = a; BB.audio.play('cast'); toast('Off to ' + D.AREAS[a].name + '!'); }); G.on('bait', function () { BB.audio.play('click'); });
    G.on('goal', function () { BB.audio.play('goal'); }); G.on('gift', function (e) { BB.audio.play('gift'); if (e.type === 'frenzy') toast('Fish bite three times faster for 15 seconds!'); if (e.type === 'luck') toast('Rare fish are much more likely for 25 seconds!'); });
    G.on('prestige', function (t) { BB.audio.play('prestige'); BB.audio.setArea(0); page = 0; shownCoins = 0; BB.main.save(); modal({ title: 'A fresh start', body: [A.icon('thread', rem(5)), 'You gathered ' + fmt(t) + ' golden thread. Spend it on perks that last forever.'], buttons: [{ text: 'Choose perks' }] }); }); G.on('boostEnd', function () { toast('Double catches are over.'); });
  }

  BB.ui = {
    init: function () { drawIcons(); bind(); page = G.s.area; render(); }, relayout: function () { drawIcons(); render(); }, hud: hud, tickTimers: tickTimers, refreshPanel: refreshPanel, render: render, openTab: openTab, tabs: TABS,
    modal: modal, closeModal: closeModal, modalOpen: modalOpen, welcome: welcome, toast: toast, pointTutorial: pointTutorial, toggleMute: toggleMute, applySound: applySound, snapCoins: function () { shownCoins = G.s.coins; }
  };
})(window.BB);
