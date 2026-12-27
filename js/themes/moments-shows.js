/* ========================================
   MOMENTS in front of a screen: the television and the cinema, and what the
   animals think of it. What is on: js/engine/shows.js. Written with the tools of
   js/themes/moments.js, see there.

   Whoever sits down first chooses, by taste and by the hour, unless she (the
   visitor) has chosen something in the last ten minutes. They look at what is
   really on: they laugh when something in it giggles, and a film is watched
   until its end. He hardly ever sees it.
   ======================================== */

(function (root) {
  'use strict';
  const WOL = root.WOL, M = WOL.Moments, D = M.D, W = WOL.Wonders, X = WOL.Shows, FUNNY = { giggle: 1, sneeze: 1, hiccup: 1, laugh: 1 }, TENDER = { win: 1, kiss: 1 };
  const near = (S, id) => S.things.find(T => T.it.id === id), seated = (m, n) => m.cast.filter(p => p.sat).length >= n, films = q => X.get(q.p).kind === 'film';
  const alive = (u, m, fn) => () => { if (u.m === m && !m.over) fn(); };
  const bodies = (S, u, m) => m.cast ? m.cast.map(p => p.A) : [u.who ? u.A : S.couple];

  // Which of the sounds of the programme have come by since the last picture
  function cues(m, q) {
    const s = X.get(q.p), was = m.seen; m.seen = q.p === m.saw ? q.t : undefined; m.saw = q.p; if (was === undefined || m.seen === undefined || q.t < was || q.t - was > 1 || q.done || !q.play) return []; const out = [];
    for (const p of s.parts) if (p.snd) for (const c of p.snd) { const at = p.at + c[0]; if (at > was && at <= q.t) out.push(c[1]); } return out;
  }
  const left = q => X.long(q.p) - q.t;

  /* ---------- Who puts it on ---------- */

  function begin(K, S, u, m, T) {
    m.T = T; if (!T || S.tiny) return; const q = X.at(T), who = u.who || (S.rand() < 0.5 ? 'he' : 'she'), choose = () => X.free(S, T) && (!X.lit(S, T) || q.done || S.rand() < 0.5 || films(q) && left(q) < 40);
    if (m.fast) {                                                            // she comes in, and they have been sitting here for a while
      if (choose() && !(films(q) && q.t > 8 && left(q) > 40)) { const id = X.pick(S, T, who), s = X.get(id); X.put(S, T, id, { by: who, t: s.kind === 'film' ? s.total * (0.15 + 0.4 * S.rand()) : undefined }); q.fx = null; } else if (!X.lit(S, T)) { X.power(S, T, true, { by: who }); q.fx = null; }
      stay(u, q); return;
    }
    const start = () => { if (choose()) X.put(S, T, X.pick(S, T, who), { by: who }); else if (!X.lit(S, T)) X.power(S, T, true, { by: who }); stay(u, q); }; m.start = start; if (!m.cast) S.after.push([1.6, alive(u, m, () => { m.on = 1; start(); })]);
  }
  // A film is watched to the end
  const stay = (u, q) => { if (films(q) && !q.done) u.left = Math.max(u.left, Math.min(190, left(q) + 6)); };

  // What both have in common. Returns the state of the screen, or null
  function watch(K, S, u, m, dt) {
    const T = m.T && S.byKey.get(m.T.key); if (!T) return null; const q = X.at(T), lit = X.lit(S, T), all = bodies(S, u, m), awake = all.filter(A => !A.dozes);
    // She has switched it off: then they do something else
    if (!lit) { if (m.on && (m.dark = (m.dark || 0) + dt) > 3.5) u.left = Math.min(u.left, 0.5); return q; } m.dark = 0; m.on = 1;
    if (films(q) && !q.done && m.film !== q.p) { m.film = q.p; stay(u, q); }
    for (const c of cues(m, q)) { if (FUNNY[c] && S.rand() < 0.7) { for (const A of awake) A.laugh(1.5 + S.rand()); if (S.rand() < 0.4 && awake.length) S.sound('giggle', { x: K.across(S, all[0].X, 100), she: u.who !== 'he' }); } else if (TENDER[c] && awake.length && S.rand() < 0.6) { const h = awake[0].anchor('heads'); K.love(S, h.x, h.y - 2, 3); } }
    // The end: the light comes back, and perhaps one more
    if (!q.done && films(q)) m.was = 1; if (q.done && m.was && !m.ended) { m.ended = 1; m.film = null; u.left = Math.min(Math.max(u.left, 9), 14); if (m.wake) m.wake(); if (X.free(S, T) && S.rand() < 0.45) { S.after.push([4, alive(u, m, () => K.say(S, u.who || 'she', u.who ? '¿Y si veo otra?' : '¿Vemos otra?', 2.6))], [8, alive(u, m, () => { if (!q.done || !X.free(S, T)) return; X.put(S, T, X.pick(S, T, u.who || 'she', 'film'), { by: u.who || 'she' }); stay(u, q); })]); } } else if (!q.done) m.ended = 0;
    return q;
  }

  /* ---------- The television ---------- */

  M.define('tv', {
    calm: true,
    begin(K, S, u, m) {
      const A = K.body(S, u), l = S.things.filter(T => T.it.gives === 'tv'), far = T => Math.hypot(T.x - u.place.x, T.z - u.place.z) + (X.lit(S, T) ? 0 : 60); K.pose(m, A, 'sitting', { sit: true }); if (!u.who) u.want.cover = S.rand() < 0.6 ? 1 : 0; m.nap = 18 + S.rand() * 14; begin(K, S, u, m, l.sort((a, b) => far(a) - far(b))[0]);
      m.wake = () => { if (!m.sleep) return; m.sleep = false; m.nap = m.t + 60; A.pose('sitting', { sit: true }); m.looked = null; };
    },
    tick(K, S, u, m, dt) {
      const A = K.body(S, u), T = m.T && S.byKey.get(m.T.key), q = watch(K, S, u, m, dt); if (!q) { u.left = 0; return; }
      if (m.looked !== T.key + T.x && !m.sleep) { m.looked = T.key + T.x; const p = K.at(S, T.x, (T.h || 0) + T.it.h * 0.6, T.z); A.look({ x: p.x, y: p.y }); }
      // He falls asleep, she covers him
      const nap = films(q) ? Math.max(m.nap, X.long(q.p) * 0.5) : m.nap; if (!u.who && m.t > nap && !m.sleep && X.lit(S, T) && !q.done) { m.sleep = true; u.want.cover = 1; A.pose('leaning-together', { sit: true, look: 'down' }); K.say(S, 'she', '¿Ya te dormiste?', 2.6); }
      if (m.sleep) { m.zz = (m.zz || 0) - dt; if (m.zz <= 0) { m.zz = 1.6; const h = A.anchor('his-head'); K.mote(S, { x: h.x - 1, y: h.y - 2.4, vx: -1, vy: -1.2, life: 2.6, g: K.GL.z, c: [0.82, 0.86, 1], glow: 0.25 }); } }
    }
  });

  /* ---------- The cinema ----------
     The lights go down by themselves (Shows), the film runs. He does not see the end of it. */

  M.define('cinema', {
    cast: true, calm: true,
    begin(K, S, u, m) {
      const T = m.seats = K.thing(S, u), two = m.cast.length > 1; m.nap = 26 + S.rand() * 10; begin(K, S, u, m, S.things.find(q => q.it.gives === 'cinema'));
      m.wake = () => { if (!m.sleep || !m.he) return; m.sleep = 0; m.nap = m.t + 70; m.he.A.dozes = false; K.slide(m, m.he, { lie: 0 }, 1.2); K.pose(m, m.he, 'sitting', { sit: true, look: 'up' }); S.after.push([1.4, alive(u, m, () => K.say(S, 'he', S.rand() < 0.5 ? '¡Qué bonito final!' : '¿Ya acabó?', 2.6))]); };
      m.cast.forEach(p => { const x = T.x + (two ? p.who === 'he' ? -25 : 25 : 0); K.go(m, p, x, T.z - 66, () => K.sit(m, p, { x, z: T.z - 20, seat: 46, facing: 'away', pose: 'sitting', look: 'up' }, () => { p.sat = 1; })); });
    },
    tick(K, S, u, m, dt) {
      if (m.over) return; const T = m.seats, x = K.across(S, T.x, T.z), R = S.rand, he = m.he, she = m.she, two = m.cast.length > 1; if (!seated(m, m.cast.length)) return; m.in = (m.in || 0) + dt;
      if (m.start && m.in > 0.8) { const f = m.start; m.start = null; m.on = 1; f(); } const q = m.T ? watch(K, S, u, m, dt) : null, runs = q && X.lit(S, m.T) && q.play && !q.done;
      if (runs && q.vol > 0 && m.T.it.screen.kind === 'cinema' && !X.hush(S)) K.every(m, 'whir', dt, 1.5, 1.9, () => S.sound('whir', { x: 0.7, gain: q.vol }));
      if (!m.sleep) K.every(m, 'corn', dt, 3, 6, () => { const p = m.cast[R() * m.cast.length | 0], h = p.A.anchor('heads'); S.sound('munch', { x }); for (let i = 0; i < 3; i++) K.mote(S, { x: h.x + (R() - 0.5) * 3, y: h.y - 1, vx: (R() - 0.5) * 4, vy: -2.4 - R(), life: 0.8, g: K.GL.o, c: [1, 0.96, 0.82], glow: 0.2 }); });
      // Somebody small walks through the light and is enormous
      if (runs) K.every(m, 'shadow', dt, 24, 40, () => { const l = S.pets.map(q => q.kind); if (!l.length) return; const k = l[R() * l.length | 0]; if (W.shadow(S, k)) S.after.push([4, () => { if (u.m !== m || m.over) return; for (const p of m.cast) if (!m.sleep || p !== he) p.A.laugh(2); S.sound('giggle', { x, she: !!she }); }]); });
      K.every(m, 'come', dt, 5, 9, () => K.gather(S, ['dog', 'saga', 'luna', 'cat'], [[T.x - 146, T.z - 26, 'away'], [T.x + 142, T.z - 30, 'away'], [T.x - 60, T.z - 104, 'away'], [T.x + 66, T.z - 108, 'away']], { long: 34 }));
      const cart = near(S, 'popcorn-cart'); if (cart && !m.stolen && m.t > 14) { const q = S.pets.find(q => q.kind === 'pup' && q.mode === 'stay' && !q.A.busy); if (q) { m.stolen = 1; K.wakePet(S, q, { key: 'watch', x: cart.x + 58, z: cart.z + 26, h: 0, pose: 'playing', base: cart.z + 26, order: null, look: 'left', long: 12 }); m.thief = q; } }
      if (m.thief && m.thief.mode === 'stay' && m.thief.spot && m.thief.spot.key === 'watch' && !m.crunch) { m.crunch = 1; const q = K.at(S, cart.x + 34, 26, cart.z + 20); S.sound('munch', { x: K.across(S, cart.x, cart.z) }); K.say(S, 'pup', '¡crunch!', 2); for (let i = 0; i < 14; i++) K.mote(S, { x: q.x, y: q.y, vx: (R() - 0.3) * 8, vy: -3 - R() * 4, life: 1.1, g: K.GL.o, c: [1, 0.96, 0.82], glow: 0.2 }); }
      const nap = q && films(q) ? Math.max(m.nap, m.fast ? 0 : 60) : m.nap; if (two && runs && m.in > nap && !m.sleep) { m.sleep = 1; he.A.dozes = true; K.slide(m, he, { lie: 0.09 }, 1.6); he.A.pose('sitting', { sit: true, look: 'down' }); S.after.push([2.2, alive(u, m, () => { K.say(S, 'she', '¿Ya te dormiste?', 2.4); K.slide(m, she, { x: she.X - 5, lie: -0.05 }, 1.2); })], [5, alive(u, m, () => { if (!m.sleep) return; m.cover = 0.01; S.sound('cloth', { x }); const h = he.A.anchor('heads'); K.love(S, h.x + 3, h.y - 2, 5); })]); }
      if (m.sleep) K.sleepy(S, he, m, dt); if (m.cover) m.cover = Math.min(1, m.cover + dt / 1.4);
    },
    front(K, fb, S, u, m, p) { if (p.who !== 'he' || !m.cover || !p.A.sits || m.over) return; const s = S.P.s(p.Z), T = m.seats, q = K.at(S, p.X, 104 - 12 * (1 - m.cover), T.z - 8); K.put(fb, S, 'coverlet', D.coverlet, 74, 34, q.x, q.y, s, K.light(S, p.X, 90, p.Z, 0.55), m.cover); },
    end(K, S, u, m) { for (const p of m.cast) { p.lieAt = 0; p.A.dozes = false; } }
  });
  D.coverlet = (c, w, h) => { c.fillStyle = '#c8485e'; c.beginPath(); c.moveTo(2, h); c.quadraticCurveTo(0, h * 0.3, w * 0.24, h * 0.16); c.quadraticCurveTo(w * 0.5, -h * 0.06, w * 0.76, h * 0.16); c.quadraticCurveTo(w, h * 0.3, w - 2, h); c.fill(); c.fillStyle = 'rgba(255,226,196,.8)'; for (let i = 0; i < 4; i++) c.fillRect(w * (0.16 + i * 0.22), h * 0.14, 3.6, h); c.fillRect(2, h * 0.52, w - 4, 3.4); };

  /* ---------- She has the remote ----------
     A look, and a word at most, once she has stopped going through the channels. */

  const LIKES = { cocina: ['Ya me dio hambre', '¿Y si cocinamos eso?'], dibujitos: ['¡Los dibujitos!'], estrellas: ['Qué bonito…'], acuario: ['Qué paz…'], chimenea: ['Así, calientito'], deportes: ['¡Vamos, vamos!'], tiempo: ['¿Va a nevar?'], noticias: ['¿Qué pasó?'], musica: ['¡Súbele!'], retro: ['¡Un clásico!'], naturaleza: ['¡Mira, mira!'], viajes: ['¿Vamos ahí?'], nieve: ['Se fue la señal…', '¿Le pego a la tele?'], barquito: ['¡Nuestra favorita!'] };
  const PLEASED = ['¡Esa me gusta!', 'Buena elección', '¡Sí, esa!'], FILM = ['¡Peli!', 'Shh, ya empieza', 'Hazme un huequito'];
  let due = null;
  X.on((T, what, o) => { if (o.by !== 'her' || what === 'on' || what === 'play') return; due = { T, what, t: what === 'put' ? 1.5 : 0.5 }; });
  function answer(S, T, what) {
    const K = M.kit(), q = X.at(T), s = X.get(q.p), p = K.at(S, T.x, (T.h || 0) + T.it.h * 0.6, T.z), units = (S.two.gone ? [] : [S.two]).concat(S.solo).filter(u => u.mode === 'stay' && !M.hidden(u)); let voice = null;
    for (const u of units) {
      const m = u.m, watching = m && !m.over && (u.act === 'tv' || u.act === 'cinema'); if (watching) { m.looked = null; voice = voice || u; if (what === 'put' && m.sleep && u.act === 'tv') { m.wake(); K.say(S, 'he', '¡La estaba viendo!', 2.4); return; } if (what === 'put') stay(u, q); }
      else if (!m || !m.d.calm && !m.cast) { const A = u.who ? u.A : S.couple; if (!A.busy) { A.look({ x: p.x, y: p.y }); u.glance = 3.4; } if (S.rand() < 0.4) voice = voice || u; }
    }
    if (!voice) return; const who = voice.who || (s.taste && (s.taste.he || 0) > (s.taste.she || 0) ? 'he' : S.rand() < 0.5 ? 'he' : 'she'), any = l => l[S.rand() * l.length | 0]; if (what === 'off') { K.say(S, who, any(['Oye…', 'Bueno, a otra cosa', '¿Ya no?']), 2); return; } if (what === 'pause') { K.say(S, who, any(['Voy por agua', '¿Más palomitas?']), 2); return; } if (what !== 'put') return;
    K.say(S, who, LIKES[s.id] ? any(LIKES[s.id]) : s.taste && s.taste[who] > 1.15 ? any(PLEASED) : any(FILM), 2.4); const A = voice.m && voice.m.cast ? voice.m.cast[0].A : voice.who ? voice.A : S.couple; if (s.taste && s.taste[who] > 1.15) { const h = A.anchor('heads'); K.love(S, h.x, h.y - 2, 4); }
  }

  /* ---------- The animals ----------
     Only who is really in this room, and has nothing better to do. */

  const bag = {}, CATS = ['cat', 'luna'], idle = o => o.mode === 'stay' && !o.A.busy && o.h < 6 && !(WOL.Household && WOL.Household.goal(o.kind));
  // In front of a screen that stands on the floor, or below one on the wall
  const front = (S, K, T, d) => [T.x + d, Math.min(K.DEEP - 12, Math.max(T.z, 20) + 34), 'away'];
  function animals(S, dt) {
    const K = M.kit(); for (const T of X.screens(S)) {
      const q = X.at(T);
      // Fireflies like a film in the open air as well
      if (q.kind === 'sheet' && X.lit(S, T) && (S.hour() >= 19 || S.hour() < 5)) K.every(bag, 'fly', dt, 0.4, 1, () => { const R = S.rand, p = K.at(S, T.x + (R() - 0.5) * 620, 20 + R() * 130, T.z + 10 + R() * 170); K.mote(S, { x: p.x, y: p.y, vx: (R() - 0.5) * 3, vy: -0.7 + R() * 0.9, life: 4 + R() * 3, g: K.GL['•'], c: [1, 0.92, 0.45], glow: 0.7, sway: 5 }); }); if (!X.lit(S, T) || !q.play || q.done || q.p !== 'acuario' && q.p !== 'naturaleza') continue; const px = K.across(S, T.x, T.z), eyes = K.at(S, T.x, (T.h || 0) + T.it.h * 0.55, T.z);
      if (q.p === 'acuario') {
        K.every(bag, 'fish', dt, 9, 18, () => { const o = K.gather(S, CATS, [front(S, K, T, -16), front(S, K, T, 26)], { long: 36, pose: 'sitting' }); return o; });
        for (const o of S.pets) if (CATS.includes(o.kind) && o.spot && o.spot.key === 'watch' && idle(o) && Math.abs(o.A.X - T.x) < 60) { o.A.look({ x: eyes.x + 6 * Math.sin(S.t * 0.6), y: eyes.y }); K.every(bag, 'paw' + o.kind, dt, 6, 11, () => { o.A.pose('pawing', { then: [1.6, 'sitting'] }); if (S.rand() < 0.5) S.sound('tap', { x: px }); if (S.rand() < 0.3) K.say(S, o.kind, '¿miau?', 1.6); }); }
      } else {
        const s = X.get(q.p), t = q.t % s.total, birds = s.parts.some(p => p.birds && t > p.at + 2 && t < p.at + p.long - 2); bag.bark = (bag.bark === undefined ? 1 : bag.bark) - dt; const o = birds && bag.bark <= 0 && S.pets.filter(o => !CATS.includes(o.kind) && o.h < 40 && o.mode === 'stay' && !o.A.busy).sort((a, b) => (a.A.name === 'sleeping') - (b.A.name === 'sleeping'))[0]; if (o) { const was = o.A.name === 'sleeping' ? 'lying' : 'sitting', low = o.h < 6; bag.bark = 26 + S.rand() * 20; o.A.look(eyes); if (low) o.A.face(o.A.X < T.x ? 'right' : 'left', 0.4); o.A.pose(low ? 'alert' : was, { then: [1.8, was, 2, () => o.A.look(null)] }); S.after.push([0.7, () => { K.say(S, o.kind, '¡Guau!', 1.6); S.sound('bark', { x: K.across(S, o.A.X, o.A.Z), power: 0.5 }); }]); }
      }
    }
  }
  Weather.overlays.push({ update(S) {
    if (!S.cabin || !S.things || S.tiny || S.map || S.still || S.hush || !S.pets) { due = null; return; } if (due && (due.t -= S.dt) <= 0) { const d = due; due = null; if (S.byKey.get(d.T.key)) answer(S, d.T, d.what); } animals(S, S.dt);
  } });
})(typeof window !== 'undefined' ? window : globalThis);
