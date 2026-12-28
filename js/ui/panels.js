/* ========================================
   UI / PANELS
   One large pane of glass for everything that needs room: the shop, the
   wardrobe, her progress. One is open at a time. While it is, the letter and
   the buttons step aside and the weather goes on behind it.

     Panels.define('shop', {
       title: 'Tiendita',
       size: 'wide',                  // 'wide' (default) | 'large' | 'small'
       build(body, panel) { ... },    // once, before it opens for the first time. body is an empty <div>
       open(body, details) { ... },   // every time
       close() { ... },
       outside() { ... },             // a click beside it; without this it closes
       update(dt, S) { ... }          // every frame while open, on the clock of the stage: no timers needed
     });
     Panels.open('shop', details)   Panels.close()   Panels.current -> id or null
     Panels.onChange = fn(id | null)

   Panels.open(id, { side: true }): narrow, on the right; what happens on the left stays
   to be seen, and Panels.room() says where the middle of that is (0..1).

   Closes with Escape, the round button, or a click beside it. The keyboard
   stays inside while it is open, and goes back to where it was afterwards.
   Styles: css/panels.css. The classes there (.pill, .chip, .tabs, .grid,
   .field, .hint) keep everything in one language.
   ======================================== */

const Panels = (function () {
  const P = { current: null, onChange: null };
  const all = {};
  let el = null, from = null, timer = 0;

  P.define = function (id, o) {
    const p = all[id] = Object.assign({ id, size: 'wide' }, o);
    p.body = null;
    return P;
  };

  function make() {
    el = {};
    el.box = document.createElement('section');
    el.box.className = 'panel'; el.box.dataset.ui = ''; el.box.inert = true;
    el.box.setAttribute('role', 'dialog'); el.box.setAttribute('aria-modal', 'true'); el.box.setAttribute('aria-labelledby', 'panelTitle');
    el.box.innerHTML = '<header class="panel-head"><h2 class="panel-title" id="panelTitle"></h2><span class="panel-hearts" aria-label="Corazones"><i aria-hidden="true">♥\uFE0E</i><b></b></span>' +
      '<button class="round panel-close" type="button" aria-label="Cerrar" title="Cerrar"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6.5 6.5 11 11M17.5 6.5l-11 11"/></svg></button></header><div class="panel-body"></div>';
    document.body.append(el.box);
    el.title = el.box.querySelector('.panel-title'); el.inside = el.box.querySelector('.panel-body'); el.count = el.box.querySelector('.panel-hearts b');
    el.box.querySelector('.panel-close').addEventListener('click', () => P.close());
    const hearts = () => { el.count.textContent = GameState.hearts.toLocaleString('es'); };
    GameState.on('hearts', hearts); hearts();
    Shell.pane({ el: el.box, name: 'panel', radius: 28, alpha: () => Shell.value('panel') }, [-0.07, -0.09, -0.04], 0.2);
  }

  P.name = text => { el.title.textContent = text; };
  P.room = () => el && el.box.hasAttribute('data-side') ? el.box.offsetLeft / 2 / innerWidth : 0.5;

  P.open = function (id, details) {
    const p = all[id];
    if (!p || !el) return false;
    if (P.current === id) return true;
    if (P.current) leave(); else from = document.activeElement;
    if (!p.body) {
      p.body = document.createElement('div'); p.body.className = 'panel-page ' + id;
      el.inside.append(p.body);
      try { p.build(p.body, p); } catch (e) { console.error('The panel "' + id + '" could not be built.', e); p.body.remove(); p.body = null; if (P.current) P.close(); return false; }
    }
    for (const k in all) if (all[k].body) all[k].body.hidden = all[k] !== p;
    P.current = id;
    el.title.textContent = p.title; el.box.dataset.size = p.size; el.box.toggleAttribute('data-side', !!(details && details.side));
    clearTimeout(timer);
    el.box.style.visibility = 'visible'; el.box.inert = false;
    if (WeatherMenu.toggle) WeatherMenu.toggle(false);
    LoveNotes.close(true);
    Shell.busy.add('panel');
    Shell.fade('panel', 1, 300);
    if (p.open) p.open(p.body, details);
    el.inside.scrollTop = 0;
    el.box.querySelector('.panel-close').focus({ preventScroll: true });
    if (P.onChange) P.onChange(id);
    return true;
  };

  function leave() {
    const p = all[P.current];
    P.current = null;
    if (p && p.close) try { p.close(); } catch (e) { console.error(e); }
  }

  P.close = function () {
    if (!P.current) return;
    leave();
    el.box.inert = true;
    Shell.busy.delete('panel');
    Shell.fade('panel', 0, 220);
    timer = setTimeout(() => { el.box.style.visibility = ''; }, 260);
    if (from && from.focus && from !== document.body) setTimeout(() => { if (!P.current && from.isConnected) from.focus({ preventScroll: true }); }, 240);
    if (P.onChange) P.onChange(null);
  };

  function keys(e) {
    if (!P.current) return;
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); P.close(); return; }
    if (e.key !== 'Tab') return;
    const stops = Array.from(el.box.querySelectorAll('button, input, select, textarea, a[href], [tabindex="0"]')).filter(n => !n.disabled && n.offsetParent !== null);
    if (!stops.length) return;
    const first = stops[0], last = stops[stops.length - 1], at = document.activeElement;
    if (!el.box.contains(at)) { e.preventDefault(); first.focus(); }
    else if (e.shiftKey && at === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && at === last) { e.preventDefault(); first.focus(); }
  }

  P.init = function () {
    make();
    document.addEventListener('keydown', keys, true);
    let shown = -1;
    Weather.overlays.push({
      update(S) {
        const a = Shell.value('panel');
        if (a !== shown) { shown = a; el.box.style.opacity = a; }
        const p = all[P.current];
        if (p && p.update) p.update(S.dt, S);
      },
      // Beside the panel is outside. The scene does not hear this click
      click() { if (!P.current) return false; const p = all[P.current]; if (p.outside) { if (p.outside()) return true; } P.close(); return true; }
    });
    return P;
  };

  return P;
})();
