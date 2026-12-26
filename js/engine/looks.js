/* ========================================
   ENGINE / LOOKS
   Turns "who, where" into something the rig can paint: the features from
   js/data/characters.js plus the clothes from js/data/outfits.js.

     WOL.Looks.context(themeId, hour)      -> 'cold', 'rain', ...
     WOL.Looks.slots(who, context)         -> { slot: itemId } what is worn there
     WOL.Looks.wear(who, context)          -> ready for the rig (shared, do not change it)
     WOL.Looks.compile(who, slots)         -> the same for any combination, for a preview
     WOL.Looks.body(who)                   -> features of the person
     WOL.Looks.version                     goes up whenever something changed
     WOL.Looks.contexts(context)           -> the weathers that use it, by id
     WOL.wearThumb(mini, id, t)            clears a WOL.Mini, draws one wearable in it and shows it.
                                           Good from about 14 x 10 cells. With t it turns a little
   For the pets wear() and compile() give { collar: { color, bell, bow, tag } | null,
   scarf: { color, stripe } | null, head: [ parts ] } with colours as [r, g, b], and there is no body.

   The rig asks for `version` in every frame and dresses again when it has
   changed, so new clothes appear at once in every scene.
   ======================================== */

(function (root) {
  const WOL = root.WOL;
  const hex = c => { const n = parseInt(String(c).slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };
  const col = c => c ? hex(c) : null;
  const people = () => typeof CHARACTERS === 'undefined' ? {} : CHARACTERS;
  const find = id => typeof Catalog !== 'undefined' ? Catalog.get(id) : typeof WEARABLES !== 'undefined' ? WEARABLES.find(w => w.id === id) : null;
  const state = () => typeof GameState === 'undefined' ? null : GameState;
  const original = (who, context) => { const o = typeof ORIGINAL_OUTFITS === 'undefined' ? {} : ORIGINAL_OUTFITS, w = o[who] || {}; return w[context] || w.default || {}; };

  const L = { version: 1 };
  let kept = {}, bodies = {};

  L.refresh = function () { kept = {}; bodies = {}; L.version++; };

  L.context = function (theme, hour) {
    const c = typeof THEME_CONTEXT === 'undefined' ? null : THEME_CONTEXT[theme];
    return typeof c === 'function' ? c(hour === undefined ? 12 : hour) : c || null;
  };

  // Which weathers dress for it. Clear Sky is in two of them, one by day and one at night
  L.contexts = function (context) {
    const map = typeof THEME_CONTEXT === 'undefined' ? {} : THEME_CONTEXT;
    return Object.keys(map).filter(id => typeof map[id] === 'function' ? [0, 4, 8, 12, 16, 20].some(h => map[id](h) === context) : map[id] === context);
  };

  L.slots = function (who, context) {
    const G = state(), at = G && G.sameLook(who) ? 'default' : context;
    const own = G && G.look(who, at);
    return own || Object.assign({}, original(who, at));
  };
  L.original = (who, context) => Object.assign({}, original(who, context));

  L.body = function (who) {
    if (bodies[who]) return bodies[who];
    const p = people()[who] || {}, h = p.hair || {};
    return bodies[who] = {
      skin: hex(p.skin || '#ffc29e'), height: p.height || (who === 'her' ? 0.9 : 1), build: p.build || 1, head: p.head || 1, eyes: hex(p.eyes || '#1a0d0f'),
      hair: hex(h.color || (who === 'her' ? '#753829' : '#331f1f')), style: h.style || (who === 'her' ? 'long' : 'short'), length: h.length === undefined ? 1 : h.length, wave: h.wave || 0, fringe: !!h.fringe, roots: col(h.roots), lips: col(p.lips), mole: p.mole || null,
      // Long wavy hair without a fringe is parted in the middle and shows the forehead
      parted: !h.fringe && h.style === 'long' && !!(h.roots || h.wave),
      beard: p.beard ? { color: hex(p.beard.color || h.color || '#331f1f'), full: p.beard.full === undefined ? 0.6 : p.beard.full } : null,
      moustache: col(p.moustache), glasses: p.glasses || null, freckles: !!p.freckles, blush: p.blush || 0
    };
  };

  const HEAD = ['cap', 'brim', 'peak', 'band', 'bead', 'lens', 'frame', 'chain', 'pom', 'beret', 'arc', 'crown', 'gem', 'cone', 'stripe'];
  const parts = list => list.map(p => { const o = Object.assign({}, p); for (const k of HEAD) if (o[k]) o[k] = hex(o[k]); if (o.flowers) o.flowers = o.flowers.map(hex); if (o.wreath) o.wreath = o.wreath.map(hex); return o; });
  const pet = who => who === 'cat' || who === 'dog' || who === 'pup';
  function compilePet(slots) {
    const W = { collar: null, scarf: null, head: [], body: null };
    for (const slot in slots) {
      const it = slots[slot] && find(slots[slot]), w = it && it.wear;
      if (!w) continue;
      if (w.collar) W.collar = { color: hex(w.collar.color), bell: col(w.collar.bell), bow: col(w.collar.bow), tag: col(w.collar.tag) };
      if (w.scarf) W.scarf = { color: hex(w.scarf.color), stripe: col(w.scarf.stripe) };
      if (w.head) W.head.push(...parts(w.head));
    }
    return W;
  }

  const print = p => p ? { kind: p.kind, color: hex(p.color), size: p.size || 1, r: p.r || 0.26 } : null;

  /* The rig wants one flat description, whatever combination is worn:
       top, sleeves, hem, flare   what covers the upper body and how far it falls
       skirt                      colour below the waist, when it is another one
       under                      a longer skirt that shows below a coat
       leg, legTo, shoe, high     trousers or tights, bare below legTo; boots
       coat                       thick cloth: wider, and closed at the neck
     and the details, each under the name it has in js/data/outfits.js */
  L.compile = function (who, slots) {
    if (pet(who)) return compilePet(slots || {});
    const body = L.body(who), she = who === 'her', W = { top: null, sleeves: 0, hem: 0.12, flare: 0.004, leg: null, legTo: 1, shoe: null, high: 0, head: [], body };
    const wear = {}, on = [];
    for (const slot in slots) { const it = slots[slot] && find(slots[slot]); if (it && it.wear) for (const k in it.wear) if (k === 'head') on.push([slot, it.wear.head]); else wear[k] = it.wear[k]; }
    const { dress, top, bottom, outer, shoes, gloves, scarf } = wear;
    // Never undressed: something plain stands in for what is missing
    const upper = dress || top || (outer ? null : { color: '#f4ece6', sleeves: 1 });
    const skirtOf = dress ? { color: dress.skirt || dress.color, hem: dress.hem, flare: dress.flare, trim: dress.trim, print: dress.print } : bottom && bottom.cut === 'skirt' ? { color: bottom.color, hem: bottom.hem || 0.9, flare: bottom.flare || 0.045, trim: bottom.trim, print: bottom.print } : null;
    const legs = bottom && bottom.cut !== 'skirt' ? bottom : null;
    const main = outer || upper;
    W.top = hex(main.color); W.print = print(main.print); W.trim = col(main.trim); W.belt = col(main.belt || (outer ? null : dress && dress.belt || top && top.belt || !dress && bottom && bottom.belt));
    W.sleeves = main.sleeves === undefined ? outer ? 2 : 0 : main.sleeves;
    if (outer) {
      W.coat = outer.thin ? 0 : 1; W.hem = outer.hem === undefined ? 0.5 : outer.hem; W.flare = outer.flare === undefined ? 0.012 : outer.flare;
      if (skirtOf && (skirtOf.hem || 0.9) > W.hem + 0.04) W.under = { color: hex(skirtOf.color), hem: skirtOf.hem || 0.9, flare: Math.max(skirtOf.flare || 0.02, W.flare), trim: col(skirtOf.trim), print: print(skirtOf.print) };
      if (outer.open) W.inner = hex(upper ? upper.color : '#f4ece6');
    } else if (skirtOf) {
      W.hem = skirtOf.hem === undefined ? 0.9 : skirtOf.hem; W.flare = skirtOf.flare === undefined ? 0.04 : skirtOf.flare; W.trim = col(skirtOf.trim);
      if (!dress || dress.skirt) { W.skirt = hex(skirtOf.color); W.skirtPrint = print(skirtOf.print); if (dress) W.skirtPrint = W.print; }
      else W.skirtPrint = W.print;
    } else { if (upper.hem) W.hem = upper.hem; if (upper.flare) W.flare = upper.flare; W.skirtPrint = W.print; }
    // Bare legs keep the tone they always had: a little pinker than the face
    if (legs) { W.leg = hex(legs.color); W.legTo = legs.to === undefined ? legs.cut === 'shorts' ? 0.42 : 1 : legs.to; W.legPrint = print(legs.print); }
    else if (skirtOf || she) W.leg = [body.skin[0], body.skin[1] * 0.974, body.skin[2]];
    else W.leg = hex('#384575');
    W.shoe = hex(shoes ? shoes.color : '#4d332e'); W.high = shoes && shoes.high || 0; W.sole = col(shoes && shoes.sole);
    W.gloves = col(gloves && gloves.color);
    W.scarf = col(scarf && scarf.color); W.stripe = col(scarf && scarf.stripe);
    // Under something without sleeves one sees the sleeves of what is below
    if (outer && !outer.sleeves && outer.sleeves !== undefined && upper) { W.sleeves = upper.sleeves || 0; W.sleeve = hex(upper.color); W.sleevePrint = print(upper.print); }
    // Details of what is on the outside
    W.neck = !!main.neck; W.low = outer && !outer.open ? 0 : !outer && upper.low || 0; W.puff = !!main.puff; W.bare = main.straps ? 'straps' : main.strapless ? 'strapless' : null; W.lace = col(main.lace); W.collar = col(main.collar); W.ruffles = !outer && dress ? dress.ruffles || 0 : 0;
    W.motif = main.motif ? { kind: main.motif.kind, color: hex(main.motif.color), back: col(main.motif.back) } : null;
    W.crop = !outer && !dress && top && top.crop && !W.bib ? skirtOf ? hex(skirtOf.color) : W.leg : null;
    W.zip = col(main.zip); W.arms = print(main.arms); W.henley = col(main.henley); W.edge = col(main.edge);
    W.cord = col(bottom && !dress && !outer && bottom.cord); W.watch = col(wear.wrist && wear.wrist.face);
    W.beltAt = main.belt || outer || dress ? 0.78 : 0.2; W.buckle = col(bottom && !dress && !outer && bottom.buckle);
    W.wide = legs && legs.wide || 0; W.pocket = col(legs && legs.pocket); W.wrist = col(wear.wrist && wear.wrist.color);
    W.knit = !!main.knit; W.gloss = main.gloss || 0;
    W.front = col(main.front); W.chest = col(main.chest);
    W.mark = main.mark ? { shape: main.mark.shape, color: hex(main.mark.color), r: main.mark.r || 0.022, side: main.mark.side || 0 } : null;
    W.pleats = !outer && dress ? dress.pleats || 0 : 0;
    if (bottom && bottom.pleats && !dress) W.pleats = outer ? 0 : bottom.pleats;
    if (W.under) W.under.pleats = dress ? dress.pleats || 0 : bottom && bottom.pleats || 0;
    W.bib = legs && legs.bib && (!outer || outer.open) && !dress ? hex(legs.color) : null;
    if (W.bib && outer) { W.inner = W.bib; W.bib = null; }
    if (W.bib) { W.skirt = W.bib; W.skirtPrint = null; }
    W.tie = wear.tie && (!outer || outer.open) ? { color: hex(wear.tie.color) } : null;
    W.long = !!(scarf && scarf.long);
    W.sock = col(shoes && shoes.sock); W.cuff = col(shoes && shoes.cuff); W.sandal = !!(shoes && shoes.open); W.heel = !!(shoes && shoes.heel);
    W.bag = wear.bag ? { kind: wear.bag.kind || 'side', color: hex(wear.bag.color), flap: col(wear.bag.flap), size: wear.bag.size || 1 } : null;
    // A hood gives way to a hat, and hides what is in the hair
    const hat = on.some(p => p[0] === 'hat'), hood = main.hood || null;
    W.hat = hat; W.hood = hood ? hat ? 'down' : hood : null; W.fur = col(main.fur);
    for (const [slot, list] of on) {
      if (slot === 'hair' && W.hood === 'up') continue;
      W.head.push(...parts(list.filter(p => !(hat && slot === 'hair' && (p.wreath || p.crown)))));
    }
    if (body.glasses && !W.head.some(p => p.frame)) W.head.push({ frame: hex(body.glasses), lens: null });
    return W;
  };

  L.wear = function (who, context) {
    const k = who + '/' + context;
    return kept[k] || (kept[k] = L.compile(who, L.slots(who, context)));
  };

  /* ---------- One thing alone, for the shop and the wardrobe ----------
     Worn by a plain figure, and only the part of it that matters: from y0 to
     y1 and w to each side, in shares of his height. */

  const VIEW = {
    dress: [0.0, 0.84, 0.2], top: [0.44, 0.86, 0.19], outer: [0.3, 0.88, 0.19], bottom: [0.02, 0.56, 0.17], shoes: [-0.02, 0.2, 0.13, 'right'], gloves: [0.4, 0.66, 0.2],
    hat: [0.8, 1.07, 0.15], hair: [0.8, 1.05, 0.13], glasses: [0.8, 1.02, 0.11], scarf: [0.62, 0.97, 0.15], jewelry: [0.7, 0.92, 0.09], ears: [0.8, 1.02, 0.11], wrist: [0.4, 0.55, 0.075, 'front', 0.118], bag: [0.36, 0.86, 0.19]
  };
  const HEADS = { hat: 1, hair: 1, glasses: 1, scarf: 1, jewelry: 1, ears: 1 }, FORM = hex('#a48ba0'), CLOTH = hex('#8b7089'), LEGS = hex('#6d5672');
  const SHOPLIGHT = { body: '#5e5066', shade: '#4a3e54', rim: '#ffeedd', rimSide: 1, rimPower: 0.4, show: 0.92 };

  WOL.wearThumb = function (mini, id, t) {
    const it = find(id);
    mini.clear();
    if (!it || !it.wear) return mini.show();
    if (it.who === 'pets' || pet(it.who)) return petThumb(mini, it);
    const who = it.who === 'him' ? 'him' : 'her', k = who === 'her' ? 1 : 0, slot = it.slot, head = !!HEADS[slot], S = mini.S, tall = L.body(who).height;
    const back = it.wear.bag && it.wear.bag.kind === 'back', V = VIEW[slot] || VIEW.dress, face = back ? 'away' : V[3] || 'front';
    let y0 = V[0] * tall, y1 = V[1] * tall;
    if (slot === 'dress' && it.wear.dress && it.wear.dress.hem < 1.2) y0 = 0.24 * tall;
    if (slot === 'outer' && (it.wear.outer.hem || 0) > 0.7) y0 = 0.22 * tall;
    if (slot === 'shoes' && it.wear.shoes.high > 0.5) y1 = 0.27 * tall;
    const hooded = !!it.wear.outer && it.wear.outer.hood === 'up';
    if (hooded) y1 = 1.04 * tall;
    const scale = Math.min(mini.cols / (V[2] * 2), S.H / (y1 - y0)), key = who + (head || hooded ? 'head' : '') + face, all = mini.wearers || (mini.wearers = {});
    const x = mini.cols / 2 - (V[4] || 0) * tall * scale, y = mini.rows / 2 + (y0 + y1) / 2 * scale / S.aspect;
    const c = all[key] || (all[key] = WOL.placeCouple(S, { x, y, scale, facing: face, pose: 'standing', only: k ? 'she' : 'he', form: !head && !hooded, context: 'default', lighting: SHOPLIGHT, wear: { [who]: {} } }));
    const W = L.compile(who, { [slot]: id });
    // Everything that is not for sale stays quiet
    if (slot !== 'top' && slot !== 'outer' && slot !== 'dress') { W.top = CLOTH; W.sleeves = 1; if (!W.bib && slot !== 'bottom') W.skirt = null; }
    else if (W.inner) W.inner = CLOTH;
    if (!it.wear.dress && !it.wear.bottom) { W.leg = LEGS; W.legTo = 1; if (slot !== 'top' && slot !== 'outer') { W.skirt = null; W.hem = 0.12; } }
    else if (W.leg && (it.wear.dress || it.wear.bottom.cut === 'skirt')) W.leg = FORM;
    if (slot !== 'shoes') { W.shoe = LEGS; W.sole = null; }
    if (!head && !hooded) W.body = Object.assign({}, W.body, { skin: FORM });
    c.at.x = c.lastX = x; c.at.y = y; c.at.scale = scale; c.wear[k] = W; c.dressed = L.version; c.nextLook = 1e9; c.context = 'default';
    c.whirl = t === undefined ? (face === 'front' && slot !== 'top' ? 0.22 : 0) : Math.sin(t * 0.9) * 0.75;
    c.update(0); c.repaint(); c.draw(mini.fb);
    return mini.show();
  };

  // What a pet wears on its head is shown on one. A collar lies there on its own, drawn larger than it is
  function petThumb(mini, it) {
    const S = mini.S, w = it.wear;
    if (w.head && WOL.placePet) {
      const kind = pet(it.who) ? it.who : 'cat', key = 'pet-' + kind, all = mini.wearers || (mini.wearers = {}), scale = Math.min(mini.cols * 6.6, S.H * 6.2);
      const c = all[key] || (all[key] = WOL.placePet(S, { kind, x: 0, y: 0, scale, pose: 'sitting', facing: 'front', lighting: SHOPLIGHT, context: 'default', wear: {}, shy: true }));
      c.at.x = 0; c.at.y = 0; c.at.scale = scale; c.dress({ hat: it.id }); c.update(0);
      const h = c.anchor('head'), hx = h.x, hy = h.y;
      c.at.x = mini.cols / 2 - hx; c.at.y = mini.rows * 0.62 - hy; c.update(0); c.dirty = true;
      c.draw(mini.fb);
      return mini.show();
    }
    const p = mini.itemPainter || (mini.itemPainter = S.painter(mini.cols, mini.rows)), W = mini.cols, H = S.H;
    const fb = p.paint(c => {
      const u = Math.min(W / 13, H / 13), q = w.scarf || w.collar;
      if (!q) return;
      c.save(); c.translate(W / 2, H / 2); c.scale(u, u); c.lineCap = c.lineJoin = 'round';
      const dark = (h, k) => 'rgb(' + hex(h).map(v => Math.round(Math.min(1, v * k) * 255)).join(' ') + ')', oval = (x, y, a, b, f) => { c.fillStyle = f; c.beginPath(); c.ellipse(x, y, a, b, 0, 0, 7); c.fill(); };
      const y = w.scarf ? -2.6 : -1, ring = (a0, a1, f) => { c.strokeStyle = f; c.lineWidth = w.scarf ? 2.3 : 1.5; c.beginPath(); c.ellipse(0, y, 4.9, 2.3, 0, a0, a1); c.stroke(); };
      ring(Math.PI, Math.PI * 2, dark(q.color, 0.62)); ring(0, Math.PI, q.color);
      if (w.scarf) { c.fillStyle = dark(q.color, 1.1); c.beginPath(); c.moveTo(-4.4, y + 1.2); c.quadraticCurveTo(0, y + 3.6, 4.4, y + 1.2); c.lineTo(0.3, y + 8.6); c.fill(); if (q.stripe) { oval(-1.4, y + 4.2, 0.55, 0.55, q.stripe); oval(1.4, y + 4, 0.55, 0.55, q.stripe); oval(0.1, y + 6.1, 0.5, 0.5, q.stripe); } }
      if (q.bell || q.tag) { const f = q.bell || q.tag; oval(0, y + 3.7, 1.7, 1.7, dark(f, 0.7)); oval(-0.2, y + 3.4, 1.45, 1.4, f); if (q.bell) oval(0, y + 4.2, 0.4, 0.4, '#4a2a1c'); }
      if (q.bow) { for (const s of [-1, 1]) { c.fillStyle = s < 0 ? q.bow : dark(q.bow, 0.82); c.beginPath(); c.moveTo(0, y + 2.4); c.lineTo(s * 4.2, y + 0.4); c.lineTo(s * 4.2, y + 5); c.fill(); } oval(0, y + 2.6, 1, 1.1, dark(q.bow, 0.66)); }
      c.restore();
    }, { fill: 0.9, ink: 1.2 });
    mini.fb.blit(fb, 0, 0);
    return mini.show();
  }

  const G = state();
  if (G) { G.on('looks', L.refresh); }
  WOL.Looks = L;
})(window);
