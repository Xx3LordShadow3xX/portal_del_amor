/* ========================================
   SONG STORE
   Downloads songs completely before they are played, so a weak connection
   can delay the start of a song but never cut it in the middle.

     SongStore.ready(src)   address to play from, or null while it is not all here
     SongStore.get(src)     promise of that address; this song goes first
     SongStore.warm(src)    fetch it in the background, when nothing else needs the line
     SongStore.state(src)   { share: 0..1, waiting: true while there is no connection }
     SongStore.onChange     called whenever one of those numbers moves

   One download at a time. When the connection drops, it waits and goes on
   from the byte where it stopped. Opened by double-click (file://) the songs
   are already on this computer, so they are played directly.
   ======================================== */

const SongStore = (function () {
  const KEEP = 4;              // songs held in memory, about 5 MB each
  const SILENCE = 15000;       // ms without a single byte before trying again
  const direct = location.protocol === 'file:' || !window.fetch || !window.ReadableStream || !window.AbortController;

  const files = new Map();     // src -> file, the most recently wanted last
  let needed = null, spare = null, run = null;

  const Store = { onChange: null };
  const tell = () => { if (Store.onChange) Store.onChange(); };

  function open(src) {
    let f = files.get(src);
    if (f) files.delete(src);
    else {
      f = { src, parts: [], got: 0, total: 0, etag: null, url: null, waiting: false };
      f.promise = new Promise((resolve, reject) => { f.resolve = resolve; f.reject = reject; });
      f.promise.catch(() => {});       // a failed background download is not news
    }
    files.set(src, f);
    return f;
  }

  /* ---------- One download at a time: the needed song, then the spare one ---------- */

  function next() {
    const open = src => { const f = src && files.get(src); return f && !f.url ? f : null; };
    const f = open(needed) || open(spare);
    if (run && run.f === f) return;
    if (run) { run.stopped = true; run.control.abort(); run.wake(); run = null; }
    if (f) { run = { f, stopped: false, control: new AbortController(), wake() {} }; pull(run); }
  }

  async function pull(job) {
    const f = job.f;
    let tries = 0;
    while (!job.stopped) {
      const before = f.got;
      try { await fetchRest(job); finish(f); break; }
      catch (e) {
        if (job.stopped) return;
        if (e.gone) { files.delete(f.src); f.reject(e); break; }
        f.waiting = true; tell();
        tries = f.got > before ? 1 : tries + 1;
        await rest(job, Math.min(8000, 500 * Math.pow(2, tries)));
      }
    }
    if (run === job) run = null;
    tell();
    if (!job.stopped) next();
  }

  // Wait, but go on at once when the connection returns or another song is needed
  function rest(job, ms) {
    return new Promise(resolve => {
      const done = () => { clearTimeout(timer); window.removeEventListener('online', done); job.wake = () => {}; resolve(); };
      const timer = setTimeout(done, ms);
      window.addEventListener('online', done);
      job.wake = done;
    });
  }

  async function fetchRest(job) {
    const f = job.f, headers = {};
    if (f.got) { headers.Range = 'bytes=' + f.got + '-'; if (f.etag) headers['If-Range'] = f.etag; }
    const control = job.control = new AbortController();
    let timer = 0;
    const alive = () => { clearTimeout(timer); timer = setTimeout(() => control.abort(), SILENCE); };
    try {
      alive();
      const answer = await fetch(f.src, { headers, signal: control.signal });
      const range = /bytes (\d+)-\d+\/(\d+)/.exec(answer.headers.get('Content-Range') || '');
      if (answer.status === 206 && range && +range[1] === f.got) f.total = +range[2];
      else if (answer.status === 200) {         // the whole song, from the start
        f.parts = []; f.got = 0;
        f.total = answer.headers.get('Content-Encoding') ? 0 : +answer.headers.get('Content-Length') || 0;
        f.etag = answer.headers.get('ETag');
      } else {
        const e = new Error('Song not available (' + answer.status + '): ' + f.src);
        if (answer.status === 206 || answer.status === 416) { f.parts = []; f.got = 0; }     // pieces that do not fit: start over
        else e.gone = answer.status >= 400 && answer.status < 500 && answer.status !== 408 && answer.status !== 429;
        throw e;
      }
      const reader = answer.body.getReader();
      for (;;) {
        const { done, value } = await reader.read();
        if (job.stopped) return;
        if (done) break;
        alive();
        f.parts.push(value); f.got += value.length; f.waiting = false;
        tell();
      }
      if (!f.got || f.got < f.total) throw new Error('The connection dropped');
    } finally { clearTimeout(timer); }
  }

  function finish(f) {
    f.url = URL.createObjectURL(new Blob(f.parts, { type: 'audio/mpeg' }));
    f.parts = []; f.waiting = false;
    f.resolve(f.url);
    // Let go of songs she has not wanted for a while
    for (const [src, old] of files) {
      if (files.size <= KEEP) break;
      if (src === needed || src === spare) continue;
      if (old.url) URL.revokeObjectURL(old.url);
      files.delete(src);
    }
  }

  /* ---------- For the player ---------- */

  Store.ready = src => {
    if (direct) return src;
    const f = files.get(src);
    return f ? f.url : null;
  };
  Store.get = src => {
    if (direct) return Promise.resolve(src);
    needed = src;
    const f = open(src);
    next();
    return f.promise;
  };
  Store.warm = src => {
    if (direct || (navigator.connection && navigator.connection.saveData)) return;
    spare = src;
    open(src);
    if (needed && files.has(needed)) open(needed);     // the song that plays stays the most recent one
    next();
  };
  Store.state = src => {
    const f = files.get(src);
    return { share: !f ? 0 : f.url ? 1 : f.total ? f.got / f.total : 0, waiting: !!f && f.waiting };
  };

  return Store;
})();
