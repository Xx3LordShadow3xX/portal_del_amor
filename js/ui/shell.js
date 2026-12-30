/* ========================================
   UI / SHELL
   The letter, its glass and its small manners: fading in and out, taking the
   colour of the scene, staying readable, and stepping back when nobody is
   touching anything.

   A pane of glass is painted by the canvas, the words on it by the browser.
   Both take their opacity from the same numbers here, so they move as one.
   ======================================== */

const Shell = (function () {
  const $ = id => document.getElementById(id);
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  const mixer = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

  const Sh = {
    idleAfter: 9,       // seconds without input, while music plays, before stepping back
    paneOpacity: 0.74   // the card's glass lets some of the scene through; its words stay solid
  };

  let el = {};

  /* ---------- Fades ---------- */

  const fades = {};     // name -> { v, from, to, start, ms }
  let running = false;

  const value = name => fades[name].v;
  const define = (name, v) => { fades[name] = { v, from: v, to: v, start: 0, ms: 0 }; };
  define('shown', 0);   // 0 during the loader
  define('quiet', 1);   // 0.25 when stepping back
  define('cover', 1);   // 0 while the weather menu needs the card's place
  define('menu', 0);
  define('note', 0);    // js/ui/love-notes.js
  define('sound', 0);   // js/ui/ambient-sound.js: 1 when its slider is out
  define('panel', 0);   // js/ui/panels.js
  define('piano', 0);   // js/ui/piano.js
  define('remote', 0);  // js/ui/remote.js
  define('stage', 0);   // js/ui/stage.js
  define('solo', 1);    // 0 while something takes the whole screen: letter and weather button
  define('soloDock', 1); define('soloSound', 1);
  define('soloMusic', 0);   // 1 where the letter is away and the small player stands in for it
  define('music', 0);       // js/ui/music-panel.js: 1 when it is open

  Sh.fade = function (name, to, ms) {
    const f = fades[name];
    if (f.to === to) return;
    Object.assign(f, { from: f.v, to, start: performance.now(), ms: calm.matches ? Math.min(ms, 120) : ms });
    if (!running) { running = true; requestAnimationFrame(tick); }
  };

  function tick() {
    const now = performance.now();
    running = false;
    for (const f of Object.values(fades)) {
      if (f.v === f.to) continue;
      const k = Math.min(1, (now - f.start) / f.ms);
      f.v = k >= 1 ? f.to : f.from + (f.to - f.from) * k * k * (3 - 2 * k);
      if (k < 1) running = true;
    }
    apply();
    if (running) requestAnimationFrame(tick);
  }

  Sh.value = value;
  const rest = () => value('shown') * value('quiet') * (1 - value('panel'));
  Sh.cardOpacity = () => rest() * value('cover') * value('solo');
  Sh.buttonOpacity = () => rest() * value('solo');
  Sh.soundOpacity = () => rest() * value('soloSound');
  Sh.dockOpacity = () => rest() * value('soloDock') * (1 - value('menu'));
  Sh.menuOpacity = () => value('menu');
  /* The panes of the game leave the corner free, so there the music stays within
     reach while one of them is open. `along` keeps that until it has gone. */
  let along = false;
  Sh.musicOpacity = () => {
    if (Sh.holder() === 'runner') along = innerWidth > 1000; else if (value('soloMusic') < 0.01 || value('panel') < 0.01) along = false;
    return value('shown') * value('quiet') * value('soloMusic') * (along ? 1 : 1 - value('panel'));
  };

  function apply() {
    const c = Sh.cardOpacity();
    el.card.style.opacity = c;
    el.card.style.visibility = c < 0.01 ? 'hidden' : '';
    const b = Sh.buttonOpacity();
    el.weatherBtn.style.opacity = b;
    el.weatherBtn.style.visibility = b < 0.01 ? 'hidden' : '';
    el.menu.style.opacity = Sh.menuOpacity();
    glass();
  }

  /* The stage measures the panes five times a second, which is plenty for
     their place but would make a fade visibly step. Keep the opacity fresh. */
  function glass() {
    const R = Weather.renderer;
    if (!R || R.glass.length !== Weather.glass.length) return;
    Weather.glass.forEach((g, i) => {
      const pane = R.glass[i], a = g.alpha();
      pane.alpha = a;
      if (a > 0.004 && pane.w <= 0) {
        const q = g.el.getBoundingClientRect();
        pane.x = q.left; pane.y = q.top; pane.w = q.width; pane.h = q.height;
      }
    });
    queue(Weather.glass, R.glass);
  }

  /* The canvas grinds six panes at a time. Should there ever be more, closed
     ones wait at the end of the list. */
  const SLOTS = 6;
  function queue(...lists) {
    const shut = lists[1].findIndex((p, i) => i < SLOTS && p.alpha <= 0.004), open = lists[1].findIndex((p, i) => i >= SLOTS && p.alpha > 0.004);
    if (shut >= 0 && open >= 0) lists.forEach(l => { [l[shut], l[open]] = [l[open], l[shut]]; });
  }

  // Bring the interface in. Called once, when the first scene starts.
  Sh.reveal = function () {
    if (!document.body.classList.contains('booting')) return;
    fades.shown.v = 0.01;           // scenes look for the card the moment they start
    document.body.classList.remove('booting');
    apply();
    Sh.fade('shown', 1, 1100);
    input();
  };

  /* ---------- The whole screen for one thing ----------
     The game, the cabin and the photo mode send the interface away and bring
     it back. They may lie on top of each other (a photo inside the cabin);
     the latest one decides.
       Shell.takeOver('cabin', { dock: true, sound: true, music: true })    what may stay
       Shell.giveBack('cabin')                                               */

  const holders = [];
  Sh.busy = new Set();          // names of things in use: nothing steps back while there is one

  Sh.takeOver = function (name, keep) {
    Sh.giveBack(name, true);
    holders.push({ name, keep: keep || {} });
    if (WeatherMenu.toggle) WeatherMenu.toggle(false);
    if (typeof LoveNotes !== 'undefined' && LoveNotes.close) LoveNotes.close(true);
    settle();
  };
  Sh.giveBack = function (name, quiet) {
    const i = holders.findIndex(h => h.name === name);
    if (i >= 0) holders.splice(i, 1);
    if (!quiet) settle();
  };
  Sh.holder = () => holders.length ? holders[holders.length - 1].name : null;

  /* A scene is only for looking: somebody arrives, a door opens for the first time, a letter
     comes down. No button stays on the screen, not even music and sound, and the song waits.
     It goes on where it was a moment after the last of them, unless it was not playing.
       Shell.scene('cabin', true)     and false when it is over */
  const scenes = new Set();
  let rests = false, again = 0;
  Sh.scene = function (name, on) {
    if (scenes.has(name) === !!on) return;
    if (on) scenes.add(name); else scenes.delete(name);
    document.body.classList.toggle('in-scene', scenes.size > 0); settle(); clearTimeout(again);
    if (typeof MusicPlayer === 'undefined') return;
    if (scenes.size) { if (MusicPlayer.musicPlaying) { rests = true; MusicPlayer.pauseSong(); } }
    else if (rests) again = setTimeout(() => {
      rests = false; if (MusicPlayer.musicPlaying) return;
      MusicPlayer.playSong(); let v = 0; const song = MusicPlayer.bgMusic; song.volume = 0;
      MusicPlayer.fadeInterval = setInterval(() => { v += 0.04; if (v >= 1) MusicPlayer.cancelFade(); else song.volume = v; }, 40);
    }, 900);
  };
  Object.defineProperty(Sh, 'watching', { get: () => scenes.size > 0 });

  function settle() {
    const top = holders[holders.length - 1], keep = scenes.size ? {} : top ? top.keep : { all: true }, ms = top || scenes.size ? 420 : 700;
    if (top || scenes.size) Sh.busy.add('stage'); else Sh.busy.delete('stage');
    Sh.fade('solo', keep.all ? 1 : 0, ms);
    Sh.fade('soloDock', keep.all || keep.dock ? 1 : 0, ms);
    Sh.fade('soloSound', keep.all || keep.sound ? 1 : 0, ms);
    Sh.fade('soloMusic', keep.music ? 1 : 0, ms);             // with the letter there, there is no need for a second one
  }

  /* ---------- Colour ---------- */

  const css = c => 'rgb(' + c.map(v => Math.round(Math.max(0, Math.min(1, v)) * 255)).join(' ') + ')';
  const bright = c => c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11;

  function takeAccent(hex) {
    const c = WOL.Color.hex(hex), l = bright(c), root = document.documentElement.style;
    root.setProperty('--accent', css(c));
    root.setProperty('--accent-light', css(mixer(c, [1, 1, 1], Math.max(0.2, Math.min(0.8, (0.78 - l) * 1.3)))));
    Sh.accent = c;
  }
  Sh.accent = [1, 0.5, 0.7];

  /* White words need something dark enough behind them. When a bright scene
     shines through a pane, its glass turns smokier, just as much as needed. */
  let theme = [0.06, 0.05, 0.09];
  const panes = [];     // { glass, base, ceiling, smoke }

  // base: colour added to the glass (null = whatever the scene asks for)
  function pane(glass, base, ceiling) {
    glass.tint = [0, 0, 0];
    Weather.glass.push(glass);
    panes.push({ glass, base, ceiling, smoke: 0 });
  }
  Sh.pane = pane;

  function readable(fb, S) {
    const R = Weather.renderer;
    for (const p of panes) {
      const at = R.glass[Weather.glass.indexOf(p.glass)], base = p.base || theme;
      if (!at || at.w <= 0) continue;
      const [x0, y0] = R.toCells(at.x, at.y), [x1, y1] = R.toCells(at.x + at.w, at.y + at.h);
      let sum = 0, n = 0, worst = 0;                    // worst: the brightest band of the pane
      for (let y = 0; y < 7; y++) { let band = 0; for (let x = 0; x < 9; x++) {
        const col = Math.round(x0 + (x1 - x0) * (x + 0.5) / 9), row = Math.round(y0 + (y1 - y0) * (y + 0.5) / 7);
        if (!fb.inside(col, row)) continue;
        const i = row * fb.cols + col;
        let l = fb.br[i] * 0.3 + fb.bg[i] * 0.59 + fb.bb[i] * 0.11;
        if (fb.gl[i]) l += (fb.ir[i] * 0.3 + fb.ig[i] * 0.59 + fb.ib[i] * 0.11 - l) * fb.ia[i] * 0.35;
        l = Math.min(1, l); sum += l; band += l / 9; n++;
      } worst = Math.max(worst, band); }
      const want = n ? Math.max(0, (sum / n * 0.45 + worst * 0.55) * 0.66 + bright(base) - p.ceiling) : 0;
      // A pane that is just appearing should be right from the start
      p.smoke += (want - p.smoke) * (at.alpha < 0.3 ? 1 : Math.min(1, (S.dt || 0.016) * 2.5));
      for (let k = 0; k < 3; k++) p.glass.tint[k] = base[k] - p.smoke;
    }
  }

  /* ---------- Stepping back ---------- */

  let last = 0;
  function input() {
    last = performance.now();
    Sh.fade('quiet', 1, 240);
  }
  function stepBack() {
    if (Sh.busy.size) Sh.fade('quiet', 1, 240);
    else if (Weather.music.playing && !Sh.menuOpen && performance.now() - last > Sh.idleAfter * 1000) Sh.fade('quiet', 0.25, 1800);
    else if (!Weather.music.playing) Sh.fade('quiet', 1, 600);
  }

  /* ---------- What the player shows ----------
     js/music.js only knows its own buttons. The page listens to what it
     writes there, so its logic stays exactly as it was. */

  function followPlayer() {
    const { playBtn, playState, songTitle, songTyping, shuffleBtn, sequenceBtn } = el;
    const watch = (node, options, fn) => { new MutationObserver(fn).observe(node, options); fn(); };

    watch(playBtn, { childList: true, characterData: true, subtree: true }, () => {
      const playing = playBtn.textContent === '⏸';
      playState.dataset.playing = playing;
      playBtn.setAttribute('aria-label', playing ? 'Pausar' : 'Reproducir');
    });
    [shuffleBtn, sequenceBtn].forEach(b => watch(b, { attributes: true, attributeFilter: ['class'] }, () => {
      b.setAttribute('aria-pressed', b.classList.contains('active'));
    }));

    // A song only starts when all of it has arrived. Show how far it is
    const getting = $('songGetting'), track = getting.parentElement;
    const arrival = () => {
      const s = MusicPlayer.loading();
      playState.dataset.loading = track.dataset.loading = !!s;
      const playing = playBtn.textContent === '⏸';
      playBtn.setAttribute('aria-label', s ? 'Pausar, la canción se está descargando' : playing ? 'Pausar' : 'Reproducir');
      if (!s) return;                                     // the last words stay while they fade
      playState.style.setProperty('--got', Math.max(0.02, s.share).toFixed(3));
      getting.textContent = (s.waiting ? 'Esperando la conexión… ' : 'Bajando tu canción… ') + Math.floor(s.share * 100) + '%';
    };
    SongStore.onChange = arrival;
    new MutationObserver(arrival).observe(playBtn, { childList: true, characterData: true, subtree: true });

    // A new song types itself in: loose characters settle into its name
    let shown = null, timer = 0;
    const LOOSE = Array.from('·+*xo%#♥=~');
    watch(songTitle, { childList: true, characterData: true, subtree: true }, () => {
      const name = songTitle.textContent;
      if (shown === null || shown === name || calm.matches) { shown = name; return; }
      shown = name;
      clearInterval(timer);
      const letters = Array.from(name), start = performance.now();
      songTitle.style.opacity = 0;
      const type = () => {
        const k = (performance.now() - start) / 520 * (letters.length + 7);
        if (k > letters.length + 7) { clearInterval(timer); songTyping.textContent = ''; songTitle.style.opacity = ''; return; }
        songTyping.textContent = letters.map((ch, i) => ch === ' ' || i < k - 7 ? ch : i < k ? LOOSE[(i * 7 + (k * 3 | 0)) % LOOSE.length] : '\u00a0').join('');
      };
      type(); timer = setInterval(type, 33);
    });
  }

  /* ---------- Start ---------- */

  Sh.init = function () {
    ['card', 'greeting', 'weatherBtn', 'playBtn', 'playState', 'songTitle', 'songTyping', 'shuffleBtn', 'sequenceBtn']
      .forEach(id => { el[id] = $(id); });
    el.menu = $('weatherMenu');

    // Each word of the greeting gets its turn; the text itself stays the same
    const words = el.greeting.textContent.split(' ');
    el.greeting.replaceChildren(...words.flatMap((w, i) => {
      const s = document.createElement('span');
      s.className = 'word'; s.textContent = w; s.style.setProperty('--i', i);
      return i ? [' ', s] : [s];
    }));

    followPlayer();
    ['pointermove', 'pointerdown', 'keydown', 'wheel', 'touchstart', 'focusin'].forEach(e => window.addEventListener(e, input, { passive: true }));
    last = performance.now();
  };

  // Everything that needs the canvas
  Sh.attach = function () {
    pane({ el: el.card, radius: 26, card: true, alpha: () => Sh.cardOpacity() * Sh.paneOpacity }, null, 0.34);
    pane({ el: el.weatherBtn, name: 'button', radius: 29, alpha: Sh.buttonOpacity }, [-0.05, -0.06, -0.02], 0.26);
    pane({ el: el.menu, name: 'menu', radius: 24, alpha: Sh.menuOpacity }, [-0.09, -0.11, -0.055], 0.2);     // dark, so its windows glow
    Weather.onChange((id, t) => {
      theme = (t.grade && t.grade.glassTint) || WOL.DEFAULT_GRADE.glassTint;
      takeAccent(t.accent || '#ff80b3');
    });
    Weather.overlays.push({
      update() {
        // While the letter is only put aside, a scene keeps its composition
        Weather.holdLayout = value('panel') > 0 || value('solo') < 1;
        glass(); stepBack();
      },
      draw(fb, t, S) { readable(fb, S); }
    });
  };

  return Sh;
})();
