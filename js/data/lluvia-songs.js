/* ========================================
   THE SONGS OF THE RAIN (js/data/lluvia-songs.js)

   Three scores, written for this site. Beats count from 0; `meter` of them make a bar. Bowls from left to right:
   0 .. 4. Each has one note at a time; where a part is `high` the rain has filled them a little more, and all of
   them rise (`water`: what they sound like before and after).

     LLUVIA_SONGS[i] = { id, bpm, meter, water, steps, tint, guitar, bowls, heart, drops, more, beats, bars, high(beat), guitarNotes(), bowlNotes() }
       guitar  { at, m, line, p, low }  or  { at, slide }         line: the string, 0 is the lowest one
       bowls   { at, k, m, hold, p }     more: a few for whoever wants more to do
       steps   so many in a row, and the evening wakes once more
       tint    how this song colours the evening: red, green, blue
     LLUVIA_SONG = the first one; its `lesson` are four bars to learn how it goes
   ======================================== */

const LLUVIA_SONGS = (function () {
  const near = (n, s) => { const v = Math.sin(n * 12.9 + s * 78.2) * 43758.5453; return v - Math.floor(v); };

  /* o.hand   chords as the hand holds them: bass first, then the other strings upwards. [note, string]
     o.parts  [{ of, gentle, high, bars: [[chord, ...what falls]] }]; two chords in a bar: half of it each.
              of: which fingers, one entry for every quaver, [finger, how firmly], several at once in a list, or null
              what falls: [beat, bowl, how long it rings on in beats (a tail to hold), how softly]
     o.shake  where in a quarter of a beat the drops of the rain fall: how often, how loud
     o.pulse  the big heart: [beat, power] in every bar            o.last, o.end   the last chord, rolled, and the bowls in it */
  function score(o) {
    const M = o.meter, S = { id: o.id, bpm: o.bpm, meter: M, water: o.water, steps: o.steps, tint: o.tint, guitar: [], bowls: [], heart: [], drops: [], bars: 0, up: [] }, sixteen = M * 4;
    for (const P of o.parts) {
      if (P.high) S.up.push([S.bars * M - (M === 4 ? 1.5 : 0.9), (S.bars + P.bars.length) * M - (M === 4 ? 1.5 : 0.9)]);        // before the first and after the last note of the part
      P.bars.forEach(([chord, ...fall], i) => {
        const bar = S.bars++, swell = P.gentle * (0.94 + 0.1 * Math.sin(Math.PI * (i + 0.5) / P.bars.length)), list = chord.split(' '), two = list.length > 1;
        list.forEach((c, h) => {
          const H = o.hand[c]; (two ? o.short : P.of).forEach((q, j) => { if (q) for (const [f, p] of typeof q[0] === 'number' ? [q] : q) S.guitar.push({ at: bar * M + h * 2 + j / 2, m: H[f][0], line: H[f][1], p: p * swell, low: !f }); });
          if (bar > 1 && !h && bar % 2) S.guitar.push({ at: bar * M, slide: true, m: 0 });
        });
        // Drops on the off-beats, now here, now there: a shaker that nobody holds
        const k = bar < 2 ? 0.55 + 0.25 * bar : P.rain || 1;
        for (let n = 0; n < sixteen; n++) { const [often, loud] = o.shake(n), r = near(bar * 16 + n, 3); if (r < often) S.drops.push({ at: bar * M + n / 4, p: 0.075 * loud * k * (0.7 + 0.6 * near(n, bar)), x: near(n, bar + 9) * 1.5 - 0.75, i: Math.floor(near(bar + 5, n) * 8) }); }
        for (const [b, p] of o.pulse) S.heart.push({ at: bar * M + b, p: p * k });
        for (const [b, n, hold, soft] of fall) S.bowls.push({ at: bar * M + b, k: n, m: o.water[P.high ? 1 : 0][n], hold: hold || 0, p: Math.min(1, (b ? 0.74 : 0.84) * swell * (soft || 1)) });
      });
    }
    const end = S.bars * M; o.last.forEach(([m, line], i) => S.guitar.push({ at: end + i * 0.13 * o.bpm / 84, m, line, p: 0.6 - i * 0.035, low: !i, roll: true }));
    for (const [k, p] of o.end) S.bowls.push({ at: end, k, m: o.water[0][k], hold: Math.round(4 * o.bpm / 84), p });
    S.heart.push({ at: end, p: 0.42 }); for (const l of [S.guitar, S.drops, S.bowls]) l.sort((a, b) => a.at - b.at);
    S.beats = end + 6 * o.bpm / 84; S.high = b => S.up.some(q => b >= q[0] && b < q[1]);
    S.more = o.more.map(([bar, b, k]) => ({ at: bar * M + b, k, m: o.water[S.high(bar * M + b) ? 1 : 0][k], hold: 0, p: 0.56, more: true }));
    S.guitarNotes = () => [...new Set(S.guitar.filter(n => !n.slide).map(n => n.m))]; S.bowlNotes = () => [...new Set(o.water[0].map((m, k) => k + '/' + m).concat(o.water[1].map((m, k) => k + '/' + m)))].map(q => q.split('/').map(Number)); return S;
  }

  /* ---------- 1. The song of the rain: D major, four in a bar, unhurried ---------- */

  const PICK = [[0, 0.8], [1, 0.42], [2, 0.5], [3, 0.6], [1, 0.52], [2, 0.44], [3, 0.55], [2, 0.42]], ROLL = [[0, 0.84], [2, 0.5], [3, 0.62], [1, 0.46], [0, 0.6], [2, 0.5], [3, 0.64], [1, 0.46]], CALM = [[0, 0.74], null, [1, 0.42], [2, 0.48], [3, 0.56], null, [2, 0.42], [1, 0.38]], SHORT = [[0, 0.76], [1, 0.42], [2, 0.5], [3, 0.58]];
  const lluvia = score({
    id: 'lluvia', bpm: 84, meter: 4, water: [[74, 76, 78, 81, 83], [78, 79, 81, 83, 86]], steps: [6, 14, 24], tint: [1, 1, 1], short: SHORT,
    hand: {
      D: [[50, 1], [57, 2], [62, 3], [66, 4]], Cs: [[49, 1], [57, 2], [61, 3], [64, 4]], Bm: [[47, 1], [54, 2], [57, 3], [62, 4]], G: [[43, 0], [50, 2], [57, 3], [59, 4]],
      Fs: [[42, 0], [50, 2], [57, 3], [62, 4]], G2: [[43, 0], [55, 2], [59, 3], [62, 4]], Em: [[40, 0], [52, 2], [55, 3], [62, 4]], A7: [[45, 1], [52, 2], [55, 3], [61, 4]], A4: [[45, 1], [52, 2], [57, 3], [62, 4]],
      A: [[45, 1], [57, 2], [61, 3], [64, 4]], Fm: [[42, 0], [54, 2], [57, 3], [64, 4]], Bh: [[47, 1], [54, 2], [62, 3], [66, 4]], Gh: [[43, 0], [59, 2], [62, 3], [67, 4]]
    },
    shake: i => [i % 4 === 2 ? 0.96 : 0.6, i % 4 === 2 ? 1 : i % 2 ? 0.34 : i % 4 ? 0.5 : 0.42], pulse: [[0, 0.5], [2, 0.28]],
    parts: [
      { of: PICK, gentle: 0.86, bars: [['D'], ['D']] },
      { of: PICK, gentle: 1, bars: [
        ['D', [0, 2], [2, 3], [3, 4]], ['Cs', [0, 3, 2], [3, 1]], ['Bm', [0, 2], [1, 1], [2, 0], [3, 2]], ['G', [0, 4], [1, 3], [2, 1, 2]],
        ['Fs', [0, 2], [2, 3], [3, 4]], ['G2', [0, 4], [1, 3], [2, 2], [3, 1]], ['Em A4', [0, 1], [1, 2], [2, 3], [3, 1]], ['D', [0, 0, 3], [0, 3, 3, 0.6]]] },
      // It opens: the bowls have filled and all sound higher
      { of: ROLL, gentle: 1.08, high: true, rain: 1.15, bars: [
        ['Gh', [0, 4, 2], [2, 3], [3, 2]], ['A', [0, 2], [1, 3], [2, 2, 2]], ['Fm', [0, 2], [1, 0], [2, 2], [3, 3]], ['Bh', [0, 4, 2], [0, 0, 2, 0.55], [3, 3]],
        ['Gh', [0, 4], [1, 3], [2, 1], [3, 3]], ['A', [0, 2, 2], [2, 1], [3, 0]], ['Em A7', [0, 1], [1, 3], [2, 2], [3, 1]], ['D', [0, 0, 3], [0, 2, 3, 0.55]]] },
      // And comes home, slower to speak
      { of: CALM, gentle: 0.86, rain: 0.8, bars: [
        ['D', [0, 2], [2, 3], [3, 4]], ['Cs', [0, 3, 2], [3, 1]], ['Bm G', [0, 2], [1, 1], [2, 0], [3, 1]], ['Em A7', [0, 1], [1, 2], [2, 3], [3, 1]], ['D', [0, 0, 2], [0, 2, 2, 0.6]], ['G', [0, 4], [1.5, 3], [3, 1]]] }
    ],
    // The last chord, rolled from the thumb up, and the two bowls that were there from the beginning
    last: [[38, 0], [50, 1], [57, 2], [62, 3], [66, 4], [69, 5]], end: [[0, 0.6], [2, 0.66]],
    more: [[2, 1, 0], [4, 3.5, 3], [6, 1, 0], [7, 3.5, 2], [11, 1.5, 4], [12, 1.5, 1], [14, 1.5, 2], [16, 1.5, 0], [18, 1, 0], [20, 0.5, 2], [21, 3.5, 2]]
  });
  /* Four bars to learn it: one drop, another one, a long one, and two at once. His guitar plays bars of the song */
  const L = lluvia.lesson = { id: 'lluvia', bpm: 84, meter: 4, water: lluvia.water, beats: 17.5, bars: 4, slow: true, high: () => false, drops: [], bowls: [[2, 2], [4, 4], [6, 3, 3], [10, 1], [12, 0, 3, 0.8], [12, 3, 3, 0.6]].map(([at, k, hold, p]) => ({ at, k, m: lluvia.water[0][k], hold: hold || 0, p: p || 0.8 })), guitar: [], heart: [] };
  [2, 3, 8, 9].forEach((bar, i) => { for (const n of lluvia.guitar) if (!n.slide && n.at >= bar * 4 && n.at < bar * 4 + 4) L.guitar.push(Object.assign({}, n, { at: n.at + (i - bar) * 4 })); L.heart.push({ at: i * 4, p: 0.4 }, { at: i * 4 + 2, p: 0.24 }); });

  /* ---------- 2. A lullaby: C major, three in a bar, slowly. One chord in it is a little sad, and lets go again ---------- */

  const ROCK = [[0, 0.76], [1, 0.38], [2, 0.44], [3, 0.52], [2, 0.42], [1, 0.36]], NOD = [[0, 0.72], null, [1, 0.4], [2, 0.44], [3, 0.52], null];
  const nana = score({
    id: 'nana', bpm: 72, meter: 3, water: [[72, 76, 79, 81, 84], [76, 79, 81, 83, 88]], steps: [5, 11, 19], tint: [0.8, 0.9, 1.16],
    hand: { C: [[48, 1], [55, 3], [60, 4], [64, 5]], Ce: [[52, 2], [55, 3], [60, 4], [64, 5]], Am: [[45, 1], [52, 2], [57, 3], [60, 4]], F: [[41, 0], [53, 2], [57, 3], [60, 4]], Fm: [[41, 0], [53, 2], [56, 3], [60, 4]], Em: [[40, 0], [52, 2], [55, 3], [59, 4]], G: [[43, 0], [50, 2], [55, 3], [59, 4]] },
    shake: i => [i % 4 === 2 ? 0.8 : i % 2 ? 0.2 : 0.45, i % 4 === 2 ? 0.7 : 0.36], pulse: [[0, 0.42], [2, 0.2]],
    parts: [
      { of: NOD, gentle: 0.82, bars: [['C'], ['C']] },
      { of: ROCK, gentle: 0.92, rain: 0.85, bars: [
        ['C', [0, 1], [2, 2]], ['Am', [0, 3, 2]], ['F', [0, 3], [2, 4]], ['Ce', [0, 2, 2]],
        ['Am', [0, 1], [2, 0]], ['F', [0, 3, 2]], ['G', [0, 2], [2, 1]], ['C', [0, 1, 2], [0, 0, 2, 0.6]]] },
      { of: ROCK, gentle: 1.04, high: true, rain: 1, bars: [['Am', [0, 2], [1, 1], [2, 2]], ['Em', [0, 3], [2, 1]], ['F', [0, 2], [2, 4]], ['G', [0, 3, 2]]] },
      { of: NOD, gentle: 0.86, rain: 0.7, bars: [['C', [0, 1], [1, 2], [2, 4]], ['Am', [0, 3, 2]], ['F', [0, 3], [2, 4]], ['Fm', [0, 4, 2]], ['Ce', [0, 2], [2, 1]], ['G', [0, 2, 2]]] }
    ],
    last: [[36 + 12, 1], [52, 2], [55, 3], [60, 4], [64, 5]], end: [[0, 0.6], [1, 0.6]],
    more: [[3, 2, 1], [5, 2, 3], [7, 2, 4], [8, 1, 3], [11, 2, 0], [13, 2, 2], [15, 2, 4], [17, 2, 4]]
  });

  /* ---------- 3. A pasillo: G major, three in a bar, quick. The guitar walks as it does in the mountains: bass,
     answer, a held breath, answer, answer. The middle goes to the minor side and comes back laughing ---------- */

  const all = p => [[1, p], [2, p * 1.04], [3, p * 1.1]], WALK = [[0, 0.76], all(0.29), null, all(0.35), all(0.28), null], RUN = [[0, 0.74], [1, 0.4], [2, 0.48], [3, 0.58], [2, 0.44], [1, 0.4]];
  const aire = score({
    id: 'aire', bpm: 126, meter: 3, water: [[71, 74, 76, 79, 81], [74, 78, 79, 83, 86]], steps: [8, 20, 36], tint: [1.12, 1, 0.84],
    hand: { G: [[43, 0], [50, 2], [55, 3], [59, 4]], Gb: [[47, 1], [50, 2], [55, 3], [62, 4]], D7: [[42, 0], [50, 2], [57, 3], [60, 4]], D: [[50, 2], [57, 3], [62, 4], [66, 5]], C: [[48, 1], [52, 2], [55, 3], [60, 4]], Am: [[45, 1], [52, 2], [57, 3], [60, 4]], Em: [[40, 0], [52, 2], [55, 3], [59, 4]], B7: [[47, 1], [51, 2], [57, 3], [59, 4]] },
    shake: i => [[0, 2, 6, 8].includes(i) ? 0.97 : 0.34, i === 0 || i === 6 ? 0.9 : i === 2 || i === 8 ? 0.66 : 0.26], pulse: [[0, 0.42]],
    parts: [
      { of: WALK, gentle: 0.86, bars: [['G'], ['D7']] },
      { of: WALK, gentle: 0.98, bars: [
        ['G', [0, 3], [1, 1], [2, 0]], ['G', [0, 1], [1.5, 2]], ['D7', [0, 4, 2]], ['D7', [0, 4], [1, 2], [2, 1]],
        ['Am', [0, 2], [1, 4], [2, 2]], ['D7', [0, 1], [1.5, 2]], ['G', [0, 3], [1, 1], [2, 0]], ['Gb', [0, 3, 2], [0, 1, 2, 0.6]]] },
      { of: WALK, gentle: 1.02, rain: 1.1, bars: [
        ['G', [0, 0], [1, 1], [2, 3]], ['Gb', [0, 3], [1.5, 1]], ['C', [0, 2], [1, 3], [2, 2]], ['C', [0, 3, 2]],
        ['Am', [0, 4], [1, 2], [2, 4]], ['D7', [0, 4], [1.5, 2]], ['G', [0, 1], [1, 0], [2, 1]], ['G', [0, 3, 2], [0, 0, 2, 0.6]]] },
      { of: RUN, gentle: 1, high: true, rain: 1.1, bars: [
        ['Em', [0, 3], [1, 2], [2, 3]], ['Em', [0, 2], [1.5, 1]], ['D', [0, 1], [1, 0], [2, 1]], ['D', [0, 4, 2]],
        ['C', [0, 2], [1, 3], [2, 2]], ['Gb', [0, 4], [1.5, 3]], ['B7', [0, 1], [1, 3], [2, 1]], ['Em', [0, 2, 2], [0, 3, 2, 0.6]]] },
      { of: RUN, gentle: 1.06, high: true, rain: 1.2, bars: [
        ['C', [0, 2], [1, 3], [2, 4]], ['Gb', [0, 4], [1.5, 3]], ['D', [0, 1], [1, 0], [2, 1]], ['G', [0, 3, 2]],
        ['C', [0, 3], [1, 2], [2, 3]], ['Gb', [0, 3], [1, 4], [2, 3]], ['D', [0, 1], [1.5, 0]], ['D7', [0, 1, 2]]] },
      { of: WALK, gentle: 1.02, rain: 1.1, bars: [
        ['G', [0, 3], [1, 1], [2, 0]], ['G', [0, 1], [1.5, 2]], ['D7', [0, 4, 2]], ['D7', [0, 4], [1, 2], [2, 1]],
        ['Am', [0, 2], [1, 4], [2, 2]], ['D7', [0, 1], [1.5, 2]], ['G', [0, 3], [1, 1], [2, 0]], ['Gb', [0, 3, 2], [0, 1, 2, 0.6]]] },
      { of: WALK, gentle: 0.96, bars: [['Am', [0, 4], [1, 2], [2, 4]], ['D7', [0, 4], [1.5, 2]], ['G', [0, 3], [1, 1], [2, 0]], ['D7', [0, 1], [1.5, 2]]] }
    ],
    last: [[43, 0], [47, 1], [50, 2], [55, 3], [59, 4], [67, 5]], end: [[0, 0.6], [3, 0.66]],
    more: [[3, 2.5, 3], [4, 2, 2], [7, 2.5, 4], [11, 2.5, 1], [13, 2, 2], [15, 2.5, 2], [17, 2, 1], [19, 2.5, 0], [21, 2.5, 3], [23, 2.5, 2], [27, 2.5, 2], [29, 2, 4], [32, 2.5, 0], [33, 2, 0], [35, 2.5, 3], [36, 2, 2], [39, 2.5, 4], [43, 2.5, 4], [45, 2.5, 2]]
  });
  return [lluvia, nana, aire];
})();
const LLUVIA_SONG = LLUVIA_SONGS[0];
