/* ========================================
   PARQUÉS / SOUNDS
   Bone in a gourd, wood on wood, and a few small bells. Calculated like all others (js/ui/ambient-sound.js).

     S.sound(name, { x: 0..1, power, step })
     pq-shake  the dice in the cup     pq-throw  out of it      pq-die   one falls on the board     pq-gather  back into the cup
     pq-pick   a piece is touched      pq-hop    one square     pq-land  the last one               pq-slide   making room
     pq-out    out of the cage         pq-eat    onto somebody  pq-fly   it goes through the air    pq-jail    the little door
     pq-pop    a bubble bursts         pq-sky    up there       pq-pair  two alike                  pq-crown   three times two alike
     pq-turn   her turn                pq-try    nothing        pq-coin  daditos                    pq-buy  pq-set  pq-snack  pq-win  pq-end  pq-new
   ======================================== */

(function () {
  if (typeof AmbientSound === 'undefined') return;
  const A = AmbientSound, hz = n => 146.83 * Math.pow(2, n / 12), about = (v, k) => v * (1 - k + 2 * k * Math.random()), pw = o => o && o.power !== undefined ? o.power : 1;
  // A body that rings for a moment: [pitch, level, how long]
  function hit(bed, at, x, g, list, o) { o = o || {}; const P = bed.voice({ x, g, wet: o.wet === undefined ? 0.16 : o.wet, cut: o.cut || 5200 }); for (const [f, v, d] of list) { const a = P.gain(0, P.out), s = P.osc('sine', about(f, 0.02), a, at); if (o.drop) { s.frequency.setValueAtTime(f * o.drop, at); s.frequency.exponentialRampToValueAtTime(f, at + 0.03); } a.gain.setValueAtTime(0, at); a.gain.linearRampToValueAtTime(v, at + 0.0018); a.gain.setTargetAtTime(0, at + 0.003, d); } if (o.hiss) { const n = P.gain(0, P.out); P.noise(P.filter('bandpass', o.hiss, 0.9, n), at); n.gain.setValueAtTime(0, at); n.gain.linearRampToValueAtTime(o.air || 1.1, at + 0.001); n.gain.setTargetAtTime(0, at + 0.002, 0.007); } P.until(at + 0.5); }
  const bone = (bed, at, x, g, k) => hit(bed, at, x, g, [[1180 * k, 0.7, 0.012], [2050 * k, 0.5, 0.009], [3300 * k, 0.26, 0.006]], { hiss: 3600 * k, cut: 8200, wet: 0.1 });
  const wood = (bed, at, x, g, k) => hit(bed, at, x, g, [[262 * k, 1, 0.04], [540 * k, 0.6, 0.024], [1120 * k, 0.26, 0.012]], { drop: 1.14, hiss: 1700 * k, air: 0.5, cut: 3800 });
  const hollow = (bed, at, x, g, k) => hit(bed, at, x, g, [[330 * k, 1, 0.045], [505 * k, 0.6, 0.03], [905 * k, 0.24, 0.016]], { drop: 1.05, hiss: 1300, air: 0.35, cut: 2600 });
  function bells(bed, at, x, g, notes, cut) { const P = bed.voice({ x, g, wet: 0.5, cut: cut || 5200 }); let end = 0; for (const [t, n, long] of notes) { for (const [m, v, d] of [[1, 1, 1], [2.01, 0.24, 0.45], [3.98, 0.06, 0.2]]) { const a = P.gain(0, P.out), s = at + t; a.gain.setValueAtTime(0, s); a.gain.linearRampToValueAtTime(0.6 * v, s + 0.006); a.gain.setTargetAtTime(0, s + 0.006, long * d / 4); P.osc('sine', hz(n) * m, a, s); } end = Math.max(end, t + long * 1.4); } P.until(at + end + 0.2); }
  function wind(bed, at, x, g, from, to, time) { const P = bed.voice({ x, g, wet: 0.25, cut: 6000 }), n = P.gain(0, P.out), f = P.filter('bandpass', from, 1.4, n); P.noise(f, at); f.frequency.setValueAtTime(from, at); f.frequency.exponentialRampToValueAtTime(to, at + time); n.gain.setValueAtTime(0, at); n.gain.linearRampToValueAtTime(1, at + time * 0.35); n.gain.linearRampToValueAtTime(0, at + time); P.until(at + time + 0.05); }
  // A note that bends: something light that jumps
  function bend(bed, at, x, g, from, to, time) { const P = bed.voice({ x, g, wet: 0.3, cut: 3400 }), a = P.gain(0, P.out), o = P.osc('triangle', from, a, at); o.frequency.setValueAtTime(from, at); o.frequency.exponentialRampToValueAtTime(to, at + time); a.gain.setValueAtTime(0, at); a.gain.linearRampToValueAtTime(0.8, at + 0.012); a.gain.setTargetAtTime(0, at + time * 0.5, time * 0.22); P.until(at + time * 1.8); }
  const E = {
    'pq-shake'(bed, at, x, o) { const p = pw(o); hollow(bed, at, x, 0.02 + 0.026 * p, about(1, 0.12)); bone(bed, at + about(0.012, 0.6), x, 0.012 + 0.02 * p, about(0.94, 0.12)); if (Math.random() < 0.7) hollow(bed, at + about(0.045, 0.3), x, 0.012 + 0.018 * p, about(1.24, 0.1)); },
    'pq-gather'(bed, at, x) { hollow(bed, at, x, 0.03, 0.95); hollow(bed, at + 0.075, x, 0.034, 1.1); },
    'pq-throw'(bed, at, x) { wind(bed, at, x, 0.03, 700, 2100, 0.2); hollow(bed, at, x, 0.03, 1.3); },
    'pq-die'(bed, at, x, o) { const p = pw(o); bone(bed, at, x, 0.034 * p, about(0.9, 0.1)); wood(bed, at, x, 0.05 * p, about(0.86, 0.08)); },
    'pq-pick'(bed, at, x) { wood(bed, at, x, 0.02, 1.5); },
    'pq-hop'(bed, at, x, o) { wood(bed, at, x, 0.034, about(1.02 + 0.016 * ((o && o.step) || 0), 0.03)); },
    'pq-land'(bed, at, x) { wood(bed, at, x, 0.056, about(0.82, 0.03)); wood(bed, at + 0.075, x, 0.012, 1.02); },
    'pq-slide'(bed, at, x) { wood(bed, at, x, 0.013, 1.35); },
    'pq-out'(bed, at, x) { bend(bed, at, x, 0.02, 300, 620, 0.16); wood(bed, at + 0.3, x, 0.05, 0.9); bells(bed, at + 0.3, x, 0.02, [[0, 24, 0.5], [0.08, 28, 0.7]]); },
    'pq-eat'(bed, at, x) { wood(bed, at, x, 0.062, 0.8); bone(bed, at + 0.03, x, 0.03, 0.7); },
    'pq-fly'(bed, at, x, o) { bend(bed, at, x, 0.026, 330, 880, 0.24); bend(bed, at + 0.22, x, 0.018, 880, 420, 0.4); },
    'pq-jail'(bed, at, x) { wood(bed, at, x, 0.046, 0.76); hit(bed, at + 0.09, x, 0.018, [[1480, 0.7, 0.05], [2230, 0.5, 0.04], [3710, 0.24, 0.02]], { cut: 6400, wet: 0.3 }); },
    'pq-pop'(bed, at, x) { bend(bed, at, x, 0.034, 420, 1500, 0.05); bone(bed, at + 0.02, x, 0.012, 1.6); },
    'pq-sky'(bed, at, x) { bells(bed, at, x, 0.026, [[0, 24, 0.7], [0.09, 28, 0.7], [0.18, 31, 0.8], [0.27, 36, 1.1], [0.4, 40, 1.3]]); },
    'pq-pair'(bed, at, x) { bells(bed, at, x, 0.024, [[0, 28, 0.4], [0.11, 28, 0.4], [0.22, 35, 0.8]]); },
    'pq-crown'(bed, at, x) { bells(bed, at, x, 0.028, [[0, 19, 1], [0.12, 24, 1], [0.24, 28, 1], [0.36, 31, 1.2], [0.5, 36, 1.6], [0.62, 40, 1.8]]); },
    'pq-turn'(bed, at, x) { bells(bed, at, x, 0.013, [[0, 24, 0.5], [0.1, 31, 0.6]], 3600); },
    'pq-try'(bed, at, x) { hollow(bed, at, x, 0.018, 0.8); },
    'pq-coin'(bed, at, x, o) { const s = (o && o.step) || 0; bone(bed, at, x, 0.012, 1.5); bells(bed, at, x, 0.014, [[0, 31 + s, 0.35]], 7000); },
    'pq-buy'(bed, at, x) { bone(bed, at, x, 0.02, 1.2); bells(bed, at + 0.05, x, 0.022, [[0, 28, 0.4], [0.07, 31, 0.4], [0.14, 36, 0.8]]); },
    'pq-set'(bed, at, x) { wood(bed, at, x, 0.04, 0.9); wood(bed, at + 0.09, x, 0.016, 1.16); },
    'pq-snack'(bed, at, x) { for (const d of [0, 0.12, 0.26]) { const P = bed.voice({ x, g: 0.05, wet: 0.08, cut: 2600 }), n = P.gain(0, P.out); P.noise(P.filter('bandpass', about(1300, 0.2), 0.8, n), at + d); n.gain.setValueAtTime(0, at + d); n.gain.linearRampToValueAtTime(1, at + d + 0.006); n.gain.setTargetAtTime(0, at + d + 0.01, 0.018); P.until(at + d + 0.2); } },
    'pq-new'(bed, at, x) { bells(bed, at, x, 0.02, [[0, 24, 0.5], [0.09, 31, 0.5], [0.18, 36, 1]]); },
    'pq-win'(bed, at, x) { bells(bed, at, x, 0.032, [[0, 12, 1.4], [0.14, 19, 1.3], [0.28, 24, 1.3], [0.42, 28, 1.4], [0.56, 31, 1.5], [0.76, 36, 2.2], [0.9, 40, 2.2]]); for (const d of [0.76, 0.9]) wood(bed, at + d, x, 0.03, 0.8); },
    'pq-end'(bed, at, x) { bells(bed, at, x, 0.024, [[0, 24, 0.9], [0.18, 28, 0.9], [0.36, 31, 1.6]]); }
  };
  Object.assign(A.EVENTS, E); for (const k of Object.keys(E)) if (A.LOUD) A.LOUD[k] = 2; if (A.APART) for (const k of ['pq-die', 'pq-shake', 'pq-hop', 'pq-coin']) A.APART[k] = 0.03;
})();
