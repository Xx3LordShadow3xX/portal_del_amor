/* ========================================
   THE RAIN SONG / JUST PLAYING (js/game/lluvia/free.js)
   Nothing falls that has to be met. She plays what she likes; he listens to what rings and looks for the chord that
   goes with it, softly, two beats at a time. When she stops for a moment he plays her last notes back to her, an
   octave lower. The rain keeps a slow pulse.

     const F = LluviaFree(K)      K: { D(), ctx(), V(), sounds(), delay(), say(text), W }
     F.need      what the desk has to prepare (LluviaSound: need)
     F.start()   F.stop()   F.on   F.update(dt)   F.note(k)     she has played bowl k
   ======================================== */

window.LluviaFree = function (K) {
  const N = { on: false }, BPM = 72, SPB = 60 / BPM, AHEAD = 0.35, WATER = LLUVIA_SONGS[0].water[0], one = l => l[Math.random() * l.length | 0];
  // Chords as the hand holds them, [note, string], and which of them likes to come after which
  const HAND = { D: [[50, 1], [57, 2], [62, 3], [66, 4]], Bm: [[47, 1], [54, 2], [57, 3], [62, 4]], G: [[43, 0], [50, 2], [57, 3], [59, 4]], A: [[45, 1], [52, 2], [57, 3], [61, 4]], Em: [[40, 0], [52, 2], [55, 3], [59, 4]] }, NEXT = { D: ['G', 'Bm'], G: ['D', 'A'], Bm: ['G', 'Em'], Em: ['A', 'G'], A: ['D', 'Bm'] };
  const PLAY = [[0, 0.6], [1, 0.34], [2, 0.4], [3, 0.46]], WAIT = [[0, 0.5], null, [2, 0.32], null], BACK = [[0, 0.44], null, null, null];
  let pos = 0, zero = null, made = 0, sent = 0, chord = 'D', stay = 0, played = [], since = 0, warm = 0, echo = null, told = false, seen = [], S = null;
  N.need = { bowlNotes: () => WATER.map((m, k) => [k, m]), guitarNotes: () => [...new Set(Object.values(HAND).flat().map(n => n[0]).concat(WATER.map(m => m - 12)))] };

  N.start = () => { N.on = true; pos = -2; zero = K.sounds() ? K.ctx().currentTime + 2 * SPB : null; made = 0; sent = 0; chord = 'D'; stay = 0; played = []; seen = []; since = 9; warm = 0; echo = null; told = false; S = { bpm: BPM, guitar: [], bowls: [], heart: [], drops: [] }; };
  N.stop = () => { N.on = false; };
  const now = () => zero !== null && K.sounds() ? (K.ctx().currentTime - zero - K.delay()) / SPB : pos;
  N.note = k => { played.push({ at: now(), k, m: WATER[k] }); if (played.length > 24) played.shift(); since = 0; warm = Math.min(1, warm + 0.055); echo = echo && echo.from > pos ? null : echo; };

  // What has just been rung says which chord fits; the newest note says it loudest
  function choose(at) {
    const l = played.filter(n => n.at > at - 3.2); if (stay < 2 && !l.length || stay < 1) return ++stay && chord; let best = chord, most = -9;
    for (const c in HAND) { const P = HAND[c].map(n => n[0] % 12); let v = c === chord ? stay > 3 ? -0.8 : -0.1 : NEXT[chord].includes(c) ? 0.3 : 0; for (const n of l) v += (P.includes(n.m % 12) ? 1 : -0.5) * (n.at > at - 1.6 ? 1 : 0.5); v += Math.random() * 0.2; if (v > most) { most = v; best = c; } } stay = best === chord ? stay + 1 : 0; return best;
  }
  // The next two beats
  function make() {
    const at = made; made += 2; chord = choose(at); const mine = echo && at < echo.to && at + 2 > echo.from, how = mine ? BACK : since * 1 < 5 ? PLAY : WAIT, l = [];
    how.forEach((q, i) => { if (q) l.push({ at: at + i / 2, m: HAND[chord][q[0]][0], line: HAND[chord][q[0]][1], p: q[1], low: !q[0] }); }); S.guitar.push(...l); seen.push(...l); if (at % 4 === 0) S.heart.push({ at, p: 0.36 }); seen.sort((a, b) => a.at - b.at);
    for (let i = 0; i < 8; i++) if (Math.random() < (i % 4 === 2 ? 0.95 : 0.34)) S.drops.push({ at: at + i / 4, p: (i % 4 === 2 ? 0.07 : 0.03) * (0.7 + 0.5 * Math.random()), x: Math.random() * 1.4 - 0.7, i: Math.random() * 8 | 0 });
  }
  // Her last few notes, on the quavers they were nearest to
  function answer() {
    const l = played.filter(n => !n.back && n.at > pos - 9), last = []; for (let i = l.length - 1; i >= 0 && last.length < 6; i--) { if (last.length && last[0].at - l[i].at > 2.1) break; last.unshift(l[i]); } for (const n of l) n.back = true; if (last.length < 3) return; const from = Math.max(Math.ceil(pos + 0.9), made >= pos ? Math.ceil(pos + 0.9) : made), t0 = last[0].at; let before = -1;
    const notes = last.map(n => { let q = Math.round((n.at - t0) * 2) / 2; if (q <= before) q = before + 0.5; before = q; return { at: from + q, m: n.m - 12, line: 5, p: 0.74, k: n.k, back: true }; }); echo = { from, to: from + before + 1 }; S.guitar = S.guitar.filter(n => n.at < from - 0.01 || n.low); seen = seen.filter(n => n.at < from - 0.01 || n.low); S.guitar.push(...notes); seen.push(...notes); seen.sort((a, b) => a.at - b.at); if (!told || Math.random() < 0.3) { K.say(told ? one(K.W.freeEcho.slice(1)) : K.W.freeEcho[0]); told = true; }
  }
  N.update = dt => {
    const V = K.V(), D = K.D(); since += dt; warm = Math.max(0, warm - dt * 0.012); if (zero === null && K.sounds()) zero = K.ctx().currentTime + K.delay() - pos * SPB;
    let step = dt / SPB; if (zero !== null && K.sounds()) { const off = now() - pos - step; step += Math.abs(off) > 0.5 ? off : Math.max(-step * 0.9, off * Math.min(1, dt * 7)); } pos += step;
    if (since > 1.7 && since < 6 && played.some(n => !n.back) && !(echo && echo.to > pos)) answer(); while (made < pos + (AHEAD + 0.1) / SPB) make();
    if (zero !== null && K.sounds()) { const to = (K.ctx().currentTime + AHEAD - zero) / SPB; if (to > sent) { LluviaSound.arrange(D, S, sent, to, zero, { bowls: false }); sent = to; } }
    while (seen.length && seen[0].at <= pos) { const n = seen.shift(); if (n.back) V.echo(n.k); V.pluck(n); if (n.low) V.grip(n); } for (const h of S.heart) if (!h.done && h.at <= pos) { h.done = true; V.beat(0.95); }
    if (S.guitar.length > 60) for (const k of ['guitar', 'heart', 'drops']) S[k] = S[k].filter(n => n.at > pos - 4); V.time(Math.max(0, pos)); V.fill(warm * 0.5); V.wake(warm > 0.8 ? 3 : warm > 0.5 ? 2 : warm > 0.24 ? 1 : 0);
  };
  Object.defineProperty(N, 'now', { get: () => ({ pos, chord, echo, warm, made }) }); return N;
};
