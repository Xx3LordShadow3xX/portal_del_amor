/* ========================================
   UI / PHOTO MODE
   Everything steps aside and only the scene is left. She can go on touching
   it, start a kiss, wait for the right moment, and keep the picture.

     PhotoMode.open()   PhotoMode.close()   PhotoMode.save()
     PhotoMode.active             true while it is on
     PhotoMode.onChange(fn)       fn(true | false). For places with controls of their
                                  own (the cabin): hide them while it is true

   The two buttons in the corner fade away when nothing moves, and the hand
   with them. Escape goes back. The picture is the canvas and nothing else:
   no glass, no buttons, no glitter of the cursor, no watermark.
   ======================================== */

const PhotoMode = (function () {
  const REST = 3.4;                    // seconds without movement until the buttons leave
  const P = { active: false, last: null };
  const ears = [];
  let el = null, still = 0, over = false, wanted = false, busy = false, back = false, url = null, taken = '', twice = 0;

  P.onChange = function (fn) { ears.push(fn); };
  const tell = () => ears.forEach(fn => { try { fn(P.active); } catch (e) { console.error(e); } });

  /* ---------- In and out ---------- */

  function make() {
    el = {};
    const add = (html) => { const t = document.createElement('template'); t.innerHTML = html; const n = t.content.firstElementChild; document.body.append(n); return n; };
    el.blink = add('<div class="photo-blink" aria-hidden="true"></div>');
    el.print = add('<figure class="photo-print" aria-hidden="true"><span class="photo-paper"><img alt="" draggable="false"></span><figcaption><span></span><b></b></figcaption></figure>');
    el.bar = add('<div class="photo-bar" data-ui role="group" aria-label="Modo foto"><button class="pill photo-save" type="button">Guardar foto</button><button class="pill photo-back" type="button">Volver</button></div>');
    el.voice = add('<p class="photo-voice" role="status"></p>');
    el.img = el.print.querySelector('img'); el.words = el.print.querySelector('figcaption span'); el.hearts = el.print.querySelector('figcaption b');
    el.save = el.bar.querySelector('.photo-save');
    el.bar.inert = true;
    el.save.addEventListener('click', () => P.save());
    el.bar.querySelector('.photo-back').addEventListener('click', () => P.close());
    // A mouse that waits on a button keeps it there. A finger leaves nothing behind
    el.bar.addEventListener('pointerenter', e => { over = e.pointerType === 'mouse'; });
    el.bar.addEventListener('pointerleave', () => { over = false; });
    el.blink.addEventListener('animationend', () => el.blink.classList.remove('on'));
    el.print.addEventListener('animationend', e => { if (e.target === el.print) putAway(); });
  }

  const HEARD = ['pointermove', 'pointerdown', 'focusin'];
  function stir() {
    still = 0;
    if (P.active) document.body.classList.remove('photo-still');
  }
  function keys(e) {
    stir();
    if (e.key !== 'Escape') return;
    // A love note that is open goes first
    if (typeof LoveNotes !== 'undefined' && LoveNotes.open) return;
    e.preventDefault(); e.stopPropagation();
    P.close();
  }

  P.open = function () {
    if (P.active || !Weather.scene) return;
    if (!el) make();
    if (Panels.current) Panels.close();
    P.active = true; back = false; over = false;
    document.body.classList.add('photo-on');
    el.bar.inert = false;
    Shell.takeOver('photo');
    stir();
    HEARD.forEach(k => window.addEventListener(k, stir, { passive: true }));
    window.addEventListener('keydown', keys, true);
    el.save.focus({ preventScroll: true });
    tell();
  };

  P.close = function () {
    if (!P.active) return;
    P.active = false; wanted = busy = false;
    HEARD.forEach(k => window.removeEventListener(k, stir, { passive: true }));
    window.removeEventListener('keydown', keys, true);
    document.body.classList.remove('photo-on', 'photo-still');
    back = el.bar.contains(document.activeElement);
    el.bar.inert = true;
    if (el.print.classList.contains('on')) { el.print.classList.add('leaving'); if (getComputedStyle(el.print).animationName === 'none') putAway(); }
    Shell.giveBack('photo');
    tell();
  };

  /* ---------- The picture ---------- */

  P.save = function () {
    if (!P.active || busy) return;
    busy = wanted = true;                                // taken by the next frame
  };

  function shoot(S) {
    // The glitter that follows the cursor belongs to the page, not to the picture
    const motes = S.trail ? S.trail.m : [], k = motes.map(m => m.k);
    motes.forEach(m => { m.k = 0; });
    /* Runs as soon as this frame is finished, before the browser takes the
       canvas away to show it. After that a WebGL canvas would only be black. */
    queueMicrotask(() => {
      motes.forEach((m, i) => { m.k = k[i]; });
      const R = Weather.renderer, glass = R.glass;
      if (R.lost) { failed(); return; }
      try {
        R.glass = []; R.present();
        // The names over the doors are written on top of the canvas: they belong to the picture
        let from = R.canvas; if (typeof Names !== 'undefined' && Names.any) { from = document.createElement('canvas'); from.width = R.canvas.width; from.height = R.canvas.height; const c = from.getContext('2d'); c.drawImage(R.canvas, 0, 0); Names.paint(c); }
        from.toBlob(b => { if (b) keep(b); else failed(); }, 'image/png');
      } catch (e) { console.warn('The picture could not be taken.', e); failed(); }
      R.glass = glass;
      if (glass.some(g => g.alpha > 0.01)) R.present();  // a pane that is still there should not flicker
    });
    again(el.blink, 'on');
    S.sound('shutter', { x: 0.5 });
  }

  const two = n => String(n).padStart(2, '0');
  function name() {
    const d = new Date(), n = 'portal-foto-' + d.getFullYear() + '-' + two(d.getMonth() + 1) + '-' + two(d.getDate()) + '-' + two(d.getHours()) + two(d.getMinutes());
    twice = n === taken ? twice + 1 : 1; taken = n;
    return n + (twice > 1 ? '-' + twice : '') + '.png';
  }

  function keep(blob) {
    busy = false;
    putAway();
    url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = P.last = name(); a.click();
    const n = GameState.reward('photo', null, { quiet: true });       // the hearts are written on the picture itself
    GameState.add('photos');
    el.img.src = url;
    show('Foto guardada', n);
  }
  function failed() { busy = false; putAway(); el.img.removeAttribute('src'); show('No se pudo guardar', 0); }

  function show(words, hearts) {
    el.words.textContent = words; el.hearts.textContent = hearts ? '+' + hearts + ' ♥\uFE0E' : '';
    el.voice.textContent = ''; el.voice.textContent = words;
    again(el.print, 'on');
  }
  // The print has been looked at. Its picture is let go
  function putAway() {
    el.print.classList.remove('on', 'leaving');
    if (url) { URL.revokeObjectURL(url); url = null; }
  }
  function again(node, cls) { node.classList.remove(cls, 'leaving'); void node.offsetWidth; node.classList.add(cls); }

  /* ---------- On the clock of the stage ---------- */

  Weather.overlays.push({
    update(S) {
      if (P.active) {
        still += S.dt;
        if (still > REST && !over) document.body.classList.add('photo-still');
      } else if (back && Shell.value('soloDock') > 0.3) {
        // The keyboard continues where it came from
        back = false;
        const b = Dock.button('photo');
        if (b && document.activeElement === document.body) b.focus({ preventScroll: true });
      }
    },
    draw(fb, t, S) { if (wanted) { wanted = false; shoot(S); } }
  });

  /* A shutter made of cloth and felt: open, close, and one small note */
  if (typeof AmbientSound !== 'undefined') {
    const { EVENTS, LOUD, APART, tone } = AmbientSound;
    EVENTS.shutter = (bed, at, x) => {
      for (const [d, f, g, long] of [[0, 1500, 0.11, 0.045], [0.085, 950, 0.15, 0.075]]) {
        const V = bed.voice({ x, g, wet: 0.35 }), q = V.gain(0, V.out), n = V.filter('bandpass', f, 0.9, q);
        q.gain.setValueAtTime(0, at + d); q.gain.linearRampToValueAtTime(1, at + d + 0.006); q.gain.setTargetAtTime(0, at + d + 0.008, long / 3);
        V.noise(n, at + d); V.until(at + d + long * 3);
      }
      const V = bed.voice({ x, g: 0.014, wet: 1.2 }), q = V.gain(0, V.out);
      q.gain.setValueAtTime(0, at + 0.2); q.gain.linearRampToValueAtTime(1, at + 0.22); q.gain.setTargetAtTime(0, at + 0.22, 0.4);
      V.osc('sine', tone(15), q, at + 0.2); V.until(at + 2.4);
    };
    LOUD.shutter = 1.6; APART.shutter = 0.2;
  }

  Dock.add({
    id: 'photo', order: 4, label: 'Modo foto', click: () => P.open(),
    icon: '<path d="M4.6 8.1h3L9 5.8h6l1.4 2.3h3A1.6 1.6 0 0 1 21 9.7v7.9a1.6 1.6 0 0 1-1.6 1.6H4.6A1.6 1.6 0 0 1 3 17.6V9.7a1.6 1.6 0 0 1 1.6-1.6Z"/><circle cx="12" cy="13.3" r="3.5"/>'
  });
  return P;
})();
