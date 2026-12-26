/* ========================================
   UI / MUSIC PANEL
   The player in small, for where the letter is put away: inside the house and
   while she runs. A piece of glass with a bit of the letter's water in it,
   moving with the song; pressing it opens a panel with the song and its keys.

   js/music.js knows nothing of this. Every key here presses the one in the
   letter, and what is written here is read from there, so there is only one
   player and it cannot get out of step.

   Who may show it:  Shell.takeOver('cabin', { music: true })
   Where it stands:  css/music-panel.css
   ======================================== */

const MusicPanel = (function () {
  const { Noise, glyph, clamp } = WOL;
  const $ = id => document.getElementById(id);
  const P = { open: false };
  let el = null, seen = -1, menuSeen = -1, place = '', fresh = 1, age = 9, reading = false;

  /* ---------- What it is made of ---------- */

  // The keys, in the order of the letter. The pictures come from there too
  const KEYS = ['shuffleBtn', 'prevBtn', 'rewindBtn', 'playBtn', 'forwardBtn', 'nextBtn', 'sequenceBtn'];
  const make = (tag, cls, parent) => { const n = document.createElement(tag); n.className = cls; if (parent) parent.append(n); return n; };

  function build() {
    el = { keys: {} };
    const b = el.button = make('button', 'music-button', document.body);
    b.type = 'button'; b.id = 'musicBtn'; b.dataset.ui = ''; b.title = 'Música';
    b.setAttribute('aria-expanded', 'false'); b.setAttribute('aria-controls', 'musicPanel');
    b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9.2 17.2V6.1l9.6-2v10.9"/><ellipse class="solid" cx="6.8" cy="17.3" rx="2.5" ry="2.1"/><ellipse class="solid" cx="16.4" cy="15.1" rx="2.5" ry="2.1"/></svg>';
    el.water = make('canvas', 'music-water', b); el.water.setAttribute('aria-hidden', 'true');

    const p = el.panel = make('section', 'music-panel', document.body);
    p.id = 'musicPanel'; p.dataset.ui = ''; p.inert = true; p.setAttribute('aria-label', 'Música');
    el.song = make('p', 'music-song', p); el.by = make('p', 'music-by', p);
    const row = make('div', 'music-keys', p);
    for (const id of KEYS) {
      const from = $(id);
      if (id === 'playBtn') {
        el.play = $('playState').cloneNode(true); el.play.removeAttribute('id');
        const k = el.play.querySelector('button'); k.removeAttribute('id'); k.textContent = '';
        row.append(el.play); el.keys[id] = k;
      } else { const k = from.cloneNode(true); k.removeAttribute('id'); row.append(k); el.keys[id] = k; }
      el.keys[id].addEventListener('click', () => from.click());
    }
  }

  /* ---------- What the letter says is said here ---------- */

  function follow() {
    const watch = (node, options, fn) => { new MutationObserver(fn).observe(node, options); fn(); };
    const state = $('playState'), title = $('songTitle'), getting = $('songGetting'), words = { childList: true, characterData: true, subtree: true };
    const write = (node, text) => { if (node.textContent !== text) node.textContent = text; };
    // "A Donde Vamos - Morat": the song, and below it who sings. While it is on its way, how far it is
    const names = () => {
      const [song, ...by] = title.textContent.split(' - '), coming = state.dataset.loading === 'true';
      write(el.song, song); el.song.title = title.textContent;
      write(el.by, coming ? getting.textContent : by.join(' - '));
    };
    watch(title, words, names); watch(getting, words, names);
    watch(state, { attributes: true }, () => {
      el.play.dataset.playing = state.dataset.playing; el.play.dataset.loading = state.dataset.loading;
      el.play.style.setProperty('--got', state.style.getPropertyValue('--got') || 0);
      el.button.setAttribute('aria-label', state.dataset.playing === 'true' ? 'Música: está sonando' : 'Música: en pausa');
      names();
    });
    for (const id of KEYS) watch($(id), { attributes: true, attributeFilter: ['class', 'aria-label', 'aria-pressed'] }, () => {
      const from = $(id), k = el.keys[id];
      k.setAttribute('aria-label', from.getAttribute('aria-label'));
      if (id === 'shuffleBtn' || id === 'sequenceBtn') { k.classList.toggle('active', from.classList.contains('active')); k.setAttribute('aria-pressed', from.classList.contains('active')); }
    });
  }

  /* ---------- Open and shut ---------- */

  P.toggle = function (want, focus) {
    if (want === P.open || want && Shell.musicOpacity() < 0.02) return;
    P.open = want;
    el.panel.inert = !want;
    el.button.setAttribute('aria-expanded', want);
    document.body.classList.toggle('music-open', want);
    Shell.fade('music', want ? 1 : 0, want ? 220 : 160);
    if (want) el.panel.style.visibility = 'visible';            // what cannot be seen cannot be reached with the keyboard
    if (want && focus) el.keys.playBtn.focus({ preventScroll: true });
  };

  function listen() {
    el.button.addEventListener('click', e => P.toggle(!P.open, e.detail === 0));     // detail 0: opened by keyboard
    const mine = n => el.panel.contains(n) || el.button.contains(n);
    // While she runs every click is a jump, so there it stays until she shuts it herself
    document.addEventListener('pointerdown', e => { if (P.open && Shell.holder() !== 'runner' && !mine(e.target)) P.toggle(false); });
    window.addEventListener('keydown', e => {
      if (!P.open || e.key !== 'Escape') return;
      const here = mine(document.activeElement);
      if (!here && (Panels.current || Shell.holder() === 'runner')) return;          // there it means something else
      e.preventDefault(); e.stopImmediatePropagation();
      P.toggle(false); if (here) el.button.focus({ preventScroll: true });
    }, true);
  }

  /* ---------- A little water ----------
     The same as in the letter: the song comes in on the left and travels along */

  const LIP = Array.from('_.-~=').map(glyph), SEA = Array.from('.·-:~+=xo%').map(glyph), FOAM = Array.from('0Oo%').map(glyph);
  const PAST = 64, STEP = 1 / 30;
  const past = new Float32Array(PAST);
  let mini = null, head = 0, debt = 0, clock = 0, awake = 0;

  function water(dt) {
    const M = Weather.music;
    clock += dt * (0.5 + 0.8 * M.level); awake += ((M.playing ? 1 : 0) - awake) * Math.min(1, dt * 4);
    debt = Math.min(0.2, debt + dt); if (debt < STEP) return;
    while (debt >= STEP) { debt -= STEP; head = (head + 1) % PAST; past[head] = M.bass * 0.75 + M.level * 0.35; }
    const { fb, cols, rows } = mini, A = Shell.accent, flow = Math.floor(clock * 7), l = 0.7 + 0.3 * awake;
    mini.clear();
    for (let c = 0; c < cols; c++) {
      const beat = past[(head - Math.round(c * 1.6) + PAST) % PAST], ripple = Math.sin(c * 0.62 - clock * 2.6) * 0.6 + Noise.noise2(c * 0.3 - clock, 3) * 0.6;
      const top = rows * (1 - clamp(0.3 + beat * 0.62 + ripple * (0.07 + 0.05 * awake), 0.12, 0.97));
      for (let r = Math.floor(top); r < rows; r++) {
        const d = r + 1 - top, h = Noise.hash2(c - flow, r);
        let g, w, a = 1;                                     // glyph, whiteness, opacity
        if (d < 1) { g = LIP[Math.min(4, d * 5 | 0)]; w = 0.9; }
        else if (d - 1 < beat * 1.7 - 0.5) { g = FOAM[h * 4 | 0]; w = 0.75; }
        else { g = SEA[clamp((0.62 - (d - 1) * 0.12 + (h - 0.5) * 0.5) * 10 | 0, 0, 9)]; w = 0.18; a = 0.85; }
        fb.ink(r * cols + c, g, (A[0] + (1 - A[0]) * w) * l, (A[1] + (1 - A[1]) * w) * l, (A[2] + (1 - A[2]) * w) * l, a, 0, 0);
      }
    }
    mini.show();
  }

  /* ---------- On the clock of the stage ---------- */

  const where = () => { const c = document.body.classList; return c.contains('is-running') ? 'run' : c.contains('decorating') ? 'decorate' : c.contains('in-cabin') ? 'house' : ''; };
  const button = () => Shell.musicOpacity() * fresh, panel = () => button() * Shell.value('music');

  function update(S) {
    // It does not walk to its new place, it comes to light there
    const now = where();
    if (now !== place) { place = now; fresh = 0; age = 9; P.toggle(false); }
    fresh = Math.min(1, fresh + S.dt * 3);
    const a = button(), m = panel();
    if (a !== seen) { seen = a; el.button.style.opacity = a; el.button.style.visibility = a < 0.01 ? '' : 'visible'; }
    if (m !== menuSeen) { menuSeen = m; el.panel.style.opacity = m; el.panel.style.visibility = P.open || m >= 0.01 ? 'visible' : ''; }
    // Out of sight is shut, and a letter that opens wants to be read
    const note = LoveNotes.open;
    if (P.open && (a < 0.01 && fresh === 1 || note && !reading)) P.toggle(false);
    reading = note;
    if (a < 0.01) return;
    if (mini && el.water.clientWidth) water(S.dt);
    age += S.dt;
    if (age > 0.2 || fresh < 1) {
      age = 0;
      // The stage looks where the panes are five times a second. This one jumps, so it tells
      Weather.glass.forEach((g, i) => { if (g.el !== el.button && g.el !== el.panel) return; const p = Weather.renderer.glass[i], q = g.el.getBoundingClientRect(); if (p) { p.x = q.left; p.y = q.top; p.w = q.width; p.h = q.height; } });
    }
  }

  function init() {
    build(); follow(); listen();
    Shell.pane({ el: el.button, name: 'music', radius: 25, alpha: button }, [-0.05, -0.06, -0.02], 0.26);
    Shell.pane({ el: el.panel, name: 'music-panel', radius: 24, alpha: panel }, [-0.08, -0.1, -0.05], 0.2);
    const size = () => {
      const R = Weather.renderer, w = R.cw / R.dpr, h = R.ch / R.dpr;
      mini = new WOL.Mini(el.water, { cols: Math.max(6, Math.round(70 / w)), rows: Math.max(2, Math.round(30 / h)) });
    };
    if (Weather.renderer) size();
    Weather.overlays.push({ start() { if (!mini || mini.atlas !== Weather.renderer.atlas) size(); age = 9; }, update });
  }

  try { if (Weather.renderer) init(); } catch (e) { console.warn('The small player could not start.', e); }
  return P;
})();
