/* ========================================
   UI / HOUSE SOUNDS
   What one hears while they cook, shower, play and call each other. All of it is
   calculated, like everything in js/ui/ambient-sound.js, and played with
   S.sound('sizzle', { x: 0..1, power }).
   ======================================== */

(function () {
  if (typeof AmbientSound === 'undefined') return;
  const A = AmbientSound, R = Math.random, between = (a, b) => a + (b - a) * R(), hz = n => 146.83 * Math.pow(2, n / 12);

  // One struck tone, one breath of noise, one tap. Everything below is made of these
  function ring(P, at, f, g, long, bright) { for (const [n, v, d] of [[1, 1, 1], [2.002, 0.4 * bright, 0.5], [3.01, 0.2 * bright, 0.3]]) { const a = P.gain(0, P.out); a.gain.setValueAtTime(0, at); a.gain.linearRampToValueAtTime(g * v, at + 0.006); a.gain.setTargetAtTime(0, at + 0.006, long * d / 4); P.osc('sine', f * n, a, at); } }
  function air(bed, at, x, g, from, to, T, q, wet) { const P = bed.voice({ x, g, wet: wet === undefined ? 0.3 : wet }), v = P.gain(0, P.out), f = P.filter('bandpass', from, q || 0.6, v); f.frequency.setValueAtTime(from, at); f.frequency.exponentialRampToValueAtTime(to, at + T); v.gain.setValueAtTime(0, at); v.gain.linearRampToValueAtTime(1, at + T * 0.25); v.gain.linearRampToValueAtTime(0, at + T); P.noise(f, at); P.until(at + T + 0.05); }
  const clampTo = (v, a, b) => v < a ? a : v > b ? b : v;
  const tap = (bed, at, x, g, speed, cut) => bed.sample('tap', at, { x, g, speed, wet: 0.3, cut });
  const tones = (bed, at, x, g, list, o) => { const P = bed.voice({ x, g, wet: o && o.wet || 0.6 }); let end = 0; for (const [t, n, long] of list) { ring(P, at + t, hz(n), 0.6, long || 1.2, o && o.bright || 0.5); end = Math.max(end, t + (long || 1.2)); } P.until(at + end + 0.3); };
  // Something like a voice, without words: a buzz through two openings of a mouth
  function mouth(bed, at, x, o) {
    const P = bed.voice({ x, g: o.g, wet: 0.45, cut: 3400 }), out = P.gain(0, P.out), a = P.filter('bandpass', o.a[0], 5, out), b = P.filter('bandpass', o.b[0], 7, P.gain(0.5, out)), low = P.filter('lowpass', 700, 0.4, P.gain(0.34, out)), T = o.long, f = o.f;
    for (const q of [a, b, low]) { const s = P.osc('sawtooth', f[0], q, at); f.forEach((v, i) => i ? s.frequency.linearRampToValueAtTime(v, at + T * i / (f.length - 1)) : s.frequency.setValueAtTime(v, at)); }
    a.frequency.setValueAtTime(o.a[0], at); a.frequency.linearRampToValueAtTime(o.a[1], at + T); b.frequency.setValueAtTime(o.b[0], at); b.frequency.linearRampToValueAtTime(o.b[1], at + T);
    out.gain.setValueAtTime(0, at); out.gain.linearRampToValueAtTime(1, at + T * 0.16); out.gain.linearRampToValueAtTime(0.7, at + T * 0.65); out.gain.linearRampToValueAtTime(0, at + T); P.until(at + T + 0.1);
  }
  const LINES = [[0, 4, 7, 4], [7, 9, 7, 4], [4, 7, 12, 9], [12, 9, 7]];

  Object.assign(A.EVENTS, {
    // Kitchen
    sizzle(bed, at, x) { air(bed, at, x, 0.03, 3600, 5200, between(1.6, 2.2), 0.5); for (let i = 0; i < 9; i++) bed.sample('crack', at + R() * 1.7, { x, g: 0.004 + 0.012 * R(), speed: between(1.4, 2.4), wet: 0.2, cut: 6500 }); },
    flip(bed, at, x) { air(bed, at, x, 0.03, 500, 1700, 0.28); },
    pour(bed, at, x) { air(bed, at, x, 0.03, 420, 1100, 1.5, 1.4); for (let i = 0; i < 5; i++) A.EVENTS.bubble(bed, at + 0.2 + i * 0.24, x, {}); },
    munch(bed, at, x) { for (let i = 0; i < 3; i++) { air(bed, at + i * 0.21, x, 0.022, 1500, 900, 0.09, 0.9, 0.15); } },
    fork(bed, at, x) { const P = bed.voice({ x, g: 0.014, wet: 0.5 }); ring(P, at, between(2500, 3100), 0.6, 0.3, 0.7); P.until(at + 0.5); },
    clink(bed, at, x) { const P = bed.voice({ x, g: 0.03, wet: 0.9 }); ring(P, at, 2093, 0.6, 1.4, 0.6); ring(P, at + 0.02, 2637, 0.4, 1.4, 0.6); P.until(at + 1.8); },
    match(bed, at, x) { air(bed, at, x, 0.035, 2600, 5200, 0.22, 0.6); air(bed, at + 0.18, x, 0.03, 900, 500, 0.7, 0.5); },
    fridge(bed, at, x) { tap(bed, at, x, 0.07, 0.6, 1200); air(bed, at + 0.05, x, 0.014, 180, 210, 2.4, 1.2); },
    // Water
    water(bed, at, x, o) { const p = o.power || 1; air(bed, at, x, 0.032 * p, 1900, 2300, 1.7, 0.35); for (let i = 0; i < 4 * p; i++) A.EVENTS.bubble(bed, at + R() * 1.4, x, {}); },
    steam(bed, at, x) { air(bed, at, x, 0.05, 1500, 4600, 1.4, 0.4, 0.5); },
    bubble(bed, at, x, o) { const P = bed.voice({ x, g: o.low ? 0.03 : 0.013, wet: 0.5 }), g = P.gain(0, P.out), f = o.low ? between(110, 190) : between(420, 900), s = P.osc('sine', f, g, at); s.frequency.setValueAtTime(f, at); s.frequency.exponentialRampToValueAtTime(f * 1.9, at + 0.09); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(1, at + 0.012); g.gain.linearRampToValueAtTime(0, at + (o.low ? 0.2 : 0.1)); P.until(at + 0.25); },
    splash(bed, at, x) { air(bed, at, x, 0.1, 900, 2600, 0.7, 0.35, 0.4); air(bed, at + 0.1, x, 0.05, 300, 180, 0.5, 0.5); for (let i = 0; i < 7; i++) A.EVENTS.bubble(bed, at + 0.25 + R() * 0.9, x, {}); },
    brush(bed, at, x) { for (let i = 0; i < 2; i++) air(bed, at + i * 0.16, x, 0.012, 3800, 3000, 0.12, 0.8, 0.1); },
    // Outside
    creak(bed, at, x, o) { bed.sample('creak', at, { x, g: 0.05 * (o.power || 1), speed: between(0.7, 0.95), wet: 0.35, cut: 1700 }); },
    breeze(bed, at, x) { air(bed, at, x, 0.035, 480, 900, 2.6, 0.5, 0.4); air(bed, at + 0.6, x, 0.014, 3200, 4200, 2, 0.5, 0.4); },
    leaves(bed, at, x) { for (let i = 0; i < 4; i++) air(bed, at + i * 0.22 + R() * 0.1, x + between(-0.1, 0.1), 0.016, 3000, 4800, between(0.3, 0.6), 0.6, 0.4); },
    twinkle(bed, at, x) { tones(bed, at, x, 0.018, [[0, 31, 1.4], [0.09, 36, 1.4], [0.2, 40, 2]]); },
    chirp(bed, at, x) { if (A.bird) A.bird(bed, at, ['tit', 'robin', 'trill'][R() * 3 | 0], 0.3, 1.2); else tones(bed, at, x, 0.014, [[0, 40, 0.2], [0.12, 43, 0.2]]); },
    // A telephone: what one hears while it rings on the other side, somebody answers, and it is put down
    ringing(bed, at, x) { const P = bed.voice({ x, g: 0.02, wet: 0.3, cut: 2600 }), g = P.gain(0, P.out); for (const f of [440, 480]) P.osc('sine', f, g, at); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(0.7, at + 0.05); g.gain.setValueAtTime(0.7, at + 0.85); g.gain.linearRampToValueAtTime(0, at + 0.95); P.until(at + 1.1); },
    dial(bed, at, x) { for (let i = 0; i < 6; i++) { const P = bed.voice({ x, g: 0.012, wet: 0.2 }), g = P.gain(0, P.out), k = R() * 3 | 0; for (const f of [[697, 1209], [770, 1336], [852, 1477]][k]) P.osc('sine', f, g, at + i * 0.1); g.gain.setValueAtTime(0, at + i * 0.1); g.gain.linearRampToValueAtTime(0.6, at + i * 0.1 + 0.01); g.gain.setValueAtTime(0.6, at + i * 0.1 + 0.06); g.gain.linearRampToValueAtTime(0, at + i * 0.1 + 0.075); P.until(at + i * 0.1 + 0.1); } },
    // Soft things
    sleep(bed, at, x) { air(bed, at, x, 0.018, 320, 560, 1.5, 0.6, 0.3); air(bed, at + 1.8, x, 0.015, 520, 260, 1.7, 0.6, 0.3); },
    cloth(bed, at, x) { for (let i = 0; i < 3; i++) air(bed, at + i * 0.17, x, 0.02, between(900, 1500), between(1800, 2600), 0.24, 0.5); },
    page(bed, at, x) { air(bed, at, x, 0.022, 1500, 4200, 0.3, 0.5, 0.2); tap(bed, at + 0.26, x, 0.018, 1.7, 3800); },
    piece(bed, at, x) { tap(bed, at, x, 0.055, 1.5, 3600); if (R() < 0.4) for (let i = 0; i < 4; i++) tap(bed, at + 0.3 + i * 0.07, x, 0.03, 1.8 + 0.2 * R(), 4200); },
    win(bed, at, x) { tones(bed, at, x, 0.03, [[0, 12], [0.13, 16], [0.26, 19], [0.42, 24, 2]]); },
    // The house goes to sleep: five low notes, slower and slower
    lull(bed, at, x) { tones(bed, at, x, 0.03, [[0, 7], [0.55, 4], [1.2, 0], [2.05, -5, 1.6], [3.2, 0, 2.6]]); },
    telly(bed, at, x) { const P = bed.voice({ x, g: 0.012, wet: 0.15, cut: 1500 }), line = LINES[R() * 4 | 0]; line.forEach((n, i) => ring(P, at + i * 0.24, hz(n + 5), 0.6, 0.7, 0.8)); P.until(at + 2); for (let i = 0; i < 4; i++) mouth(bed, at + 1.1 + i * between(0.16, 0.24), x, { g: 0.007, long: 0.15, f: [between(120, 210), between(110, 190)], a: [500, between(350, 700)], b: [1300, 1500] }); },
    // Music. n: 60 = the C in the middle. wait: so much later, exactly
    piano(bed, at, x, o) {
      at += o.wait || 0; const f = 440 * Math.pow(2, (o.n - 69) / 12), g = 0.05 * (o.power || 1), long = clampTo(3.4 - (o.n - 40) * 0.035, 0.9, 3.4), P = bed.voice({ x, g, wet: 0.6, cut: 5200 }), low = P.filter('lowpass', Math.min(5200, f * 7), 0.4, P.out); low.frequency.setValueAtTime(Math.min(5600, f * 8), at); low.frequency.exponentialRampToValueAtTime(Math.max(300, f * 2.4), at + long * 0.6);
      for (const [k, v, t] of [[1, 1, 1], [2.001, 0.5, 0.7], [3.004, 0.24, 0.5], [4.01, 0.12, 0.36], [5.02, 0.05, 0.25]]) for (const d of k < 3 ? [-0.0007, 0.0008] : [0]) { const e = P.gain(0, low); e.gain.setValueAtTime(0, at); e.gain.linearRampToValueAtTime(v * (k < 3 ? 0.55 : 1), at + 0.004); e.gain.setTargetAtTime(0, at + 0.004, long * t / 3.2); P.osc('sine', f * k * (1 + d), e, at); }
      const n = P.gain(0, P.out), b = P.filter('bandpass', 1900, 0.8, n); n.gain.setValueAtTime(0.12, at); n.gain.exponentialRampToValueAtTime(0.0008, at + 0.035); P.noise(b, at); P.until(at + long + 0.5);
    },
    string(bed, at, x, o) { at += o.wait || 0; const P = bed.voice({ x, g: 0.042 * (o.power || 1), wet: 0.5, cut: 4200 }), f = 440 * Math.pow(2, (o.n - 69) / 12); ring(P, at, f, 0.75, clampTo(3.2 - (o.n - 40) * 0.03, 1, 3.2), 1.1); P.until(at + 3); },
    sing(bed, at, x, o) { at += o.wait || 0; let f = 440 * Math.pow(2, (o.n - 69) / 12); if (!o.she) f /= 2; mouth(bed, at, x, { g: 0.02, long: Math.max(0.3, o.long || 0.5), f: [f * 0.985, f, f * 1.002, f], a: [480, 560], b: [980, 1120] }); },
    // Water on hot stones, and a film running through its machine
    hiss(bed, at, x) { air(bed, at, x, 0.075, 5200, 2600, 1.9, 0.5, 0.02); air(bed, at + 0.1, x, 0.03, 900, 500, 2.4, 0.6, 0.1); for (let i = 0; i < 5; i++) tap(bed, at + 0.2 + R() * 1.4, x, 0.014, 1.8, 4200); },
    whir(bed, at, x) { for (let i = 0; i < 14; i++) tap(bed, at + i * 0.125, x, 0.0075, 1.6 + 0.2 * (i % 2), 3000); },
    pen(bed, at, x) { for (let i = 0; i < 5; i++) air(bed, at + i * 0.13 + R() * 0.05, x, 0.011, 3300, 4300, between(0.06, 0.12), 1.2, 0.1); },
    // Voices without words
    hey(bed, at, x, o) { const s = o.she ? 1.62 : 1; mouth(bed, at, x, { g: o.soft ? 0.032 : 0.055, long: o.soft ? 0.3 : 0.42, f: o.soft ? [150 * s, 172 * s, 138 * s] : [158 * s, 214 * s, 196 * s], a: [o.soft ? 380 : 430, 560], b: [o.soft ? 900 : 2100, o.soft ? 1200 : 1850] }); },
    hum(bed, at, x, o) { const s = o.she ? 12 : 0, l = LINES[R() * 4 | 0]; let t = at; for (const n of l) { const f = hz(n + s - 3), d = between(0.34, 0.5); mouth(bed, t, x, { g: 0.018, long: d * 1.1, f: [f * 0.985, f, f], a: [260, 280], b: [900, 940] }); t += d; } },
    giggle(bed, at, x, o) { const s = o.she ? 330 : 205; for (let i = 0; i < 4; i++) mouth(bed, at + i * 0.13, x, { g: 0.02, long: 0.1, f: [s * (1.15 - i * 0.05), s * (1 - i * 0.05)], a: [620, 560], b: [1500, 1400] }); },
    yawn(bed, at, x, o) { const s = o.she ? 1.6 : 1; mouth(bed, at, x, { g: 0.022, long: 1.3, f: [130 * s, 190 * s, 150 * s, 100 * s], a: [450, 760], b: [1000, 1200] }); },
    cough(bed, at, x) { for (let i = 0; i < 2; i++) { air(bed, at + i * 0.28, x, 0.04, 900, 500, 0.14, 0.7, 0.2); } },
    clap(bed, at, x) { for (let i = 0; i < 9; i++) air(bed, at + i * 0.15 + between(-0.03, 0.03), x + between(-0.03, 0.03), 0.024, 1300, 1700, 0.05, 0.9, 0.5); },
    // A party: a paper horn that unrolls, and a breath over candles
    horn(bed, at, x) { const P = bed.voice({ x, g: 0.02, wet: 0.4, cut: 2600 }), f = P.filter('bandpass', 900, 1.1, P.gain(1, P.out)), g = P.gain(0, f), s = P.osc('sawtooth', 280, g, at), k = between(0.95, 1.12); s.frequency.setValueAtTime(250 * k, at); s.frequency.linearRampToValueAtTime(430 * k, at + 0.12); s.frequency.linearRampToValueAtTime(400 * k, at + 0.55); s.frequency.linearRampToValueAtTime(230 * k, at + 0.75); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(1, at + 0.05); g.gain.setValueAtTime(0.9, at + 0.55); g.gain.linearRampToValueAtTime(0, at + 0.76); P.until(at + 0.9); },
    puff(bed, at, x) { air(bed, at, x, 0.05, 700, 1500, 0.5, 0.5, 0.15); },
    // Calling
    bell(bed, at, x) { const P = bed.voice({ x, g: 0.034, wet: 1 }); for (let i = 0; i < 7; i++) ring(P, at + i * 0.11, i % 2 ? 1760 : 1568, 0.45, 0.9, 0.9); P.until(at + 2.4); },
    whistle(bed, at, x) { const P = bed.voice({ x, g: 0.026, wet: 0.7 }); for (const [t, a, b, d] of [[0, 1500, 2300, 0.2], [0.27, 1700, 2700, 0.16], [0.43, 2700, 1500, 0.24]]) { const g = P.gain(0, P.out), s = P.osc('sine', a, g, at + t); s.frequency.setValueAtTime(a, at + t); s.frequency.exponentialRampToValueAtTime(b, at + t + d); g.gain.setValueAtTime(0, at + t); g.gain.linearRampToValueAtTime(1, at + t + 0.03); g.gain.linearRampToValueAtTime(0, at + t + d); } P.until(at + 0.9); }
  });
  Object.assign(A.LOUD, { creak: 2.6, breeze: 2.4, leaves: 2.6, twinkle: 2.2, chirp: 2.2, ringing: 2.4, dial: 2.2, hiss: 2.2, whir: 2.6, piano: 2.4, string: 2.4, sing: 2.2, pen: 2.6, sizzle: 3, flip: 2.4, pour: 2.4, munch: 2.6, fork: 2.2, clink: 2, match: 2.4, fridge: 2.4, water: 2.6, steam: 2.4, bubble: 2.4, splash: 2.4, brush: 2.4, sleep: 2.6, cloth: 2.4, page: 2.6, piece: 2.6, win: 2, telly: 2.6, hey: 2.6, hum: 2.4, giggle: 2.4, yawn: 2.4, cough: 2.4, clap: 2.4, bell: 1.8, whistle: 1.8 });
  Object.assign(A.APART, { creak: 0.4, breeze: 3, leaves: 1.5, hiss: 0.6, whir: 1.2, piano: 1e-6, string: 1e-6, sing: 1e-6, pen: 1, sizzle: 1.1, water: 1.1, sleep: 3, telly: 2, hum: 2, hey: 0.3 });

  /* ---------- What the television and the cinema say (js/data/shows.js, js/data/films.js) ----------
     All of it a little muffled, as it comes out of a small loudspeaker. */

  // One tone that slides from one note to the next. list: [second, hz] ...
  function glide(bed, at, x, g, list, o) { o = o || {}; const P = bed.voice({ x, g, wet: o.wet === undefined ? 0.4 : o.wet, cut: o.cut || 3200 }), v = P.gain(0, P.out), T = list[list.length - 1][0], q = P.osc(o.wave || 'sine', list[0][1], v, at); q.frequency.setValueAtTime(list[0][1], at); for (const [t, f] of list.slice(1)) q.frequency.exponentialRampToValueAtTime(f, at + t); v.gain.setValueAtTime(0, at); v.gain.linearRampToValueAtTime(1, at + (o.in || Math.min(0.03, T * 0.3))); v.gain.setValueAtTime(1, at + T * 0.6); v.gain.linearRampToValueAtTime(0, at + T); P.until(at + T + 0.1); }
  Object.assign(A.EVENTS, {
    static(bed, at, x) { air(bed, at, x, 0.022, 2600, 3400, 0.4, 0.3, 0.05); },
    tock(bed, at, x) { tap(bed, at, x, 0.05, 1.05, 2400); },
    tap(bed, at, x) { tap(bed, at, x, 0.034, 0.75, 1500); },
    step(bed, at, x) { tap(bed, at, x, 0.026, 0.62, 900); },
    pop(bed, at, x) { glide(bed, at, x, 0.034, [[0, 330], [0.05, 720], [0.11, 640]]); },
    plop(bed, at, x) { glide(bed, at, x, 0.034, [[0, 520], [0.06, 230], [0.14, 380]]); },
    sip(bed, at, x) { air(bed, at, x, 0.02, 900, 2600, 0.42, 1.6, 0.1); tap(bed, at + 0.5, x, 0.012, 1.4, 2400); },
    stir(bed, at, x) { for (let i = 0; i < 5; i++) { const P = bed.voice({ x, g: 0.009, wet: 0.4 }); ring(P, at + i * 0.3 + R() * 0.04, 1450 + 180 * (i % 2), 0.6, 0.3, 0.6); P.until(at + i * 0.3 + 0.5); } },
    fizz(bed, at, x) { air(bed, at, x, 0.02, 4200, 1500, 0.7, 0.7, 0.2); glide(bed, at, x, 0.012, [[0, 620], [0.6, 190]]); },
    meow(bed, at, x) { const k = between(0.94, 1.1); mouth(bed, at, x, { g: 0.026, long: 0.62, f: [520 * k, 700 * k, 640 * k, 430 * k], a: [520, 900], b: [1900, 1300] }); },
    purr(bed, at, x) { const P = bed.voice({ x, g: 0.03, wet: 0.1, cut: 520 }), v = P.gain(0, P.out), m = P.gain(0.5, v), f = P.filter('lowpass', 300, 0.6, m), l = P.osc('sine', 23, P.gain(0.5, m.gain), at); P.noise(f, at); v.gain.setValueAtTime(0, at); v.gain.linearRampToValueAtTime(1, at + 0.3); v.gain.linearRampToValueAtTime(0.35, at + 0.95); v.gain.linearRampToValueAtTime(0.85, at + 1.3); v.gain.linearRampToValueAtTime(0, at + 2); P.until(at + 2.1); return l; },
    whimper(bed, at, x) { for (let i = 0; i < 2; i++) glide(bed, at + i * 0.36, x, 0.012, [[0, 640], [0.12, 760], [0.3, 540]], { wave: 'triangle' }); },
    hiccup(bed, at, x) { mouth(bed, at, x, { g: 0.03, long: 0.13, f: [280, 520, 430], a: [420, 520], b: [1400, 1500] }); },
    sneeze(bed, at, x) { mouth(bed, at, x, { g: 0.018, long: 0.34, f: [250, 330], a: [520, 680], b: [1300, 1500] }); air(bed, at + 0.42, x, 0.04, 2600, 1500, 0.24, 0.5, 0.2); },
    mumble(bed, at, x) { for (let i = 0; i < 5; i++) mouth(bed, at + i * 0.17 + R() * 0.03, x, { g: 0.012, long: 0.15, f: [between(170, 240), between(150, 220)], a: [between(380, 520), between(380, 640)], b: [1300, 1500] }); },
    cricket(bed, at, x) { const P = bed.voice({ x, g: 0.006, wet: 0.4 }), v = P.gain(0, P.out), f = between(3900, 4300); P.osc('sine', f, v, at); for (let i = 0; i < 6; i++) { const t = at + i * 0.075 + (i > 2 ? 0.16 : 0); v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(1, t + 0.012); v.gain.linearRampToValueAtTime(0, t + 0.045); } P.until(at + 0.75); },
    gull(bed, at, x) { for (let i = 0; i < 3; i++) glide(bed, at + i * 0.34, x, 0.009, [[0, 980], [0.09, 1480], [0.3, 1020]], { wave: 'triangle', wet: 0.8 }); },
    whale(bed, at, x) { glide(bed, at, x, 0.026, [[0, 150], [0.9, 240], [1.7, 200], [2.8, 330]], { wet: 1, in: 0.5 }); glide(bed, at + 0.3, x, 0.008, [[0, 300], [0.9, 482], [2.2, 610]], { wet: 1, in: 0.5 }); },
    foghorn(bed, at, x) { glide(bed, at, x, 0.034, [[0, 104], [0.2, 110], [1.7, 108]], { wave: 'triangle', cut: 620, wet: 0.8, in: 0.25 }); glide(bed, at, x, 0.02, [[0, 156], [0.2, 165], [1.7, 162]], { wave: 'triangle', cut: 620, wet: 0.8, in: 0.25 }); },
    toot(bed, at, x) { for (const [t, d] of [[0, 0.18], [0.26, 0.42]]) for (const f of [784, 988]) glide(bed, at + t, x, 0.011, [[0, f * 0.97], [0.04, f], [d, f * 0.98]], { wave: 'triangle' }); },
    chuff(bed, at, x) { air(bed, at, x, 0.02, 900, 500, 0.16, 0.6, 0.1); air(bed, at + 0.25, x, 0.013, 760, 460, 0.13, 0.6, 0.1); },
    rocket(bed, at, x) { air(bed, at, x, 0.05, 240, 620, 3.2, 0.4, 0.3); air(bed, at + 0.2, x, 0.02, 700, 1600, 3, 0.4, 0.3); },
    snow(bed, at, x) { for (let i = 0; i < 2; i++) air(bed, at + i * 0.3, x, 0.02, 1500, 2300, 0.18, 0.9, 0.1); },
    wind(bed, at, x) { air(bed, at, x, 0.03, 300, 620, 3, 0.9, 0.4); },
    slide(bed, at, x) { air(bed, at, x, 0.03, 800, 2200, 1.6, 0.5, 0.2); },
    waves(bed, at, x) { air(bed, at, x, 0.034, 420, 1300, 1.8, 0.4, 0.4); air(bed, at + 1.5, x, 0.022, 1700, 700, 2.2, 0.4, 0.4); },
    fire(bed, at, x) { for (let i = 0; i < 5; i++) bed.sample('crack', at + R() * 1.4, { x, g: 0.004 + 0.012 * R(), speed: between(0.8, 1.5), wet: 0.2, cut: 3800 }); }
  });
  for (const k of ['static', 'tock', 'tap', 'step', 'pop', 'plop', 'sip', 'stir', 'fizz', 'meow', 'purr', 'whimper', 'hiccup', 'sneeze', 'mumble', 'cricket', 'gull', 'whale', 'foghorn', 'toot', 'chuff', 'rocket', 'snow', 'wind', 'slide', 'waves', 'fire']) A.LOUD[k] = 2.2;
})();
