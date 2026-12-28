/* ========================================
   REST: how they lie down, how they get up again, and what covers them.
   Written with the tools of js/themes/moments.js, see there.

     K.recline(m, p, { x, z, h, side, back, face, hands, slow }, then)
         from sitting on an edge to lying: the legs come up one after the other
         while the body turns, then the trunk leans back, then they find their
         comfortable side. x, z: where the hips end up. side -1: head to the
         left. back: how far they lean (1 = flat). face: 'front' on the side,
         towards us; nothing: on the back. hands: see HANDS in engine/couple.js
         pillow: how high above the floor their hair comes to rest
     K.rouse(m, p, then)      the way back to sitting on the edge
     K.tempo(p, k)            seconds, a little different for each of them and every time

   In bed they wear pyjamas and lie under the quilt. They change under it.
   A bed has ONE quilt (m.Q), also when they went to bed one after the other: whoever
   comes later turns it down and slips in on their own side.
   ======================================== */

(function (root) {
  'use strict';
  const WOL = root.WOL, { clamp, lerp, smooth, damp } = WOL, M = WOL.Moments, K = M.tools, TAU = Math.PI * 2;
  const two = m => m.cast.length > 1, inward = p => p.side < 0 ? 'right' : 'left';

  // He takes his time, she is quicker and lighter. Nobody does anything twice in the same way
  K.tempo = (p, k) => (k === undefined ? 1 : k) * (p.who === 'he' ? 1.08 : 0.94) * (0.86 + Math.random() * 0.3);

  K.recline = function (m, p, o, then) {
    const A = p.A, fast = m.fast, k = o.slow || 1; p.flat = true; p.side = o.side; p.lieTo = 0; A.along = -o.side; A.legUp = o.legs || 0; A.pillow = o.pillow === undefined ? null : (o.pillow - (o.h || 0)) / 175; p.edge = p.edge || { x: p.X, z: p.Z, h: p.h || 0 }; p.back = o.back === undefined ? 0.9 : o.back;
    if (fast) { p.seat = o.seat === undefined ? p.seat : o.seat; A.seat = (p.seat || 0) * A.at.scale / 175; A.laid = 1; p.X = o.x; p.Z = o.z; p.h = o.h || 0; p.lieAt = o.side * p.back; A.pose('lying', { seconds: 0, hands: o.hands, head: o.head }); A.facing = ''; A.face(o.face || inward(p), 0); A.pose('lying', { seconds: 0, hands: o.hands, head: o.head }); if (then) then(p); return; }
    A.pose('sitting', { sit: true, look: 'down', hands: ['edge', 'edge'] }); A.facing = ''; A.face(inward(p), K.tempo(p, 1.15 * k));
    K.slide(m, p, { x: o.x, z: o.z, h: o.h || 0, laid: 1 }, K.tempo(p, 1.3 * k), () => {
      A.pose('lying', { seconds: K.tempo(p, 1.1 * k), hands: ['edge', 'belly'] });
      K.slide(m, p, { lie: o.side * p.back }, K.tempo(p, 1.15 * k), () => { const s = K.tempo(p, 1 * k); A.pose('lying', { seconds: s, hands: o.hands, head: o.head }); if (o.face && o.face !== A.facing) A.face(o.face, s); if (then) then(p); });
    });
  };
  // Up again. quick: somebody called
  K.rouse = function (m, p, then, quick) {
    const A = p.A, k = quick ? 0.7 : 1, e = p.edge || { x: p.X, z: p.Z + 14, h: 0 }; p.way = p.slide = null;
    A.pose('lying', { seconds: K.tempo(p, 0.7 * k), hands: ['edge', 'edge'] }); if (A.facing !== inward(p)) A.face(inward(p), K.tempo(p, 0.7 * k));
    K.slide(m, p, { lie: 0 }, K.tempo(p, 1.05 * k), () => {
      A.pose('sitting', { sit: true, hands: ['edge', 'edge'] }); A.face('front', K.tempo(p, 0.95 * k));
      K.slide(m, p, { x: e.x, z: e.z, h: e.h, laid: 0 }, K.tempo(p, 1.05 * k), () => { p.flat = false; p.edge = null; A.laid = 0; if (then) then(p); });
    });
  };
  // The first minute after sleep: a stretch, sleepy eyes, or simply up
  const wakes = [['stretch', 'stretch', 'up'], ['eyes', 'eyes', 'down'], ['stretch', 'mouth', 'up'], ['knees', 'knees', 'down']];
  K.wakeUp = function (m, p, then) { const w = wakes[Math.random() * 4 | 0]; p.A.pose('sitting', { sit: true, seconds: 0.55, look: w[2], hands: [w[0], w[1]] }); K.slide(m, p, {}, K.tempo(p, 1.25), then); };

  /* A drawing that changes while they use it: W x H cm, painted again when `sig` is another one */
  K.live = function (S, m, name, W, H, s, sig, draw) {
    const L = m.live || (m.live = {}), q = L[name] || (L[name] = {}), cols = Math.ceil(W * s) + 2, rows = Math.ceil(H * s / S.aspect) + 1; if (q.cols !== cols) { q.painter = S.painter(cols, rows); q.cols = cols; q.sig = null; }
    if (q.sig !== sig) { q.sig = sig; q.fb = q.painter.paint(c => { c.translate(1, rows * S.aspect - H * s); c.scale(s, s); c.lineCap = c.lineJoin = 'round'; draw(c, W, H); }, { fill: 0.92, ink: 1.16 }); }
    return q.fb;
  };

  /* ---------- Seats that belong to a table ----------
     The stool of the dressing table, the chair of the desk, the bench of the
     piano. Pushed in they are part of the drawing of the table. Whoever wants to
     sit pulls them out, sits down between the two halves of the drawing (what is
     behind them, what is before them) and pushes them back in the end. */

  const box = (c, x, y, w, h, r, a, b) => { const g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, a); g.addColorStop(1, b); c.fillStyle = g; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
  const post = (c, l, col, x0, y0, x1, y1) => { c.strokeStyle = col; c.lineWidth = l; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); };
  const oval = (c, x, y, a, b, col) => { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, a, b, 0, 0, 7); c.fill(); };
  const cushion = (w, h, seat, leg, dark, up, side, low) => ({ w, h, back(c) { for (const x of [9, w - 9]) post(c, 4.4, dark, x, h - seat + 4, x + (x < w / 2 ? 2 : -2), h - 15); oval(c, w / 2, h - seat - 2, w / 2 - 1, 8, up); }, front(c) { for (const x of [6, w - 6]) post(c, 5, leg, x, h - seat + 8, x + (x < w / 2 ? -2 : 2), h - 1); box(c, 1, h - seat + 1, w - 2, 11, 5, side, low); c.fillStyle = 'rgba(255,240,230,.4)'; c.fillRect(5, h - seat + 2, w - 10, 2); } });
  const SEATS = {
    stool: cushion(48, 60, 45, '#b98a93', '#8a626c', '#f3a3b4', '#e8879a', '#a84a62'), bench: cushion(74, 60, 46, '#6a3324', '#43201a', '#d2708c', '#b8506e', '#6f2742'), benchTwo: cushion(108, 60, 46, '#6a3324', '#43201a', '#d2708c', '#b8506e', '#6f2742'),
    chair: { w: 50, h: 84, back(c) { for (const x of [10, 40]) post(c, 4.4, '#5e3420', x, 42, x, 69); oval(c, 25, 36, 23, 8, '#6fa07a'); }, front(c) { for (const x of [5, 45]) { post(c, 5, '#7d4a2c', x, 40, x + (x < 25 ? -1 : 1), 83); post(c, 5, '#94593a', x, 40, x + (x < 25 ? 2 : -2), 12); } box(c, 2, 38, 46, 9, 4, '#5f8f6a', '#33553f'); box(c, 4, 10, 42, 9, 4, '#a9683f', '#6d3f26'); box(c, 6, 24, 38, 6, 3, '#94593a', '#5e3420'); } }
  };
  // kind; x, z: where it stands pushed in; out: where somebody sits on it
  K.seatOf = (S, m, T, kind, x, z, out) => { m.chair = { kind, x, z, home: z, out, to: z }; (S.bare || (S.bare = {}))[T.key] = 1; M.kit().refresh(S); return m.chair; };
  K.seatMoves = function (S, m, dt) { const h = m.chair; if (!h) return; h.z += (h.to - h.z) * damp(5.5, dt); const p = h.by; if (p) { const d = SEATS[h.kind], q = M.kit().at(S, h.x + h.side * (d.w / 2 - 4), h.kind === 'chair' ? 72 : 44, h.z); p.A.grab(0, q, 0.05); p.A.grab(1, { x: q.x - h.side * 3, y: q.y }, 0.12); } };
  K.seatLayers = function (S, m) { const h = m.chair, d = SEATS[h.kind], KK = M.kit(); return ['back', 'front'].map((n, i) => ({ z: h.z + (i ? 5 : -9), draw: fb => { const q = KK.at(S, h.x, d.h / 2, h.z); KK.put(fb, S, h.kind + n, d[n], d.w, d.h, q.x, q.y, q.s, KK.light(S, h.x, 40, h.z + 8, 0.5)); } })); };
  // side: 1 = comes from the right. o: x (where on it), seat, pose, look
  K.takeSeat = function (S, m, p, side, o, then) {
    const h = m.chair, x = o.x === undefined ? h.x : o.x, far = SEATS[h.kind].w / 2 + 22, sit = () => K.go(m, p, h.x + side * (far - 4), h.out - 3, () => { K.sit(m, p, { x, z: h.out, seat: o.seat || 45, facing: 'away', pose: o.pose, look: o.look }, () => { p.rise = [h.x + side * (far - 2), h.out - 2]; if (then) then(p); }); });
    p.side_ = side; if (m.fast) { h.z = h.to = h.out; p.X = x; p.Z = h.out; K.sit(m, p, { x, z: h.out, seat: o.seat || 45, facing: 'away', pose: o.pose, look: o.look }, then); p.rise = [h.x + side * (far - 2), h.out - 2]; return; }
    if (h.to === h.out) { sit(); return; }
    K.go(m, p, h.x + side * far, h.home + 16, () => {
      K.face(m, p, side > 0 ? 'left' : 'right'); p.A.pose('standing', { seconds: 0.45, look: 'down', fwd: h.kind === 'chair' ? 0.16 : 0.5, hands: ['grab', 'grab'] }); h.by = p; h.side = side;
      K.slide(m, p, {}, 0.45, () => { h.to = h.out; S.sound('creak', { x: M.kit().across(S, h.x, h.z), power: 0.35 }); K.slide(m, p, { z: h.out + 14 }, K.tempo(p, 0.7), () => { h.by = null; p.A.grab(0, null); p.A.grab(1, null); sit(); }); });
    });
  };
  // Up, beside it, and it goes back under the table
  K.leaveSeat = function (S, m, p, walk) {
    const h = m.chair; h.by = null; p.A.grab(0, null); p.A.grab(1, null); p.way = null; if (!p.A.sits) { p.slide = null; h.to = h.home; walk(); return; }
    K.getUp(m, p, () => { if (m.cast.some(q => q !== p && q.A.sits)) { walk(); return; } K.face(m, p, p.side_ > 0 ? 'left' : 'right'); h.by = p; h.side = p.side_; p.A.pose('standing', { seconds: 0.3, look: 'down', fwd: h.kind === 'chair' ? 0.14 : 0.42, hands: ['grab', 'grab'] }); K.slide(m, p, {}, 0.3, () => { h.to = h.home; K.slide(m, p, { z: h.home + 14 }, 0.45, () => { h.by = null; p.A.grab(0, null); p.A.grab(1, null); walk(); }); }); });
  };

  /* ---------- The quilt ----------
     A cloth that lies on whatever is under it. x runs from the head of the bed
     (0) to its foot (220), h is the height above the floor. */

  const PATCH = { house: ['#b83a58', '#e8b86a', '#7f9fc4', '#7f9a55', '#e7a0a4', '#f0dcc0'], sun: ['#6fb0d0', '#f0d9a4', '#8fcbe4', '#a6cfa4', '#f0b9b4', '#fbf0da'] };
  const FOOT = 203, FLAT = 57, LOW = 16, NQ = 104, top = new Float32Array(NQ), smoothed = new Float32Array(NQ), PT = { x: 0, y: 0 };
  // What is under it: from joint to joint, that thick (cm)
  const BONES = [['hip', 'chest', 13], ['hip', 'knee0', 10], ['hip', 'knee1', 10], ['knee0', 'foot0', 8], ['knee1', 'foot1', 8], ['chest', 'chest', 15]];
  function drape(K, S, m) {
    const B = m.B, s = S.P.s(B.z), o = K.at(S, B.at(0), 0, B.z), ox = o.x, oy = o.y, a = S.aspect;
    for (let i = 0; i < NQ; i++) top[i] = FLAT - 1.2 * smooth(0.3, 1, Math.sin(i * 0.33 + 1)) ;
    for (const p of folk(m.Q)) if (p.flat && p.A.laid > 0.5) for (const [f, t, r] of BONES) {
      p.A.joint_(f, PT); const x0 = (PT.x - ox) / s * B.f, h0 = (oy - PT.y) * a / s; p.A.joint_(t, PT); const x1 = (PT.x - ox) / s * B.f, h1 = (oy - PT.y) * a / s, n = Math.max(1, Math.ceil(Math.abs(x1 - x0) / 3));
      for (let j = 0; j <= n; j++) { const x = lerp(x0, x1, j / n), h = lerp(h0, h1, j / n) + r; const c = Math.round(x / 2); for (let i = Math.max(0, c - 14); i <= Math.min(NQ - 1, c + 14); i++) { const d = Math.abs(i * 2 - x), v = h - (d < r ? r - Math.sqrt(r * r - d * d) : r + (d - r) * 1.5); if (v > top[i]) top[i] = v; } }
    }
    // Pushed back it lies in a thick roll
    const roll = clamp((m.hem - 100) / 70, 0, 1); if (roll > 0) for (let i = 0; i < NQ; i++) { const d = (i * 2 - m.hem - 13) / 15; top[i] = Math.max(top[i], FLAT + 15 * roll * Math.exp(-d * d)); }
    if (m.wave > 0) for (let i = 0; i < NQ; i++) top[i] += 9 * m.wave * Math.max(0, Math.sin((i * 2 - m.hem) * 0.07 - m.t * 9)) * Math.exp(-Math.abs(i * 2 - m.hem) / 60);
    for (let i = 0; i < NQ; i++) smoothed[i] = (top[Math.max(0, i - 2)] + 2 * top[Math.max(0, i - 1)] + 3 * top[i] + 2 * top[Math.min(NQ - 1, i + 1)] + top[Math.min(NQ - 1, i + 2)]) / 9;
    const b = Math.sin(m.t * 1.7) * 0.8; for (let i = 0; i < NQ; i++) smoothed[i] += b * smooth(FLAT + 4, FLAT + 20, smoothed[i]);
  }
  const at_ = x => { const i = clamp(x / 2, 0, NQ - 1.001), j = i | 0; return lerp(smoothed[j], smoothed[j + 1], i - j); };
  const hex = (c, k) => { const n = parseInt(c.slice(1), 16), f = v => clamp(Math.round(k > 0 ? v + (255 - v) * k : v * (1 + k)), 0, 255); return 'rgb(' + f(n >> 16) + ',' + f(n >> 8 & 255) + ',' + f(n & 255) + ')'; };
  function quilt(K, fb, S, m) {
    const B = m.B, P = S.P, s = P.s(B.z), W = 214, H = 128, q = m.cloth || (m.cloth = { t: -1 });
    if (m.t - q.t > 1 / 13 || m.t < q.t || !q.fb || q.s !== s) {
      q.t = m.t; q.s = s; const cols = Math.ceil(W * s) + 2, rows = Math.ceil(H * s / S.aspect) + 1, cloth = m.T.it.cloth || (S.bed === 'casa-sol' ? PATCH.sun : PATCH.house); if (!q.painter || q.cols !== cols) { q.painter = S.painter(cols, rows); q.cols = cols; }
      drape(K, S, m);
      q.fb = q.painter.paint(c => {
        c.translate(1, rows * S.aspect); c.scale(s, -s); if (B.f < 0) { c.translate(W, 0); c.scale(-1, 1); }
        const hem = Math.min(m.hem, FOOT - 14), n = 2; c.beginPath(); c.moveTo(hem, LOW + 3); for (let x = hem; x <= FOOT; x += n) c.lineTo(x, at_(x) - (x > FOOT - 5 ? (x - FOOT + 5) * 1.6 : 0)); c.lineTo(FOOT, LOW + 2); c.quadraticCurveTo((hem + FOOT) / 2, LOW - 3 - 2 * Math.sin(m.t * 0.7), hem, LOW + 3); c.save(); c.clip();
        for (let x = hem; x < FOOT + n; x += n) {
          // The same patches wherever it is pulled to. Light from the upper left, dark where it hangs
          const u = x - hem, i = u / 17 | 0, y = at_(x), slope = (at_(x + 3) - at_(x - 3)) / 6, bulge = y - FLAT, seam = u % 17 < n;
          for (let j = 0, v = 0; v < y - LOW + 4; j++, v += 15) {
            const fall = smooth(4, bulge + 26, v), k = 0.24 - 0.5 * fall - clamp(slope, -1, 1) * 0.16 * (1 - fall) + 0.07 * Math.sin(u * 0.36 + v * 0.02) * fall;
            c.fillStyle = hex(cloth[(i * 2 + j * 3 + (i * j) % 2) % 6], seam ? k - 0.16 : k); c.fillRect(x, y - v - 15.3, n + 0.4, 15.6);
            if ((i + j) % 3 === 0) { const w = Math.sqrt(Math.max(0, 16 - (u % 17 - 8.5) ** 2)); if (w) { c.fillStyle = hex(cloth[6] || '#fff0d8', k * 0.8 - 0.04); c.fillRect(x, y - v - 7.5 - w, n + 0.4, w * 2); } }
          }
        }
        // The turned-down edge
        for (let y = LOW; y < at_(hem + 5) + 1; y += 3) { const v = at_(hem + 5) - y; c.fillStyle = hex('#fbead0', 0.1 - 0.3 * smooth(6, 40, v)); c.fillRect(hem, y, 11, 3.3); } c.fillStyle = 'rgba(110,60,60,.32)'; c.fillRect(hem + 10, LOW, 2.4, 90);
        c.restore();
      }, { fill: 0.92, ink: 1.16 });
    }
    const o = K.at(S, B.f > 0 ? B.at(0) : B.at(W), 0, B.z); K.blitLit(fb, q.fb, o.x - 1, o.y - q.fb.rows, K.light(S, m.T.x, 70, m.T.z + 10), 1);
  }

  /* ---------- The blanket over their knees ----------
     From the hips over the knees down to the shins, whatever way they sit. It is
     pulled over from the side, and pushed aside again when they get up. */

  const CHECK = ['#a82c3c', '#d9525a', '#f6e3c8'];
  M.lap = function (fb, S, q, C, c) {
    const K = M.kit(), s = S.P.s(C.Z), a = S.aspect, u = clamp(q.cover, 0, 1), W = 200, H = 96, knees = [], ox = C.at.x, oy = C.at.y, m = q.lap || (q.lap = {}); let hip = 0, foot = 99, l = 99, r = -99;
    for (const w of [0, 1]) if (C.only < 0 || C.only === w) { for (const n of ['knee0', 'knee1', 'foot0', 'foot1', 'hip']) { C.joint_(n, PT, w); const x = (PT.x - ox) / s, h = (oy - PT.y) * a / s; if (n[0] === 'k') knees.push([Math.round(x), Math.round(h)]); else if (n === 'hip') hip = Math.max(hip, h); else foot = Math.min(foot, h); if (n[0] !== 'f') { l = Math.min(l, x - 14); r = Math.max(r, x + 14); } } }
    hip = Math.round(hip + 7); foot = Math.round(foot + 15); l = Math.round(l); r = Math.round(r);
    const sig = [knees, hip, foot, l, r].join(), b = K.live(S, m, 'lap', W, H, s, sig, (k, w0, h0) => {
      const X = w0 / 2, kh = knees.reduce((t, n) => t + n[1], 0) / knees.length;
      for (let x = l - 6; x <= r + 6; x += 2) {
        const e = Math.min(1, Math.min(x - l + 7, r + 7 - x) / 13), top = hip - 9 * (1 - Math.sqrt(1 - (1 - e) * (1 - e))), low = foot + 2.4 * Math.sin(x * 0.17) + 5 * (1 - e), hang = x < l || x > r ? kh + 4 : top;
        for (let h = low; h < Math.min(top, hang); h += 2) {
          let v = -0.06 - 0.14 * (1 - e); for (const n of knees) { const dx = x - n[0], dy = h - n[1] - 1; v += 0.34 * Math.exp(-(dx * dx + dy * dy * 0.6) / 70); } const f = smooth(kh, foot, h); v += 0.13 * Math.sin(x * 0.34 + h * 0.02) * f - 0.12 * f - 0.1 * smooth(kh + 4, hip, h);
          const i = Math.floor((x - l) / 6), j = Math.floor((hip - h) / 6), t = (i % 4 === 0 ? 1 : 0) + (j % 4 === 0 ? 1 : 0); k.fillStyle = hex(CHECK[t === 2 ? 2 : t === 1 ? 1 : 0], v + (t ? 0.06 : 0)); k.fillRect(X + x, h0 - h - 2, 2.5, 2.5);
        }
        if ((x - l) % 4 === 0) { k.fillStyle = hex(CHECK[2], -0.1); k.fillRect(X + x, h0 - low, 1.6, 4.5); }
      }
    });
    const away = 1 - u, side = q.lapSide || (q.lapSide = 1); K.blitLit(fb, b, ox - b.cols / 2 + side * away * away * 46 * s, oy - b.rows + (away * 10 * s) / a, c, smooth(0.04, 0.45, u));
  };

  /* ---------- The bed ---------- */

  const SEAT = 52, UP = 168, CHIN = 62, REST = 86;
  // Everybody who is in this bed or getting into it, or only those who stay
  const folk = Q => [].concat(...Q.ms.map(m => m.cast)), stay = Q => Q.ms.filter(m => !m.over), first = m => m.Q.ms[0] === m;
  // Somebody can be called away without getting up first (a phone call, another room, a new day): then they are not in it any more
  const lives = (S, m) => [S.two].concat(S.solo).some(u => u && !u.gone && u.m === m);
  K.beds = function (S) {
    if (S.beds) for (const [key, Q] of S.beds) { Q.ms = Q.ms.filter(m => lives(S, m)); if (!Q.ms.length) S.beds.delete(key); }
    // The same for the stool of a table, the door of the fridge: nobody at it, so it is whole again
    if (S.bare) for (const key in S.bare) if (![S.two].concat(S.solo).some(u => u && !u.gone && u.m && u.m.T && u.m.T.key === key)) { delete S.bare[key]; M.kit().refresh(S); }
  };
  function shareQuilt(S, m) {
    K.beds(S);     const beds = S.beds || (S.beds = new Map()), key = m.T.key; let Q = beds.get(key); if (!Q) beds.set(key, Q = { ms: [], hem: 0, to: 0, wave: 0, free: 0 }); Q.ms.push(m); m.Q = Q;
    for (const k of ['hem', 'to', 'wave', 'free']) Object.defineProperty(m, k, { get: () => Q[k], set: v => { Q[k] = v; } });
  }
  M.define('sleep', {
    cast: true, calm: true,
    begin(K, S, u, m) {
      const T = m.T = K.thing(S, u), f = T.flip ? -1 : 1, B = m.B = { f, at: x => T.x + f * (x - T.it.w / 2), z: T.z + 3 }, edge = T.z + 15, pair = two(m), R = Math.random; shareQuilt(S, m); const Q = m.Q, late = Q.ms.length > 1;
      m.long = 0; m.how = R() < 0.6 ? 0 : 1; if (!late) { m.wave = 0; m.hem = m.to = m.fast ? REST : 78; K.shoo(S, m, [T.key]); (S.bare || (S.bare = {}))[T.key] = 1; K.refresh(S); }
      m.cast.forEach((p, i) => {
        const he = p.who === 'he', back = he, spot = { x: B.at(back ? 119 : 122), z: T.z + (back ? 1 : 9), h: back ? 5 : -3, side: -f, seat: SEAT, pillow: 60, back: back ? 0.86 : 0.93, face: back ? null : 'front', head: back ? -f * 0.95 : 0, hands: back ? ['belly', pair && m.how ? 'grab' : 'nape'] : ['pillow', 'pillow'] };
        p.spot = spot; p.edge = { x: B.at(pair ? he ? 142 : 100 : he ? late ? 152 : 132 : late ? 104 : 122), z: edge, h: 0 }; p.rise = [p.edge.x, edge + 24];
        const settle = () => K.recline(m, p, spot, () => { p.in = 1; });
        if (m.fast) { K.wear(p.A, p.who, 'pajamas'); m.dressed = true; m.long = 6; settle(); return; }
        const sit = () => K.sit(m, p, { x: p.edge.x, z: edge, seat: SEAT, facing: 'front', look: 'down' }, () => {
          p.rise = [p.edge.x, edge + 24];
          // A breath on the edge, each in their own way
          const w = he ? [['knees', 'knees', 'down'], ['mouth', 'stretch', 'up']] : [['stretch', 'stretch', 'up'], ['tuck', 'lap', 'out'], ['mouth', 'lap', 'up']], g = w[R() * w.length | 0]; p.A.pose('sitting', { sit: true, seconds: 0.6, look: g[2], hands: [g[0], g[1]] }); if (g[2] === 'up' && !S.tiny) S.sound('hum', { x: K.across(S, T.x, T.z), she: !he });
          K.slide(m, p, {}, K.tempo(p, he ? 0.8 : 1.3), settle);
        });
        // One of them turns the quilt down first
        const wait = () => m.free ? K.go(m, p, p.edge.x, edge + 24, sit) : K.slide(m, p, {}, 0.25, wait), opening = late && (m.free || Q.ms.some(o => o !== m && !o.over && o.pull));
        if (i === 0 && !opening) K.go(m, p, B.at(112), edge + 16, () => { K.face(m, p, f > 0 ? 'right' : 'left'); m.pull = p; m.open = 1; p.A.pose('standing', { seconds: 0.5, look: 'down', fwd: 0.3, hands: ['grab', 'grab'] }); K.slide(m, p, {}, 0.45, () => { m.to = UP; m.wave = 1; S.sound('cloth', { x: K.across(S, T.x, T.z) }); K.slide(m, p, { x: B.at(136) }, 0.95, () => { m.pull = null; p.A.grab(0, null); p.A.grab(1, null); m.free = 1; sit(); }); }); });
        else { K.go(m, p, B.at(64), edge + 26, () => { K.face(m, p, f > 0 ? 'right' : 'left'); wait(); }); }
      });
    },
    always(K, S, u, m, dt) {
      if (first(m)) { m.hem += (m.to - m.hem) * damp(3.6, dt); m.wave = Math.max(0, m.wave - dt * 0.9); }
      const p = m.pull; if (p) { const B = m.B, x = m.hem + 4, q = K.at(S, B.at(x), FLAT + 8 + 10 * m.wave, B.z + 6); p.A.grab(0, q, 0.06); p.A.grab(1, { x: q.x - 2, y: q.y + 1 }, 0.1); }
      // His arm over her, on the quilt
      const all = folk(m.Q), he = m.he, she = he && m.how && !m.over && he.in && all.find(q => q.who === 'she' && q.in && q.flat); if (he && he.in && he.arm && !she) { he.arm = 0; he.A.grab(1, null); he.A.pose('lying', { seconds: 0.8, hands: ['belly', 'nape'], head: he.spot.head }); }
      if (she && (two(m) || m.long > 6)) { he.arm = 1; const q = she.A.joint_('waist', PT); he.A.grab(1, { x: q.x, y: q.y - 1.5 }, 0.08); }
    },
    tick(K, S, u, m, dt) {
      if (!m.cast.every(p => p.in)) return; m.long += dt;
      const Q = m.Q, all = stay(Q), ready = all.every(o => o.cast.every(p => p.in));
      if (!m.drawn && !m.dressed && ready) { for (const o of all) o.drawn = 1; m.to = CHIN; m.free = 0; m.wave = 0.7; S.sound('cloth', { x: K.across(S, m.T.x, m.T.z) }); }
      if (m.drawn && !m.dressed && m.hem < CHIN + 6) { m.dressed = true; for (const p of m.cast) { K.wear(p.A, p.who, 'pajamas'); p.A.hands = null; p.A.pose('lying', { seconds: 0.8, hands: p.spot.hands, head: p.spot.head }); } if (all.every(o => o.dressed)) m.to = REST;
        // Good night to whoever was there before
        if (all.length > 1 && !m.kissed) { m.kissed = true; const h = m.cast[0].A.anchor('head'); K.love(S, h.x + 1, h.y - 2, 5); S.sound('kiss', { x: K.across(S, m.T.x, m.T.z) }); } }
      if (m.long < 4 && two(m)) { if (!m.kissed && m.long > 2) { m.kissed = true; const h = m.she.A.anchor('heads'); K.love(S, h.x + 2, h.y - 2, 5); S.sound('kiss', { x: K.across(S, m.T.x, m.T.z) }); } return; }
      K.sleepy(S, m.cast[S.rand() * m.cast.length | 0], m, dt); if (first(m)) K.every(m, 'breath', dt, 3.6, 4.4, () => S.sound('sleep', { x: K.across(S, m.T.x, m.T.z) }));
      // Now and then a knee is drawn up, or stretched out again
      for (const p of m.cast) { const k = p.A.knees || (p.A.knees = [0.12, 0.12]), w = p.bend || (p.bend = [0.12, 0.2]); k[0] += (w[0] - k[0]) * damp(1.1, dt); k[1] += (w[1] - k[1]) * damp(1.1, dt); K.every(m, 'turn' + p.who, dt, 7, 16, () => { w[0] = 0.05 + Math.random() * 0.5; w[1] = 0.05 + Math.random() * 0.4; }); }
      // Everybody climbs in, one after the other
      if (!first(m)) return; const many = folk(Q).length > 1;
      const B = m.B, T = m.T, key = T.key, spots = { luna: { key: key + '-head', x: B.at(many ? 30 : 28), h: 74, pose: 'loaf' }, pup: { key: key + '-feet', x: B.at(184), h: 68 }, cat: { key: key + '-knees', x: B.at(150), h: 76 } }, climb = k => K.perch(S, k, Object.assign({ z: B.z + 1, order: T.z + 20, base: T.z + 34 }, spots[k]));
      // "Buenas noches": these two, and then nobody moves any more
      if (S.hush) { for (const [k, at] of [['luna', 0.4], ['pup', 2.2]]) if (m.long > at && !m['in_' + k] && climb(k)) m['in_' + k] = 1; return; }
      K.every(m, 'pile', dt, 4, 9, () => {
        if (!climb(['luna', 'pup', 'cat'][m.n = ((m.n || 0) + 1) % 3])) K.gather(S, ['dog', 'saga'], [[B.at(170), T.z + 58, 'left'], [B.at(60), T.z + 62, 'right']], { pose: 'sleeping', long: 60 });
      });
    },
    layers: (K, S, u, m) => first(m) ? [{ z: m.T.z + 17.5, draw: fb => quilt(K, fb, S, m) }] : [],
    // Day clothes again while the quilt is still up; then it flies back, and out they come, one after the other
    leave(K, S, u, m, p, walk) {
      const i = two(m) && p.who === 'he' ? 1 : 0, R = Math.random, up = () => { K.wakeUp(m, p, () => K.getUp(m, p, walk)); };
      if (!p.flat) { m.pull = null; p.way = p.slide = null; p.A.grab(0, null); p.A.grab(1, null); if (p.A.sits) K.getUp(m, p, walk); else walk(); return; }
      const alone = !stay(m.Q).length; if (!i || !m.she.flat) { m.to = CHIN; if (alone) for (const q of S.pets) if (q.spot && String(q.spot.key).startsWith(m.T.key + '-')) q.left = Math.min(q.left, 0.3 + R()); }
      p.way = p.slide = null; p.A.pose('lying', { seconds: 0.5 });
      K.slide(m, p, {}, 0.55, () => { if (m.dressed) for (const q of m.cast) K.wear(q.A, q.who, null); m.dressed = false; m.to = UP; m.wave = 1; S.sound('cloth', { x: K.across(S, m.T.x, m.T.z) }); K.slide(m, p, {}, 0.45 + i * K.tempo(p, 0.9), () => K.rouse(m, p, up)); });
    },
    end(K, S, u, m) { m.pull = null; }
  });
  // The made bed is back when the last of them stands on the floor. Whoever stays gets the quilt back over the shoulders
  const back = M.back; M.back = function (S, u, dt) {
    const m = u.m, done = back(S, u, dt), Q = m && m.Q; if (!done || !Q) return done;
    Q.ms = Q.ms.filter(o => o !== m); if (Q.ms.length) { const on = stay(Q); if (on.length && on.every(o => o.cast.every(p => p.in))) { Q.free = 0; Q.to = on.every(o => o.dressed) ? REST : CHIN; Q.wave = 0.6; } return done; }
    K.beds(S); return done;
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
