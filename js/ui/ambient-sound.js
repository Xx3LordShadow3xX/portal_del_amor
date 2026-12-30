/* ========================================
   UI / AMBIENT SOUND
   Every weather sounds like the place it shows: rain on an umbrella, a wind
   over snow, crickets around a lake. All of it is calculated here with Web
   Audio while it plays; there are no recordings.

   How it is put together
     Studio   the desk: raw material (noise, drops, chirps, a small room to
              echo in), a master volume, and whatever is playing right now
     Patch    a handful of audio nodes that are born and thrown away together
     BEDS     one lasting background per weather. It follows the wind and the
              night of its scene
     EVENTS   single sounds that scenes ask for with S.sound('thunder', {...})
     HOLDS    what goes on for as long as somebody does it: A.hold('k-fry', 0..1), asked for every
              frame. It fades by itself as soon as nobody asks any more
     control  the round button next to the weather button

   Rules it keeps
     · nothing sounds, and no AudioContext exists, before her first click
     · it lies far under the music and steps further back while a song plays
     · it never touches the music's own <audio> element
     · no timers: everything is scheduled from the stage's clock, a quarter of
       a second ahead, so a slow frame cannot make it stumble
     · it sleeps while muted and while the page is hidden
   ======================================== */

const AmbientSound = (function () {
  const { Noise, clamp, lerp, smooth } = WOL;
  const R = Math.random, between = (a, b) => a + (b - a) * R(), pick = list => list[R() * list.length | 0];

  const FADE = 1.4;            // seconds, the same as the picture's dissolve
  const AHEAD = 0.25;          // seconds that sounds are scheduled in advance
  const DUCK = 0.56;           // share left while a song plays
  const NORMAL = 0.6;          // where the slider starts

  /* Everything with a pitch comes from this one scale (D, E, F sharp, A, B in
     pure tuning): any two notes sound well together, and it stays gentle
     under a song in another key. */
  const SCALE = [1, 9 / 8, 5 / 4, 3 / 2, 5 / 3];
  const tone = n => 146.83 * Math.pow(2, Math.floor(n / 5)) * SCALE[((n % 5) + 5) % 5];     // 0 = the D below middle C

  /* ---------- Raw material, made once, a little per frame ---------- */

  // Something struck once: a tone of f Hz that dies away by `fall` per second. Two multiplications a sample
  function ringing(f, fall, rate) {
    const w = f * 6.2832 / rate, d = Math.exp(-fall / rate), c = 2 * d * Math.cos(w), e = d * d;
    let a = 0, b = -Math.sin(w) / d;
    return () => { const v = c * a - e * b; b = a; a = v; return v; };
  }

  function* material(studio) {
    const { ctx, stock } = studio, rate = ctx.sampleRate;
    let s = 0x2545f491;
    const white = () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return s / 2147483648; };
    const sheet = (seconds, channels) => ctx.createBuffer(channels || 1, Math.round(seconds * rate), rate);
    // A short mono sound from a function of time
    const short = (seconds, fn) => {
      const b = sheet(seconds), d = b.getChannelData(0), n = d.length, soft = rate * 0.004;
      for (let i = 0; i < n; i++) d[i] = fn(i / rate, i) * Math.min(1, (n - 1 - i) / soft);
      return b;
    };
    function* several(name, n, make) { stock[name] = []; for (let k = 0; k < n; k++) { stock[name].push(make(k)); yield; } }

    const noise = stock.noise = sheet(7.3, 2);
    for (let c = 0; c < 2; c++) { const d = noise.getChannelData(c); for (let i = 0; i < d.length; i++) { d[i] = white() * 0.6; if (!(i & 8191)) yield; } }

    // Rain close by: over a thousand tiny taps, no two alike, on a loop without a seam
    const patter = stock.patter = sheet(5.9, 2), PL = patter.getChannelData(0), PR = patter.getChannelData(1), len = PL.length;
    for (let k = 0; k < 1500; k++) {
      const n = 60 + R() * R() * 420 | 0, a = 0.05 + 0.75 * Math.pow(R(), 5), side = R(), ring = ringing(between(900, 5200), 5 / n * rate, rate);
      for (let i = 0, j = R() * len | 0; i < n; i++, j = j + 1 < len ? j + 1 : 0) {
        const v = (ring() * 0.6 + white() * 0.35 * (1 - i / n)) * a * (i < 8 ? i / 8 : 1);
        PL[j] += v * (1 - side * 0.8); PR[j] += v * (0.2 + side * 0.8);
      }
      if (!(k & 63)) yield;
    }

    // A drop into water is a bubble that rings and rises in pitch
    yield* several('plip', 7, () => {
      const f = between(620, 1500), up = between(0.35, 1.1), T = between(0.07, 0.15); let p = 0;
      return short(T, t => { p += f * (1 + up * t / T) * 6.283 / rate; return Math.sin(p) * Math.min(1, t / 0.003) * Math.exp(-t / T * 4.6) * 0.8; });
    });
    // ... and one on the cloth of an umbrella is a soft, dull knock
    yield* several('tap', 7, () => {
      const f = between(260, 640), T = between(0.035, 0.06); let low = 0;
      return short(T, t => { low += (white() - low) * 0.22; return (Math.sin(t * f * 6.283) * 0.5 + low * 0.9) * Math.min(1, t / 0.0015) * Math.exp(-t / T * 5.5); });
    });
    yield* several('crack', 7, () => {
      const f = between(900, 3400), T = between(0.012, 0.04); let low = 0;
      return short(T, t => { low += (white() - low) * 0.5; return (low + Math.sin(t * f * 6.283) * 0.4) * Math.min(1, t / 0.0008) * Math.exp(-t / T * 6) * 0.9; });
    });
    // Sleigh bells: a bunch of tiny brass balls that do not all move at once
    yield* several('jingle', 4, () => {
      const bells = Array.from({ length: 9 }, () => ({ ring: ringing(between(2300, 6400), between(7, 20), rate), at: Math.pow(R(), 1.6) * 0.09, a: between(0.3, 1) }));
      return short(0.5, t => {
        let v = 0;
        for (const b of bells) if (t > b.at) v += b.ring() * b.a;
        return v * 0.12;
      });
    });
    // One chirp of a cricket: three to five strokes of the wing
    yield* several('chirp', 3, k => {
      const strokes = 3 + k, f = 4150 + strokes * 110, one = 0.017, gap = 0.031;
      return short(gap * strokes + 0.02, t => {
        const k = Math.floor(t / gap), u = t - k * gap;
        if (k >= strokes || u > one) return 0;
        const e = Math.sin(u / one * Math.PI);
        return Math.sin(t * f * 6.283) * e * e * (0.55 + 0.45 * (k + 1) / strokes);
      });
    });
    // Old wood under a little weight: uneven grains through two resonances
    yield* several('creak', 3, () => {
      let next = 0, a1 = 0, a2 = 0, b1 = 0, b2 = 0; const T = between(0.3, 0.5), base = between(48, 80);
      const wa = 2 * Math.cos(between(420, 620) * 6.283 / rate) * 0.996, wb = 2 * Math.cos(between(980, 1350) * 6.283 / rate) * 0.994;
      return short(T, t => {
        let x = 0;
        if (t >= next) { x = 1; next = t + 1 / (base * (1 + 0.7 * Math.sin(t / T * 3)) * between(0.75, 1.3)); }
        const a = x + wa * a1 - 0.992 * a2, b = x + wb * b1 - 0.988 * b2; a2 = a1; a1 = a; b2 = b1; b1 = b;
        return (a * 0.05 + b * 0.02) * Math.sin(t / T * Math.PI);
      });
    });

    // The room: a second and a half of open air
    const room = sheet(1.9, 2);
    for (let c = 0; c < 2; c++) {
      const d = room.getChannelData(c), fall = Math.exp(-3.4 / rate), dull = Math.exp(-2.4 / rate); let low = 0, level = 1, open = 0.5;
      for (let i = 0; i < d.length; i++) {
        const t = i / rate;
        low += (white() - low) * (open + 0.06);                            // the echo gets duller as it fades
        level *= fall; open *= dull;
        d[i] = low * level * Math.min(1, t / 0.012, (1.9 - t) * 8);
        if (!(i & 8191)) yield;
      }
    }
    studio.room.buffer = room;
  }

  /* ---------- Patches ---------- */

  class Patch {
    constructor(studio) {
      this.studio = studio; this.nodes = []; this.sources = []; this.end = Infinity;
      studio.patches.add(this);
    }
    keep(node) { this.nodes.push(node); this.studio.count++; return node; }
    gain(v, to) { const g = this.keep(this.studio.ctx.createGain()); g.gain.value = v; if (to) g.connect(to); return g; }
    filter(type, f, q, to) {
      const n = this.keep(this.studio.ctx.createBiquadFilter());
      n.type = type; n.frequency.value = f; n.Q.value = q; if (to) n.connect(to);
      return n;
    }
    // x: 0 left edge of the screen .. 1 right edge
    pan(x, to) {
      const { ctx } = this.studio;
      if (!ctx.createStereoPanner) return this.gain(1, to);
      const n = this.keep(ctx.createStereoPanner()); n.pan.value = side(x); if (to) n.connect(to);
      return n;
    }
    source(buffer, to, at, speed, loop) {
      const n = this.keep(this.studio.ctx.createBufferSource());
      n.buffer = buffer; n.playbackRate.value = speed || 1; n.connect(to);
      if (loop) { n.loop = true; n.start(at, R() * buffer.duration); } else n.start(at);
      this.sources.push(n);
      return n;
    }
    noise(to, at) { return this.source(this.studio.stock.noise, to, at === undefined ? this.studio.now() : at, between(0.88, 1.08), true); }
    osc(type, f, to, at) {
      const n = this.keep(this.studio.ctx.createOscillator());
      n.type = type; n.frequency.value = f; n.connect(to); n.start(at === undefined ? this.studio.now() : at);
      this.sources.push(n);
      return n;
    }
    // Everything here ends at this moment; the studio clears it away afterwards
    until(at) { this.end = at; this.sources.forEach(n => { try { n.stop(at); } catch (e) { /* already over */ } }); return this; }
    free() {
      this.sources.forEach(n => { try { n.stop(); } catch (e) { /* already over */ } });
      this.nodes.forEach(n => n.disconnect());
      this.studio.count -= this.nodes.length; this.nodes = []; this.sources = [];
      this.studio.patches.delete(this);
    }
  }
  const side = x => clamp((x === undefined ? 0.5 : x) * 2 - 1, -1, 1) * 0.75;

  // Volume curve made of points [seconds, level], straight lines in between, always from and to silence
  function shape(param, at, points) {
    param.setValueAtTime(0, at);
    for (const [t, v] of points) param.linearRampToValueAtTime(v, at + t);
  }

  /* ---------- A bed: one weather, for as long as it is on ---------- */

  class Bed {
    constructor(studio, id) {
      this.studio = studio; this.id = id; this.k = 0; this.up = true; this.crickets = [];
      this.patch = new Patch(studio);
      this.dry = this.patch.gain(0, studio.mix); this.wet = this.patch.gain(0, studio.room);
      this.gain = this.scale = BEDS[id].gain;
      this.back = this.patch.gain(this.gain, this.dry);                     // what always sounds goes through here
      this.play = BEDS[id].build(this);
      this.scale = 1;
    }
    // Follow the picture's dissolve; both halves together always give the same loudness
    fade(dt, fast) {
      const want = this.up ? 1 : 0;
      if (this.k === want && this.set) return;
      this.k = this.up ? Math.min(1, this.k + dt / FADE) : Math.max(0, this.k - dt / (fast ? 0.12 : FADE));
      this.set = this.k === want;
      const v = Math.sin(this.k * Math.PI / 2), now = this.studio.now();
      this.dry.gain.setTargetAtTime(v, now, 0.025); this.wet.gain.setTargetAtTime(v, now, 0.025);
    }
    // Moving air: noise through one filter. to(frequency, level, seconds) lets it drift there
    air(type, f, q, more) {
      const P = this.patch, now = () => this.studio.now(), g = P.gain(0, this.back), n = P.filter(type, f, q, g);
      P.noise(more ? P.filter(more[0], more[1], 0.4, n) : n);
      return { node: g, to: (freq, level, s) => { n.frequency.setTargetAtTime(freq, now(), s || 0.4); g.gain.setTargetAtTime(level, now(), s || 0.4); } };
    }
    loop(name, speed, cut) {
      const P = this.patch, g = P.gain(0, this.back), f = P.filter('lowpass', cut || 9000, 0.3, g);
      P.source(this.studio.stock[name], f, this.studio.now(), speed, true);
      return { to: (level, s) => g.gain.setTargetAtTime(level, this.studio.now(), s || 0.4) };
    }
    // Many small things at random moments, `rate` a second
    often(rate, fn) {
      let next = this.studio.now() + 0.05;
      return (k = 1) => {
        const now = this.studio.now();
        if (next < now) next = now;
        if (rate * k < 0.02) { next = now + AHEAD; return; }
        for (let i = 0; i < 12 && next < now + AHEAD; i++) { fn(next); next += Math.min(20, -Math.log(1 - R()) / (rate * k)); }
      };
    }
    // Something now and then, never sooner than `lo` seconds after the last
    seldom(lo, hi, fn) {
      let next = this.studio.now() + between(0.25, 0.8) * hi;
      return (k = 1) => {
        const now = this.studio.now();
        if (now < next - AHEAD) return;
        if (k > 0.12 && R() < k * 1.5) fn(Math.max(now + 0.02, next));
        next = now + AHEAD + lo + (hi - lo) * Math.pow(R(), 1.3);
      };
    }
    /* A single sound: out -> place in stereo -> bed, and a share of it into the room.
       o: x 0..1, g level, wet share, cut lowpass in Hz (far things are dull) */
    voice(o) {
      const P = new Patch(this.studio), pan = P.pan(o.x, this.dry);
      pan.connect(P.gain(o.wet === undefined ? 0.35 : o.wet, this.wet));
      P.out = P.gain((o.g === undefined ? 1 : o.g) * this.scale, o.cut ? P.filter('lowpass', o.cut, 0.4, pan) : pan);
      P.place = pan;
      return P;
    }
    sample(name, at, o) {
      const P = this.voice(o), b = pick(this.studio.stock[name]), speed = o.speed || 1;
      P.source(b, P.out, at, speed);
      return P.until(at + b.duration / speed + 0.02);
    }

    /* Crickets sit in fixed places. Each has its own voice and pace, sings for
       a while and then listens to the others. */
    addCrickets(places) {
      const P = this.patch, { stock } = this.studio, now = this.studio.now();
      this.night = this.air('bandpass', 4300, 22);                          // countless others, far away
      this.crickets = places.map(([x, far]) => ({
        to: P.gain(0, P.pan(x, this.back)), far, speed: between(0.8, 1.16), buffer: pick(stock.chirp), pace: between(0.34, 0.72),
        next: now + between(0.2, 4), rest: now + between(5, 12)
      }));
    }
    sing(level) {
      const now = this.studio.now();
      this.night.to(4300, level * 0.03 * (1 + 0.4 * Noise.noise2(now * 0.3, 41)), 1);
      for (const c of this.crickets) {
        c.to.gain.setTargetAtTime(level * lerp(0.075, 0.018, c.far), now, 0.8);
        if (c.next < now) c.next = now;
        if (level < 0.03) { c.next = now + between(0.5, 5); c.rest = c.next + between(4, 12); continue; }
        while (c.next < now + AHEAD) {
          if (c.next > c.rest) { c.next += between(1.5, 7); c.rest = c.next + between(4, 15); break; }
          const v = new Patch(this.studio);
          v.source(c.buffer, c.to, c.next, c.speed); v.until(c.next + 0.3);
          c.next += c.pace * between(0.9, 1.12);
        }
      }
    }

    end(now) { this.patch.until(now + 0.2); }
  }

  /* ---------- Instruments ---------- */

  // A small bell. Its overtones are not multiples of the note: that is what makes it metal
  const METAL = [[1, 1, 1], [2.003, 0.32, 0.7], [2.756, 0.22, 0.45], [5.404, 0.07, 0.2]];
  function bell(bed, at, f, o) {
    const P = bed.voice(Object.assign({ wet: 0.6 }, o)), long = o.long || 2.4, soft = o.soft || 0.004;
    for (const [ratio, level, last] of METAL) {
      if (f * ratio > 9000) continue;
      const g = P.gain(0, P.out);
      g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(level * (o.bright || 1) ** (ratio > 1 ? 1 : 0), at + soft);
      g.gain.setTargetAtTime(0, at + soft, long * last / 5);
      P.osc('sine', f * ratio * between(0.9985, 1.0015), g, at);
    }
    return P.until(at + long * 1.35 + soft);
  }

  // A breath of noise that sweeps from one pitch to another
  function breath(bed, at, o) {
    const P = bed.voice(o), g = P.gain(0, P.out), f = P.filter(o.type || 'bandpass', o.from, o.q || 0.7, g), T = o.time;
    f.frequency.setValueAtTime(o.from, at); f.frequency.exponentialRampToValueAtTime(o.to, at + T);
    shape(g.gain, at, o.curve ? o.curve.map(([t, v]) => [t * T, v]) : [[T * (o.rise || 0.25), 1], [T * 0.55, 0.45], [T, 0]]);
    P.noise(f, at);
    if (o.move !== undefined && P.place.pan) { P.place.pan.setValueAtTime(side(o.x), at); P.place.pan.linearRampToValueAtTime(side(o.move), at + T); }
    return P.until(at + T + 0.05);
  }

  const bubbles = (bed, at, n, x, g) => { for (let i = 0; i < n; i++) bed.sample('plip', at + Math.pow(R(), 1.4) * 0.09 * n, { x: x + between(-0.05, 0.05), g: g * between(0.3, 1), speed: between(0.55, 1.15), wet: 0.4 }); };

  /* Birds. One whistle whose pitch is drawn: a list of notes
     [from Hz, to Hz, seconds, pause after it, level] */
  const SONGS = {
    // two notes, back and forth, a different pair every time
    tit() { const a = between(3500, 4300), b = a * between(0.72, 0.84), n = 2 + R() * 4 | 0, d = between(0.09, 0.13); return Array.from({ length: n * 2 }, (_, i) => i % 2 ? [b, b * 0.97, d * 1.25, d * 0.7, 0.8] : [a, a * 1.03, d, d * 0.35, 1]); },
    // a run of quick curls, never the same line twice
    robin() { let f = between(2300, 3200); return Array.from({ length: 5 + R() * 6 | 0 }, () => { f = clamp(f * between(0.72, 1.4), 1900, 4600); return [f, f * between(0.78, 1.32), between(0.05, 0.17), R() < 0.2 ? between(0.12, 0.3) : between(0.02, 0.06), between(0.45, 1)]; }); },
    trill() { const f = between(3000, 4100), n = 7 + R() * 9 | 0; return Array.from({ length: n }, (_, i) => [f * 1.12, f * 0.9, 0.034, 0.022, Math.sin((i + 1) / (n + 1) * Math.PI)]); },
    // the Japanese bush warbler: one long held note, then a flourish
    warbler() { const f = between(1050, 1250); return [[f, f * 1.01, between(0.7, 1.05), 0.03, 0.6], [f * 1.9, f * 2.9, 0.07, 0.02, 1], [f * 2.9, f * 1.75, 0.11, 0.03, 0.9], [f * 1.8, f * 2.2, 0.16, 0, 0.7]]; },
    dove() { const f = between(430, 520); return [[f, f * 1.12, 0.3, 0.09, 0.7], [f * 1.14, f * 1.02, 0.52, 0.22, 1], [f, f * 0.98, 0.3, 0.12, 0.6], [f, f * 0.96, 0.3, 0, 0.45]]; }
  };
  function bird(bed, at, name, far, level) {
    const P = bed.voice({ x: between(0.05, 0.95), g: level * lerp(0.05, 0.016, far), wet: lerp(0.5, 1.5, far), cut: lerp(8000, 3600, far) });
    const g = P.gain(0, P.out), o = P.osc('sine', 1000, g, at);
    let t = at;
    for (const [a, b, d, pause, v] of SONGS[name]()) {
      o.frequency.setValueAtTime(a, t); o.frequency.exponentialRampToValueAtTime(b, t + d);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + d * 0.25); g.gain.linearRampToValueAtTime(v * 0.7, t + d * 0.65); g.gain.linearRampToValueAtTime(0, t + d);
      t += d + pause;
    }
    P.until(t + 0.05);
  }
  const birds = (bed, lo, hi, names, level) => bed.seldom(lo, hi, at => {
    const name = pick(names), far = R();
    bird(bed, at, name, far, level);
    if (R() < 0.35) bird(bed, at + between(1.1, 2.4), name, Math.min(1, far + 0.4), level);      // an answer
  });

  // Leaves or grass: a hiss that flutters with every gust
  function rustle(bed, f) {
    const hiss = bed.air('bandpass', f, 0.5, ['highpass', 1600]);
    let flutter = 0;
    return (gust, level) => { flutter = lerp(flutter, R(), 0.5); hiss.to(f * (0.85 + 0.35 * gust), level * (0.12 + 0.88 * gust) * (0.45 + 0.75 * flutter), 0.13); };
  }

  /* ---------- The beds ----------
     build(bed) sets up what always sounds and returns step(k), called ten
     times a second with k = { t seconds, gust 0..1, lean -1..1, night 0..1 }.
     `wind` is the strength of a full gust in that scene (see WIND in
     js/engine/physics.js), `gain` evens out the loudness between weathers. */

  const drift = (k, speed, seed) => Noise.noise2(k.t * speed, seed);           // slow, never repeating, about -1..1

  const BEDS = {
    // A game with only its own sounds: nothing goes on in the background
    game: { wind: 1, gain: 1, build: () => () => {} },
    'heart-rain': { wind: 1.4, gain: 1.4, build(bed) {
      const sheet = bed.air('bandpass', 2600, 0.3, ['highpass', 700]), body = bed.air('lowpass', 340, 0.3), patter = bed.loop('patter', 1), second = bed.loop('patter', 0.79, 4200);
      const cloth = bed.often(5, at => bed.sample('tap', at, { x: between(0.45, 0.75), g: 0.02 + 0.1 * Math.pow(R(), 3), speed: between(0.8, 1.35), wet: 0.12 }));
      const puddle = bed.often(1.7, at => bed.sample('plip', at, { x: R(), g: 0.008 + 0.05 * Math.pow(R(), 3), speed: between(0.6, 1.3), wet: 0.6 }));
      return k => {
        const w = k.gust, slow = drift(k, 0.11, 1);
        sheet.to(2500 + 1100 * w + 400 * slow, 0.085 * (0.75 + 0.75 * w + 0.22 * slow), 0.6);
        body.to(300 + 160 * w, 0.11 * (0.7 + 0.9 * w + 0.3 * drift(k, 0.19, 2)), 0.6);
        patter.to(0.17 * (0.8 + 0.5 * w)); second.to(0.13 * (0.8 + 0.3 * drift(k, 0.16, 3)));
        cloth(0.8 + 1.1 * w); puddle();
      };
    } },

    'love-snow': { wind: 0.75, gain: 4.6, build(bed) {
      const low = bed.air('lowpass', 260, 0.4), left = bed.air('bandpass', 480, 7), right = bed.air('bandpass', 640, 9), sift = bed.air('highpass', 5200, 0.3);
      const chimes = bed.seldom(6, 17, at => {
        const x = between(0.15, 0.85); let n = 10 + R() * 4 | 0, t = at;
        for (let i = 0, m = 1 + R() * 3.4 | 0; i < m; i++) { bell(bed, t, tone(n), { x, g: 0.014 * between(0.5, 1), long: 3, wet: 1.6, cut: 3800 }); t += between(0.18, 0.75); n += pick([-2, -1, 1, 2, 3]); }
      });
      return k => {
        const w = k.gust, a = drift(k, 0.17, 1), b = drift(k, 0.13, 5);
        low.to(230 + 150 * w + 60 * a, 0.13 * (0.45 + 0.75 * w + 0.35 * b), 0.8);
        left.to(430 + 230 * w + 110 * a, 0.26 * Math.max(0.02, 0.16 + 0.75 * w + 0.3 * a), 0.7);
        right.to(600 + 300 * w + 150 * b, 0.22 * Math.max(0.02, 0.1 + 0.7 * w + 0.35 * b), 0.9);
        sift.to(5200, 0.012 * (0.4 + w), 0.8);
        chimes();
      };
    } },

    'rose-petals': { wind: 0.6, gain: 2.8, build(bed) {
      const warm = bed.air('lowpass', 420, 0.3), breeze = bed.air('bandpass', 820, 0.6), leaves = rustle(bed, 4200), song = birds(bed, 3.5, 12, ['robin', 'dove', 'robin', 'tit'], 1.2);
      bed.addCrickets([[0.12, 0.5], [0.42, 0.9], [0.68, 0.2], [0.93, 0.7]]);
      return k => {
        const w = k.gust, a = drift(k, 0.12, 1), b = drift(k, 0.21, 7);
        warm.to(380 + 180 * w + 80 * a, 0.14 * (0.45 + 0.75 * w + 0.3 * a), 0.8);
        breeze.to(760 + 420 * w + 160 * b, 0.075 * (0.4 + 0.95 * w + 0.3 * b), 0.6);
        leaves(clamp(w + 0.2 * b, 0, 1), 0.05);
        song(1 - k.night); bed.sing(smooth(0.35, 0.95, k.night));
      };
    } },

    'cherry-blossoms': { wind: 0.3, gain: 3.1, build(bed) {
      const deep = bed.air('bandpass', 420, 0.7), brook = bed.air('bandpass', 1100, 1.3), bright = bed.air('bandpass', 2600, 1.1), leaves = rustle(bed, 5200);
      const gurgle = bed.often(5.5, at => bed.sample('plip', at, { x: between(0.35, 0.8), g: 0.006 + 0.03 * Math.pow(R(), 2.5), speed: between(0.38, 1.05), wet: 0.3 }));
      const song = birds(bed, 4, 13, ['warbler', 'tit', 'warbler', 'trill'], 1.1);
      bed.addCrickets([[0.08, 0.8], [0.55, 0.9], [0.9, 0.4]]);
      return k => {
        const w = k.gust;
        deep.to(400 + 70 * drift(k, 0.5, 1), 0.13 * (0.8 + 0.3 * drift(k, 0.23, 2)), 0.3);
        brook.to(1050 + 320 * drift(k, 1.1, 3), 0.055 * (0.8 + 0.5 * drift(k, 0.9, 4)), 0.14);
        bright.to(2500 + 700 * drift(k, 1.4, 5), 0.02 * (0.7 + 0.8 * drift(k, 1.2, 6)), 0.12);
        gurgle(1 + 0.6 * drift(k, 0.4, 8)); leaves(w, 0.045);
        song(1 - k.night); bed.sing(0.6 * smooth(0.45, 1, k.night));
      };
    } },

    'starry-romance': { wind: 0.3, gain: 3.3, build(bed) {
      const air = bed.air('lowpass', 300, 0.3), lake = bed.air('bandpass', 520, 0.6);
      // One small wave against the shore or the boat: it swells, turns over and runs out
      const lap = bed.seldom(1.1, 4.2, at => {
        const x = between(0.1, 0.95), T = between(1.5, 2.8), g = between(0.35, 1);
        breath(bed, at, { x, g: 0.13 * g, wet: 0.3, type: 'lowpass', from: between(260, 380), to: between(620, 950), q: 0.6, time: T, curve: [[0.38, 0.8], [0.5, 1], [0.62, 0.42], [1, 0]] });
        if (R() < 0.6) bubbles(bed, at + T * 0.45, 1 + R() * 3 | 0, x, 0.022 * g);
      });
      bed.addCrickets([[0.06, 0.35], [0.3, 0.9], [0.62, 0.75], [0.97, 0.15]]);
      return k => {
        const a = drift(k, 0.14, 1), b = drift(k, 0.33, 2);
        air.to(280 + 80 * a, 0.1 * (0.8 + 0.4 * k.gust + 0.3 * a), 0.8);
        lake.to(500 + 130 * b, 0.05 * (0.7 + 0.6 * b), 0.4);
        lap(); bed.sing(0.8 * Math.max(0.8, k.night));
      };
    } },

    'sunny-bliss': { wind: 0.65, gain: 3, build(bed) {
      const warm = bed.air('lowpass', 380, 0.3), breeze = bed.air('bandpass', 700, 0.5), grass = rustle(bed, 3600), song = birds(bed, 2.2, 9, ['tit', 'robin', 'trill', 'robin', 'dove'], 1.2);
      const far = hum(bed, 188, 0.4, bed.back); let there = 0.6;
      bed.addCrickets([[0.15, 0.4], [0.5, 0.85], [0.85, 0.3]]);
      return k => {
        const w = k.gust, a = drift(k, 0.13, 1);
        warm.to(360 + 150 * w, 0.11 * (0.45 + 0.75 * w + 0.3 * a), 0.8);
        breeze.to(680 + 330 * w, 0.05 * (0.4 + w), 0.6);
        grass(clamp(w + 0.12, 0, 1), 0.055);
        there = 0.5 + 0.45 * drift(k, 0.09, 9);
        far.to(there, 0.011 * (1 - k.night) * Math.max(0, 0.5 + 0.8 * drift(k, 0.21, 10)), 188 + 10 * drift(k, 0.7, 11), 0.5);
        song(1 - k.night); bed.sing(0.7 * smooth(0.4, 1, k.night));
      };
    } },

    'clear-sky': { wind: 0.3, gain: 1.4, build(bed) {
      const P = bed.patch, now = () => bed.studio.now(), veil = P.filter('lowpass', 900, 0.4, bed.back);
      veil.connect(P.gain(0.5 * bed.gain, bed.wet));
      const high = bed.air('bandpass', 3000, 0.4), low = bed.air('lowpass', 320, 0.3), song = birds(bed, 9, 26, ['robin', 'dove', 'tit'], 0.45);
      /* Five voices. Each one swells, holds and fades for itself, and takes a
         new note from the scale while it cannot be heard. */
      const voices = [[0, 5], [3, 8], [5, 10], [8, 13], [11, 16]].map(([a, b], i) => {
        const g = P.gain(0, P.pan([0.5, 0.25, 0.75, 0.35, 0.65][i], veil)), one = P.osc('triangle', tone(a), g), two = P.osc('sine', tone(a), P.gain(0.45, g));
        return { a, b, g, one, two, seed: i * 13, next: now() + i * 1.7, level: [0.05, 0.04, 0.034, 0.024, 0.016][i], last: a };
      });
      bed.addCrickets([[0.1, 0.9], [0.8, 0.8]]);
      return k => {
        const t = now();
        for (const v of voices) {
          v.two.detune.setTargetAtTime(5 * drift(k, 0.16, v.seed) + 3 * drift(k, 0.41, v.seed + 5), t, 0.5);      // two strings that never quite agree
          if (t < v.next) continue;
          let n; do n = v.a + (R() * (v.b - v.a) | 0); while (n === v.last);
          const rise = between(4, 7), hold = between(2, 7), fall = between(5, 8), at = t + 0.05;
          v.last = n;
          v.one.frequency.setValueAtTime(tone(n), at); v.two.frequency.setValueAtTime(tone(n), at);
          v.g.gain.setValueAtTime(0, at); v.g.gain.linearRampToValueAtTime(v.level, at + rise); v.g.gain.setValueAtTime(v.level, at + rise + hold); v.g.gain.linearRampToValueAtTime(0, at + rise + hold + fall);
          v.next = at + rise + hold + fall + between(0.2, 3);
        }
        veil.frequency.setTargetAtTime(850 + 350 * drift(k, 0.06, 1), t, 1);
        high.to(2700 + 900 * drift(k, 0.09, 2), 0.011 * (0.7 + 0.6 * drift(k, 0.13, 3)), 1);
        low.to(300, 0.05 * (0.6 + 0.7 * k.gust + 0.5 * (1 - k.night) + 0.3 * drift(k, 0.15, 4)), 1);
        song(1 - k.night); bed.sing(0.3 * k.night);
      };
    } }
  };

  // The wings of a bee: two strings slightly out of tune, always wavering
  function hum(bed, f, wet, to) {
    const P = bed.patch, pan = P.pan(0.5, to || bed.dry), g = P.gain(0, pan), soft = P.filter('bandpass', f * 2.6, 0.7, g), shake = P.gain(0.75, soft);
    const a = P.osc('sawtooth', f, shake), b = P.osc('sawtooth', f * 1.021, shake), beat = P.osc('sine', 21, P.gain(0.2, shake.gain));
    pan.connect(P.gain(wet, bed.wet));
    return { to(x, level, pitch, s) {
      const now = bed.studio.now();
      if (pan.pan) pan.pan.setTargetAtTime(side(x), now, s);
      g.gain.setTargetAtTime(level, now, s);
      a.frequency.setTargetAtTime(pitch, now, s); b.frequency.setTargetAtTime(pitch * 1.021, now, s); beat.frequency.setTargetAtTime(pitch / 9, now, s);
    } };
  }

  /* ---------- Single sounds ----------
     fn(bed, at, x, o): at = when, in the studio's time; x = 0..1 across the screen */

  const HOLDS = {};
  const EVENTS = {
    /* Thunder without a crack: far off, it only rolls. Two sides that swell
       and sink independently, and get darker the longer it lasts. */
    thunder(bed, at, x, o) {
      const p = clamp(o.power === undefined ? 0.7 : o.power, 0.15, 1), T = between(5, 7) + 2.5 * p, start = at + Math.max(0, o.delay || 0);
      for (const s of [-1, 1]) {
        const P = bed.voice({ x: clamp(x + s * 0.3, 0, 1), g: 0.5 * p, wet: 0.35 }), g = P.gain(0, P.out), f = P.filter('lowpass', 300, 0.5, g), n = 90, curve = new Float32Array(n);
        const rolls = Array.from({ length: 4 + R() * 3 | 0 }, (_, i) => ({ at: i ? between(0.05, 0.62) : between(0.05, 0.09), w: between(0.02, 0.06), a: between(0.25, 1) }));
        for (let i = 0; i < n; i++) {
          const u = i / (n - 1); let v = 0;
          for (const r of rolls) { const d = u - r.at; v += r.a * Math.exp(-d * d / (r.w * r.w) * (d < 0 ? 2 : 0.4)); }
          curve[i] = v * Math.exp(-u * 2.3) * smooth(0, 0.05, u) * (1 - smooth(0.7, 1, u)) * (0.9 + 0.2 * R());
        }
        const top = Math.max(...curve); for (let i = 0; i < n; i++) curve[i] /= top;             // no two alike, but none too faint
        g.gain.setValueCurveAtTime(curve, start, T);
        f.frequency.setValueAtTime(260 + 260 * p, start); f.frequency.exponentialRampToValueAtTime(75, start + T);
        P.noise(P.filter('lowpass', 700, 0.3, f), start); P.until(start + T + 0.1);
      }
    },
    kiss(bed, at, x) {
      [[10, 0], [13, 0.16], [15, 0.36]].forEach(([n, d]) => bell(bed, at + d, tone(n), { x: x + between(-0.05, 0.05), g: 0.036, long: 2.6, soft: 0.02, bright: 0.5, wet: 0.9 }));
      breath(bed, at, { x, g: 0.035, from: 900, to: 2400, time: 1.1, wet: 0.8, q: 0.5 });
    },
    drop(bed, at, x) {
      const P = bed.voice({ x, g: 0.15, wet: 0.5 }), g = P.gain(0, P.out), o = P.osc('sine', 230, g, at);
      o.frequency.setValueAtTime(230, at); o.frequency.exponentialRampToValueAtTime(82, at + 0.2);
      shape(g.gain, at, [[0.012, 1], [0.12, 0.45], [0.34, 0]]); P.until(at + 0.4);
      breath(bed, at + 0.02, { x, g: 0.07, from: 1500, to: 600, time: 0.6, rise: 0.08, wet: 0.5 });
      bubbles(bed, at + 0.12, 4, x, 0.05);
    },
    bells(bed, at, x, o) {
      const p = o.power === undefined ? 0.6 : o.power, step = between(0.2, 0.24);     // a trot, a little uneven
      for (let i = 0; i < 4; i++) bed.sample('jingle', at + i * step + between(-0.018, 0.018), { x, g: 0.055 * p * (i % 2 ? 0.55 : 1) * between(0.75, 1.1), speed: between(0.9, 1.08), wet: 0.9, cut: 5200 });
    },
    crackle(bed, at, x) {
      for (let i = 0, n = 2 + R() * 7 | 0, t = at; i < n; i++) { bed.sample('crack', t, { x, g: 0.015 + 0.06 * Math.pow(R(), 2.5), speed: between(0.6, 1.4), wet: 0.35, cut: 3600 }); t += Math.pow(R(), 2) * 0.22 + 0.01; }
    },
    // Knuckles on a wooden door: two, and a softer third
    knock(bed, at, x) {
      [[0, 1], [0.2, 0.85], [0.42, 0.55]].forEach(([d, k]) => {
        const P = bed.voice({ x, g: 0.16 * k, wet: 0.45 }), g = P.gain(0, P.out), o = P.osc('sine', 190, g, at + d);
        o.frequency.setValueAtTime(190, at + d); o.frequency.exponentialRampToValueAtTime(96, at + d + 0.07); shape(g.gain, at + d, [[0.004, 1], [0.05, 0.4], [0.13, 0]]); P.until(at + d + 0.2);
        breath(bed, at + d, { x, g: 0.05 * k, type: 'lowpass', from: 900, to: 300, time: 0.07, rise: 0.02, wet: 0.3 });
      });
    },
    skate(bed, at, x) {
      breath(bed, at, { x, g: 0.028, from: 2300, to: 4700, q: 1.4, time: between(0.42, 0.6), rise: 0.4, wet: 0.5 });
      if (R() < 0.4) breath(bed, at + 0.3, { x: x + 0.02, g: 0.016, from: 3100, to: 5200, q: 2, time: 0.3, rise: 0.3, wet: 0.5 });
    },
    burner(bed, at, x, o) {
      const p = o.power === undefined ? 0.7 : o.power, T = 1 + 1.1 * p;
      const flame = [[0.1, 1]].concat(Array.from({ length: 7 }, (_, i) => [0.18 + i * 0.075, between(0.68, 1)]), [[1, 0]]);
      breath(bed, at, { x, g: 0.11 * p, type: 'lowpass', from: 520, to: 760, q: 0.5, time: T, curve: flame, wet: 0.5 });
      breath(bed, at, { x, g: 0.028 * p, from: 1300, to: 1700, q: 0.8, time: T * 0.9, curve: flame, wet: 0.5 });
    },
    lantern(bed, at, x) {
      bell(bed, at, tone(pick([5, 8, 10])), { x, g: 0.035, long: 3.4, soft: 0.05, bright: 0.35, wet: 1.1 });
      bubbles(bed, at, 2, x, 0.03);
    },
    koi(bed, at, x) {
      breath(bed, at, { x, g: 0.075, from: 700, to: 1500, q: 0.6, time: 0.3, rise: 0.12, wet: 0.4 });
      bubbles(bed, at + 0.05, 3, x, 0.05);
    },
    star(bed, at, x, o) {
      const n = Math.max(0, (o.step || 0) - 1), up = n % 14, i = 10 + (up < 8 ? up : 14 - up);          // climbs the scale and comes back down
      bell(bed, at, tone(i), { x, g: 0.05, long: 2.2, wet: 0.9, bright: 0.9 });
      bell(bed, at + 0.09, tone(i + 5), { x, g: 0.012, long: 1.4, wet: 1.2, bright: 0.5 });
    },
    release(bed, at, x) {
      breath(bed, at, { x, g: 0.04, from: 700, to: 3200, q: 0.5, time: 4.2, rise: 0.4, wet: 1 });
      for (let i = 0, t = at + 0.25; i < 9; i++) { bell(bed, t, tone([5, 8, 10, 12, 13, 15, 16, 18, 20][i]), { x: x + between(-0.12, 0.12), g: 0.03 * (1 - i * 0.07), long: 3, soft: 0.012, bright: 0.6, wet: 1.2 }); t += between(0.24, 0.46) + i * 0.02; }
    },
    oar(bed, at, x) {
      bed.sample('creak', at, { x, g: 0.11, speed: between(0.8, 1.15), wet: 0.4, cut: 2200 });
      breath(bed, at + 0.12, { x, g: 0.1, type: 'lowpass', from: 320, to: 850, q: 0.6, time: 1.3, rise: 0.4, wet: 0.35 });
    },
    puff(bed, at, x) {
      breath(bed, at, { x, g: 0.075, from: 1900, to: 620, q: 0.6, time: 0.75, rise: 0.16, wet: 0.35 });
      for (let i = 0; i < 4; i++) bell(bed, at + 0.3 + i * between(0.1, 0.2), tone(17 + R() * 6 | 0), { x: x + between(0, 0.15), g: 0.005, long: 1, wet: 1.4, bright: 0.3 });
    },
    // The same bee, called again and again: it only moves
    bee(bed, at, x, o) {
      if (!bed.bee) bed.bee = hum(bed, 212, 0.15);
      const near = clamp(o.near === undefined ? 0.4 : o.near, 0, 1);
      bed.beeUntil = at + 0.9;
      bed.bee.to(x, 0.012 + 0.075 * near * near, 205 + 22 * near + between(-6, 6), 0.22);
    },
    comet(bed, at, x, o) {
      const T = clamp(o.seconds || 6, 1.5, 20), from = x < 0.5 ? 0.05 : 0.95;
      breath(bed, at, { x: from, move: 1 - from, g: 0.045, from: 1100, to: 2300, q: 0.6, time: T, curve: [[0.3, 0.5], [0.55, 1], [0.8, 0.4], [1, 0]], wet: 0.8 });
      for (let i = 0, n = Math.min(16, T * 1.6 | 0); i < n; i++) { const u = (i + R()) / n; bell(bed, at + u * T, tone(15 + R() * 8 | 0), { x: lerp(from, 1 - from, u), g: 0.011 * Math.sin(u * 3.1) + 0.002, long: 1.8, wet: 1.4, bright: 0.4 }); }
    },
    secret(bed, at, x) {
      [5, 8, 10, 12, 13, 15, 18].forEach((n, i) => bell(bed, at + i * 0.42 + between(0, 0.08), tone(n), { x: x + (i % 2 ? 0.14 : -0.14), g: 0.03, long: 4.2, soft: 0.03, bright: 0.5, wet: 1.3 }));
    },
    // A drop in an enamel bowl. n: which note, power: how near
    tin(bed, at, x, o) {
      const p = o.power === undefined ? 1 : o.power, f = tone([8, 10, 12, 15][o.n || 0]); bell(bed, at, f, { x, g: 0.034 * p, long: 1.5, soft: 0.002, bright: 0.9, wet: 0.6 }); bubbles(bed, at + 0.03, 2, x, 0.03 * p);
    },
    // An empty flowerpot that did not survive it
    pot(bed, at, x) {
      [[0, 0.5], [0.05, 0.3], [0.13, 0.2], [0.21, 0.12], [0.34, 0.07]].forEach(([d, g]) => { const P = bed.voice({ x: x + between(-0.05, 0.05), g: g * 0.24, wet: 0.35 }); for (const f of [between(620, 780), between(1500, 1900), between(2700, 3300)]) { const v = P.gain(0, P.out), s = P.osc('triangle', f, v, at + d); shape(v.gain, at + d, [[0.002, 1], [0.03, 0.3], [0.11, 0]]); } P.until(at + d + 0.16); });
      breath(bed, at, { x, g: 0.1, from: 900, to: 260, time: 0.24, rise: 0.004, wet: 0.3 });
    },
    note(bed, at, x) {
      bell(bed, at, tone(13), { x, g: 0.022, long: 1.8, soft: 0.01, bright: 0.5, wet: 1 });
      bell(bed, at + 0.15, tone(15), { x, g: 0.018, long: 2.2, soft: 0.01, bright: 0.5, wet: 1 });
    }
  };
  // Measured, so that each one sits right over its background (1 where nothing is said)
  const LOUD = { thunder: 2, drop: 0.75, bells: 5, crackle: 4.5, knock: 1.6, skate: 4, burner: 4, lantern: 2.1, koi: 2.7, star: 1.6, release: 2, oar: 1.7, puff: 2.1, comet: 3.2, secret: 1.9, note: 1.9 };
  // A scene that asks too often gets every sound only this many seconds apart
  const APART = { thunder: 1.5, bells: 0.6, burner: 0.5, crackle: 0.2, knock: 1, skate: 0.25, koi: 0.15, oar: 0.4, bee: 0.1, secret: 4, comet: 2, release: 2 };
  const CROWD = 60;            // sounds at the same time; more would only blur

  /* ---------- The studio ---------- */

  class Studio {
    // clock: only for tests, which render without waiting
    constructor(ctx, clock) {
      this.ctx = ctx; this.now = clock || (() => ctx.currentTime);
      this.patches = new Set(); this.count = 0; this.stock = {}; this.ready = false;
      this.held = new Map(); this.beds = []; this.last = {}; this.beat = 0; this.t = R() * 500; this.keepAll = !!clock;
      this.volume = ctx.createGain(); this.volume.gain.value = 0;
      this.duck = ctx.createGain();
      const floor = ctx.createBiquadFilter(); floor.type = 'highpass'; floor.frequency.value = 38; floor.Q.value = 0.5;
      this.mix = ctx.createGain(); this.room = ctx.createConvolver();
      const back = ctx.createGain(); back.gain.value = 0.55;
      this.room.connect(back); back.connect(this.mix);
      // Never more than this, whatever happens at once. Below half volume it changes nothing
      const roof = ctx.createWaveShaper(), curve = new Float32Array(1025);
      for (let i = 0; i < 1025; i++) { const x = i / 512 - 1, a = Math.abs(x); curve[i] = Math.sign(x) * (a < 0.35 ? a : 0.35 + 0.25 * Math.tanh((a - 0.35) / 0.25)); }
      roof.curve = curve;
      this.mix.connect(this.duck); this.duck.connect(this.volume); this.volume.connect(floor); floor.connect(roof); roof.connect(ctx.destination);
      this.maker = material(this);
    }
    // Make raw material for at most `ms` milliseconds
    prepare(ms) {
      const end = performance.now() + ms;
      do { if (this.maker.next().done) { this.ready = true; return; } } while (performance.now() < end);
    }
    get bed() { return this.beds.find(b => b.up) || null; }

    // Change to another weather, or to silence with null
    go(id) {
      const old = this.bed;
      if ((old ? old.id : null) === id) return;
      if (old) old.up = false;
      if (!id) return;
      // Back to a weather that is still fading out: just turn it up again
      const same = this.beds.find(b => b.id === id);
      if (same) { same.up = true; same.set = false; } else this.beds.push(new Bed(this, id));
    }

    update(dt, k) {
      const now = this.now(), leaving = this.beds.filter(b => !b.up);
      leaving.forEach((b, i) => b.fade(dt, i < leaving.length - 1));                 // of several, only the latest may take its time
      const bed = this.bed;
      if (bed) bed.fade(dt);
      this.beds = this.beds.filter(b => { if (b.up || b.k > 0) return true; b.end(now); return false; });
      this.sustain(dt, now);

      this.beat += dt;
      if (this.beat < 0.1) return;
      this.t += this.beat; this.beat = 0;
      if (bed) {
        bed.scale = bed.gain;                                                // drops and birds belong to the background
        bed.play({ t: this.t, gust: clamp(Math.abs(k.wind) / BEDS[bed.id].wind, 0, 1), lean: clamp(k.wind, -1, 1), night: clamp(k.night, 0, 1) });
        bed.scale = 1;
        if (bed.bee && bed.beeUntil < now) { bed.beeUntil = Infinity; bed.bee.to(0.5 + between(-0.4, 0.4), 0, 205, 0.5); }
      }
      if (this.playing !== k.playing) { this.duck.gain.setTargetAtTime(k.playing ? DUCK : 1, now, k.playing ? 0.35 : 0.9); this.playing = k.playing; }
      if (!this.keepAll) for (const p of this.patches) if (p.end < now - 0.05) p.free();
    }

    event(name, o) {
      const bed = this.bed, now = this.now();
      if (!bed || !EVENTS[name] || this.patches.size > CROWD) return;
      if (now - (this.last[name] === undefined ? -99 : this.last[name]) < (APART[name] || 0.04)) return;
      this.last[name] = now;
      bed.scale = (LOUD[name] || 1) * (o && o.gain !== undefined ? o.gain : 1);
      EVENTS[name](bed, now + 0.01, clamp(o.x === undefined ? 0.5 : o.x, 0, 1), o);
      bed.scale = 1;
    }
    /* HOLDS[name] = { g, wet, cut, rate, build(P, out, bed) -> to(level, now)?, grain(bed, at, x, level)? }
       build makes what always sounds into `out`; grain is one of its small irregular things, `rate` a second */
    hold(name, level, o) {
      const bed = this.bed, H = HOLDS[name]; let h = this.held.get(name); if (!bed || !H) return;
      if (h && h.bed !== bed) { h.P.until(this.now() + 0.5); this.held.delete(name); h = null; }
      if (!h) {
        if (!(level > 0.02)) return; const x = clamp(o && o.x !== undefined ? o.x : 0.5, 0, 1), P = bed.voice({ x, g: H.g, wet: H.wet, cut: H.cut }), v = P.gain(0, P.out);
        h = { P, v, bed, H, x, level: 0, set: 0, want: 0, asked: 0, quiet: 0, next: this.now(), to: H.build ? H.build(P, v, bed) : null }; this.held.set(name, h);
      }
      h.want = clamp(level, 0, 1); h.asked = 0;
    }
    sustain(dt, now) {
      for (const [name, h] of this.held) {
        h.asked += dt; const want = h.asked > 0.12 ? 0 : h.want; h.level += (want - h.level) * Math.min(1, dt * (want > h.level ? 16 : 9)); if (h.level < 0.004 && !want) h.level = 0;
        if (Math.abs(h.level - h.set) > 0.006 || !h.level && h.set) { h.set = h.level; h.v.gain.setTargetAtTime(h.level, now, 0.03); if (h.to) h.to(h.level, now); }
        if (h.H.grain && h.level > 0.05 && this.patches.size < CROWD) { if (h.next < now) h.next = now; for (let i = 0; i < 4 && h.next < now + 0.12; i++) { h.H.grain(h.bed, h.next + 0.01, h.x, h.level); h.next += -Math.log(1 - R()) / (h.H.rate * h.level); } }
        h.quiet = h.level ? 0 : h.quiet + dt; if (h.quiet > 1.2 || h.bed !== this.bed) { h.P.until(now + 0.5); this.held.delete(name); }
      }
    }
    level(v, s) { this.volume.gain.setTargetAtTime(v, this.now(), s); }
  }

  /* ---------- When it plays ---------- */

  // Other files may add sounds of their own: AmbientSound.EVENTS.purr = (bed, at, x, o) => {...}
  const A = { Studio, BEDS, EVENTS, HOLDS, LOUD, APART, tone, birds, bird, rustle };
  const STORE = 'portal-ambiente';
  let studio = null, level = NORMAL, muted = false, silent = 0, wokeAt = -1e9;

  const audible = () => !muted && level > 0 && !document.hidden;
  const loudness = () => audible() ? Math.pow(level / NORMAL, 1.6) : 0;
  const running = () => !!studio && studio.ctx.state === 'running';

  /* Browsers allow sound only from a real click, tap or key. The first one
     builds the studio; later ones wake it up again if the system put it to sleep. */
  function gesture() {
    if (!audible()) return;
    if (!studio) {
      const Context = window.AudioContext || window.webkitAudioContext;
      if (!Context || A.failed) return;
      try { studio = new Studio(new Context()); wokeAt = performance.now(); show(); }
      catch (e) { A.failed = true; console.warn('No ambient sound here.', e); return; }
      studio.level(loudness(), 0.5);
    }
    if (!running()) studio.ctx.resume().catch(() => {});
  }

  function sleep() {
    studio.beds.forEach(b => { b.up = false; b.end(studio.now()); }); studio.beds = [];
    studio.patches.forEach(p => p.free()); studio.held.clear();
    studio.ctx.suspend().catch(() => {});
  }

  function hidden() {
    if (!studio) return;
    if (document.hidden) {
      studio.level(0, 0.04);
      setTimeout(() => { if (document.hidden) studio.ctx.suspend().catch(() => {}); }, 220);       // once, after the short fade
    } else if (audible()) { studio.ctx.resume().catch(() => {}); studio.level(loudness(), 0.4); }
  }

  function play(S) {
    if (!running() || document.hidden) return;
    if (!studio.ready) { studio.prepare(1); return; }
    silent = audible() ? 0 : silent + S.dt;
    if (silent > 0.9) { silent = 0; sleep(); return; }
    // In some games only the game is heard: the weather and the house wait outside (js/ui/stage.js, hush)
    const id = typeof Stage !== 'undefined' && Stage.hush ? 'game' : S.bed || Weather.current; if (audible()) studio.go(BEDS[id] ? id : null);          // S.bed: a scene with more than one place in it
    studio.update(S.dt, { wind: S.wind.x, night: S.mood ? S.mood.night : 0, playing: Weather.music.playing });
  }

  /* ---------- The control ----------
     A round piece of glass beside the weather button. Pointing at it (or
     reaching it with the keyboard, or a tap) draws out a line with
     a handle: the volume. A click on the icon silences it. */

  let el = {}, slide = 0, boxAge = 9, pane = null, hover = false, focus = false, held = 0, away = 9, press = null, shown = -1;

  function show() {
    const off = muted || level === 0, state = off ? 'off' : studio ? 'on' : 'waiting';
    const label = state === 'on' ? 'Silenciar el sonido del clima' : 'Activar el sonido del clima';
    el.pill.dataset.state = state;
    el.button.setAttribute('aria-label', label); el.button.title = label;
    el.level.value = Math.round((muted ? 0 : level) * 100);
    el.level.setAttribute('aria-valuetext', off ? 'En silencio' : el.level.value + ' %');
    el.level.style.setProperty('--at', el.level.value / 100);
  }

  function change() {
    show();
    try { localStorage.setItem(STORE, JSON.stringify({ level, muted })); } catch (e) { /* private window: just not remembered */ }
    gesture();
    if (studio) studio.level(loudness(), muted ? 0.12 : 0.2);
  }

  A.mute = want => { muted = want; if (!muted && level === 0) level = NORMAL; change(); };
  A.volume = v => { level = clamp(v, 0, 1); muted = false; change(); };

  // The pane covers the button and as much of the slider as is out. In a game it opens to the right
  const reach = () => {
    const q = el.pill.getBoundingClientRect(), w = slide * smooth(0, 1, Shell.value('sound')), right = document.body.classList.contains('on-stage');
    return { left: q.left - (right ? 0 : w), right: q.right + (right ? w : 0), top: q.top, bottom: q.bottom, width: q.width ? q.width + w : 0, height: q.height };
  };

  function unfold(S) {
    away = hover || focus ? 0 : away + S.dt; held = Math.max(0, held - S.dt);
    const out = held > 0 || away < 0.5;
    if (out && !A.open) { slide = parseFloat(getComputedStyle(el.level).width) || 132; el.level.style.visibility = 'visible'; }
    if (out !== A.open) { A.open = out; Shell.fade('sound', out ? 1 : 0, out ? 260 : 220); }

    const v = Shell.value('sound'), a = Shell.soundOpacity();
    if (a !== shown) { shown = a; el.pill.style.opacity = a; el.pill.style.visibility = a < 0.01 ? 'hidden' : ''; }
    boxAge += S.dt;
    if (v === unfold.last && boxAge < 0.2) return;
    if (v !== unfold.last) {
      // The stage looks where the panes are five times a second. This one moves, so it tells
      Weather.glass.forEach((g, i) => {
        const p = Weather.renderer.glass[i], q = g === pane || g.name === 'button' ? g.el.getBoundingClientRect() : null;
        if (p && q) { p.x = q.left; p.y = q.top; p.w = a > 0.004 ? q.width : 0; p.h = q.height; }
      });
      el.level.style.opacity = smooth(0.35, 1, v);
      if (v === 0) el.level.style.visibility = '';
    }
    unfold.last = v; boxAge = 0;
  }

  A.hold = () => {};
  A.init = function (elements) {
    el = elements;
    try {
      const saved = JSON.parse(localStorage.getItem(STORE));
      if (saved && saved.level >= 0 && saved.level <= 1) { level = +saved.level; muted = !!saved.muted; }
    } catch (e) { /* nothing remembered */ }
    show();

    ['pointerdown', 'pointerup', 'touchend', 'keydown', 'click'].forEach(e => window.addEventListener(e, gesture, { capture: true, passive: true }));
    document.addEventListener('visibilitychange', hidden);

    // Beside the weather button, whose width follows the name of the weather
    const beside = () => { document.documentElement.style.setProperty('--weather-w', el.weather.offsetWidth + 'px'); unfold.last = -1; };
    beside();
    if (window.ResizeObserver) new ResizeObserver(beside).observe(el.weather);

    el.pill.addEventListener('pointerenter', e => { if (e.pointerType !== 'touch') hover = true; });
    el.pill.addEventListener('pointerleave', () => { hover = false; });
    el.pill.addEventListener('focusin', e => { focus = e.target.matches(':focus-visible'); });
    el.pill.addEventListener('focusout', () => { focus = false; });
    el.pill.addEventListener('pointerdown', e => { press = { touch: e.pointerType === 'touch', open: A.open }; if (press.touch) held = 4; });
    document.addEventListener('pointerdown', e => { if (!el.pill.contains(e.target)) { held = 0; away = 9; focus = false; } });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && A.open) { held = 0; away = 9; focus = hover = false; } });
    el.button.addEventListener('click', () => {
      const tapped = press && press.touch && !press.open;
      press = null;
      if (tapped) return;                                           // on a phone the first tap only draws it out
      if (performance.now() - wokeAt < 700) return;                 // this click is the one that started the sound
      A.mute(!(muted || level === 0));
    });
    el.level.addEventListener('input', () => { if (press && press.touch) held = 4; A.volume(el.level.value / 100); });

    pane = { el: { getBoundingClientRect: reach }, name: 'sound', radius: 29, alpha: Shell.soundOpacity };
    Shell.pane(pane, [-0.05, -0.06, -0.02], 0.26);
    A.hold = (name, level, o) => { if (running() && studio.ready && audible()) studio.hold(name, level, o); };
    Weather.sound = (name, o) => { if (running() && studio.ready && audible()) studio.event(name, o); };
    Weather.overlays.push({
      update(S) { unfold(S); play(S); }
    });
  };

  // For tests
  Object.defineProperty(A, 'state', { get: () => ({
    context: studio ? studio.ctx.state : 'none', ready: !!studio && studio.ready, bed: studio && studio.bed ? studio.bed.id : null,
    beds: studio ? studio.beds.length : 0, nodes: studio ? studio.count : 0, patches: studio ? studio.patches.size : 0, level, muted, open: !!A.open
  }) });

  return A;
})();
