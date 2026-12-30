/* ========================================
   PARQUÉS / BOTS
   How everybody but her decides. Each one looks at every way to play what is on the dice, and likes different things.
   None of them knows the next throw, and the dice are the same for all.

     ParquesBots.plan(g, who, o) -> { m, spared, list }   what to move now: one of ParquesRules.moves(g)
         who: a name of STYLES. o: { her: j, grudge: j | -1, random }      spared: he could have caught her and looked away
         list: the pieces it would play one after the other
     ParquesBots.crown(g, who) -> k                       who goes up to the sky after three pairs
     ParquesBots.advice(g) -> { m, why, with }            what he would do in her place, and the reason: a word of WHY
     ParquesBots.STYLES[who]  { way, ... }                way: hunts, waits, runs, joins, grudge, even, nests, peace, dreams, his

   A style: run  going forward     eat   sending somebody home      fear  leaving a piece where it can be caught
            safe standing on a seguro    lead  > 0 one piece ahead, < 0 all together    chase  coming close behind somebody
            join  company on a square    home  the coloured way      wild  how much it is just a whim
   ======================================== */

const ParquesBots = (function () {
  const Plan = typeof ParquesPlan === 'undefined' ? require('./plan.js') : ParquesPlan, R = typeof ParquesRules === 'undefined' ? require('./rules.js') : ParquesRules, N = {};
  const S = N.STYLES = {
    he:         { way: 'his',    run: 1,    eat: 1,   fear: 1,    safe: 7,  lead: 0,    chase: 2,  join: 0, home: 6,  wild: 2, spares: 0.45 },
    dog:        { way: 'hunts',  run: 0.8,  eat: 2.3, fear: 0.55, safe: 3,  lead: 0,    chase: 9,  join: 0, home: 3,  wild: 2 },
    luna:       { way: 'waits',  run: 0.7,  eat: 0.6, fear: 1.7,  safe: 26, lead: 0,    chase: 0,  join: 0, home: 12, wild: 1 },
    pup:        { way: 'runs',   run: 1,    eat: 0.7, fear: 0.45, safe: 2,  lead: 0.5,  chase: 0,  join: 0, home: 5,  wild: 4 },
    saga:       { way: 'joins',  run: 1,    eat: 0.5, fear: 1,    safe: 8,  lead: -0.1, chase: 0,  join: 9, home: 6,  wild: 2 },
    cat:        { way: 'grudge', run: 1,    eat: 1,   fear: 0.9,  safe: 6,  lead: 0,    chase: 3,  join: 0, home: 5,  wild: 2, grudge: 60 },
    rana:       { way: 'even',   run: 1,    eat: 0.9, fear: 0.8,  safe: 5,  lead: -0.42, chase: 1, join: 0, home: 2,  wild: 2 },
    pajarita:   { way: 'nests',  run: 1,    eat: 0.7, fear: 1.2,  safe: 6,  lead: 0.22, chase: 0,  join: 0, home: 24, wild: 2 },
    chiguiro:   { way: 'peace',  run: 1,    eat: -0.3, fear: 1.1, safe: 9,  lead: 0,    chase: 0,  join: 4, home: 6,  wild: 2 },
    muneco:     { way: 'dreams', run: 1,    eat: 1,   fear: 0.6,  safe: 4,  lead: 0,    chase: 1,  join: 0, home: 4,  wild: 13 }
  };
  // How likely one throw reaches somebody d squares ahead: with one die, or with both together
  const REACH = [0]; for (let d = 1; d <= 12; d++) { let n = 0; for (let a = 1; a < 7; a++) for (let b = 1; b < 7; b++) if (a === d || b === d || a + b === d) n++; REACH.push(n / 36); }
  function risk(g, P, j, s) { const i = P.square(j, s); if (i < 0 || P.safe(i)) return 0; let free = 1; g.places.forEach((l, a) => { if (R.mates(g, a, j)) return; for (const v of l) { if (v < 0) continue; const q = P.square(a, v); if (q < 0) continue; const d = (i - q + P.loop) % P.loop; if (d > 0 && d <= 12 && v + d <= P.turn) free *= 1 - REACH[d]; } }); return 1 - free; }
  N.risk = (g, j, k) => risk(g, Plan(g.n), j, g.places[j][k]);
  function worth(g, j, st) {
    const P = Plan(g.n), l = g.places[j], top = P.steps; let v = 0, far = 0; for (const s of l) far = Math.max(far, s); for (const s of l) {
      if (s < 0) continue; v += s * st.run + 10; if (s >= top) { v += 14 + st.home; continue; } if (s > P.turn) { v += st.home + 5; continue; } const i = P.square(j, s); if (P.safe(i)) v += st.safe; else v -= risk(g, P, j, s) * (s + 12) * st.fear * 1.15;
      if (st.lead) v += st.lead * (st.lead > 0 ? s * s / top : -(far - s) * 0.5); if (st.chase || st.join) g.places.forEach((q, a) => { if (a === j) return; for (const z of q) { const e = P.square(a, z); if (e < 0) continue; const d = (e - i + P.loop) % P.loop; if (st.join && d === 0) v += st.join; if (st.chase && !R.mates(g, a, j) && d > 0 && d <= 12 && !P.safe(e) && s + d <= P.turn) v += st.chase * REACH[d] * (0.6 + z / top); } }); } return v;
  }
  // Every way to use what is left: one after the other, and what is caught on the way
  function ways(g) { const out = [], go = (l, path) => { const ms = R.moves(g); if (!ms.length || g.phase !== 'move') { out.push(path); return; } for (const m of ms) { const keep = g.left, was = m.hits.map(h => g.places[h.j][h.k]); g.left = keep.slice(); g.left.splice(keep.indexOf(m.d), 1); g.places[m.j][m.k] = m.to; m.hits.forEach(h => { g.places[h.j][h.k] = -1; }); go(l, path.concat(Object.assign({ was }, m))); m.hits.forEach((h, i) => { g.places[h.j][h.k] = was[i]; }); g.places[m.j][m.k] = m.from; g.left = keep; } }; go(g.left, []); return out; }
  function rate(g, path, st, o) {
    const j = path[0].j, back = []; let v = 0; for (const m of path) { back.push([m.j, m.k, g.places[m.j][m.k]]); g.places[m.j][m.k] = m.to; m.hits.forEach((h, i) => { back.push([h.j, h.k, g.places[h.j][h.k]]); g.places[h.j][h.k] = -1; v += (22 + m.was[i] * 0.75) * st.eat + (st.grudge && h.j === o.grudge ? st.grudge : 0); }); } v += worth(g, j, st); for (const [a, k, s] of back.reverse()) g.places[a][k] = s; return v;
  }
  N.plan = function (g, who, o) {
    o = Object.assign({ her: -1, grudge: -1, random: Math.random }, o); const st = S[who] || S.he, l = ways(g).filter(p => p.length); if (!l.length) return { m: null, spared: false, list: [] }; for (const p of l) p.v = rate(g, p, st, o) + (o.random() - 0.5) * 2 * st.wild; l.sort((a, b) => b.v - a.v); let p = l[0], spared = false; const hers = q => q.some(m => m.hits.some(h => h.j === o.her));
    if (st.spares && hers(p) && !g.house.soplar && o.random() < st.spares) { const q = l.find(q => !hers(q)); if (q) { p = q; spared = true; } } return { m: p[0], spared, list: p };
  };
  N.crown = (g, who) => { const l = R.crowns(g), st = S[who] || S.he, P = Plan(g.n), at = q => g.places[q.j][q.k]; if (!l.length) return -1; return l.slice().sort((a, b) => st.lead > 0 ? at(b) - at(a) : at(a) - at(b) + (risk(g, P, a.j, at(a)) - risk(g, P, b.j, at(b))) * -14)[0].k; };
  // One reason, the strongest, is enough
  const COACH = { run: 1, eat: 1.15, fear: 1.15, safe: 9, lead: 0, chase: 1.5, join: 0, home: 8, wild: 0 };
  N.advice = function (g) {
    if (g.phase === 'crown') return { m: null, k: N.crown(g, 'he'), why: 'crown' }; const l = ways(g).filter(p => p.length); if (!l.length) return null; for (const p of l) p.v = rate(g, p, COACH, {}); l.sort((a, b) => b.v - a.v); const p = l[0], P = Plan(g.n), order = p.slice().sort((a, b) => b.hits.length - a.hits.length), m = p[0], both = p.length > 1 && p[1].k === p[0].k, end = both ? p[1].to : m.to, i = P.square(m.j, end);
    const caught = p.find(q => q.hits.length), why = caught ? 'jail' : end === P.steps ? 'sky' : m.from <= P.turn && end > P.turn ? 'home' : i >= 0 && P.safe(i) ? 'safe' : risk(g, P, m.j, m.from) > 0.15 && risk(g, P, m.j, end) < risk(g, P, m.j, m.from) ? 'flee' : R.moves(g).every(q => q.k === m.k) ? 'only' : 'run'; return { m, why, both, with: caught ? caught.hits[0] : null, order };
  };
  return N;
})();
if (typeof module !== 'undefined') module.exports = ParquesBots;
