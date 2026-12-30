/* ========================================
   THE RAIN SONG / BAG (js/game/lluvia/store.js)
   What is hers of the rain: goticas, what she has taken home, what stands on the pier, how far she is with every
   song. Kept in GameState.bag('lluvia'):

     { coins, own: { 'bowls:negro': 1 }, with: { bowls: 'negro', ... }, met, taught, heard, played, song, way, lag,
       best: { 'nana/suave': { hit, of, run } }, woke: { nana: 0..3 }, open: { aire: 1 }, day: { date, hearts } }
   Everything is looked at when it is read: what does not make sense is left out, and nothing else is lost.

     LluviaBag.bag()   .keep()   .coins   .price(kind, id)   .owns(kind, id)   .get(kind, id) -> 'ok' | 'poor'
     LluviaBag.with(kind)   .wear(kind, id)   .tryOn(kind, id)   .tryOn()       what is seen but not hers yet
     LluviaBag.open(song)   .unlock(song) -> 'ok' | 'poor'      can it be played?  open it now
     LluviaBag.pay({ song, way, hit, of, run, up }) -> { coins, hearts, lines: [[n, why]], opened }      a song is over
   ======================================== */

const LluviaBag = (function () {
  const N = {}, KINDS = Object.keys(LLUVIA_SHOP), SONGS = LLUVIA_SONGS.map(s => s.id), WAYS = ['espera', 'suave', 'viva'], seen = new WeakSet(), own = (o, k) => Object.prototype.hasOwnProperty.call(o, k), plain = o => o && typeof o === 'object' && !Array.isArray(o) ? o : {}, whole = (v, most) => Number.isFinite(v) && v > 0 ? Math.min(most, Math.floor(v)) : 0;
  const E = () => ECONOMY.rain; let trying = {}; N.KINDS = KINDS; N.FIRST = {}; for (const k of KINDS) N.FIRST[k] = Object.keys(LLUVIA_SHOP[k].things)[0]; N.list = kind => Object.keys(LLUVIA_SHOP[kind].things);
  function bag() {
    const d = GameState.bag('lluvia'); if (seen.has(d)) return d; seen.add(d); const got = plain(d.own), use = plain(d.with), best = plain(d.best), woke = plain(d.woke), open = plain(d.open), day = plain(d.day);
    d.coins = whole(d.coins, 1e6); d.played = whole(d.played, 1e6); d.lag = whole(d.lag, 400); d.own = {}; d.with = {}; d.best = {}; d.woke = {}; d.open = {}; for (const k of ['met', 'taught', 'heard']) d[k] = d[k] ? 1 : 0;
    for (const k of KINDS) { for (const id of N.list(k)) if (own(got, k + ':' + id)) d.own[k + ':' + id] = 1; if (typeof use[k] === 'string' && N.list(k).includes(use[k]) && (use[k] === N.FIRST[k] || d.own[k + ':' + use[k]])) d.with[k] = use[k]; }
    for (const s of SONGS) { if (own(open, s)) d.open[s] = 1; if (own(woke, s)) d.woke[s] = whole(woke[s], 3); for (const w of WAYS) { const b = plain(best[s + '/' + w]), of = whole(b.of, 999); if (of) d.best[s + '/' + w] = { hit: Math.min(of, whole(b.hit, 999)), of, run: whole(b.run, 999) }; } }
    d.day = { date: typeof day.date === 'string' ? day.date : '', hearts: whole(day.hearts, 999) }; if (!WAYS.includes(d.way)) d.way = 'espera'; if (!SONGS.includes(d.song) || !opened(d, d.song)) d.song = SONGS[0]; return d;
  }
  N.bag = bag; N.keep = () => GameState.keepBag('lluvia'); Object.defineProperty(N, 'coins', { get: () => bag().coins });
  N.price = (kind, id) => plain(E().shop[kind])[id]; N.owns = (kind, id) => id === N.FIRST[kind] || !!bag().own[kind + ':' + id];
  N.get = (kind, id) => { const v = N.price(kind, id), d = bag(); if (v === undefined || N.owns(kind, id)) return 'ok'; if (d.coins < v) return 'poor'; d.coins -= v; d.own[kind + ':' + id] = 1; d.with[kind] = id; N.keep(); return 'ok'; };
  N.with = kind => trying[kind] || bag().with[kind] || N.FIRST[kind]; N.wear = (kind, id) => { if (N.owns(kind, id)) { bag().with[kind] = id; N.keep(); } }; N.tryOn = (kind, id) => { trying = kind ? { [kind]: id } : {}; };

  /* ---------- Songs ---------- */

  // One is open when the one before it has been played to its end, or when she did not want to wait
  const played = (d, s) => WAYS.some(w => d.best[s + '/' + w]), opened = (d, s) => { const i = SONGS.indexOf(s); return i === 0 || i > 0 && (!!d.open[s] || played(d, SONGS[i - 1])); };
  N.open = s => opened(bag(), s); N.played = s => played(bag(), s); N.unlock = s => { const v = E().songs[s], d = bag(); if (opened(d, s)) return 'ok'; if (v === undefined || d.coins < v) return 'poor'; d.coins -= v; d.open[s] = 1; N.keep(); return 'ok'; };
  N.best = (s, w) => bag().best[s + '/' + w]; N.woke = s => bag().woke[s] || 0;
  const today = () => { const d = new Date(), z = v => String(v).padStart(2, '0'); return d.getFullYear() + '-' + z(d.getMonth() + 1) + '-' + z(d.getDate()); };
  N.pay = q => {
    const d = bag(), R = E(), key = q.song + '/' + q.way, was = d.best[key], next = SONGS[SONGS.indexOf(q.song) + 1], shut = next && !opened(d, next), fresh = !played(d, q.song), lines = [[R.play, 'por tocar']], drops = Math.round(R.drops * Math.min(1, q.hit / Math.max(1, q.of)));
    if (drops) lines.push([drops, 'por las gotas que sonaron']); if (!was) lines.push([R.first, fresh ? 'por tu primera vez con ella' : 'por tocarla de otra manera']); const from = d.woke[q.song] || 0; for (let i = from; i < Math.min(3, q.up); i++) lines.push([R.wake[i], LLUVIA_WORDS.awake[i].toLowerCase()]); d.woke[q.song] = Math.max(from, Math.min(3, q.up));
    if (!was || q.hit / q.of >= was.hit / was.of) d.best[key] = { hit: q.hit, of: q.of, run: Math.max(q.run, was ? was.run : 0) }; d.played++; const coins = lines.reduce((n, l) => n + l[0], 0); d.coins += coins;
    if (d.day.date !== today()) d.day = { date: today(), hearts: 0 }; const hearts = fresh ? R.hearts.first : Math.min(R.hearts.again, Math.max(0, R.hearts.most - d.day.hearts)); if (!fresh) d.day.hearts += hearts; N.keep(); return { coins, hearts, lines, opened: shut && opened(d, next) ? next : null };
  };
  return N;
})();
