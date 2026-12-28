/* ========================================
   COOKING IN THE ROOM
   He, she or both of them make any dish of the cookbook at the stove, and it ends on the table.
   Nothing is written twice: what they do comes from the steps of the recipe (js/data/recipes.js),
   the same ones she does by hand in js/game/kitchen/.

     WOL.Cooking.ask(who, id)     'he', 'she' or 'two', and a recipe. They come from wherever they are
     WOL.Cooking.serve(id)        she cooked it herself: whoever stands at the stove carries it to the table
     WOL.Cooking.dish(S)          the recipe that stands on the table of this room, or null
     WOL.Cooking.eaten()          nothing is left of it
     WOL.Cooking.doing(u)         "haciendo sancocho"
     WOL.Cooking.plate(id, n)     { name, draw }: how a portion looks, n from 3 (full) to 0

   What stands on the table is kept in GameState.bag('kitchen').dish = { id, at: 'nieve/cocina' }.
   The pancakes keep their own way of being made (js/themes/manners.js).
   ======================================== */

(function (root) {
  'use strict';
  const WOL = root.WOL, { clamp } = WOL, M = WOL.Moments, D = M.D, was = M.of('cook'), R = Math.random, C = WOL.Cooking = {};
  const pick = l => l[R() * l.length | 0], other = (m, p) => m.cast.find(q => q !== p), recipe = id => RECIPES.find(r => r.id === id) || null, bag = () => GameState.bag('kitchen'), roomOf = S => S.cabin ? S.cabin.room : WOL.CabinRoom.where;
  const stand = (m, p, o) => p.A.pose('standing', Object.assign({ seconds: m.fast ? 0 : K.tempo(p, 0.5), look: 'down' }, o)), calm = p => { p.A.busyness = undefined; p.A.scrub = 0; p.A.grab(0, null); p.A.grab(1, null); };
  let want = null, ready = null, fresh = 0, K = M.tools;                 // the whole kit as soon as there is a room

  /* ---------- The food of the cookbook, as large as it is in the room ---------- */

  // A picture of js/game/kitchen/food-*.js as a brush for K.put
  const art = (name, o) => ({ name: 'food-' + name + (KitchenArt.plate || '') + (o ? JSON.stringify(o) : ''), draw(c, w, h) { const [a, b] = KitchenArt.size(name); c.scale(w / a, h / b); KitchenArt.draw(c, name, o); } }), tall = (name, w) => { const [a, b] = KitchenArt.size(name); return w * b / a; };
  const lay = (fb, S, name, w, q, c, o, alpha) => { const a = art(name, o); K.put(fb, S, a.name, a.draw, w, tall(name, w), q.x, q.y, q.s, c, alpha); };
  C.plate = (id, n) => { const r = recipe(id), a = r.art; return { name: 'portion-' + id + n + (KitchenArt.plate || ''), draw(c, w, h) { const [W, H] = KitchenArt.size(a), k = Math.min(w / W, h / H); c.translate((w - W * k) / 2, h - H * k); c.scale(k, k); if (n < 3) { c.fillStyle = '#b9c8dc'; c.beginPath(); c.ellipse(W / 2, H * 0.78, W * 0.44, H * 0.18, 0, 0, 7); c.fill(); c.fillStyle = '#f7fbff'; c.beginPath(); c.ellipse(W / 2, H * 0.74, W * 0.43, H * 0.17, 0, 0, 7); c.fill(); } if (!n) return; if (n < 3) { c.beginPath(); c.rect(0, 0, W * (0.24 + n * 0.22), H); c.clip(); } KitchenArt.draw(c, a); } }; };

  /* ---------- What a recipe is, seen from across the room ----------
     Its steps become a few things somebody does at a stove, at most five, never twice the same in a row */

  const KIND = { add: 'mix', crack: 'mix', stir: 'mix', blend: 'mix', dip: 'mix', knead: 'knead', roll: 'knead', chop: 'chop', each: 'lay', place: 'lay', stack: 'lay', fold: 'lay', spread: 'lay', pour: 'lay', sprinkle: 'strew', fry: 'pan', boil: 'pot', bake: 'oven' }, LAST = { mix: 3.4, knead: 3.6, chop: 3.6, lay: 3.2, strew: 2.6, pan: 5, pot: 4.4, oven: 4 };
  function plan(r) {
    const out = []; for (const s of r.steps) {
      let kind = KIND[s.v] || 'lay'; if (/^pot|^pan|^comal/.test(s.at || '') && s.v !== 'fry') kind = s.at.startsWith('pot') ? 'pot' : 'pan'; const last = out[out.length - 1], thing = s.art || Array.isArray(s.what) && Array.isArray(s.what[0]) && s.what[0][0], a = { kind, color: s.mix || s.color, art: thing && KitchenArt.has(thing) ? thing : '', look: s.done || null };
      if (last && last.kind === kind) { last.color = a.color || last.color; last.art = last.art || a.art; } else out.push(a);
    }
    while (out.length > 5) { const i = out.findIndex((a, i) => out.some((b, j) => j > i && b.kind === a.kind)); out.splice(i < 0 ? 1 : i, 1); for (let j = out.length - 1; j; j--) if (out[j].kind === out[j - 1].kind) out.splice(j, 1); } return out;
  }

  /* ---------- Where it goes ---------- */

  // Free of what else stands there, on the table; without one, beside the burner
  function place(S) {
    const T = S.things.find(t => t.it.does === 'table' && t.layer === 'floor'), P = T || S.things.find(t => t.it.does === 'stove' && t.layer === 'floor'); if (!P) return null; if (!T) return { T: P, x: P.x - (P.flip ? -1 : 1) * P.it.w * 0.24, z: P.z + 3, h: P.it.h - 1 };
    const on = S.things.filter(t => t.layer === 'on' && t.host === T || t.layer === 'on' && t.host && t.host.key === T.key), room = T.it.w / 2 - 24; let x = 0; for (const d of [0, -0.6, 0.6, -0.8, 0.8, -1, 1]) if (!on.some(t => Math.abs(t.x - T.x - d * room) < (t.it.w || 20) / 2 + 17)) { x = d * room; break; } return { T, x: T.x + x, z: T.z + 1, h: T.it.h - 2, table: true };
  }
  C.dish = S => { const d = typeof RECIPES === 'undefined' ? null : bag().dish; return d && d.id && recipe(d.id) && (d.at ? d.at === roomOf(S) : /cocina$/.test(roomOf(S))) ? recipe(d.id) : null; };
  C.eaten = () => { bag().dish = null; GameState.keepBag('kitchen'); };
  const put = (S, r) => { bag().dish = { id: r.id, at: roomOf(S) }; GameState.keepBag('kitchen'); fresh = 40; };
  const warm = r => r.steps.slice(-3).some(s => /^(boil|fry|bake)$/.test(s.v)) && !/helado|cheesecake|malteada/.test(r.id);

  // Everything of it that has a depth of its own, for js/themes/cabin.js
  C.folk = function (S) {
    K = M.kit(); if (!S.tiny) errand(S); const r = C.dish(S); if (!r || [S.two].concat(S.solo).some(u => u && !u.gone && u.m && u.m.portions)) return []; const q = place(S); if (!q) return [];
    if (!S.tiny && fresh > 0) { fresh -= S.dt || 0; if (warm(r)) K.every(C, 'steam', S.dt || 0, 1, 1.8, () => { const p = K.at(S, q.x, q.h + 24, q.z); K.steam(S, p.x, p.y, 2, 4); }); }
    const w = 42, h = tall(r.art, w); return [{ z: q.z - 0.5, draw: fb => lay(fb, S, r.art, w, K.at(S, q.x, q.h + h * 0.5 - 5, q.z), K.light(S, q.x, 90, q.z, 0.94)) }];
  };

  // The pancakes end on the table as well, unless somebody takes them upstairs
  const OLD = Object.assign({}, was, { end(K, S, u, m) { const done = m.done && !S.tiny; was.end.call(this, K, S, u, m); if (done && !WOL.Household.tray) put(S, recipe('pancakes')); } });

  /* ---------- Asked from the cookbook ---------- */

  C.ask = (who, id) => { want = { who, id, t: 0, next: 0 }; }; C.serve = id => { ready = { id, t: 0 }; };
  const at = (S, who) => [S.two].concat(S.solo).find(u => u && !u.gone && u.mode === 'stay' && u.act === 'cook' && u.m && !u.m.over && (!who || (u.who || 'two') === who));
  function errand(S) {
    const dt = S.dt || 0; if (typeof Stage !== 'undefined' && Stage.on) return;
    // She has cooked: it does not stay behind in the pan
    if (ready) { const r = recipe(ready.id), u = at(S); ready = null; if (u) swap(S, u, r, true); else if (/cocina$/.test(roomOf(S))) { put(S, r); const w = S.two.gone ? S.solo[0] : S.two; if (w) K.say(S, w.who || 'he', pick(KITCHEN_WORDS.room.smells), 2.2); } }
    const q = want; if (!q || (q.next -= dt) > 0) return; q.next = 1; if ((q.t += 1) > 90 || !S.cabin) { want = null; return; } const here = S.cabin.people(), u = at(S, q.who); if (u) { want = null; swap(S, u, recipe(q.id)); return; }
    const go = who => { const m = S.cabin.targets(who).find(m => m.acts.includes('cook')); if (!m) { want = null; return; } if (S.cabin.send(who, { place: m.place, act: 'cook', dish: q.id }) === 'ok') want = null; };
    if (here.includes(q.who) || q.who !== 'two' && here.includes('two')) go(q.who);
    else if (q.who === 'two' && here.includes('he') && here.includes('she')) { if (!q.met) { q.met = true; S.cabin.send('he', { unit: 'she' }); } }
    else if (!q.called) { q.called = true; if (q.who === 'two' && !WOL.Household.apart) WOL.Household.send('two', roomOf(S), 0); else for (const w of q.who === 'two' ? ['he', 'she'] : [q.who]) if (!here.includes(w)) WOL.Household.send(w, roomOf(S), 0); }
  }
  // In the middle of standing there, something else on the stove
  function swap(S, u, r, done) { const m = u.m; for (const p of m.cast) { calm(p); p.hold = null; p.way = p.slide = null; p.free = undefined; } if (done) bag().dish = null; m.fly = []; m.held = false; m.done = false; m.hat = null; m.t = 0; if (u.place) { u.place.play = false; u.place.dish = r.id; } if (r.id === 'pancakes' && !done) { m.d = OLD; OLD.begin(K, S, u, m); u.left = 30; return; } m.d = DISH; DISH.begin(M.kit(), S, u, m, r, done); }
  C.doing = u => { const r = u.act === 'cook' && u.m && u.m.dish; return r ? 'haciendo ' + r.name[0].toLowerCase() + r.name.slice(1) : ''; };

  /* ---------- How it looks ---------- */

  // Of their own accord they make what she has already made
  const idea = S => { const l = S.tiny || typeof RECIPES === 'undefined' ? [] : RECIPES.filter(r => r.id !== 'pancakes' && (bag().made || {})[r.id]); return l.length && R() < 0.65 ? pick(l) : null; };
  const BOWL = color => ({ name: 'bowl' + (color || ''), w: 25, h: 15, draw(c, w, h) { D.bowl(c, w, h); if (color) { c.fillStyle = color; c.beginPath(); c.ellipse(w / 2, h * 0.3, w * 0.44, h * 0.18, 0, 0, 7); c.fill(); } } });
  const DISH = {
    cast: true, calm: true,
    begin(K, S, u, m, r, done) {
      const T = m.T = K.thing(S, u), f = T.flip ? -1 : 1, z = u.place.z; m.dish = r; m.acts = done ? [] : plan(r); m.n = -1; m.act = null; m.k = 0; m.px = T.x + f * 20; m.pan = { h: 0, v: 0, to: 0 }; m.chef = m.cast.length > 1 ? done ? m.he : R() < 0.5 ? m.he : m.she : m.cast[0]; const B = other(m, m.chef); m.side = B ? m.chef.X <= B.X ? -1 : 1 : -f; m.top = T.it.h; m.show = 0; m.served = false;
      u.left = Math.max(u.left || 0, 16 + m.acts.reduce((a, q) => a + LAST[q.kind], 0)); for (const p of m.cast) { const s = p.s = p === m.chef ? m.side : -m.side; p.home_ = [m.px + s * (p === m.chef ? 35 : 45), z]; K.go(m, p, p.home_[0], z, () => { K.turn(m, p, -s * 2.05, 0.5); stand(m, p, { hands: ['work', 'work'] }); K.wait(m, p, 0.3, () => { p.free = true; }); }); }
    },
    tick(K, S, u, m, dt) {
      const P = m.pan, C_ = m.chef, B = other(m, C_), x = K.across(S, m.T.x, m.T.z), a = m.act; P.v += ((P.to - P.h) * 190 - P.v * 15) * dt; P.h += P.v * dt; if (!m.cast.every(p => p.free !== undefined)) return; if (!m.served) u.left = Math.max(u.left, 6);
      if (a) { a.t += dt; m.k = clamp(a.t / a.long, 0, 1); this.sounds(K, S, u, m, dt, x); }
      if (m.t > 2 && !m.called && m.acts.length) { m.called = true; WOL.Household.smell && WOL.Household.smell(roomOf(S)); }
      if (m.acts.length) K.every(m, 'dogs', dt, 4, 8, () => K.gather(S, ['dog', 'saga', 'pup'], [[m.px + 100, u.place.z + 40, 'left'], [m.px - 100, u.place.z + 44, 'right'], [m.px + 130, u.place.z + 66, 'left']]));
      if (C_.free && !m.served) { const next = () => { C_.free = true; }; m.n++; const q = m.act = m.acts[m.n] || null; C_.free = false; if (!q) { m.k = 0; this.serve(K, S, u, m, x); return; } q.t = 0; q.long = LAST[q.kind]; this[q.kind](K, S, u, m, C_, q, () => { calm(C_); C_.hold = null; K.wait(m, C_, 0.25, next); }, x); }
      if (B && !m.served) M.busy(K, S, u, m, B, this.helps(K, S, u, m, B, C_, x));
    },
    // Seen from the front: the hand at the picture. l: the hand on the side of the stove
    near: p => p.s < 0 ? 1 : 0,
    work: (m, p, o) => stand(m, p, Object.assign({ hands: ['work', 'work'], fwd: 0.08 }, o)),
    mix(K, S, u, m, p, q, then, x) { p.hold = BOWL(q.color); this.work(m, p); p.A.busyness = 1.5; S.sound('pour', { x }); K.wait(m, p, q.long, () => { p.A.busyness = 0; stand(m, p, { hands: p.s < 0 ? ['mouth', 'work'] : ['work', 'mouth'], look: 'up' }); S.sound('munch', { x }); K.wait(m, p, 0.7, then); }); },
    knead(K, S, u, m, p, q, then) { this.work(m, p, { fwd: 0.2 }); p.A.busyness = 0.6; K.wait(m, p, q.long, then); },
    chop(K, S, u, m, p, q, then) { this.work(m, p, { hands: p.s < 0 ? ['work', 'grab'] : ['grab', 'work'], fwd: 0.16 }); K.wait(m, p, q.long, then); },
    lay(K, S, u, m, p, q, then) { this.work(m, p, { fwd: 0.18 }); p.A.busyness = 0.5; K.wait(m, p, q.long, () => { stand(m, p, { hands: ['work', 'work'], fwd: -0.03, look: 'out' }); K.wait(m, p, 0.5, then); }); },
    strew(K, S, u, m, p, q, then) { this.work(m, p, { hands: p.s < 0 ? ['side', 'grab'] : ['grab', 'side'], fwd: 0.05 }); K.wait(m, p, q.long, then); },
    pan(K, S, u, m, p, q, then, x) {
      const hold = o => stand(m, p, Object.assign({ hands: p.s < 0 ? ['work', 'grab'] : ['grab', 'work'], fwd: 0.05 }, o)), fly = left => { if (!left) { K.wait(m, p, 0.6, then); return; } hold({ seconds: 0.22, fwd: 0.14 }); m.pan.to = -6; K.slide(m, p, {}, 0.26, () => { m.pan.to = 14; hold({ seconds: 0.3, look: 'up' }); S.sound('flip', { x }); m.up = true; const w = 20, a = art(q.art || 'disc'), h = q.art ? tall(q.art, w) : 9; K.toss(m, { name: a.name, draw: q.art ? a.draw : D.pancake, w, high: h, x: m.px, z: m.T.z + 3, h: m.top + 11, behind: true, vh: 290, life: 1.5, rest: m.top + 5, land: f => { f.gone = true; m.up = false; m.pan.v = -50; S.sound('sizzle', { x }); } }); K.slide(m, p, {}, 0.3, () => { m.pan.to = 0; K.slide(m, p, {}, 0.95, () => { hold(); K.wait(m, p, 0.5, () => fly(left - 1)); }); }); }); };
      hold(); p.A.busyness = 0.4; S.sound('sizzle', { x }); K.wait(m, p, 1.6, () => fly(2)); q.long = 5;
    },
    pot(K, S, u, m, p, q, then, x) { stand(m, p, { hands: p.s < 0 ? ['work', 'grab'] : ['grab', 'work'], fwd: 0.1 }); K.wait(m, p, q.long - 1, () => { stand(m, p, { hands: p.s < 0 ? ['mouth', 'grab'] : ['grab', 'mouth'], look: 'out' }); S.sound('munch', { x }); K.wait(m, p, 0.8, then); }); },
    oven(K, S, u, m, p, q, then, x) { stand(m, p, { hands: ['knees', 'knees'], fwd: 0.45, hip: 0.9 }); S.sound('match', { x }); K.wait(m, p, q.long - 1.2, () => { stand(m, p, { hands: ['belly', 'side'], look: 'up' }); const h = p.A.joint_('head', {}); K.love(S, h.x, h.y - 2, 2); K.wait(m, p, 0.9, then); }); },
    sounds(K, S, u, m, dt, x) {
      const q = m.act, top = (h, w) => K.at(S, m.px + (w || 0), m.top + h, m.T.z + 3); if (q.kind === 'chop') K.every(m, 'cut', dt, 0.3, 0.42, () => { S.sound('tock', { x, power: 0.4 }); m.cut = 0.2; }); m.cut = Math.max(0, (m.cut || 0) - dt);
      if (q.kind === 'pan') K.every(m, 'fry', dt, 0.8, 1.4, () => { S.sound('sizzle', { x, power: 0.6 }); const p = top(12); K.steam(S, p.x, p.y, 2, 4); });
      if (q.kind === 'pot') K.every(m, 'boil', dt, 0.5, 0.9, () => { const p = top(26); K.steam(S, p.x, p.y, 2, 5); });
      if (q.kind === 'mix') K.every(m, 'flour', dt, 0.3, 0.6, () => { const h = m.chef.A.joint_('hand0', {}); K.mote(S, { x: h.x + (R() - 0.5) * 6, y: h.y - 1, vx: (R() - 0.5) * 5, vy: -1.4 + R(), life: 0.9, g: K.GL['·'], c: [1, 0.98, 0.94], glow: 0.05 }); });
      if (q.kind === 'strew') K.every(m, 'fall', dt, 0.05, 0.1, () => { const p = top(24, (R() - 0.5) * 18), c = WOL.Color.hex(q.color || '#fff6e4'); K.mote(S, { x: p.x, y: p.y, vx: 0, vy: 5 + R() * 3, life: 0.5, g: K.GL['·'], c, glow: 0.2 }); });
    },
    helps(K, S, u, m, B, C_, x) {
      const back = next => { K.turn(m, B, -B.s * 2.05, 0.4); stand(m, B, { hands: ['work', 'work'] }); K.wait(m, B, 0.4, next); };
      return {
        pass: [3, next => { stand(m, B, { hands: ['work', 'work'], fwd: 0.16 }); B.A.busyness = 0.8; K.wait(m, B, 1.8 + R(), () => { B.A.busyness = 0; next(); }); }],
        sniff: [1.6, next => { stand(m, B, { hands: ['side', 'side'], fwd: 0.26 }); K.wait(m, B, 1, () => { stand(m, B, { hands: ['belly', 'side'], look: 'up' }); const h = B.A.joint_('head', {}); K.love(S, h.x, h.y - 2, 2); K.wait(m, B, 0.9, next); }); }],
        steal: [m.n > 0 ? 1 : 0, next => { stand(m, B, { hands: ['work', 'work'], fwd: 0.24 }); K.wait(m, B, 0.6, () => { stand(m, B, { hands: B.s < 0 ? ['side', 'mouth'] : ['mouth', 'side'], look: 'out' }); S.sound('munch', { x }); C_.A.laugh(1.4); K.wait(m, B, 1, () => back(next)); }); }],
        smile: [1.4, next => { K.turn(m, B, -B.s * 1.25, 0.5); B.A.look('out'); B.A.laugh(1.6); K.wait(m, B, 1.7, () => back(next)); }],
        kiss: [m.kissed || m.t < 5 || m.act && m.act.kind === 'pan' ? 0 : 1.2, next => { m.kissed = 1; K.go(m, B, C_.X - C_.s * 27, C_.Z + 7, () => { K.turn(m, B, -B.s * 1.5, 0.35); stand(m, B, { hands: ['side', 'side'], look: B.who === 'she' ? 'up' : 'down', fwd: 0.16 }); K.wait(m, B, 0.6, () => { const h = C_.A.joint_('head', {}); K.love(S, h.x, h.y - 2, 5); S.sound('kiss', { x }); K.wait(m, B, 0.5, () => K.go(m, B, B.home_[0], B.home_[1], () => back(next))); }); }); }]
      };
    },
    // Shown around, carried over, put down, and the first bite is for whoever did not cook
    serve(K, S, u, m, x) {
      m.served = true; const p = m.chef, B = other(m, p), r = m.dish, W = KITCHEN_WORDS.room, w = 36, a = art(r.art), q = place(S); u.left = 24; for (const o of m.cast) calm(o); const say = (o, l, s) => K.say(S, u.who || o.who, pick(l), s || 2.2);
      p.hold = { name: a.name, draw: a.draw, w, h: tall(r.art, w), up: 7 }; K.turn(m, p, p.s * -0.3, 0.6); stand(m, p, { look: 'out', hands: ['work', 'work'] }); S.sound('cup', { x }); say(p, W.done); if (B) { B.way = B.slide = null; B.free = false; const look = () => { K.turn(m, B, -B.s * 0.8, 0.5); stand(m, B, { look: 'out', hands: ['side', 'side'] }); }; if (Math.hypot(B.X - B.home_[0], B.Z - B.home_[1]) > 5) K.go(m, B, B.home_[0], B.home_[1], look); else look(); }
      const end = () => { m.n = 99; u.left = Math.min(u.left, 1.6); }, down = then => K.wait(m, p, 0.55, () => { p.hold = null; put(S, r); S.sound('place', { x: K.across(S, p.X, p.Z), power: 0.6 }); K.wait(m, p, 0.4, then); });
      const taste = () => { const o = B || p; stand(m, o, { hands: ['work', 'work'], fwd: 0.3 }); K.wait(m, o, 0.6, () => { stand(m, o, { hands: ['side', 'mouth'], look: 'out' }); S.sound('munch', { x }); K.wait(m, o, 1, () => { say(o, W.taste, 2.6); const h = o.A.joint_('head', {}); K.love(S, h.x, h.y - 2, 6); o.A.laugh(1.8); stand(m, o, { hands: ['belly', 'side'], look: 'out' }); if (B) p.A.laugh(1.5); K.wait(m, o, 2.4, end); }); }); };
      // Behind the table, as long as nothing else stands there
      const free = (X, Z) => Math.abs(X) < K.HALF - 30 && !S.things.some(t => t !== q.T && t.layer === 'floor' && Math.abs(t.z - Z) < 22 && Math.abs(t.x - X) < t.it.w / 2 + 12), sides = B ? [-24, 24] : [0], half = q && q.table ? Math.max(0, q.T.it.w / 2 - 30) : 0, mid = q ? q.T.x + clamp(q.x - q.T.x, -half, half) : 0, z = q && q.table ? sides.every(d => free(mid + d, q.T.z - 28)) ? q.T.z - 28 : 0 : 0;
      K.wait(m, p, 1.3, () => {
        if (!z) { K.turn(m, p, -p.s * 2.05, 0.5); stand(m, p, { hands: ['work', 'work'], fwd: 0.2 }); down(() => { K.turn(m, p, -p.s * 0.5, 0.5); taste(); }); return; }
        const left = B && p.X > B.X ? 1 : -1, go = (o, d, then) => K.go(m, o, mid + d, z, () => { K.turn(m, o, d ? -Math.sign(d) * 0.3 : 0, 0.4); then(); }); if (B) go(B, -left * 24, () => { stand(m, B, { hands: ['side', 'side'], look: 'out' }); B.there = true; });
        go(p, B ? left * 24 : 0, () => { stand(m, p, { hands: ['work', 'work'], fwd: 0.34 }); down(() => { stand(m, p, { hands: ['hips', 'hips'], look: 'out' }); const wait = () => { if (B && !B.there) K.wait(m, p, 0.3, wait); else taste(); }; wait(); }); });
      });
    },
    always(K, S, u, m) {
      const p = m.chef, q = m.act; if (!p || !q || m.over || m.served || p.free) return; const h = this.near(p), t = q.t, g = (dx, up, tilt) => p.A.grab(h, K.at(S, m.px + p.s * dx, m.top + up, m.T.z + 4), tilt || 0);
      if (q.kind === 'pan') g(19, 1 + m.pan.h * 0.8, -0.1); else if (q.kind === 'pot') g(3 + 5 * Math.cos(t * 5), 32 + 2 * Math.sin(t * 5)); else if (q.kind === 'chop') g(9 - 12 * m.k, 13 + (m.cut > 0 ? -7 : 0)); else if (q.kind === 'strew') g(2 + 7 * Math.sin(t * 11), 27 + 2 * Math.sin(t * 17));
    },
    layers: (K, S, u, m) => [{ z: m.T.z + 3, draw: fb => {
      const T = m.T, z = T.z + 2, c = K.light(S, T.x, 90, T.z + 20), q = m.act, on = (dx, up) => K.at(S, m.px + dx, m.top + up, z), s = m.side; K.flying(fb, S, m, false); if (!q || m.served) return; const k = m.k;
      if (q.kind === 'pan') { const p = on(s * 7, -1 + m.pan.h); K.put(fb, S, s < 0 ? 'panL' : 'pan', s < 0 ? D.panL : D.pan, 44, 14, p.x, p.y, p.s, c); if (!m.up && q.art) { const w = Math.min(22, 11 * KitchenArt.size(q.art)[0] / KitchenArt.size(q.art)[1]); lay(fb, S, q.art, w, on(0, 5 + m.pan.h), c); } }
      else if (q.kind === 'pot') { const p = on(0, 12), b = on(s * (3 + 5 * Math.cos(q.t * 5)), 27); K.put(fb, S, 'spoon-in', (g, w, h) => { g.fillStyle = '#c98a48'; g.fillRect(w * 0.3, 0, w * 0.4, h); }, 4, 20, b.x, b.y, b.s, c); K.put(fb, S, 'pot-red', POT, 40, 24, p.x, p.y, p.s, c); }
      else if (q.kind === 'oven') { const p = K.at(S, T.x, 42, T.z + 4); K.glow(fb, p.x, p.y, 70 * p.s, [1, 0.58, 0.24], 0.5 * Math.min(1, q.t) * (0.86 + 0.14 * WOL.Noise.noise2(q.t * 5, 7))); }
      else if (q.kind === 'chop' || q.kind === 'knead') {
        const b = on(0, 1); K.put(fb, S, 'chop-board', BOARD, 40, 8, b.x, b.y, b.s, c); if (q.kind === 'knead') { const v = Math.sin(q.t * 5), p = on(0, 9 - v * 1.4); K.put(fb, S, 'dough' + Math.round(v * 2), DOUGH, 25 + v * 4, 12 - v * 2.4, p.x, p.y, p.s, c); }
        else { if (q.art) { const w = Math.min(24, 14 * KitchenArt.size(q.art)[0] / KitchenArt.size(q.art)[1]), p = on(-s * 2, 4 + tall(q.art, w) / 2); lay(fb, S, q.art, w * (1 - 0.45 * k), p, c); } const e = on(s * (9 - 12 * k), 10 + (m.cut > 0 ? -6 : 0)); K.put(fb, S, 'knife-in', KNIFE, 4, 17, e.x, e.y, e.s, c); }
      }
      // It comes together on its plate
      else if (q.kind === 'lay' || q.kind === 'strew') { const w = 36, h = tall(m.dish.art, w), later = m.acts.slice(m.n + 1).some(a => /pan|pot|oven/.test(a.kind)), p = on(0, h / 2 - 5); if (later) { const b = on(0, 1); K.put(fb, S, 'chop-board', BOARD, 40, 8, b.x, b.y, b.s, c); if (q.art) { const w = Math.min(26, 14 * KitchenArt.size(q.art)[0] / KitchenArt.size(q.art)[1]); lay(fb, S, q.art, w, on(0, 4 + tall(q.art, w) / 2), c, null, Math.min(1, k * 3)); } } else { const e = C.plate(m.dish.id, q.kind === 'strew' || k > 0.75 ? 3 : k > 0.45 ? 2 : k > 0.2 ? 1 : 0); K.put(fb, S, e.name, e.draw, w, h, p.x, p.y, p.s, c); } }
    } }],
    front(K, fb, S, u, m, p) { if (p === m.cast[m.cast.length - 1]) K.flying(fb, S, m, true); },
    // Called away with the dish in the hands: it goes to the table all the same
    end(K, S, u, m) { if (m.served && m.chef.hold) put(S, m.dish); for (const p of m.cast) { calm(p); p.hold = null; } }
  };
  const POT = (c, w, h) => { c.fillStyle = '#6d1420'; c.fillRect(0, h * 0.22, w, h * 0.12); c.fillStyle = '#b32a38'; c.beginPath(); c.roundRect(w * 0.1, h * 0.12, w * 0.8, h * 0.88, 5); c.fill(); c.fillStyle = '#e06a6c'; c.fillRect(w * 0.18, h * 0.3, w * 0.12, h * 0.5); c.fillStyle = '#ffd9b8'; c.beginPath(); c.ellipse(w / 2, h * 0.14, w * 0.38, h * 0.13, 0, 0, 7); c.fill(); };
  const BOARD = (c, w, h) => { c.fillStyle = '#7a451f'; c.fillRect(0, h * 0.5, w, h * 0.5); c.fillStyle = '#dba566'; c.fillRect(w * 0.03, 0, w * 0.94, h * 0.6); }, KNIFE = (c, w, h) => { c.fillStyle = '#5a2f1a'; c.fillRect(w * 0.2, 0, w * 0.6, h * 0.4); c.fillStyle = '#e8eef6'; c.fillRect(w * 0.15, h * 0.4, w * 0.7, h * 0.6); }, DOUGH = (c, w, h) => { c.fillStyle = '#cfa874'; c.beginPath(); c.ellipse(w / 2, h * 0.56, w / 2, h * 0.44, 0, 0, 7); c.fill(); c.fillStyle = '#f7e2bc'; c.beginPath(); c.ellipse(w * 0.46, h * 0.44, w * 0.4, h * 0.34, 0, 0, 7); c.fill(); };

  // One name for both: pancakes as always, everything else as above
  M.define('cook', Object.assign({}, OLD, {
    begin(K, S, u, m) { const r = u.place.play || S.tiny ? null : u.place.dish ? recipe(u.place.dish) : idea(S); if (!r || r.id === 'pancakes') { m.d = OLD; OLD.begin(K, S, u, m); return; } m.d = DISH; DISH.begin(K, S, u, m, r); }
  }));
})(typeof self !== 'undefined' ? self : this);
