/* ========================================
   SPECIAL DAYS
   Days the house celebrates. This file knows none of them: they come from a
   code that was given to her, or she writes them down herself in "Mis
   corazones". Either way they stay in this browser (GameState, setting
   'dias'), and travel only with her own progress code.

     SpecialDays.list()           -> [{ kind, d, m, y?, name? }]
         kind   'her' her birthday, 'him' his, 'us' the day of the two,
                'day' any other one, with a name
     SpecialDays.set(list)        what is no day of the calendar is left out
     SpecialDays.redeem(code)     -> { say, days } | null when it is no such code
     SpecialDays.today()          -> the entry of today, or null
     SpecialDays.done(q)          the house has celebrated it (this year)
     SpecialDays.was(q)           celebrated today already?
     SpecialDays.again(q)         may she see it (once more)?

   THE CODE is not a lock, only an envelope: letters and numbers in groups of
   four that begin with DIAS. bytes: 1, how many, then kind, month, day and year
   for each (year - 1900, 0 = none), then the words, then a sum over all of it.

   For looking at a day before it comes: ?day=MM-DD in the address.
   ======================================== */

const SpecialDays = (function () {
  const KINDS = ['her', 'him', 'us', 'day'], ABC = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ', LONG = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31], MOST = 8, D = {};

  const whole = (v, a, b) => { v = Math.floor(+v); return v >= a && v <= b ? v : 0; };
  function clean(list) {
    const out = [];
    for (const q of Array.isArray(list) ? list : []) {
      if (!q || !KINDS.includes(q.kind) || out.length >= MOST) continue; const m = whole(q.m, 1, 12), d = m && whole(q.d, 1, LONG[m - 1]); if (!d) continue;
      if (q.kind !== 'day' && out.some(o => o.kind === q.kind)) continue;                       // there is one of each
      const o = { kind: q.kind, d, m }, y = whole(q.y, 1901, 2150), name = String(q.name || '').replace(/\s+/g, ' ').trim().slice(0, 40); if (y) o.y = y; if (q.kind === 'day') { if (!name) continue; o.name = name; } out.push(o);
    }
    return out;
  }
  D.list = () => clean(GameState.setting('dias', []));
  D.set = list => GameState.set('dias', clean(list));

  /* ---------- Which day is it ---------- */

  const asked = /[?&]day=(\d\d?)-(\d\d?)/.exec(location.search);
  D.now = function () { const n = new Date(); return asked ? { y: n.getFullYear(), m: +asked[1], d: +asked[2] } : { y: n.getFullYear(), m: n.getMonth() + 1, d: n.getDate() }; };
  const leap = y => new Date(y, 1, 29).getMonth() === 1, onto = (q, y) => q.m === 2 && q.d === 29 && !leap(y) ? 28 : q.d;     // the 29th of February comes every year
  D.today = function () { const n = D.now(); return D.list().find(q => q.m === n.m && onto(q, n.y) === n.d) || null; };
  D.years = q => q.y ? Math.max(0, D.now().y - q.y) : 0;

  const id = q => q.kind + (q.name ? ':' + q.name : ''), seen = () => { const s = GameState.setting('dias-vistos', {}); return s && typeof s === 'object' ? s : {}; };
  D.was = q => seen()[id(q)] === D.now().y;
  D.done = function (q) { const s = seen(); s[id(q)] = D.now().y; GameState.set('dias-vistos', s); };
  // Seen once, or missed not long ago
  D.again = function (q) { if (seen()[id(q)]) return true; const n = D.now(), days = (Date.UTC(n.y, n.m - 1, n.d) - Date.UTC(n.y, q.m - 1, onto(q, n.y))) / 864e5; return days > 0 && days <= 30; };

  /* ---------- The envelope ---------- */

  const sum = b => { let h = 2166136261; for (const v of b) h = Math.imul(h ^ v, 16777619); return (h ^ h >>> 16) & 0xffff; };
  // The same way in and out
  const veil = (b, s) => { let h = s || 1; return b.map(v => { h ^= h << 13; h ^= h >>> 17; h ^= h << 5; return v ^ h & 255; }); };

  D.seal = function (list, say) {
    const b = [1]; list = clean(list).filter(q => q.kind !== 'day'); b.push(list.length); for (const q of list) b.push(KINDS.indexOf(q.kind), q.m, q.d, q.y ? q.y - 1900 : 0);
    b.push(...new TextEncoder().encode(String(say || '').slice(0, 160))); const s = sum(b), all = [s >> 8, s & 255].concat(veil(b, s)); let out = '', n = 0, v = 0;
    for (const x of all) { v = v << 8 | x; n += 8; while (n >= 5) { n -= 5; out += ABC[v >> n & 31]; } v &= (1 << n) - 1; } if (n) out += ABC[v << 5 - n & 31];
    return 'DIAS-' + out.replace(/(.{4})(?=.)/g, '$1-');
  };
  D.open = function (code) {
    const t = String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); if (!t.startsWith('DIAS') || t.length < 12) return null;
    const all = []; let n = 0, v = 0; for (const c of t.slice(4)) { const k = ABC.indexOf(c); if (k < 0) return null; v = v << 5 | k; n += 5; if (n >= 8) { n -= 8; all.push(v >> n & 255); v &= (1 << n) - 1; } }
    if (all.length < 4) return null; const s = all[0] << 8 | all[1], b = veil(all.slice(2), s); if (sum(b) !== s || b[0] !== 1 || b.length < 2 + b[1] * 4) return null;
    const list = []; for (let i = 0; i < b[1]; i++) { const [k, m, d, y] = b.slice(2 + i * 4); list.push({ kind: KINDS[k], m, d, y: y ? y + 1900 : 0 }); }
    return { list: clean(list), say: new TextDecoder().decode(new Uint8Array(b.slice(2 + b[1] * 4))) };
  };
  D.redeem = function (code) {
    const q = D.open(code); if (!q || !q.list.length) return null;
    D.set(q.list.concat(D.list().filter(o => o.kind === 'day' || !q.list.some(n => n.kind === o.kind)))); return { say: q.say || 'Ahora la casa ya sabe qué días celebrar.', days: q.list.length };
  };
  return D;
})();
