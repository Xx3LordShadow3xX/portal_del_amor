/* ========================================
   ENGINE / DIRECTOR
   What does everybody do next? The room says what is possible here (a place and
   an activity), this decides, and remembers. It knows nothing about pictures.

     WOL.Director.pick(unit, options, now, R)    options: [{ act, like, ... }] -> one of them
     WOL.Director.weigh(unit, option, now)       how much one of them is wanted
     WOL.Director.done(unit, act, now)           it does this now
     WOL.Director.taste(unit, kind)              animals: a kind of place
     WOL.Director.room(busy)                     may one more do something of its own?
   now: { t, hour, weekend, storm }   t in seconds, hour 0..24
   ======================================== */

(function (root) {
  const WOL = root.WOL, D = {};
  const LAST = 3;                                    // nobody does the same again before three other things
  const DEAR = 150;                                  // seconds from one romantic moment to the next
  const CROWD = 3;                                   // so many may be up and about in one room at once
  const past = {}; let dear = -1e9;

  const within = (h, a, b) => a <= b ? h >= a && h < b : h >= a || h < b;
  D.taste = (unit, kind) => { const q = TASTES[unit]; return q && q[kind] !== undefined ? q[kind] : 1; };
  D.fits = (act, unit) => { const w = ACTIVITIES[act] && ACTIVITIES[act].who; return !!w && (Array.isArray(w) ? w.includes(unit) : w === 'any' || (unit === 'two' ? w === 'two' : w === 'one')); };

  D.weigh = function (unit, o, now) {
    const a = ACTIVITIES[o.act]; if (!a) return 0;
    let w = a.like * (o.like === undefined ? 1 : o.like) * D.taste(unit, o.act);
    if (a.hours && within(now.hour, a.hours.from, a.hours.to % 24)) w *= a.hours.more;
    if (a.weekend && now.weekend) w *= a.weekend;
    if (a.storm && now.storm) w *= a.storm;
    // The last three things: not again, unless there is nothing else
    if ((past[unit] || []).includes(o.act)) w *= 0.0001;
    if (a.dear) w *= Math.min(1, Math.max(0.03, (now.t - dear) / DEAR));
    return w;
  };
  D.pick = function (unit, options, now, R) {
    if (!options.length) return null;
    const w = options.map(o => D.weigh(unit, o, now)); let n = w.reduce((a, b) => a + b, 0) * (R || Math.random)();
    for (let i = 0; i < w.length; i++) if (w[i] > 0 && (n -= w[i]) <= 0) return options[i];
    return options[w.indexOf(Math.max(...w))];
  };
  D.done = function (unit, act, now) {
    const list = past[unit] = past[unit] || []; list.push(act); if (list.length > LAST) list.shift();
    if (ACTIVITIES[act] && ACTIVITIES[act].dear) dear = now.t;
  };
  D.last = unit => (past[unit] || []).slice();
  D.room = busy => busy < CROWD;
  D.forget = () => { for (const k in past) delete past[k]; dear = -1e9; };
  // What the tag says
  // {dogs}: those who live here, with their names
  const dogs = () => { const l = WOL.Pack.list().filter(k => CHARACTERS[k].kind === 'dog'), big = l.filter(k => k !== 'pup'); return (big.length ? big : l).map(k => CHARACTERS[k].name).join(' y '); };
  D.doing = (unit, act, sun) => { const a = ACTIVITIES[act]; return a ? ((sun && a.sun || a.doing)[unit === 'he' ? 0 : unit === 'she' ? 1 : 2] || a.name.toLowerCase()).replace('{dogs}', dogs) : ''; };

  WOL.Director = D;
})(window);
