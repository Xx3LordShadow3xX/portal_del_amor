/* ========================================
   ENGINE / COUPLE
   The same two people in every scene. He is a little taller, with broad
   shoulders and short hair; she has long hair and a dress or a coat.

   HOW TO USE IT

     setup:  S.couple = WOL.placeCouple(S, { x: 150, y: 70, scale: 30, pose: 'standing' });
     update: S.couple.update(S.dt);
     layer:  S.couple.reflect(fb, { y: 70, alpha: 0.6 });      // only on water or ice, before draw
             S.couple.draw(fb);

   PLACE   x, y are cells and may have fractions. x is the middle between the
           two, y is the ground line: their soles rest on the top edge of row y.
           scale is his height standing, in square units (1 unit = 1 cell width),
           so he is scale / S.aspect rows tall.
           Move them any time: S.couple.at.x, .at.y, .at.scale. S.couple.tilt
           (radians, clockwise) swings the pair about the ground point.

   OPTIONS of placeCouple (all optional)
     pose      'standing'   where they start, without a transition
     facing    'away'       'away' (seen from behind) | 'front' | 'left' | 'right'
     mirror    false        true puts her on the left and him on the right
     outfit    'summer'     'summer' dress and shirt | 'rain' coats | 'winter' coats,
                            scarves, her hat | 'evening' long gown and suit
     dress     '#hex'       another colour for her dress or coat
     seat      0            height of the seat above y, in units (0.2 of scale is a bench).
                            0 = on the ground. S.couple.seat can be set later; it does
                            not grow by itself with at.scale
     hang      false        legs dangle below the seat (cliff, pier). Happens by
                            itself when the seat is higher than a knee
     only      'he' | 'she'  one of them alone; x is then the middle of that person, and
                            `facing` is where they skate. To part a pair: two of these at
                            pair.at.x -/+ pair.P.gap * scale, and do not draw the pair
     lighting  { body, shade, rim, rimSide, rimPower, warm, glow, ... } see light()

   POSES   S.couple.pose(name, { seconds, look, sit, then })  returns the seconds it takes
     'sitting'           side by side on the seat, her head on his shoulder
     'standing'          side by side, at ease
     'holding-hands'     a little apart, hand in hand
     'leaning-together'  shoulder to shoulder, heads together
     'arm-around'        his arm around her shoulders, hers around his waist
     'kiss'              turned to each other. With the lantern in hand they lean over it
     'holding-lantern'   face to face, both hands on one lantern
     'release'           face to face, arms and faces up, letting go
     'walking'           hand in hand. Steps follow at.x; standing still they walk in place
     'skating'           hand in hand, long glides. Follows at.x in the same way
     'pointing'          his arm around her, one of them points at `at`
     'laughing'          half turned to each other, shaking with laughter
     'feeding'           hugging, looking down, food in the free hands. Throw it with toss()
     'sheltering'        he wraps himself around her, she hides in his chest. He is on the
                         left (mirror: right), so let the wind come from his side
     'flying-kite'       he hugs her from behind, both hold the line that goes to `at`
     'picking-up'        he bends down to the ground between them, she watches
     'running'           hand in hand, the free hand of the one behind holds a line up to `at`
     'skating-close'     like skating, but wrapped around each other
     'hugging'           a long, close hug, her arms around his neck
     'lifting'           the same, but he lifts her off the ground. Lovely with whirl
     'dancing'           waltz hold, small steps. Move at.x and turn whirl slowly
     'gliding'           on skates, arms out for balance   } made for one person alone
     'reaching'          on skates, arms open towards the other } (see only)
     'spiral'            a long glide on one leg, the other stretched out behind (alone)
     'sit-spin'          low on one leg, the other ahead. Spin it with twirl() (alone)
     sit: true  does any of them (not walking, running or skating) without getting up:
                pose('arm-around', { sit: true }), pose('kiss', { sit: true })
     look       'up' | 'each' | 'out' | 'down' | 'at'. Also on its own: S.couple.look('up')
     at         { x, y } in cells: what they point at, look at with 'at', or hold the line of.
                Kept by reference: move x, y and eyes and arm follow. S.couple.look({ x, y }) too
     who        'he' | 'she' | 'both' for 'pointing'. By default the one nearer to it
     then       what follows when the pose is reached: a pose name, a function, or
                a list to play in order, with pauses in seconds:
                pose('holding-lantern', { look: 'each', then: [1.5, 'kiss', 2.2,
                  () => S.couple.hold(null), 'release', 1, ['arm-around', { look: 'up' }]] })
                Any new call to pose() drops what was still to come.
     S.couple.busy       true while a transition or a list is running
     S.couple.name       the pose they are in or going to
     S.couple.face('left', seconds)   turn the whole pair
     S.couple.whirl = radians         turns the whole pair like a turntable, any time
     S.couple.twirl(seconds, turns)   she spins under his raised hand ('dancing'), or
                whoever is alone spins on the spot. Ends as it began
     S.couple.skates = true           blades under the shoes in every pose
     S.couple.laugh(seconds)          a fit of laughter on top of any pose
     S.couple.toss('he' | 'she', (x, y) => ...)   one throw, in 'feeding'. The function is
                called when the hand opens, with its place in cells
     S.couple.travel(heights)         steps for a way that at.x does not show (into the depth)
     S.couple.repaint()               paint them anew in this frame

   HOLD    S.couple.hold('umbrella', { tilt, size })   leans into the wind by itself unless
                 tilt is given. size 1 = 1.4 heights wide. S.couple.prop.tilt can be set any time (null = the wind again).
                 Colours: cloth [light, middle, dark], edge, rib, pole.
           S.couple.hold('lantern', { size, lit, halo })   size in heights (0.17), lit 0..1.5,
                 halo = light on the scene around it (0 = none)
           S.couple.hold(null)
           WOL.drawLantern(fb, S, x, y, size, { tilt, lit, alpha, halo })   the same lantern
                 on its own, for when it has left their hands. x, y in cells = its centre,
                 size in units = its height. Start it at anchor('lantern').

   LIGHT   S.couple.light({ ... }) any time, only what changes. Colours '#hex' or [r, g, b].
     body, shade   colour of the figures at the head and at the feet
     rim           edge light; rimSide 1 = from the right, -1 = left; rimPower 0..1.5
     show          0..1 how much of the clothes' own colours comes through (0.4).
                   0 is a pure silhouette
     warm          0..1.5 a warm lamp near them: at the lantern in their hands, or at
     warmAt        { x, y } in cells, or null for the middle between them
     warmReach     how far that lamp carries, in heights (0.92)
     warmColor     '#ffb060'
     glow          0..1 bloom of the figures (leave it near 0)
     Three lights that work:
       sunset  { body: '#4a1838', shade: '#220a24', rim: '#ffb46a', rimPower: 1, show: 0.2 }
       moon    { body: '#3a4a78', shade: '#1c2446', rim: '#cfe2ff', rimPower: 0.8, show: 0.5 }
       lamp    { body: '#1c1c44', shade: '#0b0d2a', rim: '#7f86d8', rimPower: 0.6, warm: 1 }

   WHERE   S.couple.anchor(name) -> { x, y } in cells:
             'hands' 'heads' 'top' 'his-hand' 'her-hand' 'his-head' 'her-head' 'feet'
             'line' (the hand with the kite line), 'point' (the pointing hand),
             'lantern' (its centre), 'umbrella' (top of the dome, plus w = half width and
             h = height of the dome in cells, tilt)
           The object is reused by the next call with the same name.
           S.couple.hit(x, y) -> true on them or on what they hold.
     draw(fb, { alpha, fog, fogAmount })
     reflect(fb, { y, alpha, tint: [r, g, b], shift: (c, r) => cells, squash, fade })
           y = the row where the mirror begins (default at.y), squash 1 = full length,
           fade = how much of it is lost towards the far end (0.6)

   SIZE    Made for scale 9 to 48. From about 26 up the faces show, from 18 up every pose
           reads, below 14 they are little silhouettes. He stands scale tall, arms up
           1.1 scale, umbrella 1.6 scale. Width: about 0.7 scale, the umbrella 1.45 scale.

   Nothing in here owns a timer, a listener or a global. The figures are
   repainted 24 times a second while they move and 13 times at rest, and laid
   over the scene in every frame.
   ======================================== */

(function (root) {
  const WOL = root.WOL;
  const { FrameBuffer, Noise, clamp, lerp, smooth, damp, glyph } = WOL;
  const PI = Math.PI, TAU = PI * 2, HALF = PI / 2;

  /* ---------- What a body is made of ----------
     Lengths are shares of his height. y goes up, x to the right, z towards the
     viewer. A person has a turn (yaw): 0 looks at us, 90 to the right, 180 away. */

  const THIGH = 0.232, SHIN = 0.235, ANKLE = 0.03, SPINE = 0.292, UPPER = 0.162, FORE = 0.172;
  const STAND = 0.512, CAM = 0.13;                       // height of the hips; slight look from above
  const HR = 0.074;                                      // half a head

  // Numbers that describe one person's pose. All of them glide.
  const X = 0, Z = 1, HIP = 2, PY = 3, CY = 4, LF = 5, LS = 6, HY = 7, HP = 8, HRL = 9, NF = 10, FA = 11, FB = 15, CH = 19;
  // Hips lead, the chest follows, head and hands arrive last; the feet step one after the other
  const FROM = new Float32Array([0, 0, 0, 0.02, 0.1, 0.02, 0.06, 0.2, 0.22, 0.2, 0.18, 0.02, 0.02, 0.02, 0.02, 0.3, 0.3, 0.3, 0.3]);
  const TO = new Float32Array([0.74, 0.74, 0.76, 0.76, 0.88, 0.84, 0.88, 0.97, 1, 1, 0.97, 0.58, 0.58, 0.58, 0.58, 0.86, 0.86, 0.86, 0.86]);
  const HAND = [0.12, 0.97];

  // Joints, three numbers each
  const PEL = 0, WST = 3, CHE = 6, NEK = 9, HED = 12, SH = 15, EL = 21, HA = 27, HJ = 33, KN = 39, AN = 45, JN = 51;

  // What a hand can do
  const SIDE = 0, MEET = 1, HANDLE = 2, LANTERN = 3, SHOULDER = 4, WAIST = 5, BACK = 6, NECK = 7, CHEST = 8, UP = 9, OUT = 10, LAP = 11, ARM = 12, TOSS = 13, POINT = 14, MOUTH = 15, LINE = 16, HAIRS = 17, HALO = 18, WALTZ = 19, OPEN = 20, WING = 21;

  /* gap: half the distance between them. turn: 0 as they face, 1 towards each
     other. lean, roll: sideways, positive towards the other one. fwd: forward.
     arms: [his inner, his outer, her inner, her outer], inner = next to the other. */
  const POSES = {
    'standing': { gap: 0.152, turn: 0.13, lean: [0.015, 0.02], fwd: [0, 0], roll: [0.02, 0.05], arms: [SIDE, SIDE, SIDE, SIDE], look: 'out', seconds: 1.2 },
    'holding-hands': { gap: 0.195, turn: 0.1, lean: [0, 0.01], fwd: [0, 0], roll: [0.02, 0.04], arms: [MEET, SIDE, MEET, SIDE], look: 'out', seconds: 1.3 },
    'leaning-together': { gap: 0.122, turn: 0.1, lean: [0.035, 0.13], fwd: [0, 0], roll: [0.18, 0.44], arms: [MEET, SIDE, MEET, ARM], look: 'out', seconds: 1.5 },
    'arm-around': { gap: 0.124, turn: 0.08, lean: [0.03, 0.085], fwd: [0, 0], roll: [0.12, 0.3], arms: [SHOULDER, SIDE, WAIST, SIDE], look: 'out', seconds: 1.6 },
    'kiss': { gap: 0.09, turn: 0.94, lean: [0, 0], fwd: [0.07, 0.03], roll: [0, 0], arms: [WAIST, BACK, NECK, CHEST], look: 'each', seconds: 1.9 },
    'holding-lantern': { gap: 0.2, turn: 0.93, lean: [0, 0], fwd: [0.03, 0.02], roll: [0, 0], arms: [LANTERN, LANTERN, LANTERN, LANTERN], look: 'each', seconds: 1.9 },
    'release': { gap: 0.185, turn: 0.86, lean: [0, 0], fwd: [-0.05, -0.05], roll: [0, 0], arms: [UP, UP, UP, UP], look: 'up', seconds: 1.3 },
    'sitting': { gap: 0.116, turn: 0.1, lean: [0.03, 0.13], fwd: [0.03, 0.05], roll: [0.14, 0.42], arms: [MEET, LAP, MEET, LAP], look: 'out', seconds: 2, sit: true },
    'walking': { gap: 0.19, turn: 0, lean: [0, 0], fwd: [0.05, 0.05], roll: [0, 0.02], arms: [MEET, SIDE, MEET, SIDE], look: 'out', seconds: 1.2, gait: 1 },
    'skating': { gap: 0.23, turn: 0, lean: [0, 0], fwd: [0.27, 0.22], roll: [0, 0], arms: [MEET, OUT, MEET, OUT], look: 'out', seconds: 1.4, gait: 2 },
    'pointing': { gap: 0.128, turn: 0.08, lean: [0.03, 0.07], fwd: [0, 0], roll: [0.06, 0.16], arms: [SHOULDER, SIDE, WAIST, SIDE], look: 'at', seconds: 1.1 },
    'laughing': { gap: 0.13, turn: 0.62, lean: [0, 0], fwd: [0.02, 0.05], roll: [0, 0], arms: [WAIST, SIDE, CHEST, MOUTH], look: 'each', seconds: 1.1, mirth: 1 },
    'feeding': { gap: 0.118, turn: 0.1, lean: [0.03, 0.09], fwd: [0.11, 0.13], roll: [0.12, 0.3], arms: [SHOULDER, TOSS, WAIST, TOSS], look: 'down', seconds: 1.5 },
    'sheltering': { gap: 0.1, turn: 0.95, lean: [0, 0], fwd: [0.1, 0.02], roll: [0, 0], arms: [BACK, HAIRS, WAIST, CHEST], look: 'down', seconds: 1.2, hip: [1, 0.93] },
    'flying-kite': { gap: 0.082, turn: 0, lean: [0, 0], fwd: [-0.03, -0.05], roll: [0, 0], arms: [WAIST, LINE, LINE, LINE], look: 'at', seconds: 1.4, close: 1 },
    'picking-up': { gap: 0.24, turn: 0.86, lean: [0, 0], fwd: [1.0, 0.16], roll: [0, 0], arms: [LANTERN, LANTERN, SIDE, LAP], look: 'down', seconds: 1.3, hip: [0.8, 1] },
    'running': { gap: 0.23, turn: 0, lean: [0, 0], fwd: [0.2, 0.17], roll: [0, 0], arms: [MEET, SIDE, MEET, SIDE], look: 'out', seconds: 0.9, gait: 3 },
    'skating-close': { gap: 0.1, close: 1, turn: 0, lean: [0.02, 0.1], fwd: [0.26, 0.28], roll: [0.1, 0.34], arms: [SHOULDER, ARM, WAIST, ARM], look: 'down', seconds: 1.3, gait: 2 },
    'hugging': { gap: 0.086, turn: 0.95, lean: [0, 0], fwd: [0.06, 0.05], roll: [0, 0], arms: [WAIST, BACK, NECK, NECK], look: 'hug', seconds: 1.2 },
    'lifting': { gap: 0.082, turn: 0.95, lean: [0, 0], fwd: [-0.07, 0.1], roll: [0, 0], arms: [WAIST, WAIST, NECK, NECK], look: 'hug', seconds: 0.9, hip: [1, 1.3] },
    'dancing': { gap: 0.135, turn: 0.93, lean: [0, 0], fwd: [0, -0.04], roll: [0, 0], arms: [WAIST, WALTZ, CHEST, WALTZ], look: 'each', seconds: 1.3, gait: 4 },
    'gliding': { gap: 0.23, turn: 0, lean: [0, 0], fwd: [0.24, 0.2], roll: [0, 0], arms: [OUT, OUT, OUT, OUT], look: 'out', seconds: 1, gait: 2 },
    'reaching': { gap: 0.23, turn: 0, lean: [0, 0], fwd: [0.2, 0.17], roll: [0, 0], arms: [OPEN, OPEN, OPEN, OPEN], look: 'out', seconds: 0.8, gait: 2 },
    'spiral': { gap: 0.23, turn: 0, lean: [0, 0], fwd: [1.12, 1.18], roll: [0, 0], arms: [WING, WING, WING, WING], look: 'up', seconds: 1.3 },
    'sit-spin': { gap: 0.23, turn: 0, lean: [0, 0], fwd: [0.62, 0.55], roll: [0, 0], arms: [OPEN, OPEN, OPEN, OPEN], look: 'out', seconds: 0.9, hip: [0.52, 0.52] }
  };

  // Clothes. hem: how far the skirt or coat reaches down the leg (1 = knee, 2 = ankle)
  const OUTFITS = {
    summer: { he: { top: [0.80, 0.86, 0.98], leg: [0.22, 0.27, 0.46], shoe: [0.3, 0.2, 0.18], hem: 0.12, flare: 0.004 },
      she: { top: [1, 0.36, 0.48], leg: [1, 0.74, 0.62], shoe: [0.9, 0.3, 0.36], hem: 0.98, flare: 0.052 } },
    rain: { he: { top: [0.30, 0.32, 0.56], leg: [0.16, 0.16, 0.28], shoe: [0.12, 0.1, 0.14], hem: 0.62, flare: 0.012, coat: 1 },
      she: { top: [0.95, 0.28, 0.42], leg: [0.28, 0.16, 0.26], shoe: [0.5, 0.12, 0.2], hem: 0.92, flare: 0.04, coat: 1 } },
    winter: { he: { top: [0.22, 0.34, 0.62], leg: [0.16, 0.17, 0.28], shoe: [0.2, 0.13, 0.1], hem: 0.5, flare: 0.012, coat: 1, scarf: [0.95, 0.72, 0.3] },
      she: { top: [0.98, 0.42, 0.50], leg: [0.3, 0.2, 0.28], shoe: [0.5, 0.3, 0.2], hem: 0.85, flare: 0.036, coat: 1, scarf: [1, 0.94, 0.9], hat: [1, 0.94, 0.9] } },
    evening: { he: { top: [0.24, 0.27, 0.50], leg: [0.16, 0.18, 0.34], shoe: [0.1, 0.08, 0.1], hem: 0.2, flare: 0.006 },
      she: { top: [0.86, 0.34, 0.72], leg: [0.9, 0.66, 0.58], shoe: [0.7, 0.3, 0.5], hem: 1.8, flare: 0.042 } }
  };
  const SKIN = [1, 0.76, 0.62], HAIR = [[0.20, 0.12, 0.12], [0.46, 0.22, 0.16]], STEEL = [0.9, 0.95, 1];

  const LIGHT = { body: '#5a3a66', shade: '#24132f', rim: '#ffd0c0', rimSide: 1, rimPower: 0.8, show: 0.4, warm: 0, warmAt: null, warmReach: 0.92, warmColor: '#ffb060', glow: 0 };
  const COLORS = ['body', 'shade', 'rim', 'warmColor'];

  const ease = t => t <= 0 ? 0 : t >= 1 ? 1 : t * t * t * (10 + t * (6 * t - 15));     // starts and lands softly
  const near = (a, b) => b + Math.round((a - b) / TAU) * TAU;                            // b, by the short way round from a
  const setColor = (out, c) => {
    if (typeof c === 'string') { const n = parseInt(c.slice(1), 16); out[0] = (n >> 16 & 255) / 255; out[1] = (n >> 8 & 255) / 255; out[2] = (n & 255) / 255; }
    else { out[0] = c[0]; out[1] = c[1]; out[2] = c[2]; }
  };

  /* ---------- Ink: filled outlines at 2 x 4 dots per cell ----------
     Dots are nearly square. Every dot remembers whose it is, which is what
     lets the edge light find the border between two people. */

  const MAXP = 160;
  const QX = new Float32Array(MAXP), QY = new Float32Array(MAXP);                         // the outline being built
  const LX = new Float32Array(24), LY = new Float32Array(24), LW = new Float32Array(24);  // stations of a limb
  const RX = new Float32Array(MAXP), RY = new Float32Array(MAXP), RW = new Float32Array(MAXP);
  const CROSS = new Float32Array(64);
  const LEFT = glyph('▌'), RIGHT = glyph('▐'), UPPERH = glyph('▀'), LOWER = Array.from('▁▂▃▄▅▆▇█').map(glyph);

  class Ink {
    constructor(cols, rows, atlas) {
      this.cols = cols; this.rows = rows; this.w = cols * 2; this.h = rows * 4;
      const n = this.w * this.h;
      this.r = new Float32Array(n); this.g = new Float32Array(n); this.b = new Float32Array(n); this.a = new Float32Array(n);
      this.e = new Float32Array(n);          // glow
      this.own = new Uint8Array(n);          // 0 nobody, 1 he, 2 she, 3 a thing
      this.lay = new Uint8Array(n);          // painted later = larger
      this.row = new Float32Array(this.w + 2);
      this.fb = new FrameBuffer(cols, rows, atlas);
      this.x0 = this.y0 = 1e9; this.x1 = this.y1 = -1; this.n = 0;
      // Light of the moment, set by the rig before it paints
      this.amb = new Float32Array(this.h * 3); this.lum = new Float32Array(this.h);
      this.show = 0.4; this.side = 1; this.warm = 0; this.wx = 0; this.wy = 0; this.wr = 1; this.wc = new Float32Array(3);
    }
    clear() {
      for (let y = Math.max(0, this.y0); y <= this.y1; y++) {
        const s = y * this.w + this.x0, e = y * this.w + this.x1 + 1;
        this.a.fill(0, s, e); this.own.fill(0, s, e); this.lay.fill(0, s, e); this.e.fill(0, s, e);
      }
      this.x0 = this.y0 = 1e9; this.x1 = this.y1 = -1;
    }
    /* Fill the outline in QX, QY (n points). m = the material's own colour,
       tone = brightness, who and layer for the edges, shader for painted things */
    fill(n, m, tone, who, layer, shader, glow) {
      const { w, h, row } = this;
      let ya = 1e9, yb = -1e9;
      for (let i = 0; i < n; i++) { if (QY[i] < ya) ya = QY[i]; if (QY[i] > yb) yb = QY[i]; }
      ya = Math.max(0, Math.floor(ya)); yb = Math.min(h - 1, Math.floor(yb));
      for (let y = ya; y <= yb; y++) {
        let lo = 1e9, hi = -1e9;
        for (let s = 0; s < 3; s++) {
          const Y = y + (s + 0.5) / 3;
          let k = 0;
          for (let i = 0, j = n - 1; i < n; j = i++) {
            const a = QY[i], b = QY[j];
            if ((a <= Y) !== (b <= Y) && k < 64) CROSS[k++] = QX[i] + (Y - a) / (b - a) * (QX[j] - QX[i]);
          }
          for (let i = 1; i < k; i++) { const v = CROSS[i]; let j = i - 1; while (j >= 0 && CROSS[j] > v) { CROSS[j + 1] = CROSS[j]; j--; } CROSS[j + 1] = v; }
          for (let i = 0; i + 1 < k; i += 2) {
            const a = Math.max(0, CROSS[i]), b = Math.min(w, CROSS[i + 1]);
            if (b <= a) continue;
            if (a < lo) lo = a; if (b > hi) hi = b;
            const p = a | 0, q = Math.min(w - 1, b | 0);
            if (p === q) row[p] += (b - a) / 3;
            else { row[p] += (p + 1 - a) / 3; for (let x = p + 1; x < q; x++) row[x] += 1 / 3; row[q] += (b - q) / 3; }
          }
        }
        if (hi <= lo) continue;
        const p = lo | 0, q = Math.min(w - 1, hi | 0), half = Math.max(0.5, (hi - lo) / 2), mid = (hi + lo) / 2;
        for (let x = p, i = y * w + p; x <= q; x++, i++) {
          const cov = Math.min(1, row[x]); row[x] = 0;
          if (cov < 0.04) continue;
          let r, g, b;
          if (shader) { shader(x + 0.5, y + 0.5, this); r = OUTC[0]; g = OUTC[1]; b = OUTC[2]; }
          else {
            const k = y * 3, nx = (x + 0.5 - mid) / half, t = tone * (1 + 0.24 * nx * this.side), sh = m === SKIN ? Math.max(this.show, 0.8 * Math.sqrt(this.show)) : this.show, L = this.lum[y] * sh;
            r = (this.amb[k] * (1 - sh) + m[0] * L) * t; g = (this.amb[k + 1] * (1 - sh) + m[1] * L) * t; b = (this.amb[k + 2] * (1 - sh) + m[2] * L) * t;
            if (this.warm > 0) {
              const dx = this.wx - x, dy = this.wy - y, d = Math.sqrt(dx * dx + dy * dy) / this.wr;
              if (d < 1) {
                const f = clamp(0.42 + 0.62 * nx * (dx > 0 ? 1 : -1) * Math.min(1, Math.abs(dx) / half), 0.05, 1), e = (1 - d) * (1.25 - d) * this.warm * f;
                r += (0.16 + m[0]) * this.wc[0] * e; g += (0.10 + m[1] * 0.92) * this.wc[1] * e; b += (0.06 + m[2] * 0.85) * this.wc[2] * e;
              }
            }
          }
          const a = this.a[i];
          if (cov > 0.96 || a <= 0) { this.r[i] = r; this.g[i] = g; this.b[i] = b; this.a[i] = Math.max(cov > 0.96 ? 1 : cov, 0); }
          else { const o = a + (1 - a) * cov, u = cov / o; this.r[i] += (r - this.r[i]) * u; this.g[i] += (g - this.g[i]) * u; this.b[i] += (b - this.b[i]) * u; this.a[i] = o; }
          if (cov >= 0.45) { this.own[i] = who; this.lay[i] = layer; this.e[i] = glow || 0; }
        }
        if (p < this.x0) this.x0 = p; if (q > this.x1) this.x1 = q;
        if (y < this.y0) this.y0 = y; if (y > this.y1) this.y1 = y;
      }
    }

    // Light along the edges that face it, and a finer line where one body passes in front of the other
    edge(rc, power, side) {
      const { w, h, own, lay, a } = this;
      if (power <= 0) return;
      const x0 = this.x0, x1 = this.x1, y0 = this.y0, y1 = this.y1, d = side >= 0 ? 1 : -1;
      const wide = this.dot > 20 ? 1 : 0, small = smooth(20, 9, this.dot);     // little ones are nearly all edge
      power *= 1 - 0.5 * small;
      for (let y = y0; y <= y1; y++) for (let x = x0, i = y * w + x0; x <= x1; x++, i++) {
        const o = own[i];
        if (!o || o > 2) continue;
        const X1 = x + d, lit = X1 >= 0 && X1 < w ? i + d : -1, up = y > 0 ? i - w : -1, X2 = x - d, dark = X2 >= 0 && X2 < w ? i - d : -1;
        let k = 0;
        if (lit < 0 || a[lit] < 0.4 || own[lit] === 0) k = 1;
        else if (own[lit] === 3) k = 0.3;
        else if (own[lit] !== o) { if (lay[lit] < lay[i]) k = 0.8; }
        else if (lay[lit] < lay[i] && (lay[i] & 1)) k = 0.42 * (1 - small);                     // an arm over the body
        if (k < 0.55 && (up < 0 || a[up] < 0.4)) k = Math.max(k, 0.55);           // from above
        if (k < 0.5 && dark >= 0 && own[dark] && own[dark] !== o && own[dark] < 3 && lay[dark] < lay[i]) k = 0.5;
        if (!k && wide) { const n = lit + d; if (x + 2 * d >= 0 && x + 2 * d < w && a[n] < 0.4) k = 0.3; }
        // The side turned to a lamp catches its light
        if (this.warm > 0) {
          const dx = this.wx - x, dy = this.wy - y, e = 1 - Math.sqrt(dx * dx + dy * dy) / this.wr, l = dx > 0 ? i + 1 : i - 1, X3 = dx > 0 ? x + 1 : x - 1;
          if (e > 0 && Math.abs(dx) > 1.5 && (X3 < 0 || X3 >= w || a[l] < 0.4 || own[l] === 3 || (own[l] !== o && lay[l] < lay[i]))) {
            const m = Math.min(0.85, e * 1.15 * this.warm);
            this.r[i] += (this.wc[0] - this.r[i]) * m; this.g[i] += (this.wc[1] - this.g[i]) * m; this.b[i] += (this.wc[2] * 0.9 - this.b[i]) * m;
            this.e[i] = Math.max(this.e[i], 0.2 * m); k *= 1 - m;
            if (k < 0.1) continue;
          }
        }
        if (!k) {
          // The one behind falls into the shadow of the one in front
          if ((lit >= 0 && own[lit] && own[lit] !== o && own[lit] < 3) || (dark >= 0 && own[dark] && own[dark] !== o && own[dark] < 3)) { this.r[i] *= 0.62; this.g[i] *= 0.62; this.b[i] *= 0.66; }
          continue;
        }
        // A leg two dots wide would be all edge and no leg
        if (k > 0.5 && dark >= 0) { const b2 = x - 2 * d; if (own[dark] !== o || a[dark] < 0.5) k *= 0.62; else if (b2 < 0 || b2 >= w || own[i - 2 * d] !== o) k *= 0.7; }
        k = Math.min(1, k * power * (0.42 + 0.58 * smooth(0.08, 0.6, (this.foot - y) / this.tall)));     // strongest on heads and shoulders
        this.r[i] += (rc[0] - this.r[i]) * k; this.g[i] += (rc[1] - this.g[i]) * k; this.b[i] += (rc[2] - this.b[i]) * k;
        if (this.e[i] < 0.12 * k) this.e[i] = 0.12 * k;
      }
    }

    /* Dots to characters. Inside there is glyph texture on solid paint. Where
       light and dark or full and empty meet inside a cell, half and eighth
       blocks cut it, so outlines keep twice the resolution of the grid. */
    resolve(glow) {
      const { fb, w, r: R, g: G, b: B, a: A, e: E } = this, ramp = fb.ramp('standard');
      fb.clear();
      if (this.x1 < 0) return fb;
      const FILL = 0.92, BLOCK = 0.98, INK = 1.34;
      for (let y = this.y0 >> 2; y <= this.y1 >> 2; y++) for (let x = this.x0 >> 1; x <= this.x1 >> 1; x++) {
        const i = y * 4 * w + x * 2;
        // Four quarters: upper left, upper right, lower left, lower right
        let sum = 0, eg = 0;
        for (let q = 0; q < 4; q++) {
          const j = i + (q & 1) + (q >> 1) * 2 * w, k = j + w, u = A[j], v = A[k], c = u + v;
          C4[q] = c / 2; sum += c;
          if (c > 0) { R4[q] = (R[j] * u + R[k] * v) / c; G4[q] = (G[j] * u + G[k] * v) / c; B4[q] = (B[j] * u + B[k] * v) / c; } else R4[q] = G4[q] = B4[q] = 0;
          if (E[j] > eg) eg = E[j]; if (E[k] > eg) eg = E[k];
        }
        if (sum < 0.55) continue;
        const L = C4[0] + C4[2], Q = C4[1] + C4[3], U = C4[0] + C4[1], D = C4[2] + C4[3], d = y * fb.cols + x;
        const lr = (R4[0] * C4[0] + R4[2] * C4[2]) / (L || 1), lg = (G4[0] * C4[0] + G4[2] * C4[2]) / (L || 1), lb = (B4[0] * C4[0] + B4[2] * C4[2]) / (L || 1);
        const qr = (R4[1] * C4[1] + R4[3] * C4[3]) / (Q || 1), qg = (G4[1] * C4[1] + G4[3] * C4[3]) / (Q || 1), qb = (B4[1] * C4[1] + B4[3] * C4[3]) / (Q || 1);
        const ur = (R4[0] * C4[0] + R4[1] * C4[1]) / (U || 1), ug = (G4[0] * C4[0] + G4[1] * C4[1]) / (U || 1), ub = (B4[0] * C4[0] + B4[1] * C4[1]) / (U || 1);
        const dr = (R4[2] * C4[2] + R4[3] * C4[3]) / (D || 1), dg = (G4[2] * C4[2] + G4[3] * C4[3]) / (D || 1), db = (B4[2] * C4[2] + B4[3] * C4[3]) / (D || 1);
        const across = Math.abs(lr - qr) + Math.abs(lg - qg) + Math.abs(lb - qb), full = sum > 7.3, g = glow + eg;
        if (full && across < 0.16) {
          fb.halves(d, ur * FILL, ug * FILL, ub * FILL, 1, dr * FILL, dg * FILL, db * FILL, 1);
          const cr = (ur + dr) / 2, cg = (ug + dg) / 2, cb = (ub + db) / 2, n = Noise.hash2(x, y);
          const l = Math.sqrt(cr * 0.35 + cg * 0.5 + cb * 0.15) * (0.88 + 0.24 * n);
          fb.ink(d, ramp[((l >= 1 ? 1 : l) * 63 | 0) * 4 + ((n * 4) & 3)], Math.min(1.2, cr * INK + 0.02), Math.min(1.2, cg * INK + 0.02), Math.min(1.2, cb * INK + 0.02), 1, g);
          continue;
        }
        if (full || Math.abs(L - Q) >= Math.abs(U - D) - 0.01) {
          // One side is a block, the other side shows through behind it
          const pickLeft = full ? Math.abs(R4[0] - R4[2]) + Math.abs(G4[0] - G4[2]) <= Math.abs(R4[1] - R4[3]) + Math.abs(G4[1] - G4[3]) : L >= Q;
          const o = pickLeft ? 1 : 0, c1 = C4[o], c2 = C4[o + 2];
          if (c1 > 0.03 || c2 > 0.03) fb.halves(d, R4[o] * FILL, G4[o] * FILL, B4[o] * FILL, c1, R4[o + 2] * FILL, G4[o + 2] * FILL, B4[o + 2] * FILL, c2);
          const ia = Math.min(1, (pickLeft ? L : Q) / 2 * 1.06);
          if (ia < 0.45) { const r = pickLeft ? lr : qr, g = pickLeft ? lg : qg, b = pickLeft ? lb : qb, h = pickLeft ? 0 : 1; fb.halves(d, r * FILL, g * FILL, b * FILL, C4[h] * 0.5, r * FILL, g * FILL, b * FILL, C4[h + 2] * 0.5); }
          else if (pickLeft) fb.ink(d, LEFT, lr * BLOCK, lg * BLOCK, lb * BLOCK, ia, g); else fb.ink(d, RIGHT, qr * BLOCK, qg * BLOCK, qb * BLOCK, ia, g);
        } else if (D > U) {
          if (U > 0.06) fb.halves(d, ur * FILL, ug * FILL, ub * FILL, U / 2 * (U > 1 ? 1 : 0.6), 0, 0, 0, 0);
          fb.ink(d, LOWER[clamp(Math.round(sum) - 1, 0, 7)], dr * BLOCK, dg * BLOCK, db * BLOCK, 1, g);
        } else {
          if (D > 0.06) fb.halves(d, 0, 0, 0, 0, dr * FILL, dg * FILL, db * FILL, D / 2);
          if (U > 0.86) fb.ink(d, UPPERH, ur * BLOCK, ug * BLOCK, ub * BLOCK, Math.min(1, U / 2 * 1.06), g); else fb.halves(d, ur * FILL, ug * FILL, ub * FILL, U / 2, 0, 0, 0, 0);
        }
      }
      return fb;
    }
  }
  const C4 = new Float32Array(4), R4 = new Float32Array(4), G4 = new Float32Array(4), B4 = new Float32Array(4), OUTC = new Float32Array(3);

  /* Turn m stations (LX, LY, LW = half width) into a smooth outline in QX, QY.
     cut 1 leaves the first end square, 2 the last, 3 both. */
  function loft(m, cut, fine) {
    let n = 0;
    if (m > 2 && fine > 1) {
      for (let i = 0; i < m - 1; i++) {
        const a = Math.max(0, i - 1), b = i, c = i + 1, d = Math.min(m - 1, i + 2);
        for (let s = 0; s < fine; s++) {
          const t = s / fine, t2 = t * t, t3 = t2 * t, p = -0.5 * t3 + t2 - 0.5 * t, q = 1.5 * t3 - 2.5 * t2 + 1, u = -1.5 * t3 + 2 * t2 + 0.5 * t, v = 0.5 * t3 - 0.5 * t2;
          RX[n] = LX[a] * p + LX[b] * q + LX[c] * u + LX[d] * v; RY[n] = LY[a] * p + LY[b] * q + LY[c] * u + LY[d] * v;
          RW[n++] = Math.max(0, LW[a] * p + LW[b] * q + LW[c] * u + LW[d] * v);
        }
      }
      RX[n] = LX[m - 1]; RY[n] = LY[m - 1]; RW[n++] = LW[m - 1];
    } else for (; n < m; n++) { RX[n] = LX[n]; RY[n] = LY[n]; RW[n] = LW[n]; }
    let k = 0, tail = 0;
    const T = QT;
    for (let i = 0; i < n; i++) {
      const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1);
      let tx = RX[b] - RX[a], ty = RY[b] - RY[a];
      const l = Math.sqrt(tx * tx + ty * ty) || 1; tx /= l; ty /= l;
      const wd = RW[i];
      if (i === 0 && !(cut & 1)) {
        QX[k] = RX[i] - tx * wd * 0.95; QY[k++] = RY[i] - ty * wd * 0.95;
        QX[k] = RX[i] + (-ty * 0.75 - tx * 0.66) * wd; QY[k++] = RY[i] + (tx * 0.75 - ty * 0.66) * wd;
        T[tail++] = RX[i] + (ty * 0.75 - tx * 0.66) * wd; T[tail++] = RY[i] + (-tx * 0.75 - ty * 0.66) * wd;
      }
      QX[k] = RX[i] - ty * wd; QY[k++] = RY[i] + tx * wd;
      T[tail++] = RX[i] + ty * wd; T[tail++] = RY[i] - tx * wd;
      if (i === n - 1 && !(cut & 2)) {
        QX[k] = RX[i] + (-ty * 0.75 + tx * 0.66) * wd; QY[k++] = RY[i] + (tx * 0.75 + ty * 0.66) * wd;
        QX[k] = RX[i] + tx * wd * 0.95; QY[k++] = RY[i] + ty * wd * 0.95;
        T[tail++] = RX[i] + (ty * 0.75 + tx * 0.66) * wd; T[tail++] = RY[i] + (-tx * 0.75 + ty * 0.66) * wd;
      }
    }
    for (let i = tail - 2; i >= 0; i -= 2) { QX[k] = T[i]; QY[k++] = T[i + 1]; }
    return k;
  }
  const QT = new Float32Array(MAXP * 2);

  /* Two bones from a to t: writes the joint in between and the end that can really
     be reached. The joint points to px, py, pz. With a memory (three numbers of M
     from k on) it swings there at speed w, so an elbow never flips over. */
  function bend(J, a, m, e, l1, l2, tx, ty, tz, px, py, pz, M, k0, w) {
    const ax = J[a], ay = J[a + 1], az = J[a + 2];
    let dx = tx - ax, dy = ty - ay, dz = tz - az, d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-4;
    dx /= d; dy /= d; dz /= d;
    d = clamp(d, Math.abs(l1 - l2) + 0.01, (l1 + l2) * 0.995);
    const along = (l1 * l1 - l2 * l2 + d * d) / (2 * d), out = Math.sqrt(Math.max(0, l1 * l1 - along * along));
    const k = px * dx + py * dy + pz * dz;
    px -= dx * k; py -= dy * k; pz -= dz * k;
    let l = Math.sqrt(px * px + py * py + pz * pz) || 1;
    if (M && w < 1) {
      px /= l; py /= l; pz /= l;
      let ox = M[k0], oy = M[k0 + 1], oz = M[k0 + 2];
      if (ox * px + oy * py + oz * pz < -0.8) { ox += (dy * pz - dz * py) * 0.8; oy += (dz * px - dx * pz) * 0.8; oz += (dx * py - dy * px) * 0.8; }     // round the side
      px = ox + (px - ox) * w; py = oy + (py - oy) * w; pz = oz + (pz - oz) * w;
      const q = px * dx + py * dy + pz * dz;
      px -= dx * q; py -= dy * q; pz -= dz * q;
      l = Math.sqrt(px * px + py * py + pz * pz) || 1;
    }
    if (M) { M[k0] = px / l; M[k0 + 1] = py / l; M[k0 + 2] = pz / l; }
    J[m] = ax + dx * along + px / l * out; J[m + 1] = ay + dy * along + py / l * out; J[m + 2] = az + dz * along + pz / l * out;
    J[e] = ax + dx * d; J[e + 1] = ay + dy * d; J[e + 2] = az + dz * d;
  }

  /* ---------- The lantern: glowing paper around a small flame ---------- */

  let lampX = 0, lampY = 0, lampW = 1, lampH = 1, lampLit = 1, lampC = 1, lampS = 0;
  function paper(x, y) {
    const dx = x - lampX, dy = y - lampY, u = (dx * lampC + dy * lampS) / lampW, v = (dy * lampC - dx * lampS) / lampH;
    const f = Math.exp(-(u * u * 1.1 + (v - 0.35) * (v - 0.35) * 1.3)) * lampLit, rib = Math.abs(((v + 1) * 2.5) % 1 - 0.5) > 0.4 ? 0.88 : 1;
    if (v > 0.86 || v < -0.9) { OUTC[0] = 0.62 * lampLit; OUTC[1] = 0.26 * lampLit; OUTC[2] = 0.12 * lampLit; return; }
    OUTC[0] = (0.86 + 0.3 * f) * Math.min(1, 0.35 + lampLit) * rib; OUTC[1] = (0.38 + 0.56 * f) * Math.min(1, 0.35 + lampLit) * rib; OUTC[2] = (0.12 + 0.52 * f * f) * rib;
  }
  // x, y centre and half height in dots
  function lantern(ink, x, y, hh, tilt, lit, layer) {
    const w = hh * 0.8, c = Math.cos(tilt), s = Math.sin(tilt);
    lampX = x; lampY = y; lampW = w; lampH = hh; lampLit = lit; lampC = c; lampS = s;
    for (let i = 0; i < 8; i++) { const u = LAMPX[i] * w, v = LAMPY[i] * hh; QX[i] = x + u * c - v * s; QY[i] = y + u * s + v * c; }
    ink.fill(8, SKIN, 1, 3, layer, paper, 0.75 * lit);
  }
  const LAMPX = [-0.62, 0.62, 0.98, 0.96, 0.6, -0.6, -0.96, -0.98], LAMPY = [-1, -1, -0.5, 0.35, 1, 1, 0.35, -0.5];

  function halo(fb, S, x, y, r, k) {
    if (k <= 0) return;
    const A = S.aspect, r0 = Math.max(0, Math.floor(y - r / A)), r1 = Math.min(fb.rows - 1, Math.ceil(y + r / A)), c0 = Math.max(0, Math.floor(x - r)), c1 = Math.min(fb.cols - 1, Math.ceil(x + r));
    for (let q = r0; q <= r1; q++) for (let c = c0; c <= c1; c++) {
      const dx = c + 0.5 - x, dy = (q + 0.5 - y) * A, d = (dx * dx + dy * dy) / (r * r);
      if (d < 1) fb.light(q * fb.cols + c, 1, 0.55, 0.22, (1 - d) * (1 - d) * k);
    }
  }

  WOL.drawLantern = function (fb, S, x, y, size, o) {
    o = o || {};
    const lit = o.lit === undefined ? 1 : o.lit, alpha = o.alpha === undefined ? 1 : o.alpha;
    halo(fb, S, x, y, size * (o.reach || 2.6), (o.halo === undefined ? 0.5 : o.halo) * lit * alpha);
    const need = Math.ceil(size * 1.3) + 3;
    let ink = S.lampInk;
    if (!ink || ink.cols < need) ink = S.lampInk = new Ink(need, Math.ceil(need / S.aspect) + 2, S.atlas);
    const X0 = Math.floor(x - ink.cols / 2), Y0 = Math.floor(y - ink.rows / 2);
    ink.clear();
    lantern(ink, (x - X0) * 2, (y - Y0) * 4, Math.max(1.2, size), o.tilt || 0, lit, 1);
    fb.blit(ink.resolve(0), X0, Y0, { alpha });
  };

  /* ---------- The umbrella, lit through from behind ---------- */

  const CLOTH = { cloth: ['#ff6d8d', '#d81e58', '#7c0c3c'], edge: '#ffc0b4', rib: '#500428', pole: '#5a1440' };
  let domeX = 0, domeY = 0, domeR = 1, domeC = null;
  function cloth(x, y) {
    const d = Math.min(1, Math.hypot(x - domeX, y - domeY) / domeR), k = d < 0.55 ? d / 0.55 : (d - 0.55) / 0.45, a = d < 0.55 ? 0 : 3;
    for (let i = 0; i < 3; i++) OUTC[i] = domeC[a + i] + (domeC[a + 3 + i] - domeC[a + i]) * k;
  }
  let flat = null;
  const plain = () => { OUTC[0] = flat[0]; OUTC[1] = flat[1]; OUTC[2] = flat[2]; };

  /* ---------- One person ---------- */

  class Person {
    constructor(she) {
      this.she = she; this.h = she ? 0.9 : 1; this.side = she ? 1 : -1;
      this.from = new Float32Array(CH); this.to = new Float32Array(CH); this.c = new Float32Array(CH);
      this.J = new Float32Array(JN);
      this.kind = [SIDE, SIDE]; this.elbow = new Float32Array(6); this.hold = new Float32Array(6);       // where the hands were, seen from the chest
      this.stuck = [false, false];                                     // hands that never leave the lantern
      this.lookP = 0; this.lookE = 0; this.yaw = 0; this.pitch = 0; this.roll = 0;
      // Hair: four links that trail behind the head. Skirt: one
      this.hx = new Float32Array(5); this.hy = new Float32Array(5); this.hu = new Float32Array(5); this.hv = new Float32Array(5);
      this.hem = 0; this.hemV = 0; this.wet = false;
      this.seed = she ? 40 : 7; this.spin = 0; this.was = [SIDE, SIDE]; this.late = [0, 0]; this.from3 = new Float32Array(6);
    }
  }

  const T3 = new Float32Array(3), V3 = new Float32Array(2), STRIDE = [0, 0.52, 1.5, 1.25, 1.4], PACE = [0, 0.85, 0.42, 1.45, 0.42], TOSS_TIME = 1.25;
  function mouth(q) {
    const J = q.J, r = HR * q.h, f = Math.sin(q.yaw), p = q.pitch, c = Math.cos(p), s = Math.sin(p);
    T3[0] = J[HED] + f * (0.92 * c + 0.4 * s) * r; T3[1] = J[HED + 1] + (0.92 * s - 0.4 * c) * r;
  }

  class Couple {
    constructor(S, o) {
      this.S = S; this.o = o;
      this.at = { x: o.x === undefined ? S.cols / 2 : o.x, y: o.y === undefined ? S.rows : o.y, scale: o.scale || 30 };
      this.tilt = 0; this.mirror = !!o.mirror; this.facing = o.facing || 'away';
      this.seat = o.seat || 0; this.hang = !!o.hang;
      const fit = OUTFITS[o.outfit] || OUTFITS.summer;
      this.wear = [fit.he, fit.she];
      if (o.dress) { const c = [0, 0, 0]; setColor(c, o.dress); this.wear = [fit.he, Object.assign({}, fit.she, { top: c })]; }
      this.lit = { rimSide: 1, rimPower: 0.8, show: 0.4, warm: 0, warmAt: null, glow: 0 };
      for (const k of COLORS) this.lit[k] = new Float32Array(3);
      this.light(LIGHT); if (o.lighting) this.light(o.lighting);
      this.two = [new Person(false), new Person(true)];
      this.prop = null; this.hand = new Float32Array([0, 0.62, 0]); this.handFrom = new Float32Array(3); this.handTo = new Float32Array(3); this.lean = 0;
      this.name = 'standing'; this.p = 1; this.seconds = 1; this.queue = []; this.wait = 0; this.running = false;
      this.phase = 0; this.pace = 0; this.stride = 0; this.gait = 0; this.t = (S.rand ? S.rand() : 0.5) * 50; this.next = 0;
      this.lastX = this.at.x; this.lastY = this.at.y; this.speed = 0;
      // Little things that happen now and then
      this.glance = [0, 0]; this.glanceTo = [0, 0]; this.nextGlance = 3 + S.rand() * 5; this.endGlance = 0;
      this.turned = this.turnFrom = 0; this.press = this.pressFrom = 0; this.calm = 1; this.nestle = 0; this.nestleTo = 0; this.nextNestle = 6 + S.rand() * 8; this.gust = 0;
      this.only = o.only === 'he' ? 0 : o.only === 'she' ? 1 : -1; this.whirl = 0; this.spin = null; this.skates = !!o.skates; this.keep = [new Float32Array(JN), new Float32Array(JN)];
      this.target = null; this.who = null; this.lookAt = 0; this.pointer = [false, false]; this.mirth = 0; this.mirthTo = 0; this.fit = 0; this.throws = [null, null]; this.flick = 0; this.fresh = 0;
      this.marks = {}; this.age = 0; this.dt = 0;
      this.ink = null; this.px = 0; this.py = 0; this.ix = 0; this.iy = 0;
      this.K = new Float32Array(20); this.ORD = new Uint8Array(20);
      this.pose(o.pose || 'standing', { seconds: 0, look: o.look, sit: o.sit });
      if (o.hold) this.hold(o.hold, o.holding);
      this.update(0);
    }

    get busy() { return this.p < 1 || this.queue.length > 0 || this.wait > 0; }

    /* ---------- Poses ---------- */

    pose(name, o) {
      this.queue.length = 0; this.wait = 0;
      return this.go(name, o || {});
    }
    go(name, o) {
      const P = POSES[name];
      if (!P) throw new Error('Unknown pose: ' + name + '. Use one of: ' + Object.keys(POSES).join(', '));
      const snap = o.seconds === 0, was = this.sits;
      this.sits = !P.gait && !!(P.sit || o.sit);
      this.freeze();
      this.name = name; this.P = P; this.gait = P.gait || 0;
      if (o.at) this.target = o.at;
      this.who = o.who || null;
      this.look(o.look || (P.look === 'at' && !this.target ? 'up' : P.look));
      this.aim();
      this.seconds = o.seconds || (P.seconds + (was !== this.sits && was !== undefined ? 0.7 : 0));
      this.p = snap ? 1 : 0;
      if (snap) for (const q of this.two) { q.c.set(q.to); q.from.set(q.to); q.lookP = this.lookPitch; q.lookE = this.lookEach; q.wet = false; }
      if (snap) this.hand.set(this.handTo);
      if (o.then !== undefined && o.then !== null) this.queue = Array.isArray(o.then) && !(typeof o.then[0] === 'string' && o.then[1] && typeof o.then[1] === 'object' && !Array.isArray(o.then[1])) ? o.then.slice() : [o.then];
      return snap ? 0 : this.seconds;
    }
    look(name) {
      if (typeof name === 'object') { this.target = name; name = 'at'; }
      this.gaze = name;
      this.lookPitch = name === 'up' ? 0.62 : name === 'down' ? -0.42 : name === 'hug' ? -0.12 : 0; this.lookEach = name === 'each' ? 1 : 0;
      return this;
    }
    twirl(seconds, turns) { if (!this.spin) this.spin = { t: 0, s: seconds || 1.6, n: Math.round(turns || 1) }; return this; }
    laugh(seconds) { this.fit = seconds || 2; return this; }
    travel(heights) { this.phase += Math.abs(heights) / (STRIDE[this.gait] || 1); return this; }
    repaint() { this.dirty = true; return this; }
    toss(who, fn) {
      const k = who === 'she' || who === 1 ? 1 : 0;
      if (this.throws[k]) return false;
      this.throws[k] = { t: 0, fn, open: false };
      return true;
    }
    // Where the target is, seen from a point of theirs: heights, in the frame of the pair
    towards(x, y, z) {
      const T = this.target, at = this.at, c = Math.cos(this.tilt), s = Math.sin(this.tilt);
      if (!T) { V3[0] = 0; V3[1] = 1; return 1; }
      const X0 = (T.x - at.x) / at.scale, Y0 = (at.y - T.y) * this.S.aspect / at.scale;
      let tx = X0 * c - Y0 * s; const ty = X0 * s + Y0 * c;
      if (this.mirror) tx = -tx;
      const dx = tx - x, dy = ty - (y - z * CAM), d = Math.max(0.001, Math.hypot(dx, dy));
      V3[0] = dx / d; V3[1] = dy / d;
      return d;
    }
    face(facing, seconds) {
      if (facing === this.facing) return 0;
      this.freeze(); this.facing = facing; this.aim();
      this.seconds = seconds || 1.2; this.p = 0;
      return this.seconds;
    }

    // Start the next move from wherever they are now
    freeze() {
      for (const q of this.two) {
        q.from.set(q.c);
        const J = q.J, fx = Math.sin(q.c[CY]), fz = Math.cos(q.c[CY]);
        for (let a = 0; a < 2; a++) {
          const x = J[HA + a * 3] - J[CHE], y = J[HA + a * 3 + 1] - J[CHE + 1], z = J[HA + a * 3 + 2] - J[CHE + 2];
          q.hold[a * 3] = x * fx + z * fz; q.hold[a * 3 + 1] = y; q.hold[a * 3 + 2] = x * fz - z * fx;
          q.stuck[a] = !!this.prop && this.prop.name === 'lantern' && (q.kind[a] === LANTERN || q.kind[a] === UP) && (this.p > 0.97 || q.stuck[a]);
        }
      }
      this.handFrom.set(this.hand); this.turnFrom = this.turned; this.pressFrom = this.press;
    }

    // Fill in where the pose wants everybody to be
    aim() {
      const P = this.P, F = this.mirror && this.facing === 'left' ? 'right' : this.mirror && this.facing === 'right' ? 'left' : this.facing, base = F === 'front' ? 0 : F === 'right' ? HALF : F === 'left' ? -HALF : PI;
      const flank = this.flank = F === 'left' || F === 'right', behind = F === 'away' || F === 'right', sit = this.sits, over = this.prop && this.prop.name === 'lantern' && (this.name === 'kiss' || this.name === 'holding-lantern');
      this.base = base;
      for (const q of this.two) {
        const k = q.she ? 1 : 0, s = q.side, c = q.to, h = q.h, meet = -s * HALF;
        let gap = P.gap, turn = P.turn, fwd = P.fwd[k];
        if (this.name === 'kiss') {
          if (over) { gap = 0.178; fwd = k ? 0.2 : 0.27; }
          else if (sit) { gap = 0.118; fwd = 0.08; }
        }
        if (flank && turn < 0.5 && !P.close) gap = Math.max(gap, 0.13);
        if (this.only >= 0) gap = 0;
        c[X] = s * gap; c[Z] = this.only >= 0 ? 0 : flank && turn < 0.5 ? s * (P.close ? 0.02 : 0.05) : 0;
        // Sideways lean and roll are towards the other one
        c[LS] = -s * P.lean[k] * (flank ? 0.4 : 1); c[HRL] = -s * P.roll[k] * (flank ? 0.4 : 1);
        c[LF] = fwd; c[NF] = 0;
        c[HP] = this.name === 'holding-lantern' ? (k ? -0.1 : -0.18) : 0;
        // Turned towards each other as far as the pose asks. Seated, the hips stay behind
        const b = near(meet - s * 0.001, base) , full = b + (meet - b) * turn;
        c[PY] = near(q.c[PY], sit && turn > 0.5 ? b + (meet - b) * 0.42 : full);
        c[CY] = c[PY] + (full - (sit && turn > 0.5 ? b + (meet - b) * 0.42 : full)) * 0.9;
        c[HY] = c[PY] + (full - (sit && turn > 0.5 ? b + (meet - b) * 0.42 : full));
        if (this.name === 'kiss') {
          c[HP] = k ? 0.3 : -0.26; c[NF] = over ? 0.03 : 0.012; c[HRL] = 0;
          if (k && !sit) c[LF] = fwd;
        }
        c[HIP] = sit ? this.seat / this.at.scale + 0.05 : STAND * h * (P.hip ? P.hip[k] : 1);
        if (this.name === 'hugging' || this.name === 'lifting') { c[HP] = k ? -0.05 : -0.12; c[NF] = 0.02; }
        if (this.name === 'sheltering') { c[HP] = k ? 0 : 0.06; c[HRL] = 0; c[NF] = k ? 0.02 : 0.03; }
        if (sit && over) c[LF] = fwd * 0.8;
        this.feet(q, c, P);
        const A = P.arms, inner = behind ? (k ? 0 : 1) : (k ? 1 : 0);
        q.kind[inner] = A[k * 2]; q.kind[1 - inner] = A[k * 2 + 1];
        if (P.turn > 0.5) { const nearArm = k ? 0 : 1; q.kind[nearArm] = A[k * 2]; q.kind[1 - nearArm] = A[k * 2 + 1]; }
        q.near = P.turn > 0.5 ? (k ? 0 : 1) : inner;
        this.pointer[k] = false;
        if (this.name === 'pointing' && this.target) {
          this.towards(0, 0.8, 0);
          const right = V3[0] > 0 ? 1 : -1, who = this.who;
          if (who ? who === 'both' || (who === 'she') === q.she : right === s) { this.pointer[k] = true; q.kind[right === s || who === 'both' ? 1 - inner : inner] = POINT; }
        }
        // The line of the kite: in the free hand of whoever is behind
        if (this.name === 'running' && this.target && (F === 'left' ? q.she : !q.she)) q.kind[1 - inner] = LINE;
      }
      this.grip(behind, over);
    }

    // What they hold changes what the hands do
    grip(behind, over) {
      const pr = this.prop, he = this.two[0], she = this.two[1], H = this.handTo, back = this.base === PI ? -1 : 1;
      if (this.name === 'picking-up') { H[0] = 0.03; H[1] = 0.17; H[2] = 0.02; return; }      // what lies on the ground
      if (!pr) { H[0] = 0; H[1] = 0.62; H[2] = 0; return; }
      if (pr.name === 'umbrella') {
        const kiss = this.name === 'kiss', in0 = behind ? 1 : 0;
        if (this.P.turn > 0.5) {
          // Pole behind them, in his far hand
          he.kind[0] = HANDLE; H[0] = kiss ? -0.02 : 0; H[1] = 0.7; H[2] = -0.15;
        } else {
          he.kind[in0] = HANDLE;
          if (this.name !== 'arm-around') she.kind[1 - in0] = this.name === 'leaning-together' || this.name === 'standing' ? HANDLE : she.kind[1 - in0];
          else { he.kind[in0] = SHOULDER; he.kind[1 - in0] = HANDLE; }
          H[0] = 0.012; H[1] = 0.63 + (this.sits ? this.two[0].to[HIP] - STAND : 0); H[2] = 0.1 * back;
        }
      } else {
        const up = this.name === 'release', lift = this.sits ? this.two[0].to[HIP] - STAND : 0;
        if (up) { H[0] = 0; H[1] = 1.06 + lift; H[2] = 0; }
        else if (over) {
          H[0] = 0; H[1] = (this.name === 'kiss' ? 0.60 : 0.70) + lift; H[2] = 0.02;
          for (const q of this.two) q.kind[0] = q.kind[1] = LANTERN;
        } else {
          // At rest it stands between them, a hand of each on it
          H[0] = 0; H[1] = (this.sits ? 0.61 : 0.5) + lift; H[2] = 0.12 * back;
          const i = behind ? 1 : 0; if (he.kind[i] !== SHOULDER) { he.kind[i] = LANTERN; }
          if (she.kind[1 - i] !== WAIST) she.kind[1 - i] = LANTERN;
        }
      }
    }

    feet(q, c, P) {
      const h = q.h, k = q.she ? 1 : 0, y = c[PY], fx = Math.sin(y), fz = Math.cos(y);
      const hang = this.hang || this.seat > 0.27 * this.at.scale, low = this.seat < 0.1 * this.at.scale;
      for (let a = 0; a < 2; a++) {
        const s = a ? -1 : 1, f = a ? FB : FA, near = q.she ? a === 0 : a === 1;
        let out = 0.044, fw = a ? 0.012 : -0.008, up = ANKLE, toe = 0;
        if (this.sits) {
          if (hang) { fw = 0.19; up = c[HIP] - 0.215 * h; out = 0.04 + 0.012 * a; toe = 0.5; }
          else if (low) { fw = 0.25 + 0.05 * a; out = q.she ? 0.03 + (a ? 0.04 : -0.05) : 0.07; toe = -0.2; }
          else { fw = 0.21 + 0.02 * a; out = 0.045; }
        } else if (this.name === 'kiss') {
          // She rises on her toes, one heel in the air
          if (k) { if (near) { fw = -0.15; up = 0.17; toe = 1.25; } else { fw = 0; up = 0.074; toe = 0.6; } }
          else { fw = near ? -0.03 : 0.03; }
        } else if (this.name === 'spiral') { if (near) { fw = -0.4; up = 0.66; toe = 1.3; out = 0.03; } else { fw = 0; out = 0.01; }
        } else if (this.name === 'sit-spin') { if (near) { fw = 0.36; up = 0.12; toe = -0.5; out = 0.03; } else { fw = 0.02; out = 0.01; }
        } else if (this.name === 'lifting' && k) { fw = near ? -0.2 : -0.13; up = c[HIP] - (near ? 0.3 : 0.37) * h; toe = 1.1; out = 0.03;
        } else if (this.name === 'hugging' && k) { up = 0.055; toe = 0.4;
        } else if (this.name === 'release' && k) { up = 0.062; toe = 0.45; }
        c[f] = c[X] + (fz * s * out + fx * fw) * h; c[f + 1] = up; c[f + 2] = c[Z] + (-fx * s * out + fz * fw) * h; c[f + 3] = toe;
      }
    }

    // Steps and glides: feet are placed anew in every frame
    stepping(q) {
      const c = q.to, h = q.h, fx = Math.sin(c[PY]), fz = Math.cos(c[PY]), skate = this.gait === 2, run = this.gait === 3, waltz = this.gait === 4, k = q.she ? 1 : 0;
      const phi = this.phase + (k ? run ? 0.13 : 0.04 : 0);
      for (let a = 0; a < 2; a++) {
        const s = a ? -1 : 1, f = a ? FB : FA;
        let u = phi + a * 0.5; u -= Math.floor(u);
        let fw, up = ANKLE, out = 0.036, toe = 0;
        if (skate) {
          // Push back and out, bring it home, glide on it
          if (u < 0.34) { const e = smooth(0, 0.34, u); fw = 0.05 - 0.3 * e; out = 0.03 + 0.09 * e; up = ANKLE + 0.055 * smooth(0.45, 1, e); toe = 0.7 * e; }
          else if (u < 0.62) { const e = smooth(0.34, 0.62, u); fw = -0.25 + 0.31 * e; out = 0.12 - 0.09 * e; up = ANKLE + 0.055 * (1 - e) + 0.03 * Math.sin(e * PI); toe = 0.7 * (1 - e); }
          else fw = 0.06 - 0.01 * (u - 0.62) / 0.38;
        } else if (run) {
          // Lands under the body, pushes off behind; the heel comes up high on the way back
          if (u < 0.36) { const e = u / 0.36; fw = 0.13 - 0.36 * e; toe = e > 0.55 ? (e - 0.55) * 2 : 0; up = ANKLE + (e > 0.55 ? (e - 0.55) * 0.12 : 0); }
          else { const e = (u - 0.36) / 0.64; fw = -0.23 + 0.36 * smooth(0.05, 0.92, e); up = ANKLE + 0.054 * (1 - e) + 0.17 * Math.sin(Math.min(1, e * 1.25) * PI) * (k ? 0.85 : 1); toe = 1.15 * (1 - smooth(0.2, 0.85, e)); }
        } else if (u < 0.6) { const e = u / 0.6; fw = 0.15 - 0.3 * e; toe = e > 0.75 ? (e - 0.75) * 2.6 : e < 0.12 ? -0.25 : 0; up = ANKLE + (e > 0.75 ? (e - 0.75) * 0.1 : 0); }
        else { const e = (u - 0.6) / 0.4; fw = -0.15 + 0.3 * smooth(0, 1, e); up = ANKLE + 0.06 * Math.sin(e * PI); toe = 0.65 * (1 - e) - 0.25 * e; }
        if (waltz) { const e = Math.sin((phi + a * 0.5) * TAU); fw = 0.035 * e * (k ? -1 : 1); out = 0.042; up = ANKLE + 0.022 * Math.max(0, e); toe = 0.35 * Math.max(0, e); }
        c[f] = c[X] + (fz * s * out + fx * fw) * h; c[f + 1] = up; c[f + 2] = c[Z] + (-fx * s * out + fz * fw) * h; c[f + 3] = toe;
      }
      const b = Math.cos(phi * TAU * 2);
      if (waltz) { c[HIP] = (STAND - 0.008 + 0.006 * b) * h; c[LS] = 0.05 * Math.sin(phi * TAU); return; }
      c[HIP] = run ? (0.492 - 0.022 * Math.cos((phi - 0.12) * TAU * 2)) * h : skate ? (0.455 + 0.014 * b) * h : (STAND - 0.012 + 0.009 * b) * h;
      if (skate) c[LS] = 0.045 * Math.sin(phi * TAU);
    }

    /* ---------- Frame ---------- */

    update(dt) {
      const S = this.S, at = this.at;
      this.t += dt; this.age += dt; this.dt = dt;
      // Travelled since the last frame, in heights: feet, hair and skirt follow it
      const mir = this.mirror ? -1 : 1, go = (at.x - this.lastX) / at.scale * mir; this.lastX = at.x; this.lastY = at.y;
      if (dt > 0) this.speed += (go / dt - this.speed) * damp(6, dt);
      const wind = S.wind ? S.wind.at(at.x, at.y - at.scale / S.aspect * 0.6) * mir : 0;
      this.breeze = wind;
      this.gust += (smooth(0.55, 1.15, Math.abs(wind)) - this.gust) * damp(1.8, dt);

      if (this.gait) {
        const along = Math.abs(go), per = STRIDE[this.gait], own = PACE[this.gait];
        this.phase += along > 1e-5 ? along / per : own * dt;
        for (const q of this.two) this.stepping(q);
      }
      if (this.p < 1 || this.wait > 0) {
        if (this.p < 1) this.p = Math.min(1, this.p + dt / this.seconds);
        if (this.wait > 0) this.wait -= dt;
        if (this.p >= 1 && this.wait <= 0) this.arrived();
      }

      // The eyes: where the pose looks, and now and then at each other
      this.nextGlance -= dt; this.endGlance -= dt;
      if (this.nextGlance <= 0) {
        const who = S.rand(), l = 1.3 + S.rand() * 1.9;
        this.glanceTo[0] = who < 0.62 ? 1 : 0; this.glanceTo[1] = who > 0.38 ? 1 : 0;
        this.endGlance = l; this.nextGlance = l + 3 + S.rand() * 8;
      }
      if (this.endGlance <= 0) this.glanceTo[0] = this.glanceTo[1] = 0;
      this.nextNestle -= dt;
      if (this.nextNestle <= 0) { this.nestleTo = this.nestleTo ? 0 : 0.5 + S.rand() * 0.5; this.nextNestle = this.nestleTo ? 2.5 + S.rand() * 4 : 6 + S.rand() * 12; }
      this.nestle += (this.nestleTo - this.nestle) * damp(1.3, dt);

      const W = this.spin, wild = this.only === 0 ? 0 : 1;
      if (W) { W.t += dt / W.s; if (W.t >= 1) this.spin = null; }
      for (let i = 0; i < 2; i++) this.two[i].spin = this.spin && i === wild ? ease(W.t) * TAU * W.n : 0;
      this.halo = this.spin ? Math.min(1, W.t * 5, (1 - W.t) * 5) : 0;
      this.lookAt += ((this.gaze === 'at' && this.target ? 1 : 0) - this.lookAt) * damp(2.6, dt);
      if (this.fit > 0) this.fit -= dt;
      this.mirth += ((this.fit > 0 || this.P.mirth ? 1 : 0) - this.mirth) * damp(3, dt);
      for (let i = 0; i < 2; i++) {
        const w = this.throws[i];
        if (!w) continue;
        w.t += dt / TOSS_TIME;
        if (w.t > 0.52 && !w.open) { w.open = true; if (w.fn) { const q = this.two[i], a = q.kind[0] === TOSS ? 0 : 1; this.place(q.J[HA + a * 3], q.J[HA + a * 3 + 1], q.J[HA + a * 3 + 2], SPOT); w.fn(SPOT.x, SPOT.y); } }
        if (w.t >= 1) this.throws[i] = null;
      }
      this.turned = this.turnFrom + (this.P.turn - this.turnFrom) * ease(this.p);
      this.calm += ((this.gait && this.gait !== 4 ? 0 : 1) - this.calm) * damp(4, dt);
      for (let i = 0; i < 2; i++) {
        this.glance[i] += (this.glanceTo[i] - this.glance[i]) * damp(3.2, dt);
        const q = this.two[i];
        q.lookP += (this.lookPitch - q.lookP) * damp(2.1, dt); q.lookE += (this.lookEach - q.lookE) * damp(2.4, dt);
        this.trunk(q);
      }
      this.press = this.pressFrom + ((this.name === 'kiss' ? 1 : 0) - this.pressFrom) * ease((this.p - 0.2) / 0.8);
      if (this.press > 0.001) this.meet(this.press);
      // After a kiss the lantern waits until the faces have parted
      const late = this.pressFrom > 0.5 ? 0.26 : 0.08, e = ease((this.p - late) / (0.92 - late));
      for (let i = 0; i < 3; i++) this.hand[i] = this.handFrom[i] + (this.handTo[i] - this.handFrom[i]) * e;
      const pr = this.prop;
      if (pr && pr.name === 'umbrella') {
        const want = pr.tilt === null || pr.tilt === undefined ? 0.04 - (S.wind ? S.wind.x : 0) * 0.2 : pr.tilt;
        this.lean += (want - this.lean) * damp(2.4, dt);
      } else if (pr) this.lean += ((this.speed * -0.2 + Math.sin(this.t * 1.7) * 0.03 + wind * 0.08) - this.lean) * damp(3, dt);
      for (let i = 0; i < 2; i++) this.limbs(this.two[i], this.two[1 - i]);
      this.wasSpin = !!this.spin;
      for (const q of this.two) this.cloth(q, dt, go, wind);

      this.next -= dt;
      const moving = this.p < 1 || this.gait || Math.abs(this.speed) > 0.01 || Math.abs(this.tilt - this.paintTilt) > 0.01 || Math.abs(wind) > 0.45 || this.mirth > 0.05 || this.spin || Math.abs(this.whirl - this.paintWhirl) > 0.02 || this.throws[0] || this.throws[1] || (this.lookAt > 0.05 && this.target);
      if (this.next <= 0 || !this.ink) { this.next = moving ? 1 / 24 : 1 / 13; this.dirty = true; }
    }

    arrived() {
      this.wait = 0;
      while (this.queue.length) {
        const n = this.queue.shift();
        if (typeof n === 'number') { this.wait = n; return; }
        if (typeof n === 'function') { const left = this.queue; n(this); if (this.queue !== left && this.p < 1) return; continue; }
        const list = this.queue;
        if (Array.isArray(n)) this.go(n[0], n[1] || {}); else this.go(n, {});
        if (this.queue !== list) this.queue = this.queue.concat(list);
        if (this.p < 1) return;
      }
    }

    // Hips, spine and head of one person
    trunk(q) {
      const c = q.c, a = q.from, b = q.to, p = this.p, h = q.h, J = q.J, k = q.she ? 1 : 0, t = this.t;
      if (p >= 1) c.set(b); else for (let i = 0; i < CH; i++) c[i] = a[i] + (b[i] - a[i]) * ease((p - FROM[i]) / (TO[i] - FROM[i]));
      let sink = 0;
      if (p < 1) {
        // Getting up and sitting down go through a bow; feet leave the ground to step
        const eh = ease((p - FROM[HIP]) / (TO[HIP] - FROM[HIP])), rise = Math.min(1, Math.abs(b[HIP] - a[HIP]) / 0.3);
        c[LF] += 0.42 * rise * Math.sin(Math.min(1, eh * 1.15) * PI);
        for (let f = FA; f <= FB; f += FB - FA) {
          const e = ease((p - FROM[f]) / (TO[f] - FROM[f])), far = Math.min(1, Math.hypot(b[f] - a[f], b[f + 2] - a[f + 2]) / 0.05);
          c[f + 1] += Math.sin(e * PI) * 0.035 * far * (1 - rise);
        }
        sink = Math.sin(p * PI) * 0.008 * (1 - rise);
      }
      // Alive at rest: weight goes from one leg to the other, the chest breathes
      const seated = q.seat = smooth(0.42, 0.28, c[HIP] / h), side = 1 - this.turned, sway = Noise.noise2(t * 0.16, q.seed) * (0.011 - 0.007 * seated) * this.calm, breath = Math.sin(t * (k ? 1.9 : 1.65) + q.seed);
      const close = this.only >= 0 ? 0 : (this.nestle * 0.4 + this.gust * 0.9) * side * this.calm, inw = -q.side;
      const cx = c[X] + sway + inw * close * 0.012, lf = c[LF] + 0.012 * Noise.noise2(t * 0.21, q.seed + 5), ls = c[LS] + inw * close * 0.05 + sway * 0.9 - clamp(this.breeze || 0, -1.4, 1.4) * 0.022;
      const spun = q.spin || 0, cy = c[CY] + spun, fx = Math.sin(cy), fz = Math.cos(cy);
      q.fx = fx; q.fz = fz; q.gx = Math.sin(c[PY] + spun); q.gz = Math.cos(c[PY] + spun);
      J[PEL] = cx; J[PEL + 1] = c[HIP] - sink; J[PEL + 2] = c[Z];
      let ux = Math.sin(lf) * fx + Math.sin(ls), uz = Math.sin(lf) * fz, uy = Math.cos(lf) * Math.cos(ls);
      const n = 1 / Math.sqrt(ux * ux + uy * uy + uz * uz); ux *= n; uy *= n; uz *= n;
      const sp = SPINE * h, slouch = 0.02 * seated;
      J[CHE] = cx + ux * sp; J[CHE + 1] = J[PEL + 1] + uy * sp + breath * 0.0028; J[CHE + 2] = c[Z] + uz * sp;
      J[WST] = cx + ux * sp * 0.42 - fx * slouch; J[WST + 1] = J[PEL + 1] + uy * sp * 0.42; J[WST + 2] = c[Z] + uz * sp * 0.42 - fz * slouch;
      // Head: looks where the pose looks, or at the other one
      const each = this.only >= 0 ? 0 : clamp(q.lookE + this.glance[k] * side, 0, 1), toward = near(c[HY], inw * HALF);
      // The head never spins faster than a head can
      let turn = c[HY] + spun + (toward - c[HY]) * (spun ? 0 : each) * (0.72 + 0.28 * this.turned) - q.yaw;
      turn -= Math.round(turn / TAU) * TAU;
      q.yaw += this.dt > 0 && q.wet ? clamp(turn, -(spun ? 14 : 6.5) * this.dt, (spun ? 14 : 6.5) * this.dt) : turn;
      const other = (k ? 0.12 : -0.12) * each * side;
      q.pitch = c[HP] + q.lookP + other + 0.03 * Noise.noise2(t * 0.3, q.seed + 9);
      q.roll = c[HRL] + inw * close * 0.1 + 0.03 * Noise.noise2(t * 0.24, q.seed + 13);
      if (this.lookAt > 0.002 && this.target) {
        // Head up or down to it, and turned as far as it stands to one side
        this.towards(J[CHE], J[CHE + 1] + 0.12, J[CHE + 2]);
        const w = this.lookAt * (1 - 0.75 * each), out = near(c[HY], V3[0] > 0 ? HALF : -HALF);
        q.yaw += (out - q.yaw) * w * 0.8 * smooth(0.05, 0.75, Math.abs(V3[0]));
        q.pitch += (clamp(Math.asin(clamp(V3[1], -1, 1)) * 0.62, -0.5, 0.7) - q.pitch) * w;
      }
      if (this.mirth > 0.01) {
        // Laughter comes in fits: shoulders jump, heads go back, now and then one folds over
        const f = this.mirth * smooth(-0.35, 0.5, Math.sin(t * 1.9 + k * 0.9)), j = Math.sin(t * 25 + k * 1.3) * f;
        J[CHE + 1] += 0.012 * j; J[CHE] -= fx * 0.02 * f; q.pitch += (0.26 + 0.05 * j) * f - 0.1 * this.mirth * (1 - f); q.roll += inw * -0.12 * f + 0.05 * j;
      }
      const gx = Math.sin(q.yaw), gz = Math.cos(q.yaw), nf = c[NF] * h;
      J[NEK] = J[CHE] + ux * 0.034 * h + fx * nf * 0.5; J[NEK + 1] = J[CHE + 1] + uy * 0.034 * h; J[NEK + 2] = J[CHE + 2] + uz * 0.034 * h + fz * nf * 0.5;
      const hl = 0.082 * h, pt = q.pitch * 0.5;
      J[HED] = J[NEK] + ux * hl * 0.6 + Math.sin(q.roll) * hl * 0.8 - gx * Math.sin(pt) * hl + fx * (nf + 0.012 * h);
      J[HED + 1] = J[NEK + 1] + hl * (0.98 - 0.06 * Math.abs(q.pitch)); J[HED + 2] = J[NEK + 2] + uz * hl * 0.6 - gz * Math.sin(pt) * hl + fz * nf;
      const ws = (k ? 0.08 : 0.104) * h, wh = 0.046 * h;
      for (let i = 0; i < 2; i++) {
        const s = i ? -1 : 1;
        J[SH + i * 3] = J[CHE] + fz * s * ws; J[SH + i * 3 + 1] = J[CHE + 1] - 0.02 * h - s * fz * Math.sin(ls) * ws; J[SH + i * 3 + 2] = J[CHE + 2] - fx * s * ws;
        J[HJ + i * 3] = cx + q.gz * s * wh; J[HJ + i * 3 + 1] = J[PEL + 1]; J[HJ + i * 3 + 2] = c[Z] - q.gx * s * wh;
      }
    }

    // Bring the two mouths together; necks and shoulders give a little
    meet(w) {
      const [A, B] = this.two;
      mouth(A); const x = T3[0], y = T3[1]; mouth(B);
      const dx = (T3[0] - x) / 2 * w, dy = (T3[1] - y) / 2 * w;
      for (const q of this.two) {
        const s = q.she ? -1 : 1, J = q.J, mx = clamp(dx, -0.06, 0.06) * s, my = clamp(dy, -0.05, 0.05) * s;
        J[HED] += mx; J[HED + 1] += my; J[NEK] += mx * 0.7; J[NEK + 1] += my * 0.7; J[CHE] += mx * 0.35; J[SH] += mx * 0.35; J[SH + 3] += mx * 0.35;
      }
    }

    // Where a hand wants to be, into T3
    reach(q, o, a, kind) {
      const J = q.J, K = o.J, h = q.h, s = a ? -1 : 1, fx = q.fx, fz = q.fz, lx = fz * s, lz = -fx * s, H = this.hand, S0 = SH + a * 3;
      let x = J[S0], y = J[S0 + 1], z = J[S0 + 2];
      switch (kind) {
        case MEET: {
          const lap = this.sits, m = this.two;
          x = (m[0].J[CHE] + m[1].J[CHE]) / 2 + 0.006; z = (m[0].J[CHE + 2] + m[1].J[CHE + 2]) / 2;
          y = lap ? J[PEL + 1] + 0.07 : 0.49; if (lap) { x += fx * 0.14; z += fz * 0.14; } else { z += fz * 0.02; if (this.gait === 2) { y = 0.55; } }
          if (this.gait === 3) { y = 0.56 + 0.02 * Math.sin(this.phase * TAU * 2); }
          if (this.gait === 1) x += Math.sin(this.phase * TAU) * 0.03 * fx;
          break;
        }
        case HANDLE: { const d = (q.she ? -0.022 : 0.026), l = this.lean; x = H[0] - Math.sin(l) * -d + (q.she ? 0.008 : -0.008); y = H[1] + d; z = H[2]; break; }
        case LANTERN: { const w = this.prop && this.prop.size ? this.prop.size * 0.4 : 0.07; x = H[0] + q.side * w; y = H[1] - w * 0.55; z = H[2] + (a === (q.she ? 0 : 1) ? 0.03 : -0.03); break; }
        case SHOULDER: { const w = 0.105 * o.h; x = K[CHE] + q.side * -w; y = K[CHE + 1] - 0.012; z = K[CHE + 2] - o.fz * 0.06; if (this.flank) x = K[CHE] - o.fx * 0.03; break; }
        case WAIST: {
          if (this.P.turn > 0.5) { x = K[WST] - o.fx * 0.085; y = K[WST + 1] + 0.035; z = K[WST + 2] + 0.045; }
          else { x = K[WST] - q.side * 0.03; y = K[WST + 1] + 0.012; z = K[WST + 2] - o.fz * 0.05; }
          break;
        }
        case BACK: x = K[CHE] - o.fx * 0.07; y = K[CHE + 1] - 0.09; z = K[CHE + 2] - 0.04; break;
        case NECK: x = K[NEK] - o.fx * 0.05; y = K[NEK + 1] + 0.012; z = K[NEK + 2] + 0.045; break;
        case CHEST: x = K[CHE] + o.fx * 0.07; y = K[CHE + 1] - 0.03; z = K[CHE + 2] - 0.05; break;
        case ARM: x = (J[CHE] + K[CHE]) / 2; y = J[CHE + 1] - 0.14; z = J[CHE + 2] + fz * 0.1; break;
        case UP: { const w = this.prop && this.prop.name === 'lantern' ? this.prop.size * 0.42 : 0.06; x = q.side * (w + 0.012 * a); y = (this.prop ? 1.06 - w * 0.55 : 1.035) + 0.02 * (a ? 1 : 0) + (this.sits ? this.two[0].to[HIP] - STAND : 0); z = a === (q.she ? 0 : 1) ? 0.03 : -0.03; break; }
        case OUT: { const w = Math.sin(this.phase * TAU + (q.she ? 0.4 : 0)) * 0.07; x += lx * 0.13 * h - fx * (0.13 - w) * h; y -= (0.2 + 0.02 * a) * h; z += lz * 0.13 * h - fz * (0.13 - w) * h; break; }
        case WING: x += lx * 0.25 * h - fx * 0.12 * h; y += 0.03 * h + 0.012 * Math.sin(this.t * 1.7 + a); z += lz * 0.25 * h - fz * 0.12 * h; break;
        case OPEN: x += fx * 0.24 * h + lx * 0.09 * h; y -= 0.015 * h; z += fz * 0.24 * h + lz * 0.09 * h; break;
        case WALTZ: { const m = this.two; x = (m[0].J[CHE] + m[1].J[CHE]) / 2; y = m[0].J[CHE + 1] - 0.005 + 0.01 * Math.sin(this.phase * TAU); z = (m[0].J[CHE + 2] + m[1].J[CHE + 2]) / 2 + 0.24; break; }
        case HALO: { const m = this.two[1].J, e = this.halo; x = lerp(x + lx * 0.12, m[HED] + (this.only >= 0 ? s * 0.02 : 0), e); y = lerp(y - 0.1, m[HED + 1] + 0.155, e); z = lerp(z + 0.05, m[HED + 2], e); if (this.only === 0) { x = J[HED] + s * 0.02; y = J[HED + 1] + 0.15; z = J[HED + 2]; } break; }
        case HAIRS: x = K[HED] - o.fx * HR * 1.05; y = K[HED + 1] - 0.035; z = K[HED + 2] + 0.05; break;
        case MOUTH: x = J[HED] + Math.sin(q.yaw) * HR * 0.95; y = J[HED + 1] - 0.058; z = J[HED + 2] + Math.cos(q.yaw) * HR + 0.03; break;
        case POINT: { const b = Noise.noise2(this.t * 1.1, q.seed + 50) * 0.05, l = (UPPER + FORE) * h * 0.97; this.towards(x, y, z); const vx = V3[0] - V3[1] * b, vy = V3[1] + V3[0] * b; x += vx * l; y += vy * l; z += fz * 0.02; break; }
        case LINE: {
          // Both hands on the line, one above the other. While running it is held up behind
          const g = Math.sin(this.t * 1.6) * 0.012 + Noise.noise2(this.t * 0.9, 77) * 0.02, l = this.gait === 3 ? 0.3 * h : 0.2 + (q.she ? 0.045 * a : -0.03), two = this.two;
          if (this.gait === 3) this.towards(x, y, z); else { this.towards(0, 0.75, 0); x = (two[0].J[CHE] + two[1].J[CHE]) / 2; y = two[1].J[CHE + 1] - 0.05; z = two[1].J[CHE + 2] + 0.05; }
          x += V3[0] * (l + g) + (this.gait === 3 ? 0 : fx * 0.09); y += Math.max(-0.1, V3[1]) * (l + g);
          break;
        }
        case TOSS: {
          const w = this.throws[q.she ? 1 : 0], u = w ? w.t : 0, back = smooth(0, 0.3, u) * (1 - smooth(0.3, 0.52, u)), out = smooth(0.3, 0.55, u) * (1 - smooth(0.66, 1, u));
          const rx = J[CHE] + fx * 0.12 + lx * 0.055, ry = J[PEL + 1] + 0.135, rz = J[CHE + 2] + fz * 0.12 + lz * 0.055;
          x = rx + lx * (0.24 * out + 0.03 * back) + fx * (0.13 * out - 0.05 * back); y = ry + 0.075 * back + 0.02 * out + 0.05 * Math.sin(PI * clamp((u - 0.3) / 0.3, 0, 1)); z = rz + lz * (0.24 * out + 0.03 * back) + fz * (0.13 * out - 0.05 * back);
          break;
        }
        case LAP: {
          const up = this.sits ? J[PEL + 1] + 0.065 : J[PEL + 1];
          if (this.sits && this.seat < 0.1 * this.at.scale && !q.she) { x += lx * 0.05 - fx * 0.12; y = J[PEL + 1] - 0.03; z += lz * 0.05 - fz * 0.12; }     // leans on it
          else { x = J[PEL] + q.gx * 0.15 + lx * 0.03; y = up; z = J[PEL + 2] + q.gz * 0.15 + lz * 0.03; }
          break;
        }
        default: {
          const run = this.gait === 3, w = run ? 0.04 + Math.sin(this.phase * TAU + (a ? 0 : PI)) * 0.19 : this.gait === 1 ? Math.sin(this.phase * TAU + (a ? 0 : PI)) * 0.12 : 0.012;
          x += lx * 0.018 * h + fx * (w + 0.012); y -= (run ? 0.2 - Math.max(0, w) * 0.5 : 0.318 - Math.abs(w) * 0.12) * h; z += lz * 0.018 * h + fz * (w + 0.012);
        }
      }
      T3[0] = x; T3[1] = y; T3[2] = z;
    }

    limbs(q, o) {
      const J = q.J, h = q.h, fx = q.fx, fz = q.fz, p = this.p;
      for (let a = 0; a < 2; a++) {
        const s = a ? -1 : 1, lx = fz * s, lz = -fx * s, k = this.spin ? this.only >= 0 ? this.name === 'sit-spin' ? OPEN : HALO : q.kind[a] === WALTZ ? HALO : q.she ? SIDE : q.kind[a] === WAIST ? SIDE : q.kind[a] : q.kind[a], glued = p < 1 && q.stuck[a] && (k === LANTERN || k === UP) && this.prop;
        this.reach(q, o, a, glued ? LANTERN : k);
        let x = T3[0], y = T3[1], z = T3[2];
        // Into a twirl and out of it the hands travel, they do not jump
        if (k !== q.was[a]) { q.was[a] = k; if (this.spin || q.late[a] > 0) q.late[a] = 1; else q.late[a] = this.wasSpin ? 1 : 0; q.from3[a * 3] = J[HA + a * 3] - J[CHE]; q.from3[a * 3 + 1] = J[HA + a * 3 + 1] - J[CHE + 1]; q.from3[a * 3 + 2] = J[HA + a * 3 + 2] - J[CHE + 2]; }
        if (q.late[a] > 0) { q.late[a] = Math.max(0, q.late[a] - this.dt / 0.4); const e = ease(1 - q.late[a]), i = a * 3; x = lerp(J[CHE] + q.from3[i], x, e); y = lerp(J[CHE + 1] + q.from3[i + 1], y, e); z = lerp(J[CHE + 2] + q.from3[i + 2], z, e); }
        if (p < 1 && !glued) {
          const e = ease((p - HAND[0]) / (HAND[1] - HAND[0])), i = a * 3;
          const ax = J[CHE] + q.hold[i] * fx + q.hold[i + 2] * fz, ay = J[CHE + 1] + q.hold[i + 1], az = J[CHE + 2] + q.hold[i] * fz - q.hold[i + 2] * fx;
          // Rising or falling hands swing out in front, they do not scrape past the shoulder
          const out = 0.2 * Math.min(1, Math.abs(y - ay) / 0.5) * Math.sin(e * PI);
          x = ax + (x - ax) * e + fx * out; y = ay + (y - ay) * e; z = az + (z - az) * e + fz * out;
        }
        // Elbows hang down and a little out; behind the other one's back they point back
        const wrap = k === SHOULDER || k === WAIST || k === BACK || k === HAIRS, up = k === UP ? 0.35 : k === NECK ? 0.1 : 0;
        const back = wrap ? 0.5 : k === UP ? -0.6 : k === HANDLE ? -0.15 : 0.35;
        const px = lx * 0.4 - fx * back, py = k === SHOULDER ? -0.1 : -1 + up * 2, pz = lz * 0.4 - fz * back;
        bend(J, SH + a * 3, EL + a * 3, HA + a * 3, UPPER * h, FORE * h, x, y, z, px, py, pz, q.elbow, a * 3, q.wet && this.dt > 0 ? damp(9, this.dt) : 1);
      }
      const c = q.c, spun = q.spin || 0, cs = Math.cos(spun), sn = Math.sin(spun), swing = this.sits && (this.hang || this.seat > 0.27 * this.at.scale) ? 0.035 : 0;
      for (let a = 0; a < 2; a++) {
        const s = a ? -1 : 1, f = a ? FB : FA, w = swing * Math.sin(this.t * (1.25 + 0.2 * a) + q.seed + a * 1.7);
        const sx = J[PEL] - c[X];
        bend(J, HJ + a * 3, KN + a * 3, AN + a * 3, THIGH * h, SHIN * h, (spun ? c[X] + (c[f] - c[X]) * cs + (c[f + 2] - c[Z]) * sn : c[f]) + q.gx * w + sx * (this.sits ? 0.6 : 0), c[f + 1] + Math.abs(w) * 0.2, (spun ? c[Z] - (c[f] - c[X]) * sn + (c[f + 2] - c[Z]) * cs : c[f + 2]) + q.gz * w,
          q.gx + q.gz * s * 0.12, 0.25, q.gz - q.gx * s * 0.12);
      }
    }

    // Hair and hem are heavy enough to lag and light enough to blow
    cloth(q, dt, go, wind) {
      const J = q.J, gx = Math.sin(q.yaw), t = this.t, h = q.h, L = 0.066 * h;
      const ax = J[HED] - gx * HR * h * 0.5, ay = J[HED + 1] - 0.01 * h, back = -q.fx;
      const steps = q.wet ? Math.max(1, Math.ceil(dt / 0.02)) : 1, d = dt / steps;
      if (!q.wet) { q.hx[0] = ax; q.hy[0] = ay; for (let i = 1; i < 5; i++) { q.hx[i] = ax + back * 0.012 * i; q.hy[i] = ay - L * i; q.hu[i] = q.hv[i] = 0; } q.wet = true; }
      const w = clamp(wind, -1.6, 1.6);
      for (let i = 1; i < 5; i++) q.hx[i] -= go * 0.6;
      for (let s = 0; s < steps; s++) {
        q.hx[0] = ax; q.hy[0] = ay;
        for (let i = 1; i < 5; i++) {
          const flutter = Noise.noise2(t * (1.1 + Math.abs(w)) - i * 0.55, q.seed + 21) * (0.05 + 0.16 * Math.abs(w)), ang = w * (0.14 + 0.17 * i) + flutter + back * 0.1;
          let tx = q.hx[i - 1] + Math.sin(ang) * L, ty = q.hy[i - 1] - Math.cos(ang) * L;
          // It lies on the back, it does not pass through it
          if (Math.abs(back) > 0.5) { const wall = lerp(J[CHE], J[WST], clamp((J[CHE + 1] - ty) / 0.15, 0, 1)) + back * (0.052 + 0.01 * i) * h; if ((tx - wall) * back < 0) tx = wall; }
          const kk = 190 - i * 32, cc = 17 - i * 2;
          q.hu[i] += ((tx - q.hx[i]) * kk - q.hu[i] * cc) * d; q.hv[i] += ((ty - q.hy[i]) * kk - q.hv[i] * cc) * d;
          q.hx[i] += q.hu[i] * d; q.hy[i] += q.hv[i] * d;
        }
      }
      q.hem -= go * 0.6;
      const want = w * 0.034 + Noise.noise2(t * (0.8 + Math.abs(w)), q.seed + 33) * (0.004 + 0.016 * Math.abs(w));
      q.hemV += ((want - q.hem) * 46 - q.hemV * 8) * Math.min(dt, 0.04); q.hem = clamp(q.hem + q.hemV * Math.min(dt, 0.04), -0.09, 0.09);
    }

    /* ---------- Painting ---------- */

    // World to dots
    dot(x, y, z) {
      if (this.mirror) x = -x;
      const Y = y - z * CAM;
      this.sx = this.ox + (x * this.ct + Y * this.st) * this.kx; this.sy = this.oy - (Y * this.ct - x * this.st) * this.ky;
    }
    // One station of a limb: a point, and half its width in heights
    st_(i, x, y, z, w, least) { this.dot(x, y, z); LX[i] = this.sx; LY[i] = this.sy; LW[i] = Math.max(least === undefined ? this.thin : least, w * this.kx); }
    joint(i, J, a, w) { this.st_(i, J[a], J[a + 1], J[a + 2], w); }

    room() {
      const S = this.S, sc = this.at.scale, um = this.prop && this.prop.name === 'umbrella';
      const hang = this.hang || this.seat > 0.27 * sc;
      const wide = this.name === 'pointing' || this.name === 'running' || this.name === 'feeding' || this.name === 'dancing' || this.name === 'gliding' || this.name === 'reaching' || this.name === 'spiral' || this.name === 'sit-spin' || (this.ink && this.far), cols = Math.ceil(sc * (um ? 1.95 : wide ? 1.55 : 1.24)) + 4, up = Math.ceil(sc * ((um ? 1.72 : 1.34) + (this.seat / sc) * 0.6) / S.aspect) + 2, down = Math.ceil(sc * (hang ? 0.34 : 0.1) / S.aspect) + 2;
      if (!this.ink || cols > this.ink.cols || up > this.up || down > this.down || um !== this.um) {
        const g = this.ink && um === this.um ? 1.15 : 1;
        this.far = !um && wide; this.up = Math.ceil(up * g); this.down = Math.ceil(down * g); this.um = um;
        this.ink = new Ink(Math.ceil(cols * g), this.up + this.down, S.atlas);
      }
    }

    revolve() {
      const c = Math.cos(this.whirl), n = Math.sin(this.whirl);
      for (let k = 0; k < 2; k++) {
        const q = this.two[k], J = q.J, back = this.keep[k], h0 = J[HED];
        back.set(J); q.old = [q.fx, q.fz, q.gx, q.gz, q.yaw]; q.hairs = q.hx.slice();
        for (let i = 0; i < JN; i += 3) { const x = J[i], z = J[i + 2]; J[i] = x * c + z * n; J[i + 2] = z * c - x * n; }
        const fx = q.fx, fz = q.fz, gx = q.gx, gz = q.gz;
        q.fx = fx * c + fz * n; q.fz = fz * c - fx * n; q.gx = gx * c + gz * n; q.gz = gz * c - gx * n; q.yaw += this.whirl;
        for (let i = 0; i < 5; i++) q.hx[i] = J[HED] + (q.hairs[i] - h0) * Math.max(-1, Math.min(1, c)) - (1 - Math.abs(c)) * 0.02 * i * q.fx;
      }
    }
    unwind() {
      for (let k = 0; k < 2; k++) { const q = this.two[k]; q.J.set(this.keep[k]); [q.fx, q.fz, q.gx, q.gz, q.yaw] = q.old; q.hx.set(q.hairs); }
    }

    paint() {
      this.room();
      const S = this.S, ink = this.ink, at = this.at, sc = at.scale, L = this.lit;
      this.ix = Math.floor(at.x); this.iy = Math.floor(at.y); this.px = at.x; this.py = at.y; this.paintTilt = this.tilt;
      const mid = ink.cols >> 1;
      this.ox = (mid + at.x - this.ix) * 2; this.oy = (this.up + at.y - this.iy) * 4; this.mid = mid;
      this.kx = sc * 2; this.ky = sc * 4 / S.aspect; this.ct = Math.cos(this.tilt); this.st = Math.sin(this.tilt);
      this.thin = sc < 14 ? 0.5 : sc < 22 ? 0.62 : 0.7; this.fine = sc < 14 ? 2 : sc < 34 ? 3 : 4;
      this.big = 1 + 0.42 * smooth(24, 9, sc);                 // small people get bigger heads
      ink.dot = sc; ink.foot = this.oy; ink.tall = this.ky; ink.clear();
      // Colour of the figures from head to foot
      const a = L.body, b = L.shade;
      for (let y = 0; y < ink.h; y++) {
        const v = clamp((this.oy - y) / this.ky, 0, 1), k = y * 3;
        for (let i = 0; i < 3; i++) ink.amb[k + i] = b[i] + (a[i] - b[i]) * v;
        ink.lum[y] = (ink.amb[k] * 0.35 + ink.amb[k + 1] * 0.45 + ink.amb[k + 2] * 0.2) * 2.7 + 0.03;
      }
      const side = (L.rimSide < 0 ? -1 : 1);
      ink.show = L.show; ink.side = side; ink.warm = L.warm;
      const pr = this.prop, lamp = pr && pr.name === 'lantern';
      if (lamp) { const f = 0.86 + 0.14 * Noise.noise2(this.t * 2.6, 3) + 0.08 * Noise.noise2(this.t * 7, 8); this.fresh = smooth(0, 0.7, this.t - pr.born); this.flick = f * pr.lit * this.fresh; ink.warm = Math.max(ink.warm, 0.9 * pr.lit * this.fresh) * f; }
      if (ink.warm > 0) {
        if (lamp) this.dot(this.hand[0], this.hand[1], this.hand[2]);
        else if (L.warmAt) { this.sx = (L.warmAt.x - this.ix + mid) * 2; this.sy = (L.warmAt.y - this.iy + this.up) * 4; }
        else this.dot(0, this.two[0].J[CHE + 1] - 0.1, 0.1);
        ink.wx = this.sx; ink.wy = this.sy; ink.wr = sc * 2 * L.warmReach; ink.wc.set(L.warmColor);
      }
      this.paintWhirl = this.whirl;
      const turned = this.whirl % TAU !== 0;
      if (turned) this.revolve();
      this.scene(ink);
      if (turned) this.unwind();
      ink.edge(L.rim, L.rimPower, side);
      ink.resolve(L.glow);
      this.dirty = false;
    }

    /* Bodies, arms and what they hold, from the farthest to the nearest.
       Codes: 0, 1 bodies; 2..13 pieces of arms; 14, 15 pole and dome; 16 lantern */
    scene(ink) {
      const K = this.K, O = this.ORD, two = this.two, pr = this.prop;
      let n = 0;
      const put = (code, z) => { let i = n++; while (i > 0 && K[i - 1] > z) { K[i] = K[i - 1]; O[i] = O[i - 1]; i--; } K[i] = z; O[i] = code; };
      for (let i = 0; i < 2; i++) {
        if (this.only >= 0 && i !== this.only) continue;
        const q = two[i], J = q.J;
        put(i, J[PEL + 2] + (q.she ? 0.004 : 0));
        for (let a = 0; a < 2; a++) {
          const s = SH + a * 3, e = EL + a * 3, h = HA + a * 3, code = 2 + i * 6 + a * 3, k = q.kind[a], over = k === SHOULDER || k === WAIST || k === HAIRS;
          const flank = Math.abs(q.fx) > 0.6;
          put(code, (J[s + 2] + J[e + 2]) / 2 + (flank ? 0 : 0.03)); put(code + 1, (J[e + 2] + J[h + 2]) / 2 + (flank ? 0.002 : over ? 0.01 : 0.03));
          put(code + 2, J[h + 2] + (over ? 0.12 : 0.035));
        }
      }
      if (pr && pr.name === 'umbrella') { put(14, this.hand[2] - (this.P.turn > 0.5 ? 0.1 : 0)); put(15, 0.5); }
      else if (pr) put(16, this.hand[2] + 0.012);
      this.layer = 2;
      for (let i = 0; i < n; i++) {
        const c = O[i];
        this.layer += 2;
        if (c < 2) this.body(ink, two[c]); else if (c < 14) { const q = two[(c - 2) / 6 | 0], m = (c - 2) % 6; this.arm(ink, q, m / 3 | 0, m % 3); }
        else if (c === 14) this.pole(ink); else if (c === 15) this.dome(ink); else this.paper(ink);
      }
    }

    arm(ink, q, a, part) {
      const J = q.J, s = SH + a * 3, e = EL + a * 3, h = HA + a * 3, W = this.wear[q.she ? 1 : 0], k = q.h * (q.she ? 0.86 : 1.06), who = q.she ? 2 : 1, coat = W.coat ? 1.18 : 1;
      const bare = q.she && !W.coat;                     // short sleeves
      if (part === 0) { this.joint(0, J, s, 0.031 * k * coat); this.joint(1, J, e, 0.027 * k * coat); ink.fill(loft(2, 0, 1), bare ? SKIN : W.top, 1.05, who, this.layer | 1); }
      else if (part === 1) { this.joint(0, J, e, 0.027 * k * coat); this.joint(1, J, h, (W.coat ? 0.025 : 0.019) * k); ink.fill(loft(2, 0, 1), bare ? SKIN : W.top, 1.08, who, this.layer | 1); }
      else { this.dot(J[h], J[h + 1], J[h + 2]); this.disc(ink, this.sx, this.sy, Math.max(this.thin * 0.9, 0.021 * k * this.kx), SKIN, 1.05, who, this.layer | 1); }
    }

    disc(ink, x, y, r, m, tone, who, layer, shader, glow) {
      for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; QX[i] = x + Math.cos(a) * r; QY[i] = y + Math.sin(a) * r; }
      ink.fill(10, m, tone, who, layer, shader, glow);
    }

    // Half width of something round but flat, seen from where it is turned
    wide(w, d, c, s) { return Math.sqrt(w * w * c * c + d * d * s * s); }

    body(ink, q) {
      const J = q.J, k = q.she ? 1 : 0, h = q.h, W = this.wear[k], who = k + 1, ly = this.layer & 254, c = q.fz, s = q.fx, pc = q.gz, ps = q.gx, wide = this.wide;
      const back = Math.cos(q.yaw) < 0.25;                       // her hair hangs on our side
      if (q.she && !back) this.mane(ink, q, who, ly);
      // Legs, the farther one first
      const first = J[KN + 2] + J[AN + 2] <= J[KN + 5] + J[AN + 5] ? 0 : 1;
      const seat = q.seat, low = seat > 0.5;
      if (!low || q.she) { this.leg(ink, q, first, W, who, ly); this.leg(ink, q, 1 - first, W, who, ly); }
      // Skirt or coat: from the waist along the thighs, then hanging down
      const kx = (J[KN] + J[KN + 3]) / 2, ky = (J[KN + 1] + J[KN + 4]) / 2, kz = (J[KN + 2] + J[KN + 5]) / 2, ax = (J[AN] + J[AN + 3]) / 2, ay = (J[AN + 1] + J[AN + 4]) / 2, az = (J[AN + 2] + J[AN + 5]) / 2;
      const hipW = q.she ? 0.077 * h : 0.074 * h, hipD = q.she ? 0.066 * h : 0.06 * h;
      const spread = Math.min(0.06, Math.abs(J[AN] - J[AN + 3]) * 0.24 + Math.abs(J[KN] - J[KN + 3]) * 0.2);
      if (q.she || !low) {
        const u = W.hem, hx = q.hem * Math.min(1.6, u), f = W.flare * h;
        this.st_(0, J[WST], J[WST + 1], J[WST + 2], wide(q.she ? 0.054 * h : 0.076 * h, 0.05 * h, pc, ps));
        this.st_(1, J[PEL], J[PEL + 1] + 0.012, J[PEL + 2], wide(hipW, hipD, pc, ps) + f * 0.12);
        const t1 = Math.min(1, u), m = 0.55 * t1;
        this.st_(2, J[PEL] + (kx - J[PEL]) * m + hx * 0.3, J[PEL + 1] + (ky - J[PEL + 1]) * m, J[PEL + 2] + (kz - J[PEL + 2]) * m, wide(hipW, hipD, pc, ps) + f * 0.55 * t1 + spread * 0.4);
        this.st_(3, J[PEL] + (kx - J[PEL]) * t1 + hx * 0.75, J[PEL + 1] + (ky - J[PEL + 1]) * t1, J[PEL + 2] + (kz - J[PEL + 2]) * t1, wide(hipW, hipD, pc, ps) + f * t1 + spread);
        let n = 4;
        if (u > 1) { const t2 = u - 1; this.st_(4, kx + (ax - kx) * t2 + hx * 1.1, ky + (ay - ky) * t2, kz + (az - kz) * t2, wide(hipW, hipD, pc, ps) + f * 1.5 + spread * 0.8); n = 5; }
        else if (q.she && u > 0.7 && seat > 0.05) {
          // Over the knees the hem hangs down
          const x = LX[3], y = LY[3], wd = LW[3];
          this.st_(4, kx + ps * 0.012 + hx * 0.5, ky - 0.06, kz + pc * 0.012, wide(hipW, 0.035 * h, pc, ps)); n = 5;
          LX[4] = x + (LX[4] - x) * seat; LY[4] = y + 0.5 + (LY[4] - y - 0.5) * seat; LW[4] = wd + (LW[4] - wd) * seat;
        }
        const behind = seat * smooth(0.75, 0.5, Math.abs(ps)) * (pc < 0 ? 1 : 0);
        // Seated and seen from behind: the skirt spreads on the seat, the thighs are out of sight
        if (behind > 0) for (let i = 2; i < (u > 1 ? 4 : n); i++) {
          const x = LX[i], y = LY[i], wd = LW[i];
          this.st_(i, J[PEL] + hx * 0.2 * (i - 1), J[PEL + 1] - 0.012 - 0.014 * i, J[PEL + 2], hipW + f * (0.25 + 0.07 * i));
          LX[i] = x + (LX[i] - x) * behind; LY[i] = y + (LY[i] - y) * behind; LW[i] = wd + (LW[i] - wd) * behind;
        }
        ink.fill(loft(n, 3, this.fine), W.top, 0.94, who, ly);
      }
      // Torso
      const fat = W.coat ? 1.1 : 1, bust = q.she ? 0.010 * h : 0.004;
      const P = 0.5, mx = J[WST] + (J[CHE] - J[WST]) * P, my = J[WST + 1] + (J[CHE + 1] - J[WST + 1]) * P, mz = J[WST + 2] + (J[CHE + 2] - J[WST + 2]) * P;
      this.st_(0, J[PEL], J[PEL + 1] - (low ? 0.03 : 0), J[PEL + 2], wide(hipW, hipD, pc, ps) * fat);
      this.st_(1, J[WST], J[WST + 1], J[WST + 2], wide(q.she ? 0.054 * h : 0.075 * h, q.she ? 0.045 * h : 0.053 * h, c, s) * fat);
      this.st_(2, mx + s * bust, my, mz + c * bust, wide(q.she ? 0.072 * h : 0.096 * h, q.she ? 0.060 * h : 0.062 * h, c, s) * fat);
      this.st_(3, J[CHE] + s * bust * 0.3, J[CHE + 1] - 0.024 * h, J[CHE + 2], wide(q.she ? 0.078 * h : 0.11 * h, q.she ? 0.05 * h : 0.058 * h, c, s) * fat);
      this.st_(4, J[CHE], J[CHE + 1] + 0.02 * h, J[CHE + 2], wide(q.she ? 0.036 * h : 0.048 * h, 0.032 * h, c, s) * fat);
      ink.fill(loft(5, 3, this.fine), W.top, 1, who, ly);
      if (low && !q.she) { this.leg(ink, q, first, W, who, ly); this.leg(ink, q, 1 - first, W, who, ly); }
      // Neck
      this.st_(0, J[CHE], J[CHE + 1] + 0.008, J[CHE + 2], 0.03 * h); this.st_(1, J[HED], J[HED + 1] - HR * h * 0.5, J[HED + 2], 0.027 * h);
      ink.fill(loft(2, 3, 1), W.coat ? W.top : SKIN, 0.86, who, ly);
      if (W.scarf) this.scarf(ink, q, W, who, ly);
      this.head(ink, q, W, who, ly);
      if (q.she && back) this.mane(ink, q, who, ly);
      if (q.she && W.hat) this.hat(ink, q, W, who, ly);
    }

    leg(ink, q, a, W, who, ly) {
      const J = q.J, h = q.h, m = q.she ? 0.8 : 1, i = a * 3, tone = a === (q.she ? 0 : 1) ? 1 : 0.88;
      this.joint(0, J, HJ + i, 0.044 * h * m); this.joint(1, J, KN + i, 0.032 * h * m); this.joint(2, J, AN + i, 0.021 * h * m + (q.she ? 0 : 0.004));
      ink.fill(loft(3, 0, this.fine), W.leg, 0.92 * tone, who, ly);
      // Foot
      const toe = q.c[(a ? FB : FA) + 3], fx = q.gx, fz = q.gz, x = J[AN + i], y = J[AN + i + 1], z = J[AN + i + 2], cs = Math.cos(toe), sn = Math.sin(toe), l = 0.082 * h;
      const hx = x - fx * 0.022 * h * cs, hy = y - 0.014 + 0.02 * sn, tx = x + fx * l * cs, ty = y - 0.017 - l * sn, tz = z + fz * l * cs;
      this.st_(0, hx, hy, z, 0.017 * h); this.st_(1, tx, ty, tz, 0.013 * h);
      ink.fill(loft(2, 0, 1), W.shoe, 0.9 * tone, who, ly);
      if (this.gait === 2 || this.skates) {
        this.st_(0, x - fx * 0.05 * h * cs, ty - 0.012 + 0.05 * sn, z, 0.004, 0.42); this.st_(1, x + fx * 0.1 * h * cs, ty - 0.012, tz, 0.004, 0.42);
        ink.fill(loft(2, 3, 1), STEEL, 1.5, who, ly);
      }
    }

    // Local head coordinates (u right, v up, in half heads) to an outline point
    face_(i, u, v) { const r = this.hr; QX[i] = this.hcx + (u * this.hc * 0.88 + v * this.hs) * r; QY[i] = this.hcy - (v * this.hc - u * this.hs * 0.88) * r * this.ky / this.kx; }

    head(ink, q, W, who, ly) {
      const J = q.J, k = q.she ? 1 : 0, mir = this.mirror ? -1 : 1;
      this.dot(J[HED], J[HED + 1], J[HED + 2]);
      this.hcx = this.sx; this.hcy = this.sy; this.hr = Math.max(1.5, HR * q.h * this.kx) * this.big;
      const yaw = q.yaw * mir, s = Math.sin(yaw), c = Math.cos(yaw), m = s < 0 ? -1 : 1, S1 = Math.abs(s), side = smooth(0.45, 0.95, S1);
      const turn = clamp(-q.pitch * s, -0.7, 0.7) + q.roll * mir + this.tilt + Math.atan2(J[NEK] - J[PEL], J[NEK + 1] - J[PEL + 1]) * 0.35 * mir;
      this.hc = Math.cos(turn); this.hs = Math.sin(turn);
      const hair = HAIR[k], up = clamp(q.pitch, -0.6, 0.8) * (1 - side);
      // Skull with hair on it: longer front to back than wide
      const N = 16, grow = q.she ? 1.09 : 1.05;
      for (let i = 0; i < N; i++) {
        const a = i / N * TAU, u = Math.cos(a), v = Math.sin(a), r = grow * (v > 0 ? 1.03 : 0.96);
        // His hair stands up a little at the front
        const tuft = !q.she && v > 0.45 ? 0.1 * (1 + u * m * S1 * 0.7) : 0;
        this.face_(i, u * r * (1 + 0.1 * side) - m * 0.1 * side, v * (r + tuft) + 0.02 - (u * m < 0 && v < 0 ? 0.06 * side : 0));
      }
      ink.fill(N, hair, 1, who, ly);
      // The face slides around the head like a mask on a ball
      const half = q.she ? 1.22 : 1.42, hy = Math.atan2(S1, c), l = Math.max(-HALF, hy - half), rr = Math.min(HALF, hy + half);
      if (l < HALF - 0.12) {
        const xl = Math.sin(l), xr = Math.sin(rr), n = FV.length, brow = q.she ? 0.4 : 0.46;
        for (let i = 0; i < n; i++) {
          const v = Math.min(FV[i], brow), ov = Math.sqrt(Math.max(0, 1 - v * v * 0.94)) * (v < -0.35 ? 1 + (v + 0.35) * 0.28 : 1);
          this.face_(i, m * lerp(Math.min(xr, ov * 0.97), FX_[i], side), v + up * 0.18);
        }
        const inner = [brow, 0.1, -0.45, -0.84];
        for (let i = 3; i >= 0; i--) {
          const v = inner[i], ov = Math.sqrt(Math.max(0, 1 - v * v * 0.94));
          this.face_(n + 3 - i, m * Math.max(-ov * 0.97, xl + (i === 3 ? 0.12 : i === 0 ? 0.1 : 0) * side), v + up * 0.18 - (i === 3 ? 0.03 * side : 0));
        }
        ink.fill(n + 4, SKIN, 1.24, who, ly);
        // Eyes only where there is room for them
        if (this.at.scale >= 27 && this.name !== 'kiss') {
          const e = Math.max(0.5, this.hr * 0.11);
          for (let i = -1; i <= 1; i += 2) {
            const a = yaw + i * 0.42, u = Math.sin(a);
            if (Math.cos(a) < 0.25) continue;
            this.face_(0, u * 0.94, 0.03 + up * 0.25); const x = QX[0], y = QY[0];
            this.disc(ink, x, y, e, EYE, 0.7, who, ly);
          }
        }
      }
    }

    // Her long hair, from the crown down the back
    mane(ink, q, who, ly) {
      const J = q.J, h = q.h, side = Math.abs(Math.sin(q.yaw)), w = HR * h * (1 - 0.34 * smooth(0.4, 1, side)) * lerp(1, this.big, 0.5), z = J[HED + 2] - q.fz * 0.05;
      const top = J[HED + 1] + HR * h * 0.35, gx = Math.sin(q.yaw);
      this.st_(0, J[HED] - gx * HR * h * 0.34, top, z, w * 0.94);
      this.st_(1, q.hx[0], q.hy[0], z, w * 1.02);
      for (let i = 1; i < 5; i++) this.st_(i + 1, q.hx[i], q.hy[i], z, w * MANE[i]);
      ink.fill(loft(6, 0, this.fine), HAIR[1], 1.04, who, ly);
      // A loose strand, only when they are large enough
      if (this.at.scale >= 24) {
        const g = Noise.noise2(this.t * 0.9, 61) * 0.02 + clamp(this.breeze, -1.4, 1.4) * 0.028;
        this.st_(0, q.hx[2] + g * 0.3, q.hy[2], z, 0.016); this.st_(1, q.hx[3] + g, q.hy[3] - 0.01, z, 0.011); this.st_(2, q.hx[4] + g * 2, q.hy[4] + 0.004, z, 0.004, 0.35);
        ink.fill(loft(3, 0, 2), HAIR[1], 1.16, who, ly);
      }
    }

    scarf(ink, q, W, who, ly) {
      const J = q.J, h = q.h, w = clamp(this.breeze, -1.4, 1.4), gx = q.fx, y = J[NEK + 1] - 0.004;
      if (!q.she || Math.abs(gx) > 0.5) {
        const t = w * 0.05 + 0.012 * Noise.noise2(this.t * 1.7, q.seed + 3), bx = J[NEK] - gx * 0.045 * h, k = q.she ? 0.7 : 1;
        this.st_(0, bx, y, J[NEK + 2], 0.02 * k); this.st_(1, bx - gx * 0.016 + t * 0.6, y - 0.07 * k, J[NEK + 2], 0.022 * k); this.st_(2, bx - gx * 0.02 + t * 1.5, y - 0.14 * k + Math.abs(t) * 0.5, J[NEK + 2], 0.021 * k);
        ink.fill(loft(3, 2, 2), W.scarf, 0.95, who, ly);
      }
      this.st_(0, J[NEK] - 0.04 * h, y, J[NEK + 2], 0.024 * h); this.st_(1, J[NEK] + 0.04 * h, y, J[NEK + 2], 0.024 * h);
      ink.fill(loft(2, 0, 1), W.scarf, 1.05, who, ly);
    }

    hat(ink, q, W, who, ly) {
      const s = Math.sin(q.yaw) * (this.mirror ? -1 : 1);
      for (let i = 0; i < 9; i++) { const a = PI * (i / 8), u = Math.cos(a) * 1.13 - s * 0.08, v = Math.sin(a) * 0.98 + 0.28; this.face_(i, u, v); }
      this.face_(9, -1.13 - s * 0.08, 0.1); this.face_(10, 1.13 - s * 0.08, 0.1 + 0.0);
      ink.fill(11, W.hat, 1, who, ly);
      this.face_(0, -s * 0.2, 1.42); const x = QX[0], y = QY[0];
      this.disc(ink, x, y, this.hr * 0.3, W.scarf || W.hat, 1.1, who, ly);
    }

    /* ---------- What they hold ---------- */

    hold(name, o) {
      this.dirty = true;                                     // never a frame between the old hands and the new thing
      if (!name) { this.prop = null; if (this.P) { this.freeze(); this.aim(); this.p = Math.min(this.p, 0.999); if (this.age > 0) { this.seconds = Math.max(0.5, this.seconds * 0.5); this.p = 0; } } return this; }
      const old = this.prop && this.prop.name === name ? this.prop : null;
      if (name === 'umbrella') {
        const p = Object.assign({ name, tilt: null, size: 1 }, old, o), c = Object.assign({}, CLOTH, o);
        p.stops = new Float32Array(9); for (let i = 0; i < 3; i++) setColor(T3, c.cloth[i]), p.stops.set(T3, i * 3);
        for (const k of ['edge', 'rib', 'pole']) { p[k] = new Float32Array(3); setColor(p[k], c[k]); }
        this.prop = p; if (p.tilt !== null) this.lean = p.tilt;
      } else if (name === 'lantern') this.prop = Object.assign({ name, size: 0.17, lit: 1, halo: 0.4, born: this.age > 0 ? this.t : -9 }, old, o);
      else throw new Error('They cannot hold: ' + name + '. Use umbrella, lantern or null.');
      if (!old) {
        const first = this.age === 0;
        this.freeze(); this.aim();
        if (first) { this.p = 1; this.hand.set(this.handTo); } else { this.handFrom.set(this.handTo); this.hand.set(this.handTo); this.p = 0; this.seconds = Math.min(this.seconds || 1, 0.9); }
      }
      return this;
    }

    // Umbrella coordinates: in units of his height / 17, y down, turned about the handle
    um_(i, x, y) {
      const l = this.lean + this.tilt, c = Math.cos(l), s = Math.sin(l), z = this.prop.size / 17, k = this.kx * z, ky = this.ky * z, X1 = x * (this.mirror ? -1 : 1);
      QX[i] = this.ux + (X1 * c - y * s) * k; QY[i] = this.uy + (X1 * s + y * c) * ky;
    }
    stroke(ink, n, w, col, layer) { for (let i = 0; i < n; i++) { LX[i] = QX[i]; LY[i] = QY[i]; LW[i] = w; } flat = col; ink.fill(loft(n, 3, 1), SKIN, 1, 3, layer, plain); }
    pole(ink) {
      this.dot(this.hand[0], this.hand[1], this.hand[2]); this.ux = this.sx; this.uy = this.sy;
      this.um_(0, 0, -8.6); this.um_(1, 0, 0.9);
      this.stroke(ink, 2, Math.max(0.5, 0.34 * this.kx / 17), this.prop.pole, this.layer);
    }
    dome(ink) {
      const p = this.prop, k = this.kx / 17 * p.size, ly = this.layer;
      this.dot(this.hand[0], this.hand[1], this.hand[2]); this.ux = this.sx; this.uy = this.sy;
      let n = 0;
      const curve = (x0, y0, x1, y1, x2, y2, x3, y3, m) => { for (let i = 0; i < m; i++) { const t = i / m, u = 1 - t; this.um_(n++, u * u * u * x0 + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t * t * t * x3, u * u * u * y0 + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t * t * t * y3 - 11); } };
      const quad = (x0, y0, x1, y1, x2, y2) => curve(x0, y0, x0 + (x1 - x0) * 2 / 3, y0 + (y1 - y0) * 2 / 3, x2 + (x1 - x2) * 2 / 3, y2 + (y1 - y2) * 2 / 3, x2, y2, 4);
      curve(-12, 3.4, -10.5, -6.6, 10.5, -6.6, 12, 3.4, 16);
      quad(12, 3.4, 9.6, 1.5, 7.2, 3); quad(7.2, 3, 3.8, 1.2, 0, 2.9); quad(0, 2.9, -3.8, 1.2, -7.2, 3); quad(-7.2, 3, -9.6, 1.5, -12, 3.4);
      const m = n; n = 0;
      // The light sits a little off the middle of the cloth
      const keepX = QX[0], keepY = QY[0];
      this.um_(0, 2, -12); domeX = QX[0]; domeY = QY[0]; QX[0] = keepX; QY[0] = keepY; domeR = 13 * k; domeC = p.stops;
      ink.fill(m, SKIN, 1, 3, ly, cloth, 0.06);
      const rib = Math.max(0.42, 0.26 * k);
      for (let i = -1; i <= 1; i++) { const x = i * 7.2; for (let j = 0; j <= 5; j++) { const t = j / 5, u = 1 - t; this.um_(j, 2 * u * t * x * 0.75 + t * t * x, u * u * -4.3 + 2 * u * t * -3.4 + t * t * 3 - 11); } this.stroke(ink, 6, rib, p.rib, ly); }
      n = 0; curve(-10.6, 0.2, -7.5, -5.7, 7.5, -5.7, 10.6, 0.2, 14); this.um_(n++, 10.6, 0.2 - 11);
      this.stroke(ink, n, Math.max(0.5, 0.38 * k), p.edge, ly);
      this.um_(0, 0, -16.8); this.um_(1, 0, -15.1); this.stroke(ink, 2, Math.max(0.5, 0.36 * k), p.edge, ly);
    }
    paper(ink) {
      const p = this.prop;
      this.dot(this.hand[0], this.hand[1], this.hand[2]);
      lantern(ink, this.sx, this.sy, Math.max(1.6, p.size * 0.5 * this.kx) * (0.3 + 0.7 * this.fresh), this.tilt + this.lean * 0.6, this.flick, this.layer);
    }

    /* ---------- For the scene ---------- */

    light(o) {
      const L = this.lit;
      for (const k in o) {
        if (COLORS.includes(k)) { if (typeof o[k] === 'string' ? L['_' + k] !== o[k] : true) { setColor(L[k], o[k]); L['_' + k] = typeof o[k] === 'string' ? o[k] : null; } }
        else L[k] = o[k];
      }
      return this;
    }

    draw(fb, o) {
      if (this.dirty || !this.ink) this.paint();
      const at = this.at, x = this.ix - this.mid + Math.round(at.x - this.px), y = this.iy - this.up + Math.round(at.y - this.py);
      this.bx = x; this.by = y;
      if (this.prop && this.prop.name === 'lantern' && this.prop.halo) { const p = this.anchor('lantern'), a = o && o.alpha !== undefined ? o.alpha : 1; halo(fb, this.S, p.x, p.y, at.scale * 0.62, this.prop.halo * this.flick * a); }
      fb.blit(this.ink.fb, x, y, o);
    }

    // Upside down below row y, as if in water or ice
    reflect(fb, o) {
      if (this.dirty || !this.ink) this.paint();
      o = o || {};
      const s = this.ink.fb, at = this.at, x0 = this.ix - this.mid + Math.round(at.x - this.px), y0 = this.iy - this.up + Math.round(at.y - this.py);
      const line = o.y === undefined ? Math.round(at.y) : Math.round(o.y), alpha = o.alpha === undefined ? 0.7 : o.alpha, fade = o.fade === undefined ? 0.6 : o.fade, squash = o.squash || 1;
      const T = o.tint || TINT, tall = Math.max(4, at.scale / this.S.aspect) * (this.um ? 1.6 : 1) * squash;
      const i0 = Math.max(0, this.ink.x0 >> 1), i1 = Math.min(s.cols - 1, this.ink.x1 >> 1);
      for (let r = Math.max(0, line); r < fb.rows; r++) {
        const src = line - 1 - Math.floor((r - line) / squash) - y0;
        if (src < 0) break;
        if (src >= s.rows) continue;
        const a = alpha * Math.max(0, 1 - (r - line) / tall * fade);
        for (let c = i0; c <= i1; c++) {
          const q = src * s.cols + c, ink = s.gl[q] ? s.ia[q] : 0;
          let ua = s.cov[q], la = s.lov[q];
          if (ua < 0.05 && la < 0.05 && ink < 0.05) continue;
          const x = x0 + c + (o.shift ? Math.round(o.shift(x0 + c, r)) : 0);
          if (x < 0 || x >= fb.cols) continue;
          let ur = s.br[q], ug = s.bg[q], ub = s.bb[q], lr = s.lr[q], lg = s.lg[q], lb = s.lb[q];
          if (ink) {
            // A block at the edge counts for its share of the cell
            const g = this.S.atlas.coverage[s.gl[q]] * ink;
            ur += (s.ir[q] - ur) * (ua > 0.5 ? g : 1); ug += (s.ig[q] - ug) * (ua > 0.5 ? g : 1); ub += (s.ib[q] - ub) * (ua > 0.5 ? g : 1);
            lr += (s.ir[q] - lr) * (la > 0.5 ? g : 1); lg += (s.ig[q] - lg) * (la > 0.5 ? g : 1); lb += (s.ib[q] - lb) * (la > 0.5 ? g : 1);
            ua = Math.max(ua, Math.min(1, g)); la = Math.max(la, Math.min(1, g));
          }
          fb.halves(r * fb.cols + x, lr * T[0], lg * T[1], lb * T[2], la * a, ur * T[0], ug * T[1], ub * T[2], ua * a);
        }
      }
    }

    // From the frame of the pair to cells
    place(x, y, z, out) {
      if (this.whirl) { const c = Math.cos(this.whirl), n = Math.sin(this.whirl), X0 = x; x = X0 * c + z * n; z = z * c - X0 * n; }
      if (this.mirror) x = -x;
      const Y = y - z * CAM, c = Math.cos(this.tilt), s = Math.sin(this.tilt);
      out.x = this.at.x + (x * c + Y * s) * this.at.scale; out.y = this.at.y - (Y * c - x * s) * this.at.scale / this.S.aspect;
      return out;
    }

    anchor(name) {
      const out = this.marks[name] || (this.marks[name] = { x: 0, y: 0 }), A = this.two[0].J, B = this.two[1].J;
      let x, y, z = 0;
      if (this.only >= 0 && (name === 'heads' || name === 'top')) { const q = this.two[this.only].J; return this.place(q[HED], q[HED + 1] + (name === 'top' ? HR * 1.2 : 0), q[HED + 2], out); }
      const h0 = HA + this.two[0].near * 3, h1 = HA + this.two[1].near * 3;
      switch (name) {
        case 'heads': x = (A[HED] + B[HED]) / 2; y = (A[HED + 1] + B[HED + 1]) / 2; break;
        case 'his-head': x = A[HED]; y = A[HED + 1]; break;
        case 'her-head': x = B[HED]; y = B[HED + 1]; break;
        case 'his-hand': x = A[h0]; y = A[h0 + 1]; z = A[h0 + 2]; break;
        case 'her-hand': x = B[h1]; y = B[h1 + 1]; z = B[h1 + 2]; break;
        case 'lantern': x = this.hand[0]; y = this.hand[1]; z = this.hand[2]; break;
        case 'line': case 'point': {
          const k = name === 'line' ? LINE : POINT, q = this.two[1].kind.includes(k) ? this.two[1] : this.two[0], i = HA + (q.kind[0] === k && (q.kind[1] !== k || q.J[HA + 1] > q.J[HA + 4]) ? 0 : 3);
          x = q.J[i]; y = q.J[i + 1]; z = q.J[i + 2]; break;
        }
        case 'feet': x = 0; y = 0; break;
        case 'top': x = (A[HED] + B[HED]) / 2; y = Math.max(A[HED + 1], B[HED + 1]) + HR * 1.2; break;
        case 'umbrella': { const g = this.prop && this.prop.size || 1, d = 16.4 / 17 * g, l = this.lean; x = this.hand[0] + Math.sin(l) * d; y = this.hand[1] + Math.cos(l) * d; z = this.hand[2]; out.w = 11.5 / 17 * g * this.at.scale; out.h = 8 / 17 * g * this.at.scale / this.S.aspect; out.tilt = l; break; }
        default: x = (A[h0] + B[h1]) / 2; y = (A[h0 + 1] + B[h1 + 1]) / 2; z = (A[h0 + 2] + B[h1 + 2]) / 2;
      }
      return this.place(x, y, z, out);
    }

    hit(x, y) {
      const s = this.ink && this.ink.fb;
      if (!s) return false;
      const c = Math.floor(x - (this.ix - this.mid + this.at.x - this.px)), r = Math.floor(y - (this.iy - this.up + this.at.y - this.py));
      for (let j = r - 1; j <= r + 1; j++) for (let i = c - 2; i <= c + 2; i++) {
        if (i < 0 || j < 0 || i >= s.cols || j >= s.rows) continue;
        const q = j * s.cols + i;
        if (s.gl[q] || s.cov[q] > 0.3 || s.lov[q] > 0.3) return true;
      }
      return false;
    }
  }

  const SPOT = { x: 0, y: 0 }, TINT = [0.6, 0.6, 0.66], EYE = [0.1, 0.05, 0.06];
  const MANE = [1, 1.04, 0.98, 0.78, 0.4];
  // A face from brow to chin: height, and how far each point stands out in profile
  const FV = [0.62, 0.34, 0.14, -0.08, -0.2, -0.32, -0.42, -0.52, -0.64, -0.8, -0.98];
  const FX_ = [0.78, 0.98, 0.94, 1.27, 1.02, 1.12, 1.02, 1.09, 0.97, 1.02, 0.7];

  WOL.placeCouple = (S, options) => new Couple(S, options || {});
  WOL.placeCouple.poses = Object.keys(POSES);
})(window);
