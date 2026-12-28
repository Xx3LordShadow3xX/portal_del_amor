/* ========================================
   CHESS / RULES
   Everything the rules of chess say, and nothing else: no page, no drawing.
   It also runs in a worker and in node, so the whole file is one function that
   needs nothing from outside.

     const R = ChessRules;
     const P = R.start();                  or R.start('8/8/8/4k3/8/8/4K3/7R w - - 0 1')
     R.legal(P)                            every move that may be played, as numbers
     R.make(P, m)   R.unmake(P)            forward and back, as often as one likes
     R.from(m) R.to(m) R.promo(m)          squares 0..127 (0x88), R.name(sq) -> 'e4', R.square('e4')
     R.uci(m) -> 'e2e4'                    R.read(P, 'e2e4') -> the move, or 0
     R.san(P, m) -> 'Cf3'                  in Spanish: R T A C D, O-O, x, +, #
     R.check(P)                            is whoever moves in check?
     R.end(P)                              '' | 'mate' | 'stalemate' | 'fifty' | 'three' | 'material'
     R.fen(P)                              the position as text

   Pieces: 1 pawn, 2 knight, 3 bishop, 4 rook, 5 queen, 6 king; +8 for black.
   Tested against the known numbers of positions (perft): private/tools/round9.
   ======================================== */

const makeChessRules = function () {
  const PAWN = 1, KNIGHT = 2, BISHOP = 3, ROOK = 4, QUEEN = 5, KING = 6, BLACK = 8;
  const N = [-33, -31, -18, -14, 14, 18, 31, 33], B = [-17, -15, 15, 17], K = [-17, -16, -15, -1, 1, 15, 16, 17], STEPS = { 3: B, 4: [-16, -1, 1, 16], 5: K, 6: K, 2: N };
  // A move: from 0-6, to 7-13, what it becomes 14-16, then: takes, two steps, in passing, castles
  const TAKE = 1 << 17, TWO = 1 << 18, PASS = 1 << 19, CASTLE = 1 << 20;
  const from = m => m & 127, to = m => m >> 7 & 127, promo = m => m >> 14 & 7, mv = (a, b, f) => a | b << 7 | (f || 0);
  // Squares: a1 is 0, h1 is 7, a2 is 16. What may still be castled: 1 K, 2 Q, 4 k, 8 q
  const KEEP = new Uint8Array(128).fill(15); KEEP[4] = 12; KEEP[7] = 14; KEEP[0] = 13; KEEP[116] = 3; KEEP[119] = 11; KEEP[112] = 7;

  // Two random numbers per piece and square: a position has a name of its own
  let seed = 20250214; const rnd = () => { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return seed | 0; };
  const Z = new Int32Array(16 * 128 * 2), ZC = new Int32Array(32), ZE = new Int32Array(256); for (const z of [Z, ZC, ZE]) for (let i = 0; i < z.length; i++) z[i] = rnd(); const ZS = [rnd(), rnd()];

  const LETTER = ' PNBRQK  pnbrqk', name = s => 'abcdefgh'[s & 7] + ((s >> 4) + 1), square = t => t.charCodeAt(0) - 97 + (t.charCodeAt(1) - 49) * 16;

  function start(fen) {
    const [rows, side, castle, ep, half, full] = (fen || 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1').trim().split(/\s+/);
    const P = { b: new Uint8Array(128), side: side === 'b' ? BLACK : 0, castle: 0, ep: -1, half: +half || 0, full: +full || 1, h: 0, g: 0, king: [-1, -1], past: [] };
    rows.split('/').forEach((row, i) => { let f = 0; for (const ch of row) if (ch > '0' && ch < '9') f += +ch; else { const p = LETTER.indexOf(ch), s = (7 - i) * 16 + f++; P.b[s] = p; if ((p & 7) === KING) P.king[p >> 3] = s; } });
    for (const ch of castle || '-') P.castle |= { K: 1, Q: 2, k: 4, q: 8 }[ch] || 0;
    // Only if king and rook really are where they began
    if (P.b[4] !== KING) P.castle &= 12; if (P.b[116] !== KING + 8) P.castle &= 3; if (P.b[7] !== ROOK) P.castle &= 14; if (P.b[0] !== ROOK) P.castle &= 13; if (P.b[119] !== ROOK + 8) P.castle &= 11; if (P.b[112] !== ROOK + 8) P.castle &= 7;
    if (ep && ep !== '-') P.ep = square(ep); if (P.ep >= 0 && !canPass(P)) P.ep = -1;
    for (let s = 0; s < 128; s++) if (!(s & 0x88) && P.b[s]) { P.h ^= Z[(P.b[s] << 7 | s) * 2]; P.g ^= Z[(P.b[s] << 7 | s) * 2 + 1]; }
    P.h ^= ZC[P.castle * 2]; P.g ^= ZC[P.castle * 2 + 1]; if (P.ep >= 0) { P.h ^= ZE[P.ep * 2]; P.g ^= ZE[P.ep * 2 + 1]; } if (P.side) { P.h ^= ZS[0]; P.g ^= ZS[1]; }
    return P;
  }
  // The square behind a pawn only counts if somebody could take there
  function canPass(P) { const d = P.side ? 16 : -16, me = PAWN | P.side; for (const x of [-1, 1]) { const s = P.ep + d + x; if (!(s & 0x88) && P.b[s] === me) return true; } return false; }

  function attacked(P, s, by) {
    const b = P.b, d = by ? 16 : -16; let t = s + d - 1; if (!(t & 0x88) && b[t] === (PAWN | by)) return true; t = s + d + 1; if (!(t & 0x88) && b[t] === (PAWN | by)) return true;
    for (let i = 0; i < 8; i++) { t = s + N[i]; if (!(t & 0x88) && b[t] === (KNIGHT | by)) return true; t = s + K[i]; if (!(t & 0x88) && b[t] === (KING | by)) return true; }
    for (let i = 0; i < 8; i++) { const v = K[i], slant = v & 15 && v !== 1 && v !== -1; t = s + v; while (!(t & 0x88)) { const p = b[t]; if (p) { if ((p & 8) === by) { const k = p & 7; if (k === QUEEN || k === (slant ? BISHOP : ROOK)) return true; } break; } t += v; } }
    return false;
  }
  const check = P => P.king[P.side >> 3] >= 0 && attacked(P, P.king[P.side >> 3], P.side ^ 8);

  // Every move by the way the pieces go; whether the king is left in check is seen afterwards
  function pseudo(P, takes, out) {
    const b = P.b, me = P.side, L = out || []; L.length = 0;
    for (let s = 0; s < 120; s++) {
      if (s & 0x88) { s += 7; continue; } const p = b[s]; if (!p || (p & 8) !== me) continue; const k = p & 7;
      if (k === PAWN) {
        const d = me ? -16 : 16, last = me ? 0 : 7, t = s + d, up = t >> 4 === last;
        if (!(t & 0x88) && !b[t]) { if (up) { for (const q of takes ? [QUEEN] : [QUEEN, ROOK, BISHOP, KNIGHT]) L.push(mv(s, t, q << 14)); } else if (!takes) { L.push(mv(s, t)); if (s >> 4 === (me ? 6 : 1) && !b[t + d]) L.push(mv(s, t + d, TWO)); } }
        for (let x = -1; x < 2; x += 2) { const v = t + x; if (v & 0x88) continue; if (b[v] && (b[v] & 8) !== me) { if (up) for (const q of [QUEEN, ROOK, BISHOP, KNIGHT]) L.push(mv(s, v, q << 14 | TAKE)); else L.push(mv(s, v, TAKE)); } else if (v === P.ep && !b[v]) L.push(mv(s, v, TAKE | PASS)); }
        continue;
      }
      const steps = STEPS[k], far = k > 2 && k < 6;
      for (let i = 0; i < steps.length; i++) { let t = s + steps[i]; while (!(t & 0x88)) { const q = b[t]; if (q) { if ((q & 8) !== me) L.push(mv(s, t, TAKE)); break; } if (!takes) L.push(mv(s, t)); if (!far) break; t += steps[i]; } }
      if (k === KING && !takes && P.castle & (me ? 12 : 3) && s === (me ? 116 : 4) && !attacked(P, s, me ^ 8)) {
        if (P.castle & (me ? 4 : 1) && !b[s + 1] && !b[s + 2] && !attacked(P, s + 1, me ^ 8)) L.push(mv(s, s + 2, CASTLE));
        if (P.castle & (me ? 8 : 2) && !b[s - 1] && !b[s - 2] && !b[s - 3] && !attacked(P, s - 1, me ^ 8)) L.push(mv(s, s - 2, CASTLE));
      }
    }
    return L;
  }

  const flip = (P, p, s) => { const i = (p << 7 | s) * 2; P.h ^= Z[i]; P.g ^= Z[i + 1]; };
  function make(P, m) {
    const b = P.b, a = m & 127, t = m >> 7 & 127, p = b[a], me = P.side, u = { m, took: b[t], castle: P.castle, ep: P.ep, half: P.half, h: P.h, g: P.g };
    P.past.push(u); if (P.ep >= 0) { P.h ^= ZE[P.ep * 2]; P.g ^= ZE[P.ep * 2 + 1]; P.ep = -1; }
    if (u.took) flip(P, u.took, t); else if (m & PASS) { const s = t + (me ? 16 : -16); u.took = b[s]; flip(P, b[s], s); b[s] = 0; }
    flip(P, p, a); b[a] = 0; const now = m >> 14 & 7 ? (m >> 14 & 7) | me : p; b[t] = now; flip(P, now, t);
    if ((p & 7) === KING) { P.king[me >> 3] = t; if (m & CASTLE) { const r = ROOK | me, x = t > a ? t + 1 : t - 2, y = t > a ? t - 1 : t + 1; b[x] = 0; b[y] = r; flip(P, r, x); flip(P, r, y); } }
    const c = P.castle & KEEP[a] & KEEP[t]; if (c !== P.castle) { P.h ^= ZC[P.castle * 2] ^ ZC[c * 2]; P.g ^= ZC[P.castle * 2 + 1] ^ ZC[c * 2 + 1]; P.castle = c; }
    P.half = u.took || (p & 7) === PAWN ? 0 : P.half + 1; if (me) P.full++; P.side = me ^ 8; P.h ^= ZS[0]; P.g ^= ZS[1];
    if (m & TWO) { P.ep = (a + t) >> 1; if (canPass(P)) { P.h ^= ZE[P.ep * 2]; P.g ^= ZE[P.ep * 2 + 1]; } else P.ep = -1; }
  }
  function unmake(P) {
    const u = P.past.pop(), m = u.m, b = P.b, a = m & 127, t = m >> 7 & 127, me = P.side ^ 8, p = m >> 14 & 7 ? PAWN | me : b[t];
    b[a] = p; b[t] = 0; if (m & PASS) b[t + (me ? 16 : -16)] = u.took; else b[t] = u.took;
    if ((p & 7) === KING) { P.king[me >> 3] = a; if (m & CASTLE) { const x = t > a ? t + 1 : t - 2, y = t > a ? t - 1 : t + 1; b[y] = 0; b[x] = ROOK | me; } }
    P.side = me; if (me) P.full--; P.castle = u.castle; P.ep = u.ep; P.half = u.half; P.h = u.h; P.g = u.g; return m;
  }
  // Nobody moves: for whoever thinks ahead
  function pass(P) { P.past.push({ m: 0, ep: P.ep, h: P.h, g: P.g, half: P.half }); if (P.ep >= 0) { P.h ^= ZE[P.ep * 2]; P.g ^= ZE[P.ep * 2 + 1]; P.ep = -1; } P.side ^= 8; P.h ^= ZS[0]; P.g ^= ZS[1]; P.half++; }
  function unpass(P) { const u = P.past.pop(); P.side ^= 8; P.ep = u.ep; P.h = u.h; P.g = u.g; P.half = u.half; }

  const safe = P => P.king[P.side >> 3 ^ 1] < 0 || !attacked(P, P.king[P.side >> 3 ^ 1], P.side);            // after a move: the one who moved is not in check
  const legal = (P, takes) => pseudo(P, takes).filter(m => { make(P, m); const ok = safe(P); unmake(P); return ok; });

  // How often this position was there, this time included
  function times(P) { let n = 1; const L = P.past; for (let i = L.length - 2, k = P.half; i >= 0 && k >= 2; i -= 2, k -= 2) if (L[i].h === P.h && L[i].g === P.g) n++; return n; }
  // Not enough left to give mate, whatever happens
  function bare(P) {
    let light = 0, tone = -1, same = true, knights = 0; for (let s = 0; s < 120; s++) { if (s & 0x88) { s += 7; continue; } const k = P.b[s] & 7; if (!k || k === KING) continue; if (k === PAWN || k === ROOK || k === QUEEN) return false; light++; if (k === KNIGHT) knights++; else { const c = (s >> 4) + s & 1; if (tone < 0) tone = c; else if (tone !== c) same = false; } }
    return light < 2 || !knights && same;
  }
  function end(P) { if (!legal(P).length) return check(P) ? 'mate' : 'stalemate'; return P.half >= 100 ? 'fifty' : times(P) >= 3 ? 'three' : bare(P) ? 'material' : ''; }

  const uci = m => name(m & 127) + name(m >> 7 & 127) + (m >> 14 & 7 ? ' pnbrqk'[m >> 14 & 7] : ''), read = (P, t) => legal(P).find(m => uci(m) === t) || 0;
  const OWN = ['', '', 'C', 'A', 'T', 'D', 'R'];
  function san(P, m) {
    const a = m & 127, t = m >> 7 & 127, k = P.b[a] & 7; let s;
    if (m & CASTLE) s = t > a ? 'O-O' : 'O-O-O'; else if (k === PAWN) s = (m & TAKE ? name(a)[0] + 'x' : '') + name(t) + (m >> 14 & 7 ? '=' + OWN[m >> 14 & 7] : '');
    else { const twin = legal(P).filter(q => q !== m && (q >> 7 & 127) === t && P.b[q & 127] === P.b[a]).map(q => q & 127); s = OWN[k] + (!twin.length ? '' : !twin.some(q => (q & 7) === (a & 7)) ? name(a)[0] : !twin.some(q => q >> 4 === a >> 4) ? name(a)[1] : name(a)) + (m & TAKE ? 'x' : '') + name(t); }
    make(P, m); const c = check(P); if (c) s += legal(P).length ? '+' : '#'; unmake(P); return s;
  }
  function fen(P) {
    const rows = []; for (let r = 7; r >= 0; r--) { let row = '', n = 0; for (let f = 0; f < 8; f++) { const p = P.b[r * 16 + f]; if (!p) n++; else { if (n) row += n; n = 0; row += LETTER[p]; } } rows.push(row + (n || '')); }
    const c = (P.castle & 1 ? 'K' : '') + (P.castle & 2 ? 'Q' : '') + (P.castle & 4 ? 'k' : '') + (P.castle & 8 ? 'q' : ''); return rows.join('/') + (P.side ? ' b ' : ' w ') + (c || '-') + ' ' + (P.ep >= 0 ? name(P.ep) : '-') + ' ' + P.half + ' ' + P.full;
  }
  function perft(P, n) { if (!n) return 1; let sum = 0; for (const m of pseudo(P)) { make(P, m); if (safe(P)) sum += perft(P, n - 1); unmake(P); } return sum; }

  return { start, legal, pseudo, make, unmake, pass, unpass, safe, check, attacked, end, times, bare, uci, read, san, fen, perft, from, to, promo, name, square, TAKE, TWO, PASS, CASTLE, PAWN, KNIGHT, BISHOP, ROOK, QUEEN, KING, BLACK, LETTER };
};
const ChessRules = makeChessRules();
if (typeof module !== 'undefined') module.exports = { makeChessRules, ChessRules };
