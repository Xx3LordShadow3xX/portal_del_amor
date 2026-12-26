/* ========================================
   UI / CABIN
   The way into the cabin of "Nieve de Amor", the way out, and decorating.
   The room itself is a theme: js/themes/cabin.js.

     Cabin.enter()     from anywhere. From the snow the picture walks up to the
                       door first; a click skips that
     Cabin.leave()     back to the weather she came from
     Cabin.inside      true while she is in there
     Cabin.decorate(true | false)

   Decorating works with the mouse, with a finger and with the keyboard:
     drag a thing; or click one in the box and click where it goes; or choose
     it with Enter and use the arrows (Shift: farther), R turns it, Delete
     puts it into the box, Escape is done.
   Every change is saved at once with GameState.place(). Nothing in here runs
   while she is somewhere else.
   ======================================== */

const Cabin = (function () {
  const { FrameBuffer, clamp, lerp, smooth, damp } = WOL;
  const C = { inside: false, decorating: false };
  const still = window.matchMedia('(prefers-reduced-motion: reduce)');

  const room = () => C.inside && Weather.scene && Weather.scene.S.cabin || null;
  const cell = (x, y) => Weather.renderer.toCells(x, y);

  /* ---------- In and out ----------
     A short film: the finished picture is taken as it is and drawn larger, so
     its characters come closer. It lies under the dissolve, which then burns
     it away like any other weather. */

  const WALK = 3.2, OUT = 0.8, BACK = 2.5;
  let film = null, back = 'love-snow', held = false, copy = null;

  C.enter = function () {
    if (film || C.inside || !WOL.themes.cabin || !Weather.scene) return;
    back = Weather.current;
    hold({});
    if (Weather.current !== 'love-snow' || still.matches) { Weather.start('cabin'); return; }
    film = { kind: 'in', t: 0, long: WALK, creak: false };
  };
  C.leave = function () {
    if (!C.inside || film) return;
    if (C.decorating) C.decorate(false);
    hold({});                                    // the keys go out before they change places
    film = { kind: 'out', t: 0, long: OUT };
    const S = Weather.scene.S; S.sound('door', { x: 0.2 });
  };

  function hold(keep) { held = true; Shell.takeOver('cabin', keep); }
  function letGo() { if (held) { held = false; Shell.giveBack('cabin'); } }

  function arrive() {
    const again = C.inside;
    C.inside = true;
    if (!held) hold({ dock: true, sound: true }); else if (!again && Shell.holder() === 'cabin') hold({ dock: true, sound: true });
    if (!again) { document.body.classList.add('in-cabin'); listen(true); GameState.reward('cabin'); }
    // The window changed its size: the room was built again
    if (C.decorating) { carry = press = null; const R = room(); R.still(true); R.pick(chosen); say(); }
  }
  function gone() {
    if (!C.inside) return;
    if (C.decorating) C.decorate(false);
    C.inside = false; carry = press = null;
    document.body.classList.remove('in-cabin');
    listen(false);
  }

  function steps(dt) {
    const q = film;
    if (!q) return;
    q.t += dt;
    const S = Weather.scene.S;
    if (q.kind === 'in') {
      if (Weather.current !== 'love-snow') { film = null; return; }
      const u = q.t / q.long;
      if (S.hearth) S.hearth.flare = Math.max(S.hearth.flare, 0.5 * u);
      if (u > 0.46 && S.pair) S.pair.gate = 1;                              // the same door the two of them use in a blizzard
      if (u > 0.44 && !q.creak) { q.creak = true; S.sound('oar', { x: 0.5, power: 0.4 }); }
      if (u >= 1) { film = null; Weather.start('cabin'); }
    } else if (q.kind === 'out') {
      if (!C.inside) { film = null; return; }
      // The letter has to be on its way back before the snow looks for its place
      if (q.t > q.long - 0.3) letGo();
      if (q.t >= q.long) {
        film = back === 'love-snow' && !still.matches ? { kind: 'back', t: 0, long: BACK } : null;
        Weather.start(WOL.themes[back] ? back : 'love-snow');
      }
    } else if (q.t >= q.long || Weather.current !== 'love-snow') film = null;
  }

  // Where the door is and how close one can get, in units of the running scene
  function door(S) {
    const P = S.P;
    if (Weather.current === 'cabin') { const R = WOL.CabinRoom.DOOR; return { x: P.X(R.x, 0) - S.cam, y: P.Y(R.high * 0.5, 0), z: 2.1 }; }
    if (!P || !P.door) return { x: S.W / 2, y: S.H / 2, z: 5 };
    const D = P.door, high = D.b[1] - D.a[1];
    return { x: (D.a[0] + D.b[0]) / 2 + high * 0.2, y: (D.a[1] + D.b[1]) / 2, z: clamp(S.H * 0.52 / high, 3.5, 9) };
  }

  function project(fb, S) {
    const q = film, D = door(S), u = clamp(q.t / q.long, 0, 1);
    let z, w, glow, wide, tint = [1, 0.7, 0.38];
    if (q.kind === 'in') { const e = u * u * (3 - 2 * u); w = smooth(0, 0.8, u); z = Math.exp(Math.log(D.z) * (0.35 * u * u + 0.65 * e)); glow = 0.88 * Math.pow(smooth(0.42, 1, u), 1.6); wide = 0.16 + 0.5 * smooth(0.5, 1, u); }
    else if (q.kind === 'out') { const e = smooth(0, 1.15, u); w = e; z = Math.exp(Math.log(D.z) * e); glow = 0.35 * e; wide = 0.3; tint = [0.4, 0.55, 0.95]; }
    else { const e = 1 - Math.pow(1 - u, 3); w = 1 - smooth(0.1, 1, u); z = Math.exp(Math.log(D.z * 0.62) * (1 - e)); glow = 0.6 * Math.pow(1 - u, 2.2); wide = 0.36; }
    const { cols, rows } = fb, a = S.aspect;
    if (!copy || copy.n !== fb.n) copy = new FrameBuffer(cols, rows, fb.atlas);
    const A = copy, cx = clamp(lerp(S.W / 2, D.x, w), S.W / 2 / z, S.W - S.W / 2 / z), cy = clamp(lerp(S.H / 2, D.y, w), S.H / 2 / z, S.H - S.H / 2 / z);
    A.copyFrom(fb);
    // Light first where the door is now
    const gx = (D.x - cx) * z + S.W / 2, gy = (D.y - cy) * z + S.H / 2, R = Math.hypot(S.W, S.H) * wide, soft = clamp(z - 1, 0, 1);
    for (let r = 0, i = 0; r < rows; r++) for (let c = 0; c < cols; c++, i++) {
      const x = (c + 0.5 - S.W / 2) / z + cx, x0 = clamp(Math.floor(x - 0.5), 0, cols - 1), x1 = Math.min(cols - 1, x0 + 1), fx = clamp(x - 0.5 - x0, 0, 1);
      for (let e = 0; e < 2; e++) {
        const y = (((r + 0.25 + e * 0.5) * a - S.H / 2) / z + cy) / a * 2 - 0.5, y0 = clamp(Math.floor(y), 0, rows * 2 - 1), y1 = Math.min(rows * 2 - 1, y0 + 1), fy = clamp(y - y0, 0, 1);
        const i0 = (y0 >> 1) * cols, i1 = (y1 >> 1) * cols, p = y0 & 1 ? A.lr : A.br, p2 = y0 & 1 ? A.lg : A.bg, p3 = y0 & 1 ? A.lb : A.bb, n = y1 & 1 ? A.lr : A.br, n2 = y1 & 1 ? A.lg : A.bg, n3 = y1 & 1 ? A.lb : A.bb;
        const k00 = (1 - fx) * (1 - fy), k10 = fx * (1 - fy), k01 = (1 - fx) * fy, k11 = fx * fy;
        const red = p[i0 + x0] * k00 + p[i0 + x1] * k10 + n[i1 + x0] * k01 + n[i1 + x1] * k11, green = p2[i0 + x0] * k00 + p2[i0 + x1] * k10 + n2[i1 + x0] * k01 + n2[i1 + x1] * k11, blue = p3[i0 + x0] * k00 + p3[i0 + x1] * k10 + n3[i1 + x0] * k01 + n3[i1 + x1] * k11;
        if (e) { fb.lr[i] = red; fb.lg[i] = green; fb.lb[i] = blue; } else { fb.br[i] = red; fb.bg[i] = green; fb.bb[i] = blue; }
      }
      const j = clamp(Math.floor(((r + 0.5) * a - S.H / 2) / z / a + cy / a), 0, rows - 1) * cols + clamp(Math.floor(x), 0, cols - 1);
      fb.gl[i] = A.gl[j]; fb.ir[i] = A.ir[j]; fb.ig[i] = A.ig[j]; fb.ib[i] = A.ib[j]; fb.ia[i] = A.ia[j] * (1 - 0.35 * soft); fb.glow[i] = A.glow[j]; fb.cov[i] = fb.lov[i] = 1;
      if (glow > 0.01) {
        const d = Math.hypot(c + 0.5 - gx, (r + 0.5) * a - gy) / R, l = glow * Math.exp(-d * d * 1.6);
        // Mixed in, not added: it stays the colour of a fire and never turns white
        if (l > 0.01) { const m = Math.min(0.9, l), h = 1 + 0.12 * smooth(0.6, 0, d); for (const [p, v] of [['br', 0], ['bg', 1], ['bb', 2], ['lr', 0], ['lg', 1], ['lb', 2], ['ir', 0], ['ig', 1], ['ib', 2]]) { const a = fb[p]; a[i] += (Math.min(a[i], 1) * 0.35 + tint[v] * h * 0.72 - a[i]) * m; } fb.glow[i] *= 1 - m * 0.7; }
      }
    }
  }

  /* ---------- Buttons and the box of things ---------- */

  const ICON = {
    leave: '<path d="M13.5 4.5H6.8a1 1 0 0 0-1 1v13a1 1 0 0 0 1 1h6.7M10.5 12h9M16.2 8.6l3.4 3.4-3.4 3.4"/>',
    decorate: '<path d="M4 11.2 12 4.6l8 6.6M6.2 9.6v9.2h11.6V9.6M12 16.4c-1.9-1.3-2.7-2.1-2.7-3.1a1.4 1.4 0 0 1 2.7-.5 1.4 1.4 0 0 1 2.7.5c0 1-.8 1.8-2.7 3.1Z"/>',
    box: '<path d="M4.5 8.5h15v10h-15zM4.5 8.5l2-3.5h11l2 3.5M12 5v3.5M9.8 12h4.4"/>',
    turn: '<path d="M12 4.5v15M9 8.2 4.4 16H9ZM15 8.2l4.6 7.8H15Z"/>',
    keep: '<path d="M4.5 12.5v6h15v-6M12 4.5v9M8.4 10.2l3.6 3.6 3.6-3.6"/>',
    again: '<path d="M5.5 12a6.7 6.7 0 1 0 2.2-5M5 4.6l.5 3.7 3.7-.5"/>'
  };
  const svg = k => '<svg viewBox="0 0 24 24" aria-hidden="true">' + ICON[k] + '</svg>';
  const button = (cls, icon, text, fn) => { const b = document.createElement('button'); b.type = 'button'; b.className = cls; b.innerHTML = (icon ? svg(icon) : '') + '<span></span>'; b.lastChild.textContent = text; b.addEventListener('click', fn); return b; };

  const el = {};
  const seen = { bar: 0, tray: 0, shelf: 0 };       // opacity of each, driven by the clock of the stage
  const want = { bar: 0, tray: 0, shelf: 0 };
  let open = true, chosen = null, carry = null, press = null, asking = false, keysOn = false, fresh = false, told = '';

  function build() {
    el.bar = document.createElement('div'); el.bar.className = 'cabin-bar'; el.bar.dataset.ui = '';
    el.leave = button('cabin-key', 'leave', 'Salir', () => C.leave());
    el.deco = button('cabin-key', 'decorate', 'Decorar', () => C.decorate(true));
    el.bar.append(el.leave, el.deco);

    el.tray = document.createElement('section'); el.tray.className = 'cabin-tray'; el.tray.dataset.ui = ''; el.tray.setAttribute('aria-label', 'Decorar la cabaña');
    el.say = document.createElement('p'); el.say.className = 'hint cabin-say'; el.say.setAttribute('aria-live', 'polite');
    el.acts = document.createElement('div'); el.acts.className = 'cabin-acts';
    el.boxed = button('pill', 'box', 'La caja', () => { open = !open; shelf(); });
    el.turn = button('pill', 'turn', 'Voltear', () => turn());
    el.keep = button('pill', 'keep', 'Guardar', () => putAway());
    el.again = button('pill', 'again', 'Volver a empezar', () => { asking = true; say(); el.yes.focus({ preventScroll: true }); });
    el.yes = button('pill main', '', 'Sí, de nuevo', () => { asking = false; chosen = null; room().pick(null); GameState.resetRoom(); say(); sound('place', 0.5); el.done.focus({ preventScroll: true }); });
    el.no = button('pill', '', 'Mejor no', () => { asking = false; say(); el.done.focus({ preventScroll: true }); });
    el.done = button('pill main', '', 'Listo', () => C.decorate(false));
    el.acts.append(el.boxed, el.turn, el.keep, el.again, el.yes, el.no, el.done);
    // Reached with Tab: from here the arrows move things about
    el.keys = document.createElement('button'); el.keys.type = 'button'; el.keys.className = 'cabin-keys'; el.keys.textContent = 'Mover con las flechas';
    el.keys.setAttribute('aria-label', 'Mover las cosas con el teclado. Enter elige otra cosa, las flechas la mueven, R la voltea, Suprimir la guarda.');
    el.keys.addEventListener('click', () => next(1));
    el.keys.addEventListener('focus', () => { keysOn = el.keys.matches(':focus-visible'); if (keysOn && !chosen) next(1); else say(); });
    el.keys.addEventListener('blur', () => { keysOn = false; if (C.decorating) say(); });
    el.shelf = document.createElement('div'); el.shelf.className = 'cabin-shelf';
    el.more = button('cabin-thing more', '', 'Buscar más cositas en la tiendita', () => Panels.open('shop'));
    el.tray.append(el.shelf, el.keys, el.say, el.acts);
    document.body.append(el.bar, el.tray);
    el.tray.inert = el.bar.inert = true;

    Shell.pane({ el: el.bar, name: 'cabin', radius: 25, alpha: () => seen.bar * (1 - Shell.value('panel')) }, [-0.05, -0.06, -0.02], 0.26);
    // The glass reaches as high as the shelf is open; the page itself is not laid out again for that
    el.reach = { getBoundingClientRect() { const q = el.tray.getBoundingClientRect(), h = el.shelf.offsetHeight * seen.shelf; return { left: q.left, right: q.right, top: q.top - h, bottom: q.bottom, width: q.width, height: q.height ? q.height + h : 0 }; } };
    Shell.pane(el.pane = { el: el.reach, name: 'cabin-tray', radius: 24, alpha: () => seen.tray * (1 - Shell.value('panel')) }, [-0.06, -0.08, -0.035], 0.2);

    // Wheel over the shelf moves it sideways
    el.shelf.addEventListener('wheel', e => { if (!e.deltaX && e.deltaY) { el.shelf.scrollLeft += e.deltaY; e.preventDefault(); } }, { passive: false });
  }

  function show(dt) {
    const mine = C.inside && !film && Shell.holder() === 'cabin' && Weather.current === 'cabin', panel = 1 - Shell.value('panel');
    want.bar = mine && !C.decorating ? 1 : 0; want.tray = mine && C.decorating ? 1 : 0; want.shelf = want.tray && open && !carry && !asking ? 1 : 0;
    for (const k in seen) {
      const v = seen[k];
      seen[k] = still.matches ? want[k] : want[k] > v ? Math.min(want[k], v + dt / 0.3) : Math.max(want[k], v - dt / 0.2);
      const o = seen[k] * (k === 'shelf' ? 1 : panel), node = el[k];
      if (node.shown === o) continue;
      node.shown = o; node.style.opacity = o; node.style.visibility = o < 0.01 ? 'hidden' : 'visible'; node.inert = want[k] < 1 || o < 0.5;
      const at = Weather.glass.indexOf(el.pane), g = Weather.renderer.glass[at];
      if (k !== 'bar' && g && g.tint === el.pane.tint) { const q = el.reach.getBoundingClientRect(); g.x = q.left; g.y = q.top; g.w = q.width; g.h = q.height; }
    }
  }

  /* ---------- What is in the box ---------- */

  const cards = new Map();        // id -> { el, mini, count }: kept for the next time
  let queue = [];

  function boxed() {
    const used = {}, out = [];
    for (const e of room().entries) used[e.id] = (used[e.id] || 0) + 1;
    if (carry && carry.old) for (const e of [carry.old]) used[e.id] = used[e.id] || 1;
    for (const it of Catalog.all(i => i.on && WOL.CabinRoom.itemOf(i.id))) { const n = GameState.count_(it.id) - (used[it.id] || 0); if (n > 0) out.push([it, n]); }
    return out;
  }
  function card(it) {
    let q = cards.get(it.id);
    if (q && q.atlas === Weather.renderer.atlas) return q;
    if (q) q.el.remove();
    const b = document.createElement('button'), canvas = document.createElement('canvas');
    b.type = 'button'; b.className = 'cabin-thing'; b.dataset.id = it.id;
    b.innerHTML = '<span class="cabin-name"></span><b></b>'; b.prepend(canvas); b.querySelector('.cabin-name').textContent = it.name;
    const mini = new WOL.Mini(canvas, { cols: 18, rows: 7 });
    q = { el: b, mini, atlas: Weather.renderer.atlas, count: b.querySelector('b'), n: 0 };
    b.addEventListener('pointerdown', e => { if (e.button) return; press = { from: 'box', id: it.id, x: e.clientX, y: e.clientY, touch: e.pointerType === 'touch', pointer: e.pointerId }; });
    b.addEventListener('click', e => { if (e.detail === 0 || b.tapped) { b.tapped = false; bring(it.id); } });
    b.addEventListener('dragstart', e => e.preventDefault());
    cards.set(it.id, q); queue.push(it.id);
    return q;
  }
  function fill() {
    const list = boxed(), now = list.map(([it, n]) => { const q = card(it); if (q.n !== n) { q.n = n; q.count.textContent = n > 1 ? '×' + n : ''; } q.el.setAttribute('aria-label', it.name + (n > 1 ? ', ' + n : '')); return q.el; });
    const all = [...now, el.more];
    if (all.length !== el.shelf.children.length || all.some((n, i) => el.shelf.children[i] !== n)) { const x = el.shelf.scrollLeft; el.shelf.replaceChildren(...all); el.shelf.scrollLeft = x; }
    el.boxed.lastChild.textContent = 'La caja' + (list.length ? ' · ' + list.reduce((n, q) => n + q[1], 0) : '');
    fresh = false;
  }
  function draw() {
    // A few pictures per frame, so that opening the box does not stumble
    for (let i = 0; i < 2 && queue.length; i++) { const id = queue.shift(), q = cards.get(id); if (q) WOL.ItemArt.thumb(q.mini, id, { t: 0.4 }); }
  }
  function shelf() { el.boxed.setAttribute('aria-expanded', open); }

  /* ---------- What the line says ---------- */

  const HOME = { floor: 'Esto va en el piso.', rug: 'Esto va en el piso.', wall: 'Esto se cuelga en la pared.', table: 'Esto va sobre una mesa o una repisa.', shelf: 'Esto va sobre una repisa.', seat: 'Esto va en el sofá.', ceiling: 'Esto cuelga del techo.', window: 'Esto va en la ventana.' };
  function say(text) {
    if (!C.decorating) return;
    const it = chosen && nameOf(chosen), touch = press && press.touch;
    let line = text;
    if (!line) {
      if (asking) line = '¿Dejamos todo como al principio? Tus cosas se quedan en la caja.';
      else if (carry) line = carry.over ? 'Suéltalo aquí para guardarlo.' : !carry.spot || carry.spot.ok ? 'Suéltalo donde más te guste.' : carry.spot.near ? 'Ahí no cabe. Prueba un poquito más allá.' : HOME[room().surfaces(carry.id)[0]] || '';
      else if (it) line = keysOn ? it + ': flechas para mover, R voltea, Supr guarda.' : it;
      else line = boxed().length ? 'Arrastra las cosas a donde quieras.' : 'Todo tiene su lugar. Arrastra lo que quieras mover.';
    }
    if (line !== told) { told = line; el.say.textContent = line; }
    const on = (n, v) => { if (n.hidden === v) n.hidden = !v; };
    const e = chosen && entry(chosen), item = e && Catalog.get(e.id);
    on(el.yes, asking); on(el.no, asking); on(el.done, !asking); on(el.boxed, !asking && !carry);
    on(el.turn, !asking && !carry && !!item && item.flip !== false && item.on[0] !== 'window'); on(el.keep, !asking && !carry && !!item); on(el.again, !asking && !carry && !item && !!GameState.placed()); on(el.keys, !asking && !carry);
  }
  const entry = key => { const R = room(); return R ? R.entries.find(e => e.key === key) : null; };
  const nameOf = key => { const e = entry(key), it = e && Catalog.get(e.id); return it ? it.name : ''; };
  const sound = (name, x) => { if (Weather.scene) Weather.scene.S.sound(name, { x }); };

  /* ---------- Moving things ---------- */

  let mine = false;
  function save(list) {
    const R = room(); R.set(list);
    mine = true; GameState.place(list); mine = false;
    fill();
  }
  function choose(key) { chosen = key; room().pick(key); say(); }

  // Take something in hand: from the room (key) or from the box (id)
  function lift(o) {
    const R = room(), e = o.key ? entry(o.key) : null, id = e ? e.id : o.id;
    if (!id) return;
    if (chosen) choose(null);
    carry = { id, key: o.key || null, old: e, flip: e ? !!e.flip : false, kids: e ? R.entries.filter(k => k.layer === 'on' && k.host === e.key) : [], x: o.x, y: o.y, dx: o.dx || 0, dy: o.dy || 0, sticky: !!o.sticky, touch: !!o.touch, spot: null, over: false };
    if (e) R.lift(e.key);
    R.ghost({ id, flip: carry.flip, kids: carry.kids, x: o.x, y: o.y, spot: null, gx: undefined });
    sound('lift', 0.5); aim(); say();
  }
  // Where it would go right now
  function aim() {
    const q = carry, R = room(), S = Weather.scene.S, bar = el.tray.getBoundingClientRect(), [cx, cy] = cell(q.x + q.dx, q.y + q.dy);
    q.over = q.y > bar.top - 4 && q.x > bar.left - 20 && q.x < bar.right + 20;
    q.spot = q.over ? { ok: false, near: false } : R.spot(q.id, cx, cy, q.flip);
    R.ghost({ id: q.id, x: cx, y: cy, spot: q.spot, flip: q.flip });
    q.moved = false; say();
    // At the edge of a narrow screen the room comes along
    q.edge = R.slim && !q.over ? cx < S.cols * 0.12 ? -1 : cx > S.cols * 0.88 ? 1 : 0 : 0;
  }
  function drop() {
    const q = carry, R = room(); if (!q) return;
    aim(); carry = null; R.ghost(null);
    if (q.spot.ok) {
      choose(settle(q.spot.e, q));
      // Where the open box would hide what she just put down, it stays closed
      const m = R.middle(chosen), top = el.tray.getBoundingClientRect().top - el.shelf.offsetHeight, r = Weather.renderer; if (q.old && m && m.y * r.ch / r.dpr > top - 30) { open = false; shelf(); }
    }
    else if (q.over && q.old) away(q.old.key);
    else { if (q.old) R.lift(null); say(q.over || q.old ? '' : 'Volvió a la caja.'); sound('place', 0.5); }
    fresh = true;
  }
  function cancel() { const q = carry; if (!q) return; carry = null; const R = room(); R.ghost(null); if (q.old) R.lift(null); fresh = true; say(); }

  const newKey = () => { let k; do k = 'c' + Math.random().toString(36).slice(2, 7); while (entry(k)); return k; };
  function settle(e, q) {
    const R = room(), key = q.key || newKey(), it = Catalog.get(q.id), full = { id: q.id, key, layer: e.layer, x: e.x, y: e.y };
    if (e.host) full.host = e.host;
    if (q.flip && it.flip !== false) full.flip = true;
    const list = R.entries.filter(k => k.key !== key && !(e.layer === 'window' && k.layer === 'window'));          // one pair of curtains at a time
    list.push(full);
    const S = Weather.scene.S; save(list); const m = R.middle(key); sound('place', m ? clamp(m.x / S.cols, 0, 1) : 0.5);
    return key;
  }
  // Into the box, with everything that stood on it
  function away(key) { save(room().entries.filter(k => k.key !== key && !(k.layer === 'on' && k.host === key))); room().pick(null); chosen = null; sound('lift', 0.5); say(); }
  function putAway() { if (chosen) { away(chosen); (keysOn ? el.keys : el.boxed).focus({ preventScroll: true }); } }
  function turn() {
    if (carry) { const it = Catalog.get(carry.id); if (it.flip !== false) { carry.flip = !carry.flip; aim(); } return; }
    const e = chosen && entry(chosen), it = e && Catalog.get(e.id);
    if (!it || it.flip === false || e.layer === 'window') return;
    save(room().entries.map(k => k === e ? Object.assign({}, k, { flip: !k.flip }) : k.layer === 'on' && k.host === e.key ? Object.assign({}, k, { x: -k.x }) : k));
    sound('place', 0.5); say();
  }
  // From the box to the first free place: for the keyboard and for a tap
  function bring(id) {
    const R = room(), e = R.anywhere(id);
    if (!e) { const on = R.surfaces(id); say(on.includes('floor') || on.includes('wall') ? 'Ya no cabe otro. Guarda algo primero.' : on.includes('seat') ? 'Primero necesita un sofá o una cama.' : 'Primero necesita una mesa o una repisa libre.'); return; }
    choose(settle(e, { id, key: null, flip: false }));
    const m = R.middle(chosen), S = Weather.scene.S; if (m && R.slim && (m.x < S.cols * 0.15 || m.x > S.cols * 0.85)) R.look(m.x - S.cols / 2);
    el.keys.focus({ preventScroll: true });
  }
  // The next thing, from left to right
  function next(dir) {
    const R = room(), list = R.entries.map(e => [e.key, (R.middle(e.key) || { x: 0 }).x]).sort((a, b) => a[1] - b[1]).map(q => q[0]); if (!list.length) return;
    const i = list.indexOf(chosen); choose(list[i < 0 ? 0 : (i + dir + list.length) % list.length]);
    const m = R.middle(chosen), S = Weather.scene.S; if (m && R.slim && (m.x < S.cols * 0.15 || m.x > S.cols * 0.85)) R.look(m.x - S.cols / 2);
  }

  C.decorate = function (on) {
    if (on === C.decorating || on && (!C.inside || film)) return;
    if (!on) { cancel(); }
    const R = room();
    C.decorating = on; asking = false; chosen = null; press = null; told = '';
    document.body.classList.toggle('decorating', on);
    if (R) R.still(on);
    if (on) { open = true; hold({}); fill(); shelf(); say(); focusSoon = el.done; }
    else if (held) { hold({ dock: true, sound: true }); focusSoon = el.deco; }
  };
  let focusSoon = null;

  /* ---------- Mouse, finger, keyboard. Only while she is inside ---------- */

  const onStage = e => !(e.target.closest && e.target.closest('button, a, [data-ui]'));
  const HAND = {
    pointerdown(e) {
      if (e.button || !C.inside || film || Shell.holder() !== 'cabin' || Panels.current || !onStage(e)) return;
      const R = room(), [x, y] = cell(e.clientX, e.clientY), touch = e.pointerType === 'touch';
      if (carry && carry.sticky) { carry.x = e.clientX; carry.y = e.clientY; aim(); carry.sticky = false; press = { from: 'hand', touch, pointer: e.pointerId }; return; }
      const key = C.decorating ? R.at(x, y) : null;
      press = { from: key ? 'thing' : 'room', key, x: e.clientX, y: e.clientY, last: e.clientX, touch, pointer: e.pointerId, cell: [x, y] };
    },
    pointermove(e) {
      if (carry && (carry.sticky || press && press.pointer === e.pointerId)) { carry.x = e.clientX; carry.y = e.clientY; carry.moved = true; return; }
      const p = press; if (!p || p.pointer !== e.pointerId) return;
      const dx = e.clientX - p.x, dy = e.clientY - p.y, far = Math.hypot(dx, dy);
      if (p.from === 'thing' && far > 6) {
        // It stays in the hand where it was taken. Above a finger it can be seen
        const R = Weather.renderer, m = room().middle(p.key), ox = m.x * R.cw / R.dpr - p.x, oy = m.y * R.ch / R.dpr - p.y;
        lift({ key: p.key, x: e.clientX, y: e.clientY, dx: ox, dy: oy - (p.touch ? 26 : 0), touch: p.touch }); p.from = 'hand';
      } else if (p.from === 'box' && (p.touch ? dy < -10 && -dy > Math.abs(dx) * 0.8 : far > 6)) { lift({ id: p.id, x: e.clientX, y: e.clientY, dy: p.touch ? -44 : 0, touch: p.touch }); p.from = 'hand'; }
      else if (p.from === 'room' && (p.pulled || Math.abs(dx) > 7)) { p.pulled = true; const [a] = cell(e.clientX, 0), [b] = cell(p.last, 0); p.last = e.clientX; room().drag(b - a); }
    },
    pointerup(e) {
      const p = press; if (!p || p.pointer !== e.pointerId) return;
      press = null;
      if (p.from === 'hand') { if (carry) { carry.x = e.clientX; carry.y = e.clientY; } drop(); return; }
      if (p.pulled) { room().drag(0, true); return; }
      if (p.from === 'box') {
        // A click takes it in the hand; with a finger it goes to a free place by itself
        const b = cards.get(p.id).el;
        if (Math.hypot(e.clientX - p.x, e.clientY - p.y) > 8 || !b.contains(document.elementFromPoint(e.clientX, e.clientY))) return;
        if (p.touch) b.tapped = true; else lift({ id: p.id, x: e.clientX, y: e.clientY, sticky: true });
        return;
      }
      if (C.decorating) { if (p.key) choose(p.key === chosen ? null : p.key); else if (chosen) choose(null); else if (open) { open = false; shelf(); } return; }
      // On a narrow screen a touch may be the start of a pull, so the scene hears of it only now
      const S = Weather.scene.S, theme = Weather.scene.theme; if (room().slim && theme.click) theme.click(S, p.cell[0], p.cell[1]);
    },
    pointercancel(e) { if (press && press.pointer === e.pointerId) { press = null; cancel(); const R = room(); if (R) R.drag(0, true); } },
    keydown(e) {
      if (Panels.current || Shell.holder() !== 'cabin' || e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        if (carry) cancel(); else if (asking) { asking = false; say(); } else if (chosen) choose(null); else if (C.decorating) C.decorate(false); else C.leave();
        return;
      }
      if (!C.decorating || asking) return;
      if ((e.key === 'r' || e.key === 'R') && (chosen || carry)) { e.preventDefault(); turn(); return; }
      if ((e.key === 'Delete' || e.key === 'Backspace') && chosen) { e.preventDefault(); putAway(); return; }
      const way = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key];
      if (!way) return;
      const at = document.activeElement;
      if (at && at.classList.contains('cabin-thing') && !chosen) { const list = Array.from(el.shelf.children), i = list.indexOf(at) + way[0]; if (way[0] && list[i]) { e.preventDefault(); list[i].focus(); } return; }
      if (!chosen) return;
      e.preventDefault();
      const k = e.shiftKey ? 24 : 6, c = room().step(chosen, way[0] * k, way[1] * k);
      if (c) { save(room().entries.map(q => q.key === c.key ? Object.assign({}, q, { x: Math.round(c.x * 2) / 2, y: Math.round(c.y * 2) / 2 }) : q)); room().pick(chosen); }
    }
  };
  function listen(on) { for (const k in HAND) window[on ? 'addEventListener' : 'removeEventListener'](k, HAND[k]); }

  /* ---------- Start ---------- */

  build();
  Weather.onChange(id => { if (id === 'cabin') arrive(); else gone(); });
  for (const t of ['placed', 'owned', 'settings']) GameState.on(t, d => {
    const R = room(); if (!R || mine) return;
    if (t === 'settings') { if (d.all || ['fire', 'glow', 'frost'].includes(d.name)) R.effects(); return; }
    if (carry) cancel();
    R.sync(); if (chosen && !entry(chosen)) chosen = null;
    if (C.decorating) fresh = true;
  });

  Weather.overlays.push({
    start(S) { if (film && film.kind === 'in' && S.id === 'love-snow') film.t = film.long; },          // the window was resized on the way: go straight in
    update(S) {
      if (!C.inside && !film && !held && !seen.bar && !seen.tray) return;
      steps(S.dt);
      if (held && !film && !C.inside && Shell.holder() === 'cabin') letGo();
      show(S.dt);
      if (focusSoon && !focusSoon.closest('[inert]')) { if (document.activeElement === document.body || !document.activeElement || document.activeElement.closest('[inert]')) focusSoon.focus({ preventScroll: true }); focusSoon = null; }
      if (!C.decorating) return;
      if (carry && (carry.moved || carry.edge)) { if (carry.edge) room().drag(carry.edge * 26 * S.dt); aim(); }
      if (fresh) { fill(); say(); }
      if (queue.length) draw();
    },
    draw(fb, t, S) { if (film) project(fb, S); },
    click() {
      if (film) { if (film.kind === 'in') film.t = Math.max(film.t, film.long); else if (film.kind === 'back') film.t = film.long; return true; }
      return C.decorating || C.inside && !!room() && room().slim;
    },
    hot: (S, x, y) => C.decorating && !!room() && (!!carry || !!room().at(x, y))
  });
  if (Weather.current === 'cabin') arrive();

  /* ---------- How it sounds ----------
     Kept here so that js/ui/ambient-sound.js stays about the weathers. */

  if (typeof AmbientSound !== 'undefined') voices(AmbientSound);

  function voices(A) {
    const R = Math.random, between = (a, b) => a + (b - a) * R(), D3 = 146.83, semi = n => D3 * Math.pow(2, n / 12);

    /* A slow waltz for the gramophone and a lullaby for the guitar. Bars of
       [chord, bass, melody], in semitones above D; melody: beat, length, note */
    const D = [0, 4, 7], Bm = [-3, 2, 6], Gm = [5, 9, 12], Am = [-1, 2, 7], Fm = [-1, 4, 7], Em = [2, 5, 9];
    const WALTZ = [
      [D, -12, [[0, 2, 16], [2, 1, 19]]], [Bm, -15, [[0, 1, 21], [1, 1, 19], [2, 1, 16]]], [Gm, -7, [[0, 2, 17], [2, 1, 21]]], [Am, -5, [[0, 2.6, 19]]],
      [D, -12, [[0, 2, 16], [2, 1, 19]]], [Fm, -8, [[0, 1, 23], [1, 1, 21], [2, 1, 19]]], [Gm, -7, [[0, 2, 21], [2, 1, 17]]], [Am, -5, [[0, 2, 14], [2, 1, 16]]],
      [Bm, -15, [[0, 2, 21], [2, 1, 23]]], [Gm, -7, [[0, 2, 24], [2, 1, 21]]], [Em, -10, [[0, 1, 17], [1, 1, 21], [2, 1, 26]]], [Am, -5, [[0, 2.6, 23]]],
      [D, -12, [[0, 2, 24], [2, 1, 19]]], [Gm, -7, [[0, 1, 17], [1, 1, 19], [2, 1, 21]]], [Am, -5, [[0, 2, 16], [2, 1, 14]]], [D, -12, [[0, 2.7, 12]]]];
    const LULLABY = [
      [D, -12, [[0, 2, 19]]], [Gm, -7, [[0, 1, 21], [2, 1, 17]]], [D, -12, [[0, 2, 16]]], [Am, -5, [[1, 2, 14]]],
      [Bm, -15, [[0, 2, 14], [2, 1, 18]]], [Gm, -7, [[0, 2, 17]]], [Am, -5, [[0, 1, 16], [1, 1, 14], [2, 1, 11]]], [D, -12, [[0, 2, 12]]]];

    function pluck(P, at, f, g, long, bright) {
      for (const [n, v, d] of [[1, 1, 1], [2.002, 0.4 * bright, 0.55], [3.004, 0.2 * bright, 0.32], [4.01, 0.08 * bright, 0.2]]) {
        const a = P.gain(0, P.to); a.gain.setValueAtTime(0, at); a.gain.linearRampToValueAtTime(g * v, at + 0.005); a.gain.setTargetAtTime(0, at + 0.005, long * d / 4); P.osc('sine', f * n, a, at);
      }
    }
    function bow(P, at, f, g, long) {
      const a = P.gain(0, P.to), o = P.osc('triangle', f, a, at), o2 = P.osc('sine', f * 2.003, P.gain(0.22, a), at), v = P.osc('sine', between(4.6, 5.4), P.gain(f * 0.0045, o.frequency), at);
      a.gain.setValueAtTime(0, at); a.gain.linearRampToValueAtTime(g, at + 0.09); a.gain.linearRampToValueAtTime(g * 0.72, at + long * 0.6); a.gain.linearRampToValueAtTime(0, at + long * 1.04);
      return [o, o2, v];
    }

    function player(bed) {
      const dust = bed.air('bandpass', 2400, 0.5), specks = bed.often(5, at => { const q = WOL.CabinRoom.tune; if (q) bed.sample('crack', at, { x: q.x, g: 0.004 + 0.012 * R() * R(), speed: between(1.2, 2.2), wet: 0.1, cut: 3800 }); });
      let who = null, next = 0, bar = 0, turn = 0;
      return () => {
        const q = WOL.CabinRoom.tune, now = bed.studio.now(), old = q && q.id === 'gramophone';
        dust.to(2400, old ? 0.011 : 0, 0.5); specks(old ? 1 : 0);
        if (!q) { who = null; return; }
        if (who !== q.id) { who = q.id; next = now + 0.5; bar = turn = 0; }
        if (next < now) next = now + 0.05;
        while (next < now + 0.3) {
          const list = old ? WALTZ : LULLABY, [chord, bass, line] = list[bar % list.length], T = old ? 0.62 : 0.74, end = bar % list.length === list.length - 1;
          const P = bed.voice({ x: q.x, g: old ? 0.035 : 0.036, wet: old ? 0.55 : 0.5, cut: old ? 2600 : 4200 }), wow = 1 + 0.0035 * Math.sin(next * 1.1) + 0.0015 * Math.sin(next * 3.7), loose = () => between(-0.012, 0.016);
          P.to = old ? P.filter('highpass', 240, 0.5, P.out) : P.out;
          if (old) {
            pluck(P, next + loose(), semi(bass) * wow * 2, 0.75, 1.4, 0.8);
            for (const b of end ? [1] : [1, 2]) for (const n of chord) pluck(P, next + b * T + loose(), semi(n) * wow, 0.2, 0.7, 0.6);
            const up = turn % 2 ? 12 : 0;                                    // the second time a small bell takes over
            for (const [b, l, n] of line) up ? pluck(P, next + b * T + loose(), semi(n + up) * wow, 0.36, 1.7, 0.7) : bow(P, next + b * T + loose(), semi(n) * wow, 0.42, l * T);
          } else {
            pluck(P, next + loose(), semi(bass + 12), 0.62, 2.6, 0.7);
            const up = [chord[0], chord[1], chord[2], chord[0] + 12, chord[2], chord[1]];
            up.forEach((n, i) => { if (i && !(end && i > 3)) pluck(P, next + i * T / 2 + loose(), semi(n), between(0.2, 0.3), 1.9, 0.8); });
            if (turn || bar > 3) for (const [b, l, n] of line) pluck(P, next + b * T + loose(), semi(n), 0.5, 2.6, 1);
          }
          P.until(next + 3 * T + 3);
          next += 3 * T + (end ? 0.5 : 0) + between(0, 0.014); bar++; if (bar % list.length === 0) turn++;
        }
      };
    }

    A.BEDS.cabin = { wind: 0.75, gain: 4.6, build(bed) {
      // The storm is outside: only its low part comes through the logs, and a draught whistles in the chimney
      const wall = bed.air('lowpass', 190, 0.5), flue = bed.air('bandpass', 360, 8), breath = bed.air('lowpass', 520, 0.3), play = player(bed);
      const pop = bed.often(3.2, at => bed.sample('crack', at, { x: between(0.24, 0.42), g: 0.006 + 0.055 * Math.pow(R(), 4), speed: between(0.55, 1.5), wet: 0.3, cut: between(2200, 5200) }));
      const run = bed.seldom(3, 14, at => { let t = at; for (let i = 0, n = 3 + R() * 9 | 0; i < n; i++) { bed.sample('crack', t, { x: between(0.28, 0.38), g: 0.012 + 0.05 * Math.pow(R(), 2.5), speed: between(0.6, 1.3), wet: 0.3, cut: 4000 }); t += 0.015 + Math.pow(R(), 2) * 0.24; } });
      const wood = bed.seldom(25, 90, at => bed.sample('creak', at, { x: R(), g: 0.025, speed: between(0.6, 0.85), wet: 0.6, cut: 1500 }));
      const drift = (k, s, n) => WOL.Noise.noise2(k.t * s, n);
      return k => {
        const w = k.gust, a = drift(k, 0.15, 1), b = drift(k, 0.4, 5);
        wall.to(170 + 70 * w + 25 * a, 0.11 * (0.4 + 0.9 * w + 0.3 * a), 0.9);
        flue.to(330 + 120 * w + 40 * a, 0.09 * Math.max(0.01, 0.05 + 0.75 * w + 0.2 * a), 1);
        breath.to(480 + 160 * b, 0.034 * (0.75 + 0.35 * b + 0.25 * drift(k, 1.7, 9)), 0.18);              // the flames themselves
        pop(0.8 + 0.6 * b); run(); wood(); play();
      };
    } };

    const knock = (bed, at, x, g, speed, cut) => bed.sample('tap', at, { x, g, speed, wet: 0.3, cut });
    const rush = (bed, at, x, g, from, to, T) => { const P = bed.voice({ x, g, wet: 0.35 }), v = P.gain(0, P.out), f = P.filter('bandpass', from, 0.6, v); f.frequency.setValueAtTime(from, at); f.frequency.exponentialRampToValueAtTime(to, at + T); v.gain.setValueAtTime(0, at); v.gain.linearRampToValueAtTime(1, at + T * 0.2); v.gain.linearRampToValueAtTime(0, at + T); P.noise(f, at); P.until(at + T + 0.05); };
    Object.assign(A.EVENTS, {
      stoke(bed, at, x) { rush(bed, at, x, 0.07, 320, 900, 1.3); for (let i = 0, t = at + 0.05; i < 16; i++) { bed.sample('crack', t, { x: x + between(-0.05, 0.05), g: 0.015 + 0.06 * R() * R(), speed: between(0.5, 1.4), wet: 0.35, cut: 4200 }); t += 0.02 + R() * R() * 0.2; } },
      place(bed, at, x) { knock(bed, at, x, 0.13, 0.55, 1600); knock(bed, at + 0.05, x, 0.05, 0.8, 2200); },
      lift(bed, at, x) { rush(bed, at, x, 0.022, 700, 1500, 0.24); },
      switch(bed, at, x) { knock(bed, at, x, 0.05, 1.9, 5200); knock(bed, at + 0.045, x, 0.03, 2.3, 5600); },
      cup(bed, at, x) { const P = bed.voice({ x, g: 0.03, wet: 0.7 }); P.to = P.out; pluck(P, at, 1890, 0.6, 0.7, 0.6); pluck(P, at + 0.13, 2240, 0.35, 0.6, 0.5); P.until(at + 1.6); },
      shake(bed, at, x) { const P = bed.voice({ x, g: 0.022, wet: 1.1 }); P.to = P.out; [24, 31, 28, 36, 33].forEach((n, i) => pluck(P, at + i * between(0.09, 0.16), semi(n), 0.6, 1.5, 0.4)); P.until(at + 3); },
      hop(bed, at, x) { knock(bed, at + 0.42, x, 0.07, 0.8, 1800); knock(bed, at + 0.88, x, 0.035, 0.9, 1800); },
      pane(bed, at, x) { rush(bed, at, x, 0.06, 420, 780, 2.6); knock(bed, at + 0.35, x, 0.02, 1.4, 2600); },
      door(bed, at, x) { bed.sample('creak', at, { x, g: 0.09, speed: 0.85, wet: 0.4, cut: 1800 }); knock(bed, at + 0.45, x, 0.1, 0.45, 1200); }
    });
    Object.assign(A.LOUD, { stoke: 6.5, place: 2.4, lift: 2.4, switch: 2.4, cup: 2.2, shake: 2.2, hop: 2.4, pane: 3, door: 2.4 });
    Object.assign(A.APART, { stoke: 0.5, place: 0.08, pane: 1.5, hop: 0.5, shake: 0.4 });
  }

  return C;
})();
