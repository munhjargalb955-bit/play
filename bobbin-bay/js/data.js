/* Bobbin Bay - all content and balance numbers live here.
   Plain script in the browser (window.BB.data) and require()-able in Node for the simulator. */
(function (root, factory) {
  var data = factory();
  if (typeof module === 'object' && module.exports) module.exports = data;
  else { root.BB = root.BB || {}; root.BB.data = data; }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var RARITY = [
    { key: 'common',    name: 'Common',    weight: 60,   mult: 1,   color: '#7fb48f', glow: '#bfe8c6' },
    { key: 'uncommon',  name: 'Uncommon',  weight: 26,   mult: 2.4, color: '#4f9fd8', glow: '#a9dcff' },
    { key: 'rare',      name: 'Rare',      weight: 10.5, mult: 6.5, color: '#9a6bdc', glow: '#d6b8ff' },
    { key: 'epic',      name: 'Epic',      weight: 1.9,    mult: 28,  color: '#e8608f', glow: '#ffb3cf' },
    { key: 'legendary', name: 'Legendary', weight: 0.2,  mult: 150, color: '#f0a022', glow: '#ffe08a' }
  ];

  var AREAS = [
    { id: 'pond',  name: 'Patchwork Pond', kind: 'Pond',     base: 1,    cost: 0,     wait: 4,
      blurb: 'Where every stitch begins.',
      bonus: { type: 'sell',  v: 0.25, text: '+25% sell price' } },
    { id: 'river', name: 'Ribbon River',   kind: 'River',    base: 4,    cost: 160,   wait: 4.3,
      blurb: 'Satin currents, tied in a bow.',
      bonus: { type: 'speed', v: 0.20, text: '+20% cast speed' } },
    { id: 'lake',  name: 'Lace Lake',      kind: 'Lake',     base: 14,   cost: 5000, wait: 4.6,
      blurb: 'Frosty, frilly and very fancy.',
      bonus: { type: 'luck',  v: 0.40, text: '+40% luck' } },
    { id: 'ocean', name: 'Denim Ocean',    kind: 'Ocean',    base: 48,  cost: 125000, wait: 5,
      blurb: 'Deep blue and double-stitched.',
      bonus: { type: 'sell',  v: 0.75, text: '+75% sell price' } },
    { id: 'deep',  name: 'Velvet Deep',    kind: 'Deep Sea', base: 170,  cost: 12500000, wait: 5.4,
      blurb: 'Soft, dark and full of sequins.',
      bonus: { type: 'sell',  v: 1.50, text: '+150% sell price' } }
  ];

  /* f = value factor inside the rarity tier. art = parameters for the procedural fish artist. */
  var FISH = [
    // Patchwork Pond
    { id: 'button_minnow', area: 0, r: 0, f: 0.9, name: 'Button Minnow', note: 'Always loses one eye in the wash.',
      art: { body: 'slim', c: ['#f7b267', '#fbd9a5', '#d9814a'], pat: 'none', tail: 'fork', buttonEye: 1 } },
    { id: 'polka_guppy', area: 0, r: 0, f: 1.0, name: 'Polka Guppy', note: 'Dressed for a party nobody planned.',
      art: { body: 'oval', c: ['#f48ba0', '#ffd9e0', '#d75d7b'], pat: 'dots', tail: 'fan' } },
    { id: 'lint_loach', area: 0, r: 0, f: 1.1, name: 'Lint Loach', note: 'Found behind the dryer of the pond.',
      art: { body: 'long', c: ['#b9b4c4', '#e4e0ea', '#8d869c'], pat: 'fuzz', tail: 'round', whisker: 1 } },
    { id: 'gingham_goldie', area: 0, r: 1, f: 0.95, name: 'Gingham Goldie', note: 'Doubles as a picnic blanket.',
      art: { body: 'oval', c: ['#f5a623', '#fff0cf', '#d17c12'], pat: 'gingham', tail: 'veil' } },
    { id: 'tadpom', area: 0, r: 1, f: 1.05, name: 'Tadpom', note: 'One day it will be a frog. Or a hat.',
      art: { body: 'tadpole', c: ['#8ccf7e', '#d5f2c8', '#5c9f52'], pat: 'fuzz', tail: 'none' } },
    { id: 'thimble_snail', area: 0, r: 2, f: 0.9, name: 'Thimble Snail', note: 'Needle-proof and quite smug about it.',
      art: { body: 'snail', c: ['#e9c79d', '#c3ccd6', '#8f9bab'], pat: 'none', tail: 'none' } },
    { id: 'pocket_perch', area: 0, r: 2, f: 1.1, name: 'Pocket Perch', note: 'Keeps your spare change. Forever.',
      art: { body: 'boxy', c: ['#6fa8a0', '#cfe9e2', '#4c7f78'], pat: 'pocket', tail: 'fan' } },
    { id: 'patchwork_koi', area: 0, r: 3, f: 1.0, name: 'Patchwork Koi', note: 'Made from seven favourite shirts.',
      art: { body: 'koi', c: ['#fff4e2', '#ef6f5e', '#e2a44f'], pat: 'patches', tail: 'veil', whisker: 1 } },
    { id: 'old_quiltback', area: 0, r: 4, f: 1.0, name: 'Old Quiltback', note: 'Older than the pond. Softer, too.',
      art: { body: 'turtle', c: ['#9fc07a', '#e0705c', '#6d8c4c'], pat: 'quilt', tail: 'none' } },

    // Ribbon River
    { id: 'ribbon_dace', area: 1, r: 0, f: 0.9, name: 'Ribbon Dace', note: 'Curls up if you pull it over scissors.',
      art: { body: 'slim', c: ['#ff9f9f', '#fff1ec', '#e06666'], pat: 'stripes', tail: 'ribbon' } },
    { id: 'bowtie_barb', area: 1, r: 0, f: 1.0, name: 'Bowtie Barb', note: 'Never late, never casual.',
      art: { body: 'oval', c: ['#5c7fb8', '#dbe6f7', '#3c5a8d'], pat: 'none', tail: 'fork', bow: '#f25f5c' } },
    { id: 'peach_fuzzer', area: 1, r: 0, f: 1.1, name: 'Peach Fuzzer', note: 'Smells of summer and sweaters.',
      art: { body: 'round', c: ['#ffbe98', '#ffe6d6', '#ee8f66'], pat: 'fuzz', tail: 'round' } },
    { id: 'zigzag_trout', area: 1, r: 1, f: 0.95, name: 'Zigzag Trout', note: 'Cannot swim in a straight line.',
      art: { body: 'slim', c: ['#79c6b4', '#f7f3d7', '#3f9583'], pat: 'zigzag', tail: 'fan' } },
    { id: 'tassel_catfish', area: 1, r: 1, f: 1.05, name: 'Tassel Catfish', note: 'Part fish, part curtain.',
      art: { body: 'cat', c: ['#a7835f', '#ecd8bf', '#7a5c3e'], pat: 'none', tail: 'round', tassel: '#f2b84b' } },
    { id: 'shoelace_eel', area: 1, r: 2, f: 0.9, name: 'Shoelace Eel', note: 'Comes undone at the worst moment.',
      art: { body: 'eel', c: ['#f2efe6', '#e6534f', '#b9b2a2'], pat: 'lace', tail: 'none' } },
    { id: 'crochet_crayfish', area: 1, r: 2, f: 1.1, name: 'Crochet Crayfish', note: 'Carries its own hooks.',
      art: { body: 'crayfish', c: ['#e8684a', '#ffc3a8', '#b8442b'], pat: 'none', tail: 'none' } },
    { id: 'maypole_salmon', area: 1, r: 3, f: 1.0, name: 'Maypole Salmon', note: 'Leaps upstream in full costume.',
      art: { body: 'koi', c: ['#ff8fa3', '#ffe3a3', '#d65c78'], pat: 'rainbow', tail: 'ribbon' } },
    { id: 'silk_dragonling', area: 1, r: 4, f: 1.0, name: 'Silk Dragonling', note: 'Breathes warm air, like an iron.',
      art: { body: 'dragon', c: ['#e84f5f', '#ffd773', '#a92c49'], pat: 'scales', tail: 'none' } },

    // Lace Lake
    { id: 'doily_bream', area: 2, r: 0, f: 0.9, name: 'Doily Bream', note: 'Please do not put a cup on it.',
      art: { body: 'tall', c: ['#f6f3ff', '#c9bdf0', '#9d8fd4'], pat: 'doily', tail: 'fan' } },
    { id: 'mitten_char', area: 2, r: 0, f: 1.0, name: 'Mitten Char', note: 'There are always exactly one and a half.',
      art: { body: 'oval', c: ['#d9576b', '#ffffff', '#a93a4e'], pat: 'knit', tail: 'mitten' } },
    { id: 'frostfelt_smelt', area: 2, r: 0, f: 1.1, name: 'Frostfelt Smelt', note: 'Cold nose, warm heart.',
      art: { body: 'slim', c: ['#a9d6f5', '#f3fbff', '#6ea8d3'], pat: 'none', tail: 'fork' } },
    { id: 'snowflake_disc', area: 2, r: 1, f: 0.95, name: 'Snowflake Disc', note: 'No two are cut the same.',
      art: { body: 'disc', c: ['#8fb9ee', '#ffffff', '#5b86c4'], pat: 'snow', tail: 'fan' } },
    { id: 'earmuff_whitefish', area: 2, r: 1, f: 1.05, name: 'Earmuff Whitefish', note: 'Sorry, what did you say?',
      art: { body: 'round', c: ['#fdfaf3', '#ffd3dc', '#d6cdbb'], pat: 'none', tail: 'fan', earmuff: '#f2738c' } },
    { id: 'lace_angel', area: 2, r: 2, f: 0.9, name: 'Lace Angel', note: 'Mostly trim, very little fish.',
      art: { body: 'angel', c: ['#ffe6f2', '#e59ac2', '#c06a9b'], pat: 'stripes', tail: 'veil' } },
    { id: 'woolly_axolotl', area: 2, r: 2, f: 1.1, name: 'Woolly Axolotl', note: 'Regrows any lost mitten.',
      art: { body: 'axolotl', c: ['#ffc2cf', '#ff7f9c', '#e58ba1'], pat: 'none', tail: 'none' } },
    { id: 'beaded_pike', area: 2, r: 3, f: 1.0, name: 'Beaded Pike', note: 'Rattles softly when it is cross.',
      art: { body: 'pike', c: ['#5fb7c5', '#e8fbff', '#31808d'], pat: 'beads', tail: 'fork' } },
    { id: 'duchess_doily', area: 2, r: 4, f: 1.0, name: 'Duchess Doily', note: 'You may curtsy now.',
      art: { body: 'angel', c: ['#fffdf7', '#b79cf0', '#8d74cf'], pat: 'doily', tail: 'veil', crown: 1 } },

    // Denim Ocean
    { id: 'denim_sardine', area: 3, r: 0, f: 0.9, name: 'Denim Sardine', note: 'Shrinks a little every tide.',
      art: { body: 'slim', c: ['#5b84b8', '#cfdff2', '#e8a14a'], pat: 'denim', tail: 'fork' } },
    { id: 'cargo_crab', area: 3, r: 0, f: 1.0, name: 'Cargo Crab', note: 'Eight legs, eleven pockets.',
      art: { body: 'crab', c: ['#b79b6c', '#e9d9b6', '#86704a'], pat: 'none', tail: 'none' } },
    { id: 'seam_mackerel', area: 3, r: 0, f: 1.1, name: 'Seam Mackerel', note: 'Holds the whole ocean together.',
      art: { body: 'slim', c: ['#4aa3a2', '#eaf7ee', '#26696d'], pat: 'bars', tail: 'fork' } },
    { id: 'rivet_puffer', area: 3, r: 1, f: 0.95, name: 'Rivet Puffer', note: 'Under pressure, but sturdy.',
      art: { body: 'round', c: ['#f3c35b', '#fff3d0', '#c8882b'], pat: 'rivets', tail: 'round', spikes: 1 } },
    { id: 'zipper_tuna', area: 3, r: 1, f: 1.05, name: 'Zipper Tuna', note: 'Opens for snacks only.',
      art: { body: 'tuna', c: ['#49618f', '#e5ecf8', '#2d4069'], pat: 'zipper', tail: 'fork' } },
    { id: 'sailor_seahorse', area: 3, r: 2, f: 0.9, name: 'Sailor Seahorse', note: 'Ahoy is its only word.',
      art: { body: 'seahorse', c: ['#ffa75f', '#ffe1c4', '#d5733a'], pat: 'none', tail: 'none' } },
    { id: 'corduroy_octopus', area: 3, r: 2, f: 1.1, name: 'Corduroy Octopus', note: 'You can hear it walking.',
      art: { body: 'octopus', c: ['#b5654a', '#f0b79d', '#854330'], pat: 'cord', tail: 'none' } },
    { id: 'dungaree_shark', area: 3, r: 3, f: 1.0, name: 'Dungaree Shark', note: 'Bites are mostly hugs with edges.',
      art: { body: 'shark', c: ['#6b8fc4', '#f3f7ff', '#e8a14a'], pat: 'denim', tail: 'shark' } },
    { id: 'bluejean_whale', area: 3, r: 4, f: 1.0, name: 'Bluejean Whale', note: 'One size fits the entire sea.',
      art: { body: 'whale', c: ['#3f66a6', '#dfeaff', '#f0b04f'], pat: 'denim', tail: 'none' } },

    // Velvet Deep
    { id: 'inkwell_squidlet', area: 4, r: 0, f: 0.9, name: 'Inkwell Squidlet', note: 'Writes very short poems.',
      art: { body: 'squid', c: ['#8f7be0', '#d9d0ff', '#5d49ac'], pat: 'none', tail: 'none' } },
    { id: 'sequin_lanternfish', area: 4, r: 0, f: 1.0, name: 'Sequin Lanternfish', note: 'The life of a very dark party.',
      art: { body: 'oval', c: ['#39508f', '#8ff0e4', '#22315e'], pat: 'sequins', tail: 'fork', glow: '#8ff0e4' } },
    { id: 'plum_hatchet', area: 4, r: 0, f: 1.1, name: 'Plum Hatchet', note: 'Sharp name, soft edges.',
      art: { body: 'tall', c: ['#a0589f', '#f0c6ea', '#6d3470'], pat: 'bars', tail: 'fork' } },
    { id: 'moonpatch_grouper', area: 4, r: 1, f: 0.95, name: 'Moonpatch Grouper', note: 'Mended by moonlight.',
      art: { body: 'boxy', c: ['#5a6aa8', '#f6eebc', '#36447a'], pat: 'moons', tail: 'round' } },
    { id: 'glowthread_jelly', area: 4, r: 1, f: 1.05, name: 'Glowthread Jelly', note: 'A lampshade with ambitions.',
      art: { body: 'jelly', c: ['#f59bd9', '#ffe3f6', '#c565ab'], pat: 'none', tail: 'none', glow: '#ffb6ea' } },
    { id: 'pincushion_urchin', area: 4, r: 2, f: 0.9, name: 'Pincushion Urchin', note: 'Pip calls it cousin.',
      art: { body: 'urchin', c: ['#d24d6a', '#ffd5dd', '#8e2b45'], pat: 'none', tail: 'none' } },
    { id: 'velvet_angler', area: 4, r: 2, f: 1.1, name: 'Velvet Angler', note: 'Fishing for someone fishing.',
      art: { body: 'angler', c: ['#6b3f8f', '#d8b4ee', '#47255f'], pat: 'none', tail: 'round', glow: '#ffe98a' } },
    { id: 'starspool_nautilus', area: 4, r: 3, f: 1.0, name: 'Starspool Nautilus', note: 'Winds up the night sky.',
      art: { body: 'nautilus', c: ['#f3d9b0', '#4b3c94', '#c79a5b'], pat: 'none', tail: 'none', glow: '#c9b8ff' } },
    { id: 'midnight_manta', area: 4, r: 4, f: 1.0, name: 'Midnight Quilt Manta', note: 'Tucks the whole sea in at night.',
      art: { body: 'manta', c: ['#2f2a6b', '#ffd86b', '#171442'], pat: 'stars', tail: 'none', glow: '#9fb3ff' } }
  ];

  var RODS = [
    { name: 'Twig & Thread',    cost: 0,       val: 1,    spd: 0,    c: ['#a9794f', '#7c5432'], note: 'It is a stick. A good stick.' },
    { name: 'Bent Pin Rod',     cost: 28,      val: 1.5,  spd: 0.05, c: ['#c9ced8', '#8b93a5'], note: 'Slightly illegal in sewing class.' },
    { name: 'Crochet Caster',   cost: 380,     val: 2.1,  spd: 0.10, c: ['#f28fb0', '#c4557e'], note: 'Hooks come built in.' },
    { name: 'Bamboo Needle',    cost: 5200,    val: 3,  spd: 0.15, c: ['#d9c069', '#9d8236'], note: 'Light, quick and panda-approved.' },
    { name: 'Candy-Cane Rod',   cost: 62000,   val: 4.2,  spd: 0.20, c: ['#ffffff', '#e5484d'], note: 'Do not lick the rod.' },
    { name: 'Copper Bobbin',    cost: 850000,  val: 6,    spd: 0.26, c: ['#e39a5f', '#a65d2c'], note: 'Spins like a dream.' },
    { name: 'Silver Thimble',   cost: 14000000, val: 8.5,   spd: 0.32, c: ['#e9eef7', '#9aa9c4'], note: 'For royal fingers only.' },
    { name: 'Golden Needle Rod',cost: 260000000,   val: 12.5,   spd: 0.40, c: ['#ffd766', '#d19a1f'], note: 'Found it in the haystack.' },
    { name: 'Moonbeam Spindle', cost: 6000000000,   val: 19,   spd: 0.50, c: ['#b9c8ff', '#6c7fd8'], note: 'Spun from quiet nights.' },
    { name: 'Rainbow Loom Rod', cost: 160000000000,  val: 30,   spd: 0.65, c: ['#ff8fa3', '#7ad3f2'], note: 'Every colour, all at once.' }
  ];

  var BAITS = [
    { name: 'Lint Crumb',       cost: 0, speed: 0, luck: 0, val: 0, glit: 1, c: '#c9c4d2', note: 'Free, and tastes like it.' },
    { name: 'Jam Dot',          cost: 70, speed: 0.2, luck: 0, val: 0, glit: 1, c: '#e5536b', note: 'Fish rush over.' },
    { name: 'Ribbon Wriggler',  cost: 1100, speed: 0.1, luck: 0.4, val: 0, glit: 1, c: '#ff9fb8', note: 'Fancy fish notice.' },
    { name: 'Button Biscuit',   cost: 21000, speed: 0.15, luck: 0.2, val: 0.4, glit: 1, c: '#d9a15c', note: 'Makes fish plumper.' },
    { name: 'Honey Pom-pom',    cost: 420000, speed: 0.45, luck: 0.3, val: 0.3, glit: 1, c: '#ffc531', note: 'Sticky, speedy, sweet.' },
    { name: 'Sequin Flake',     cost: 11000000, speed: 0.3, luck: 1, val: 0.5, glit: 2, c: '#7fe3d4', note: 'Rare fish cannot resist.' },
    { name: 'Glitter Bean',     cost: 700000000, speed: 0.5, luck: 0.9, val: 0.9, glit: 4, c: '#c79bff', note: 'Glitter gets everywhere.' },
    { name: 'Moon Sprinkle',    cost: 30000000000, speed: 0.7, luck: 1.6, val: 1.4, glit: 4, c: '#ffe78f', note: 'A dessert for legends.' }
  ];

  var UPGRADES = [
    { id: 'haggle', name: 'Haggle Badge',    cost: 14,   grow: 1.32, max: 150, per: 0.1, note: 'Fish sell for more' },
    { id: 'quick',  name: 'Quick Paws',      cost: 8,   grow: 1.55, max: 40,  per: 0.05, note: 'Fish bite sooner' },
    { id: 'auto',   name: 'Clockwork Paws',  cost: 55,   grow: 1.95, max: 20,  per: 0,    note: 'Pip fishes without you' },
    { id: 'luck',   name: 'Lucky Knot',      cost: 35,   grow: 1.7, max: 40,  per: 0.06, note: 'More rare fish' },
    { id: 'basket', name: 'Bigger Basket',   cost: 22,   grow: 2.1,  max: 15,  per: 4,    note: 'Carry more fish' },
    { id: 'mouse',  name: 'Market Mouse',    cost: 180,  grow: 1,    max: 1,   per: 0,    note: 'Sells a full basket for you' },
    { id: 'twin',   name: 'Twin Hooks',      cost: 1500, grow: 2.1, max: 20,  per: 0.025, note: 'Chance to catch two at once' }
  ];

  /* Bought with golden thread; kept forever. cost = base + step * level */
  var PERKS = [
    { id: 'gold',   name: 'Gilded Seams',   cost: 1, step: 1, max: 25, per: 0.50, note: 'Sell price' },
    { id: 'swift',  name: 'Swift Spool',    cost: 2, step: 2, max: 10, per: 0.12, note: 'Cast speed' },
    { id: 'clover', name: 'Four-Leaf Patch',cost: 2, step: 2, max: 10, per: 0.30, note: 'Luck' },
    { id: 'start',  name: 'Packed Lunch',   cost: 3, step: 4, max: 5,  per: 0,    note: 'Start each run with helpers and buttons' },
    { id: 'nap',    name: 'Long Nap',       cost: 2, step: 2, max: 5,  per: 2,    note: 'Longer, better offline fishing' },
    { id: 'shine',  name: 'Glitter Kit',    cost: 3, step: 3, max: 8,  per: 0.01, note: 'Glitter fish chance' },
    { id: 'timing', name: 'Golden Timing',  cost: 2, step: 2, max: 8,  per: 0.5,  note: 'Perfect catch bonus' }
  ];

  /* Errands: one at a time, gentle guidance. secs = reward as seconds of current income, min = floor. */
  var GOALS = [
    { t: 'catch', n: 3,  text: 'Catch 3 fish', min: 8 },
    { t: 'sell', n: 1,   text: 'Sell a basket of fish', min: 10 },
    { t: 'up', k: 'quick', n: 1, text: 'Buy Quick Paws', min: 12 },
    { t: 'rod', n: 1,    text: 'Buy the Bent Pin Rod', min: 25 },
    { t: 'up', k: 'auto', n: 1, text: 'Hire Clockwork Paws (auto-fish)', min: 40 },
    { t: 'perfect', n: 3, text: 'Make 3 perfect catches', min: 45 },
    { t: 'species', n: 5, text: 'Discover 5 kinds of fish', min: 60 },
    { t: 'bait', n: 1,   text: 'Buy Jam Dot bait', min: 70 },
    { t: 'up', k: 'mouse', n: 1, text: 'Hire the Market Mouse', min: 120 },
    { t: 'area', n: 1,   text: 'Unlock Ribbon River', min: 250 },
    { t: 'catch', n: 60, text: 'Catch 60 fish', min: 250 },
    { t: 'species', n: 10, text: 'Discover 10 kinds of fish', min: 350 },
    { t: 'rod', n: 2,    text: 'Buy the Crochet Caster', min: 500 },
    { t: 'bait', n: 2,   text: 'Buy Ribbon Wriggler bait', min: 600 },
    { t: 'rarity', r: 2, n: 5, text: 'Catch 5 rare (or better) fish', min: 900 },
    { t: 'gift', n: 1,   text: 'Pop a drifting yarn ball', min: 1000 },
    { t: 'up', k: 'haggle', n: 12, text: 'Haggle Badge level 12', min: 1500 },
    { t: 'area', n: 2,   text: 'Unlock Lace Lake', min: 4000 },
    { t: 'species', n: 18, text: 'Discover 18 kinds of fish', min: 5000 },
    { t: 'streak', n: 5, text: 'Reach a perfect streak of 5', min: 6000 },
    { t: 'rod', n: 4,    text: 'Buy the Candy-Cane Rod', min: 12000 },
    { t: 'rarity', r: 3, n: 3, text: 'Catch 3 epic (or better) fish', min: 20000 },
    { t: 'area', n: 3,   text: 'Unlock Denim Ocean', min: 80000 },
    { t: 'catch', n: 400, text: 'Catch 400 fish', min: 90000 },
    { t: 'species', n: 27, text: 'Discover 27 kinds of fish', min: 150000 },
    { t: 'prestige', n: 1, text: 'Unravel for golden thread', min: 100 },
    { t: 'glitter', n: 3, text: 'Catch 3 glitter fish', min: 500 },
    { t: 'page', n: 1,   text: 'Finish a quilt page', min: 5000 },
    { t: 'area', n: 4,   text: 'Unlock Velvet Deep', min: 1000000 },
    { t: 'species', n: 36, text: 'Discover 36 kinds of fish', min: 2000000 },
    { t: 'rod', n: 7,    text: 'Buy the Golden Needle Rod', min: 5000000 },
    { t: 'page', n: 3,   text: 'Finish 3 quilt pages', min: 10000000 },
    { t: 'prestige', n: 3, text: 'Unravel 3 times', min: 1000 },
    { t: 'rarity', r: 4, n: 10, text: 'Catch 10 legendary fish', min: 20000000 },
    { t: 'rod', n: 9,    text: 'Buy the Rainbow Loom Rod', min: 1000000000 },
    { t: 'species', n: 45, text: 'Discover all 45 fish', min: 2000000000 },
    { t: 'page', n: 5,   text: 'Finish the whole quilt', min: 5000000000 }
  ];

  return {
    RARITY: RARITY, AREAS: AREAS, FISH: FISH, RODS: RODS, BAITS: BAITS,
    UPGRADES: UPGRADES, PERKS: PERKS, GOALS: GOALS,
    MASTERY: [5, 25, 100, 400],
    K: {
      luckPow: 0.4,          // how hard luck bends the rarity table
      glitterChance: 0.015, glitterMult: 5,
      basketStart: 8,
      castTime: 0.7, reelTime: 0.85, autoHook: 1.0, autoRest: 2.6, autoRestStep: 0.87,
      perfectFrom: 0.28, perfectTo: 0.85, perfectMult: 1.75, streakStep: 0.05, streakMax: 10,
      wiggle: 0.22, wiggleGap: 0.14,
      threadDiv: 1600000, threadPow: 0.34, threadSell: 0.05, threadMin: 3,
      offCapH: 2, offEff: 0.5, offMinSec: 60,
      pity: 180, boostSec: 60, giftEvery: [70, 120]
    }
  };
});
