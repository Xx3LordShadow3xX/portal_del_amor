/* ========================================
   CHESS / COACH
   When they play together he talks about the game while it happens: what his move does, what
   is in danger, how one gets out of check, what comes next at the beginning. Never what she
   should have done, and never the solution (that is "Pista").

     ChessCoach.first(data)          has she never played a game?
     ChessCoach.hello(say, then)     the few words before the very first one
     ChessCoach.reset(n)             a game begins, or goes on after n half moves
     ChessCoach.hers(P, m, took, n)  a sentence about the move she just made, or ''
     ChessCoach.his(P, m, n)         { text, arrows, glow, mood } after his, or null
   P is the position after the move, as in rules.js. Hers and his are told apart by whose turn
   it is. His sentences: js/data/chess-words.js, coach.
   ======================================== */

const ChessCoach = (function () {
  const R = ChessRules, W = CHESS_WORDS, T = W.coach, N = {}, WORTH = [0, 1, 3, 3, 5, 9, 99], one = l => l[Math.random() * l.length | 0]; let said = {}, last = -9;
  const fill = (t, a, b) => { t = t.replace(/\{mine\}/g, W.his[a]).replace(/\{yours\}/g, W.hers[b || a]); return t.charAt(0).toUpperCase() + t.slice(1); };
  // Some things are worth saying only once in a game, some as often as they happen
  const once = (k, n) => { said[k] = (said[k] || 0) + 1; return said[k] <= (n || 1); };
  const each = fn => { for (let s = 0; s < 120; s++) if (!(s & 0x88)) fn(s); }, men = (P, side) => { const l = []; each(s => { const p = P.b[s]; if (p && (p & 8) === side) l.push(s); }); return l; };
  // Who looks at this square: the pieces that could take there. A pinned one does not count when it cannot move
  function eyes(P, sq, by) {
    const l = [], was = P.side; P.side = by; const had = P.b[sq]; if (!had || (had & 8) === by) P.b[sq] = 1 | by ^ 8; for (const m of R.legal(P)) if (R.to(m) === sq && !l.includes(R.from(m))) l.push(R.from(m)); P.b[sq] = had; P.side = was; return l;
  }
  // What can be taken there with a gain: it is worth more than who comes, or nobody looks after it
  function danger(P, side) {
    const l = []; for (const s of men(P, side)) { const k = P.b[s] & 7; if (k === 6) continue; const who = eyes(P, s, side ^ 8); if (!who.length) continue; const small = who.reduce((a, b) => WORTH[P.b[b] & 7] < WORTH[P.b[a] & 7] ? b : a), safe = R.attacked(P, s, side); if (!safe || WORTH[P.b[small] & 7] < WORTH[k]) l.push({ sq: s, k, by: small, bare: !safe, v: safe ? WORTH[k] - WORTH[P.b[small] & 7] : WORTH[k] }); } return l.sort((a, b) => b.v - a.v);
  }

  N.first = d => !d.games.length && !(d.game && d.game.moves.length);
  N.hello = (say, then) => { let i = 0; const next = () => { if (i >= T.hello.length) { say(T.go); then(); return; } const t = T.hello[i++]; say(t, [[i < T.hello.length ? 'Sigue' : 'A jugar', next, true]]); }; next(); };
  N.reset = n => { said = {}; last = n - 9; };

  N.hers = function (P, m, took, n) {
    const k = P.b[R.to(m)] & 7, side = P.side ^ 8; if (R.check(P)) return once('check', 2) ? T.check[Math.min(said.check, T.check.length) - 1] : ''; if (m & R.CASTLE) return T.castle; if (R.promo(m)) return T.promo;
    if (took && once('took' + took, 1)) return fill(T.took[took], took); if (n > 22 || took) return ''; const from = R.from(m), home = side ? 7 : 0;
    if (k === 1 && [3, 4].includes(R.to(m) & 7) && once('centre')) return T.centre; if ((k === 2 || k === 3) && from >> 4 === home && once('out', 2)) return said.out === 1 ? T.out : fill(T.outToo, k); if (k === 5 && n < 9 && once('queen')) return T.queen; return '';
  };

  N.his = function (P, m, n) {
    const me = P.side, to = R.to(m), k = P.b[to] & 7, king = P.king[me >> 3]; const tell = (text, o) => { last = n; return Object.assign({ text }, o); };
    if (R.check(P)) {
      const by = men(P, me ^ 8).filter(s => { const had = P.b[s]; P.b[s] = 0; const still = R.attacked(P, king, me ^ 8); P.b[s] = had; return !still; })[0], l = R.legal(P), ways = [], from = by === undefined ? to : by; if (l.some(q => R.from(q) === king && !(q & R.TAKE && R.to(q) === from))) ways.push(T.ways[0]); if (l.some(q => R.from(q) !== king && R.to(q) !== from && !(q & R.PASS))) ways.push(T.ways[1]); if (l.some(q => R.to(q) === from)) ways.push(T.ways[2]);
      const text = fill(once('checked', 2) ? T.checked : T.checkedAgain, P.b[from] & 7) + ' ' + (ways.length > 1 ? T.can.replace('{ways}', ways.slice(0, -1).join(', ') + ' o ' + ways[ways.length - 1]) : T.only.replace('{way}', ways[0] || T.ways[0])); return tell(text, { arrows: [[from, king]] });
    }
    const bad = danger(P, me).filter(d => d.v >= 2)[0], free = danger(P, me ^ 8).filter(d => d.v >= 3)[0];
    if (bad && (said.sq !== bad.sq || once('stay' + bad.sq, 1))) { said.sq = bad.sq; const mine = P.b[bad.by] & 7; return tell(fill(one(bad.bare ? T.bare : T.worth), mine, bad.k), { arrows: [[bad.by, bad.sq]] }); } if (!bad) said.sq = -1;
    if (free && said.free !== free.sq && once('gift', 5)) { said.free = free.sq; return tell(one(T.gift)); }
    if (n < 26) {
      const row = me ? 0x70 : 0, asleep = [1, 2, 5, 6].filter(f => { const p = P.b[row + f]; return p === ((f === 1 || f === 6 ? 2 : 3) | me); }).length, castle = R.legal(P).some(q => q & R.CASTLE), centre = [3, 4].every(f => P.b[(me ? 0x60 : 0x10) + f] === (1 | me));
      if (centre && n > 1 && once('tipCentre')) return tell(T.tipCentre, { glow: [3, 4].map(f => (me ? 0x60 : 0x10) + f) }); if (castle && once('tipCastle')) return tell(T.tipCastle, { glow: [king] }); if (asleep > 1 && n > 5 && once('tipOut', 2)) return tell(said.tipOut === 1 ? T.tipOut : T.tipOut2, { glow: [1, 2, 5, 6].map(f => row + f).filter(s => P.b[s] && ((P.b[s] & 7) === 2 || (P.b[s] & 7) === 3)) });
    }
    const left = men(P, me ^ 8).length; if (left < 4 && once('end')) return tell(T.end, { glow: [P.king[me ? 0 : 1]] });
    // Why he went there, every few moves
    if (n - last >= 4) { if (m & R.CASTLE) return tell(T.why.castle); if (n < 20 && T.why[k] && once('why' + k)) return tell(T.why[k]); if (once('look', 3)) return tell(T.look[said.look - 1]); } return null;
  };
  return N;
})();
