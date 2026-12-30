/* ========================================
   KITCHEN / SOUNDS
   What a kitchen sounds like when it is quiet around it: the knife that meets the board, an egg on the rim of
   a bowl, dough, oil, the little clock of the oven. Calculated like the rest (js/ui/ambient-sound.js); volume,
   mute and the music in front stay as they are.

     E.sound('k-chop', { of: 'cucumber', at: 0..1000 })   once. of: what it is, at: where on the table
     E.hold('k-fry', 0..1)                                for as long as it is asked for, every frame
   ======================================== */

(function () {
  if (typeof AmbientSound === 'undefined') return;
  const A = AmbientSound, R = Math.random, between = (a, b) => a + (b - a) * R(), about = (v, k) => v * (1 - k + 2 * k * R()), each = (list, v) => { const o = {}; for (const n of list.split(' ')) o[n] = v; return o; };

  /* ---------- What everything is made of ---------- */

  // Air and friction: one breath of noise through a filter. a: how it begins, d: how it goes, to: where the filter goes
  function burst(bed, at, x, o) {
    const P = bed.voice({ x, g: o.g, wet: o.wet === undefined ? 0.14 : o.wet }), v = P.gain(0, P.out), f = P.filter(o.type || 'bandpass', o.f, o.q || 0.8, v), a = o.a || 0.002, T = a + o.d; f.frequency.setValueAtTime(o.f, at); if (o.to) f.frequency.exponentialRampToValueAtTime(o.to, at + T);
    v.gain.setValueAtTime(0, at); v.gain.linearRampToValueAtTime(1, at + a); v.gain.setTargetAtTime(0, at + a, o.d / 3.4); P.noise(f, at); P.until(at + T * 1.7 + 0.04);
  }
  // Something struck: [pitch, how loud, how long], and it may slide from `from` times its pitch
  function struck(bed, at, x, g, list, o) {
    const P = bed.voice({ x, g, wet: o && o.wet !== undefined ? o.wet : 0.16, cut: o && o.cut }), far = o && o.off || 0; let end = 0;
    for (const [f, v, d] of list) { const a = P.gain(0, P.out), s = P.osc(o && o.wave || 'sine', f, a, at); if (o && o.from) { s.frequency.setValueAtTime(f * o.from, at); s.frequency.exponentialRampToValueAtTime(f, at + (o.slide || 0.04)); } a.gain.setValueAtTime(0, at); a.gain.linearRampToValueAtTime(v, at + 0.002 + far); a.gain.setTargetAtTime(0, at + 0.003 + far, d); end = Math.max(end, d); } P.until(at + end * 6 + 0.05);
  }
  // Many tiny breaks in one breath: what is crisp
  function crunch(bed, at, x, o) {
    const P = bed.voice({ x, g: o.g, wet: o.wet === undefined ? 0.12 : o.wet }), v = P.gain(0, P.out), f = P.filter(o.type || 'bandpass', o.f, o.q || 0.7, v); let t = at; v.gain.setValueAtTime(0, at);
    for (let i = 0; i < o.n; i++) { const k = between(0.35, 1) * (1 - 0.4 * i / o.n), d = o.long / o.n; v.gain.setValueAtTime(k, t); v.gain.exponentialRampToValueAtTime(0.02, t + Math.min(d * 0.8, 0.03)); t += d * between(0.6, 1.4); } v.gain.setValueAtTime(0, t + 0.01); P.noise(f, at); P.until(t + 0.05);
  }
  const wood = (bed, at, x, g, k) => { k = about(k || 1, 0.04); bed.sample('tap', at, { x, g: g * 0.8, speed: 1.05 * k, wet: 0.14, cut: 3800 }); struck(bed, at, x, g, [[176 * k, 1, 0.045], [392 * k, 0.55, 0.028], [905 * k, 0.2, 0.012]], { from: 1.14, cut: 2800 }); };
  const plate = (bed, at, x, g, k) => { k = about(k || 1, 0.03); struck(bed, at, x, g, [[1720 * k, 1, 0.07], [2660 * k, 0.55, 0.05], [4310 * k, 0.3, 0.025]], { wet: 0.3 }); burst(bed, at, x, { f: 900, g: g * 0.9, d: 0.03 }); };
  const metal = (bed, at, x, g, k) => { k = about(k || 1, 0.02); struck(bed, at, x, g, [[587 * k, 1, 0.16], [1440 * k, 0.7, 0.12], [2310 * k, 0.45, 0.09], [3860 * k, 0.3, 0.05]], { wet: 0.32 }); burst(bed, at, x, { f: 2200, g: g * 1.4, d: 0.03 }); };
  const thud = (bed, at, x, g, f, d) => { struck(bed, at, x, g, [[f || 104, 1, d || 0.06]], { from: 1.6, slide: 0.05, cut: 900 }); burst(bed, at, x, { type: 'lowpass', f: 520, g: g * 0.9, d: 0.07 }); };
  // Wet and soft: a filter with a narrow mouth that opens or closes
  const squelch = (bed, at, x, g, f, to, d) => burst(bed, at, x, { f, to, q: 4.5, a: 0.012, d: d || 0.09, g: g * 2.2 });
  const drop = (bed, at, x, g, f, up) => struck(bed, at, x, g, [[f, 1, 0.045]], { from: 1 / (up || 1.7), slide: 0.07, wet: 0.24 });

  /* ---------- What it is ---------- */

  // How something feels under the knife
  const CUT = Object.assign(each('cucumber onion pickle jalapeno scallion pepper', 'crisp'), each('potato criolla camote yuca corn', 'firm'), each('cilantro lettuce', 'leaf'), each('tomato avocado sausage chorizo plantain slab mango', 'soft'), each('salmon tuna fillet eel shrimp', 'fish'), { roll: 'roll' });
  // ... and when it is put down
  const PUT = Object.assign(each('bun bread half round cup cake donut disc arepa pandebono slab brownie taco tortilla ring lump cupcakes oblea onion-burger', 'bread'), each('lettuce basil cilantro nori', 'leaf'), each('patty beef chicken ground bacon-row bacon-bit chorizo sausage sausage-long morcilla ham-bit pepperoni ebi crab shrimp', 'meat'), each('cheese white-cheese tomato-slice avocado-slice avocado-row fillet strip onion-slab strawberry pineapple-ring pineapple-bit mushroom-bit mushroom-row swirl icecream yolk pasta-sheet shred', 'wet'), each('fries totopo tempura patacon tajada tajadas cookies cookie-bit chicharron papita-row onion-ring chip gratin bunuelo', 'crisp'), each('maki nigiri onigiri rice ball temaki', 'rice'), each('coin cube cube-onion olive-bit pickle-bit kernels beans strip-green bar heart-bit guava-bit cherry mallow-bit banana-bit pepper-bit criolla corn', 'bit'), each('ladyfinger pickles', 'dry'));
  const LAND = {
    bread(b, at, x) { burst(b, at, x, { type: 'lowpass', f: 620, g: 0.07, d: 0.08 }); struck(b, at, x, 0.03, [[128, 1, 0.04]], { from: 1.3, cut: 700 }); },
    leaf(b, at, x) { crunch(b, at, x, { f: 4600, g: 0.1, n: 9, long: 0.16 }); },
    meat(b, at, x) { burst(b, at, x, { type: 'lowpass', f: 1100, g: 0.085, d: 0.055 }); thud(b, at, x, 0.04, 112, 0.045); },
    wet(b, at, x) { squelch(b, at, x, 0.05, 900, 480, 0.08); burst(b, at, x, { type: 'lowpass', f: 700, g: 0.075, d: 0.05 }); },
    crisp(b, at, x) { crunch(b, at, x, { f: 3100, g: 0.06, n: 5, long: 0.07 }); plate(b, at + 0.01, x, 0.008); },
    rice(b, at, x) { burst(b, at, x, { type: 'lowpass', f: 820, g: 0.055, d: 0.05 }); squelch(b, at + 0.012, x, 0.012, 1500, 900, 0.05); },
    bit(b, at, x) { b.sample('tap', at, { x, g: 0.05, speed: between(1.5, 2.1), wet: 0.14, cut: 4200 }); },
    dry(b, at, x) { crunch(b, at, x, { f: 2300, g: 0.045, n: 4, long: 0.05 }); }
  };

  /* ---------- Once ---------- */

  const S = {
    // In her hand; and back on the table
    'k-take'(b, at, x) { burst(b, at, x, { f: 1300, to: 2100, g: 0.03, a: 0.02, d: 0.06 }); b.sample('tap', at, { x, g: 0.05, speed: 1.7, wet: 0.12, cut: 3000 }); },
    'k-knife'(b, at, x) { struck(b, at, x, 0.007, [[2730, 1, 0.12], [4120, 0.6, 0.09], [6050, 0.3, 0.05]], { wet: 0.3 }); burst(b, at, x, { f: 5200, to: 7600, q: 1.4, g: 0.012, a: 0.05, d: 0.09 }); },
    // Through, and on the board
    'k-chop'(b, at, x, o) {
      const k = CUT[o.of] || 'soft', j = at + 0.018; if (k === 'crisp') { crunch(b, at, x, { f: 2700, g: 0.11, n: 5, long: 0.05 }); wood(b, j, x, 0.075, 1.05); } else if (k === 'firm') { crunch(b, at, x, { f: 1350, g: 0.12, n: 4, long: 0.045 }); wood(b, j, x, 0.095, 0.86); } else if (k === 'leaf') { crunch(b, at, x, { f: 4300, g: 0.07, n: 10, long: 0.12 }); wood(b, j + 0.02, x, 0.055, 1.12); }
      else if (k === 'fish') { squelch(b, at, x, 0.014, 1300, 700, 0.07); wood(b, j + 0.02, x, 0.045, 0.94); } else if (k === 'roll') { crunch(b, at, x, { f: 3600, g: 0.055, n: 6, long: 0.05 }); squelch(b, at + 0.02, x, 0.012, 1000, 620, 0.06); wood(b, j + 0.03, x, 0.055, 0.98); } else { squelch(b, at, x, 0.024, 1000, 520, 0.08); wood(b, j + 0.01, x, 0.06, 0.95); }
    },
    // The pieces fall over
    'k-fall'(b, at, x, o) { const n = Math.min(7, o.n || 4); for (let i = 0; i < n; i++) b.sample('tap', at + i * 0.055 + R() * 0.03, { x: Math.min(1, Math.max(0, x + (i / n - 0.5) * 0.16)), g: between(0.05, 0.1), speed: between(1.05, 1.5), wet: 0.16, cut: 2600 }); },
    'k-open'(b, at, x) { squelch(b, at, x, 0.12, 420, 1300, 0.26); crunch(b, at, x, { f: 1500, g: 0.05, n: 8, long: 0.22 }); },
    'k-seed'(b, at, x) { squelch(b, at, x, 0.03, 700, 1700, 0.07); drop(b, at + 0.05, x, 0.03, 520, 2.1); wood(b, at + 0.3, x, 0.04, 1.3); },
    // An egg: twice on the rim, then it opens
    'k-crack'(b, at, x) { crunch(b, at, x, { f: 3500, g: 0.13, n: 3, long: 0.026 }); struck(b, at, x, 0.03, [[1180, 1, 0.012], [2350, 0.4, 0.02]], { wet: 0.22 }); },
    'k-break'(b, at, x) { crunch(b, at, x, { f: 3900, g: 0.17, n: 8, long: 0.15 }); squelch(b, at + 0.08, x, 0.014, 800, 1400, 0.1); },
    'k-yolk'(b, at, x) { squelch(b, at, x, 0.034, 900, 380, 0.1); thud(b, at + 0.01, x, 0.04, 140, 0.04); drop(b, at + 0.05, x, 0.016, 480); },
    // Into something soft
    'k-plop'(b, at, x, o) { if (o.of && PUT[o.of] === 'leaf') { LAND.leaf(b, at, x); return; } thud(b, at, x, 0.05, about(132, 0.12), 0.045); squelch(b, at + 0.01, x, 0.018, about(760, 0.15), 420, 0.08); drop(b, at + 0.05, x, 0.012, about(560, 0.2)); },
    'k-scoop'(b, at, x) { squelch(b, at, x, 0.07, 520, 1100, 0.14); burst(b, at, x, { type: 'lowpass', f: 900, g: 0.03, a: 0.03, d: 0.1 }); },
    'k-set'(b, at, x, o) { LAND[PUT[o.of] || 'bit'](b, at, x); if (/plate|platter|dish|boat/.test(o.on || '')) plate(b, at + 0.006, x, 0.007); else if (/tray|pan$|comal/.test(o.on || '')) metal(b, at + 0.004, x, 0.004, 1.2); },
    'k-plate'(b, at, x) { plate(b, at, x, 0.02); },
    'k-wood'(b, at, x) { wood(b, at, x, 0.05, 1.1); },
    // Dough
    'k-dough'(b, at, x) { thud(b, at, x, 0.07, 88, 0.075); burst(b, at, x, { type: 'lowpass', f: 1300, g: 0.075, d: 0.06 }); },
    'k-push'(b, at, x) { squelch(b, at, x, 0.05, 340, 620, 0.22); burst(b, at, x, { type: 'lowpass', f: 480, g: 0.17, a: 0.05, d: 0.16 }); },
    'k-pinch'(b, at, x) { squelch(b, at, x, 0.05, about(900, 0.12), 620, 0.05); burst(b, at, x, { type: 'lowpass', f: 700, g: 0.11, d: 0.04 }); },
    'k-pat'(b, at, x) { burst(b, at, x, { type: 'lowpass', f: 900, g: 0.07, d: 0.05 }); struck(b, at, x, 0.03, [[150, 1, 0.03]], { from: 1.4, cut: 900 }); },
    'k-press'(b, at, x) { b.sample('creak', at, { x, g: 0.05, speed: 1.2, wet: 0.2, cut: 2200 }); crunch(b, at + 0.12, x, { f: 1900, g: 0.07, n: 6, long: 0.11 }); wood(b, at + 0.24, x, 0.05, 0.8); },
    'k-fold'(b, at, x) { crunch(b, at, x, { f: 2900, g: 0.09, n: 12, long: 0.22 }); burst(b, at, x, { f: 1500, to: 2400, g: 0.016, a: 0.06, d: 0.14 }); },
    'k-pop'(b, at, x) { drop(b, at, x, 0.034, about(620, 0.1), 1.9); burst(b, at, x, { f: 1800, g: 0.02, d: 0.02 }); },
    // Fire and oil
    'k-hot'(b, at, x, o) { burst(b, at, x, { type: 'highpass', f: 2900, g: o.deep ? 0.05 : 0.04, a: 0.03, d: 0.75, wet: 0.2 }); if (o.deep) for (let i = 0; i < 3; i++) drop(b, at + 0.05 + R() * 0.3, x, 0.014, between(380, 760)); for (let i = 0; i < 5; i++) b.sample('crack', at + 0.05 + R() * 0.6, { x, g: between(0.006, 0.02), speed: between(1.3, 2.2), wet: 0.16, cut: 6800 }); },
    'k-flip'(b, at, x) { metal(b, at, x, 0.006, 1.3); burst(b, at + 0.04, x, { f: 620, to: 1500, q: 0.9, g: 0.04, a: 0.1, d: 0.14 }); burst(b, at + 0.5, x, { type: 'lowpass', f: 1000, g: 0.06, d: 0.05 }); },
    'k-dip'(b, at, x) { drop(b, at, x, 0.04, 330, 2.2); squelch(b, at + 0.02, x, 0.022, 500, 1000, 0.13); drop(b, at + 0.14, x, 0.014, 620); },
    'k-squeeze'(b, at, x) { squelch(b, at, x, 0.08, 1100, 420, 0.18); crunch(b, at + 0.04, x, { f: 1600, g: 0.1, n: 5, long: 0.1 }); },
    // The oven: a heavy little door on springs, a tray on its rails, a clock and a bell
    'k-oven-open'(b, at, x) { struck(b, at, x, 0.02, [[310, 1, 0.03], [820, 0.5, 0.02]], { cut: 2400 }); b.sample('creak', at + 0.05, { x, g: 0.07, speed: 1.35, wet: 0.24, cut: 2600 }); burst(b, at + 0.1, x, { type: 'lowpass', f: 420, to: 900, g: 0.05, a: 0.14, d: 0.4 }); metal(b, at + 0.32, x, 0.008, 0.7); },
    'k-oven-shut'(b, at, x) { b.sample('creak', at, { x, g: 0.045, speed: 1.5, wet: 0.2, cut: 2400 }); thud(b, at + 0.2, x, 0.075, 78, 0.07); metal(b, at + 0.2, x, 0.009, 0.62); },
    'k-tray'(b, at, x) { burst(b, at, x, { f: 1900, to: 2700, q: 1.6, g: 0.03, a: 0.08, d: 0.2 }); metal(b, at + 0.22, x, 0.013); },
    'k-tick'(b, at, x, o) { struck(b, at, x, 0.017, [[o.odd ? 1850 : 2280, 1, 0.006], [o.odd ? 3300 : 3900, 0.5, 0.004]], { wet: 0.2 }); },
    'k-ding'(b, at, x) { struck(b, at, x, 0.04, [[2349, 1, 0.42], [4712, 0.35, 0.22], [7080, 0.14, 0.1]], { wet: 0.5 }); struck(b, at + 0.16, x, 0.034, [[2349, 1, 0.5], [4712, 0.3, 0.24]], { wet: 0.5 }); },
    'k-lid'(b, at, x) { struck(b, at, x, 0.02, [[760, 1, 0.014], [1580, 0.7, 0.01]], { wet: 0.12 }); burst(b, at, x, { f: 2600, g: 0.03, d: 0.02 }); struck(b, at + 0.09, x, 0.018, [[640, 1, 0.016]], {}); },
    // On the table, in front of both
    'k-serve'(b, at, x) { thud(b, at, x, 0.07, 96, 0.05); plate(b, at + 0.004, x, 0.03, 0.72); plate(b, at + 0.09, x, 0.008, 0.76); [[0.16, 1174.7], [0.26, 1480], [0.36, 1762], [0.5, 2349]].forEach(([t, f]) => struck(b, at + t, x, 0.02, [[f, 1, 0.3], [f * 2.01, 0.22, 0.16]], { wet: 0.5 })); }
  };
  for (const k in S) { A.EVENTS[k] = S[k]; A.LOUD[k] = 1.7; } A.APART['k-hot'] = 0.12; A.APART['k-set'] = 0.05;

  /* ---------- As long as it lasts ---------- */

  // Noise through one filter; to(level) may open the filter while it gets louder
  const wind = (type, f, q, more) => (P, out) => { const n = P.filter(type, f, q, out); P.noise(n); if (more) more(P, out, n); return (k, now) => n.frequency.setTargetAtTime(f * (0.82 + 0.3 * k), now, 0.05); };
  // The same, trembling: f times a second
  const shaking = (wave, f, k, of) => (P, out) => { const v = P.gain(1 - k, out); P.osc(wave, f, P.gain(k, v.gain)); return of(P, v); };
  const clicks = (name, g, lo, hi, cut) => (b, at, x, k) => b.sample(name, at, { x, g: g * between(0.35, 1) * (0.5 + 0.5 * k), speed: between(lo, hi), wet: 0.14, cut }), blub = (g, lo, hi) => (b, at, x, k) => { b.sample('plip', at, { x, g: g * between(0.4, 1) * (0.5 + 0.5 * k), speed: between(lo, hi), wet: 0.2, cut: 3200 }); };
  const H = {
    'k-flame': { g: 0.026, build: wind('lowpass', 460, 0.5), rate: 1.6, grain: clicks('crack', 0.004, 0.5, 0.8, 1600) },
    'k-fry': { g: 0.02, build: wind('bandpass', 5200, 0.4), rate: 13, grain: clicks('crack', 0.017, 1.2, 2.5, 7000) },
    'k-deep': { g: 0.022, build: wind('bandpass', 3000, 0.35), rate: 17, grain(b, at, x, k) { if (R() < 0.6) blub(0.02, 0.8, 1.7)(b, at, x, k); else clicks('crack', 0.012, 1.4, 2.4, 6400)(b, at, x, k); } },
    'k-boil': { g: 0.034, build: wind('lowpass', 360, 0.7), rate: 10, grain: blub(0.034, 0.32, 0.75) },
    'k-oven': { g: 0.03, build: wind('lowpass', 210, 0.8, (P, out) => { P.osc('sine', 98, P.gain(0.2, out)); }) },
    // Under the knife, by what is cut
    'k-slice-crisp': { g: 0.06, build: wind('bandpass', 2700, 0.9), rate: 26, grain: clicks('crack', 0.03, 0.9, 1.5, 5200) }, 'k-slice-firm': { g: 0.07, build: wind('bandpass', 1250, 0.9), rate: 20, grain: clicks('crack', 0.034, 0.5, 0.9, 3000) }, 'k-slice-leaf': { g: 0.05, build: wind('bandpass', 4300, 0.8), rate: 34, grain: clicks('crack', 0.026, 1.4, 2.3, 7000) },
    'k-slice-soft': { g: 0.07, build: wind('bandpass', 780, 1.6) }, 'k-slice-fish': { g: 0.04, build: wind('bandpass', 1050, 1.3) }, 'k-slice-roll': { g: 0.045, build: wind('bandpass', 1900, 1), rate: 16, grain: clicks('crack', 0.022, 1.1, 1.8, 5600) },
    // In the bowl
    'k-stir': { g: 0.05, build: wind('bandpass', 560, 1.3), rate: 2.4, grain: clicks('tap', 0.05, 1.1, 1.5, 2400) },
    'k-whisk': { g: 0.032, build: wind('bandpass', 2100, 0.8), rate: 8, grain(b, at, x, k) { struck(b, at, x, 0.006 * k * between(0.4, 1), [[about(3150, 0.05), 1, 0.03], [about(4980, 0.05), 0.5, 0.02]], { wet: 0.2 }); } },
    'k-stream': { g: 0.036, build: wind('bandpass', 1150, 0.7), rate: 15, grain: blub(0.03, 0.6, 1.5) }, 'k-thick': { g: 0.07, build: wind('lowpass', 520, 1.2), rate: 5, grain: blub(0.028, 0.35, 0.6) }, 'k-drip': { g: 0.024, build: wind('bandpass', 1900, 0.8), rate: 11, grain: blub(0.034, 1.1, 2) },
    'k-dust': { g: 0.022, build: wind('highpass', 5200, 0.5), rate: 24, grain: clicks('crack', 0.008, 2.2, 3.6, 9000) }, 'k-herb': { g: 0.02, build: wind('bandpass', 4200, 0.7), rate: 15, grain: clicks('crack', 0.013, 0.9, 1.6, 6000) },
    'k-motor': { g: 0.022, wet: 0.2, build(P, out) { const low = P.filter('lowpass', 1500, 0.8, out), a = P.osc('sawtooth', 70, P.gain(0.3, low)), c = P.osc('sawtooth', 141, P.gain(0.22, low)), n = P.filter('bandpass', 2100, 0.7, P.gain(0.9, out)); P.noise(n); return (k, now) => { a.frequency.setTargetAtTime(66 + 62 * k, now, 0.14); c.frequency.setTargetAtTime(133 + 125 * k, now, 0.14); low.frequency.setTargetAtTime(700 + 1000 * k, now, 0.1); }; }, rate: 7, grain: clicks('tap', 0.05, 0.7, 1.3, 1800) },
    // On the board and on the plate
    'k-roll': { g: 0.09, build: wind('lowpass', 250, 1), rate: 3, grain: clicks('tap', 0.024, 0.55, 0.8, 900) }, 'k-smear': { g: 0.045, build: wind('bandpass', 900, 1.5) }, 'k-rice': { g: 0.03, build: wind('bandpass', 1500, 0.9), rate: 18, grain: clicks('tap', 0.026, 1.6, 2.4, 3600) }, 'k-rub': { g: 0.034, build: wind('bandpass', 1500, 0.8) },
    'k-squirt': { g: 0.12, build: shaking('sine', 19, 0.35, wind('bandpass', 520, 4)) }, 'k-mat': { g: 0.026, build: wind('bandpass', 1500, 0.9), rate: 21, grain: clicks('crack', 0.02, 0.8, 1.3, 4600) },
    'k-grate': { g: 0.06, build: shaking('square', 33, 0.45, wind('bandpass', 2700, 1.4)), rate: 9, grain: clicks('crack', 0.022, 0.8, 1.4, 5000) }
  };
  for (const k in H) A.HOLDS[k] = Object.assign({ wet: 0.12 }, H[k], { g: H[k].g * 2.8 });
  // The way something sounds under the knife
  A.underKnife = of => 'k-slice-' + (CUT[of] || 'soft');
})();
