/* ========================================
   UI / REWARDS
   Hearts for being here. This file only watches: which weather is on, which
   note was read, whether she touched something alive. What each of these is
   worth stands in js/data/economy.js. Pets, rainbow, photos, the cabin and the
   game pay by themselves.

   It also puts the trail she chose in the shop behind the cursor.
   ======================================== */

(function () {
  const weathers = Array.from(document.querySelectorAll('.weather-option'), b => b.dataset.weather);

  /* ---------- Notes: only the hidden ones of a weather, not what the pets say ---------- */

  const isNote = id => weathers.includes(id.replace(/-day$/, ''));
  const written = typeof LOVE_NOTES === 'undefined' ? 0 : Object.keys(LOVE_NOTES).filter(isNote).reduce((n, id) => n + LOVE_NOTES[id].filter(t => typeof t === 'string' && t.trim()).length, 0);
  const every = ECONOMY.achievements.find(a => a.id === 'all-notes');
  if (every && written) every.need = written;

  let read = LoveNotes.last, visited = null, touch = null, paid = false;

  function notes() {
    const n = LoveNotes.last;
    if (n === read) return false;
    read = n;
    if (!n || !isNote(n.id)) return true;
    const key = n.id + '#' + n.i;
    GameState.reward('note', key);
    GameState.found('notes', key);
    return true;
  }

  // An animal answers for itself
  const onPet = (S, x, y) => Object.values(S).some(v => [].concat(v).some(p => p && p.kind && p.touch && p.hit && p.hit(x, y)));

  // Somebody else already paid for this click (a pet, the rainbow)
  GameState.on('hearts', d => { if (touch && d.why && d.why !== 'note') paid = true; });

  /* ---------- The trail ---------- */

  function trail(S) {
    if (!S || !S.pointer) return;
    if (S.ownTrail === undefined) S.ownTrail = S.trail;         // the weather's own, to come back to
    const it = Effect.now('trail'), id = it ? it.id : null;
    if ((S.trailId || null) === id) return;
    S.trailId = id;
    S.trail = it ? new WOL.Trail(Object.assign({}, it.trail, { colors: it.trail.colors.map(WOL.Color.hex) }), S) : S.ownTrail;
  }
  const again = d => { if ((d.all || !d.name || d.name === 'trail') && Weather.scene) trail(Weather.scene.S); };
  GameState.on('settings', again);

  Weather.overlays.push({
    start(S) { trail(S); touch = null; },

    // The panels and an open note keep their clicks, so what arrives here was meant for the scene
    click(S, x, y) {
      const theme = Weather.scene.theme;
      if (Shell.holder() || !weathers.includes(Weather.current) || !theme.hot || !theme.hot(S, x, y) || onPet(S, x, y)) return false;
      touch = { place: Weather.current, thing: S.couple && S.couple.hit && S.couple.hit(x, y) ? 'couple' : 'wonder' };
      paid = false;
      return false;
    },

    // One frame later it is known what the click did
    update(S) {
      const note = notes();
      if (touch) {
        const { place, thing } = touch;
        touch = null;
        if (!note && !paid) GameState.reward('scene', place + ':' + thing) || GameState.reward('scene-again');
      }
      // Passing through is not a visit
      if (visited !== Weather.current && S.t > 2.5 && !Shell.holder() && !document.body.classList.contains('booting')) {
        visited = Weather.current;
        if (weathers.includes(visited)) { GameState.reward('weather', visited); GameState.found('weather', visited); }
      }
    }
  });
  if (Weather.scene) trail(Weather.scene.S);
})();
