/* ========================================
   UI / STAGE
   A whole window for one game: the room stays behind it, soft and dim, and stands still
   while she plays. The picture is painted by the canvas like everything else; what has to
   be sharp or pressed lies on top of it as a part of the page.

     Stage.open('chess', {
       build(el),                   once: el is an empty <div> over the whole window
       open(el), close(),           every time
       draw(fb, S, dt, soft),       the picture, every frame. fb already holds the soft room
       update(dt, S), size(w, h),   the clock; a new size, also right after opening
       key(e)                       every key while it is open; true: that was for me
       hush: true                   only the game is heard; the weather and the house are silent (js/ui/ambient-sound.js)
       live: true                   the world behind it goes on, sharp and awake, and the game is played in it.
       click(S, x, y), hot(S, x, y)      then: a click in cells; is there something to click?
     })
     Stage.close()   Stage.name   Stage.on

   Escape closes it, unless key() says otherwise. The music and the sound of the house stay
   at hand, in the lower left corner (css/stage.css).
   ======================================== */

const Stage = (function () {
  const N = { name: null, on: false }, all = {}, calm = matchMedia('(prefers-reduced-motion: reduce)'), Noise = WOL.Noise;
  let el = null, now = null, k = 0, was = null, soft = null, mine = null, size = '', from = null, seen = -1;

  N.open = function (name, o) {
    if (N.on || !Weather.scene) return false; if (!el) { el = document.createElement('div'); el.className = 'stage'; el.dataset.ui = ''; document.body.append(el); }
    if (Panels.current) Panels.close(); let page = all[name]; if (!page) { page = all[name] = { o, el: document.createElement('div') }; page.el.className = 'stage-page ' + name; el.append(page.el); try { o.build(page.el); } catch (e) { console.error('The stage "' + name + '" could not be built.', e); page.el.remove(); delete all[name]; return false; } }
    for (const n in all) all[n].el.hidden = n !== name; from = document.activeElement; now = page; N.name = name; N.on = true; k = calm.matches ? 1 : 0; was = null; size = ''; el.inert = false; el.style.visibility = 'visible';
    document.body.classList.add('on-stage'); document.body.dataset.stage = name; Shell.takeOver('stage', { sound: true, music: true }); Shell.fade('stage', 1, 620); if (!o.live) Weather.cover = cover; if (o.open) o.open(page.el); fit(); return true;
  };
  N.close = function () {
    if (!N.on) return; const p = now; N.on = false; N.name = null; el.inert = true; Shell.fade('stage', 0, 300); if (p.o.close) try { p.o.close(); } catch (e) { console.error(e); }
    document.body.classList.remove('on-stage'); Shell.scene('carta', false); Shell.giveBack('stage'); if (from && from.isConnected && from.focus && from !== document.body) from.focus({ preventScroll: true }); else if (document.activeElement) document.activeElement.blur();
  };
  function fit() { const s = innerWidth + 'x' + innerHeight; if (s === size) return; size = s; if (now.o.size) now.o.size(innerWidth, innerHeight); }

  /* ---------- The room behind ----------
     Painted once more when the stage opens, or when the window got another size, then made soft */

  function room(fb, S) {
    if (was && was.n === fb.n && was.S === S) return; Weather.scene.run(fb, S.t); const B = WOL.FrameBuffer; was = new B(fb.cols, fb.rows, fb.atlas).copyFrom(fb); was.S = S; soft = new B(fb.cols, fb.rows, fb.atlas).copyFrom(fb); mine = new B(fb.cols, fb.rows, fb.atlas);
    const { cols, rows } = fb, n = fb.n; for (const [a, b, i] of [['br', 'lr', 'ir'], ['bg', 'lg', 'ig'], ['bb', 'lb', 'ib']]) {
      // What hangs on the wall is what one sees over somebody's shoulder, not the ceiling
      let v = new Float32Array(n); for (let r = 0, j = 0; r < rows; r++) for (let c = 0; c < cols; c++, j++) { const h = Math.min(rows - 1, Math.round(rows * 0.12 + r * 1.45)) * cols + c, q = fb.gl[h] ? fb.ia[h] * 0.62 : 0; v[j] = Math.min(1.2, (fb[a][h] + fb[b][h]) / 2 * (1 - q) + fb[i][h] * q); }
      for (let pass = 0; pass < 2; pass++) for (const [d, R, len, lines, next] of [[1, 2, cols, rows, cols], [cols, 1, rows, cols, 1]]) { const o = new Float32Array(n); for (let l = 0; l < lines; l++) for (let p = 0; p < len; p++) { let s = 0; for (let q = -R; q <= R; q++) s += v[l * next + Math.max(0, Math.min(len - 1, p + q)) * d]; o[l * next + p * d] = s / (2 * R + 1); } v = o; }
      for (let j = 0; j < n; j++) soft[a][j] = soft[b][j] = Math.min(0.6, v[j] * 0.74);
    }
    for (let j = 0; j < n; j++) { soft.lr[j] = soft.br[j] = soft.br[j] * 1.06 + 0.012; soft.bb[j] = soft.lb[j] = soft.bb[j] * 0.94 + 0.01; } soft.gl.fill(0); soft.ia.fill(0); soft.glow.fill(0); soft.flags.fill(0);
    const ramp = fb.ramp('standard'); for (let r = 0, j = 0; r < rows; r++) for (let c = 0; c < cols; c++, j++) { const R = soft.br[j], G = soft.bg[j], B2 = soft.bb[j], l = Math.sqrt(R * 0.35 + G * 0.5 + B2 * 0.15), g = ramp[(Math.min(0.9, l * 0.9) * 63 | 0) * 4 + (Noise.hash2(c, r) * 4 & 3)]; if (g) soft.ink(j, g, R * 1.5 + 0.02, G * 1.45 + 0.02, B2 * 1.4 + 0.02, 0.6); }
  }
  // From the room into the game and back: in patches, like the weathers
  const cover = { draw(fb, S, dt) {
    room(fb, S); const to = N.on ? 1 : 0; k = calm.matches ? to : Math.max(0, Math.min(1, k + (to ? dt / 0.7 : -dt / 0.42))); if (!k && !to) { fb.copyFrom(was); Weather.cover = null; was = soft = mine = now = null; return; }
    fb.copyFrom(soft); try { now.o.draw(fb, S, dt, soft); } catch (e) { console.error(e); } if (k >= 1) return; const { cols, rows } = fb;
    for (let r = 0, i = 0; r < rows; r++) for (let c = 0; c < cols; c++, i++) { const th = 0.5 + 0.38 * Noise.noise2(c * 0.022, r * 0.045) + 0.12 * Noise.noise2(c * 0.11, r * 0.2); if (k * 1.3 - 0.15 < th) fb.copyCell(i, was, i); }
  } };

  function keys(e) {
    if (!N.on || typeof MusicPanel !== 'undefined' && MusicPanel.open && e.key === 'Escape') return; const type = /^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement || {}).tagName);
    if (now.o.key && !type && now.o.key(e)) { e.preventDefault(); e.stopImmediatePropagation(); return; } if (e.key === 'Escape' && !e.defaultPrevented) { e.preventDefault(); e.stopImmediatePropagation(); N.close(); return; }
    // The house behind it does not hear anything. The buttons here still do
    if (!el.contains(e.target)) e.stopPropagation();
  }
  window.addEventListener('keydown', keys, false); window.addEventListener('keydown', e => { if (N.on && now.o.first && now.o.first(e)) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);
  Object.defineProperty(N, 'hush', { get: () => N.on && !!now && !!now.o.hush });
  Weather.overlays.push({ update(S) {
    const a = Shell.value('stage'); if (a !== seen && el) { seen = a; el.style.opacity = a; if (a < 0.01 && !N.on) el.style.visibility = ''; } if (!N.on) return;
    fit(); if (now.o.update) now.o.update(S.dt, S);
  }, draw(fb, t, S) { if (N.on && now.o.live) try { now.o.draw(fb, S, S.dt); } catch (e) { console.error(e); } },
  click(S, x, y) { if (N.on && now.o.live) { if (now.o.click) now.o.click(S, x, y); return true; } return !!Weather.cover; }, hot(S, x, y) { return !!(N.on && now.o.live && now.o.hot && now.o.hot(S, x, y)); } });
  return N;
})();
