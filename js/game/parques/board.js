/* ========================================
   PARQUÉS / BOARD
   The board on the blanket: painted on a canvas of its own, a little in perspective, with the pieces and the
   dice on it. It knows how things look and where they are, and nothing of the rules.

     const B = new ParquesBoard(canvas, { n: 4, board: 'nogal', set: 'madera', dice: 'hueso' })
     B.fit(view)          the way it is seen: ParquesView.of(width, height), see lake.js
     B.set(n, places)     places[j][k]: steps of piece k of colour j, -1 in its cage. See ParquesPlan
     B.dice = [{ v, x, z, yaw }]       where the dice lie, in squares. After a change: B.touch()
     B.spot(x, z)         a place of the board in pixels of the page     B.tick(dt)   every frame
     B.man(j, k)          a piece: { x, z, up, lean, sx, sy, busy } can be moved about freely while it is busy; without
                          that it goes to where it belongs by itself. A die may have up and turn as well.
     B.under(g) B.over(g) what somebody else paints below and above the pieces (show.js)
     ParquesBoard.BOARDS, .GROUND, .CLASP: styles.js adds the others

   Its picture: drawn flat once, wood and colours and the little cages (BOARDS), laid down in perspective, lit by the
   lantern, and written in characters like everything else (ChessSets.typed).
   ======================================== */

const ParquesBoard = (function () {
  const Z = ChessSets, { hex, clamp, mix, noise } = Z, TAU = Math.PI * 2, C = ParquesPieces.COLORS, RIM = 1.3;
  const rgb = (h, a) => { const c = hex(h).map(v => Math.round(v * 255)); return a === undefined ? 'rgb(' + c + ')' : 'rgba(' + c + ',' + a + ')'; }, blend = KitchenArt.mix;
  const heart = (g, x, y, r) => { g.beginPath(); g.moveTo(x, y + r * 0.95); g.bezierCurveTo(x - r * 1.5, y - r * 0.05, x - r * 0.95, y - r * 1.15, x, y - r * 0.35); g.bezierCurveTo(x + r * 0.95, y - r * 1.15, x + r * 1.5, y - r * 0.05, x, y + r * 0.95); g.closePath(); };
  const star = (g, x, y, r, k, n) => { g.beginPath(); n = n || 5; for (let i = 0; i < n * 2; i++) { const a = -Math.PI / 2 + i * Math.PI / n, q = i & 1 ? r * (k || 0.42) : r; g[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); };

  /* A board is wood and what is let into it. wood: [light, main, dark] of the ground, way: the squares, line: between
     them, seam: metal or bone, rim: the frame around it */
  const BOARDS = { nogal: { name: 'Nogal', ground: 'nogal', way: '#efd3a3', safe: '#c98d52', line: '#5b2c18', seam: '#f2cf8a', sky: ['#141a4c', '#2f3a86'], tint: 0.9 } };
  const GROUND = { nogal: Z.timber('', '#a2653c', '#7a4527', '#5a2f1c') };

  // The cage of a colour, standing upright so that it can be known for what it is. Its door is open
  function cage(g, q, r, c, seam) {
    const { x, z } = q, ink = rgb(blend(c.deep, '#1c0a14', 0.35)), w = r * 0.76, top = z - r * 0.8, base = z + r * 0.66; g.lineCap = 'round'; g.lineJoin = 'round';
    g.fillStyle = rgb(blend(c.hex, '#fff2dc', 0.16)); g.strokeStyle = ink; g.lineWidth = 0.2; g.beginPath(); g.moveTo(x - w, base); g.lineTo(x - w, z - r * 0.18); g.bezierCurveTo(x - w, top + 0.1, x + w, top + 0.1, x + w, z - r * 0.18); g.lineTo(x + w, base); g.closePath(); g.fill();
    for (const [col, wide, d] of [[ink, 0.23, 0.07], [rgb(seam), 0.13, 0]]) { g.strokeStyle = col; g.lineWidth = wide; for (let i = -3; i <= 3; i++) { const e = i / 3, bx = x + e * w + d; g.beginPath(); g.moveTo(bx, base + d); g.lineTo(bx, z - r * 0.18); g.quadraticCurveTo(x + e * w * 0.96 + d, z - r * 0.56, x + e * w * 0.16 + d, top + d + 0.12); g.stroke(); } for (const y of [z - r * 0.2, z + r * 0.24]) { g.beginPath(); g.moveTo(x - w + d, y + d); g.lineTo(x + w + d, y + d); g.stroke(); } }
    g.fillStyle = ink; g.beginPath(); g.roundRect(x - w - 0.26, base - 0.1, w * 2 + 0.6, 0.62, 0.24); g.fill(); g.fillStyle = rgb(seam); g.beginPath(); g.roundRect(x - w - 0.26, base - 0.14, w * 2 + 0.52, 0.46, 0.2); g.fill();
    g.strokeStyle = ink; g.lineWidth = 0.3; g.beginPath(); g.arc(x, top - 0.22, 0.32, 0, TAU); g.stroke(); g.strokeStyle = rgb(seam); g.lineWidth = 0.15; g.stroke(); heart(g, x, z - r * 0.38, r * 0.15); g.fillStyle = rgb(c.pale); g.strokeStyle = ink; g.lineWidth = 0.12; g.fill(); g.stroke();
  }
  // Everything that is let into the wood, flat and from straight above. What stays clear is the bare ground
  function flat(P, look, seats, u) {
    const W = Math.ceil((P.corner + RIM * 1.5) * 2 * u), c = document.createElement('canvas'); c.width = c.height = W; const g = c.getContext('2d', { willReadFrequently: true }), seam = look.seam, line = rgb(look.line), poly = p => { g.beginPath(); p.forEach((q, i) => g[i ? 'lineTo' : 'moveTo'](q.x, q.z)); g.closePath(); }; g.translate(W / 2, W / 2); g.scale(u, u); g.lineJoin = 'round';
    P.jail.forEach((q, j) => { const c = C[seats[j]]; g.fillStyle = 'rgba(38,12,16,.5)'; g.beginPath(); g.arc(q.x + 0.12, q.z + 0.16, q.r + 0.34, 0, TAU); g.fill(); g.fillStyle = rgb(seam); g.beginPath(); g.arc(q.x, q.z, q.r + 0.24, 0, TAU); g.fill(); g.fillStyle = rgb(c.deep); g.beginPath(); g.arc(q.x, q.z, q.r + 0.08, 0, TAU); g.fill(); g.fillStyle = rgb(c.hex); g.beginPath(); g.arc(q.x, q.z, q.r - 0.14, 0, TAU); g.fill();
      for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; g.fillStyle = rgb(i & 1 ? c.pale : seam); g.beginPath(); g.arc(q.x + Math.cos(a) * (q.r - 0.36), q.z + Math.sin(a) * (q.r - 0.36), 0.1, 0, TAU); g.fill(); } cage(g, q, q.r * 0.86, c, seam); });
    const cell = (q, fill) => { poly(q.poly); g.fillStyle = fill; g.fill(); g.strokeStyle = line; g.lineWidth = 0.13; g.stroke(); };
    P.squares.forEach((q, i) => { const j = i / 17 | 0, k = i % 17, c = C[seats[j]]; cell(q, k === 13 ? rgb(c.hex) : P.safe(i) ? rgb(look.safe) : rgb(i & 1 ? look.way : blend(look.way, '#c98f55', 0.14))); });
    P.home.forEach((l, j) => l.forEach((q, k) => cell(q, rgb(k & 1 ? blend(C[seats[j]].hex, C[seats[j]].pale, 0.22) : C[seats[j]].hex))));
    // What is written on them: a heart where nobody is caught, an arrow of beads out of the cage, and hearts that lead home
    P.squares.forEach((q, i) => { const k = i % 17, c = C[seats[i / 17 | 0]]; if (k === 3 || k === 8) { heart(g, q.x + 0.03, q.z + 0.05, 0.34); g.fillStyle = 'rgba(70,24,16,.6)'; g.fill(); heart(g, q.x, q.z, 0.3); g.fillStyle = k === 8 ? rgb(c.hex) : '#fff0d4'; g.fill(); } else if (k === 13) { star(g, q.x, q.z, 0.42, 0.46); g.fillStyle = rgb(c.deep); g.fill(); star(g, q.x, q.z - 0.02, 0.34, 0.46); g.fillStyle = '#fff6e2'; g.fill(); } });
    P.home.forEach((l, j) => l.forEach(q => { const a = P.arm[j]; for (let i = 0; i < 3; i++) { const e = 0.24 - Math.abs(i - 1) * 0.3; g.fillStyle = rgb(C[seats[j]].pale); g.beginPath(); g.arc(q.x - Math.cos(a) * e - Math.sin(a) * (i - 1) * 0.42, q.z - Math.sin(a) * e + Math.cos(a) * (i - 1) * 0.42, 0.105, 0, TAU); g.fill(); } }));
    // The sky in the middle: a wedge of every colour, and night inside
    const ring = Array.from({ length: P.n }, (_, j) => { const a = P.arm[j] - Math.PI / P.n, r = P.inner / Math.cos(Math.PI / P.n); return { x: Math.cos(a) * r, z: Math.sin(a) * r }; });
    P.arm.forEach((a, j) => { poly([{ x: 0, z: 0 }, ring[j], ring[(j + P.n - 1) % P.n]]); g.fillStyle = rgb(C[seats[j]].hex); g.fill(); g.strokeStyle = line; g.lineWidth = 0.13; g.stroke(); }); const R = P.inner * 0.8;
    g.fillStyle = 'rgba(30,8,16,.45)'; g.beginPath(); g.arc(0.06, 0.1, R + 0.24, 0, TAU); g.fill(); g.fillStyle = rgb(seam); g.beginPath(); g.arc(0, 0, R + 0.16, 0, TAU); g.fill(); const n = g.createRadialGradient(-R * 0.3, -R * 0.4, 0, 0, 0, R); n.addColorStop(0, look.sky[1]); n.addColorStop(1, look.sky[0]); g.fillStyle = n; g.beginPath(); g.arc(0, 0, R, 0, TAU); g.fill();
    for (let i = 0; i < 46; i++) { const a = Z.hash(i, 3, 1) * TAU, r = Math.sqrt(Z.hash(i, 5, 2)) * R * 0.92, s = Z.hash(i, 8, 3); if (s > 0.72) { star(g, Math.cos(a) * r, Math.sin(a) * r, 0.17 + s * 0.12, 0.3, 4); g.fillStyle = '#fff2c4'; } else { g.beginPath(); g.arc(Math.cos(a) * r, Math.sin(a) * r, 0.05 + s * 0.04, 0, TAU); g.fillStyle = s > 0.4 ? '#ffd9e6' : '#c7d2ff'; } g.fill(); }
    g.fillStyle = '#ffeebb'; g.beginPath(); g.arc(-R * 0.04, -R * 0.06, R * 0.36, 0, TAU); g.fill(); g.fillStyle = look.sky[1]; g.beginPath(); g.arc(R * 0.12, -R * 0.14, R * 0.31, 0, TAU); g.fill();
    // Bone and brass along the frame
    const O = P.outline, e = P.n; for (let j = 0; j < e; j++) { const p = O[j], q = O[(j + 1) % e], L = Math.hypot(q.x - p.x, q.z - p.z), nx = (p.x + q.x) / 2, nz = (p.z + q.z) / 2, l = Math.hypot(nx, nz), f = RIM * 0.56, m = Math.round(L / 1.5); for (let i = 1; i < m; i++) { const t = i / m, x = mix(p.x, q.x, t) + nx / l * f, z = mix(p.z, q.z, t) + nz / l * f; if (i % 4 === 2) { heart(g, x, z, 0.3); g.fillStyle = rgb(seam); g.fill(); } else { g.fillStyle = rgb(blend(seam, '#7a4527', 0.25)); g.beginPath(); g.arc(x, z, 0.11, 0, TAU); g.fill(); } } }
    return { c, W, u, d: g.getImageData(0, 0, W, W).data };
  }

  class Board {
    constructor(canvas, o) { Object.assign(this, { canvas, n: 4, board: 'nogal', set: 'madera', bones: 'hueso', dice: [], men: [], t: 0, dirty: true, v: null }, o); this.g = canvas.getContext('2d'); this.set_(this.n); }
    set_(n, places) { this.n = n; this.P = ParquesPlan(n); this.seats = ParquesPieces.seats(n); this.places = places || this.seats.map(() => [-1, -1, -1, -1]); this.base = null; this.lay(); }
    put(places, now) { this.places = places; this.lay(!now); }
    man(j, k) { return this.men.find(m => m.j === j && m.k === k); }
    touch() { this.dirty = true; return this; }
    fit(v) { this.v = v; const { canvas } = this; canvas.width = Math.round(v.w * v.dpr); canvas.height = Math.round(v.h * v.dpr); Object.assign(canvas.style, { left: v.x0 + 'px', top: 0, width: v.w + 'px', height: v.h + 'px' }); this.base = null; return this.touch(); }
    // Squares of the board <-> pixels of the canvas
    get unit() { return this.v.half / (this.P.reach + RIM); }
    at(x, z) { const v = this.v, p = v.at(x / (this.P.reach + RIM), z / (this.P.reach + RIM)); return { x: (p.x - v.x0) * v.dpr, y: p.y * v.dpr, s: p.k * this.unit * v.dpr }; }
    spot(x, z) { const p = this.at(x, z), d = this.v.dpr; return { x: p.x / d + this.v.x0, y: p.y / d, s: p.s / d }; }
    // Who stands where. Several on one square stand side by side
    lay(softly) {
      const { P } = this, here = {}, old = this.men; this.men = []; this.places.forEach((l, j) => l.forEach((s, k) => { const m = old.find(q => q.j === j && q.k === k) || { j, k, up: 0, lean: 0, sx: 1, sy: 1 }; m.s = s; m.q = null; let x, z; if (s < 0) ({ x, z } = P.jail[j].spots[k]); else if (s >= P.steps) ({ x, z } = P.sky[j][k]); else { const q = P.at(j, s), i = P.square(j, s), key = i < 0 ? 'h' + j + '/' + s : i; ({ x, z } = q); m.q = q; (here[key] = here[key] || []).push(m); } m.tx = x; m.tz = z; this.men.push(m); }));
      // Two beside each other; three and more in two rows
      for (const l of Object.values(here)) if (l.length > 1) l.forEach((m, i) => { const a = P.arm[m.q.a], n = l.length, o = n < 3 ? i - 0.5 : ((i >> 1) - ((n + 1 >> 1) - 1) / 2) * 1.24, q = n < 3 || n === 3 && i === 2 ? 0 : i & 1 ? 0.36 : -0.36; m.tx += -Math.sin(a) * o + Math.cos(a) * q; m.tz += Math.cos(a) * o + Math.sin(a) * q; });
      for (const m of this.men) if (!m.busy && (!softly || m.x === undefined)) Object.assign(m, { x: m.tx, z: m.tz, up: 0, lean: 0, sx: 1, sy: 1 }); this.touch();
    }
    // Whoever stands beside somebody new makes room
    settle(dt) { for (const m of this.men) { if (m.busy) continue; const dx = m.tx - m.x, dz = m.tz - m.z; if (!dx && !dz) continue; const k = 1 - Math.exp(-dt * 13); if (Math.abs(dx) + Math.abs(dz) < 0.02) { m.x = m.tx; m.z = m.tz; } else { m.x += dx * k; m.z += dz * k; } this.dirty = true; } }

    /* ---------- The wood, once for every size ---------- */

    make() {
      const { canvas, v, P } = this, W = canvas.width, H = canvas.height, look = BOARDS[this.board] || BOARDS.nogal, ground = GROUND[look.ground], u = Math.max(24, Math.min(46, this.unit * v.dpr * 1.25)), F = flat(P, look, this.seats, u), c = this.base = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), img = g.createImageData(W, H), D = img.data, k = P.reach + RIM, q = [0, 0, 0], seam = hex(look.seam), thick = 0.95 * this.unit * v.dpr;
      const sides = P.arm.map(a => [Math.cos(a), Math.sin(a)]), out = (x, z) => { let m = -99, w = 0; for (let i = 0; i < sides.length; i++) { const d = x * sides[i][0] + z * sides[i][1]; if (d > m) { m = d; w = i; } } return [m - P.reach, w]; }, lit = v.lamp;
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        let p = v.from((x + 0.5) / v.dpr + v.x0, (y + 0.5) / v.dpr), X = p.x * k, Y = p.z * k, [e, w] = out(X, Y), fall = 0; if (e > RIM) { // the thickness of the board, seen from in front
          const r = v.from((x + 0.5) / v.dpr + v.x0, (y + 0.5 - thick) / v.dpr); let lo = 0, hi = 1; if (out(r.x * k, r.z * k)[0] > RIM) continue; for (let i = 0; i < 7; i++) { const m = (lo + hi) / 2, t = v.from((x + 0.5) / v.dpr + v.x0, (y + 0.5 - thick * m) / v.dpr); if (out(t.x * k, t.z * k)[0] > RIM) lo = m; else hi = m; } fall = hi; p = v.from((x + 0.5) / v.dpr + v.x0, (y + 0.5 - thick * hi) / v.dpr); X = p.x * k; Y = p.z * k; [e, w] = out(X, Y); }
        const along = Math.abs(sides[w][0]) > 0.7 ? 1 : 0, edge = e > 0, down = fall * RIM * 0.75; let r, G, b, l = 1; if (edge) ground.frame(q, (X + sides[w][0] * down) / 2.6 + 40, (Y + sides[w][1] * down) / 2.6 + 40, along); else ground.square(q, X / 2.6 + 40, Y / 2.6 + 40, 0); [r, G, b] = q;
        const i0 = (Math.min(F.W - 1, Math.max(0, (Y * F.u + F.W / 2) | 0)) * F.W + Math.min(F.W - 1, Math.max(0, (X * F.u + F.W / 2) | 0))) * 4, a = F.d[i0 + 3] / 255; if (a && !fall) { // stained wood: the colour, with the grain of what is under it
          const grain = 1 + (noise(X * 1.6 + 9, Y * 9, 2) - 0.5) * 0.24 + (noise(X * 9, Y * 30, 5) - 0.5) * 0.12, z = a * look.tint; r = mix(r, F.d[i0] / 255 * grain, z); G = mix(G, F.d[i0 + 1] / 255 * grain, z); b = mix(b, F.d[i0 + 2] / 255 * (grain * 1.05 - 0.05), z); }
        if (edge && !fall) { const t = e / RIM; l = 0.84 + 0.42 * Math.sin(Math.min(1, t * 1.06) * Math.PI); l *= sides[w][1] < -0.3 ? 1.12 : sides[w][1] > 0.3 ? 0.98 : sides[w][0] < 0 ? 1.1 : 0.92; if (t < 0.09) l *= 0.5; else if (t < 0.2) { r = seam[0] * 0.9; G = seam[1] * 0.9; b = seam[2] * 0.9; l = 0.95; } let near = -99; for (let i = 0; i < sides.length; i++) if (i !== w) near = Math.max(near, X * sides[i][0] + Y * sides[i][1] - P.reach); if (e - near < 0.09) l *= 0.62; } else if (!edge) l *= 1 - 0.34 * Math.exp((e) * 2.6);
        if (fall) { l = 0.56 - 0.26 * fall; }
        // The lantern stands to the left, behind; what is far from it is a little blue
        const d = Math.hypot(p.x - lit.x, (p.z - lit.z) * 0.8), h = 0.7 + 0.5 * Math.exp(-d * d * 0.34), s = fall ? 0 : 0.075 * Math.exp(-Math.pow((X * 0.7 + Y * 0.6 + 5) / 4.2, 2)); const i = (y * W + x) * 4; D[i] = clamp(r * l * h * 1.03 + s, 0, 1) * 255; D[i + 1] = clamp(G * l * (h * 0.94 + 0.03) + s * 0.86, 0, 1) * 255; D[i + 2] = clamp(b * l * (h * 0.8 + 0.17) + s * 0.6, 0, 1) * 255; D[i + 3] = 255;
      }
      const top = document.createElement('canvas'); top.width = W; top.height = H; Z.typed(img, Z.cell(60 * v.dpr)); top.getContext('2d').putImageData(img, 0, 0);
      // Its shadow on the blanket first
      const m = P.outline.map(o => { const f = (P.reach + RIM) / P.reach; return this.at(o.x * f, o.z * f); }), un = this.unit * v.dpr; g.save(); g.shadowColor = 'rgba(12,3,14,.85)'; g.shadowBlur = un * 1.3; g.shadowOffsetX = un * 0.55; g.shadowOffsetY = un * 0.5; g.fillStyle = '#1b0a0c'; g.beginPath(); m.forEach((q, i) => g[i ? 'lineTo' : 'moveTo'](q.x, q.y + thick * 0.8)); g.closePath(); g.fill(); g.restore(); g.drawImage(top, 0, 0);
    }

    /* ---------- One picture ---------- */

    tick(dt) { if (!this.v) return false; this.t += dt; this.settle(dt); if (this.waiting && Z.work(9)) { this.waiting = false; this.dirty = true; } if (!this.dirty) return false; this.dirty = false; this.paint(); return true; }
    get size() { return this.n === 6 ? 2.1 : 2.15; }            // how large a piece is, in squares, as the workshop counts
    paint() {
      const { g, canvas } = this; if (!this.base) this.make(); g.clearRect(0, 0, canvas.width, canvas.height); g.drawImage(this.base, 0, 0); const list = this.men.map(m => ({ m, ...this.at(m.x, m.z) })).concat(this.dice.map(d => ({ d, ...this.at(d.x, d.z) }))).sort((a, b) => a.y - b.y); let ready = true;
      for (const q of list) if (!(q.m || q.d).gone) this.shadow(g, q); if (this.under) this.under(g); for (const q of list) if ((q.m || q.d).gone) continue; else if (q.d) this.die(g, q); else if (!this.stand(g, q)) ready = false; if (this.over) this.over(g); this.waiting = this.waiting || !ready;
    }
    shadow(g, q) { const s = q.s * (q.d ? 2.3 : this.size), up = (q.m || q.d).up || 0, far = 1 / (1 + up * 0.32), put = (cx, cy, rx, ry, k) => { k *= far; rx *= 1 + up * 0.05; ry *= 1 + up * 0.05; cx += up * q.s * 0.3; cy += up * q.s * 0.1; const r = g.createRadialGradient(0, 0, 0, 0, 0, 1); r.addColorStop(0, 'rgba(24,5,16,' + k + ')'); r.addColorStop(0.55, 'rgba(24,5,16,' + k * 0.7 + ')'); r.addColorStop(1, 'rgba(24,5,16,0)'); g.save(); g.translate(cx, cy); g.rotate(0.12); g.scale(rx, ry); g.fillStyle = r; g.fillRect(-1, -1, 2, 2); g.restore(); }; put(q.x + s * 0.14, q.y + s * 0.03, s * 0.5, s * 0.22, 0.5); put(q.x + s * 0.03, q.y + s * 0.01, s * 0.36, s * 0.18, 0.62); }
    // One piece where it is: lifted, leaning, squashed. x, y: its foot, in pixels of the canvas
    piece(g, set, color, x, y, scale, m, alpha) {
      const S = Math.round(this.unit * this.size * this.v.dpr), c = ParquesPieces.sprite(set, color, S); if (!c) return false; const s = scale * this.size, w = Z.WIDE * s, h = Z.TALL * s, o = m || {}; g.save(); if (alpha !== undefined) g.globalAlpha = alpha; g.imageSmoothingQuality = 'high'; g.translate(x, y - (o.up || 0) * scale); if (o.lean) { g.translate(0, -s * 0.3); g.rotate(o.lean); g.translate(0, s * 0.3); } g.scale(o.sx || 1, o.sy || 1); g.drawImage(c, -w / 2, s * 0.09 - h * Z.FOOT / Z.TALL, w, h); g.restore(); return true;
    }
    stand(g, q) { return this.piece(g, this.set, this.seats[q.m.j], q.x, q.y, q.s, q.m); }
    die(g, q) { const S = Math.round(this.unit * 1.75 * this.v.dpr), c = ParquesDice.picture(this.bones, q.d.turn || ParquesDice.lying(q.d.v, q.d.yaw), S), k = q.s / (this.unit * this.v.dpr), w = c.width * k; g.drawImage(c, q.x - w / 2, q.y - w / 2 - S * k * 0.34 - (q.d.up || 0) * q.s, w, w); }
  }
  Object.assign(Board, { BOARDS, GROUND, RIM, heart, star, rgb }); return Board;
})();
