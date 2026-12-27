/* ========================================
   ENGINE / ITEM ART, more of it
   Drawings for js/data/items.js, made with the brushes of js/engine/item-art.js
   (WOL.ItemArt.brush). Centimetres, light from the upper left.
   ======================================== */

(function (root) {
  const WOL = root.WOL, A = WOL.ItemArt, { tone, fade, grad, round, box, flat, ball, oval, shape, line, bend, heart, star, leaf, halo, flame, legs, frame, pot } = A.brush;
  const WOOD = '#8a5636', OAK = '#b9814f', BRASS = '#d9a94f', IRON = '#4a4656', CREAM = '#fff1e2', TAU = Math.PI * 2;

  /* ---------- The cinema ---------- */

  // Three short films without an end: cats on a roof, a boat for two, a rocket on its way
  const FILMS = [
    (c, w, h, t) => {
      c.fillStyle = grad(c, 0, 0, 0, h, '#1d2a63', '#4a4f9c', '#c98ab0'); c.fillRect(0, 0, w, h); for (let i = 0; i < 26; i++) { const a = 0.4 + 0.5 * Math.sin(t * 1.6 + i * 2.3); flat(c, (i * 61) % w, (i * 37) % (h * 0.6), 2.6, 2.6, 'rgba(255,246,214,' + Math.max(0.1, a) + ')'); }
      halo(c, w * 0.68, h * 0.36, 66, '#fff0c0', 0.5); ball(c, w * 0.68, h * 0.36, 31, 31, '#fff1c4', 0.3); oval(c, w * 0.65, h * 0.31, 7, 5, 'rgba(214,190,140,.5)'); oval(c, w * 0.72, h * 0.42, 5, 4, 'rgba(214,190,140,.5)');
      shape(c, '#2b1c40', [0, h], [0, h * 0.78], [w * 0.3, h * 0.64], [w * 0.62, h * 0.78], [w, h * 0.7], [w, h]); box(c, w * 0.12, h * 0.5, 20, 40, 1, '#3a2650', 0.6);
      const cat = (x, y, s, turn) => { const k = '#160d26', sway = Math.sin(t * 1.3 + x) * 9; bend(c, 6 * s, k, x - 13 * s * turn, y - 4 * s, x - 34 * s * turn, y - 8 * s, x - (28 * turn) * s + sway, y - 34 * s); oval(c, x, y - 16 * s, 15 * s, 19 * s, k); ball(c, x + 3 * s * turn, y - 40 * s, 12.5 * s, 11.5 * s, k, 0); for (const e of [-7, 7]) shape(c, k, [x + 3 * s * turn + (e - 5) * s, y - 45 * s], [x + 3 * s * turn + (e + 5) * s, y - 45 * s], [x + 3 * s * turn + e * 1.25 * s, y - 59 * s]); };
      const near = 4 * Math.sin(t * 0.4); cat(w * 0.45 + near, h * 0.72, 1.15, 1); cat(w * 0.58 - near, h * 0.76, 0.95, -1); const u = (t * 0.22) % 1; c.globalAlpha = Math.sin(u * 3.14); heart(c, w * 0.52, h * (0.42 - u * 0.26), 8 + u * 6, '#ff7f9f'); c.globalAlpha = 1;
    },
    (c, w, h, t) => {
      c.fillStyle = grad(c, 0, 0, 0, h * 0.66, '#ff9a72', '#ffc48a', '#ffe9b4'); c.fillRect(0, 0, w, h * 0.66); halo(c, w * 0.34, h * 0.6, 84, '#fff2c8', 0.6); ball(c, w * 0.34, h * 0.6, 27, 27, '#fff4d2', 0.2);
      for (let i = 0; i < 4; i++) oval(c, ((i * 97 + t * 4) % (w + 90)) - 45, h * (0.14 + i * 0.09), 38, 6, 'rgba(255,240,226,.6)'); for (let i = 0; i < 3; i++) { const x = w * (0.55 + i * 0.12) + 9 * Math.sin(t * 0.5 + i), y = h * (0.24 + i * 0.05), f = 4 * Math.sin(t * 5 + i); bend(c, 2.6, '#6a3a5a', x - 9, y - f, x - 4, y - 4, x, y); bend(c, 2.6, '#6a3a5a', x + 9, y - f, x + 4, y - 4, x, y); }
      c.fillStyle = grad(c, 0, h * 0.6, 0, h, '#e88a86', '#7a5fa4', '#2f3a7c'); c.fillRect(0, h * 0.62, w, h); for (let r = 0; r < 6; r++) for (let i = 0; i < 9; i++) line(c, 2.6, 'rgba(255,236,206,' + (0.6 - r * 0.07) + ')', [(i * 41 + r * 17 + 7 * Math.sin(t * 0.9 + r)) % w, h * (0.66 + r * 0.056)], [((i * 41 + r * 17 + 7 * Math.sin(t * 0.9 + r)) % w) + 15, h * (0.66 + r * 0.056)]);
      const x = w * 0.6 + 10 * Math.sin(t * 0.24), y = h * 0.72 + 2.6 * Math.sin(t * 1.4), a = 0.03 * Math.sin(t * 1.4 + 1); c.save(); c.translate(x, y); c.rotate(a); shape(c, '#5a2c3e', [-46, 0], [46, 0], [32, 21], [-32, 21]); shape(c, '#fff4e4', [2, -78], [2, -6], [44, -6]); shape(c, '#ff9aae', [-3, -68], [-3, -6], [-32, -6]); line(c, 3.4, '#3a1c2c', [0, -84], [0, 0]); for (const [d, col] of [[-13, '#33222e'], [9, '#1c141e']]) { ball(c, d - 4, -15, 7, 7, col, 0.2); oval(c, d - 4, -3, 8.5, 9, d < 0 ? '#3f6a4c' : '#b8506e'); } c.restore();
    },
    (c, w, h, t) => {
      c.fillStyle = grad(c, 0, 0, w, h, '#120f33', '#2a1f58', '#4a2a6a'); c.fillRect(0, 0, w, h); for (let i = 0; i < 40; i++) { const s = 1 + i % 3, x = w - ((i * 53 + t * 13 * s) % (w + 20)); flat(c, x, (i * 31) % h, 3 + s * 1.6, 2.2, 'rgba(255,248,226,' + (0.3 + 0.2 * s) + ')', 1); }
      const p = w - ((t * 9) % (w + 160)) + 60; ball(c, p, h * 0.3, 27, 27, '#ff9a72', 0.9); c.save(); c.translate(p, h * 0.3); c.rotate(-0.3); c.strokeStyle = '#ffe0a8'; c.lineWidth = 4; c.beginPath(); c.ellipse(0, 0, 42, 9, 0, 0.2, 3); c.stroke(); c.restore(); const q = w - ((t * 5 + 200) % (w + 120)) + 40; ball(c, q, h * 0.8, 17, 17, '#7fd8c8', 0.9);
      const x = w * 0.42 + 8 * Math.sin(t * 0.6), y = h * 0.54 + 9 * Math.sin(t * 0.9); c.save(); c.translate(x, y); c.rotate(0.08 * Math.cos(t * 0.9)); const f = 17 + 8 * Math.abs(Math.sin(t * 9)); halo(c, -46, 0, 32, '#ffb050', 0.6); shape(c, '#ffb050', [-34, -8], [-36 - f, 0], [-34, 8]); shape(c, '#fff0b4', [-34, -4], [-36 - f * 0.5, 0], [-34, 4]); shape(c, '#d8486a', [-34, -9], [-22, -25], [-8, -13]); shape(c, '#d8486a', [-34, 9], [-22, 25], [-8, 13]); c.fillStyle = grad(c, 0, -16, 0, 16, '#fffaf0', '#e4d4dc', '#9c86a8'); c.beginPath(); c.moveTo(-34, -12); c.quadraticCurveTo(14, -20, 44, 0); c.quadraticCurveTo(14, 20, -34, 12); c.closePath(); c.fill(); ball(c, 9, -1, 8.4, 8.4, '#7fb6e8', 0.8); heart(c, -14, 0, 6.6, '#ff6f98'); c.restore();
    }
  ];
  A.FILMS = FILMS;
  const FILM = { x: 26, y: 20, w: 268, h: 148 };
  /* A film in the space F of a screen. first: 0..1 the very first picture it shows. n: which one comes first */
  A.film = function (c, F, t, first, n) {
    c.save(); c.beginPath(); c.rect(F.x, F.y, F.w, F.h); c.clip(); c.translate(F.x, F.y);
    if (first === undefined) FILMS[(Math.floor(t / 26) + (n || 0)) % 3](c, F.w, F.h, t); else {
      const blink = first < 0.4 && Math.floor(first * 40) % 3 === 0; c.fillStyle = blink ? '#39364a' : grad(c, 0, 0, 0, F.h, '#fff6e4', '#ffe0d2'); c.fillRect(0, 0, F.w, F.h);
      if (first > 0.4) { c.globalAlpha = Math.min(1, (first - 0.4) * 5); c.fillStyle = '#8a2446'; c.font = '700 54px ui-monospace, Consolas, monospace'; c.textAlign = 'center'; c.fillText('Para ti', F.w / 2, F.h * 0.5); heart(c, F.w / 2, F.h * 0.74, 17, '#e8386e'); c.globalAlpha = 1; }
    }
    c.fillStyle = 'rgba(255,244,220,' + (0.05 + 0.04 * Math.sin(t * 23)) + ')'; c.fillRect(0, 0, F.w, F.h); c.restore();
  };
  A.define('screen-cinema', (c, w, h, o) => {
    const own = o.stage === undefined && WOL.Shows ? Catalog.get('screen-cinema').screen : null, p = o.stage, on = o.on, t = o.t || 0, open = p === undefined ? on ? 1 : 0 : Math.min(1, p / 0.45), e = open * open * (3 - 2 * open), F = FILM, V = '#a02a48';
    box(c, 16, 12, w - 32, h - 24, 3, '#2a1c28', 0.8); flat(c, F.x, F.y, F.w, F.h, on ? '#d8dcee' : '#8d8a9c');
    if (own) WOL.Shows.paint(c, own, o); else if (on && (p === undefined || p > 0.45)) {
      c.save(); c.beginPath(); c.rect(F.x, F.y, F.w, F.h); c.clip(); c.translate(F.x, F.y);
      if (p === undefined) FILMS[Math.floor(t / 26) % 3](c, F.w, F.h, t); else {
        // The first picture it ever shows
        const u = (p - 0.45) / 0.55, blink = u < 0.4 && Math.floor(u * 40) % 3 === 0; c.fillStyle = blink ? '#39364a' : grad(c, 0, 0, 0, F.h, '#fff6e4', '#ffe0d2'); c.fillRect(0, 0, F.w, F.h);
        if (u > 0.4) { c.globalAlpha = Math.min(1, (u - 0.4) * 5); c.fillStyle = '#8a2446'; c.font = '700 54px ui-monospace, Consolas, monospace'; c.textAlign = 'center'; c.fillText('Para ti', F.w / 2, F.h * 0.5); heart(c, F.w / 2, F.h * 0.77, 16, '#e8486e'); c.globalAlpha = 1; } else { c.strokeStyle = 'rgba(80,60,80,.6)'; c.lineWidth = 4; c.beginPath(); c.arc(F.w / 2, F.h / 2, 44, 0, TAU); c.stroke(); c.beginPath(); c.moveTo(F.w / 2, F.h / 2); c.arc(F.w / 2, F.h / 2, 44, -1.57, -1.57 + u * 15.7); c.fillStyle = 'rgba(80,60,80,.3)'; c.fill(); }
      }
      // It is an old projector
      c.fillStyle = 'rgba(255,244,220,' + (0.05 + 0.04 * Math.sin(t * 23)) + ')'; c.fillRect(0, 0, F.w, F.h); c.restore();
    }
    // The curtain: gathered at the sides, or closed
    for (const s of [0, 1]) { const wide = (w / 2 - 4) * (1 - e) + 34 * e, x0 = s ? w - wide - 2 : 2, n = 7; for (let i = 0; i < n; i++) { const x = x0 + wide * i / n, q = wide / n + 0.8; c.fillStyle = grad(c, x, 0, x + q, 0, tone(V, 0.12), V, tone(V, -0.46)); c.fillRect(x, 14, q, h - 20 + (i % 2) * 3); } line(c, 3, BRASS, [x0, h - 14], [x0 + wide, h - 14]); }
    box(c, 0, 0, w, 18, 4, tone(V, -0.1), 1.1); for (let i = 0; i < 12; i++) { c.fillStyle = tone(V, i % 2 ? -0.12 : 0.08); c.beginPath(); c.ellipse(w * (i + 0.5) / 12, 18, w / 24, 9, 0, 0, 3.15); c.fill(); } line(c, 3, BRASS, [3, 16], [w - 3, 16]); star(c, w / 2, 9, 7, '#ffe08a');
  });
  // Seen from behind: whoever watches a film turns their back on us
  A.define('sofa-cinema', (c, w, h) => {
    const V = '#8f2f4a'; for (const x of [16, w - 16]) box(c, x - 5, h - 9, 10, 9, 2, tone(WOOD, -0.4)); box(c, 0, 22, 24, h - 30, 9, tone(V, -0.06), 1.1); box(c, w - 24, 22, 24, h - 30, 9, tone(V, -0.2), 1.1); box(c, 12, 4, w - 24, h - 14, 13, V, 1.1);
    for (let r = 0; r < 2; r++) for (let i = 0; i < 6; i++) { const x = 34 + i * (w - 68) / 5, y = 24 + r * 24; ball(c, x, y, 3, 3, tone(V, -0.35), 0.6); line(c, 1.8, 'rgba(50,8,28,.4)', [x, y], [x + (w - 68) / 10, y + 12]); line(c, 1.8, 'rgba(255,190,200,.16)', [x, y], [x - (w - 68) / 10, y + 12]); } line(c, 3, tone(V, 0.35), [22, 7], [w - 24, 7]); box(c, 8, h - 17, w - 16, 9, 3, tone(V, -0.35));
  });
  A.define('projector', (c, w, h, o) => {
    const t = o.t || 0, on = o.on; for (const x of [10, 29, 48]) line(c, 4, tone(WOOD, -0.1), [29, 58], [x, h - 1]); box(c, 9, 50, 42, 8, 2, OAK); box(c, 13, 24, 34, 27, 4, '#5b5a72', 1.2); box(c, 2, 32, 13, 11, 2, '#3a384a', 1); if (on) { halo(c, 3, 37, 17, '#fff0c8', 0.9); oval(c, 3, 37, 3, 5, '#fffbe8'); }
    for (const [x, y, r] of [[19, 13, 12], [43, 14, 11]]) { ball(c, x, y, r, r, '#8a879c', 0.9); for (let i = 0; i < 3; i++) { const a = i * TAU / 3 + (on ? t * 2.6 : 0); oval(c, x + Math.cos(a) * r * 0.52, y + Math.sin(a) * r * 0.52, r * 0.25, r * 0.25, '#3a384a'); } ball(c, x, y, 2, 2, BRASS); } flat(c, 34, 32, 8, 4, on ? '#ffb468' : '#3a384a', 1); for (let i = 0; i < 3; i++) line(c, 1.6, '#3a384a', [20 + i * 4, 44], [20 + i * 4, 48]);
  });
  A.define('popcorn-cart', (c, w, h, o) => {
    const t = o.t || 0, on = o.on, R = '#c8344e'; for (const x of [18, w - 18]) { ball(c, x, h - 14, 13, 13, '#5a3a34'); ball(c, x, h - 14, 9.4, 9.4, '#d9b070', 0.5); for (let i = 0; i < 4; i++) line(c, 1.8, '#5a3a34', [x + Math.cos(i * 0.785) * 9, h - 14 + Math.sin(i * 0.785) * 9], [x - Math.cos(i * 0.785) * 9, h - 14 - Math.sin(i * 0.785) * 9]); }
    box(c, 6, 96, w - 12, 38, 4, R, 1.1); for (let i = 0; i < 4; i++) flat(c, 12 + i * 17, 100, 8, 30, CREAM, 1); box(c, 9, 26, w - 18, 70, 3, on ? '#c98f4a' : '#8f9aae', 0.5); if (on) { c.fillStyle = round(c, w / 2, 40, 50, 'rgba(255,226,160,.75)', 'rgba(226,160,80,.05)'); c.fillRect(12, 29, w - 24, 65); }
    box(c, w / 2 - 13, 38, 26, 13, 4, '#8a879c', 1); line(c, 2, '#6d6b7c', [w / 2, 28], [w / 2, 38]);
    for (let i = 0; i < 26; i++) ball(c, 15 + (i * 17) % (w - 30), 90 - ((i * 7) % 17), 4.4, 3.8, i % 4 ? '#fff6dc' : '#ffe0a0', 0.6); if (on) for (let i = 0; i < 6; i++) { const u = (t * (0.7 + i * 0.13) + i * 0.37) % 1; ball(c, w / 2 + (i - 2.5) * 6 * (0.4 + u), 48 - 66 * u * (1 - u) + 30 * u * u, 3.8, 3.4, '#fffaf0', 0.5); }
    for (const x of [9, w - 13]) flat(c, x, 26, 4, 70, tone(R, -0.1)); for (let i = 0; i < 6; i++) { c.fillStyle = i % 2 ? CREAM : R; c.beginPath(); c.moveTo(4 + i * (w - 8) / 6, 6); c.lineTo(4 + (i + 1) * (w - 8) / 6, 6); c.lineTo(4 + (i + 1) * (w - 8) / 6, 22); c.quadraticCurveTo(4 + (i + 0.5) * (w - 8) / 6, 31, 4 + i * (w - 8) / 6, 22); c.fill(); } box(c, 2, 2, w - 4, 7, 3, BRASS); box(c, w - 8, 98, 8, 5, 2, BRASS);
  });
  A.define('poster-moon', (c, w, h) => frame(c, 0, 0, w, h, 4, '#3a2a30', (q, W, H) => { q.fillStyle = grad(q, 0, 0, 0, H, '#28306e', '#6a4a92'); q.fillRect(0, 0, W, H); ball(q, W * 0.5, H * 0.4, 14, 14, '#fff0bc', 0.4); shape(q, '#f6f0fa', [W * 0.5, H * 0.24], [W * 0.62, H * 0.46], [W * 0.38, H * 0.46]); flat(q, W * 0.4, H * 0.46, W * 0.2, 7, '#d8486a'); flat(q, 5, H * 0.8, W - 10, 4.5, '#ffe9b8'); flat(q, 11, H * 0.9, W - 22, 3, '#c9a6e0'); }, 0));
  A.define('poster-boat', (c, w, h) => frame(c, 0, 0, w, h, 4, '#3a2a30', (q, W, H) => { q.fillStyle = grad(q, 0, 0, 0, H, '#ffb27a', '#ffe0a8'); q.fillRect(0, 0, W, H * 0.6); q.fillStyle = grad(q, 0, H * 0.5, 0, H, '#5a8fc0', '#2f4f86'); q.fillRect(0, H * 0.56, W, H); shape(q, '#7a3448', [W * 0.22, H * 0.54], [W * 0.78, H * 0.54], [W * 0.66, H * 0.65], [W * 0.34, H * 0.65]); shape(q, '#fff6e8', [W * 0.52, H * 0.16], [W * 0.52, H * 0.5], [W * 0.8, H * 0.5]); heart(q, W * 0.36, H * 0.34, 6, '#e8486e'); flat(q, 5, H * 0.8, W - 10, 4.5, '#ffe9b8'); flat(q, 11, H * 0.9, W - 22, 3, '#a8d0f0'); }, 0));

  /* ---------- The spa ---------- */

  A.define('hot-tub', (c, w, h, o) => {
    const t = o.t || 0, on = o.on, S = '#8d8796'; c.fillStyle = grad(c, 0, 0, w, 0, tone(S, 0.25), S, tone(S, -0.4)); c.beginPath(); c.moveTo(2, 20); c.lineTo(10, h - 14); c.quadraticCurveTo(w / 2, h + 9, w - 10, h - 14); c.lineTo(w - 2, 20); c.closePath(); c.fill();
    for (let r = 0; r < 4; r++) for (let i = 0; i < 11; i++) { const x = 9 + i * 23 + (r % 2) * 11, y = 34 + r * 14 + 9 * Math.sin((x / w) * 3.14) * 0.8; if (x > w - 24) continue; box(c, x, y, 21, 12, 4, tone(S, ((i * 7 + r * 5) % 5 - 2) * 0.09), 0.7); }
    oval(c, w / 2, 21, w / 2 - 1, 19, tone(S, 0.3)); oval(c, w / 2, 21, w / 2 - 11, 14.5, tone(S, -0.4)); c.save(); c.beginPath(); c.ellipse(w / 2, 23, w / 2 - 13, 13, 0, 0, 7); c.clip(); c.fillStyle = on ? round(c, w / 2, 24, w / 2, '#c8f6ff', '#5cc4dc', '#2f7fa8') : round(c, w / 2, 24, w / 2, '#6f9fb4', '#3f6a88', '#28486a'); c.fillRect(0, 0, w, 44);
    for (let i = 0; i < 13; i++) { const u = (t * 0.32 + i * 0.29) % 1, x = 22 + (i * 47) % (w - 44); c.strokeStyle = 'rgba(240,255,255,' + 0.6 * (1 - u) + ')'; c.lineWidth = 2; c.beginPath(); c.ellipse(x, 14 + (i * 5) % 18, 3 + u * 12, 1.2 + u * 3.4, 0, 0, 7); c.stroke(); } for (let i = 0; i < 9; i++) line(c, 2, 'rgba(255,255,255,.5)', [26 + i * 24 + 5 * Math.sin(t + i), 17 + (i * 7) % 14], [36 + i * 24 + 5 * Math.sin(t + i), 17 + (i * 7) % 14]); c.restore();
    for (const [x, col] of [[w * 0.2, '#ff9ab0'], [w * 0.8, '#ffc4d2']]) for (let i = 0; i < 5; i++) { const a = i * TAU / 5; oval(c, x + Math.cos(a) * 5 + 4 * Math.sin(t * 0.3 + x), 27 + Math.sin(a) * 2, 4, 2, col); }
  });
  A.define('screen-bamboo', (c, w, h) => { const B = '#c9a05c'; for (let p = 0; p < 3; p++) { const x = 2 + p * (w - 4) / 3, q = (w - 4) / 3, up = p === 1 ? 0 : 5; flat(c, x + 3, 10 + up, q - 6, h - 24, p === 1 ? '#f6e6c8' : '#e4cfa8'); for (let i = 0; i < 4; i++) { const a = [[0.3, 0.3], [0.62, 0.2], [0.4, 0.62], [0.66, 0.74]][i]; line(c, 1.6, '#7f9a5a', [x + q * a[0], h * a[1] + 20], [x + q * a[0] + 3, h * a[1] - 14]); for (const d of [-0.7, -2.4]) leaf(c, x + q * a[0] + 1.6, h * a[1] - 2 + d * 3, d, 13, 3.4, '#86a860'); } box(c, x, 2 + up, 5, h - 6, 2, B, 1); box(c, x + q - 5, 2 + up, 5, h - 6, 2, tone(B, -0.14), 1); for (const y of [8, h * 0.5, h - 18]) box(c, x, y + up, q, 5, 2, tone(B, 0.06), 1); } });
  A.define('candles-spa', (c, w, h, o) => { const t = o.t || 0; oval(c, w / 2, h - 7, w / 2 - 1, 6.5, '#6d6878'); oval(c, w / 2, h - 9, w / 2 - 3, 5, '#8d8796'); [[14, 27, 12], [31, 15, 14], [48, 33, 11]].forEach(([x, y, q], i) => { box(c, x - q / 2, y, q, h - 12 - y, 2, ['#fff1dc', '#ffe0e2', '#f4e8ff'][i], 0.8); line(c, 1.6, '#3a2a30', [x, y], [x, y - 3]); if (o.on) flame(c, x, y - 2, 4.6, t, i); }); for (const [x, y] of [[8, h - 5], [38, h - 3.6], [54, h - 6]]) ball(c, x, y, 5, 3.4, '#4f4a5a'); });
  A.define('towel-stack', (c, w, h) => { [['#7fc4c8', 26], ['#fff6ea', 16], ['#f0b8c4', 6]].forEach(([col, y], i) => { box(c, 2 + i, y, w - 4 - i * 2, 12, 5, col, 0.9); line(c, 1.6, tone(col, -0.3), [5 + i, y + 6], [w - 9, y + 6]); }); });
  A.define('palm-spa', (c, w, h) => { bend(c, 7, '#8a6238', w / 2, h - 30, w / 2 - 7, h * 0.6, w / 2 + 2, 62); for (let i = 0; i < 6; i++) line(c, 1.8, '#5f4224', [w / 2 - 6, 82 + i * 11], [w / 2 + 3, 80 + i * 11]); for (const [a, l] of [[-0.35, 44], [-2.8, 44], [0.25, 40], [-3.4, 40], [-1.05, 42], [-2.1, 42], [0.8, 30], [2.35, 30], [-1.57, 40]]) { leaf(c, w / 2 + 2, 60, a, l, 12, '#4f8a58'); for (let k = 1; k < 4; k++) line(c, 1.3, 'rgba(30,64,44,.4)', [w / 2 + 2 + Math.cos(a) * l * k / 4, 60 + Math.sin(a) * l * k / 4], [w / 2 + 2 + Math.cos(a + 0.24) * l * (k + 0.8) / 4, 60 + Math.sin(a + 0.24) * l * (k + 0.8) / 4]); } pot(c, w / 2, h - 38, 21, 15, 37, '#d8c4b0'); });

  /* ---------- The sauna ---------- */

  A.define('sauna-bench', (c, w, h) => {
    const P = '#d9a066'; const seat = (x, y, W, n) => { for (let i = 0; i < n; i++) box(c, x, y + i * 6, W, 5.4, 1.5, tone(P, 0.14 - i * 0.1), 0.8); };
    for (const x of [8, w / 2, w - 12]) box(c, x, 26, 6, h - 30, 1, tone(P, -0.34)); for (let i = 0; i < 9; i++) flat(c, 10, 34 + i * 7.6, w - 20, 3, 'rgba(70,32,16,' + (0.42 - i * 0.02) + ')'); seat(2, 14, w - 4, 3); for (const x of [2, w / 2 - 3, w - 10]) box(c, x, 62, 7, h - 64, 1, tone(P, -0.2)); seat(0, 48, w, 3); flat(c, 6, 78, w - 12, 5, tone(P, -0.3)); for (const x of [30, w - 64]) { box(c, x, 5, 34, 10, 4, x < 60 ? '#fff6ea' : '#f0b8c4', 0.8); }
  });
  A.define('sauna-stove', (c, w, h, o) => {
    const t = o.t || 0, g = 0.75 + 0.25 * Math.sin(t * 2.1) * Math.sin(t * 5.3); box(c, 24, 0, 13, 28, 2, '#3a3846'); legs(c, h - 13, 12, '#2a2834', 12, w - 12); box(c, 3, 36, w - 6, h - 48, 5, '#4a4656', 1.1); box(c, 12, 56, w - 24, 26, 4, '#26222e', 0.8); if (o.on) { c.globalAlpha = g; c.fillStyle = grad(c, 0, 58, 0, 80, '#ff8a3c', '#ffd27a'); c.fillRect(15, 59, w - 30, 20); c.globalAlpha = 1; for (let i = 0; i < 4; i++) line(c, 2.6, '#26222e', [19 + i * 10, 57], [19 + i * 10, 81]); }
    for (let i = 0; i < 15; i++) { const x = 9 + (i * 13) % (w - 18), y = 36 - ((i * 7) % 15), hot = o.on && i % 3 === 0; ball(c, x, y, 7, 5.6, hot ? '#c8583c' : i % 2 ? '#7d7888' : '#615c6e', 0.8); if (hot) halo(c, x, y, 9, '#ff9a5a', 0.5 * g); } line(c, 3, IRON, [2, 40], [w - 2, 40]);
  });
  A.define('bucket-ladle', (c, w, h) => { const P = '#c48a52'; c.strokeStyle = IRON; c.lineWidth = 2; c.beginPath(); c.ellipse(20, 14, 14, 13, 0, 3.3, 6.1); c.stroke(); shape(c, grad(c, 4, 0, 36, 0, tone(P, 0.25), P, tone(P, -0.35)), [4, 13], [36, 13], [32, h - 1], [8, h - 1]); for (let i = 1; i < 5; i++) line(c, 1.3, 'rgba(70,34,16,.5)', [4 + i * 6.4, 14], [8 + i * 4.8, h - 2]); for (const y of [18, h - 7]) line(c, 2.4, BRASS, [5, y], [35, y]); oval(c, 20, 13, 16, 3.6, '#5a9cc0'); line(c, 3, OAK, [24, 13], [42, 1]); });
  // The way out into the snow. o.stage: how far it stands open
  A.define('sauna-door', (c, w, h, o) => {
    const u = o.stage || 0, t = o.t || 0; box(c, 0, 0, w, h, 2, tone(WOOD, -0.35), 1); c.save(); c.beginPath(); c.rect(8, 8, w - 16, h - 9); c.clip(); c.fillStyle = grad(c, 0, 0, 0, h, '#1d2f6e', '#5a7cc8', '#dfeaff'); c.fillRect(0, 0, w, h); shape(c, '#24386a', [10, 136], [28, 70], [44, 136]); shape(c, '#1e2f5c', [44, 140], [60, 84], [76, 140]); c.fillStyle = grad(c, 0, 130, 0, h, '#eef4ff', '#b8ccf4'); c.beginPath(); c.moveTo(0, 142); c.quadraticCurveTo(w / 2, 124, w, 146); c.lineTo(w, h); c.lineTo(0, h); c.fill();
    for (let i = 0; i < 16; i++) flat(c, (i * 29 + 6 * Math.sin(t + i)) % w, (i * 41 + t * 22) % h, 2.6, 2.6, 'rgba(255,255,255,.9)', 1); c.restore();
    // The leaf turns inwards and gets narrow
    const W = (w - 16) * (1 - 0.8 * u); box(c, 8, 8, W, h - 10, 1, '#a8683c', 1); for (let i = 1; i < 5; i++) line(c, 1.6, 'rgba(60,26,12,.4)', [8 + W * i / 5, 10], [8 + W * i / 5, h - 4]); box(c, 8 + W * 0.2, 30, W * 0.6, 66, 3, '#5a3420', 0.7); c.fillStyle = grad(c, 0, 34, 0, 92, '#3f5ea8', '#a8c0f0', '#eef4ff'); c.fillRect(8 + W * 0.26, 35, W * 0.48, 56); line(c, 3, '#5a3420', [8 + W / 2, 34], [8 + W / 2, 92]); for (const y of [38, 118, 168]) box(c, 9, y, W * 0.3, 5, 1, IRON); box(c, 8 + W * 0.8, 110, 5, 20, 2, BRASS);
  });
})(window);
