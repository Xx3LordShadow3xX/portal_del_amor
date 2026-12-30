/* ========================================
   PARQUÉS / RULES
   Colombian parqués, without page and without chance: the dice come from outside. Everything it says is a list of
   things that happened, in order, for whoever shows them.

     const g = ParquesRules.create({ n: 4, pairs: false, house: { soplar, todas, premio, dos }, first: 1 })
     ParquesRules.throw(g, [a, b]) -> events        only while g.phase is 'roll'
     ParquesRules.moves(g) -> [{ j, k, d, from, to, hits: [{ j, k }] }]     while it is 'move': piece k with the die d
     ParquesRules.move(g, m) -> events              one of those
     ParquesRules.crowns(g) -> [{ j, k }]           while it is 'crown': who may go up to the sky
     ParquesRules.crown(g, k) -> events
     ParquesRules.check(anything) -> a game that can go on, or null         g is plain: it can be kept as it is

   Events: { e: 'dice', j, a, b, pair, run }  { e: 'out', j, k }  { e: 'hop', j, k, from, to, d }  { e: 'jail', j, k, by, from }
     { e: 'sky', j, k }  { e: 'crown', j }  { e: 'try', j, left }  { e: 'stuck', j }  { e: 'again', j, why }  { e: 'blow', j, k, from }  { e: 'turn', j }  { e: 'win', j, team }

   The rules that were taken (there are as many as there are families):
     - Four pieces each, all of them in the cage at first. Two dice. One goes round against the clock, and the turn passes that way too.
     - Out of the cage only with a pair: 1-1 and 6-6 open it for all, any other pair for two. It is not a choice. A die
       that nobody needed for that is still hers to move.
     - While none of hers is on the way she has three tries.
     - The dice count one by one: two pieces, or one piece with both, in the order she likes. A die that fits is played, one that does not is lost.
     - Whoever ends on somebody else's piece sends it back to its cage. Not on a seguro and not on a way out. Only the
       owner of a way out, coming out with a pair, sends away who stands on it.
     - A pair throws again. The third pair in a row is not moved: one of her pieces goes straight up to the sky, and the turn ends.
     - To arrive the count has to be exact. The first one with all of hers in the sky wins.
     - In pairs (two and two) nobody sends her partner away, whoever is done moves the partner's pieces, and both have to arrive.
   House rules, off until somebody turns them on:
     soplar   who could have sent somebody home and did not, loses that piece to the cage      todas    any pair opens the cage for all
     premio   who sends somebody home throws again                                            dos      two pieces each, for a short evening
   ======================================== */

const ParquesRules = (function () {
  const Plan = typeof ParquesPlan === 'undefined' ? require('./plan.js') : ParquesPlan, N = { HOUSE: ['soplar', 'todas', 'premio', 'dos'] }, whole = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;
  // Who plays with whom: neighbours round the board, so that he and she can be together
  N.teams = n => n === 6 ? [0, 1, 2, 2, 1, 0] : [0, 1, 1, 0];
  N.create = function (o) {
    const n = o.n === 6 ? 6 : 4, house = {}; for (const k of N.HOUSE) house[k] = !!(o.house && o.house[k]); const each = v => Array.from({ length: n }, () => v), few = house.dos ? 2 : 4;
    return { v: 1, n, pairs: !!o.pairs, house, places: each(0).map(() => Array(few).fill(-1)), turn: o.first || 0, phase: 'roll', dice: null, left: [], tries: 0, run: 0, shy: [], ate: 0, win: -1, throws: 0, stats: { throws: each(0), pairs: each(0), steps: each(0), ate: each(0).map(() => each(0)), best: null } };
  };
  N.mates = (g, a, b) => a === b || g.pairs && N.teams(g.n)[a] === N.teams(g.n)[b];
  const P = g => Plan(g.n), done = (g, j) => g.places[j].every(s => s >= P(g).steps); N.done = done;
  // Whose pieces are moved: hers, or her partner's once all of hers are up there
  N.mover = g => { const j = g.turn; if (!g.pairs || !done(g, j)) return j; const t = N.teams(g.n); return t.findIndex((v, i) => i !== j && v === t[j]); };
  const onWay = (g, j) => g.places[j].some(s => s >= 0 && s < P(g).steps);
  N.hits = function (g, j, to) { const p = P(g), i = p.square(j, to), l = []; if (i < 0 || p.safe(i)) return l; g.places.forEach((q, a) => { if (!N.mates(g, a, j)) q.forEach((s, k) => { if (p.square(a, s) === i) l.push({ j: a, k }); }); }); return l; };
  N.moves = function (g) {
    if (g.phase !== 'move') return []; const j = N.mover(g), l = [], top = P(g).steps; for (const d of new Set(g.left)) g.places[j].forEach((s, k) => { if (s >= 0 && s + d <= top) l.push({ j, k, d, from: s, to: s + d, hits: N.hits(g, j, s + d) }); }); return l;
  };
  const best = (g, what, worth) => { const b = g.stats.best; if (!b || worth > b.worth) g.stats.best = { j: g.turn, a: g.dice[0], b: g.dice[1], what, worth }; };
  function home(g, j, k, by, ev) { ev.push({ e: 'jail', j, k, by, from: g.places[j][k] }); g.places[j][k] = -1; g.stats.ate[by][j]++; g.ate++; best(g, 'jail', 30 + g.ate * 5); }
  function pass(g, ev) { let j = g.turn; j = (j + 1) % g.n; Object.assign(g, { turn: j, phase: 'roll', left: [], tries: 0, run: 0, shy: [], ate: 0 }); ev.push({ e: 'turn', j }); }
  function won(g, ev) { const j = g.turn, m = g.places.findIndex((_, i) => N.mates(g, i, j) && !done(g, i)); if (m >= 0) return false; g.phase = 'over'; g.left = []; g.win = j; ev.push({ e: 'win', j, team: g.places.map((_, i) => i).filter(i => N.mates(g, i, j)) }); return true; }
  // Who could catch somebody with what is left: it matters only where one blows
  function watch(g) { for (const m of N.moves(g)) if (m.hits.length && !g.shy.some(q => q.j === m.j && q.k === m.k)) g.shy.push({ j: m.j, k: m.k }); }
  // The throw is over, or not yet
  function settle(g, ev) {
    if (won(g, ev)) return ev; if (g.left.length && N.moves(g).length) { g.phase = 'move'; watch(g); return ev; } if (g.left.length) ev.push({ e: 'stuck', j: g.turn, lost: g.left.slice() }); g.left = [];
    if (g.house.soplar && !g.ate) { const p = P(g), q = g.shy.find(q => g.places[q.j][q.k] >= 0 && g.places[q.j][q.k] < p.steps); if (q) { ev.push({ e: 'blow', j: q.j, k: q.k, from: g.places[q.j][q.k] }); g.places[q.j][q.k] = -1; } }
    const pair = g.dice[0] === g.dice[1], more = pair ? 'pair' : g.house.premio && g.ate ? 'prize' : ''; g.shy = []; g.ate = 0; if (more) { g.phase = 'roll'; g.tries = 0; if (!pair) g.run = 0; ev.push({ e: 'again', j: g.turn, why: more }); } else pass(g, ev); return ev;
  }
  N.throw = function (g, [a, b]) {
    const ev = []; if (g.phase !== 'roll' || !whole(a, 1, 6) || !whole(b, 1, 6)) return ev; const pair = a === b, j = N.mover(g), l = g.places[j], held = l.filter(s => s < 0).length; g.dice = [a, b]; g.throws++; g.stats.throws[g.turn]++; g.run = pair ? g.run + 1 : 0; if (pair) g.stats.pairs[g.turn]++; ev.push({ e: 'dice', j: g.turn, a, b, pair, run: g.run });
    if (g.run === 3) { g.phase = 'crown'; g.left = []; ev.push({ e: 'crown', j: g.turn }); return ev; }
    g.phase = 'move'; g.left = [a, b];
    if (pair && held) { const all = a === 1 || a === 6 || g.house.todas; let n = all ? held : Math.min(2, held); g.left = Array(Math.max(0, 2 - n)).fill(a); best(g, 'out', 8 + n * 3); l.forEach((s, k) => { if (s < 0 && n) { n--; l[k] = 0; ev.push({ e: 'out', j, k }); } }); const i = P(g).exit(j); g.places.forEach((q, o) => { if (!N.mates(g, o, j)) q.forEach((s, k) => { if (P(g).square(o, s) === i) home(g, o, k, g.turn, ev); }); }); }
    else if (!onWay(g, j)) { g.left = []; if (++g.tries < 3) { g.phase = 'roll'; ev.push({ e: 'try', j: g.turn, left: 3 - g.tries }); } else pass(g, ev); return ev; }
    return settle(g, ev);
  };
  N.move = function (g, m) {
    const ev = [], q = N.moves(g).find(q => q.k === m.k && q.d === m.d); if (!q) return ev; const at = g.left.indexOf(q.d); g.left.splice(at, 1); g.places[q.j][q.k] = q.to; g.stats.steps[g.turn] += q.d; ev.push({ e: 'hop', j: q.j, k: q.k, from: q.from, to: q.to, d: q.d }); for (const h of q.hits) home(g, h.j, h.k, g.turn, ev); if (q.to === P(g).steps) { ev.push({ e: 'sky', j: q.j, k: q.k }); best(g, 'sky', 24); } return settle(g, ev);
  };
  N.crowns = function (g) { if (g.phase !== 'crown') return []; const j = N.mover(g), top = P(g).steps, l = g.places[j].map((s, k) => ({ j, k, s })).filter(q => q.s < top), out = l.filter(q => q.s >= 0); return (out.length ? out : l).map(({ j, k }) => ({ j, k })); };
  N.crown = function (g, k) { const q = N.crowns(g).find(q => q.k === k), ev = []; if (!q) return ev; const from = g.places[q.j][k]; g.places[q.j][k] = P(g).steps; ev.push({ e: 'sky', j: q.j, k, from, fly: true }); best(g, 'crown', 90); if (!won(g, ev)) pass(g, ev); return ev; };
  // How far everybody is, 0 to 1
  N.share = (g, j) => g.places[j].reduce((s, v) => s + Math.max(0, v + 1), 0) / (g.places[j].length * (P(g).steps + 1));

  /* ---------- What was kept ----------
     A page may be old, half written or invented: only a whole game goes on */

  N.check = function (o) {
    try {
      if (!o || typeof o !== 'object' || o.v !== 1 || ![4, 6].includes(o.n) || !['roll', 'move', 'crown'].includes(o.phase)) return null; const g = N.create({ n: o.n, pairs: o.pairs, house: o.house }), top = P(g).steps, few = g.house.dos ? 2 : 4, die = v => whole(v, 1, 6);
      if (!Array.isArray(o.places) || o.places.length !== g.n || !o.places.every(l => Array.isArray(l) && l.length === few && l.every(s => whole(s, -1, top)))) return null; g.places = o.places.map(l => l.slice()); if (!whole(o.turn, 0, g.n - 1)) return null; g.turn = o.turn; g.tries = whole(o.tries, 0, 2) ? o.tries : 0; g.run = whole(o.run, 0, 3) ? o.run : 0; g.throws = whole(o.throws, 0, 1e6) ? o.throws : 0;
      if (g.places.some((_, j) => done(g, j) && (!g.pairs || g.places.every((_, i) => !N.mates(g, i, j) || done(g, i))))) return null; if (Array.isArray(o.dice) && o.dice.length === 2 && o.dice.every(die)) g.dice = o.dice.slice(); g.phase = 'roll';
      if (o.phase === 'move' && g.dice && Array.isArray(o.left) && o.left.length && o.left.length < 3 && o.left.every(d => g.dice.includes(d))) { g.phase = 'move'; g.left = o.left.slice(); if (!N.moves(g).length) { g.phase = 'roll'; g.left = []; } else { g.ate = whole(o.ate, 0, 16) ? o.ate : 0; watch(g); } } if (o.phase === 'crown' && g.dice && g.dice[0] === g.dice[1]) { g.phase = 'crown'; g.run = 3; } else if (g.run > 2) g.run = 0;
      const s = o.stats, list = l => Array.isArray(l) && l.length === g.n && l.every(v => whole(v, 0, 1e6)); if (s && list(s.throws)) g.stats.throws = s.throws.slice(); if (s && list(s.pairs)) g.stats.pairs = s.pairs.slice(); if (s && list(s.steps)) g.stats.steps = s.steps.slice(); if (s && Array.isArray(s.ate) && s.ate.length === g.n && s.ate.every(list)) g.stats.ate = s.ate.map(l => l.slice());
      const b = s && s.best; if (b && whole(b.j, 0, g.n - 1) && die(b.a) && die(b.b) && ['jail', 'out', 'sky', 'crown'].includes(b.what) && whole(b.worth, 0, 999)) g.stats.best = { j: b.j, a: b.a, b: b.b, what: b.what, worth: b.worth }; return g;
    } catch (e) { return null; }
  };
  return N;
})();
if (typeof module !== 'undefined') module.exports = ParquesRules;
