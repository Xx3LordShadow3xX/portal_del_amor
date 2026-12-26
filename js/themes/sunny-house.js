/* ========================================
   THE SUNNY HOUSE: what it is made of, and what one sees around it

   The room itself is js/themes/cabin.js. For the rooms of a house with
   `look: 'sun'` (js/data/rooms.js) it asks here for the colours of the walls,
   the grass and the tiles, for the land behind the fence, the sky and the water.

     WOL.Sunny.moods                      the light of the hours, as MOODS in cabin.js
     WOL.Sunny.stands(def, along, h)      is there something at that place of a fence or a hedge?
     WOL.Sunny.paint(q, x, X, Y, C, o)    colour of one point in white light. false: as in any house
     WOL.Sunny.land(T, P, o)              hills, fields and trees outside
     WOL.Sunny.sky(S, t, o)               clouds, the low sun, stars
     WOL.Sunny.water(fb, S, t)            the pool, new in every picture
     WOL.Sunny.splash(S, x, z, power)     something falls into it
   ======================================== */

(function () {
  'use strict';
  const { Noise, Color, clamp, lerp, smooth, glyph } = WOL, { noise2, noise3, fbm2, hash1, hash2 } = Noise, H = Color.hex, W = WOL.Sunny = {};
  const TAU = Math.PI * 2, DIP = 13;
  const G = {}; for (const c of "·.:'~≈-=*+✦•∙°o") G[c] = glyph(c);
  const PANE = 1, LAND = 2, BACK = 3, FLOOR = 4, SIDE = 5, CEIL = 6, CUT = 7, SLAB = 11, DOORK = 12, FRAME = 13, WATER = 17;

  W.moods = {
    sunNight: { sky: ['#0b1440', '#182a68', '#2c4888', '#4a6aa6'], land: [0.30, 0.40, 0.66], moon: [0.20, 0.32, 0.62], air: [0.20, 0.24, 0.42], dark: 1 },
    sunDawn: { sky: ['#5a7cc0', '#a9a6d4', '#f4bfb4', '#ffe2b4'], land: [0.94, 0.86, 0.88], moon: [0.86, 0.68, 0.56], air: [0.42, 0.40, 0.48], dark: 0.12, gold: 0.4 },
    sunDay: { sky: ['#3f93dc', '#6db4ea', '#a6d6f2', '#dcf0f6'], land: [1.06, 1.06, 1.0], moon: [0.78, 0.72, 0.56], air: [0.50, 0.52, 0.58], dark: 0 },
    sunGold: { sky: ['#4b66b4', '#a884b8', '#f79f7c', '#ffd27a'], land: [1.12, 0.84, 0.62], moon: [1.02, 0.64, 0.30], air: [0.42, 0.34, 0.38], dark: 0.14, gold: 1 },
    sunDusk: { sky: ['#1f2a6c', '#5a4a98', '#c8688e', '#ff9a6e'], land: [0.62, 0.50, 0.72], moon: [0.42, 0.28, 0.36], air: [0.30, 0.27, 0.42], dark: 0.62, gold: 0.7 }
  };

  /* ---------- Fences, hedges, walls ---------- */

  const saw = (v, n) => { const u = v / n - Math.floor(v / n); return Math.abs(u - 0.5) * 2; };      // 1 at the edges, 0 in the middle
  const gate = (d, a) => { for (const g of d.gates || []) if (Math.abs(a - g) < 82) return Math.abs(a - g); return -1; }, arch = (g, a) => 238 + 7 * noise2(a * 0.12, 5) - Math.pow(g / 82, 4) * 52;
  W.stands = function (d, a, h) {
    if (d.gates && d.gates.length) { const g = gate(d, a); if (g >= 0 && h < arch(g, a) - (g > 74 ? 14 * noise2(h * 0.09, a * 0.05) + 6 : 0)) return true; }
    if (d.kind === 'fence') return h < d.h - 9 * Math.pow(saw(a, 20), 2);
    if (d.kind === 'hedge') return h < d.h - 9 + 9 * noise2(a * 0.035, 3) + 5 * noise2(a * 0.14, 8);
    if (d.kind === 'rail') return h < d.h && (h > d.h - 11 || h < 9 || saw(a, 21) < 0.42);
    return h < d.h;
  };

  const set = (C, c, l) => { C[0] = c[0] * l; C[1] = c[1] * l; C[2] = c[2] * l; return true; };
  const mix = (C, c, k) => { for (let i = 0; i < 3; i++) C[i] += (c[i] - C[i]) * k; };
  const LIME = H('#f4e9d8'), LIMESHADE = H('#dcc9b4'), CLAY = [H('#c9694a'), H('#d97f58'), H('#b85a40')], WHITE = H('#f6f1e8'), BLUE = H('#3f8fae'), LEAF = [H('#3f7a3c'), H('#5a9a48'), H('#2f6238'), H('#7db85a')], BLOOM = [H('#f0568c'), H('#ff8ab0'), H('#d83a78')], PINE = H('#d9a672'), PALE = H('#e9d2b0'), GREEN = H('#2c5230');
  const TILE = [H('#d8895e'), H('#cc7850'), H('#e0996c')], STONE = [H('#e6d8c2'), H('#d9c8b0'), H('#efe4d2')], AQUA = [H('#58c4cc'), H('#3fb0c0'), H('#7ad6d6')], DECK = [H('#c99864'), H('#b98652'), H('#d6a874')];

  function plaster(C, a, h) { set(C, LIME, 0.97 + 0.05 * noise2(a * 0.03, h * 0.03) + 0.05 * noise2(a * 0.2, h * 0.2)); if (h < 5) mix(C, LIMESHADE, 0.7); }
  // A window of the house with its blue shutters, seen from the garden
  function shutters(C, a, h, at) {
    const d = Math.abs(a - at); if (d > 76 || h < 86 || h > 196) return false;
    if (d > 38) { if (h < 92 || h > 190 || d < 41) return false; return set(C, BLUE, (h % 9 < 2.6 ? 0.66 : 0.98) * (d > 72 || d < 45 ? 0.86 : 1)); }
    if (d > 34 || h < 91 || h > 191 || d < 2.4 || Math.abs(h - 142) < 2.6) return set(C, WHITE, 0.98);
    return set(C, H('#8fc0d8'), 0.72 + 0.3 * smooth(-20, 20, (a - at) + (h - 142) * 0.7) + 0.05 * noise2(a * 0.1, h * 0.1));
  }
  function leaves(C, a, h, grow) {
    const n = 0.5 + 0.5 * noise2(a * 0.11, h * 0.13), m = hash2(Math.floor(a / 7), Math.floor(h / 8)); set(C, LEAF[m * 4 | 0], 0.62 + 0.5 * n + 0.16 * (m - 0.5));
    if (grow && hash2(Math.floor(a / 9) + 40, Math.floor(h / 9)) < grow) set(C, BLOOM[m * 3 | 0], 0.95 + 0.15 * n);
  }
  function wallOf(C, d, a, h) {
    if (d.gates && d.gates.length && gate(d, a) >= 0) { leaves(C, a, h, 0.2 + 0.14 * noise2(a * 0.05, h * 0.04)); const l = 0.8 + 0.24 * smooth(0, 220, h); C[0] *= l; C[1] *= l; C[2] *= l; return true; }
    if (d.kind === 'fence') { const n = Math.floor(a / 20), e = saw(a, 20); if (e > 0.88) return set(C, GREEN, 0.7); set(C, d.wood ? PINE : WHITE, 0.94 + 0.08 * (hash1(n + 3) - 0.5) + 0.06 * noise2(a * 0.2, h * 0.03) - 0.1 * e * e); if (Math.abs(h - d.h * 0.3) < 5 || Math.abs(h - d.h * 0.74) < 5) { C[0] *= 0.86; C[1] *= 0.86; C[2] *= 0.86; } if (h < 18 + 9 * noise2(a * 0.09, 4)) leaves(C, a, h, 0.12); return true; }
    if (d.kind === 'hedge') { leaves(C, a, h, d.bloom === undefined ? 0.08 : d.bloom); const l = 0.72 + 0.34 * smooth(0, d.h, h); C[0] *= l; C[1] *= l; C[2] *= l; return true; }
    if (d.kind === 'rail') return set(C, WHITE, h > d.h - 4 ? 1.02 : h > d.h - 11 ? 0.84 : 0.94 - 0.2 * saw(a, 21));
    // The house itself: plaster, a clay foot, the edge of its roof, and bougainvillea
    if (h > d.h - 17) return set(C, CLAY[hash1(Math.floor(a / 17)) * 3 | 0], 1.06 - 0.5 * Math.pow(saw(a, 17), 2) - 0.03 * (d.h - h));
    if (h > d.h - 24) return set(C, LIMESHADE, 0.68);
    const vine = noise2(a * 0.018 + 4, h * 0.02) + 0.35 * noise2(a * 0.07, h * 0.08) + smooth(d.h - 86, d.h - 26, h) * 0.75 - 0.62; if (d.vine !== false && vine > 0) { leaves(C, a, h, 0.42 * smooth(0, 0.3, vine) + 0.12); return true; }
    for (const at of d.win || []) if (shutters(C, a, h, at)) return true;
    if (h < 24) return set(C, CLAY[0], 0.86 + 0.08 * noise2(a * 0.08, h * 0.1));
    plaster(C, a, h); return true;
  }

  function ground(C, x, z, kind) {
    if (kind === 'deck') { const n = Math.floor(z / 17), v = z / 17 - n, zz = x + hash1(n * 7) * 190, b = Math.floor(zz / 190); return set(C, DECK[hash2(n, b) * 3 | 0], (v < 0.1 || zz - b * 190 < 3 ? 0.6 : 0.98) + 0.1 * noise2(x * 0.02, z * 0.2 + n * 3)); }
    if (kind === 'tile') { const u = Math.floor(x / 34), v = Math.floor(z / 34), a = saw(x, 34), b = saw(z, 34); return set(C, a > 0.92 || b > 0.9 ? H('#e8d3b8') : TILE[hash2(u, v) * 3 | 0], (a > 0.92 || b > 0.9 ? 0.86 : 0.96) + 0.09 * noise2(x * 0.06, z * 0.06)); }
    if (kind === 'stone') { const r = Math.floor(z / 40), s = x + (r & 1) * 30, u = Math.floor(s / 60), a = saw(s, 60), b = saw(z, 40); return set(C, STONE[hash2(u, r) * 3 | 0], (a > 0.95 || b > 0.92 ? 0.74 : 0.95) + 0.07 * noise2(x * 0.05, z * 0.07)); }
    // Grass: mown in broad stripes, with daisies in it
    const n = fbm2(x * 0.02, z * 0.03, 3), f = noise2(x * 0.35, z * 0.4), h = hash2(Math.floor(x / 6), Math.floor(z / 9)), strip = Math.sin((x + z * 0.35) / 36) > 0 ? 0.05 : -0.05;
    set(C, H('#6fae4c'), 0.84 + 0.2 * n + 0.13 * f + strip); mix(C, H('#a8c85a'), clamp(0.22 + 0.3 * n, 0, 0.5)); if (h > 0.982) set(C, hash2(Math.floor(x / 6), Math.floor(z / 9) + 60) < 0.7 ? WHITE : H('#ffd45e'), 1); return true;
  }

  W.paint = function (q, x, X, Y, C, o) {
    const { h, z, u } = q, open = o.open;
    switch (q.kind) {
      case BACK: case SIDE: {
        const a = q.kind === BACK ? x + o.HALF : z, side = q.kind === BACK ? 'back' : x < 0 ? 'left' : 'right';
        if (open) return wallOf(C, open[side], a, h);
        if (o.glass) { if (h < 34) return set(C, CLAY[hash2(Math.floor((a + (Math.floor(h / 11) & 1) * 13) / 26), Math.floor(h / 11)) * 3 | 0], saw(h, 11) > 0.8 ? 0.7 : 0.95); return set(C, WHITE, 0.92); }
        if (o.skin[side] || o.skin.trim && h < 14) return false;
        if (o.wood) { const n = Math.floor(a / 26), e = saw(a, 26); return set(C, PINE, (e > 0.93 ? 0.5 : 0.9) + 0.12 * (hash1(n + 7) - 0.5) + 0.12 * noise2(a * 0.12 + n * 5, h * 0.018) + 0.05 * noise2(a * 0.5, h * 0.06)); }
        plaster(C, a, h); return true;
      }
      case FLOOR: {
        if (o.pool) { const p = o.pool, e = Math.max(p.x0 - x, x - p.x1, p.z0 - z, z - p.z1); if (e < 24) return set(C, STONE[2], (e < 3 ? 1.06 : e > 21 ? 0.72 : 0.99) - (saw(Math.abs(x - p.x0) < 24 || Math.abs(x - p.x1) < 24 ? z : x, 44) > 0.95 ? 0.18 : 0)); }
        if (o.skin.floor) return false;
        if (open) { for (const p of open.paths || []) { if (x > p[0] && x < p[1] && z > p[2] && z < p[3]) { const r = Math.floor((z - p[2]) / 34), cx = (p[0] + p[1]) / 2 + 8 * (hash1(r + 5) - 0.5), d = Math.hypot((x - cx) / ((p[1] - p[0]) * 0.46), (z - p[2] - r * 34 - 17) / 14); if (d < 1) return set(C, STONE[hash1(r) * 3 | 0], 0.98 - 0.2 * smooth(0.7, 1, d)); } } return ground(C, x, z, open.floor); }
        return o.wood ? set(C, DECK[hash1(Math.floor(x / 26)) * 3 | 0], (saw(x, 26) > 0.92 ? 0.55 : 0.94) + 0.1 * noise2(x * 0.2, z * 0.015)) : ground(C, x, z, 'tile');
      }
      case CEIL: { const r = ((z + 18) / 88) % 1; if (o.glass) return set(C, WHITE, 0.9); if (r > 0.02 && r < 0.17) return set(C, PINE, (r < 0.05 ? 0.66 : 1) + 0.1 * noise2(x * 0.03, z)); return set(C, WHITE, (saw(x, 22) > 0.9 ? 0.78 : 0.95) * (r < 0.24 ? 0.84 : 1)); }
      case CUT:
        if (u === 1) return set(C, PALE, h < 1.6 || h > 13 ? 0.66 : 0.98); if (u === 2) { const n = Math.floor(h / 15), w = Math.abs(x) - o.HALF; if (w < 5 || w > o.WALL - 5) return set(C, LIME, 0.98); return set(C, CLAY[hash2(n, 3) * 3 | 0], saw(h, 15) > 0.82 ? 0.66 : 0.98); } if (u === 3 && o.wood) return set(C, PINE, saw(h, 13) > 0.8 ? 0.4 : 0.66 + 0.1 * noise2(x * 0.03, h * 0.3)); if (u === 4) return set(C, LIME, 0.86); return false;
      case LAND:
        if (u === 2) { const v = saw(x, 24); return set(C, CLAY[hash1(Math.floor(x / 24)) * 3 | 0], 1.08 - 0.46 * v * v - 0.26 * (1 - h)); }
        if (o.wood) { leaves(C, x * 0.8, h * 1.4, 0); return set(C, [C[0], C[1], C[2]], 0.7); }
        ground(C, x * 1.4, 400 - h * 3, 'grass'); return set(C, [C[0], C[1], C[2]], 0.8);
      case SLAB: if (u === 7) return set(C, AQUA[hash2(Math.floor(x / 15), Math.floor(h / 7)) * 3 | 0], saw(x, 15) > 0.86 ? 1.16 : 0.92); return false;
      case FRAME: return set(C, WHITE, (u ? 1.02 : 0.93) + 0.04 * noise2(x * 0.1, h * 0.1));
      case DOORK: {
        const D = o.DOOR, n = Math.floor((x + D.half) / 16), v = (x + D.half) / 16 - n; if (Math.hypot(x, h - 158) < 20) return false; if (Math.hypot(x - 36, h - 98) < 4.4) return set(C, H('#f0c26a'), 1.15);
        return set(C, BLUE, (v < 0.09 ? 0.66 : 1.02) + 0.08 * noise2(x * 0.3, h * 0.02 + n * 5) - (h < 14 ? 0.12 : 0));
      }
      case WATER: return set(C, AQUA[1], 0.9);
    }
    return false;
  };

  /* ---------- The land ----------
     Painted once per view, in units of the picture. y0: the horizon */

  const css = (c, l) => 'rgb(' + c.map(v => Math.round(clamp(v * l, 0, 1) * 255)).join() + ')';
  function tree(c, x, y, h, seed, tint) {
    const R = i => hash1(seed + i * 1.7); c.strokeStyle = '#6a4a34'; c.lineWidth = Math.max(0.6, h * 0.05); c.beginPath(); c.moveTo(x, y); c.lineTo(x + h * 0.02, y - h * 0.5); c.stroke();
    for (let i = 0; i < 13; i++) { const a = R(i) * 6.28, r = h * 0.24 * Math.sqrt(R(i + 20)), cx = x + Math.cos(a) * r * 1.25, cy = y - h * 0.66 + Math.sin(a) * r, l = 0.66 + 0.5 * clamp(0.5 - (cx - x) / h - (cy - (y - h * 0.66)) / h * 1.4, 0, 1); c.fillStyle = css(tint || LEAF[1], l); c.beginPath(); c.ellipse(cx, cy, h * 0.17, h * 0.15, 0, 0, 7); c.fill(); }
  }
  function country(c, x0, x1, hor, foot, k, o) {
    const w = x1 - x0, line = (f, y, col) => { c.fillStyle = col; c.beginPath(); c.moveTo(x0, foot); for (let i = 0; i <= 60; i++) { const u = i / 60; c.lineTo(x0 + w * u, y + f(u)); } c.lineTo(x1, foot); c.closePath(); c.fill(); };
    const hill = (s, amp, a) => u => -amp * (0.5 + 0.5 * noise2(u * s + a, a * 3)) * k;
    line(hill(3.2, 15, 2.3), hor - 2 * k, '#9fb9d2'); line(hill(4.4, 11, 7.1), hor - 0.5 * k, '#8fb79a'); line(hill(3.4, 6, 11), hor + 0.4 * k, '#7fae68');
    // Little woods and a white village far away
    for (let i = 0; i < 26; i++) { const u = hash1(i + 3), y = hor - (1 + 3 * hash1(i + 9)) * k; c.fillStyle = css(LEAF[i % 3], 0.9); c.beginPath(); c.ellipse(x0 + w * u, y, (2.4 + 3 * hash1(i)) * k, (1.2 + 1.1 * hash1(i + 5)) * k, 0, 0, 7); c.fill(); }
    for (let i = 0; i < 5; i++) { const x = x0 + w * (0.62 + i * 0.022), y = hor - (2.6 + (i % 2) * 1.1) * k; c.fillStyle = '#f8efe0'; c.fillRect(x, y, 2.2 * k, 1.8 * k); c.fillStyle = '#cf6f4e'; c.beginPath(); c.moveTo(x - 0.4 * k, y); c.lineTo(x + 1.1 * k, y - 1.1 * k); c.lineTo(x + 2.6 * k, y); c.fill(); }
    const g = c.createLinearGradient(0, hor, 0, foot); g.addColorStop(0, '#a9c56a'); g.addColorStop(0.4, '#7fb452'); g.addColorStop(1, '#4f8f42'); line(hill(2.1, 3, 20), hor + 3.4 * k, g);
    // Rows of lavender, sunflowers, and the path between them
    for (let i = 0; i < 9; i++) { const y = hor + (4.4 + i * i * 0.34) * k; if (y > foot) break; c.fillStyle = i % 3 === 1 ? 'rgba(150,120,200,.55)' : 'rgba(240,200,80,.42)'; for (let j = 0; j < 70; j++) { const u = hash2(j, i); if (noise2(u * 5, i * 0.6) < 0.05) continue; c.beginPath(); c.ellipse(x0 + w * u, y + hash2(j, i + 50) * k, (0.8 + i * 0.1) * k, (0.34 + i * 0.05) * k, 0, 0, 7); c.fill(); } }
    // Broad fields of lavender and wheat, and a path that winds between them
    for (const [u0, u1, v0, v1, col, dark] of [[0.02, 0.30, 0.16, 0.34, '#b7a2dc', '#8f7cc0'], [0.56, 0.86, 0.12, 0.26, '#e8cf78', '#cdae54'], [0.68, 1.02, 0.36, 0.62, '#b7a2dc', '#8f7cc0'], [0.04, 0.24, 0.48, 0.80, '#f0d06a', '#d2a83e']]) {
      const Y = v => hor + 3 * k + (foot - hor) * v; if (Y(v0) > foot) continue; for (let r = 0; r < 7; r++) { const v = v0 + (v1 - v0) * r / 7, e = (v1 - v0) / 7; c.fillStyle = r % 2 ? col : dark; c.beginPath(); c.moveTo(x0 + w * (u0 - v * 0.05), Y(v) + k * Math.sin(r)); c.quadraticCurveTo(x0 + w * (u0 + u1) / 2, Y(v) - 1.6 * k, x0 + w * (u1 + v * 0.05), Y(v) + k); c.lineTo(x0 + w * (u1 + v * 0.06), Y(v + e * 0.7)); c.quadraticCurveTo(x0 + w * (u0 + u1) / 2, Y(v + e * 0.7) - 1.6 * k, x0 + w * (u0 - v * 0.06), Y(v + e * 0.7)); c.fill(); }
    }
    c.lineCap = 'round'; for (let i = 0; i < 26; i++) { const v = i / 26, y = hor + 3 * k + (foot - hor) * v * v; c.strokeStyle = '#ecd9ae'; c.lineWidth = (0.6 + 5 * v) * k * 0.8; c.beginPath(); c.moveTo(x0 + w * (0.44 + 0.06 * Math.sin(v * 7)), y); c.lineTo(x0 + w * (0.44 + 0.06 * Math.sin((v + 0.04) * 7)), hor + 3 * k + (foot - hor) * (v + 0.04) * (v + 0.04)); c.stroke(); }
    if (o && o.trees !== false) for (let i = 0; i < 7; i++) { const u = hash1(i * 3 + 1), y = hor + (5 + 7 * hash1(i + 30)) * k; tree(c, x0 + w * u, y, (11 + 13 * hash1(i + 8)) * k, i * 9, LEAF[i % 2 ? 1 : 3]); }
  }
  W.land = function (T, P, o) {
    const k = P.k || 1;
    T.paint(c => {
      const cols = P.cols, bottom = P.rows * P.a;
      if (o.open) { country(c, -4, cols + 4, o.hor, bottom, P.view === 'room' ? k : k * 1.5, {}); if (o.glass) { c.fillStyle = 'rgba(226,244,234,.42)'; c.fillRect(0, o.hor - 14 * k, cols, bottom); } return; }
      // Beside the open front: bushes in flower
      if (P.view === 'room' || P.view === 'back') { const e = P.X(o.HALF + o.WALL, o.DEEP) - P.cx; for (const s of [-1, 1]) for (let i = 0; i < 6; i++) tree(c, P.cx + s * (e + (4 + i * 9) * k), o.ground + 2, (34 + 26 * hash1(i * 3 + s)) * k, i * 7 + s, LEAF[(i + (s > 0 ? 1 : 0)) % 4]); }
      const V = o.WINDOW; if (V.none) return; const a = P.at(V.x - V.half, V.y0, 0), b = P.at(V.x + V.half, V.y1, 0), x0 = Math.min(a.X, b.X), x1 = Math.max(a.X, b.X), y0 = Math.min(a.Y, b.Y), y1 = Math.max(a.Y, b.Y), ww = x1 - x0, wh = y1 - y0; if (P.view !== 'room' && P.view !== 'back') return;
      c.save(); c.beginPath(); c.rect(x0, y0, ww, wh); c.clip(); const q = Math.max(0.6, wh / 46);
      if (o.view === 'leaves') {
        // Up in the tree: only far hills, and the crown all around
        country(c, x0 - 4, x1 + 4, y0 + wh * 0.72, y1 + 2, q, { trees: false }); for (let i = 0; i < 60; i++) { const u = hash1(i), top = hash1(i + 70) < 0.62, y = top ? y0 + wh * (0.02 + 0.26 * hash1(i + 9) * (0.4 + Math.abs(u - 0.5) * 1.8)) : y1 - wh * 0.14 * hash1(i + 9); c.fillStyle = css(LEAF[i % 4], 0.76 + 0.4 * hash1(i + 33)); c.beginPath(); c.ellipse(x0 + ww * u, y, 3.6 * q, 2 * q, hash1(i + 5) * 3, 0, 7); c.fill(); }
      } else { country(c, x0 - 4, x1 + 4, y0 + wh * 0.62, y1 + 2, q, {}); for (let i = 0; i < 12; i++) { c.fillStyle = css(BLOOM[i % 3], 0.95); c.beginPath(); c.ellipse(x0 + ww * hash1(i + 2), y1 - wh * 0.07 * hash1(i), 1.6 * q, q, 0, 0, 7); c.fill(); } }
      c.restore();
    }, { fill: 0.9 });
  };

  /* ---------- The sky ---------- */

  const CW = 512, CH = 96; let clouds = null;
  // Heaps of round puffs on a flat foot, lit from the upper left, and thin veils high up
  function heaps() {
    const T = clouds = { a: new Float32Array(CW * CH), l: new Float32Array(CW * CH) }, R = i => hash1(i * 1.37 + 5);
    for (let y = 0; y < CH; y++) for (let x = 0; x < CW; x++) { const f = x / CW, n = X => fbm2(X * 0.012 + y * 0.02, y * 0.09 + 5, 4), v = n(x) * (1 - f) + n(x - CW) * f; T.a[y * CW + x] = smooth(0.10, 0.6, v) * 0.34 * smooth(0.75, 0.1, y / CH); T.l[y * CW + x] = 0.9; }
    for (let q = 0; q < 17; q++) {
      const low = R(q + 40), base = CH * (0.30 + 0.60 * low), size = lerp(26, 11, low) * (0.7 + 0.7 * R(q + 80)), cx = (q + 0.7 * R(q + 7)) / 17 * CW, list = [];
      for (let i = 0; i < 15; i++) { const u = (R(q * 31 + i) + R(q * 17 + i + 3)) - 1, up = R(q * 13 + i * 3) * (1 - u * u); list.push([cx + u * size * 1.6, base - up * size * 0.62 - 1, size * (0.42 - 0.14 * up) * (0.7 + 0.5 * R(q + i * 7)), up]); }
      list.sort((a, b) => b[3] - a[3]); for (const [px, py, r] of list) for (let y = Math.max(0, Math.floor(py - r)); y < Math.min(CH, base + 2); y++) for (let X = Math.floor(px - r * 1.3); X <= px + r * 1.3; X++) {
        const u = (X - px) / (r * 1.25), v = (y - py) / r, lump = noise2(X * 0.13, y * 0.2), d = Math.sqrt(u * u + v * v) / (1 + 0.22 * lump); if (d >= 1) continue; const x = (X % CW + CW) % CW, i = y * CW + x, k = smooth(1, 0.55, d) * smooth(base + 1.6 + lump, base - 1.2 + lump, y); if (k < 0.02) continue;
        const l = clamp(0.74 - 0.34 * u - 0.42 * v + 0.12 * lump - 0.42 * smooth(base - size * 0.5, base, y), 0, 1), A = T.a[i], sum = k + A * (1 - k); T.l[i] += (l - T.l[i]) * k / sum; T.a[i] = sum;
      }
    }
  }
  W.sky = function (S, t, o) {
    if (!clouds) heaps(); const { P, cols, rows, sky: fb, M } = S, N = S.now, a = P.a, L = S.skyLut, gold = N.gold || 0, Y1 = P.ground, Y0 = Math.min(-6, Y1 - rows * a * 0.7), wy0 = P.pane[0], wy1 = P.pane[1], day = 1 - N.dark;
    fb.gl.fill(0); fb.ia.fill(0); fb.glow.fill(0);
    const lit = [lerp(1, 1, gold) * (0.3 + 0.7 * day), lerp(1, 0.80, gold) * (0.34 + 0.66 * day), lerp(1, 0.62, gold) * (0.5 + 0.5 * day)], low = [lerp(0.76, 0.80, gold) * (0.24 + 0.76 * day), lerp(0.84, 0.50, gold) * (0.3 + 0.7 * day), lerp(0.93, 0.62, gold) * (0.46 + 0.54 * day)];
    const sx = (o.open ? cols * 0.7 : P.pane[2] + 6 * (P.k || 1)) - S.cam * 0, sy = o.open ? Y1 - (9 + 20 * (N.sun || 0)) * (P.k || 1) : wy0 + (wy1 - wy0) * (0.24 + 0.24 * gold), sr = (o.open ? 4.4 : 3.2) * (P.k || 1), warm = gold * (1 - N.dark * 0.8), drift = t * 0.9 + S.cam * 0.3;
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const j = r * P.cols + c + S.cam, kind = M.kind[j]; if (kind > PANE && S.alb.cov[j] > 0.98 && S.alb.lov[j] > 0.98) continue;
      const i = r * cols + c, pane = !o.open && (kind === PANE || M.nz[j] === 1); let mr = 0, mg = 0, mb = 0;
      for (let e = 0; e < 2; e++) {
        const Y = (r + 0.25 + e * 0.5) * a, v = pane ? clamp((Y - wy0) / (wy1 - wy0) * 1.5, 0, 1) : clamp((Y - Y0) / (Y1 - Y0), 0, 1), m = ((v * 255) | 0) * 3; let R = L[m], Gr = L[m + 1], B = L[m + 2];
        if (warm > 0.02) { const d = Math.hypot(c + 0.5 + (pane ? 0 : 0) - sx, Y - sy) / sr, g = Math.exp(-d * 0.16) * 0.62 * warm; R += (1 - R) * g; Gr += (0.74 - Gr) * g; B += (0.40 - B) * g; if (d < 1.1) { const q = smooth(1.1, 0.9, d) * warm; R = lerp(R, 1, q); Gr = lerp(Gr, 0.93, q); B = lerp(B, 0.68, q); } }
        const cy = v * (CH - 2), y0 = cy | 0, fy = cy - y0, cx = ((c * (pane ? 1.6 : 1) + drift * (pane ? 0.7 : 1)) % CW + CW) % CW, x0 = cx | 0, fx = cx - x0, x1 = (x0 + 1) % CW, A = clouds.a, K = clouds.l, p = y0 * CW, q = p + CW;
        const ca = ((A[p + x0] * (1 - fx) + A[p + x1] * fx) * (1 - fy) + (A[q + x0] * (1 - fx) + A[q + x1] * fx) * fy) * 0.92, cl = K[p + x0] * (1 - fx) + K[p + x1] * fx;
        if (ca > 0.01) { R = lerp(R, lerp(low[0], lit[0], cl), ca); Gr = lerp(Gr, lerp(low[1], lit[1], cl), ca); B = lerp(B, lerp(low[2], lit[2], cl), ca); }
        if (e) { fb.lr[i] = R; fb.lg[i] = Gr; fb.lb[i] = B; } else { fb.br[i] = R; fb.bg[i] = Gr; fb.bb[i] = B; } mr += R / 2; mg += Gr / 2; mb += B / 2;
      }
      fb.cov[i] = fb.lov[i] = 1; const h = hash2(c, r); if (h < 0.42) fb.ink(i, h < 0.22 ? G['·'] : h < 0.34 ? G['.'] : G[':'], Math.min(1, mr * 1.1 + 0.03), Math.min(1, mg * 1.1 + 0.03), Math.min(1, mb * 1.08 + 0.03), 0.5, 0);
    }
    if (N.dark > 0.3) for (const s of S.stars) { const i = s.y * cols + s.x, tw = 0.6 + 0.4 * noise2(s.s, t * s.v), w = s.m * tw * tw * 1.4 * smooth(0.3, 1, N.dark); if (w > 0.06 && s.y * a < Y1 - 4) fb.ink(i, s.g, s.c[0], s.c[1], s.c[2], Math.min(1, w), s.m > 0.5 ? w * 0.6 : 0.1); }
  };

  /* ---------- The water ----------
     Light that gathers in a net on the bottom, rings that run outwards, and the
     lamps under the surface when it is dark. */

  W.splash = function (S, x, z, power) { (S.rings || (S.rings = [])).push({ x, z, t: S.t, power: power || 1 }); if (S.rings.length > 14) S.rings.shift(); };
  const net = (x, z, t) => { const a = 1 - Math.abs(noise3(x * 0.021 + t * 0.10, z * 0.034, t * 0.32)) * 2.6, b = 1 - Math.abs(noise3(x * 0.034 - t * 0.08, z * 0.05 + 7, t * 0.41 + 9)) * 2.4; return Math.max(0, a) * Math.max(0, b); };
  W.water = function (fb, S, t) {
    const { M, P, cam } = S, N = S.now, W0 = P.cols, own = S.own, day = 1 - N.dark, gold = N.gold || 0, R = S.rings || [], lamp = N.dark;
    const l = [N.moon[0] * 0.7 + N.air[0], N.moon[1] * 0.7 + N.air[1], N.moon[2] * 0.7 + N.air[2]]; while (R.length && t - R[0].t > 5) R.shift();
    for (let r = 0; r < fb.rows; r++) for (let c = 0; c < fb.cols; c++) {
      const j = r * W0 + c + cam; if (M.kind[j] !== WATER || own[j]) continue; const i = r * fb.cols + c, x = M.x[j], z = M.z[j], dz = r + 1 < fb.rows && M.kind[j + W0] === WATER ? (M.z[j + W0] - z) * 0.5 : 7; let mr = 0, mg = 0, mb = 0, hi = 0;
      for (let e = 0; e < 2; e++) {
        const zz = z + (e - 0.5) * dz; let bend = 0, ring = 0;
        for (const q of R) { const d = Math.hypot(x - q.x, (zz - q.z) * 1.25), a = t - q.t, f = d - a * 95; if (Math.abs(f) < 60) { const k = q.power * Math.exp(-a * 0.9) * Math.exp(-f * f / 500); ring += k * Math.cos(f * 0.16); bend += k * 14; } }
        const v = net(x + bend, zz + bend, t), deep = 0.5 + 0.5 * noise2(x * 0.006, zz * 0.01 + 3), glint = smooth(0.62, 0.92, 0.5 + 0.5 * noise3(x * 0.05 - t * 0.5, zz * 0.16, t * 0.7)) * (0.18 + 0.5 * gold) * day;
        let a = lerp(0.20, 0.10, deep) + 0.44 * v + 0.42 * ring, b = lerp(0.76, 0.62, deep) + 0.32 * v + 0.42 * ring, d = lerp(0.82, 0.76, deep) + 0.24 * v + 0.4 * ring;
        a = a * l[0] + lamp * (0.06 + 0.22 * v); b = b * l[1] + lamp * (0.40 + 0.34 * v); d = d * l[2] + lamp * (0.50 + 0.30 * v);
        a += glint * lerp(0.9, 1, gold); b += glint * lerp(0.95, 0.72, gold); d += glint * lerp(1, 0.42, gold); a = Math.max(0, a); b = Math.max(0, b); d = Math.max(0, d);
        if (e) { fb.lr[i] = a; fb.lg[i] = b; fb.lb[i] = d; } else { fb.br[i] = a; fb.bg[i] = b; fb.bb[i] = d; } mr += a / 2; mg += b / 2; mb += d / 2; hi += v * 0.5 + Math.abs(ring) * 0.6 + glint;
      }
      const h = hash2(c, r); fb.ink(i, hi > 0.62 ? G['≈'] || G['~'] : hi > 0.3 ? G['~'] : h < 0.4 ? G['-'] : G['·'], Math.min(1, mr * 1.2 + 0.05), Math.min(1, mg * 1.14 + 0.05), Math.min(1, mb * 1.1 + 0.05), 0.5 + 0.4 * Math.min(1, hi), 0.10 * hi + 0.10 * lamp);
    }
  };

  /* ---------- In the water ----------
     Whoever stands in it is seen above the surface; below it only a shimmer.
     dip() keeps the water of this picture, dipped() lays it over them again. */

  W.dip = function (fb, S, A, z) {
    const P = S.P, w = Math.ceil((A.width || A.at.scale * 0.6)) + 3, x0 = Math.max(0, Math.floor(A.at.x - w)), x1 = Math.min(fb.cols - 1, Math.ceil(A.at.x + w)), y0 = Math.max(0, Math.round(P.Y(-DIP, z) / P.a)), y1 = Math.min(fb.rows - 1, Math.ceil(A.at.y + 3)); if (x1 < x0 || y1 < y0) return null;
    const c = x1 - x0 + 1, r = y1 - y0 + 1; let K = S.dipped; if (!K || K.cols < c || K.rows < r) K = S.dipped = new WOL.FrameBuffer(Math.max(c, 80), Math.max(r, 40), S.atlas);
    for (let y = 0; y < r; y++) for (let x = 0; x < c; x++) K.copyCell(y * K.cols + x, fb, (y0 + y) * fb.cols + x0 + x);
    return { K, x0, y0, c, r, A };
  };
  W.dipped = function (fb, S, q) {
    const { K, x0, y0, c, r, A } = q, t = S.t, half = Math.max(4, (A.width || A.at.scale * 0.24) * 0.8);
    for (let y = 0; y < r; y++) for (let x = 0; x < c; x++) {
      const i = (y0 + y) * fb.cols + x0 + x, j = y * K.cols + x, wave = 0.55 * Math.sin((x0 + x) * 0.8 + t * 2.6); if (y === 0 && wave > 0.2) continue; const k = 0.30 * Math.exp(-y * 0.28), mr = fb.br[i], mg = fb.bg[i], mb = fb.bb[i], lr = fb.lr[i], lg = fb.lg[i], lb = fb.lb[i];
      fb.copyCell(i, K, j); fb.br[i] += (mr - fb.br[i]) * k; fb.bg[i] += (mg - fb.bg[i]) * k; fb.bb[i] += (mb - fb.bb[i]) * k; fb.lr[i] += (lr - fb.lr[i]) * k; fb.lg[i] += (lg - fb.lg[i]) * k; fb.lb[i] += (lb - fb.lb[i]) * k;
      // A line of foam where they come out of it
      const d = Math.abs(x0 + x + 0.5 - A.at.x) / half; if (y < 2 && d < 1.25) fb.ink(i, G['~'], 0.95, 1, 1, (0.85 - y * 0.35) * smooth(1.25, 0.8, d), 0.15);
    }
  };
  const drops = (S, x, h, z, n, v) => { const K = WOL.Moments.kit(), R = S.rand, q = K.at(S, x, h, z); for (let i = 0; i < n; i++) { const a = R() * TAU, k = 0.4 + R() * 0.6; K.mote(S, { x: q.x + Math.cos(a) * 2, y: q.y, vx: Math.cos(a) * 11 * v * k, vy: -(3 + 7 * R()) * v, life: 0.5 + R() * 0.6, g: G[["'", '·', '°', '∙'][R() * 4 | 0]], c: [0.82, 0.96, 1], glow: 0.35 }); } };
  // Somebody lands in it. big: 1 a person who jumps
  W.plunge = function (S, x, z, big, bow) { const K = WOL.Moments.kit(); W.splash(S, x, z, 1.6 * big); S.after.push([0.18, () => W.splash(S, x + 12, z, 1.1 * big)], [0.4, () => W.splash(S, x - 10, z + 4, 0.7 * big)]); drops(S, x, 0, z, Math.round(26 * big), 0.8 + 0.5 * big); S.plume = { x, z, t: S.t, big }; if (bow) S.bow = { x, z, t: S.t }; S.sound('splash', { x: K.across(S, x, z), power: big }); };
  W.drops = drops;
  // An animal goes in, comes out, and shakes itself
  W.enter = function (S, o) { const big = o.kind === 'dog' || o.kind === 'saga'; W.plunge(S, o.A.X, o.A.Z, big ? 1.25 : 0.7, big); };
  W.leave = function (S, o) { drops(S, o.A.X, 10, o.A.Z, 9, 0.7); W.splash(S, o.A.X, o.A.Z, 0.8); };
  W.shake = function (S, o) { const K = WOL.Moments.kit(); for (let i = 0; i < 3; i++) S.after.push([0.25 + i * 0.32, () => { drops(S, o.A.X, 34, o.A.Z, 9, 1); S.sound('cloth', { x: K.across(S, o.A.X, o.A.Z) }); }]); WOL.Wonders.wet(S, o.kind, 45); };

  // What stands in the air for a moment: a crown of water, and a rainbow in the spray
  W.spray = function (fb, S) {
    const K = WOL.Moments.kit(), t = S.t, p = S.plume, b = S.bow;
    if (p) { const a = t - p.t; if (a > 0.9) S.plume = null; else { const q = K.at(S, p.x, -DIP, p.z), up = 74 * p.big * q.s * Math.sin(Math.min(1, a / 0.9) * Math.PI), wide = (26 + 60 * a) * p.big * q.s; for (let x = Math.floor(-wide); x <= wide; x++) { const u = x / wide, n = 0.5 + 0.5 * noise2(x * 0.9 + p.t, a * 3), h = up * (0.35 + 0.65 * u * u) * (0.35 + 0.8 * n) * smooth(1.05, 0.8, Math.abs(u)) / S.aspect; for (let y = 0; y < h; y++) { const X = Math.round(q.x + x), Y = Math.round(q.y - y); if (!fb.inside(X, Y)) continue; const i = Y * fb.cols + X, k = (1 - y / (h + 1)) * smooth(0.9, 0.5, a); fb.back(i, 0.86, 0.97, 1, 0.62 * k); fb.ink(i, G[["'", ':', '|', '·'][(X * 7 + Y * 3) & 3]] || G[':'], 1, 1, 1, 0.8 * k, 0.2); } } } }
    if (b) { const a = t - b.t; if (a > 6) S.bow = null; else { const q = K.at(S, b.x, -DIP, b.z), R0 = 150 * q.s, A = 0.62 * smooth(0.2, 1.2, a) * smooth(6, 3.4, a) * (1 - 0.7 * S.now.dark), cols = [[1, 0.36, 0.36], [1, 0.66, 0.3], [1, 0.94, 0.42], [0.42, 0.92, 0.5], [0.4, 0.7, 1], [0.72, 0.5, 1]], as = S.aspect; for (let y = 0; y < R0 / as + 2; y++) for (let x = -Math.ceil(R0) - 1; x <= R0 + 1; x++) { const d = (R0 - Math.hypot(x + 0.5, (y + 0.5) * as)) / (1.5 * Math.max(1, q.s * 1.2)); if (d < 0 || d >= 6) continue; const X = Math.round(q.x + x), Y = Math.round(q.y - y); if (!fb.inside(X, Y)) continue; const c = cols[d | 0], k = A * (0.7 + 0.3 * noise2(x * 0.2, y * 0.3 + t)) * smooth(0, 5, y); fb.back(Y * fb.cols + X, c[0], c[1], c[2], k * 0.75); fb.ink(Y * fb.cols + X, G['·'], c[0], c[1], c[2], k, 0.25); } } }
  };
})();
