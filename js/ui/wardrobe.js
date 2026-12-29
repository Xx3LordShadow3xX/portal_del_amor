/* ========================================
   UI / WARDROBE
   A mirror and a clothes rail. She picks somebody, says for which weather, and
   whatever she takes from the rail is put on at once: in the mirror and in
   every scene that is running.

     Panels.open('wardrobe')                                where she was last
     Panels.open('wardrobe', { who: 'dog' })                him | her | cat | dog | pup | luna | saga
     Panels.open('wardrobe', { who: 'her', id: 'her-beret-red' })   puts it on if it is hers,
                                                            tries it on in the mirror if it is not

     Panels.open('wardrobe', { who: 'her', stand: true, side: true })   they stand in the room, before
                                                            the mirror there: js/themes/fitting.js

   What there is comes from js/data/outfits.js, who they are from
   js/data/characters.js, the names of the weathers from the weather menu.
   What is worn is kept by GameState.setLook, nothing is remembered here.
   The mirror moves on the clock of the stage, about 18 pictures a second and
   only while this is open.
   ======================================== */

(function () {
  const { Noise, clamp, glyph } = WOL;
  const HEART = '♥\uFE0E', TAU = Math.PI * 2;
    // A context, its name, and the word its clothes carry in outfits.js
  const WHEN = [['default', 'Siempre', 'casual'], ['hot', 'Calor', 'hot'], ['cold', 'Frío', 'cold'], ['rain', 'Lluvia', 'rain'], ['night', 'Noche', 'night']];
  // Parts of the rail: a name and the slots that hang there
  const RAIL = {
    her: [['Vestidos', ['dress']], ['Blusas', ['top']], ['Faldas y pantalones', ['bottom']], ['Abrigos', ['outer']], ['Zapatos', ['shoes']], ['Gorros y pelo', ['hat', 'hair']], ['Detalles', ['jewelry', 'ears', 'wrist', 'glasses', 'scarf', 'gloves', 'bag']]],
    him: [['Camisetas y camisas', ['top']], ['Pantalones', ['bottom']], ['Chaquetas', ['outer']], ['Zapatos', ['shoes']], ['Gorros', ['hat', 'hair']], ['Detalles', ['wrist', 'jewelry', 'ears', 'glasses', 'scarf', 'gloves', 'bag']], ['Pijama', ['dress']]],
    pets: [['Collares', ['collar']], ['Gorritos', ['hat']]]
  };
  WOL.RAIL = RAIL;          // the shop has the same parts
  // Nobody is left without: this is put on when nothing else is
  const PLAIN = { him: { top: 'him-tee-white', bottom: 'him-jeans', shoes: 'him-sneakers-leather' }, her: { top: 'her-blouse-white', bottom: 'her-jeans', shoes: 'her-sneakers' } };
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');

  let el = null, who = 'her', when = 'default', part = 0, trying = null, together = false, stand = false;
  let tiles = [], waiting = [], eye = null, small = null, glass = null, last = {};

  const Looks = () => WOL.Looks;
  const isPet = w => PETS.includes(w);
  // An animal that has not arrived has no hangers yet
  const there = w => typeof CHARACTERS !== 'undefined' && !!CHARACTERS[w] && (!isPet(w) || WOL.Pack.has(w));
  const fits = it => it.who === who || (isPet(who) ? it.who === 'pets' : it.who === 'both');
  const mine = it => !!it.free || GameState.owns(it.id);
  const tagOf = context => WHEN.find(w => w[0] === context)[2];
  // With the same look in every weather there is only one to choose
  const at = () => GameState.sameLook(who) ? 'default' : when;
  const worn = () => Object.assign({}, Looks().slots(who, at()));
  const element = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; if (tag === 'button') e.type = 'button'; return e; };

  /* ---------- Putting on, taking off ---------- */

  const same = (a, b) => { const k = Object.keys(a).filter(s => a[s]), l = Object.keys(b).filter(s => b[s]); return k.length === l.length && k.every(s => a[s] === b[s]); };
  function keep(slots) {
    if (!isPet(who)) whole(slots);
    for (const s in slots) if (!slots[s]) delete slots[s];
    GameState.setLook(who, at(), same(slots, Looks().original(who, at())) ? null : slots);
  }
  // A closed coat is enough on top. Below and on the feet there is always something
  function whole(slots, but) {
    const first = Looks().original(who, at()), was = last[who] || {}, plain = PLAIN[who];
    const some = slot => [was[slot], first[slot], plain[slot]].find(id => id && id !== but && Catalog.get(id)) || plain[slot];
    if (!slots.dress) {
      const o = slots.outer && Catalog.get(slots.outer), coat = o && o.wear.outer && !o.wear.outer.open && o.wear.outer.sleeves !== 0;
      if (!slots.bottom) slots.bottom = some('bottom');
      if (!slots.top && !coat) slots.top = some('top');
    }
    if (!slots.shoes) slots.shoes = some('shoes');
    return slots;
  }

  function put(it) {
    const slots = worn(), slot = it.slot;
    trying = null;
    if (slots[slot] === it.id) {
      delete slots[slot];
      if (!isPet(who)) { whole(slots, it.id); if (slots[slot] === it.id) return say('Eso se queda: algo hay que ponerse.'); }
      keep(slots);
      return say(it.name + ', de vuelta al riel.');
    }
    if (slot === 'dress') { last[who] = { top: slots.top, bottom: slots.bottom }; delete slots.top; delete slots.bottom; }
    if (slot === 'top' || slot === 'bottom') delete slots.dress;
    slots[slot] = it.id;
    keep(slots);
    say(it.name + ', ' + (it.slot === 'dress' || it.slot === 'top' ? '¡qué bien queda!' : 'listo.'));
  }
  // Not hers yet: it may be held in front of the mirror
  function hold(it) {
    if (trying === it) { trying = null; say(''); return refresh(); }
    trying = it; refresh();
    say('Así se vería. ' + it.name + ' vale ' + it.price + ' ' + HEART, element('button', 'pill', 'Verlo en la tiendita'));
    el.said.querySelector('button').addEventListener('click', () => Panels.open('shop', { id: it.id }));
  }
  function choose(it) { if (mine(it)) put(it); else hold(it); }
  function shown() {
    const slots = worn();
    if (!trying) return slots;
    if (trying.slot === 'dress') { delete slots.top; delete slots.bottom; }
    if (trying.slot === 'top' || trying.slot === 'bottom') delete slots.dress;
    slots[trying.slot] = trying.id;
    return isPet(who) ? slots : whole(slots);
  }

  /* ---------- "Sorpréndeme" ----------
     Many combinations are thrown together, and the one whose colours get along
     best is worn. At most one pattern, not everything loud, not the same again. */

  function tone(it) {
    const w = it.wear, p = w[it.slot] || w.top || w.scarf || w.tie || (w.head && w.head[0]) || w.collar || {}, c = p.color || p.cap || p.brim || p.beret || p.bead || '#888888';
    const n = parseInt(c.slice(1), 16), r = n >> 16 & 255, g = n >> 8 & 255, b = n & 255, hi = Math.max(r, g, b), lo = Math.min(r, g, b), d = hi - lo;
    const h = !d ? 0 : hi === r ? ((g - b) / d + 6) % 6 : hi === g ? (b - r) / d + 2 : (r - g) / d + 4;
    return { h: h * 60, loud: hi ? d / hi * (hi / 255) : 0, light: (hi + lo) / 510, print: !!(p.print || p.motif || p.chest) };
  }
  function agree(slots) {
    const list = ['dress', 'outer', 'top', 'bottom', 'shoes', 'hat', 'scarf', 'bag'].filter(s => slots[s]).map(s => tone(Catalog.get(slots[s])));
    let score = -1.6 * Math.max(0, list.filter(t => t.print).length - 1), loud = 0;
    for (let i = 0; i < list.length; i++) {
      if (list[i].loud > 0.42) loud++;
      for (let j = i + 1; j < list.length; j++) {
        const a = list[i], b = list[j], d = Math.abs(((a.h - b.h) % 360 + 540) % 360 - 180);
        if (a.loud > 0.3 && b.loud > 0.3) score += d < 24 ? 0.25 : d < 50 ? 0.1 : d < 145 ? -0.8 : 0.05;
      }
    }
    if (slots.top && slots.bottom && Math.abs(tone(Catalog.get(slots.top)).light - tone(Catalog.get(slots.bottom)).light) < 0.08) score -= 0.5;
    // Black, white and black again looks like a waiter
    const l = slot => slots[slot] ? tone(Catalog.get(slots[slot])).light : 0.5;
    if (l('outer') < 0.24 && l('bottom') < 0.24 && l('top') > 0.8) score -= 4;
    return score - Math.max(0, loud - 2) * 0.7 - (loud ? 0 : 0.4);
  }
  function surprise() {
    const context = at(), tag = tagOf(context), now = worn(), all = Catalog.all(it => it.slot && fits(it) && mine(it));
    const from = slot => { const l = all.filter(it => it.slot === slot), good = l.filter(it => it.tags.includes(tag)); return good.length ? good : isPet(who) || slot === 'shoes' || slot === 'bottom' || slot === 'top' ? l : []; };
    const any = (slot, chance) => { if (Math.random() > chance) return undefined; const l = from(slot); return l.length ? l[Math.floor(Math.random() * l.length)].id : undefined; };
    let best = null, top = -1e9;
    for (let k = 0; k < 60; k++) {
      let s = {};
      if (isPet(who)) { s = { collar: any('collar', 0.85), hat: any('hat', 0.5) }; if (!s.collar && !s.hat) continue; }
      else {
        const cold = context === 'cold', wet = context === 'rain', hot = context === 'hot';
        if (who === 'her') s.dress = any('dress', hot ? 0.5 : context === 'night' ? 0.75 : cold || wet ? 0.12 : 0.42);
        if (s.dress && s.dress.startsWith('pajamas')) continue;
        if (!s.dress) { s.top = any('top', 1); s.bottom = any('bottom', 1); }
        s.outer = any('outer', cold || wet ? 1 : hot ? 0 : 0.32);
        s.shoes = any('shoes', 1);
        const extra = [['hat', cold ? 0.55 : hot ? 0.4 : 0.15], ['scarf', cold ? 0.6 : 0.12], ['gloves', cold ? 0.4 : 0], ['hair', 0.3], ['jewelry', 0.5], ['ears', 0.35], ['wrist', 0.4], ['glasses', hot ? 0.35 : 0.06], ['bag', 0.18]];
        for (const [slot, chance] of extra) s[slot] = any(slot, chance);
        if (s.hat) delete s.hair;
        if (extra.filter(e => s[e[0]]).length > 4) continue;
        whole(s);
      }
      let score = isPet(who) ? 0 : agree(s);
      for (const slot of ['dress', 'top', 'bottom', 'outer', 'hat', 'collar']) if (s[slot] && s[slot] === now[slot]) score -= 1.4;
      score += Math.random() * 1.1;
      if (score > top) { top = score; best = s; }
    }
    if (!best) return;
    trying = null; keep(best);
    if (glass) glass.spin();
    const lines = ['¿Y así?', 'Esto combina bonito.', 'A ver qué te parece.', 'Recién salido del armario.'];
    say(lines[Math.floor(Math.random() * lines.length)]);
  }

  /* ---------- The mirror ----------
     Whoever is being dressed, alone and large. Or, through the same frame,
     together in a small picture of the weather that was chosen. */

  const COLS = 56, ROWS = 40;
  const ROOM = { body: '#5e5066', shade: '#463a52', rim: '#ffe9d8', rimSide: 1, rimPower: 0.55, show: 0.88 };
  const SCENE = {
    default: { sky: ['#8f7fc4', '#f6c3c4'], ground: ['#7fae7c', '#4f8468'], light: { body: '#6a5a7c', shade: '#4a4468', rim: '#fff0dc', rimPower: 0.6, show: 0.82 } },
    hot:     { sky: ['#4fa6e4', '#c6ecf2'], ground: ['#a8cf74', '#6fa656'], light: { body: '#76688a', shade: '#52507a', rim: '#fff4d0', rimPower: 0.7, show: 0.86 } },
    cold:    { sky: ['#1c2a58', '#7e92c8'], ground: ['#dfe8fa', '#a9bce2'], light: { body: '#56618c', shade: '#343f68', rim: '#e6f0ff', rimPower: 0.8, show: 0.68 } },
    rain:    { sky: ['#3a2c54', '#8d6a94'], ground: ['#5a4a70', '#3a3052'], light: { body: '#5e4a72', shade: '#362a4a', rim: '#ffd6d6', rimPower: 0.7, show: 0.66 } },
    night:   { sky: ['#0d1238', '#46346e'], ground: ['#2a3458', '#181d3c'], light: { body: '#4a4a7c', shade: '#2a2c54', rim: '#d6e2ff', rimPower: 0.8, show: 0.66 } }
  };
  const DROP = glyph('│'), FLAKE = [glyph('·'), glyph('•'), glyph('*')], PETAL = [glyph('•'), glyph('◗') || glyph('°'), glyph('∘')], STAR = [glyph('·'), glyph('+'), glyph('✦')];
  const rgb = h => WOL.Color.hex(h);

  // Whoever stands in the room is the mirror
  function real() { const F = WOL.Fitting, dress = () => F.dress(shown(), at()); dress(); return { cast: dress, dress, spin: F.spin, drag: F.drag, drop: F.drop, update() {} }; }
  function mirror() {
    const m = new WOL.Mini(el.canvas, { cols: COLS, rows: ROWS, seed: 1 + Math.floor(Math.random() * 9999) }), S = m.S, G = {};
    el.canvas.style.width = el.canvas.style.height = '';
    const behind = new WOL.FrameBuffer(COLS, ROWS, m.atlas);       // the landscape, repainted now and then
    let painted = -9, view = null;
    let breeze = 0, people = [], pet = null, since = 1, clock = 0;
    let angle = 0, to = 0, speed = 0, nextTurn = 2.5, nextPose = 9, held = false, rest = 0, ease = 2.2;
    S.wind.at = () => breeze;

    // Who stands there. Made anew for another person, another weather, another view
    G.cast = function () {
      const context = at(), slots = trying ? { [who]: shown() } : null, light = together ? SCENE[context].light : ROOM;
      people = []; pet = null;
      const floor = ROWS - (together ? 4 : 2.2);
      if (together) {
        people.push(WOL.placeCouple(S, { x: COLS * (isPet(who) ? 0.42 : 0.5), y: floor, scale: 46, pose: 'holding-hands', facing: 'front', context, lighting: light, wear: slots && !isPet(who) ? slots : null }));
        if (isPet(who) && WOL.placePet) pet = WOL.placePet(S, { kind: who, x: COLS * 0.82, y: floor + 1.4, scale: 46, pose: 'sitting', facing: 'front', context, lighting: light, wear: slots ? slots[who] : null, shy: true });
      } else if (isPet(who)) {
        if (!WOL.placePet) return;
        pet = WOL.placePet(S, { kind: who, x: COLS / 2, y: floor, scale: 100, pose: 'sitting', facing: 'front', context, lighting: light, wear: slots ? slots[who] : null, shy: true });
        // Large enough to see, and the little one is still the little one
        const own = CHARACTERS[who].size || 1, k = Math.min(COLS * 1.04 / pet.width, ROWS * 0.8 / pet.height) * (own < 0.85 ? 0.88 : 1);
        pet.at.scale = 100 * k;
      } else people.push(WOL.placeCouple(S, { x: COLS / 2, y: floor, scale: 62, only: who === 'him' ? 'he' : 'she', pose: 'standing', facing: 'front', context, lighting: light, wear: slots }));
      for (const c of people) c.whirl = together ? 0 : angle;
      since = 1;
    };
    // The same figure, other clothes
    G.dress = function () {
      const slots = trying ? { [who]: shown() } : null;
      if (pet) return G.cast();
      for (const c of people) c.dress(slots, at());
    };
    G.spin = () => { if (!calm.matches && !together && !pet) { to = Math.round(angle / TAU) * TAU + TAU; ease = 3.2; nextTurn = 5; } };
    G.drag = function (dx) {
      held = true; rest = 3.5;
      if (pet) { angle = to = angle + dx * 0.018; const f = ((Math.round(angle / (TAU / 4)) % 4) + 4) % 4; pet.face(['front', 'right', 'away', 'left'][f], 0.5); }
      else { angle = to = angle + dx * 0.018; speed = 0; }
    };
    G.drop = () => { held = false; };

    function live(dt) {
      clock += dt;
      breeze = 0.16 * Noise.noise2(clock * 0.33, 3) + 0.5 * Math.max(0, Noise.noise2(clock * 0.21, 40) - 0.15);
      if (rest > 0 && !held) rest -= dt;
      if (calm.matches || held || rest > 0) return;
      nextTurn -= dt; nextPose -= dt;
      if (nextTurn <= 0) {
        nextTurn = 3.5 + Math.random() * 5;
        const home = Math.round(angle / TAU) * TAU, r = Math.random();
        ease = 1.6 + Math.random() * 1.2;
        to = r < 0.45 ? home : r < 0.9 ? home + (Math.random() < 0.5 ? -1 : 1) * (0.35 + Math.random() * 0.75) : home + (Math.random() < 0.5 ? -TAU : TAU);
        if (pet) pet.face(['front', 'front', 'right', 'left', 'away'][Math.floor(Math.random() * (r > 0.8 ? 5 : 4))], 0.9);
      }
      if (nextPose <= 0) {
        nextPose = 9 + Math.random() * 10;
        if (pet) { const l = ['sitting', 'standing', 'happy', 'sitting', 'lying']; pet.pose(l[Math.floor(Math.random() * l.length)]); }
        else if (together) { const l = ['arm-around', 'holding-hands', 'leaning-together', 'laughing', 'hugging']; people[0].pose(l[Math.floor(Math.random() * l.length)], { then: [4 + Math.random() * 3, 'holding-hands'] }); }
        else { const l = ['walking', 'laughing', 'cheering', 'walking']; people[0].pose(l[Math.floor(Math.random() * l.length)], { then: [2.6 + Math.random() * 1.6, 'standing'] }); }
      }
    }

    G.update = function (dt) {
      live(dt); since += dt;
      if (since < 1 / 18) return;
      const d = Math.min(0.1, since); since = 0;
      m.step(d);
      if (!pet && !together) {
        // Turned like by hand: it starts softly and comes to rest
        speed += ((to - angle) * ease - speed) * Math.min(1, d * 5); if (!held) angle += speed * d;
        for (const c of people) if (Math.abs(c.whirl - angle) > 0.002) c.whirl = angle;
      }
      m.clear();
      if (together) {
        if (view !== at() || clock - painted > 0.45) { view = at(); painted = clock; behind.clear(); weather(behind, view, clock); }
        m.fb.blit(behind, 0, 0);
      }
      else floor(m.fb);
      for (const c of people) { c.update(d); c.draw(m.fb); }
      if (pet) { pet.update(d); pet.draw(m.fb); }
      if (together) falling(m.fb, at(), clock);
      m.show();
    };
    G.cast();
    return G;
  }

  // A quiet shadow under the feet
  function floor(fb) {
    const y = ROWS - 2.4, w = isPet(who) ? 17 : 13;
    for (let r = ROWS - 5; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      const u = (c + 0.5 - COLS / 2) / w, a = v => { const d = u * u + v * v; return d < 1 ? 0.42 * (1 - d) : 0; };
      fb.halves(r * COLS + c, 0.1, 0.03, 0.1, a((r + 0.75 - y) / 1.7), 0.1, 0.03, 0.1, a((r + 0.25 - y) / 1.7));
    }
  }

  function weather(fb, context, t) {
    const s = SCENE[context], a = rgb(s.sky[0]), b = rgb(s.sky[1]), g = rgb(s.ground[0]), k = rgb(s.ground[1]), orb = context === 'hot' ? [0.76, 0.16, 3.4, [1, 0.95, 0.72]] : context === 'night' ? [0.24, 0.17, 2.7, [0.93, 0.94, 1]] : null;
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      const i = r * COLS + c, hill = ROWS - 8 + 1.5 * Math.sin(c * 0.09 + 0.8) + 0.6 * Math.sin(c * 0.23);
      const half = y => {
        if (y > hill) { const f = clamp((y - hill) / 8, 0, 1), n = 1 + 0.09 * Noise.noise2(c * 0.3, y * 0.8); return [0, 1, 2].map(j => (g[j] + (k[j] - g[j]) * f) * n); }
        const f = Math.pow(y / hill, 1.15), n = context === 'night' || context === 'hot' ? 0 : 0.05 * Noise.noise2(c * 0.07 + t * 0.03, y * 0.2), q = [0, 1, 2].map(j => a[j] + (b[j] - a[j]) * f + n);
        if (orb) { const d = Math.hypot(c + 0.5 - orb[0] * COLS, (y - orb[1] * ROWS) * 1.86), e = Math.max(clamp(orb[2] + 0.7 - d, 0, 1), 0.5 * Math.exp(-Math.max(0, d - orb[2]) / 5)); for (let j = 0; j < 3; j++) q[j] += (orb[3][j] - q[j]) * e; }
        return q;
      };
      const u = half(r + 0.25), l = half(r + 0.75);
      fb.halves(i, l[0], l[1], l[2], 1, u[0], u[1], u[2], 1);
    }
    if (context === 'night') for (let i = 0; i < 34; i++) {
      const x = Math.floor(Noise.hash2(i, 3) * COLS), y = Math.floor(Noise.hash2(i, 9) * (ROWS - 13)), h = Noise.hash2(i, 5);
      fb.ink(y * COLS + x, STAR[h > 0.9 ? 2 : h > 0.7 ? 1 : 0], 0.95, 0.95, 1, 0.55 + 0.4 * Noise.noise2(t * (0.4 + h), i * 7), 0, 0);
    }
  }
  // What comes down in front of them
  function falling(fb, context, t) {
    const n = { rain: 46, cold: 40, default: 12 }[context] || 0;
    for (let i = 0; i < n; i++) {
      const h = Noise.hash2(i, 21), v = context === 'rain' ? 26 + 12 * h : context === 'cold' ? 2.4 + 2.6 * h : 1.8 + 1.5 * h, round = ROWS + 6, way = t * v + Noise.hash2(i, 33) * round, lap = Math.floor(way / round), y = way - lap * round - 3;
      const x = Noise.hash2(i + lap * 57, 44) * COLS + (context === 'rain' ? -y * 0.08 : 2.2 * Noise.noise2(t * 0.35 + h * 9, i * 5));
      const c = Math.floor(x), r = Math.floor(y);
      if (c < 0 || c >= COLS || r < 0 || r >= ROWS) continue;
      if (context === 'rain') fb.ink(r * COLS + c, DROP, 1, 0.78, 0.86, 0.34 + 0.3 * h, 0, 0);
      else if (context === 'cold') fb.ink(r * COLS + c, FLAKE[Math.floor(h * 2.99)], 1, 1, 1, 0.65 + 0.35 * h, 0, 0);
      else fb.ink(r * COLS + c, PETAL[i % 3], 1, 0.72 + 0.14 * h, 0.8, 0.9, 0, 0);
    }
  }

  /* ---------- The rail ---------- */

  function picture(tile) {
    const m = small || (small = new WOL.Mini(document.createElement('canvas'), { cols: 24, rows: 15 }));
    WOL.wearThumb(m, tile.it.id, 0, who);             // on whoever is being dressed
    const c = tile.canvas;
    c.width = m.canvas.width; c.height = m.canvas.height;
    c.getContext('2d').drawImage(m.canvas, 0, 0);
    tile.done = true; c.classList.add('there');
  }
  const drop = q => { if (q.done) { q.canvas.width = q.canvas.height = 0; q.done = false; q.canvas.classList.remove('there'); } };
  function look(list) {
    for (const e of list) {
      const q = tiles.find(q => q.el === e.target);
      if (!q) continue;
      q.near = e.isIntersecting;
      if (q.near) { if (!q.done && !waiting.includes(q)) waiting.push(q); } else drop(q);
    }
  }
  const parts = () => RAIL[isPet(who) ? 'pets' : who];

  function rail() {
    eye.disconnect(); waiting = []; tiles.forEach(drop);
    const slots = parts()[part][1], tag = tagOf(at());
    const rank = it => (mine(it) ? 0 : 4) + (it.tags.includes(tag) ? 0 : 2);
    const list = Catalog.all(it => it.slot && slots.includes(it.slot) && fits(it) && (mine(it) || Number.isFinite(it.price) && !it.gift));
    list.sort((a, b) => rank(a) - rank(b) || slots.indexOf(a.slot) - slots.indexOf(b.slot));
    tiles = list.map(it => {
      const b = element('button', 'hanging'), spot = element('span', 'hanging-spot'), canvas = document.createElement('canvas'), name = element('span', 'hanging-name', it.name), tag = element('span', 'hanging-tag');
      canvas.width = canvas.height = 0; canvas.setAttribute('aria-hidden', 'true');
      spot.append(canvas); b.append(spot, name, tag);
      return { it, el: b, canvas, tag, done: false };
    });
    el.rail.replaceChildren(...tiles.map(q => q.el));
    el.rail.scrollTop = 0;
    marks();
    tiles.forEach(q => eye.observe(q.el));
  }
  function marks() {
    const slots = worn(), stop = tiles.find(q => q.el.tabIndex === 0 && q.el === document.activeElement) || tiles.find(q => slots[q.it.slot] === q.it.id) || tiles[0];
    for (const q of tiles) {
      const on = slots[q.it.slot] === q.it.id, own = mine(q.it), tag = on ? 'puesto' : own ? '' : q.it.price + ' ' + HEART;
      q.el.setAttribute('aria-pressed', on || q.it === trying); q.el.classList.toggle('later', !own); q.el.classList.toggle('worn', on);
      q.tag.textContent = tag; q.el.tabIndex = q === stop ? 0 : -1;
      q.el.setAttribute('aria-label', q.it.name + (on ? ', puesto' : own ? '' : ', en la tiendita por ' + q.it.price + ' corazones'));
    }
  }

  /* ---------- Everything else on the pane ---------- */

  function say(text, more) { el.said.replaceChildren(...[text ? element('span', '', text) : null, more].filter(Boolean)); }

  function where(context) {
    const names = Looks().contexts(context).map(id => {
      if (id === 'cabin') return 'la cabaña';
      const b = document.querySelector('[data-weather="' + id + '"]'), split = typeof THEME_CONTEXT[id] === 'function';
      return b ? b.textContent.trim() + (split ? context === 'night' ? ' de noche' : ' de día' : '') : null;
    }).filter(Boolean);
    return names.length > 1 ? names.slice(0, -1).join(', ') + ' y ' + names[names.length - 1] : names[0] || '';
  }

  function refresh() {
    if (!el || Panels.current !== 'wardrobe') return;
    const one = GameState.sameLook(who), context = at();
    for (const b of el.who.children) { const on = b.dataset.who === who; b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; }
    for (const b of el.when.children) { const on = b.dataset.when === context; b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; b.disabled = one && !on; }
    for (const b of el.parts.children) { const on = +b.dataset.part === part; b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; }
    el.same.setAttribute('aria-checked', one);
    const places = where(context);
    el.where.textContent = one ? 'Lo mismo, haga el clima que haga.' : places ? 'Se ve en ' + places + '.' : '';
    el.back.disabled = !GameState.look(who, context) && !trying;
    el.view.setAttribute('aria-pressed', together);
    el.view.textContent = isPet(who) ? 'Verlos juntos' : 'Ver a los dos';
    marks();
    if (glass) glass.dress();
  }

  function pickWho(w) {
    if (w === who && el.parts.children.length) return;
    who = w; part = 0; trying = null;
    el.parts.replaceChildren(...parts().map(([name], i) => { const b = element('button', 'chip', name); b.dataset.part = i; b.setAttribute('role', 'tab'); return b; }));
    say(''); rail(); refresh();
    if (glass) glass.cast();
  }
  function pickWhen(w) { if (when === w) return; when = w; trying = null; say(''); rail(); refresh(); if (glass) glass.cast(); }
  function pickPart(i) { if (part === i) return; part = i; if (trying) { trying = null; say(''); } rail(); refresh(); }

  function arrows(e, list, now, across) {
    const i = list.indexOf(now), step = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: across, ArrowUp: -across, Home: -999, End: 999 }[e.key];
    if (i < 0 || !step) return null;
    e.preventDefault();
    const j = Math.abs(step) === across && across > 1 && (i + step < 0 || i + step >= list.length) ? i : clamp(i + step, 0, list.length - 1);
    return list[j];
  }

  // Everybody who is here, and a paw for each who is still to come
  function people() {
    el.who.replaceChildren(...['her', 'him', ...WOL.Pack.order].map(w => {
      const on = there(w), b = element('button', 'chip', on ? CHARACTERS[w].name : PACK_WORDS.hidden); b.setAttribute('role', 'tab'); b.dataset.who = w;
      if (!on) { b.disabled = true; b.classList.add('absent'); b.title = PACK_WORDS.absent; b.setAttribute('aria-label', PACK_WORDS.absent); }
      return b;
    }));
  }

  function build(body) {
    body.innerHTML =
      '<div class="mirror"><canvas role="img" tabindex="0"></canvas></div>' +
      '<div class="tabs who" role="tablist" aria-label="A quién vestir"></div>' +
      '<div class="when"><div class="tabs" role="tablist" aria-label="Para qué clima"></div><p class="hint where"></p><button class="switch" type="button" role="switch"><i aria-hidden="true"></i>El mismo en todos los climas</button></div>' +
      '<div class="tabs parts" role="tablist" aria-label="Qué parte del armario"></div>' +
      '<div class="rail" role="group" aria-label="Ropa"></div>' +
      '<div class="acts"><p class="hint said" role="status"></p><div class="acts-row"><button class="pill main surprise" type="button">Sorpréndeme</button><button class="pill view" type="button"></button><button class="pill back" type="button">Volver al original</button></div></div>';
    const $ = s => body.querySelector(s);
    el = { page: body, canvas: $('canvas'), who: $('.who'), when: $('.when .tabs'), where: $('.where'), same: $('.switch'), parts: $('.parts'), rail: $('.rail'), said: $('.said'), view: $('.view'), back: $('.back') };
    el.canvas.setAttribute('aria-label', 'Espejo. Con las flechas se da la vuelta');
    people();
    for (const [id, name] of WHEN) { const b = element('button', 'chip', name); b.dataset.when = id; b.setAttribute('role', 'tab'); el.when.append(b); }

    eye = new IntersectionObserver(look, { root: el.rail, rootMargin: '160px 0px' });
    const tabs = (box, go) => {
      const pick = b => { go(b); b.scrollIntoView({ block: 'nearest', inline: 'nearest' }); };
      box.addEventListener('click', e => { const b = e.target.closest('.chip'); if (b) pick(b); });
      box.addEventListener('keydown', e => { const b = arrows(e, Array.from(box.children).filter(b => !b.disabled), document.activeElement, 1); if (b) { const i = Array.from(box.children).indexOf(b); pick(b); box.children[i].focus({ preventScroll: true }); } });
    };
    tabs(el.who, b => pickWho(b.dataset.who)); tabs(el.when, b => pickWhen(b.dataset.when)); tabs(el.parts, b => pickPart(+b.dataset.part));
    el.same.addEventListener('click', () => { trying = null; say(''); GameState.setSameLook(who, !GameState.sameLook(who)); rail(); if (glass) glass.cast(); });
    el.rail.addEventListener('click', e => { const q = tiles.find(q => q.el === e.target.closest('.hanging')); if (q) { for (const o of tiles) o.el.tabIndex = o === q ? 0 : -1; choose(q.it); } });
    el.rail.addEventListener('keydown', e => {
      const first = tiles.length && tiles[0].el.offsetTop, b = arrows(e, tiles.map(q => q.el), document.activeElement, Math.max(1, tiles.filter(q => q.el.offsetTop === first).length));
      if (b) { for (const q of tiles) q.el.tabIndex = q.el === b ? 0 : -1; b.focus({ preventScroll: true }); b.scrollIntoView({ block: 'nearest' }); }
    });
    $('.surprise').addEventListener('click', surprise);
    el.view.addEventListener('click', () => { together = !together; refresh(); if (glass) glass.cast(); });
    el.back.addEventListener('click', () => { trying = null; GameState.setLook(who, at(), null); refresh(); say('Como al principio.'); });

    // The mirror follows the hand
    let x = null, moved = 0;
    el.canvas.addEventListener('pointerdown', e => { if (together) return; x = e.clientX; moved = 0; el.canvas.setPointerCapture(e.pointerId); });
    el.canvas.addEventListener('pointermove', e => { if (x === null || !glass) return; moved += Math.abs(e.clientX - x); glass.drag(e.clientX - x); x = e.clientX; });
    const up = () => { x = null; if (glass) glass.drop(); };
    el.canvas.addEventListener('pointerup', () => { if (stand && x !== null && moved < 5) WOL.Fitting.touch(); up(); }); el.canvas.addEventListener('pointercancel', up);
    el.canvas.addEventListener('keydown', e => { const d = { ArrowLeft: -24, ArrowRight: 24 }[e.key]; if (!d || !glass || together) return; e.preventDefault(); glass.drag(d); glass.drop(); });

    GameState.on('looks', refresh);
    GameState.on('owned', () => { if (Panels.current === 'wardrobe') { rail(); refresh(); } });
  }

  Panels.define('wardrobe', {
    title: 'Armario',
    build,
    open(body, o) {
      o = o || {}; people(); if (!there(who)) who = 'her';
      const it = o.id && Catalog.get(o.id), S = Weather.scene && Weather.scene.S;
      const w = there(o.who) ? o.who : it && it.who && there(it.who) ? it.who : who;
      // It begins with what is worn in the weather outside, so she sees it change
      const now = S && Looks().context(Weather.current, S.hour ? S.hour() : 12);
      if (WHEN.some(k => k[0] === now)) when = now;
      trying = null; who = null; pickWho(w);
      if (it && it.slot && fits(it)) {
        const i = parts().findIndex(p => p[1].includes(it.slot));
        if (i >= 0) { part = i; rail(); }
        if (!mine(it)) hold(it); else if (worn()[it.slot] !== it.id) put(it);
        const q = tiles.find(q => q.it === it); if (q) q.el.scrollIntoView({ block: 'nearest' });
      } else say('Toca algo para ponérselo.');
      stand = !!o.stand && !!(WOL.Fitting && WOL.Fitting.run); el.page.classList.toggle('standing', stand); if (stand) { together = false; when = 'default'; rail(); Panels.name('Probador'); }
      el.canvas.setAttribute('aria-label', stand ? CHARACTERS[who].name + ' frente al espejo. Con las flechas se da la vuelta' : 'Espejo. Con las flechas se da la vuelta');
      glass = stand ? real() : mirror(); refresh();
    },
    // Beside it they stand: a touch there is for them
    outside() { if (!stand) return false; WOL.Fitting.touch(); return true; },
    close() {
      if (stand) { stand = false; WOL.Fitting.done(); }
      eye.disconnect(); waiting = []; tiles.forEach(drop); tiles = []; el.rail.replaceChildren();
      glass = null; trying = null; el.canvas.width = el.canvas.height = 0;
    },
    update(dt) {
      for (const end = performance.now() + 3; waiting.length && performance.now() < end;) { const q = waiting.shift(); if (q.near && !q.done) picture(q); }
      if (glass) glass.update(dt);
    }
  });

  Dock.add({ id: 'wardrobe', order: 3, label: 'Armario', icon: '<path d="M12 9.2V8c0-.7.4-1.1 1-1.5.7-.4 1.1-1 1.1-1.7a2.1 2.1 0 0 0-4.2 0"/><path d="m12 9.2 8.6 6.3c.9.7.5 2-.6 2H4c-1.1 0-1.5-1.3-.6-2z"/>', click: () => Panels.open('wardrobe') });
})();
