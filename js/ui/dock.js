/* ========================================
   UI / DOCK
   A strip of glass above the weather button: her hearts, and the doors to
   everything there is to do. It lies where the weather menu opens, a place
   every scene keeps free, and makes room for the menu when that is needed.

     Dock.add({ id: 'shop', label: 'Tiendita', icon: '<path d="..."/>', order: 2, click() {} })
        icon: inside of a 24 x 24 svg, lines like the other buttons (class="solid" fills)
        story: 'casa'   it is only there once this chapter is open (js/data/story.js)
     Dock.say('Encontraste a Gato', 8)     a line with hearts that rises and fades. GameState.reward()
                                           and earn({ say }) do this by themselves
     Dock.button(id)                       the element, for example to give it an aria-pressed
   ======================================== */

const Dock = (function () {
  const D = {};
  const items = [];
  let el = null, seen = null, waiting = [], free = 0;

  function draw() {
    if (!el) return;
    items.sort((a, b) => (a.order || 9) - (b.order || 9));
    items.forEach(it => {
      if (!it.el) {
        const b = it.el = document.createElement('button');
        b.type = 'button'; b.className = 'dock-button'; b.id = 'dock-' + it.id;
        b.setAttribute('aria-label', it.label); b.title = it.label;
        b.innerHTML = it.html || '<svg viewBox="0 0 24 24" aria-hidden="true">' + it.icon + '</svg>';
        b.addEventListener('click', e => it.click(e));
      }
      it.el.hidden = !!it.story && !!WOL.Story && !WOL.Story.has(it.story);
      el.box.append(it.el);
    });
  }
  D.add = function (it) { items.push(it); draw(); return D; };
  D.button = id => { const it = items.find(i => i.id === id); return it ? it.el : null; };

  /* ---------- Hearts that arrive ---------- */

  D.say = function (text, hearts) { if (el) waiting.push({ text, hearts }); };

  function next(S) {
    free -= S.dt;
    if (free > 0 || !waiting.length || document.body.classList.contains('booting') || Shell.holder() === 'photo' || Shell.watching || Shell.value('panel') > 0 && innerWidth < 760) return;   // in photo mode, and under a panel that fills a phone, they wait
    const w = waiting.shift();
    // Several small ones at once become one line
    while (waiting.length && !waiting[0].text && !w.text) w.hearts += waiting.shift().hearts;
    el.toast.classList.remove('up'); void el.toast.offsetWidth;
    el.toast.innerHTML = '';
    if (w.text) { const s = document.createElement('span'); s.textContent = w.text; el.toast.append(s); }
    if (w.hearts) { const b = document.createElement('b'); b.textContent = '+' + w.hearts + ' ♥\uFE0E'; el.toast.append(b); }
    el.toast.classList.add('up');
    free = w.text ? 2.6 : 1.1;
  }

  function hearts(d) {
    const n = GameState.hearts;
    el.count.textContent = n > 9999 ? (n / 1000).toFixed(n > 99999 ? 0 : 1).replace('.', ',') + ' k' : n;
    if (d && d.change > 0 && !d.quiet) { D.say(d.say || '', d.change); el.count.parentNode.classList.remove('beat'); void el.count.offsetWidth; el.count.parentNode.classList.add('beat'); }
  }

  D.init = function () {
    el = { box: document.createElement('nav'), toast: document.createElement('p') };
    el.box.className = 'dock'; el.box.id = 'dock'; el.box.dataset.ui = ''; el.box.setAttribute('aria-label', 'Cosas para hacer');
    el.toast.className = 'dock-toast'; el.toast.setAttribute('role', 'status');
    document.body.append(el.box, el.toast);
    // In the cabin the sound button stands right beside it (css/cabin.css), so its width is told to the page
    if (window.ResizeObserver) new ResizeObserver(() => document.documentElement.style.setProperty('--dock-w', el.box.offsetWidth + 'px')).observe(el.box);
    D.add({ id: 'hearts', order: 0, label: 'Mis corazones y mi progreso', html: '<i aria-hidden="true">♥\uFE0E</i><b id="heartCount">0</b>', click: () => Panels.open('progress') });
    el.count = document.getElementById('heartCount');
    if (WOL.Story) WOL.Story.on(draw); GameState.on('hearts', hearts); hearts();
    Shell.pane({ el: el.box, name: 'dock', radius: 25, alpha: Shell.dockOpacity }, [-0.05, -0.06, -0.02], 0.26);
    Weather.overlays.push({
      update(S) {
        const a = Shell.dockOpacity();
        if (a !== seen) { seen = a; el.box.style.opacity = a; el.box.style.visibility = a < 0.01 ? 'hidden' : ''; }
        next(S);
      }
    });
    return D;
  };

  return D;
})();
