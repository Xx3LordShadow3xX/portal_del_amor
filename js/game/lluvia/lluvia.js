/* ========================================
   THE SONG OF THE RAIN
   In Lluvia de Corazones there is a pier with five bowls (pier.js), and now and then a drop falls into one of them. Whoever
   touches it sits down before them: he plays the guitar, the rain falls into the bowls, and she makes it sound.
   Nothing can be lost: a drop she misses bursts on the wood beside its bowl, and the song goes on.
   The scene is 'rain-bowls' (js/game/lluvia/view.js).

     Lluvia.here()     can it be opened now?     Lluvia.open()     Lluvia.close()     Lluvia.now  for tests

   Sound: sound.js. Pictures: bowls.js, lights.js, the falling notes: track.js. What is hers: store.js. Songs and things: pages.js. Just
   playing: free.js. The scores: js/data/lluvia-songs.js, his words: js/data/lluvia.js. Cards: css/chess.css, css/lluvia.css.

   The clock of the song is the clock of the sound card. The picture asks it where the song is, less the time a tone
   needs to the ear, and never counts frames.
   ======================================== */

const Lluvia = (function () {
  const N = {}, W = LLUVIA_WORDS, B = LluviaBag, DROP = '<svg class="crown gotica" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.600c4 5 6.500 8.300 6.500 12a6.500 6.500 0 0 1-13 0c0-3.700 2.500-7 6.500-12Z"/></svg>', LOVE = '♥︎', HOME = 'heart-rain', VIEW = 'rain-bowls', AHEAD = 0.35, one = l => l[Math.random() * l.length | 0];
  // fall: seconds a drop is on its way; early, late: how far from its beat she may be, seconds; both: two at once need two hands
  const WAYS = { espera: { fall: 2.8, early: 0.45, late: 1e9, wait: true }, suave: { fall: 2.8, early: 0.26, late: 0.26 }, viva: { fall: 2.1, early: 0.18, late: 0.18, both: true, more: true }, oir: { fall: 2.6, listen: true } };
  let el = null, S = null, V = null, D = null, ctx = null, rain = null, song = null, test = null, leave = 0, said = 0, quiet = 0, told = {}, tuned = false, level = -1, rests = false, downs = {}, page = '', pending = null, queue = [], demo = -1, pages = null, free = null;
  const make = (tag, cls, parent, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text !== undefined) n.textContent = text; if (parent) parent.append(n); return n; }, button = (cls, parent, text, fn) => { const b = make('button', cls, parent, text); b.type = 'button'; b.addEventListener('click', fn); return b; }, svg = d => '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + d + '"/></svg>';
  const whole = (v, a, b, or) => Number.isFinite(v) ? Math.max(a, Math.min(b, Math.round(v))) : or, keep = B.keep, bag = B.bag;
  const cur = () => LLUVIA_SONGS.find(s => s.id === bag().song) || LLUVIA_SONG, note = (k, high) => (song ? song.score : free && free.on ? LLUVIA_SONG : cur()).water[high ? 1 : 0][k];

  /* ---------- Sound ---------- */

  // As loud as she has set the sound of the house, and silent when that is
  function loud() { const a = AmbientSound.state, v = a.muted || document.hidden ? 0 : Math.min(1.8, 1.35 * Math.pow(a.level / 0.6, 1.4)); if (v !== level && D) { level = v; D.level(v, 0.12); } }
  function wake() {
    if (!ctx) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return; try { ctx = new C({ latencyHint: 'interactive' }); } catch (e) { return; } D = LluviaSound.desk(ctx, { level: 0 }).look(B.with('bowls'), B.with('guitars')).need(cur()); level = -1; }
    if (ctx.state !== 'running') ctx.resume().catch(() => {});
  }
  const sounds = () => !!D && tuned && ctx.state === 'running', delay = () => D.late() + bag().lag / 1000;
  // Her own song waits while the rain plays, and goes on afterwards
  function hush() { if (typeof MusicPlayer !== 'undefined' && MusicPlayer.musicPlaying) { rests = true; MusicPlayer.pauseSong(); } }
  function back() { if (!rests) return; rests = false; setTimeout(() => { if (!Stage.on && !MusicPlayer.musicPlaying) MusicPlayer.playSong(); }, 900); }

  /* ---------- The song ----------
     pos       where it is, in beats, for the picture          zero   when beat 0 was, on the clock of the sound
     notes     state 0: on its way, 1: played, 2: it fell beside the bowl                                       */

  function start(way, score) {
    if (!tuned) return; stop(); wake(); hush(); if (D && !D.ready) { pending = () => start(way, score); say(W.tuning, 99); return; } test = null; const w = WAYS[way], q = score || cur(), list = (w.more ? q.bowls.concat(q.more || []) : q.bowls).slice().sort((a, b) => a.at - b.at), spb = 60 / q.bpm, wait = w.fall > 2 ? 2.2 : 1.8;
    song = { way, w, score: q, spb, pos: -wait / spb, sent: 0, g: 0, h: 0, f: 0, zero: sounds() ? ctx.currentTime + wait : null, notes: list.map(n => ({ at: n.at, k: n.k, m: n.m, p: n.p, hold: n.hold, state: 0 })), run: 0, best: 0, hit: 0, of: list.length, up: 0, hang: 0, arp: 0, done: 0, lesson: !!score, step: -1 };
    for (const n of song.notes) { const o = song.notes.find(o => o !== n && o.at === n.at); if (o) n.pair = o; }
    V.mood(q.tint, q.meter); V.track.fall = w.fall; V.track.bar = spb; V.track.on = true; V.track.notes = []; said = 0; el.say.classList.remove('on'); show('song'); if (!w.listen && !score) say(one(W.start), 1.5);
    if (sounds() && rain) rain.to(0.075, ctx.currentTime, 0.8);
  }
  function rest() { if (!V) return; said = Math.min(said, 0.01); V.mood(cur().tint, cur().meter); V.track.on = false; V.track.notes = []; V.track.slow = 1; V.time(null); V.fill(0); V.wake(0); for (const b of V.bowls) b.wait = false; }
  function stop() { pending = null; queue = []; const was = free && free.on; if (was) free.stop(); if (!song && !test && !was) return; if (song) for (const n of song.notes) if (n.voice) n.voice.stop(0.2); song = test = null; downs = {}; rest(); if (D) D.hush(0.2); rain = null; if (Stage.name === 'lluvia') show('menu'); }
  function finish() {
    const s = song, b = bag(); song = null; downs = {}; rest(); if (rain && sounds()) rain.to(0.05, ctx.currentTime, 1.5);
    if (s.lesson) { b.taught = 1; keep(); show('menu'); say(W.taught); return; }
    if (s.w.listen) { b.heard = 1; keep(); show('menu'); say(one(W.heard)); return; }
    const hit = whole(s.hit, 0, 999, 0); s.pay = B.pay({ song: s.score.id, way: s.way, hit, of: s.of, run: s.best, up: s.praise || 0 }); if (s.pay.hearts) GameState.earn(s.pay.hearts, { why: 'lluvia', say: LLUVIA_TITLES[s.score.id].name }); show('over', s); coins(s.pay.coins); chime(0.7);
    say(one(W.over[hit / s.of > 0.9 ? 0 : hit / s.of > 0.55 ? 1 : 2])); if (s.pay.opened) queue.push([4.4, () => say(W.opened[s.pay.opened])]);
  }
  // Goticas falling into the smallest bowl
  function chime(wait) { if (sounds()) [79, 83, 86].forEach((m, i) => D.drop(ctx.currentTime + (wait || 0) + i * 0.09, 0.16, 0.2 * i - 0.2, i)); }
  // Where the song is for the ear, `ago` seconds ago
  const heard = (s, ago) => s.zero === null || !sounds() || s.hang ? s.pos : (ctx.currentTime - (ago || 0) - s.zero - delay()) / s.spb;

  function go(dt) {
    const s = song, w = s.w, first = w.wait ? s.notes.find(n => !n.state) : null, limit = first ? first.at : Infinity; let ahead = dt / s.spb;
    if (s.hang) ahead = 0;
    else if (s.zero === null && sounds()) { s.zero = ctx.currentTime + delay() - s.pos * s.spb; s.sent = Math.max(s.sent, s.pos); }     // the sound woke up later than the picture: what has passed stays silent
    else if (s.zero !== null && sounds()) {
      // The clock of the sound moves in steps; the picture runs evenly and lets itself be pulled along, never back
      const off = heard(s) - s.pos - ahead; ahead += Math.abs(off) > 0.5 && !w.wait ? off : Math.max(-ahead * 0.9, off * Math.min(1, dt * 7));
    }
    s.pos += ahead;
    if (s.pos >= limit) { s.pos = limit; if (!s.hang) { s.hang = 0.001; s.arp = 0; } s.hang += dt; }
    if (s.zero !== null && sounds() && !s.hang) { const to = Math.min(limit, (ctx.currentTime + AHEAD - s.zero) / s.spb); if (to > s.sent) { LluviaSound.arrange(D, s.score, s.sent, to, s.zero, { bowls: !!w.listen }); s.sent = to; } }
    if (s.hang > 1.1) rock(s, dt);
    const p = s.pos, at = heard(s), G = s.score.guitar, H = s.score.heart, passed = n => n.at < p || n.at === p && !s.hang;
    V.time(p); V.track.slow = s.hang ? 0.3 : 1; V.fill(s.lesson ? 0.2 : 0.45 * p / s.score.beats + (s.score.high(p) ? 0.55 : 0));
    for (; s.f < G.length && G[s.f].at <= p + 0.36; s.f++) V.grip(G[s.f]);
    for (; s.g < G.length && passed(G[s.g]); s.g++) V.pluck(G[s.g]);
    for (; s.h < H.length && passed(H[s.h]); s.h++) V.beat(0.7 + H[s.h].p);
    // Half a frame early, so that half of them are shown before and half after
    for (const n of s.notes) {
      const left = (n.at - p) * s.spb; if (left > w.fall) break;
      if (!n.state) { if (w.listen && left <= dt * 0.5) { n.state = 1; n.shown = !!n.hold; V.hit(n.k, n.p, view(n, p)); n.shown && (n.held = true); } else if (!w.listen && !w.wait && (n.at - at) * s.spb < -w.late) lose(n); }
      else if (n.state === 2) n.lost += dt;
      if (n.held) { n.flow = (n.flow || 0) - dt; if (p >= n.at + n.hold - 0.08) { n.held = false; n.shown = false; if (n.voice) { n.voice.stop(0.5); n.voice = null; } V.hit(n.k, 0.42); } else if (n.flow < 0) { n.flow = 0.17; V.pour(n.k); } }
      else if (n.shown && p > n.at + n.hold) n.shown = false;
      if (n.state === 2 && n.lost > 0.46 && !n.fell) { n.fell = true; V.miss(n.k, n.side); }
    }
    V.track.notes = s.notes.filter(n => (n.at - p) * s.spb < w.fall && (!n.state || n.shown || n.state === 2 && n.lost < 0.46)).map(n => view(n, p));
    for (const b of V.bowls) b.wait = !!s.hang && s.notes.some(n => !n.state && n.at === p && n.k === b.k);
    if (s.lesson && first) { const i = [...new Set(s.score.bowls.map(n => n.at))].indexOf(first.at); if (i !== s.step && (first.at - p) * s.spb < 2) { s.step = i; say(W.lesson[i], 99); } }
    el.line.style.transform = 'scaleX(' + Math.max(0, Math.min(1, p / s.score.beats)).toFixed(4) + ')'; if (p > s.score.beats) finish();
  }
  const view = (n, p) => ({ k: n.k, left: (n.at - p) * song.spb, hold: n.hold * song.spb, p: n.p, held: n.held, free: n.shown && !n.held, lost: n.state === 2 ? n.lost : 0, side: n.side, pair: n.pair && !n.pair.state ? n.pair.k : undefined });
  // While the rain waits for her he keeps the chord going, softly
  function rock(s, dt) {
    if ((s.arp -= dt) > 0) return; s.arp = s.spb / 2; const from = Math.floor(s.pos / 2) * 2, l = s.score.guitar.filter(n => !n.slide && n.at >= from && n.at < from + 2); if (!l.length) return; const i = s.turn = ((s.turn === undefined ? -1 : s.turn) + 1) % l.length, n = l[i]; V.pluck(Object.assign({}, n, { p: n.p * 0.5 })); if (!i) V.beat(0.75); if (sounds()) { D.guitar(n.m, ctx.currentTime + 0.01, n.p * 0.6, n.line); if (!i) D.beat(ctx.currentTime + 0.01, 0.2); }
  }
  function lose(n) {
    const s = song; n.state = 2; n.lost = 0.001; n.side = n.k < 2 ? -1 : n.k > 2 ? 1 : Math.random() < 0.5 ? -1 : 1; if (sounds()) D.plop(n.k, ctx.currentTime + 0.44, 0.34);
    s.up = Math.max(0, s.up - 1); s.run = s.up ? s.score.steps[s.up - 1] : 0; V.wake(s.up); if (!s.slip) { s.slip = 1; say(W.slip); }
  }
  // n: a note of the song; own: it was her finger, not the one that fell together with it
  function strike(n, own) {
    const s = song; n.state = 1; n.when = performance.now(); if (sounds()) D.bowl(n.k, n.m, ctx.currentTime, Math.max(0.62, n.p) * (own ? 1 : 0.8)); V.hit(n.k, Math.max(0.6, n.p), view(n, s.pos)); s.hit++; s.run++; s.best = Math.max(s.best, s.run);
    if (n.hold && own !== undefined) { n.held = n.shown = true; n.flow = 0.3; if (sounds()) n.voice = D.sing(n.k, n.m, ctx.currentTime + 0.05, n.p); }
    const up = (s.score.steps || [99]).filter(v => s.run >= v).length; if (up > s.up && !s.lesson) { s.up = up; V.wake(up); if (!s.praise || s.praise < up) { s.praise = up; say(one(W.wakes[up - 1])); } }
    if (s.hang && !s.notes.some(o => !o.state && o.at === s.pos)) { s.hang = 0; s.turn = undefined; if (sounds()) s.zero = ctx.currentTime - s.pos * s.spb; for (const b of V.bowls) b.wait = false; }
  }
  /* Her hand on a bowl. id: which finger or key, so that letting go is known; ago: how old the event is, seconds */
  function press(k, id, ago) {
    if (!V || !tuned) return; wake(); V.touch(k); const c = el.keys[k]; c.classList.add('on'); clearTimeout(c.off); c.off = setTimeout(() => c.classList.remove('on'), 170); if (test) { tapped(ago); V.hit(k, 0.5); return; }
    const s = song, now = sounds() ? ctx.currentTime : 0;
    if (s && !s.w.listen) {
      const p = heard(s, ago), w = s.w, n = s.notes.find(n => !n.state && n.k === k && (n.at - p) * s.spb < w.early && (p - n.at) * s.spb < w.late);
      if (n) { const mine = [n]; strike(n, true); if (n.pair && !n.pair.state && (!w.both || id !== 'key' + k)) { strike(n.pair, false); mine.push(n.pair); } downs[id] = mine; return; }
      // The other one of two had already sounded for her: it is the same drop, not a second one
      if (s.notes.some(n => n.k === k && n.state === 1 && n.pair && performance.now() - n.when < 260)) return;
      if (sounds()) D.bowl(k, note(k, s.score.high(p)), now, 0.42); V.hit(k, 0.4); return;
    }
    if (sounds()) D.bowl(k, note(k, s && s.score.high(s.pos)), now, 0.8); V.hit(k, 0.8); if (free && free.on) { free.note(k); return; }
    if (!s && B.with('bowls') === 'mezcla' && page === 'menu') { told[k] = (told[k] || 0) + 1; if (told[k] === 1 && Object.keys(told).length > 1) say(W.bowls[k]); else if (quiet < 0) say(one(W.play)); }
  }
  function release(id) { const l = downs[id]; delete downs[id]; if (l && song) for (const n of l) if (n.held) { if (song.pos > n.at + n.hold - 0.45) continue; n.held = false; if (n.voice) { n.voice.stop(0.35); n.voice = null; } } }

  /* ---------- Does the sound come late? ----------
     A drop on every beat into the middle bowl. She taps when she hears it; how far behind that is, is the way from
     the computer to her ear, and the picture waits just as long */
  const EVERY = 0.9;
  function measure() { stop(); wake(); hush(); if (!sounds()) return; test = { t0: ctx.currentTime + 1.6, sent: 0, taps: [] }; V.track.fall = 1.8; V.track.on = true; show('late'); say(W.late, 99); }
  function testing() { const q = test, now = ctx.currentTime; if (q.t0 + q.sent * EVERY < now + AHEAD) { D.bowl(2, note(2), q.t0 + q.sent * EVERY, 0.8); q.sent++; } const at = (now - q.t0 - delay()) / EVERY, n = Math.floor(at); if (at > 0 && n !== q.seen) { q.seen = n; V.hit(2, 0.7, { k: 2, left: 0, p: 0.8 }); V.beat(0.8); } V.track.notes = [1, 2, 3].map(i => Math.floor(at) + i).filter(i => i >= 0).map(i => ({ k: 2, left: (i - at) * EVERY, hold: 0, p: 0.8 })).filter(n => n.left < 1.8); }
  function tapped(ago) {
    const q = test; if (!sounds()) return; const at = (ctx.currentTime - (ago || 0) - q.t0 - D.late()) / EVERY, i = Math.floor(at + 0.25); if (i < 0) return; q.taps.push((at - i) * EVERY * 1000); const n = q.taps.length; el.count.textContent = n < 6 ? 'Van ' + n + ' de 6' : ''; if (n < 6) return;
    const l = q.taps.splice(0).sort((a, b) => a - b), m = (l[2] + l[3]) / 2, v = m > 45 ? whole(m / 10, 0, 40, 0) * 10 : 0; lag(v); el.count.textContent = ''; say(W.lateDone[v ? 1 : 0], 99);
  }
  function lag(v) { const b = bag(); b.lag = whole(v, 0, 400, 0); keep(); if (el.lag) el.lag.textContent = b.lag ? 'La lluvia espera ' + b.lag + ' milésimas' : 'La lluvia no espera nada'; }

  /* ---------- The card and his words ---------- */

  function build(root) {
    el = { root }; el.say = make('div', 'chess-say', root); el.words = make('p', '', el.say); el.words.setAttribute('role', 'status'); el.card = make('aside', 'chess-card', root);
    const top = make('header', 'chess-top', el.card); el.back = button('round chess-back', top, '', () => goBack && goBack()); el.back.setAttribute('aria-label', 'Volver'); el.back.title = 'Volver'; el.back.innerHTML = svg('M14.500 5.500 8 12l6.500 6.500'); el.title = make('h2', '', top); el.coins = make('span', 'chess-crowns lluvia-coins', top); el.coins.title = W.money; el.coins.innerHTML = DROP + '<b></b>'; coins(); const x = button('round', top, '', () => Stage.close()); x.setAttribute('aria-label', 'Dejar de tocar'); x.title = 'Cerrar'; x.innerHTML = svg('m6.500 6.500 11 11M17.500 6.500l-11 11');
    el.body = make('div', 'chess-body', el.card); el.line = make('i');
    // Under every bowl its key. They are buttons too, for whoever goes from one to the next with the keyboard
    el.keys = LLUVIA_BOWLS.map((b, k) => { const c = make('button', 'lluvia-key', root, b.key); c.type = 'button'; c.addEventListener('click', e => { if (!e.detail) press(k, 'tab', 0); }); c.addEventListener('pointerdown', e => { e.preventDefault(); press(k, 'p' + e.pointerId, age(e)); }); return c; });
    Shell.pane({ el: el.card, name: 'lluvia', radius: 26, alpha: () => Shell.value('stage') }, [-0.07, -0.09, -0.04], 0.2);
  }
  const coins = plus => { if (!el) return; el.coins.lastElementChild.textContent = B.coins; if (plus) { const s = make('span', 'chess-plus', el.coins, '+' + plus); s.addEventListener('animationend', () => s.remove()); el.coins.append(el.coins.querySelector('b')); } };
  const lesson = () => start('espera', LLUVIA_SONG.lesson), play = () => bag().taught ? start(bag().way) : lesson();
  let goBack = null;
  // A clean page of the card. back: where the arrow leads, or nothing
  function sheet(name, title, back) { const old = page; page = name; goBack = back || null; el.title.textContent = title; el.back.hidden = !back; el.body.replaceChildren(); el.body.className = 'chess-body ' + name; el.lag = el.count = null; el.root.classList.toggle('playing', name === 'song'); if (pages && (old === 'songs' || old === 'things') && old !== name) { pages.leave(); demo = -1; V.track.on = !!song; V.track.notes = []; } size(innerWidth, innerHeight); return el.body; }
  /* What is hers, or what she is trying on: in the evening, on the keys, and to be heard. loud: she wants to know how it sounds */
  function dress(loud) {
    if (!V) return; const o = {}; for (const k of B.KINDS) o[k] = B.with(k); const was = V.has.drops; V.dress(o); if (D) D.look(o.bowls, o.guitars); const C = LluviaTrack.COLOURS[o.drops];
    if (el) el.keys.forEach((c, k) => { const n = o.bowls === 'mezcla' ? LLUVIA_BOWLS[k].name : LLUVIA_PLACES[k]; c.style.setProperty('--c', C[k]); c.setAttribute('aria-label', 'Tocar ' + n); c.title = n[0].toUpperCase() + n.slice(1); });
    if (page === 'things' && pages) { const falls = loud && pages.kind === 'drops'; if (falls && demo < 0) demo = 0; if (loud && !falls) demo = -1; if (demo < 0) { V.track.on = false; V.track.notes = []; } if (loud && pages.kind === 'bowls') pending = () => { [0, 1, 2, 3, 4].forEach((k, i) => queue.push([i * 0.26, () => press(k, 'show', 0)])); }; if (loud && pages.kind === 'guitars') pending = strum; }
  }
  function strum() { if (!V) return; const l = [[50, 1], [57, 2], [62, 3], [66, 4]]; [0, 1, 2, 3, 2, 3, 1, 2].forEach((n, i) => queue.push([i * 0.2, () => { if (sounds()) D.guitar(l[n][0], ctx.currentTime + 0.01, i ? 0.6 : 0.8, l[n][1]); if (V) V.pluck({ m: l[n][0], line: l[n][1], p: 0.7, low: !n }); }])); }
  // Five of what she is looking at, one after the other, for as long as she looks
  function falling(dt) { const was = demo; demo += dt; V.track.on = true; V.track.fall = 2.8; V.track.beat = null; V.track.notes = []; for (let i = 0; i < 5; i++) for (const n of [Math.floor(demo / 4), Math.floor(demo / 4) + 1]) { const at = n * 4 + i * 0.8 + 1.2, k = [2, 4, 0, 3, 1][i], left = at - demo; if (at > was && at <= demo) { V.hit(k, 0.5, { k, left: 0, p: 0.8 }); if (sounds()) D.bowl(k, note(k), ctx.currentTime, 0.3); } else if (left > 0 && left < 2.8) V.track.notes.push({ k, left, hold: 0, p: 0.8 }); } }
  // The very first time: he greets her, tells her what this is, and shows her how it goes
  function hello(short) {
    if (!short) { show('hello'); bag().met = 1; keep(); } V.he.look(V.she.anchor('her-head')); V.up = true; V.glance = short ? 3 : 9; strum(); const l = short ? [W.how] : W.hello; let at = 0; for (const t of l) { queue.push([at, () => say(t, 99)]); at += 2.2 + t.length * 0.045; } queue.push([at, () => { if (page === 'hello' || short && page === 'menu') lesson(); }]); queue.sort((a, b) => a[0] - b[0]);
  }
  function choose(id) { if (!B.open(id)) return; bag().song = id; keep(); if (D) D.need(cur()); V.mood(cur().tint, cur().meter); }
  function freely() {
    if (!tuned) return; stop(); wake(); hush(); if (!free) free = LluviaFree({ D: () => D, ctx: () => ctx, V: () => V, sounds, delay, say, W }); if (D) D.need(free.need); if (D && !D.ready) { pending = freely; say(W.tuning, 99); return; }
    V.mood([1.02, 0.94, 1.04], 4); V.track.on = false; V.track.bar = 60 / 72; free.start(); show('free'); say(one(W.freeStart)); if (sounds() && rain) rain.to(0.08, ctx.currentTime, 0.8);
  }
  function show(to, s) {
    if (!el) return; const had = el.card.contains(document.activeElement) || page !== to; sheet(to, to === 'song' && !song.lesson ? LLUVIA_TITLES[song.score.id].name : to === 'free' ? W.free : 'Tocar con la lluvia'); const big = (cls, parent, title, about, fn) => { const b = button('chess-big' + cls, parent, '', fn); make('b', '', b, title); if (about) make('span', '', b, about); return b; }; let main = null;
    if (to === 'song') { const w = song.w, l = make('div', 'lluvia-line', el.body); l.append(el.line); el.line.style.transform = 'scaleX(0)'; const row = make('div', 'chess-acts', el.body); main = button('pill', row, song.lesson ? 'Saltar esto' : 'Parar', () => { if (song && song.lesson) { bag().taught = 1; keep(); } stop(); }); if (!song.lesson) make('p', 'hint', row, w.listen ? 'La lluvia toca sola' : W.modes.find(m => m.id === song.way).name); }
    else if (to === 'hello') { const row = make('div', 'chess-acts', el.body); main = button('pill main', row, 'Muéstrame', () => { queue = []; lesson(); }); button('pill', row, 'Ahora no', () => { queue = []; said = 0.01; show('menu'); }); }
    else if (to === 'free') { make('p', 'hint', el.body, 'Los cinco tazones son tuyos: con el mouse, o con A S D F G. Si haces una pausa, él te devuelve lo último que tocaste.'); const row = make('div', 'chess-acts', el.body); main = button('pill', row, 'Ya está', () => { stop(); say(one(W.freeEnd)); }); }
    else if (to === 'late') { make('p', 'hint', el.body, 'Cierra los ojos si te ayuda: solo óyela y toca, seis veces.'); main = big(' main', el.body, 'Tocar cuando suene', '', e => { if (!e.detail) press(2, 'tab', 0); }); main.addEventListener('pointerdown', e => press(2, 'p' + e.pointerId, age(e))); el.count = make('p', 'hint lluvia-count', el.body, 'Van 0 de 6'); el.lag = make('p', 'hint', el.body); lag(bag().lag); const row = make('div', 'chess-acts', el.body); button('pill', row, 'Menos', () => lag(bag().lag - 20)); button('pill', row, 'Más', () => lag(bag().lag + 20)); button('pill', row, 'Ya está', stop); }
    else {
      if (to === 'over') { const n = s.of - s.hit; make('h3', 'fish-title', el.body, n ? n === 1 ? 'Casi todas al agua' : 'Qué bonita lluvia' : 'Todas al agua'); make('p', 'hint', el.body, (n ? s.hit + ' de ' + s.of + ' gotas sonaron en su tazón' : 'Las ' + s.of + ' gotas sonaron en su tazón') + (s.best > 5 ? ', ' + (s.best === s.of ? 'una tras otra.' : s.best + ' de ellas seguidas.') : '.')); }
      if (to === 'over') { const p = make('p', 'lluvia-pay', el.body); p.innerHTML = (s.pay.hearts ? '<span>+' + s.pay.hearts + ' ' + LOVE + '</span>' : '') + '<span>+' + s.pay.coins + ' ' + DROP + '</span>'; make('p', 'hint', el.body, s.pay.lines.map(l => '+' + l[0] + ' ' + l[1]).join(' · ')); }
      const b = bag(), name = LLUVIA_TITLES[b.song].name, now = () => W.modes.find(m => m.id === bag().way), next = to === 'over' && s.pay.opened; main = next ? big(' main', el.body, 'Tocar «' + LLUVIA_TITLES[next].name + '»', 'Se acaba de abrir', () => { choose(next); play(); }) : big(' main', el.body, to === 'over' ? 'Otra vez' : 'Tocar juntos', b.taught ? '«' + name + '»' : 'Él te muestra cómo se toca', play); if (to !== 'over') { const row = make('div', 'fish-deep', el.body); row.setAttribute('role', 'group'); row.setAttribute('aria-label', 'Cómo quieres tocar'); const about = make('p', 'hint', el.body), tell = () => { const q = B.best(bag().song, bag().way), m = now(); about.textContent = m.about + (q && q.of ? ' La mejor: ' + whole(q.hit, 0, 999, 0) + ' de ' + whole(q.of, 0, 999, 0) + '.' : ''); };
      W.modes.forEach(m => { const c = button('chip', row, m.name, () => { bag().way = m.id; keep(); for (const z of row.children) z.setAttribute('aria-pressed', z === c); tell(); }); c.setAttribute('aria-pressed', m.id === b.way); }); tell(); }
      const acts = make('div', 'chess-acts', el.body);
      if (to === 'over') { if (next) button('pill', acts, 'Otra vez', play); button('pill', acts, W.songs, () => pages.songs()); button('pill', acts, 'Cosas', () => pages.things()); button('pill', acts, 'Volver', () => show('menu')); }
      else { const l = make('div', 'chess-ways lluvia-ways'); acts.before(l); big('', l, W.songs, B.open('aire') ? 'Tres para escoger' : 'Una se abre tocando', () => pages.songs()); big('', l, W.free, 'Tú suenas, él te sigue', freely); big('', l, W.things, 'Para estrenar', () => pages.things()); if (b.taught) button('pill', acts, 'Cómo se toca', () => hello(true)); button('pill', acts, '¿Suena tarde?', measure); } for (const n of el.body.querySelectorAll('button')) n.disabled = !tuned;
    }
    if (main && had && tuned) main.focus({ preventScroll: true }); place();
  }
  const age = e => Math.max(0, Math.min(0.12, (performance.now() - e.timeStamp) / 1000));
  function say(text, long) { if (!text || !el) return; el.words.textContent = text; el.say.classList.remove('fresh'); void el.say.offsetWidth; el.say.classList.add('on', 'fresh'); said = long || 2.6 + text.length * 0.06; quiet = 9; }
  /* Over his head, beside the curtains and never on them */
  const spot = (x, y) => { el.say.style.left = x + 'px'; el.say.style.top = y + 'px'; };
  function bubble() {
    if (said <= 0 || !S) return; const p = S.couple.anchor('his-head'), R = Weather.renderer, kx = innerWidth / R.cols, ky = innerHeight / R.rows, G = S.G, y = p.y * ky - 12 * G.u * ky / S.aspect, b = V.bowls[0], side = (G.vx + (b.wx - G.vx) * 0.86 - 13 * G.u) * kx, wide = Math.min(innerWidth * 0.21, side - 24); el.say.style.maxWidth = Math.round(wide) + 'px';
    if (!V.track.on) { el.say.style.maxWidth = Math.round(innerWidth * 0.21) + 'px'; const Y = Math.round(p.y * ky - el.say.offsetHeight * 0.62), c = el.card, low = c.offsetTop + c.offsetHeight + 10, X = (p.x + 15 * G.u) * kx, under = low < p.y * ky + 8; spot(Math.round(under ? X : Math.max(X, c.offsetLeft + c.offsetWidth + 12)), under ? Math.max(Y, low) : Y); return; }
    const w = el.say.offsetWidth, x = Math.max(16, Math.min(side - w - 8, p.x * kx - w * 0.3)); spot(Math.round(x), Math.round(Math.max(y - el.say.offsetHeight, x < el.card.offsetLeft + el.card.offsetWidth ? el.card.offsetTop + el.card.offsetHeight + 8 : 0)));
  }
  function place() { if (!V || !S) return; const R = Weather.renderer, kx = innerWidth / R.cols, ky = innerHeight / R.rows / S.aspect; const y = Math.round(Math.min(innerHeight - 20, (Math.max(...V.bowls.map(b => b.base)) + 7 * S.G.u) * ky)); V.bowls.forEach((b, k) => { const c = el.keys[k]; c.style.left = Math.round(b.wx * kx) + 'px'; c.style.top = y + 'px'; }); }
  // While the drops fall the card is small. Its other pages are wide instead of tall, so that they end above his head
  const SMALL = ['song', 'free', 'late', 'hello', ''];
  function size(w, h) { const card = SMALL.includes(page) || w < 900 ? Math.max(292, Math.min(368, w * 0.24)) : Math.max(430, Math.min(590, w * 0.325)), left = Math.max(18, Math.min(66, w * 0.034)); Object.assign(el.card.style, { width: card + 'px', left: left + 'px', top: Math.max(16, Math.min(40, h * 0.04)) + 'px', right: 'auto', maxHeight: '' }); if (S && w >= 900) { const G = S.G; el.card.style.maxHeight = Math.max(280, Math.round((G.him.y - 99 * G.u) / G.H * h) - el.card.offsetTop) + 'px'; } el.root.classList.toggle('narrow', w < 900); place(); }

  function key(e) { if (e.key === 'Escape' && (song || test || free && free.on)) { stop(); return true; } if (e.key === 'Escape' && goBack) { goBack(); return true; } if (e.ctrlKey || e.metaKey || e.altKey) return false; const k = LLUVIA_BOWLS.findIndex(b => b.key === String(e.key).toUpperCase()); if (k < 0) return false; if (!e.repeat) press(k, 'key' + k, age(e)); return true; }
  window.addEventListener('keyup', e => { const k = LLUVIA_BOWLS.findIndex(b => b.key === String(e.key).toUpperCase()); if (k >= 0) release('key' + k); });
  // The moment the button goes down, not when it comes up again
  const cell = e => { const R = Weather.renderer; return [e.clientX / innerWidth * R.cols, e.clientY / innerHeight * R.rows]; }, find = (x, y) => { const k = V.bowlAt(x, y); return k < 0 && song && !song.w.listen ? V.track.inside(x, y * S.aspect) : k; };
  window.addEventListener('pointerdown', e => { if (Stage.name !== 'lluvia' || !V || e.button || e.target.closest && e.target.closest('button, .chess-card, .chess-say, [role="slider"], input')) return; const k = find(...cell(e)); if (k >= 0) press(k, 'p' + e.pointerId, age(e)); }, true);
  for (const n of ['pointerup', 'pointercancel']) window.addEventListener(n, e => release('p' + e.pointerId), true);
  window.addEventListener('blur', () => { for (const id in downs) release(id); });
  const click = (S2, x, y) => { if (V && find(x, y) < 0) for (const p of V.pets) if (p.hit(x, y)) { p.touch(x, y); break; } }, hot = (S2, x, y) => { if (!V) return false; const k = V.over = find(x, y); return k >= 0 || V.pets.some(p => p.hit(x, y)); };

  function update(dt) {
    if (!Weather.scene) return; if (Weather.current !== VIEW) { Stage.close(); return; } if (Weather.scene.S !== S) enter(); loud();
    if (!tuned) { wake(); if (!D || D.prepare(6)) { tuned = true; if (!told.hi && !bag().met && !bag().taught) { told.hi = 1; hello(); } else { show('menu'); if (!told.hi) { told.hi = 1; say(one(W.open)); } } } }
    else if (D && !D.ready) D.prepare(9); if (pending && tuned && (!D || D.ready)) { const f = pending; pending = null; said = Math.min(said, 0.01); f(); }
    if (queue.length) { const due = []; for (const q of queue) q[0] -= dt; queue = queue.filter(q => q[0] > 0 || !due.push(q)); for (const q of due) q[1](); } if (pages) pages.tick();
    if (sounds() && !rain) { rain = D.rain(0.05, ctx.currentTime + 0.05); }
    if (song) go(dt); else if (free && free.on) free.update(dt); else if (demo >= 0) falling(dt); else if (test && sounds()) testing(); quiet -= dt; if (said > 0 && (said -= dt) <= 0) el.say.classList.remove('on'); bubble();
  }
  // The scene begins anew when the window changes its size
  function enter() { S = Weather.scene.S; V = S.show; V.ondrop = k => { if (sounds() && tuned) D.bowl(k, note(k), ctx.currentTime + 0.005, 0.24); }; dress(); V.mood(song ? song.score.tint : cur().tint, song ? song.score.meter : cur().meter); if (song) { V.track.on = true; V.track.k = 1; V.track.fall = song.w.fall; V.track.bar = song.spb; V.wake(song.up); V.time(song.pos); } else if (test) { V.track.on = true; V.track.fall = 1.8; } place(); }

  N.here = () => !!Weather.scene && innerWidth >= 900 && Weather.current === HOME && !!WOL.HeartRain && N.allowed();
  N.allowed = () => !WOL.Story || WOL.Story.has('lluvia');
  N.open = function () {
    if (Stage.on || !N.here()) return false; leave = 0;
    return Stage.open('lluvia', { build, live: true, hush: true, open() { song = test = rain = pending = null; queue = []; demo = -1; told = {}; pages = pages || LluviaPages({ make, button, say, DROP, coins, chime, dress, choose, play, listen: () => start('oir'), home: () => show('menu'), page: sheet, body: () => el.body }); said = 0; quiet = 0; page = ''; tuned = !!D && D.ready; wake(); hush(); size(innerWidth, innerHeight); Weather.start(VIEW); enter(); show('menu'); if (!tuned) say(W.tuning, 99); }, close() { if (song) for (const n of song.notes) if (n.voice) n.voice.stop(0.2); if (free) free.stop(); B.tryOn(); queue = []; demo = -1; song = test = pending = null; downs = {}; if (D) D.hush(0.25); rain = null; el.say.classList.remove('on'); if (V) rest(); V = S = null; back(); if (ctx) setTimeout(() => { if (!Stage.on && ctx) ctx.suspend().catch(() => {}); }, 1500); if (Weather.current === VIEW) leave = 0.01; }, draw() {}, update, size, key, click, hot });
  };
  N.close = () => Stage.close();
  Object.defineProperty(N, 'now', { get: () => ({ S, V, D, ctx, song, test, el, tuned, start, stop, press, release, page, show, pages, free, freely, choose, queue }) });
  document.addEventListener('visibilitychange', () => { if (document.hidden && (song || test || free && free.on)) stop(); loud(); });

  /* ---------- The way in ----------
     The pier in Lluvia de Corazones (js/game/lluvia/pier.js). The button over its bowls is only there to be pointed
     at, pressed, and to say what it is for */

  const Pier = WOL.LluviaPier; let door = null, shown = null, wait = 3;
  const idle = () => N.here() && !Stage.on && !Panels.current && !Weather.cover && Shell.holder() === null && !document.body.classList.contains('booting');
  function way() { door = make('button', 'fish-door lluvia-door', document.body); door.type = 'button'; door.dataset.ui = ''; make('span', '', door, 'Tocar con la lluvia'); door.hidden = true; door.addEventListener('click', () => { door.blur(); N.open(); }); }
  Weather.overlays.unshift({ update(S2) {
    if (leave) { leave += S2.dt; if (Weather.current !== VIEW || Stage.on) leave = 0; else if (Shell.holder() === null && Shell.cardOpacity() > 0.02 || leave > 1.3) { leave = 0; Weather.start(HOME); return; } }
    if (!N.here()) { Pier.falls = []; if (door && !door.hidden) door.hidden = true; shown = false; return; } if (!door) way(); const on = idle(); if (on !== shown) { shown = on; door.hidden = !on; }
    if (on) { const R = Weather.renderer, kx = innerWidth / R.cols, ky = innerHeight / R.rows, q = Pier.box(S2), at = [q.x * kx | 0, q.y * ky | 0, q.w * kx | 0, q.h * ky | 0]; if (door.dataset.at !== at.join()) { door.dataset.at = at.join(); Object.assign(door.style, { left: at[0] + 'px', top: at[1] + 'px', width: at[2] + 'px', height: at[3] + 'px' }); } }
    Pier.near += ((on && door.matches(':hover, :focus-visible') ? 1 : 0) - Pier.near) * Math.min(1, S2.dt * 9);
    for (const r of Pier.falls) { const was = r.t; r.t += S2.dt; if (was < 0 && r.t >= 0) S2.sound('tazon', { x: 0.2, k: r.k, power: Pier.near > 0.5 ? 1 : 0.6 }); } Pier.falls = Pier.falls.filter(r => r.t < 1.3);
    if ((wait -= S2.dt) < 0) { wait = Pier.near > 0.5 ? 0.7 + Math.random() * 0.5 : 2.6 + Math.random() * 4; Pier.falls.push({ k: Math.random() * 5 | 0, t: -Pier.FALL }); }
  }, draw() {} });
  // One soft tone of a bowl among the sounds of the rain
  AmbientSound.EVENTS.tazon = (bed, at, x, o) => { const m = LLUVIA_BOWLS[o.k].water[0], f = LluviaSound.hz(m), P = bed.voice({ x, g: 0.1 * (o.power || 0.6), wet: 0.8, cut: 5200 }), Q = LluviaSound.SETS[LluviaBag.with('bowls')][o.k].parts.filter(p => p[0] >= 1).slice(0, 3); let end = 0; for (const [q, g, s] of Q) { const n = P.gain(0, P.out); n.gain.setValueAtTime(0, at); n.gain.linearRampToValueAtTime(g * 0.6, at + 0.004); n.gain.setTargetAtTime(0, at + 0.004, s / 7); P.osc('sine', f * q, n, at); end = Math.max(end, s); } P.until(at + end + 0.3); };
  GameState.on('games', q => { if (q.all && Stage.name === 'lluvia') Stage.close(); });
  return N;
})();
