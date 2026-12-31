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
     context                which clothes: 'default' | 'hot' | 'cold' | 'rain' | 'night'. Leave it
                            out in a weather: js/data/outfits.js knows. What she picks in the
                            wardrobe shows up here by itself (js/engine/looks.js)
     outfit                 'summer' | 'rain' | 'winter' | 'evening', only used when neither
                            the context nor the weather is known
     wear      { him, her } slots to wear no matter what she picked: { dress: 'her-gown-orchid' }.
                            Also any time: S.couple.dress({ her: {...} }), S.couple.dress(null) = back
     seat      0            height of the seat above y, in units (0.2 of scale is a bench).
                            0 = on the ground. S.couple.seat can be set later; it does
                            not grow by itself with at.scale
     hang      false        legs dangle below the seat (cliff, pier). Happens by
                            itself when the seat is higher than a knee
     form      false        true: without a head, like in a shop window (WOL.wearThumb)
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
     'jumping'           in the air, knees up, arms wide. Lift at.y yourself   } alone, for the
     'ducking'           runs on, bent low                                      } runner game
     S.couple.hurry = 0..1    while running: longer steps, leaning into it
     'tumbled'           sat down on the ground, surprised. No harm done        }
     'cheering'          both arms up, on tiptoes (alone)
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
     S.couple.narrow = true           closer together, through a door. Counts from the next pose on
     S.couple.skates = true           blades under the shoes in every pose
     S.couple.laugh(seconds)          a fit of laughter on top of any pose
     S.couple.toss('he' | 'she', (x, y) => ...)   one throw, in 'feeding'. The function is
                called when the hand opens, with its place in cells
     S.couple.travel(heights)         steps for a way that at.x does not show (into the depth)
     S.couple.repaint()               paint them anew in this frame

   CLIMATE Where the context is 'cold' their breath shows now and then, and in the 'rain'
           coats shine a little. S.couple.breath = false turns the breath off.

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
  const IRIS = [0.4, 0.19, 0.11], E1 = 0.16, E2 = 0.34;       // the brown in their eyes, and how much skin shows through its two halves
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
  const SIDE = 0, MEET = 1, HANDLE = 2, LANTERN = 3, SHOULDER = 4, WAIST = 5, BACK = 6, NECK = 7, CHEST = 8, UP = 9, OUT = 10, LAP = 11, ARM = 12, TOSS = 13, POINT = 14, MOUTH = 15, LINE = 16, HAIRS = 17, HALO = 18, WALTZ = 19, OPEN = 20, WING = 21, HIGH = 22,
    WORK = 23, WAVE = 24, YELL = 25, KEYS = 26, FRETS = 27, STRUM = 28, BRUSH = 29, PHONE = 30, SIP = 31, HOLD = 32, CHEEK = 33, BELLY = 34, NAPE_ = 35, GRAB = 36, PILLOW = 37, HIPS = 38, STRETCH = 39, KNEES = 40, EDGE = 41, CROSSED = 42, EYES = 43, TUCK = 44;
  // The names a moment uses for them: pose('lying', { hands: ['belly', 'nape'] }), left hand first as they see it
  const HANDS = { side: SIDE, lap: LAP, mouth: MOUTH, high: HIGH, cheek: CHEEK, belly: BELLY, nape: NAPE_, grab: GRAB, pillow: PILLOW, hips: HIPS, stretch: STRETCH, knees: KNEES, edge: EDGE, crossed: CROSSED, eyes: EYES, tuck: TUCK, work: WORK, hold: HOLD, open: OPEN, out: OUT, wave: WAVE, wing: WING, sip: SIP };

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
    'sit-spin': { gap: 0.23, turn: 0, lean: [0, 0], fwd: [0.62, 0.55], roll: [0, 0], arms: [OPEN, OPEN, OPEN, OPEN], look: 'out', seconds: 0.9, hip: [0.52, 0.52] },
    'jumping': { gap: 0.23, turn: 0, lean: [0, 0], fwd: [0.16, 0.14], roll: [0, 0], arms: [WING, WING, WING, WING], look: 'out', seconds: 0.18 },
    'ducking': { gap: 0.23, turn: 0, lean: [0, 0], fwd: [1.0, 0.96], roll: [0, 0], arms: [SIDE, SIDE, SIDE, SIDE], look: 'out', seconds: 0.16, gait: 3, low: 0.66 },
    'tumbled': { gap: 0.23, turn: 0, lean: [0, 0], fwd: [-0.16, -0.14], roll: [0, 0], arms: [OPEN, OPEN, OPEN, OPEN], look: 'up', seconds: 0.35, hip: [0.2, 0.2] },
    'cheering': { gap: 0.23, turn: 0, lean: [0, 0], fwd: [-0.05, -0.05], roll: [0, 0], arms: [HIGH, HIGH, HIGH, HIGH], look: 'up', seconds: 0.5 },
    // Things people do in a house. Each works for the two of them and for one alone (js/themes/moments.js)
    'working': { gap: 0.21, turn: 0, lean: [0, 0], fwd: [0.07, 0.07], roll: [0, 0.02], arms: [WORK, WORK, WORK, WORK], look: 'down', seconds: 0.8 },
    'waving': { gap: 0.18, turn: 0.1, lean: [0, 0], fwd: [0, 0], roll: [0, 0.05], arms: [SIDE, WAVE, SIDE, WAVE], look: 'out', seconds: 0.5 },
    'calling': { gap: 0.2, turn: 0, lean: [0, 0], fwd: [-0.03, -0.03], roll: [0, 0], arms: [YELL, YELL, YELL, YELL], look: 'up', seconds: 0.45 },
    'keys': { gap: 0.13, turn: 0, lean: [0.02, 0.05], fwd: [0.06, 0.06], roll: [0.05, 0.12], arms: [KEYS, KEYS, KEYS, KEYS], look: 'down', seconds: 0.9, sit: true },
    'strumming': { gap: 0.17, turn: 0.1, lean: [0.02, 0.08], fwd: [0.03, 0.02], roll: [0.12, 0.3], arms: [STRUM, FRETS, LAP, LAP], look: 'down', seconds: 0.9, sit: true },
    'painting': { gap: 0.21, turn: 0, lean: [0, 0], fwd: [0.03, 0.03], roll: [0.03, 0.05], arms: [WORK, BRUSH, WORK, BRUSH], look: 'out', seconds: 0.8 },
    'phoning': { gap: 0.2, turn: 0, lean: [0, 0], fwd: [0, 0], roll: [0.04, 0.08], arms: [SIDE, PHONE, SIDE, PHONE], look: 'out', seconds: 0.6 },
    'phoning-he': { gap: 0.2, turn: 0, lean: [0, 0], fwd: [0, 0], roll: [0.05, 0.05], arms: [SIDE, PHONE, SIDE, SIDE], look: 'out', seconds: 0.5 },
    'phoning-she': { gap: 0.2, turn: 0, lean: [0, 0], fwd: [0, 0], roll: [0.05, 0.07], arms: [SIDE, SIDE, SIDE, PHONE], look: 'out', seconds: 0.5 },
    'phoning-sit': { gap: 0.2, turn: 0, lean: [0, 0], fwd: [0, 0], roll: [0.05, 0.07], arms: [LAP, PHONE, LAP, PHONE], look: 'out', seconds: 0.5, sit: true },
    'phoning-he-sit': { gap: 0.14, turn: 0.05, lean: [0, 0.02], fwd: [0, 0], roll: [0.05, 0.06], arms: [LAP, PHONE, LAP, LAP], look: 'out', seconds: 0.5, sit: true },
    'phoning-she-sit': { gap: 0.14, turn: 0.05, lean: [0, 0], fwd: [0, 0], roll: [0.05, 0.07], arms: [LAP, LAP, LAP, PHONE], look: 'out', seconds: 0.5, sit: true },
    'sipping': { gap: 0.13, turn: 0.1, lean: [0.03, 0.08], fwd: [0.02, 0.03], roll: [0.05, 0.12], arms: [LAP, SIP, LAP, SIP], look: 'out', seconds: 0.9, sit: true },
    'holding-out': { gap: 0.17, turn: 0.1, lean: [0.02, 0.06], fwd: [0.06, 0.06], roll: [0.05, 0.12], arms: [LAP, HOLD, LAP, HOLD], look: 'out', seconds: 0.8, sit: true },
    'carrying': { gap: 0.21, turn: 0, lean: [0, 0], fwd: [-0.02, -0.02], roll: [0, 0], arms: [WORK, WORK, WORK, WORK], look: 'out', seconds: 0.6, gait: 1 },
    'offering': { gap: 0.21, turn: 0, lean: [0, 0], fwd: [0.03, 0.03], roll: [0.04, 0.08], arms: [WORK, WORK, WORK, WORK], look: 'out', seconds: 0.6 },
    'pampering': { gap: 0.13, turn: 0, lean: [0, 0], fwd: [0.05, 0.05], roll: [0.02, 0.05], arms: [LAP, CHEEK, LAP, CHEEK], look: 'out', seconds: 0.8, sit: true },
    'lying': { gap: 0.1, turn: 0, lean: [0, 0], fwd: [0.03, 0.03], roll: [0, 0], arms: [BELLY, NAPE_, BELLY, SIDE], look: 'out', seconds: 1, sit: true },
    'yawning': { gap: 0.2, turn: 0, lean: [0, 0], fwd: [-0.05, -0.05], roll: [0.05, 0.08], arms: [MOUTH, HIGH, MOUTH, HIGH], look: 'up', seconds: 0.8 }
  };

  // Clothes and features are data: js/data/outfits.js and js/data/characters.js, made ready by looks.js
  const { Looks } = WOL, WHO = ['him', 'her'], CONTEXT = { summer: 'default', rain: 'rain', winter: 'cold', evening: 'night' };
  const STEEL = [0.9, 0.95, 1], PLAIN = [1, 0.76, 0.62];        // PLAIN: for things with a painter of their own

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
      this.how = new Uint8Array(n); this.mark = 0; this.within = false;          // 1: quiet letters (the skin of a face), 2: none (eyes and mouth). within: paint only on such skin
      this.row = new Float32Array(this.w + 2);
      this.fb = new FrameBuffer(cols, rows, atlas);
      this.x0 = this.y0 = 1e9; this.x1 = this.y1 = -1; this.n = 0;
      // Light of the moment, set by the rig before it paints
      this.amb = new Float32Array(this.h * 3); this.lum = new Float32Array(this.h);
      this.show = 0.4; this.side = 1; this.warm = 0; this.print = null; this.skin = null; this.fold = 0; this.deep = 0.17; this.turn = 0; this.gloss = 0; this.wave = 0; this.shine = new Float32Array(3); this.wx = 0; this.wy = 0; this.wr = 1; this.wc = new Float32Array(3);
    }
    clear() {
      for (let y = Math.max(0, this.y0); y <= this.y1; y++) {
        const s = y * this.w + this.x0, e = y * this.w + this.x1 + 1;
        this.a.fill(0, s, e); this.own.fill(0, s, e); this.lay.fill(0, s, e); this.e.fill(0, s, e); this.how.fill(0, s, e);
      }
      this.x0 = this.y0 = 1e9; this.x1 = this.y1 = -1;
    }
    /* Fill the outline in QX, QY (n points). m = the material's own colour,
       tone = brightness, who and layer for the edges, shader for painted things */
    fill(n, m, tone, who, layer, shader, glow) {
      const { w, h, row } = this, cloth = this.print && !shader ? m : null, fold = shader ? 0 : this.fold, gloss = shader ? 0 : this.gloss;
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
        const p = lo | 0, q = Math.min(w - 1, hi | 0), half = Math.max(0.5, (hi - lo) / 2), mid = (hi + lo) / 2, wet = gloss ? gloss * clamp(0.62 + 0.75 * Noise.noise2(y * 0.17, this.wave), 0.12, 1) : 0;
        for (let x = p, i = y * w + p; x <= q; x++, i++) {
          const cov = Math.min(1, row[x]); row[x] = 0;
          if (cov < 0.04 || this.within && !this.how[i]) continue;
          let r, g, b;
          const nx = (x + 0.5 - mid) / half;
          if (shader) { shader(x + 0.5, y + 0.5, this); r = OUTC[0]; g = OUTC[1]; b = OUTC[2]; }
          else {
            if (cloth) { const p = this.print.dye(x + 0.5, y + 0.5), c = this.print.color; if (p <= 0) m = cloth; else { for (let j = 0; j < 3; j++) MIXED[j] = cloth[j] + (c[j] - cloth[j]) * p; m = MIXED; } }
            const k = y * 3;
            let t = tone * (1 + 0.24 * nx * this.side);
            if (fold) t *= 1 + this.deep * Math.cos(Math.asin(nx < -1 ? -1 : nx > 1 ? 1 : nx) * fold + this.turn);
            const sh = m === this.skin ? Math.max(this.show, 0.8 * Math.sqrt(this.show)) : this.show, L = this.lum[y] * sh;
            r = (this.amb[k] * (1 - sh) + m[0] * L) * t; g = (this.amb[k + 1] * (1 - sh) + m[1] * L) * t; b = (this.amb[k + 2] * (1 - sh) + m[2] * L) * t;
            if (this.warm > 0) {
              const dx = this.wx - x, dy = this.wy - y, d = Math.sqrt(dx * dx + dy * dy) / this.wr;
              if (d < 1) {
                const f = clamp(0.42 + 0.62 * nx * (dx > 0 ? 1 : -1) * Math.min(1, Math.abs(dx) / half), 0.05, 1), e = (1 - d) * (1.25 - d) * this.warm * f;
                r += (0.16 + m[0]) * this.wc[0] * e; g += (0.10 + m[1] * 0.92) * this.wc[1] * e; b += (0.06 + m[2] * 0.85) * this.wc[2] * e;
              }
            }
          }
          // Wet or waxed cloth: a streak of light that breaks up and wanders
          if (wet > 0) { const e = (nx * this.side - 0.4) / 0.24, k = wet * Math.exp(-e * e), z = this.shine; r += (z[0] - r) * k; g += (z[1] - g) * k; b += (z[2] - b) * k; }
          const a = this.a[i];
          if (cov > 0.96 || a <= 0) { this.r[i] = r; this.g[i] = g; this.b[i] = b; this.a[i] = Math.max(cov > 0.96 ? 1 : cov, 0); }
          else { const o = a + (1 - a) * cov, u = cov / o; this.r[i] += (r - this.r[i]) * u; this.g[i] += (g - this.g[i]) * u; this.b[i] += (b - this.b[i]) * u; this.a[i] = o; }
          if (cov >= 0.45) { this.own[i] = who; this.how[i] = this.mark; this.lay[i] = layer; this.e[i] = glow || 0; }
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
      const { fb, w, r: R, g: G, b: B, a: A, e: E, how } = this, ramp = fb.ramp('standard');
      fb.clear();
      if (this.x1 < 0) return fb;
      const FILL = 0.92, BLOCK = 0.98;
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
        const h = Math.max(how[i], how[i + 1], how[i + 2 * w], how[i + 2 * w + 1]);
        if (full && (across < 0.16 || h === 2)) {
          fb.halves(d, ur * FILL, ug * FILL, ub * FILL, 1, dr * FILL, dg * FILL, db * FILL, 1);
          if (h === 2) continue;
          const INK = h ? 1.06 : 1.34, cr = (ur + dr) / 2, cg = (ug + dg) / 2, cb = (ub + db) / 2, n = Noise.hash2(x, y);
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
  const C4 = new Float32Array(4), R4 = new Float32Array(4), G4 = new Float32Array(4), B4 = new Float32Array(4), OUTC = new Float32Array(3), MIXED = new Float32Array(3);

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
  const QT = new Float32Array(MAXP * 2), SX = new Float32Array(12), SY = new Float32Array(12), SW = new Float32Array(12);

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
    ink.fill(8, PLAIN, 1, 3, layer, paper, 0.75 * lit);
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
      this.she = she; this.h = Looks.body(she ? 'her' : 'him').height; this.side = she ? 1 : -1;
      this.from = new Float32Array(CH); this.to = new Float32Array(CH); this.c = new Float32Array(CH);
      this.J = new Float32Array(JN);
      this.kind = [SIDE, SIDE]; this.toe = [0, 0]; this.phi = 0; this.hipX = 0; this.twist = 0; this.stride = 0; this.off = [0, 0]; this.elbow = new Float32Array(6); this.hold = new Float32Array(6);       // where the hands were, seen from the chest
      this.stuck = [false, false];                                     // hands that never leave the lantern
      this.lookP = 0; this.lookE = 0; this.yaw = 0; this.pitch = 0; this.roll = 0;
      // Hair: four links that trail behind the head. Skirt: one
      this.hx = new Float32Array(5); this.hy = new Float32Array(5); this.hu = new Float32Array(5); this.hv = new Float32Array(5);
      this.hem = 0; this.hemV = 0; this.wet = false;
      this.seed = she ? 40 : 7; this.spin = 0; this.was = [SIDE, SIDE]; this.late = [0, 0]; this.from3 = new Float32Array(6);
    }
  }

  const JOINT = { hip: PEL, waist: WST, chest: CHE, neck: NEK, head: HED, shoulder0: SH, shoulder1: SH + 3, elbow0: EL, elbow1: EL + 3, hand0: HA, hand1: HA + 3, knee0: KN, knee1: KN + 3, foot0: AN, foot1: AN + 3 };
  // How each of them walks: he is calm and heavy, she light, with more swing in the hips
  const MANNER = [{ bounce: 1, sway: 0.009, twist: 0.13, swing: 0.115 }, { bounce: 1.15, sway: 0.015, twist: 0.17, swing: 0.1 }];
  const T3 = new Float32Array(3), V3 = new Float32Array(2), STRIDE = [0, 0.52, 1.5, 1.25, 1.4], PACE = [0, 0.85, 0.42, 1.45, 0.42], TOSS_TIME = 1.25;
  function mouth(q) {
    const J = q.J, r = HR * q.h, f = Math.sin(q.yaw), p = q.pitch, c = Math.cos(p), s = Math.sin(p);
    T3[0] = J[HED] + f * (0.92 * c + 0.4 * s) * r; T3[1] = J[HED + 1] + (0.92 * s - 0.4 * c) * r;
  }

  class Couple {
    constructor(S, o) {
      this.S = S; this.o = o;
      this.at = { x: o.x === undefined ? S.cols / 2 : o.x, y: o.y === undefined ? S.rows : o.y, scale: o.scale || 30 };
      this.cam = CAM; this.tilt = 0; this.pivot = 0; this.laid = 0; this.legUp = 0; this.pillow = null; this.along = 1; this.hands = null; this.turnHead = 0; this.bow = 0; this.stoop = 1; this.grabs = [null, null]; this.mirror = !!o.mirror; this.facing = o.facing || 'away'; this.bearing = null;
      this.seat = o.seat || 0; this.hang = !!o.hang;
      this.own = o.wear || null; this.wear = [null, null]; this.clothed();
      this.lit = { rimSide: 1, rimPower: 0.8, show: 0.4, warm: 0, warmAt: null, glow: 0 };
      for (const k of COLORS) this.lit[k] = new Float32Array(3);
      this.light(LIGHT); if (o.lighting) this.light(o.lighting);
      this.two = [new Person(false), new Person(true)];
      this.prop = null; this.hand = new Float32Array([0, 0.62, 0]); this.handFrom = new Float32Array(3); this.handTo = new Float32Array(3); this.lean = 0;
      this.name = 'standing'; this.p = 1; this.seconds = 1; this.queue = []; this.wait = 0; this.running = false;
      this.phase = 0; this.pace = 0; this.stride = 0; this.gait = 0; this.t = (S.rand ? S.rand() : 0.5) * 50; this.next = 0;
      this.lastX = this.at.x; this.lastY = this.at.y; this.speed = 0; this.hurry = 0;
      // Little things that happen now and then
      this.glance = [0, 0]; this.glanceTo = [0, 0]; this.nextGlance = 3 + S.rand() * 5; this.endGlance = 0;
      this.turned = this.turnFrom = 0; this.press = this.pressFrom = 0; this.calm = 1; this.nestle = 0; this.nestleTo = 0; this.nextNestle = 6 + S.rand() * 8; this.gust = 0;
      this.only = o.only === 'he' ? 0 : o.only === 'she' ? 1 : -1; this.whirl = 0; this.spin = null; this.skates = !!o.skates; this.keep = [new Float32Array(JN), new Float32Array(JN)];
      this.target = null; this.who = null; this.lookAt = 0; this.pointer = [false, false]; this.mirth = 0; this.mirthTo = 0; this.fit = 0; this.throws = [null, null]; this.flick = 0; this.fresh = 0;
      this.marks = {}; this.age = 0; this.dt = 0;
      this.fog = null; this.nextFog = [0.8 + S.rand() * 3, 1.6 + S.rand() * 4];
      this.ink = null; this.px = 0; this.py = 0; this.ix = 0; this.iy = 0;
      this.K = new Float32Array(20); this.ORD = new Uint8Array(20);
      this.pose(o.pose || 'standing', { seconds: 0, look: o.look, sit: o.sit });
      if (o.hold) this.hold(o.hold, o.holding);
      this.update(0);
    }

    /* ---------- Clothes ---------- */

    // Which outfit belongs here. Clear Sky dresses for the hour, so it is asked again now and then
    clothed() {
      const S = this.S, o = this.o, own = this.own;
      this.context = o.context || Looks.context(S.id, S.hour ? S.hour() : 12) || CONTEXT[o.outfit] || 'default';
      this.dressed = Looks.version; this.nextLook = 5;
      for (let k = 0; k < 2; k++) {
        const who = WHO[k];
        this.wear[k] = own && own[who] ? Looks.compile(who, own[who]) : Looks.wear(who, this.context);
        if (this.two) this.two[k].h = this.wear[k].body.height;
      }
      this.dirty = true;
    }
    dress(wear, context) { this.own = wear || null; if (context !== undefined) this.o.context = context; this.clothed(); if (this.P) this.aim(); return this; }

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
      this.sits = !P.gait && !!(P.sit || o.sit); if (this.sits && !was) this.ways = [this.S.rand ? this.S.rand() * 3 | 0 : 0, this.S.rand ? this.S.rand() * 3 | 0 : 0];       // nobody sits down the same way every time
      this.freeze();
      this.name = name; this.P = P; this.gait = P.gait || 0;
      if (o.at) this.target = o.at;
      this.who = o.who || null; this.hands = o.hands || null; this.turnHead = o.head || 0; this.bow = o.fwd || 0; this.stoop = o.hip || 1;       // fwd, hip: bent forward and down, on top of the pose. head: turned further, to the right of the picture
      this.look(o.look || (P.look === 'at' && !this.target ? 'up' : P.look));
      this.aim();
      this.seconds = o.seconds || (P.seconds + (was !== this.sits && was !== undefined ? 0.7 : 0));
      this.p = snap ? 1 : 0; const R = this.S.rand || Math.random; this.updown = !snap && was !== undefined && was !== this.sits;
      // Nobody gets up twice in the same way: how deep the bow, turned to which side, hands on the knees or not, which hand first
      if (!snap) { this.vary = [0, 1].map(() => ({ bow: 0.65 + R() * 0.8, side: (R() - 0.5) * 0.34, push: R() < 0.55 ? 0.6 + R() * 0.4 : 0, slow: R() })); for (const q of this.two) { q.off[0] = (R() - 0.35) * 0.2; q.off[1] = (R() - 0.35) * 0.2; } if (!o.seconds) this.seconds *= 0.88 + R() * 0.32; }
      if (snap) for (const q of this.two) { q.c.set(q.to); q.from.set(q.to); q.lookP = this.lookPitch; q.lookE = this.lookEach; q.wet = false; }
      if (snap) this.hand.set(this.handTo);
      if (o.then !== undefined && o.then !== null) this.queue = Array.isArray(o.then) && !(typeof o.then[0] === 'string' && o.then[1] && typeof o.then[1] === 'object' && !Array.isArray(o.then[1])) ? o.then.slice() : [o.then];
      return snap ? 0 : this.seconds;
    }
    // A point { x, y, part }: part, how far heads turn to it (1: all the way)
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
      const pv = this.pivot; let tx = X0 * c - (Y0 - pv) * s; const ty = pv + X0 * s + (Y0 - pv) * c;
      if (this.mirror) tx = -tx;
      const dx = tx - x, dy = ty - (y - z * this.cam), d = Math.max(0.001, Math.hypot(dx, dy));
      V3[0] = dx / d; V3[1] = dy / d;
      return d;
    }
    face(facing, seconds) {
      if (facing === this.facing && this.bearing === null) return 0;
      this.freeze(); this.facing = facing; this.bearing = null; this.aim();
      this.seconds = seconds || 1.2; this.p = 0;
      return this.seconds;
    }

    // Turns to any angle: 0 looks at us, + to the right, PI away. For somebody alone, like steer()
    turn(angle, seconds) {
      const from = this.base; this.freeze(); this.bearing = near(from, angle); const b = near(0, angle), a = Math.abs(b); this.facing = a < PI * 0.25 ? 'front' : a > PI * 0.75 ? 'away' : b > 0 ? 'right' : 'left';
      this.aim(); this.seconds = seconds || 0.6; this.p = 0; if (!seconds) for (const q of this.two) { q.c.set(q.to); q.from.set(q.to); this.p = 1; } return this.seconds;
    }

    /* Goes that way (dx to the right, dz towards us): turns there bit by bit, at any
       angle. For somebody alone; two of them side by side keep to `face`. Returns how
       much of the turn is still missing, 0..PI. face() ends it */
    steer(dx, dz, dt) {
      const want = Math.atan2(dx, dz); if (this.bearing === null) this.bearing = this.base;
      let d = want - this.bearing; d -= Math.round(d / TAU) * TAU; this.bearing += clamp(d * damp(7, dt), -5.5 * dt, 5.5 * dt); const b = near(0, this.bearing), a = Math.abs(b);
      this.facing = a < PI * 0.25 ? 'front' : a > PI * 0.75 ? 'away' : b > 0 ? 'right' : 'left'; this.aim(); return Math.abs(d);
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
      const P = this.P, F = this.mirror && this.facing === 'left' ? 'right' : this.mirror && this.facing === 'right' ? 'left' : this.facing, base = this.bearing !== null ? this.bearing : F === 'front' ? 0 : F === 'right' ? HALF : F === 'left' ? -HALF : PI;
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
        if (this.only >= 0) gap = 0; else if (this.narrow) gap *= 0.6;
        c[X] = s * gap; c[Z] = this.only >= 0 ? 0 : flank && turn < 0.5 ? s * (P.close ? 0.02 : 0.05) : 0;
        // Sideways lean and roll are towards the other one
        c[LS] = -s * P.lean[k] * (flank ? 0.4 : 1); c[HRL] = -s * P.roll[k] * (flank ? 0.4 : 1);
        c[LF] = fwd + this.bow; c[NF] = 0;
        c[HP] = this.name === 'holding-lantern' ? (k ? -0.1 : -0.18) : 0;
        // Turned towards each other as far as the pose asks. Seated, the hips stay behind
        const b = near(meet - s * 0.001, base) , full = b + (meet - b) * turn;
        c[PY] = near(q.c[PY], sit && turn > 0.5 ? b + (meet - b) * 0.42 : full);
        c[CY] = c[PY] + (full - (sit && turn > 0.5 ? b + (meet - b) * 0.42 : full)) * 0.9;
        c[HY] = c[PY] + (full - (sit && turn > 0.5 ? b + (meet - b) * 0.42 : full));
        c[HY] += this.turnHead;
        if (this.name === 'kiss') {
          c[HP] = k ? 0.3 : -0.26; c[NF] = over ? 0.03 : 0.012; c[HRL] = 0;
          if (k && !sit) c[LF] = fwd;
        }
        c[HIP] = sit ? this.seat / this.at.scale + 0.05 : STAND * h * (P.hip ? P.hip[k] : 1) * this.stoop;
        if (this.name === 'hugging' || this.name === 'lifting') { c[HP] = k ? -0.05 : -0.12; c[NF] = 0.02; }
        if (this.name === 'sheltering') { c[HP] = k ? 0 : 0.06; c[HRL] = 0; c[NF] = k ? 0.02 : 0.03; }
        if (sit && over) c[LF] = fwd * 0.8;
        this.feet(q, c, P);
        const A = P.arms, inner = behind ? (k ? 0 : 1) : (k ? 1 : 0);
        q.kind[inner] = A[k * 2]; q.kind[1 - inner] = A[k * 2 + 1];
        if (P.turn > 0.5) { const nearArm = k ? 0 : 1; q.kind[nearArm] = A[k * 2]; q.kind[1 - nearArm] = A[k * 2 + 1]; }
        // Alone there is no other hand to hold
        if (this.only >= 0 && (this.name === 'walking' || this.name === 'sitting')) for (let i = 0; i < 2; i++) if (q.kind[i] === MEET) q.kind[i] = sit ? LAP : SIDE;
        q.near = P.turn > 0.5 ? (k ? 0 : 1) : inner;
        if (this.hands) for (let i = 0; i < 2; i++) if (this.hands[i]) q.kind[i] = HANDS[this.hands[i]];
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
          else {
            // He: knees apart, or a foot out, or ankles crossed. She: legs together to one side, ankles crossed, or feet drawn back
            const w = this.ways ? this.ways[k] : 0; fw = 0.21 + 0.02 * a; out = k ? 0.04 : 0.075;
            if (!k) { if (w === 1) fw = a ? 0.31 : 0.19; else if (w === 2) { fw = 0.33 - 0.02 * a; out = -0.012; toe = -0.25; } }
            else if (w === 0) { out = a ? 0.075 : -0.035; fw = 0.2 - 0.02 * a; } else if (w === 1) { out = -0.012; fw = 0.27 - 0.03 * a; } else { out = 0.03; fw = 0.15 + 0.05 * a; toe = a ? 0 : 0.35; }
          }
        } else if (this.name === 'kiss') {
          // She rises on her toes, one heel in the air
          if (k) { if (near) { fw = -0.15; up = 0.17; toe = 1.25; } else { fw = 0; up = 0.074; toe = 0.6; } }
          else { fw = near ? -0.03 : 0.03; }
        } else if (this.name === 'spiral') { if (near) { fw = -0.4; up = 0.66; toe = 1.3; out = 0.03; } else { fw = 0; out = 0.01; }
        } else if (this.name === 'sit-spin') { if (near) { fw = 0.36; up = 0.12; toe = -0.5; out = 0.03; } else { fw = 0.02; out = 0.01; }
        } else if (this.name === 'jumping') { fw = a ? -0.17 : 0.13; up = a ? 0.23 : 0.17; toe = a ? 1.0 : 0.25; out = 0.03;
        } else if (this.name === 'tumbled') { fw = 0.34 + 0.05 * a; up = 0.06 + 0.05 * a; toe = -0.7; out = 0.05;
        } else if (this.name === 'cheering') { up = 0.05; toe = 0.35;
        } else if (this.name === 'lifting' && k) { fw = near ? -0.2 : -0.13; up = c[HIP] - (near ? 0.3 : 0.37) * h; toe = 1.1; out = 0.03;
        } else if (this.name === 'hugging' && k) { up = 0.055; toe = 0.4;
        } else if (this.name === 'release' && k) { up = 0.062; toe = 0.45; }
        c[f] = c[X] + (fz * s * out + fx * fw) * h; c[f + 1] = up; c[f + 2] = c[Z] + (-fx * s * out + fz * fw) * h; c[f + 3] = toe;
      }
    }

    // Steps and glides: feet are placed anew in every frame
    stepping(q) {
      const c = q.to, h = q.h, fx = Math.sin(c[PY]), fz = Math.cos(c[PY]), skate = this.gait === 2, run = this.gait === 3, waltz = this.gait === 4, k = q.she ? 1 : 0;
      const walk = this.gait === 1, phi = this.phase * (walk ? 1 / h : 1) + (k ? run ? 0.13 : walk ? 0.37 : 0.04 : 0);         // shorter legs, quicker steps
      q.phi = phi;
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
          fw *= 1 + 0.24 * this.hurry;
        } else if (u < 0.6) { const e = u / 0.6; fw = 0.15 - 0.3 * e; toe = e > 0.75 ? (e - 0.75) * 2.6 : e < 0.12 ? -0.25 : 0; up = ANKLE + (e > 0.75 ? (e - 0.75) * 0.1 : 0); }
        else { const e = (u - 0.6) / 0.4; fw = -0.15 + 0.3 * smooth(0, 1, e); up = ANKLE + 0.06 * Math.sin(e * PI); toe = 0.65 * (1 - e) - 0.25 * e; }
        if (waltz) { const e = Math.sin((phi + a * 0.5) * TAU); fw = 0.035 * e * (k ? -1 : 1); out = 0.042; up = ANKLE + 0.022 * Math.max(0, e); toe = 0.35 * Math.max(0, e); }
        c[f] = c[X] + (fz * s * out + fx * fw) * h; c[f + 1] = up; c[f + 2] = c[Z] + (-fx * s * out + fz * fw) * h; c[f + 3] = toe;
      }
      if (walk) {
        // Highest over the leg that carries them, the hip goes over to it; shoulders turn against the hips
        const M = MANNER[k], v = Math.cos((phi - 0.3) * TAU * 2); c[HIP] = (0.4845 + 0.0095 * M.bounce * v) * h; q.hipX = M.sway * Math.cos((phi - 0.3) * TAU) * h; q.twist = M.twist * Math.cos(phi * TAU); return;
      }
      const b = Math.cos(phi * TAU * 2), low = this.P.low || 1;
      if (waltz) { c[HIP] = (STAND - 0.008 + 0.006 * b) * h; c[LS] = 0.05 * Math.sin(phi * TAU); return; }
      c[HIP] = run ? (0.492 - 0.022 * Math.cos((phi - 0.12) * TAU * 2)) * h * low : skate ? (0.455 + 0.014 * b) * h : (STAND - 0.012 + 0.009 * b) * h;
      if (skate) c[LS] = 0.045 * Math.sin(phi * TAU);
    }

    /* ---------- Frame ---------- */

    update(dt) {
      const S = this.S, at = this.at;
      this.t += dt; this.age += dt; this.dt = dt; this.nextLook -= dt;
      if (this.dressed !== Looks.version || this.nextLook <= 0) { const was = this.wear.slice(), h = this.two[1].h; this.clothed(); if (was[0].body !== this.wear[0].body || h !== this.two[1].h) this.aim(); }
      // Travelled since the last frame, in heights: feet, hair and skirt follow it
      const mir = this.mirror ? -1 : 1; let go = (at.x - this.lastX) / at.scale * mir; this.lastX = at.x; this.lastY = at.y;
      // Nobody walks that far in one moment: they were put somewhere else, and everything they wear came along
      if (Math.abs(go) > 0.3 + dt * 4) go = 0;
      if (dt > 0) this.speed += (go / dt - this.speed) * damp(6, dt);
      const wind = S.wind ? S.wind.at(at.x, at.y - at.scale / S.aspect * 0.6) * mir : 0;
      this.breeze = wind;
      this.gust += (smooth(0.55, 1.15, Math.abs(wind)) - this.gust) * damp(1.8, dt);

      if (this.gait) {
        const along = Math.abs(go), per = STRIDE[this.gait] * (this.gait === 3 ? 1 + 0.22 * this.hurry : 1), own = PACE[this.gait];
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
      if (this.context === 'cold' || this.fog) this.breathe(dt);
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
      const moving = this.p < 1 || this.gait || Math.abs(this.speed) > 0.01 || this.two[0].stride > 0.02 || Math.abs(this.tilt - this.paintTilt) > 0.01 || Math.abs(wind) > 0.45 || this.mirth > 0.05 || this.spin || Math.abs(this.whirl - this.paintWhirl) > 0.02 || this.throws[0] || this.throws[1] || (this.lookAt > 0.05 && this.target);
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
        const V = this.vary && this.vary[k], arc = Math.sin(Math.min(1, eh * 1.15) * PI); c[LF] += 0.42 * rise * arc * (V && this.updown ? V.bow : 1); if (V && this.updown) { c[LS] += V.side * 0.5 * rise * arc; c[CY] += V.side * rise * arc; c[HP] -= 0.12 * rise * arc; }
        for (let f = FA; f <= FB; f += FB - FA) {
          const e = ease((p - FROM[f]) / (TO[f] - FROM[f])), far = Math.min(1, Math.hypot(b[f] - a[f], b[f + 2] - a[f + 2]) / 0.05);
          c[f + 1] += Math.sin(e * PI) * 0.035 * far * (1 - rise);
        }
        sink = Math.sin(p * PI) * 0.008 * (1 - rise);
      }
      // Alive at rest: weight goes from one leg to the other, the chest breathes
      const seated = q.seat = smooth(0.42, 0.28, c[HIP] / h), side = 1 - this.turned, sway = Noise.noise2(t * 0.16, q.seed) * (0.011 - 0.007 * seated) * this.calm, breath = Math.sin(t * (k ? 1.9 : 1.65) + q.seed);
      const close = this.only >= 0 ? 0 : (this.nestle * 0.4 + this.gust * 0.9) * side * this.calm, inw = -q.side;
      const cx = c[X] + sway + inw * close * 0.012, lf = c[LF] + 0.012 * Noise.noise2(t * 0.21, q.seed + 5) + (this.hurry && !this.P.low ? 0.15 * this.hurry * (this.gait === 3 ? 1 : 0.6) : 0), ls = c[LS] + inw * close * 0.05 + sway * 0.9 - clamp(this.breeze || 0, -1.4, 1.4) * 0.022;
      // What walking adds to it comes and goes softly
      q.stride += ((this.gait === 1 ? 1 : 0) - q.stride) * damp(5, this.dt || 0); const st = q.stride, tw = q.twist * st, hx = q.hipX * st;
      const spun = q.spin || 0, cy = c[CY] + spun + tw, fx = Math.sin(cy), fz = Math.cos(cy);
      q.fx = fx; q.fz = fz; q.gx = Math.sin(c[PY] + spun - tw * 0.5); q.gz = Math.cos(c[PY] + spun - tw * 0.5);
      const px = cx + q.gz * hx, pz = c[Z] - q.gx * hx; J[PEL] = px; J[PEL + 1] = c[HIP] - sink; J[PEL + 2] = pz;
      let ux = Math.sin(lf) * fx + Math.sin(ls), uz = Math.sin(lf) * fz, uy = Math.cos(lf) * Math.cos(ls);
      const n = 1 / Math.sqrt(ux * ux + uy * uy + uz * uz); ux *= n; uy *= n; uz *= n;
      const sp = SPINE * h, slouch = 0.02 * seated;
      J[CHE] = cx + ux * sp; J[CHE + 1] = J[PEL + 1] + uy * sp + breath * 0.0028; J[CHE + 2] = c[Z] + uz * sp;
      J[WST] = px + ux * sp * 0.42 - fx * slouch; J[WST + 1] = J[PEL + 1] + uy * sp * 0.42; J[WST + 2] = pz + uz * sp * 0.42 - fz * slouch;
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
        const w = this.lookAt * (1 - 0.75 * each), full = near(c[HY], V3[0] > 0 ? HALF : -HALF), out = this.target.part ? c[HY] + (full - c[HY]) * this.target.part : full;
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
        J[HJ + i * 3] = px + q.gz * s * wh; J[HJ + i * 3 + 1] = J[PEL + 1] + (tw ? s * hx * 0.35 : 0); J[HJ + i * 3 + 2] = pz - q.gx * s * wh;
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
        case HIGH: x += lx * 0.1 * h + fx * 0.02; y += (0.3 + 0.02 * Math.sin(this.t * 9 + a)) * h; z += lz * 0.1 * h + 0.02; break;
        // Both hands busy in front, over a table, a stove, a tray. `busyness` 0: they only hold something
        case WORK: { const b = this.busyness === undefined ? 1 : this.busyness, w = this.t * 4.6 + a * 2.2 + q.seed; x = J[CHE] + fx * 0.19 * h + lx * (0.05 + 0.018 * Math.sin(w) * b) * h; y = J[PEL + 1] + (0.115 + 0.02 * Math.cos(w) * b) * h; z = J[CHE + 2] + fz * 0.19 * h + lz * (0.05 + 0.018 * Math.sin(w) * b) * h; break; }
        case WAVE: { const w = Math.sin(this.t * 9 + q.seed) * 0.055; x += lx * (0.13 + w) * h; y = J[HED + 1] + 0.1 * h; z += lz * (0.13 + w) * h + fz * 0.05; break; }
        case YELL: { const gx = Math.sin(q.yaw), gz = Math.cos(q.yaw); x = J[HED] + gx * 0.09 * h + lx * 0.06 * h; y = J[HED + 1] - 0.045 * h; z = J[HED + 2] + gz * 0.09 * h + lz * 0.06 * h; break; }
        case KEYS: { const w = Math.max(0, Math.sin(this.t * (a ? 7.3 : 6.1) + a * 1.7 + q.seed)), l = Noise.noise2(this.t * 0.9, q.seed + a * 31) * 0.05; x = J[CHE] + fx * 0.21 * h + lx * (0.065 + l) * h; y = J[PEL + 1] + (0.13 + 0.022 * w) * h; z = J[CHE + 2] + fz * 0.21 * h + lz * (0.065 + l) * h; break; }
        case FRETS: { const l = 0.012 * Math.round(2 * Noise.noise2(this.t * 0.8, q.seed + 5)); x += lx * (0.13 + l) * h + fx * 0.13 * h; y = J[CHE + 1] - 0.045 * h + l; z += lz * (0.13 + l) * h + fz * 0.13 * h; break; }
        case STRUM: { const w = Math.sin(this.t * 8.5 + q.seed) * 0.018; x = J[CHE] + fx * 0.13 * h + lx * 0.035 * h; y = J[PEL + 1] + (0.125 + w) * h; z = J[CHE + 2] + fz * 0.13 * h + lz * 0.035 * h; break; }
        case BRUSH: { const u = this.t * 1.5 + q.seed; x += fx * 0.25 * h + lx * (0.02 + 0.05 * Math.sin(u)) * h; y += (0.03 + 0.06 * Math.sin(u * 1.7)) * h; z += fz * 0.25 * h + lz * (0.02 + 0.05 * Math.sin(u)) * h; break; }
        case PHONE: x = J[HED] + lx * 0.072 * h + fx * 0.01; y = J[HED + 1] - 0.015 * h; z = J[HED + 2] + lz * 0.072 * h + fz * 0.02; break;
        case SIP: { const u = smooth(0.55, 0.8, Math.sin(this.t * 0.75 + q.seed)); x = lerp(J[CHE] + fx * 0.14 * h + lx * 0.02, J[HED] + Math.sin(q.yaw) * 0.09 * h, u); y = lerp(J[PEL + 1] + 0.14 * h, J[HED + 1] - 0.055 * h, u); z = lerp(J[CHE + 2] + fz * 0.14 * h + lz * 0.02, J[HED + 2] + Math.cos(q.yaw) * 0.09 * h, u); break; }
        case HOLD: x += fx * 0.23 * h + lx * 0.03 * h; y -= (0.12 + 0.01 * Math.sin(this.t * 1.3)) * h; z += fz * 0.23 * h + lz * 0.03 * h; break;
        case CHEEK: { const u = Math.sin(this.t * 2.6 + q.seed); x = J[HED] + Math.sin(q.yaw) * 0.075 * h + lx * 0.045 * h; y = J[HED + 1] + (-0.035 + 0.018 * u) * h; z = J[HED + 2] + Math.cos(q.yaw) * 0.075 * h + lz * 0.045 * h; break; }
        case OPEN: x += fx * 0.24 * h + lx * 0.09 * h; y -= 0.015 * h; z += fz * 0.24 * h + lz * 0.09 * h; break;
        case WALTZ: { const m = this.two; x = (m[0].J[CHE] + m[1].J[CHE]) / 2; y = m[0].J[CHE + 1] - 0.005 + 0.01 * Math.sin(this.phase * TAU); z = (m[0].J[CHE + 2] + m[1].J[CHE + 2]) / 2 + 0.24; break; }
        case HALO: { const m = this.two[1].J, e = this.halo; x = lerp(x + lx * 0.12, m[HED] + (this.only >= 0 ? s * 0.02 : 0), e); y = lerp(y - 0.1, m[HED + 1] + 0.155, e); z = lerp(z + 0.05, m[HED + 2], e); if (this.only === 0) { x = J[HED] + s * 0.02; y = J[HED + 1] + 0.15; z = J[HED + 2]; } break; }
        case HAIRS: x = K[HED] - o.fx * HR * 1.05; y = K[HED + 1] - 0.035; z = K[HED + 2] + 0.05; break;
        case MOUTH: { const w = this.scrub ? Math.sin(this.t * 15 + q.seed) * 0.013 * this.scrub : 0; x = J[HED] + Math.sin(q.yaw) * HR * 0.95 + lx * w; y = J[HED + 1] - 0.058 + w * 0.5; z = J[HED + 2] + Math.cos(q.yaw) * HR + 0.03 + lz * w; break; }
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
        case BELLY: { const u = 0.006 * Math.sin(this.t * 1.7 + q.seed); x = J[WST] + fx * (0.075 + u) * h + lx * 0.02 * h; y = J[WST + 1] + (0.02 + 0.02 * a) * h; z = J[WST + 2] + fz * (0.075 + u) * h + lz * 0.02 * h; break; }
        case NAPE_: x = J[HED] - Math.sin(q.yaw) * 0.05 * h + lx * 0.02 * h; y = J[HED + 1] - 0.01 * h; z = J[HED + 2] - Math.cos(q.yaw) * 0.05 * h + lz * 0.02 * h; break;
        case PILLOW: x = J[HED] + Math.sin(q.yaw) * 0.03 * h + (a ? -1 : 1) * 0.012; y = J[HED + 1] - 0.05 * h; z = J[HED + 2] + Math.cos(q.yaw) * 0.075 * h; { const c = Math.cos(this.tilt), n = Math.sin(this.tilt); x += n * 0.055 * h; y -= c * 0.03 * h; } break;
        case GRAB: { const g = this.grabs[a]; if (g) { this.local(g.x, g.y, g.z); x = T3[0]; y = T3[1]; z = T3[2]; } else { x += fx * 0.2 * h; y -= 0.14 * h; z += fz * 0.2 * h; } break; }
        case HIPS: x = J[PEL] + lx * 0.075 * h - fx * 0.01; y = J[PEL + 1] + 0.05 * h; z = J[PEL + 2] + lz * 0.075 * h - fz * 0.01; break;
        case STRETCH: { const u = 0.5 + 0.5 * Math.sin(this.t * 2.1 + a * 0.5); x += lx * (0.06 + 0.05 * u) * h - fx * 0.02; y += (0.315 + 0.012 * u) * h; z += lz * (0.06 + 0.05 * u) * h - fz * 0.02; break; }
        case KNEES: x = lerp(J[HJ + a * 3], J[KN + a * 3], 0.86) + fx * 0.02; y = lerp(J[HJ + a * 3 + 1], J[KN + a * 3 + 1], 0.86) + 0.042 * h; z = lerp(J[HJ + a * 3 + 2], J[KN + a * 3 + 2], 0.86) + fz * 0.02; break;
        case EDGE: x = J[PEL] + lx * 0.12 * h - q.gx * 0.02; y = J[PEL + 1] - 0.035 * h; z = J[PEL + 2] + lz * 0.12 * h - q.gz * 0.02; break;
        case CROSSED: x = J[CHE] + fx * 0.085 * h - lx * 0.055 * h; y = J[CHE + 1] - (0.085 + 0.022 * a) * h; z = J[CHE + 2] + fz * 0.085 * h - lz * 0.055 * h; break;
        case EYES: { const u = Math.sin(this.t * 7 + a) * 0.01; x = J[HED] + Math.sin(q.yaw) * 0.075 * h + lx * (0.028 + u) * h; y = J[HED + 1] + 0.004 * h; z = J[HED + 2] + Math.cos(q.yaw) * 0.075 * h + lz * (0.028 + u) * h; break; }
        case TUCK: { const u = ease(clamp(this.p * 1.4 - 0.3, 0, 1)); x = J[HED] + lx * (0.06 + 0.02 * u) * h + Math.sin(q.yaw) * (0.05 - 0.05 * u) * h; y = J[HED + 1] + (0.01 - 0.03 * u) * h; z = J[HED + 2] + lz * (0.06 + 0.02 * u) * h + Math.cos(q.yaw) * (0.05 - 0.05 * u) * h; break; }
        case LAP: {
          const up = this.sits ? J[PEL + 1] + 0.065 : J[PEL + 1];
          if (this.sits && this.seat < 0.1 * this.at.scale && !q.she) { x += lx * 0.05 - fx * 0.12; y = J[PEL + 1] - 0.03; z += lz * 0.05 - fz * 0.12; }     // leans on it
          else { x = J[PEL] + q.gx * 0.15 + lx * 0.03; y = up; z = J[PEL + 2] + q.gz * 0.15 + lz * 0.03; }
          break;
        }
        default: {
          const run = this.gait === 3, w = run ? 0.04 + Math.sin(this.phase * TAU + (a ? 0 : PI)) * 0.19 : this.gait === 1 ? Math.cos(q.phi * TAU + (a ? 0 : PI) - 0.25) * MANNER[q.she ? 1 : 0].swing + 0.02 : 0.012;
          x += lx * 0.018 * h + fx * (w + 0.012); y -= (run ? 0.2 - Math.max(0, w) * 0.5 : 0.318 - Math.abs(w) * 0.12 - Math.max(0, w) * 0.22) * h; z += lz * 0.018 * h + fz * (w + 0.012);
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
          const h0 = HAND[0] + q.off[a], e = ease((p - h0) / (HAND[1] - h0)), i = a * 3;
          const ax = J[CHE] + q.hold[i] * fx + q.hold[i + 2] * fz, ay = J[CHE + 1] + q.hold[i + 1], az = J[CHE + 2] + q.hold[i] * fz - q.hold[i + 2] * fx;
          // Rising or falling hands swing out in front, they do not scrape past the shoulder
          const out = 0.2 * Math.min(1, Math.abs(y - ay) / 0.5) * Math.sin(e * PI);
          x = ax + (x - ax) * e + fx * out; y = ay + (y - ay) * e; z = az + (z - az) * e + fz * out;
          // Up from a chair, or down into it, with a hand on the knee
          const V = this.updown && this.vary && this.vary[q.she ? 1 : 0]; if (V && V.push && (V.push > 0.8 || a === 0) && !this.laid) { const w = Math.sin(clamp((p - 0.08) / 0.62, 0, 1) * PI) * V.push, kx = J[KN + i], ky = J[KN + i + 1] + 0.045 * h, kz = J[KN + i + 2]; x += (kx - x) * w; y += (ky - y) * w; z += (kz - z) * w; }
        }
        // Elbows hang down and a little out; behind the other one's back they point back
        const wrap = k === SHOULDER || k === WAIST || k === BACK || k === HAIRS, up = k === UP || k === HIGH || k === WAVE ? 0.35 : k === NECK ? 0.1 : k === NAPE_ || k === STRETCH ? 1 : 0;
        const back = wrap ? 0.5 : k === UP ? -0.6 : k === HANDLE ? -0.15 : 0.35;
        const px = lx * 0.4 - fx * back, py = k === SHOULDER ? -0.1 : -1 + up * 2, pz = lz * 0.4 - fz * back;
        bend(J, SH + a * 3, EL + a * 3, HA + a * 3, UPPER * h, FORE * h, x, y, z, px, py, pz, q.elbow, a * 3, q.wet && this.dt > 0 ? damp(9, this.dt) : 1);
      }
      const c = q.c, spun = q.spin || 0, cs = Math.cos(spun), sn = Math.sin(spun), swing = this.sits && (this.hang || this.seat > 0.27 * this.at.scale) ? 0.035 : 0;
      for (let a = 0; a < 2; a++) {
        const s = a ? -1 : 1, f = a ? FB : FA, w = swing * Math.sin(this.t * (1.25 + 0.2 * a) + q.seed + a * 1.7);
        const sx = J[PEL] - c[X]; q.toe[a] = c[f + 3];
        if (this.laid > 0.001) { this.layLeg(q, a, f, w); continue; }
        bend(J, HJ + a * 3, KN + a * 3, AN + a * 3, THIGH * h, SHIN * h, (spun ? c[X] + (c[f] - c[X]) * cs + (c[f + 2] - c[Z]) * sn : c[f]) + q.gx * w + sx * (this.sits ? 0.6 : 0), c[f + 1] + Math.abs(w) * 0.2, (spun ? c[Z] - (c[f] - c[X]) * sn + (c[f + 2] - c[Z]) * cs : c[f + 2]) + q.gz * w,
          q.gx + q.gz * s * 0.12, 0.25, q.gz - q.gx * s * 0.12);
      }
    }

    /* Legs up: from wherever they stood (e 0) out along whatever they lie on (e 1).
       The trunk may lean back at any angle meanwhile, the legs stay where they are.
       along: 1 = feet to the right of the picture. legUp: that much higher than the hips (angle),
       as in a hammock. One leg goes first */
    layLeg(q, a, f, w) {
      const J = q.J, c = q.c, h = q.h, T = this.tilt, cs = Math.cos(T), sn = Math.sin(T), d = this.along, s = a ? -1 : 1, i = a * 3, first = (d > 0) === (a === 0);
      const e = ease(clamp(this.laid * 1.4 - (first ? 0 : 0.4), 0, 1)), k = this.knees === undefined ? 0.12 : this.knees[a], long = (THIGH + SHIN) * h * (0.985 - 0.42 * k), E = this.legUp, ex = d * Math.cos(E), ey = Math.sin(E), low = -0.03 * h, lift = Math.sin(e * PI) * 0.09 * h;
      const tx = J[HJ + i] + (ex * cs - ey * sn) * long - sn * (low + lift), ty = J[HJ + i + 1] + (ex * sn + ey * cs) * long + cs * (low + lift), tz = J[HJ + i + 2] + q.gz * 0.02 * h * k;
      const lie = Math.abs(sn), ux = -sn * (1 - 0.6 * lie) + q.gx * lie, uy = cs * (1 - 0.6 * lie), uz = q.gz * lie;
      bend(J, HJ + i, KN + i, AN + i, THIGH * h, SHIN * h, lerp(c[f] + q.gx * w, tx, e), lerp(c[f + 1], ty, e), lerp(c[f + 2] + q.gz * w, tz, e), lerp(q.gx + q.gz * s * 0.12, ux, e), lerp(0.25, uy, e), lerp(q.gz - q.gx * s * 0.12, uz, e));
      q.toe[a] = lerp(c[f + 3], 0.3 - (HALF - Math.abs(T)), e);
    }
    // The other way round: a point of the picture as they see it, z heights before them. Into T3
    local(px, py, z) {
      const at = this.at, c = Math.cos(this.tilt), s = Math.sin(this.tilt), pv = this.pivot, X0 = (px - at.x) / at.scale, U = (at.y - py) * this.S.aspect / at.scale - pv, x = X0 * c - U * s;
      T3[0] = this.mirror ? -x : x; T3[1] = pv + X0 * s + U * c + z * this.cam; T3[2] = z;
    }

    // Hair and hem are heavy enough to lag and light enough to blow
    cloth(q, dt, go, wind) {
      const J = q.J, gx = Math.sin(q.yaw), t = this.t, h = q.h, L = 0.066 * h;
      const ax = J[HED] - gx * HR * h * 0.5, ay = J[HED + 1] - 0.01 * h, back = -q.fx;
      const steps = q.wet ? Math.max(1, Math.ceil(dt / 0.02)) : 1, d = dt / steps;
      if (!q.wet) { q.hx[0] = ax; q.hy[0] = ay; for (let i = 1; i < 5; i++) { q.hx[i] = ax + back * 0.012 * i; q.hy[i] = ay - L * i; q.hu[i] = q.hv[i] = 0; } q.wet = true; }
      const w = clamp(wind, -1.6, 1.6), flat = Math.min(1, Math.abs(Math.sin(this.tilt))), fall = this.tilt * (this.pivot ? 1.45 : 0), bed = this.pillow !== null && flat > 0.35, ct = Math.cos(this.tilt), st = Math.sin(this.tilt), pv = this.pivot;        // lying down it falls onto the pillow
      for (let i = 1; i < 5; i++) q.hx[i] -= go * (this.gait === 1 ? 0.34 : 0.6);
      for (let s = 0; s < steps; s++) {
        q.hx[0] = ax; q.hy[0] = ay;
        for (let i = 1; i < 5; i++) {
          const flutter = Noise.noise2(t * (1.1 + Math.abs(w)) - i * 0.55, q.seed + 21) * (0.05 + 0.16 * Math.abs(w)), ang = w * (0.14 + 0.17 * i) + flutter + back * 0.1 * (1 - flat) + fall;
          let tx = q.hx[i - 1] + Math.sin(ang) * L, ty = q.hy[i - 1] - Math.cos(ang) * L;
          // It lies on the back, it does not pass through it
          if (Math.abs(back) > 0.5 && flat < 0.5) { const wall = lerp(J[CHE], J[WST], clamp((J[CHE + 1] - ty) / 0.15, 0, 1)) + back * (0.052 + 0.01 * i) * h; if ((tx - wall) * back < 0) tx = wall; }
          // On a pillow it comes to rest: nothing hangs lower than that
          if (bed) { const low = this.pillow - (pv + (ty - pv) * ct - tx * st); if (low > 0) { tx -= st * low; ty += ct * low; } }
          const kk = 190 - i * 32, cc = 17 - i * 2;
          q.hu[i] += ((tx - q.hx[i]) * kk - q.hu[i] * cc) * d; q.hv[i] += ((ty - q.hy[i]) * kk - q.hv[i] * cc) * d;
          q.hx[i] += q.hu[i] * d; q.hy[i] += q.hv[i] * d;
          // Hair swings, it does not stretch
          if (bed) { const low = this.pillow - (pv + (q.hy[i] - pv) * ct - q.hx[i] * st); if (low > 0) { q.hx[i] -= st * low; q.hy[i] += ct * low; q.hu[i] *= 0.4; q.hv[i] *= 0.4; } }
          const lx = q.hx[i] - q.hx[i - 1], ly = q.hy[i] - q.hy[i - 1], long = Math.hypot(lx, ly) / (L * 1.4); if (long > 1) { q.hx[i] = q.hx[i - 1] + lx / long; q.hy[i] = q.hy[i - 1] + ly / long; q.hu[i] *= 0.5; q.hv[i] *= 0.5; }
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
      const pv = this.pivot, Y = y - z * this.cam - pv;
      this.sx = this.ox + (x * this.ct + Y * this.st) * this.kx; this.sy = this.oy - (pv + Y * this.ct - x * this.st) * this.ky;
    }
    // One station of a limb: a point, and half its width in heights
    st_(i, x, y, z, w, least) { this.dot(x, y, z); LX[i] = this.sx; LY[i] = this.sy; LW[i] = Math.max(least === undefined ? this.thin : least, w * this.kx); }
    joint(i, J, a, w) { this.st_(i, J[a], J[a + 1], J[a + 2], w); }

    room() {
      const S = this.S, sc = this.at.scale, um = this.prop && this.prop.name === 'umbrella', flat = Math.abs(this.tilt) > 0.45;
      const hang = this.hang || flat || this.seat > 0.27 * sc;
      const wide = this.name === 'pointing' || this.name === 'running' || this.name === 'feeding' || this.name === 'dancing' || this.name === 'gliding' || this.name === 'reaching' || this.name === 'spiral' || this.name === 'sit-spin' || this.only >= 0 || (this.ink && this.far), cols = Math.ceil(sc * (flat ? 2.5 : um ? 1.95 : wide ? 1.55 : 1.24)) + 4, up = Math.ceil(sc * ((um ? 1.72 : 1.34) + (this.seat / sc) * 0.6) / S.aspect) + 2, down = Math.ceil(sc * (hang ? 0.34 : 0.1) / S.aspect) + 2;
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
      this.big = 1 + 0.42 * smooth(24, 9, sc / (this.near || 1));                 // small people get bigger heads
      ink.dot = sc; ink.foot = this.oy; ink.tall = this.ky; ink.clear();
      // Colour of the figures from head to foot
      const a = L.body, b = L.shade;
      for (let y = 0; y < ink.h; y++) {
        const v = clamp((this.oy - y) / this.ky, 0, 1), k = y * 3;
        for (let i = 0; i < 3; i++) ink.amb[k + i] = b[i] + (a[i] - b[i]) * v;
        ink.lum[y] = (ink.amb[k] * 0.35 + ink.amb[k + 1] * 0.45 + ink.amb[k + 2] * 0.2) * 2.7 + 0.03;
      }
      const side = (L.rimSide < 0 ? -1 : 1);
      ink.show = L.show; ink.side = side; ink.warm = L.warm; ink.wave = this.t * 0.55;
      for (let i = 0; i < 3; i++) ink.shine[i] = Math.min(1, 0.3 + L.rim[i] * 0.62 * Math.min(1.1, 0.45 + L.rimPower * 0.55));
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
      const J = q.J, s = SH + a * 3, e = EL + a * 3, h = HA + a * 3, W = this.wear[q.she ? 1 : 0], B = W.body, k = q.h * (q.she ? 0.86 : 1.06) * B.build, who = q.she ? 2 : 1, coat = W.coat && !W.sleeve ? 1.18 : 1, cloth = W.sleeve || W.top, ly = this.layer | 1;
      const sl = W.sleeves, P = W.sleeve ? W.sleevePrint : W.arms || W.print, gloss = this.wet(W) * 0.8;
      ink.skin = B.skin;
      if (part === 0) {
        this.joint(0, J, s, 0.031 * k * coat); this.joint(1, J, e, 0.027 * k * coat);
        this.dyed(ink, sl > 1 ? P : null, q); ink.gloss = sl > 1 ? gloss : 0; ink.fill(loft(2, 0, 1), sl > 1 ? cloth : B.skin, 1.05, who, ly); ink.gloss = 0;
        this.dyed(ink, sl === 1 ? P : null, q);
        if (sl === 1 && W.puff) { this.joint(0, J, s, 0.036 * k); this.st_(1, lerp(J[s], J[e], 0.24), lerp(J[s + 1], J[e + 1], 0.24), lerp(J[s + 2], J[e + 2], 0.24), 0.047 * k); this.st_(2, lerp(J[s], J[e], 0.46), lerp(J[s + 1], J[e + 1], 0.46), lerp(J[s + 2], J[e + 2], 0.46), 0.033 * k); ink.fill(loft(3, 2, 2), cloth, 1.08, who, ly); }
        else if (sl === 1) { this.joint(0, J, s, 0.034 * k); this.st_(1, lerp(J[s], J[e], 0.55), lerp(J[s + 1], J[e + 1], 0.55), lerp(J[s + 2], J[e + 2], 0.55), 0.034 * k); ink.fill(loft(2, 2, 1), cloth, 1.05, who, ly); }
        ink.print = null;
      } else if (part === 1) {
        this.joint(0, J, e, 0.027 * k * coat); this.joint(1, J, h, (W.coat && !W.sleeve ? 0.025 : 0.019) * k);
        this.dyed(ink, sl > 1 ? P : null, q); ink.gloss = sl > 1 ? gloss : 0; ink.fill(loft(2, 0, 1), sl > 1 ? cloth : B.skin, 1.08, who, ly); ink.print = null; ink.gloss = 0;
        if (sl > 1 && W.trim) { this.st_(0, lerp(J[e], J[h], 0.8), lerp(J[e + 1], J[h + 1], 0.8), lerp(J[e + 2], J[h + 2], 0.8), 0.026 * k); this.joint(1, J, h, 0.026 * k); ink.fill(loft(2, 3, 1), W.trim, 1.08, who, ly); }
      } else { this.dot(J[h], J[h + 1], J[h + 2]); this.disc(ink, this.sx, this.sy, Math.max(this.thin * 0.9, (W.gloves ? 0.024 : 0.021) * k * this.kx), W.gloves || B.skin, 1.05, who, ly);
        if (W.wrist && a === 0 && this.at.scale >= 18) { this.st_(0, lerp(J[h], J[e], 0.17), lerp(J[h + 1], J[e + 1], 0.17), J[h + 2], 0.022 * k); this.st_(1, lerp(J[h], J[e], 0.25), lerp(J[h + 1], J[e + 1], 0.25), J[h + 2], 0.022 * k); ink.fill(loft(2, 3, 1), W.wrist, 1.15, who, ly);
          if (W.watch) { this.dot(lerp(J[h], J[e], 0.21), lerp(J[h + 1], J[e + 1], 0.21), J[h + 2] + 0.02); this.disc(ink, this.sx, this.sy, Math.max(0.6, 0.0125 * this.kx), W.watch, 1.2, who, ly); } }
      }
    }

    /* A pattern woven into the next fills. It hangs on the hips of its owner,
       so it moves with the body. Small figures would only flicker with it. */
    dyed(ink, print, q) {
      if (!print || this.at.scale < 17) { ink.print = null; return; }
      this.dot(q.J[PEL], q.J[PEL + 1], q.J[PEL + 2]);
      Object.assign(WEAVE, { x: this.sx, y: this.sy, u: Math.max(4.2, this.kx * 0.056) * print.size, v: Math.max(4.2, this.ky * 0.056) * print.size, kind: print.kind, color: print.color, r: print.r || 0.26, t: this.t });
      ink.print = WEAVE;
    }

    // How much the outermost cloth shines. A coat in the rain is never quite dry
    wet(W) { return this.at.scale < 14 ? 0 : this.context === 'rain' ? Math.max(W.gloss, W.coat ? 0.24 : 0) : W.gloss * 0.62; }

    // Folds run down the cloth and turn with the body
    folds(ink, n, deep, turn) { ink.fold = this.at.scale < 20 ? 0 : n * 2; ink.deep = deep * smooth(19, 28, this.at.scale); ink.turn = turn * n; }

    disc(ink, x, y, r, m, tone, who, layer, shader, glow) {
      for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; QX[i] = x + Math.cos(a) * r; QY[i] = y + Math.sin(a) * r; }
      ink.fill(10, m, tone, who, layer, shader, glow);
    }

    // Half width of something round but flat, seen from where it is turned
    wide(w, d, c, s) { return Math.sqrt(w * w * c * c + d * d * s * s); }

    body(ink, q) {
      const J = q.J, k = q.she ? 1 : 0, h = q.h, W = this.wear[k], B = W.body, who = k + 1, ly = this.layer & 254, c = q.fz, s = q.fx, pc = q.gz, ps = q.gx, wide = this.wide;
      const back = Math.cos(q.yaw) < 0.25, hood = W.hood === 'up', mane = B.style in MANES && !hood && !this.o.form;     // long hair hangs on our side; a hood keeps it in
      ink.skin = B.skin;
      if (mane && !back) this.mane(ink, q, W, who, ly);
      if (W.bag) this.bag(ink, q, W, who, ly, false);
      // Legs, the farther one first
      const first = J[KN + 2] + J[AN + 2] <= J[KN + 5] + J[AN + 5] ? 0 : 1;
      const seat = q.seat, low = seat > 0.5, skirted = q.she && Math.max(W.hem, W.under ? W.under.hem : 0) > 0.4;
      if (!low || skirted) { this.leg(ink, q, first, W, who, ly); this.leg(ink, q, 1 - first, W, who, ly); }
      const hipW = (q.she ? 0.077 * h : 0.074 * h) * B.build, hipD = (q.she ? 0.066 * h : 0.06 * h) * B.build;
      if (W.under) this.skirt(ink, q, W.under.hem, W.under.flare, W.under.color, W.under.print, W.under.trim, hipW, hipD, who, ly, W.under.pleats, 0);
      if (skirted || !low) this.skirt(ink, q, W.hem, W.flare, W.skirt || W.top, W.skirtPrint || (W.coat ? W.print : null), W.trim, hipW, hipD, who, ly, W.pleats, this.wet(W), W.inner && W.hem > 0.35 ? W.under ? W.under.color : W.leg : null, W.ruffles);
      // Torso
      const fat = W.coat ? 1.1 : 1, bust = q.she ? 0.010 * h : 0.004, g = B.build;
      const P = 0.5, mx = J[WST] + (J[CHE] - J[WST]) * P, my = J[WST + 1] + (J[CHE + 1] - J[WST + 1]) * P, mz = J[WST + 2] + (J[CHE + 2] - J[WST + 2]) * P;
      this.st_(0, J[PEL], J[PEL + 1] - (low ? 0.03 : 0), J[PEL + 2], wide(hipW, hipD, pc, ps) * fat);
      this.st_(1, J[WST], J[WST + 1], J[WST + 2], wide(q.she ? 0.054 * h : 0.075 * h, q.she ? 0.045 * h : 0.053 * h, c, s) * fat * g);
      this.st_(2, mx + s * bust, my, mz + c * bust, wide(q.she ? 0.072 * h : 0.096 * h, q.she ? 0.060 * h : 0.062 * h, c, s) * fat * g);
      this.st_(3, J[CHE] + s * bust * 0.3, J[CHE + 1] - 0.024 * h, J[CHE + 2], wide(q.she ? 0.078 * h : 0.11 * h, q.she ? 0.05 * h : 0.058 * h, c, s) * fat * g);
      this.st_(4, J[CHE], J[CHE + 1] + 0.02 * h, J[CHE + 2], wide(q.she ? 0.036 * h : 0.048 * h, 0.032 * h, c, s) * fat * g);
      this.dyed(ink, W.print, q); ink.gloss = this.wet(W); if (W.knit) this.folds(ink, 7, 0.09, q.yaw);
      ink.fill(loft(5, 3, this.fine), W.top, 1, who, ly); ink.print = null; ink.gloss = ink.fold = 0;
      if (W.crop) {
        const at = (i, t, k) => this.st_(i, lerp(J[PEL], J[WST], t), lerp(J[PEL + 1], J[WST + 1], t), lerp(J[PEL + 2], J[WST + 2], t), lerp(wide(hipW, hipD, pc, ps), wide(q.she ? 0.055 * h : 0.076 * h, q.she ? 0.046 * h : 0.054 * h, c, s) * g, t) * k);
        at(0, 0.5, 1.01); at(1, 1.12, 1.01); ink.fill(loft(2, 3, 1), B.skin, 1, who, ly);
        at(0, -0.3, 1.03); at(1, 0.56, 1.03); ink.fill(loft(2, 3, 1), W.crop, 1, who, ly);
      }
      this.chest(ink, q, W, mx, my, mz, fat * g, who, ly);
      // An open jacket shows what is under it
      if (W.inner && c > 0.15) {
        const e = c * 0.026 * h;
        this.st_(0, J[PEL] + s * 0.05 * h, J[PEL + 1] - 0.02, J[PEL + 2], e * 1.25); this.st_(1, mx + s * 0.055 * h, my, mz, e); this.st_(2, J[CHE] + s * 0.04 * h, J[CHE + 1] + 0.012 * h, J[CHE + 2], e * 1.15);
        ink.fill(loft(3, 3, 2), W.inner, 1.02, who, ly);
        // The two halves of its zip
        if (W.zip && this.at.scale >= 20) for (let a = -1; a <= 1; a += 2) {
          this.st_(0, J[PEL] + s * 0.05 * h + a * e * 1.25, J[PEL + 1] - 0.02, J[PEL + 2], 0.003, 0.3); this.st_(1, mx + s * 0.055 * h + a * e, my, mz, 0.003, 0.3); this.st_(2, J[CHE] + s * 0.04 * h + a * e * 1.15, J[CHE + 1] + 0.012 * h, J[CHE + 2], 0.003, 0.3);
          ink.fill(loft(3, 3, 2), W.zip, 1.1, who, ly);
        }
      }
      if (W.bib) this.bib(ink, q, W, who, ly);
      if (W.front) this.buttons(ink, q, W, mx, my, mz, who, ly);
      if (W.zip && !W.inner && c > 0.12) {
        const f = 0.058 * h * s, t = W.crop ? 0.7 : 0.05;
        this.st_(0, lerp(J[PEL], J[WST], t) + f * 0.95, lerp(J[PEL + 1], J[WST + 1], t), J[PEL + 2], 0.004, 0.36); this.st_(1, mx + f * 1.05, my, mz, 0.004, 0.36); this.st_(2, J[CHE] + f * 0.7, J[CHE + 1] + 0.01 * h, J[CHE + 2], 0.004, 0.36);
        ink.fill(loft(3, 3, 2), W.zip, 1.1, who, ly);
      }
      if (W.henley && c > 0.12 && this.at.scale >= 24) for (let i = 0; i < 3; i++) { const t = 0.92 - i * 0.24; this.dot(lerp(mx, J[CHE], t) + s * 0.05 * h, lerp(my, J[CHE + 1], t), lerp(mz, J[CHE + 2], t)); this.disc(ink, this.sx, this.sy, Math.max(0.5, 0.0075 * this.kx), W.henley, 1.25, who, ly); }
      if (W.cord && c > 0.15 && this.at.scale >= 24) for (let a = -1; a <= 1; a += 2) { const x = J[PEL] + ps * 0.05 * h, y = J[PEL + 1] - 0.012; this.st_(0, x + a * 0.006, y, J[PEL + 2], 0.003, 0.34); this.st_(1, x + a * 0.014 + q.hem * 0.12, y - 0.05 * h, J[PEL + 2], 0.003, 0.34); ink.fill(loft(2, 0, 1), W.cord, 1.15, who, ly); }
      if (W.motif && c > 0.1) this.motif(ink, q, W, mx + s * 0.06 * h, my + 0.012 * h, mz + c * 0.05, c, who, ly);
      if (W.collar) {
        // A shirt collar: two points in front, a band behind
        const x = J[CHE] + s * 0.03 * h, y = J[CHE + 1] + 0.02 * h, w = wide(0.05 * h, 0.034 * h, c, s);
        this.st_(0, x - w, y, J[CHE + 2], 0.013 * h, 0.55); this.st_(1, x + w, y, J[CHE + 2], 0.013 * h, 0.55); ink.fill(loft(2, 0, 1), W.collar, 1.1, who, ly);
        if (c > 0.15) for (let e = -1; e <= 1; e += 2) { this.st_(0, x + e * 0.036 * h * c, y - 0.004, J[CHE + 2], 0.013 * h, 0.5); this.st_(1, x + e * 0.022 * h * c + s * 0.01, y - 0.036 * h, J[CHE + 2], 0.006 * h, 0.34); ink.fill(loft(2, 0, 1), W.collar, 1.12, who, ly); }
      }
      if (W.mark && c > 0.12) { this.dot(mx + s * 0.062 * h + W.mark.side * 0.075 * h * c, my + 0.018 * h + W.mark.side * 0.02 * h, mz + c * 0.06 * h); this.shape(ink, W.mark.shape, this.sx, this.sy, Math.max(0.9, W.mark.r * h * this.kx * (0.55 + 0.45 * c)), W.mark.color, who, ly); }
      if (W.belt) {
        const up = W.beltAt, u = lerp(J[PEL + 1], J[WST + 1], up), e = (W.buckle ? 0.016 : 0.011) * h, t = wide(q.she ? 0.059 * h : 0.077 * h, 0.052 * h, c, s) * fat * g * (up < 0.5 ? 1.16 : 1), bx = lerp(J[PEL], J[WST], up), bz = lerp(J[PEL + 2], J[WST + 2], up);
        this.st_(0, bx, u - e, bz, t * 1.04); this.st_(1, bx, u + e, bz, t); ink.fill(loft(2, 3, 1), W.belt, 1, who, ly);
        if (W.buckle) {
          // Studs all around, and the buckle in front
          if (this.at.scale >= 26) for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + 0.26, z = Math.cos(a) * c - Math.sin(a) * s; if (z < 0.1) continue; this.dot(bx + (Math.sin(a) * c + Math.cos(a) * s) * t, u, bz); this.disc(ink, this.sx, this.sy, 0.42, W.buckle, 1.05, who, ly); }
          if (c > 0.1) { this.dot(bx + s * t * 0.9, u, bz + 0.03); const w = Math.max(0.8, 0.018 * h * this.kx) * (0.5 + 0.5 * c), d = Math.max(0.8, 0.02 * h * this.kx); QX[0] = this.sx - w; QY[0] = this.sy - d; QX[1] = this.sx + w; QY[1] = this.sy - d; QX[2] = this.sx + w; QY[2] = this.sy + d; QX[3] = this.sx - w; QY[3] = this.sy + d; ink.fill(4, W.buckle, 1.25, who, ly); }
        }
      }
      if (W.bag) this.bag(ink, q, W, who, ly, true);
      if (low && !skirted) { this.leg(ink, q, first, W, who, ly); this.leg(ink, q, 1 - first, W, who, ly); }
      if (W.hood === 'down') this.hoodDown(ink, q, W, who, ly);
      const curtain = B.style === 'curtain' && !hood && !this.o.form, behind = Math.cos(q.yaw) < -0.05;
      if (curtain && !behind) { this.skull(q, W); this.nape(ink, q, W, who, ly); }
      // Neck
      this.st_(0, J[CHE], J[CHE + 1] + 0.008, J[CHE + 2], 0.03 * h); this.st_(1, J[HED], J[HED + 1] - HR * h * 0.5, J[HED + 2], 0.027 * h);
      ink.fill(loft(2, 3, 1), W.coat || W.neck ? W.top : B.skin, 0.86, who, ly);
      if (W.tie) this.tie(ink, q, W, mx, my, mz, who, ly);
      this.chain(ink, q, W, who, ly);
      if (W.scarf) this.scarf(ink, q, W, who, ly);
      if (this.o.form) return;
      this.head(ink, q, W, who, ly);
      if (curtain && behind) this.nape(ink, q, W, who, ly);
      if (mane && B.parted) this.locks(ink, q, W, who, ly);
      if (mane && back) this.mane(ink, q, W, who, ly);
      this.headwear(ink, q, W, who, ly);
    }

    /* ---------- Details of the clothes ----------
       Each of them lies on the front or the back of the chest and gets narrower
       as it turns out of sight, so nothing pops up or disappears. */

    // Bands across the chest, a neckline
    chest(ink, q, W, mx, my, mz, fat, who, ly) {
      const J = q.J, h = q.h, c = q.fz, s = q.fx, wide = this.wide, B = W.body;
      if (W.bare) {
        // Thin straps or none at all: skin from the neckline up, in front and behind
        const t = 0.42, lx = lerp(mx, J[CHE], t) + s * 0.004, lyy = lerp(my, J[CHE + 1], t), lz = lerp(mz, J[CHE + 2], t), wd = k => wide(k * h, k * 0.66 * h, c, s) * fat;
        this.st_(0, lx, lyy, lz, wd(0.077)); this.st_(1, J[CHE], J[CHE + 1] - 0.022 * h, J[CHE + 2], wd(0.079)); this.st_(2, J[CHE], J[CHE + 1] + 0.02 * h, J[CHE + 2], wd(0.038));
        ink.fill(loft(3, 3, this.fine), B.skin, 1, who, ly);
        if (W.bare === 'straps') for (let e = -1; e <= 1; e += 2) { const x = e * 0.044 * h * Math.abs(c) + s * 0.012; this.st_(0, lx + x, lyy - 0.004, lz, 0.004, 0.36); this.st_(1, J[CHE] + x * 0.9, J[CHE + 1] + 0.006 * h, J[CHE + 2], 0.004, 0.36); ink.fill(loft(2, 3, 1), W.top, 1, who, ly); }
        if (W.edge) { this.st_(0, lx, lyy - 0.007, lz, wd(0.076), 0.4); this.st_(1, lx, lyy + 0.003, lz, wd(0.077), 0.4); ink.fill(loft(2, 3, 1), W.edge, 1.25, who, ly); }
        if (W.lace) {
          this.st_(0, lx, lyy - 0.016, lz, wd(0.073), 0.4); this.st_(1, lx, lyy + 0.001, lz, wd(0.076), 0.4); ink.fill(loft(2, 3, 1), W.lace, 1.05, who, ly);
          if (c > 0.15) { this.dot(lx + s * 0.06 * h, lyy - 0.022, lz + 0.03); this.shape(ink, 'bow', this.sx, this.sy, Math.max(0.9, 0.019 * h * this.kx * (0.5 + 0.5 * c)), W.lace, who, ly); }
        }
      }
      if (W.chest) {
        const a = wide(q.she ? 0.074 * h : 0.099 * h, q.she ? 0.06 * h : 0.064 * h, c, s) * fat, up = (t, w) => [lerp(mx, J[CHE], t), lerp(my, J[CHE + 1], t), lerp(mz, J[CHE + 2], t), w];
        this.st_(0, ...up(-0.15, a)); this.st_(1, ...up(0.42, a * 1.05));
        if (this.at.scale >= 24) this.dyed(ink, { kind: 'zigzag', color: W.top, size: 0.8 }, q);
        ink.fill(loft(2, 3, 1), W.chest, 1, who, ly); ink.print = null;
      }
      if (W.low > 0 && c > 0.05) {
        const w = (0.03 + 0.024 * W.low) * h * c, d = (0.03 + 0.035 * W.low) * h, ox = s * 0.03 * h;
        this.st_(0, J[CHE] + ox * 0.4, J[CHE + 1] + 0.021 * h, J[CHE + 2], w * 0.9, 0.3); this.st_(1, J[CHE] + ox, J[CHE + 1] + 0.004 * h, J[CHE + 2], w, 0.3); this.st_(2, J[CHE] + ox * 1.5, J[CHE + 1] + 0.012 * h - d, J[CHE + 2], w * 0.34, 0.2);
        ink.fill(loft(3, 3, 2), B.skin, 1.06, who, ly);
      }
    }

    /* A picture on the chest, x and y from -1 to 1. From afar it is a spot of
       colour, in the mirror one can see what it is. */
    motif(ink, q, W, x, y, z, c, who, ly) {
      this.dot(x, y, z);
      const M = W.motif, X0 = this.sx, Y0 = this.sy, r = 0.062 * q.h * this.kx, rx = r * c * (this.mirror ? -1 : 1), ry = r * this.ky / this.kx;
      const poly = (color, tone, ...p) => { const n = p.length / 2; for (let i = 0; i < n; i++) { QX[i] = X0 + p[i * 2] * rx; QY[i] = Y0 - p[i * 2 + 1] * ry; } ink.fill(n, color, tone, who, ly); };
      const line = (color, w, ...p) => { const n = p.length / 2; for (let i = 0; i < n; i++) { LX[i] = X0 + p[i * 2] * rx; LY[i] = Y0 - p[i * 2 + 1] * ry; LW[i] = Math.max(0.3, w * r); } ink.fill(loft(n, 3, 1), color, 1.05, who, ly); };
      if (M.kind === 'deer') {
        const B = M.back || W.top.map(v => v * 1.4 + 0.08);
        if (r > 2.6) for (const [u, k] of [[-0.82, 0.8], [0.86, 0.95], [0.1, 1.15]]) poly(B, 0.95, u - 0.34, -0.6, u, k, u + 0.34, -0.6);
        poly(M.color, 1.12, -0.7, 0.05, -0.5, 0.22, 0.2, 0.2, 0.42, 0.62, 0.86, 0.6, 0.6, 0.3, 0.44, -0.12, 0.38, -0.3, -0.62, -0.3);
        if (r > 2) { line(M.color, 0.09, -0.52, -0.2, -0.58, -0.95); line(M.color, 0.09, 0.28, -0.2, 0.32, -0.95); }
        if (r > 2.6) { line(M.color, 0.06, 0.42, 0.6, 0.2, 1.05); line(M.color, 0.06, 0.52, 0.6, 0.66, 1.1); }
      } else if (M.kind === 'oars') {
        for (const e of [-1, 1]) { line(M.color, 0.09, e * -0.72, -0.86, e * 0.5, 0.5); poly(M.color, 1.1, e * 0.4, 0.56, e * 0.62, 0.36, e * 0.98, 0.78, e * 0.78, 1.0); }
      } else if (M.kind === 'ball') {
        // A mirror ball: small panes that catch the light one after the other
        const B = M.back || W.top, n = 12;
        line(B, 0.07, 0, 0.7, 0, 1.25);
        for (let i = 0; i < n; i++) { const a = i / n * TAU; QX[i] = X0 + Math.sin(a) * rx * 0.74; QY[i] = Y0 - Math.cos(a) * ry * 0.74; } ink.fill(n, M.color, 1, who, ly);
        if (r > 2) for (let i = 0; i < 9; i++) {
          const u = (i % 3 - 1) * 0.42, v = ((i / 3 | 0) - 1) * 0.42, l = Noise.noise2(this.t * (0.35 + 0.1 * i) + i * 7, i * 31);
          this.disc(ink, X0 + u * rx, Y0 - v * ry, Math.max(0.4, 0.17 * r), l > 0 ? GLINT : M.color, l > 0 ? 1 + 0.5 * l : 0.72, who, ly);
        }
      } else if (M.kind === 'star') {
        // In two worn rings
        const ring = (k, color, tone) => { for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; QX[i] = X0 + Math.sin(a) * rx * k; QY[i] = Y0 - Math.cos(a) * ry * k; } ink.fill(16, color, tone, who, ly); };
        if (r > 2) { ring(1.12, (M.back || M.color).map((v, i) => lerp(W.top[i], v, 0.86)), 1.05); ring(0.88, M.color.map((v, i) => lerp(W.top[i], v, 0.8)), 1); ring(0.78, W.top, 1); }
        const p = []; for (let i = 0; i < 10; i++) { const a = i / 10 * TAU, d = i & 1 ? 0.36 : 0.9; p.push(Math.sin(a) * d, Math.cos(a) * d); } poly(M.color, 1.15, ...p);
      } else {
        // Washed out, as after many summers
        const f = M.color.map((v, i) => lerp(W.top[i], v, 0.62));
        poly(f, 1, -0.9, 0.3, -0.3, 0.75, 0.4, 0.62, 0.92, 0.22, 0.7, -0.5, 0, -0.72, -0.74, -0.46);
        if (r > 2.4) { poly(M.color, 1, -0.5, 0.1, 0, 0.5, 0.5, 0.1, 0.2, -0.3, -0.24, -0.34); line(W.top, 0.07, -0.7, -0.08, 0.7, -0.02); }
      }
    }

    // A line down the front, and buttons on it when they are large enough
    buttons(ink, q, W, mx, my, mz, who, ly) {
      const J = q.J, h = q.h, c = q.fz, s = q.fx;
      if (c < 0.12) return;
      const f = 0.058 * h * s, x0 = J[PEL] + f * 0.95, x1 = mx + f * 1.05, x2 = J[CHE] + f * 0.7, y0 = J[PEL + 1] - (W.coat ? 0.04 : 0.02), y2 = J[CHE + 1] + 0.01 * h;
      this.st_(0, x0, y0, J[PEL + 2], 0.004, 0.32); this.st_(1, x1, my, mz, 0.004, 0.32); this.st_(2, x2, y2, J[CHE + 2], 0.004, 0.32);
      ink.fill(loft(3, 3, 2), W.front.map((v, i) => lerp(W.top[i], v, 0.55)), 0.92, who, ly);
      if (this.at.scale < 26) return;
      for (let i = 0; i < 4; i++) {
        const t = 0.24 + i * 0.52, k = t % 1;
        if (t < 1) this.dot(lerp(x0, x1, k), lerp(y0, my, k), lerp(J[PEL + 2], mz, k)); else this.dot(lerp(x1, x2, k), lerp(my, y2, k), lerp(mz, J[CHE + 2], k));
        this.disc(ink, this.sx, this.sy, Math.max(0.55, 0.008 * this.kx), W.front, 1.25, who, ly);
      }
    }

    tie(ink, q, W, mx, my, mz, who, ly) {
      const J = q.J, h = q.h, c = q.fz, s = q.fx;
      if (c < 0.05) return;
      const x = J[CHE] + s * 0.04 * h, y = J[CHE + 1] + 0.012 * h, k = 0.45 + 0.55 * c;
      const sway = q.hem * 0.25, w = 0.013 * h * k;
      this.st_(0, x, y, J[CHE + 2], w * 0.75, 0.55); this.st_(1, lerp(x, mx + s * 0.06 * h, 0.6), lerp(y, my, 0.6), mz, w, 0.6); this.st_(2, lerp(J[PEL], J[WST], 0.7) + s * 0.055 * h + sway, lerp(J[PEL + 1], J[WST + 1], 0.55), J[WST + 2], w * 1.25, 0.7);
      ink.fill(loft(3, 0, 2), W.tie.color, 1.1, who, ly);
    }

    // Dungarees: a square on the chest, straps over the shoulders
    bib(ink, q, W, who, ly) {
      const J = q.J, h = q.h, c = q.fz, s = q.fx, front = c > 0, k = Math.abs(c), o = s * (front ? 0.045 : -0.035) * h, y0 = J[PEL + 1] - 0.02, y1 = J[CHE + 1] - 0.062 * h, w = 0.044 * h * k;
      if (front && k > 0.06) { this.st_(0, lerp(J[PEL], J[WST], 0.2) + o * 0.6, y0, J[PEL + 2], w * 1.25); this.st_(1, lerp(J[WST], J[CHE], 0.66) + o, y1, J[CHE + 2], w); ink.fill(loft(2, 3, 1), W.bib, 1.04, who, ly); }
      if (this.at.scale < 18) return;
      for (let a = -1; a <= 1; a += 2) {
        const u = a * w * 0.86;
        this.st_(0, front ? lerp(J[WST], J[CHE], 0.66) + o + u : J[WST] + o + u * 0.3, front ? y1 : J[WST + 1] - 0.03 * h, J[WST + 2], 0.004, 0.42); this.st_(1, J[CHE] + o * 0.5 + u, J[CHE + 1] + 0.012 * h, J[CHE + 2], 0.004, 0.42);
        ink.fill(loft(2, 3, 1), W.bib, 0.94, who, ly);
      }
    }

    // A hood that is not needed lies on the back, around the neck
    hoodDown(ink, q, W, who, ly) {
      const J = q.J, h = q.h, c = q.fz, s = q.fx, w = this.wide(0.056 * h, 0.03 * h, c, s), x = J[NEK] - s * 0.045 * h, y = J[NEK + 1] - (c < 0 ? 0.02 : 0.006) * h, z = J[NEK + 2];
      if (W.fur) { this.st_(0, x - w * 0.72, y + 0.012 * h, z, 0.026 * h); this.st_(1, x + w * 0.72, y + 0.012 * h, z, 0.026 * h); ink.fill(loft(2, 0, 1), W.fur, 1.05, who, ly); }
      this.st_(0, x - w * 0.7, y, z, 0.026 * h); this.st_(1, x, y - Math.max(0, -c) * 0.022 * h, z, 0.03 * h); this.st_(2, x + w * 0.7, y, z, 0.026 * h);
      ink.fill(loft(3, 0, 2), W.top, 0.88, who, ly);
    }

    /* A bag over the shoulder hangs at the left hip, a backpack on the back.
       Called twice: before the body for what is behind it, and after. */
    bag(ink, q, W, who, ly, front) {
      const b = W.bag, J = q.J, h = q.h, c = q.fz, s = q.fx;
      if (b.kind === 'back') {
        const near = c < 0.02, bx = -s * 0.082 * h;
        if (near === front) {
          const w = this.wide(0.07 * h, 0.036 * h, c, s) * b.size, at = (i, t, dy, wd, k) => this.st_(i, lerp(J[WST], J[CHE], t) + bx * (k || 1), lerp(J[WST + 1], J[CHE + 1], t) + dy * h, lerp(J[WST + 2], J[CHE + 2], t), w * wd);
          at(0, 0, -0.035, 0.94); at(1, 0.4, 0, 1.05); at(2, 1, -0.012, 0.86, 0.9); ink.fill(loft(3, 0, 2), b.color, 1, who, ly);
          if (b.flap) { at(0, 0.52, 0, 1.02); at(1, 1, -0.008, 0.86, 0.9); ink.fill(loft(2, 1, 1), b.flap, 1.02, who, ly); }
        }
        // Its straps, from in front
        if (front && c > 0.1 && this.at.scale >= 16) for (let a = -1; a <= 1; a += 2) {
          const x = a * (q.she ? 0.05 : 0.066) * h * c + s * 0.05 * h;
          this.st_(0, J[WST] + x, J[WST + 1] + 0.02 * h, J[WST + 2], 0.007, 0.5); this.st_(1, J[CHE] + x * 0.95, J[CHE + 1] + 0.004 * h, J[CHE + 2], 0.007, 0.5);
          ink.fill(loft(2, 3, 1), b.flap || b.color, 1, who, ly);
        }
        return;
      }
      const far = SH + 3, out = q.gz, z = -q.gx, near = z > -0.35, r = 0.036 * h * b.size, sway = q.hem * 0.35;
      const x = J[PEL] + out * (0.082 * h + r * 0.35), y = J[PEL + 1] - 0.028 * h + q.seat * 0.05 * h, bz = J[PEL + 2] + z * 0.08;
      if (front && this.at.scale >= 16) {
        this.st_(0, lerp(J[far], J[CHE], 0.42), J[CHE + 1] + 0.006 * h, J[CHE + 2], 0.005, 0.44); this.st_(1, lerp(J[WST], x, 0.36), lerp(J[WST + 1], y, 0.1), J[WST + 2], 0.005, 0.44); this.st_(2, lerp(J[PEL], x, 0.86), y + r * 0.8, bz, 0.005, 0.44);
        ink.fill(loft(3, 3, 2), b.flap || b.color, 0.95, who, ly);
      }
      if (near !== front) return;
      const w = this.wide(r * 1.12, r * 0.62, out, z);
      this.st_(0, x + sway, y - r * 1.25, bz, w * 1.08); this.st_(1, x + sway * 0.7, y - r * 0.2, bz, w * 1.1); this.st_(2, x, y + r * 0.7, bz, w * 0.94);
      ink.fill(loft(3, 3, 2), b.color, 1.02, who, ly);
      if (b.flap) { this.st_(0, x + sway * 0.8, y - r * 0.35, bz, w * 1.06); this.st_(1, x, y + r * 0.74, bz, w * 0.96); ink.fill(loft(2, 1, 1), b.flap, 1.05, who, ly); }
    }

    // Skirt or coat: from the waist along the thighs, then hanging down
    skirt(ink, q, u, flare, color, print, trim, hipW, hipD, who, ly, pleats, gloss, open, ruffles) {
      const J = q.J, h = q.h, pc = q.gz, ps = q.gx, wide = this.wide, seat = q.seat;
      const kx = (J[KN] + J[KN + 3]) / 2, ky = (J[KN + 1] + J[KN + 4]) / 2, kz = (J[KN + 2] + J[KN + 5]) / 2, ax = (J[AN] + J[AN + 3]) / 2, ay = (J[AN + 1] + J[AN + 4]) / 2, az = (J[AN + 2] + J[AN + 5]) / 2;
      const spread = Math.min(0.06, Math.abs(J[AN] - J[AN + 3]) * 0.24 + Math.abs(J[KN] - J[KN + 3]) * 0.2) * lerp(0.16, 1, smooth(0.1, 0.5, u));     // a shirt does not follow the legs
      const hx = q.hem * Math.min(1.6, u), f = flare * h;
      this.st_(0, J[WST], J[WST + 1], J[WST + 2], wide(q.she ? 0.054 * h : 0.076 * h, 0.05 * h, pc, ps));
      this.st_(1, J[PEL], J[PEL + 1] + 0.012, J[PEL + 2], wide(hipW, hipD, pc, ps) + f * 0.12);
      const t1 = Math.min(1, u), m = 0.55 * t1;
      this.st_(2, J[PEL] + (kx - J[PEL]) * m + hx * 0.3, J[PEL + 1] + (ky - J[PEL + 1]) * m, J[PEL + 2] + (kz - J[PEL + 2]) * m, wide(hipW, hipD, pc, ps) + f * 0.55 * t1 + spread * 0.4);
      this.st_(3, J[PEL] + (kx - J[PEL]) * t1 + hx * 0.75, J[PEL + 1] + (ky - J[PEL + 1]) * t1, J[PEL + 2] + (kz - J[PEL + 2]) * t1, wide(hipW, hipD, pc, ps) + f * t1 + spread);
      let n = 4;
      if (u > 1 && u < 1.3) { const t2 = u - 1; this.st_(3, kx + (ax - kx) * t2 + hx, ky + (ay - ky) * t2, kz + (az - kz) * t2, wide(hipW, hipD, pc, ps) + f * u + spread); }
      else if (u > 1) { const t2 = u - 1; this.st_(4, kx + (ax - kx) * t2 + hx * 1.1, ky + (ay - ky) * t2, kz + (az - kz) * t2, wide(hipW, hipD, pc, ps) + f * 1.5 + spread * 0.8); n = 5; }
      else if (q.she && u > 0.7 && seat > 0.05) {
        // Over the knees the hem hangs down
        const x = LX[3], y = LY[3], wd = LW[3];
        this.st_(4, kx + ps * 0.012 + hx * 0.5, ky - 0.06, kz + pc * 0.012, wide(hipW, 0.035 * h, pc, ps)); n = 5;
        LX[4] = x + (LX[4] - x) * seat; LY[4] = y + 0.5 + (LY[4] - y - 0.5) * seat; LW[4] = wd + (LW[4] - wd) * seat;
      }
      const behind = seat * smooth(0.75, 0.5, Math.abs(ps)) * (pc < 0 ? 1 : 0);
      // Seated and seen from behind: the skirt spreads on the seat, the thighs are out of sight
      if (behind > 0) for (let i = 2; i < (u > 1 ? Math.min(4, n) : n); i++) {
        const x = LX[i], y = LY[i], wd = LW[i];
        this.st_(i, J[PEL] + hx * 0.2 * (i - 1), J[PEL + 1] - 0.012 - 0.014 * i, J[PEL + 2], hipW + f * (0.25 + 0.07 * i));
        LX[i] = x + (LX[i] - x) * behind; LY[i] = y + (LY[i] - y) * behind; LW[i] = wd + (LW[i] - wd) * behind;
      }
      // The band along the hem is the last fifth of the last piece
      if (ruffles) for (let i = 0; i < n; i++) { SX[i] = LX[i]; SY[i] = LY[i]; SW[i] = LW[i]; }
      const x1 = LX[n - 1], y1 = LY[n - 1], w1 = LW[n - 1], x0 = lerp(LX[n - 2], x1, 0.78), y0 = lerp(LY[n - 2], y1, 0.78), w0 = lerp(LW[n - 2], w1, 0.8);
      this.dyed(ink, print, q); ink.gloss = gloss || 0; if (pleats) this.folds(ink, pleats, 0.2, Math.atan2(ps, pc) + q.hem * 2);
      ink.fill(loft(n, 3, this.fine), color, 0.94, who, ly); ink.print = null; ink.gloss = ink.fold = 0;
      // Ruffles: short flounces one above the other, wider than what they hang on
      for (let j = (ruffles || 0) - 1; j >= 0; j--) {
        const e1 = n - 1 - j * 0.62 + 0.12, e0 = e1 - 0.6, at = (i, e, wd) => { const b = clamp(Math.floor(e), 0, n - 2), f = e - b; LX[i] = lerp(SX[b], SX[b + 1], f); LY[i] = lerp(SY[b], SY[b + 1], f); LW[i] = lerp(SW[b], SW[b + 1], f) + wd * h * this.kx; };
        at(0, e0, 0.001); at(1, (e0 + e1) / 2, 0.007); at(2, e1, 0.013);
        this.dyed(ink, print, q); this.folds(ink, 7, 0.26, Math.atan2(ps, pc) + j * 0.5 + q.hem * 2); ink.fill(loft(3, 3, 2), color, 1.02 + 0.16 * (ruffles - j) / ruffles, who, ly); ink.fold = 0; ink.print = null;
        // The shadow under each of them
        if (this.at.scale >= 24) { at(0, e1 - 0.05, 0.012); at(1, e1, 0.013); ink.fill(loft(2, 3, 1), color, 0.6, who, ly); }
      }
      if (open && pc > 0.15) {
        // An open coat stays open down to its hem
        const e = 0.022 * h * pc * this.kx;
        for (let i = 0; i < 4; i++) { const j = i === 3 ? n - 1 : i; LX[i] = LX[j] + ps * 0.045 * h * this.kx * (this.mirror ? -1 : 1); LY[i] = LY[j]; LW[i] = e * (1 + 0.45 * i); }
        ink.fill(loft(4, 3, 2), open, 0.9, who, ly);
      }
      if (trim) { LX[0] = x0; LY[0] = y0; LW[0] = w0; LX[1] = x1; LY[1] = y1; LW[1] = w1; ink.fill(loft(2, 3, 1), trim, 1, who, ly); }
    }

    leg(ink, q, a, W, who, ly) {
      const J = q.J, h = q.h, m = q.she ? 0.8 : 1, i = a * 3, tone = a === (q.she ? 0 : 1) ? 1 : 0.88;
      this.joint(0, J, HJ + i, 0.044 * h * m); this.joint(1, J, KN + i, 0.032 * h * m); this.joint(2, J, AN + i, 0.021 * h * m + (q.she ? 0 : 0.004));
      if (W.wide) { LW[0] += 0.004 * h * W.wide * this.kx; LW[1] += 0.013 * h * W.wide * this.kx; LW[2] += 0.02 * h * W.wide * this.kx; }
      const bare = W.legTo < 0.99;
      this.dyed(ink, bare ? null : W.legPrint, q); ink.fill(loft(3, 0, this.fine), bare ? W.body.skin : W.leg, 0.92 * tone, who, ly);
      if (bare) {
        // Shorts: cloth to somewhere along the leg, a little wider than what is in it
        const t = W.legTo * 2, a1 = Math.min(1, t), b1 = Math.max(0, t - 1);
        this.dyed(ink, W.legPrint, q);
        this.joint(0, J, HJ + i, 0.047 * h * m); this.st_(1, lerp(J[HJ + i], J[KN + i], a1), lerp(J[HJ + i + 1], J[KN + i + 1], a1), lerp(J[HJ + i + 2], J[KN + i + 2], a1), 0.041 * h * m);
        if (b1 > 0) this.st_(2, lerp(J[KN + i], J[AN + i], b1), lerp(J[KN + i + 1], J[AN + i + 1], b1), lerp(J[KN + i + 2], J[AN + i + 2], b1), 0.033 * h * m);
        ink.fill(loft(b1 > 0 ? 3 : 2, 2, 1), W.leg, 0.96 * tone, who, ly);
      }
      ink.print = null;
      if (W.pocket && this.at.scale >= 18) {
        // A flap pocket on the outside of the thigh
        const s2 = a ? -1 : 1, z = -q.gx * s2, u = q.gz * s2;
        if (z > -0.55) {
          const t = Math.min(0.62, W.legTo * 1.1), x = lerp(J[HJ + i], J[KN + i], t) + u * 0.03 * h * m, y = lerp(J[HJ + i + 1], J[KN + i + 1], t), zz = lerp(J[HJ + i + 2], J[KN + i + 2], t), dx = (J[KN + i] - J[HJ + i]) * 0.16, dy = (J[KN + i + 1] - J[HJ + i + 1]) * 0.16, w = this.wide(0.012 * h, 0.022 * h, u, z);
          this.st_(0, x - dx, y - dy, zz, w); this.st_(1, x + dx, y + dy, zz, w); ink.fill(loft(2, 3, 1), W.pocket, 1.02 * tone, who, ly);
          this.st_(0, x - dx * 1.1, y - dy * 1.1, zz, w * 1.1); this.st_(1, x - dx * 0.5, y - dy * 0.5, zz, w * 1.1); ink.fill(loft(2, 3, 1), W.pocket, 0.78 * tone, who, ly);
        }
      }
      if (W.high > 0.05) {
        const t = W.high;
        this.joint(0, J, AN + i, 0.026 * h * m + 0.002); this.st_(1, lerp(J[AN + i], J[KN + i], t), lerp(J[AN + i + 1], J[KN + i + 1], t), lerp(J[AN + i + 2], J[KN + i + 2], t), (0.024 + 0.011 * t) * h * m + 0.003);
        ink.gloss = this.context === 'rain' && this.at.scale >= 18 ? 0.35 : 0; ink.fill(loft(2, 3, 1), W.shoe, 0.94 * tone, who, ly); ink.gloss = 0;
        if (W.cuff) { for (let u = 0; u < 2; u++) { const e = t - 0.05 + u * 0.13; this.st_(u, lerp(J[AN + i], J[KN + i], e), lerp(J[AN + i + 1], J[KN + i + 1], e), lerp(J[AN + i + 2], J[KN + i + 2], e), (0.03 + 0.011 * t) * h * m + 0.003); } ink.fill(loft(2, 0, 1), W.cuff, 1.05 * tone, who, ly); }
      } else if (W.sock) {
        this.joint(0, J, AN + i, 0.022 * h * m + 0.002); this.st_(1, lerp(J[AN + i], J[KN + i], 0.2), lerp(J[AN + i + 1], J[KN + i + 1], 0.2), lerp(J[AN + i + 2], J[KN + i + 2], 0.2), 0.024 * h * m + 0.002);
        ink.fill(loft(2, 3, 1), W.sock, tone, who, ly);
      }
      // Foot
      const toe = q.toe[a], fx = q.gx, fz = q.gz, x = J[AN + i], y = J[AN + i + 1], z = J[AN + i + 2], cs = Math.cos(toe), sn = Math.sin(toe), l = 0.082 * h;
      const hx = x - fx * 0.022 * h * cs, hy = y - 0.014 + 0.02 * sn, tx = x + fx * l * cs, ty = y - 0.017 - l * sn, tz = z + fz * l * cs;
      this.st_(0, hx, hy, z, 0.017 * h); this.st_(1, tx, ty, tz, 0.013 * h);
      ink.fill(loft(2, 0, 1), W.sandal ? W.body.skin : W.shoe, 0.9 * tone, who, ly);
      if (W.sandal) {
        this.st_(0, hx, hy - 0.011, z, 0.006, 0.45); this.st_(1, tx, ty - 0.009, tz, 0.006, 0.45); ink.fill(loft(2, 3, 1), W.shoe, 0.95, who, ly);
        this.st_(0, lerp(hx, tx, 0.62), lerp(hy, ty, 0.62) - 0.004, tz, 0.006, 0.5); this.st_(1, lerp(hx, tx, 0.5), lerp(hy, ty, 0.5) + 0.013, tz, 0.006, 0.5); ink.fill(loft(2, 3, 1), W.shoe, 1.05, who, ly);
      }
      if (W.heel) { this.st_(0, hx - fx * 0.006, hy - 0.002, z, 0.006, 0.5); this.st_(1, hx - fx * 0.01, hy - 0.018, z, 0.004, 0.42); ink.fill(loft(2, 3, 1), W.shoe, 0.85 * tone, who, ly); }
      if (W.sole && this.at.scale >= 20) { this.st_(0, hx, hy - 0.013, z, 0.005, 0.4); this.st_(1, tx, ty - 0.01, tz, 0.005, 0.4); ink.fill(loft(2, 3, 1), W.sole, 1, who, ly); }
      if (this.gait === 2 || this.skates) {
        this.st_(0, x - fx * 0.05 * h * cs, ty - 0.012 + 0.05 * sn, z, 0.004, 0.42); this.st_(1, x + fx * 0.1 * h * cs, ty - 0.012, tz, 0.004, 0.42);
        ink.fill(loft(2, 3, 1), STEEL, 1.5, who, ly);
      }
    }

    // Local head coordinates (u right, v up, in half heads) to an outline point
    face_(i, u, v) { const r = this.hr; QX[i] = this.hcx + (u * this.hc * 0.88 + v * this.hs) * r; QY[i] = this.hcy - (v * this.hc - u * this.hs * 0.88) * r * this.ky / this.kx; }

    // Place, size and tilt of the head, for everything that is painted with face_
    skull(q, W) {
      const J = q.J, mir = this.mirror ? -1 : 1;
      this.dot(J[HED], J[HED + 1], J[HED + 2]);
      this.hcx = this.sx; this.hcy = this.sy; this.hr = Math.max(1.5, HR * q.h * this.kx) * this.big * W.body.head;
      const nod = clamp(-q.pitch * Math.sin(q.yaw * mir), -0.7, 0.7), plain = this.S.plain, turn = nod + q.roll * mir + this.tilt + Math.atan2(J[NEK] - J[PEL], J[NEK + 1] - J[PEL + 1]) * 0.35 * mir;
      this.hc = Math.cos(turn); this.hs = Math.sin(turn); this.nose = Math.sin(q.yaw * mir); this.nod = plain ? 0 : 0.88 * Math.sin(nod) / Math.max(0.5, this.hc);
    }
    // Whoever looks down or up nods around the line through the ears: a face turned halfway tips forward,
    // and its two eyes, the mouth and the brow stay level. Only from the side the whole head seems to turn.
    // k: how much of that belongs to this point
    level(i, u, v, k) { this.face_(i, u, v + (u - this.nose) * this.nod * k); }

    head(ink, q, W, who, ly) {
      const mir = this.mirror ? -1 : 1;
      this.skull(q, W);
      const yaw = q.yaw * mir, s = Math.sin(yaw), c = Math.cos(yaw), m = s < 0 ? -1 : 1, S1 = Math.abs(s), side = smooth(0.45, 0.95, S1);
      const B = W.body, hair = B.hair, puff = PUFF[B.style] || 0, up = clamp(q.pitch, -0.6, 0.8) * (1 - side);
      // Skull with hair on it: longer front to back than wide
      const hood = W.hood === 'up', full = B.style === 'curtain' ? 0.17 : B.parted ? 0.06 + 0.05 * B.wave : 0, N = B.style === 'curtain' ? 24 : 16, grow = q.she ? 1.09 : 1.05;
      if (hood) this.hoodUp(ink, q, W, m, side, S1, who, ly);
      for (let i = 0; i < N; i++) {
        const a = i / N * TAU, u = Math.cos(a), v = Math.sin(a), r = grow * (v > 0 ? 1.03 : 0.96);
        // His hair stands up a little at the front
        let tuft = !q.she && B.style === 'short' && v > 0.45 ? 0.1 * (1 + u * m * S1 * 0.7) : B.style === 'swept' && v > 0.3 ? 0.17 * (1 + u * m * S1 * 0.8) : 0;
        // Parted in the middle: it rises beside the parting and is full at the temples
        if (B.style === 'curtain') { const d = u - s * 0.3, cut = Math.exp(-d * d / 0.06) * (0.3 + 0.7 * Math.abs(c)); tuft = W.hat ? 0 : v > 0 ? (0.27 + 0.085 * Math.cos(a * 9 + 1.2)) * Math.min(1, v * 1.5) * (1 - 1.3 * cut) : 0; }
        if (puff) tuft += v > -0.5 ? puff * (1 + (i & 1 ? 0.35 : -0.1)) : 0;
        this.face_(i, u * r * (1 + (puff ? tuft * 0.8 : 0)) * (1 + 0.1 * side) * (full ? 1 + full * (1 - 0.5 * Math.abs(v)) : 1) - m * 0.1 * side, v * (r + tuft) + 0.02 - (u * m < 0 && v < 0 ? 0.06 * side : 0));
      }
      if (!hood) ink.fill(N, hair, 1, who, ly);
      if (B.roots && !hood && !W.hat) this.roots(ink, W, s, side, who, ly);
      if (B.shine && !hood && !W.hat && this.at.scale >= 16) this.crownLight(ink, B, yaw, up, who, ly);
      // The face slides around the head like a mask on a ball
      if (hood) this.lining(ink, q, W, S1, c, m, side, up, who, ly);
      const half = hood ? 1.08 : q.she ? 1.22 : 1.42, hy = Math.atan2(S1, c), l = Math.max(-HALF, hy - half), rr = Math.min(HALF, hy + half);
      if (l < HALF - 0.12) {
        const xl = Math.sin(l), xr = Math.sin(rr), n = FV.length, brow = B.style === 'curtain' && !hood ? 0.6 : q.she || hood ? 0.4 : 0.46;
        for (let i = 0; i < n; i++) {
          const v = Math.min(FV[i], B.fringe ? brow - 0.2 : brow), ov = Math.sqrt(Math.max(0, 1 - v * v * 0.94)) * (v < -0.35 ? 1 + (v + 0.35) * 0.28 : 1);
          this.level(i, m * lerp(Math.min(xr, ov * 0.97), FX_[i], side), v + up * 0.18, 1 - side);
        }
        const inner = [B.fringe ? brow - 0.2 : brow, 0.1, -0.45, -0.84];
        for (let i = 3; i >= 0; i--) {
          const v = inner[i], ov = Math.sqrt(Math.max(0, 1 - v * v * 0.94));
          this.level(n + 3 - i, m * Math.max(-ov * 0.97, xl + (i === 3 ? 0.12 : i === 0 ? 0.1 : 0) * side), v + up * 0.18 - (i === 3 ? 0.03 * side : 0), 1 - side);
        }
        const fine = !this.S.plain && this.hr >= 7.5 && this.hr < 30; ink.mark = fine ? 1 : 0;       // the weathers keep the faces they were painted with
        ink.fill(n + 4, B.skin, 1.24, who, ly);
        if (B.parted && !hood && c > -0.2) {
          // The hair opens above the forehead
          this.ball(0, -0.62, 0.36, 1, yaw); this.ball(1, -0.26, 0.6, 1, yaw); this.ball(2, 0, 0.76, 1, yaw); this.ball(3, 0.26, 0.6, 1, yaw); this.ball(4, 0.62, 0.36, 1, yaw);
          ink.fill(5, B.skin, 1.2, who, ly);
        }
        ink.mark = 0;
        if (fine) this.countenance(ink, q, B, yaw, up, who, ly); else this.features(ink, q, B, yaw, up, m, side, who, ly);
        // Eyes only where there is room for them
        if (!fine && this.at.scale >= 27 && this.name !== 'kiss') {
          const e = Math.max(0.5, this.hr * 0.11);
          for (let i = -1; i <= 1; i += 2) {
            const a = yaw + i * 0.42, u = Math.sin(a);
            if (Math.cos(a) < 0.25) continue;
            this.level(0, u * 0.94, 0.03 + up * 0.25, 1); const x = QX[0], y = QY[0];
            this.disc(ink, x, y, e, B.eyes, 0.7, who, ly);
          }
        }
      }
      if (B.style === 'curtain' && !hood) this.curtains(ink, q, W, yaw, up, who, ly);
    }

    /* His hair: curly, parted in the middle. On each side one lock falls over the temple
       and flicks out at the cheek, a shorter one above it turns out over the ear, and
       loose curls go down to the collar. */
    curtains(ink, q, W, yaw, up, who, ly) {
      const B = W.body, lift = up * 0.14, sway = this.lag(q), F = CURTAIN, thin = this.at.scale < 26;
      for (let e = -1; e <= 1; e += 2) {
        if (Math.cos(yaw + e * 0.62) < -0.42) continue;
        const at = (i, lon, v, r) => { const a = clamp(yaw + e * lon, -HALF, HALF), g = Math.max(0.42, Math.sqrt(Math.max(0, 1 - v * v))); this.face_(i, Math.sin(a) * r * g + sway * Math.max(0, 0.3 - v) * 0.4, v + lift); };
        const lock = (L, wide, m) => { for (let i = 0; i < L.length; i++) { at(0, L[i][0], L[i][1], L[i][2]); LX[i] = QX[0]; LY[i] = QY[0]; LW[i] = Math.max(0.34, this.hr * L[i][3] * wide); } return loft(L.length, 0, 2); };
        for (let i = 0; i < F.length; i++) at(i, F[i][0], F[i][1], F[i][2]);
        ink.fill(F.length, B.hair, 1.22, who, ly);
        if (this.hr > 5) for (const L of LOCKS) ink.fill(lock(L, this.hr < 9 ? 0.7 : 1), B.hair, 1.14, who, ly);
        if (thin) continue;
        // The light runs along every lock, with the shade of the next one beside it
        for (const L of GLINTS) this.strand(ink, lock(L, 1), B, L.lit, 1.75, who, ly);
      }
    }
    // How far loose hair trails behind the head, in half heads
    lag(q) { return clamp((q.hx[2] - q.hx[0] + q.fx * 0.02) / (HR * q.h) * 0.4, -0.45, 0.45) * (this.mirror ? -1 : 1); }

    // The part of it that lies on the neck. Seen from in front it is painted before the neck
    nape(ink, q, W, who, ly) {
      const B = W.body, yaw = q.yaw * (this.mirror ? -1 : 1), s = Math.sin(yaw), m = s < 0 ? -1 : 1, S1 = Math.abs(s), fr = smooth(0.25, 0.85, Math.cos(yaw)), sway = this.lag(q), w = B.wave;
      // Seen from in front it ends at the jaw and flicks out: hair below the chin would look like a beard
      const end = -(0.44 + 2.2 * B.length) * (1 - 0.42 * fr);
      const f = lerp(1.14, 0.2, smooth(0.3, 0.95, S1)), b = 1.14 + 0.14 * S1, low = 0.5, V = NAPE;
      let n = 0;
      const put = (x, v) => { const d = Math.max(0, low - v); this.face_(n++, m * x * (1 + 0.2 * fr * smooth(0.5, 1.2, d)) + sway * d * 0.5 + w * 0.09 * Math.sin(v * 8 + q.seed) * Math.min(1, d), v); };
      for (let i = 0; i < V.length; i++) put(f * V[i][1], lerp(low, end, V[i][0]));                                       // down in front, flicked out at the ear
      for (let i = 1; i < 6; i++) { const t = i / 6; put(lerp(f * 0.98, -b * 0.98, t), end + (i === 5 ? 0.02 : i & 1 ? 0.34 - 0.08 * (i % 4 === 1 ? 1 : 0) : -0.06)); }        // the curls at the end
      for (let i = V.length - 1; i >= 0; i--) if (i < V.length - 1) put(-b * Math.min(V[i][1], i > 5 ? 0.94 : 2), lerp(low, end, V[i][0]) + (i > 5 ? 0.1 : 0));
      this.silk(ink, B, 0.5); ink.fill(n, B.hair, 1, who, ly); this.silk(ink, B, 0);
      if (this.at.scale < 26) return;
      const lit = Math.cos(yaw) < 0.2 ? 5 : 0;
      for (let j = 0; j < lit; j++) {
        const x = lerp(-b * 0.82, f * 0.82, (j + 0.5) / lit);
        for (let i = 0; i < 8; i++) { const v = lerp(0.8, end + 0.14, i / 7); n = 0; put(x * (1 + 0.1 * i / 7) + (0.09 + 0.07 * i / 7) * w * Math.sin(i * 1.75 + j * 2.3), v); LX[i] = QX[0]; LY[i] = QY[0]; LW[i] = Math.max(0.34, this.hr * 0.05); }
        this.strand(ink, loft(8, 0, 2), B, !(j & 1), 1.6, who, ly);
      }
    }

    /* Dark hair is seen by the light on it: a soft streak down its lit side, bright
       strands, and a broken band across the crown. All in B.shine, all optional. */
    silk(ink, B, k) { if (!B.shine) return; ink.gloss = k * (this.at.scale < 16 ? 0.6 : 0.8); if (k) { this.plainShine = ink.shine; ink.shine = B.shine.map(v => v * (0.4 + 0.65 * this.lit.show)); } else ink.shine = this.plainShine; }
    strand(ink, n, B, light, tone, who, ly) { if (B.shine && light) ink.fill(n, B.shine, 0.76, who, ly); else ink.fill(n, B.hair, light ? tone : 0.7, who, ly); }
    crownLight(ink, B, yaw, up, who, ly) {
      const parts = this.at.scale < 26 ? [[-0.95, -0.2], [0.25, 0.8]] : [[-1.25, -0.72], [-0.6, -0.16], [0.2, 0.52], [0.64, 1.2]], thick = Math.max(0.5, this.hr * 0.1);
      for (let turn = 0; turn < 2; turn++) for (const [a, b] of parts) {
        let n = 0;
        for (let i = 0; i < 4; i++) {
          const lon = lerp(a, b, i / 3) + yaw + turn * PI; if (Math.cos(lon) < 0.12) continue;
          const v = 0.66 + 0.1 * Math.cos(lon) + up * 0.12; this.face_(0, Math.sin(lon) * 0.86, v); LX[n] = QX[0]; LY[n] = QY[0]; LW[n++] = thick * [0.5, 1, 1, 0.5][i];
        }
        if (n > 1) ink.fill(loft(n, 0, 2), B.shine, 1.5, who, ly);
      }
    }

    // Darker hair at the parting that melts into the colour
    roots(ink, W, s, side, who, ly) {
      const B = W.body, x = s * 0.1;
      for (let j = 0; j < 3; j++) {
        const a = 0.86 - j * 0.24, h = 0.42 - j * 0.1, mix = B.hair.map((v, i) => lerp(v, B.roots[i], [0.38, 0.7, 1][j]));
        for (let i = 0; i < 12; i++) { const t = i / 12 * TAU, u = Math.cos(t) * a * (1 + 0.15 * side) + x * (1 - side), v = Math.sin(t); this.face_(i, u, 0.72 + j * 0.07 + (v > 0 ? v * (0.36 - j * 0.05) * Math.sqrt(Math.max(0, 1 - u * u * 0.6)) : v * h)); }
        ink.fill(12, mix, 1, who, ly);
      }
    }

    // Her hair in front of the shoulders: two wavy locks from the temples to the chest
    locks(ink, q, W, who, ly) {
      const B = W.body, J = q.J, h = q.h, w = B.wave, r = HR * h * lerp(1, this.big, 0.5), lag = clamp(q.hx[3] - q.hx[0] + q.fx * 0.03, -0.12, 0.12), yaw = q.yaw;
      for (let e = -1; e <= 1; e += 2) {
        const a = yaw + e * 1.28, z = Math.cos(a), show = smooth(-0.45, 0.1, z) * (this.pivot ? smooth(0.75, 0.35, Math.abs(this.st)) : 1);        // lying down it slides back off the shoulders
        if (show <= 0.02) continue;
        const x0 = J[HED] + Math.sin(a) * r * 0.98, y0 = J[HED + 1] + r * 0.25, x1 = J[CHE] + q.fz * e * 0.052 * h + q.fx * 0.05 * h, y1 = J[CHE + 1] - 0.155 * h * B.length, m = 7;
        for (let i = 0; i < m; i++) {
          const t = i / (m - 1), k = smooth(0.12, 0.75, t);
          this.st_(i, lerp(x0, x1, k) + lag * t * t * 0.7 + w * 0.011 * h * Math.sin(i * 1.9 + e) * t, lerp(y0, y1, t), J[CHE + 2] + 0.05, 0.019 * h * show * [0.8, 1.05, 1.15, 1.2, 1.15, 0.95, 0.4][i] * (1 + 0.22 * w * (i & 1 ? 1 : -0.5)));
          SX[i] = LX[i]; SY[i] = LY[i];
        }
        this.silk(ink, B, 0.5); ink.fill(loft(m, 0, 2), B.hair, 1.08, who, ly); this.silk(ink, B, 0);
        if (this.at.scale < 26) continue;
        for (let i = 0; i < m; i++) { LX[i] = SX[i] + e * 0.005 * this.kx; LY[i] = SY[i]; LW[i] = 0.36 * show; }
        this.strand(ink, loft(m - 1, 0, 2), B, true, 1.5, who, ly);
      }
    }

    // The hood itself: rounder than a head, with a soft tip behind
    hoodUp(ink, q, W, m, side, S1, who, ly) {
      const N = 18;
      for (let i = 0; i < N; i++) {
        const a = i / N * TAU, u = Math.cos(a), v = Math.sin(a), b = -u * m * S1;             // b: 1 at the back of the head
        const r = 1.24 + (v > 0.2 ? 0.1 : 0) + Math.max(0, b) * 0.14 * (v > -0.2 ? 1 : 0.3);
        this.face_(i, u * r - m * 0.06 * side, v * r * (v < 0 ? 1.02 : 0.98) + 0.03);
      }
      ink.gloss = this.wet(W); ink.fill(N, W.top, 1.02, who, ly); ink.gloss = 0;
    }
    // The opening: its edge, and the hair that shows inside
    lining(ink, q, W, S1, c, m, side, up, who, ly) {
      const hy = Math.atan2(S1, c), rings = [[1.3, W.fur || W.top.map(v => v * 0.62), W.fur ? 1.14 : 1.04], [1.16, W.body.hair, 0.99]];
      for (const [half, color, big] of rings) {
        const l = Math.max(-HALF, hy - half), rr = Math.min(HALF, hy + half), n = 9;
        if (l > HALF - 0.1) continue;
        const xl = Math.sin(l), xr = Math.sin(rr);
        for (let i = 0; i < n; i++) { const v = lerp(0.74, -0.94, i / (n - 1)), o = Math.sqrt(Math.max(0, 1 - v * v * 0.86)) * big; this.face_(i, m * Math.min(xr * big, o), v * big + up * 0.18); }
        for (let i = 0; i < n; i++) { const v = lerp(-0.94, 0.74, i / (n - 1)), o = Math.sqrt(Math.max(0, 1 - v * v * 0.86)) * big; this.face_(n + i, m * Math.max(-o, xl * big + 0.1 * side * Math.abs(v)), v * big + up * 0.18); }
        ink.fill(n * 2, color, 1.02, who, ly);
      }
    }

    // A point on the ball of the head: lon in radians from the nose, v height, r distance. False when it is behind
    ball(i, lon, v, r, yaw) {
      const a = yaw + lon, g = Math.sqrt(Math.max(0, 1 - Math.min(1, v * v)));
      this.level(i, Math.sin(a) * (r || 1) * Math.max(0.35, g), v, 1);
      return Math.cos(a) > -0.12;
    }

    /* A face about ten characters wide: too small for round shapes, which would melt into their
       neighbours, and large enough to be looked at. Eyes, mouth and cheeks lie exactly on the grid,
       in steps of half a character, both eyes in one row unless the head leans far over.
       What has found its place stays there until it is clearly somewhere else */
    countenance(ink, q, B, yaw, up, who, ly) {
      const lift = up * 0.18, S = q.spots || (q.spots = {}), kiss = this.name === 'kiss', big = this.hr >= 16 ? 1 : 0;       // big: at a table, close by
      const stay = (k, v) => { const o = S[k]; return S[k] = o !== undefined && Math.abs(v - o) < 0.72 ? o : Math.round(v); };
      const put = (x, y, w, h, c, tone) => { QX[0] = QX[3] = x * 2; QX[1] = QX[2] = (x + w) * 2; QY[0] = QY[1] = y * 2; QY[2] = QY[3] = (y + h) * 2; ink.fill(4, c, tone, who, ly); };
      // Two of a kind: where they are, in steps, and how far apart in height
      const pair = (name, lon, v, r) => { const P = []; for (let s = -1; s <= 1; s += 2) if (Math.cos(yaw + s * lon) > 0.22 && this.ball(0, s * lon, v, r, yaw)) P.push([s, QX[0] / 2, QY[0] / 2]); if (P.length > 1) { const d = P[1][2] - P[0][2], mid = (P[0][2] + P[1][2]) / 2, e = Math.abs(d) < 2.6 ? 0 : d; P[0][2] = mid - e / 2; P[1][2] = mid + e / 2; } return P.map(([s, x, y]) => [stay(name + s + 'x', x - 0.5), stay(name + (P.length > 1 && P[0][2] === P[1][2] ? '' : s) + 'y', y), s]); };
      const tint = (a, b, c) => [B.skin[0] * a, B.skin[1] * b, B.skin[2] * c];
      ink.mark = 2; ink.within = true;
      if (B.blush > 0) for (const [x, y, s] of pair('cheek', 0.74, -0.3 + lift, 0.96)) put(x - (s > 0 ? 0 : 1 + big), y, 2 + big, 1, tint(1, 1 - 0.3 * B.blush, 1 - 0.22 * B.blush), 1.2);
      if (!kiss) {
        // Never one flat block: the lid above, softened by the skin, and the warm brown of the iris below
        const eye = (k, warm) => B.eyes.map((c, i) => lerp(c + (IRIS[i] - c) * warm, B.skin[i], k));
        for (const [x, y] of pair('eye', 0.44, 0.06 + up * 0.25, 0.94)) { put(x - big, y - 1 - big, 1 + big, 1 + big, eye(E1, 0.2), 1); put(x - big, y, 1 + big, 1, eye(E2, 0.9), 1.05); }
        if (Math.cos(yaw) > 0.1) {
          this.ball(0, 0, -0.52 + lift, 1, yaw); const w = (Math.cos(yaw) > 0.8 ? 2 : 1) + big, x = stay('mouth' + w, QX[0] / 2 - w / 2), y = stay('mouthy', QY[0] / 2 - 0.5);
          if (B.lips) { put(x, y, w, 1, B.lips, 1.1); } else put(x, y, w, 1, tint(0.72, 0.5, 0.46), 1);
        }
        if (B.mole && this.ball(0, B.mole.lon * PI / 180 * (this.mirror ? -1 : 1), B.mole.v + lift, 0.96, yaw)) { ink.mark = 1; this.disc(ink, QX[0], QY[0], 0.5, tint(0.42, 0.3, 0.26), 1, who, ly); }
      }
      ink.mark = 0; ink.within = false;
    }

    // What is on a face: beard, cheeks, freckles
    features(ink, q, B, yaw, up, m, side, who, ly) {
      const lift = up * 0.18;
      if (B.beard) {
        const f = B.beard.full, top = -0.62 + 0.36 * f, n = 7, mix = B.beard.color.map((c, i) => lerp(B.skin[i], c, 0.45 + 0.5 * f));
        for (let i = 0; i < n; i++) { const a = lerp(-1.25, 1.25, i / (n - 1)); this.ball(i, a, top + 0.22 * Math.abs(a) / 1.25 + lift, 0.99, yaw); }
        for (let i = 0; i < n; i++) { const a = lerp(1.1, -1.1, i / (n - 1)); this.ball(n + i, a, -1.0 - 0.1 * f + 0.34 * Math.pow(Math.abs(a) / 1.1, 2) + lift, 1.02, yaw); QX[n + i] = QX[n + i]; }
        ink.fill(n * 2, mix, 1, who, ly);
      }
      const dots = this.at.scale >= 27 && this.name !== 'kiss';
      if (B.moustache) { this.ball(0, -0.36, -0.36 + lift, 1, yaw); this.ball(1, 0, -0.26 + lift, 1.03, yaw); this.ball(2, 0.36, -0.36 + lift, 1, yaw); this.ball(3, 0, -0.42 + lift, 1.03, yaw); ink.fill(4, B.moustache, 1, who, ly); }
      if (!dots) return;
      if (B.lips && Math.cos(yaw) > -0.05) {
        const v = -0.5 + lift, w = 0.3;
        this.ball(0, -w, v + 0.02, 0.98, yaw); this.ball(1, -w * 0.4, v + 0.1, 1.02, yaw); this.ball(2, w * 0.4, v + 0.1, 1.02, yaw); this.ball(3, w, v + 0.02, 0.98, yaw); this.ball(4, 0, v - 0.12, 1.02, yaw);
        ink.fill(5, B.lips, 1.1, who, ly);
      }
      if (B.mole && this.ball(0, B.mole.lon * PI / 180 * (this.mirror ? -1 : 1), B.mole.v + lift, 0.96, yaw)) this.disc(ink, QX[0], QY[0], Math.max(0.42, this.hr * 0.05), [B.skin[0] * 0.42, B.skin[1] * 0.3, B.skin[2] * 0.26], 1, who, ly);
      for (let s = -1; s <= 1; s += 2) {
        if (B.blush > 0 && this.ball(0, s * 0.62, -0.2 + lift, 0.94, yaw)) this.disc(ink, QX[0], QY[0], this.hr * 0.16, [B.skin[0], B.skin[1] * (1 - 0.3 * B.blush), B.skin[2] * (1 - 0.22 * B.blush)], 1.2, who, ly);
        if (B.freckles) for (let i = 0; i < 2; i++) if (this.ball(0, s * (0.42 + 0.26 * i), -0.1 - 0.07 * i + lift, 0.95, yaw)) this.disc(ink, QX[0], QY[0], Math.max(0.4, this.hr * 0.045), [B.skin[0] * 0.8, B.skin[1] * 0.62, B.skin[2] * 0.5], 1.1, who, ly);
      }
    }

    // Long hair, from the crown down the back
    mane(ink, q, W, who, ly) {
      const B = W.body, HAIR = B.hair, D = MANES[B.style], long = D.long * (B.style === 'long' ? B.length : 1);
      const J = q.J, h = q.h, side = Math.abs(Math.sin(q.yaw)), w = HR * h * (1 - 0.34 * smooth(0.4, 1, side)) * lerp(1, this.big, 0.5), z = J[HED + 2] - q.fz * 0.05;
      const top = J[HED + 1] + HR * h * 0.35, gx = Math.sin(q.yaw);
      if (B.style === 'ponytail' || B.style === 'bun') {
        // Tied up: a knot at the back of the crown, and a tail that swings from it
        const kx = J[HED] - gx * HR * h * 0.95, ky = J[HED + 1] + HR * h * (B.style === 'bun' ? 1.0 : 0.62), kz = J[HED + 2] - Math.cos(q.yaw) * HR * h;
        if (B.style === 'bun') { this.dot(kx + gx * HR * h * 0.55, ky, kz); this.disc(ink, this.sx, this.sy, this.hr * 0.46, HAIR, 1.05, who, ly); return; }
        const dx = kx - q.hx[0], dy = ky - q.hy[0];
        this.st_(0, kx, ky, kz, w * 0.34);
        for (let i = 1; i < 5; i++) { const e = 1 - i / 6; this.st_(i, q.hx[i] + dx * e, q.hy[i] + dy * e, z, w * [0.3, 0.44, 0.46, 0.36, 0.16][i]); }
        ink.fill(loft(5, 0, this.fine), HAIR, 1.05, who, ly);
        return;
      }
      this.st_(0, J[HED] - gx * HR * h * 0.34, top, z, w * 0.94);
      this.st_(1, q.hx[0], q.hy[0], z, w * 1.02);
      for (let i = 1; i < 5; i++) {
        // Shorter hair is the same hair, drawn up along its own line; waves make it swell and narrow
        const f = i * long, j = Math.min(3, f | 0), e = Math.min(1, f - j), wave = B.wave ? 1 + B.wave * 0.22 * (i & 1 ? 1 : -0.6) : 1;
        this.st_(i + 1, long === 1 ? q.hx[i] : lerp(q.hx[j], q.hx[j + 1], e), long === 1 ? q.hy[i] : lerp(q.hy[j], q.hy[j + 1], e) - (f > 4 ? (f - 4) * 0.066 * h : 0), z, w * (D.end ? lerp(MANE[i], 1, D.end) : MANE[i]) * wave * (1 + (D.puff || 0)));
      }
      if (B.wave) {
        // It swings from side to side on its way down, and stays full to the ends
        for (let i = 0; i < 6; i++) { const t = i / 5; LX[i] += B.wave * 0.013 * h * Math.sin(i * 2.2 + 0.6) * t * this.kx; LW[i] *= (1 + 0.12 * B.wave) * (i === 5 ? 1.35 : 1); SX[i] = LX[i]; SY[i] = LY[i]; SW[i] = LW[i]; }
      }
      this.silk(ink, B, 0.62); ink.fill(loft(6, 0, B.wave ? Math.max(3, this.fine) : this.fine), HAIR, 1.04, who, ly); this.silk(ink, B, 0);
      if (B.wave && this.at.scale >= 24) for (let j = -2; j <= 2; j++) {
        // Strands: light and shade that follow the waves
        for (let i = 0; i < 5; i++) { const o = i + 0.5, a = SX[i], b = SX[i + 1]; LX[i] = (a + b) / 2 + j * 0.36 * (SW[i] + SW[i + 1]) / 2 + B.wave * 0.012 * h * Math.sin(o * 2.5 + j * 1.7) * this.kx; LY[i] = (SY[i] + SY[i + 1]) / 2; LW[i] = Math.max(0.36, 0.005 * this.kx); }
        this.strand(ink, loft(5, 0, 2), B, !!(j & 1), 1.45, who, ly);
      }
      if (long < 0.9) return;
      // A loose strand, only when they are large enough
      if (this.at.scale >= 24) {
        const g = Noise.noise2(this.t * 0.9, 61) * 0.02 + clamp(this.breeze, -1.4, 1.4) * 0.028;
        this.st_(0, q.hx[2] + g * 0.3, q.hy[2], z, 0.016); this.st_(1, q.hx[3] + g, q.hy[3] - 0.01, z, 0.011); this.st_(2, q.hx[4] + g * 2, q.hy[4] + 0.004, z, 0.004, 0.35);
        ink.fill(loft(3, 0, 2), HAIR, 1.16, who, ly);
      }
    }

    scarf(ink, q, W, who, ly) {
      const J = q.J, h = q.h, w = clamp(this.breeze, -1.4, 1.4), gx = q.fx, y = J[NEK + 1] - 0.004;
      if (!q.she || W.long || Math.abs(gx) > 0.5) {
        const t = w * 0.05 + 0.012 * Noise.noise2(this.t * 1.7, q.seed + 3), bx = J[NEK] - gx * 0.045 * h, k = q.she ? 0.7 : 1;
        this.st_(0, bx, y, J[NEK + 2], 0.02 * k); this.st_(1, bx - gx * 0.016 + t * 0.6, y - 0.07 * k, J[NEK + 2], 0.022 * k); this.st_(2, bx - gx * 0.02 + t * 1.5, y - 0.14 * k + Math.abs(t) * 0.5, J[NEK + 2], 0.021 * k);
        ink.fill(loft(3, 2, 2), W.scarf, 0.95, who, ly);
        if (W.stripe && W.long && this.at.scale >= 18) for (let i = 0; i < 2; i++) { const e = 0.42 + i * 0.42, v = 0.07; this.st_(0, bx - gx * 0.02 + t * 1.5 * e, y - 0.14 * k * e, J[NEK + 2], 0.0205 * k); this.st_(1, bx - gx * 0.02 + t * 1.5 * (e + v), y - 0.14 * k * (e + v), J[NEK + 2], 0.0205 * k); ink.fill(loft(2, 3, 1), W.stripe, 0.98, who, ly); }
      }
      this.st_(0, J[NEK] - 0.04 * h, y, J[NEK + 2], 0.024 * h); this.st_(1, J[NEK] + 0.04 * h, y, J[NEK + 2], 0.024 * h);
      ink.fill(loft(2, 0, 1), W.scarf, 1.05, who, ly);
      if (W.stripe && this.at.scale >= 18) { this.st_(0, J[NEK] - 0.045 * h, y - 0.006, J[NEK + 2], 0.006 * h, 0.4); this.st_(1, J[NEK] + 0.045 * h, y - 0.006, J[NEK + 2], 0.006 * h, 0.4); ink.fill(loft(2, 0, 1), W.stripe, 1.05, who, ly); }
    }

    // A necklace lies on the chest, so it goes under the scarf
    chain(ink, q, W, who, ly) {
      for (const p of W.head) {
        if (!p.chain || W.coat || q.fz < 0.1 || this.at.scale < 18) continue;
        const J = q.J, h = q.h, d = (p.long || 0.05) * h, x = J[CHE] + q.fx * 0.035 * h, y = J[CHE + 1] + 0.012 * h, w = 0.034 * h * q.fz;
        const t = p.thick ? 0.62 : 0.4;
        this.st_(0, x - w, y, J[CHE + 2], 0.003, t); this.st_(1, x, y - d, J[CHE + 2], 0.003, t); this.st_(2, x + w, y, J[CHE + 2], 0.003, t);
        ink.fill(loft(3, 3, 2), p.chain, 1.5, who, ly);
        if (p.bead) { const r = (p.r || 0.1) * HR * h; this.dot(x, y - d - 0.004 - r * 0.8, J[CHE + 2]); this.shape(ink, p.shape || 'disc', this.sx, this.sy, Math.max(0.8, r * this.kx), p.bead, who, ly); }
      }
    }

    // Small ornaments, r in dots
    shape(ink, kind, x, y, r, color, who, ly) {
      const k = this.ky / this.kx;
      if (kind === 'heart' && r > 1) { for (let i = 0; i < 14; i++) { const a = i / 14 * TAU, s = Math.sin(a); QX[i] = x + s * s * s * r * 1.05; QY[i] = y - (0.8 * Math.cos(a) - 0.33 * Math.cos(2 * a) - 0.12 * Math.cos(3 * a)) * r * k; } ink.fill(14, color, 1.15, who, ly); }
      else if (kind === 'star' && r > 1) { for (let i = 0; i < 10; i++) { const a = i / 10 * TAU, d = i & 1 ? 0.45 : 1.15; QX[i] = x + Math.sin(a) * r * d; QY[i] = y - Math.cos(a) * r * d * k; } ink.fill(10, color, 1.25, who, ly); }
      else if (kind === 'flower' && r > 1) { for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; this.disc(ink, x + Math.sin(a) * r * 0.62, y - Math.cos(a) * r * 0.62 * k, r * 0.52, color, 1.12, who, ly); } this.disc(ink, x, y, r * 0.36, CENTRE, 1.2, who, ly); }
      else if (kind === 'bow' && r > 0.8) { for (let s = -1; s <= 1; s += 2) { QX[0] = x; QY[0] = y - r * 0.16; QX[1] = x + s * r * 1.15; QY[1] = y - r * 0.72 * k; QX[2] = x + s * r * 1.15; QY[2] = y + r * 0.6 * k; QX[3] = x; QY[3] = y + r * 0.16; ink.fill(4, color, s > 0 ? 1.15 : 1, who, ly); } this.disc(ink, x, y, r * 0.3, color, 0.8, who, ly); }
      else if (kind === 'patch') { QX[0] = x - r * 1.2; QY[0] = y - r * 0.7 * k; QX[1] = x + r * 1.2; QY[1] = QY[0]; QX[2] = QX[1]; QY[2] = y + r * 0.7 * k; QX[3] = QX[0]; QY[3] = QY[2]; ink.fill(4, color, 1.1, who, ly); }
      else if (kind === 'stone') { for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; this.disc(ink, x + Math.sin(a) * r * 0.66, y - Math.cos(a) * r * 0.66 * k, r * 0.46, color, 1.2, who, ly); } this.disc(ink, x, y, r * 0.56, STONE, 1, who, ly); }
      else if (kind === 'strawberry') {
        // Round shoulders, a point below, three leaves and pale seeds
        for (let i = 0; i < 14; i++) { const a = i / 14 * TAU, u = Math.sin(a), v = Math.cos(a); QX[i] = x + u * r * (v > 0 ? 1.02 : 1.02 * Math.pow(Math.max(0, 1 + v), 0.42)); QY[i] = y + (v > 0 ? -v * 0.62 : -v * 1.35) * r * k; }
        ink.fill(14, color, 1.2, who, ly, null, 0.1);
        if (r > 1.4) { QX[0] = x - r * 0.95; QY[0] = y - r * 0.72 * k; QX[1] = x - r * 0.3; QY[1] = y - r * 0.1 * k; QX[2] = x; QY[2] = y - r * 0.42 * k; QX[3] = x + r * 0.3; QY[3] = y - r * 0.1 * k; QX[4] = x + r * 0.95; QY[4] = y - r * 0.72 * k; QX[5] = x; QY[5] = y - r * 1.05 * k; ink.fill(6, LEAF, 1.2, who, ly); }
        if (r > 2) for (const [u, v] of [[-0.42, 0.2], [0.36, 0.22], [-0.05, 0.62]]) this.disc(ink, x + u * r, y + v * r * k, Math.max(0.34, r * 0.1), CENTRE, 1.1, who, ly);
      }
      else if (kind === 'hoop') { for (let i = 0; i < 9; i++) { const a = i / 8 * TAU; LX[i] = x + Math.sin(a) * r * 0.62; LY[i] = y + (0.75 - Math.cos(a)) * r * k; LW[i] = Math.max(0.3, r * 0.16); } ink.fill(loft(9, 3, 1), color, 1.3, who, ly); }
      else if (kind === 'ear') { QX[0] = x - r * 0.95; QY[0] = y + r * 0.8 * k; QX[1] = x - r * 0.12; QY[1] = y - r * k; QX[2] = x + r * 0.12; QY[2] = y - r * k; QX[3] = x + r * 0.95; QY[3] = y + r * 0.8 * k; ink.fill(4, color, 1.05, who, ly); }
      else this.disc(ink, x, y, Math.max(0.5, r), color, 1.15, who, ly);
    }

    // Hats, ribbons, glasses, earrings. The parts are described in js/data/outfits.js
    headwear(ink, q, W, who, ly) {
      if (!W.head.length) return;
      const yaw = q.yaw * (this.mirror ? -1 : 1), s = Math.sin(yaw), c = Math.cos(yaw);
      for (const p of W.head) {
        if (p.cap) {
          const w = p.wide || 1.13, t = p.tall || 0.98, y = p.base === undefined ? 0.28 : p.base;
          for (let i = 0; i < 9; i++) { const a = PI * (i / 8), f = p.flat ? 1 - 0.45 * p.flat : 1, C = Math.cos(a), D = Math.max(0, Math.sin(a)), u = (p.flat ? Math.sign(C) * Math.pow(Math.abs(C), f) : C) * w - s * 0.08, v = (p.flat ? Math.pow(D, f) : D) * t + y; this.face_(i, u, v); }
          this.face_(9, -w - s * 0.08, y - 0.18); this.face_(10, w - s * 0.08, y - 0.18);
          ink.fill(11, p.cap, 1, who, ly);
          // Leaves and flowers printed on it, turning with the head
          if (p.flowers) for (let i = 0; i < 34; i++) {
            const v = 0.36 + 0.66 * Math.pow((i * 0.618) % 1, 1.25), k = yaw + i * 2.4, f = Math.cos(k);
            if (f < 0.1) continue;
            this.face_(0, Math.sin(k) * Math.sqrt(Math.max(0, 1 - Math.pow((v - y) / t, 2))) * w * 0.93 - s * 0.08, v);
            this.disc(ink, QX[0], QY[0], Math.max(0.55, this.hr * (i % 3 ? 0.15 : 0.19) * (0.5 + 0.5 * f)), p.flowers[i % p.flowers.length], 1.1, who, ly);
          }
        }
        if (p.pom) { this.face_(0, -s * 0.2, 1.42); this.disc(ink, QX[0], QY[0], this.hr * 0.3, p.pom, 1.1, who, ly); }
        if (p.brim) {
          const y = p.at === undefined ? 0.36 : p.at, w = p.wide || 1.8, d = p.droop || 0;
          for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; this.face_(i, Math.cos(a) * w, y + Math.sin(a) * (p.deep || 0.27) - d * Math.abs(Math.cos(a))); }
          // Its shadow falls on the forehead
          if (c > -0.2) { for (let i = 0; i < 12; i++) QY[i] += this.hr * 0.16; ink.fill(12, p.brim, 0.62, who, ly); for (let i = 0; i < 12; i++) QY[i] -= this.hr * 0.16; }
          ink.fill(12, p.brim, 1.06, who, ly);
        }
        if (p.peak && c > -0.75) {
          const y = p.at === undefined ? 0.34 : p.at, l = p.long || 0.75, x = s * 0.95, w = 0.3 + 0.62 * Math.abs(c);
          this.face_(0, x - w, y + 0.12); this.face_(1, x - w * 0.8 + s * l, y - 0.12); this.face_(2, x + w * 0.8 + s * l, y - 0.12); this.face_(3, x + w, y + 0.12);
          ink.fill(4, p.peak, 0.9, who, ly);
        }
        if (p.band) {
          const y = p.at === undefined ? 0.52 : p.at, t = (p.thick || 0.16) / 2, w = p.wide || 1.08 * Math.sqrt(Math.max(0.1, 1 - y * y * 0.72)) + 0.04;
          this.face_(0, -w, y - t); this.face_(1, 0, y - t + 0.06); this.face_(2, w, y - t); this.face_(3, w, y + t); this.face_(4, 0, y + t + 0.06); this.face_(5, -w, y + t);
          ink.fill(6, p.band, 1.08, who, ly);
        }
        if (p.beret) {
          // Soft and round, pulled down to one side, and turned with the head like everything else
          const a = yaw + 0.62 * (this.mirror ? -1 : 1), o = Math.sin(a) * 0.34, f = Math.cos(a) * 0.05;
          for (let i = 0; i < 14; i++) { const b = i / 14 * TAU, u = Math.cos(b), v = Math.sin(b); this.face_(i, u * 1.42 + o, 0.86 + v * (v > 0 ? 0.58 : 0.44) - u * o * 0.7 - f); }
          ink.fill(14, p.beret, 1.04, who, ly);
          this.face_(0, o * 0.5, 1.48 - f); this.disc(ink, QX[0], QY[0], Math.max(0.5, this.hr * 0.09), p.beret, 0.8, who, ly);
        }
        if (p.arc) {
          const n = 9, w = 1.2, x = Math.max(0.12, Math.abs(c));
          for (let i = 0; i < n; i++) { const b = PI * i / (n - 1); this.face_(0, Math.cos(b) * w * x, Math.sin(b) * w * 1.02); LX[i] = QX[0]; LY[i] = QY[0]; LW[i] = Math.max(0.55, this.hr * 0.09); }
          ink.fill(loft(n, 3, 1), p.arc, 1.05, who, ly);
        }
        if (p.crown) {
          // Points along the front of the hair
          const lift = 0.74;
          let n = 0;
          for (let i = 0; i <= 8; i++) { const a = lerp(-1.25, 1.25, i / 8), k = yaw + a; if (Math.cos(k) >= -0.05) this.face_(n++, Math.sin(k) * 0.9, lift + (i & 1 ? 0.52 - 0.16 * Math.abs(a) : 0.12)); }
          const seen = n;
          for (let i = 8; i >= 0; i--) { const k = yaw + lerp(-1.25, 1.25, i / 8); if (Math.cos(k) >= -0.05) this.face_(n++, Math.sin(k) * 0.95, lift - 0.12); }
          if (seen > 1) ink.fill(n, p.crown, 1.3, who, ly, null, 0.16);
          if (p.gem && c > 0) { this.face_(0, s * 0.95, lift + 0.1); this.disc(ink, QX[0], QY[0], Math.max(0.55, this.hr * 0.13), p.gem, 1.2, who, ly, null, 0.2); }
        }
        if (p.wreath) for (let i = 0; i < 12; i++) {
          const k = yaw + i / 12 * TAU;
          if (Math.cos(k) < -0.12) continue;
          this.face_(0, Math.sin(k), (p.at || 0.56) + 0.05 * (i & 1 ? 1 : -1) - 0.1 * Math.cos(k));
          this.disc(ink, QX[0], QY[0], Math.max(0.8, this.hr * (i % 3 ? 0.2 : 0.26)), p.wreath[i % p.wreath.length], 1.16, who, ly);
        }
        if (p.bead && !p.chain) for (let e = 0; e < (p.both ? 2 : 1); e++) {
          const lon = (p.lon || 0) * PI / 180 * (e ? -1 : 1) * (this.mirror ? -1 : 1);
          if (p.shape === 'ear' ? (this.face_(0, Math.sin(yaw + lon) * 0.74, p.v), true) : this.ball(0, lon, p.v || 0, 1.06, yaw)) this.shape(ink, p.shape || 'disc', QX[0], QY[0], Math.max(0.5, (p.r || 0.12) * this.hr), p.bead, who, ly);
        }
        if (p.frame && this.at.scale >= 20) {
          const r = (p.r || 0.27) * this.hr, up = clamp(q.pitch, -0.6, 0.8) * (1 - smooth(0.45, 0.95, Math.abs(s)));
          for (let e = -1; e <= 1; e += 2) {
            const a = yaw + e * 0.44, f = Math.cos(a);
            if (f < 0.2) continue;
            this.face_(0, Math.sin(a) * 0.96, 0.03 + up * 0.25);
            const x = QX[0], y = QY[0], heart = p.shape === 'heart', n = heart ? 12 : p.square ? 4 : 10, ring = d => { if (heart) { for (let i = 0; i < 12; i++) { const b = i / 12 * TAU, z = Math.sin(b); QX[i] = x + z * z * z * d * 1.15 * (0.45 + 0.55 * f); QY[i] = y - (0.85 * Math.cos(b) - 0.36 * Math.cos(2 * b) - 0.13 * Math.cos(3 * b)) * d; } return; } for (let i = 0; i < n; i++) { const b = (i + (p.square ? 0.5 : 0)) / n * TAU; QX[i] = x + Math.cos(b) * d * (0.45 + 0.55 * f) * (p.square ? 1.25 : 1); QY[i] = y + Math.sin(b) * d; } };
            ring(r); ink.fill(n, p.frame, 1, who, ly);
            ring(Math.max(0.4, r - Math.max(0.55, r * 0.22))); ink.fill(n, p.lens || W.body.skin, p.lens ? 1 : 1.24, who, ly);
            if (!p.lens) this.disc(ink, x, y, Math.max(0.5, this.hr * 0.1), W.body.eyes, 0.7, who, ly);
          }
        }
      }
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
    stroke(ink, n, w, col, layer) { for (let i = 0; i < n; i++) { LX[i] = QX[i]; LY[i] = QY[i]; LW[i] = w; } flat = col; ink.fill(loft(n, 3, 1), PLAIN, 1, 3, layer, plain); }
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
      ink.fill(m, PLAIN, 1, 3, ly, cloth, 0.06);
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
      if (this.fog) this.haze(fb, o && o.alpha !== undefined ? o.alpha : 1);
    }

    /* Breath in the cold: a small cloud from the mouth that grows, thins out and
       goes with the wind. It stays where it was breathed out while they move on.
       Laughing and running let it come more often; close together it stays away. */
    breathe(dt) {
      const at = this.at, S = this.S, cold = this.context === 'cold' && this.breath !== false && at.scale >= 13;
      if (!this.fog) { if (!cold) return; this.fog = [0, 1, 2, 3].map(() => ({ t: 1, s: 1, x: 0, y: 0, vx: 0, r: 0, a: 0, n: 0 })); }
      let some = false;
      for (const f of this.fog) if (f.t < 1) {
        f.t += dt / f.s; some = true;
        f.vx *= 1 - damp(1.6, dt); f.x += (f.vx + (S.wind ? S.wind.at(f.x, f.y) * 1.6 : 0)) * dt; f.y -= at.scale * 0.022 * dt;
      }
      if (!cold) { if (!some) this.fog = null; return; }
      const close = this.only < 0 && (this.name === 'kiss' || this.name === 'hugging' || this.name === 'lifting');
      for (let i = 0; i < 2; i++) {
        this.nextFog[i] -= dt;
        if (this.nextFog[i] > 0 || this.only === 1 - i) continue;
        const brisk = this.gait > 1 || this.mirth > 0.5;
        this.nextFog[i] = brisk ? 1.1 + S.rand() * 1.8 : 2.4 + S.rand() * 4.6;
        const f = this.fog[i * 2].t >= 1 ? this.fog[i * 2] : this.fog[i * 2 + 1], q = this.two[i], cy = Math.cos(q.yaw), sy = Math.sin(q.yaw);
        if (close || f.t < 1) continue;
        mouth(q);
        const p = this.place(T3[0] + sy * 0.012, T3[1], q.J[HED + 2] + cy * HR * 0.9, SPOT), m = this.mirror ? -1 : 1;
        f.x = p.x; f.y = p.y; f.t = 0; f.s = 1.5 + S.rand() * 1.1; f.n = S.rand() * 90;
        f.vx = sy * m * at.scale * (0.05 + S.rand() * 0.05); f.r = at.scale * (0.034 + S.rand() * 0.022);
        // Seen from behind only a little of it comes out beside the head
        f.a = (0.2 + S.rand() * 0.14) * (cy < -0.3 ? 0.55 : 1);
      }
    }
    haze(fb, alpha) {
      const asp = this.S.aspect, L = this.lit, k = 0.62 + 0.38 * clamp(L.rimPower, 0, 1);
      const r = (0.8 + L.rim[0] * 0.2) * k, g = (0.82 + L.rim[1] * 0.18) * k, b = (0.88 + L.rim[2] * 0.12) * k;
      for (const f of this.fog) {
        if (f.t >= 1) continue;
        const R = f.r * (0.6 + 1.7 * Math.sqrt(f.t)), a = f.a * alpha * Math.min(1, f.t * 7) * (1 - f.t) * (1 - f.t * 0.4);
        if (a < 0.01) continue;
        const x0 = Math.max(0, Math.floor(f.x - R * 1.3)), x1 = Math.min(fb.cols - 1, Math.ceil(f.x + R * 1.3)), y0 = Math.max(0, Math.floor(f.y - R / asp)), y1 = Math.min(fb.rows - 1, Math.ceil(f.y + R / asp));
        const at = (x, y) => { const u = (x + 0.5 - f.x) / (R * 1.25), v = (y - f.y) * asp / R, d = u * u + v * v; if (d >= 1) return 0; const e = 1 - d; return a * e * clamp(0.75 + 0.7 * Noise.noise2(x * 0.32 + f.n, y * asp * 0.32 - f.t * 1.3), 0.2, 1); };
        for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
          const up = at(x, y + 0.25), lo = at(x, y + 0.75);
          if (up > 0.004 || lo > 0.004) fb.halves(y * fb.cols + x, r, g, b, up, r, g, b, lo);
        }
      }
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
      const pv = this.pivot, Y = y - z * this.cam - pv, c = Math.cos(this.tilt), s = Math.sin(this.tilt);
      out.x = this.at.x + (x * c + Y * s) * this.at.scale; out.y = this.at.y - (pv + Y * c - x * s) * this.at.scale / this.S.aspect;
      return out;
    }
    // One joint of one of them in cells: 'hip', 'chest', 'head', 'knee0', 'knee1', 'foot0', 'foot1', 'hand0', 'hand1', 'shoulder0', 'shoulder1'
    joint_(name, out, who) { const q = this.two[who === undefined ? Math.max(0, this.only) : who].J, i = JOINT[name]; return this.place(q[i], q[i + 1], q[i + 2], out || {}); }
    // A hand goes to a point of the picture (cells) and stays with it. null: lets go. z: how far before them, in heights
    grab(a, at, z) { this.grabs[a] = at ? { x: at.x, y: at.y, z: z || 0 } : null; this.dirty = true; return this; }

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

  const SPOT = { x: 0, y: 0 }, TINT = [0.6, 0.6, 0.66], CENTRE = [1, 0.86, 0.4], LEAF = [0.36, 0.66, 0.3], STONE = [0.17, 0.12, 0.27], GLINT = [0.97, 0.98, 1];
  // Hair that hangs: how long, how full, how wide at the end. Hair that stands: how far
  const MANES = { long: { long: 1 }, bob: { long: 0.42, end: 0.8 }, ponytail: { long: 1 }, bun: { long: 0 } }, PUFF = { curly: 0.16, afro: 0.42, buzz: -0.04 };
  const soft = (d, w, s) => clamp((w - Math.abs(d)) / s + 0.5, 0, 1);
  // Woven patterns, asked dot by dot
  const WEAVE = {
    x: 0, y: 0, u: 1, v: 1, r: 0.26, t: 0, kind: '', color: null,
    dye(X0, Y0) {
      // 0..1, soft at the edges: a pattern that moves by half a dot must not flicker
      const u = (X0 - this.x) / this.u, v = (Y0 - this.y) / this.v, a = u - Math.floor(u) - 0.5, r = Math.floor(v), odd = r & 1, b = v - r - 0.5, su = 1 / this.u, sv = 1 / this.v;
      switch (this.kind) {
        case 'stripes': return soft(b - 0.22, 0.24, sv);
        case 'pinstripes': return soft(a, 0.16, su);
        case 'plaid': return Math.max(soft(a, 0.17, su), soft(b, 0.17, sv)) * 0.85;
        case 'zigzag': return soft(b + (Math.abs(a) - 0.25) * 1.2, 0.16, sv);
        case 'dots': { const c = u + odd * 0.5, d = c - Math.floor(c) - 0.5; return soft(Math.sqrt(d * d + b * b), this.r, su); }
        case 'hearts': { const c = u * 0.8 + odd * 0.5, d = c - Math.floor(c) - 0.5, e = b + 0.12 - Math.abs(d) * 0.7; return soft(Math.sqrt(d * d * 1.25 + e * e), 0.31, su); }
        case 'sequins': {
          // Each one catches the light for a moment, a few at a time
          const c = u * 1.5 + (Math.floor(v * 1.5) & 1) * 0.5, i = Math.floor(c), j = Math.floor(v * 1.5), h = Noise.hash2(i + 50, j + 80), l = Noise.noise2(this.t * (0.35 + 0.4 * h) + h * 60, h * 90 + i), d = c - i - 0.5, e = v * 1.5 - j - 0.5;
          return 0.12 * h + 0.88 * smooth(0.2, 0.62, l) * soft(Math.sqrt(d * d + e * e), 0.3, su * 1.5);
        }
        case 'stars': {
          // Few, each with a rhythm of its own
          const c = u * 0.9 + odd * 0.5, i = Math.floor(c), h = Noise.hash2(i + 70, r + 20), d = c - i - 0.5;
          return h > 0.55 ? 0 : soft(Math.sqrt(d * d + b * b), 0.17 + 0.12 * h, su) * (0.6 + 0.4 * Noise.noise2(this.t * (0.5 + h), h * 90));
        }
        default: { const c = u * 0.8 + odd * 0.5, d = c - Math.floor(c) - 0.5; return Noise.hash2(Math.floor(c) + 40, r + 90) < 0.7 ? soft(Math.sqrt(d * d + b * b), 0.32, su) : 0; }
      }
    }
  };
  // Half of the parted hair around the forehead: first the edge that frames the face, then back over the head.
  // lon from the parting, height, distance from the head
  const CURTAIN = [[0.02, 0.98, 1], [0.2, 0.88, 1.02], [0.42, 0.7, 1.05], [0.64, 0.46, 1.08], [0.8, 0.2, 1.1], [0.96, 0.02, 1.12], [1.2, 0.0, 1.16], [1.6, 0.2, 1.2], [1.7, 0.5, 1.18], [1.1, 0.94, 1.1]];
  // Its curls, each a line that gets thinner: lon, height, distance, half its width in half heads
  const LOCKS = [
    [[0.04, 0.9, 1.02, 0.07], [0.3, 0.86, 1.06, 0.12], [0.58, 0.64, 1.1, 0.14], [0.8, 0.34, 1.12, 0.13], [0.86, 0.06, 1.12, 0.11], [0.92, -0.18, 1.14, 0.1], [1.1, -0.42, 1.26, 0.11], [1.36, -0.5, 1.56, 0.1], [1.6, -0.38, 1.76, 0.08], [1.6, -0.18, 1.74, 0.05]],
    [[0.6, 1.0, 1.04, 0.12], [1.0, 0.82, 1.14, 0.17], [1.3, 0.52, 1.18, 0.16], [1.4, 0.24, 1.2, 0.13], [1.5, 0.04, 1.34, 0.12], [1.6, 0.0, 1.54, 0.1], [1.6, 0.12, 1.7, 0.08], [1.6, 0.3, 1.66, 0.05]]
  ];
  const GLINTS = [
    [[0.3, 0.9, 1.08, 0.03], [0.58, 0.7, 1.1, 0.045], [0.82, 0.4, 1.13, 0.045], [0.9, 0.1, 1.14, 0.04], [0.98, -0.16, 1.17, 0.035], [1.18, -0.34, 1.3, 0.03]],
    [[0.62, 0.84, 1.08, 0.03], [0.9, 0.6, 1.12, 0.045], [1.08, 0.3, 1.13, 0.045], [1.12, 0.04, 1.14, 0.04], [1.24, -0.16, 1.22, 0.035]],
    [[0.84, 0.94, 1.1, 0.03], [1.16, 0.7, 1.16, 0.045], [1.36, 0.4, 1.18, 0.04], [1.46, 0.18, 1.28, 0.03]]
  ];
  GLINTS[0].lit = GLINTS[2].lit = true;
  // The outline over the neck: how far down, how wide
  const NAPE = [[0, 1.02], [0.18, 1.2], [0.34, 1.12], [0.48, 1.06], [0.62, 1.22], [0.76, 1.12], [0.9, 1.1], [1, 1.24]];
  const MANE = [1, 1.04, 0.98, 0.78, 0.4];
  // A face from brow to chin: height, and how far each point stands out in profile
  const FV = [0.62, 0.34, 0.14, -0.08, -0.2, -0.32, -0.42, -0.52, -0.64, -0.8, -0.98];
  const FX_ = [0.78, 0.98, 0.94, 1.27, 1.02, 1.12, 1.02, 1.09, 0.97, 1.02, 0.7];

  WOL.placeCouple = (S, options) => new Couple(S, options || {});
  WOL.placeCouple.poses = Object.keys(POSES);
})(window);
