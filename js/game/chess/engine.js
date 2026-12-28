/* ========================================
   CHESS / ENGINE
   Whoever sits on the other side. It looks ahead, judges what it sees, and then
   plays like somebody: easy overlooks things the way people do, medium takes what is
   left hanging, hard thinks as far as its time allows. Everybody has a manner (RIVALS).

     const E = makeChessEngine(ChessRules);
     E.play(P, { level, rival, mercy, rand })   -> { m, score }     a move for the game
     E.best(P, { ms, depth, all })              -> { m, score, line, depth, list }   the truth, for the coach
                                                  not: ['e2e4']   as if these moves did not exist
     score: in hundredths of a pawn, for whoever moves. A mate is 30000 minus the half moves to it

   level   'easy' | 'medium' | 'hard'
   mercy   0..3: after some lost games easy gets a little easier, and nobody says so
   The numbers can be tried without a browser: private/tools/round9 (games against itself).
   Like the rules it needs nothing from outside: js/game/chess/mind.js runs both in a worker.
   ======================================== */

const makeChessEngine = function (R) {
  const { make, unmake, pass, unpass, safe, check, pseudo, attacked } = R, MATE = 30000, FAR = 29000;
  const WORTH = [0, 100, 320, 332, 500, 940, 0];

  /* ---------- What a position is worth ----------
     Where each piece likes to stand, seen from white, the eighth row first: in the middle of the game, and at the end */
  const rows = t => { const a = new Int16Array(128); t.trim().split(/\s+/).forEach((v, i) => { a[(7 - (i >> 3)) * 16 + (i & 7)] = +v; }); return a; };
  const MID = [null, rows(`0 0 0 0 0 0 0 0  60 62 60 64 64 58 56 54  14 18 28 38 38 26 16 12  6 8 14 28 28 10 6 4  0 2 12 26 26 4 0 -2  4 0 4 8 8 -4 2 4  4 8 6 -18 -18 14 12 4  0 0 0 0 0 0 0 0`),
    rows(`-60 -36 -24 -18 -18 -24 -36 -60  -34 -14 6 10 10 6 -14 -34  -22 8 22 28 28 22 8 -22  -14 8 26 32 32 26 8 -14  -16 4 22 28 28 22 4 -16  -22 6 16 20 20 18 6 -22  -34 -16 2 8 8 2 -16 -34  -58 -26 -26 -20 -20 -26 -26 -58`),
    rows(`-18 -10 -14 -10 -10 -14 -10 -18  -10 6 4 2 2 4 6 -10  -4 10 14 14 14 14 10 -4  -2 10 16 24 24 16 10 -2  0 12 14 24 24 14 12 0  4 14 16 14 14 16 14 4  4 20 10 6 6 10 20 4  -14 -6 -12 -8 -8 -12 -6 -14`),
    rows(`8 10 12 14 14 12 10 8  16 20 22 24 24 22 20 16  -2 4 6 8 8 6 4 -2  -6 0 2 6 6 2 0 -6  -8 -2 0 4 4 0 -2 -8  -10 -2 0 4 4 0 -2 -10  -12 -4 2 6 6 2 -4 -12  -4 0 8 14 14 10 0 -4`),
    rows(`-14 -4 2 6 6 2 -4 -14  -8 -10 2 4 4 6 -4 -4  -4 2 8 10 10 10 6 2  -4 2 8 12 12 8 4 0  -4 2 6 10 10 6 4 -2  -6 6 6 4 4 6 4 -4  -10 0 8 6 6 4 -2 -10  -10 -8 -4 6 -2 -8 -10 -16`),
    rows(`-60 -60 -60 -60 -60 -60 -60 -60  -60 -60 -60 -60 -60 -60 -60 -60  -55 -55 -60 -65 -65 -60 -55 -55  -50 -50 -55 -65 -65 -55 -50 -50  -40 -42 -46 -56 -56 -46 -42 -40  -18 -20 -28 -40 -40 -28 -20 -18  12 10 -8 -24 -24 -10 12 14  18 34 20 -8 2 -4 36 24`)];
  const END = MID.slice(); END[1] = rows(`0 0 0 0 0 0 0 0  120 116 110 104 104 110 116 120  70 66 60 54 54 60 66 70  36 32 26 22 22 26 32 36  18 16 12 10 10 12 16 18  8 8 6 6 6 6 8 8  6 8 8 8 8 8 8 6  0 0 0 0 0 0 0 0`);
  END[6] = rows(`-54 -34 -20 -14 -14 -20 -34 -54  -26 -4 10 16 16 10 -4 -26  -14 12 26 32 32 26 12 -14  -12 14 30 38 38 30 14 -12  -16 8 26 36 36 26 8 -16  -20 2 14 22 22 14 2 -20  -30 -10 2 6 6 2 -10 -30  -56 -38 -24 -18 -18 -24 -38 -56`);
  const up = new Uint8Array(128); for (let s = 0; s < 128; s++) up[s] = s ^ 112; const PHASE = [0, 0, 1, 1, 2, 4, 0], low = new Int8Array(16), high = new Int8Array(16), many = new Int8Array(16);

  function judge(P) {
    const b = P.b; let mid = 0, end = 0, phase = 0, bishops = 0; low.fill(9); high.fill(-1); many.fill(0);
    for (let s = 0; s < 120; s++) { if (s & 0x88) { s += 7; continue; } if ((b[s] & 7) === 1) { const i = (b[s] >> 3) * 8 + (s & 7), r = s >> 4; many[i]++; if (r < low[i]) low[i] = r; if (r > high[i]) high[i] = r; } }
    for (let s = 0; s < 120; s++) {
      if (s & 0x88) { s += 7; continue; } const p = b[s]; if (!p) continue; const k = p & 7, me = p >> 3, w = me ? -1 : 1, q = me ? up[s] : s, f = s & 7; let a = WORTH[k] + MID[k][q], e = WORTH[k] + END[k][q]; phase += PHASE[k];
      if (k === 1) {
        const r = s >> 4, mine = me * 8, his = 8 - mine; if (many[mine + f] > 1) { a -= 7; e -= 12; } if (!(f && many[mine + f - 1]) && !(f < 7 && many[mine + f + 1])) { a -= 9; e -= 11; }
        let free = true; for (let g = Math.max(0, f - 1); g <= Math.min(7, f + 1); g++) if (many[his + g] && (me ? low[his + g] < r : high[his + g] > r)) free = false; if (free) { const go = q >> 4; a += go * go * 1.4; e += go * go * 3.6; }
      } else if (k === 3 || k === 4 || k === 5) {
        let n = 0; for (let i = 0; i < 8; i++) { if (k !== 5 && (i < 4) !== (k === 3)) continue; const v = i < 4 ? [-17, -15, 15, 17][i] : [-16, -1, 1, 16][i - 4]; let t = s + v; while (!(t & 0x88)) { n++; if (b[t]) break; t += v; } } a += k === 5 ? n - 10 : (n - 6) * 4; e += k === 5 ? (n - 10) * 2 : (n - 6) * 4;
        if (k === 3) bishops += me ? 16 : 1; if (k === 4) { if (!many[me * 8 + f]) a += many[8 - me * 8 + f] ? 9 : 18; if (q >> 4 === 6) { a += 12; e += 20; } }
      } else if (k === 2) { let n = 0; for (const v of [-33, -31, -18, -14, 14, 18, 31, 33]) { const t = s + v; if (!(t & 0x88) && !(b[t] && b[t] >> 3 === me)) n++; } a += (n - 4) * 4; e += (n - 4) * 4;
      } else if (k === 6) { let n = 0; const d = me ? -16 : 16; for (let x = -1; x < 2; x++) { const t = s + d + x; if (!(t & 0x88) && b[t] === (1 | me << 3)) n += 11; else if (!(t & 0x88) && !((t + d) & 0x88) && b[t + d] === (1 | me << 3)) n += 5; else if (!(t & 0x88) && !many[me * 8 + (t & 7)]) n -= 12; } a += n; }
      mid += w * a; end += w * e;
    }
    if ((bishops & 15) > 1) { mid += 22; end += 38; } if (bishops >> 4 > 1) { mid -= 22; end -= 38; }
    phase = Math.min(24, phase); let v = (mid * phase + end * (24 - phase)) / 24;
    // Won, but how: drive the lonely king to the edge and bring one's own
    if (phase < 9 && Math.abs(end) > 380) { const w = end > 0 ? 0 : 1, K = P.king[w], L = P.king[1 - w], far = Math.max(Math.abs((L & 7) - 3.5), Math.abs((L >> 4) - 3.5)), gap = Math.max(Math.abs((K & 7) - (L & 7)), Math.abs((K >> 4) - (L >> 4))); v += (w ? -1 : 1) * (far * 14 + (7 - gap) * 7); }
    return (P.side ? -v : v) + 9;
  }

  /* ---------- Looking ahead ---------- */

  const SIZE = 1 << 18, tH = new Int32Array(SIZE), tG = new Int32Array(SIZE), tM = new Int32Array(SIZE), tV = new Int16Array(SIZE), tD = new Int8Array(SIZE), tF = new Uint8Array(SIZE);
  const story = new Int32Array(16 * 128), killer = new Int32Array(256), lists = Array.from({ length: 64 }, () => []), marks = Array.from({ length: 64 }, () => []);
  let nodes = 0, stop = 0, over = false; const now = () => typeof performance === 'undefined' ? Date.now() : performance.now();
  const forget = () => { tH.fill(0); tG.fill(0); tD.fill(-1); tM.fill(0); story.fill(0); killer.fill(0); };

  function order(P, L, V, hash, ply) {
    const b = P.b; for (let i = 0; i < L.length; i++) { const m = L[i]; V[i] = m === hash ? 1e9 : m & R.TAKE ? 1e7 + WORTH[b[m >> 7 & 127] & 7 || 1] * 16 - (b[m & 127] & 7) : m >> 14 & 7 ? 9e6 : m === killer[ply * 2] ? 8e6 : m === killer[ply * 2 + 1] ? 7e6 : story[b[m & 127] << 7 | m >> 7 & 127]; }
  }
  function next(L, V, i) { let k = i; for (let j = i + 1; j < L.length; j++) if (V[j] > V[k]) k = j; if (k !== i) { const m = L[i], v = V[i]; L[i] = L[k]; V[i] = V[k]; L[k] = m; V[k] = v; } return L[i]; }

  // Until nothing is being taken any more
  function calm(P, a, z, ply) {
    if (!(++nodes & 2047) && now() > stop) over = true; if (over) return 0; const in_ = check(P); let best = -MATE + ply;
    if (!in_) { best = judge(P); if (best >= z) return best; if (best > a) a = best; } if (ply > 40) return best === -MATE + ply ? judge(P) : best;
    const L = lists[ply], V = marks[ply]; pseudo(P, !in_, L); order(P, L, V, 0, ply);
    for (let i = 0; i < L.length; i++) { const m = next(L, V, i); if (!in_ && !(m >> 14 & 7) && best + WORTH[P.b[m >> 7 & 127] & 7 || 1] + 180 < a) continue; make(P, m); if (!safe(P)) { unmake(P); continue; } const v = -calm(P, -z, -a, ply + 1); unmake(P); if (over) return 0; if (v > best) { best = v; if (v > a) a = v; if (v >= z) break; } }
    return best;
  }
  function look(P, d, a, z, ply, quiet) {
    if (over) return 0; if (ply && (P.half >= 100 || P.half > 3 && R.times(P) > 1 || P.half > 6 && R.bare(P))) return 0;
    const in_ = check(P); if (in_) d++; if (d <= 0 || ply > 38) return calm(P, a, z, ply); if (!(++nodes & 2047) && now() > stop) { over = true; return 0; }
    const i0 = P.h & SIZE - 1, known = tH[i0] === P.h && tG[i0] === P.g; let hash = 0;
    if (known) { hash = tM[i0]; if (ply && tD[i0] >= d) { let v = tV[i0]; if (v > FAR) v -= ply; else if (v < -FAR) v += ply; if (tF[i0] === 0 || tF[i0] === 1 && v >= z || tF[i0] === 2 && v <= a) return v; } }
    const wide = z - a > 1;
    if (!wide && !in_ && !quiet && d > 2 && judge(P) >= z) { let big = false; for (let s = 0; s < 120 && !big; s++) { if (s & 0x88) { s += 7; continue; } const p = P.b[s]; big = p && (p & 8) === P.side && (p & 7) > 1 && (p & 7) < 6; } if (big) { pass(P); const v = -look(P, d - 3, -z, 1 - z, ply + 1, true); unpass(P); if (over) return 0; if (v >= z) return v > FAR ? z : v; } }
    const L = lists[ply], V = marks[ply], a0 = a; pseudo(P, false, L); order(P, L, V, hash, ply); let best = -MATE + ply, mine = 0, n = 0;
    for (let i = 0; i < L.length; i++) {
      const m = next(L, V, i), tame = !(m & R.TAKE) && !(m >> 14 & 7), p = P.b[m & 127]; make(P, m); if (!safe(P)) { unmake(P); continue; } n++; let v;
      if (n === 1) v = -look(P, d - 1, -z, -a, ply + 1); else { const less = tame && !in_ && d > 2 && n > 4 ? n > 12 ? 2 : 1 : 0; v = -look(P, d - 1 - less, -a - 1, -a, ply + 1); if (v > a && (less || wide)) v = -look(P, d - 1, -z, -a, ply + 1); }
      unmake(P); if (over) return 0;
      if (v > best) { best = v; mine = m; if (v > a) a = v; if (v >= z) { if (tame) { story[p << 7 | m >> 7 & 127] += d * d; if (killer[ply * 2] !== m) { killer[ply * 2 + 1] = killer[ply * 2]; killer[ply * 2] = m; } } break; } }
    }
    if (!n) return in_ ? -MATE + ply : 0;
    let v = best; if (v > FAR) v += ply; else if (v < -FAR) v -= ply; tH[i0] = P.h; tG[i0] = P.g; tM[i0] = mine; tV[i0] = v; tD[i0] = d; tF[i0] = best >= z ? 1 : best <= a0 ? 2 : 0; return best;
  }

  /* The truth, as far as time allows. all: a number for every move, not only for the best */
  function best(P, o) {
    o = o || {}; over = false; nodes = 0; stop = now() + (o.ms || 600); for (let i = 0; i < story.length; i++) story[i] >>= 3; const L = R.legal(P).filter(m => !o.not || !o.not.includes(R.uci(m))).map(m => ({ m, v: 0 })); if (!L.length) return { m: 0, score: o.not ? -MATE : check(P) ? -MATE : 0, line: [], depth: 0, list: [] };
    let done = null, deep = 0;
    for (let d = 1; d <= (o.depth || 30); d++) {
      let a = -MATE; const res = []; for (const q of L) { make(P, q.m); let v; if (o.all || !res.length) v = -look(P, d - 1, -MATE, o.all ? MATE : -a, 1); else { v = -look(P, d - 1, -a - 1, -a, 1); if (v > a) v = -look(P, d - 1, -MATE, -a, 1); } unmake(P); if (over) break; res.push({ m: q.m, v }); if (v > a) a = v; }
      if (over && !(res.length && done && !o.all && res[0].m === done.m && res.some(q => q.v > res[0].v))) break;
      res.sort((x, y) => y.v - x.v); if (over) { done = { m: res[0].m, score: res[0].v }; break; } for (let i = 0; i < res.length; i++) L[i] = res[i]; done = { m: res[0].m, score: res[0].v }; deep = d; if (Math.abs(done.score) > FAR && MATE - Math.abs(done.score) <= d) break; if (L.length === 1 && d > 3 && !o.all) break;
    }
    if (!done) done = { m: L[0].m, score: judge(P) }; return { m: done.m, score: done.score, line: line(P, done.m), depth: deep, list: L.slice(), nodes };
  }
  // What it expects from there
  function line(P, m) { const out = [m]; make(P, m); let n = 1; while (n < 10) { const i = P.h & SIZE - 1; if (tH[i] !== P.h || tG[i] !== P.g || !tM[i] || !R.legal(P).includes(tM[i]) || R.times(P) > 1) break; out.push(tM[i]); make(P, tM[i]); n++; } while (n--) unmake(P); return out; }

  /* ---------- Somebody ----------
     like(P, m, before): a small preference in hundredths of a pawn. It never decides against
     a clearly better move: how much it may cost depends on the level */
  const ahead = (P, m) => ((m >> 11 & 7) - (m >> 4 & 7)) * (P.side ? -1 : 1), home = (P, s) => Math.max(Math.abs((s & 7) - (P.king[P.side >> 3] & 7)), Math.abs((s >> 4) - (P.king[P.side >> 3] >> 4)));
  const RIVALS = {
    him: { like: () => 0 },
    // Takes whatever can be taken
    cat: { like: (P, m) => m & R.TAKE ? 90 + WORTH[P.b[m >> 7 & 127] & 7 || 1] / 12 : 0 },
    // Sees further than the others and wastes nothing
    dog: { like: (P, m) => (m & R.CASTLE ? 40 : 0), wise: 1 },
    // Forward! Checks and charges, and the pawns before the king too
    pup: { like(P, m) { let v = ahead(P, m) * 22; make(P, m); if (check(P)) v += 60; unmake(P); return v; } },
    // Close to her king, behind her pawns, and rather no exchange
    saga: { like(P, m) { const k = P.b[m & 127] & 7; return (m & R.CASTLE ? 70 : 0) - (m & R.TAKE ? 28 : 0) + (k !== 1 ? (home(P, m & 127) - home(P, m >> 7 & 127)) * 11 : home(P, m & 127) < 3 ? -26 : 8); } },
    // Quiet, and something is left lying there on purpose
    luna: { like(P, m) { if (m & R.TAKE) return -18; make(P, m); let bait = 0; for (let s = 0; s < 120 && !bait; s++) { if (s & 0x88) { s += 7; continue; } const p = P.b[s]; if (p && (p & 8) !== P.side && (p & 7) > 1 && (p & 7) < 6 && attacked(P, s, P.side)) bait = 46; } const c = check(P); unmake(P); return bait + (c ? -14 : 12); } }
  };
  const LEVELS = {
    easy: { depth: 2, shake: 92, miss: 0.46, give: 260, mate: 0.4 },
    medium: { depth: 3, shake: 24, miss: 0.07, give: 70, mate: 0.92 },
    hard: { ms: 1300, shake: 5, miss: 0, give: 22, mate: 1 }
  };

  function play(P, o) {
    o = o || {}; const lv = Object.assign({}, LEVELS[o.level] || LEVELS.easy), who = RIVALS[o.rival] || RIVALS.him, rnd = o.rand || Math.random, L = R.legal(P), wob = () => (rnd() + rnd() + rnd() - 1.5) * 1.35; if (!L.length) return null; if (L.length === 1) return { m: L[0], score: 0 };
    if (o.level === 'easy') { lv.miss += 0.12 * (o.mercy || 0); lv.shake += 40 * (o.mercy || 0); lv.give += 70 * (o.mercy || 0); lv.mate -= 0.12 * (o.mercy || 0); } if (who.wise) { lv.shake *= 0.6; lv.miss *= 0.65; if (lv.ms) lv.ms = 1900; }
    let list; if (lv.ms) { const q = best(P, { ms: o.ms || lv.ms }), near = best(P, { ms: 260, all: true, depth: Math.max(2, Math.min(5, q.depth - 1)) }).list; const top = near.length ? near[0].v : 0; list = near.map(x => ({ m: x.m, v: x.m === q.m ? Math.max(top, x.v) + 6 : x.v })); if (Math.abs(q.score) > 700 || !near.length) return { m: q.m, score: q.score };
    } else list = best(P, { ms: 1500, depth: lv.depth, all: true }).list;
    // Everybody overlooks something now and then: then the answer to it is not seen. What is simply bad anyway is not played for that
    const open = L.length > 0 && P.full < 6 ? 1.5 : 1, blind = m => { make(P, m); const v = -judge(P); unmake(P); return v; }; let topMate = false;
    for (const q of list) { q.t = q.v; if (q.v > FAR) { if (rnd() < lv.mate) topMate = true; else q.v = 300; } else if (rnd() < lv.miss) q.v = Math.max(q.v, Math.min(blind(q.m), q.v + (o.level === 'easy' ? 620 : 260))); }
    if (topMate) { list.sort((a, b) => b.t - a.t); return { m: list[0].m, score: list[0].t }; }
    const top = Math.max(...list.map(q => q.v)); let win = null, most = -1e9;
    for (const q of list) { if (q.v < top - lv.give * 1.6) continue; const taste = Math.max(-lv.give, Math.min(lv.give, who.like(P, q.m) * (lv.give > 100 ? 1.3 : lv.give > 40 ? 0.8 : 0.28))), v = q.v + taste + wob() * lv.shake * open; if (v > most) { most = v; win = q; } }
    return { m: win.m, score: win.t };
  }

  return { play, best, judge, forget, MATE, FAR, WORTH, RIVALS: Object.keys(RIVALS) };
};
if (typeof module !== 'undefined') module.exports = { makeChessEngine };
