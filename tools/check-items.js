// node tools/check-items.js [--all] : looks over every item of the shop. No dependencies. Ends with 1 when something is wrong.
// --all: also what was here before the shop grew must have rooms and a style
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), root = path.join(__dirname, '..'), strict = process.argv.includes('--all');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8'), scripts = [...html.matchAll(/<script[^>]*src="([^"?]+)/g)].map(m => m[1]), read = f => fs.readFileSync(path.join(root, f), 'utf8');
const data = scripts.filter(f => /^js\/data\/(items|item-tags|rooms|activities)/.test(f)), code = data.map(read).join('\n;\n') + '\n;({ ITEMS, SHOP_ROOMS, STYLES, SETS, ACTIVITIES })';
const box = { console, window: {} }; box.globalThis = box; box.root = box; const D = vm.runInNewContext(code, box), art = scripts.filter(f => /item-art|covers|shows|trail|interactive|cabin/.test(f)).map(read).join('\n');
const bad = [], warn = [], say = (it, t) => bad.push((it.id || '?') + ': ' + t), ids = new Map(), names = new Map(), CAT = ['furniture', 'decor', 'plants', 'cozy', 'pets', 'covers', 'effects'], ON = ['floor', 'rug', 'wall', 'shelf', 'table', 'seat', 'ceiling', 'window'];
const TRADE = /\b(netflix|disney|pixar|marvel|nintendo|pok[eé]mon|sony|samsung|apple tv|ikea|lego|barbie|hello kitty|snoopy|mickey|star wars|harry potter|coca[- ]?cola|pepsi|spotify|youtube|playstation|xbox|vans|nike|adidas|gucci|chanel|kitchenaid|smeg)\b/i, USES = new Set(Object.values(D.ACTIVITIES).flatMap(a => a.at || []));
for (const it of D.ITEMS) {
  if (!it.id) { bad.push('an item without id'); continue; }
  if (ids.has(it.id)) say(it, 'the id exists twice'); ids.set(it.id, it);
  const n = (it.name || '').toLowerCase(); if (!n) say(it, 'no name'); else if (names.has(n)) say(it, 'same name as ' + names.get(n)); names.set(n, it.id);
  for (const k of ['en', 'about', 'category']) if (!it[k]) say(it, 'no ' + k);
  if (it.about && !/[.!?…)]$/.test(it.about)) say(it, 'about does not end like a sentence');
  if (!CAT.includes(it.category)) say(it, 'unknown category ' + it.category);
  if (!Array.isArray(it.tags)) say(it, 'no tags');
  if (it.price === undefined ? !it.free && !it.gift : !(Number.isInteger(it.price) && it.price > 0)) say(it, 'price ' + it.price);
  if (TRADE.test([it.name, it.en, it.about].join(' '))) say(it, 'a real brand or film');
  if (it.category === 'covers') { if (!it.cover) say(it, 'which surface does it cover?'); }
  else if (it.category !== 'effects' && !it.fits) { if (!(it.w > 0 && it.h > 0)) say(it, 'no size'); if (!Array.isArray(it.on) || !it.on.length || it.on.some(o => !ON.includes(o))) say(it, 'on: ' + it.on); }
  if (it.surface && !(it.surface.x1 > it.surface.x0 && it.surface.x1 <= it.w && it.surface.y >= 0 && it.surface.y < it.h)) say(it, 'surface outside of it');
  if (it.sit && !(it.sit.x > 0 && it.sit.x < it.w && it.sit.y > 0 && it.sit.y < it.h)) say(it, 'seat outside of it');
  if (it.does && !USES.has(it.does)) warn.push(it.id + ': nobody knows what to do with "' + it.does + '"');
  if (!it.trail && !it.glow && !it.fire && !art.includes("'" + it.id + "'")) say(it, 'no drawing');
  const fresh = it.rooms !== undefined || it.style !== undefined || strict;
  if (fresh && it.category !== 'effects') { if (!Array.isArray(it.rooms) || !it.rooms.length) say(it, 'no rooms'); else for (const r of it.rooms) if (!D.SHOP_ROOMS[r]) say(it, 'unknown room ' + r); if (it.category !== 'covers' && !it.style) say(it, 'no style'); if (it.style && !D.STYLES[it.style]) say(it, 'unknown style ' + it.style); }
  if (it.set && !D.SETS[it.set]) say(it, 'unknown set ' + it.set);
}
for (const s in D.SETS) if (D.ITEMS.filter(i => i.set === s).length < 3) warn.push('set ' + s + ' has fewer than 3 pieces');
const by = {}; for (const it of D.ITEMS) (by[it.category] = by[it.category] || []).push(it);
console.log(D.ITEMS.length + ' items'); for (const c in by) { const p = by[c].map(i => i.price).filter(Number.isFinite).sort((a, b) => a - b); console.log(c.padEnd(10), String(by[c].length).padStart(4), ' prices', p[0] + '..' + p[p.length - 1], ' middle', p[p.length >> 1]); }
const per = {}; for (const it of D.ITEMS) for (const r of it.rooms || []) per[r] = (per[r] || 0) + 1; if (Object.keys(per).length) console.log('rooms', Object.entries(per).map(e => e.join(' ')).join(', '));
if (warn.length) console.log('look at:\n  ' + warn.join('\n  ')); if (bad.length) { console.log('WRONG:\n  ' + bad.join('\n  ')); process.exit(1); } console.log('all good');
