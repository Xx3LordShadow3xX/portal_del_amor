/* ========================================
   ENGINE / COMPOSER

   A scene is an ordered list of small layer functions:

       (fb, t, S) => { ...draw into fb... }

   Each one paints a single thing (sky, far ridge, snow...) over what is
   already there. S is the scene's own state; it is created when the theme
   starts and thrown away when it stops.

   Three kinds of layer:
     { name, draw }           runs every frame
     { name, draw, fps: 20 }  runs 20 times a second into its own buffer, which
                              is laid over the frame every time (slow, soft things)
     { name, bake }           runs once per screen size (mountains, buildings)
   ======================================== */

(function (root) {
  const WOL = root.WOL;
  const { FrameBuffer } = WOL;

  const themes = {};

  class Scene {
    constructor(theme, S) {
      this.theme = theme; this.S = S;
      this.layers = theme.layers.map(l => {
        const x = { def: l, ms: 0, every: l.fps ? 1 / l.fps : 0, next: 0 };
        if (l.bake || l.fps) x.own = new FrameBuffer(S.cols, S.rows, S.atlas);
        if (l.bake) l.bake(x.own, S);
        return x;
      });
    }
    run(fb, t) {
      const S = this.S;
      let redrawn = false;
      for (const x of this.layers) {
        const start = performance.now(), l = x.def;
        if (l.when && !l.when(S)) { x.ms *= 0.95; continue; }
        if (l.bake) {
          fb.blit(x.own, 0, 0, l.blit);
        } else if (x.every) {
          // One slow layer per frame, so their costs do not land together
          if (t >= x.next && (!redrawn || !x.next || t - x.next > 0.08)) {
            x.own.clear(); l.draw(x.own, t, S); x.next = Math.max(t, x.next + x.every) || 1e-6; redrawn = true;
          }
          fb.blit(x.own, 0, 0, l.blit);
        } else {
          l.draw(fb, t, S);
        }
        x.ms += (performance.now() - start - x.ms) * 0.05;
      }
      return fb;
    }
    // Average milliseconds per layer, for tuning
    timings() {
      return Object.fromEntries(this.layers.map(x => [x.def.name, +x.ms.toFixed(2)]));
    }
  }

  function defineTheme(id, theme) { theme.id = id; themes[id] = theme; }

  Object.assign(WOL, { Scene, defineTheme, themes });
})(window);
