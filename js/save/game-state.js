/* ========================================
   SAVE / GAME STATE
   The one owner of everything she has: hearts, things, the way the cabin is
   arranged, outfits, records, what she has found. Every other file reads and
   changes it only through the functions here; nobody else touches storage.

   LISTEN   GameState.on('hearts', fn) -> a function that stops listening
            topics: hearts, owned, placed, looks, runner, found, settings
            fn(details). '*' hears everything; { all: true } after an import
   HEARTS   GameState.hearts
            GameState.earn(n, { why, x, y })        x, y: px on the screen, for the little animation
            GameState.spend(n) -> false if there are not enough
            GameState.reward('cameo', 'cat:love-snow', { x, y, name })  -> hearts given
                 the rule comes from js/data/economy.js. The key says which thing it was:
                 with `once` each key pays one time. Call it freely, it knows when to stay quiet
   THINGS   GameState.count_(id)  how many she owns     GameState.owns(id)
            GameState.give(id, n)      GameState.buy(id) -> 'ok' | 'poor' | 'full' | 'unknown'
            GameState.redeem(code) -> { say, items: [ids], hearts } or null; 'used' if it was opened before
   CABIN    GameState.placed() -> a copy of the list, or null while she never changed the room
            GameState.place(list)      [{ id, x, y, layer, flip, turn, ... }] whatever the cabin needs
            GameState.resetRoom()
   LOOKS    GameState.look(who, context) -> { slot: itemId } what she chose, or null
            GameState.setLook(who, context, slots | null)     null = back to the original
            GameState.sameLook(who) / GameState.setSameLook(who, true|false)
            who: him, her, cat, dog, pup, luna, saga. context: default, hot, cold, rain, night
            Which clothes they really wear in a scene: WOL.Looks in js/engine/looks.js
   RUNNER   GameState.runner -> { best, byTheme, runs, metres, ... } read only
            GameState.recordRun({ score, metres, theme | themes: { id: metres } }) -> { record, themeRecord }
   FOUND    GameState.found(kind, key) -> true the first time. kinds: notes, cameos, things, weather
            GameState.has(kind, key)   GameState.total(kind)   GameState.add(counter, n)
   SETTINGS GameState.setting(name, fallback)   GameState.set(name, value)
   MOVE     GameState.exportCode()   GameState.importCode(text)   throws Error with a Spanish reason
            GameState.peekCode(text) -> { hearts, things }        what is inside, changes nothing; throws the same
   ======================================== */

/* ---------- Everything that can be owned, from both data files ---------- */

const Catalog = (function () {
  const lists = () => [typeof ITEMS === 'undefined' ? [] : ITEMS, typeof WEARABLES === 'undefined' ? [] : WEARABLES];
  let index = null;
  const build = () => {
    index = new Map();
    for (const list of lists()) for (const it of list) {
      if (!it || !it.id) continue;
      if (index.has(it.id)) console.warn('Two things share the id "' + it.id + '". The second one is ignored.');
      else index.set(it.id, it);
    }
    return index;
  };
  return {
    get: id => (index || build()).get(id) || null,
    all: test => Array.from((index || build()).values()).filter(test || (() => true)),
    refresh: build
  };
})();

const GameState = (function () {
  const plain = v => !!v && typeof v === 'object' && !Array.isArray(v);
  const whole = (v, min, max, or) => { v = Math.floor(Number(v)); return Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : or; };
  const copy = v => v === undefined ? undefined : JSON.parse(JSON.stringify(v));
  const today = () => { const d = new Date(), two = n => String(n).padStart(2, '0'); return d.getFullYear() + '-' + two(d.getMonth() + 1) + '-' + two(d.getDate()); };
  const WHO = ['him', 'her'].concat(typeof PETS === 'undefined' ? ['cat', 'dog', 'pup', 'luna', 'saga'] : PETS), CONTEXTS = ['default', 'hot', 'cold', 'rain', 'night'], MOST = 99, RICH = 999999;
  const E = typeof ECONOMY === 'undefined' ? { start: 0, rewards: {}, achievements: [], runner: {} } : ECONOMY;

  function fresh() {
    return {
      v: SaveFile.VERSION, hearts: whole(E.start, 0, RICH, 0), owned: {}, placed: null, looks: {},
      runner: { best: 0, byTheme: {}, runs: 0, metres: 0 }, found: {}, counters: {}, paid: {}, day: { date: '', paid: {} },
      done: {}, codes: {}, settings: {}
    };
  }

  /* Whatever comes from storage or from a pasted code is checked field by
     field. A strange value falls back to its default; unknown fields stay. */
  function clean(d) {
    const f = fresh();
    if (!plain(d)) return f;
    const o = Object.assign({}, d);
    o.v = whole(d.v, 0, 1e6, f.v);
    o.hearts = whole(d.hearts, 0, RICH, f.hearts);
    o.owned = {};
    if (plain(d.owned)) for (const k in d.owned) { const n = whole(d.owned[k], 0, MOST, 0); if (n) o.owned[k] = n; }
    o.placed = Array.isArray(d.placed) ? d.placed.filter(p => plain(p) && typeof p.id === 'string').slice(0, 400) : null;
    o.looks = {};
    if (plain(d.looks)) for (const who of WHO) {
      const from = d.looks[who];
      if (!plain(from)) continue;
      const to = o.looks[who] = { same: !!from.same, by: {} };
      if (plain(from.by)) for (const c of CONTEXTS) if (plain(from.by[c])) { to.by[c] = {}; for (const s in from.by[c]) if (typeof from.by[c][s] === 'string') to.by[c][s] = from.by[c][s]; }
    }
    const r = plain(d.runner) ? d.runner : {};
    o.runner = Object.assign({}, r, { best: whole(r.best, 0, 1e9, 0), runs: whole(r.runs, 0, 1e9, 0), metres: whole(r.metres, 0, 1e9, 0), byTheme: {} });
    if (plain(r.byTheme)) for (const k in r.byTheme) o.runner.byTheme[k] = whole(r.byTheme[k], 0, 1e9, 0);
    for (const k of ['counters', 'paid', 'done', 'codes', 'settings']) o[k] = plain(d[k]) ? d[k] : f[k];
    o.found = {};
    if (plain(d.found)) for (const k in d.found) if (plain(d.found[k])) o.found[k] = d.found[k];
    o.day = plain(d.day) && typeof d.day.date === 'string' ? { date: d.day.date, paid: plain(d.day.paid) ? d.day.paid : {} } : f.day;
    return o;
  }

  let D = clean(SaveFile.load());
  const ears = {};

  const G = {};
  const tell = (topic, details) => {
    for (const fn of [...(ears[topic] || []), ...(ears['*'] || [])]) { try { fn(details || {}, topic); } catch (e) { console.error(e); } }
  };
  const save = () => SaveFile.save(() => D);
  const changed = (topic, details) => { save(); tell(topic, details); };

  G.on = function (topic, fn) {
    (ears[topic] = ears[topic] || []).push(fn);
    return () => { ears[topic] = ears[topic].filter(f => f !== fn); };
  };

  /* ---------- Hearts ---------- */

  Object.defineProperty(G, 'hearts', { get: () => D.hearts });
  G.earn = function (n, o) {
    n = whole(n, 0, RICH, 0);
    if (!n) return 0;
    D.hearts = Math.min(RICH, D.hearts + n);
    changed('hearts', Object.assign({ change: n }, o));
    return n;
  };
  G.spend = function (n) {
    n = whole(n, 0, RICH, -1);
    if (n < 0 || D.hearts < n) return false;
    D.hearts -= n;
    changed('hearts', { change: -n });
    return true;
  };

  function newDay() {
    const date = today();
    if (D.day.date === date) return false;
    D.day = { date, paid: {} };
    D.counters.days = whole(D.counters.days, 0, 1e6, 0) + 1;
    save();
    return true;
  }
  G.reward = function (rule, key, o) {
    const R = E.rewards[rule];
    if (!R) { console.warn('No reward called "' + rule + '" in js/data/economy.js'); return 0; }
    newDay();
    if (R.once) { const k = rule + '/' + (key || ''); if (D.paid[k]) return 0; D.paid[k] = 1; }
    if (R.perDay) { const n = whole(D.day.paid[rule], 0, 1e6, 0); if (n >= R.perDay) return 0; D.day.paid[rule] = n + 1; }
    save();
    const say = R.say && R.say.replace(/\{(\w+)\}/g, (_, w) => o && o[w] !== undefined ? o[w] : '');
    return G.earn(R.hearts, Object.assign({ why: rule, say }, o));
  };
  // Once per visit, when the page is ready: the hearts of a new day
  G.visit = function () { newDay(); const n = G.reward('new-day'); awards(); return n; };

  /* ---------- Things ---------- */

  const free = id => { const it = Catalog.get(id); return it && it.free ? it.free === true ? 1 : whole(it.free, 1, MOST, 1) : 0; };
  G.count_ = id => (D.owned[id] || 0) + free(id);
  G.owns = id => G.count_(id) > 0;
  G.give = function (id, n) {
    if (!Catalog.get(id)) return false;
    D.owned[id] = whole((D.owned[id] || 0) + (n || 1), 0, MOST, 1);
    changed('owned', { id, change: n || 1 });
    return true;
  };
  // most: how many of it make sense. Clothes: one
  G.room = it => (it.most || (it.slot ? 1 : MOST)) - G.count_(it.id);
  G.buy = function (id) {
    const it = Catalog.get(id);
    if (!it || !Number.isFinite(it.price)) return 'unknown';
    if (G.room(it) <= 0) return 'full';
    if (!G.spend(it.price)) return 'poor';
    G.give(id, 1);
    return 'ok';
  };

  const bare = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/gi, '').toUpperCase();
  G.redeem = function (code) {
    const list = typeof GIFTS === 'undefined' ? {} : GIFTS, want = bare(code), key = want && Object.keys(list).find(k => bare(k) === want);
    if (!key) return null;
    if (D.codes[want]) return 'used';
    const g = list[key], items = (g.items || []).filter(id => Catalog.get(id));
    D.codes[want] = today();
    items.forEach(id => G.give(id, 1));
    if (g.hearts) G.earn(g.hearts, { why: 'gift' });
    save();
    return { say: g.say || '', items, hearts: g.hearts || 0 };
  };

  /* ---------- The cabin ---------- */

  G.placed = () => copy(D.placed);
  G.place = function (list) { D.placed = copy(list); D.counters.placed = Math.max(whole(D.counters.placed, 0, 1e6, 0), list ? list.length : 0); changed('placed'); awards(); };
  G.resetRoom = function () { D.placed = null; changed('placed', { reset: true }); };

  /* ---------- Clothes ---------- */

  const looks = who => D.looks[who] || (D.looks[who] = { same: false, by: {} });
  G.look = (who, context) => { const l = D.looks[who], s = l && l.by[context]; return s ? Object.assign({}, s) : null; };
  G.setLook = function (who, context, slots) {
    if (!WHO.includes(who) || !CONTEXTS.includes(context)) return;
    if (slots) { looks(who).by[context] = Object.assign({}, slots); D.counters.outfits = whole(D.counters.outfits, 0, 1e6, 0) + 1; }
    else delete looks(who).by[context];
    changed('looks', { who, context }); awards();
  };
  G.sameLook = who => !!(D.looks[who] && D.looks[who].same);
  G.setSameLook = (who, on) => { looks(who).same = !!on; changed('looks', { who }); };

  /* ---------- The runner ---------- */

  Object.defineProperty(G, 'runner', { get: () => copy(D.runner) });
  G.recordRun = function (o) {
    const r = D.runner, score = whole(o.score, 0, 1e9, 0), record = score > r.best, themeRecord = !!o.theme && score > (r.byTheme[o.theme] || 0);
    if (record) r.best = score;
    if (themeRecord) r.byTheme[o.theme] = score;
    if (plain(o.themes)) for (const id in o.themes) r.byTheme[id] = Math.max(r.byTheme[id] || 0, whole(o.themes[id], 0, 1e9, 0));      // one run through several weathers
    r.runs++; r.metres += whole(o.metres, 0, 1e9, 0);
    D.counters.runs = r.runs; D.counters.metres = r.metres;
    changed('runner', { record, themeRecord, score }); awards();
    return { record, themeRecord };
  };

  /* ---------- What she found, and small achievements ---------- */

  G.has = (kind, key) => !!(D.found[kind] && D.found[kind][key]);
  G.total = kind => D.found[kind] ? Object.keys(D.found[kind]).length : whole(D.counters[kind], 0, 1e9, 0);
  G.found = function (kind, key) {
    if (G.has(kind, key)) return false;
    (D.found[kind] = D.found[kind] || {})[key] = 1;
    changed('found', { kind, key }); awards();
    return true;
  };
  G.add = function (counter, n) { D.counters[counter] = whole(D.counters[counter], 0, 1e9, 0) + (n || 1); save(); awards(); };
  G.achieved = id => !!D.done[id];
  function awards() {
    for (const a of E.achievements || []) {
      if (D.done[a.id] || G.total(a.count) < a.need) continue;
      D.done[a.id] = today();
      changed('found', { kind: 'achievement', key: a.id, name: a.name });
      G.earn(a.hearts, { why: 'achievement', say: a.name });
    }
  }

  /* ---------- Settings, and taking everything along ---------- */

  G.setting = (name, or) => D.settings[name] === undefined ? or : copy(D.settings[name]);
  G.set = function (name, value) { D.settings[name] = copy(value); changed('settings', { name }); };

  const everything = () => { for (const t of ['hearts', 'owned', 'placed', 'looks', 'runner', 'found', 'settings']) for (const fn of ears[t] || []) { try { fn({ all: true }, t); } catch (e) { console.error(e); } } (ears['*'] || []).forEach(fn => fn({ all: true }, '*')); };
  G.exportCode = () => SaveFile.pack(D);
  const inside = text => {
    const d = SaveFile.unpack(text);
    if (!Number.isFinite(d.hearts) || !plain(d.owned)) throw new Error('Este código no tiene un progreso adentro.');
    return clean(d);
  };
  G.peekCode = text => { const d = inside(text); return { hearts: d.hearts, things: Object.values(d.owned).reduce((a, n) => a + n, 0) }; };
  G.importCode = function (text) {
    D = inside(text);
    save(); SaveFile.flush(); everything();
  };
  G.wipe = function () { D = fresh(); save(); SaveFile.flush(); everything(); };
  SaveFile.onOther = d => { D = clean(d); everything(); };

  G.CONTEXTS = CONTEXTS;
  return G;
})();
