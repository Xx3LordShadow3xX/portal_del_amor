/* ========================================
   CHESS / MIND
   Thinking takes time, so it happens in a worker of its own and the picture keeps moving.
   Where there is no worker it thinks here, more briefly.

     ChessMind.play(start, moves, { level, rival, mercy })   -> Promise of { move, score }
     ChessMind.best(start, moves, { ms, depth, all })        -> Promise of { move, score, line, list: [{ move, v }] }
     ChessMind.stop()      forget whatever is being thought about; those promises never answer

   start: a position as text (fen); moves: what has been played since, as 'e2e4'.
   ======================================== */

const ChessMind = (function () {
  const N = {}, wait = new Map(); let worker = null, id = 0, plain = null, broken = false;
  // Runs in either place: rules and engine come in as arguments
  const answer = function (R, E, job) {
    const P = R.start(job.start || undefined); for (const u of job.moves || []) { const m = R.read(P, u); if (m) R.make(P, m); } const o = job.o || {}, q = E[job.what](P, o); if (!q) return null;
    return { move: q.m ? R.uci(q.m) : '', score: Math.round(q.score || 0), line: (q.line || []).map(R.uci), list: (q.list || []).map(x => ({ move: R.uci(x.m), v: Math.round(x.v) })) };
  };
  function start() {
    if (broken || worker) return worker; try {
      const text = 'const R=(' + makeChessRules + ')(),E=(' + makeChessEngine + ')(R),answer=' + answer + ';onmessage=e=>{let q=null;try{q=answer(R,E,e.data)}catch(x){q={error:String(x)}}postMessage({id:e.data.id,q})};', url = URL.createObjectURL(new Blob([text], { type: 'text/javascript' }));
      worker = new Worker(url); worker.onmessage = e => { const w = wait.get(e.data.id); wait.delete(e.data.id); if (w) w(e.data.q); }; worker.onerror = () => { broken = true; if (worker) worker.terminate(); worker = null; for (const [i, w] of wait) { wait.delete(i); w(here(w.job)); } };
    } catch (e) { broken = true; worker = null; } return worker;
  }
  function here(job) { if (!plain) plain = makeChessEngine(ChessRules); const o = Object.assign({}, job.o); o.ms = Math.min(o.ms || 260, 260); return answer(ChessRules, plain, Object.assign({}, job, { o })); }
  const ask = (what, begin, moves, o) => new Promise(done => { const job = { id: ++id, what, start: begin, moves: moves.slice(), o }; if (start()) { done.job = job; wait.set(job.id, done); worker.postMessage(job); } else setTimeout(() => done(here(job)), 30); });
  N.play = (begin, moves, o) => ask('play', begin, moves, o); N.best = (begin, moves, o) => ask('best', begin, moves, o);
  N.stop = () => { if (!wait.size) return; wait.clear(); if (worker) { worker.terminate(); worker = null; } };
  N.warm = () => { start(); };
  return N;
})();
