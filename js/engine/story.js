/* ========================================
   ENGINE / STORY
   What she has discovered. The places of this page are found one after the other
   (js/data/story.js), and this is the one file that knows how far she is: everybody
   else asks here, and never works it out alone.

     WOL.Story.has('pesca')      may she see it? An unknown name: true
     WOL.Story.open('pesca')     from now on she may. Its note waits to be told. false: it was open
     WOL.Story.due()             the chapter whose note she has not had yet, or null
     WOL.Story.told(id)          she has read it: a ribbon hangs at that place until
     WOL.Story.been(id)          she has been there        fresh(world): is there one?   was(id): has she?
     WOL.Story.room('sol/sala')  may she know that this room exists? false: no door, no window on the map
     WOL.Story.next()            the first chapter that is still closed, for the hint, or null
     WOL.Story.list()            the chapters she has, in the order in which they came
     WOL.Story.on(fn)            fn({ id, opened | told | been } or { all: true })
     WOL.Story.data(name, value) small things a chapter has to remember. Without a value: reads it

   Saved in GameState.bag('story'). Whoever played before there was a story keeps
   everything: what is in use already counts as found. An address with ?scene= or ?now
   is a test, there everything is open; ?story=none begins at the beginning, and
   ?story=casa,pesca opens those. Neither of them touches what is saved.
   Console: Historia.todo() opens all of it, Historia.cero() closes it again.
   ======================================== */

(function (root) {
  'use strict';
  const WOL = root.WOL = root.WOL || {}, LIST = typeof STORY === 'undefined' ? [] : STORY.chapters, ids = LIST.map(c => c.id), ears = [], today = () => new Date().toISOString().slice(0, 10);
  const plain = v => !!v && typeof v === 'object' && !Array.isArray(v);

  let play = null;                                   // a visit that only pretends
  try {
    const q = new URLSearchParams(location.search), s = q.get('story'), all = l => ({ v: 1, open: Object.fromEntries(l.map(id => [id, 'x'])), told: Object.fromEntries(l.map(id => [id, 1])), been: Object.fromEntries(l.map(id => [id, 1])), data: {} });
    if (s !== null) play = all(s === 'all' ? ids : s.split(',').filter(id => ids.includes(id))); else if (q.has('scene') || q.has('now')) play = all(ids);
  } catch (e) { play = null; }

  function bag() {
    if (play) return play; const b = GameState.bag('story'); let fresh = b.v !== 1;
    b.v = 1; for (const k of ['open', 'told', 'been', 'data']) if (!plain(b[k])) b[k] = {};
    if (fresh) { for (const id of before()) { b.open[id] = b.open[id] || today(); b.told[id] = b.been[id] = 1; } GameState.keepBag('story'); }
    return b;
  }
  const keep = d => { if (!play) GameState.keepBag('story'); for (const fn of ears) { try { fn(d); } catch (e) { console.error(e); } } };

  // What somebody was already doing before the story was there
  function before() {
    const out = [], used = n => Object.keys(GameState.bag(n)).length > 0, notes = GameState.setting('notas-casa', {}), open = r => { const L = GameState.lock(r); return L.open && L.built; }, sun = !!GameState.setting('casa-sol', false);
    if (notes && notes.nieve || GameState.isPlaced && Object.keys(GameState.pack().has).length || sun) out.push('casa'); if (!out.length) return out;
    const fish = GameState.bag('fish'); if (used('fish')) out.push('pesca'); if (used('chess')) out.push('ajedrez'); if (fish.itour || fish.hole) out.push('hielo');
    if (sun) out.push('dibujo', 'sol'); if (used('garden')) out.push('jardin');
    for (const [id, r] of [['cine', 'nieve/cine'], ['spa', 'nieve/spa'], ['sauna', 'nieve/sauna'], ['arbol', 'sol/arbol'], ['verano', 'sol/verano']]) if (open(r)) out.push(id);
    return out;
  }

  const S = WOL.Story = {
    ids, of: id => LIST.find(c => c.id === id) || null,
    has: id => !ids.includes(id) || !!bag().open[id],
    open(id) { const b = bag(); if (!ids.includes(id) || b.open[id]) return false; b.open[id] = today(); keep({ id, opened: true }); return true; },
    due: () => { const b = bag(); return LIST.find(c => b.open[c.id] && !b.told[c.id]) || null; },
    told(id) { const b = bag(); if (b.told[id]) return; b.told[id] = 1; keep({ id, told: true }); },
    been(id) { const b = bag(); if (b.been[id] || !b.open[id]) return; b.been[id] = b.told[id] = 1; keep({ id, been: true }); },
    was: id => !!bag().been[id],
    room(name) { const h = name.split('/')[0], c = LIST.find(q => q.opens === name); return (h !== 'sol' || S.has('sol')) && (!c || S.has(c.id)); },
    fresh: world => { const b = bag(); return LIST.find(c => c.world === world && b.open[c.id] && b.told[c.id] && !b.been[c.id]) || null; },
    next: () => { const b = bag(); return LIST.find(c => !b.open[c.id]) || null; },
    list: () => { const b = bag(); return LIST.filter(c => b.open[c.id] && b.told[c.id]); },
    data(name, value) { const b = bag(); if (value === undefined) return b.data[name]; b.data[name] = value; if (!play) GameState.keepBag('story'); return value; },
    on: fn => { ears.push(fn); }, get pretend() { return !!play; }
  };
  // Another tab, an import, or everything wiped: it may be another story now
  if (!play) GameState.on('games', d => { if (d.all) keep({ all: true }); });

  root.Historia = {
    todo() { const b = bag(); for (const id of ids) { b.open[id] = b.open[id] || today(); b.told[id] = b.been[id] = 1; } keep({ all: true }); return 'Todo abierto.'; },
    cero() { const b = bag(); b.open = {}; b.told = {}; b.been = {}; b.data = {}; keep({ all: true }); return 'La historia empieza otra vez. Tus corazones y tus cosas siguen ahí.'; }
  };
})(window);
