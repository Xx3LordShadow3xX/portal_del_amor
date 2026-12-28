/* ========================================
   ENGINE / ITEM ART: the chairs of the dining table, seen from the side
   A chair that stands at the end of a table looks at the table (js/themes/cabin.js,
   `atTable`), and whoever sits down looks at it too. Every chair is drawn looking to
   the RIGHT; the room mirrors it for the other end.

     A new chair for a table: one line in CHAIRS with the id of js/data/items.js.
       wood   the frame        seat   the cushion, or nothing for bare wood
       back   the upholstery of the back, or nothing
       top    'slats' | 'arch' | 'heart' | 'round' | 'iron'     how its back ends
   ======================================== */

(function (root) {
  const WOL = root.WOL, A = WOL.ItemArt, { tone, grad, box, flat, ball, oval, line, bend, heart } = A.brush;

  const CHAIRS = {
    'chair-wood': { wood: '#a56a40', seat: '#d9707e', top: 'slats' },
    'chair-sun': { wood: '#6cb4bd', seat: '#f0d29a', top: 'slats' },
    'chair-heart': { wood: '#cf9256', seat: '#5f8a66', top: 'heart' },
    'chair-spindle': { wood: '#ead9bb', top: 'arch' },
    'chair-woven': { wood: '#4f95c4', seat: '#e0b872', top: 'slats', knob: '#ffcb4a' },
    'chair-velvet': { wood: '#6f4329', seat: '#3f8a78', back: '#3f8a78', top: 'round' },
    'chair-cafe': { wood: '#6fb3a0', seat: '#cf4452', top: 'arch', thin: 1 },
    'chair-mosaic': { wood: '#3f4a5a', seat: '#4fb0bc', top: 'iron', thin: 1 },
    'chair-bent': { wood: '#9c5f3a', seat: '#e8c894', top: 'arch', thin: 1 }
  };

  // The far legs first, then the back, the seat, and the near legs. The back leans away a little
  function chair(c, q) {
    const W = q.wood, l = q.thin ? 4 : 5.4, lean = q.top === 'round' ? 4 : 3;
    line(c, l * 0.85, tone(W, -0.46), [13, 54], [14, 88]); line(c, l * 0.85, tone(W, -0.5), [36, 54], [37, 88]);
    const far = x => x + 6;                                   // the far edge of the back, seen past the near one
    if (q.top === 'slats') {
      line(c, l * 0.8, tone(W, -0.42), [far(8), 52], [far(8 - lean), 6]);
      for (const y of [8, 21, 34]) { c.fillStyle = grad(c, 4, y, 14, y + 8, tone(W, 0.3), tone(W, -0.12)); c.beginPath(); c.moveTo(5.4, y); c.lineTo(12.4, y - 1.5); c.lineTo(12.8, y + 6); c.lineTo(6, y + 8); c.closePath(); c.fill(); }
    } else if (q.top === 'round') {
      c.fillStyle = tone(W, -0.3); c.beginPath(); c.moveTo(6, 52); c.bezierCurveTo(-1, 32, 0, 8, 6, 2); c.bezierCurveTo(14, 2, 17, 22, 15, 52); c.closePath(); c.fill();
      c.fillStyle = grad(c, 6, 6, 18, 40, tone(q.back, 0.45), q.back, tone(q.back, -0.4)); c.beginPath(); c.moveTo(9, 47); c.bezierCurveTo(5, 30, 5, 12, 9, 6); c.bezierCurveTo(19, 12, 19, 34, 16, 47); c.closePath(); c.fill();
    } else if (q.top === 'heart') {
      c.fillStyle = grad(c, 2, 2, 14, 50, tone(W, 0.42), W, tone(W, -0.3)); c.beginPath(); c.moveTo(8, 50); c.lineTo(3, 14); c.quadraticCurveTo(2, 2, 8, 3); c.quadraticCurveTo(13, 1, 13, 12); c.lineTo(14, 50); c.closePath(); c.fill(); oval(c, 8.4, 21, 2.2, 7, tone(W, -0.55));
    } else {
      // Bent wood or iron: two hoops, one behind the other
      for (const [d, k] of [[6, -0.38], [0, 0.1]]) { c.strokeStyle = tone(W, k); c.lineWidth = l * (d ? 0.8 : 1); c.beginPath(); c.moveTo(8 + d, 52); c.bezierCurveTo(3 + d, 30, 2 + d, 12, 5 + d, 4); c.stroke(); }
      line(c, l * 0.9, tone(W, 0.2), [4.6, 4], [11.6, 3]); if (q.top === 'iron') { line(c, 2.6, W, [6, 26], [13, 25]); line(c, 2.6, W, [7, 40], [14, 39]); } else line(c, 2.4, tone(W, -0.1), [9, 50], [8, 8]);
    }
    // Near post of the back and the hind leg are one piece of wood
    if (q.top === 'slats') { line(c, l, tone(W, 0.1), [8 - lean, 4], [8, 54]); if (q.knob) ball(c, 8 - lean, 4, 3.6, 3.6, q.knob); }
    line(c, l, tone(W, 0.06), [8, 52], [4, 92]); line(c, l, tone(W, -0.14), [42, 54], [43.5, 92]); line(c, l * 0.62, tone(W, -0.2), [6, 74], [43, 74]);
    box(c, 4, 50, 42, 7, 3, W, 1.1);
    if (q.seat) { box(c, 7, q.back ? 42 : 44, 39, q.back ? 11 : 8, 4, q.seat, 1.1); flat(c, 12, q.back ? 43.4 : 45, 24, 2, tone(q.seat, 0.5), 1); } else flat(c, 8, 50.6, 32, 2, tone(W, 0.7), 1);
  }
  for (const id in CHAIRS) { const it = Catalog.get(id); if (it) A.part(id + '@side', { w: it.w, h: it.h }, c => chair(c, CHAIRS[id])); }
  A.side = id => A.partOf(id + '@side') ? id + '@side' : '';
})(typeof globalThis !== 'undefined' ? globalThis : this);
