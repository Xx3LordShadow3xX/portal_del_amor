/* ========================================
   MAIN
   Puts the pieces together: player, stage, interface, loader.

   For testing, the address may carry
     ?scene=love-snow   start in that weather and skip the loader
     ?2d                use the plain canvas instead of WebGL
   ======================================== */

(function () {
  const $ = id => document.getElementById(id);
  const query = new URLSearchParams(location.search);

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

    const wanted = query.get('scene');
    if (wanted && WOL.themes[wanted]) {
      // The card must have its final size before a scene looks at it
      document.fonts.ready.then(() => { Shell.reveal(); WeatherMenu.show(wanted); });
    } else {
      Loader.run(() => WeatherMenu.show('clear-sky'), Shell.reveal);
    }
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
    else if (waited > 8) { clearInterval(guard); Shell.reveal(); }
  }, 1000);
})();
