/* ========================================
   CHESS / SOUNDS
   Wood on wood, and what a move means. Calculated like the rest (js/ui/ambient-sound.js,
   js/ui/house-sounds.js); volume, mute and the music in front stay as they are.

     S.sound('chess-move' | 'chess-take' | 'chess-check' | 'chess-mate' | 'chess-crown', { x: 0..1 })
   ======================================== */

(function () {
  if (typeof AmbientSound === 'undefined') return;
  const A = AmbientSound, hz = n => 146.83 * Math.pow(2, n / 12), about = (v, k) => v * (1 - k + 2 * k * Math.random());
  // A heavy little foot with felt under it: the knock itself and the board that answers, deep and short
  function knock(bed, at, x, g, high) {
    bed.sample('tap', at, { x, g: g * 0.9, speed: about(1.18 * high, 0.05), wet: 0.16, cut: 4200 }); const P = bed.voice({ x, g, wet: 0.2, cut: 2600 });
    for (const [f, v, d] of [[212, 1, 0.05], [418, 0.55, 0.032], [890, 0.22, 0.016]]) { const a = P.gain(0, P.out), o = P.osc('sine', about(f * high, 0.02), a, at); o.frequency.setValueAtTime(f * high * 1.16, at); o.frequency.exponentialRampToValueAtTime(f * high, at + 0.03); a.gain.setValueAtTime(0, at); a.gain.linearRampToValueAtTime(v, at + 0.002); a.gain.setTargetAtTime(0, at + 0.003, d); } P.until(at + 0.4);
  }
  // Wood against wood, bright and very short
  function clack(bed, at, x, g, high) {
    const P = bed.voice({ x, g, wet: 0.12, cut: 7600 }), n = P.gain(0, P.out), hiss = P.filter('bandpass', 3100 * high, 0.9, n); P.noise(hiss, at); n.gain.setValueAtTime(0, at); n.gain.linearRampToValueAtTime(1.5, at + 0.001); n.gain.setTargetAtTime(0, at + 0.002, 0.007);
    for (const [f, v, d] of [[655, 0.75, 0.02], [1310, 0.6, 0.014], [2440, 0.4, 0.009]]) { const a = P.gain(0, P.out); P.osc('sine', about(f * high, 0.015), a, at); a.gain.setValueAtTime(0, at); a.gain.linearRampToValueAtTime(v, at + 0.0015); a.gain.setTargetAtTime(0, at + 0.0025, d); } P.until(at + 0.25);
  }
  // A small bell of glass
  function bell(bed, at, x, g, notes) { const P = bed.voice({ x, g, wet: 0.55, cut: 5200 }); let end = 0; for (const [t, n, long] of notes) { for (const [m, v, d] of [[1, 1, 1], [2.01, 0.26, 0.45], [3.98, 0.07, 0.2]]) { const a = P.gain(0, P.out), s = at + t; a.gain.setValueAtTime(0, s); a.gain.linearRampToValueAtTime(0.6 * v, s + 0.006); a.gain.setTargetAtTime(0, s + 0.006, long * d / 4); P.osc('sine', hz(n) * m, a, s); } end = Math.max(end, t + long * 1.4); } P.until(at + end + 0.2); }

  Object.assign(A.EVENTS, {
    'chess-move'(bed, at, x) { knock(bed, at, x, 0.044, about(1, 0.03)); },
    // Two pieces meet: a quick double clack that goes up, never down
    'chess-take'(bed, at, x) { clack(bed, at, x, 0.05, 1); clack(bed, at + 0.034, x, 0.062, 1.16); },
    'chess-check'(bed, at, x) { bell(bed, at + 0.05, x, 0.03, [[0, 26, 0.5], [0.11, 31, 0.9]]); },
    'chess-mate'(bed, at, x) { knock(bed, at + 0.02, x, 0.05, 0.62); bell(bed, at + 0.06, x, 0.034, [[0, 12, 1.6], [0.1, 19, 1.6], [0.2, 24, 1.7], [0.34, 28, 2]]); },
    'chess-crown'(bed, at, x) { bell(bed, at + 0.04, x, 0.026, [[0, 24, 0.6], [0.08, 28, 0.6], [0.16, 31, 0.7], [0.24, 36, 1.2]]); }
  });
  for (const k of ['chess-move', 'chess-take', 'chess-check', 'chess-mate', 'chess-crown']) if (A.LOUD) A.LOUD[k] = 2;
})();
