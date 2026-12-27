/* ========================================
   FILMS: what the two cinemas show. The same kind of entry as in js/data/shows.js,
   and besides
     card(P, end)      what is behind the title, and behind FIN
     poster(P)         the poster: a stage 100 high and 71 wide; or posterItem: a thing from js/data/items.js
     bye               one last line under FIN
     music             { beat, root (60 = C), chords: [[0, 4, 7] ...], tune: [0, null, 4 ...] } ours, note by note
   A film is a small story: somebody wants something, something gets in the way,
   somebody helps. Between a minute and a half and three minutes, and it ends well.
   ======================================== */

(function () {
  const sin = Math.sin, cos = Math.cos, abs = Math.abs, TAU = Math.PI * 2, hash = (a, b) => WOL.ShowsArt.hash(a, b), clamp = (v, a, b) => v < a ? a : v > b ? b : v, mix = (a, b, k) => a + (b - a) * k;
  const film = o => SHOWS.push(Object.assign({ kind: 'film' }, o));

  /* ---------- Un barquito para dos: the oldest one, and nobody touches it ---------- */

  film({ id: 'barquito', name: 'Un barquito para dos', about: 'La favorita de siempre: dos, un barco y la tarde entera', bye: 'y siguen navegando', posterItem: 'poster-boat', like: 1.3, card: P => P.old(1), titleAt: 24, endAt: 30, music: { beat: 0.62, root: 62, chords: [[0, 4, 7], [-3, 0, 4], [5, 9, 12], [7, 11, 14]], tune: [7, null, 4, null, 2, 4, 7, null, 9, null, 7, 4, 2, null, null, null, 4, null, 0, null, 2, 4, 2, null, 0, null, null, null, null, null, null, null] },
    scenes: [{ long: 104, out: 'cut', amb: [['water', 1.7, 2.6, 0.4], ['breeze', 6, 12, 0.4]], draw: P => P.old(1) }] });
})();
