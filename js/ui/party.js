/* ========================================
   UI / PARTY
   A special day in the living room, seen from her chair: she closes her eyes,
   hears them whisper, opens them again. The lines on the screen, her breath for
   the candles, and seeing it once more another day.

     Party.due(R, dt)     js/ui/cabin.js asks when nothing else is going on. true: it begins
     Party.tick(dt)       brings the time along while it lasts
     Party.blow(on)       she holds the mouse, a finger, the space bar or Enter
     Party.stop()         Escape, or she went somewhere else
     Party.again(q)       "Ver otra vez" in "Mis corazones"
     Party.on             true while it lasts

   Which days there are: js/save/special-days.js. What happens in the room:
   js/themes/party.js. The words: js/data/special-words.js.
   ======================================== */

const Party = (function () {
  const still = window.matchMedia('(prefers-reduced-motion: reduce)'), N = { on: false }, T = WOL.Party;
  const room = () => Cabin.inside && Weather.scene && Weather.scene.S.cabin || null, CLOSE = 1.5;
  const el = document.createElement('div'), words = document.createElement('p'), hint = document.createElement('small');
  el.className = 'good-night party-says'; el.setAttribute('role', 'status'); el.append(words, hint); document.body.append(el);
  // Nothing to say: it fades out with its last words. In the dark they stand in the middle
  T.say = function (a, b, soft) { if (!a) { el.classList.remove('on'); return; } words.textContent = a; hint.textContent = b || ''; el.classList.toggle('mid', T.shut > 0.5); el.classList.toggle('soft', !!soft); el.classList.add('on'); };

  let q = null, wish = null, soon = 0;
  const reward = day => GameState.reward('party', (day.kind === 'day' ? day.name : day.kind) + SpecialDays.now().y);

  function begin(R, day, again) {
    N.on = true; q = { t: 0, day, again, room: R.room }; T.shut = 0; if (document.activeElement) document.activeElement.blur(); T.say(SPECIAL_WORDS.close); Weather.sound('lull', { x: 0.5, power: 0.6 });
  }
  // While her eyes are closed the room changes. From then on it stays like that
  function dress(R, day, again) { if (again) T.show = { day, room: R.room }; else SpecialDays.done(day); R.sync(); }

  N.due = function (R, dt) {
    if (T.show && (T.show.room !== R.room)) T.show = null;
    if (wish) {
      if (!/\/sala$/.test(R.room)) { Cabin.go(R.room.split('/')[0] + '/sala'); return false; }
      const day = wish; wish = null; if (still.matches) { dress(R, day, true); return false; } begin(R, day, true); return true;
    }
    if (!/\/sala$/.test(R.room)) { soon = 1.4; return false; } if ((soon -= dt) > 0) return false; soon = 0.5;
    const day = SpecialDays.today(); if (!day || SpecialDays.was(day)) return false;
    // Those who like it calm find everything ready
    if (still.matches) { dress(R, day); reward(day); return false; }
    begin(R, day); return true;
  };
  N.tick = function (dt) {
    const R = room(); if (!q || !R || R.room !== q.room) return N.stop(); q.t += dt;
    if (!q.play) { T.shut = Math.min(1, Math.max(0, q.t - 0.9) / CLOSE); if (q.t > CLOSE + 1.3) { T.say(''); dress(R, q.day, q.again); q.play = true; if (!R.play('party')) N.stop(); } return; }
    if (R.playing === 'done' || !R.playing) N.stop();
  };
  N.blow = on => { if (q && q.play) T.breath(on); };
  N.stop = function () {
    if (!N.on) return; const was = q, R = room(); N.on = false; q = null; T.breath(false);
    if (R) { if (!was.play) dress(R, was.day, was.again); if (R.playing) R.stop(); } T.shut = 0; T.say(''); if (!was.again) reward(was.day); soon = 1; Cabin.partyOver();
  };
  // She left the house
  N.gone = function () { N.stop(); T.show = null; T.shut = 0; soon = 1.4; };

  N.again = function (day) {
    Panels.close(); wish = day; if (Cabin.inside) { if (Cabin.decorating) Cabin.decorate(false); return; }
    Cabin.enter(Weather.current === 'sunny-bliss' && GameState.setting('casa-sol', false) ? 'sol' : undefined); if (!WOL.themes.cabin) wish = null;
  };

  // On the day itself, wherever she is
  let told = false;
  function tell() { const day = SpecialDays.today(); if (told || !day || SpecialDays.was(day) || Cabin.inside) return; told = true; if (typeof Dock !== 'undefined') Dock.say(SPECIAL_WORDS.door); }
  setTimeout(tell, 7000); GameState.on('settings', d => { if (d.name === 'dias') tell(); });
  window.addEventListener('blur', () => N.blow(false));
  return N;
})();
