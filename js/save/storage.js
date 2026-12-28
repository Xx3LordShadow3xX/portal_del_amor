/* ========================================
   SAVE / STORAGE
   Her progress, kept in this browser and nowhere else (localStorage).

   What is stored carries a version number. When the shape of the data has to
   change: raise VERSION, and add a step to MIGRATIONS that turns the old
   shape into the new one. Old progress is then carried along, never wiped.
   Anything this file does not know is kept as it is.

     SaveFile.load()            the saved data, brought up to date, or null
     SaveFile.save(getData)     writes a moment later, many changes at once
     SaveFile.flush()           writes now
     SaveFile.pack(data)        everything as one line of text, to copy or keep
     SaveFile.unpack(text)      back to data; throws Error with a Spanish reason

   Nothing here throws at the page: without storage (private window, full
   disk) everything works, it is just forgotten when the tab closes.
   ======================================== */

const SaveFile = (function () {
  const KEY = 'portal-del-amor', SPARE = KEY + ':spare', VERSION = 5, MARK = 'AMOR1.';

  /* MIGRATIONS[n] takes data of version n and returns version n + 1. Example:
       5: d => { d.stars = []; return d; }         (and VERSION = 6)            */
  const MIGRATIONS = {
    0: d => d,                                       // before versions existed
    // One room with one list becomes a house with rooms. Her list is the living room, thing by thing
    1: d => {
      if (isData(d.casas)) return d;
      const list = Array.isArray(d.placed) ? d.placed.filter(isData) : null, FACE = { floor: 'floor', rug: 'floor', wall: 'back', window: 'back', ceiling: 'ceiling' };
      const face = p => { if (p.layer !== 'on') return FACE[p.layer] || 'floor'; const host = list.find(q => q.key === p.host && q.layer !== 'on'); return host ? FACE[host.layer] || 'floor' : 'back'; };
      d.casas = { nieve: { rooms: { sala: { open: true, placed: list && list.map(p => Object.assign({}, p, { surface: face(p) })) }, dormitorio: { open: true, gift: true } } } };
      d.letters = Object.assign({ dormitorio: 'new' }, d.letters);
      delete d.placed;
      return d;
    },
    // The animals arrive one after the other. Nobody is here yet, whatever was found before stays found
    2: d => { if (!isData(d.pack)) d.pack = { v: 1, has: {}, bowl: 0 }; return d; },
    // Every screen in the houses remembers what is on. Nothing is written for the old ones: they begin as js/engine/shows.js says
    3: d => { if (!isData(d.screens)) d.screens = {}; return d; },
    // One bag for each game and for the wishes. New ones need no step here
    4: d => { if (!isData(d.games)) d.games = {}; return d; }
  };

  const T = { VERSION, KEY, works: true, onOther: null };
  let pending = null, timer = 0, last = '';

  const isData = d => !!d && typeof d === 'object' && !Array.isArray(d);

  T.migrate = function (d, steps, target) {
    steps = steps || MIGRATIONS; target = target || VERSION;
    let v = Number.isInteger(d.v) && d.v >= 0 ? d.v : 0;
    while (v < target) {
      if (steps[v]) d = steps[v](d) || d;
      v++; d.v = v;
    }
    return d;                                         // newer than this file: left alone
  };

  function read(key) {
    try { return localStorage.getItem(key); } catch (e) { T.works = false; return null; }
  }
  function write(key, text) {
    try { localStorage.setItem(key, text); return true; }
    catch (e) { T.works = false; console.warn('Progress could not be saved in this browser.', e); return false; }
  }
  function parse(text) {
    if (!text) return null;
    try { const d = JSON.parse(text); return isData(d) ? d : null; } catch (e) { return null; }
  }

  T.load = function () {
    const text = read(KEY);
    let d = parse(text);
    if (!d && text) { write(KEY + ':broken', text); d = parse(read(SPARE)); }      // damaged: keep it aside, use the spare copy
    if (!d) return null;
    try {
      const old = d.v || 0;
      if (old < VERSION) write(KEY + ':v' + old, text);      // the way it was, in case a step had a mistake
      d = T.migrate(d);
    } catch (e) { console.error('The saved progress could not be updated.', e); }
    last = text || '';
    return d;
  };

  T.save = function (getData) {
    pending = getData;
    if (!timer) timer = setTimeout(T.flush, 250);
  };
  T.flush = function () {
    clearTimeout(timer); timer = 0;
    if (!pending) return;
    const get = pending; pending = null;
    let text;
    try { text = JSON.stringify(get()); } catch (e) { console.error(e); return; }
    if (text === last) return;
    if (last) write(SPARE, last);
    if (write(KEY, text)) last = text;
  };

  /* ---------- One line of text, to take it to another browser ---------- */

  const sum = s => { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0; return h.toString(36); };
  T.pack = function (data) {
    const bytes = new TextEncoder().encode(JSON.stringify(data));
    let s = '';
    for (const b of bytes) s += String.fromCharCode(b);
    const body = btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    return MARK + body + '.' + sum(body);
  };
  T.unpack = function (text) {
    text = String(text || '').trim();
    if (text[0] === '{') { const d = parse(text); if (d) return T.migrate(d); throw new Error('Este archivo no se puede leer.'); }
    text = text.replace(/\s+/g, '');                    // chats like to break long lines
    if (!text.startsWith(MARK)) throw new Error('Este código no es de nuestro portal.');
    const [body, check] = text.slice(MARK.length).split('.');
    if (!check || sum(body) !== check) throw new Error('Al código le falta un pedacito. Cópialo completo.');
    let d = null;
    try {
      const s = atob(body.replace(/-/g, '+').replace(/_/g, '/')), bytes = Uint8Array.from(s, c => c.charCodeAt(0));
      d = parse(new TextDecoder().decode(bytes));
    } catch (e) { d = null; }
    if (!d) throw new Error('Este código no se puede leer.');
    return T.migrate(d);
  };

  window.addEventListener('pagehide', T.flush);
  document.addEventListener('visibilitychange', () => { if (document.hidden) T.flush(); });
  // The page is open twice: the other tab saved something, so continue from there
  window.addEventListener('storage', e => {
    if (e.key !== KEY || !e.newValue || e.newValue === last) return;
    const d = parse(e.newValue);
    if (!d || !T.onOther) return;
    pending = null; clearTimeout(timer); timer = 0; last = e.newValue;
    T.onOther(T.migrate(d));
  });

  return T;
})();
