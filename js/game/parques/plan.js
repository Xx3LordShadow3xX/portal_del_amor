/* ========================================
   PARQUÉS / PLAN
   Where everything is on the board, for four and for six. Only numbers: no page, no picture. The
   rules count on it and the board is painted from it.

     const P = ParquesPlan(4)
     P.n             how many play          P.loop   squares on the way round: 17 for each
     P.squares[i]    { x, z, poly, a }      the way round, against the clock. a: which way the arm looks
     P.home[j][k]    the coloured way of colour j, k = 0..6 from outside to inside
     P.jail[j]       { x, z, r, spots }     its little cage, and where its four stand in there
     P.sky[j]        where the four of colour j stand once they have arrived
     P.arm[j], P.exit(j), P.tip(j)          the square where colour j comes out, and where it turns home
     P.safe(i)       true: nobody is caught there (the way out of each cage, and two more in each part)
     P.outline       the corners of the board     P.reach   how far it goes from the middle, near and far
     P.at(j, step)   { x, z } of a piece of colour j after so many steps: 0 is its way out, 63 the tip
                     (97 with six), then the seven coloured ones, then the sky     P.steps   how many until the sky
     P.square(j, step)   the number of that square on the way round, or -1 on the coloured way

   Measured in the short side of a square. x to the right, z towards her, the middle is 0, 0.
   Colour 0 lives near and to the right, and the others follow against the clock.
   ======================================== */

const ParquesPlan = (function () {
  const kept = {}, LONG = 8, PI = Math.PI;
  function make(n) {
    const half = PI / n, inner = 3 / Math.tan(half), out = inner + LONG, loop = n * 17, P = { n, loop, squares: [], home: [], jail: [], sky: [], arm: [], inner, out };
    const at = (j, t, s) => { const a = PI / 2 - j * 2 * half, c = Math.cos(a), g = Math.sin(a); return { x: c * t + g * s, z: g * t - c * s }; };      // t: outwards on arm j, s: across it, negative where one comes in
    const box = (j, t0, t1, s0, s1) => [[t0, s0], [t0, s1], [t1, s1], [t1, s0]].map(q => at(j, q[0], q[1])), mid = (j, t, s, poly) => Object.assign(at(j, t, s), { poly, a: j, t, s });
    // Where two arms meet the first square of each leans into the corner, so that the way has no hole
    const lean = (j, side) => { const c = at(j, inner, side * 3), b = PI / 2 - j * 2 * half - side * half, k = 1 / Math.cos(half); return { x: c.x + Math.cos(b) * k, z: c.z + Math.sin(b) * k }; };
    for (let j = 0; j < n; j++) {
      P.arm.push(PI / 2 - j * 2 * half); const col = [];
      for (let i = 0; i < LONG; i++) { const q = box(j, inner + i, inner + i + 1, -3, -1); if (!i) q[3] = lean(j, -1); col.push(mid(j, inner + i + 0.5, -2, q)); } col.push(mid(j, out - 0.5, 0, box(j, out - 1, out, -1, 1)));
      for (let i = LONG - 1; i >= 0; i--) { const q = box(j, inner + i, inner + i + 1, 1, 3); if (!i) q[2] = lean(j, 1); col.push(mid(j, inner + i + 0.5, 2, q)); } P.squares.push(...col);
      P.home.push(Array.from({ length: LONG - 1 }, (_, k) => mid(j, out - 1.5 - k, 0, box(j, out - 2 - k, out - 1 - k, -1, 1))));
      const b = P.arm[j] - half, far = n === 4 ? 10.25 : 11.9, r = n === 4 ? 3.45 : 2.95, x = Math.cos(b) * far, z = Math.sin(b) * far, d = r * 0.4; P.jail.push({ x, z, r, a: b, spots: [[-d, -d * 0.55], [d, -d * 0.55], [-d, d * 1.15], [d, d * 1.15]].map(q => ({ x: x + q[0], z: z + q[1] })) });
      P.sky.push([[-0.95, 0.35], [0.95, 0.35], [0, 0.42], [0, -0.75]].map((q, i) => at(j, inner * (n === 4 ? 0.62 : 0.66) + q[1] * (i > 1 ? 1 : 0.6), q[0] * (i > 1 ? 0 : 1))));
    }
    P.exit = j => j * 17 + 13; P.tip = j => j * 17 + 8; P.safe = i => { const q = i % 17; return q === 3 || q === 8 || q === 13; }; P.steps = loop + 3; P.turn = loop - 5;
    P.square = (j, s) => s < 0 || s > P.turn ? -1 : (P.exit(j) + s) % loop; P.at = (j, s) => s < 0 ? P.jail[j] : s <= P.turn ? P.squares[P.square(j, s)] : s < P.steps ? P.home[j][s - P.turn - 1] : P.sky[j][0];
    const R = n === 4 ? out * Math.SQRT2 : out / Math.cos(half); P.outline = P.arm.map(a => ({ x: Math.cos(a - half) * R, z: Math.sin(a - half) * R })); P.corner = R; P.reach = out;
    return P;
  }
  return n => kept[n] || (kept[n] = make(n === 6 ? 6 : 4));
})();
if (typeof module !== 'undefined') module.exports = ParquesPlan;
