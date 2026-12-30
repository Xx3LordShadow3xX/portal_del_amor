/* ========================================
   THE CABIN, INSIDE
   A house cut open like a doll's house: one warm room under the roof, the
   snowy night around it. It is a theme like the others, but not in the menu.
   js/ui/cabin.js leads in and out and does the decorating.

   How the picture is made
     surf()      what is behind a point of the screen: which material, and where
                 in the room it is, in centimetres. Everything else builds on it
     bakeShell   the empty room, painted once per screen size in neutral light
     furnish     puts her things on top and works out how much of every lamp
                 reaches every cell (once per change)
     relight     18 times a second: neutral picture x light of this moment
     draw        the sky outside, the lit room, flames, the two and the pets

   Room coordinates, in cm: x from the middle of the room (-348..348), h above
   the floor, z from the back wall towards us (0..300). Placed things are kept
   in them, so a layout fits any screen.

   Which room it is, how large, with what in it, and what a placed thing looks
   like: js/data/rooms.js.

   VIEWS
     'room'    the open front, as one lives in it. Everything moves
     'left' | 'back' | 'right'   one wall seen straight on, to hang things
     'floor'   from above, for furniture and rugs
   Every view has a plan P that says where a place in the room is on the
   screen: P.at(x, h, z). The light only knows centimetres, so it is the same
   in all of them.

   S.cabin is what js/ui/cabin.js works with (see the end of setup).
   ======================================== */

(function () {
  const { Noise, Color, SubBuffer, FrameBuffer, smooth, clamp, lerp, damp, glyph } = WOL;
  const { noise2, noise3, fbm2, hash1, hash2 } = Noise;
  const TAU = Math.PI * 2, G = {}; for (const c of "·.:'*+•∙°✦✧|!-=~○o♥♪♫❄✻▀▄█▌▐") G[c] = glyph(c);
  const mix3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

  /* ---------- The room, in centimetres ---------- */

  const EYE = 300, WALL = 24, AWAY = 1e5;
  let HALF, DEEP, EAVE, RIDGE, PITCH, FIRE, WINDOW, DOOR, BEAM, HOME, HOUSE, FLAMES, GX, GZ, ROOMQ, DOORS = [], FRONT = null, FACE = 'nieve/sala', SUN = false, OPEN = null, GLASS = false, POOL = null;
  const roofAt = x => RIDGE - Math.abs(x) * PITCH;

  /* What a room does not have is there all the same, far away and tiny: so
     nothing below has to ask whether there is a fireplace */
  const NONE = {
    fire: { x: AWAY, half: 1, open: 1, high: 1, z: 36, mantel: 1, over: 1, none: true }, window: { x: AWAY, half: 1, y0: AWAY, y1: AWAY + 1, none: true },
    door: { x: AWAY, half: 1, high: 1, none: true }, beam: { z: 100, y0: AWAY, y1: AWAY + 1, none: true } };
  function useRoom(name) {
    const [h, r] = name.split('/'), R = HOUSES[h].rooms[r]; FACE = name; ROOMQ = R; DOORS = WOL.Doors.of(name); FRONT = null;
    // The sunny house: other hours, other ground. open: no roof, what stands around it instead. pool: water in the ground
    SUN = HOUSES[h].look === 'sun'; OPEN = R.open || null; GLASS = !!R.glass; POOL = R.pool || null;
    // Around every gate in a fence or a hedge grows an arch
    if (OPEN) { OPEN = Object.assign({}, OPEN); for (const s of ['back', 'left', 'right']) OPEN[s] = Object.assign({}, OPEN[s], { gates: OPEN[s].kind === 'house' ? [] : DOORS.filter(d => d.wall === s).map(d => d.at + (s === 'back' ? R.w / 2 : 0)) }); }
    HALF = R.w / 2; DEEP = R.d; EAVE = R.eave; RIDGE = R.ridge; PITCH = (RIDGE - EAVE) / HALF;
    FIRE = R.fire || NONE.fire; WINDOW = R.window || NONE.window; DOOR = R.door || NONE.door; if (R.door && r === HOUSES[h].start) { const o = Object.keys(HOUSES).find(k => k !== h); FRONT = { key: 'front', wall: 'back', at: R.door.x, to: o + '/' + HOUSES[o].start, stairs: '', out: true }; } BEAM = R.beam || NONE.beam; HOME = R.home || [];
    // The mantelpiece and the window sill belong to the house and carry small things too
    HOUSE = {
      mantel: { key: 'mantel', house: true, x: FIRE.x, z: FIRE.z + 8, h: 0, it: { w: FIRE.over * 2 - 8, h: FIRE.mantel, surface: { y: 0, x0: 0, x1: FIRE.over * 2 - 8, kind: 'shelf' } } },
      sill: { key: 'sill', house: true, x: WINDOW.x, z: 10, h: 0, it: { w: WINDOW.half * 2 + 20, h: WINDOW.y0 - 9, surface: { y: 0, x0: 0, x1: WINDOW.half * 2 + 20, kind: 'shelf' } } }
    };
    FLAMES = [{ x: FIRE.x - 20, h: 34, z: 30 }, { x: FIRE.x + 22, h: 46, z: 26 }];
    GX = Math.floor((HALF * 2 - 16) / CW); GZ = Math.floor((DEEP - 62) / CZ);
  }

  // Kinds of surface. Below ROOM nothing is lit by the room: 0 = open sky
  const SKY = 0, PANE = 1, LAND = 2, ROOM = 3, BACK = 3, FLOOR = 4, SIDE = 5, CEIL = 6, CUT = 7, STONE = 8, MANTEL = 9, BOX = 10, SLAB = 11, DOORK = 12, FRAME = 13, BEAMK = 14, THING = 15, POST = 16, WATER = 17;

  /* ---------- Where things are on the screen ----------
     Units are cells wide. s = units per cm at a depth z. */

  function plan(S) {
    // A room of another size: the camera goes nearer or farther, so that it fills the picture just the same
    const W = S.W, H = S.H, slim = W / 268 < 0.62 * H / 148, wider = (HALF + 14.5) / 362.5, lower = clamp((146 - (400 - RIDGE) * 0.37) / 146, 0.6, 1.4);
    const k = slim ? Math.min(H * 0.79 / 148 / lower, W / 74) : Math.min(W / 268 / wider, H / 146 / lower), D = DEEP + 625;
    const wide = slim ? Math.ceil(2 * (HALF + WALL) * 0.37 * k + 14) : S.cols;
    const P = { view: 'room', k, slim, cols: Math.max(wide, S.cols), rows: S.rows, a: S.aspect };
    P.cx = P.cols / 2; P.front = slim ? H * 0.875 : H - 7 * k; P.hor = P.front - 111 * k;
    P.s = z => 231 / (D - z) * k;
    P.X = (x, z) => P.cx + x * P.s(z); P.Y = (h, z) => P.hor + (EYE - h) * P.s(z);
    P.zOf = Y => D - 231 * k * EYE / Math.max(1, Y - P.hor);         // depth of a point of the floor
    P.s0 = P.s(0); P.s1 = P.s(DEEP); P.grip = P.k; P.D = D;
    camera(P, [0, EYE, D], [1, 0, 0], [0, 0, -1], 231 * k);
    P.at = (x, h, z) => ({ X: P.X(x, z), Y: P.Y(h, z), s: P.s(z) });
    P.surf = surf;
    P.pane = [P.Y(WINDOW.y1, 0), P.Y(WINDOW.y0, 0), P.X(WINDOW.x + 26, 0), P.Y(196, 0)]; P.ground = OPEN || GLASS ? P.hor + 4 * k : P.Y(-10, DEEP);
    return P;
  }

  /* A camera at O that looks along F; R is to its right, up is up. f = units per cm at 1 cm distance.
     P.at(x, h, z)          where a place of the room is on the screen
     P.hit(face, X, Y, off) the other way: which place of that wall or of the floor is there, [x, y] as in a
                            placed thing. off = how far in front of the wall */
  function camera(P, O, R, F, f) {
    const U = [0, 1, 0]; Object.assign(P, { O, R, F, f });
    P.ray = (X, Y) => { const a = (X - P.cx) / f, b = (P.hor - Y) / f; return [F[0] + R[0] * a + U[0] * b, F[1] + R[1] * a + U[1] * b, F[2] + R[2] * a + U[2] * b]; };
    P.at = (x, h, z) => { const a = x - O[0], b = h - O[1], c = z - O[2], s = f / (a * F[0] + b * F[1] + c * F[2]); return { X: P.cx + (a * R[0] + b * R[1] + c * R[2]) * s, Y: P.hor - b * s, s }; };
    P.hit = (face, X, Y, off) => {
      const d = P.ray(X, Y); off = off || 0;
      if (face === 'floor') { const t = (off - O[1]) / Math.min(-1e-4, d[1]); return [O[0] + d[0] * t, O[2] + d[2] * t]; }
      if (face === 'back') { const t = (off - O[2]) / d[2]; return [O[0] + d[0] * t, O[1] + d[1] * t]; }
      const x = face === 'left' ? off - HALF : HALF - off, t = (x - O[0]) / d[0]; return t > 0 ? [O[2] + d[2] * t, O[1] + d[1] * t] : [-AWAY, 0];
    };
  }

  /* The walls straight on, from so far away that there is hardly any
     perspective, and the floor from above. S.foot: how much of the lower edge
     the tray covers, in units */
  const HEADON = 1800, SQUASH = 0.5;                 // SQUASH: how tall things look from above
  function planOf(S, view) {
    if (view === 'room') return plan(S);
    const W = S.W, H = S.H, foot = S.foot || H * 0.12, base = plan(S), slim = base.slim && (view === 'back' || view === 'floor'), k = base.k;
    const P = { view, k, slim, rows: S.rows, a: S.aspect, D: base.D, front: base.front }, top = Math.min(RIDGE, BEAM.none ? RIDGE : BEAM.y1 + 58);
    let s;
    if (view === 'back') s = slim ? Math.min((H - foot) * 0.86 / top, W / 270) : Math.min(W / (HALF * 2 + 20), (H - foot - 9) / top);
    else if (view === 'floor') s = slim ? Math.min((H - foot) * 0.86 / (DEEP + 90), W / 270) : Math.min(W / (HALF * 2 + 110), (H - foot - 3) / (DEEP + 86));
    else s = Math.min(W / (DEEP + 36), (H - foot - 14) / (EAVE + 18));
    P.cols = slim ? Math.max(S.cols, Math.ceil(s * (HALF * 2 + 60))) : S.cols; P.cx = P.cols / 2; P.s0 = s; P.grip = s / 0.3;
    const room = H - foot;
    if (view === 'floor') {
      // The floor is a clean rectangle: a camera high above, looking straight down past the front edge
      const high = 1500, oz = DEEP + 170, y0 = slim ? Math.max(room - DEEP * s - 6, room * 0.24) : room - DEEP * s - 1.5, f = s * high;
      P.O = [0, high, oz]; P.f = f; P.y0 = y0;
      P.ray = (X, Y) => [(X - P.cx) / f, -1, (Y - y0 - oz * s) / f];
      P.at = (x, h, z) => ({ X: P.cx + x * s, Y: y0 + (z - h * SQUASH) * s, s });
      P.hit = (face, X, Y) => face === 'floor' ? [(X - P.cx) / s, (Y - y0) / s] : [-AWAY, 0];
    } else {
      const back = view === 'back', eye = back ? EYE : 170, floor = slim || !base.slim ? room - 8 : room * 0.5 + EAVE * s * 0.5;
      P.hor = floor - eye * s;
      const O = back ? [0, eye, HEADON] : [view === 'left' ? HEADON - HALF : HALF - HEADON, eye, DEEP / 2];
      camera(P, O, back ? [1, 0, 0] : [0, 0, view === 'left' ? -1 : 1], back ? [0, 0, -1] : [view === 'left' ? -1 : 1, 0, 0], s * HEADON);
    }
    const X = (x, z) => P.at(x, 0, z).X; P.X = X; P.Y = (h, z) => P.at(0, h, z).Y; P.s = z => P.at(0, 0, z).s;
    P.boxes = boxesOf(view); P.surf = trace;
    const p = P.at(WINDOW.x, WINDOW.y1, 0), q = P.at(WINDOW.x, WINDOW.y0, 0), m = P.at(WINDOW.x + 26, 196, 0);
    P.pane = [Math.min(p.Y, q.Y), Math.max(p.Y, q.Y) + 0.1, view === 'back' ? m.X : -AWAY, m.Y]; P.ground = view === 'floor' ? H * 1.4 : P.hor + 6;
    return P;
  }

  /* ---------- What is behind a point ----------
     X, Y in units. Fills Q: kind, x, h, z and which way it faces (nx, ny, nz) */

  const Q = { kind: 0, x: 0, h: 0, z: 0, nx: 0, ny: 0, nz: 1, u: 0 };
  const is = (kind, x, h, z, nx, ny, nz) => { Q.kind = kind; Q.x = x; Q.h = h; Q.z = z; Q.nx = nx; Q.ny = ny; Q.nz = nz; Q.u = 0; Q.along = undefined; };
  const arch = (d, half, high) => { const top = high - half * 0.42; return h => h < top || Math.pow(d / half, 2) + Math.pow((h - top) / (half * 0.42), 2) < 1; };

  /* Under the open sky: a floor that goes on to the front, and around it a fence, a
     hedge or the wall of the house, each as high as it is. Over them the land */
  const highOf = side => OPEN[side].h, skyward = () => (Q.kind = SKY, Q);
  function surfOpen(P, X, Y) {
    const dx = X - P.cx, s0 = P.s0, x0 = dx / s0, h0 = EYE - (Y - P.hor) / s0, side = dx < 0 ? 'left' : 'right';
    if (Math.abs(x0) <= HALF && h0 >= 0) { if (WOL.Sunny.stands(OPEN.back, x0 + HALF, h0)) return is(BACK, x0, h0, 0, 0, 0, 1), Q; return skyward(); }
    if (Y > P.hor + 1e-6) { const z = P.zOf(Y), x = dx / P.s(z); if (Math.abs(x) <= HALF && z >= 0) return groundAt(x, z, P); }
    const sw = Math.abs(dx) / HALF, hw = EYE - (Y - P.hor) / sw;
    if (sw > s0 && hw >= 0 && WOL.Sunny.stands(OPEN[side], P.D - 231 * P.k / sw, hw)) return is(SIDE, dx < 0 ? -HALF : HALF, hw, P.D - 231 * P.k / sw, dx < 0 ? 1 : -1, 0, 0.12), Q;
    return skyward();
  }
  // The floor, or the water in it: that lies a little lower, so at the far edge the tiles of its wall can be seen
  const DIP = 13;
  function groundAt(x, z, P) {
    if (!POOL || x < POOL.x0 || x > POOL.x1 || z < POOL.z0 || z > POOL.z1) return is(FLOOR, x, 0, z, 0, 1, 0), Q;
    const O = P.O, k = O ? (O[1] + DIP) / O[1] : 1, xx = O ? O[0] + (x - O[0]) * k : x, zz = O ? O[2] + (z - O[2]) * k : z;
    if (P.view !== 'floor' && zz < POOL.z0) return is(SLAB, x, -DIP * (z - POOL.z0) / Math.max(1, z - zz), z, 0, 0.3, 1), Q.u = 7, Q;
    return is(WATER, clamp(xx, POOL.x0, POOL.x1), 0, clamp(zz, POOL.z0, POOL.z1), 0, 1, 0), Q;
  }
  const paned = (a, h, w) => { const v = a / w - Math.floor(a / w), e = Math.min(v, 1 - v) * w, g = h / 74 - Math.floor(h / 74), i = Math.min(g, 1 - g) * 74; return e > 3 && i > 3 && h > 34; };      // a pane of the glass house, or its frame

  function surf(P, X, Y) {
    if (OPEN) return surfOpen(P, X, Y);
    const dx = X - P.cx, s1 = P.s1, x1 = dx / s1, h1 = EYE - (Y - P.hor) / s1, r1 = roofAt(x1);
    // The cut through walls, roof and ground, right at the front
    if (h1 < 0 || Math.abs(x1) > HALF || h1 > r1) {
      const ax = Math.abs(x1), over = h1 - r1;
      if (h1 < -26 + 10 * fbm2(X * 0.03, 2.2, 3) - Math.max(0, ax - HALF - WALL) * 0.02) return is(LAND, x1, h1, DEEP, 0, 1, 0.4), Q.u = 1, Q;
      const eaves = HALF + WALL + 26;
      if (over > 0 && ax < eaves) {
        const snow = SUN ? 24 : 25 + 9 * noise2(x1 * 0.012, 4) + 4 * noise2(x1 * 0.05, 8), edge = smooth(eaves, eaves - 16, ax);
        if (over < 15) return is(CUT, x1, over, DEEP, 0, -1, 0.5), Q.u = 1, Q;
        if (over < 15 + snow * edge) return is(LAND, x1, (over - 15) / (snow * edge + 0.01), DEEP, x1 > 0 ? 0.5 : -0.5, 1, 0.2), Q.u = 2, Q;
        return Q.kind = SKY, Q;
      }
      if (h1 < 0 && ax < HALF + WALL) return is(CUT, x1, -h1, DEEP, 0, 0, 1), Q.u = 3, Q;
      if (ax < HALF + WALL) return is(CUT, x1, h1, DEEP, 0, 0, 1), Q.u = 2, Q;
      return Q.kind = SKY, Q;
    }
    // The beam across the room, with a post up to the ridge
    const sb = P.s(BEAM.z), bx = dx / sb, bh = EYE - (Y - P.hor) / sb;
    if (Math.abs(bx) < HALF && bh < roofAt(bx)) {
      if (bh > BEAM.y0 && bh < BEAM.y1) return is(BEAMK, bx, bh, BEAM.z, 0, bh < BEAM.y0 + 3 ? -0.8 : 0, 1), Q;
      if (Math.abs(bx) < 9 && bh >= BEAM.y1) return is(BEAMK, bx, bh, BEAM.z - 2, bx / 9, 0, 1), Q.u = 1, Q;
      const brace = Math.abs(Math.abs(bx) - (bh - BEAM.y1) * 1.05 - 14);
      if (bh >= BEAM.y1 && brace < 9) return is(BEAMK, bx, bh, BEAM.z - 4, 0, 0, 1), Q.u = 2, Q;
    }
    // The fireplace stands a little into the room
    const sf = P.s(FIRE.z), fx = dx / sf - FIRE.x, fh = EYE - (Y - P.hor) / sf, af = Math.abs(fx);
    if (fh >= 0 && fh < roofAt(fx + FIRE.x) + 14) {
      if (fh > FIRE.mantel - 11 && fh < FIRE.mantel && af < FIRE.over) return is(MANTEL, fx + FIRE.x, fh, FIRE.z + 12, 0, fh > FIRE.mantel - 4 ? 0.7 : 0, 0.8), Q;
      if (fh < FIRE.mantel ? af < FIRE.half : af < 66 - smooth(FIRE.mantel, 260, fh) * 8) {
        if (af < FIRE.open && arch(fx, FIRE.open, FIRE.high)(fh)) return is(BOX, fx, fh, 6, 0, 0, 1), Q;
        return is(STONE, fx + FIRE.x, fh, FIRE.z - (fh < FIRE.mantel ? 0 : 10), 0, 0, 1), Q;
      }
    }
    // The plane of the ceiling, seen from below between back wall and front
    const sc = (PITCH * Math.abs(dx) + P.hor - Y) / (RIDGE - EYE || 1);
    const s0 = P.s0, x0 = dx / s0, h0 = EYE - (Y - P.hor) / s0;
    if (Math.abs(x0) <= HALF && h0 >= 0 && h0 <= roofAt(x0)) {
      const dxw = Math.abs(x0 - WINDOW.x), dxd = x0 - DOOR.x;
      if (dxw < WINDOW.half + 9 && h0 > WINDOW.y0 - 9 && h0 < WINDOW.y1 + 9) {
        const bar = Math.min(Math.abs(dxw), Math.abs(h0 - (WINDOW.y0 + WINDOW.y1) / 2 - 12));
        if (dxw < WINDOW.half && h0 > WINDOW.y0 && h0 < WINDOW.y1 && bar > 2.6) return Q.kind = PANE, Q.x = x0, Q.h = h0, Q;
        return is(FRAME, x0, h0, bar <= 2.6 && dxw < WINDOW.half ? 1 : 5, 0, 0, 1), Q;
      }
      if (dxw < WINDOW.half + 17 && h0 > WINDOW.y0 - 17 && h0 <= WINDOW.y0 - 9) return is(FRAME, x0, h0, 14, 0, 0.6, 0.8), Q.u = 1, Q;
      if (Math.abs(dxd) < DOOR.half + 8 && h0 < DOOR.high + 8) {
        if (Math.abs(dxd) < DOOR.half && h0 < DOOR.high) return is(DOORK, dxd, h0, 3, 0, 0, 1), Q;
        return is(FRAME, x0, h0, 6, 0, 0, 1), Q;
      }
      if (GLASS && paned(x0 + HALF, h0, HALF / 3)) return Q.kind = PANE, Q.x = x0, Q.h = h0, Q;
      return is(BACK, x0, h0, 0, 0, 0, 1), Q;
    }
    if (Y > P.hor + EYE * s0 - 1e-6) {
      const z = P.zOf(Y), x = dx / P.s(z);
      if (Math.abs(x) <= HALF) return Math.abs(x - FIRE.x) < FIRE.half + 12 && z < FIRE.z + 40 ? is(SLAB, x, 0, z, 0, 1, 0) : is(FLOOR, x, 0, z, 0, 1, 0), Q;
    }
    const sw = Math.abs(dx) / HALF, hw = EYE - (Y - P.hor) / sw;
    if (GLASS && sw > s0) { const z = P.D - 231 * P.k / sw; if (hw < EAVE && paned(z, hw, 92)) return Q.kind = PANE, Q.x = dx < 0 ? -HALF : HALF, Q.h = hw, Q; }
    if (sw > s0 && hw < EAVE) return is(SIDE, dx < 0 ? -HALF : HALF, hw, P.D - 231 * P.k / sw, dx < 0 ? 1 : -1, 0, 0.12), Q;
    const s = clamp(sc, s0, s1);
    if (GLASS) { const x = dx / s, z = P.D - 231 * P.k / s, v = (x + HALF) / (HALF / 3), a = Math.abs(v - Math.round(v)) * HALF / 3, b = Math.abs(z / 92 - Math.round(z / 92)) * 92; if (a > 3.5 && b > 5) return Q.kind = PANE, Q.x = x, Q.h = EAVE, Q; }
    return is(CEIL, dx / s, EYE - (Y - P.hor) / s, P.D - 231 * P.k / s, dx < 0 ? 0.46 : -0.46, -0.9, 0.2), Q;
  }

  /* The same for the other views: follow the line of sight until it meets
     something. Only what faces us counts, so walls between us and the room
     are not there */
  function boxesOf(view) {
    const out = [], cut = view === 'floor' ? EAVE : 1e4, add = (kind, x0, x1, h0, h1, z0, z1) => out.push({ kind, a: [x0, h0, z0], b: [x1, Math.min(h1, cut), z1] });
    if (!FIRE.none) { add(STONE, FIRE.x - FIRE.half, FIRE.x + FIRE.half, 0, FIRE.mantel - 5, 0, FIRE.z); add(MANTEL, FIRE.x - FIRE.over, FIRE.x + FIRE.over, FIRE.mantel - 11, FIRE.mantel, 0, FIRE.z + 12); add(STONE, FIRE.x - 61, FIRE.x + 61, FIRE.mantel, roofAt(FIRE.x) + 40, 0, FIRE.z - 10); }
    if (!BEAM.none && view === 'back') { add(BEAMK, -HALF, HALF, BEAM.y0, BEAM.y1, BEAM.z - 10, BEAM.z); add(BEAMK, -9, 9, BEAM.y1, RIDGE, BEAM.z - 9, BEAM.z - 2); }
    if (view !== 'floor' && !OPEN) for (const s of view === 'back' ? [-1, 1] : [SIDES[view]]) add(POST, s < 0 ? -HALF - WALL : HALF, s < 0 ? -HALF : HALF + WALL, -24, EAVE + 8, DEEP, DEEP + 17);
    return out;
  }
  function wallAt(x, h) {                              // a point of the back wall: window, door, or the wall itself
    const dw = Math.abs(x - WINDOW.x), dd = x - DOOR.x;
    if (dw < WINDOW.half + 9 && h > WINDOW.y0 - 17 && h < WINDOW.y1 + 9) {
      if (h <= WINDOW.y0 - 9) return is(FRAME, x, h, 14, 0, 0.6, 0.8), Q.u = 1, Q;
      const bar = Math.min(dw, Math.abs(h - (WINDOW.y0 + WINDOW.y1) / 2 - 12));
      if (dw < WINDOW.half && h > WINDOW.y0 && h < WINDOW.y1 && bar > 2.6) return Q.kind = PANE, Q.x = x, Q.h = h, Q;
      return is(FRAME, x, h, 5, 0, 0, 1), Q;
    }
    if (Math.abs(dd) < DOOR.half + 8 && h < DOOR.high + 8) return Math.abs(dd) < DOOR.half && h < DOOR.high ? is(DOORK, dd, h, 3, 0, 0, 1) : is(FRAME, x, h, 6, 0, 0, 1), Q;
    if (GLASS && paned(x + HALF, h, HALF / 3)) return Q.kind = PANE, Q.x = x, Q.h = h, Q;
    return is(BACK, x, h, 0, 0, 0, 1), Q;
  }
  function trace(P, X, Y) {
    const O = P.O, d = P.ray(X, Y), above = P.view === 'floor'; let t = 1e9, what = '', box = null, axis = 0;
    const p = k => [O[0] + d[0] * k, O[1] + d[1] * k, O[2] + d[2] * k];
    const plane = (k, name, ok) => { if (k > 0 && k < t && ok(...p(k))) { t = k; what = name; } };
    // From the side the back wall goes on towards us, to the edge of the picture
    const from = SIDES[P.view] || 0;
    if (d[2] < 0) plane(-O[2] / d[2], 'back', (x, h) => (from ? x * from <= HALF : Math.abs(x) <= HALF) && h >= 0 && h <= (OPEN ? WOL.Sunny.stands(OPEN.back, x + HALF, h) ? 1e4 : -1 : above || Math.abs(x) > HALF ? EAVE : roofAt(x)));
    if (d[0]) plane((Math.sign(d[0]) * HALF - O[0]) / d[0], 'side', (x, h, z) => z >= 0 && z <= DEEP && h >= 0 && (OPEN ? WOL.Sunny.stands(OPEN[x < 0 ? 'left' : 'right'], z, h) : h <= EAVE));
    if (d[1] < 0) {
      plane(-O[1] / d[1], 'floor', (x, h, z) => Math.abs(x) <= HALF && z >= 0 && z <= DEEP);
      if (above && !OPEN) plane((EAVE - O[1]) / d[1], 'cut', (x, h, z) => Math.abs(x) <= HALF + WALL && z >= -WALL && z <= DEEP && (Math.abs(x) > HALF || z < 0));
    }
    if (!above && !OPEN) for (const s of [-1, 1]) { const q = d[1] + s * PITCH * d[0]; if (q > 0) plane((RIDGE - s * PITCH * O[0] - O[1]) / q, 'roof', (x, h, z) => x * s >= 0 && Math.abs(x) <= HALF && z >= 0 && z <= DEEP); }
    for (const b of P.boxes) {
      let lo = 0, hi = 1e9, ax = -1;
      for (let i = 0; i < 3 && lo < hi; i++) {
        if (Math.abs(d[i]) < 1e-9) { if (O[i] < b.a[i] || O[i] > b.b[i]) hi = -1; continue; }
        const u = (b.a[i] - O[i]) / d[i], v = (b.b[i] - O[i]) / d[i], n = Math.min(u, v);
        if (n > lo) { lo = n; ax = i; } hi = Math.min(hi, Math.max(u, v));
      }
      if (ax >= 0 && lo < hi && lo < t + 1e-3 && (b.kind !== BEAMK || O[1] + d[1] * lo < roofAt(O[0] + d[0] * lo))) { t = lo; what = 'box'; box = b; axis = ax; }
    }
    if (!what) {
      if (OPEN && !above) return skyward(); if (d[1] < 0) { const k = (-24 - O[1]) / d[1]; if (k < 60000) { const q = p(k); return is(LAND, q[0], q[1], DEEP, 0, 1, 0.4), Q.u = 1, Q; } }
      return Q.kind = SKY, Q;
    }
    const [x, h, z] = p(t);
    if (what === 'back') {
      const w = wallAt(x, h); if (!SUN || !from || w.kind > PANE || d[1] >= 0) return w;
      const k = (-24 - O[1]) / d[1]; if (k > 60000) return w; const g = p(k); return is(LAND, g[0], g[1], DEEP, 0, 1, 0.4), Q.u = 1, Q;      // from the side: the meadow outside
    }
    if (what === 'side' && GLASS && paned(z, h, 92)) return Q.kind = PANE, Q.x = x, Q.h = h, Q;
    if (what === 'side') return is(SIDE, x < 0 ? -HALF : HALF, h, z, x < 0 ? 1 : -1, 0, 0.12), Q;
    if (what === 'floor' && POOL) return groundAt(x, z, P);
    if (what === 'floor') return Math.abs(x - FIRE.x) < FIRE.half + 12 && z < FIRE.z + 40 ? is(SLAB, x, 0, z, 0, 1, 0) : is(FLOOR, x, 0, z, 0, 1, 0), Q;
    if (what === 'cut') return is(CUT, x, z, DEEP, 0, 1, 0), Q.u = 4, Q;
    if (what === 'roof') return is(CEIL, x, h, z, x < 0 ? 0.46 : -0.46, -0.9, 0.2), Q;
    const n = [0, 0, 0]; n[axis] = -Math.sign(d[axis]);
    if (box.kind === STONE && above && axis === 1) return is(CUT, x, z, DEEP, 0, 1, 0), Q.u = 5, Q;
    if (box.kind === STONE && axis === 2 && h < FIRE.mantel) { const fx = x - FIRE.x; if (Math.abs(fx) < FIRE.open && arch(fx, FIRE.open, FIRE.high)(h)) return is(BOX, fx, h, 6, 0, 0, 1), Q; }
    is(box.kind, x, h, z, n[0], n[1], n[2]);
    if (box.kind === BEAMK && box.b[0] < 20) Q.u = 1;
    if (axis === 0 && box.kind === STONE) Q.along = FIRE.x + n[0] * (FIRE.open + 20) + z;       // the side of the chimney: its stones follow the depth
    return Q;
  }

  /* ---------- Materials: colours in plain white light ---------- */

  // What covers the walls and the floor of this room now: ids of js/engine/covers.js, or nothing
  let SKIN = {};
  const PAPER = 0.8, paperTop = kind => kind === BACK && !BEAM.none ? BEAM.y0 : EAVE;
  // Hers, or else what the room comes with
  const papers = covers => { const o = {}, own = ROOMQ.own || {}; for (const k of ['back', 'left', 'right', 'floor', 'trim']) { const id = covers[k] || own[k]; if (id && WOL.Covers.has(id)) o[k] = id; } return o; };
  // Paper, skirting and rail. false: there is none, the wall shows its own wood
  function dress(kind, x, h, along) {
    const top = Math.min(paperTop(kind), kind === BACK && PITCH ? roofAt(x) : 1e9), id = SKIN[kind === BACK ? 'back' : x < 0 ? 'left' : 'right'], trim = SKIN.trim;
    if (h > top) return false;
    if (trim && (h < 14 || id && h > top - 9)) { WOL.Covers.color(trim, along, h < 14 ? h : (top - h) * 1.5, C); C[0] *= PAPER; C[1] *= PAPER; C[2] *= PAPER; return true; }
    if (!id) return false;
    if (!trim && h > top - 5) { set(PINE, 0.9); return true; }
    WOL.Covers.color(id, along, h, C); C[0] *= PAPER; C[1] *= PAPER; C[2] *= PAPER;
    return true;
  }

  const C = [0, 0, 0];
  const set = (c, l) => { C[0] = c[0] * l; C[1] = c[1] * l; C[2] = c[2] * l; };
  const H = Color.hex, LOG = [H('#ad7f58'), H('#96694a'), H('#bd8f62')], PLANK = [H('#8c5a3c'), H('#7a4c34'), H('#9a6745')], SOFFIT = [H('#7f5340'), H('#8d5f47')], BEAMC = H('#7d5440'), PINE = H('#c99468');
  const ROCK = [H('#8b8291'), H('#a1959c'), H('#766c80'), H('#97857f')], SOOT = H('#3a2a2c'), TRIM = H('#d9b28c'), TEAL = H('#5d8580'), SNOW = H('#dbe7ff'), SHADE = H('#7f95d8');

  // Stones of different sizes: the nearest of a scattered set of centres, and how far the joint is
  const ST = { id: 0, edge: 0, dx: 0, dy: 0 };
  function stones(x, y, w, h) {
    const v = y / h, j = Math.floor(v); let best = 9, next = 9;
    for (let r = j - 1; r <= j + 1; r++) {
      const u = x / w + (r & 1) * 0.5, i = Math.floor(u);
      for (let c = i - 1; c <= i + 1; c++) {
        const px = c + 0.5 + (hash2(c * 3 + 1, r) - 0.5) * 0.62, py = r + 0.5 + (hash2(c, r * 3 + 7) - 0.5) * 0.5, ex = u - px, ey = v - py, d = Math.sqrt(ex * ex * 0.9 + ey * ey);
        if (d < best) { next = best; best = d; ST.id = hash2(c, r); ST.dx = ex; ST.dy = ey; } else if (d < next) next = d;
      }
    }
    ST.edge = next - best;
  }

  function paint(q, X, Y) {
    const { h, z, u } = q, x = q.along === undefined ? q.x : q.along;
    if (SUN && WOL.Sunny.paint(q, x, X, Y, C, { open: OPEN, pool: POOL, glass: GLASS, HALF, DEEP, EAVE, RIDGE, WALL, DIP, roofAt, WINDOW, DOOR, wood: !!ROOMQ.wood, skin: SKIN })) return;
    switch (q.kind) {
      case BACK: case SIDE: {
        if (dress(q.kind, x, h, q.kind === BACK ? x + HALF : z)) break;
        // Round logs, one on the other
        const along = q.kind === BACK ? x : z * 1.0 + 900, n = Math.floor(h / 21), v = h / 21 - n, c = LOG[hash1(n * 5 + (q.kind === SIDE ? 40 : 3)) * 3 | 0];
        const round = 0.5 + 0.56 * Math.pow(Math.sin(Math.PI * clamp(v * 0.94 + 0.03, 0, 1)), 0.55) + 0.12 * (v - 0.5);
        const grain = 0.1 * noise2(along * 0.018 + n * 9, h * 0.42) + 0.07 * noise2(along * 0.07 + n * 5, h * 1.2);
        const kx = (along + n * 137) / 120, ki = Math.floor(kx), kd = Math.hypot((kx - ki - 0.2 - 0.6 * hash2(ki, n)) * 120, (v - 0.5) * 34), knot = hash2(ki, n + 50) < 0.35 ? smooth(9, 3, kd) * 0.3 : 0;
        set(c, (v < 0.085 ? 0.34 : round) * (1 + grain) - knot);
        break;
      }
      case FLOOR: {
        if (SKIN.floor) { WOL.Covers.color(SKIN.floor, x, z, C); C[0] *= 0.86; C[1] *= 0.86; C[2] *= 0.86; break; }
        const n = Math.floor(x / 23), v = x / 23 - n, len = 170, zz = z + hash1(n * 7 + 3) * len, b = Math.floor(zz / len), c = PLANK[hash2(n, b) * 3 | 0];
        const seam = v < 0.075 || zz - b * len < 3.4 ? 0.5 : 1;
        set(c, seam * (0.98 + 0.13 * noise2(x * 0.16, z * 0.012 + n * 3) + 0.08 * noise2(x * 0.5, z * 0.03) + 0.1 * (hash2(n, b + 9) - 0.5)));
        break;
      }
      case CEIL: {
        const up = Math.abs(x), n = Math.floor(up / 19), v = up / 19 - n, raf = ((z + 18) / 78) % 1;
        if (raf > 0.02 && raf < 0.21) { set(BEAMC, (raf < 0.055 ? 0.62 : 1.06) + 0.12 * noise2(up * 0.03, z)); break; }
        set(SOFFIT[hash1(n + 9) * 2 | 0], (v < 0.1 ? 0.5 : 0.96) * (raf < 0.32 ? 0.78 : 1) + 0.09 * noise2(up * 0.4, z * 0.02 + n * 3));
        break;
      }
      case BEAMK: {
        const t = u ? h : x, w = u ? x / 9 : (h - BEAM.y0) / (BEAM.y1 - BEAM.y0) * 2 - 1;
        if (u === 2) { set(BEAMC, 0.95 + 0.16 * noise2(x * 0.05, h * 0.05)); break; }
        set(BEAMC, (u ? 0.95 - 0.15 * w * w : 0.96 - 0.3 * smooth(0.5, 0.95, w) + 0.42 * smooth(-0.55, -0.9, w)) + 0.17 * noise2(t * 0.02, w * 2.2 + 7) + 0.08 * noise2(t * 0.11, w * 5));
        if (!u && Math.abs(Math.abs(x) - 16) < 1.6) set(BEAMC, 0.5);
        break;
      }
      case STONE: {
        const up = h > FIRE.mantel; stones(x, h, up ? 30 : 32, up ? 17 : 18);
        const c = ROCK[ST.id * 4 | 0], key = !up && Math.abs(x - FIRE.x) < FIRE.open + 13 && h < FIRE.high + 13;
        if (key) {
          // A ring of cut stones around the opening
          const a = h > FIRE.high - 25 ? Math.atan2(h - FIRE.high + 25, x - FIRE.x) / Math.PI * 9 : h / 18, f = a - Math.floor(a);
          set(ROCK[1], (f < 0.1 ? 0.45 : 1.02) + 0.14 * noise2(x * 0.09, h * 0.09)); break;
        }
        set(c, ST.edge < 0.09 ? 0.4 : (0.92 - ST.dx * 0.28 + ST.dy * 0.36) * (0.95 + 0.16 * noise2(x * 0.14, h * 0.14) + 0.1 * (ST.id * 7 % 1 - 0.5)));
        break;
      }
      case BOX: {
        // Sooty bricks; darker towards the edges, which lie in front
        const r = Math.floor(h / 10), b = (x + (r & 1) * 12) / 24, f = b - Math.floor(b), v = h / 10 - r, rim = Math.min(FIRE.open - Math.abs(x), FIRE.high - h);
        set(SOOT, (f < 0.07 || v < 0.13 ? 0.55 : 1) * (0.35 + 0.75 * smooth(0, 20, rim)) * (1.1 - h / 150));
        break;
      }
      case SLAB: { const n = Math.floor((x - FIRE.x + 110) / 44), v = (x - FIRE.x + 110) / 44 - n; set(ROCK[(n * 7 + 12) % 4], (v < 0.05 || z > FIRE.z + 36.5 ? 0.52 : 1) + 0.15 * noise2(x * 0.06, z * 0.1)); break; }
      case MANTEL: set(PINE, (h > FIRE.mantel - 4 ? 1.08 : 0.82) + 0.14 * noise2(x * 0.025, h * 0.5)); break;
      case FRAME: { const side = Math.abs(x - (x < -100 ? DOOR.x : WINDOW.x)); set(TRIM, (u ? 1 : 0.86 + 0.08 * (side % 4 > 2 ? 1 : 0)) + 0.1 * noise2(x * 0.1, h * 0.1)); break; }
      case DOORK: {
        // Painted boards, two iron bands, a small round window high up
        const n = Math.floor((x + DOOR.half) / 16), v = (x + DOOR.half) / 16 - n, eye = Math.hypot(x, h - 158);
        if (eye < 15) { q.kind = Math.abs(x) < 1.6 || Math.abs(h - 158) < 1.6 ? DOORK : PANE; q.x = x + DOOR.x; q.h = h; if (q.kind === DOORK) set(TRIM, 0.9); break; }
        if (eye < 20) { set(TRIM, 0.95 + 0.012 * (h - 158)); break; }
        if (Math.hypot(x - 36, h - 98) < 4.4) { set(H('#f0c26a'), 1.15); break; }
        const band = Math.abs(h - 48) < 5 || Math.abs(h - 122) < 5;
        if (band && x < 28) { set(H('#54505e'), (Math.abs(x % 16) < 2.5 ? 1.5 : 1)); break; }
        set(TEAL, (v < 0.09 ? 0.55 : 0.95) + 0.13 * noise2(x * 0.3, h * 0.02 + n * 5) - (h < 14 ? 0.14 : 0));
        break;
      }
      case CUT: {
        if (u === 4) { set(PINE, 0.62 + 0.16 * noise2(Math.abs(x) > HALF ? h * 0.03 : x * 0.03, (Math.abs(x) > HALF ? x : h) * 0.35)); break; }      // the walls from above: x, and h = depth
        if (u === 5) { stones(x, h, 28, 20); set(ROCK[ST.id * 4 | 0], ST.edge < 0.1 ? 0.35 : 0.8); break; }
        if (u === 1) { set(PINE, h < 1.6 || h > 13 ? 0.55 : 0.9 + 0.14 * noise2(x * 0.04, h * 0.3)); break; }           // the roof, sawn through
        if (u === 3) { if (h < 12) { const n = x / 23; set(PINE, (n - Math.floor(n) < 0.08 ? 0.5 : 0.92) * (h < 1.4 ? 1.15 : 0.9)); } else { stones(x, h, 40, 17); set(ROCK[ST.id * 4 | 0], ST.edge < 0.09 ? 0.35 : 0.7 - ST.dx * 0.2 - ST.dy * 0.2); } break; }
        // The ends of the logs, with their rings
        const n = Math.floor(h / 21), v = (h / 21 - n - 0.5) * 21, w = Math.abs(x) - HALF - WALL / 2, d = Math.hypot(w * 0.86, v);
        set(PINE, d > 10.2 ? 0.3 : d > 8.6 ? 0.56 : 0.92 + 0.13 * Math.sin(d * 1.9 + n) - 0.02 * v);
        break;
      }
      case LAND: {
        if (u === 2) { const l = smooth(-0.1, 0.75, h) , c = mix3(SHADE, SNOW, l); set(c, 0.92 + 0.1 * noise2(X * 0.1, Y * 0.2)); break; }        // snow on the roof
        const l = clamp(0.5 + 0.5 * fbm2(X * 0.035, Y * 0.12, 3) + 0.25 * smooth(-90, -26, h), 0, 1); set(mix3(SHADE, SNOW, l), 0.94);
        break;
      }
      default: set(PINE, 0.86 + 0.16 * noise2((x + z) * 0.09, h * 0.02));
    }
  }

  /* Trees around the house, and the valley behind the window. Both are part
     of the night outside: lit by it, not by the lamps in the room. */
  function pine(c, x, y, h, dark, seed) {
    const w = h * 0.27, tint = (l) => 'rgb(' + [lerp(34, 150, l), lerp(52, 176, l), lerp(96, 232, l)].map(v => Math.round(v * dark)).join(',') + ')';
    c.fillStyle = tint(0.05); c.fillRect(x - h * 0.018, y - h * 0.1, h * 0.036, h * 0.12);
    for (let i = 0; i < 8; i++) {
      const v = i / 8, yy = y - h * (0.08 + 0.86 * (1 - v) * 0.98) + h * 0.07, r = w * (0.16 + 0.84 * v) * (0.86 + 0.28 * hash1(seed + i * 3)), d = h * 0.15, lean = (hash1(seed + i) - 0.5) * r * 0.2;
      c.fillStyle = tint(0.1 + 0.12 * v); c.beginPath(); c.moveTo(x, yy - d); c.quadraticCurveTo(x + r * 0.5, yy - d * 0.1, x + r + lean, yy + d * 0.5); c.quadraticCurveTo(x, yy + d * 0.2, x - r + lean, yy + d * 0.5); c.quadraticCurveTo(x - r * 0.5, yy - d * 0.1, x, yy - d); c.fill();
      c.fillStyle = tint(0.92); c.beginPath(); c.moveTo(x, yy - d); c.quadraticCurveTo(x - r * 0.45, yy - d * 0.15, x - r * 0.95 + lean, yy + d * 0.4); c.quadraticCurveTo(x - r * 0.4, yy + d * 0.05, x + r * 0.1, yy - d * 0.25); c.fill();
      if (i % 2) { c.fillStyle = tint(0.6); c.beginPath(); c.ellipse(x + r * 0.45, yy + d * 0.12, r * 0.34, d * 0.13, 0.35, 0, 7); c.fill(); }
    }
  }

  function outdoors(S, P) {
    const cols = P.cols, T = S.painter(cols, P.rows), ground = P.Y(-22, DEEP), W = WINDOW;
    const wx0 = P.X(W.x - W.half, 0), wx1 = P.X(W.x + W.half, 0), wy0 = P.Y(W.y1, 0), wy1 = P.Y(W.y0, 0), ww = wx1 - wx0, wh = wy1 - wy0;
    if (P.view === 'floor') { T.paint(() => {}); return T.sub; }
    if (SUN) { WOL.Sunny.land(T, P, { open: OPEN || GLASS, view: ROOMQ.view, HALF, DEEP, WALL, WINDOW, ground, hor: P.hor }); return T.sub; }
    if (P.view === 'left' || P.view === 'right') {
      // Beside the open front stand a few firs
      const side = P.view === 'left' ? -1 : 1, x0 = P.at(side * HALF, 0, DEEP + 20).X;
      T.paint(c => { for (let i = 8; i >= 0; i--) pine(c, x0 + side * (10 + i * 12 + 7 * hash1(i + 4)) * P.s0 * 2.1, P.hor + (10 + 26 * hash1(i * 3)) * P.s0, (150 + 130 * hash1(i * 7 + 2)) * P.s0, 0.46 + 0.05 * (i % 5), i * 13 + side); }, { fill: 0.9 });
      return T.sub;
    }
    T.paint(c => {
      const edge = P.X(HALF + WALL, DEEP);
      for (const side of [-1, 1]) for (let i = 0; i < 9; i++) {
        const h = (62 + 46 * hash1(i * 7 + side + 5)) * P.k, x = P.cx + side * (edge - P.cx - 26 * P.k + i * 9 * P.k + 8 * hash1(i + 3) * P.k);
        pine(c, x, ground + 1 + 2 * hash1(i), h * (0.62 + 0.055 * i), 0.5 + 0.045 * i, i * 11 + side);
      }
      // Through the window: mountains, a frozen lake, dark firs in front
      c.save(); c.beginPath(); c.rect(wx0, wy0, ww, wh); c.clip(); c.translate(wx0, wy0); c.scale(ww, wh);
      const poly = (pts, f) => { c.fillStyle = f; c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath(); c.fill(); };
      poly([[-0.1, 0.74], [0.02, 0.6], [0.12, 0.64], [0.3, 0.4], [0.4, 0.5], [0.47, 0.46], [0.62, 0.66], [0.74, 0.53], [0.86, 0.6], [1.1, 0.42], [1.1, 0.8], [-0.1, 0.8]], '#6f86c8');
      poly([[0.3, 0.4], [0.4, 0.5], [0.36, 0.56], [0.42, 0.66], [0.33, 0.62], [0.3, 0.74], [0.22, 0.6], [0.24, 0.52]], '#d3e0ff');
      poly([[0.3, 0.4], [0.24, 0.52], [0.18, 0.6], [0.22, 0.75], [0.3, 0.74]], '#a9bff0');
      poly([[0.74, 0.53], [0.8, 0.58], [0.77, 0.63], [0.82, 0.7], [0.72, 0.68], [0.68, 0.6]], '#c7d7fc');
      poly([[1.1, 0.42], [0.95, 0.54], [0.97, 0.62], [0.9, 0.7], [1.1, 0.7]], '#b8caf6');
      c.fillStyle = '#4a62a8'; c.fillRect(-0.1, 0.74, 1.2, 0.3);
      c.fillStyle = '#7f9ae0'; c.beginPath(); c.ellipse(0.42, 0.8, 0.42, 0.035, 0, 0, 7); c.fill();
      c.fillStyle = '#e2ebff'; c.beginPath(); c.moveTo(-0.1, 1.1); c.lineTo(-0.1, 0.86); c.bezierCurveTo(0.2, 0.8, 0.4, 0.97, 0.66, 0.9); c.bezierCurveTo(0.8, 0.86, 1, 0.84, 1.1, 0.88); c.lineTo(1.1, 1.1); c.fill();
      c.restore();
      c.save(); c.beginPath(); c.rect(wx0, wy0, ww, wh); c.clip();
      pine(c, wx0 + ww * 0.1, wy0 + wh * 0.95, wh * 0.62, 0.72, 5); pine(c, wx0 + ww * 0.93, wy0 + wh * 0.98, wh * 0.74, 0.66, 23); pine(c, wx0 + ww * 0.77, wy0 + wh * 0.93, wh * 0.4, 0.85, 41);
      c.restore();
    }, { fill: 0.9 });
    return T.sub;
  }

  function bakeShell(S, P) {
    const B = new SubBuffer(P.cols, P.rows, S.atlas), land = outdoors(S, P), a = P.a;
    for (let sy = 0, i = 0; sy < B.h; sy++) for (let sx = 0; sx < B.w; sx++, i++) {
      const X = sx / 2 + 0.25, Y = (sy + 0.5) / 3 * a, q = P.surf(P, X, Y);
      if (q.kind > PANE) paint(q, X, Y);
      if (q.kind <= PANE) {
        if (land.a[i] < 0.06) continue;
        B.r[i] = land.r[i]; B.g[i] = land.g[i]; B.b[i] = land.b[i]; B.a[i] = land.a[i]; continue;
      }
      B.r[i] = Math.max(0, C[0]); B.g[i] = Math.max(0, C[1]); B.b[i] = Math.max(0, C[2]); B.a[i] = 1;
    }
    B.x0 = 0; B.y0 = 0; B.x1 = B.w - 1; B.y1 = B.h - 1;
    const fb = new FrameBuffer(P.cols, P.rows, S.atlas);
    B.resolve(fb, 0, 0, { fill: 0.9, ink: 1.16, grain: 0.3 });

    // Where every cell is: needed for the light, and to know what stands in front of what
    const n = fb.n, M = { kind: new Uint8Array(n), x: new Float32Array(n), h: new Float32Array(n), z: new Float32Array(n), nx: new Float32Array(n), ny: new Float32Array(n), nz: new Float32Array(n) };
    for (let r = 0, i = 0; r < P.rows; r++) for (let c = 0; c < P.cols; c++, i++) {
      const X = c + 0.5, Y = (r + 0.5) * a, q = P.surf(P, X, Y);
      if (q.kind === DOORK) paint(q, X, Y);                              // its little window is part of the paint
      if (q.kind <= PANE) { const sky = q.kind; M.kind[i] = fb.cov[i] > 0.04 || fb.lov[i] > 0.04 ? LAND : sky; M.z[i] = -9; M.x[i] = q.x; M.h[i] = q.h; M.nz[i] = sky === PANE ? 1 : 0; continue; }
      M.kind[i] = q.kind; M.x[i] = q.kind === BOX || q.kind === DOORK ? (q.kind === BOX ? q.x + FIRE.x : q.x + DOOR.x) : q.x; M.h[i] = q.h; M.z[i] = q.z; M.nx[i] = q.nx; M.ny[i] = q.ny; M.nz[i] = q.nz;
      if (q.kind === LAND) { M.z[i] = q.u === 1 ? 400 : 399; M.nz[i] = q.u === 1 ? 0.5 : 0; }
      if (q.kind === CUT) M.z[i] = 390;
    }
    return { fb, M };
  }

  /* ---------- Things ---------- */

  const itemOf = id => { const it = typeof Catalog !== 'undefined' ? Catalog.get(id) || WOL.ItemArt && WOL.ItemArt.partOf(id) : null; return it && it.w && it.on && WOL.ItemArt && WOL.ItemArt.has(id) ? it : null; };

  // Which list is shown: hers, or the first one. Things she does not own (any more) stay out of sight
  function wanted() {
    const own = typeof GameState !== 'undefined' ? GameState.placed(FACE) : null, list = own || HOME, used = {}, out = [];
    for (const e of list) {
      if (!e || !itemOf(e.id)) continue;
      used[e.id] = (used[e.id] || 0) + 1;
      if (typeof GameState !== 'undefined' && used[e.id] > GameState.spare(e.id, FACE)) continue;
      out.push(Object.assign({}, e, { key: String(e.key || 'k' + out.length) }));
    }
    return out.filter(e => e.layer !== 'on' || HOUSE[e.host] || out.some(o => o.key === e.host));
  }

  /* From an entry to a thing in the room: x (middle), h (lower edge), z, and how
     large a centimetre of it is. side: -1 | 1 when it hangs on the left or right
     wall, or stands on something there. show: how this view draws it
       'front' as it is   'bent' in perspective along a side wall   'top' from above
       'ghost' only a hint of it, because it stands before what one looks at   '' not at all */
  const SIDES = { left: -1, right: 1 }, faceOf = e => e.layer === 'wall' ? SIDES[e.surface] ? e.surface : 'back' : e.layer === 'floor' || e.layer === 'rug' ? 'floor' : e.layer === 'ceiling' ? 'ceiling' : 'back';
  function locate(S, e, byKey, bare) {
    const P = S.P, it = itemOf(e.id), T = { e, it, key: e.key, layer: e.layer, x: +e.x || 0, z: 0, h: 0, grow: 1, side: 0, host: null, flip: !!e.flip && it.flip !== false };
    if (e.layer === 'on') {
      const host = HOUSE[e.host] || byKey.get(e.host);
      if (!host) return null;
      T.host = host; T.h = host.h + host.it.h - host.it.surface.y; T.side = host.side || 0;
      if (T.side) { T.z = host.z + T.side * T.x; T.x = host.x - T.side * 2; } else { T.x = host.x + T.x; T.z = host.z + 1.5; }
    } else if (e.layer === 'wall') {
      T.h = +e.y || 0; T.side = SIDES[e.surface] || 0;
      if (T.side) { T.z = clamp(+e.x || 0, 0, DEEP); T.x = T.side * (HALF - (it.surface ? 17 : 3)); }
      else { T.z = it.surface ? 9 : 4; if (inBreast(T.x, T.h, it)) T.z = FIRE.z; }
    }
    else if (e.layer === 'ceiling') { T.z = OPEN ? 34 : BEAM.z + 2; T.h = Math.min(OPEN ? 272 : BEAM.y0 + 7, roofAt(Math.abs(T.x)) - 2) - it.h; }
    else if (e.layer === 'window') {
      const o = it.hole || { x: it.w * 0.2, y: it.h * 0.12, w: it.w * 0.6, h: it.h * 0.7 };
      T.grow = WINDOW.half * 2 / o.w; T.x = WINDOW.x + (it.w / 2 - o.x - o.w / 2) * T.grow; T.h = WINDOW.y1 - (it.h - o.y) * T.grow; T.z = 7;
    } else { T.z = clamp(+e.y || 0, 0, DEEP); T.rug = e.layer === 'rug'; }
    T.s = P.at(T.x, T.h, T.z).s * T.grow; T.show = bare || showOf(P.view, T);
    return T;
  }
  /* Doors hang on the walls like things, but belong to the house: they are never
     in the list of what she placed */
  function doorThing(S, d) {
    const id = d.key, it = { id, w: WOL.Doors.W, h: WOL.Doors.H, on: ['wall'], flip: false, use: 'door' }, side = SIDES[d.wall] || 0;
    WOL.ItemArt.part(id, it, WOL.Doors.draw);
    const T = { e: { id, key: d.key, layer: 'door', surface: d.wall, x: d.at, y: 0 }, it, key: d.key, layer: 'door', door: d, x: side ? side * (HALF - 2) : d.at, z: side ? d.at : 2, h: 0, grow: 1, side, host: null, flip: false };
    T.s = S.P.at(T.x, 0, T.z).s; T.show = S.view === 'room' ? side ? 'bent' : 'front' : S.view === d.wall ? 'front' : '';
    return T;
  }
  function lampThing(S, x, n) {
    const D = WOL.Doors, it = Object.assign({ id: 'house-lamp' }, D.lamp), key = 'lamp' + n; WOL.ItemArt.part(it.id, it, D.drawLamp);
    const z = DEEP * 0.46, T = { e: { id: it.id, key, layer: 'part', surface: 'ceiling', x, y: 0 }, it, key, layer: 'part', x, z, h: roofAt(x) - it.h, grow: 1, side: 0, host: null, flip: false };
    T.s = S.P.at(T.x, T.h, z).s; T.show = S.view === 'room' || S.view === 'back' ? 'front' : '';
    return T;
  }
  const doorSig = d => { const q = WOL.Doors.state(d); return [Math.round(q.open * 10), Math.round(q.fill * 24), q.locked ? 1 : 0, q.covered ? 1 : 0, d.reveal ? Math.round(d.reveal * 16) : 0, q.busy ? 1 : 0, q.flap ? 1 : 0, Math.round(q.swung * 7)].join('-'); };
  const doorLook = T => T.door ? { door: T.door, state: WOL.Doors.state(T.door), reveal: T.door.reveal || 0, sig: doorSig(T.door) } : null;
  // The name on the plate, in real characters; on a side wall it follows the wall
  function plate(S, T, n) {
    if (S.flat) return;                                     // on the finer grid of a film the camera writes them: names()
    const q = WOL.Doors.state(T.door), D = WOL.Doors; if (q.busy && q.open < 0.05) letters(S, T, n, 'OCUPADO', D.SIGN);
    if (!q.covered || T.door.reveal) letters(S, T, n, T.door.name.toUpperCase(), D.PLATE);
  }
  /* Capitals for the signs, painted in dots: where the letters of the room are fine, one of them is too small to be
     read on a door. Always five dots high; four wide where there is room, else three, else four of half the width */
  const CAPS = { wide: { w: 3, A: '25755', B: '65656', C: '34443', D: '65556', E: '74647', F: '74644', G: '34553', H: '55755', J: '11152', K: '55655', L: '44447', M: '57755', N: '65555', O: '25552', P: '65644', Q: '25563', R: '65655', S: '34216', T: '72222', U: '55557', V: '55552', W: '55775', X: '55255', Y: '55222', Z: '71247' },
    slim: { w: 4, A: '699f9', B: 'e9e9e', C: '78887', D: 'e999e', E: 'f8e8f', F: 'f8e88', G: '78b97', H: '99f99', J: '11196', K: '9aca9', L: '8888f', M: '9ff99', N: '9db99', O: '69996', P: 'e9e88', Q: '699b7', R: 'e9ea9', S: '7861e', T: 'e4444', U: '99996', V: '99966', W: '99ff9', X: '99699', Y: 'aa444', Z: 'f168f' } };
  const QUARTERS = Array.from(' ▘▝▀▖▌▞▛▗▚▐▜▄▙▟█').map(glyph), DOT = new Map();
  function dots(S, T, n, text, L, name, half) {
    const P = S.P, fb = S.alb, font = CAPS[name], h = WOL.Doors.H - L.y - L.h * 0.5, mid = P.at(T.x, h, T.z), high = P.a / 2, wall = T.side < 0 ? 'left' : 'right';
    // On a side wall the line of writing runs with the board
    const mids = X => T.show === 'bent' ? P.at(T.x, h, P.hit(wall, X / 2, 0, HALF - Math.abs(T.x))[0]).Y : mid.Y;
    const shape = Array.from(text).map(ch => { const q = ch.normalize('NFD'); return { g: q[0] === 'I' ? '11111' : font[q[0]], w: q[0] === 'I' ? 1 : name === 'slim' && 'TY'.includes(q[0]) ? 3 : font.w, d: q[0] === 'I' ? 1 : font.w, up: q[1] }; });
    const low = shape.some(q => q.up) ? 0.9 : 0;                          // room for an accent
    const len = shape.reduce((s, q) => s + (q.g ? q.w + 1 : 2), -1) * half, x0 = Math.round(mid.X * 2 - len / 2); let x = half === 2 ? x0 & ~1 : x0;
    const w2 = (L.w - 10) / 2, room = T.show === 'bent' ? P.at(T.x, h, T.z + w2).X - P.at(T.x, h, T.z - w2).X : P.at(T.x + w2, h, T.z).X - P.at(T.x - w2, h, T.z).X;
    if (len + 2 > Math.abs(room) * 2) return false;
    DOT.clear();
    const dot = (X, Y, must) => { for (let k = 0; k < half; k++) { const c = X + k >> 1, r = Y >> 1, j = r * P.cols + c; if (!fb.inside(c, r) || S.own[j] !== n) { if (must) return false; continue; } DOT.set(j, DOT.get(j) | 1 << (X + k & 1) + (Y & 1) * 2); } return true; };
    for (const q of shape) {
      if (!q.g) { x += 2 * half; continue; }
      const y0 = Math.round(mids(x + q.w * half / 2) / high - 2.5 + low);
      for (let r = 0; r < 5; r++) for (let c = 0; c < q.w; c++) if (parseInt(q.g[r], 16) >> q.d - 1 - c & 1 && !dot(x + c * half, y0 + r, true)) return false;
      if (q.up) for (const c of q.up === '\u0303' ? name === 'slim' ? [0, 1, 3] : [0, 2] : [q.w >> 1]) dot(x + c * half, y0 - 2);
      x += (q.w + 1) * half;
    }
    for (const [j, m] of DOT) fb.ink(j, QUARTERS[m], 0.2, 0.09, 0.08, 1, 0);
    return true;
  }
  function letters(S, T, n, words, L) {
    if (S.fine > 1.1) for (const w of words.includes(' ') ? [words, words.split(' ')[0]] : [words]) if (dots(S, T, n, w, L, 'slim', 2) || dots(S, T, n, w, L, 'wide', 2) || dots(S, T, n, w, L, 'slim', 1)) return;
    const P = S.P, fb = S.alb, h = WOL.Doors.H - L.y - L.h * 0.5, mid = P.at(T.x, h, T.z), row = Math.floor(mid.Y / P.a) * P.cols, c0 = Math.round(mid.X);
    // Seen from the side a sign is narrow: then it carries only the first word of a long name
    let wide = 0; if (row >= 0) for (let c = Math.max(0, c0 - 30); c < Math.min(P.cols, c0 + 30); c++) if (S.own[row + c] === n) wide++;
    if (words.length > wide && words.includes(' ')) words = words.split(' ')[0];
    const text = Array.from(words), x0 = Math.round(mid.X - text.length / 2);
    text.forEach((ch, i) => {
      if (ch === ' ') return;
      const X = x0 + i, z = T.show === 'bent' ? P.hit(T.side < 0 ? 'left' : 'right', X + 0.5, 0, HALF - Math.abs(T.x))[0] : T.z, r = Math.floor((T.show === 'bent' ? mid.Y : P.at(T.x, h, z).Y) / P.a);
      if (!fb.inside(X, r)) return; const j = r * P.cols + X; if (S.own[j] !== n) return;
      // An accent gets the row above, so that the capital keeps its size. Without a row there, both share one
      const bare = ch.normalize('NFD'), up = j - P.cols, over = bare.length > 1 && r > 0 && S.own[up] === n && h + 9 < WOL.Doors.H;
      if (over) fb.ink(up, glyph(bare[1] === '\u0303' ? '~' : ','), 0.2, 0.09, 0.08, 1, 0);
      fb.ink(j, glyph(over ? bare[0] : ch), 0.2, 0.09, 0.08, 1, 0);
    });
  }
  // What shines by itself: the hearts in the lock, and the warm room behind an open door
  function doorGlow(T, x, y) {
    const q = WOL.Doors.state(T.door), D = WOL.Doors, L = D.LEAF, K = D.LOCK;
    if (T.door.stairs) return 0;
    if (q.open > 0.05 && y > L.y && x > L.x + L.w * Math.max(0.12, Math.cos(q.open * 1.42)) && x < L.x + L.w) return 0.85;
    if (q.locked && q.open < 0.05 && Math.hypot(x - K.x, (y - K.y) * 1.05) < K.r * 0.95 && y > K.y + K.r - K.r * 1.96 * q.fill) return 0.62;
    return 0;
  }
  function showOf(view, T) {
    const base = T.host || T, low = base.layer === 'floor' || base.layer === 'rug';
    if (view === 'room') return T.side && T.layer === 'wall' ? 'bent' : 'front';
    if (view === 'floor') return low ? 'top' : '';
    if (view === 'back') return low ? T.rug ? '' : 'ghost' : T.side ? '' : 'front';
    return T.side === SIDES[view] ? 'front' : low && !T.rug ? 'ghost' : '';
  }
  // Pictures above the fireplace hang on the chimney, which stands forward
  const inBreast = (x, h, it) => Math.abs(x - FIRE.x) + it.w * 0.35 < 72 && h > FIRE.mantel;

  // Along the side walls, from the point where one looks at them
  const RUG = 2.5, thinOf = T => { const w = T.it.w, d = T.host ? w * 0.8 : Math.min(w, 26 + w * 0.3); return d / w; };
  function spriteOf(S, T, t) {
    const k = Math.round(Math.log(T.s) * 90) / 90;                      // a few sizes, not one for every depth
    const o = { flip: T.flip, on: lit(S, T), t: t || 0 };
    Object.assign(o, doorLook(T)); if (S.bare && S.bare[T.key]) { o.bare = S.bare[T.key]; o.sig = 'bare' + o.bare; } Object.assign(o, played(S, T, t || 0)); if (o.screen) o.words = [];      // bare: a part of it is in use and drawn by whoever uses it
    if (T.show === 'top') o.high = T.rug ? RUG : SQUASH; else if (T.show === 'ghost' && S.P.view !== 'back') o.thin = thinOf(T);
    if (T.turned && T.show === 'front') { o.flip = T.turned < 0; return WOL.ItemArt.sprite(S, WOL.ItemArt.side(T.it.id), Math.exp(k), o); }
    return WOL.ItemArt.sprite(S, T.it.id, Math.exp(k), o);
  }
  // A screen shows what js/engine/shows.js says, and only then is it painted again
  const played = (S, T, t) => T.it.screen && WOL.Shows ? { screen: T.key, sig: '@' + T.key, frame: WOL.Shows.frame(S, T, t) } : null;
  /* On a side wall: the drawing is cut into upright strips, each as tall as the wall is there */
  function bend(S, T, t) {
    const P = S.P, it = T.it, face = T.side < 0 ? 'left' : 'right', off = HALF - Math.abs(T.x), w = it.w, far = P.at(T.x, T.h, clamp(T.z - w / 2, 0, DEEP + 20)), near = P.at(T.x, T.h, clamp(T.z + w / 2, 0, DEEP + 20)), farT = P.at(T.x, T.h + it.h, T.z - w / 2), nearT = P.at(T.x, T.h + it.h, T.z + w / 2);
    const x0 = Math.min(far.X, near.X), x1 = Math.max(far.X, near.X), y0 = Math.min(farT.Y, nearT.Y), y1 = Math.max(far.Y, near.Y), wall = it.surface ? T.side * HALF : 0, deep = wall ? P.at(wall, T.h + it.h, T.z - w / 2) : null;
    const l = Math.floor(Math.min(x0, deep ? deep.X : x0)) - 1, r = Math.ceil(Math.max(x1, deep ? deep.X : x1)) + 1, top = Math.floor(y0 / P.a) - 1, cols = r - l + 1, rows = Math.ceil(y1 / P.a) + 1 - top;
    const store = S.bent || (S.bent = new Map()), show = played(S, T, t || 0), frame = show ? show.frame : it.fps ? Math.floor((t || 0) * it.fps) : 0, sig = [it.id, it.rev, l, top, cols, rows, T.x, T.z, T.h, T.flip, lit(S, T), frame, T.door ? doorSig(T.door) : ''].join();
    let q = store.get(T.key);
    if (q && q.sig === sig) return q;
    const q2 = 1.6 * P.a * 1.4, art = WOL.ItemArt.canvas(S, it.id, q2, Object.assign({ flip: T.flip, on: lit(S, T), t: t || 0 }, doorLook(T), show));
    if (!art) return null;
    if (!q || q.cols !== cols || q.rows !== rows) q = { painter: S.painter(cols, rows), cols, rows };
    q.sig = sig; q.x = l; q.y = top; q.x0 = x0; q.x1 = x1; q.y0 = y0; q.y1 = y1; store.set(T.key, q);
    q.fb = q.painter.paint(c => {
      c.save(); c.translate(-l, -top * P.a);
      if (deep) {
        // A board has depth: its upper side is seen from above
        const a = P.at(wall, T.h + it.h - it.surface.y, T.z - w / 2), b = P.at(wall, T.h + it.h - it.surface.y, T.z + w / 2), e = P.at(T.x, T.h + it.h - it.surface.y, T.z + w / 2), d = P.at(T.x, T.h + it.h - it.surface.y, T.z - w / 2);
        c.fillStyle = '#c99a68'; c.beginPath(); c.moveTo(a.X, a.Y); c.lineTo(b.X, b.Y); c.lineTo(e.X, e.Y); c.lineTo(d.X, d.Y); c.closePath(); c.fill();
      }
      const step = 0.5;
      for (let X = Math.floor(x0 * 2) / 2; X < x1; X += step) {
        const n = step, z = P.hit(face, X + n / 2, 0, off)[0], z1 = P.hit(face, X, 0, off)[0], z2 = P.hit(face, X + n, 0, off)[0], u = z => clamp(0.5 + T.side * (z - T.z) / w, 0, 1), s = P.at(T.x, 0, z), u0 = Math.min(u(z1), u(z2)), u1 = Math.max(u(z1), u(z2));
        const Y1 = P.hor + (EYE - T.h) * s.s, Y0 = Y1 - it.h * s.s;
        c.drawImage(art, u0 * art.width, 0, Math.max(0.6, (u1 - u0) * art.width), art.height, X, Y0, n + 0.06, Y1 - Y0);
      }
      c.restore();
    }, { fill: 0.9, ink: 1.2 });
    if (show) WOL.Shows.finish(T.key, q.fb, [cols * 0.2, rows * 0.2, cols * 0.6, rows * 0.5]);
    return q;
  }
  function boxOf(S, T, t) {
    const P = S.P;
    if (T.show === 'bent') { const q = bend(S, T, t); return q ? T.box = { x: q.x, y: q.y, w: q.cols, h: q.rows, fb: q.fb, left: q.x0, top: q.y0 / P.a, wide: q.x1 - q.x0, tall: (q.y1 - q.y0) / P.a, foot: q.y1 / P.a } : null; }
    const p = spriteOf(S, T, t), at = P.at(T.x, T.h, T.z);
    if (!p) return null;
    const foot = at.Y / P.a + (T.rug ? p.h / 2 : 0);
    const x = Math.round(at.X - p.w / 2 + p.dx), y = Math.round(Math.round(foot) - p.h + p.dy);
    T.box = { x, y, w: p.fb.cols, h: p.fb.rows, fb: p.fb, left: at.X - p.w / 2, top: foot - p.h, wide: p.w, tall: p.h, foot };
    return T.box;
  }
  const lit = (S, T) => T.it.use === 'music' ? !!(S.tune && S.tune.key === T.key && S.tune.on) : !S.off[T.key];
  const order = T => T.rug ? -50 : T.layer === 'floor' ? T.z : T.host ? order(T.host) + (T.host.house ? 1 : 0.4) : T.side ? T.z - T.it.w / 2 - 1 : T.z;

  /* A chair at the end of a table looks at the table: 1 = to the right, -1 = to the left,
     0 = no table there. The drawing from the side: js/engine/item-art-side.js */
  function atTable(T, all) {
    if (T.layer !== 'floor' || !WOL.ItemArt.side(T.it.id)) return 0; let best = 0, near = 1e9;
    for (const t of all) { if (t.layer !== 'floor' || t.it.does !== 'table' && t.it.does !== 'chess') continue; const d = t.x - T.x, gap = Math.abs(d) - t.it.w / 2; if (Math.abs(t.z - T.z) < 34 && gap > -8 && gap < 62 && gap < near) { near = gap; best = d > 0 ? 1 : -1; } }
    return best;
  }

  /* Everything that changes when a thing is placed, moved or switched */
  function furnish(S, now) {
    const P = S.P, byKey = new Map(), list = [], up = S.still ? [] : WOL.Party.extra(S).concat(WOL.Arrivals ? WOL.Arrivals.extra(S) : []), all = up.length ? S.entries.concat(up) : S.entries;          // a special day brings things along
    for (const e of all) if (e.layer !== 'on' && !S.lifted.has(e.key)) { const T = locate(S, e, byKey); if (T) { byKey.set(e.key, T); list.push(T); } }
    for (const e of all) if (e.layer === 'on' && !S.lifted.has(e.key)) { const T = locate(S, e, byKey); if (T) { byKey.set(e.key, T); list.push(T); } }
    for (const T of list) T.turned = atTable(T, list);
    for (const d of DOORS) list.push(doorThing(S, d));
    (ROOMQ.lamps || []).forEach((x, n) => { const T = lampThing(S, x, n); byKey.set(T.key, T); list.push(T); });
    list.sort((a, b) => order(a) - order(b) || (a.host ? 1 : 0) - (b.host ? 1 : 0));
    S.things = list; S.byKey = byKey; if (WOL.Shows) WOL.Shows.meet(S);
    const fb = S.alb, M = S.M, B = S.shell.M;
    fb.copyFrom(S.shell.fb);
    for (const k in M) M[k].set(B[k]);
    S.own.fill(0); S.em.fill(0); S.gate.fill(0); S.moving = [];
    list.forEach((T, n) => {
      const it = T.it;
      if (!T.show || S.away && S.away[T.key]) return;                // away: somebody has it in their hands, or sits on it (see js/themes/moments-sun.js)
      if (T.show === 'ghost') { hint(S, T); return; }
      if (WOL.Stage[it.id] !== undefined || it.fps && (lit(S, T) || !it.light || it.screen) || it.use === 'toy' || it.use === 'shake' || T.door) { T.under = null; S.moving.push(T); }
      stampThing(S, T, n + 1, true);
      if (T.door) { T.frame = doorSig(T.door); plate(S, T, n + 1); }
    });
    S.itemSprites && S.itemSprites.size > 130 && prune(S);
    if (S.bent) for (const k of S.bent.keys()) if (!byKey.has(k)) S.bent.delete(k);
    light(S, now);
    S.relit = -1;
  }

  /* Something stands before the wall she is decorating: only a breath of it,
     every third character, so that it never hides what hangs there */
  const SCREEN = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  function hint(S, T) {
    const q = boxOf(S, T, S.t), fb = S.alb, W = S.P.cols; if (!q) return;
    T.box = null;
    for (let r = 0; r < q.h; r++) for (let c = 0; c < q.w; c++) {
      const X = q.x + c, Y = q.y + r, j = r * q.w + c, a = q.fb.cov[j], b = q.fb.lov[j]; if (!fb.inside(X, Y) || a + b < 0.1) continue;
      const i = Y * W + X, F = q.fb, on = SCREEN[(X & 3) + (Y & 3) * 4] < 5, k = on ? 0.42 : 0.13, l = [0.62, 0.6, 0.72];
      fb.halves(i, F.br[j] * l[0], F.bg[j] * l[1], F.bb[j] * l[2], a * k, F.lr[j] * l[0], F.lg[j] * l[1], F.lb[j] * l[2], b * k);
      if (on && F.gl[j]) fb.ink(i, F.gl[j], F.ir[j] * 0.8, F.ig[j] * 0.8, F.ib[j] * 0.9, F.ia[j] * 0.5, 0);
    }
  }

  // Sprites of sizes that are no longer in use make room again
  function prune(S) {
    const keep = new Set(S.things.map(T => T.box && T.box.fb));
    for (const [k, v] of S.itemSprites) if (!keep.has(v.fb)) S.itemSprites.delete(k);
  }

  function stampThing(S, T, n, first) {
    const fb = S.alb, M = S.M, P = S.P, q = boxOf(S, T, S.t);
    if (!q) return;
    const src = q.fb, own = S.own, W = P.cols;
    if (first) {
      // What lies under something that moves is kept, to paint it again for every new picture
      if (S.moving.includes(T)) {
        const m = T.it.use === 'toy' || T.it.use === 'shake' ? 6 : 0, U = T.under = new FrameBuffer(q.w + 2 * m, q.h + 2 * m, S.atlas);          // things that jump need room for it
        T.ux = q.x - m; T.uy = q.y - m; T.n = n;
        for (let r = 0; r < U.rows; r++) for (let c = 0; c < U.cols; c++) if (fb.inside(T.ux + c, T.uy + r)) U.copyCell(r * U.cols + c, fb, (T.uy + r) * W + T.ux + c);
      }
    } else {
      const U = T.under;
      for (let r = 0; r < U.rows; r++) for (let c = 0; c < U.cols; c++) if (fb.inside(T.ux + c, T.uy + r)) { const i = (T.uy + r) * W + T.ux + c; if (own[i] <= n) fb.copyCell(i, U, r * U.cols + c); }
      q.x += T.ox || 0; q.y += T.oy || 0;
    }
    const L = T.it.light && lit(S, T) ? T.it.light : null, half = q.wide / 2, mid = q.left + half, bent = T.show === 'bent', face = T.side < 0 ? 'left' : 'right', high = T.show === 'top' ? SQUASH : 1, long = T.layer === 'window' && T.h < 4;
    for (let r = 0; r < q.h; r++) for (let c = 0; c < q.w; c++) {
      const X = q.x + c, Y = q.y + r;
      if (!fb.inside(X, Y)) continue;
      const i = Y * W + X, j = r * q.w + c;
      if (!first && own[i] > n) continue;
      // Curtains before a very big window reach the floor and end there
      if (long && T.h + (1 - (Y + 0.5 - q.top) / q.tall) * T.it.h * T.grow < 4) continue;
      const a = src.cov[j], b = src.lov[j], g = src.gl[j];
      if (a < 0.02 && b < 0.02 && !g) continue;
      fb.halves(i, src.br[j], src.bg[j], src.bb[j], a, src.lr[j], src.lg[j], src.lb[j], b);
      if (g) fb.ink(i, g, src.ir[j], src.ig[j], src.ib[j], src.ia[j], 0);
      if (a + b > 0.9) {
        if (first) {
          own[i] = n; M.kind[i] = THING; S.em[i] = 0;
          if (bent) { const p = P.hit(face, X + 0.5, (Y + 0.5) * P.a, HALF - Math.abs(T.x)); M.x[i] = T.x; M.z[i] = p[0]; M.h[i] = p[1]; M.nx[i] = -T.side * 0.98; M.ny[i] = 0.12; M.nz[i] = 0.16; }
          else if (T.rug) { if (P.zOf) { M.z[i] = P.zOf((Y + 0.5) * P.a); M.x[i] = (X + 0.5 - P.cx) / P.s(M.z[i]); } else { const p = P.hit('floor', X + 0.5, (Y + 0.5) * P.a); M.x[i] = p[0]; M.z[i] = p[1]; } M.h[i] = 1; M.nx[i] = 0; M.ny[i] = 1; M.nz[i] = 0; }
          else {
            const u = clamp((X + 0.5 - mid) / half, -1, 1), v = clamp((Y + 0.5 - q.top) / q.tall, 0, 1);
            M.x[i] = T.x + u * T.it.w / 2 * T.grow; M.h[i] = T.h + (1 - v) * T.it.h * T.grow; M.z[i] = T.z;
            // Flat pictures of round things: they turn away from us towards their sides
            const flat = T.layer === 'wall' || T.layer === 'window' ? 0.15 : 0.75; M.nx[i] = u * flat; M.ny[i] = v < 0.18 && !T.it.light ? 0.5 : 0.12; M.nz[i] = 1 - Math.abs(u) * flat * 0.5;
            if (T.side && P.view !== 'room') { M.x[i] = T.x; M.z[i] = T.z + T.side * u * T.it.w / 2; M.nx[i] = -T.side * M.nz[i]; M.nz[i] = T.side * u * flat; }
          }
        }
        if (T.door) {
          let x = (X + 0.5 - q.left) / T.s, y = ((Y + 0.5) - q.top) * P.a / T.s; if (bent) { const p = P.hit(face, X + 0.5, (Y + 0.5) * P.a, HALF - Math.abs(T.x)); x = T.it.w / 2 + T.side * (p[0] - T.z); y = T.it.h - p[1]; }
          S.em[i] = doorGlow(T, x, y); const L = WOL.Doors.LEAF; const F = WOL.Doors.FLAP; S.gate[i] = x > L.x && x < L.x + L.w && y > L.y ? x > F.x && x < F.x + F.w && y > F.y ? 2 : 1 : 0;
        }
        if (L) {
          // Shades and bulbs shine by themselves: what is painted bright near the light
          const l = Math.max(src.ir[j] * 0.35 + src.ig[j] * 0.5 + src.ib[j] * 0.15, src.br[j] * 0.35 + src.bg[j] * 0.5 + src.bb[j] * 0.15);
          const lx = T.flip ? T.it.w - L.x : L.x, p = bent ? P.hit(face, X + 0.5, (Y + 0.5) * P.a, HALF - Math.abs(T.x)) : null, d = p ? Math.hypot(T.it.w / 2 + T.side * (p[0] - T.z) - lx, T.h + T.it.h - p[1] - L.y) : Math.hypot((X + 0.5 - q.left - lx * T.s) / T.s, ((Y + 0.5 - q.top) * P.a - L.y * T.s * high) / T.s / high);
          const G = T.it.screen; if (G) { const x = (X + 0.5 - q.left) / T.s, y = (Y + 0.5 - q.top) * P.a / T.s, gx = T.flip ? T.it.w - G.x - G.w : G.x, u = p ? T.it.w / 2 + T.side * (p[0] - T.z) : x, v = p ? T.h + T.it.h - p[1] : y; S.em[i] = u > gx && u < gx + G.w && v > G.y && v < G.y + G.h ? 2 : 0; } else          // 2: a picture, see relight
          S.em[i] = L.self ? (X + 0.5 - q.left) / T.s > L.self.x && (X + 0.5 - q.left) / T.s < L.self.x + L.self.w && (Y + 0.5 - q.top) * P.a / T.s > L.self.y && (Y + 0.5 - q.top) * P.a / T.s < L.self.y + L.self.h && L.self.shut !== true ? 0.82 : 0 : L.only ? smooth(L.only, L.only + 0.06, l) : L.wide || T.it.h > 120 && T.it.w > 100 ? smooth(0.62, 0.8, l) : smooth(0.42, 0.66, l) * smooth(L.reach * 0.32, L.reach * 0.16, d);
        }
      }
    }
  }

  /* ---------- Light ----------
     Seven maps say how much of each source reaches a cell. They only change
     when something is placed or switched; the sources breathe all the time. */

  function lampsOf(S) {
    const out = [], pics = [];
    for (const T of S.things) {
      const L = T.it.light;
      if (!L || !lit(S, T)) continue;
      const tv = T.it.screen && WOL.Shows ? WOL.Shows.at(T) : null;
      const lx = T.flip ? T.it.w - L.x : L.x, c = tv ? tv.c : H(L.color), n = L.wide ? Math.max(3, Math.round(L.wide / 60)) : 1;
      if (T.side) { for (let i = 0; i < n; i++) out.push({ x: T.side * (HALF - (T.host ? 26 : 19)), h: T.h + T.it.h - L.y, z: T.z + T.side * (lx - T.it.w / 2 + (n > 1 ? (i / (n - 1) - 0.5) * L.wide : 0)), c, reach: L.reach * 1.25, power: L.power * (n > 1 ? 1.5 / n : 1), alive: L.flicker >= 0.15, T }); continue; }
      for (let i = 0; i < n; i++) out.push({ x: T.x + (lx - T.it.w / 2 + (n > 1 ? (i / (n - 1) - 0.5) * L.wide : 0)) * T.grow, h: T.h + (T.it.h - L.y) * T.grow, z: T.z + (T.layer === 'wall' ? 16 : 9), c, reach: L.reach * 1.25, power: L.power * (n > 1 ? 1.5 / n : 1), alive: L.flicker >= 0.15, T });
    }
    // The colour of a screen follows its picture: two of them have a map of their own
    for (const q of out) if (q.T.it.screen && WOL.Shows) { let n = pics.indexOf(q.T); if (n < 0) n = pics.push(q.T) - 1; q.tv = n < 2 ? n + 1 : 3; q.alive = false; }
    return out;
  }

  // How much of a point light arrives at (x, h, z) facing (nx, ny, nz)
  function arrives(L, x, h, z, nx, ny, nz, wrap) {
    const dx = L.x - x, dh = L.h - h, dz = L.z - z, dd = dx * dx + dh * dh + dz * dz, R = L.reach;
    if (dd > R * R) return 0;
    const d = Math.sqrt(dd) + 0.01, f = 1 - dd / (R * R), face = (dx * nx + dh * ny + dz * nz) / d;
    return f * f / (1 + dd / (R * R * 0.075)) * Math.max(0, face * (1 - wrap) + wrap) * L.power * 1.9;
  }
  const hearth = (F, x, h, z, nx, ny, nz) => {
    const dx = F.x - x, dh = F.h - h, dz = F.z - z, dd = dx * dx + dh * dh + dz * dz, d = Math.sqrt(dd) + 0.01, face = (dx * nx + dh * ny + dz * nz) / d;
    return Math.max(0, face * 0.62 + 0.38) / (1 + dd / 21000) * 1.18;
  };
  /* The moon comes in through the window and lies on the floor as a slanted
     picture of it, bars and all */
  const FALL = 0.86, SLIDE = -0.42;
  /* Under the open sky the sun reaches everything it can see: it stands high on the left,
     a little behind the fence, so shadows fall to the right and towards the front */
  const SUNX = 0.62, SUNH = 1.15;
  function daylight(x, h, z, nx, ny, nz, kind, walls) {
    const flat = ny > 0.9, thing = kind === THING;
    let v = flat ? 1 : kind === BACK ? 0.62 : kind === SIDE ? nx < 0 ? 0.95 : 0.42 : clamp(0.62 - nx * 0.4 + ny * 0.25, 0.25, 1);
    if (GLASS) v *= 0.8 + 0.12 * noise2(x * 0.03 + h * 0.02, z * 0.03);
    if (OPEN && flat) v *= 0.5 + 0.5 * smooth(-26, 26, z * SUNH - highOf('back') * 0.34 + 12 * noise2(x * 0.03, 5));
    if (OPEN && flat) v *= 0.55 + 0.45 * smooth(-22, 22, (x + HALF) * SUNH / SUNX - highOf('left') * 0.62 + 10 * noise2(z * 0.03, 8));
    if (flat || h < 60) for (const w of walls) {
      const d = z - w.z; if (d <= 2 || thing && w.T.it && Math.abs(d) < 4) continue;
      const X = x - d * SUNX, Hh = h + d * SUNH; if (Hh > w.h + 6 || X < w.x0 - 12 || X > w.x1 + 12) continue;
      const soft = 4 + d * 0.06, leafy = w.T.it.leafy ? 0.5 + 0.5 * smooth(-0.1, 0.3, noise2(X * 0.09, Hh * 0.09)) : 1;
      v *= 1 - 0.62 * leafy * smooth(-soft, soft, Math.min(X - w.x0, w.x1 - X)) * smooth(w.h + 6, w.h - 10, Hh);
    }
    return v;
  }
  function beam(x, h, z) {
    if (OPEN || GLASS) return 0.8;
    const X = x - SLIDE * z - WINDOW.x, Hh = h + FALL * z, m = (WINDOW.y0 + WINDOW.y1) / 2 + 12;
    if (Math.abs(X) > WINDOW.half + 6 || Hh < WINDOW.y0 - 6 || Hh > WINDOW.y1 + 6) return 0;
    const soft = 3 + z * 0.02, bar = smooth(1.5, 2.5 + soft, Math.min(Math.abs(X), Math.abs(Hh - m)));
    return bar * smooth(WINDOW.half + 5, WINDOW.half - soft, Math.abs(X)) * smooth(WINDOW.y0 - 5, WINDOW.y0 + soft, Hh) * smooth(WINDOW.y1 + 5, WINDOW.y1 - soft, Hh);
  }

  /* now: at once (a new scene). Otherwise a few rows per frame into a second
     set of maps, which then takes over: the picture never stumbles */
  function light(S, now) {
    if (S.flat) return;
    const lamps = S.lamps = lampsOf(S), walls = S.things.filter(T => T.layer === 'floor' && T.it.h > 16).map(T => ({ x0: T.x - T.it.w * 0.46, x1: T.x + T.it.w * 0.46, z: T.z, h: T.it.h * 0.92, T })), feet = S.things.filter(T => T.layer === 'floor');
    // On a wall seen straight on, what stands before it is only hinted at, and so it throws no shadow
    const all = S.view === 'room' || S.view === 'floor';
    S.job = { lamps, walls: all ? walls : walls.filter(w => w.T.show === 'front'), feet, at: 0 };
    if (now) lightOn(S, Infinity);
  }
  function lightOn(S, ms) {
    const q = S.job, start = performance.now(), n = S.alb.n, piece = S.P.cols * 2;
    while (q.at < n) { lightRows(S, q, q.at, Math.min(n, q.at + piece)); q.at += piece; if (performance.now() - start > ms) break; }
    if (q.at < n) return;
    shelves(S); const L = S.L; S.L = S.L2; S.L2 = L; S.job = null; S.relit = -1;
  }
  function lightRows(S, job, x0, n) {
    const { P, M, L2: L } = S, { lamps, walls, feet } = job;
    // walls: what throws a shadow away from the fire. feet: what stands on the floor and darkens it
    for (let i = x0; i < n; i++) {
      const kind = M.kind[i];
      if (kind < LAND) continue;
      const x = M.x[i], h = M.h[i], z = M.z[i], nx = M.nx[i], ny = M.ny[i], nz = M.nz[i], flat = kind === FLOOR || kind === SLAB || kind === THING && ny === 1;
      let sr = 0, sg = 0, sb = 0, cr = 0, cg = 0, cb = 0; L.t1[i] = L.t2[i] = 0;
      if (kind === WATER || kind === LAND && SUN) { L.w[i] = L.f1[i] = L.f2[i] = L.sr[i] = L.sg[i] = L.sb[i] = L.cr[i] = L.cg[i] = L.cb[i] = 0; L.a[i] = 1; continue; }
      if (kind === LAND) {
        // Only the glow of the open room falls on the snow
        L.w[i] = 0; L.a[i] = 1; L.f1[i] = L.f2[i] = nz > 0.3 ? 0.42 * Math.exp(-Math.pow((x - FIRE.x * 0.4) / 260, 2)) * smooth(-70, -20, h) : 0; L.sr[i] = L.sg[i] = L.sb[i] = L.cr[i] = L.cg[i] = L.cb[i] = 0; continue;
      }
      for (const q of lamps) {
        const v = arrives(q, x, h, z, nx, ny, nz, 0.45);
        if (v < 0.004) continue;
        if (q.tv === 1) L.t1[i] += v; else if (q.tv === 2) L.t2[i] += v; else if (q.alive) { cr += v * q.c[0]; cg += v * q.c[1]; cb += v * q.c[2]; } else { sr += v * q.c[0]; sg += v * q.c[1]; sb += v * q.c[2]; }
      }
      L.sr[i] = sr; L.sg[i] = sg; L.sb[i] = sb; L.cr[i] = cr; L.cg[i] = cg; L.cb[i] = cb;

      let f1 = hearth(FLAMES[0], x, h, z, nx, ny, nz), f2 = hearth(FLAMES[1], x, h, z, nx, ny, nz);
      if (kind === BOX) { f1 = f2 = 0.55 + 0.9 * Math.exp(-h / 40); }
      else if (kind === CUT) { f1 *= 0.22; f2 *= 0.22; }
      else for (const w of walls) {
        if (w.T.n === undefined && kind === THING && Math.abs(z - w.z) < 3 && x > w.x0 && x < w.x1) continue;
        if (w.z >= z - 2) continue;
        for (let k = 0; k < 2; k++) {
          const F = FLAMES[k], t = (w.z - z) / (F.z - z), X = x + (F.x - x) * t, Hh = h + (F.h - h) * t;
          if (Hh > w.h + 4) continue;
          const e = Math.min(X - w.x0, w.x1 - X), soft = 3 + 26 * t, dark = 1 - 0.74 * smooth(-soft, soft, e) * smooth(w.h + 4, w.h - 8, Hh);
          if (k) f2 *= dark; else f1 *= dark;
        }
      }
      // Polished boards: the fire lies on them as a long soft streak
      if (kind === FLOOR || kind === SLAB) { const g = Math.exp(-Math.pow((x - FIRE.x) / (46 + z * 0.16), 2)) * Math.exp(-z / 210) * (0.5 + 0.3 * noise2(x * 0.13, z * 0.02)); f1 += g; f2 += g; }
      // What the walls throw back reaches everywhere
      const back = kind === BOX || kind === CUT ? 0 : 0.21 * Math.exp(-Math.hypot(x - FIRE.x, z - 60) / 620);
      L.f1[i] = f1 + back; L.f2[i] = f2 + back;

      const near = Math.exp(-(Math.pow((x - WINDOW.x) / 170, 2) + Math.pow((h - 120) / 190, 2) + Math.pow(z / 260, 2)));
      L.w[i] = beam(x, h, z) * (flat ? kind === THING ? 0.6 : 1 : kind === THING ? 0.14 : 0.4) + 0.13 * near;

      if (OPEN || GLASS) L.w[i] = daylight(x, h, z, nx, ny, nz, kind, walls);
      // Corners are darker, and so is the floor under everything that stands on it
      let ao = kind === BOX ? 0.3 : 1;
      if (OPEN) { ao = kind === BACK || kind === SIDE ? 0.72 + 0.28 * smooth(0, 40, h) : kind === FLOOR ? (0.74 + 0.26 * smooth(0, 34, z)) * (0.8 + 0.2 * smooth(0, 40, HALF - Math.abs(x))) : 1; } else
      if (kind === BACK) ao = (0.62 + 0.38 * smooth(0, 46, h)) * (0.7 + 0.3 * smooth(0, 60, HALF - Math.abs(x))) * (0.72 + 0.28 * smooth(0, 60, roofAt(x) - h));
      else if (kind === FLOOR) ao = (0.6 + 0.4 * smooth(0, 60, z)) * (0.7 + 0.3 * smooth(0, 60, HALF - Math.abs(x)));
      else if (kind === SIDE) ao = 0.62 + 0.38 * smooth(0, 120, z) * smooth(0, 40, h);
      else if (kind === CEIL) ao = 0.66;
      if (SUN && !OPEN) ao = lerp(ao, 1, 0.6);
      let under = 1;
      if (flat) for (const T of feet) {
        const w = T.it.w * 0.5, d = Math.pow((x - T.x) / (w * 1.04), 4) + Math.pow((z - T.z + 5) / (T.it.h < 45 ? 13 : 21), 2);
        if (d < 1.6) under = Math.min(under, 0.34 + 0.66 * smooth(0.35, 1.6, d));
      }
      if (under < 1) { L.f1[i] *= under; L.f2[i] *= under; L.w[i] *= under; L.t1[i] *= 0.4 + 0.6 * under; L.t2[i] *= 0.4 + 0.6 * under; L.sr[i] *= 0.4 + 0.6 * under; L.sg[i] *= 0.4 + 0.6 * under; L.sb[i] *= 0.4 + 0.6 * under; }
      L.a[i] = ao * (0.5 + 0.5 * under);
    }
  }
  // Things on the wall and shelves lay a thin shadow below themselves
  function shelves(S) {
    const { P, M, L2: L } = S;
    for (const T of S.things) if ((T.layer === 'wall') && T.box) {
      const q = T.box, own = S.own, W = P.cols;
      for (let r = q.y; r < q.y + q.h + 1; r++) for (let c = q.x; c < q.x + q.w + 2; c++) {
        if (r < 1 || c < 1 || r >= P.rows || c >= W) continue;
        const i = r * W + c;
        if (M.kind[i] === BACK || M.kind[i] === STONE || M.kind[i] === SIDE) if (own[i - W - 1] && S.things[own[i - W - 1] - 1] === T) { for (const k of ['a', 'sr', 'sg', 'sb', 'f1', 'f2', 't1', 't2']) L[k][i] *= 0.55; }
      }
    }
  }

  // How far the lamps are turned down for a film
  const dimmed = N => N.dim === undefined ? 1 : N.dim;
  // The light at one place, for whoever walks around there
  function lightAt(S, x, h, z, out) {
    const N = S.now, e = [0, 0, 0];
    for (const q of S.lamps) { const v = arrives(q, x, h, z, 0, 0.1, 0.4, 0.6) * (q.alive ? N.candle : 1) * (q.tv ? 1 : (N.lamps === undefined ? 1 : N.lamps) * dimmed(N)); e[0] += v * q.c[0]; e[1] += v * q.c[1]; e[2] += v * q.c[2]; }
    const f = (hearth(FLAMES[0], x, h, z, 0, 0.1, 0.35) * N.f1 + hearth(FLAMES[1], x, h, z, 0, 0.1, 0.35) * N.f2), w = beam(x, h, z) * 0.6 + 0.08;
    out[0] = e[0] + f * N.fire[0] + w * N.moon[0] + N.air[0]; out[1] = e[1] + f * N.fire[1] + w * N.moon[1] + N.air[1]; out[2] = e[2] + f * N.fire[2] + w * N.moon[2] + N.air[2];
    return out;
  }

  /* The hour outside. Night, dawn, a pale winter day, dusk. */
  const HOURS = [
    [0, 'night'], [5.6, 'night'], [7.2, 'dawn'], [9, 'day'], [16.2, 'day'], [18.1, 'dusk'], [19.8, 'night'], [24, 'night']];
  const MOODS = {
    night: { sky: ['#070d2e', '#101d54', '#22408c', '#4e74bd'], land: [0.52, 0.6, 0.92], moon: [0.4, 0.66, 1.4], air: [0.2, 0.17, 0.3], dark: 1 },
    dawn: { sky: ['#3a4a8e', '#8a7fb8', '#eaa6ae', '#ffd3a8'], land: [0.86, 0.76, 0.9], moon: [1.0, 0.72, 0.62], air: [0.25, 0.2, 0.26], dark: 0.35 },
    day: { sky: ['#5f8fd0', '#8fb6e4', '#c3daf2', '#eef4fb'], land: [0.98, 1.0, 1.06], moon: [1.05, 1.0, 0.9], air: [0.38, 0.35, 0.36], dark: 0 },
    dusk: { sky: ['#1f2160', '#5b4390', '#c96f8e', '#ffb07a'], land: [0.8, 0.62, 0.84], moon: [0.95, 0.5, 0.5], air: [0.25, 0.19, 0.28], dark: 0.6 }
  };
  // The hours over the meadow: a longer day, and before the evening everything turns to gold
  const HOURS_SUN = [[0, 'sunNight'], [5, 'sunNight'], [6.4, 'sunDawn'], [8.2, 'sunDay'], [16, 'sunDay'], [17.8, 'sunGold'], [18.8, 'sunGold'], [19.9, 'sunDusk'], [21, 'sunNight'], [24, 'sunNight']];
  Object.assign(MOODS, WOL.Sunny.moods);
  for (const k in MOODS) MOODS[k].ramp = Color.ramp(MOODS[k].sky);

  function hours(S) {
    const h = S.dusk ? S.dusk.h : ROOMQ.hour === undefined ? S.hour() : ROOMQ.hour, L = SUN ? HOURS_SUN : HOURS; let i = 0;
    while (i < L.length - 2 && h >= L[i + 1][0]) i++;
    const A = MOODS[L[i][1]], B = MOODS[L[i + 1][1]], t = smooth(L[i][0], L[i + 1][0], h), N = S.now;
    if (SUN && !OPEN && !GLASS) N.air = N.air.map((v, k) => v * lerp(1.95, 1, N.dark) * (ROOMQ.wood ? 0.8 : 1) + (1 - N.dark) * ([0.15, 0.10, 0.02][k] + (B.gold || A.gold ? lerp(A.gold || 0, B.gold || 0, t) : 0) * [0.20, 0.09, -0.02][k]));
    N.gold = lerp(A.gold || 0, B.gold || 0, t); N.sun = clamp((20 - h) / 2.6, 0, 1); N.lamps = SUN ? 0.3 + 0.7 * smooth(0, 0.6, lerp(A.dark, B.dark, t)) : 1;
    N.dark = lerp(A.dark, B.dark, t); N.land = mix3(A.land, B.land, t); N.moon = mix3(A.moon, B.moon, t); N.air = mix3(A.air, B.air, t);
    for (let k = 0; k < 768; k++) S.skyLut[k] = lerp(A.ramp.lut[k], B.ramp.lut[k], t);
    S.mood.night = N.dark;
  }

  // Every source at this moment
  function breathe(S) {
    const t = S.t, N = S.now, q = S.hearth, day = 1 - 0.28 * (1 - N.dark);
    const slow = noise2(t * 0.23, 3.1), lick = noise2(t * 1.3, 8.2), tips = noise2(t * 5.3, 1.7) * (0.55 + 0.6 * lick);
    const power = (0.9 + 0.1 * slow + 0.1 * lick + 0.06 * tips + 0.55 * q.flare + 0.12 * S.music.bass) * S.fuel * day, tilt = noise2(t * 1.9, 21) * 0.24 + noise2(t * 4.1, 33) * 0.1;
    N.power = power; N.f1 = power * (0.5 + tilt) ; N.f2 = power * (0.5 - tilt);
    N.candle = 0.92 + 0.16 * noise2(t * 2.3, 51) + 0.1 * noise2(t * 6.1, 57);
    const E = S.flame.light; N.fire[0] = E[0]; N.fire[1] = E[1]; N.fire[2] = E[2];
    N.wash = 1 + 0.35 * S.arrive;
  }

  // Which cells belong to a wall, to the floor, to the skirting
  const isPart = (part, kind, x, h) => part === 'floor' ? kind === FLOOR : part === 'trim' ? (kind === BACK || kind === SIDE) && h < 14 : part === 'back' ? kind === BACK : kind === SIDE && (part === 'left') === x < 0;
  // New paper comes down from the rail, a new floor spreads from the middle
  const unrolled = (q, M, i) => { const n = 0.05 * noise2(M.x[i] * 0.05 + M.z[i] * 0.05, 3); return (q.part === 'floor' ? Math.hypot(M.x[i], (M.z[i] - DEEP / 2) * 1.6) / (HALF * 1.15) : 1 - M.h[i] / (EAVE + 40)) + n < q.u; };

  // Neutral picture x light = the room as we see it
  function relight(S) {
    const { alb, lit: B, L, em, P, own } = S, Q0 = S.shell.M, trial = S.trial, paste = S.paste, N = S.now, M = S.M.kind, c0 = S.cam, c1 = Math.min(P.cols, S.cam + S.cols + 1), wash = N.wash;
    const fr = N.fire[0], fg = N.fire[1], fb = N.fire[2], mr = N.moon[0], mg = N.moon[1], mb = N.moon[2], ar = N.air[0], ag = N.air[1], ab = N.air[2], f1 = N.f1, f2 = N.f2, cd = N.candle, ld = N.land, warm = 0.5 * N.dark, dm = dimmed(N), lk = (N.lamps === undefined ? 1 : N.lamps) * dm;
    let c1_ = null, c2_ = null; for (const q of S.lamps || []) if (q.tv === 1) c1_ = q.c; else if (q.tv === 2) c2_ = q.c;
    for (let r = 0; r < P.rows; r++) for (let i = r * P.cols + c0, e = r * P.cols + c1; i < e; i++) {
      const k = M[i]; let A = alb;
      if (paste && !own[i] && isPart(paste.part, k, Q0.x[i], Q0.h[i]) && !unrolled(paste, Q0, i)) A = paste.old;
      if (k < LAND) { B.cov[i] = B.lov[i] = 0; B.gl[i] = 0; continue; }
      const f = L.f1[i] * f1 + L.f2[i] * f2;
      let x, y, z;
      if (k === LAND) { x = ld[0] + f * fr * warm; y = ld[1] + f * fg * warm; z = ld[2] + f * fb * warm; }
      else {
        const w = L.w[i], a = L.a[i], c = L.cr[i];
        x = ((L.sr[i] + c * cd) * lk + f * fr + w * mr + a * ar) * wash; y = ((L.sg[i] + L.cg[i] * cd) * lk + f * fg + w * mg + a * ag) * wash; z = ((L.sb[i] + L.cb[i] * cd) * lk + f * fb + w * mb + a * ab) * wash;
      }
      let g = em[i];
      if (c1_) { const v = L.t1[i]; if (v) { x += v * c1_[0]; y += v * c1_[1]; z += v * c1_[2]; } if (c2_) { const v = L.t2[i]; if (v) { x += v * c2_[0]; y += v * c2_[1]; z += v * c2_[2]; } } }
      if (g > 1) { x = 0.93; y = 0.91; z = 0.9; g = 0.4; } else if (g > 0) { g *= 0.25 + 0.75 * dm; x += (1.02 - x) * g; y += (0.93 - y) * g; z += (0.82 - z) * g; }
      if (S.shine) { S.shine[0][i] = x; S.shine[1][i] = y; S.shine[2][i] = z; }
      B.br[i] = A.br[i] * x; B.bg[i] = A.bg[i] * y; B.bb[i] = A.bb[i] * z; B.cov[i] = A.cov[i];
      B.lr[i] = A.lr[i] * x; B.lg[i] = A.lg[i] * y; B.lb[i] = A.lb[i] * z; B.lov[i] = A.lov[i];
      if (trial && !own[i] && trial.on[i]) {
        // A paper she holds against the wall: tried on before it is glued
        const j = i * 3, p = trial.color, cr = p[j] * x, cg = p[j + 1] * y, cb = p[j + 2] * z;
        B.br[i] = B.lr[i] = cr * 0.9; B.bg[i] = B.lg[i] = cg * 0.9; B.bb[i] = B.lb[i] = cb * 0.9; B.gl[i] = A.gl[i]; B.ir[i] = cr * 1.16; B.ig[i] = cg * 1.16; B.ib[i] = cb * 1.16; B.ia[i] = A.ia[i]; B.glow[i] = 0; continue;
      }
      B.gl[i] = A.gl[i]; B.ir[i] = A.ir[i] * x; B.ig[i] = A.ig[i] * y; B.ib[i] = A.ib[i] * z; B.ia[i] = A.ia[i]; B.glow[i] = g > 0 ? g * 0.36 : 0;
    }
  }

  /* ---------- Outside: sky, northern lights, snow ---------- */

  const AURORA = Color.ramp([[0, '#d9fff2'], [0.08, '#7dffd0'], [0.3, '#36d3b4'], [0.55, '#3b8fd6'], [0.8, '#6a5ad0'], [1, '#2a1c5e']]);

  function setupSky(S) {
    const n = S.cols;
    S.sky = new FrameBuffer(S.cols, S.rows, S.atlas); S.skyNext = 0;
    S.curtain = [0, 1, 2].map(() => ({ y: new Float32Array(n), a: new Float32Array(n), len: new Float32Array(n) }));
    S.stars = Array.from({ length: Math.round(S.cols * S.rows / 75 / S.fine) }, () => { const b = S.rand(); return { x: S.rand() * S.cols | 0, y: S.rand() * S.rows * 0.7 | 0, m: b > 0.94 ? 1 : b > 0.78 ? 0.6 : 0.3, g: b > 0.94 ? G['✦'] : b > 0.78 ? G['+'] : G['·'], s: S.rand() * 90, v: 0.2 + 0.4 * S.rand(), c: Color.palettes.stars[S.rand() * 6 | 0] }; });
    // Flakes fall in the whole picture, and are only seen where the picture is open
    S.flakes = Array.from({ length: Math.round(S.cols * S.rows / 60 / S.fine) }, () => ({ x: S.rand() * S.cols, y: S.rand() * S.rows, d: S.rand(), s: S.rand() * 100 }));
  }

  function paintSky(S, t) {
    if (SUN) { WOL.Sunny.sky(S, t, { open: OPEN || GLASS || S.outer, PANE, LAND }); if (S.frost && (S.view === 'room' || S.view === 'back') && !WINDOW.none) drawFrost(S, S.sky); return; }
    const { P, cols, rows, sky: fb, M } = S, N = S.now, k = P.k, a = P.a, Y0 = -8 * k, Y1 = P.ground, wy0 = P.pane[0], wy1 = P.pane[1], LUT = S.skyLut, AL = AURORA.lut;
    const glow = N.dark * N.dark * (1 - 0.6 * S.storm), swell = 1 + 0.35 * S.music.level + 1.1 * S.wish;
    fb.gl.fill(0); fb.ia.fill(0); fb.glow.fill(0);
    S.curtain.forEach((q, n) => {
      const drift = t * (0.017 + n * 0.007) * (n === 1 ? -1 : 1), foot = [0.5, 0.36, 0.24][n];
      for (let c = 0; c < cols; c++) {
        const x = (c + S.cam * 0.4) / k, fold = noise2(x * 0.012 + n * 9 + drift, t * 0.022 + n * 4), ray = 0.55 + 0.45 * noise2(x * 0.22 + fold * 5 + drift * 4, t * 0.13 + n * 5);
        q.y[c] = foot + fold * 0.09 + noise2(x * 0.03 - drift * 2, n * 7 + t * 0.03) * 0.03;
        q.a[c] = smooth(-0.5, 0.5, noise2(x * 0.009 - drift * 1.3 + n * 21, t * 0.018 + n * 2)) * ray * (0.8 + 0.2 * noise2(x * 0.62 + fold * 9, t * 0.2)) * [0.8, 0.62, 0.5][n] * glow * swell;
        q.len[c] = 0.24 + 0.2 * ray + 0.06 * fold;
      }
    });
    const moonX = P.pane[2] - S.cam, moonY = P.pane[3], mr = 3.9 * k;
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const j = r * P.cols + c + S.cam, kind = M.kind[j];
      if (kind > PANE && S.alb.cov[j] > 0.98 && S.alb.lov[j] > 0.98) continue;
      const i = r * cols + c, pane = kind === PANE || M.nz[j] === 1;
      let up = 0, low = 0, lr = 0, lg = 0, lb = 0;
      for (let e = 0; e < 2; e++) {
        const Y = (r + 0.25 + e * 0.5) * a;
        // Two pictures of the same sky: a tall one around the house, a small one behind the glass
        const v = pane ? clamp((Y - wy0) / (wy1 - wy0), 0, 1) * 0.86 + 0.1 : clamp((Y - Y0) / (Y1 - Y0), 0, 1), m = ((v * 255) | 0) * 3;
        let R = LUT[m], Gr = LUT[m + 1], B = LUT[m + 2], sum = 0;
        if (glow > 0.02) for (let n = 0; n < 3; n++) {
          const q = S.curtain[n], w = q.a[c], d = (q.y[c] + (pane ? 0.12 : 0)) - v;
          if (w < 0.02) continue;
          let s, h;
          if (d < 0) { if (d < -0.1) continue; const f = 1 + d / 0.1; s = w * f * f * f; h = 0; } else { h = d / q.len[c]; if (h >= 1) continue; s = w * Math.exp(-h * 3) * (1 - h); }
          const p = AURORA.index(h * 1.15); s *= 1 + h; R += AL[p] * s; Gr += AL[p + 1] * s; B += AL[p + 2] * s; sum += s;
        }
        if (pane) {
          const dd = Math.hypot(c + 0.5 - moonX, Y - moonY) / mr, h = N.dark * (0.34 * Math.exp(-Math.max(0, dd - 1) * 0.8) + 0.16 * Math.exp(-dd * 0.25));
          R += h * 0.7; Gr += h * 0.85; B += h;
          if (dd < 1.08) { const o = clamp((1.08 - dd) * mr, 0, 1) * N.dark, g = 0.95 - 0.13 * smooth(0, 0.5, noise2((c - moonX) * 0.5, Y * 0.5)); R = lerp(R, g, o); Gr = lerp(Gr, g * 0.99, o); B = lerp(B, g * 0.94, o); }
        }
        if (e) { fb.lr[i] = R; fb.lg[i] = Gr; fb.lb[i] = B; low = sum; } else { fb.br[i] = R; fb.bg[i] = Gr; fb.bb[i] = B; up = sum; }
        lr += R / 2; lg += Gr / 2; lb += B / 2;
      }
      fb.cov[i] = fb.lov[i] = 1;
      const sum = up + low, h = hash2(c, r);
      if (sum > 0.08) fb.ink(i, sum < 0.2 ? G['·'] : sum < 0.4 ? (h < 0.5 ? G['.'] : G["'"]) : sum < 0.7 ? (h < 0.5 ? G[':'] : G['!']) : G['|'], lr * 1.35 + 0.03, lg * 1.35 + 0.05, lb * 1.3 + 0.05, clamp(sum * 1.5, 0, 0.8), 0.14 * sum);
      else if (h < 0.5) fb.ink(i, h < 0.25 ? G['·'] : G['.'], lr * 1.3 + 0.02, lg * 1.3 + 0.03, lb * 1.25 + 0.04, 0.5, 0);
    }
    if (N.dark > 0.1) for (const s of S.stars) {
      const i = s.y * cols + s.x, tw = 0.6 + 0.4 * noise2(s.s, t * s.v), w = s.m * tw * tw * 1.5 * N.dark;
      if (w > 0.06) fb.ink(i, s.g, s.c[0], s.c[1], s.c[2], Math.min(1, w), s.m > 0.5 ? w * 0.6 : 0.1);
    }
    if (S.frost && (S.view === 'room' || S.view === 'back')) drawFrost(S, fb);
  }

  function drawFlakes(fb, S) {
    if (SUN) return;
    const { P, M, cam } = S, dt = S.dt, wind = S.wind.x, N = S.now, l = 0.7 + 0.3 * (1 - N.dark), storm = S.storm;
    for (const f of S.flakes) {
      const v = lerp(3.5, 9, f.d) * (1 + 0.7 * storm);
      f.y += v * S.fine * dt; f.x += (wind * lerp(8, 22, f.d) * (1 + 1.6 * storm) + noise2(S.t * 0.6, f.s) * 3) * S.fine * dt;
      if (f.y > S.rows) { f.y = -1; f.x = S.rand() * S.cols; } if (f.x > S.cols) f.x -= S.cols; if (f.x < 0) f.x += S.cols;
      const c = f.x | 0, r = f.y | 0;
      if (r < 0) continue;
      const j = r * P.cols + c + cam, k = M.kind[j];
      if (k > PANE && !(k === LAND && M.nz[j] !== 0.5 && f.d > 0.4)) continue;
      fb.ink(r * fb.cols + c, f.d > 0.86 ? G['*'] : f.d > 0.5 ? G['•'] : G['·'], 0.86 * l, 0.93 * l, l, lerp(0.5, 1, f.d), 0.12);
    }
  }

  /* ---------- Fire ---------- */

  const EMBER = Color.ramp([[0, '#14080a'], [0.3, '#5e1608'], [0.6, '#e0480c'], [0.85, '#ffb43c'], [1, '#fff2c0']]);
  const FLAME = [[0, '#2a0604'], [0.16, '#8c1806'], [0.36, '#ea4a08'], [0.6, '#ff9c1e'], [0.82, '#ffdb6a'], [1, '#fffbe2']];
  // What burns: the usual orange, or a colour from the shop
  function fuel(S) {
    const it = typeof Effect !== 'undefined' ? Effect.now('fire') : null, c = it && it.fire && it.fire.colors;
    S.flame = c ? { ramp: Color.ramp([[0, '#140408'], [0.18, c[0]], [0.42, c[1]], [0.7, c[2]], [1, c[3]]]), light: mix3(H(it.fire.light), H(c[1]), 0.35).map(v => v * 1.55) } : { ramp: Color.ramp(FLAME), light: [1.5, 0.86, 0.41] };
  }

  function setupPit(S) {
    const P = S.P, s = P.s(FIRE.z), w = Math.ceil(FIRE.open * 2 * s), h = Math.ceil(FIRE.high * 1.02 * s / P.a);
    S.pit = { sub: new SubBuffer(w, h, S.atlas), fb: new FrameBuffer(w, h, S.atlas), x: Math.round(P.X(FIRE.x, FIRE.z) - w / 2), y: Math.round(P.Y(0, FIRE.z) / P.a) - h, w, h, s, next: 0 };
  }
  function setupFire(S) {
    S.hearth = { flare: 0, next: 4 + S.rand() * 9 }; S.fuel = 1;
    S.sparks = Array.from({ length: 40 }, () => ({ k: 0 }));
  }

  function burn(S, t) {
    const q = S.pit, B = q.sub, a = S.aspect, N = S.now, s = q.s, R = S.flame.ramp, W = B.w, H0 = B.h, big = 0.86 + 0.5 * (N.power - 0.9) + 0.35 * S.hearth.flare, logs = LOGS, tip = TONGUES.map((T, n) => T[1] * (0.84 + 0.34 * noise2(t * 1.15, n * 11 + 3) + 0.12 * noise2(t * 3.4, n * 5))), slip = TONGUES.map((T, n) => noise2(t * 0.55, n * 7) * 16);
    B.a.fill(0); B.e.fill(0); B.x0 = 0; B.y0 = 0; B.x1 = W - 1; B.y1 = H0 - 1;
    for (let sy = 0, i = 0; sy < H0; sy++) for (let sx = 0; sx < W; sx++, i++) {
      const x = ((sx + 0.5) / 2 - q.w / 2) / s, h = (q.h * a - (sy + 0.5) / 3 * a) / s;
      if (Math.abs(x) > FIRE.open - 2) continue;
      let v = 0;
      const up = h - 9;
      if (up > -7) {
        // The air above the logs swirls; higher up it carries the flames farther aside
        const lift = smooth(0, 60, up), X = x + (noise3(x * 0.03, up * 0.026 - t * 1.5, t * 0.35) * 17 + noise3(x * 0.075, up * 0.06 - t * 3.1, 7 + t * 0.6) * 7) * (0.18 + 0.82 * lift);
        for (let n = 0; n < TONGUES.length; n++) {
          const T = TONGUES[n], tall = tip[n] * big, e = up / tall;
          if (e > 1) continue;
          // Full at the bottom, drawn out to a point
          const wide = T[2] * (e < 0 ? 1 : Math.pow(1 - e, 0.72) * (1 + 0.5 * e)), d = Math.abs(X - T[0] - slip[n] * lift) / wide;
          if (d < 1) v = Math.max(v, (1 - d * d) * (1.05 - 0.62 * Math.max(0, e)));
        }
        if (v > 0) v *= 0.86 + 0.28 * noise3(x * 0.09, up * 0.05 - t * 3.6, t * 0.9 + 9);
      }
      if (v > 0.05) {
        const m = R.index(clamp(v * 1.12, 0, 1)), o = smooth(0.04, 0.3, v); B.r[i] = R.lut[m]; B.g[i] = R.lut[m + 1]; B.b[i] = R.lut[m + 2]; B.a[i] = o; B.e[i] = 0.16 + 0.5 * clamp(v, 0, 1);
      }
      // Logs, black against the flames, with veins that glow and dim
      for (const l of logs) {
        const c = Math.cos(l.a), n = Math.sin(l.a), u = (x - l.x) * c + (h - l.h) * n, w = (h - l.h) * c - (x - l.x) * n;
        if (Math.abs(u) > l.l || Math.abs(w) > l.r) continue;
        const e = w / l.r, vein = smooth(0.12, 0.62, noise3(u * 0.13 + l.x, w * 0.35, t * 0.16) + 0.22 * noise2(t * 0.7, l.x)) * (0.55 + 0.45 * N.power), top = smooth(0.35, 0.95, e), m = EMBER.index(clamp(0.04 + 0.6 * vein + 0.26 * top * N.power, 0, 1));
        const cut = Math.abs(u) > l.l - 3.4 ? 0.2 : 0;
        B.r[i] = EMBER.lut[m] + cut * 0.5; B.g[i] = EMBER.lut[m + 1] + cut * 0.25; B.b[i] = EMBER.lut[m + 2] + cut * 0.12; B.a[i] = 1; B.e[i] = 0.5 * vein;
      }
      if (h < 5 && B.a[i] < 1) { const c = noise3(x * 0.22, h * 0.4, t * 0.22) * 0.5 + 0.5, m = EMBER.index(clamp(0.2 + c * 0.75 * N.power - Math.abs(x) / 150, 0, 1)); B.r[i] = EMBER.lut[m]; B.g[i] = EMBER.lut[m + 1]; B.b[i] = EMBER.lut[m + 2]; B.a[i] = 1; B.e[i] = 0.35 * c; }
    }
    q.fb.clear(); B.resolve(q.fb, 0, 0, { fill: 0.86, ink: 1.3, grain: 0.2 });
  }
  const TONGUES = [[-4, 80, 20], [-25, 52, 15], [20, 62, 17], [2, 24, 40], [36, 30, 10], [-39, 24, 9]];      // middle, height, half width
  const LOGS = [{ x: -16, h: 9, l: 31, r: 6.5, a: 0.1 }, { x: 19, h: 9.5, l: 29, r: 6.5, a: -0.14 }, { x: 1, h: 19, l: 30, r: 6, a: 0.2 }];

  function spark(S, n, power, wild) {
    for (const p of S.sparks) {
      if (p.k > 0) continue;
      if (n-- <= 0) break;
      p.k = 1; p.wait = S.rand() * 0.3; p.life = 0.7 + S.rand() * 1.4; p.x = FIRE.x + (S.rand() - 0.5) * 62; p.h = 16 + S.rand() * 22; p.vx = (S.rand() - 0.5) * 60 * power; p.vh = (60 + S.rand() * 130) * power; p.z = FIRE.z + (wild && S.rand() < 0.4 ? 14 : -20); p.s = S.rand() * 99;
    }
  }
  function drawSparks(fb, S) {
    const P = S.P, dt = S.dt;
    for (const p of S.sparks) {
      if (p.k <= 0) continue;
      if ((p.wait -= dt) > 0) continue;
      p.k -= dt / p.life; p.vh += (p.z > FIRE.z ? -120 : 26) * dt; p.vx += noise2(S.t * 2.2, p.s) * 190 * dt; p.x += p.vx * dt; p.h = Math.max(1, p.h + p.vh * dt);
      if (p.z < FIRE.z && (p.h > FIRE.high - 6 || Math.abs(p.x - FIRE.x) > FIRE.open - 4)) { p.k = 0; continue; }
      const c = Math.floor(P.X(p.x, p.z)) - S.cam, r = Math.floor(P.Y(p.h, p.z) / P.a), k = p.k;
      if (!fb.inside(c, r) || S.M.z[r * P.cols + c + S.cam] > p.z + 30) continue;
      const m = S.flame.ramp.index(0.45 + 0.55 * k); fb.ink(r * fb.cols + c, k > 0.7 ? G['*'] : k > 0.35 ? G['•'] : G['·'], S.flame.ramp.lut[m], S.flame.ramp.lut[m + 1], S.flame.ramp.lut[m + 2], Math.min(1, k * 2.4), 0.6 + k);
    }
  }

  // Light that hangs in the air: before the hearth, around lamps, under the window
  function drawHalos(fb, S) {
    const P = S.P, N = S.now, F = N.fire, A = P.a;
    const halo = (X, Y, R, c, k) => {
      X -= S.cam;
      for (let r = Math.max(0, Math.floor((Y - R) / A)); r <= Math.min(fb.rows - 1, (Y + R) / A); r++) for (let q = Math.max(0, Math.floor(X - R)); q <= Math.min(fb.cols - 1, X + R); q++) {
        const dx = q + 0.5 - X, dy = (r + 0.5) * A - Y, d = (dx * dx + dy * dy) / (R * R);
        if (d < 1) fb.light(r * fb.cols + q, c[0], c[1], c[2], (1 - d) * (1 - d) * k);
      }
    };
    const f = P.at(FIRE.x, 38, FIRE.z); if (!FIRE.none) halo(f.X, f.Y, 96 * f.s, F, 0.1 * N.power);
    for (const q of S.lamps) if (q.power > 0.3 && (q.T.show === 'front' || q.T.show === 'bent' || q.T.show === 'top')) { const p = P.at(q.x, q.h, q.z); halo(p.X, p.Y, (22 + q.reach * 0.13) * p.s, q.c, 0.15 * q.power * (q.alive ? N.candle : 1) * (q.tv ? 1 : (N.lamps === undefined ? 1 : N.lamps) * dimmed(N))); }
  }

  /* ---------- Actors: drawn live, and hidden behind what stands before them ---------- */

  // Puts back whatever is nearer than z inside a box of screen cells
  function cover(fb, S, x0, y0, x1, y1, z, key) {
    if (S.lens) return coverNear(fb, S, x0, y0, x1, y1, z, key);
    const { P, lit: B, cam, M, own } = S;
    x0 = Math.max(0, x0); y0 = Math.max(0, y0); x1 = Math.min(fb.cols - 1, x1); y1 = Math.min(fb.rows - 1, y1);
    for (let r = y0; r <= y1; r++) for (let c = x0; c <= x1; c++) {
      const j = r * P.cols + c + cam, n = own[j];
      if (M.kind[j] < ROOM || M.kind[j] === CEIL) continue;
      const front = n ? order(S.things[n - 1]) > z : M.z[j] > z + 2 && M.kind[j] !== FLOOR && M.kind[j] !== SLAB && M.kind[j] !== WATER && M.kind[j] !== SIDE;
      if (front && !(key && n && S.things[n - 1].key === key)) fb.copyCell(r * fb.cols + c, B, j);
    }
  }

  // A soft shadow on the floor, longer on the side away from the fire
  function footShadow(fb, S, x, z, w, k) {
    const P = S.P, s = P.s(z), X = P.X(x, z) - S.cam, Y = P.Y(0, z), dx = x - FIRE.x, dz = z - FIRE.z, l = Math.hypot(dx, dz) + 1, far = FIRE.none ? 0 : 70 * S.now.power;
    let ex = dx / l * far * s, ey = Math.max(0, dz / l) * far * 0.36 * s;
    if (OPEN || GLASS) { const f = (46 + 70 * (S.now.gold || 0)) * (1 - S.now.dark) + 4; ex = f * SUNX * s; ey = f * 0.42 * s; k *= 0.55 + 0.45 * (1 - S.now.dark); }
    for (let r = Math.floor((Y - 3 * s * 10) / P.a); r <= (Y + ey + 12 * s) / P.a; r++) for (let c = Math.floor(X - w * s - Math.abs(ex)); c <= X + w * s + Math.abs(ex); c++) {
      if (!fb.inside(c, r)) continue;
      const N = S.lens, M = N ? N.M : S.M, j = N ? N.cell(c, r) : r * P.cols + c + S.cam, kind = M.kind[j];
      if (kind !== FLOOR && kind !== SLAB && !(kind === THING && M.ny[j] === 1)) continue;
      const px = c + 0.5 - X, py = (r + 0.5) * P.a - Y, t = clamp((px * ex + py * ey * 4) / (ex * ex + ey * ey * 4 + 0.01), 0, 1), qx = (px - ex * t) / (w * s * (1 + 0.3 * t)), qy = (py - ey * t) / (w * 0.3 * s), d = qx * qx + qy * qy;
      if (d > 1.6) continue;
      const m = 1 - k * smooth(1.6, 0.2, d) * (1 - 0.8 * t), i = r * fb.cols + c;
      fb.br[i] *= m; fb.bg[i] *= m; fb.bb[i] *= m; fb.lr[i] *= m; fb.lg[i] *= m; fb.lb[i] *= m; fb.ir[i] *= m; fb.ig[i] *= m; fb.ib[i] *= m;
    }
  }

  // A sprite in the light of the place where it is
  function blitLit(fb, src, x, y, c, alpha) {
    x = Math.round(x); y = Math.round(y); if (alpha === undefined) alpha = 1;
    for (let r = Math.max(0, -y); r < Math.min(src.rows, fb.rows - y); r++) for (let q = Math.max(0, -x); q < Math.min(src.cols, fb.cols - x); q++) {
      const j = r * src.cols + q, a = src.cov[j] * alpha, b = src.lov[j] * alpha, g = src.gl[j];
      if (a < 0.02 && b < 0.02 && !g) continue;
      const i = (r + y) * fb.cols + q + x;
      fb.halves(i, src.br[j] * c[0], src.bg[j] * c[1], src.bb[j] * c[2], a, src.lr[j] * c[0], src.lg[j] * c[1], src.lb[j] * c[2], b);
      if (g) fb.ink(i, g, src.ir[j] * c[0], src.ig[j] * c[1], src.ib[j] * c[2], src.ia[j] * alpha, 0);
    }
  }

  /* ---------- Who lives here ----------
     The two and their animals walk around the furniture on a coarse map of
     the floor, and look for places themselves: whatever has a `sit` or a
     `pet` in js/data/items.js, wherever she put it. */

  const CW = 20, CZ = 17, Z0 = 58;
  const cellX = i => -HALF + 14 + (i + 0.5) * CW, cellZ = j => Z0 + (j + 0.5) * CZ;

  /* wide: how much room whoever walks needs beside them. me: who asks ('two' or
     an animal); then everybody else who is there counts as furniture */
  function floorMap(S, wide, me) {
    const m = new Uint8Array(GX * GZ), living = me ? others(S, me) : [];
    for (let j = 0; j < GZ; j++) for (let i = 0; i < GX; i++) {
      const x = cellX(i), z = cellZ(j);
      let shut = Math.abs(x - FIRE.x) < FIRE.half + 14 && z < FIRE.z + 40 || !!POOL && x > POOL.x0 - 16 && x < POOL.x1 + 16 && z > POOL.z0 - 8 && z < POOL.z1 + 14;
      for (const T of S.things) if (T.layer === 'floor' && T.it.h > 14 && Math.abs(x - T.x) < (T.it.foot || T.it.w) * 0.47 + wide && z > T.z - Math.min(46, 12 + (T.it.foot || T.it.w) * 0.2) - 6 && z < T.z + 13) { shut = true; break; }
      for (const q of living) if (Math.pow((x - q.x) / (q.r + wide * 0.8 + 5), 2) + Math.pow((z - q.z) / (q.r * 0.4 + 16), 2) < 1) shut = true;
      m[j * GX + i] = shut ? 1 : 0;
    }
    return m;
  }
  const cellOf = (x, z) => clamp((z - Z0) / CZ | 0, 0, GZ - 1) * GX + clamp((x + HALF - 14) / CW | 0, 0, GX - 1);

  /* The shortest way over free floor, with the corners taken out. null: there is none.
     soft (and always when nobody asks): then the way that squeezes past as little as possible */
  function wayTo(S, x0, z0, x1, z1, wide, me, soft) {
    const m = floorMap(S, wide, me), from = cellOf(x0, z0), to = cellOf(x1, z1); m[from] = m[to] = 0;
    const { prev } = flood(m, from, soft || !me ? 40 : 0); if (prev[to] < 0) return null;
    const pts = [[x1, z1]]; let c = prev[to];
    while (c !== from && c !== prev[c]) { pts.push([cellX(c % GX), cellZ(c / GX | 0)]); c = prev[c]; }
    pts.push([x0, z0]); pts.reverse();
    const clear = (p, q) => { const n = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 9); for (let i = 0; i <= n; i++) if (m[cellOf(lerp(p[0], q[0], i / n), lerp(p[1], q[1], i / n))]) return false; return true; };
    const out = [pts[0]]; let at = 0;
    while (at < pts.length - 1) { let n = pts.length - 1; while (n > at + 1 && !clear(pts[at], pts[n])) n--; out.push(pts[n]); at = n; }
    return out;
  }
  // From one cell to all others. dear: what a step over something costs, 0: nobody steps there
  const AROUND = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]];
  function flood(m, from, dear) {
    const prev = new Int16Array(GX * GZ).fill(-1), cost = new Float32Array(GX * GZ).fill(1e9), line = [from]; prev[from] = from; cost[from] = 0;
    for (let k = 0; k < line.length; k++) {
      const c = line[k], i = c % GX, j = c / GX | 0;
      for (const [di, dj] of AROUND) {
        const a = i + di, b = j + dj, n = b * GX + a; if (a < 0 || b < 0 || a >= GX || b >= GZ || !dear && (m[n] || di && dj && (m[j * GX + a] || m[b * GX + i]))) continue;
        const v = cost[c] + (di && dj ? 1.4 : 1) * (m[n] || di && dj && (m[j * GX + a] || m[b * GX + i]) ? dear : 1); if (v < cost[n] - 0.01) { cost[n] = v; prev[n] = c; line.push(n); }
      }
    }
    return { prev, cost };
  }
  /* The place they can really walk to that is closest to x, z: that spot itself when it is
     free. Whoever stands between furniture gets out of there first */
  function reachNear(S, me, x, z, wide) {
    const A = me === 'two' ? S.couple : me.A, m = floorMap(S, wide || 0, me), from = cellOf(A.X, A.Z), tight = m.slice(); m[from] = 0; let q = flood(m, from, 0), n = 0; for (const c of q.cost) if (c < 1e8) n++;
    if (n < 6) { const s = flood(m, from, 40); let best = -1; for (let c = 0; c < m.length; c++) if (!m[c] && c !== from && (best < 0 || s.cost[c] < s.cost[best])) best = c; if (best >= 0) q = flood(m, best, 0); }
    const goal = cellOf(x, z), ok = c => q.cost[c] < 1e8 && !tight[c] && Math.abs(cellX(c % GX)) < HALF - 40; if (ok(goal)) return [clamp(x, -HALF + 40, HALF - 40), clamp(z, 62, DEEP - 10), 0];
    let best = -1, far = 1e9; for (let c = 0; c < m.length; c++) if (ok(c)) { const d = Math.hypot(cellX(c % GX) - x, (cellZ(c / GX | 0) - z) * 1.3); if (d < far) { far = d; best = c; } }
    return best < 0 ? null : [cellX(best % GX), Math.min(DEEP - 10, cellZ(best / GX | 0)), far];
  }
  const free = (S, x, z, wide, me) => Math.abs(x) < HALF - 40 && !floorMap(S, wide, me)[cellOf(x, z)];

  /* ---------- Through the doors ----------
     front: the place before it, in the room. deep: behind the wall, where one is no longer seen */
  function doorway(d) {
    const s = SIDES[d.wall];
    return s ? { front: [s * (HALF - 46), clamp(d.at, 62, DEEP - 10)], deep: [s * (HALF + 34), clamp(d.at, 62, DEEP - 10)], face: s < 0 ? 'left' : 'right', back: s < 0 ? 'right' : 'left' } : { front: [d.at, 66], deep: [d.at, -26], face: 'away', back: 'front' };
  }
  const PASS = 1.5;                                  // seconds from one side to the other
  // The front door leads to the other house. It is a part of the wall and not one of the doors she can click
  const doorTo = to => to && (DOORS.find(d => d.to === to) || (FRONT && FRONT.to === to ? FRONT : null)) || null;
  const passing = d => d.stairs ? 2.7 : PASS;
  // u: 0 before the door, 1 gone
  function pass(S, A, d, u, h) {
    const w = doorway(d), s = SIDES[d.wall];
    if (d.stairs) {
      // To the first step, and then up or down, one after the other
      const e = clamp((u - 0.2) / 0.8, 0, 1), k = Math.min(1, u / 0.2), n = e * 8, step = (Math.floor(n) + smooth(0.1, 0.75, n % 1)) / 8, up = d.stairs === 'up';
      stand(S, A, s ? lerp(w.front[0], s * (HALF - 6), k) + s * e * 54 : w.front[0], s ? w.front[1] : lerp(w.front[1], 4, k) - e * 60, step * (up ? 158 : -168));
      A.at.scale = 175 * S.P.s(Math.max(A.Z, -56)); A.veil = 1 - smooth(0.88, 1, u); A.beyond = u > 0.2; return;
    }
    stand(S, A, lerp(w.front[0], w.deep[0], u), lerp(w.front[1], w.deep[1], u), h);
    A.at.scale = 175 * S.P.s(Math.max(A.Z, -26)); A.veil = 1 - smooth(s ? 0.42 : 0.62, s ? 0.8 : 1, u); A.beyond = d.out ? false : s ? Math.abs(A.X) > HALF - 12 : A.Z < 6;
  }
  const seenAgain = A => { A.narrow = false; A.veil = 1; A.beyond = A.low = false; };
  // Behind the wall one is only seen through the opening
  function behindWall(fb, S, A, w, h) {
    if (S.lens) { const N = S.lens; for (let r = Math.max(0, Math.floor(A.at.y - h)); r <= Math.min(fb.rows - 1, A.at.y + 2); r++) for (let c = Math.max(0, Math.floor(A.at.x - w)); c <= Math.min(fb.cols - 1, A.at.x + w); c++) if (N.gate[N.cell(c, r)] < (A.low ? 2 : 1)) fb.copyCell(r * fb.cols + c, N.back, r * fb.cols + c); return; }
    const { P, lit: B, cam } = S, x0 = Math.max(0, Math.floor(A.at.x - w)), x1 = Math.min(fb.cols - 1, Math.ceil(A.at.x + w)), y0 = Math.max(0, Math.floor(A.at.y - h)), y1 = Math.min(fb.rows - 1, Math.ceil(A.at.y + 2));
    for (let r = y0; r <= y1; r++) for (let c = x0; c <= x1; c++) { const j = r * P.cols + c + cam, i = r * fb.cols + c; if (S.gate[j] >= (A.low ? 2 : 1)) continue;
      if (S.M.kind[j] >= ROOM) { fb.copyCell(i, B, j); continue; }
      // Up on the roof and above it: the sky again, and what covers it by half
      if (y0 * P.a > P.Y(EAVE * 0.8, 0)) continue; const a = B.cov[j], b = B.lov[j]; fb.copyCell(i, S.sky, i); if (a + b > 0.04) { fb.halves(i, B.br[j], B.bg[j], B.bb[j], a, B.lr[j], B.lg[j], B.lb[j], b); if (B.gl[j]) fb.ink(i, B.gl[j], B.ir[j], B.ig[j], B.ib[j], B.ia[j], B.glow[j]); }
    }
  }
  // A door opens when somebody comes near it, and falls shut behind them
  function updateDoors(S) {
    const D = WOL.Doors, who = []; D.tick(S.dt);
    if (!S.two.gone) who.push([S.two.to || S.two.place, S.two.mode, S.couple]); for (const o of S.solo) who.push([o.to || o.place, o.mode, o.A]);
    // Animals take the flap, if there is one, and where somebody closed the door they wait
    for (const o of S.pets) { const t = o.to || o.spot; if (t && t.door && !t.low && !(o.mode !== 'through' && o.mode !== 'enter' && WOL.Household.shut(t.door.to, o.kind))) who.push([t, o.mode, o.A]); }
    for (const d of FRONT ? DOORS.concat(FRONT) : DOORS) {
      if (d.stairs) continue;
      const w = doorway(d), used = who.some(([t, mode, A]) => t && t.door === d && (mode === 'through' || mode === 'enter' || Math.hypot(A.X - w.front[0], A.Z - w.front[1]) < 70));
      d.hold = used ? 1.1 : (d.hold || 0) - S.dt; const v = D.swing(d.key), want = d.hold > 0 ? 1 : 0; if (v === want) continue;
      if (want && v === 0) S.sound('door', { x: across(S, w.front[0], w.front[1]) });
      D.setSwing(d.key, want ? Math.min(1, v + S.dt / 0.45) : Math.max(0, v - S.dt / 0.7));
    }
  }
  // Open, one sees the sky and the land behind it; the leaf has swung to the left and is only a strip
  function drawFront(fb, S) {
    const v = FRONT ? WOL.Doors.swing('front') : 0; if (v < 0.01) return;
    const { P, M, lit: B, cam } = S, e = v * v * (3 - 2 * v), x0 = P.X(FRONT.at - DOOR.half, 0) - cam, x1 = P.X(FRONT.at + DOOR.half, 0) - cam, edge = 1 - 0.8 * e, r1 = Math.min(fb.rows - 1, Math.floor(P.Y(0, 0) / P.a)), r0 = Math.max(0, Math.floor(P.Y(DOOR.high, 0) / P.a));
    // What is out there: the same view as in the window, and in front of it the ground
    const w0 = P.X(WINDOW.x - WINDOW.half * 0.9, 0) - cam, w1 = P.X(WINDOW.x + WINDOW.half * 0.9, 0) - cam, low = clamp(Math.floor(P.Y(WINDOW.y0 + 8, 0) / P.a) - 1, 0, fb.rows - 1);
    // (behind curtains and bars nothing was painted: then the closest spot beside them)
    const seen = (r, c) => { if (r < 0 || c < 0 || c >= fb.cols) return false; const j = r * P.cols + c + cam; return !S.own[j] && M.kind[j] <= LAND; };
    const viewAt = (r, c) => { for (let d = 0; d < 34; d++) for (const y of [r - d, r + d]) if (y <= low && (y <= r || d < 9)) for (let e = 0; e < 26; e++) { if (seen(y, c + e)) return y * fb.cols + c + e; if (seen(y, c - e)) return y * fb.cols + c - e; } return r * fb.cols + c; };
    for (let r = r0; r <= r1; r++) for (let c = Math.max(0, Math.ceil(x0 - 0.5)); c + 0.5 < x1 && c < fb.cols; c++) {
      const j = r * P.cols + c + cam, i = r * fb.cols + c; if (S.own[j]) continue; const u = (c + 0.5 - x0) / (x1 - x0);
      if (u < edge) { const q = r * P.cols + cam + clamp(Math.floor(x0 + u / edge * (x1 - x0)), 0, fb.cols - 1), k = 1 - 0.34 * e * (1 - u / edge * 0.5); fb.halves(i, B.br[q] * k, B.bg[q] * k, B.bb[q] * k, 1, B.lr[q] * k, B.lg[q] * k, B.lb[q] * k, 1); if (B.gl[q]) fb.ink(i, B.gl[q], B.ir[q] * k, B.ig[q] * k, B.ib[q] * k, B.ia[q], 0); else fb.gl[i] = 0; }
      else { const v = viewAt(Math.min(r, low), Math.floor(lerp(w0, w1, u))), y = Math.floor(v / fb.cols), n = y * P.cols + v % fb.cols + cam, a = B.cov[n], b = B.lov[n]; fb.copyCell(i, S.sky, v); if (a + b > 0.04) { fb.halves(i, B.br[n], B.bg[n], B.bb[n], a, B.lr[n], B.lg[n], B.lb[n], b); if (B.gl[n]) fb.ink(i, B.gl[n], B.ir[n], B.ig[n], B.ib[n], B.ia[n], B.glow[n]); } const k = (0.72 + 0.28 * smooth(0, 0.2, u - edge)) * (r > low ? (SUN ? 0.9 : 1.02) + 0.12 * noise2(c * 0.5, r * 1.3) - 0.012 * (r - low) : 1); if (k !== 1) { fb.br[i] *= k; fb.bg[i] *= k; fb.bb[i] *= k; fb.lr[i] *= k; fb.lg[i] *= k; fb.lb[i] *= k; } }
    }
  }
  const wayOut = (S, unit) => { const to = WOL.Household.next(unit), d = doorTo(to); if (!d) return null; if (WOL.Household.shut(to, unit) && !PETS.includes(unit)) return null;
    const w = doorway(d), i = S.pets.filter(o => o.kind !== unit && o.to && o.to.door === d && o.mode !== 'through' && WOL.Household.shut(to, unit)).length, off = i ? (i % 2 ? 1 : -1) * 52 * Math.ceil(i / 2) : 0, s = SIDES[d.wall];
    return { name: 'door', key: 'way', door: d, low: lowDoor(d, unit), x: w.front[0] + (s ? 0 : off), z: w.front[1] + (s ? Math.abs(off) * 0.6 : 0), h: 0, facing: w.face, base: w.front[1], order: null, pose: 'standing', like: 1 }; };
  const lowDoor = (d, unit) => { const H = WOL.Household; return PETS.includes(unit) && !d.stairs && !d.out && H.flap() && (H.busy(d.to) || H.busy(FACE) || WOL.Doors.swing(d.key) < 0.05); };
  // Called by name: to the middle of the room first, or to whoever called
  function called(S, u, q) {
    if (!S.coming || !S.coming[u]) return null; delete S.coming[u]; const pet = PETS.includes(u), a = S.solo.find(o => o !== q && o.mode === 'stay'), A = !S.two.gone && q !== S.two ? S.couple : a ? a.A : null, f = A ? floorNear(S, q, A.X + (A.X > 0 ? -84 : 84), A.Z + 22) : floorNear(S, q, 0, DEEP * 0.7, u === 'two' ? 20 : 4); if (!f) return null; if (S.bring && S.solo.length === 2) { S.bring = false; S.meet = 0; }
    S.after.push([0.2, () => { const h = headOf(S, u); if (h) WOL.RoomKit.love(S, h.x, h.y - 1, 3); }]);
    return pet ? { key: 'come', x: f[0], z: f[1], h: 0, pose: 'sitting', base: f[1], order: null, long: 24, look: A ? A.X > f[0] ? 'right' : 'left' : null } : { name: 'stand', kind: 'floor', key: 'come', x: f[0], z: f[1], facing: 'front', act: 'stand', quiet: true };
  }
  // Somebody comes in
  function comeIn(S, unit, from) {
    const d = doorTo(from) || DOORS[0] || FRONT; if (!d || recordOf(S, unit)) return;
    if (unit === 'two') { const q = S.two, C = S.couple; q.gone = false; q.order = q.askSolo = q.m = null; q.go = false; q.part = ''; q.mode = 'enter'; q.clock = 0; q.want = {}; q.cover = q.book = q.mug = 0; q.slide = 0; q.place = q.to = wayIn(d); C.narrow = true; C.pose('walking', { seconds: 0 }); C.face(doorway(d).back, 0); pass(S, C, d, 1); return; }
    if (unit === 'he' || unit === 'she') { const w = doorway(d), o = newSolo(S, unit, w.deep[0], w.deep[1]); o.mode = 'enter'; o.clock = 0; o.place = o.to = wayIn(d); o.A.pose('walking', { seconds: 0 }); o.A.face(doorway(d).back, 0); pass(S, o.A, d, 1); return; }
    const o = newPet(S, unit); o.mode = 'enter'; o.clock = 0; o.to = wayIn(d); o.to.low = o.A.low = lowDoor(d, unit); o.A.pose('walking', { seconds: 0 }); o.A.face(doorway(d).back, 0); pass(S, o.A, d, 1); o.h = 0;
  }
  const wayIn = d => { const w = doorway(d); return { name: 'door', key: 'way', door: d, x: w.front[0], z: w.front[1], h: 0, facing: w.back, base: w.front[1], order: null, pose: 'standing' }; };

  // Everybody else on the floor: where they are, and where they are going to be. r: half as wide as they are, in cm
  const girth = o => o.A.width / S_(o) * 0.4, S_ = o => o.A.at.scale / 175;
  function others(S, me) {
    const out = [], q = S.two;
    if (me !== 'two' && q && S.couple && !q.gone) for (const p of [q.mode === 'stay' || q.mode === 'walk' || q.mode === 'rise' ? { x: S.couple.X, z: S.couple.Z, name: q.place.name, seat: q.place.seat } : q.place, q.mode === 'walk' || q.mode === 'rise' ? q.to : null]) if (p && !p.seat) out.push({ x: p.x, z: p.z, r: p.name === 'dance' ? 72 : 42 });
    for (const o of S.solo || []) {
      if (o === me) continue;
      if (!o.place || o.place.seat === undefined || o.mode === 'walk') out.push({ x: o.A.X, z: o.A.Z, r: 26 });
      if ((o.mode === 'walk' || o.mode === 'rise') && o.to && o.to.seat === undefined && !(me && me.who && o.to.name === 'meet')) out.push({ x: o.to.x, z: o.to.z, r: 26 });
    }
    // (An animal before the piano is asked to move over: see giveWay)
    if (S.overlook) return out;
    for (const o of S.pets || []) {
      if (o === me) continue;
      const w = girth(o); if (o.h < 6) out.push({ x: o.A.X, z: o.A.Z, r: w, o });
      if (o.mode !== 'stay' && o.to && o.to.h < 6) out.push({ x: o.to.x, z: o.to.z, r: w, o });
    }
    return out;
  }
  // Somebody right in front? Then wait a moment, as one does
  function ahead(S, me, x, z, dx, dz, r) {
    const l = Math.hypot(dx, dz) + 0.01, near = (X, Z, R) => { const u = ((X - x) * dx + (Z - z) * dz) / l, v = Math.abs((X - x) * dz - (Z - z) * dx) / l; return u > 0 && u < r + R + 12 && v < (r + R) * 0.55; };
    if (me !== 'two' && !S.two.gone && !S.couple.sits && near(S.couple.X, S.couple.Z, 40)) return true;
    for (const o of S.solo) if (o !== me && !o.A.sits && near(o.A.X, o.A.Z, 24)) return true;
    for (const o of S.pets) { if (o === me) break; if (me !== 'two' && o.h < 6 && o.mode === 'walk' && near(o.A.X, o.A.Z, girth(o))) return true; }
    return false;
  }

  // The same for people. They wait for each other; an animal that lies there is asked to move over
  function inTheirPath(S, me, W, r) {
    const l = Math.hypot(W.dx, W.dz) + 0.01, near = (X, Z, R) => { const u = ((X - W.x) * W.dx + (Z - W.z) * W.dz) / l, v = Math.abs((X - W.x) * W.dz - (Z - W.z) * W.dx) / l; return u > 0 && u < r + R + 8 && v < (r + R) * 0.5 && u < W.long - W.at + R; };
    if (me !== 'two' && !S.two.gone && S.two.mode !== 'through' && !(S.couple.sits && S.two.place.seat) && near(S.couple.X, S.couple.Z, 40)) return S.two;
    for (const o of S.solo) { if (o === me || o.mode === 'through' || o.mode === 'enter' || o.A.sits && o.place.seat || o.to && o.to.name === 'meet') continue; if (o.mode === 'walk' && me !== 'two' && S.solo.indexOf(o) > S.solo.indexOf(me)) continue; if (near(o.A.X, o.A.Z, 22)) return o; }
    for (const o of S.pets) if (o.h < 6 && o.mode === 'stay' && near(o.A.X, o.A.Z, girth(o) * 0.8)) return o;
    return null;
  }
  // A step further on the way. True: they are there. again: looks for another way
  function goOn(S, q, me, W, dt, r, again) {
    const by = inTheirPath(S, me, W, r); q.held = by ? (q.held || 0) + dt : Math.max(0, (q.held || 0) - dt * 2);
    if (by && by.kind && q.held > 0.3 && !(by.moved > S.t)) { by.moved = S.t + 5; wakePet(S, by, stroll(S, by)); }
    if (q.held > 1 && !(q.round > S.t)) { q.round = S.t + 4; again(); return false; }
    return follow(S, q.way, dt, by && q.held < 2.4);
  }

  // Puts somebody at a place of the room (his height is 175 cm)
  function stand(S, A, x, z, h) { const P = S.P; A.X = x; A.Z = z; A.at.x = P.X(x, z) - S.cam; A.at.y = P.Y(h || 0, z) / P.a; A.at.scale = 175 * P.s(z); if (A.two) A.cam = clamp((P.Y(60, z + 10) - P.Y(60, z)) / (10 * P.s(z)), 0.13, 0.32); }        // seen from above as much as the floor they stand on

  function follow(S, W, dt, wait) {
    W.v += ((wait ? 0 : W.speed * (W.brake || 1) * Math.min(1, (W.long - W.at) / 26 + 0.25)) - W.v) * damp(4, dt); W.at = Math.min(W.long, W.at + W.v * dt);
    let d = W.at, i = 1; while (i < W.pts.length - 1 && d > W.len[i]) { d -= W.len[i]; i++; }
    const p = W.pts[i - 1], q = W.pts[i], t = clamp(d / (W.len[i] || 1), 0, 1);
    W.x = lerp(p[0], q[0], t); W.z = lerp(p[1], q[1], t); W.dx = q[0] - p[0]; W.dz = q[1] - p[1];
    return W.at >= W.long - 0.01;
  }
  // Nobody turns on a corner like a soldier: they are cut, a step before and a step after
  const rounded = pts => {
    if (pts.length < 3) return pts; const out = [pts[0]];
    for (let i = 1; i < pts.length - 1; i++) { const a = pts[i - 1], b = pts[i], c = pts[i + 1], la = Math.hypot(b[0] - a[0], b[1] - a[1]), lc = Math.hypot(c[0] - b[0], c[1] - b[1]), r = Math.min(24, la / 2, lc / 2); if (r < 3) { out.push(b); continue; } const p = [b[0] + (a[0] - b[0]) * r / la, b[1] + (a[1] - b[1]) * r / la], q = [b[0] + (c[0] - b[0]) * r / lc, b[1] + (c[1] - b[1]) * r / lc]; for (let k = 0; k <= 4; k++) { const t = k / 4, u = 1 - t; out.push([u * u * p[0] + 2 * u * t * b[0] + t * t * q[0], u * u * p[1] + 2 * u * t * b[1] + t * t * q[1]]); } }
    out.push(pts[pts.length - 1]); return out;
  };
  const journey = (way, speed) => { const pts = rounded(way); const len = [0]; let long = 0; for (let i = 1; i < pts.length; i++) { len[i] = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); long += len[i]; } return { pts, len, long, at: 0, v: 0, speed, x: pts[0][0], z: pts[0][1], dx: 0, dz: 0 }; };

  /* ---------- The two ---------- */

  function placesOfTwo(S, me) {
    const out = [];
    for (const T of S.things) if (T.it.sit && T.layer === 'floor' && T.it.w >= 150) {
      const x = T.x + (T.flip ? -1 : 1) * (T.it.sit.x - T.it.w / 2);
      out.push({ name: 'seat', kind: T.it.does || 'sofa', key: T.key, x, z: T.z, seat: T.it.h - T.it.sit.y, facing: 'front', like: 3.4, front: [x, Math.min(DEEP - 8, T.z + 24)] });
    }
    // On the floor beside the hearth, on whichever side there is room
    if (!FIRE.none) for (const side of [1, -1]) { const x = FIRE.x + side * 92, z = 122; if (free(S, x, z, 8, me)) { out.push({ name: 'hearth', kind: 'hearth', x, z, seat: 0, facing: side > 0 ? 'left' : 'right', like: 2.2 }); break; } }
    out.push(...placesAt(S, me, true));
    const hidden = x => S.things.some(T => T.layer === 'floor' && T.it.h > 50 && T.z > 64 && Math.abs(T.x - x) < T.it.w / 2 + 30);
    for (const dx of [-20, 20, -52, 52]) if (!WINDOW.none && free(S, WINDOW.x + dx, 66, 4, me) && !hidden(WINDOW.x + dx)) { out.push({ name: 'window', kind: 'window', x: WINDOW.x + dx, z: 62, facing: 'away', like: 1.5 }); break; }
    // They dance where they hide nothing she may want to touch, if there is such a place
    // (a lamp or the gramophone behind their backs could not be touched; what hangs above their heads does not count)
    const hides = (x, z) => S.things.some(T => { const q = T.it.use && T.box, P = S.P, s = P.s(z); return q && T.z < z && Math.abs(q.left + q.wide / 2 - P.X(x, z)) < 44 * s + q.wide * 0.2 && q.top * P.a > P.Y(165, z); });
    const room = [[24, 222], [120, 228], [60, 258], [190, 232], [-10, 180], [-190, 240], [-90, 226], [-40, 262]].map(p => [p[0] * HALF / 348, p[1] * DEEP / 300]).filter(p => free(S, p[0], p[1], 34, me)), away = p => Math.min(...DOORS.map(d => SIDES[d.wall] ? 200 : Math.abs(d.at - p[0]))), spot = room.find(p => !hides(p[0], p[1])) || (DOORS.length > 3 ? room.sort((a, b) => away(b) - away(a))[0] : room[0]);
    if (spot) out.push({ name: 'dance', kind: 'dance', x: spot[0], z: spot[1], facing: 'front', like: 0.9 }, { name: 'stand', kind: 'floor', x: spot[0], z: spot[1], facing: 'front', like: 0.5 });
    if (!out.length) out.push({ name: 'stand', kind: 'floor', x: 0, z: DEEP * 0.79, facing: 'front', like: 1 });
    return out;
  }

  /* Places that belong to a thing in the middle of the floor: a table for two, a fort, a
     board game, something to look at. People stand (or sit) before it or beside it */
  function placesAt(S, me, two, used) {
    const out = [];
    for (const T of S.things) {
      const d = T.it.does; if (!d || T.key === S.recital || T.it.sit || used && used(T.key)) continue; const side = T.flip ? -1 : 1;
      if (T.layer === 'floor' && T.it.stand && (two ? T.it.pair : true)) { const x = T.x + side * (T.it.stand.x - T.it.w / 2), z = Math.max(64, T.z + (T.it.stand.z || 26)); S.overlook = true; const ok = free(S, x, z, two ? 14 : 0, me); S.overlook = false; if (ok) out.push({ name: 'busy', kind: d, key: T.key, x, z, facing: T.it.stand.facing || 'away', like: 3 }); continue; }
      if (T.layer === 'floor' && T.it.around) { const x = T.x, z = Math.min(DEEP - 12, T.z + T.it.around); if (Math.abs(x) < HALF - 60 && free(S, x, z, 8, me)) out.push({ name: 'around', kind: d, key: T.key, x, z, facing: 'front', like: 2.6 }); continue; }
      // Something that swims: from the edge of the water
      if (T.it.swims) { if (!POOL) continue; for (const dx of [0, -70, 70, -130, 130]) { const x = clamp(T.x + dx, POOL.x0 + 20, POOL.x1 - 20), z = POOL.z0 - 22; if (free(S, x, z, two ? 10 : 0, me)) { out.push({ name: 'busy', kind: d, key: T.key, x, z, facing: 'front', like: 3 }); break; } } continue; }
      // A small chess set: down at the table it stands on, or on their feet before the shelf
      if (d === 'chess' && T.host) {
        const B = T.host, low = B.layer === 'floor' && B.it.surface && B.it.surface.kind === 'table' && B.it.h < 96 && B.it.w <= 190, x = low ? B.x : T.x, z = low ? Math.min(DEEP - 12, B.z + 44) : Math.max(66, B.z + 28);
        if (Math.abs(x) < HALF - (low ? 60 : 40) && free(S, x, z, low ? 8 : two ? 14 : 0, me)) out.push({ name: low ? 'around' : 'busy', kind: d, key: T.key, x, z, facing: low ? 'front' : 'away', like: 2.2 }); continue;
      }
      // To the side of it, on the floor, where one sees it well
      if (T.it.beside) for (const s of [1, -1]) { const x = T.x + s * ((T.host ? T.host.it.w : T.it.w) / 2 + T.it.beside), z = Math.max(84, (T.host ? T.host.z : T.z) + 24); if (free(S, x, z, 6, me)) { out.push({ name: 'beside', kind: d, key: T.key, x, z, seat: 0, facing: 'front', like: 2 }); break; } }
    }
    // What the place itself has: the edge of the pool, the railing with the view
    if (POOL && !(used && used('edge'))) for (const dx of [16, -60, 90, -130, 160]) { const x = (POOL.x0 + POOL.x1) / 2 + dx, z = POOL.z0 - 22; if (free(S, x, z, two ? 10 : 0, me)) { out.push({ name: 'edge', kind: 'edge', key: 'edge', x, z, facing: 'front', like: 2.6 }); break; } }
    if (OPEN && OPEN.back.kind === 'rail' && !(used && used('rail'))) for (const x of [166, -200, 130, -230, 0]) if (free(S, x, 66, two ? 14 : 4, me)) { out.push({ name: 'rail', kind: 'rail', key: 'rail', x, z: 62, facing: 'away', like: 2.6 }); break; }
    return out;
  }

  /* What the room offers, for the director: every activity at every place that
     can hold it. And the time and the weather it decides by. */
  const nowOf = S => { const d = new Date().getDay(); return { t: WOL.Household.clock, hour: S.hour(), weekend: d === 0 || d === 6, storm: S.storm > 0.3 }; };
  const has = (S, what) => !what || (what === 'dog' ? WOL.Pack.list().some(k => CHARACTERS[k].kind === 'dog') : S.things.some(T => T.it.gives === what));
  const intime = (a, h) => !a.only || (a.only.from <= a.only.to ? h >= a.only.from && h < a.only.to : h >= a.only.from || h < a.only.to);
  const atIt = (S, unit, a) => S.solo.some(o => o.who !== unit && (o.mode === 'stay' || o.mode === 'sit' || o.mode === 'turn' ? o.act === a || o.place && o.place.act === a : o.to && o.to.act === a));
  const actsAt = (S, p, unit, hers) => Object.keys(ACTIVITIES).filter(a => !ACTIVITIES[a][hers ? 'alone' : 'told'] && !(a === 'tryon' && S.fitted && S.fitted[unit] > S.t) && !(ACTIVITIES[a].once && atIt(S, unit, a)) && intime(ACTIVITIES[a], S.hour()) && ACTIVITIES[a].at.includes(p.kind) && has(S, ACTIVITIES[a].needs) && WOL.Director.fits(a, unit) && (a === 'dance') === (p.name === 'dance') && (a !== 'dance' || hers || musical(S)));
  // On their own they dance only to something that plays in here: it is on already, or it stands here and they put it on
  const musical = S => !!(S.tune && S.tune.on) || S.things.some(T => T.it.id === 'gramophone' || T.it.waltz);
  const offers = (S, places, unit) => [].concat(...places.map(p => actsAt(S, p, unit).map(act => ({ act, place: p }))));
  function decide(S, unit, places) {
    const o = WOL.Director.pick(unit, offers(S, places, unit), nowOf(S), S.rand); return o ? Object.assign({}, o.place, { act: o.act }) : places[0];
  }
  /* ---------- Still at it ----------
     She goes to another room, or out of the house, or opens a game, and comes back: whoever
     was at something is still at it, for as long as it would have lasted. AT keeps, for
     each of them, the room, the place, what they do there and how much of it is left. It is
     noted twice a second and never saved. Time that really went by counts, also with
     the door of the house closed. */
  const AT = new Map(); let sung = null;
  const since = q => Math.max(WOL.Household.clock - q.clock, (Date.now() - q.at) / 1000);
  function jot(S) {
    if (S.tiny || S.view !== 'room' || S.show || S.hush || S.bedtime || S.map) return; const H = WOL.Household, here = new Set();
    const note = (u, left, q) => { here.add(u); AT.set(u, Object.assign(q, { room: FACE, left: Math.min(left, 240), clock: H.clock, at: Date.now() })); H.stays(u, Math.min(left, 240)); };
    const deed = (u, q) => {
      if (q.gone) return; const to = q.mode === 'stay' || q.mode === 'unwind' && !q.to ? q.place : q.mode === 'sit' || q.mode === 'turn' ? q.place : q.to; if (!to || to.door || to.key === 'queue' || to.name === 'meet') return;
      const p = Object.assign({}, to, { act: q.mode === 'stay' ? q.act : to.act, again: true }); delete p.play; if (q.mode === 'stay' && q.left <= 0) return; note(u, q.mode === 'stay' ? q.left : 20, { p, deeds: q.deeds });
    };
    deed('two', S.two); for (const o of S.solo) deed(o.who, o);
    for (const o of S.pets) { const s = o.mode === 'stay' ? o.spot : o.to; if (o.gone || !s || s.door || o.mode === 'stay' && o.left <= 0) continue; note(o.kind, o.mode === 'stay' ? o.left : 14, { p: Object.assign({}, s), base: (S.byKey.get(s.key) || {}).x, pose: o.mode === 'stay' && (o.A.P.rest || o.A.name === 'sitting') ? o.A.name : s.pose, yaw: o.mode === 'stay' ? o.A.yaw : null }); }
    for (const [u, q] of AT) if (q.room === FACE && !here.has(u)) AT.delete(u);
    const t = S.tune; if (t && t.on) sung = { room: FACE, key: t.key, id: t.id, left: t.left, clock: H.clock, at: Date.now() }; else if (sung && sung.room === FACE) sung = null;
  }
  // What this one was at in here, if there is something left of it
  function still(u) { const q = AT.get(u); if (!q || q.room !== FACE) return null; const t = since(q), left = Math.max(q.left - t, t < 6 ? 3 : 0); return left > 0 ? Object.assign({}, q, { left }) : null; }
  function resume(S, u, places) {
    const q = still(u); if (!q) return null; const p = q.p, now = p.key ? places.find(n => n.key === p.key && n.name === p.name) : p.seat !== undefined || p.name === 'window' ? places.find(n => n.name === p.name) : free(S, p.x, p.z, 0) ? p : null;
    if (!now || p.name === 'dance' && p.act === 'dance' && !musical(S)) return null; q.p = Object.assign({}, now, { act: p.act, dish: p.dish, own: p.own, again: true }); return q;
  }
  function resting(S, o) {
    const q = still(o.kind); if (!q) return null; const s = q.p, on = s.key && s.key.includes('-') ? S.byKey.has(s.key.slice(0, s.key.lastIndexOf('-'))) : false;
    // The very same end of the sofa, as long as the sofa has not been moved
    const T = S.byKey.get(s.key), now = T && (T.x === q.base && s.pose ? s : placesForPets(S, o).find(n => n.key === s.key)); if (!now && (s.leap || T || (s.swim ? !POOL : s.h > 6 ? !on : !free(S, s.x, s.z, 0)))) return null;
    q.p = Object.assign({}, now || s, { pose: q.pose || s.pose }); return q;
  }

  // How long it takes, and that it was done
  function begun(S, unit, act) { const l = ACTIVITIES[act] ? ACTIVITIES[act].last : [16, 34]; if (!S.tiny) WOL.Director.done(unit, act, nowOf(S)); return l[0] + S.rand() * (l[1] - l[0]); }
  // So many are on their feet at the moment. When there are enough of them, the others stay a little longer
  const astir = S => (!S.two.gone && S.two.mode !== 'stay' ? 1 : 0) + S.solo.filter(o => o.mode !== 'stay').length + S.pets.filter(o => o.mode !== 'stay' && o.mode !== 'wait').length;

  function setupTwo(S) {
    if (sung && sung.room === FACE && !S.tiny) { const left = sung.left - since(sung); if (left > 2 && S.byKey.has(sung.key)) S.tune = { key: sung.key, id: sung.id, on: true, left, next: 0.5 }; }
    const places = placesOfTwo(S), was = WOL.Household.apart ? null : resume(S, 'two', places), first = was ? was.p : S.found ? decide(S, 'two', places) : places[0], q = S.two = { place: first, mode: 'stay', clock: 0, act: '', left: 0, way: null, book: 0, mug: 0, cover: 0, want: {}, hearts: [], notes: [], wait: 0 };
    const C = S.couple = WOL.placeCouple(S, { x: 0, y: 0, scale: 175 * S.P.s(first.z), pose: first.seat === undefined ? 'standing' : 'sitting', facing: first.facing, seat: (first.seat || 0) * S.P.s(first.z), context: 'default', lighting: { rimSide: -1, rimPower: 0.5, show: 0.86 } });
    stand(S, C, first.x, first.z); settleDown(S, true); if (was) { q.deeds = was.deeds; if (q.left < 1e8) q.left = was.left; } q.gone = WOL.Household.where('two') !== FACE || WOL.Household.out('two');
    q.cover = q.want.cover || 0; q.book = q.want.book || 0; q.mug = q.want.mug || 0;
    setupSolo(S);
  }

  const choose = (S, list) => { let n = 0; for (const l of list) n += l[1]; n *= S.rand(); for (const l of list) if ((n -= l[1]) <= 0) return l[0]; return list[0][0]; };

  // Arrived: what do they do here?
  function settleDown(S, first) {
    const q = S.two, C = S.couple, p = q.place, R = S.rand, sit = p.seat !== undefined, slow = first ? { seconds: 0 } : {};
    q.deeds = (q.deeds || 0) + 1; q.mode = 'stay'; q.clock = 0; q.act = first && p.kind === 'sofa' && !(p.again && p.act) ? 'cuddle' : p.act || decide(S, 'two', [p]).act || 'stand'; q.left = begun(S, 'two', q.act); q.next = 7 + R() * 9; q.want = {};
    if (p.name !== 'dance' && WOL.Household.goal('two')) q.left = 2.5 + R() * 2;
    if (S.tune && S.tune.on && p.name === 'dance') q.left = 1e9;
    if (sit) C.seat = p.seat * S.P.s(p.z);
    if (q.act === 'cuddle') { C.pose(p.name === 'seat' ? 'sitting' : R() < 0.5 ? 'arm-around' : 'sitting', Object.assign({ sit: true }, slow)); q.want.cover = p.name === 'seat' ? 1 : 0; }
    else if (q.act === 'read') { C.pose('sitting', Object.assign({ look: 'down' }, slow)); q.want.book = q.want.cover = 1; }
    else if (q.act === 'tea') { C.pose('sitting', slow); q.want.mug = 1; q.want.cover = p.name === 'seat' && R() < 0.5 ? 1 : 0; }
    else if (q.act === 'talk') C.pose('leaning-together', Object.assign({ sit, look: 'each' }, slow));
    else if (q.act === 'look' || q.act === 'stand') C.pose('arm-around', slow);
    else if (q.act === 'rest') C.pose('sitting', slow);
    else if (q.act === 'hug') C.pose('leaning-together', slow);
    else if (q.act === 'dance') { C.pose('dancing'); q.turn = 0; }
    WOL.Moments.begin(S, q, first); if (!S.tiny && WOL.Household.goal('two')) q.left = Math.min(q.left, 1.5);
  }

  // The pose they come back to after a small moment
  const before = q => q.act === 'cuddle' || q.act === 'read' || q.act === 'tea' || q.act === 'rest' ? ['sitting', { look: q.act === 'read' ? 'down' : 'out' }] : ['arm-around', { sit: q.place.seat !== undefined }];

  // Now and then something small, never on the beat
  function little(S) {
    const q = S.two, C = S.couple, sit = q.place.seat !== undefined, R = S.rand, r = R();
    q.next = 5 + R() * R() * 15;
    if (C.busy) { q.next = 1.5; return; }
    if (q.act === 'dance') { if (r < 0.6) C.twirl(1.7 + R() * 0.5, 1); else C.pose('hugging', { then: [1.6 + R(), 'dancing'] }); return; }
    const back = before(q);
    // Never the same thing twice in a row
    const read = q.act === 'read', slow = { sit, seconds: 1 + R() * 0.6 }, how = back[1] || {}, list = {
      laugh: [2, () => { C.laugh(1.6 + R()); if (!read && R() < 0.5) C.look('each'); }],
      each: [2, () => { C.look('each'); q.glance = 1.8 + R() * 2.4; }],
      kiss: [read ? 1.2 : 2, () => kiss(S, back)],
      lean: [read ? 0.8 : 2, () => C.pose('leaning-together', Object.assign({}, slow, { look: read ? 'down' : R() < 0.5 ? 'out' : 'up', then: [4 + R() * 6, back] }))],
      arm: [sit && !read && !q.want.mug ? 1.6 : 0, () => C.pose('arm-around', Object.assign({}, slow, { look: R() < 0.5 ? 'each' : 'out', then: [4 + R() * 7, back] }))],
      dream: [1.2, () => C.pose(back[0], Object.assign({}, how, slow, { look: 'up', fwd: -0.07, then: [2 + R() * 2, [back[0], Object.assign({}, how, slow)]] }))],
      near: [read ? 1.8 : 0, () => C.pose(back[0], Object.assign({}, how, slow, { fwd: 0.13, look: 'down', then: [2 + R() * 2, () => { S.sound('page', { x: across(S, C.X, C.Z) }); }, 0.2, [back[0], Object.assign({}, how, slow)]] }))],
      stretch: [sit ? 0.5 : 0, () => C.pose('yawning', { sit, then: [1.4, back] })]
    }, names = Object.keys(list).filter(n => list[n][0] && n !== q.did); let w = r * names.reduce((t, n) => t + list[n][0], 0), name = names[0]; for (const n of names) if ((w -= list[n][0]) <= 0) { name = n; break; }
    q.did = name; list[name][1]();
  }
  function kiss(S, back) {
    const q = S.two, C = S.couple, sit = q.place.seat !== undefined, s = C.pose('kiss', { sit, then: [1.8 + S.rand() * 1.4, back || before(q)] });
    q.quiet = s + 3.4; q.puff = s * 0.8;
  }

  function hearts(S, n, who) {
    const p = (who || S.couple).anchor('top');
    for (let i = 0; i < n; i++) S.two.hearts.push({ x: p.x + (S.rand() - 0.5) * 9, y: p.y - S.rand() * 1.5, vx: (S.rand() - 0.5) * 5, v: 2.4 + S.rand() * 2.8, k: 1 + S.rand() * 0.4, s: S.rand() * 9, g: S.rand() < 0.7 ? G['♥'] : G['♡'], c: Color.palettes.hearts[S.rand() * 6 | 0] });
  }

  function leavePlace(S, next) {
    const q = S.two, C = S.couple, p = q.place;
    q.want = {}; q.to = next; q.mode = 'rise'; q.clock = 0;
    if (WOL.Moments.end(S, q)) { q.mode = 'unwind'; return; }
    if (p.seat !== undefined) C.pose('standing', { seconds: 1.5 }); else C.pose('standing', { seconds: 0.8 });
  }
  // Whoever naps right where they are going to stand gets up and finds another spot
  function giveWay(S, t) {
    if (t.name !== 'busy') return;
    for (const o of S.pets) if (o.mode === 'stay' && o.h < 6 && o.spot && Math.abs(o.A.X - t.x) < 46 + girth(o) && Math.abs(o.A.Z - t.z - 6) < 40) wakePet(S, o);
  }
  function setOff(S) {
    const q = S.two, C = S.couple, t = q.to, goal = t.front || [t.x, t.z]; giveWay(S, t);
    const pts = wayTo(S, C.X, C.Z, goal[0], goal[1], 30, 'two') || wayTo(S, C.X, C.Z, goal[0], goal[1], 8, 'two') || wayTo(S, C.X, C.Z, goal[0], goal[1], 8, 'two', true);
    q.way = journey(pts, 62 * brisk(S, q)); q.mode = 'walk'; q.clock = 0; q.headed = ''; C.pose('walking', { seconds: 0.7 });
  }
  // Which way they show themselves while they go along (dx, dz)
  const heading = (dx, dz) => Math.abs(dx) > Math.abs(dz) * 0.8 ? dx > 0 ? 'right' : 'left' : dz > 0 ? 'front' : 'away';

  function updateTwo(S) {
    const q = S.two, C = S.couple, dt = S.dt, P = S.P, R = S.rand;
    if (q.gone) return;
    q.clock += dt; if (q.quiet > 0) q.quiet -= dt; if (asked(q)) { obeyTwo(S); if (q.gone) return; }
    if (q.puff > 0 && (q.puff -= dt) <= 0) hearts(S, 5 + R() * 4 | 0);
    if (q.glance > 0 && (q.glance -= dt) <= 0 && !C.busy) C.look(q.act === 'read' ? 'down' : 'out');
    const tune = S.tune && S.tune.on, song = S.music.playing;
    if (q.mode === 'stay') {
      const p = q.place;
      if (!S.still && !S.hush) q.left -= dt;
      WOL.Moments.tick(S, q, dt); if ((q.next -= dt) <= 0 && !WOL.Moments.calm(q)) little(S);
      if (q.act === 'dance') {
        // Round and round, in small circles that wander
        q.turn += dt; const e = smooth(0, 2.5, q.turn), w = 0.4 + 0.25 * noise2(q.turn * 0.13, 5);
        C.whirl += w * e * dt * (C.spin || C.name !== 'dancing' ? 0.2 : 1);
        stand(S, C, p.x + e * (24 * Math.sin(q.turn * 0.31) + 8 * noise2(q.turn * 0.2, 9)), clamp(p.z + e * 11 * Math.sin(q.turn * 0.47 + 1), 60, DEEP - 6));
      } else {
        // They move over a little for an animal on the same sofa
        const o = p.key && S.pets.find(n => n.h > 6 && n.spot && n.spot.key === p.key); q.slide = (q.slide || 0) + ((o ? o.spot.x < p.x ? 11 : -11 : 0) - (q.slide || 0)) * damp(1.5, dt);
        stand(S, C, p.x + q.slide, p.z);
      }
      // Music from the gramophone gets them on their feet
      if (tune && p.name !== 'dance' && !WOL.Moments.calm(q) && q.clock > 1.5 && !(q.quiet > 0)) q.left = 0;
      if (q.left <= 0 && !tune && !WOL.Household.goal('two') && !WOL.Director.room(astir(S))) q.left = 2 + R() * 4;
      if (q.left <= 0 && !(q.quiet > 0) && !C.busy && !S.still) {
        // They have done something together. Mostly each goes on alone then; now and then they stay with it, or go elsewhere hand in hand
        const H = WOL.Household, kept = H.sent('two') === FACE, late = S.hour() >= 23 || S.hour() < 6, busy = tune || song && q.act === 'dance' || kept || H.goal('two'), part = !busy && R() < (q.deeds > 1 ? late ? 0.35 : 0.72 : 0.1), out = !part && !(tune || song && q.act === 'dance') && (H.goal('two') || R() < H.restless('two')) && (wayOut(S, 'two') || H.sent('two') && queueAt(S, 'two'));
        const places = placesOfTwo(S, 'two').filter(n => n.name !== p.name || n.key !== p.key), dance = places.find(n => n.name === 'dance');
        if (part) { leavePlace(S, p); q.part = R() < 0.5 ? 'he' : 'she'; }
        else if (out) leavePlace(S, out);
        else if (tune && dance) leavePlace(S, dance);
        else if (places.length) leavePlace(S, song && dance && musical(S) && R() < 0.3 ? dance : decide(S, 'two', places));
        else q.left = 20;
      }
    } else if (q.mode === 'unwind') {
      // Each of them on their own came back to where they stood: one pair again
      const f = q.place.front || [q.place.x, q.place.z], cast = WOL.Moments.cast(q); WOL.Moments.tick(S, q, dt);
      if (WOL.Moments.back(S, q, dt)) { stand(S, C, f[0], f[1]); if (cast) { const r = cast.some(p => p.A.house === 'robe') ? Object.assign({}, ...cast.map(p => p.A.own)) : null; if (r || C.house) { C.dress(r); C.house = r ? 'robe' : ''; } C.pose('standing', { seconds: 0 }); C.face('front', 0); } if (q.part) { const who = q.part; q.part = ''; partTwo(S, who); return; } if (q.to) setOff(S); }
    } else if (q.mode === 'rise') {
      const p = q.place, f = p.front || [p.x, p.z], e = smooth(0.35, 1.45, q.clock);
      stand(S, C, lerp(p.x + (p.key && q.slide || 0), f[0], e), lerp(p.z, f[1], e));
      if (C.whirl) { const to = Math.round(C.whirl / TAU) * TAU; C.whirl += (to - C.whirl) * damp(4, dt); if (Math.abs(C.whirl - to) < 0.03) C.whirl = 0; }
      if (q.clock > 1.6) { C.whirl = 0; if (q.part) { const who = q.part; q.part = ''; partTwo(S, who); return; } setOff(S); }
    } else if (q.mode === 'walk') {
      const x0 = C.X, z0 = C.Z, there = goOn(S, q, 'two', q.way, dt, 40, () => setOff(S)), W = q.way;
      stand(S, C, W.x, W.z);
      const side = Math.abs(W.x - x0), all = Math.hypot(side, W.z - z0); if (all > side) C.travel((all - side) / 175);
      const face = heading(W.dx, W.dz);
      if (face !== q.headed && W.long - W.at > 12) { q.headed = face; C.face(face, 0.7); }
      if (there) {
        q.place = q.to; const p = q.place; q.clock = 0;
        if (p.door) { q.mode = 'through'; C.narrow = true; C.pose('walking', { seconds: 0.5 }); C.face(p.facing, 0.5); return finishTwo(S); }
        C.face(p.facing, 1);
        if (p.front) { q.mode = 'sit'; C.pose('standing', { seconds: 0.8 }); } else { q.mode = 'turn'; if (p.name !== 'dance') C.pose('standing', { seconds: 0.8 }); }
      }
    } else if (q.mode === 'through' || q.mode === 'enter') {
      const u = clamp((q.clock - (q.mode === 'through' ? 0.5 : 0.35)) / passing(q.place.door), 0, 1), z = C.Z, x = C.X; pass(S, C, q.place.door, q.mode === 'through' ? u : 1 - u); C.travel(q.place.door.stairs ? dt * 0.34 : Math.max(0, Math.abs(C.Z - z) - Math.abs(C.X - x) * 0.2) / 175);
      if (u >= 1) {
        if (q.mode === 'through') { q.gone = true; if (C.house) { C.dress(null); C.house = ''; } WOL.Household.move('two', q.place.door.to); seenAgain(C); return; }
        seenAgain(C); q.go = false; if (q.askSolo) { const [who, to] = q.askSolo; q.askSolo = null; q.then = [who, to]; partTwo(S, who); return; } const on = WOL.Household.goal('two') && (wayOut(S, 'two') || WOL.Household.sent('two') && queueAt(S, 'two')), places = placesOfTwo(S, 'two'); q.to = q.order || on || called(S, 'two', q) || decide(S, 'two', places); q.order = null; setOff(S);
      }
    } else if (q.mode === 'turn') { if (q.clock > 0.8) settleDown(S); }
    else if (q.mode === 'sit') {
      const p = q.place, e = smooth(0.8, 1.9, q.clock);
      if (q.clock > 0.8 && !C.sits) { C.seat = p.seat * P.s(p.z); C.pose('sitting', { seconds: 1.4 }); }
      stand(S, C, lerp(p.front[0], p.x, e), lerp(p.front[1], p.z, e));
      q.slide = 0;
      if (q.clock > 2.4) settleDown(S);
    }
    finishTwo(S);
  }
  function finishTwo(S) {
    const q = S.two, C = S.couple, dt = S.dt;
    if (C.sits && !WOL.Moments.cast(q)) C.seat = (q.place.seat || 0) * C.at.scale / 175;            // in a scene the scene knows how high they sit
    for (const k of ['cover', 'book', 'mug']) q[k] += ((q.want[k] || 0) - q[k]) * damp(k === 'cover' ? 2.4 : 4, dt);
    // Fire and lamps on them
    if ((q.shine = (q.shine || 0) - dt) <= 0) { q.shine = 1 / 16; shineOn(S, C, C.X, C.Z, 90); }
    if (!WOL.Moments.cast(q)) C.update(dt);
  }
  function floatHearts(S) {
    const q = S.two, dt = S.dt; if (!q.hearts.length) return;
    q.hearts = q.hearts.filter(h => { h.k -= dt * 0.55; h.y -= h.v * S.fine * dt; h.x += (h.vx + Math.sin(S.t * 2.4 + h.s) * 2.2) * S.fine * dt; h.vx *= 1 - dt; return h.k > 0; });
  }

  const LC = [0, 0, 0];
  function shineOn(S, A, x, z, h, animal) {
    const P = S.P, c = lightAt(S, x, h, z, LC), N = S.now, F = N.fire, m = Math.max(F[0], F[1], F[2]), d = Math.hypot(x - FIRE.x, z - FIRE.z);
    if (!A.warmth) A.warmth = { x: 0, y: 0 };
    A.warmth.x = P.X(FIRE.x, FIRE.z) - S.cam; A.warmth.y = P.Y(48, FIRE.z) / P.a;
    // Under the open sky the light comes from everywhere: clothes show their colours
    const day = SUN && !animal ? (1 - N.dark) * (OPEN || GLASS ? 1 : 0.6) : 0, b = 0.36 + 0.07 * day, d2 = 0.2 + 0.08 * day;
    A.light({
      body: [Math.min(1, c[0] * b), Math.min(1, c[1] * b), Math.min(1, c[2] * b)], shade: [Math.min(1, c[0] * d2), Math.min(1, c[1] * d2), Math.min(1, c[2] * (d2 + 0.02))], show: 0.86,
      rim: [Math.min(1.1, F[0] / m), F[1] / m * 1.1, F[2] / m * 1.15], rimSide: x > FIRE.x ? -1 : 1, rimPower: clamp(0.85 - d / 700, 0.2, 0.8) * N.power,
      warm: 0.62 * N.power, warmAt: A.warmth, warmReach: 3.4, warmColor: [Math.min(1, F[0] / m), F[1] / m, F[2] / m]
    });
  }

  /* ---------- He or she alone ----------
     They part at the place where they stood, each goes about something, and when
     the other one comes back in they walk up to each other. */

  function newSolo(S, who, x, z) {
    const A = WOL.placeCouple(S, { only: who, x: S.P.X(x, z) - S.cam, y: S.P.Y(0, z) / S.P.a, scale: 175 * S.P.s(z), pose: 'standing', facing: 'front', context: 'default', lighting: { rimSide: -1, rimPower: 0.5, show: 0.86 } });
    const o = { who, A, mode: 'stay', place: { name: 'stand', x, z, facing: 'front' }, to: null, clock: 0, left: 4 + S.rand() * 8, next: 4 + S.rand() * 8, shine: 0, want: {}, book: 0, mug: 0, act: 'look' };
    stand(S, A, x, z); S.solo.push(o); return o;
  }
  function placesOfSolo(S, me) {
    const out = [], used = o => S.solo.some(q => q !== me && (q.mode === 'stay' ? q.place : q.to || q.place).key === o) || S.pets.some(q => (q.mode === 'stay' ? q.spot : q.to) && (q.mode === 'stay' ? q.spot : q.to).key === o);
    for (const T of S.things) {
      if (T.layer !== 'floor') continue; const side = T.flip ? -1 : 1;
      if (T.it.sit && !(T.it.w < 150 && used(T.key))) { const x = T.x + side * (T.it.sit.x - T.it.w / 2) + (T.it.w >= 150 ? me.who === 'he' ? -24 : 24 : 0); out.push({ name: 'seat', kind: T.it.does || (T.it.w >= 150 ? 'sofa' : 'chair'), key: T.key, x, z: T.z, seat: T.it.h - T.it.sit.y, facing: T.turned ? T.turned > 0 ? 'right' : 'left' : 'front', like: T.it.w >= 150 ? 2.4 : 1.6, front: [x, Math.min(DEEP - 8, T.z + 24)] }); }
    }
    out.push(...placesAt(S, me, false, used)); for (const side of [1, -1]) { const x = FIRE.x + side * 92, z = 122; if (!FIRE.none && !used('hearth') && free(S, x, z, 8, me)) { out.push({ name: 'hearth', kind: 'hearth', key: 'hearth', x, z, seat: 0, facing: side > 0 ? 'left' : 'right', like: 1.4 }); break; } }
    for (const dx of [-20, 20, -52, 52]) if (!WINDOW.none && free(S, WINDOW.x + dx, 66, 4, me) && !S.things.some(T => T.layer === 'floor' && T.it.h > 50 && T.z > 64 && Math.abs(T.x - WINDOW.x - dx) < T.it.w / 2 + 20)) { out.push({ name: 'window', kind: 'window', key: 'pane', x: WINDOW.x + dx, z: 64, facing: 'away', like: 1.2 }); break; }
    // An animal on the floor nearby that would not mind a hand on its back
    if (me.A) for (const q of S.pets) if (q.mode === 'stay' && q.h < 6 && !used('pet-' + q.kind)) { const b = besideOf(S, me, q.kind); if (b) { out.push({ name: 'beside', kind: 'pet', key: 'pet-' + q.kind, pet: q.kind, x: b.x, z: b.z, facing: b.s > 0 ? 'left' : 'right', like: 1 }); break; } }
    for (let i = 0; i < 12 && out.length < 2; i++) { const x = (S.rand() - 0.5) * HALF * 1.4, z = DEEP * (0.45 + S.rand() * 0.4); if (free(S, x, z, 20, me)) out.push({ name: 'stand', kind: 'floor', x, z, facing: 'front', like: 0.6 }); }
    return out.length ? out : [{ name: 'stand', kind: 'floor', x: 0, z: DEEP * 0.75, facing: 'front', like: 1 }];
  }
  function setupSolo(S) {
    S.solo = []; S.meet = 1e9; S.bring = false; if (!WOL.Household.apart) return;
    for (const who of ['he', 'she']) if (WOL.Household.where(who) === FACE && !WOL.Household.out(who)) { const list = placesOfSolo(S, { who }), was = resume(S, who, list), p = was ? was.p : decide(S, who, list), o = newSolo(S, who, p.x, p.z); o.place = p; stand(S, o.A, p.x, p.z); o.A.face(p.facing, 0); soloAct(S, o, true); if (was) o.left = was.left; }
  }
  // Two figures where the pair stood
  function partTwo(S, who) {
    const q = S.two, C = S.couple, f = C.facing, H = WOL.Household, robe = C.house && C.own; C.dress(null); C.house = ''; H.split(); q.gone = true; q.deeds = 0; S.meet = 1e9; q.order = q.askSolo = null; q.go = false;
    for (const u of ['he', 'she']) { const o = newSolo(S, u, C.X + (u === 'he' ? -1 : 1) * 0.152 * 175, C.Z); o.A.face(f, 0); o.place.facing = f; o.left = u === who ? 0.2 : 1.6 + S.rand() * 2; o.off = u === who && S.rand() < 0.5; const mine = u === 'he' ? 'him' : 'her'; if (robe && robe[mine]) { o.A.dress({ [mine]: robe[mine] }); o.A.house = 'robe'; } }
    // She asked for exactly this
    if (q.then) { const [u, to] = q.then, o = S.solo.find(o => o.who === u), rest = S.solo.find(o => o.who !== u); q.then = null; o.off = false; rest.left = 2 + S.rand() * 5; if (to.room) sendAway(S, u, to.room, true); else if (to.halt) halt(S, u, true); else send(S, u, to, true); }
  }
  function soloAct(S, o, first) {
    const A = o.A, p = o.place, R = S.rand, sit = p.seat !== undefined, slow = first ? { seconds: 0 } : { seconds: 0.8 }, act = o.act = p.act || (p.kind ? decide(S, o.who, [p]).act : '') || 'stand', long = begun(S, o.who, act);
    o.mode = 'stay'; o.clock = 0; o.left = WOL.Household.goal(o.who) ? 2.5 + R() * 2 : long; o.next = 5 + R() * 9; o.want = {};
    if (sit) { A.seat = p.seat * S.P.s(p.z); A.pose('sitting', Object.assign({ look: act === 'read' ? 'down' : 'out' }, slow)); if (act === 'read') o.want.book = 1; else if (act === 'tea') o.want.mug = 1; }
    else A.pose('standing', Object.assign({ look: p.name === 'busy' ? 'down' : 'out' }, slow));
    if (first) { o.book = o.want.book || 0; o.mug = o.want.mug || 0; }
    if (act === 'tea') A.pose('sipping', slow);
    WOL.Moments.begin(S, o, first); if (p.quiet) o.left = Math.max(o.left, 14); if (H_goal(o)) o.left = Math.min(o.left, 2.5);
  }
  const H_goal = o => WOL.Household.goal(o.who);
  function soloGo(S, o, to) { o.to = to; o.want = {}; o.mode = 'rise'; o.clock = 0; if (WOL.Moments.end(S, o)) { o.mode = 'unwind'; return; } o.A.pose('standing', { seconds: o.A.sits ? 1.2 : 0.4 }); }
  function soloWalk(S, o) {
    const A = o.A, t = o.to, goal = t.front || [t.x, t.z]; giveWay(S, t); const pts = wayTo(S, A.X, A.Z, goal[0], goal[1], 16, o) || wayTo(S, A.X, A.Z, goal[0], goal[1], 4, o) || wayTo(S, A.X, A.Z, goal[0], goal[1], 4, o, true);
    o.way = journey(pts, (o.who === 'he' ? 68 : 64) * brisk(S, o)); o.mode = 'walk'; o.clock = 0; o.headed = ''; A.pose('walking', { seconds: 0.45 });
  }
  // They have seen each other: both come, and hug
  function meetUp(S) {
    const [a, b] = S.solo[0].mode === 'stay' ? S.solo : [S.solo[1], S.solo[0]], x0 = clamp((a.A.X * 0.65 + b.A.X * 0.35), -HALF + 80, HALF - 80), z0 = clamp(Math.max(a.A.Z, b.A.Z) + 10, 96, DEEP - 40);
    let m = null; for (const [dx, dz] of [[0, 0], [40, 0], [-40, 0], [0, 40], [80, 20], [-80, 20], [130, 30], [-130, 30], [0, 80]]) { const x = clamp(x0 + dx, -HALF + 80, HALF - 80), z = clamp(z0 + dz, 90, DEEP - 24); if (free(S, x, z, 30, a)) { m = [x, z]; break; } }
    m = m || [x0, z0]; S.meet = 1e9; S.met = 0;
    for (const o of S.solo) soloGo(S, o, { name: 'meet', key: 'meet', x: m[0] + (o.who === 'he' ? -25 : 25), z: m[1], facing: o.who === 'he' ? 'right' : 'left', mid: m });
  }
  function together(S) {
    const q = S.two, C = S.couple, m = S.solo[0].place.mid || [S.solo[0].A.X, S.solo[0].A.Z]; let robes = null; for (const o of S.solo) if (o.A.own) robes = Object.assign(robes || {}, o.A.own); WOL.Household.join(FACE); S.solo = []; S.met = 0;
    q.gone = false; q.place = { name: 'stand', x: m[0], z: m[1], facing: 'front', like: 1 }; q.to = null; q.mode = 'stay'; q.clock = 0; q.act = 'look'; q.left = 9 + S.rand() * 6; q.next = 6; q.want = {}; q.cover = q.book = q.mug = q.slide = 0; q.quiet = 5;
    // Whoever came out of the bathroom still wears the bathrobe
    q.m = null; C.dress(robes); C.house = robes ? 'robe' : '';
    if (WOL.Household.tray) { WOL.Household.tray = null; const bed = placesOfTwo(S, 'two').find(p => p.kind === 'bed'); if (bed) { q.order = Object.assign({}, bed, { act: 'breakfast' }); q.left = 5; } }
    seenAgain(C); C.whirl = 0; C.face('front', 0); stand(S, C, m[0], m[1]); C.pose('hugging', { seconds: 0 }); C.pose('hugging', { seconds: 0.3, then: [3.2, 'arm-around'] }); hearts(S, 8); S.sound('kiss', { x: clamp(C.at.x / S.cols, 0, 1) });
  }
  function updateSolo(S) {
    const dt = S.dt, R = S.rand, H = WOL.Household; floatHearts(S);
    if (!S.solo.length) return;
    if (S.solo.length === 2) {
      const calm = S.solo.every(o => o.mode === 'stay' || o.mode === 'walk' && !(o.to && o.to.door));
      if (!S.still && calm && S.meet <= 0) meetUp(S);
      if (S.solo.every(o => o.mode === 'await')) { together(S); return; } if (S.met > 26) dropMeeting(S);
      if (S.solo[0].to && S.solo[0].to.name === 'meet') S.met += dt;
    }
    for (const o of S.solo) {
      const A = o.A; o.clock += dt; if (asked(o)) obeySolo(S, o);
      if (o.mode === 'stay') {
        const p = o.place; if (!WOL.Moments.cast(o)) stand(S, A, p.x, p.z); if (!S.still) o.left -= dt; WOL.Moments.tick(S, o, dt);
        if ((o.next -= dt) <= 0 && !WOL.Moments.calm(o)) { o.next = 6 + R() * 14; if (!A.busy && (o.want.book || o.want.mug)) { WOL.Moments.savour(S, o); o.next = 3.5 + R() * 6; } else if (!A.busy && !o.m && R() < 0.6) { WOL.Moments.fidget(S, o); o.next *= 0.7; } else if (!A.busy && R() < 0.4) A.look(p.name === 'busy' ? R() < 0.5 ? 'out' : 'down' : o.want.book ? 'down' : R() < 0.3 ? 'up' : 'out'); }
        if (o.left <= 0 && !o.off && !H.goal(o.who) && !WOL.Director.room(astir(S))) o.left = 2 + R() * 4;
        if (o.left <= 0 && !S.still && (!A.busy || WOL.Moments.cast(o))) {
          // Something else here, or somewhere else. Seldom the other one, if they are here too and have been apart for a while
          if (!o.off && longing(S, o)) { S.meet = 0; o.left = 3; continue; }
          const out = (o.off || H.goal(o.who) || R() < H.restless(o.who)) && (wayOut(S, o.who) || H.sent(o.who) && queueAt(S, o.who)); o.off = false;
          const list = placesOfSolo(S, o).filter(n => n.key !== p.key || !p.key); if (out && out.key === 'queue' && p.key === 'queue') { o.left = 1.5; continue; } soloGo(S, o, out || decide(S, o.who, list));
        }
      } else if (o.mode === 'unwind') {
        WOL.Moments.tick(S, o, dt); if (WOL.Moments.back(S, o, dt)) { if (o.to) soloWalk(S, o); }
      } else if (o.mode === 'rise') {
        const p = o.place, f = p.front || [p.x, p.z], sat = p.front && A.X !== f[0] || p.front, e = smooth(0.2, 1.1, o.clock); if (sat) stand(S, A, lerp(p.x, f[0], e), lerp(p.z, f[1], e)); else stand(S, A, A.X, A.Z);
        if (o.clock > (p.front ? 1.25 : 0.4)) soloWalk(S, o);
      } else if (o.mode === 'walk') {
        const x0 = A.X, z0 = A.Z, there = goOn(S, o, o, o.way, dt, 22, () => soloWalk(S, o)), W = o.way; stand(S, A, W.x, W.z);
        const side = Math.abs(W.x - x0), all = Math.hypot(side, W.z - z0); if (all > side) A.travel((all - side) / 175);
        // First the turn, then the way: whoever has to go back turns round on the spot
        if (W.long - W.at > 6 && (W.dx || W.dz)) W.brake = clamp(1.25 - A.steer(W.dx, W.dz, dt) * 0.8, 0.06, 1);
        if (there) {
          const p = o.place = o.to; o.clock = 0; A.face(p.facing, 0.5);
          if (p.door) o.mode = 'through'; else if (p.name === 'meet') { o.mode = 'await'; A.pose('standing', { seconds: 0.5, look: 'out' }); } else if (p.front) { o.mode = 'sit'; A.pose('standing', { seconds: 0.5 }); } else { o.mode = 'turn'; A.pose('standing', { seconds: 0.6 }); }
        }
      } else if (o.mode === 'through' || o.mode === 'enter') {
        const gone = o.mode === 'through', d = o.place.door, u = clamp((o.clock - 0.35) / passing(d), 0, 1), z = A.Z, x = A.X; pass(S, A, d, gone ? u : 1 - u); A.travel(d.stairs ? dt * 0.34 : Math.max(0, Math.abs(A.Z - z) - Math.abs(A.X - x) * 0.2) / 175);
        if (u >= 1) {
          if (gone) { o.gone = true; H.move(o.who, d.to); continue; }
          seenAgain(A); o.go = false;
          const on = H.goal(o.who) && (wayOut(S, o.who) || H.sent(o.who) && queueAt(S, o.who)); o.to = o.order || on || called(S, o.who, o) || decide(S, o.who, placesOfSolo(S, o)); o.order = null; soloWalk(S, o);
        }
      } else if (o.mode === 'turn') { if (o.clock > 0.6) soloAct(S, o); }
      else if (o.mode === 'sit') {
        const p = o.place, e = smooth(0.5, 1.5, o.clock); if (o.clock > 0.5 && !A.sits) { A.seat = p.seat * S.P.s(p.z); A.pose('sitting', { seconds: 1.2 }); }
        stand(S, A, lerp(p.front[0], p.x, e), lerp(p.front[1], p.z, e)); if (o.clock > 1.9) soloAct(S, o);
      }
      if (A.sits && !WOL.Moments.cast(o)) A.seat = (o.place.seat || 0) * A.at.scale / 175;
      for (const k of ['book', 'mug']) o[k] += ((o.want[k] || 0) - o[k]) * damp(4, dt);
      if ((o.shine -= dt) <= 0) { o.shine = 1 / 16; shineOn(S, A, A.X, A.Z, 90); }
      if (!WOL.Moments.cast(o)) A.update(dt);
    }
    if (S.solo.some(o => o.gone)) S.solo = S.solo.filter(o => !o.gone);
  }
  // What they carry stays between their hands, or in the one that has it
  function held(fb, S, p) {
    const h = p.hold, A = p.A, s = S.P.s(p.Z), a = A.joint_('hand' + (h.hand || 0), {}), b = h.hand === undefined ? A.joint_('hand1', {}) : a; WOL.RoomKit.put(fb, S, h.name, h.draw, h.w, h.h, (a.x + b.x) / 2 + (h.side || 0) * s, (a.y + b.y) / 2 - (h.up || 0) * s / S.P.a, s, WOL.RoomKit.light(S, p.X, 90, p.Z, 0.6));
  }
  // Somebody who moves on their own in a moment for two
  function drawPuppet(fb, S, u, p) {
    const A = p.A, K = WOL.RoomKit, m = u.m; if (!A.sits && !p.h && !p.lieTo && !(p.fade < 1)) footShadow(fb, S, p.X, p.Z, 24, 0.5);
    if (m.d.back) m.d.back(K, fb, S, u, m, p); const wet = POOL && (p.h < -14 || p.A.hang) && WOL.Sunny.dip(fb, S, A, Math.max(p.Z, POOL.z0 + 3)); const away = p.hold && Math.cos(A.base) < -0.15; if (away) held(fb, S, p); if (p.fade === undefined || p.fade > 0.03) A.draw(fb, p.fade < 1 ? { alpha: p.fade } : undefined); if (p.hold && !away) held(fb, S, p); if (wet) WOL.Sunny.dipped(fb, S, wet);
    if (Math.abs(p.lieAt) < 0.3) { const w = A.at.scale * 0.6; cover(fb, S, Math.floor(A.at.x - w), Math.floor(A.at.y - A.at.scale / S.P.a * 1.2), Math.ceil(A.at.x + w), Math.ceil(A.at.y + 2), p.under || p.Z + (A.sits ? 5 : 3)); }
    if (m.d.front) m.d.front(K, fb, S, u, m, p);
  }
  // Before the figure, or behind it
  const extra = (fb, S, u, when) => { const m = u.m; if (m && !m.over && m.d[when]) m.d[when](WOL.RoomKit, fb, S, u, m); };
  function drawSolo(fb, S, o) {
    const veil = o.m ? 1 - o.m.gone : 1; extra(fb, S, o, 'back'); if (veil < 0.04) { extra(fb, S, o, 'front'); return; }
    const A = o.A, P = S.P, s = P.s(A.Z), a = P.a, seated = A.sits && o.place.seat;
    if (!seated && !A.beyond) footShadow(fb, S, A.X, A.Z, 24, 0.5 * veil);
    A.draw(fb, A.veil < 1 || veil < 1 ? { alpha: (A.veil === undefined ? 1 : A.veil) * veil } : undefined);
    if (A.beyond) { behindWall(fb, S, A, A.at.scale * 0.6, A.at.scale / a * 1.2); return; }
    const c = lightAt(S, A.X, 50, A.Z + 10, LC); for (let i = 0; i < 3; i++) c[i] = Math.min(1.5, c[i]);
    if (A.sits && o.book > 0.05) { const p = A.anchor('hands'), b = prop(S, 'book', BOOK, 34, 21, s); blitLit(fb, b, p.x - b.cols / 2, p.y - b.rows * 0.75 + (1 - o.book) * 3, c, o.book); }
    if (A.sits && o.mug > 0.05) { const h0 = A.joint_('hand0', {}), h1 = A.joint_('hand1', {}), p = A.name === 'sipping' ? h0.y < h1.y ? h0 : h1 : A.anchor('hands'), b = prop(S, 'mug' + (o.who === 'he' ? 0 : 1), MUG(o.who === 'he' ? '#6fa3c8' : '#e87a90'), 15, 14, s); blitLit(fb, b, p.x - b.cols / 2, p.y - b.rows * 0.8, c, o.mug); }
    const w = A.at.scale * 0.6; cover(fb, S, Math.floor(A.at.x - w), Math.floor(A.at.y - A.at.scale / a * 1.2), Math.ceil(A.at.x + w), Math.ceil(A.at.y + 2), A.Z + 3); extra(fb, S, o, 'front');
    drawPhone(fb, S, A); if (WOL.Household.tray === o.who && !A.beyond) { const h = A.anchor('hands'), D = WOL.Moments.D; if (A.facing !== 'away') WOL.RoomKit.put(fb, S, 'tray', D.tray, 58, 30, h.x, h.y - 5 * s, s, c); }
  }

  /* ---------- A door opens for the first time ----------
     Each of these plays once. js/ui/cabin.js starts them and goes in afterwards.
       'letter'   an envelope comes down
       'gift'     the door opens by itself, and the little dog is the first one in
       'lock'     the full lock springs open; what follows depends on the room
       'open'     she is inside: js/themes/openings.js */

  const GLOW = { cocina: [1, 0.78, 0.36], bano: [0.62, 0.86, 0.9], dormitorio: [1, 0.68, 0.36], vestidor: [1, 0.72, 0.7], musica: [1, 0.66, 0.3], estudio: [0.86, 0.95, 0.6], cine: [0.66, 0.74, 1], spa: [0.6, 0.9, 1], sauna: [1, 0.5, 0.24] };
  // For a special day everybody is called, and stands where the scene wants them. She has her eyes closed
  function assemble(S) {
    AT.clear(); S.solo = []; S.pets = []; S.says = []; S.after = []; S.coming = {}; S.call = null; S.sel = S.asked = null; WOL.Household.gather(FACE); furnish(S, true); const at = WOL.Party.place(); if (!at) return false;
    setupTwo(S); setupPets(S); const q = S.two, C = S.couple; q.m = null; q.gone = false; q.place = at; q.cover = q.book = q.mug = 0; q.way = null; C.pose('standing', { seconds: 0 }); C.face('front', 0); stand(S, C, at.x, at.z); settleDown(S, true); return true;
  }
  // For an arrival the room is theirs alone. Everybody is here, and stands where the film wants them
  function onStage(S, at) {
    AT.clear(); sung = null;
    if (S.call) hangUp(S.call); S.solo = []; S.says = []; S.after = []; S.coming = {}; S.call = null; S.sel = S.asked = null; S.away = null; S.tune = null; WOL.CabinRoom.tune = null; WOL.Household.gather(FACE); furnish(S, true); setupTwo(S); setupPets(S);
    const q = S.two, C = S.couple; q.m = null; q.gone = false; q.place = at; q.cover = q.book = q.mug = 0; q.want = {}; q.way = null; q.mode = 'film'; C.seat = 0; C.narrow = false; C.pose('standing', { seconds: 0 }); C.face('front', 0); stand(S, C, at.x, at.z);
  }
  function play(S, kind, key) {
    if (kind === 'arrival') { if (!FRONT || !WOL.Arrivals) return false; S.show = { kind, o: WOL.Arrivals.begin(S, key.kind, key.again), t: 0 }; return true; }
    if (kind === 'party') { if (!assemble(S)) return false; const o = WOL.Openings.begin(S, WOL.Party.day(FACE).kind === 'us' ? 'party-us' : 'party'); S.show = { kind, o, t: 0 }; return true; }
    if (kind === 'open') { const o = WOL.Openings.begin(S, WOL.Openings.keyOf(FACE)); if (o) S.show = { kind, o, t: 0 }; return !!o; }
    const door = key ? DOORS.find(d => d.key === key) : null; if (kind !== 'letter' && !door) return false;
    S.show = { kind, door, room: door ? door.to.split('/')[1] : '', t: 0, said: {}, long: kind === 'letter' ? 2.3 : kind === 'gift' ? 4.6 : 6 };
    if (kind === 'lock') { door.keep = true; if (HOUSES[FACE.split('/')[0]].rooms[S.show.room].secret) door.reveal = 0.01; }
    return true;
  }
  // The middle of a door on the screen, h cm above the floor
  const atDoor = (S, d, h) => { const s = SIDES[d.wall], P = S.P, x = s ? s * (HALF - 4) : d.at, z = s ? d.at : 4; return { x: P.X(x, z) - S.cam, y: P.Y(h, z) / P.a, s: P.s(z) }; };
  // Steam: soft and round, it swells and drifts into the room
  function cloud(S, d, h, life, r, wait) {
    const p = atDoor(S, d, h), R = S.rand, dir = SIDES[d.wall] ? -SIDES[d.wall] : (R() - 0.5) * 2, q = S.show; (q.clouds || (q.clouds = [])).push({ x: p.x + (R() - 0.5) * 60 * p.s, y: p.y, vx: dir * (3 + R() * 7), vy: -0.5 - R() * 0.9, r: r * p.s, t: -(wait || 0), life, s: R() * 90 });
  }
  function drawClouds(fb, S, c, a) {
    const list = S.show.clouds; if (!list) return; const A = S.P.a;
    for (const q of list) {
      if ((q.t += S.dt) < 0) continue; const u = q.t / q.life; if (u >= 1) continue;
      q.x += q.vx * S.fine * S.dt * (1 - u * 0.6); q.y += q.vy * S.fine * S.dt; const r = q.r * (0.5 + 0.75 * Math.sqrt(u)), k = a * Math.min(1, u * 5) * (1 - u);
      for (let y = Math.max(0, Math.floor(q.y - r / A)); y <= Math.min(fb.rows - 1, q.y + r / A); y++) for (let x = Math.max(0, Math.floor(q.x - r)); x <= Math.min(fb.cols - 1, q.x + r); x++) {
        const dx = (x + 0.5 - q.x) / r, dy = (y + 0.5 - q.y) * A / r, n = 1 - dx * dx - dy * dy + 0.35 * noise2(x * 0.16 + q.s, y * 0.34 - q.t * 0.8); if (n <= 0) continue;
        const i = y * fb.cols + x, m = Math.min(0.85, n * k); fb.back(i, c[0], c[1], c[2], m); fb.ia[i] *= 1 - m * 0.8;
      }
    }
    S.show.clouds = list.filter(q => q.t < q.life);
  }
  function updateShow(S) {
    const q = S.show; if (!q || q.done) return; if (q.kind === 'open' || q.kind === 'party' || q.kind === 'arrival') { if (!S.film && WOL.Openings.tick(q.o, S.dt)) { WOL.Openings.end(q.o); q.done = true; } return; }
    const R = S.rand, t = q.t += S.dt, d = q.door, once = (name, at, fn) => { if (t >= at && !q.said[name]) { q.said[name] = 1; fn(); } }, px = d ? clamp(atDoor(S, d, 90).x / S.cols, 0, 1) : 0.5;
    const puff = (n, h, o) => { for (let i = 0; i < n; i++) { const p = atDoor(S, d, h + R() * 60); mote(S, Object.assign({ x: p.x + (R() - 0.5) * 78 * p.s, y: p.y }, o())); } };
    if (q.kind === 'letter') once('fall', 0, () => S.sound('paper', { x: 0.5 }));
    if (q.kind === 'lock') {
      once('rattle', 0.15, () => S.sound('switch', { x: px }));
      once('burst', 0.95, () => {
        d.keep = false; S.sound('shake', { x: px });
        for (let i = 0; i < 40; i++) { const p = atDoor(S, d, 88), a = R() * TAU, v = 5 + R() * 17; mote(S, { x: p.x, y: p.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.5 - 2, life: 0.9 + R() * 1.1, g: [G['♥'], G['✦'], G['*'], G['·']][R() * 4 | 0], c: R() < 0.6 ? [1, 0.82, 0.42] : PINKS[R() * 6 | 0], glow: 0.9, sway: 2 }); }
      });
      if (d.reveal) d.reveal = t > 2.6 ? 0 : clamp((t - 1.1) / 1.3, 0.01, 0.99);
    }
    const from = q.kind === 'gift' ? 0.7 : d && d.reveal !== undefined && q.kind === 'lock' && q.said.burst && HOUSES[FACE.split('/')[0]].rooms[q.room].secret ? 2.4 : 1.35;
    if (d && t > from) d.hold = 1;
    if (q.room === 'dormitorio') once('run', 1.35, () => { const o = S.pets.find(o => o.kind === 'pup'); if (o) { WOL.Household.call('pup', d.to, 0); S.sound('bark', { x: across(S, o.A.X, o.A.Z), power: 0.6 }); const to = wayOut(S, 'pup'); if (to && o.mode !== 'through') { to.low = false; o.to = to; o.eager = true; walk(S, o); } } });
    if (q.room === 'cocina') {
      once('push', 1.7, () => { for (const o of S.pets.filter(o => o.mode === 'stay' || o.mode === 'walk').sort((a, b) => Math.abs(a.A.X - doorway(d).front[0]) - Math.abs(b.A.X - doorway(d).front[0])).slice(0, 3)) { WOL.Household.call(o.kind, d.to, 0); const to = wayOut(S, o.kind); if (!to) continue; to.low = false; o.to = to; o.eager = true; o.box = 1 + R() * 0.2; walk(S, o); } });
      once('kettle', 1.9, () => S.sound('kettle', { x: px }));
      if (t > 1.9 && t < 5 && (q.steam = (q.steam || 0) - S.dt) <= 0) { q.steam = 0.07; if (R() < 0.6) cloud(S, d, R() < 0.5 ? 150 : 60 + R() * 80, 1.5 + R() * 1.4, 26 + R() * 20); puff(1, 120, () => ({ vx: (d.wall === 'left' ? 1 : -1) * (1 + R() * 3), vy: -1.4 - R() * 1.6, life: 1.8 + R() * 1.4, g: [G['~'], G['°'], G['∙'], G['○']][R() * 4 | 0], c: STEAM, glow: 0.16, sway: 3 })); }
      for (let i = 0; i < 3; i++) once('cake' + i, 2.7 + i * 0.8, () => { const p = atDoor(S, d, 120), dir = d.wall === 'left' ? 1 : -1; mote(S, { x: p.x + dir * 3, y: p.y, vx: dir * 3.2, vy: -1.1, life: 3, g: G['o'], c: [1, 0.74, 0.34], glow: 0.7, sway: 2 }); mote(S, { x: p.x + dir * 3, y: p.y - 1.2, vx: dir * 3.2, vy: -1.3, life: 2.6, g: G['~'], c: STEAM, glow: 0.3, sway: 2 }); });
    }
    if (q.room === 'bano') {
      once('puff', 1.55, () => { S.sound('pane', { x: px }); for (let i = 0; i < 20; i++) cloud(S, d, 20 + R() * 130, 1.6 + R() * 2.2, 30 + R() * 26, R() * 0.7); puff(48, 30, () => ({ vx: (R() - 0.5) * 16, vy: -0.5 - R() * 3, life: 1.6 + R() * 2, wait: R() * 0.8, g: [G['○'], G['°'], G['~'], G['∙']][R() * 4 | 0], c: [0.93, 0.98, 1], glow: 0.2, sway: 4 })); });
      once('duck', 2.6, () => S.sound('duck', { x: px })); once('duck2', 4.1, () => S.sound('duck', { x: px }));
    }
    if (t >= q.long) q.done = true;
  }
  const ENVELOPE = (c, w, h) => {
    c.fillStyle = '#c98f6b'; c.fillRect(2, 5, w - 4, h - 6); c.fillStyle = '#fff3e2'; c.fillRect(0, 3, w - 3, h - 7); c.fillStyle = '#f0d9bd'; c.beginPath(); c.moveTo(0, h - 4); c.lineTo(w * 0.4, h * 0.5); c.lineTo(w * 0.6, h * 0.5); c.lineTo(w - 3, h - 4); c.fill();
    c.fillStyle = '#ffe9cf'; c.beginPath(); c.moveTo(0, 3); c.lineTo(w - 3, 3); c.lineTo(w / 2 - 1.5, h * 0.62); c.fill(); c.strokeStyle = '#d3a582'; c.lineWidth = 2.4; c.stroke();
    const x = w / 2 - 1.5, y = h * 0.56, r = 9; c.fillStyle = '#d8315e'; c.beginPath(); c.moveTo(x, y + r); c.bezierCurveTo(x - r * 1.7, y - r * 0.1, x - r * 0.9, y - r * 1.2, x, y - r * 0.35); c.bezierCurveTo(x + r * 0.9, y - r * 1.2, x + r * 1.7, y - r * 0.1, x, y + r); c.fill();
  };
  const DUCK = (c, w, h) => {
    c.fillStyle = '#ffc62e'; c.beginPath(); c.moveTo(w * 0.04, h * 0.5); c.quadraticCurveTo(w * 0.2, h * 0.62, w * 0.42, h * 0.56); c.lineTo(w * 0.84, h * 0.58); c.quadraticCurveTo(w * 0.9, h * 0.98, w * 0.5, h * 0.98); c.quadraticCurveTo(w * 0.1, h * 0.98, w * 0.04, h * 0.5); c.fill();
    c.fillStyle = '#ffd752'; c.beginPath(); c.arc(w * 0.66, h * 0.33, w * 0.2, 0, 7); c.fill(); c.fillStyle = '#ffe68a'; c.beginPath(); c.ellipse(w * 0.4, h * 0.72, w * 0.17, h * 0.12, -0.2, 0, 7); c.fill();
    c.fillStyle = '#f2762c'; c.beginPath(); c.moveTo(w * 0.82, h * 0.28); c.lineTo(w * 1, h * 0.36); c.lineTo(w * 0.82, h * 0.43); c.fill(); c.fillStyle = '#2b1610'; c.beginPath(); c.arc(w * 0.71, h * 0.27, 2.6, 0, 7); c.fill();
  };
  function drawShow(fb, S) {
    const q = S.show; if (!q) return; if (q.kind === 'open' || q.kind === 'party' || q.kind === 'arrival') { if (q.o.d.draw && !q.done) q.o.d.draw(fb, q.o); return; } const P = S.P, t = q.t;
    const shine = (X, Y, r, c, k) => { for (let y = Math.max(0, Math.floor(Y - r / P.a)); y <= Math.min(fb.rows - 1, Y + r / P.a); y++) for (let x = Math.max(0, Math.floor(X - r)); x <= Math.min(fb.cols - 1, X + r); x++) { const dx = x + 0.5 - X, dy = (y + 0.5 - Y) * P.a, d = (dx * dx + dy * dy) / (r * r); if (d < 1) fb.light(y * fb.cols + x, c[0], c[1], c[2], (1 - d) * (1 - d) * k); } };
    if (q.kind === 'letter') {
      const e = 1 - Math.pow(1 - Math.min(1, t / 1.9), 3), s = P.s(DEEP * 0.7), k = s * 1.25, x = S.cols / 2 + Math.sin(t * 2.6) * 9 * (1 - e), y = lerp(-6, S.rows * 0.4, e), b = prop(S, 'envelope', ENVELOPE, 70, 46, k), one = [1, 1, 1];
      shine(x, y, 46 * s * (0.6 + 0.6 * e), [1, 0.76, 0.5], 0.5 * e); blitLit(fb, b, x - b.cols / 2, y - b.rows / 2 + Math.sin(t * 2) * 0.5, one, 1); return;
    }
    const d = q.door, p = atDoor(S, d, 80), c = GLOW[q.room] || [1, 0.74, 0.42], open = WOL.Doors.swing(d.key), pop = q.kind === 'lock' ? Math.exp(-Math.pow((t - 1) / 0.28, 2)) : 0, end = smooth(q.long, q.long - 0.8, t);
    if (q.kind === 'lock' && t < 1) shine(p.x, p.y, 40 * p.s, [1, 0.8, 0.4], 0.5 * t * (0.8 + 0.2 * Math.sin(t * 40)));
    if (pop > 0.02) shine(p.x, p.y, 150 * p.s, [1, 0.84, 0.5], 0.8 * pop);
    // What is behind the door shines onto the floor before it
    if (open > 0.02) { const s = SIDES[d.wall], X = P.X(s ? s * (HALF - 90) : d.at, s ? d.at + 10 : 110) - S.cam, Y = P.Y(0, s ? d.at + 10 : 110) / P.a; shine(p.x, p.y, 135 * p.s, c, 0.36 * open * end); shine(X, Y, 120 * p.s, c, (q.room === 'cocina' ? 0.16 : 0.3) * open * end); }
    drawClouds(fb, S, q.room === 'bano' ? [0.9, 0.95, 0.98] : [1, 0.93, 0.84], 0.5);
    if (q.room === 'bano' && t > 2.1) {
      // Out it comes on its own little wave, has a look around, and goes back
      const u = clamp((t - 2.1) / 3.6, 0, 1), go = Math.sin(u * Math.PI), z = lerp(8, 128, go), X = d.at + Math.sin(u * 5) * 26 * go, s = P.s(z), k = s * 1.15, b = prop(S, 'duck' + (u > 0.5 ? 'b' : ''), u > 0.5 ? (c, w, h) => { c.translate(w, 0); c.scale(-1, 1); DUCK(c, w, h); } : DUCK, 44, 40, k), x = P.X(X, z) - S.cam, y = P.Y(0, z) / P.a, up = Math.sin(t * 4.2) * 0.45, a = smooth(0, 0.12, u) * smooth(1, 0.9, u), W = 62 * s;
      for (let r = 0; r < 3; r++) for (let i = -W; i <= W; i++) { const X1 = Math.round(x + i), e = 1 - Math.pow(i / W, 2), w = Math.sin(i * 0.42 + t * 5 + r * 1.9), Y1 = Math.round(y - 0.2 + r * 0.75 + w * 0.85 * e); if (e < 0.05 || !fb.inside(X1, Y1)) continue; const j = Y1 * fb.cols + X1; fb.back(j, 0.3, 0.62, 0.84, 0.55 * a * Math.min(1, e * 2.4)); if ((Math.round(i) + r) % 2 === 0) fb.ink(j, w > 0.45 ? G['~'] : G['-'], 0.86, 0.97, 1, a * e, 0.15); }
      blitLit(fb, b, x - b.cols / 2, y - b.rows + 1 + up, [1.05, 1, 0.94], a);
    }
  }

  /* ---------- What they have with them ---------- */

  const BOOK = (c, w, h) => {
    c.fillStyle = '#5a3f8a'; c.beginPath(); c.moveTo(0, h * 0.34); c.lineTo(w / 2, h * 0.5); c.lineTo(w, h * 0.34); c.lineTo(w, h); c.lineTo(w / 2, h * 1.02); c.lineTo(0, h); c.fill();
    for (const s of [-1, 1]) { c.fillStyle = s < 0 ? '#fff3dc' : '#f4e0c0'; c.beginPath(); c.moveTo(w / 2, h * 0.36); c.quadraticCurveTo(w / 2 + s * w * 0.24, h * 0.02, w / 2 + s * w * 0.46, h * 0.18); c.lineTo(w / 2 + s * w * 0.46, h * 0.82); c.quadraticCurveTo(w / 2 + s * w * 0.24, h * 0.7, w / 2, h * 0.92); c.fill(); }
  };
  const MUG = color => (c, w, h) => {
    c.strokeStyle = color; c.lineWidth = w * 0.13; c.beginPath(); c.arc(w * 0.78, h * 0.52, w * 0.17, -1.5, 1.6); c.stroke();
    c.fillStyle = color; c.beginPath(); c.moveTo(w * 0.1, h * 0.12); c.lineTo(w * 0.76, h * 0.12); c.lineTo(w * 0.7, h); c.lineTo(w * 0.17, h); c.fill();
    c.fillStyle = '#5b2f22'; c.beginPath(); c.ellipse(w * 0.43, h * 0.14, w * 0.3, h * 0.1, 0, 0, 7); c.fill(); c.fillStyle = 'rgba(255,255,255,.4)'; c.fillRect(w * 0.2, h * 0.28, w * 0.09, h * 0.5);
  };
  // A small picture in cm, kept per size
  function prop(S, name, draw, w, h, s) {
    const K = S.props || (S.props = new Map()), k = Math.round(s * 60) / 60, id = name + k;
    let p = K.get(id);
    if (!p) { const cols = Math.ceil(w * k) + 2, rows = Math.ceil(h * k / S.aspect) + 1; p = S.paint(cols, rows, c => { c.translate(1, (rows * S.aspect - h * k) / 2); c.scale(k, k); draw(c, w, h); }, { fill: 0.92, ink: 1.16 }); if (K.size > 40) K.clear(); K.set(id, p); }
    return p;
  }

  function drawTwo(fb, S) {
    const q = S.two, C = S.couple, P = S.P, s = P.s(C.Z), a = P.a, seated = C.sits && q.place.seat;
    if (WOL.Moments.cast(q)) return; extra(fb, S, q, 'back');
    if (!seated && !C.beyond) footShadow(fb, S, C.X, C.Z, C.sits ? 52 : 40, 0.5);
    C.draw(fb, C.veil < 1 ? { alpha: C.veil } : undefined);
    if (C.beyond) { behindWall(fb, S, C, C.at.scale * 0.8, C.at.scale / a * 1.2); return; }
    const c = lightAt(S, C.X, 50, C.Z + 10, LC); for (let i = 0; i < 3; i++) c[i] = Math.min(1.5, c[i]);
    if (q.cover > 0.03 && q.place.name === 'seat') {
      WOL.Moments.lap(fb, S, q, C, c);
    }
    if (q.book > 0.05 && C.sits) { const p = C.anchor('hands'), b = prop(S, 'book', BOOK, 34, 21, s), g = [c[0] * 1.05, c[1] * 1.05, c[2] * 1.05]; blitLit(fb, b, p.x - b.cols / 2, p.y - b.rows * 0.75 + (1 - q.book) * 3, g, q.book); }
    if (q.mug > 0.05 && C.sits) for (const k of [0, 1]) {
      const p = C.anchor('hands'), b = prop(S, 'mug' + k, MUG(k ? '#e87a90' : '#6fa3c8'), 15, 14, s), x = p.x + (k ? 1 : -1) * 12 * s - b.cols / 2, y = p.y - b.rows * 0.8; blitLit(fb, b, x, y, c, q.mug);
      for (let i = 0; i < 4; i++) { const u = (S.t * 0.42 + i * 0.27 + k * 0.13) % 1, X = Math.round(x + b.cols / 2 - 1 + noise2(S.t * 0.6 + i, k * 9 + u * 1.7) * 2.2), Y = Math.round(y - 0.4 - u * 4.6); if (fb.inside(X, Y)) fb.ink(Y * fb.cols + X, u < 0.5 ? G['~'] : G['·'], 1, 0.94, 0.88, 0.36 * Math.sin(u * Math.PI) * q.mug, 0.1); }
    }
    const x = C.at.x, w = C.at.scale * 0.8;
    cover(fb, S, Math.floor(x - w), Math.floor(C.at.y - C.at.scale / a * 1.2), Math.ceil(x + w), Math.ceil(C.at.y + 2), C.Z + 3); extra(fb, S, q, 'front'); drawPhone(fb, S, C);
  }
  function rowLit(fb, src, r, x, y, c, alpha) {
    if (y < 0 || y >= fb.rows) return;
    for (let q = Math.max(0, -x); q < Math.min(src.cols, fb.cols - x); q++) {
      const j = r * src.cols + q, a = src.cov[j] * alpha, b = src.lov[j] * alpha; if (a < 0.02 && b < 0.02 && !src.gl[j]) continue;
      const i = y * fb.cols + q + x; fb.halves(i, src.br[j] * c[0], src.bg[j] * c[1], src.bb[j] * c[2], a, src.lr[j] * c[0], src.lg[j] * c[1], src.lb[j] * c[2], b); if (src.gl[j]) fb.ink(i, src.gl[j], src.ir[j] * c[0], src.ig[j] * c[1], src.ib[j] * c[2], src.ia[j] * alpha, 0);
    }
  }

  /* ---------- Cat and dogs ----------
     Dogs use what belongs to dogs, cats what belongs to cats; only the little dog
     is allowed on the sofa. One place, one animal; they lie down beside each
     other, never on each other. */

  const isCat = k => CHARACTERS[k].kind === 'cat', BIG = k => k === 'dog' || k === 'saga';
  // Beside whom they like to sleep
  const FRIENDS = { pup: ['dog', 'saga'], saga: ['dog'], luna: ['cat'] };
  const kept = (S, key) => [S.two, ...S.solo].some(u => u && u.m && u.m.keep && u.m.keep.includes(key));
  // An animal lies where they want to be: it looks for another place
  function shoo(S, m, keys) {
    m.keep = keys;
    for (const o of S.pets) { const p = o.mode === 'walk' ? o.to : o.spot; if (!p || !keys.includes(p.key)) continue; if (m.fast) { const q = stroll(S, o); o.spot = q; o.mode = 'stay'; put(S, o, q.x, q.z, 0); o.A.pose('sitting', { seconds: 0 }); } else if (o.mode === 'stay') wakePet(S, o); else { o.to = stroll(S, o); walk(S, o); } }
  }
  const taken = (S, me, key) => kept(S, key) || S.pets.some(o => o !== me && (o.mode === 'stay' ? o.spot && o.spot.key === key : o.to && o.to.key === key));

  const petPlace = p => p.key === 'fire' || p.key === 'beside' ? p.key : p.kind || (p.h > 34 ? 'high' : 'soft');
  function placesOfPets(S, me) {
    const list = placesForPets(S, me); for (const p of list) p.like *= WOL.Director.taste(me.kind, petPlace(p)); return list;
  }
  function placesForPets(S, me) {
    const out = [], kind = me.kind, r = girth(me), here = me.spot && me.spot.key;
    const clear = (x, z) => !others(S, me).some(q => Math.abs(q.x - x) < q.r + r + 5 && Math.abs(q.z - z) < 30);
    for (const T of S.things) {
      const p = T.it.pet, sofa = T.layer === 'floor' && T.it.sit && T.it.surface && T.it.surface.kind === 'seat' && T.it.w >= 150, rug = T.rug;
      if (!p || taken(S, me, T.key) && !sofa) continue;
      if (p.who !== 'both' && p.who !== CHARACTERS[kind].kind && !(sofa && kind === 'pup') || sofa && BIG(kind)) continue;
      const side = T.flip ? -1 : 1, h = rug ? 0 : T.h + T.it.h - p.y; let dx = side * (p.x - T.it.w / 2);
      if (sofa) {
        // At one end of it: not in the middle, not on a cushion, not on whoever was first
        const used = S.things.filter(o => o.host === T).map(o => [o.x, o.it.w * 0.36]).concat(S.pets.filter(o => o !== me && (o.mode === 'stay' ? o.spot : o.to) && (o.mode === 'stay' ? o.spot : o.to).key === T.key).map(o => [(o.mode === 'stay' ? o.spot : o.to).x, girth(o)]));
        const [a, b] = reachOf(T.it, T.flip), ends = [a + r * 0.5, b - r * 0.5].filter(x => !used.some(q => Math.abs(q[0] - T.x - x) < q[1] + r * 0.8));
        if (!ends.length) continue;
        dx = ends.sort((x, y) => Math.abs(x - dx) - Math.abs(y - dx))[0];
      }
      const x = T.x + dx, z = T.z + (rug ? 14 : 1);
      if (rug && here !== T.key && !clear(x, z)) continue;
      const like = (p.pose === 'sleeping' ? 2.4 : 1.5) * (rug ? 0.7 : 1) * (T.it.tags && T.it.tags.includes(CHARACTERS[kind].kind) ? 1.6 : 1) * (typeof PACK_BEDS !== 'undefined' && PACK_BEDS[kind] === T.it.id ? 1.5 : 1) * (sofa && kind === 'pup' ? 2.2 : 1);
      out.push({ key: T.key, kind: rug ? 'rug' : sofa ? T.it.does || 'sofa' : '', x, z, h, pose: sofa && kind === 'pup' ? 'lying' : p.pose, like, order: T.host ? order(T) + 0.3 : rug ? null : T.z + 4, base: T.layer === 'floor' || rug ? T.z + (rug ? 14 : 20) : T.z + 40 });
    }
    // Always good: close to the fire, and for the little one beside the big one
    for (const x of isCat(kind) ? [FIRE.x + 84, FIRE.x - 84] : [FIRE.x - 96, FIRE.x + 110, FIRE.x + 20]) if (free(S, x, 96, 0) && clear(x, 94)) { out.push({ key: 'fire', x, z: 94, h: 0, pose: isCat(kind) ? 'loaf' : 'lying', like: 1.4, base: 94, order: null }); break; }
    for (const big of S.pets.filter(o => (FRIENDS[kind] || []).includes(o.kind))) if (big.mode === 'stay' && big.spot && big.spot.key !== 'beside' && big.h < (isCat(kind) ? 3 : 45)) for (const side of [1, -1]) {
      const at = S.byKey.get(big.spot.key), x = big.A.X + side * ((at && !at.rug ? at.it.w / 2 : girth(big)) + r + 7), z = clamp(big.A.Z + 6, 62, DEEP - 8);
      if (free(S, x, z, 0) && clear(x, z)) { out.push({ key: 'beside', x, z, h: 0, pose: 'sleeping', like: 3, base: z, order: null, look: side > 0 ? 'left' : 'right' }); break; }
    }
    return out;
  }
  function setupPets(S) {
    S.pets = []; S.play = null; S.romp = 12 + S.rand() * 25;
    if (!WOL.placePet) return;
    for (const kind of WOL.Household.inside(FACE).filter(u => PETS.includes(u))) {
      const o = newPet(S, kind);
      const was = resting(S, o), list = was ? [] : placesOfPets(S, o), p = was ? was.p : list.sort((a, b) => b.like - a.like)[0] || stroll(S, o);
      o.spot = p; o.A.X = p.x; o.A.Z = p.z; put(S, o, p.x, p.z, p.h); o.A.pose(p.pose, { seconds: 0 }); if (p.swim) o.next = 1e9; if (p.look) o.A.face(p.look, 0); if (was) { o.left = was.left; if (was.yaw !== null) o.A.face(was.yaw, 0); } if (WOL.Household.goal(kind)) o.left = 0.5 + S.rand() * 3;
    }
  }
  function newPet(S, kind) {
      const A = WOL.placePet(S, { kind, x: 0, y: 0, scale: 175 * S.P.s(100), pose: 'lying', facing: S.rand() < 0.5 ? 'left' : 'right', context: 'default', lighting: { show: 0.86, rimPower: 0.5 } }), o = { kind, A, spot: null, mode: 'stay', left: 24 + S.rand() * 40, clock: 0, next: 5 + S.rand() * 9, up: 0, shine: 0, h: 99 };
      A.X = A.Z = 0; S.pets.push(o); return o;
  }
  const put = (S, o, x, z, h) => { stand(S, o.A, x, z, h); o.h = h || 0; o.A.o.still = o.h > 6; };

  // to.hurry: it has heard something, no time to stretch
  function wakePet(S, o, to) {
    const A = o.A, list = placesOfPets(S, o).filter(p => !o.spot || p.key !== o.spot.key);
    const out = !to && !S.hush && (WOL.Household.goal(o.kind) || WOL.Household.sent(o.kind) !== FACE && S.rand() < WOL.Household.restless(o.kind)) && wayOut(S, o.kind);
    o.to = to || out || (S.rand() < 0.2 || !list.length ? stroll(S, o) : choose(S, list.map(p => [p, p.like])));
    o.mode = 'rise'; o.clock = 0; o.eye = null; A.look(null);
    if (!A.P.rest && !A.busy) A.pose('standing', { seconds: 0.35 }); else A.rise('standing', !!(o.eager || o.to.hurry || to && to.key === 'watch' && WOL.PetLife && WOL.PetLife.hungry(S, o)));
  }
  function stroll(S, o) {
    const r = girth(o), near = others(S, o);
    for (let i = 0; i < 24; i++) { const x = (S.rand() - 0.5) * HALF * 1.61, z = DEEP * (0.433 + S.rand() * 0.5); if (free(S, x, z, 6) && !near.some(q => Math.abs(q.x - x) < q.r + r + 8 && Math.abs(q.z - z) < 32)) return { key: 'walk', x, z, h: 0, pose: 'sitting', base: z, order: null, brief: true }; }
    return { key: 'walk', x: 0, z: DEEP * 0.8, h: 0, pose: 'sitting', base: 240, order: null, brief: true };
  }

  // Whoever lies where the two want to stand gets up and makes room
  function inTheWay(S, o) {
    const q = S.two, p = q.mode === 'stay' ? q.place : q.to; if (q.gone || !p || p.seat || o.h > 6) return false;
    const w = (p.name === 'dance' ? 66 : 38) + girth(o); return Math.abs(p.x - o.A.X) < w && Math.abs(p.z - o.A.Z) < 26;
  }

  // At a walk, at a trot, at a gallop: cm in a second
  const PACES = { cat: [50, 106, 215], luna: [48, 96, 180], dog: [66, 124, 240], saga: [66, 120, 235], pup: [54, 112, 200] };

  function updatePets(S) {
    const dt = S.dt, R = S.rand, H = WOL.Household;
    if (WOL.PetLife) WOL.PetLife.tick(S, dt);
    for (const o of S.pets) {
      const A = o.A; o.clock += dt;
      if (o.eye) { if ((o.eyeFor -= dt) <= 0) { o.eye = null; A.look(null); } else A.look(o.eye()); }
      if (o.mode === 'stay') {
        const p = o.spot; put(S, o, p.x, p.z, p.h);
        if (!S.still && !A.busy && !S.hush) o.left -= dt;
        if ((o.next -= dt) <= 0) idle(S, o, p);
        if (o.left > 0.8 && !S.still && !A.busy && inTheWay(S, o)) o.left = 0.3 + R() * 0.5;
        if (A.fedUp) { A.fedUp = false; if (o.left > 3) o.left = 2.2; }
        if (o.left <= 0 && !A.busy && p.key === 'watch' && !H.goal(o.kind) && WOL.PetLife && WOL.PetLife.hungry(S, o)) o.left = 6 + R() * 9;   // as long as there is something in the pan
        if (o.left <= 0 && !A.busy) { if (H.goal(o.kind) || WOL.Director.room(astir(S))) wakePet(S, o); else o.left = 2 + R() * 5; }
      } else if (o.mode === 'rise') {
        put(S, o, A.X, A.Z, o.h);
        // Already on its way with the last of getting up
        if (o.clock > 0.15 && A.name === 'standing' && !A.queue.length && !(A.wait > 0) && A.p > 0.72 || o.clock > 8) {
          if (o.h > 6 || o.spot && (o.spot.order || o.spot.swim)) { leap(o, 'down', o.spot.fx === undefined ? A.X : o.spot.fx, Math.min(DEEP - 8, o.spot.base), 0, R); if (o.spot.swim) WOL.Sunny.leave(S, o); }
          else if (o.to.leap) leap(o, 'up', o.to.x, o.to.z, 0, R); else walk(S, o);
        }
      } else if (o.mode === 'down' || o.mode === 'up') fly(S, o);
      else if (o.mode === 'walk') {
        const W = o.way, wait = o.held < 5 && inFront(S, o, W), there = tread(S, o, dt, wait);
        o.held = wait ? (o.held || 0) + dt : Math.max(0, (o.held || 0) - dt * 2);
        if (o.held > (o.round ? 3.2 : 1.2) && o.round !== 2) { o.round = o.round ? 2 : 1; walk(S, o); continue; }            // still there: go around
        if (o.clock > 16 + W.long / 25) { o.to = stroll(S, o); o.clock = 0; walk(S, o); continue; }      // whatever it was: enough of that
        if (there && o.to.door) {
          A.face(o.to.facing, 0.3); o.clock = 0;
          if (H.shut(o.to.door.to, o.kind)) { o.mode = 'wait'; o.patience = 14 + R() * 18; o.next = 1.2 + R() * 2; A.pose('sitting', { seconds: 0.6 }); } else { o.mode = 'through'; A.low = !!o.to.low; if (A.name === 'standing') A.pose('walking', { seconds: 0.3 }); }
        }
        else if (there) { const t = o.to; if (t.order || t.h > 6 || t.swim || t.leap) leap(o, 'up', t.x, t.z, t.h, R); else arrive(S, o); }
      }
      if (o.mode === 'wait') {
        // Occupied. One sits down before the door and says so now and then
        put(S, o, A.X, A.Z, 0);
        if ((o.next -= dt) <= 0) { o.next = 4 + R() * 6; if (!A.busy) A.habit(R() < 0.5 ? 'tilt' : 'look'); S.sound(isCat(o.kind) ? 'meow' : 'bark', { x: across(S, A.X, A.Z), power: isCat(o.kind) ? 1 : 0.5 }); }
        if (!H.shut(o.to.door.to, o.kind)) { if (o.clock > 1.5 && !A.busy) { o.to.x = A.X; o.mode = 'through'; o.clock = 0; A.pose('walking', { seconds: 0.4 }); } }
        else if (o.clock > o.patience && !S.still) wakePet(S, o, stroll(S, o));
      }
      if (o.mode === 'through' || o.mode === 'enter') {
        const d = o.to.door, u = clamp((o.clock - (o.mode === 'through' ? 0.35 : 0.3)) / (passing(d) * 0.85), 0, 1), was = o.u || 0; pass(S, A, d, o.mode === 'through' ? u : 1 - u, 0); o.u = u;
        if (A.low && was < 0.3 && u >= 0.3) { WOL.Doors.push(d.key); S.sound('hop', { x: across(S, A.X, 60), power: 0.5 }); }
        if (u >= 1) {
          o.u = 0; if (o.mode === 'through') { o.gone = true; H.move(o.kind, d.to); continue; }
          seenAgain(A); const on = H.goal(o.kind) && wayOut(S, o.kind), list = placesOfPets(S, o); const bed = o.first && list.find(p => S.byKey.get(p.key) && /^bed/.test(S.byKey.get(p.key).it.id)); o.first = false; o.to = o.order || bed || on || called(S, o.kind, o) || (list.length && R() < 0.8 ? choose(S, list.map(p => [p, p.like])) : stroll(S, o)); walk(S, o);
        }
      }
      if ((o.shine -= dt) <= 0) { o.shine = 1 / 12; shineOn(S, A, A.X, A.Z, o.h + 18, true); }
      A.update(dt);
    }
    if (S.pets.some(o => o.gone)) S.pets = S.pets.filter(o => !o.gone);
  }

  /* While it stays: the small things of its own, a look at somebody, and now and then it
     lies down differently. Asleep it only breathes, and an ear hears something */
  function idle(S, o, p) {
    const A = o.A, R = S.rand, w = A.ways; o.next = (2.2 + R() * R() * 17) / (0.7 + (w.energy || 0));
    if (A.busy || S.hush && !A.awake) return;
    if (!A.awake) { o.next = 8 + R() * 16; if (R() < 0.3) A.flick[R() < 0.5 ? 0 : 1] = 1; else if (R() < 0.12 && !isCat(o.kind)) A.habit('thump'); return; }
    const r = R(), eyes = !S.two.gone ? () => S.couple.anchor('heads') : S.solo.length ? () => S.solo.length ? S.solo[0].A.anchor('heads') : null : null;
    if (r < 0.26 + 0.24 * (w.heed || 0) && eyes && R() < 0.55 + 0.4 * (w.hug || 0)) { o.eye = eyes; o.eyeFor = 2 + R() * 5 * (0.5 + (w.heed || 0)); if (R() < (w.heed || 0)) A.habit('tilt'); }
    else if (r < 0.74) A.fidget();
    else if (r < 0.9 && p.pose !== 'playing' && !p.pet) { const all = o.kind === 'luna' ? ['loaf', 'loaf', 'sitting'] : isCat(o.kind) ? ['sitting', 'loaf', 'lying'] : ['sitting', 'lying', 'lying'], n = all[R() * all.length | 0]; if (n !== A.name && (A.P.rest || p.h < 6)) A.pose(n); else if (o.h < 6 && !p.look) A.face((R() < 0.5 ? -1 : 1) * (0.5 + R() * 1.05), 0.9); }
    else if (R() < (p.pose !== 'sitting' ? 1 : 0.3 * (w.calm || 0)) * (1 - 0.8 * (w.energy || 0)) + (o.tired || 0) * 0.5) { if (R() < 0.6) A.habit('yawn'); A.pose(isCat(o.kind) ? 'loaf' : 'lying', { then: [2 + R() * 3, 'sleeping'] }); }
  }

  /* A leap: it looks, goes down on its hind legs (a cat aims), flies in a bow and lands
     with its weight. mode 'down' from a shelf, 'up' onto one or simply over there */
  function leap(o, mode, x, z, h, R) {
    const A = o.A, far = Math.hypot(x - A.X, z - A.Z), cat = isCat(o.kind);
    o.mode = mode; o.from = [A.X, A.Z, o.h]; o.goal = [x, z, h]; o.sprung = false; o.clock = -(0.22 + R() * 0.2 + (cat && h > 50 ? 0.35 + R() * 0.4 : 0));
    if (far > 8) A.face(Math.atan2(x - A.X, z - A.Z), 0.3);
    A.pose('crouching', { seconds: Math.min(0.34, -o.clock) }); if (cat && o.clock < -0.5) A.habit('wiggle');
  }
  function fly(S, o) {
    const A = o.A, rise = o.goal[2] - o.from[2], far = Math.hypot(o.goal[0] - o.from[0], o.goal[1] - o.from[1]), u = clamp(o.clock / (0.38 + Math.abs(rise) / 420 + far / 900), 0, 1);
    if (o.clock >= 0 && !o.sprung) { o.sprung = true; A.pose('jumping', { seconds: 0.14 }); if (o.mode === 'up') o.air = o.to.order; }
    put(S, o, lerp(o.from[0], o.goal[0], u), lerp(o.from[1], o.goal[1], u), lerp(o.from[2], o.goal[2], u) + Math.sin(u * Math.PI) * (12 + Math.abs(rise) * 0.16 + far * 0.1));
    A.fly = o.sprung && u < 1 ? Math.cos(u * Math.PI) : null; o.air = o.mode === 'up' ? o.sprung ? o.to.order : null : o.spot && o.spot.order;
    if (u < 1) return;
    A.land(0.7 + Math.max(0, -rise) / 130); o.sprung = false; S.sound('hop', { x: across(S, A.X, A.Z), power: 0.25 });
    if (o.mode === 'down') { A.pose('standing', { seconds: 0.25 }); if (o.spot && o.spot.swim) WOL.Sunny.shake(S, o); walk(S, o); } else arrive(S, o);
  }

  /* Its way over the floor: the free cells of wayTo, with the corners rounded and long
     straight lines a little bent, for no animal walks along a ruler */
  function petWay(S, o, pts) {
    const w = o.A.ways, R = S.rand, out = [pts[0]]; let m = null;
    const ok = (x, z) => { m = m || floorMap(S, girth(o) * 0.3, o); return Math.abs(x) < HALF - 34 && z > 60 && z < DEEP - 5 && !m[cellOf(x, z)]; };
    const line = [pts[0]];
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i], d = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (d > 120) { const k = (R() < 0.5 ? -1 : 1) * Math.min(34, d * (0.05 + 0.07 * R())) * (0.6 + (w.energy || 0)), t = 0.35 + 0.3 * R(), x = lerp(a[0], b[0], t) - (b[1] - a[1]) / d * k, z = lerp(a[1], b[1], t) + (b[0] - a[0]) / d * k; if (ok(x, z)) line.push([x, z]); }
      line.push(b);
    }
    for (let i = 1; i < line.length - 1; i++) {
      const a = line[i - 1], b = line[i], c = line[i + 1], d1 = Math.hypot(b[0] - a[0], b[1] - a[1]), d2 = Math.hypot(c[0] - b[0], c[1] - b[1]); let r = Math.min(d1 * 0.5, d2 * 0.5, 70);
      const at = (t, r) => { const p = [lerp(b[0], a[0], r / d1), lerp(b[1], a[1], r / d1)], q = [lerp(b[0], c[0], r / d2), lerp(b[1], c[1], r / d2)], u = 1 - t; return [u * u * p[0] + 2 * u * t * b[0] + t * t * q[0], u * u * p[1] + 2 * u * t * b[1] + t * t * q[1]]; };
      while (r > 9 && !ok(...at(0.5, r))) r *= 0.6;
      if (r > 4) for (let k = 0; k <= 6; k++) out.push(at(k / 6, r)); else out.push(b);
    }
    out.push(line[line.length - 1]); return out;
  }
  function walk(S, o) {
    const A = o.A, t = o.to, R = S.rand, w = A.ways, wide = girth(o) * 0.5, all = (t.through || []).concat([[t.fx === undefined ? t.x : t.fx, clamp(t.base, 60, DEEP - 6)]]); let pts = [[A.X, A.Z]];
    for (const [x, z] of all) { const [a, b] = pts[pts.length - 1], leg = wayTo(S, a, b, x, z, wide, o) || wayTo(S, a, b, x, z, 4) || [[a, b], [x, z]]; pts = pts.concat(leg.slice(1)); }
    const tier = t.tier !== undefined ? t.tier : o.eager || t.hurry ? 1 : R() < (w.energy || 0) * 0.65 ? 1 : 0, P = PACES[o.kind] || PACES.dog;
    if (!o.round) o.clock = 0; o.spot = null; o.air = null; o.held = o.held || 0; o.way = journey(petWay(S, o, pts), t.speed || P[tier] * w.pace * (0.9 + 0.22 * R())); o.way.tier = tier; o.mode = 'walk'; o.gaitFor = 0; o.stood = 0;
    A.pose(t.gait || (tier ? 'trotting' : 'walking'), { seconds: 0.35 });
  }
  // Somebody crosses its way: it lets them pass. Whoever stands still was walked around from the start
  function inFront(S, o, W) {
    const l = Math.hypot(W.dx, W.dz) + 0.01, r = girth(o), ux = W.dx / l, uz = W.dz / l;
    const hit = (A, R, goes) => { const x = A.X - W.x, z = A.Z - W.z, u = x * ux + z * uz, v = Math.abs(x * uz - z * ux); return goes ? u > 0 && u < r + R + 14 && v < (r + R) * 0.55 : u > 0 && u < r * 0.8 + R * 0.6 && v < R * 0.4; };
    if (!S.two.gone && !S.couple.sits && hit(S.couple, 40, S.two.mode !== 'stay')) return true;
    for (const q of S.solo) if (!q.A.sits && hit(q.A, 24, q.mode !== 'stay')) return true;
    for (const q of S.pets) { if (q === o) break; if (q.h < 6 && q.mode === 'walk' && hit(q.A, girth(q), true)) return true; }
    return false;
  }
  /* One piece of the way. It turns before it goes, slows down in the bends and where the
     way ends, and its legs do whatever that speed asks for */
  function tread(S, o, dt, wait) {
    const A = o.A, W = o.way, t = o.to, P = PACES[o.kind] || PACES.dog, w = A.ways, left = W.long - W.at, E = W.eye || (W.eye = [0, 0]);
    along(W, Math.min(W.long, W.at + 10 + W.v * 0.12), E);
    const dx = E[0] - W.x, dz = E[1] - W.z, far = Math.hypot(dx, dz), aim = far > 1.5 ? Math.atan2(dx, dz) : A.yaw, off = Math.abs(Math.atan2(Math.sin(aim - A.yaw), Math.cos(aim - A.yaw)));
    const brake = left < W.speed * 0.6 ? Math.sqrt(left / (W.speed * 0.6)) * 0.92 + 0.08 : 1, bend = off > 1.5 ? 0.04 : 1 - 0.75 * smooth(0.25, 1.5, off), want = wait ? 0 : W.speed * brake * bend;
    W.v += (want - W.v) * damp(want > W.v ? W.tier ? 3.4 : 4.5 : 7, dt); const step = Math.min(left, W.v * dt); W.at += step; along(W, W.at, W);
    if (far > 0.01) { W.dx = dx; W.dz = dz; }
    put(S, o, W.x, W.z, 0); A.steer(aim, step * A.at.scale / 175, dt);
    // Walk, trot or gallop, not at every wobble of the speed
    o.gaitFor += dt; o.stood = W.v < 4 && wait ? o.stood + dt : 0;
    const now = A.name, up = W.v * (now === 'running' ? 1.12 : 1), on = W.v * (now === 'walking' ? 0.93 : 1.08);
    const g = o.stood > 0.35 ? 'standing' : t.gait && W.v < P[0] ? t.gait : up > (P[1] + P[2]) * 0.46 * w.pace ? 'running' : on > (P[0] + P[1]) * 0.47 * w.pace ? 'trotting' : 'walking';
    if (g !== now && !A.queue.length && (o.gaitFor > 0.5 || g === 'standing')) { o.gaitFor = 0; A.pose(g, { seconds: 0.3 }); }
    if (W.tier > 1 && w.bounce > 1.4 && W.v > P[1] && S.rand() < dt * 1.1) A.hop(0.55 + 0.3 * S.rand());
    return W.at >= W.long - 0.4;
  }
  function along(W, d, out) {
    let i = 1; while (i < W.pts.length - 1 && d > W.len[i]) { d -= W.len[i]; i++; }
    const p = W.pts[i - 1], q = W.pts[i], t = clamp(d / (W.len[i] || 1), 0, 1), x = lerp(p[0], q[0], t), z = lerp(p[1], q[1], t);
    if (out === W) { W.x = x; W.z = z; } else { out[0] = x; out[1] = z; }
  }

  function arrive(S, o) {
    const p = o.spot = o.to, A = o.A, R = S.rand; o.air = null; o.held = 0; o.round = false; A.fly = null;
    if (o.order) { const to = o.order; o.order = null; o.mode = 'stay'; wakePet(S, o, to); return; }
    o.eager = false; o.box = 0; o.mode = 'stay'; o.clock = 0; o.left = WOL.Household.goal(o.kind) ? 1 + R() * 2 : p.long ? p.long * (0.7 + 0.6 * R()) : p.brief ? 6 + R() * 10 : 26 + R() * 44; o.next = 3 + R() * 6;   // expected somewhere else: only a short rest
    put(S, o, p.x, p.z, p.h); if (p.swim) { o.next = 1e9; WOL.Sunny.enter(S, o); A.pose(p.pose); return; }
    if (p.on) { A.pose('standing', { seconds: 0.3 }); p.on(o); return; }
    settle(S, o, p);
  }
  // Which way it wants to lie or sit, and what comes before: a sniff, once round, a stretch
  function settle(S, o, p) {
    const A = o.A, R = S.rand, dog = !isCat(o.kind), low = POSED[p.pose] === 'down', list = [], w = A.ways;
    const look = typeof p.look === 'number' ? p.look : p.look ? { left: -Math.PI / 2, right: Math.PI / 2, front: 0, away: Math.PI }[p.look] : Math.cos(A.yaw) < -0.25 || Math.abs(Math.sin(A.yaw)) < 0.5 ? (Math.sin(A.yaw) < 0 ? -1 : 1) * (0.8 + R() * 0.7) : null, turn = s => { if (look !== null) A.face(look, s); };
    let first = 'standing';
    if (low && R() < 0.45) { first = 'sniffing'; list.push(0.3 + R() * 0.9, 'standing'); } else if (!low && R() < 0.2 && !p.look) { first = 'sniffing'; list.push(0.4 + R(), 'standing'); }
    if (low && dog && R() < 0.7) { const n = R() < 0.35 ? 2 : 1, d = R() < 0.5 ? n : -n, s = (1.5 + R() * 0.7) * n / w.tempo; list.push(() => A.circle(d, s), s, () => turn(0.4), 0.3); } else { if (first === 'standing') turn(); else list.push(() => turn()); }
    if (low && !dog && R() < 0.5) list.push('sitting', 0.6 + R() * 2.2);
    // Whoever is full of life only lies down for a moment
    const nap = p.pose === 'sleeping' && !(S.rand() < (w.energy || 0) * 0.85 - (o.tired || 0)); if (p.pose === 'sleeping' && !nap) o.left = 7 + R() * 16;
    if (nap) { list.push(o.kind === 'luna' ? 'loaf' : 'lying', 1.5 + R() * 3); if (R() < 0.6) list.push(() => A.habit('yawn'), 1.6); list.push('sleeping'); } else list.push(o.kind === 'luna' && p.pose === 'lying' ? 'loaf' : p.pose === 'sleeping' ? dog ? 'lying' : 'loaf' : p.pose);
    if (first === 'standing') { if (typeof list[0] === 'string') { const n = list.shift(); A.pose(n, { then: list }); return; } A.pose('standing', { seconds: 0.25, then: list }); } else A.pose(first, { seconds: 0.5, then: list });
  }
  const POSED = { lying: 'down', loaf: 'down', sleeping: 'down', cuddling: 'down', flopped: 'down' };
  // For js/themes/pet-life.js: what they do with each other and with the two
  WOL.PetRoom = { isCat, BIG, wakePet: (S, o, to) => WOL.RoomKit.wakePet(S, o, to), walk, stroll, free, others, girth, placesOfPets, wayOut, choose, leap, astir, beside: besideOf, floorNear, settle, across: (S, x, z) => across(S, x, z), record: (S, u) => recordOf(S, u), get HALF() { return HALF; }, get DEEP() { return DEEP; }, get room() { return FACE; }, get DOORS() { return DOORS; } };
  const depthOf = o => o.air || o.spot && o.mode !== 'down' && o.spot.order || o.A.Z;

  function drawPet(fb, S, o) {
    const A = o.A, P = S.P, z = depthOf(o);
    if (o.box && (o.mode === 'walk' || o.mode === 'through')) {
      // It pushes a box along with its nose
      const side = Math.abs(Math.sin(A.yaw)) > 0.5 ? Math.sign(Math.sin(A.yaw)) : 0, zb = side ? A.Z - 2 : Math.max(A.Z - 18, 2), s = P.s(Math.max(zb, 0)), b = WOL.ItemArt.sprite(S, 'cat-box', s * 1.05 * o.box, {}), xb = P.X(A.X + side * (girth(o) + 30), zb) - S.cam, c = lightAt(S, A.X, 24, zb, LC);
      if (b && !(A.veil < 0.5) && Math.abs(A.X + side * (girth(o) + 30)) < HALF + 10) blitLit(fb, b.fb, xb - b.fb.cols / 2, P.Y(0, Math.max(zb, 0)) / P.a - b.fb.rows + 1, c.map(v => clamp(v, 0.72, 1.15)), 1);
    }
    if (o.h < 3 && !A.beyond) footShadow(fb, S, A.X, A.Z, { dog: 34, saga: 34, pup: 24, luna: 25 }[o.kind] || 22, 0.42);
    const wet = POOL && o.h < -8 && A.Z > POOL.z0 && WOL.Sunny.dip(fb, S, A, A.Z); A.draw(fb, A.veil < 1 ? { alpha: A.veil } : undefined); if (wet) WOL.Sunny.dipped(fb, S, wet);
    const w = A.width || 14, h = A.height || 6;
    if (A.beyond) { behindWall(fb, S, A, w, h * 1.8); return; }
    cover(fb, S, Math.floor(A.at.x - w), Math.floor(A.at.y - h * 1.6), Math.ceil(A.at.x + w), Math.ceil(A.at.y + 2), z + (o.spot && o.spot.order ? 0.2 : 3));
  }

  // From the farthest to the nearest
  function drawFolk(fb, t, S) {
    if (S.lensed && !S.lens) { S.lensed = false; for (const A of figures(S)) { A.dirty = true; A.nearWas = 1; } }
    const list = S.cast; list.length = 0;
    if (!S.two.gone) list.push({ z: S.couple.beyond ? -99 : S.two.mode === 'stay' && S.two.place.seat ? S.couple.Z + 2 : S.couple.Z, two: true }); for (const o of S.solo) if (!WOL.Moments.cast(o)) list.push({ z: o.A.beyond ? -99 : o.A.Z + (o.A.sits ? S.beds && S.beds.has(o.place.key) ? 18 : 2 : 0), solo: o });     // on the edge of a bed where somebody sleeps: before the quilt
    for (const u of [S.two].concat(S.solo)) if (!u.gone && WOL.Moments.cast(u)) for (const p of u.m.cast) list.push({ z: (p.order || p.Z) + (p.A.sits ? 2 : 0), puppet: p, u }); for (const u of [S.two].concat(S.solo)) if (!u.gone && u.m && u.m.d.layers) list.push(...u.m.d.layers(WOL.RoomKit, S, u, u.m)); for (const o of S.pets) list.push({ z: o.A.beyond ? -99 : depthOf(o), o });     // whoever is behind the wall comes first: what covers them would cover others too
    if (WOL.Cooking) list.push(...WOL.Cooking.folk(S)); list.sort((a, b) => a.z - b.z);
    if (WOL.Party.run || WOL.Party.day(FACE)) { list.push(...WOL.Party.folk(S)); list.sort((a, b) => a.z - b.z); }
    const door = WOL.Arrivals ? WOL.Arrivals.folk(S) : []; if (door.length) { list.push(...door); list.sort((a, b) => a.z - b.z); }
    for (const n of list) if (n.draw) n.draw(fb); else if (n.puppet) drawPuppet(fb, S, n.u, n.puppet); else if (n.two) drawTwo(fb, S); else if (n.solo) drawSolo(fb, S, n.solo); else drawPet(fb, S, n.o);
    for (const h of S.two.hearts) { const c = Math.round(h.x), r = Math.round(h.y); if (fb.inside(c, r)) fb.ink(r * fb.cols + c, h.g, h.c[0], h.c[1] + 0.12, h.c[2] + 0.1, Math.min(1, h.k * 1.6), 0.7 * Math.min(1, h.k)); }
  }

  /* ---------- Nearer ----------
     When the camera of an arrival (js/themes/arrivals.js) goes close, the finished picture is
     not simply made larger: that would make every character of it larger as well. The room is
     painted once more on a finer grid while the picture is closed (finer), and the camera looks at
     that one, in the light of this moment (enlarge). Whoever is in the room is drawn after that,
     as large as they are now, with as many characters as fit (nearer). */
  const figures = S => [S.couple].concat(S.solo.map(o => o.A), S.pets.map(o => o.A)).filter(A => A && A.at);
  function finer(S, f) {
    const cols = Math.round(S.cols * f), rows = Math.round(S.rows * f), F = Object.assign(Object.create(S), {
      cols, rows, W: cols, H: rows * S.aspect, sub: new SubBuffer(cols, rows, S.atlas), flat: true, tiny: true, still: false, map: false, lens: null, shine: null, plans: {}, shells: {}, alb: null, tmp: null, pit: null,
      itemSprites: new Map(), props: null, itemPlates: null, bent: null, things: [], moving: [], trial: null, paste: null
    });
    enter(F, 'room'); furnish(F, true); F.on = new Map(F.things.map(T => [T.key, lit(F, T)])); const n = S.alb.n; S.shine = [F32(n), F32(n), F32(n)]; S.relit = -1; return F;
  }
  // A lamp was switched: its other picture
  function retouch(S, F) { F.things.forEach((T, n) => { if (T.show && !T.door && F.on.get(T.key) !== lit(S, T)) { F.on.set(T.key, lit(S, T)); if (!F.moving.includes(T)) stampThing(F, T, n + 1, true); } }); }

  let far_ = null;
  // v: { x, y, z }, the middle of what is seen, in the measure of S.W and S.H, and how much nearer
  function enlarge(fb, S, v, F) {
    const { cols, rows } = fb, P = S.P, a = S.aspect, z = v.z, cam = S.cam, A = far_ && far_.n === fb.n ? far_ : far_ = new FrameBuffer(cols, rows, fb.atlas), B = S.alb, D = F && F.alb, W = P.cols, k = F ? F.P.k / P.k : 1, sharp = F && S.shine ? smooth(1.004, 1.1, z) : 0, M = S.M; A.copyFrom(fb);
    // What moves by itself, or stands open, is only in the picture of this moment
    const alive = new Uint8Array(S.things.length + 1); for (const T of S.moving) alive[T.n || 0] = T.door ? +(WOL.Doors.swing(T.door.key) > 0.004) : +!!(T.jump || T.it.fps || WOL.Stage[T.it.id] !== undefined); alive[0] = 0;
    const open = FRONT && WOL.Doors.swing('front') > 0.004, d0 = open ? P.X(FRONT.at - DOOR.half, 0) - cam - 1 : 1e9, d1 = open ? P.X(FRONT.at + DOOR.half, 0) - cam + 1 : -1e9, d2 = open ? P.Y(DOOR.high, 0) / a - 1 : 0, lit_ = S.lit, [s0, s1, s2] = S.shine || [];
    // Columns are the same in every row
    const C = enlarge.C && enlarge.C.n === cols ? enlarge.C : enlarge.C = { n: cols, x: new Int32Array(cols), f: F32(cols), c: new Int32Array(cols), X: new Int32Array(cols), F: F32(cols), N: new Int32Array(cols) };
    for (let c = 0; c < cols; c++) { const x = (c + 0.5 - S.W / 2) / z + v.x, q = clamp(x, 0.5, cols - 0.5) - 0.5; C.x[c] = Math.min(cols - 2, Math.floor(q)); C.f[c] = q - C.x[c]; C.c[c] = clamp(Math.floor(x), 0, cols - 1); if (F) { const X = clamp((x + cam - P.cx) * k + F.P.cx, 0.5, F.P.cols - 0.5), e = X - 0.5; C.X[c] = Math.min(F.P.cols - 2, Math.floor(e)); C.F[c] = e - C.X[c]; C.N[c] = Math.min(F.P.cols - 1, Math.floor(X)); } }
    let was = -1;  const near = sharp === 1;      // close enough: the fine picture in this light, and over it only what the coarse one has besides
    for (let r = 0, i = 0; r < rows; r++) {
      const mid = ((r + 0.5) * a - S.H / 2) / z + v.y, r0 = clamp(Math.floor(mid / a), 0, rows - 1), R0 = F ? clamp(Math.floor(((mid - P.hor) * k + F.P.hor) / a), 0, F.P.rows - 1) * F.P.cols : 0;
      const E = [0, 1].map(e => { const y = ((r + 0.25 + e * 0.5) * a - S.H / 2) / z + v.y, h = clamp(y / a * 2 - 0.5, 0, rows * 2 - 1.001), n = Math.floor(h), o = { u: n & 1, v: (n + 1) & 1, a: (n >> 1), b: (n + 1) >> 1, f: h - n }; if (F) { const g = clamp(((y - P.hor) * k + F.P.hor) / a * 2 - 0.5, 0, F.P.rows * 2 - 1.001), m = Math.floor(g); Object.assign(o, { U: m & 1, V: (m + 1) & 1, A: (m >> 1) * F.P.cols, B: ((m + 1) >> 1) * F.P.cols, F: g - m }); } return o; });
      const yl = clamp(mid / a - 0.5, 0, rows - 1.001), l0 = Math.floor(yl), lf = yl - l0;
      for (let c = 0; c < cols; c++, i++) {
        const x0 = C.x[c], fx = C.f[c], c0 = C.c[c], b0 = r0 * W + c0 + cam, own = S.own[b0], g0 = r0 * cols + c0; let clear = sharp > 0 && M.kind[b0] >= ROOM && M.kind[b0] !== BOX && !alive[own] && !(c0 > d0 && c0 < d1 && r0 > d2 && !own);
        if (clear) { const n = R0 + C.N[c]; if (F.M.kind[n] < ROOM || D.cov[n] < 0.98 || D.lov[n] < 0.98 || F.M.kind[n] === BOX) clear = false; }
        if (clear && near) {
          const n0 = l0 * W + x0 + cam, n1 = n0 + W, u0 = (1 - fx) * (1 - lf), u1 = fx * (1 - lf), u2 = (1 - fx) * lf, u3 = fx * lf, lr = s0[n0] * u0 + s0[n0 + 1] * u1 + s0[n1] * u2 + s0[n1 + 1] * u3, lg = s1[n0] * u0 + s1[n0 + 1] * u1 + s1[n1] * u2 + s1[n1 + 1] * u3, lb = s2[n0] * u0 + s2[n0 + 1] * u1 + s2[n1] * u2 + s2[n1 + 1] * u3;
          for (let e = 0; e < 2; e++) {
            const q = E[e], p0 = q.A + C.X[c], p1 = q.B + C.X[c], F0 = C.F[c], F1 = q.F, h00 = (1 - F0) * (1 - F1), h10 = F0 * (1 - F1), h01 = (1 - F0) * F1, h11 = F0 * F1, low = q.f < 0.5 ? q.u : q.v, m = (q.f < 0.5 ? q.a : q.b) * cols + (fx < 0.5 ? x0 : x0 + 1), n = (q.f < 0.5 ? q.a : q.b) * W + (fx < 0.5 ? x0 : x0 + 1) + cam;
            const R = Math.max(0, lr * (q.U ? D.lr[p0] * h00 + D.lr[p0 + 1] * h10 : D.br[p0] * h00 + D.br[p0 + 1] * h10) + lr * (q.V ? D.lr[p1] * h01 + D.lr[p1 + 1] * h11 : D.br[p1] * h01 + D.br[p1 + 1] * h11) + (low ? A.lr[m] - lit_.lr[n] : A.br[m] - lit_.br[n]));
            const Gn = Math.max(0, lg * (q.U ? D.lg[p0] * h00 + D.lg[p0 + 1] * h10 : D.bg[p0] * h00 + D.bg[p0 + 1] * h10) + lg * (q.V ? D.lg[p1] * h01 + D.lg[p1 + 1] * h11 : D.bg[p1] * h01 + D.bg[p1 + 1] * h11) + (low ? A.lg[m] - lit_.lg[n] : A.bg[m] - lit_.bg[n]));
            const Bl = Math.max(0, lb * (q.U ? D.lb[p0] * h00 + D.lb[p0 + 1] * h10 : D.bb[p0] * h00 + D.bb[p0 + 1] * h10) + lb * (q.V ? D.lb[p1] * h01 + D.lb[p1 + 1] * h11 : D.bb[p1] * h01 + D.bb[p1 + 1] * h11) + (low ? A.lb[m] - lit_.lb[n] : A.bb[m] - lit_.bb[n]));
            if (e) { fb.lr[i] = R; fb.lg[i] = Gn; fb.lb[i] = Bl; } else { fb.br[i] = R; fb.bg[i] = Gn; fb.bb[i] = Bl; }
          }
        } else {
        const lx = clear ? s0[b0] * sharp : 0, ly = clear ? s1[b0] * sharp : 0, lz = clear ? s2[b0] * sharp : 0;
        for (let e = 0; e < 2; e++) {
          const q = E[e], f = q.f, k00 = (1 - fx) * (1 - f), k10 = fx * (1 - f), k01 = (1 - fx) * f, k11 = fx * f, i0 = q.a * cols + x0, i1 = q.b * cols + x0, ar = q.u ? A.lr : A.br, ag = q.u ? A.lg : A.bg, ab = q.u ? A.lb : A.bb, br = q.v ? A.lr : A.br, bg = q.v ? A.lg : A.bg, bb = q.v ? A.lb : A.bb;
          let R = ar[i0] * k00 + ar[i0 + 1] * k10 + br[i1] * k01 + br[i1 + 1] * k11, Gn = ag[i0] * k00 + ag[i0 + 1] * k10 + bg[i1] * k01 + bg[i1 + 1] * k11, Bl = ab[i0] * k00 + ab[i0 + 1] * k10 + bb[i1] * k01 + bb[i1 + 1] * k11;
          if (clear) {
            // What the finer grid knows about this spot and the coarse one does not
            const j0 = q.a * W + x0 + cam, j1 = q.b * W + x0 + cam, p0 = q.A + C.X[c], p1 = q.B + C.X[c], F0 = C.F[c], F1 = q.F, h00 = (1 - F0) * (1 - F1), h10 = F0 * (1 - F1), h01 = (1 - F0) * F1, h11 = F0 * F1;
            const cr = q.u ? B.lr : B.br, cg = q.u ? B.lg : B.bg, cb = q.u ? B.lb : B.bb, dr = q.v ? B.lr : B.br, dg = q.v ? B.lg : B.bg, db = q.v ? B.lb : B.bb, er = q.U ? D.lr : D.br, eg = q.U ? D.lg : D.bg, eb = q.U ? D.lb : D.bb, gr = q.V ? D.lr : D.br, gg = q.V ? D.lg : D.bg, gb = q.V ? D.lb : D.bb;
            R = Math.max(0, R + lx * (er[p0] * h00 + er[p0 + 1] * h10 + gr[p1] * h01 + gr[p1 + 1] * h11 - cr[j0] * k00 - cr[j0 + 1] * k10 - dr[j1] * k01 - dr[j1 + 1] * k11));
            Gn = Math.max(0, Gn + ly * (eg[p0] * h00 + eg[p0 + 1] * h10 + gg[p1] * h01 + gg[p1 + 1] * h11 - cg[j0] * k00 - cg[j0 + 1] * k10 - dg[j1] * k01 - dg[j1 + 1] * k11));
            Bl = Math.max(0, Bl + lz * (eb[p0] * h00 + eb[p0 + 1] * h10 + gb[p1] * h01 + gb[p1 + 1] * h11 - cb[j0] * k00 - cb[j0 + 1] * k10 - db[j1] * k01 - db[j1 + 1] * k11));
          }
          if (e) { fb.lr[i] = R; fb.lg[i] = Gn; fb.lb[i] = Bl; } else { fb.br[i] = R; fb.bg[i] = Gn; fb.bb[i] = Bl; }
        }
        }
        fb.cov[i] = fb.lov[i] = 1;
        if (clear && A.gl[g0] === lit_.gl[b0]) { const n = R0 + C.N[c]; fb.gl[i] = D.gl[n]; fb.ir[i] = D.ir[n] * s0[b0]; fb.ig[i] = D.ig[n] * s1[b0]; fb.ib[i] = D.ib[n] * s2[b0]; fb.ia[i] = D.ia[n]; fb.glow[i] = A.glow[g0]; was = -1; }
        else { fb.gl[i] = A.gl[g0]; fb.ir[i] = A.ir[g0]; fb.ig[i] = A.ig[g0]; fb.ib[i] = A.ib[g0]; fb.ia[i] = A.ia[g0] * (g0 === was ? 0.25 : 1); fb.glow[i] = A.glow[g0]; was = g0; }
      }
    }
  }
  // fn draws in the enlarged room: P, the figures and whatever flies are where the camera sees them
  let back_ = null;
  function nearer(fb, S, v, F, fn) {
    const P = S.P, cam = S.cam, z = v.z, a = S.aspect, mx = S.W / 2, my = S.H / 2, X = c => (c - v.x) * z + mx, Y = r => ((r * a - v.y) * z + my) / a, unX = c => (c - mx) / z + v.x, unY = r => (r * a - my) / z + v.y, k = F ? F.P.k / P.k : 1;
    if (!back_ || back_.n !== fb.n) back_ = new FrameBuffer(fb.cols, fb.rows, fb.atlas);
    const Q = Object.assign(Object.create(P), { X: (x, d) => (P.X(x, d) - cam - v.x) * z + mx, Y: (h, d) => (P.Y(h, d) - v.y) * z + my, s: d => P.s(d) * z, at: (x, h, d) => { const p = P.at(x, h, d); return { X: (p.X - cam - v.x) * z + mx, Y: (p.Y - v.y) * z + my, s: p.s * z }; }, k: P.k * z });
    const cell = F ? (c, r) => clamp(Math.floor(((unY(r + 0.5) - P.hor) * k + F.P.hor) / a), 0, F.P.rows - 1) * F.P.cols + clamp(Math.floor((unX(c + 0.5) + cam - P.cx) * k + F.P.cx), 0, F.P.cols - 1) : (c, r) => clamp(Math.floor(unY(r + 0.5) / a), 0, P.rows - 1) * P.cols + clamp(Math.floor(unX(c + 0.5) + cam), 0, P.cols - 1), T = F || S;
    const all = figures(S), kept = all.map(A => [A, A.at.x, A.at.y, A.at.scale, A.seat]), warm = new Set(all.map(A => A.warmth).filter(Boolean)), dots = [].concat(S.motes, S.two.hearts, ...all.map(A => A.motes || [])), move = l => { for (const q of l) { q.x = X(q.x); q.y = Y(q.y); } }, home = l => { for (const q of l) { q.x = unX(q.x); q.y = unY(q.y) / a; } };
    for (const A of all) { A.at.x = X(A.at.x); A.at.y = Y(A.at.y); A.at.scale *= z; if (A.seat) A.seat *= z; A.near = z; if (Math.abs((A.nearWas || 1) - z) > 0.02) { A.nearWas = z; A.dirty = true; } }
    move(warm); move(dots); S.P = Q; S.cam = 0; S.lensed = true; S.lens = { z, X, Y, cell, back: back_, M: T.M, own: T.own, gate: T.gate, things: T.things };
    if (F && S.shine && z > 1.004) names(fb, S, F, v, cam, P.cols, P.rows);
    back_.copyFrom(fb);
    try { fn(S.lens); } finally { S.P = P; S.cam = cam; S.lens = null; home(warm); home(dots); for (const [A, x, y, s, seat] of kept) { A.at.x = x; A.at.y = y; A.at.scale = s; A.seat = seat; A.near = 1; } }
  }
  // The names on the plates, one character a cell however near they are
  function names(fb, S, F, v, cam, cols, rows) {
    const D = WOL.Doors, a = S.aspect;
    F.things.forEach((T, n) => {
      // Where letters are small the name is painted in dots, as large as the plate allows (dots)
      const large = text => {
        const L = WOL.Doors.state(T.door).busy ? D.SIGN : D.PLATE, h = D.H - L.y - L.h * 0.5, w2 = (L.w - 14) / 2, end = e => T.side ? S.P.at(T.x, h, T.z + e * w2) : S.P.at(T.x + e * w2, h, T.z); let e0 = end(-1), e1 = end(1); if (e0.X > e1.X) [e0, e1] = [e1, e0];
        const font = CAPS.slim, shape = Array.from(text).map(ch => { const q = ch.normalize('NFD'); return { g: q[0] === 'I' ? '11111' : font[q[0]], w: q[0] === 'I' ? 1 : 'TY'.includes(q[0]) ? 3 : 4, d: q[0] === 'I' ? 1 : 4, up: q[1] }; }), long = shape.reduce((s, q) => s + (q.g ? q.w + 1 : 2), -1);
        const tall = Math.abs(S.P.at(T.x, h + L.h / 2, T.z).Y - S.P.at(T.x, h - L.h / 2, T.z).Y) / a * 2, m = Math.min(Math.floor((e1.X - e0.X) / long), Math.floor(tall / 7.5)); if (m < 1) return false;
        const mx = (e0.X + e1.X) / 2, my = (e0.Y + e1.Y) / 2 / a * 2, slope = (e1.Y - e0.Y) / a * 2 / Math.max(1, e1.X - e0.X), dark = new Map(); let x = Math.round(mx - long * m / 2);
        const dot = (X, Y) => { for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) { const c = X + i, y = Y + j, r = y >> 1; if (fb.inside(c, r) && S.lens.own[S.lens.cell(c, r)] === n + 1) { const k = r * fb.cols + c; dark.set(k, dark.get(k) | 1 << (y & 1)); } } };
        for (const q of shape) {
          if (!q.g) { x += 2 * m; continue; } const y0 = Math.round(my + (x + q.w * m / 2 - mx) * slope - 2.5 * m + (shape.some(o => o.up) ? 0.9 * m : 0));
          for (let r = 0; r < 5; r++) for (let c = 0; c < q.w; c++) if (parseInt(q.g[r], 16) >> q.d - 1 - c & 1) dot(x + c * m, y0 + r * m);
          if (q.up) for (const c of q.up === '\u0303' ? [0, 1, 3] : [q.w >> 1]) dot(x + c * m, y0 - 2 * m); x += (q.w + 1) * m;
        }
        const at = clamp(Math.floor((my / 2 * a - S.H / 2) / v.z / a + v.y / a), 0, rows - 1) * cols + clamp(Math.floor((mx - S.W / 2) / v.z + v.x), 0, S.cols - 1) + cam, [s0, s1, s2] = S.shine;
        for (const [k, b] of dark) fb.ink(k, QUARTERS[b === 3 ? 15 : b === 1 ? 3 : 12], 0.2 * s0[at], 0.09 * s1[at], 0.08 * s2[at], 1, 0); return true;
      };
      if (!T.door || !T.door.name) return; const q = D.state(T.door), busy = q.busy && q.open < 0.05; if (!busy && q.covered && !T.door.reveal) return;
      const L = busy ? D.SIGN : D.PLATE, p = S.P.at(T.x, D.H - L.y - L.h * 0.5, T.z), r = Math.floor(p.Y / a), on = c => fb.inside(c, r) && S.lens.own[S.lens.cell(c, r)] === n + 1; let words = busy ? 'OCUPADO' : T.door.name.toUpperCase(), wide = 0;
      for (let c = Math.round(p.X) - 40; c < p.X + 40; c++) if (on(c)) wide++;
      if (S.fine > 1.1) { if (!large(words)) if (words.includes(' ')) large(words.split(' ')[0]); return; }
      if (words.length > wide && words.includes(' ')) words = words.split(' ')[0];
      const x0 = Math.round(p.X - Array.from(words).length / 2), at = clamp(Math.floor((p.Y - S.H / 2) / v.z / a + v.y / a), 0, rows - 1) * cols + clamp(Math.floor((p.X - S.W / 2) / v.z + v.x), 0, S.cols - 1) + cam, [s0, s1, s2] = S.shine;
      Array.from(words).forEach((ch, i) => {
        if (ch === ' ' || !on(x0 + i)) return; const j = r * fb.cols + x0 + i, up = j - fb.cols, bare = ch.normalize('NFD'), over = bare.length > 1 && r > 0;
        if (over) fb.ink(up, glyph(bare[1] === '\u0303' ? '~' : ','), 0.2 * s0[at], 0.09 * s1[at], 0.08 * s2[at], 1, 0);
        fb.ink(j, glyph(over ? bare[0] : ch), 0.2 * s0[at], 0.09 * s1[at], 0.08 * s2[at], 1, 0);
      });
    });
  }
  function coverNear(fb, S, x0, y0, x1, y1, z, key) {
    const { M, own, things, cell, back } = S.lens; x0 = Math.max(0, x0); y0 = Math.max(0, y0); x1 = Math.min(fb.cols - 1, x1); y1 = Math.min(fb.rows - 1, y1);
    for (let r = y0; r <= y1; r++) for (let c = x0; c <= x1; c++) {
      const j = cell(c, r), n = own[j], q = M.kind[j]; if (q < ROOM || q === CEIL) continue;
      const front = n ? order(things[n - 1]) > z : M.z[j] > z + 2 && q !== FLOOR && q !== SLAB && q !== WATER && q !== SIDE;
      if (front && !(key && n && things[n - 1].key === key)) fb.copyCell(r * fb.cols + c, back, r * fb.cols + c);
    }
  }

  // Things moved or went away: whoever used them finds something else
  function refolk(S) {
    const q = S.two, C = S.couple;
    if (!C) return;
    const same = placesOfTwo(S), p = q.place;
    if (q.mode === 'stay' || q.mode === 'sit') {
      const now = p.key ? same.find(n => n.key === p.key) : p.name === 'hearth' || p.name === 'window' || p.name === 'dance' ? free(S, p.x, p.z, 0) ? p : null : p;
      if (q.gone) { /* not here */ } else if (now) { q.place = now; if (C.sits) C.seat = (now.seat || 0) * S.P.s(now.z); } else { q.left = 0; q.want = {}; WOL.Moments.drop(S, q); if (p.key) { q.place = { name: 'stand', x: p.x, z: Math.min(DEEP - 8, p.z + 24), facing: 'front', like: 1 }; C.pose('standing', { seconds: 0.7 }); q.act = 'look'; q.left = 2.5; q.mode = 'stay'; } }
    }
    for (const o of S.solo) if (o.mode === 'stay' && (o.place.key || !free(S, o.A.X, o.A.Z, 0))) {
      const p = o.place, now = p.key && placesOfSolo(S, o).find(n => n.key === p.key && n.name === p.name);
      if (now) o.place = now; else { WOL.Moments.drop(S, o); if (p.front) o.place = { name: 'stand', x: p.x, z: Math.min(DEEP - 8, p.z + 24), facing: 'front' }; o.want = {}; o.left = 0.3; o.A.pose('standing', { seconds: 0.6 }); }
    }
    for (const o of S.pets) if (o.mode === 'stay' && o.h < 6 && !free(S, o.A.X, o.A.Z, 0)) o.left = 0.2;
    for (const o of S.pets) if (o.mode === 'stay' && o.spot && o.spot.key && !['fire', 'walk', 'beside', 'romp', 'toy', 'watch', 'come'].includes(o.spot.key) && !(o.spot.key.includes('-') && S.byKey.has(o.spot.key.slice(0, o.spot.key.lastIndexOf('-'))))) {
      const now = placesOfPets(S, o).find(n => n.key === o.spot.key);
      if (now) o.spot = now; else { o.spot = { key: 'walk', x: o.A.X, z: clamp(o.spot.base, 60, DEEP - 6), h: 0, pose: 'sitting', base: o.spot.base, order: null, brief: true }; o.A.pose('sitting', { seconds: 0.4 }); o.left = 2 + S.rand() * 3; }
    }
  }

  /* ---------- Things that answer ---------- */

  const across = (S, x, z) => S.P.view === 'room' ? clamp((S.P.X(x, z || 0) - S.cam) / S.cols, 0, 1) : 0.5;      // for the stereo place of a sound
  const remember = S => { if (typeof GameState === 'undefined') return; const was = GameState.setting('cabin-off', {}), keep = {}; for (const k in was) if (FACE === 'nieve/sala' ? k.includes(':') : !k.startsWith(FACE + ':')) keep[k] = 1; for (const T of S.things) if (S.off[T.key]) keep[offKey(T.key)] = 1; GameState.set('cabin-off', keep); };

  // Loose characters in the air: notes, steam, snow, hearts. x, y in cells
  function mote(S, o) { if (S.motes.length < 90 && S.P.view === 'room') S.motes.push(Object.assign({ vx: 0, vy: -2, k: 1, life: 1.6, sway: 1.4, s: S.rand() * 99, glow: 0.3, wait: 0 }, o)); }
  function drawMotes(fb, S) {
    const dt = S.dt;
    S.motes = S.motes.filter(p => {
      if ((p.wait -= dt) > 0) return true;
      p.k -= dt / p.life; p.x += (p.vx + noise2(S.t * 0.9, p.s) * p.sway) * S.fine * dt; p.y += p.vy * S.fine * dt;
      const c = Math.round(p.x), r = Math.round(p.y);
      if (p.k > 0 && fb.inside(c, r)) fb.ink(r * fb.cols + c, p.g, p.c[0], p.c[1], p.c[2], Math.min(1, p.k * 2.2, (1 - p.k) * 9 + 0.2), p.glow * Math.min(1, p.k * 2));
      return p.k > 0;
    });
  }
  const topOf = (S, T) => { const q = T.box; return q ? { x: q.left + q.wide / 2 - S.cam, y: q.top, w: q.wide } : { x: S.cols / 2, y: S.rows / 2, w: 4 }; };
  const NOTES = ['#ffe2a0', '#ffc6d8', '#fff2dc', '#ffb98a'].map(H), PINKS = Color.palettes.hearts, STEAM = H('#fff1e4'), FLAKE = H('#eaf4ff');

  // Who comes to a toy: not simply the nearest, some are listening for it
  const keen = (o, T) => Math.abs(o.A.X - T.x) - (o.A.ways.heed || 0) * 330 - (o.A.ways.play || 0) * 110;
  /* A touch on a chess set or a stove: they go there first, and then the game or the cookbook opens
     (js/themes/manners.js). Touched again on the way, or with nobody in the room who could: right away */
  function toPlay(S, T, act, open) {
    for (const u of ['two', 'she', 'he']) {
      const q = recordOf(S, u); if (!q) continue; const to = q.order || q.mode !== 'stay' && q.to || q.place;
      if (to && to.key === T.key && to.act === act) { to.play = false; return open(); }
      const m = targets(S, u).find(m => m.T === T && m.acts.includes(act)); if (m && send(S, u, { place: m.place, act, play: true }) === 'ok') return;
    }
    open();
  }
  function useThing(S, T) {
    if (T.it.use === 'bowl') { if (typeof Cabin !== 'undefined') Cabin.bowl(); return; }
    const use = T.it.use, x = across(S, T.x, T.z), at = topOf(S, T), R = S.rand;
    if (T.it.screen && WOL.Shows) { if (typeof Remote !== 'undefined') Remote.show(T); else WOL.Shows.power(S, T, !!S.off[T.key], { by: 'her' });
    } else if (use === 'lamp') {
      if (S.off[T.key]) delete S.off[T.key]; else S.off[T.key] = 1;
      S.sound('switch', { x }); furnish(S); remember(S);
    } else if (use === 'music') {
      const q = S.tune;
      S.tune = q && q.on && q.key === T.key ? null : { key: T.key, id: T.it.id, on: true, left: 170 + R() * 60, next: 0.5 };
      S.sound('switch', { x }); furnish(S);
      if (!S.tune) letGo(S);
    } else if (use === 'steam' || use === 'snow') { WOL.Wonders.use(S, T, use, x);
    } else if (use === 'chess') { S.sound('piece', { x }); toPlay(S, T, 'chess', () => { if (typeof Chess !== 'undefined') Chess.open(); });
    } else if (use === 'cook') { S.sound('cup', { x }); toPlay(S, T, 'cook', () => { if (typeof Kitchen !== 'undefined') Kitchen.open(); });
    } else if (use === 'paint') { S.sound('brush', { x }); toPlay(S, T, 'paint', () => { if (typeof Paint !== 'undefined') Paint.open(); });
    } else if (use === 'write') { S.sound('page', { x }); toPlay(S, T, 'study', () => { if (typeof Books !== 'undefined') Books.open(); });
    } else if (use === 'garden') { S.sound('leaves', { x }); toPlay(S, T, 'water', () => { if (typeof Garden !== 'undefined') Garden.open(); });
    } else if (use === 'library' || use === 'book') { S.sound('page', { x }); if (typeof Books !== 'undefined') Books.open(use === 'book' ? T.it.id : null);
    } else if (use === 'piano') { if (typeof Piano !== 'undefined') Piano.show(T); S.sound('switch', { x });
    } else if (use === 'closet-her' || use === 'closet-him') { S.sound('cloth', { x }); if (typeof Panels !== 'undefined') Panels.open('wardrobe', { who: use.slice(7) });
    } else if (use === 'warm') {
      S.sound('cup', { x });
      for (let i = 0; i < 14; i++) mote(S, { x: at.x + (R() - 0.5) * at.w * 0.5, y: at.y + 1, vy: -1.6 - R() * 1.8, life: 1.6 + R() * 1.6, wait: R() * 0.9, g: [G['~'], G['∙'], G['°']][R() * 3 | 0], c: STEAM, glow: 0.12, sway: 3 });
      for (let i = 0; i < 4; i++) mote(S, { x: at.x + (R() - 0.5) * at.w * 0.6, y: at.y, vy: -2.2 - R() * 1.6, life: 1.7 + R(), wait: 0.3 + R() * 0.8, g: G['♥'], c: PINKS[R() * 6 | 0], glow: 0.6 });
    } else if (use === 'shake' || use === 'toy') {
      T.jump = { t: 0, kind: use, dir: R() < 0.5 ? -1 : 1 }; S.sound(use === 'toy' ? 'hop' : 'shake', { x });
      if (use === 'shake') for (let i = 0; i < 16; i++) mote(S, { x: at.x + (R() - 0.5) * at.w * 1.5, y: at.y + (R() - 0.6) * 3, vx: (R() - 0.5) * 3, vy: 0.5 + R() * 1.2, life: 1.5 + R() * 1.6, wait: R() * 0.7, g: [G['*'], G['·'], G['•']][R() * 3 | 0], c: FLAKE, glow: 0.3 });
      // Whoever it belongs to comes to play
      const kind = T.it.tags && T.it.tags.includes('dog') ? 'dog' : T.it.tags && T.it.tags.includes('cat') ? 'cat' : null, o = S.pets.filter(p => CHARACTERS[p.kind].kind === kind).sort((a, b) => keen(a, T) - keen(b, T))[0];
      if (o && T.layer === 'floor' && !o.A.busy && (o.mode === 'stay' || o.mode === 'walk')) {
        const reach = T.it.w / 2 + 16, good = n => free(S, T.x + n * reach, clamp(T.z + 2, 60, DEEP - 6), 0, o), near = o.A.X > T.x ? 1 : -1, side = good(near) || !good(-near) ? near : -near, px = T.x + side * reach, to = { key: 'toy', x: px, z: clamp(T.z + 2, 60, DEEP - 6), h: 0, pose: 'playing', base: T.z + 2, order: null, brief: true, hurry: true, tier: 1, look: side > 0 ? 'left' : 'right' };
        if (o.mode === 'stay') wakePet(S, o, to); else { o.to = to; walk(S, o); } if (WOL.PetLife) WOL.PetLife.heed(S, 'toy', T.x, T.z, o);
      }
    } else return false;
    return true;
  }
  // The song is over: they stop a little later
  function letGo(S) { const q = S.two; if (q.act === 'dance' && q.left > 1e6) q.left = 3 + S.rand() * 5; }

  function updateTune(S) {
    const q = S.tune, room = WOL.CabinRoom, T = q && q.on ? S.byKey.get(q.key) : null, song = S.music.playing;
    if (q && !T && S.lifted.has(q.key)) { room.tune = null; return; }
    if (q && !T) { S.tune = null; letGo(S); }
    // Her own music always comes first; the gramophone waits and goes on afterwards
    room.tune = T && !song ? { id: T.it.id, x: across(S, T.x, T.z) } : null;
    if (!T) return;
    if (!song) q.left -= S.dt;
    if ((q.next -= S.dt) <= 0) {
      q.next = 0.35 + S.rand() * 1.1; const p = topOf(S, T), R = S.rand;
      mote(S, { x: p.x + (T.flip ? -1 : 1) * p.w * 0.2 + (R() - 0.5) * 3, y: p.y + 1, vx: (R() - 0.3) * 2.4, vy: -1.5 - R() * 1.5, life: 2.4 + R() * 1.6, g: R() < 0.5 ? G['♪'] : G['♫'], c: NOTES[R() * 4 | 0], glow: 0.5, sway: 5 });
    }
    if (q.left <= 0) { S.tune = null; furnish(S); letGo(S); }
  }

  function stoke(S) {
    const x = across(S, FIRE.x);
    S.hearth.flare = Math.min(1.25, S.hearth.flare + 0.95); spark(S, 26, 1.15, true); S.sound('stoke', { x }); S.sound('crackle', { x });
    if (!S.two.gone && S.two.place.name === 'hearth' && S.two.mode === 'stay' && !S.couple.busy) S.couple.laugh(1.6);
  }
  function blow(S) {
    S.stormTo = 0.75 + 0.25 * S.rand(); S.stormNext = 6 + S.rand() * 5; S.wish = 1.1; S.wind.gust(S.rand() < 0.5 ? -0.8 : 0.8, 6);
    S.sound('pane', { x: across(S, WINDOW.x) });
  }
  function sweet(S) {
    const q = S.two, C = S.couple, r = S.rand();
    if (q.quiet > 0) { hearts(S, 2); return; }
    if (q.mode !== 'stay') { hearts(S, 4); C.laugh(1.2); return; }
    if (q.act === 'dance' && r < 0.5) { C.twirl(1.8, 1); hearts(S, 4); q.quiet = 2; }
    else if (r < 0.75 && q.place.facing !== 'away') { kiss(S, q.act === 'dance' ? 'dancing' : null); S.sound('kiss', { x: clamp(C.at.x / S.cols, 0, 1) }); }
    else { C.pose('hugging', { sit: q.place.seat !== undefined, then: [2.6 + S.rand() * 1.5, q.act === 'dance' ? 'dancing' : before(q)] }); hearts(S, 7); q.quiet = 3; S.sound('kiss', { x: clamp(C.at.x / S.cols, 0, 1) }); }
    q.left = Math.max(q.left, 12);
  }

  // What is under the finger: { what: 'pet' | 'two' | 'thing' | 'fire' | 'window' | 'door', o }
  function under(S, x, y) {
    const c = Math.floor(x), r = Math.floor(y), P = S.P;
    if (c < 0 || r < 0 || c >= S.cols || r >= P.rows) return null;
    // Something to use that stands well before somebody is what she sees there, and what she touches
    const F = S.own[r * P.cols + c + S.cam], N = F ? S.things[F - 1] : null, B = N && (N.host || N), over = N && N.it.use && B.layer === 'floor' ? B.z - 26 : -1e9, seen = A => A.hit(x, y) && !(A.Z < over);
    for (const o of S.pets) if (seen(o.A)) return { what: 'pet', o };
    const cast = WOL.Moments.cast(S.two); if (!S.two.gone && (cast ? cast.some(p => p.A.hit(x, y) && !(p.Z < over)) : seen(S.couple))) return { what: 'two', who: whoOf(S, cast, x, y) };
    for (const o of S.solo) if (!WOL.Moments.hidden(o) && seen(o.A)) return { what: 'one', o };
    const j = r * P.cols + c + S.cam, T = thingAt(S, x, y, true);
    if (T) return { what: 'thing', o: T };
    const k = S.M.kind[j], mx = S.M.x[j];
    if (k === BOX) return { what: 'fire' };
    const wx = (c + 0.5 + S.cam - P.cx) / P.s0, h = EYE - ((r + 0.5) * P.a - P.hor) / P.s0;
    if (!S.own[j] && Math.abs(wx - DOOR.x) < DOOR.half && h > 0 && h < DOOR.high && (k === DOORK || k === PANE)) return { what: 'door' };
    if ((k === PANE || k === FRAME) && Math.abs(wx - WINDOW.x) < WINDOW.half + 4 && h > WINDOW.y0 && h < WINDOW.y1) return { what: 'window' };
    return null;
  }
  // Of the two of them, the one she really touched
  function whoOf(S, cast, x, y) {
    if (cast) { const p = cast.find(p => p.A.hit(x, y)); if (p) return p.who; } const C = S.couple, a = Object.assign({}, C.anchor('his-head')), b = C.anchor('her-head'), k = S.aspect;
    // Up at the heads the closer head, further down the closer side
    const d = p => Math.abs(x - p.x) + Math.max(0, Math.abs(y - p.y) * k - 6) * 0.15; return d(a) <= d(b) ? 'he' : 'she';
  }
  // useful: only things that do something. Small things give the finger a little room
  function thingAt(S, x, y, useful) {
    const P = S.P, c = Math.floor(x) + S.cam, r = Math.floor(y); let best = null, far = 9;
    for (let v = -1; v <= 1; v++) for (let u = -2; u <= 2; u++) {
      const a = c + u, b = r + v;
      if (a < 0 || b < 0 || a >= P.cols || b >= P.rows) continue;
      const n = S.own[b * P.cols + a], T = n && S.things[n - 1], d = Math.abs(u) + Math.abs(v) * 2 - (T && T.it.w < 60 ? 0.5 : 0);
      if (!T || useful && !T.it.use || !useful && (T.door || T.layer === 'part') || d >= far || (u || v) && T.it.w > 80) continue;
      best = T; far = d;
    }
    return best;
  }

  /* ---------- The chosen one ----------
     They glow, whatever they can use is lit softly, and on the floor there are footprints */
  function ground(S, x, y) { const P = S.P, c = Math.floor(x), r = Math.floor(y); if (c < 0 || r < 0 || c >= S.cols || r >= P.rows) return null; const j = r * P.cols + c + S.cam; if (S.M.kind[j] !== FLOOR || S.own[j] && !S.things[S.own[j] - 1].rug) return null; const X = S.M.x[j], Z = S.M.z[j]; return Math.abs(X) < HALF - 30 && Z > 58 && Z < DEEP - 4 ? { x: X, z: Z } : null; }
  function litAt(S, x, y) {
    let best = null, far = 5.5; if (!S.sel) return null;
    for (const m of S.sel.list) { const d = Math.hypot((x - m.x) * 0.62, y - (m.y - 1.6)); if (d < far * 0.6) { best = m; far = d; } } if (best) return best;
    const u = under(S, x, y); if (u && u.what !== 'thing' && u.what !== 'fire' && u.what !== 'window' && u.what !== 'door') { const v = u.what === 'two' ? 'two' : u.o.who || u.o.kind; return S.sel.list.find(m => m.unit === v || v === 'two' && m.unit === u.who) || null; }
    if (u && u.what === 'fire') return S.sel.list.find(m => m.key === 'hearth' || m.key === 'fire') || null; if (u && u.what === 'window') return S.sel.list.find(m => m.key === 'pane' || m.key === 'window') || null;
    const T = thingAt(S, x, y, false); if (!T) return null; for (let q = T; q; q = q.host) { const m = S.sel.list.find(m => m.T === q); if (m) return m; } return null;
  }
  function updateChosen(S) {
    const q = S.sel; if (S.after.length) S.after = S.after.filter(a => (a[0] -= S.dt) > 0 || (a[1](), false)); if (S.says && S.says.length) S.says = S.says.filter(s => (s.left -= S.dt) > 0);
    if (!q) return; q.t += S.dt; if (!here(S, q.unit)) { S.sel = null; return; }
    if ((q.at -= S.dt) <= 0) { q.at = 0.5; const was = q.list[q.aim]; q.list = targets(S, q.unit); q.aim = was ? q.list.findIndex(m => m.key === was.key) : -1; }
    else for (const m of q.list) if (m.unit) { const h = headOf(S, m.unit); if (h) { m.x = h.x; m.y = h.y; } }
    const p = S.pointer; q.hover = p && p.active ? litAt(S, p.x, p.y) : null; q.foot = p && p.active && !q.hover && !under(S, p.x, p.y) ? ground(S, p.x, p.y) : null;
  }
  /* As long as she has never played, never cooked, painted or written, he asks once.
     The small signs over the chess set, the stove and all the rest: js/ui/signs.js */
  let invited = false;
  function updateNudge(S) {
    const q = S.nudge || (S.nudge = { at: 0, t: 0, T: null, room: '' }); if ((q.at -= S.dt) <= 0) { q.at = 0.7; q.T = !S.tiny && (typeof Chess !== 'undefined' && Chess.fresh && S.things.find(T => T.it.use === 'chess' && T.box) || typeof Kitchen !== 'undefined' && Kitchen.fresh && S.things.find(T => T.it.use === 'cook' && T.box) || typeof Paint !== 'undefined' && Paint.fresh && S.things.find(T => T.it.use === 'paint' && T.box) || typeof Books !== 'undefined' && Books.fresh && S.things.find(T => T.it.use === 'write' && T.box) || typeof Garden !== 'undefined' && Garden.fresh && S.things.find(T => T.it.use === 'garden' && T.box)) || null; }
    if (S.sel || !q.T) return; q.t += S.dt; if (invited === q.T.it.use || typeof Cabin === 'undefined' || !Cabin.mine || Panels.current || S.says.length) { return; } if ((q.calm = (q.calm || 0) + S.dt) < 7) return;
    const o = recordOf(S, 'he') || recordOf(S, 'two'); if (!o || o.mode !== 'stay' || WOL.Moments.hidden(o) || o.act === 'sleep' || o.act === 'chess' || o.act === 'cook' || o.act === 'paint' || o.act === 'study' || o.act === 'water' || invited === q.T.it.use) return; invited = q.T.it.use; S.says.push({ unit: 'he', text: invited === 'garden' ? WOL.Garden.ready ? '¡Ya hay algo para cosechar!' : '¿Sembramos algo? Toca la mesa de las macetas.' : invited === 'write' ? '¿Escribes un libro? Toca el escritorio.' : invited === 'paint' ? '¿Pintas algo tú? Toca el caballete.' : invited === 'cook' ? '¿Cocinamos algo? Toca la estufa.' : '¿Jugamos ajedrez? Toca el tablero.', left: 5 });
  }
  // A small round sign above something
  function sign(fb, X, Y, g, strong, e, beat) {
    const x = Math.round(X), y = Math.round(Y - 1.8 - 0.35 * beat), s = strong ? 3.4 : 2.7;
    for (let r = -2; r <= 2; r++) for (let c = -4; c <= 4; c++) { const d = Math.hypot(c, r * 1.85) / s; if (d < 1.15 && fb.inside(x + c, y + r)) { const v = smooth(1.15, 0.8, d) * e; if (strong) fb.back((y + r) * fb.cols + x + c, 1, 0.93, 0.86, 0.96 * v); else fb.back((y + r) * fb.cols + x + c, 0.93, 0.42, 0.54, 0.94 * v); } }
    if (fb.inside(x, y)) { const n = glyph(g); if (strong) fb.ink(y * fb.cols + x, n, 0.72, 0.1, 0.3, e, 0); else fb.ink(y * fb.cols + x, n, 1, 0.9, 0.86, e, 0.25); }
  }
  const FEET = (c, w, h) => { c.fillStyle = '#fff2dc'; for (const [x, y] of [[0.24, 0.62], [0.7, 0.36]]) { c.beginPath(); c.ellipse(w * x, h * y, w * 0.13, h * 0.24, 0, 0, 7); c.fill(); c.beginPath(); c.ellipse(w * (x + 0.02), h * (y - 0.3), w * 0.11, h * 0.1, 0, 0, 7); c.fill(); } }, PAWS = (c, w, h) => { c.fillStyle = '#fff2dc'; for (const [x, y] of [[0.26, 0.68], [0.7, 0.4]]) { c.beginPath(); c.ellipse(w * x, h * y, w * 0.13, h * 0.18, 0, 0, 7); c.fill(); for (const d of [-0.12, 0, 0.12]) { c.beginPath(); c.ellipse(w * (x + d), h * (y - 0.27 + Math.abs(d) * 0.6), w * 0.045, h * 0.08, 0, 0, 7); c.fill(); } } };
  function drawChosen(fb, S) {
    const q = S.sel, e = smooth(0, 0.35, q.t), beat = 0.5 + 0.5 * Math.sin(q.t * 3.1), P = S.P, cam = S.cam, now = q.list[q.aim] || q.hover;
    for (const m of q.list) {
      const T = m.T, strong = m === now ? 1 : 0;
      // The thing itself, a little brighter
      if (T && T.box && !T.rug) { const b = T.box, k = (0.1 + 0.05 * beat + 0.2 * strong) * e, n = T.n; for (let r = Math.max(0, Math.floor(b.top)); r <= Math.min(P.rows - 1, b.top + b.tall); r++) for (let c = Math.max(0, Math.floor(b.left - cam)); c <= Math.min(S.cols - 1, b.left + b.wide - cam); c++) if (S.own[r * P.cols + c + cam] === n) { const i = r * fb.cols + c; fb.br[i] += k; fb.bg[i] += k * 0.76; fb.bb[i] += k * 0.66; fb.lr[i] += k; fb.lg[i] += k * 0.76; fb.lb[i] += k * 0.66; } }
      // And a small sign above it
      sign(fb, m.x, m.y, m.glyph || '•', strong, e, beat);
    }
    if (q.foot) { const f = q.foot, s = P.s(f.z), pet = PETS.includes(q.unit); WOL.RoomKit.put(fb, S, pet ? 'paws' : 'feet', pet ? PAWS : FEET, 34, 20, P.X(f.x, f.z) - cam, P.Y(0, f.z) / P.a, s, [1.1, 1, 0.92], 0.55 + 0.3 * beat); }
  }
  // Light around whoever is chosen: painted before them, on the floor and the wall behind
  function haloChosen(fb, S) {
    const q = S.sel, h = headOf(S, q.unit), rec = recordOf(S, q.unit) || S.two, A = rec.kind || rec.who ? rec.A : S.couple; if (!h || !A) return; const beat = 0.5 + 0.5 * Math.sin(q.t * 3.1), e = smooth(0, 0.35, q.t), y1 = A.at.y, r = Math.max(9, (y1 - h.y) * 1.35);
    // The room steps back a little, so whoever is painted afterwards stands out
    const lit = new Set(q.list.map(m => m.T && m.T.n).filter(Boolean)), P = S.P, k = 1 - 0.34 * e;
    for (let y = 0; y < Math.min(P.rows, S.rows); y++) for (let x = 0; x < S.cols; x++) { if (lit.has(S.own[y * P.cols + x + S.cam])) continue; const i = y * fb.cols + x; fb.br[i] *= k; fb.bg[i] *= k; fb.bb[i] *= k; fb.lr[i] *= k; fb.lg[i] *= k; fb.lb[i] *= k; fb.ir[i] *= k; fb.ig[i] *= k; fb.ib[i] *= k; }
    WOL.RoomKit.glow(fb, h.x, (h.y + y1) / 2, r + 4, [1, 0.62, 0.66], (0.62 + 0.14 * beat) * e);
  }

  /* ---------- Effects from the shop ---------- */

  function effects(S) {
    fuel(S);
    const now = k => typeof Effect !== 'undefined' ? Effect.now(k) : null, glow = now('glow'), frost = now('frost');
    S.frost = null; S.glow = null;
    if (frost && WOL.ItemArt.has(frost.id)) { const s = WINDOW.half * 2 / frost.w * S.P.s0; const p = WOL.ItemArt.sprite(S, frost.id, s, {}); if (p) S.frost = { fb: p.fb, dx: p.dx, dy: p.dy }; }
    if (glow) {
      const g = glow.glow, glyphs = Array.from(g.glyphs).map(glyph), cs = g.colors.map(H);
      S.glow = { g, list: Array.from({ length: g.amount }, () => ({ x: (S.rand() - 0.5) * HALF * 1.84, h: 30 + S.rand() * (EAVE + 40), z: 40 + S.rand() * (DEEP - 70), s: S.rand() * 99, c: cs[S.rand() * cs.length | 0], g: glyphs[S.rand() * glyphs.length | 0], v: 0.5 + S.rand() })) };
    }
    S.skyNext = 0;
  }
  // Ice on the inside of the glass, in the light of the night
  function drawFrost(S, fb) {
    const { P, M } = S, q = S.frost, N = S.now, x0 = Math.round(P.X(WINDOW.x - WINDOW.half, 0)) + q.dx - S.cam, y0 = Math.round(P.Y(WINDOW.y1, 0) / P.a) + q.dy, F = q.fb, l = 0.62 + 0.4 * (1 - N.dark);
    for (let r = 0; r < F.rows; r++) for (let c = 0; c < F.cols; c++) {
      const X = c + x0, Y = r + y0, j = r * F.cols + c;
      if (X < 0 || Y < 0 || X >= S.cols || Y >= S.rows) continue;
      const k = Y * P.cols + X + S.cam; if (M.kind[k] !== PANE && M.nz[k] !== 1) continue;
      const i = Y * S.cols + X;
      if (F.cov[j] + F.lov[j] > 0.02) fb.halves(i, F.br[j] * l, F.bg[j] * l, F.bb[j] * l * 1.1, F.cov[j] * 0.8, F.lr[j] * l, F.lg[j] * l, F.lb[j] * l * 1.1, F.lov[j] * 0.8);
      if (F.gl[j]) fb.ink(i, F.gl[j], F.ir[j] * l, F.ig[j] * l, F.ib[j] * l, F.ia[j] * 0.85, 0.1);
    }
  }
  function drawMist(fb, S) {
    const q = S.fogged, D = WOL.Moments.D; q.t += S.dt; if (q.t > q.left) { S.fogged = null; return; } const a = Math.min(1, q.t / 3) * Math.min(1, (q.left - q.t) / 6);
    for (const T of S.things) if (T.box && T.surface !== 'left' && T.surface !== 'right' && T.it.tags && T.it.tags.includes('mirror') && T.it.on.includes('wall')) {
      const k = T.box, x0 = Math.round(k.left - S.cam + k.wide * 0.1), y0 = Math.round(k.top + k.tall * 0.14), w = Math.round(k.wide * 0.8), h = Math.round(k.tall * 0.72), s = k.wide / T.it.w;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (fb.inside(x0 + x, y0 + y)) fb.back((y0 + y) * fb.cols + x0 + x, 0.84, 0.92, 0.95, 0.62 * a * (0.8 + 0.2 * noise2(x * 0.5, y * 0.8)));
      WOL.RoomKit.put(fb, S, 'mist', D.mist, T.it.h * 0.72, T.it.h * 0.66, x0 + w / 2, y0 + h / 2, s, [1.1, 1.1, 1.1], a);
    }
  }
  function drawGlow(fb, S) {
    const P = S.P, { g, list } = S.glow, dt = S.dt, t = S.t;
    for (const p of list) {
      p.x += noise2(t * 0.23, p.s) * g.speed * 2.2 * dt; p.z += noise2(t * 0.19, p.s + 40) * g.speed * dt; p.h += (g.rise * g.speed * p.v + noise2(t * 0.27, p.s + 80) * g.speed) * dt;
      const top = roofAt(p.x) - 20; if (p.h > top) p.h = g.rise > 0 ? 12 : top; if (p.h < 10) p.h = g.rise < 0 ? top - S.rand() * 60 : 10; p.x = clamp(p.x, 18 - HALF, HALF - 18); p.z = clamp(p.z, 30, DEEP - 20);
      const c = Math.round(P.X(p.x, p.z)) - S.cam, r = Math.round(P.Y(p.h, p.z) / P.a), b = 1 - g.blink + g.blink * smooth(-0.15, 0.5, noise2(t * (0.35 + 0.3 * p.v), p.s + 7));
      if (b < 0.05 || !fb.inside(c, r)) continue;
      const i = r * fb.cols + c; fb.ink(i, p.g, p.c[0], p.c[1], p.c[2], b, 0.9 * b);
      for (const [u, v, w] of [[-1, 0, 0.14], [1, 0, 0.14], [0, -1, 0.08], [0, 1, 0.08]]) if (fb.inside(c + u, r + v)) fb.light(i + u + v * fb.cols, p.c[0], p.c[1], p.c[2], w * b);
    }
  }

  /* ---------- The view on a narrow screen ----------
     The room is wider than a phone. The view follows the two, slowly, and
     goes where a finger pulls it. */

  function look(S, x) {
    const P = S.P, max = P.cols - S.cols, q = S.pan;
    q.x = clamp(x, 0, max);
    const cam = Math.round(q.x), d = cam - S.cam;
    if (typeof Weather !== 'undefined' && Weather.renderer) S.shake[0] = (q.x - cam) * Weather.renderer.cw / Weather.renderer.dpr;
    if (!d) return;
    S.cam = cam; S.relit = -1; S.skyNext = 0;
    for (const p of S.motes) p.x -= d; for (const p of S.two.hearts) p.x -= d; for (const o of S.pets) for (const p of o.A.motes || []) p.x -= d;
    for (const p of S.flakes) p.x -= d;
  }
  function updateView(S) {
    const P = S.P, q = S.pan, dt = S.dt;
    if (!P.slim) return;
    q.hold -= dt; q.v *= Math.exp(-dt * 4);
    if (q.hold > 0 || S.still || S.two.gone) { if (Math.abs(q.v) > 0.3 && !q.down) look(S, q.x + q.v * dt); q.speed = 0; return; }
    const at = P.X(S.couple.X, S.couple.Z) - S.cols / 2, off = at - q.x, want = Math.abs(off) > S.cols * 0.17 || q.going ? clamp(off * 0.6, -9, 9) : 0;
    q.going = Math.abs(off) > (q.going ? 1.5 : S.cols * 0.17) && q.x + Math.sign(off) >= 0 && q.x + Math.sign(off) <= P.cols - S.cols;
    q.speed += ((q.going ? want : 0) - q.speed) * damp(1.6, dt);
    if (Math.abs(q.speed) > 0.05) look(S, q.x + q.speed * dt);
  }

  /* ---------- Decorating ----------
     js/ui/cabin.js holds the mouse and the tray; here is what the room knows:
     what is under a point, where a thing may stand, and how it looks there. */

  const thick = T => Math.min(40, 12 + T.it.w * 0.2);
  const reachOf = (it, flip) => { const f = it.surface; return flip ? [it.w - f.x1 - it.w / 2, it.w - f.x0 - it.w / 2] : [f.x0 - it.w / 2, f.x1 - it.w / 2]; };

  // How far along its wall something hangs: from the middle of the back wall, or from the corner on a side wall
  const alongOf = T => T.side ? T.z : T.x;

  // Does it fit there? Things may stand close, but not inside each other
  function fits(S, e, it) {
    const { x, y } = e, w = it.w;
    if (e.layer === 'floor') {
      if (POOL && !it.swims && x > POOL.x0 - w / 2 && x < POOL.x1 + w / 2 && y > POOL.z0 - 4 && y < POOL.z1 + 4) return false;
      if (Math.abs(x - FIRE.x) < FIRE.half + w * 0.42 && y < FIRE.z + 40) return false;
      const d = thick({ it });
      return !S.things.some(T => T.key !== e.key && T.layer === 'floor' && Math.abs(x - T.x) < (w + T.it.w) * 0.44 && Math.abs(y - T.z) < (d + thick(T)) / 2);
    }
    if (e.layer === 'wall') {
      const l = x - w / 2, r = x + w / 2, b = y, t = y + it.h, wide = w > 150, face = faceOf(e), side = SIDES[face], hit = (x0, x1, y0, y1) => l < x1 && r > x0 && b < y1 && t > y0;
      const others = () => !S.things.some(T => T.key !== e.key && T.layer === 'wall' && faceOf(T.e) === face && T.it.w > 150 === wide && hit(alongOf(T) - T.it.w / 2 + 3, alongOf(T) + T.it.w / 2 - 3, T.h + 3, T.h + T.it.h - 3));
      if (DOORS.some(d => d.wall === face && l < d.at + 57 && r > d.at - 57 && b < WOL.Doors.H)) return false;
      if (side) return l >= 0 && r <= DEEP && t <= EAVE - 3 && others();
      if (t > Math.min(roofAt(Math.abs(l)), roofAt(Math.abs(r))) - 6 + (wide ? 40 : 0)) return false;
      if (!wide) {
        if (hit(WINDOW.x - WINDOW.half - 12, WINDOW.x + WINDOW.half + 12, WINDOW.y0 - 17, WINDOW.y1 + 9) || hit(DOOR.x - DOOR.half - 7, DOOR.x + DOOR.half + 7, 0, DOOR.high + 7)) return false;
        if (hit(FIRE.x - FIRE.over, FIRE.x + FIRE.over, 0, FIRE.mantel + 3)) return false;
        if (hit(FIRE.x - 66, FIRE.x + 66, FIRE.mantel, 400) && !inBreast(x, y, it)) return false;
      }
      return others();
    }
    if (e.layer === 'ceiling') return !S.things.some(T => T.key !== e.key && T.layer === 'ceiling' && Math.abs(x - T.x) < Math.min(w, T.it.w) * 0.6);
    if (e.layer === 'on') return !S.things.some(T => T.key !== e.key && T.host && T.host.key === e.host && Math.abs(x - (+T.e.x || 0)) < (w + T.it.w) * 0.42);
    return true;
  }
  // How far each kind may go: hold(e) brings it back inside. What floats stays in
  // the water, everything else beside it: it goes to the nearest side of the pool
  function edges(S, e, it) {
    const hold = reach(S, e, it); if (!POOL || e.layer !== 'floor' && e.layer !== 'rug') return hold;
    const flat = e.layer === 'rug', half = it.w / 2, deep = flat ? (it.d || it.h || 60) / 2 : thick({ it }) / 2;
    if (it.swims) return q => { q.x = clamp(q.x, POOL.x0 + half * 0.8, POOL.x1 - half * 0.8); q.y = clamp(q.y, POOL.z0 + 26, POOL.z1 - 16); };
    const x0 = POOL.x0 - half - 6, x1 = POOL.x1 + half + 6, z0 = POOL.z0 - deep - 6, z1 = POOL.z1 + deep + 6, inside = q => q.x > x0 && q.x < x1 && q.y > z0 && q.y < z1;
    return q => {
      hold(q); if (!inside(q)) return;
      const x = q.x, y = q.y; let best = null, far = 1e9;
      for (const [a, b] of [[x0, y], [x1, y], [x, z0], [x, z1]]) { const c = { x: a, y: b, surface: q.surface }; hold(c); const d = Math.hypot(c.x - x, c.y - y); if (!inside(c) && d < far) { far = d; best = c; } }
      if (best) { q.x = best.x; q.y = best.y; }
    };
  }
  function reach(S, e, it) {
    const w = it.w, h = it.h, lim = HALF - w / 2;
    if (e.layer === 'floor') return q => { q.x = clamp(q.x, -lim - 4, lim + 4); q.y = clamp(q.y, h > 60 ? 34 : 44, DEEP - 8); };
    if (e.layer === 'rug') return q => { q.x = clamp(q.x, -lim, lim); q.y = clamp(q.y, 84, DEEP - 22); };
    if (e.layer === 'wall' && SIDES[e.surface]) return q => { q.x = clamp(q.x, w / 2 + 2, Math.max(w / 2 + 2, DEEP - w / 2 - 2)); q.y = clamp(q.y, it.surface ? 50 : 40, EAVE - h - 4); };
    if (e.layer === 'wall') return q => { q.x = clamp(q.x, -lim + 5, lim - 5); q.y = clamp(q.y, it.surface ? 70 : 46, Math.min(roofAt(Math.abs(q.x) + w / 2) + (w > 150 ? 34 : 0), 330) - h - 7); };
    if (e.layer === 'ceiling') return q => { q.x = clamp(q.x, -lim + 12, lim - 12); };
    if (e.layer === 'on') { const T = HOUSE[e.host] || S.byKey.get(e.host); if (!T) return () => {}; const [a, b] = reachOf(T.it, T.flip), m = Math.min(w * 0.36, (b - a) / 2); return q => { q.x = clamp(q.x, a + m, b - m); }; }
    return () => {};
  }
  // The nearest free place around the wished one
  function nudge(S, e, it, flat) {
    const hold = edges(S, e, it); hold(e);
    if (fits(S, e, it)) return true;
    const x = e.x, y = e.y;
    for (let r = 6; r <= 66; r += 6) for (let i = 0; i < (flat ? 2 : 12); i++) {
      const a = flat ? i * Math.PI : i * Math.PI / 6 + (r % 12 ? 0.26 : 0); e.x = x + Math.cos(a) * r; e.y = flat ? y : y + Math.sin(a) * r * (e.layer === 'floor' ? 0.8 : 1); hold(e);
      if (Math.hypot(e.x - x, e.y - y) < r * 1.2 && fits(S, e, it)) return true;
    }
    e.x = x; e.y = y; hold(e);
    return false;
  }

  /* What hung there before the house got a door in that place moves over: to the
     nearest free part of the same wall, with everything that stands on it.
     Without one it goes back into the storage box. Nothing is ever lost. */
  function makeWay(S) {
    S.entries = wanted(); furnish(S, true);
    const inDoor = e => e.layer === 'wall' && DOORS.some(d => d.wall === faceOf(e) && Math.abs(e.x - d.at) < 57 + itemOf(e.id).w / 2 && e.y < WOL.Doors.H), list = S.entries.filter(inDoor);
    if (!list.length) return;
    for (const e of list) {
      const it = itemOf(e.id), x = e.x, y = e.y, hold = edges(S, e, it); let ok = false;
      for (let r = 6; !ok && r <= HALF * 2; r += 6) for (const [dx, dy] of [[-r, 0], [r, 0], [-r, 24], [r, 24], [-r, -24], [r, -24]]) { e.x = x + dx; e.y = y + dy; hold(e); if (fits(S, e, it)) { ok = true; break; } }
      if (!ok) S.entries = S.entries.filter(o => o !== e && !(o.layer === 'on' && o.host === e.key));
      furnish(S, true);
    }
    if (typeof GameState !== 'undefined' && GameState.placed(FACE)) GameState.place(S.entries.map(e => Object.assign({}, e)), FACE);
  }

  /* Things on a wall like to be in line: with the middle of the wall, with the
     edges and middles of what hangs there already. Otherwise they keep to steps
     of 5 cm. Returns the lines they found, to be shown while she holds it */
  function align(S, e, it) {
    const face = faceOf(e), w = it.w / 2, h = it.h, mid = face === 'back' ? 0 : DEEP / 2, near = 5.5, out = [];
    const mates = S.things.filter(T => T.key !== e.key && T.layer === 'wall' && faceOf(T.e) === face), best = { x: [near, 0, null], y: [near, 0, null] };
    const tryIt = (k, mine, theirs, T) => { const d = theirs - mine; if (Math.abs(d) < best[k][0] - 0.01) best[k] = [Math.abs(d), d, T, theirs]; };
    tryIt('x', e.x, mid, null);
    for (const T of mates) {
      const x = alongOf(T), b = T.it.w / 2, y = T.h, t = T.h + T.it.h;
      tryIt('x', e.x, x, T); for (const s of [-1, 1]) { tryIt('x', e.x + s * w, x + s * b, T); tryIt('x', e.x + s * w, x - s * b, T); }
      tryIt('y', e.y + h / 2, (y + t) / 2, T); tryIt('y', e.y, y, T); tryIt('y', e.y + h, t, T);
    }
    for (const k of ['x', 'y']) {
      const q = best[k];
      if (q[3] === undefined) { e[k] = Math.round(e[k] / 5) * 5; continue; }
      e[k] += q[1];
    }
    for (const k of ['x', 'y']) {
      const [, , T, v] = best[k]; if (v === undefined) continue;
      if (k === 'x') out.push({ face, k, v, lo: T ? Math.min(T.h, e.y) - 8 : 0, hi: T ? Math.max(T.h + T.it.h, e.y + h) + 8 : face === 'back' ? Math.min(BEAM.y0, RIDGE) : EAVE });
      else out.push({ face, k, v, lo: Math.min(alongOf(T) - T.it.w / 2, e.x - w) - 8, hi: Math.max(alongOf(T) + T.it.w / 2, e.x + w) + 8 });
    }
    return out;
  }

  /* Where a thing goes when somebody holds its middle over the cell (px, py).
     -> { e: the entry, ok, near: false = there is nothing for it around here, lines } */
  function spot(S, id, px, py, flip) {
    const P = S.P, it = itemOf(id), view = P.view;
    if (!it) return null;
    const X = px + S.cam, Y = py * P.a, w = it.w, h = it.h, on = it.on, living = view === 'room', high = view === 'floor' ? SQUASH : 1, wet = q => POOL && !it.swims && q.x > POOL.x0 && q.x < POOL.x1 && q.y > POOL.z0 && q.y < POOL.z1; let best = null, damp = false;
    const offer = (e, ok, bonus, lines) => {
      e.id = id; e.key = '~'; if (flip && it.flip !== false) e.flip = true;
      const T = locate(S, e, S.byKey); if (!T || !T.show || T.show === 'ghost') return;
      const m = P.at(T.x, T.h + (T.rug ? 0 : h * T.grow / 2), T.z), d = Math.hypot(m.X - X, m.Y - Y) / P.grip - bonus + (ok ? 0 : 9);
      if (!best || d < best.d) best = { e, ok, d, lines: ok && lines || [] };
    };
    for (const T of [...S.things, HOUSE.mantel, HOUSE.sill]) {
      const f = T.it.surface; if (!f || !on.includes(f.kind) || T.layer === 'on') continue;
      if (T.house ? !living && view !== 'back' : !T.show || T.show === 'ghost') continue;
      const [a, b] = reachOf(T.it, T.flip), room = b - a, top = T.h + T.it.h - f.y;
      if (w > room * 1.5) continue;
      const side = T.side || 0; let x;
      if (side && living) x = side * (P.hit(side < 0 ? 'left' : 'right', X, Y, HALF - Math.abs(T.x))[0] - T.z);
      else { const m = P.at(T.x, top, T.z + (side ? 0 : 1.5)); x = (X - m.X) / m.s; }
      const e = { surface: T.house ? 'back' : faceOf(T.e), layer: 'on', host: T.key, x, y: 0 }, ok = nudge(S, e, it, true);
      offer(e, ok, 3);
    }
    if (on.includes('floor') && living) {
      let z = 150; for (let i = 0; i < 5; i++) { const Yf = Y + h / 2 * P.s(z); z = Yf <= P.Y(0, 30) ? 30 : clamp(P.zOf(Yf), 30, DEEP); }
      const e = { surface: 'floor', layer: 'floor', x: (X - P.cx) / P.s(z), y: z }; damp = wet(e);
      offer(e, nudge(S, e, it), 0);
    } else if (on.includes('floor') && view === 'floor') {
      const p = P.hit('floor', X, Y + h / 2 * SQUASH * P.s0), e = { surface: 'floor', layer: 'floor', x: Math.round(p[0] / 5) * 5, y: Math.round(p[1] / 5) * 5 }; damp = wet(e);
      offer(e, nudge(S, e, it), 0);
    }
    if (on.includes('rug') && (living || view === 'floor')) {
      const lim = HALF - w / 2, p = living ? null : P.hit('floor', X, Y), z = clamp(p ? Math.round(p[1] / 5) * 5 : Y <= P.Y(0, 30) ? 30 : P.zOf(Y), 84, DEEP - 22);
      const e = { surface: 'floor', layer: 'rug', x: clamp(p ? Math.round(p[0] / 5) * 5 : (X - P.cx) / P.s(z), -lim, lim), y: z }; damp = wet(e); edges(S, e, it)(e); offer(e, true, 0);
    }
    if (on.includes('wall')) {
      const hang = (surface, x, y) => {
        const e = { surface, layer: 'wall', x, y }; if (surface !== 'back' && w > DEEP - 4) return;
        const lines = align(S, e, it), x1 = e.x, y1 = e.y, ok = nudge(S, e, it); offer(e, ok, 0, Math.hypot(e.x - x1, e.y - y1) < 0.6 ? lines : null);
      };
      if (living || view === 'back') {
        let p = P.hit('back', X, Y, 4); if (Math.abs(p[0] - FIRE.x) < 60 && p[1] - h / 2 > FIRE.mantel - 20) p = P.hit('back', X, Y, FIRE.z);
        hang('back', p[0], p[1] - h / 2);
      }
      for (const face of ['left', 'right']) if (living || view === face) { const p = P.hit(face, X, Y, it.surface ? 17 : 3); if (p[0] > -120 && p[0] < DEEP + 120) hang(face, p[0], p[1] - h / 2); }
    }
    if (on.includes('ceiling') && (living || view === 'back')) { const e = { surface: 'ceiling', layer: 'ceiling', x: (X - P.cx) / P.s(BEAM.z), y: 0 }; offer(e, nudge(S, e, it, true), 3); }
    if (on.includes('window') && (living || view === 'back')) offer({ surface: 'back', layer: 'window', x: 0, y: 0 }, true, 16);
    if (!best) return { ok: false, near: false };
    best.wet = damp; best.near = best.d < 24; best.ok = best.ok && best.near;
    for (const k of ['x', 'y']) best.e[k] = Math.round(best.e[k] * 2) / 2;
    return best;
  }

  // A place for something she did not point at: the first good one, from the middle outwards. In cells of the screen
  function anywhere(S, id, flip) {
    for (let i = 0; i < 90; i++) {
      const a = i * 2.4, r = Math.sqrt(i / 90), view = S.P.view, q = spot(S, id, S.cols * (0.5 + 0.47 * r * Math.cos(a)), S.rows * ((view === 'room' ? 0.6 : view === 'floor' ? 0.5 : 0.42) + 0.36 * r * Math.sin(a)), flip);
      if (q.ok) return q.e;
    }
    return null;
  }
  // One step with the arrow keys, over whatever is in the way
  function step(S, key, dx, dy) {
    const e = S.entries.find(q => q.key === key), it = e && itemOf(e.id);
    if (!e || e.layer === 'window') return null;
    const hold = edges(S, e, it), way = e.layer === 'wall' && e.surface === 'left' ? -1 : 1, up = e.layer === 'wall' ? 1 : e.layer === 'floor' || e.layer === 'rug' ? -1 : 0;
    for (let n = 1; n < 40; n++) {
      const c = Object.assign({}, e, { x: e.x + dx * way * n, y: e.y + dy * up * n }); hold(c);
      if (Math.abs(c.x - e.x) < 0.5 && Math.abs(c.y - e.y) < 0.5) return null;
      if (fits(S, c, it)) return c;
    }
    return null;
  }

  // Middle of a thing on the screen, in cells
  function middle(S, T) { const P = S.P, m = P.at(T.x, T.h + (T.rug ? 0 : T.it.h * T.grow / 2), T.z); return { x: m.X - S.cam, y: m.Y / P.a }; }

  /* What is being carried: S.ghost = { id, flip, kids: [entries on it], x, y (cells), spot } */
  function drawGhost(fb, S) {
    const q = S.ghost, P = S.P;
    if (!q) return;
    if (q.cover) { drawRoll(fb, S, q); return; }
    const on = q.spot && q.spot.near && q.spot.e, wall = SIDES[P.view] ? P.view : 'back', hangs = P.view !== 'room' && P.view !== 'floor' || itemOf(q.id).on.includes('wall'), free = hangs ? { surface: wall, layer: 'wall', x: wall === 'back' ? 0 : DEEP / 2, y: 100 } : { surface: 'floor', layer: 'floor', x: 0, y: DEEP / 2 };
    const e = Object.assign({}, on || q.lastView === P.view && q.last || free, { id: q.id, key: '~', flip: q.flip });
    if (on) { q.last = on; q.lastView = P.view; }
    const keys = new Map(S.byKey), T = locate(S, e, keys);
    if (!T) return;
    if (!T.show || T.show === 'ghost') T.show = 'front';
    if (on) drawLines(fb, S, q.spot);
    keys.set('~', T);
    const m = middle(S, T), ok = !!(q.spot && q.spot.ok), tx = on ? m.x : q.x, ty = on ? m.y : q.y, u = damp(on ? 20 : 34, S.dt);
    if (q.gx === undefined) { q.gx = q.x; q.gy = q.y; }
    q.gx += (tx - q.gx) * u; q.gy += (ty - q.gy) * u; q.ok = (q.ok || 0) + ((ok ? 1 : 0) - (q.ok || 0)) * damp(12, S.dt);
    const ox = q.gx - m.x - S.cam, oy = q.gy - m.y, all = [T, ...(q.kids || []).map(k => locate(S, Object.assign({}, k, { host: '~' }), keys)).filter(Boolean)];
    // A pool of warm light where it will stand
    if (on && (T.layer === 'floor' || T.rug)) {
      const { X: X0, Y, s } = P.at(T.x, 0, T.z), X = X0 - S.cam, w = T.it.w * 0.62 * s, h = Math.max(1.6, w * 0.24), c = ok ? [1, 0.8, 0.5] : [0.8, 0.35, 0.45];
      for (let r = Math.floor((Y - h) / P.a); r <= (Y + h) / P.a; r++) for (let a = Math.floor(X - w); a <= X + w; a++) { if (!fb.inside(a, r)) continue; const d = Math.pow((a + 0.5 - X) / w, 2) + Math.pow(((r + 0.5) * P.a - Y) / h, 2); if (d < 1) fb.light(r * fb.cols + a, c[0], c[1], c[2], 0.3 * smooth(1, 0.5, d)); }
    }
    const l = lightAt(S, T.x, T.h + 30, T.z + 6, LC), k = 0.35 + 0.65 * q.ok, c = [Math.max(0.5, l[0]) * (0.8 + 0.2 * k), Math.max(0.42, l[1]) * k, Math.max(0.42, l[2]) * k];
    for (const t of all) { const b = boxOf(S, t, S.t); if (b) blitLit(fb, b.fb, b.x + ox, b.y + oy, t.it.light && lit(S, t) ? [Math.max(1, c[0]), Math.max(0.95, c[1]), Math.max(0.9, c[2])] : c, 0.66 + 0.3 * q.ok); }
  }
  // What is in line with what, and a faint net of 20 cm while something hangs in the air before a wall
  function drawLines(fb, S, spot) {
    const P = S.P, dot = (x, y, g, a, glow) => { const c = Math.floor(x) - S.cam, r = Math.floor(y / P.a); if (fb.inside(c, r)) fb.ink(r * fb.cols + c, g, 1, 0.86, 0.62, a, glow); };
    const place = (face, x, y) => face === 'back' ? P.at(x, y, 5) : P.at(SIDES[face] * (HALF - 4), y, x), e = spot.e, face = faceOf(e);
    if (e.layer === 'wall' && P.view === face) {
      const top = face === 'back' ? Math.min(BEAM.y0, RIDGE) - 8 : EAVE - 8, x0 = face === 'back' ? -HALF : 0, x1 = face === 'back' ? HALF : DEEP;
      for (let x = Math.ceil(x0 / 20) * 20; x <= x1; x += 20) for (let y = 20; y < top; y += 20) { const m = place(face, x, y), i = Math.floor(m.Y / P.a) * P.cols + Math.floor(m.X); if (S.M.kind[i] === BACK || S.M.kind[i] === SIDE) dot(m.X, m.Y, G['·'], 0.42, 0); }
    }
    for (const l of spot.lines || []) {
      const a = l.k === 'x' ? place(l.face, l.v, l.lo) : place(l.face, l.lo, l.v), b = l.k === 'x' ? place(l.face, l.v, l.hi) : place(l.face, l.hi, l.v), n = Math.max(1, Math.ceil(Math.max(Math.abs(a.X - b.X), Math.abs(a.Y - b.Y) / P.a)));
      for (let i = 0; i <= n; i++) dot(lerp(a.X, b.X, i / n), lerp(a.Y, b.Y, i / n), l.k === 'x' ? G['|'] : G['-'], 0.95, 0.7);
    }
  }

  /* ---------- Papers and floors in her hand ---------- */

  // Which wall is at this point: also where furniture stands before it
  function zone(S, x, y) {
    const P = S.P, c = Math.floor(x) + S.cam, r = Math.floor(y); if (c < 0 || r < 0 || c >= P.cols || r >= P.rows) return null;
    const M = S.shell.M, i = r * P.cols + c, k = M.kind[i];
    return k === FLOOR || k === SLAB ? 'floor' : k === SIDE ? M.x[i] < 0 ? 'left' : 'right' : k === BACK || k === PANE || k === FRAME || k === DOORK || k === STONE || k === MANTEL || k === BOX ? 'back' : null;
  }
  // Held against the wall: every cell of it gets the colour the paper would have there
  function tryOn(S, part, id) {
    if (!part) { if (S.trial) { S.trial = null; S.relit = -1; } return; }
    if (S.trial && S.trial.part === part && S.trial.id === id) return;
    const M = S.shell.M, n = S.alb.n, on = new Uint8Array(n), color = new Float32Array(n * 3), was = SKIN, k = part === 'floor' ? 0.86 : PAPER;
    SKIN = Object.assign({}, SKIN, { [part]: id });
    for (let i = 0; i < n; i++) {
      const kind = M.kind[i], x = M.x[i], h = M.h[i]; if (!isPart(part, kind, x, h)) continue;
      if (part === 'floor') { WOL.Covers.color(id, x, M.z[i], C); for (let j = 0; j < 3; j++) C[j] *= k; } else if (!dress(kind, x, h, kind === BACK ? x + HALF : M.z[i])) continue;
      on[i] = 1; color.set(C, i * 3);
    }
    SKIN = was; S.trial = { part, id, on, color }; S.relit = -1;
  }
  function drawRoll(fb, S, q) {
    if (q.gx === undefined) { q.gx = q.x; q.gy = q.y; }
    const u = damp(30, S.dt), p = WOL.ItemArt.sprite(S, q.id, 0.17, {}); q.gx += (q.x - q.gx) * u; q.gy += (q.y - q.gy) * u;
    if (p) blitLit(fb, p.fb, q.gx - p.w / 2 + 1, q.gy - p.h / 2, [1, 0.96, 0.9], 0.96);
  }
  // Other papers: the empty room is painted again, and the new one comes down over the old one
  function dressRoom(S, covers, quiet) {
    const next = papers(covers);
    const parts = ['back', 'left', 'right', 'floor', 'trim'].filter(k => (SKIN[k] || '') !== (next[k] || '')); if (!parts.length) return false;
    const old = new FrameBuffer(S.P.cols, S.P.rows, S.atlas); old.copyFrom(S.shell.fb);
    SKIN = next; S.shells = {}; S.trial = null; S.shell = S.shells[S.P.view] = bakeShell(S, S.P);
    S.paste = quiet || S.calm || parts.length > 1 ? null : { part: parts[0], old, u: 0 };
    return true;
  }

  // A quiet rim of light around the chosen thing
  function drawPicked(fb, S) {
    const T = S.picked && S.byKey.get(S.picked), P = S.P;
    if (!T || !T.box) return;
    const n = S.things.indexOf(T) + 1, q = T.box, W = P.cols, k = 0.62 + 0.2 * noise2(S.t * 0.8, 4);
    for (let r = q.y - 1; r <= q.y + q.h; r++) for (let c = q.x - 1; c <= q.x + q.w; c++) {
      const X = c - S.cam; if (!fb.inside(X, r) || c < 1 || c >= W - 1 || r < 1 || r >= P.rows - 1) continue;
      const i = r * W + c, own = S.own;
      if (own[i] === n) { fb.light(r * fb.cols + X, 1, 0.86, 0.6, 0.06); continue; }
      if (own[i - 1] === n || own[i + 1] === n || own[i - W] === n || own[i + W] === n) fb.light(r * fb.cols + X, 1, 0.84, 0.58, k);
    }
  }

  /* ---------- From one view to the other ---------- */

  const F32 = n => new Float32Array(n);
  function enter(S, view) {
    const P = S.P = S.plans[view] || (S.plans[view] = planOf(S, view)), n = P.cols * P.rows;
    S.view = view; S.cam = Math.round(P.slim ? view === 'room' ? clamp(P.X(-20, 120) - S.cols / 2, 0, P.cols - S.cols) : (P.cols - S.cols) / 2 : (P.cols - S.cols) / 2);
    S.shell = S.shells[view] || (S.shells[view] = bakeShell(S, P));
    if (!S.alb || S.alb.cols !== P.cols) {
      S.alb = new FrameBuffer(P.cols, P.rows, S.atlas); S.lit = new FrameBuffer(P.cols, P.rows, S.atlas);
      S.M = { kind: new Uint8Array(n), x: F32(n), h: F32(n), z: F32(n), nx: F32(n), ny: F32(n), nz: F32(n) };
      const maps = () => S.flat ? null : ({ sr: F32(n), sg: F32(n), sb: F32(n), cr: F32(n), cg: F32(n), cb: F32(n), f1: F32(n), f2: F32(n), w: F32(n), a: F32(n), t1: F32(n), t2: F32(n) }); S.L = maps(); S.L2 = maps();
      S.own = new Uint16Array(n); S.em = F32(n); S.gate = new Uint8Array(n);
    }
    S.motes = []; S.pan = { x: S.cam, v: 0, hold: 0, speed: 0 }; S.skyNext = 0; S.trial = S.paste = null; S.job = null;
    setupPit(S);
  }
  /* Through a door into another room. The last picture of this one dissolves
     into the first of the next; everything that belongs to a room is made anew,
     the hour, the fire and the weather outside go on */
  // guest: whom she follows; they come in through the door
  function visit(S, name, guest) {
    const old = S.leaf || S.film && S.film.from;
    if (!old || name === FACE) return false;
    const H = WOL.Household, late = []; jot(S);
    for (const [u, q, t] of [['two', S.two, S.two.place]].concat(S.solo.map(o => [o.who, o, o.place]), S.pets.map(o => [o.kind, o, o.to]))) if (q.mode === 'through' && !q.gone) { late.push([u, FACE, t.door.to]); H.move(u, t.door.to); }
    if (guest && WOL.Household.where(guest) === name && !late.some(l => l[0] === guest)) late.push([guest, FACE, name]);
    WOL.Stage = {}; S.hush = false; useRoom(name); WOL.CabinRoom.where = name; S.bed = SUN ? 'casa-sol' : null;
    SKIN = papers(GameState.covers(FACE)); S.plans = {}; S.shells = {}; S.film = S.last = null; S.alb = null; S.tune = null; WOL.CabinRoom.tune = null; S.ghost = S.picked = null; S.lifted.clear(); S.bent = null; S.itemPlates = null;
    enter(S, 'room'); effects(S); hours(S); breathe(S);
    // Whoever was on the way between two rooms is there now. Nobody else comes along: they have their own things to do
    S.late = null;
    S.off = offOf(); makeWay(S); S.cast = []; S.pets = [];
    S.map = S.show = null; S.away = S.dusk = S.bare = S.beds = null; S.rings = []; S.fogged = S.nudge = null; S.says = []; S.after = []; S.sel = S.asked = null; S.coming = {}; S.call = null; S.solo = []; S.found = true; setupTwo(S); setupPets(S);          // she finds them in the middle of something
    // They were just coming through that door
    for (const [u, from, to] of late) if (to === name && doorTo(from)) { H.land(u); if (u === 'two') S.two.gone = true; S.solo = S.solo.filter(o => o.who !== u); S.pets = S.pets.filter(o => o.kind !== u); comeIn(S, u, from); const o = S.pets.find(o => o.kind === u); if (o && u === guest) o.first = o.eager = true; }
    S.film = { from: old, t: 0, dx: 0, dy: 0 };
    return true;
  }
  const ROUND = ['left', 'back', 'right'];
  // foot: how much of the lower edge is covered, in cells
  function turnTo(S, view, o) {
    o = o || {}; S.calm = !!o.calm;
    const foot = o.foot ? o.foot * S.aspect : 0;
    if (foot && Math.abs(foot - (S.foot || 0)) > 1.5) { S.foot = foot; for (const v in S.plans) if (v !== 'room' && v !== S.view) { delete S.plans[v]; delete S.shells[v]; } }
    if (view === S.view) return;
    const a = ROUND.indexOf(S.view), b = ROUND.indexOf(view);
    if (S.last && !S.calm) S.film = { from: S.last, t: 0, dx: a >= 0 && b >= 0 ? Math.sign(b - a) : 0, dy: a >= 0 && view === 'floor' ? 1 : S.view === 'floor' && b >= 0 ? -1 : 0 };
    S.last = null;
    enter(S, view); effects(S); furnish(S, true); if (view === 'room') { refolk(S); S.last = null; }
  }
  // The camera swings over to the next wall. To and from the open room one picture dissolves into the other
  function drawTurn(fb, S) {
    const q = S.film, A = q.from, cols = fb.cols, rows = fb.rows; q.t += S.dt / (q.dx || q.dy ? 0.42 : 0.5);
    if (q.t >= 1 || A.n !== fb.n) { S.film = null; return; }
    const e = q.t * q.t * (3 - 2 * q.t), B = S.tmp && S.tmp.n === fb.n ? S.tmp : (S.tmp = new FrameBuffer(cols, rows, S.atlas));
    if (q.dx) {
      B.copyFrom(fb); const m = Math.round(cols * e);
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const x = q.dx > 0 ? c + m : c - m, i = r * cols + c; if (x >= 0 && x < cols) fb.copyCell(i, A, r * cols + x); else fb.copyCell(i, B, r * cols + (q.dx > 0 ? x - cols : x + cols)); }
    } else if (q.dy) {
      B.copyFrom(fb); const m = Math.round(rows * e);
      for (let r = 0; r < rows; r++) { const y = q.dy > 0 ? r + m : r - m, from = y >= 0 && y < rows ? A : B, y1 = from === A ? y : q.dy > 0 ? y - rows : y + rows; for (let c = 0; c < cols; c++) fb.copyCell(r * cols + c, from, y1 * cols + c); }
    } else for (let r = 0, i = 0; r < rows; r++) for (let c = 0; c < cols; c++, i++) if (0.5 + 0.42 * noise2(c * 0.03, r * 0.06) + 0.12 * (hash2(c, r) - 0.5) > e * 1.3 - 0.1) fb.copyCell(i, A, i);
  }

  // Which lamps are off. The living room keeps its old names, the others carry the room in front
  const offKey = k => FACE === 'nieve/sala' ? k : FACE + ':' + k;
  function offOf() { const all = typeof GameState !== 'undefined' ? GameState.setting('cabin-off', {}) : {}, out = {}, own = FACE === 'nieve/sala' ? '' : FACE + ':'; for (const k in all) if (own ? k.startsWith(own) : !k.includes(':')) out[k.slice(own.length)] = 1; return out; }

  /* ---------- She tells them what to do ----------
     js/ui/family.js asks what somebody can do here (targets), and sends them
     (send). They answer at once, let go of whatever
     they are at, and go. Nothing is in the way of what she asks for. */

  const recordOf = (S, u) => u === 'two' ? S.two.gone ? null : S.two : u === 'he' || u === 'she' ? S.solo.find(o => o.who === u) || null : S.pets.find(o => o.kind === u) || null;
  const here = (S, u) => !!recordOf(S, u) || (u === 'he' || u === 'she') && !S.two.gone;
  // Where they are in the picture: over the head, in cells
  function headOf(S, u) {
    const cast = WOL.Moments.cast(S.two); if ((u === 'he' || u === 'she') && !S.two.gone) { const A = cast ? cast.find(p => p.who === u).A : null; return A ? A.anchor('top') : S.couple.anchor(u === 'he' ? 'his-head' : 'her-head'); }
    const q = recordOf(S, u); if (!q) return null; if (WOL.Moments.hidden(q) && q.m.T) { const t = topOf(S, q.m.T); return { x: t.x, y: t.y }; }
    if (u === 'two') return cast ? { x: (cast[0].A.anchor('top').x + cast[1].A.anchor('top').x) / 2, y: Math.min(cast[0].A.anchor('top').y, cast[1].A.anchor('top').y) } : S.couple.anchor('top');
    return q.A.anchor('top');
  }
  function doingOf(S, u) {
    const q = recordOf(S, (u === 'he' || u === 'she') && !S.two.gone ? 'two' : u), D = WOL.Director; if (!q) return '';
    if (q.kind) return q.mode === 'wait' ? PET_DOING.waiting : q.mode !== 'stay' && q.to && q.to.door ? 'saliendo' : PET_DOING[q.A.name] || (q.mode === 'stay' ? 'mirándolo todo' : 'dando una vuelta');
    if (q.mode !== 'stay') return q.to && q.to.door ? 'saliendo' : 'caminando'; if (WOL.Household.tray === q.who && q.who) return 'llevando el desayuno';
    return WOL.Cooking && WOL.Cooking.doing(q) || D.doing(q.who || 'two', q.act, SUN);
  }
  function targets(S, u) {
    const out = [], pet = PETS.includes(u), me = recordOf(S, u) || (u === 'he' || u === 'she' ? { who: u } : null); if (!me) return out;
    const mark = (p, o) => { const T = p.key && S.byKey.get(p.key), own = p.key && ((me.place || !me.A && S.two.place || {}).key === p.key), at = own && T && T.box ? { x: T.box.left - S.cam + T.box.wide * 0.5, y: T.box.top + T.box.tall + 2.4 } : T ? topOf(S, T) : { x: S.P.X(p.x, p.z) - S.cam, y: S.P.Y(p.name === 'window' ? 190 : 62, p.z) / S.P.a }; return Object.assign({ place: p, key: (p.key || p.name) + '', T: T || null, x: at.x, y: at.y, acts: [] }, o); };
    if (pet) {
      for (const p of placesForPets(S, me)) if (!me.spot || me.spot.key !== p.key) out.push(mark(p, { acts: ['pet'], glyph: p.pose === 'sleeping' ? 'z' : p.pose === 'playing' ? '•' : '○', name: p.key === 'fire' ? 'Junto al fuego' : p.key === 'beside' ? 'Al ladito' : S.byKey.get(p.key) ? S.byKey.get(p.key).it.name : '' }));
      for (const T of S.things) if (T.it.use === 'toy' && T.layer === 'floor' && T.it.tags.includes(CHARACTERS[u].kind)) { const s = (me.A ? me.A.X : 0) > T.x ? 1 : -1, x = T.x + s * (T.it.w / 2 + 16), z = clamp(T.z + 2, 60, DEEP - 6); if (free(S, x, z, 0, me)) out.push(mark({ key: T.key, x, z, h: 0, pose: 'playing', base: z, order: null, brief: true, look: s > 0 ? 'left' : 'right' }, { acts: ['pet'], glyph: '•', name: T.it.name })); }
    } else {
      const solo = u !== 'two', list = solo ? placesOfSolo(S, me) : placesOfTwo(S, 'two'), by = new Map();
      for (const p of list) { const acts = actsAt(S, p, u, true).filter(a => a !== 'stand'); if (!acts.length || p.name === 'stand') continue; const k = p.key || p.name, was = by.get(k); if (was) { was.acts.push(...acts.filter(a => !was.acts.includes(a))); continue; } const m = mark(p, { acts }); by.set(k, m); out.push(m); }
      for (const m of out) { m.acts.sort((a, b) => WOL.Director.weigh(u, { act: b }, nowOf(S)) - WOL.Director.weigh(u, { act: a }, nowOf(S))); m.name = m.acts.length === 1 ? ACTIVITIES[m.acts[0]].name : m.T ? m.T.it.name : ACTIVITIES[m.acts[0]].name; m.glyph = ACTIVITIES[m.acts[0]].glyph; }
    }
    // Somebody else to go to
    for (const v of ['two', 'he', 'she'].concat(PETS)) { if (v === u || !recordOf(S, v) || (v === 'two' && !pet) || recordOf(S, v) === me) continue; const h = headOf(S, v); out.push({ unit: v, key: 'who-' + v, x: h.x, y: h.y, acts: ['who'], glyph: '♥', name: v === 'two' ? 'Con los dos' : v === 'he' ? 'Con él' : v === 'she' ? 'Con ella' : 'Con ' + CHARACTERS[v].name }); }
    return out;
  }
  // The place beside somebody
  function besideOf(S, me, v) {
    const q = recordOf(S, v), A = v === 'two' ? S.couple : q.A, r = v === 'two' ? 62 : PETS.includes(v) ? girth(q) + (me.kind ? girth(me) : 24) + 8 : 46;
    for (const s of me.A && me.A.X > A.X ? [1, -1] : [-1, 1]) for (const dz of [8, 26, 46]) { const x = A.X + s * r, z = clamp(A.Z + dz, 64, DEEP - 10); if (Math.abs(x) < HALF - 30 && free(S, x, z, 6, me)) return { x, z, s }; }
    return null;
  }
  // A bit of floor that is free, as close as possible to x, z
  function floorNear(S, me, x, z, wide) { for (let r = 0; r < 9; r++) for (let i = 0; i < (r ? 10 : 1); i++) { const a = i * 0.63, X = clamp(x + Math.cos(a) * r * 22, -HALF + 48, HALF - 48), Z = clamp(z + Math.sin(a) * r * 14, 66, DEEP - 12); if (free(S, X, Z, wide || 0, me)) return [X, Z]; } return null; }
  /* An order waits with whoever it is for: `order` (a place in this room), `go` (off to the
     room the household knows), and with the pair `askSolo` [who, to] for one of them. In every
     frame obeyTwo and obeySolo look for the quickest decent way out of what they are in the
     middle of: whoever sits gets up, whoever walks turns, whoever is half through a door comes
     back. `nod`: until then they only look up */
  const asked = q => !!(q.order || q.go || q.askSolo), NOD = 0.28;
  const spotAt = (x, z, facing, more) => Object.assign({ name: 'stand', kind: 'floor', key: 'come', x, z, facing: facing || 'front', act: 'stand', quiet: true }, more);
  // Where to now? The place she said, the door on the way to that room, or before it while somebody is in there
  function whereTo(S, q, u) { if (q.order) { const to = q.order; q.order = null; q.go = false; return to; } q.go = false; return wayOut(S, u) || queueAt(S, u); }
  // Occupied: they wait before that door until it opens
  function queueAt(S, u) {
    const H = WOL.Household, d = doorTo(H.next(u)), q = recordOf(S, u); if (!d || !q) return null; const w = doorway(d), s = SIDES[d.wall], f = reachNear(S, u === 'two' ? 'two' : q, w.front[0] - s * 40 + (s ? 0 : w.front[0] > 0 ? -70 : 70), w.front[1] + (s ? 34 : 26), 4);
    return f ? spotAt(f[0], f[1], s ? w.face : f[0] < w.front[0] ? 'right' : 'left', { quiet: false, key: 'queue' }) : null;
  }
  // Half through the door, and back in again
  function turnBack(S, q, A) {
    const d = (q.kind ? q.to : q.place).door, long = passing(d) * (q.kind ? 0.85 : 1), u = clamp((q.clock - (q === S.two ? 0.5 : 0.35)) / long, 0, 1);
    q.mode = 'enter'; q.clock = (q.kind ? 0.3 : 0.35) + (1 - u) * long; const low = q.kind && q.to.low; q.to = wayIn(d); if (q.kind) q.to.low = low; else q.place = q.to; A.face(doorway(d).back, 0.35);
  }
  function obeyTwo(S) {
    const q = S.two, C = S.couple, H = WOL.Household, m = q.mode, one = q.askSolo; if (q.nod > S.t && (m === 'stay' || m === 'turn')) return;
    const part = () => { q.askSolo = null; q.then = one; partTwo(S, one[0]); }, start = () => { q.to = whereTo(S, q, 'two'); if (q.to) setOff(S); else { q.mode = 'turn'; q.place = spotAt(C.X, C.Z); } };
    if (m === 'stay') { q.quiet = q.puff = 0; if (one) { q.askSolo = null; leavePlace(S, q.place); q.then = one; q.part = one[0]; } else { const to = whereTo(S, q, 'two'); if (to) leavePlace(S, to); } }
    else if (m === 'unwind' || m === 'rise') { if (one) { q.askSolo = null; q.then = one; q.part = one[0]; } else { q.part = ''; q.then = null; q.to = whereTo(S, q, 'two') || q.to; } }
    else if (m === 'walk' || m === 'turn' || m === 'sit' && q.clock < 0.8) { if (one) part(); else start(); }
    else if (m === 'sit') { if (q.clock > 2.3) { q.mode = 'stay'; q.act = 'rest'; q.m = null; q.clock = 0; } }
    else if (m === 'through') { if (one || q.order || H.next('two') !== q.place.door.to) turnBack(S, q, C); else q.go = false; }
  }
  function obeySolo(S, o) {
    const A = o.A, H = WOL.Household, m = o.mode; if (o.nod > S.t && (m === 'stay' || m === 'turn')) return;
    if (m !== 'enter' && (o.to && o.to.name === 'meet' || o.place.name === 'meet')) dropMeeting(S, o);
    if (o.mode === 'stay') { const to = whereTo(S, o, o.who); if (to) soloGo(S, o, to); }
    else if (o.mode === 'unwind' || o.mode === 'rise') o.to = whereTo(S, o, o.who) || o.to;
    else if (o.mode === 'walk' || o.mode === 'turn' || o.mode === 'sit' && o.clock < 0.5) { const to = whereTo(S, o, o.who); if (to) { o.to = to; soloWalk(S, o); } }
    else if (o.mode === 'sit') { if (o.clock > 1.8) { o.mode = 'stay'; o.act = 'rest'; o.m = null; o.clock = 0; } }
    else if (o.mode === 'through') { if (o.order || H.next(o.who) !== o.place.door.to) turnBack(S, o, A); else o.go = false; }
  }
  // The hug has to wait: one of them (`but`) has something else to do now
  function dropMeeting(S, but) {
    S.meet = 1e9; S.met = 0; for (const o of S.solo) {
      const on = o.to && o.to.name === 'meet', at = o.place.name === 'meet'; if (!on && !at) continue;
      if (o.mode === 'await' || o.mode === 'walk' || o.mode === 'turn') { o.mode = 'stay'; o.place = spotAt(o.A.X, o.A.Z); o.to = null; o.act = 'stand'; o.clock = 0; o.left = 1.5 + S.rand() * 2; o.A.pose('standing', { seconds: 0.4 }); }
      else if (o !== but) { const f = o.place.front || [o.place.x, o.place.z]; o.to = spotAt(f[0], f[1]); }
    }
  }
  // Do they miss each other? Not while she has just told one of them what to do
  function longing(S, o) {
    if (S.solo.length !== 2) return false; const H = WOL.Household, p = S.solo.find(q => q !== o), music = S.tune && S.tune.on;
    return p.mode === 'stay' && !WOL.Moments.firm(p) && !asked(p) && !(o.told > S.t) && !(p.told > S.t) && !H.goal(p.who) && (music || H.clock - H.parted > 80) && S.rand() < (music ? 0.8 : 0.24);
  }
  // Whatever keeps them, it is over now
  function freeUp(S, o) { if (o.mode === 'through') turnBack(S, o, o.A); if (WOL.Household.goal(o.who)) WOL.Household.free(o.who); o.order = null; o.go = false; o.told = 0; }
  // Whoever was just sent walks a little faster
  const brisk = (S, q) => q.told > S.t + TOLD - 24 ? 1.35 : 1;
  // They have heard it
  const YES = ['¡Voy!', '¡Sí!', 'Ahí voy', '¡Claro!', '¡Dale!'], STOPS = ['¿Qué cosa?', 'Bueno, ya', '¿Qué pasó?', 'Ya, ya'];
  function hears(S, u, words) {
    const q = recordOf(S, u) || S.two, pet = PETS.includes(u), A = q === S.two ? S.couple : q.A, text = pet ? isCat(u) ? '¡Miau!' : '¡Guau!' : u === 'two' && words === YES ? '¡Vamos!' : words[S.rand() * words.length | 0];
    S.says = (S.says || []).filter(s => s.unit !== u); S.says.push({ unit: u, text, left: 1.3 }); q.nod = S.t + NOD; if (pet) { A.perk = 1; return; }
    if (q.mode === 'stay' && !A.busy && !WOL.Moments.cast(q)) A.look('out');
  }
  const TOLD = 150;                                  // seconds until they think of each other again

  // to: { place, act } from targets(), { unit }, { x, z } on the floor. quiet: without an answer
  function send(S, u, to, quiet) {
    // It takes two: whoever of them is asked, the other one comes along
    if (to.act === 'chess' && (u === 'he' || u === 'she') && !S.two.gone) u = 'two';
    const q = recordOf(S, u), solo = u === 'he' || u === 'she', pet = PETS.includes(u), H = WOL.Household;
    // The other one lets go of their hand first
    if (!q && solo && !S.two.gone) { if (to.unit && !PETS.includes(to.unit)) return ''; const o = S.two; H.free('two'); o.order = null; o.go = false; o.askSolo = [u, to]; if (!quiet) hears(S, u, YES); return 'ok'; }
    if (!q) return ''; let p = null; const me = u === 'two' ? 'two' : q, wide = u === 'two' ? 16 : 0;
    const floor = (x, z, look) => { const f = reachNear(S, me, x, z, wide) || reachNear(S, me, x, z, 0) || [q.A ? q.A.X : S.couple.X, q.A ? q.A.Z : S.couple.Z]; return pet ? { key: 'come', x: f[0], z: f[1], h: 0, pose: 'sitting', base: f[1], order: null, long: 26, look } : spotAt(f[0], f[1], to.facing); };
    if (to.unit) {
      if (!pet && !PETS.includes(to.unit)) { if (S.solo.length !== 2) return ''; for (const o of S.solo) freeUp(S, o); S.meet = 0; if (!quiet) hears(S, u, YES); return 'ok'; }
      const v = recordOf(S, to.unit); if (!v) return ''; const b = besideOf(S, q, to.unit), A = v === S.two ? S.couple : v.A;
      if (b) { const look = b.s > 0 ? 'left' : 'right'; p = pet ? { key: 'watch', x: b.x, z: b.z, h: 0, pose: 'sitting', base: b.z, order: null, look, long: 30 } : { name: 'beside', kind: 'pet', key: 'pet', pet: to.unit, x: b.x, z: b.z, facing: look, act: 'pet' }; }
      // No room beside them: then as close as it gets
      else p = floor(A.X, A.Z + 20);
      if (v.kind && v.mode === 'stay') v.left = Math.max(v.left, 16);
    } else if (to.place) {
      p = Object.assign({}, to.place, to.act && to.act !== 'pet' ? { act: to.act, play: !to.dish && !to.own && (to.act === 'chess' || to.act === 'cook' || to.act === 'paint' || to.act === 'study' || to.act === 'water' && !!to.play), dish: to.dish } : {}, pet ? { long: 45 } : {});
      // Is there a way to it? Things stand in front of it: as close as they get
      if (!pet && !p.door) { const f = p.front || [p.x, p.z], r = reachNear(S, me, f[0], f[1], 0); if (r && r[2] > 62) p = floor(f[0], f[1]); }
    } else p = floor(to.x, to.z, to.look);
    H.free(u); if (!quiet) hears(S, u, YES); q.go = false; q.told = S.t + TOLD; if (q.who && S.meet <= 0) S.meet = 1e9;
    if (pet) return petGo(S, q, p); q.order = p; return 'ok';
  }
  // An animal lets go of what it is at and sets off
  // Whoever is told something is out of the game
  function quits(S, o) { const g = S.play; if (g && (g.a === o || g.b === o)) g.end = true; }
  function petGo(S, o, to) {
    quits(S, o);
    o.eager = !isCat(o.kind) || S.rand() < 0.3 || Math.hypot(to.x - o.A.X, to.z - o.A.Z) > 150; o.order = null; o.box = 0; o.held = 0; o.round = false;
    if (o.mode === 'stay' || o.mode === 'wait') wakePet(S, o, to); else if (o.mode === 'rise' || o.mode === 'down') o.to = to; else if (o.mode === 'walk') { o.to = to; walk(S, o); }
    else { if (o.mode === 'through') turnBack(S, o, o.A); if (!to.door) o.order = to; }
    return 'ok';
  }
  // Off to another room
  function sendAway(S, u, room, quiet) {
    const H = WOL.Household, solo = u === 'he' || u === 'she'; if (u === 'two' && H.alone(room)) return 'alone';
    if (solo && !S.two.gone) { const o = S.two; H.free('two'); o.order = null; o.go = false; o.askSolo = [u, { room }]; if (!quiet) hears(S, u, YES); return 'ok'; }
    if (!H.send(u, room, 0)) return 'alone';
    for (const k of u === 'two' && S.two.gone ? ['he', 'she'] : [u]) {
      const q = recordOf(S, k); if (!q) continue; q.told = S.t + TOLD; if (!quiet) hears(S, k, YES); if (q.who && S.meet <= 0) S.meet = 1e9;
      if (q.kind) { const to = wayOut(S, k); if (q.mode === 'through' && to && to.door === q.to.door) continue; if (to) petGo(S, q, to); } else { q.order = null; q.go = true; }
    }
    return 'ok';
  }
  // Are they at something one could stop?
  function occupied(S, u) {
    const q = recordOf(S, (u === 'he' || u === 'she') && !S.two.gone ? 'two' : u); if (!q) return false; if (q.kind) return q.mode !== 'stay' || q.h > 6 || !!q.spot && q.spot.key !== 'come';
    return q.mode !== 'stay' || q.act !== 'stand' || asked(q);
  }
  /* "Deja eso": they stop, and stand there at their ease for a while. One of a pair lets go of
     the other; both of them stay together */
  function halt(S, u, quiet) {
    const q = recordOf(S, u), H = WOL.Household; if (!q) { if (!S.two.gone && (u === 'he' || u === 'she')) { const o = S.two; H.free('two'); o.order = null; o.go = false; o.askSolo = [u, { halt: true }]; if (!quiet) hears(S, u, STOPS); return 'ok'; } return ''; }
    const pet = !!q.kind, A = pet || q.who ? q.A : S.couple, me = u === 'two' ? 'two' : q; H.free(u); q.go = false; q.told = S.t + TOLD; if (!quiet) hears(S, u, STOPS); if (!pet && S.meet <= 0) S.meet = 1e9;
    const p = !pet && q.place && q.mode !== 'walk' && !q.place.door ? q.place.front || [q.place.x, q.place.z] : [A.X, A.Z], f = reachNear(S, me, clamp(p[0], -HALF + 60, HALF - 60), Math.max(66, p[1]), 0) || p;
    if (pet) { quits(S, q);
      if (q.mode === 'walk' || q.mode === 'stay' && q.h < 6 && q.spot && !q.spot.swim) { q.order = null; q.mode = 'stay'; q.clock = 0; q.spot = q.to = { key: 'come', x: A.X, z: A.Z, h: 0, pose: 'sitting', base: A.Z, order: null, long: 24 }; q.left = 18 + S.rand() * 10; q.eager = false; q.held = 0; q.round = false; A.pose('sitting', { seconds: 0.5 }); return 'ok'; }
      return petGo(S, q, { key: 'come', x: f[0], z: f[1], h: 0, pose: 'sitting', base: f[1], order: null, long: 24 });
    }
    if (q.mode === 'walk') { if (q.to && q.to.name === 'meet') dropMeeting(S, q); q.order = q.askSolo = null; q.mode = 'turn'; q.clock = 0; q.place = spotAt(A.X, A.Z); q.to = null; A.pose('standing', { seconds: 0.4 }); A.face('front', 0.5); return 'ok'; }
    q.order = spotAt(f[0], f[1]); return 'ok';
  }

  /* Nobody is ever stuck. Whoever is longer in the middle of something than that takes, or walks
     and does not get on, stands there for a moment and starts anew. And whoever is in this room
     for the household is really here */
  const LONG = { unwind: 13, rise: 5, walk: 5, turn: 3, sit: 5, through: 7, enter: 7, await: 26, down: 4, up: 4 };
  function tend(S, dt) {
    const H = WOL.Household; if (S.show || S.hush || S.still || S.tiny) return;
    for (const q of (S.two.gone ? [] : [S.two]).concat(S.solo, S.pets)) {
      const A = q === S.two ? S.couple : q.A; if (q.order && q.kind && q.to === q.order) q.order = null;
      if (q.now !== q.mode || Math.hypot(A.X - q.atX, A.Z - q.atZ) > 3 && q.mode === 'walk') { q.now = q.mode; q.atX = A.X; q.atZ = A.Z; q.same = 0; continue; } q.same += dt;
      if (q.mode === 'stay') { if (q.kind && q.order) { const to = q.order; q.order = null; wakePet(S, q, to); } if (q.left > 0 || q.kind) q.over = 0; else if ((q.over = (q.over || 0) + dt) > 14 && !(S.tune && S.tune.on)) { q.over = 0; q.quiet = 0; q.left = 0; A.pose('standing', { seconds: 0.5 }); } continue; }
      if (!(q.same > (LONG[q.mode] || 1e9) + (q.kind ? 6 : 0))) continue; q.same = 0; S.freed = (S.freed || []).concat([[q.who || q.kind || 'two', q.mode, q.act || ''].join(' ')]).slice(-20);
      // Behind the wall there is no floor
      seenAgain(A); if (q.m && !q.m.over) WOL.Moments.end(S, q); q.m = null; A.tilt = 0; A.fly = null; const f = reachNear(S, q === S.two ? 'two' : q, clamp(A.X, -HALF + 50, HALF - 50), clamp(A.Z, 66, DEEP - 12), 0) || [clamp(A.X, -HALF + 50, HALF - 50), clamp(A.Z, 66, DEEP - 12)];
      if (q.kind) { q.spot = { key: 'walk', x: f[0], z: f[1], h: 0, pose: 'sitting', base: f[1], order: null, brief: true }; q.air = null; put(S, q, f[0], f[1], 0); A.pose('sitting', { seconds: 0.4 }); } else { if (q.to && q.to.name === 'meet') dropMeeting(S, q); q.place = spotAt(f[0], f[1]); q.act = 'stand'; q.part = ''; q.want = {}; stand(S, A, f[0], f[1]); A.pose('standing', { seconds: 0.4 }); }
      q.mode = 'stay'; q.clock = 0; q.to = null; q.left = 1;
    }
    if ((S.count = (S.count || 0) - dt) > 0) return; S.count = 1;
    // The household says they went different ways, or found each other: so be it
    if (!S.two.gone && H.apart) partTwo(S, 'he'); else if (S.solo.length && !H.apart) H.split();
    for (const u of H.units) { const at = H.where(u) === FACE && !H.out(u), q = recordOf(S, u); if (q && !at) H.here(u, FACE); else if (at && !q && (S.missing = (S.missing || 0) + 1) > 2) { S.missing = 0; const d = DOORS[0] || FRONT; if (d) comeIn(S, u, d.to); } else if (at && q) S.missing = 0; }
  }
  /* "¡Ven aquí!" Whoever is in the room calls. Nobody there: the bell for people, a
     whistle for animals. From the other house: the telephone (js/engine/household.js) */
  // Where a call goes to. For both of them: to the one who is farther away
  const whence = u => { const H = WOL.Household; if (u === 'two' && H.apart) return H.where(H.far(H.where('she'), FACE) || H.where('he') === FACE ? 'she' : 'he'); return H.where(u) || H.where('two'); };
  const NAMES = { he: '¡Amor, ven!', she: '¡Amor, ven!', two: '¡Vengan!' };
  function summon(S, u) {
    const H = WOL.Household, pet = PETS.includes(u), late = (t, fn) => S.after.push([t, fn]), say = (unit, text, left, at) => (S.says = S.says || []).push({ unit, text, left: left || 2, at });
    const person = !S.two.gone ? u === 'he' ? 'she' : u === 'she' ? 'he' : u === 'two' ? null : S.rand() < 0.5 ? 'he' : 'she' : (S.solo.find(o => o.who !== u) || {}).who || null, text = pet ? '¡' + CHARACTERS[u].name + '!' : NAMES[u];
    const spot = () => { const A = person && callerOf(S, person); return A ? { x: A.X + (A.X > 0 ? -78 : 78), z: A.Z + 24, look: A.X > 0 ? 'right' : 'left' } : { x: 0, z: DEEP * 0.72 }; };
    const inside = here(S, u);
    // The call
    const voice = () => {
      if (person) { const q = S.two.gone ? recordOf(S, person) : S.two, A = S.two.gone ? q.A : S.couple; say(person, text, 2.2); S.sound('hey', { x: across(S, A.X, A.Z), she: person === 'she' }); if (q.mode === 'stay' && !WOL.Moments.calm(q) && !A.busy && !A.sits) A.pose('calling', { then: [1, 'standing'] }); }
      else { say('bell', pet ? '¡Fiu, fiu!' : '¡Tilín, tilín!', 2); S.sound(pet ? 'whistle' : 'bell', { x: 0.5 }); }
    };
    const answer = (where, busy) => {
      if (pet) { say(where, isCat(u) ? '¡Miau!' : u === 'pup' ? '¡Guau, guau!' : '¡Guau!', 1.8); S.sound(isCat(u) ? 'meow' : 'bark', { x: where === u ? across(S, recordOf(S, u) ? recordOf(S, u).A.X : 0, 100) : 0.5, power: 0.6 }); }
      else { say(where, busy ? '¡Ya salgo!' : u === 'two' ? '¡Vamos!' : '¡Voy!', busy ? 3 : 1.8); S.sound('hey', { x: 0.5, she: u === 'she', soft: true }); }
    };
    if (!H.climbs(u, FACE)) { voice(); late(1.2, () => answer(DOORS[0] ? 'door:' + DOORS[0].key : 'bell')); H.send(u, H.ground(FACE), 0); return 'below'; }
    if (!inside && !H.out(u) && H.far(whence(u), FACE)) return phone(S, u, person);
    voice();
    if (inside) { late(0.9, () => answer(u, WOL.Moments.firm(recordOf(S, u) || S.two))); late(1.1, () => send(S, u, spot(), true)); return 'here'; }
    // Both, and each is somewhere in this room, or one of them is
    if (u === 'two' && S.solo.length) { S.bring = true; if (S.solo.length === 2) { S.bring = false; late(0.9, () => answer('he')); S.meet = 0; for (const o of S.solo) freeUp(S, o); return 'here'; } }
    const from = whence(u), door = doorTo(H.first(from, FACE)) || DOORS[0], busy = H.engaged(u);
    if (H.out(u)) { H.hurry(u); H.send(u, FACE, 0); (S.coming = S.coming || {})[u] = true; return 'road'; }
    H.send(u, FACE, busy ? 3 : 2.4); if (u === 'two') S.bring = true; S.coming = S.coming || {}; S.coming[u] = true; if (u === 'two') S.coming.he = S.coming.she = true;
    late(1.1, () => answer(door ? 'door:' + door.key : 'bell', busy)); return busy ? 'busy' : 'comes';
  }

  /* The other house is too far to shout. Whoever is here takes the phone out; is
     there nobody, she calls herself. Five seconds: it dials, it rings, they answer.
     About ten more, and they come in. What the little screen shows: js/ui/family.js */
  const CALL = 5, TRIP = 10, HELLO = { he: ['¿Sí, amor?', '¡Voy para allá!'], she: ['¿Sí, amor?', '¡Voy para allá!'], two: ['¿Bueno, bueno?', '¡Vamos para allá!'], cat: ['¿Miau?', '¡Miau, miau!'], luna: ['¿Mrrr?', '¡Miau!'], pup: ['¡Guau!', '¡Guau, guau, guau!'], dog: ['¿Guau?', '¡Guau, guau!'], saga: ['¿Guau?', '¡Guau!'] };
  function phone(S, u, person) {
    if (S.call) return S.call.u === u ? 'phone' : 'line'; const H = WOL.Household, call = S.call = { u, by: person, t: 0, long: CALL, trip: TRIP, from: whence(u), hello: HELLO[u], state: 'ring' }, pet = PETS.includes(u);
    const at = () => { const A = person && callerOf(S, person); return A ? across(S, A.X, A.Z) : 0.5; }, late = (t, fn) => S.after.push([t, () => { if (S.call === call) fn(); }]);
    const q = person && (S.two.gone ? recordOf(S, person) : S.two), A = person && callerOf(S, person);
    // On the way somewhere, they stop for it
    if (q && q.mode === 'walk' && !A.busy) { q.mode = 'stay'; q.to = null; q.place = { name: 'stand', kind: 'floor', key: 'come', x: A.X, z: A.Z, facing: 'front', act: 'stand', quiet: true }; q.act = 'stand'; q.clock = 0; q.left = CALL + 1; }
    if (q && q.mode === 'stay' && !WOL.Moments.calm(q) && !WOL.Moments.cast(q) && !A.busy) { q.left = Math.max(q.left, CALL + 1); const sits = A.sits; q.book = q.mug = 0; q.want = {}; if (!sits) A.face('front', 0.4); call.sat = sits && A.name; A.pose((S.two.gone ? 'phoning' : 'phoning-' + person) + (sits ? '-sit' : '')); call.held = A; }
    S.sound('dial', { x: at() }); late(0.9, () => S.sound('ringing', { x: at() })); late(2.1, () => S.sound('ringing', { x: at() }));
    late(3.2, () => { call.state = 'talk'; S.sound(pet ? isCat(u) ? 'meow' : 'bark' : 'hey', { x: at(), she: u === 'she', soft: true, power: 0.4 }); });
    late(CALL, () => { call.state = 'way'; S.sound('switch', { x: at() }); hangUp(call); S.coming = S.coming || {}; S.coming[u] = true; if (u === 'two') S.coming.he = S.coming.she = true; H.travel(u, FACE, TRIP); if (u === 'two') S.bring = true; });
    return 'phone';
  }
  const callerOf = (S, who) => S.two.gone ? (recordOf(S, who) || {}).A : S.couple;
  function hangUp(c) { const A = c.held; c.held = null; if (A && /^phoning/.test(A.name)) A.pose(c.sat || 'standing', { seconds: 0.5 }); }
  function updateCall(S, dt) { const c = S.call; if (!c) return; c.t += dt; if (c.held && c.t < CALL && !/^phoning/.test(c.held.name)) c.held = null; if (c.t > CALL + 0.5 && here(S, c.u) || c.t > CALL + TRIP + 6) S.call = null; }
  const PHONE = (c, w, h) => { c.fillStyle = '#2a1c30'; c.beginPath(); c.roundRect(w * 0.14, 0, w * 0.72, h, w * 0.2); c.fill(); c.fillStyle = '#ff9db4'; c.fillRect(w * 0.26, h * 0.14, w * 0.48, h * 0.66); };
  function drawPhone(fb, S, A) {
    const c = S.call; if (!c || c.held !== A || A.facing === 'away') return; const she = c.by === 'she', p = A.anchor(she ? 'her-hand' : 'his-hand'), s = S.P.s(A.Z), b = prop(S, 'phone', PHONE, 10, 19, s); blitLit(fb, b, p.x - b.cols / 2, p.y - b.rows * 0.6, [1.05, 1.05, 1.05], 1);
  }

  /* ---------- "Buenas noches" ----------
     js/ui/good-night.js says when. 'map': everybody is on the way to bed, and only the map
     shows them; o.hour: it was that late, and it gets dark in a few seconds. 'settle': this room is the bedroom now; o.from: { two: 'nieve/altillo', ... }
     come in through that door and go to bed (the place of the bed, with the act 'sleep');
     everybody else is there already. 'abed': are they? 'tuck': at once, without the way.
     'sill': the cat jumps up and looks out. 'lamp': one more goes out, false when there is
     none left. 'morning': everything as it was */
  const bedFor = (S, u) => { const list = u === 'two' ? placesOfTwo(S, 'two') : placesOfSolo(S, { who: u }), bed = list.find(p => p.kind === 'bed'), sofa = !bed && list.find(p => p.kind === 'sofa' && p.front); return bed ? Object.assign({}, bed, { act: 'sleep' }) : sofa ? Object.assign({}, sofa, u === 'two' ? { act: 'cuddle' } : {}) : null; };
  function night(S, what, o) {
    const K = WOL.Moments.kit(), H = WOL.Household, cat = S.pets.find(o => o.kind === 'cat'), people = () => (S.two.gone ? [] : [S.two]).concat(S.solo);
    const fresh = () => { if (S.call) hangUp(S.call); S.away = null; S.says = []; S.after = []; S.sel = S.asked = null; S.coming = {}; S.call = null; S.solo = []; setupTwo(S); setupPets(S); };
    if (what === 'map') { const h = S.hour(), from = o && o.hour; S.dusk = from === undefined ? null : { h: from, to: h, v: Math.abs(h - from) / 4.5 }; S.bedtime = true; S.sel = null; if (S.call) hangUp(S.call); S.call = null; S.after = []; S.says = []; return true; }
    if (what === 'settle') {
      S.bedtime = false; S.dusk = null; fresh(); S.hush = true; hours(S); S.relit = -1; const from = o && o.from || {};
      for (const u of ['two', 'he', 'she']) {
        const q = recordOf(S, u), to = q && bedFor(S, u); if (!to) continue; q.m = null; q.want = {};
        if (from[u] && doorTo(from[u])) { if (u === 'two') q.gone = true; else S.solo = S.solo.filter(n => n !== q); comeIn(S, u, from[u]); recordOf(S, u).order = to; } else { q.place = { name: 'stand', x: to.front[0], z: to.front[1], facing: 'front', act: 'stand' }; q.order = to; const A = q.who ? q.A : S.couple; A.pose('standing', { seconds: 0 }); stand(S, A, to.front[0], to.front[1]); if (q.who) soloAct(S, q, true); else settleDown(S, true); q.left = q.quiet = 0; }
      }
      const pets = S.pets.slice(), cat = pets.find(o => o.kind === 'cat'), T = S.things.find(T => T.layer === 'floor' && T.it.does === 'bed'); if (cat && !WINDOW.none) { K.seat(S, cat, { key: 'watch', x: clamp(WINDOW.x + 20, -HALF + 40, HALF - 40), z: 92, h: 0, pose: 'sitting', base: 92, order: null, look: 'away', long: 99 }); cat.next = 1e9; }
      if (T) S.after.push([1.2, () => { if (S.hush) K.gather(S, ['dog', 'saga'], [[T.x + 40, DEEP * 0.66, 'left'], [T.x - 116, DEEP * 0.72, 'right'], [T.x + 130, DEEP * 0.7, 'left'], [T.x - 30, DEEP * 0.84, 'right']], { pose: 'sleeping', long: 99 }); }]);
      return true;
    }
    if (what === 'abed') return people().every(q => q.mode === 'stay' && !q.order && q.clock > (q.act === 'sleep' ? 4.6 : 2));
    if (what === 'tuck') { for (const q of people()) { const to = [q.order, q.to, q.mode !== 'stay' && q.place].find(p => p && p.front && !p.door); if (!to) continue; const A = q.who ? q.A : S.couple; seenAgain(A); q.order = q.to = null; q.place = to; stand(S, A, to.x, to.z); if (q.who) { A.face('front', 0); soloAct(S, q, true); } else { A.face('front', 0); settleDown(S, true); } } return true; }
    if (what === 'sill') { if (cat && !WINDOW.none && !cat.up_) { cat.up_ = true; wakePet(S, cat, { key: 'watch', x: WINDOW.x + 6, z: 12, h: WINDOW.y0 - 9, pose: 'sitting', base: 74, order: 13, look: 'away', long: 99 }); } return true; }
    if (what === 'lamp') { const l = S.things.filter(T => T.it.light && lit(S, T)); if (!l.length) return false; for (const T of l.slice(0, Math.ceil(l.length / 3))) if (T.it.use === 'music') { S.tune = null; WOL.CabinRoom.tune = null; } else S.off[T.key] = 1; S.hearth.flare = 0; furnish(S); return true; }
    if (S.bedtime) { S.bedtime = false; S.dusk = null; S.hourAt = 0; fresh(); return true; }
    if (!S.hush) return true; S.hush = false; S.off = offOf(); S.hourAt = 0; furnish(S); for (const q of people()) q.left = 2.5; S.romp = 40 + S.rand() * 60; for (const o of S.pets) { o.up_ = false; o.left = 2 + S.rand() * 14; o.next = 4 + S.rand() * 9; } return true;
  }
  /* On the map they walk through the small rooms: figures of their own in a small scene.
     p: { unit, x, z, h, pose, face, door, u } in cm; u: how far through the door to `door` */
  function march(fb, S, list, dt) {
    const acts = S.acts || (S.acts = new Map()), P = S.P;
    for (const p of list) {
      const pet = PETS.includes(p.unit), light = { rimSide: -1, rimPower: 0.5, show: 0.86 }; let A = acts.get(p.unit), first = !A;
      if (first) acts.set(p.unit, A = pet ? WOL.placePet(S, { kind: p.unit, x: 0, y: 0, scale: 175 * P.s(100), pose: p.pose, facing: 'front', context: 'default', lighting: light }) : WOL.placeCouple(S, { only: p.unit === 'two' ? undefined : p.unit, x: 0, y: 0, scale: 175 * P.s(100), pose: p.pose, facing: 'front', context: 'default', lighting: light }));
      if (A.asked !== p.pose) { A.pose(p.pose, { seconds: first ? 0 : 0.35 }); A.asked = p.pose; } if (A.turned !== p.face) { A.face(p.face, first ? 0 : 0.3); A.turned = p.face; }
      const d = p.door && doorTo(p.door); seenAgain(A); A.narrow = !!d; if (d) pass(S, A, d, p.u, 0); else stand(S, A, p.x, p.z, p.h);
      shineOn(S, A, A.X, A.Z, 60 + (p.h || 0), pet); A.update(dt); p.A = A;
    }
    for (const p of list.slice().sort((a, b) => (a.A.beyond ? -99 : a.A.Z) - (b.A.beyond ? -99 : b.A.Z))) {
      const A = p.A, pet = PETS.includes(p.unit), w = pet ? A.width || 14 : A.at.scale * (p.unit === 'two' ? 0.8 : 0.6), h = pet ? (A.height || 6) * 1.6 : A.at.scale / P.a * 1.2;
      if (!(p.h > 3) && !A.beyond) footShadow(fb, S, A.X, A.Z, pet ? 28 : p.unit === 'two' ? 40 : 24, 0.5); A.draw(fb, A.veil < 1 ? { alpha: A.veil } : undefined);
      if (A.beyond) behindWall(fb, S, A, w, h); else cover(fb, S, Math.floor(A.at.x - w), Math.floor(A.at.y - h), Math.ceil(A.at.x + w), Math.ceil(A.at.y + 2), p.order ? p.order + 0.2 : A.Z + 3);
    }
  }

  // What js/ui/cabin.js may do with the room
  function handle(S) {
    const again = now => { furnish(S, now); if (S.view === 'room') refolk(S); };
    return {
      get slim() { return S.P.slim; },
      get entries() { return S.entries; },
      // Everything from the save file again: after a purchase, an import, a change in another tab
      sync() { S.entries = wanted(); if (S.picked && !S.entries.some(e => e.key === S.picked)) S.picked = null; const dressed = dressRoom(S, GameState.covers(FACE)); again(dressed); },
      get room() { return FACE; },
      get name() { return ROOMQ.name; },
      // Who is on the way out through a door, and who was touched last: somebody one may follow
      get leaver() {
        const out = (q, t) => !!t && !!t.door && (q.mode === 'walk' || q.mode === 'through' || q.mode === 'rise'); if (!S.two.gone && out(S.two, S.two.mode === 'through' ? S.two.place : S.two.to)) return 'two';
        const o = S.solo.find(o => out(o, o.to)) || S.pets.find(o => out(o, o.to)); return o ? o.who || o.kind : null;
      },
      // js/ui/family.js: who is here, what they are at, what they could do, and off they go
      people: () => (S.two.gone ? S.solo.map(o => o.who) : ['two']).concat(S.pets.map(o => o.kind)), here: u => here(S, u), head: u => headOf(S, u), doing: u => doingOf(S, u),
      targets: u => targets(S, u), send: (u, to) => send(S, u, to), away: (u, room) => sendAway(S, u, room), halt: u => halt(S, u), busy: u => occupied(S, u), summon: u => summon(S, u), repaint: id => { if (!Weather.cover && S.things.some(T => T.it.id === id)) furnish(S); },
      get chosen() { return S.sel ? S.sel.unit : null; }, choose(u) { S.sel = u ? { unit: u, t: 0, list: [], at: 0, hover: null, aim: -1 } : null; },
      get lit() { return S.sel ? S.sel.list : []; }, get aim() { return S.sel && S.sel.list[S.sel.aim] || null; }, set aim(m) { if (S.sel) S.sel.aim = m ? S.sel.list.indexOf(m) : -1; }, get says() { return S.says || []; },
      get asked() { const q = S.asked; S.asked = null; return q || null; }, ground: (x, y) => ground(S, x, y), love: () => sweet(S),
      get touched() { const u = S.touched; S.touched = null; return u || null; },
      small: (name, cols, rows) => small(S, name, cols, rows),
      // The room gives way to the night around the house, and comes back
      get map() { return !!S.map; },
      set mapOf(h) { S.mapOf = h; },
      set map(on) { const from = S.leaf || S.film && S.film.from; if (on === !!S.map || !from) return; S.film = { from, t: 0, dx: 0, dy: 0 }; S.leaf = null; S.map = on ? {} : null; S.motes = []; S.relit = -1; S.skyNext = 0; },
      visit: (name, guest) => visit(S, name, guest),
      recital: (what, o) => WOL.Moments.recital(S, what, o || {}),
      play: (kind, key) => play(S, kind, key),
      get playing() { return S.show ? S.show.done ? 'done' : S.show.kind : ''; },
      stop() { if (S.show && S.show.o) WOL.Openings.end(S.show.o); if (S.show && S.show.door) { S.show.door.keep = false; S.show.door.reveal = 0; } S.show = null; },
      // js/ui/signs.js: what one can do something with, where it is in the picture, and a touch on it
      signs: () => S.film ? [] : S.things.filter(T => T.box && !S.lifted.has(T.key) && (T.it.use || T.it.screen)).map(T => { const p = topOf(S, T); return { key: T.key, use: T.it.screen ? 'screen' : T.it.use, id: T.it.id, x: p.x, y: p.y, w: p.w, on: !!S.tune && S.tune.on && S.tune.key === T.key }; }),
      touch(key) { const T = S.byKey.get(key); if (T && T.box && !S.still && !S.map) useThing(S, T); },
      doors: () => DOORS, night: (what, o) => night(S, what, o),
      get call() { return S.call; }, get callAt() { const c = S.call, h = c && c.by && headOf(S, c.by); return h || null; },
      doorBox: key => { if (key === 'front' && FRONT) { const P = S.P, x = P.X(FRONT.at - DOOR.half, 0), y = P.Y(DOOR.high, 0) / P.a; return { x: x - S.cam, y, w: P.X(FRONT.at + DOOR.half, 0) - x, h: P.Y(0, 0) / P.a - y }; } const T = S.things.find(T => T.key === key), q = T && T.box; return q ? { x: q.left - S.cam, y: q.top, w: q.wide, h: q.tall } : null; },
      get view() { return S.view; },
      show(view, o) { turnTo(S, view, o); },
      // Papers: which wall is there, how one would look, and which ones are up
      zone: (x, y) => zone(S, x, y),
      tryOn: (part, id) => tryOn(S, part, id),
      dress(covers, quiet) { if (dressRoom(S, covers, quiet)) again(true); },
      face: key => { const T = S.byKey.get(key); return T ? T.host && !T.host.house ? faceOf(T.host.e) : faceOf(T.e) : null; },
      seen: key => { const T = S.byKey.get(key); return !!T && !!T.show && T.show !== 'ghost'; },
      set(list) { S.entries = list; S.lifted.clear(); again(); },
      anywhere: (id, flip) => anywhere(S, id, flip),
      step: (key, dx, dy) => step(S, key, dx, dy),
      effects() { effects(S); },
      thing: key => S.byKey.get(key) || null,
      at: (x, y) => { const T = thingAt(S, x, y); return T ? T.key : null; },
      middle: key => { const T = S.byKey.get(key); return T ? middle(S, T) : null; },
      spot: (id, x, y, flip) => spot(S, id, x, y, flip),
      fits: e => { const it = itemOf(e.id); return !!it && fits(S, e, it); },
      lift(key) { S.lifted = new Set(key ? [key] : []); again(); },
      ghost(q) { if (q && S.ghost && q.id === S.ghost.id) Object.assign(S.ghost, q); else S.ghost = q; },
      pick(key) { S.picked = key; },
      still(on) { S.still = on; S.last = null; if (WOL.Party.day(FACE) || WOL.Pack.next()) furnish(S, true); if (!on) { S.picked = S.ghost = null; tryOn(S, null); if (S.view !== 'room') turnTo(S, 'room', { calm: true }); } },
      drag(cells, done) { const q = S.pan; if (S.P.cols <= S.cols) return; q.hold = 9; q.down = !done; if (done) return; q.v = q.v * 0.6 + cells / Math.max(0.008, S.dt) * 0.4; look(S, q.x + cells); },
      look(cells) { look(S, S.pan.x + cells); S.pan.hold = 9; },
      under: (x, y) => { const u = under(S, x, y); return u ? u.what : null; },
      surfaces: id => { const it = itemOf(id); return it ? it.on : []; }
    };
  }

  // The brushes of the room, for js/themes/moments.js and everything else that happens in it
  WOL.RoomKit = {
    // (somebody who is just doing what she asked for does not run after a ball)
    wakePet(S, o, to) { if (to && o.told > S.t + TOLD - 26) return; wakePet(S, o, to); },
    stand, prop, blitLit, rowLit, mote, cloud, hearts, lightAt, shineOn, footShadow, cover, free, shoo, useThing, newPet, onStage, panTo: look, settleDown, wayTo, finer, retouch, enlarge, nearer, folk(fb, S) { drawFolk(fb, S.t, S); drawMotes(fb, S); }, outside: (S, c, r) => { if (S.lens) { const j = S.lens.cell(c, r); return !S.lens.own[j] && S.lens.M.kind[j] <= LAND; } const j = r * S.P.cols + c + S.cam; return c >= 0 && r >= 0 && c < S.cols && r < S.P.rows && !S.own[j] && S.M.kind[j] <= LAND; }, topOf, across, order, remember, refresh: S => furnish(S), seat(S, o, p) { o.spot = p; o.to = null; o.mode = 'stay'; o.clock = 0; o.left = p.long || 20; put(S, o, p.x, p.z, p.h); o.A.pose(p.pose, { seconds: 0 }); if (p.look) o.A.face(p.look, 0); }, PINKS, STEAM, NOTES,
    get FIRE() { return FIRE; }, get WINDOW() { return WINDOW; }, get HALF() { return HALF; }, get DEEP() { return DEEP; }, get EAVE() { return EAVE; }, get room() { return FACE; }, get DOORS() { return DOORS; }, get FRONT() { return FRONT; }, get POOL() { return POOL; }, get SUN() { return SUN; }, get OPEN() { return OPEN; },
    glow(fb, x, y, r, c, a) {
      const A = fb.rows && WOL.RoomKit.aspect || 1.9, y0 = Math.max(0, Math.floor(y - r / A)), y1 = Math.min(fb.rows - 1, Math.ceil(y + r / A)), x0 = Math.max(0, Math.floor(x - r)), x1 = Math.min(fb.cols - 1, Math.ceil(x + r));
      for (let l = y0; l <= y1; l++) for (let k = x0; k <= x1; k++) { const d = Math.hypot(k - x, (l - y) * A) / r; if (d >= 1) continue; const v = a * (1 - d) * (1 - d), i = l * fb.cols + k; fb.br[i] += c[0] * v; fb.bg[i] += c[1] * v; fb.bb[i] += c[2] * v; fb.lr[i] += c[0] * v; fb.lg[i] += c[1] * v; fb.lb[i] += c[2] * v; if (fb.gl[i]) { fb.ir[i] += c[0] * v * 0.8; fb.ig[i] += c[1] * v * 0.8; fb.ib[i] += c[2] * v * 0.8; } }
    }
  };

  WOL.CabinRoom = { sendTo: send, roofAt, itemOf, locate, boxOf, order, lit, wanted, useRoom, get DOOR() { return DOOR; }, get HOME() { return HOME; }, get DEEP() { return DEEP; }, get HALF() { return HALF; } };

  /* ---------- Small ----------
     Another room of the house, painted once in a small picture with everything she
     put there, for the map (js/ui/house-map.js). It lives on a scene of its own that
     knows whatever the big one knows.
       q = small(S, 'nieve/cocina', cols, rows)
       q.box = { x, y, w, h }     the inside of the room in that picture, in cells
       q.live(dt) -> FrameBuffer  the same with whoever is there now, a moment later
     For "Buenas noches" (js/ui/good-night.js):
       q.walk(dt, list)           those who have not got up yet, and `list` on their way (march above)
       q.hold()                   whoever is there stays until rise(), also when the household says otherwise
       q.rise(unit)               that one gets up: [x, z], and is no longer among the others
       q.door(to) .way(a, b)      the door to a room { front, face, back, stairs }, the way over the floor
       q.bed(unit)                where that one sleeps best in here, or null
       q.wake()                   back to live() */
  function small(S, name, cols, rows) {
    const inside = fn => { const was = FACE, skin = SKIN, where = WOL.CabinRoom.where, tune = WOL.CabinRoom.tune; try { return fn(); } finally { useRoom(was); SKIN = skin; WOL.CabinRoom.where = where; WOL.CabinRoom.tune = tune; } };
    const q = Object.assign(Object.create(S), {
      cols, rows, W: cols, H: rows * S.aspect, sub: new SubBuffer(cols, rows, S.atlas), shake: [0, 0], sound() {}, note() {}, mood: {}, foot: 0, wind: { x: 0, at: () => 0, gust() {} }, painter: S.painter, dt: 0.1,
      itemSprites: new Map(), props: null, itemPlates: null, bent: null, leaf: null, alb: null, tmp: null, map: false, tiny: true, still: false, dusk: null
    });
    const base = new FrameBuffer(cols, rows, S.atlas), out = new FrameBuffer(cols, rows, S.atlas), here = () => WOL.Household.inside(name).join(); let who = here();
    inside(() => { WOL.CabinRoom.where = name; setup(q); q.arrive = 0; breathe(q); q.relit = -1; q.skyNext = -1; drawRoom(base, q.t, q); if (!FIRE.none) { for (let i = 0; i < 30; i++) burn(q, q.t + i / 24); drawFire(base, q.t, q); } });
    const P = q.P, D = HOUSES[name.split('/')[0]].rooms[name.split('/')[1]], z = D.d, x0 = Math.max(0, Math.round(P.X(-D.w / 2, z))), x1 = Math.min(cols, Math.round(P.X(D.w / 2, z))), y0 = Math.max(0, Math.round(P.Y(D.eave + (D.ridge - D.eave) * 0.4, z) / P.a)), y1 = Math.min(rows, Math.round(P.Y(0, z) / P.a));
    return {
      box: { x: x0, y: y0, w: x1 - x0, h: y1 - y0 }, base,
      get empty() { return !here(); },
      live(dt) {
        out.copyFrom(base);
        inside(() => {
          useRoom(name); q.dt = dt; q.t += dt; const now = here();
          if (now !== who) { who = now; setupTwo(q); setupPets(q); }
          if (!who) return;
          if (!q.two.gone) { if (WOL.Moments.cast(q.two)) WOL.Moments.tick(q, q.two, dt); else q.couple.update(dt); } for (const o of q.solo) if (WOL.Moments.cast(o)) WOL.Moments.tick(q, o, dt); else o.A.update(dt); q.motes.length = 0; for (const o of q.pets) o.A.update(dt);
          drawFolk(out, q.t, q);
        });
        return out;
      },
      walk(dt, list) { out.copyFrom(base); inside(() => { useRoom(name); q.dt = dt; q.t += dt; if (!q.two.gone && !WOL.Moments.cast(q.two)) q.couple.update(dt); for (const o of q.solo) if (!WOL.Moments.cast(o)) o.A.update(dt); for (const o of q.pets) o.A.update(dt); q.motes.length = 0; drawFolk(out, q.t, q); march(out, q, list, dt); }); return out; },
      hold() { inside(() => { useRoom(name); if (here() !== who) { setupTwo(q); setupPets(q); } who = null; }); },
      rise: u => inside(() => {
        useRoom(name); const o = recordOf(q, u), p = o && (o.kind ? [o.A.X, clamp(o.spot && o.spot.base || o.A.Z, 60, DEEP - 6)] : o.place.front || [o.place.x, o.place.z]);
        if (u === 'two') q.two.gone = true; else if (o && o.kind) q.pets = q.pets.filter(n => n !== o); else q.solo = q.solo.filter(n => n !== o); return p || [0, DEEP * 0.75];
      }),
      door: to => inside(() => { useRoom(name); const d = doorTo(to); return d && Object.assign({ stairs: d.stairs }, doorway(d)); }),
      way: (a, b) => inside(() => { useRoom(name); return wayTo(q, a[0], a[1], b[0], b[1], 12) || wayTo(q, a[0], a[1], b[0], b[1], 0) || [a, b]; }),
      bed: u => inside(() => {
        useRoom(name); if (!PETS.includes(u)) { const p = bedFor(q, u); return p && Object.assign({ to: p.front }, p); }
        const were = q.pets; q.pets = []; const o = newPet(q, u), kind = CHARACTERS[u].kind, list = placesForPets(q, o).map(p => { const T = q.byKey.get(p.key), own = !!T && T.it.pet && T.it.pet.who === kind && T.it.pet.pose === 'sleeping' && T.it.tags.includes(kind); return Object.assign({ to: [p.x, clamp(p.base, 60, DEEP - 6)], own }, p); }); q.pets = were;
        return list.sort((a, b) => b.own - a.own || b.like - a.like)[0] || null;
      }),
      wake() { who = null; q.acts = null; }
    };
  }
  /* The house from outside, behind the map: only the sky and the falling snow */
  function outside(S) {
    const n = S.cols * S.rows, q = Object.assign(Object.create(S), { cam: 0, frost: null, sky: new FrameBuffer(S.cols, S.rows, S.atlas), M: { kind: new Uint8Array(n), nz: new Float32Array(n) }, alb: { cov: new Float32Array(n), lov: new Float32Array(n) }, skyNext: 0 });
    q.P = { k: S.W / 268, cols: S.cols, rows: S.rows, a: S.aspect, ground: S.H * 0.8, pane: [0, 1, -999, -999] };
    return q;
  }
  const HOUSE_ = () => FACE.split('/')[0];
  function drawOutside(fb, t, S) {
    const q = S.map && S.map.n === fb.n ? S.map : (S.map = Object.assign(outside(S), { n: fb.n })); q.dt = S.dt; q.t = S.t; q.wish = S.wish; q.storm = S.storm;
    // Over each house its own sky, also when she only looks at it from the other one
    const was = SUN; SUN = HOUSES[S.mapOf || HOUSE_()].look === 'sun'; q.outer = true;
    try { if (t >= q.skyNext || q.lastSun !== SUN) { q.lastSun = SUN; q.skyNext = t + 1 / 12; paintSky(q, t); } fb.copyFrom(q.sky); if (!SUN) drawFlakes(fb, q); } finally { SUN = was; }
  }

  /* ---------- The stage ---------- */

  function setup(S) {
    useRoom(WOL.CabinRoom.where || 'nieve/sala');
    SKIN = papers(typeof GameState !== 'undefined' ? GameState.covers(FACE) : {});
    S.plans = {}; S.shells = {}; S.film = S.last = S.tmp = null; S.after = []; S.says = []; S.sel = S.asked = null; enter(S, 'room'); S.bed = SUN ? 'casa-sol' : null;
    S.now = { f1: 0.5, f2: 0.5, power: 1, candle: 1, fire: [1.6, 0.8, 0.3], moon: [0, 0, 0], air: [0, 0, 0], land: [1, 1, 1], dark: 1, wash: 1 };
    S.skyLut = new Float32Array(768); S.hourAt = 0; S.arrive = 1; S.storm = 0; S.stormTo = 0; S.stormNext = 40 + S.rand() * 90; S.wish = 0;
    S.off = offOf();
    S.lifted = new Set(); S.tune = null; S.ghost = S.picked = null;
    effects(S); setupFire(S); setupSky(S); hours(S); breathe(S);
    makeWay(S);
    S.cast = []; S.pets = []; S.solo = []; S.still = false;
    setupTwo(S); setupPets(S);
    S.cabin = handle(S);
  }

  function update(S) {
    const dt = S.dt, q = S.hearth;
    S.arrive *= Math.exp(-dt * 1.1); S.wish *= Math.exp(-dt * 0.5);
    // An evening that passes in half a minute, while they watch it (`dusk`), and then the real hour again
    if (S.dusk) { const D = S.dusk, real = S.hour(), to = D.end ? real : D.to, v = (D.end ? 0.9 : D.v) * dt; D.h += clamp(to - D.h, -v, v); S.hourAt = Math.min(S.hourAt, 0.12); if (D.end && Math.abs(D.h - real) < 0.02) S.dusk = null; }
    if ((S.hourAt -= dt) <= 0) { S.hourAt = 20; hours(S); }
    q.flare *= Math.exp(-dt * 1.5);
    if (!FIRE.none && (q.next -= dt) <= 0) { q.next = 5 + S.rand() * S.rand() * 30; q.flare = Math.max(q.flare, 0.18 + 0.2 * S.rand()); spark(S, 2 + S.rand() * 4 | 0, 0.8); S.sound('crackle', { x: clamp((S.P.X(FIRE.x, 0) - S.cam) / S.cols, 0, 1) }); }
    // Out there it blows now and then; in here one only hears it
    if ((S.stormNext -= dt) <= 0) { S.stormTo = S.stormTo ? 0 : 0.6 + 0.4 * S.rand(); S.stormNext = S.stormTo ? 9 + S.rand() * 14 : 45 + S.rand() * 130; if (S.stormTo) S.wind.gust(S.rand() < 0.5 ? -0.9 : 0.9, 9); }
    S.storm += (S.stormTo - S.storm) * damp(0.8, dt);
    breathe(S);
    if (S.job) lightOn(S, 3.5);
    updateView(S); updateTune(S);
    if (S.paste) { S.paste.u += dt / 0.7; S.relit = -1; if (S.paste.u > 1.15) S.paste = null; }
    if ((S.jotted = (S.jotted || 0) - dt) <= 0) { S.jotted = 0.5; jot(S); }
    // While she looks at a wall the others have a rest: nobody would see them
    if (S.view === 'room' && !S.bedtime) { updateShow(S); updateTwo(S); updateSolo(S); if (!S.show) WOL.Moments.tools.beds(S); updatePets(S); updateDoors(S); updateChosen(S); updateNudge(S); updateCall(S, dt); tend(S, dt); WOL.Wonders.tick(S, dt); WOL.Party.tick(S); WOL.Party.rest(S); if (WOL.Arrivals) WOL.Arrivals.tick(S); }
    // "Buenas noches": first everybody walks, wherever she was looking, then nobody gets up any more
    if (S.hush) { for (const o of S.solo) if (o.mode === 'stay' && o.act === 'sleep') o.left = 30; } else { WOL.Household.hour = S.hour(); WOL.Household.tick(dt, S.bedtime ? '' : FACE, (unit, from) => { if (S.view === 'room') comeIn(S, unit, from); else S.late = (S.late || []).concat([[unit, from]]); }); }
    if (S.late && S.view === 'room') { const l = S.late; S.late = null; for (const [u, from] of l) comeIn(S, u, from); }
  }

  function drawRoom(fb, t, S) {
    const P = S.P;
    // New pictures of whatever moves by itself
    for (const T of S.moving) {
      const q = T.jump, part = WOL.Stage[T.it.id], f = part !== undefined ? 's' + Math.round(part * 48) : T.door ? doorSig(T.door) : T.it.screen && WOL.Shows ? WOL.Shows.frame(S, T, t) : Math.floor(t * (q ? 24 : T.it.fps || 0));
      if (q) {
        q.t += S.dt; const u = q.t, e = Math.exp(-u * 3.2);
        if (u > 1.3) { T.jump = null; T.ox = T.oy = 0; T.frame = -1; } else if (q.kind === 'shake') { T.ox = Math.round(Math.sin(u * 27) * 2.4 * e); T.oy = 0; } else { T.oy = -Math.round(Math.abs(Math.sin(u * 7)) * 4.5 * e); T.ox = Math.round(Math.sin(u * 5) * 2.2 * e * q.dir); }
      }
      if (f !== T.frame) { T.frame = f; if (T.under) { stampThing(S, T, T.n, false); if (T.door) { plate(S, T, T.n); S.relit = -1; } } }
    }
    if (t >= S.relit) { S.relit = t + 1 / 18; relight(S); }
    if (t >= S.skyNext) { S.skyNext = t + 1 / 12; paintSky(S, t); }
    const B = S.lit, cam = S.cam, w = S.cols;
    for (const k of ['gl', 'ir', 'ig', 'ib', 'ia', 'br', 'bg', 'bb', 'cov', 'lr', 'lg', 'lb', 'lov', 'glow']) {
      const a = B[k], b = fb[k];
      if (w === P.cols) b.set(a); else for (let r = 0; r < P.rows; r++) b.set(a.subarray(r * P.cols + cam, r * P.cols + cam + w), r * w);
    }
    // Where the picture is open there is the sky, also behind half covered cells
    const sky = S.sky;
    for (let i = 0; i < fb.n; i++) {
      if (fb.cov[i] > 0.98 && fb.lov[i] > 0.98) continue;
      const a = fb.cov[i], b = fb.lov[i], g = fb.gl[i], j = (i / w | 0) * P.cols + i % w + cam;
      fb.copyCell(i, sky, i);
      if (a < 0.02 && b < 0.02) continue;
      fb.halves(i, B.br[j], B.bg[j], B.bb[j], a, B.lr[j], B.lg[j], B.lb[j], b);
      if (g) fb.ink(i, g, B.ir[j], B.ig[j], B.ib[j], B.ia[j], B.glow[j]);
    }
    drawFlakes(fb, S);
  }

  function drawFire(fb, t, S) {
    const q = S.pit, P = S.P, x = q.x - S.cam;
    if (x > S.cols || x + q.w < 0) return;
    if (t >= q.next) { q.next = t + 1 / 24; burn(S, t); }
    for (let r = 0; r < q.h; r++) for (let c = 0; c < q.w; c++) {
      const X = x + c, Y = q.y + r;
      if (!fb.inside(X, Y) || S.M.kind[Y * P.cols + X + S.cam] !== BOX) continue;
      const i = Y * fb.cols + X, j = r * q.w + c, F = q.fb;
      if (F.cov[j] + F.lov[j] < 0.02) continue;
      fb.halves(i, F.br[j], F.bg[j], F.bb[j], F.cov[j], F.lr[j], F.lg[j], F.lb[j], F.lov[j]);
      if (F.gl[j]) fb.ink(i, F.gl[j], F.ir[j], F.ig[j], F.ib[j], F.ia[j], F.glow[j]);
    }
  }

  const near = S => !!WOL.Arrivals && !!WOL.Arrivals.near && WOL.Arrivals.near(S);

  WOL.defineTheme('cabin', {
    fine: true,
    accent: '#ffb676',
    wind: 'snow',
    grade: { bloom: 0.9, vignette: 0.36, gain: 1.05, smooth: 0.72, grain: 0.02, glassTint: [0.075, 0.045, 0.04] },
    setup, update,
    layers: [
      { name: 'room', draw(fb, t, S) { (S.map ? drawOutside : drawRoom)(fb, t, S); } },
      { name: 'fire', draw: drawFire, when: S => !S.map && (S.view === 'room' || S.view === 'back') },
      { name: 'halo', draw(fb, t, S) { haloChosen(fb, S); }, when: S => !!S.sel && !S.map && S.view === 'room' && !S.still },
      { name: 'wonders', draw(fb, t, S) { WOL.Wonders.back(fb, S); }, when: S => !S.map && S.view === 'room' },
      { name: 'front', draw(fb, t, S) { drawFront(fb, S); }, when: S => !S.map && S.view === 'room' && !!FRONT },
      { name: 'folk', draw: drawFolk, when: S => !S.map && S.view === 'room' && !near(S) },
      { name: 'air', when: S => !S.map, draw(fb, t, S) { const flat = S.view === 'room' || S.view === 'back'; if (flat) drawSparks(fb, S); drawHalos(fb, S); if (S.view === 'room') WOL.Wonders.front(fb, S); if (S.glow && flat) drawGlow(fb, S); if (S.fogged && flat) drawMist(fb, S); if (S.show && S.view === 'room') drawShow(fb, S); if (!near(S)) drawMotes(fb, S); } },
      { name: 'lids', draw(fb, t, S) { WOL.Party.lids(fb, S); }, when: S => WOL.Party.shut > 0.004 && !S.map },
      { name: 'fitting', draw(fb, t, S) { WOL.Fitting.over(fb, S); }, when: S => !!WOL.Fitting && !!WOL.Fitting.run && !S.map && S.view === 'room' },
      { name: 'arrival', draw(fb, t, S) { WOL.Arrivals.over(fb, S); }, when: S => !!WOL.Arrivals && !!WOL.Arrivals.run && !S.map },
      { name: 'chosen', draw(fb, t, S) { drawChosen(fb, S); }, when: S => !!S.sel && !S.map && S.view === 'room' && !S.still },
      { name: 'hand', draw(fb, t, S) { if (!S.last || S.last.n !== fb.n) S.last = new FrameBuffer(fb.cols, fb.rows, S.atlas); S.last.copyFrom(fb); drawPicked(fb, S); drawGhost(fb, S); }, when: S => S.still },
      { name: 'turn', draw(fb, t, S) { drawTurn(fb, S); }, when: S => !!S.film },
      { name: 'leaf', draw(fb, t, S) { if (!S.leaf || S.leaf.n !== fb.n) S.leaf = new FrameBuffer(fb.cols, fb.rows, S.atlas); S.leaf.copyFrom(fb); }, when: S => S.view === 'room' && !S.still && !S.film }
    ],

    hot: (S, x, y) => !S.still && !S.map && (!!under(S, x, y) || !!S.sel && !!(litAt(S, x, y) || ground(S, x, y))),
    click(S, x, y) {
      // Somebody is chosen: is this where they should go? js/ui/family.js asks for `asked`
      if (S.sel && !S.map) { const m = litAt(S, x, y), w = under(S, x, y), f = !m && !w && ground(S, x, y), v = w && (w.what === 'two' ? w.who : w.what === 'pet' || w.what === 'one' ? w.o.who || w.o.kind : ''); if (m) { S.asked = { mark: m }; return; } if (f) { S.asked = { floor: f }; return; } if (v && v === S.sel.unit) { S.asked = { same: v, x }; return; } if (!w) { S.asked = { none: true }; return; } }
      const u = S.map ? null : under(S, x, y); if (!u) return;
      if (u.what === 'pet' || u.what === 'two' || u.what === 'one') S.touched = u.what === 'two' ? u.who : u.o.who || u.o.kind;
      if (u.what === 'pet') u.o.A.touch(x, y);
      else if (u.what === 'two') sweet(S);
      else if (u.what === 'one') { hearts(S, 4, u.o.A); if (u.o.mode === 'stay' && !u.o.A.busy) u.o.A.laugh(1.4); }
      else if (u.what === 'thing' && u.o.door) { if (typeof Cabin !== 'undefined') Cabin.knock(u.o.door); }
      else if (u.what === 'thing') useThing(S, u.o);
      else if (u.what === 'fire') stoke(S);
      else if (u.what === 'window') blow(S);
      else if (u.what === 'door' && typeof Cabin !== 'undefined') Cabin.leave();
    }
  });
})();
