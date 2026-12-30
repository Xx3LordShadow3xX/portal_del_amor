/* ========================================
   PARQUÉS / MATCH
   One game from the first throw to the last: whose turn it is, what the others decide, and what is shown of it and
   in which order. The rules are in rules.js, what moves is in show.js, the page is in parques.js.

     const M = new ParquesMatch({ B, W, who, g, grudge, tale, game: true, hear(name, o), say(who, when, x), changed(), gain(n, x, y), moment(id), over(M) })
     M.tick(dt)          every frame
     M.wait              what she is asked for: '' | 'roll' | 'move' | 'crown'      M.turn   the name of whoever is playing
     M.throw(aim)        she lets go of the cup: { x, z }, or { auto: true } for a throw without hands
     M.pick(j, k)        she touches a piece     M.go(land, carried)   one of W.lands      M.unpick()
     M.step(way), M.reach(way)    the same with keys: another piece, another distance       M.enter()
     M.hint()            -> { text, ... } what he would do      M.next = [[3, 5], ...]   how the dice fall in the lesson
     fixed: a lesson. Nobody else plays, and there is no throw without M.next.     M.quiet   nothing moves, and it is her turn
     M.end()             leave everything as it is; it is kept
   Everything she does is kept before it is shown, so that nobody can throw twice.
   ======================================== */

const ParquesMatch = (function () {
  const R = ParquesRules, die = () => { try { const a = new Uint8Array(1); do crypto.getRandomValues(a); while (a[0] >= 252); return 1 + a[0] % 6; } catch (e) { return 1 + (Math.random() * 6 | 0); } }, copy = p => p.map(l => l.slice()), chance = p => Math.random() < p, PACE = [0.72, 1.12, 2.4];
  class Match {
    constructor(o) {
      Object.assign(this, { wait: '', next: [], asked: null, last: -1, calm: 0, tale: {} }, o); this.P = ParquesPlan(this.g.n); this.her = this.who.indexOf('she'); this.grudge = o.grudge || this.who.map(() => -1); this.shown = copy(this.g.places); this.B.put(copy(this.shown), true); this.run = this.flow(); this.run.next(); }
    get turn() { return this.who[this.g.turn]; } get mine() { return this.g.turn === this.her; }
    keep() { if (this.game) ParquesBag.game = this.g.phase === 'over' ? null : { g: this.g, who: this.who, grudge: this.grudge, tale: this.tale }; }
    end() { this.stopped = true; this.wait = ''; this.clear(); }
    clear() { const W = this.W; W.choices = []; W.lands = []; W.picked = W.hover = W.aim = null; W.cup.free = false; this.B.touch(); }
    tick(dt) { if (this.stopped || !this.run) return; const k = this.mine && this.wait === '' ? 1.08 : this.wait ? 1 : PACE[this.fixed ? 1 : ParquesBag.speed]; if (this.run.next(Math.min(dt, 0.05) * k).done) this.run = null; }

    /* ---------- From turn to turn ---------- */

    *flow() {
      const { g, W } = this; yield; while (g.phase !== 'over') {
        if (this.fixed && !this.mine) Object.assign(g, { turn: this.her, phase: 'roll', left: [], tries: 0, run: 0 });
        const j = g.turn, mine = this.mine; if (this.last !== j) { this.last = j; this.fresh = true; this.changed(); if (this.game && !mine) yield* W.wait(0.12); }
        if (g.phase === 'roll') { if (this.fixed) { this.idle = true; while (!this.next.length) yield; this.idle = false; } yield* W.gather(j, g.tries > 0 || g.run > 0); yield* this.roll(j, mine); } else if (g.phase === 'move') { const m = mine ? yield* this.ask(j) : yield* this.think(j); if (!m) return; const was = copy(g.places), ev = R.move(g, m); for (const h of m.hits) this.grudge[h.j] = j; this.keep(); yield* this.play(ev, was); } else if (g.phase === 'crown') { const k = mine ? yield* this.askCrown() : yield* this.thinkCrown(j), was = copy(g.places), ev = R.crown(g, k); this.keep(); yield* this.play(ev, was); }
        else return; if (this.stopped) return;
      } this.changed(); this.over(this);
    }
    *roll(j, mine) {
      const { g, W } = this; let aim = null; this.then = null; if (mine) { this.wait = 'roll'; this.asked = null; W.cup.free = true; if (this.fresh) { this.hear('pq-turn'); this.fresh = false; } this.changed(); while (!this.asked) yield; aim = this.asked; this.asked = null; this.wait = ''; W.cup.free = false; this.changed(); if (aim.auto) yield* W.shake(j); } else { if (this.fresh && chance(0.14)) this.say(this.who[j], 'turn'); this.fresh = false; yield* W.wait(0.1); yield* W.shake(j, g.tries > 0); }
      const was = copy(g.places), dice = this.next.length ? this.next.shift() : [die(), die()], ev = R.throw(g, dice); this.keep(); this.rolled = dice; yield* W.roll(dice, aim && !aim.auto ? aim : null); this.thrown = true; yield* this.play(ev, was); this.landed = true;
    }
    *think(j) { const { g, W, B } = this, who = this.who[j], p = ParquesBots.plan(g, who, { her: this.her, grudge: this.grudge[j] }); if (!p.m) return null; if (p.spared) { this.tale.spared = (this.tale.spared || 0) + 1; this.spare = true; } const m = B.man(p.m.j, p.m.k); yield* W.wait(0.26 + Math.random() * 0.22); W.choices = [{ j: p.m.j, k: p.m.k }]; W.picked = W.choices[0]; this.hear('pq-pick', B.at(m.x, m.z).x); yield* W.wait(0.24); W.choices = []; W.picked = null; return p.m; }
    *thinkCrown(j) { yield* this.W.wait(0.7); return ParquesBots.crown(this.g, this.who[j]); }
    *ask() {
      const { g, W } = this, ms = R.moves(g); this.wait = 'move'; this.asked = null; W.choices = [...new Set(ms.map(m => m.k))].map(k => ({ j: ms[0].j, k })); this.at = -1; if (W.choices.length === 1) this.pick(ms[0].j, W.choices[0].k, true); this.changed(); while (!this.asked) yield; const m = this.asked; this.asked = null; this.wait = ''; this.clear(); this.changed(); return R.moves(g).find(q => q.k === m.k && q.d === m.d) || R.moves(g)[0];
    }
    *askCrown() { const { g, W } = this, l = R.crowns(g); this.wait = 'crown'; this.asked = null; W.choices = l; this.at = -1; this.changed(); if (l.length === 1) { yield* W.wait(0.5); this.asked = l[0]; } while (!this.asked) yield; const k = this.asked.k; this.asked = null; this.wait = ''; this.clear(); this.changed(); return k; }

    /* ---------- What happened, one thing after the other ---------- */

    *play(ev, was) {
      const { W, B, g } = this, j0 = ev.length && ev[0].j, who = this.who, mine = this.last === this.her, name = who[this.last], shown = this.shown = was, put = () => B.put(copy(shown)), hold = l => { for (const e of l) B.man(e.j, e.k).busy = true; }, spot = (j, k) => { const m = B.man(j, k), p = B.at(m.x, m.z); return [p.x, p.y]; }; let lost = 0, talk = null;
      for (let i = 0; i < ev.length; i++) {
        const e = ev[i], jails = () => { const l = []; while (ev[i + 1] && ev[i + 1].e === 'jail') l.push(ev[++i]); return l; };
        if (e.e === 'dice') { if (e.pair) { this.hear('pq-pair'); const q = B.dice.map(d => B.at(d.x, d.z)); for (const p of q) W.burst(p.x, p.y - W.px * 0.6, 'star', e.run > 1 ? 9 : 5, 0.8); if (mine) { this.count('pairs', 1); if (e.run === 2) this.moment('repite'); } if (e.run < 3 && chance(mine ? 0.4 : 0.22)) talk = [name, 'pair']; yield* W.wait(0.3); } else yield* W.wait(0.16); }
        else if (e.e === 'out') { const l = [e]; while (ev[i + 1] && ev[i + 1].e === 'out') l.push(ev[++i]); const out = jails(); hold(l.concat(out)); for (const q of l) shown[q.j][q.k] = 0; for (const q of out) shown[q.j][q.k] = -1; put(); yield* W.all(l.map((q, n) => W.late(0.13 * n, W.out(q.j, q.k))).concat(out.map(q => W.late(0.42, W.jail(q.j, q.k))))); talk = [name, 'out']; if (mine) { this.moment('salida'); if (l.length > 3) this.moment('todas'); } if (out.length) talk = this.ate(out, name, mine, spot); }
        else if (e.e === 'hop') { const out = jails(), up = ev[i + 1] && ev[i + 1].e === 'sky'; hold([e, ...out]); shown[e.j][e.k] = e.to; for (const q of out) shown[q.j][q.k] = -1; put(); const go = () => { const p = spot(e.j, e.k); this.hear('pq-eat', p[0]); return out.map((q, n) => W.late(0.12 * n, W.jail(q.j, q.k))); }; if (!this.carried) yield* W.hop(e.j, e.k, e.from, e.to, out.length ? go : null); else { if (!this.then) yield* W.set(e.j, e.k); if (out.length) yield* W.all(go()); } this.moved = true; if (out.length) { talk = this.ate(out, name, mine, spot, e); } else if (up) { i++; const all = shown[e.j].every(s => s >= this.P.steps); yield* W.sky(e.j, e.k, all); this.up = true; if (mine) { this.moment('cielo'); if (e.d === 1) this.moment('justo'); this.count('sky', 1); this.gain(ECONOMY.parques.coins.sky, ...spot(e.j, e.k)); } talk = [name, 'sky']; } else { const s = this.P.square(e.j, e.to); if (s >= 0 && this.P.safe(s)) { if (mine && e.to > 0) this.moment('seguro'); if (chance(0.16)) talk = talk || [name, 'safe']; } } }
        else if (e.e === 'sky') { hold([e]); shown[e.j][e.k] = this.P.steps; put(); yield* W.crown(e.j, e.k); this.up = true; if (mine) { this.moment('tres'); this.count('crowns', 1); this.count('sky', 1); this.gain(ECONOMY.parques.coins.sky, ...spot(e.j, e.k)); } talk = [name, 'crown']; }
        else if (e.e === 'crown') { if (!mine) yield* W.wait(0.2); }
        else if (e.e === 'try') { this.hear('pq-try'); this.changed(); yield* W.wait(mine ? 0.6 : 0.3); }
        else if (e.e === 'stuck') { if (mine) this.note(e.lost.length > 1 ? 'all' : 'one'); this.hear('pq-try'); yield* W.wait(mine ? 0.7 : 0.3); }
        else if (e.e === 'blow') { this.note('blow'); hold([e]); shown[e.j][e.k] = -1; put(); yield* W.blow(e.j, e.k); }
        else if (e.e === 'turn') { if (g.dice && ev[0].e === 'dice' && !ev.some(q => q.e === 'out' || q.e === 'sky' || q.e === 'hop') && this.none(was, this.last) && chance(mine ? 0.45 : 0.2)) talk = talk || [name, 'stuck']; lost = 1; }
        else if (e.e === 'win') { yield* W.wait(0.2); }
      }
      if (this.spare && !this.stopped) { this.spare = false; if (this.game) this.moment('perdon'); if (chance(0.8)) talk = ['he', 'spare']; } if (g.phase !== 'over' && talk) { const loud = ['eat', 'hurt', 'sky', 'crown', 'spare', 'herEat', 'herHurt', 'herSky', 'herCrown'].includes(talk[1]); if (loud ? chance(0.85) : chance(0.55)) this.say(...talk); } this.shown = copy(g.places); B.put(copy(this.shown)); if (lost) yield* W.wait(0.18); void j0;
    }
    none(p, j) { return p[j].every(s => s < 0 || s >= this.P.steps); }
    // Somebody was sent to the cage. Who has something to say about it: one of the two, or he
    ate(l, name, mine, spot, e) {
      const v = this.who[l[0].j], hers = l.some(q => q.j === this.her); this.caught = true; if (mine) { this.count('ate', l.length); this.moment('captura'); if (this.g.ate > 1 || l.length > 1) this.moment('doble'); if (e) this.gain(ECONOMY.parques.coins.eat * l.length, ...spot(e.j, e.k)); } if (hers) { this.count('lost', 1); this.moment('jaula'); }
      if (mine) return v === 'he' || chance(0.62) ? [v, 'hurt', 'she'] : ['he', 'herEat']; if (hers) return name !== 'he' && chance(0.34) ? ['he', 'herHurt'] : [name, 'eat', 'she']; return chance(0.5) ? [name, 'eat', v] : [v, 'hurt', name];
    }

    /* ---------- What she does ---------- */

    throw(aim) { if (this.wait !== 'roll' || this.asked) return false; this.asked = aim || { auto: true }; this.tossed = true; return true; }
    count(k, n) { if (this.game) ParquesBag.count(k, n); }
    get quiet() { return !this.asked && (!!this.idle || this.wait !== ''); }
    lands(k) {
      const g = this.g, P = this.P, one = R.moves(g).filter(m => m.k === k), l = one.map(m => ({ j: m.j, k, from: m.from, to: m.to, d: m.d, hits: m.hits })); if (g.left.length === 2 && one.length) { const j = one[0].j, sum = g.left[0] + g.left[1], from = one[0].from; if (from + sum <= P.steps && (g.left[0] !== g.left[1] || one.length)) { const first = one.slice().sort((a, b) => b.hits.length - a.hits.length)[0]; l.push({ j, k, from, to: from + sum, d: first.d, both: true, hits: [...first.hits, ...R.hits(g, j, from + sum)] }); } }
      const B = this.B; for (const q of l) { const p = q.to >= P.steps ? P.sky[q.j][k] : P.at(q.j, q.to); q.x = p.x; q.z = p.z; q.label = l.length > 1 ? String(q.to - q.from) : ''; } void B; return l.sort((a, b) => a.to - b.to);
    }
    pick(j, k, quiet) { const W = this.W; if (this.wait === 'crown') { this.asked = { j, k }; this.hear('pq-pick'); return; } if (this.wait !== 'move') return; const l = this.lands(k), again = W.picked && W.picked.k === k; if (again && l.length === 1 && !quiet) { this.go(l[0]); return; } W.picked = { j, k }; W.lands = l; this.at = l.length === 1 ? 0 : -1; W.aim = l[this.at] || null; const m = this.B.man(j, k); if (!quiet) this.hear('pq-pick', this.B.at(m.x, m.z).x); this.changed(true); }
    unpick() { const W = this.W; if (this.wait !== 'move' || !W.picked || W.choices.length < 2) return false; W.picked = null; W.lands = []; W.aim = null; this.B.touch(); this.changed(true); return true; }
    // With both dice at once: the first one now, and the second one by itself after it. carried: she has taken it there herself, so it does not hop
    go(l, carried) { if (this.wait !== 'move' || this.asked) return; this.carried = !!carried; if (l.both) { const g = this.g, rest = g.left[0] === l.d ? g.left[1] : g.left[0]; this.then = { k: l.k, d: rest }; } this.asked = { k: l.k, d: l.d }; }
    step(way) { const W = this.W, c = W.choices; if (!c.length) return false; const i = W.picked ? c.findIndex(q => q.k === W.picked.k) : way > 0 ? -1 : 0, q = c[(i + way + c.length) % c.length]; if (this.wait === 'crown') { W.picked = q; this.hear('pq-pick'); this.B.touch(); this.changed(true); } else this.pick(q.j, q.k); if (W.lands.length && !W.aim) { this.at = 0; W.aim = W.lands[0]; this.changed(true); } return true; }
    reach(way) { const W = this.W; if (this.wait !== 'move') return false; if (!W.picked) return this.step(1); const n = W.lands.length; this.at = ((this.at < 0 ? way > 0 ? -1 : 0 : this.at) + way + n) % n; W.aim = W.lands[this.at]; this.hear('pq-slide'); this.changed(true); return true; }
    enter() { const W = this.W; if (this.wait === 'roll') return this.throw({ auto: true }); if (this.wait === 'crown') { if (W.picked) this.asked = W.picked; else this.step(1); return true; } if (this.wait !== 'move') return false; if (!W.picked) return this.step(1); if (!W.aim) { this.at = 0; W.aim = W.lands[0]; this.changed(true); return true; } this.go(W.aim); return true; }
    hint() { const a = this.wait === 'move' || this.wait === 'crown' ? ParquesBots.advice(this.g) : null; if (!a) return null; const j = R.mover(this.g), k = a.why === 'crown' ? a.k : a.m.k; if (this.wait === 'move') { this.pick(j, k, true); const l = this.W.lands.find(q => a.both ? q.both : q.d === a.m.d && !q.both) || this.W.lands[0]; this.at = this.W.lands.indexOf(l); this.W.aim = l; } else { this.W.picked = { j, k }; } this.B.touch(); this.changed(true); return { why: a.why, with: a.with ? this.who[a.with.j] : '' }; }
  }
  // The second half of a move with both dice
  const ask = Match.prototype.ask; Match.prototype.ask = function* (j) { const t = this.then; this.then = null; if (t) { const m = R.moves(this.g).find(m => m.k === t.k && m.d === t.d); if (m) { yield* this.W.wait(0.12); return m; } } this.carried = false; return yield* ask.call(this, j); };
  return Match;
})();
