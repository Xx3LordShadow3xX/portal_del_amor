/* ========================================
   PAINT / DRAWINGS
   "Para colorear": lines on white paper, she brings the colours. The lines lie over the paint and
   the bucket stops at them. In points of the picture, see SIZES in gallery.js.

     WOL.Drawings.list           [{ id, name, s: size }]
     WOL.Drawings.get(id, z)     the lines alone, z pixels per point
     WOL.Drawings.walls(id)      for every point, how much of a line is there: 0 to 1

   A new one: D('id', 'Nombre', 'wide' | 'tall' | 'square', B => { ... }).
     B.s(path)  a closed shape: it hides the lines behind it     B.l(path)  only a line     B.o(x, y, rx, ry, turn)  an oval
     B.e(...)   an oval that is only a line                       B.dot(x, y, r)  a full dot
   Whatever is in front comes last. Leave areas large enough for a finger: about four points.
   ======================================== */

(function (root) {
  const WOL = root.WOL, N = WOL.Drawings = { list: [] }, all = {}, kept = new Map(), INK = '#4a2436', TAU = Math.PI * 2;
  const D = (id, name, s, fn) => { all[id] = { s, fn }; N.list.push({ id, name, s }); };
  function brush(c) {
    const B = { c }, line = () => { c.strokeStyle = INK; c.stroke(B.p); }, out = () => { c.globalCompositeOperation = 'destination-out'; c.fill(B.p); c.globalCompositeOperation = 'source-over'; }, oval = (x, y, rx, ry, t) => { B.p = new Path2D(); B.p.ellipse(x, y, rx, ry, t || 0, 0, TAU); };
    B.s = p => { B.p = new Path2D(p); out(); line(); }; B.l = p => { B.p = new Path2D(p); line(); }; B.o = (x, y, rx, ry, t) => { oval(x, y, rx, ry, t); out(); line(); }; B.e = (x, y, rx, ry, t) => { oval(x, y, rx, ry, t); line(); }; B.dot = (x, y, r) => { oval(x, y, r, r); c.fillStyle = INK; c.fill(B.p); };
    B.at = (x, y, t, k, fn) => { c.save(); c.translate(x, y); c.rotate(t || 0); c.scale(k || 1, k || 1); c.lineWidth /= k || 1; fn(); c.restore(); };
    // A flower with n petals, a leaf, a heart, a cloud
    B.flower = (x, y, r, n, t) => { for (let i = 0; i < n; i++) { const a = (t || 0) + i / n * TAU; B.o(x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.62, r * 0.42, r * Math.min(0.36, 1.7 / n), a); } B.o(x, y, r * 0.3, r * 0.3); };
    B.leaf = (x, y, l, t) => B.at(x, y, t, 1, () => { B.s(`M0 0Q${l * 0.4} ${-l * 0.42} ${l} 0Q${l * 0.4} ${l * 0.42} 0 0Z`); B.l(`M0 0L${l * 0.7} 0`); });
    B.heart = (x, y, r, t) => B.at(x, y, t, r / 10, () => B.s('M0 9C-14 -1 -9 -10 -4 -9C-1 -9 0 -6 0 -4C0 -6 1 -9 4 -9C9 -10 14 -1 0 9Z'));
    B.cloud = (x, y, k) => B.at(x, y, 0, k, () => B.s('M-13 5C-18 5 -18 -2 -12 -2C-12 -8 -4 -10 -1 -6C3 -11 11 -8 10 -2C16 -3 17 5 11 5Z'));
    return B;
  }

  D('gatica', 'Gatica', 'square', B => {
    B.l('M0 70L84 70'); B.l('M11 52L13 70'); B.leaf(13, 66, 9, -0.7); B.flower(11, 52, 9, 6, 0.2); B.heart(75, 22, 4.500, 0.2); B.heart(9, 20, 3.600, -0.2);
    B.s('M54 72C70 75 81 65 77 53C75 47 68 48 69 54C71 62 65 66 55 64Z'); B.s('M27 74C21 58 28 44 42 44C56 44 63 58 57 74Z'); B.s('M37 74C34 66 36 62 42 62C48 62 50 66 47 74Z'); B.l('M42 66L42 74'); B.o(33, 73, 6.5, 3.6); B.o(51, 73, 6.5, 3.6);
    B.s('M23 27L21 8L34 15C39 13 45 13 50 15L63 8L61 27C65 40 55 48 42 48C29 48 19 40 23 27Z'); B.l('M25.500 14.500L27 21L31 17.500'); B.l('M58.500 14.500L57 21L53 17.500'); B.l('M38 14.500L38.500 20M42 14L42 21M46 14.500L45.500 20');
    B.o(33, 31, 4.2, 4.8); B.o(51, 31, 4.2, 4.8); B.dot(33.500, 31.500, 2); B.dot(50.500, 31.500, 2); B.s('M40 37.500L44 37.500L42 40Z'); B.l('M42 40C42 43 37 44 36 41.500M42 40C42 43 47 44 48 41.500'); B.l('M27 37L17 35M27 40L18 42M57 37L67 35M57 40L66 42');
    B.s('M42 50L33 45.500L33 55.500Z'); B.s('M42 50L51 45.500L51 55.500Z'); B.o(42, 50.500, 2.8, 2.8);
  });
  D('perrita', 'Perrita', 'square', B => {
    B.l('M0 72C20 69 64 69 84 72'); B.cloud(15, 14, 0.8); B.cloud(70, 11, 0.7);
    B.s('M59 62C70 62 78 52 73 44C70 40 67 43 68 47C66 45 63 47 64 50C61 49 58 53 59 62Z'); B.s('M26 76C20 62 26 48 42 48C58 48 64 62 58 76Z'); B.s('M34 58C36 62 39 60 42 63C45 60 48 62 50 58C52 66 49 76 42 76C35 76 32 66 34 58Z'); B.o(31, 75, 7, 4); B.o(53, 75, 7, 4); B.l('M29 73L29 77M33 73L33 77M51 73L51 77M55 73L55 77');
    B.s('M24 29C22 14 32 9 42 9C52 9 62 14 60 29C63 43 53 51 42 51C31 51 21 43 24 29Z'); B.s('M27 15C15 11 10 24 14 38C16 45 23 42 24 34C25 27 25 21 27 15Z'); B.s('M57 15C69 11 74 24 70 38C68 45 61 42 60 34C59 27 59 21 57 15Z'); B.l('M36 10C37 14 34 16 36 19M42 9C44 13 40 15 42 19M48 10C47 14 50 16 48 19');
    B.o(42, 39, 10, 8); B.o(34, 28, 3, 3.6); B.o(50, 28, 3, 3.6); B.dot(34.300, 28.500, 1.6); B.dot(49.700, 28.500, 1.6); B.s('M38 34.500C38 32 46 32 46 34.500C46 37 43 38.500 42 38.500C41 38.500 38 37 38 34.500Z'); B.s('M39.500 42.500L44.500 42.500C45 48 39 48 39.500 42.500Z'); B.l('M35 41C37 44 41 43 42 39.500C43 43 47 44 49 41'); B.s('M28 49C36 55 48 55 56 49L55 54C48 59 36 59 29 54Z'); B.heart(42, 59, 4.6);
  });
  D('cabana', 'Cabaña en la nieve', 'wide', B => {
    B.o(90, 13, 7, 7); for (const [x, y] of [[8, 9], [28, 6], [47, 11], [72, 7], [102, 27], [66, 20]]) { B.l(`M${x - 2} ${y}L${x + 2} ${y}M${x} ${y - 2}L${x} ${y + 2}`); } B.l('M0 38L16 20L26 31L36 22L46 34'); B.l('M76 36L90 25L108 38'); B.l('M12 25L16 27L20 24M33 25L36 27L39 26');
    const pine = (x, y, k) => B.at(x, y, 0, k, () => { B.s('M-2 0L-2 6L2 6L2 0Z'); B.s('M0 -17L12 1L-12 1Z'); B.s('M0 -25L10 -9L-10 -9Z'); B.s('M0 -32L7 -19L-7 -19Z'); }); pine(13, 48, 0.8); pine(97, 50, 0.95); pine(83, 45, 0.6);
    B.s('M61 26L61 14L68 14L68 30Z'); B.s('M59 14L70 14L70 11L59 11Z'); B.l('M64 8C60 5 67 3 64 -1'); B.s('M33 34L75 34L75 58L33 58Z'); B.l('M33 42L75 42M33 50L75 50'); B.s('M27 38L54 17L81 38L77 41L54 24L31 41Z'); B.s('M29 37C31 31 47 16 54 15C61 16 77 31 80 37C75 36 72 33 69 32C66 33 62 28 59 27C56 28 52 24 49 27C45 26 42 32 38 31C35 35 32 34 29 37Z');
    B.s('M48 58L48 44C48 39 60 39 60 44L60 58Z'); B.dot(57.500, 51, 0.8); B.heart(54, 47, 3); B.s('M37 43L45 43L45 51L37 51Z'); B.l('M41 43L41 51M37 47L45 47'); B.s('M63 43L71 43L71 51L63 51Z'); B.l('M67 43L67 51M63 47L71 47');
    B.s('M-2 60C18 53 38 58 54 58C74 57 92 53 110 60L110 74L-2 74Z'); B.l('M50 59C46 63 50 66 42 72M59 59C62 63 58 67 66 72'); B.o(24, 63, 6, 5.500); B.o(24, 54.500, 4, 4); B.dot(22.700, 54, 0.6); B.dot(25.300, 54, 0.6); B.l('M20 58L28 58M18 61L13 57M30 61L35 57');
  });
  D('velero', 'Velero', 'wide', B => {
    B.e(88, 16, 9, 9); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; B.l(`M${88 + Math.cos(a) * 11.500} ${16 + Math.sin(a) * 11.500}L${88 + Math.cos(a) * 14.500} ${16 + Math.sin(a) * 14.500}`); } B.cloud(20, 14, 0.95); B.l('M26 27C28 25 29 25 30 27C31 25 32 25 34 27M12 36C14 34 15 34 16 36C17 34 18 34 20 36'); B.l('M0 45L33 45M76 45L108 45'); B.s('M86 45C90 38 95 40 97 37C101 41 105 40 110 45Z');
    B.s('M53 9L55 9L55 50L53 50Z'); B.s('M57 12C68 22 74 34 74 45L57 45Z'); B.l('M57 24L65 24M57 34L71 34'); B.s('M51 16C42 27 37 36 35 45L51 45Z'); B.heart(47, 38, 3.6); B.s('M54 9L54 4L63 6.500Z'); B.s('M30 49L78 49C76 59 70 62 65 62L42 62C36 62 32 57 30 49Z'); B.l('M31.500 53L77 53'); for (const x of [45, 54, 63]) B.o(x, 57.500, 2, 2);
    B.s('M-2 60C4 55 10 55 16 60C22 65 28 65 34 60C40 55 46 55 52 60C58 65 64 65 70 60C76 55 82 55 88 60C94 65 100 65 110 60L110 74L-2 74Z'); B.l('M-2 67C4 63 10 63 16 67C22 71 28 71 34 67C40 63 46 63 52 67C58 71 64 71 70 67C76 63 82 63 88 67C94 71 100 71 110 67');
  });
  D('cerezo', 'Pajarito en el cerezo', 'wide', B => {
    B.s('M-2 60C20 58 34 50 50 47C70 43 88 34 110 14L110 21C92 39 74 48 53 52C36 55 22 64 -2 67Z'); B.s('M66 45C68 36 72 30 80 24L82 26C76 33 73 38 72 43Z'); B.s('M28 54C24 46 20 42 13 38L14 36C22 39 28 45 33 52Z'); for (const [x, y, l, t] of [[93, 32, 9, 0.7], [44, 54, 9, 1.2], [60, 50, 8, 1.8]]) B.leaf(x, y, l, t);
    for (const [x, y, r, t] of [[82, 20, 9, 0.2], [12, 33, 8.500, 0.6], [99, 17, 8, 1], [66, 58, 8, 0.4], [20, 61, 8, 0.1], [90, 46, 6.500, 0.8], [36, 63, 5.500, 0.5]]) B.flower(x, y, r, 5, t);
    B.s('M53 34L68 27L69 32L58 39Z'); B.s('M33 28C33 18 48 16 52 25C56 30 60 32 60 36C56 47 34 48 33 34Z'); B.s('M41 31C48 28 56 32 57 37C52 41 42 40 41 31Z'); B.l('M46 33C48 36 51 37 54 36'); B.s('M33 26L26 29L33 31Z'); B.dot(38, 26, 1.3); B.l('M44 44L43 49M50 43.500L50 48'); for (const [x, y, t] of [[20, 12, 0.5], [52, 9, 2], [102, 58, 1], [78, 64, 2.600]]) B.o(x, y, 3.4, 2, t);
  });
  D('girasoles', 'Girasoles', 'tall', B => {
    B.l('M0 80L72 80'); const sun = (x, y, r, t) => { for (let i = 0; i < 12; i++) { const a = t + i / 12 * TAU; B.at(x, y, a, 1, () => B.s(`M${r * 0.42} ${-r * 0.17}Q${r * 0.8} ${-r * 0.32} ${r * 1.08} 0Q${r * 0.8} ${r * 0.32} ${r * 0.42} ${r * 0.17}Z`)); } B.o(x, y, r * 0.5, r * 0.5); B.e(x, y, r * 0.26, r * 0.26); };
    B.l('M35 60C32 48 24 42 19 34M37 60C37 44 38 36 38 26M39 60C44 50 50 46 54 41'); B.leaf(29, 47, 10, 2.700); B.leaf(38, 45, 10, -0.5); B.leaf(45, 53, 11, 0.1); sun(17, 28, 14, 0.1); sun(54, 36, 13.500, 0.3); sun(37, 15, 13.500, 0.2);
    B.s('M23 58L49 58C48 63 55 68 54 77C53 86 47 89 36 89C25 89 19 86 18 77C17 68 24 63 23 58Z'); B.s('M21 55L51 55L51 60L21 60Z'); B.l('M19 71C26 74 46 74 53 71M19 82C26 85 46 85 53 82'); B.heart(36, 78, 4.4); B.s('M59 88C57 84 60 80 64 81C68 80 71 84 69 88C67 91 61 91 59 88Z'); B.l('M64 81L65 77');
  });
  D('globo', 'Globo', 'tall', B => {
    B.cloud(13, 18, 0.72); B.cloud(60, 58, 0.75); B.cloud(12, 60, 0.62); B.s('M29 50L43 50L41 58L31 58Z'); B.s('M9 28C9 12 21 4 36 4C51 4 63 12 63 28C63 40 50 47 44 53L28 53C22 47 9 40 9 28Z'); B.l('M28 53C18 40 16 16 36 4C56 16 54 40 44 53'); B.l('M10 23C22 28 50 28 62 23M12 36C22 41 50 41 60 36'); B.heart(36, 31, 9);
    B.l('M29 53L31 65M43 53L41 65M36 53L36 60'); B.o(33, 62, 2.8, 2.8); B.o(39, 61.500, 3, 3); B.s('M29 65L43 65L41.500 75L30.500 75Z'); B.l('M29.500 68.500L42.500 68.500M30 72L42 72'); B.s('M-2 86C10 76 24 78 34 84C46 76 62 76 74 84L74 98L-2 98Z'); B.l('M34 84C40 88 48 90 54 97'); for (const [x, y] of [[8, 88], [20, 91], [62, 88]]) B.flower(x, y, 4.800, 5, 0.3);
  });
  D('koi', 'Peces koi', 'square', B => {
    B.e(42, 42, 40, 40); const koi = t => B.at(42, 42, t, 1, () => { B.s('M-20 -14C-27 -19 -31 -14 -33 -6C-29 -9 -27 -7 -23 -4Z'); B.s('M-22 -5C-28 -1 -28 6 -24 11C-22 6 -20 3 -18 -1Z'); B.s('M-4 -26C-6 -33 0 -36 6 -34C5 -30 4 -28 2 -25Z'); B.s('M0 -13C0 -7 6 -4 10 -6C9 -10 7 -13 5 -15Z'); B.s('M-23 -5C-24 -20 -10 -28 6 -26C16 -25 22 -19 22 -14C20 -11 12 -11 5 -13C-6 -16 -14 -13 -18 -2Z'); B.l('M10 -25C8 -20 9 -15 11 -12'); B.dot(16, -19, 1.200); B.l('M-12 -21C-10 -18 -11 -15 -13 -12M-4 -25C-2 -21 -3 -17 -5 -14'); B.l('M21 -14L25 -12M20 -12L22 -9'); }); koi(0); koi(Math.PI);
    B.s('M42 42L46 34C52 36 52 47 44 49C36 51 32 44 35 38C37 35 40 34 42 34Z'); B.flower(42, 42, 6, 6, 0.3); B.s('M66 68L63 60C70 55 79 60 77 68C74 76 63 76 60 69Z'); B.s('M17 16L21 23C14 28 6 23 7 15C10 8 20 8 23 14Z');
  });
  D('mariposa', 'Mariposa', 'wide', B => {
    for (const s of [1, -1]) B.at(54, 36, 0, 1, () => { B.c.scale(s, 1); B.s('M3 4C16 0 36 6 37 18C37 29 26 34 18 29C10 25 5 14 3 4Z'); B.s('M3 2C6 -16 24 -34 42 -31C52 -28 47 -8 37 2C28 9 12 8 3 2Z'); B.l('M8 0C12 -12 24 -25 38 -26C43 -23 39 -9 32 -1C26 5 15 4 8 0Z'); B.o(28, -13, 6, 7, 0.6); B.o(17, -4, 3.4, 4.500, 0.6); B.o(38, -22, 2.4, 2.4); B.o(22, 17, 6, 5.500, 0.5); B.o(31, 21, 2.300, 2.300); B.l('M1 -14C4 -22 8 -27 13 -28'); B.o(14, -28.500, 1.700, 1.700); });
    B.s('M54 22C58 24 58 38 57 46C56 54 55 58 54 58C53 58 52 54 51 46C50 38 50 24 54 22Z'); B.l('M51 33L57 33M51 39L57 39M51.500 45L56.500 45'); B.o(54, 20, 4, 4); B.dot(52.600, 19.500, 0.700); B.dot(55.400, 19.500, 0.700); for (const [x, y, r, t] of [[7, 61, 8, 0], [101, 61, 8, 0.4], [25, 67, 6, 0.2], [84, 67, 6, 0.7]]) B.flower(x, y, r, 6, t); B.heart(54, 66, 4.200);
  });
  D('cupcake', 'Pastelito', 'tall', B => {
    for (const [x, y, r, t] of [[10, 16, 4, -0.3], [62, 20, 4.500, 0.3], [7, 36, 3.6, 0.2], [66, 39, 3.600, -0.2]]) B.heart(x, y, r, t); B.o(36, 88, 32, 6); B.s('M14 57L58 57L51 88C44 91 28 91 21 88Z'); B.l('M22 58L27 89M31 58L33 90M41 58L39 90M50 58L45 89');
    B.s('M13 60C5 57 8 47 16 48C14 42 22 38 26 41C24 33 48 33 46 41C50 38 58 42 56 48C64 47 67 57 59 60C54 64 50 58 45 61C40 65 34 59 29 61C23 64 18 58 13 60Z'); B.s('M19 48C15 42 21 36 27 38C23 30 34 28 36 21C40 27 50 30 45 38C51 36 57 42 53 48C47 53 26 53 19 48Z'); B.l('M27 38C33 42 40 42 45 38M31 31C35 33 39 33 42 31'); B.o(36, 17, 6, 6); B.l('M36 11C36 6 40 3 45 3'); B.leaf(43, 4, 9, 0.500); B.l('M33 15C33.500 14 34.500 13.500 35.500 13.500'); for (const [x, y, t] of [[23, 46, 0.6], [32, 47, -0.5], [42, 46, 0.8], [50, 45, -0.4], [28, 55, 0.3], [40, 56, -0.7], [52, 54, 0.4], [17, 54, -0.3]]) B.o(x, y, 2.300, 1.100, t);
  });
  D('mandala', 'Mandala', 'square', B => {
    const ring = (n, t, fn) => { for (let i = 0; i < n; i++) B.at(42, 42, t + i / n * TAU, 1, fn); }; B.e(42, 42, 40.500, 40.500); ring(8, TAU / 16, () => { B.s('M22 -7C32 -13 40 -8 40 0C40 8 32 13 22 7Z'); B.o(33, 0, 3.6, 3.600); }); ring(8, 0, () => B.at(31, 0, Math.PI / 2, 1, () => B.heart(0, 0, 7.500))); B.o(42, 42, 25, 25); ring(12, 0, () => B.s('M12 0C15 -7 21 -6 24 0C21 6 15 7 12 0Z')); B.o(42, 42, 14, 14); ring(8, TAU / 16, () => B.s('M3 0C6 -5.500 11 -4 13 0C11 4 6 5.500 3 0Z')); B.o(42, 42, 4.500, 4.500);
  });
  D('luna', 'Luna dormida', 'tall', B => {
    const star = (x, y, r, t) => { let p = ''; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (t || 0) + i / 10 * TAU, q = i & 1 ? r * 0.5 : r; p += (i ? 'L' : 'M') + (x + Math.cos(a) * q).toFixed(2) + ' ' + (y + Math.sin(a) * q).toFixed(2); } B.s(p + 'Z'); };
    B.l('M13 0L13 5M58 0L58 9M66 0L66 30M6 0L6 34'); star(13, 12, 6.500, 0.1); star(58, 15, 6.500, -0.1); star(66, 35, 5, 0.2); star(6, 39, 5, 0);
    B.s('M42 10C22 12 12 26 13 42C14 60 30 70 50 65C40 62 34 54 34 48L29 45L34 41C33 28 36 18 42 10Z'); B.l('M21 38C23 41 27 41 29 38'); B.l('M22 40L20.500 42M25 41L25 43M28 40L29.500 42'); B.l('M26 52C28 54 31 54 33 52'); B.o(21, 48, 3, 2.200); B.s('M41 11C32 10 22 14 17 25C23 22 34 21 38 20C38 16 39 13 41 11Z'); B.o(47, 14, 3.6, 3.6); B.l('M41 11L45 12.500'); B.l('M22 21C25 17 31 14 36 13');
    B.cloud(16, 76, 1.150); B.cloud(55, 74, 1.200); B.cloud(36, 85, 1.700); B.l('M46 36L51 36L46 42L51 42M54 25L61 25L54 33L61 33');
  });

  // The one he leaves for her on the easel (js/ui/story.js). It joins the others once the house is there
  D('casa-sol', 'La casa del sol', 'wide', B => {
    B.e(92, 13, 7, 7); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; B.l(`M${92 + Math.cos(a) * 9.500} ${13 + Math.sin(a) * 9.500}L${92 + Math.cos(a) * 12.500} ${13 + Math.sin(a) * 12.500}`); } B.cloud(18, 11, 0.85); B.cloud(46, 7, 0.5); B.l('M0 47C6 41 11 41 15 44M84 45C92 38 100 40 108 46');
    // Smoke with a heart in it, the chimney, the little tower
    B.heart(72, 5, 3.2, 0.2); B.s('M64 24L64 12L71 12L71 26Z'); B.s('M62.500 12L72.500 12L72.500 9.500L62.500 9.500Z'); B.s('M15 32L31 32L31 60L15 60Z'); B.s('M11 33L23 16L35 33Z'); B.o(23, 41, 4, 4); B.l('M23 37L23 45M19 41L27 41');
    B.s('M31 35L80 35L80 60L31 60Z'); B.s('M26 36L35 19L76 19L85 36Z'); B.l('M36 24C37.500 26 39 26 40.500 24M48 24C49.500 26 51 26 52.500 24M60 24C61.500 26 63 26 64.500 24M42 30C43.500 32 45 32 46.500 30M54 30C55.500 32 57 32 58.500 30M66 30C67.500 32 69 32 70.500 30');
    B.s('M50 60L50 46C50 40 62 40 62 46L62 60Z'); B.heart(56, 49.500, 2.8); B.dot(59.800, 53.500, 0.8); for (const x of [36, 67]) { B.s(`M${x} 42L${x + 9} 42L${x + 9} 51L${x} 51Z`); B.l(`M${x + 4.500} 42L${x + 4.500} 51M${x} 46.500L${x + 9} 46.500`); B.s(`M${x - 1} 51L${x + 10} 51L${x + 9} 54L${x} 54Z`); }
    B.s('M-2 61C18 57 38 60 56 60C76 60 92 57 110 61L110 74L-2 74Z'); B.l('M50 60C48 64 45 67 40 72M62 60C64 64 67 67 72 72'); B.s('M90 60C86 54 90 50 93 51C94 45 101 45 102 51C106 51 108 56 104 60Z'); B.o(94, 55, 1.5, 1.5); B.o(100, 54, 1.5, 1.5); for (const [x, y, r, t] of [[10, 65, 5.500, 0.2], [25, 67, 4.600, 0.7], [84, 67, 5.200, 0.4], [99, 68, 4.400, 0.9]]) B.flower(x, y, r, 5, t);
  });
  // Where its roof and its door are, in points: [x0, y0, x1, y1]
  N.HOUSE = { roof: [38, 21, 73, 34], door: [52, 45, 60, 58] };
  const every = N.list; Object.defineProperty(N, 'list', { get: () => every.filter(q => q.id !== 'casa-sol' || !WOL.Story || WOL.Story.has('sol')) });

  N.has = id => !!all[id]; N.sizeOf = id => all[id].s;
  N.get = function (id, z) {
    const key = id + z; if (kept.has(key)) return kept.get(key); const [w, h] = WOL.Paintings.SIZES[all[id].s], c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: z === 1 }); c.width = Math.round(w * z); c.height = Math.round(h * z); g.scale(z, z); g.lineCap = g.lineJoin = 'round'; g.lineWidth = z === 1 ? 1.25 : 1.05; all[id].fn(brush(g)); kept.set(key, c); if (kept.size > 26) kept.delete(kept.keys().next().value); return c;
  };
  N.walls = function (id) { const c = N.get(id, 1), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, o = new Float32Array(c.width * c.height); for (let i = 0; i < o.length; i++) o[i] = d[i * 4 + 3] / 255; return o; };
})(window);
