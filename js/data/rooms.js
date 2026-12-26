/* ========================================
   ROOMS: the houses and what each room is like when nobody touched it yet.

   HOUSES.<house> = { name, start, floors, doors, rooms: { <room>: { ... } } }
     start     the room behind the front door
     floors    the rooms as they lie in the house, from the top floor down, left to right
     map       the house cut open, for "Mapa de la casa": { wide, chimney, at: { <room>: [left, width] } },
               in units of which a storey is 128 high. A room lies on the storey it has in `floors`;
               the last storey is under the ground
     doors     every door once: { a: [room, wall, at], b: [room, wall, at], stairs? }
                 wall   'left' | 'back' | 'right'
                 at     back: x from the middle. left, right: distance from the back wall
                 stairs 'up' | 'down': which way it goes from a to b. No door, an opening
               Behind a door is the room of side b. Whether it is locked, and how many
               hearts it takes, belongs to that room: js/data/economy.js, `rooms`
   A ROOM
     name      shown to her (Spanish)
     w, d      width and depth in cm. He is 175 tall
     eave      height of the side walls. ridge: height of the roof in the middle
               (the same number for both: a flat ceiling)
     fire      the fireplace: { x, half, open, high, z, mantel, over }, x from the middle
     window    { x, half, y0, y1 }      door { x, half, high }      beam { z, y0, y1 }
     home      the things that stand there on the first visit
     own       papers and floor the room comes with: { back, left, right, floor, trim },
               ids from js/engine/covers.js. Hers go over them. Without: the wood of the house
     lamps     lamps of the house, hanging from the ceiling: [x, ...]
     carving   the small sign cut into its door: js/engine/doors.js
     private   true: here one goes alone and closes the door. While he or she is inside
               a little sign says so, and animals wait outside (or take the flap)
     secret    true: a cloth hangs over the name until the door opens
     A room that has only a name, carving and secret is not built yet: its door is
     there, and stays closed

   A PLACED THING
     { id, key, surface, x, y, layer, flip?, host? }
       surface   'floor' | 'back' | 'left' | 'right' | 'ceiling'
       layer     'floor' | 'rug'    x = its middle, y = distance from the back wall
                 'wall'             back: x = its middle, y = height of its lower edge
                                    left, right: x = distance of its middle from the
                                    back wall, y = height of its lower edge
                 'ceiling'          x = its middle; it hangs from the beam
                 'window'           no place needed
                 'on'               stands on `host` (key of another thing, or
                                    'mantel' | 'sill'); x = cm from the host's middle
       key       its name in this room, so that others can stand on it
   All positions are in cm, so a layout fits any screen.
   ======================================== */

const HOUSES = {
  nieve: {
    name: 'Casa de la Nieve', start: 'sala',
    floors: [
      ['dormitorio', 'altillo', 'vestidor', 'estudio'],
      ['cocina', 'sala', 'pasillo', 'bano', 'musica'],
      ['cine', 'sotano', 'spa', 'sauna']
    ],
    map: { wide: 1270, chimney: 452, ground: 2, at: {
      dormitorio: [310, 244], altillo: [560, 264], vestidor: [830, 226], estudio: [1062, 208],
      cocina: [0, 224], sala: [230, 324], pasillo: [560, 264], bano: [830, 204], musica: [1040, 230],
      cine: [300, 254], sotano: [560, 264], spa: [830, 244], sauna: [1080, 190] } },
    doors: [
      { a: ['sala', 'left', 214], b: ['cocina', 'right', 236] },
      { a: ['sala', 'right', 214], b: ['pasillo', 'left', 170] },
      { a: ['pasillo', 'back', -226], b: ['bano', 'left', 214] },
      { a: ['pasillo', 'back', -76], b: ['musica', 'left', 280] },
      { a: ['pasillo', 'back', 82], b: ['altillo', 'right', 168], stairs: 'up' },
      { a: ['pasillo', 'back', 232], b: ['sotano', 'left', 168], stairs: 'down' },
      { a: ['altillo', 'back', -200], b: ['dormitorio', 'right', 262] },
      { a: ['altillo', 'back', 0], b: ['vestidor', 'left', 240] },
      { a: ['altillo', 'back', 200], b: ['estudio', 'left', 230] },
      { a: ['sotano', 'back', -200], b: ['cine', 'right', 290] },
      { a: ['sotano', 'back', 0], b: ['spa', 'left', 300] },
      { a: ['sotano', 'back', 200], b: ['sauna', 'left', 200] }
    ],
    rooms: {
      sala: {
        name: 'Sala', w: 696, d: 300, eave: 220, ridge: 400,
        fire: { x: -112, half: 98, open: 60, high: 90, z: 36, mantel: 128, over: 112 },
        window: { x: 104, half: 75, y0: 74, y1: 224 },
        door: { x: -286, half: 48, high: 204 },
        beam: { z: 100, y0: 250, y1: 272 },
        // Free starters, arranged so that the first visit already looks like a home
        home: [
          { id: 'curtains-cream', key: 'h1', surface: 'back', layer: 'window', x: 0, y: 0 },
          { id: 'rug-round', key: 'h2', surface: 'floor', layer: 'rug', x: -66, y: 158 },
          { id: 'sofa-rose', key: 'h3', surface: 'floor', layer: 'floor', x: 142, y: 104 },
          { id: 'cushion-heart', key: 'h4', surface: 'floor', layer: 'on', host: 'h3', x: 52, y: 0 },
          { id: 'table-round', key: 'h5', surface: 'floor', layer: 'floor', x: 292, y: 122 },
          { id: 'lamp-bedside', key: 'h6', surface: 'floor', layer: 'on', host: 'h5', x: 8, y: 0 },
          { id: 'shelf-wood', key: 'h7', surface: 'back', layer: 'wall', x: 288, y: 140 },
          { id: 'books', key: 'h8', surface: 'back', layer: 'on', host: 'h7', x: -22, y: 0 },
          { id: 'plant-fern', key: 'h9', surface: 'floor', layer: 'floor', x: -312, y: 92 },
          { id: 'frame-hills', key: 'h10', surface: 'back', layer: 'wall', x: -112, y: 158 },
          { id: 'fairy-lights', key: 'h11', surface: 'ceiling', layer: 'ceiling', x: -8, y: 0 },
          { id: 'cat-bed', key: 'h12', surface: 'floor', layer: 'floor', x: 2, y: 66 },
          { id: 'dog-bed', key: 'h13', surface: 'floor', layer: 'floor', x: -232, y: 196 }
        ]
      },
      // The landings: every door of the house, seen from the front
      pasillo: { name: 'Pasillo', w: 640, d: 250, eave: 244, ridge: 244, lamps: [-151, 157], home: [] },
      altillo: { name: 'Altillo', w: 610, d: 250, eave: 226, ridge: 300, lamps: [-100, 100], home: [] },
      sotano: { name: 'Sótano', w: 610, d: 250, eave: 226, ridge: 226, lamps: [-100, 100], home: [] },

      cocina: { name: 'Cocina', carving: 'spoon', w: 500, d: 340, eave: 240, ridge: 240, window: { x: 40, half: 62, y0: 112, y1: 212 }, own: { back: 'paper-sun', left: 'paper-sun', right: 'paper-sun', floor: 'floor-checker', trim: 'trim-white' }, lamps: [-60], home: [
          { id: 'counter-sink', key: 'h1', surface: 'floor', layer: 'floor', x: 38, y: 44 },
          { id: 'stove-cream', key: 'h2', surface: 'floor', layer: 'floor', x: -84, y: 46 },
          { id: 'fridge-mint', key: 'h3', surface: 'floor', layer: 'floor', x: -180, y: 44 },
          { id: 'table-dining', key: 'h4', surface: 'floor', layer: 'floor', x: 40, y: 196 },
          { id: 'chair-wood', key: 'h5', surface: 'floor', layer: 'floor', x: -52, y: 190 },
          { id: 'chair-wood', key: 'h6', surface: 'floor', layer: 'floor', x: 132, y: 190, flip: true }
        ] },
      bano: { name: 'Baño', carving: 'drop', private: true, w: 440, d: 320, eave: 240, ridge: 240, window: { x: 150, half: 36, y0: 138, y1: 208 }, own: { back: 'paper-mint', left: 'paper-mint', right: 'paper-mint', floor: 'floor-hex', trim: 'trim-white' }, lamps: [0], home: [
          { id: 'shower-cabin', key: 'h1', surface: 'floor', layer: 'floor', x: -148, y: 46 },
          { id: 'sink-double', key: 'h2', surface: 'floor', layer: 'floor', x: 0, y: 44 },
          { id: 'mirror-wide', key: 'h3', surface: 'back', layer: 'wall', x: 0, y: 116 },
          { id: 'tub-screen', key: 'h4', surface: 'floor', layer: 'floor', x: 112, y: 128 },
          { id: 'towel-rail', key: 'h5', surface: 'right', layer: 'wall', x: 210, y: 96 }
        ] },
      dormitorio: { name: 'Habitación', carving: 'moon', w: 520, d: 380, eave: 240, ridge: 300, window: { x: -150, half: 66, y0: 84, y1: 208 }, own: { back: 'paper-floral', left: 'paper-floral', right: 'paper-floral', floor: 'floor-honey' }, lamps: [60], home: [
          { id: 'bed-quilt', key: 'h1', surface: 'floor', layer: 'floor', x: 28, y: 72 },
          { id: 'nightstand', key: 'h2', surface: 'floor', layer: 'floor', x: 172, y: 62 },
          { id: 'lamp-bedside', key: 'h3', surface: 'floor', layer: 'on', host: 'h2', x: 0, y: 0 }
        ] },
      vestidor: { name: 'Closet', carving: 'hanger', w: 720, d: 360, eave: 286, ridge: 286, own: { back: 'paper-stripes', left: 'paper-stripes', right: 'paper-stripes', floor: 'floor-honey', trim: 'trim-white' }, lamps: [-206, 172], home: [
          { id: 'rail-hers', key: 'h1', surface: 'floor', layer: 'floor', x: -258, y: 42 },
          { id: 'vanity', key: 'h2', surface: 'floor', layer: 'floor', x: -98, y: 42 },
          { id: 'mirror-tall', key: 'h5', surface: 'floor', layer: 'floor', x: 14, y: 42 },
          { id: 'rail-his', key: 'h3', surface: 'floor', layer: 'floor', x: 136, y: 42 },
          { id: 'fitting-booth', key: 'h4', surface: 'floor', layer: 'floor', x: 278, y: 56 },
          { id: 'hat-shelf', key: 'h6', surface: 'back', layer: 'wall', x: -98, y: 180 },
          { id: 'rug-rosy', key: 'h7', surface: 'floor', layer: 'rug', x: -10, y: 210 },
          { id: 'shoe-shelf', key: 'h8', surface: 'floor', layer: 'floor', x: -286, y: 188 }
        ] },
      estudio: { name: 'Estudio', carving: 'quill', w: 460, d: 340, eave: 240, ridge: 240, window: { x: 30, half: 58, y0: 104, y1: 206 }, own: { back: 'paper-leaves', left: 'paper-leaves', right: 'paper-leaves', floor: 'floor-honey' }, lamps: [-90], home: [
          { id: 'bookcase', key: 'h1', surface: 'floor', layer: 'floor', x: -148, y: 40 },
          { id: 'desk-oak', key: 'h2', surface: 'floor', layer: 'floor', x: 30, y: 46 },
          { id: 'lamp-desk', key: 'h3', surface: 'floor', layer: 'on', host: 'h2', x: -46, y: 0 },
          { id: 'globe', key: 'h4', surface: 'floor', layer: 'on', host: 'h2', x: 52, y: 0 },
          { id: 'easel', key: 'h5', surface: 'floor', layer: 'floor', x: 126, y: 128 },
          { id: 'rug-forest', key: 'h6', surface: 'floor', layer: 'rug', x: -20, y: 200 }
        ] },
      musica: { name: 'Sala de música', carving: 'notes', w: 560, d: 420, eave: 300, ridge: 300, window: { x: 118, half: 128, y0: 60, y1: 262 }, lamps: [-120], home: [
          { id: 'record-shelf', key: 'h4', surface: 'floor', layer: 'floor', x: -206, y: 42 },
          { id: 'piano-upright', key: 'h1', surface: 'floor', layer: 'floor', x: -62, y: 44 },
          { id: 'guitar', key: 'h2', surface: 'floor', layer: 'floor', x: 50, y: 64 },
          { id: 'sofa-velvet', key: 'h3', surface: 'floor', layer: 'floor', x: 160, y: 122 },
          { id: 'lamp-amber', key: 'h7', surface: 'floor', layer: 'floor', x: 250, y: 70 },
          { id: 'music-stand', key: 'h5', surface: 'floor', layer: 'floor', x: -168, y: 96 },
          { id: 'rug-amber', key: 'h6', surface: 'floor', layer: 'rug', x: -20, y: 240 }
        ] },
      cine: { name: 'Cine', carving: 'dots', secret: true, w: 620, d: 420, eave: 276, ridge: 276, own: { back: 'paper-night', left: 'paper-night', right: 'paper-night', floor: 'floor-carpet', trim: 'trim-gold' }, lamps: [-238, 238], home: [
          { id: 'screen-cinema', key: 'h1', surface: 'back', layer: 'wall', x: 0, y: 66 },
          { id: 'sofa-cinema', key: 'h2', surface: 'floor', layer: 'floor', x: -10, y: 262 },
          { id: 'projector', key: 'h3', surface: 'floor', layer: 'floor', x: 186, y: 372 },
          { id: 'popcorn-cart', key: 'h4', surface: 'floor', layer: 'floor', x: -236, y: 120 },
          { id: 'poster-moon', key: 'h5', surface: 'back', layer: 'wall', x: -234, y: 160 },
          { id: 'poster-boat', key: 'h6', surface: 'back', layer: 'wall', x: 234, y: 130 }
        ] },
      spa: { name: 'Spa', carving: 'spiral', secret: true, w: 640, d: 420, eave: 276, ridge: 276, window: { x: 0, half: 164, y0: 112, y1: 250 }, own: { back: 'paper-scallop', left: 'paper-scallop', right: 'paper-scallop', floor: 'floor-tile', trim: 'trim-gold' }, lamps: [-240, 240], home: [
          { id: 'hot-tub', key: 'h1', surface: 'floor', layer: 'floor', x: 6, y: 150 },
          { id: 'screen-bamboo', key: 'h2', surface: 'floor', layer: 'floor', x: 226, y: 92 },
          { id: 'palm-spa', key: 'h3', surface: 'floor', layer: 'floor', x: -258, y: 60 },
          { id: 'candles-spa', key: 'h4', surface: 'floor', layer: 'floor', x: -174, y: 176 },
          { id: 'candles-spa', key: 'h5', surface: 'floor', layer: 'floor', x: 184, y: 190 },
          { id: 'towel-stack', key: 'h6', surface: 'floor', layer: 'floor', x: -204, y: 104 }
        ] },
      sauna: { name: 'Sauna', carving: 'waves', secret: true, w: 430, d: 300, eave: 236, ridge: 236, lamps: [-84], home: [
          { id: 'sauna-bench', key: 'h1', surface: 'floor', layer: 'floor', x: -84, y: 48 },
          { id: 'sauna-stove', key: 'h2', surface: 'floor', layer: 'floor', x: 70, y: 56 },
          { id: 'sauna-door', key: 'h3', surface: 'floor', layer: 'floor', x: 158, y: 14 },
          { id: 'bucket-ladle', key: 'h4', surface: 'floor', layer: 'floor', x: 30, y: 98 }
        ] }
    }
  }
};

/* Presents of the house, given once to everybody: { mark: { id: how many } }.
   They wait in the storage box. A new line with a new mark is a new present. */
const STARTERS = {
  starter: {
    'table-low': 1, 'stool-wood': 1, 'shelf-wood': 2, 'rug-sheep': 1, 'cushions-soft': 1, 'blanket-knit': 1, 'teddy': 1, 'books': 1, 'basket-wood': 1,
    'frame-moon': 1, 'frame-heart': 1, 'photo-string': 1, 'mirror-round': 1, 'bunting': 1,
    'lamp-paper': 1, 'fairy-lights': 1, 'candles': 1, 'lantern-iron': 1,
    'plant-cactus': 1, 'pot-lavender': 1, 'vase-tulips': 1, 'plant-hanging': 1,
    'tea-set': 1, 'cocoa': 1, 'cookies': 1,
    'pet-bowls': 1, 'yarn': 1, 'cat-box': 1, 'dog-toys': 1,
    'paper-stripes': 1, 'paper-leaves': 1, 'paper-night': 1, 'floor-honey': 1, 'floor-white': 1, 'floor-clay': 1
  }
};
