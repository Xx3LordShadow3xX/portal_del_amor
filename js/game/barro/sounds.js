/* ========================================
   POTTERY / SOUNDS
   The wheel, wet clay, water. Calculated like the rest (js/ui/ambient-sound.js). What lasts is made of short pieces
   that fade into each other, each asked for by the game while it goes on, so nothing has to be stopped.

     S.sound('barro-wheel', { speed })       every 0.4 s: the wheel, deeper and slower or higher and faster
     S.sound('barro-wet', { speed, power })  every 0.3 s: wet clay that slides along
     S.sound('barro-sponge', { speed })      every 0.3 s: the sponge, softer, with a drop now and then
     S.sound('barro-ball')  S.sound('barro-fall')    a new ball lands on the wheel; a wall lies down
     and one for everything else she does: HANDS below, from the kneading to the opened kiln, each only once for one movement
   ======================================== */

(function () {
  if (typeof AmbientSound === 'undefined') return;
  const A = AmbientSound, R = Math.random, about = (v, k) => v * (1 - k + 2 * k * R()), rise = Float32Array.from({ length: 33 }, (_, i) => Math.pow(Math.sin(i / 32 * Math.PI), 2));
  // Swells and goes again within T seconds. Two of them, half of that apart, are always equally loud together
  const swell = (P, at, T, v) => { const g = P.gain(0, P.out); g.gain.setValueCurveAtTime(rise.map(q => q * v), at, T); return g; };
  Object.assign(A.EVENTS, {
    'barro-wheel'(bed, at, x, o) {
      const s = Math.min(1.6, o.speed || 0), T = 0.8, P = bed.voice({ x: 0.5, g: 0.02 + 0.016 * s, wet: 0.08, cut: 900 }), f = 44 + 30 * s; P.noise(P.filter('bandpass', 150 + 170 * s, 0.7, swell(P, at, T, 1.5)), at); const g = swell(P, at, T, 0.8); P.osc('sine', f, g, at); P.osc('triangle', f * 2.01, P.gain(0.22, g), at); P.until(at + T + 0.03);
    },
    'barro-wet'(bed, at, x, o) {
      const s = Math.min(1.5, o.speed || 0), T = 0.6, P = bed.voice({ x, g: 0.03 * (o.power || 1) * (0.5 + 0.5 * s), wet: 0.1, cut: 4200 }), from = about(620 + 260 * s, 0.14), f = P.filter('bandpass', from, 1.5, swell(P, at, T, about(1.3, 0.25))); f.frequency.setValueAtTime(from, at); f.frequency.linearRampToValueAtTime(about(760 + 380 * s, 0.2), at + T); P.noise(f, at); P.noise(P.filter('bandpass', about(2300, 0.15), 2.2, swell(P, at, T, about(0.34, 0.5))), at); P.until(at + T + 0.03);
      if (R() < 0.22) bed.sample('plip', at + R() * 0.3, { x, g: 0.012, speed: about(0.5, 0.25), wet: 0.2 });
    },
    'barro-sponge'(bed, at, x, o) { const T = 0.6, P = bed.voice({ x, g: 0.026, wet: 0.12, cut: 6500 }); P.noise(P.filter('bandpass', about(1700 + 400 * (o.speed || 0), 0.12), 0.8, swell(P, at, T, about(1, 0.3))), at); P.until(at + T + 0.03); if (R() < 0.5) bed.sample('plip', at + R() * 0.3, { x, g: 0.03 * (0.4 + R()), speed: about(0.9, 0.3), wet: 0.3 }); },
    'barro-ball'(bed, at) { const P = bed.voice({ x: 0.5, g: 0.2, wet: 0.14, cut: 1500 }), g = P.gain(0, P.out), o = P.osc('sine', 150, g, at); o.frequency.setValueAtTime(150, at); o.frequency.exponentialRampToValueAtTime(58, at + 0.12); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(0.9, at + 0.004); g.gain.setTargetAtTime(0, at + 0.02, 0.06); const n = P.gain(0, P.out); P.noise(P.filter('lowpass', 900, 0.6, n), at); n.gain.setValueAtTime(0, at); n.gain.linearRampToValueAtTime(1, at + 0.003); n.gain.setTargetAtTime(0, at + 0.01, 0.035); P.until(at + 0.5); },
    'barro-fall'(bed, at, x) { const T = 0.75, P = bed.voice({ x: 0.5, g: 0.1, wet: 0.2, cut: 2600 }), f = P.filter('bandpass', 1050, 2.4, swell(P, at, T, 1.4)); f.frequency.setValueAtTime(1050, at); f.frequency.exponentialRampToValueAtTime(210, at + T); P.noise(f, at); P.until(at + T + 0.05); for (let i = 0; i < 4; i++) bed.sample('plip', at + 0.12 + i * 0.13 + R() * 0.05, { x, g: 0.05 * (1 - i * 0.18), speed: about(0.42, 0.2), wet: 0.3 }); }
  });
  // One knock: a tone that falls, and a little noise in front of it
  const knock = (P, at, from, to, T, v, noise) => { const g = P.gain(0, P.out), o = P.osc('sine', from, g, at); o.frequency.setValueAtTime(from, at); o.frequency.exponentialRampToValueAtTime(to, at + T); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(v, at + 0.004); g.gain.setTargetAtTime(0, at + 0.015, T * 0.55); if (noise) puff(P, at, noise[0], noise[1], noise[2], noise[3]); };
  // A breath of noise at one pitch: quickly there, slowly gone
  const puff = (P, at, f, q, T, v, to) => { const g = P.gain(0, P.out), b = P.filter('bandpass', f, q, g); if (to) { b.frequency.setValueAtTime(f, at); b.frequency.exponentialRampToValueAtTime(to, at + T); } g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(v, at + Math.min(0.012, T * 0.2)); g.gain.setTargetAtTime(0, at + T * 0.3, T * 0.3); P.noise(b, at); };
  const slide = (P, at, T, f0, f1, q, v) => { const f = P.filter('bandpass', f0, q, swell(P, at, T, v)); f.frequency.setValueAtTime(f0, at); f.frequency.exponentialRampToValueAtTime(f1, at + T); P.noise(f, at); };
  const drops = (bed, at, x, n, long, g, deep) => { for (let i = 0; i < n; i++) bed.sample('plip', at + R() * long, { x, g: g * (0.4 + R() * 0.7), speed: about(deep || 0.8, 0.3), wet: 0.35 }); };
  // name: [loudness, seconds, room, highest, what happens]
  const HANDS = {
    'barro-table': [0.02, 0.8, 0.08, 1400, (P, at, o) => { slide(P, at, 0.8, 300, 340, 0.8, 0.5 + (o.speed || 0)); }],
    'barro-press': [0.13, 0.4, 0.1, 1700, (P, at) => { knock(P, at, about(120, 0.1), 60, 0.13, 0.8, [420, 0.8, 0.22, 0.7]); }],
    'barro-fold': [0.09, 0.5, 0.12, 2600, (P, at) => { slide(P, at, 0.3, 500, 900, 1.1, 1.1); knock(P, at + 0.24, 130, 66, 0.1, 0.7); }],
    'barro-pop': [0.09, 0.25, 0.2, 5000, (P, at) => { knock(P, at, about(520, 0.15), 1150, 0.045, 0.7, [1800, 1.5, 0.05, 0.5]); }],
    'barro-wire': [0.05, 0.8, 0.2, 7000, (P, at) => { slide(P, at, 0.7, 1500, 2700, 4, 1.3); slide(P, at, 0.6, 420, 520, 1.2, 0.7); }],
    'barro-free': [0.1, 0.4, 0.16, 2600, (P, at) => { puff(P, at, 700, 2, 0.12, 1.1, 1500); knock(P, at + 0.05, 180, 90, 0.08, 0.5); }],
    'barro-air': [0.03, 0.9, 0.2, 3400, (P, at) => { slide(P, at, 0.9, about(900, 0.1), 650, 0.7, 1); }],
    'barro-tick': [0.05, 0.15, 0.12, 6000, (P, at) => { knock(P, at, about(900, 0.1), 500, 0.02, 0.6, [2600, 1.2, 0.03, 0.6]); }],
    'barro-shave': [0.045, 0.34, 0.1, 6200, (P, at, o) => { slide(P, at, 0.32, about(1500, 0.18), about(2300, 0.18), 1.6, 1.1 * (o.power || 1)); }],
    'barro-stick': [0.1, 0.35, 0.1, 2200, (P, at) => { knock(P, at, 170, 88, 0.07, 0.6, [900, 1.6, 0.1, 0.9]); }],
    'barro-lid': [0.08, 0.6, 0.25, 5200, (P, at) => { knock(P, at, 620, 560, 0.09, 0.5, [2300, 2, 0.05, 0.7]); knock(P, at + 0.075, 700, 640, 0.06, 0.24); }],
    'barro-pinch': [0.055, 0.3, 0.08, 2600, (P, at) => { puff(P, at, about(520, 0.2), 1.6, 0.2, 1.2, about(820, 0.2)); }],
    'barro-stamp': [0.12, 0.35, 0.1, 1900, (P, at) => { knock(P, at, 145, 82, 0.09, 0.8, [600, 1, 0.12, 0.8]); }],
    'barro-dab': [0.05, 0.25, 0.1, 3600, (P, at) => { puff(P, at, about(1100, 0.2), 1.4, 0.12, 1.1, 700); }],
    'barro-brush': [0.022, 0.6, 0.08, 5200, (P, at, o) => { slide(P, at, 0.6, about(1900, 0.12), about(2300 + 400 * (o.speed || 0), 0.12), 0.9, 1); }],
    'barro-fire': [0.05, 0.5, 0.2, 3800, (P, at) => { for (let i = 0; i < 4; i++) puff(P, at + R() * 0.34, about(1500, 0.5), 2, 0.03, 0.4 + R() * 0.8); }],
    'barro-wood': [0.13, 0.4, 0.2, 3200, (P, at) => { knock(P, at, 310, 215, 0.06, 0.7, [1200, 1.4, 0.05, 0.6]); knock(P, at + 0.12, 260, 190, 0.05, 0.4); }],
    'barro-roar': [0.075, 1.5, 0.12, 1300, (P, at, o) => { slide(P, at, 1.5, 150, 210, 0.6, 1.3 * (o.power || 1)); slide(P, at, 1.5, 520, 460, 0.8, 0.35 * (o.power || 1)); }],
    'barro-slide': [0.06, 0.7, 0.2, 2600, (P, at) => { slide(P, at, 0.6, 420, 700, 0.9, 1.2); knock(P, at + 0.56, 240, 150, 0.06, 0.5); }],
    'barro-shut': [0.16, 0.7, 0.35, 1700, (P, at) => { knock(P, at, 105, 52, 0.16, 0.9, [500, 0.8, 0.14, 0.7]); knock(P, at + 0.09, 190, 120, 0.05, 0.3); }],
    'barro-open': [0.1, 1.1, 0.4, 3400, (P, at) => { slide(P, at, 0.9, 300, 620, 0.8, 1); for (let i = 0; i < 5; i++) knock(P, at + 0.4 + i * 0.12 + R() * 0.05, about(2300, 0.25), 2200, 0.05, 0.07); }]
  };
  for (const k in HANDS) { const [g, T, wet, cut, play] = HANDS[k]; A.EVENTS[k] = (bed, at, x, o) => { const P = bed.voice({ x, g, wet, cut }); play(P, at, o || {}); P.until(at + T + 0.4); }; }
  Object.assign(A.EVENTS, {
    'barro-in'(bed, at, x) { const P = bed.voice({ x, g: 0.09, wet: 0.2, cut: 3000 }); slide(P, at, 0.5, 520, 1300, 0.9, 1.1); P.until(at + 0.8); drops(bed, at, x, 5, 0.3, 0.09, 0.6); },
    'barro-dip'(bed, at, x) { const P = bed.voice({ x, g: 0.05, wet: 0.2, cut: 2600 }); slide(P, at, 0.6, 700, 420, 1.1, 1); P.until(at + 0.9); drops(bed, at, x, 3, 0.4, 0.05, 0.5); },
    'barro-drip'(bed, at, x) { drops(bed, at, x, 1, 0.04, 0.07, 1); },
    'barro-pour'(bed, at, x) { const P = bed.voice({ x, g: 0.035, wet: 0.2, cut: 4200 }); slide(P, at, 0.6, about(900, 0.1), about(1250, 0.1), 1.3, 1.1); P.until(at + 0.8); drops(bed, at, x, 4, 0.5, 0.035, 0.75); },
    'barro-buy'(bed, at, x) { const P = bed.voice({ x: 0.5, g: 0.06, wet: 0.3, cut: 9000 }); [1560, 2090, 1840, 2480].forEach((f, i) => knock(P, at + i * 0.07, about(f, 0.02), f * 0.98, 0.09, 0.45)); P.until(at + 0.9); }
  });
  // How loud each one is, weighed against each other: blows about as loud as a chess piece that lands, what lasts well below that
  const LOUD = { wheel: 0.85, wet: 5.53, sponge: 2.31, ball: 0.49, fall: 2.91, table: 4.32, press: 0.64, fold: 1.08, pop: 1.06, wire: 3.96, free: 1.39, air: 3.77, tick: 1.54, shave: 2.89, stick: 1.11, lid: 1.52, pinch: 4.83, stamp: 0.78, dab: 4.41, brush: 3.79, fire: 7.5, wood: 1.03, roar: 2.99, slide: 2.07, shut: 0.63, open: 2.75, dip: 3.33, drip: 1.97, pour: 2.54, buy: 2.07, 'in': 1.47 };
  if (A.LOUD) for (const k in LOUD) A.LOUD['barro-' + k] = LOUD[k];
})();
