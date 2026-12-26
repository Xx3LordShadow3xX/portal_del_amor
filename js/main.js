/* ========================================
   MAIN
   Puts the pieces together: player, stage, interface, loader.

   For testing, the address may carry
     ?scene=love-snow   start in that weather and skip the loader
     ?2d                use the plain canvas instead of WebGL
     ?time=21.5         pretend it is half past nine at night (Clear Sky)
     ?day=05-17         what day the house thinks it is (js/save/special-days.js)
     ?moon=0.5          start with this moon, 0 new, 0.5 full (Clear Sky)
     ?shapes=cat,heart  what they see in the sky (Clear Sky)
     ?phase=0.5         hold a day-to-dusk cycle at this point, 0 to 1
     ?now               let the rare things happen right away (add ?scene=...)
     ?pet=cat           with ?now: which animal comes by, cat or dog
   ======================================== */

(function () {
  const $ = id => document.getElementById(id);
  const query = new URLSearchParams(location.search);

  ['time', 'phase', 'now', 'moon', 'shapes', 'pet'].forEach(k => { if (query.has(k)) Weather.options[k] = query.get(k) || '1'; });

  // The player comes first and depends on nothing else on the page
  MusicPlayer.init({
    playBtn: $('playBtn'),
    prevBtn: $('prevBtn'),
    nextBtn: $('nextBtn'),
    rewindBtn: $('rewindBtn'),
    forwardBtn: $('forwardBtn'),
    shuffleBtn: $('shuffleBtn'),
    sequenceBtn: $('sequenceBtn'),
    bgMusic: $('bgMusic'),
    songTitle: $('songTitle')
  });
  Shell.init();

  // A canvas that failed once cannot change its kind, so the retry gets a new one
  function openStage() {
    const canvas = $('sky');
    try { Weather.init(canvas, { force2d: query.has('2d') }); return true; }
    catch (e) { console.warn('WebGL stage failed, using the plain canvas.', e); }
    try {
      const fresh = canvas.cloneNode(false);
      canvas.replaceWith(fresh);
      Weather.init(fresh, { force2d: true });
      return true;
    } catch (e) { console.warn('No canvas available. The music still plays.', e); return false; }
  }

  /* The other weathers and the handwriting arrive after this file has run.
     The letter only has its final size with the handwriting, and a scene
     needs to know that size, so both wait for it. */
  const allHere = new Promise(done => {
    if (document.readyState === 'complete') done(); else document.addEventListener('DOMContentLoaded', done, { once: true });
  });
  let written = false;
  const handwriting = new Promise(done => {
    const link = $('fonts'), load = () => document.fonts.load('300 20px "Delius"').then(done, done);
    if (!link || link.media === 'all') load();
    else { link.addEventListener('load', load, { once: true }); link.addEventListener('error', done, { once: true }); }
  });
  handwriting.then(() => { written = true; });

  // A weather that arrives while the menu is already open becomes a choice at once
  document.addEventListener('load', () => {
    document.querySelectorAll('.weather-option[aria-disabled]').forEach(b => { if (WOL.themes[b.dataset.weather]) b.removeAttribute('aria-disabled'); });
  }, true);

  function plainPage() {
    document.body.classList.remove('booting');
    document.body.classList.add('no-stage');
  }

  if (!openStage()) { plainPage(); return; }

  try {
    Shell.attach();
    MusicVisualizer.init($('bgMusic'), $('water'));
    HeartBurst.init($('heartButton'));
    WeatherMenu.init({ button: $('weatherBtn'), menu: $('weatherMenu'), view: $('weatherView'), now: $('weatherNow'), card: $('card') });

    Panels.init(); Dock.init();

    // Nice to have. If one of them fails, the rest of the page does not care
    [
      () => LoveNotes.init(),
      () => AmbientSound.init({ pill: $('soundPill'), button: $('soundBtn'), level: $('soundLevel'), weather: $('weatherBtn') })
    ].forEach(start => {
      try { start(); } catch (e) { console.warn('An extra could not start.', e); }
    });

    document.body.classList.add('open');              // the canvas may be seen now, under the little heart of index.html
    const begin = () => Loader.run(() => WeatherMenu.show('clear-sky'), () => { Shell.reveal(); GameState.visit(); }, () => written);
    const wanted = query.get('scene');
    if (!wanted) begin();
    else allHere.then(() => handwriting).then(() => {
      if (!WOL.themes[wanted]) { begin(); return; }
      Shell.reveal(); WeatherMenu.show(wanted); GameState.visit();
    });
  } catch (e) {
    console.error(e);
    plainPage();
    return;
  }

  // Whatever happens to the pictures, she always gets to the music
  let waited = 0;
  const guard = setInterval(() => {
    if (!document.hidden) waited++;
    if (!document.body.classList.contains('booting')) clearInterval(guard);
    else if (waited > 8) { clearInterval(guard); written = true; Shell.reveal(); }
  }, 1000);
})();
