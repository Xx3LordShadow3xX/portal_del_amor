/* ========================================
   ITEMS: everything for the cabin, plus effects. Clothes: js/data/outfits.js

   { id, name (Spanish), en, about (Spanish, one short line for the shop), category, price | free, tags, ... }
     category   furniture | decor | plants | cozy | pets | covers | effects
     cover      only for category 'covers': wall | floor | trim. She buys it once and can use it on
                every wall and in every room. Its pattern is in js/engine/covers.js, under the same id
     price      hearts
     free       1: she has one from the start (she can buy more if there is a price)
     w, h       size in centimetres. He is 175 tall, so real sizes look right. Very
                small things are a little larger than life, or nobody would see them
     on         where it may be: floor | rug | wall | shelf | table | seat | ceiling | window
                  floor    stands with its bottom on the floor
                  rug      lies flat on the floor, under everything else
                  seat     on a sofa or a bed
                  ceiling  its top edge touches the ceiling or a beam
                  window   belongs to the window, see `hole`
     surface    { y, x0, x1, kind: 'table' | 'shelf' | 'seat' } in cm from its top left
                corner: things with that word in their `on` can stand there
     hole       only for `on: window`: { x, y, w, h } in cm, the part of the picture that is
                empty because there is the window. The room may stretch it to its own window
     light      { x, y, color: '#hex', reach (cm), power 0..1, flicker 0..1, wide? }
                wide: the light is a strip of that many cm, centred on x (garlands)
     fps        its picture moves (default: it stands still)
     use        what a click in the cabin does:
                  'lamp'   on and off (`on` for the picture)
                  'music'  plays something (gramophone, guitar); `on` while it plays
                  'shake' | 'toy' | 'warm'   a small move, a hop, a little steam and hearts
     pet        { who: 'cat' | 'dog' | 'both', x, y, pose } a place an animal likes.
                'dog' is for any of the dogs, 'cat' for any of the cats
                x, y: where it lies, from the top left corner
     stand      { x } a place in front of it, for whoever does something there
     sit        { x, y } a place for the two of them; y is the height of the seat
     flip       false when a mirror image makes no sense
     most       how many she can own (default 99)
     fits       'doors': nothing to put up, it belongs to every door of the house at once
     gift       true: not in the shop, only from js/data/gifts.js or as a reward

   The pictures are drawn in js/engine/item-art.js, under the same id.
   To add a thing: one line here, one drawing there. Nothing else.

   EFFECTS have no place in the room. They are switched on in the shop, and
   what is on is a setting, so everybody can read it:
     kind: 'trail'   GameState.setting('trail')  -> id | null. What follows the cursor. `trail` as in
                     WOL.Trail (js/engine/interactive.js); null = the weather's own. Applied in js/ui/rewards.js
     kind: 'frost'   GameState.setting('frost')  -> id | null. A pattern on the cabin window. Its picture
                     (WOL.ItemArt.sprite, w x h cm, empty in the middle) is laid over the glass, stretched to fit
     kind: 'glow'    GameState.setting('glow')   -> id | null. Small lights in the air of the cabin: `glow`
                     { colors: [hex], glyphs, amount (how many at once), speed (cm/s), rise -1..1 (up is 1), blink 0..1 }
     kind: 'fire'    GameState.setting('fire')   -> id | null. The colour of the flames: `fire`
                     { colors: [dark, middle, bright, core], light }
     GameState.on('settings', ({ name }) => ...) tells when one changes.
     Effect.now('frost') below gives the thing itself, or null.
   ======================================== */

const ITEMS = [
  /* ---------- Furniture ---------- */
  { id: 'sofa-rose', name: 'Sofá rosa', en: 'dusty rose sofa', about: 'Caben dos, muy juntitos.', category: 'furniture', free: 1, price: 90, tags: ['seat'], w: 190, h: 90, on: ['floor'], surface: { y: 54, x0: 32, x1: 158, kind: 'seat' }, sit: { x: 95, y: 54 }, pet: { who: 'cat', x: 50, y: 54, pose: 'loaf' } },
  { id: 'sofa-velvet', name: 'Sofá mostaza', en: 'mustard velvet sofa', about: 'De terciopelo, para escuchar música.', category: 'furniture', free: 1, price: 95, tags: ['seat'], w: 190, h: 90, on: ['floor'], surface: { y: 54, x0: 32, x1: 158, kind: 'seat' }, sit: { x: 95, y: 54 }, pet: { who: 'cat', x: 50, y: 54, pose: 'loaf' } },
  { id: 'armchair-moss', name: 'Sillón verde', en: 'moss green wing chair', about: 'Para leer hasta quedarse dormida.', category: 'furniture', price: 70, tags: ['seat'], w: 96, h: 106, on: ['floor'], surface: { y: 62, x0: 24, x1: 72, kind: 'seat' }, sit: { x: 48, y: 62 }, pet: { who: 'cat', x: 48, y: 62, pose: 'sleeping' } },
  { id: 'bed-quilt', name: 'Cama con colcha', en: 'wooden bed with a patchwork quilt', about: 'Colcha de retazos y dos almohadas.', category: 'furniture', does: 'bed', free: 1, price: 150, tags: ['seat', 'big'], w: 220, h: 112, on: ['floor'], surface: { y: 60, x0: 30, x1: 205, kind: 'seat' }, sit: { x: 135, y: 60 }, pet: { who: 'both', x: 170, y: 60, pose: 'sleeping' } },
  { id: 'rocking-chair', name: 'Mecedora', en: 'rocking chair', about: 'Va y viene, sin prisa.', category: 'furniture', price: 65, tags: ['seat'], w: 86, h: 112, on: ['floor'], sit: { x: 44, y: 64 } },
  { id: 'table-round', name: 'Mesita redonda', en: 'small round table', about: 'Justo para dos tazas.', category: 'furniture', free: 1, price: 30, tags: ['wood'], w: 84, h: 58, on: ['floor'], surface: { y: 4, x0: 8, x1: 76, kind: 'table' } },
  { id: 'table-low', name: 'Mesa de centro', en: 'low coffee table', about: 'Baja y ancha, para dejar de todo.', category: 'furniture', price: 48, tags: ['wood'], w: 124, h: 46, on: ['floor'], surface: { y: 4, x0: 8, x1: 116, kind: 'table' } },
  { id: 'stool-wood', name: 'Banquito', en: 'three legged stool', about: 'Sirve de asiento y de mesita.', category: 'furniture', price: 18, tags: ['wood'], w: 44, h: 46, on: ['floor'], surface: { y: 4, x0: 4, x1: 40, kind: 'table' }, sit: { x: 22, y: 5 } },
  { id: 'dresser-blue', name: 'Cómoda azul', en: 'dusty blue chest of drawers', about: 'Con manijas doradas.', category: 'furniture', price: 80, tags: ['wood'], w: 116, h: 88, on: ['floor'], surface: { y: 4, x0: 6, x1: 110, kind: 'table' } },
  { id: 'vanity-cream', name: 'Tocador', en: 'cream vanity with an oval mirror', about: 'Un espejo redondito y luz bonita.', category: 'furniture', price: 95, tags: ['wood', 'mirror'], w: 106, h: 150, on: ['floor'], surface: { y: 78, x0: 8, x1: 98, kind: 'table' } },
  { id: 'trunk-old', name: 'Baúl de recuerdos', en: 'old wooden trunk', about: 'Para guardar lo que importa.', category: 'furniture', price: 45, tags: ['wood'], w: 100, h: 58, on: ['floor'], surface: { y: 4, x0: 12, x1: 88, kind: 'table' } },
  { id: 'bookcase', name: 'Librero', en: 'full bookcase', about: 'Lleno de historias.', category: 'furniture', free: 1, price: 110, tags: ['wood', 'big'], w: 104, h: 190, on: ['floor'], surface: { y: 4, x0: 8, x1: 96, kind: 'shelf' } },
  { id: 'nightstand', name: 'Mesita de noche', en: 'nightstand', about: 'Para el vaso de agua y el libro.', category: 'furniture', free: 1, price: 34, tags: ['wood'], w: 56, h: 58, on: ['floor'], surface: { y: 4, x0: 5, x1: 51, kind: 'table' } },
  { id: 'stove-cream', name: 'Estufa crema', en: 'cream cooker', about: 'Aquí nacen los pancakes.', category: 'furniture', does: 'stove', pair: true, free: 1, price: 120, tags: ['kitchen'], w: 88, h: 96, on: ['floor'], stand: { x: 44 }, surface: { y: 8, x0: 6, x1: 82, kind: 'table' } },
  { id: 'fridge-mint', name: 'Refri menta', en: 'mint fridge', about: 'Con dibujitos en la puerta.', category: 'furniture', does: 'fridge', free: 1, price: 130, tags: ['kitchen', 'big'], w: 78, h: 172, on: ['floor'], stand: { x: 39 }, surface: { y: 3, x0: 8, x1: 70, kind: 'shelf' } },
  { id: 'counter-sink', name: 'Mueble con tarja', en: 'kitchen counter with a sink', about: 'Uno lava, la otra seca.', category: 'furniture', does: 'sink', pair: true, free: 1, price: 95, tags: ['kitchen', 'wood'], w: 150, h: 112, on: ['floor'], stand: { x: 75 }, surface: { y: 22, x0: 6, x1: 84, kind: 'table' } },
  { id: 'table-dining', name: 'Mesa para dos', en: 'dining table for two', about: 'Con mantel de cuadritos.', category: 'furniture', free: 1, price: 85, tags: ['wood'], does: 'table', around: 46, w: 130, h: 76, on: ['floor'], surface: { y: 5, x0: 10, x1: 120, kind: 'table' } },
  { id: 'chair-wood', name: 'Silla de cocina', en: 'kitchen chair', about: 'Siempre hay lugar para una más.', category: 'furniture', free: 2, price: 26, tags: ['wood', 'seat'], w: 48, h: 94, on: ['floor'], sit: { x: 24, y: 48 }, pet: { who: 'cat', x: 24, y: 48, pose: 'loaf' } },
  { id: 'shower-cabin', name: 'Regadera', en: 'shower cabin', about: 'Con el vidrio siempre empañado.', category: 'furniture', free: 1, price: 150, tags: ['bath', 'big'], does: 'shower', stand: { x: 52, z: 34, facing: 'front' }, w: 104, h: 208, on: ['floor'], flip: false },
  { id: 'tub-screen', name: 'Tina con biombo', en: 'bathtub behind a folding screen', about: 'Espuma, vapor y un patito.', category: 'furniture', free: 1, price: 160, tags: ['bath', 'big'], does: 'bath', stand: { x: 60, z: 34, facing: 'front' }, w: 190, h: 150, on: ['floor'] },
  { id: 'sink-double', name: 'Lavabo doble', en: 'double wash basin', about: 'Para lavarse los dientes juntos.', category: 'furniture', does: 'basin', pair: true, free: 1, price: 90, tags: ['bath'], w: 136, h: 92, on: ['floor'], stand: { x: 68 }, surface: { y: 12, x0: 52, x1: 84, kind: 'table' } },
  { id: 'mirror-wide', name: 'Espejo de baño', en: 'wide bathroom mirror', about: 'Se empaña justo para dibujar un corazón.', category: 'decor', free: 1, price: 48, tags: ['mirror'], w: 120, h: 66, on: ['wall'] },
  { id: 'towel-rail', name: 'Toallas calentitas', en: 'towel rail', about: 'Una para cada quien.', category: 'cozy', free: 1, price: 24, tags: ['bath', 'soft'], w: 76, h: 62, on: ['wall'] },
  { id: 'shelf-wood', name: 'Repisa', en: 'wall shelf', about: 'Un lugar para las cositas.', category: 'furniture', free: 1, price: 22, tags: ['wood'], w: 110, h: 26, on: ['wall'], surface: { y: 3, x0: 4, x1: 106, kind: 'shelf' } },
  { id: 'lamp-bedside', name: 'Lamparita de mesa', en: 'small table lamp', about: 'Luz tibia, de noche tranquila.', category: 'furniture', free: 2, price: 24, tags: ['light'], w: 40, h: 56, on: ['table', 'shelf'], light: { x: 20, y: 20, color: '#ffc27a', reach: 150, power: 0.75, flicker: 0.03 }, use: 'lamp' },
  { id: 'lamp-lava', name: 'Lámpara de lava', en: 'lava lamp', about: 'Luna la puede mirar por horas.', category: 'furniture', price: 45, tags: ['light'], does: 'lava', beside: 42, w: 30, h: 68, on: ['table', 'shelf', 'floor'], light: { x: 15, y: 34, color: '#ff7f9a', reach: 130, power: 0.65, flicker: 0.05 }, fps: 6, use: 'lamp' },
  // The closet. Rails, shoes and hats show what the two of them really own
  { id: 'rail-hers', name: 'Perchero de ella', en: 'clothes rail with her dresses', about: 'Aquí cuelga todo lo que es suyo.', category: 'furniture', free: 1, price: 60, tags: ['clothes', 'big'], w: 168, h: 190, on: ['floor'], fps: 0.5, use: 'closet-her', flip: false, most: 2 },
  { id: 'rail-his', name: 'Perchero de él', en: 'clothes rail with his shirts', about: 'Ordenado. Bueno, casi.', category: 'furniture', free: 1, price: 60, tags: ['clothes', 'big'], w: 150, h: 190, on: ['floor'], fps: 0.5, use: 'closet-him', flip: false, most: 2 },
  { id: 'shoe-shelf', name: 'Zapatera', en: 'shoe shelf', about: 'Cada par que tienen, en fila.', category: 'furniture', free: 1, price: 70, tags: ['clothes'], w: 116, h: 104, on: ['floor'], fps: 0.5, surface: { y: 5, x0: 4, x1: 112, kind: 'shelf' }, flip: false, most: 3 },
  { id: 'hat-shelf', name: 'Repisa de sombreros', en: 'shelf with hats', about: 'Gorras de él, boinas de ella.', category: 'decor', free: 1, price: 40, tags: ['clothes'], w: 150, h: 42, on: ['wall'], fps: 0.5, flip: false, most: 3 },
  { id: 'mirror-tall', name: 'Espejo de cuerpo entero', en: 'tall standing mirror', about: 'Siempre dice lo mismo: qué guapa.', category: 'furniture', free: 1, price: 60, tags: ['mirror'], does: 'mirror', stand: { x: 72, z: 58, facing: 'away' }, w: 76, h: 186, on: ['floor'], glass: { x: 9, y: 9, w: 58, h: 160 }, most: 3 },
  { id: 'vanity', name: 'Tocador', en: 'dressing table with a ring of bulbs', about: 'Un espejo con foquitos y sus cositas.', category: 'furniture', free: 1, price: 140, tags: ['light', 'mirror', 'big'], does: 'vanity', glass: { x: 35, y: 13, w: 62, h: 62 }, stand: { x: 66, z: 44, facing: 'away' }, pair: true, w: 132, h: 158, on: ['floor'], light: { x: 66, y: 46, color: '#ffe0c0', reach: 150, power: 0.3, only: 0.88, flicker: 0 }, use: 'lamp', most: 2 },
  { id: 'fitting-booth', name: 'Probador', en: 'fitting booth with a velvet curtain', about: 'Se entra de una forma y se sale de otra.', category: 'furniture', free: 1, price: 120, tags: ['big'], does: 'booth', stand: { x: 56, z: 44, facing: 'front' }, w: 112, h: 214, on: ['floor'], most: 1 },
  { id: 'jewel-box', name: 'Joyero', en: 'jewellery box', about: 'Con una bailarina adentro.', category: 'decor', price: 30, tags: ['small'], w: 30, h: 30, on: ['table', 'shelf'], use: 'shake' },
  { id: 'watch-case', name: 'Caja de relojes', en: 'watch case', about: 'Y aun así llega tarde.', category: 'decor', price: 30, tags: ['small'], w: 38, h: 22, on: ['table', 'shelf'], use: 'shake' },
  // Music
  { id: 'piano-upright', name: 'Piano', en: 'upright piano', about: 'Se puede tocar de verdad.', category: 'furniture', free: 1, price: 300, tags: ['music', 'big'], does: 'piano', gives: 'piano', stand: { x: 77, z: 58, facing: 'away' }, pair: true, w: 154, h: 128, on: ['floor'], surface: { y: 7, x0: 6, x1: 148, kind: 'shelf' }, use: 'piano', most: 2, flip: false },
  { id: 'music-stand', name: 'Atril', en: 'music stand with a score', about: 'Con una canción a medias.', category: 'decor', free: 1, price: 30, tags: ['music'], w: 50, h: 118, on: ['floor'] },
  { id: 'lamp-amber', name: 'Lámpara de pie', en: 'floor lamp with an amber shade', about: 'Luz de miel para las canciones lentas.', category: 'furniture', free: 1, price: 48, tags: ['light'], w: 56, h: 168, on: ['floor'], light: { x: 28, y: 30, color: '#ffb35a', reach: 230, power: 0.8, flicker: 0 }, use: 'lamp' },
  { id: 'record-shelf', name: 'Mueble de discos', en: 'record shelf', about: 'Los que se bailan están adelante.', category: 'furniture', free: 1, price: 50, tags: ['music'], w: 118, h: 84, on: ['floor'], surface: { y: 6, x0: 4, x1: 114, kind: 'table' } },
  // The study
  { id: 'desk-oak', name: 'Escritorio', en: 'oak writing desk with a chair', about: 'Para planear cosas importantes. O dibujar gatos.', category: 'furniture', free: 1, price: 100, tags: ['big'], does: 'desk', stand: { x: 74, z: 40, facing: 'away' }, w: 148, h: 80, on: ['floor'], surface: { y: 5, x0: 6, x1: 142, kind: 'table' }, most: 3 },
  { id: 'lamp-desk', name: 'Lámpara de escritorio', en: 'green desk lamp', about: 'Verde, como de biblioteca.', category: 'decor', free: 1, price: 30, tags: ['light'], w: 42, h: 46, on: ['table', 'shelf'], light: { x: 21, y: 22, color: '#ffd58a', reach: 130, power: 0.5, flicker: 0 }, use: 'lamp' },
  { id: 'easel', name: 'Caballete', en: 'easel with a canvas', about: 'Cada cuadro empieza en blanco.', category: 'furniture', free: 1, price: 70, tags: ['art'], does: 'easel', stand: { x: 84, z: 24, facing: 'left' }, w: 84, h: 168, on: ['floor'], fps: 2, flip: false, most: 2 },
  { id: 'globe', name: 'Globo terráqueo', en: 'globe', about: 'Dale vuelta: ahí vamos a ir.', category: 'decor', free: 1, price: 35, tags: ['small'], w: 38, h: 50, on: ['table', 'shelf', 'floor'], use: 'shake' },
  { id: 'tv-retro', name: 'Tele viejita', en: 'old television on wooden legs', about: 'Solo agarra tres canales, los tres buenos.', category: 'furniture', price: 120, tags: ['light'], gives: 'tv', w: 104, h: 112, on: ['floor'], light: { x: 46, y: 40, color: '#9cc4ff', reach: 200, power: 0.7, flicker: 0.35 }, fps: 5, use: 'lamp', most: 1 },
  { id: 'lamp-paper', name: 'Lámpara de papel', en: 'paper floor lamp', about: 'Como una luna de pie.', category: 'furniture', price: 42, tags: ['light'], w: 50, h: 152, on: ['floor'], light: { x: 25, y: 34, color: '#ffd09a', reach: 210, power: 0.9, flicker: 0.03 }, use: 'lamp' },
  { id: 'lamp-mushroom', name: 'Lámpara de hongo', en: 'mushroom lamp', about: 'Salió de un cuento.', category: 'furniture', price: 38, tags: ['light', 'fairy'], w: 46, h: 44, on: ['table', 'shelf', 'floor'], light: { x: 23, y: 20, color: '#ff9a86', reach: 130, power: 0.7, flicker: 0.04 }, use: 'lamp' },

  /* ---------- For the rooms downstairs. secret: only in the shop once that room is open ---------- */
  { id: 'screen-cinema', name: 'Pantalla de cine', en: 'cinema screen with a red velvet curtain', about: 'Tres películas, todas con final feliz.', category: 'furniture', secret: 'nieve/cine', free: 1, price: 200, tags: ['light', 'big'], gives: 'cinema', w: 320, h: 186, on: ['wall'], light: { x: 160, y: 94, color: '#b4c8ff', reach: 320, power: 0.55, flicker: 0.3, self: { x: 26, y: 20, w: 268, h: 148 } }, fps: 8, use: 'lamp', flip: false, most: 1 },
  { id: 'sofa-cinema', name: 'Sofá de cine', en: 'velvet cinema sofa, seen from behind', about: 'Para dos, en primera fila.', category: 'furniture', secret: 'nieve/cine', free: 1, price: 110, tags: ['big'], does: 'cinema', stand: { x: 105, z: -66, facing: 'away' }, pair: true, w: 210, h: 86, on: ['floor'], most: 2 },
  { id: 'projector', name: 'Proyector', en: 'old film projector on a stand', about: 'Hace un ruidito que da sueño.', category: 'furniture', secret: 'nieve/cine', free: 1, price: 90, tags: ['light'], beam: { x: 3, y: 37 }, w: 58, h: 130, on: ['floor'], fps: 8, most: 1, flip: false },
  { id: 'popcorn-cart', name: 'Carrito de palomitas', en: 'popcorn cart', about: 'Siempre está recién hecho.', category: 'furniture', secret: 'nieve/cine', free: 1, price: 60, tags: ['light', 'food'], w: 84, h: 156, on: ['floor'], light: { x: 42, y: 60, color: '#ffd88a', reach: 120, power: 0.32, flicker: 0.05, only: 0.92 }, fps: 6, use: 'lamp', most: 2 },
  { id: 'poster-moon', name: 'Cartel: Viaje a la luna', en: 'film poster, a rocket', about: 'Estreno de esta noche.', category: 'decor', secret: 'nieve/cine', free: 1, price: 20, tags: ['art'], w: 58, h: 82, on: ['wall'] },
  { id: 'poster-boat', name: 'Cartel: Un barquito para dos', en: 'film poster, a little boat', about: 'La favorita de siempre.', category: 'decor', secret: 'nieve/cine', free: 1, price: 20, tags: ['art'], w: 58, h: 82, on: ['wall'] },
  { id: 'hot-tub', name: 'Tina de piedra', en: 'round stone hot tub', about: 'Burbujitas y piecitos calientes.', category: 'furniture', secret: 'nieve/spa', free: 1, price: 350, tags: ['light', 'big', 'bath'], does: 'spa', stand: { x: 125, z: 48, facing: 'away' }, pair: true, w: 250, h: 88, on: ['floor'], light: { x: 125, y: 20, color: '#8fdcf0', reach: 210, power: 0.42, flicker: 0.18, only: 0.62 }, fps: 8, use: 'lamp', flip: false, most: 1 },
  { id: 'screen-bamboo', name: 'Biombo de bambú', en: 'bamboo folding screen', about: 'Se entra con suéter, se sale con bata.', category: 'furniture', secret: 'nieve/spa', free: 1, price: 55, tags: ['wood'], w: 124, h: 172, on: ['floor'], most: 3 },
  { id: 'candles-spa', name: 'Velitas de calma', en: 'three candles on a stone', about: 'Huelen a lavanda.', category: 'cozy', secret: 'nieve/spa', free: 2, price: 25, tags: ['light', 'fairy'], w: 60, h: 58, on: ['floor', 'table', 'shelf'], light: { x: 30, y: 12, color: '#ffc27a', reach: 150, power: 0.5, flicker: 0.3 }, fps: 8, use: 'lamp' },
  { id: 'towel-stack', name: 'Torre de toallas', en: 'stack of folded towels', about: 'Suaves como nube.', category: 'cozy', secret: 'nieve/spa', free: 1, price: 15, tags: ['bath', 'soft'], w: 46, h: 40, on: ['floor', 'table', 'shelf', 'seat'] },
  { id: 'palm-spa', name: 'Palmita', en: 'small palm in a pot', about: 'Cree que está de vacaciones.', category: 'plants', secret: 'nieve/spa', free: 1, price: 45, tags: ['plant', 'big'], w: 92, h: 170, on: ['floor'] },
  { id: 'sauna-bench', name: 'Bancas de sauna', en: 'two wooden sauna benches', about: 'Arriba hace más calor.', category: 'furniture', secret: 'nieve/sauna', free: 1, price: 150, tags: ['wood', 'big'], does: 'sauna', stand: { x: 110, z: 48, facing: 'away' }, pair: true, w: 220, h: 106, on: ['floor'], most: 1, flip: false },
  { id: 'sauna-stove', name: 'Estufa de piedras', en: 'sauna stove with hot stones', about: 'Una cucharada de agua y ¡psssh!', category: 'furniture', secret: 'nieve/sauna', free: 1, price: 90, tags: ['light'], w: 68, h: 112, on: ['floor'], light: { x: 34, y: 40, color: '#ff8a4a', reach: 220, power: 0.75, flicker: 0.25, only: 0.6 }, fps: 6, use: 'steam', most: 2, flip: false },
  { id: 'bucket-ladle', name: 'Cubeta y cucharón', en: 'wooden bucket with a ladle', about: 'Agua fresquita para las piedras.', category: 'cozy', secret: 'nieve/sauna', free: 1, price: 20, tags: ['wood', 'bath'], w: 44, h: 36, on: ['floor', 'table'] },
  { id: 'sauna-door', name: 'Puerta a la nieve', en: 'back door into the snow', about: 'Para los valientes.', category: 'furniture', secret: 'nieve/sauna', free: 1, price: 70, tags: ['big'], w: 86, h: 200, on: ['floor'], fps: 4, use: 'snow', most: 1, flip: false },

  /* ---------- Decor ---------- */
  { id: 'rug-round', name: 'Tapete redondo', en: 'braided round rug', about: 'Trenzado a mano.', category: 'decor', free: 1, price: 35, tags: ['rug'], w: 190, h: 40, on: ['rug'], pet: { who: 'both', x: 95, y: 24, pose: 'lying' } },
  { id: 'rug-rosy', name: 'Tapete de rosas', en: 'round pink rug', about: 'Suavecito para andar descalza.', category: 'decor', free: 1, price: 38, tags: ['rug'], w: 190, h: 40, on: ['rug'], pet: { who: 'both', x: 95, y: 24, pose: 'lying' } },
  { id: 'rug-amber', name: 'Tapete de ámbar', en: 'round amber rug', about: 'Aquí se baila entre canción y canción.', category: 'decor', free: 1, price: 38, tags: ['rug'], w: 190, h: 40, on: ['rug'], pet: { who: 'both', x: 95, y: 24, pose: 'lying' } },
  { id: 'rug-forest', name: 'Tapete de bosque', en: 'round forest green rug', about: 'Verde tranquilo.', category: 'decor', free: 1, price: 38, tags: ['rug'], w: 190, h: 40, on: ['rug'], pet: { who: 'both', x: 95, y: 24, pose: 'lying' } },
  { id: 'rug-berry', name: 'Alfombra tejida', en: 'berry red woven rug', about: 'Rojita, con flecos.', category: 'decor', price: 60, tags: ['rug', 'big'], w: 260, h: 48, on: ['rug'], pet: { who: 'both', x: 130, y: 30, pose: 'lying' } },
  { id: 'rug-sheep', name: 'Alfombra de borreguito', en: 'fluffy sheepskin rug', about: 'Los pies dan las gracias.', category: 'decor', price: 45, tags: ['rug'], w: 150, h: 38, on: ['rug'], pet: { who: 'both', x: 75, y: 24, pose: 'sleeping' } },
  { id: 'curtains-cream', name: 'Cortinas crema', en: 'cream curtains', about: 'Ligeras, de lino.', category: 'decor', free: 1, price: 30, tags: ['fabric'], w: 220, h: 190, on: ['window'], hole: { x: 45, y: 22, w: 130, h: 130 }, flip: false, most: 1 },
  { id: 'curtains-berry', name: 'Cortinas de terciopelo', en: 'berry velvet curtains', about: 'Pesadas y calientitas.', category: 'decor', price: 55, tags: ['fabric'], w: 220, h: 190, on: ['window'], hole: { x: 45, y: 22, w: 130, h: 130 }, flip: false, most: 1 },
  { id: 'frame-hills', name: 'Cuadro de montañas', en: 'framed painting of hills at dusk', about: 'Un atardecer que no se acaba.', category: 'decor', free: 1, price: 20, tags: ['art'], w: 72, h: 54, on: ['wall'] },
  { id: 'frame-moon', name: 'Cuadro de luna', en: 'framed moon over the sea', about: 'La luna sobre el mar.', category: 'decor', price: 24, tags: ['art'], w: 52, h: 68, on: ['wall'] },
  { id: 'frame-two', name: 'Cuadro de los dos', en: 'framed picture of two people under a big tree', about: 'Dos personitas bajo un árbol.', category: 'decor', price: 34, tags: ['art', 'love'], w: 78, h: 60, on: ['wall'] },
  { id: 'frame-gallery', name: 'Marquitos', en: 'a small gallery of five frames', about: 'Cinco dibujitos para una pared vacía.', category: 'decor', price: 48, tags: ['art'], w: 136, h: 88, on: ['wall'] },
  { id: 'frame-heart', name: 'Portarretratos', en: 'standing photo frame with a heart', about: 'Con un corazón mientras llega la foto.', category: 'decor', price: 14, tags: ['art', 'love'], w: 32, h: 36, on: ['table', 'shelf'] },
  { id: 'photo-string', name: 'Fotitos colgadas', en: 'string of little prints', about: 'Una cuerda con dibujitos.', category: 'decor', price: 28, tags: ['art'], w: 190, h: 50, on: ['wall'] },
  { id: 'fairy-lights', name: 'Lucecitas', en: 'warm fairy lights', about: 'Todo se ve mejor así.', category: 'decor', free: 1, price: 26, tags: ['light'], w: 270, h: 44, on: ['wall', 'ceiling'], light: { x: 135, y: 26, color: '#ffca80', reach: 100, power: 0.5, flicker: 0.06, wide: 250 }, fps: 4, use: 'lamp' },
  { id: 'string-globes', name: 'Guirnalda de focos', en: 'string of globe bulbs', about: 'Como en una terraza de verano.', category: 'decor', price: 46, tags: ['light'], w: 310, h: 62, on: ['ceiling', 'wall'], light: { x: 155, y: 38, color: '#ffb866', reach: 140, power: 0.7, flicker: 0.02, wide: 290 }, use: 'lamp' },
  { id: 'star-paper', name: 'Estrella de papel', en: 'hanging paper star lamp', about: 'Una estrella dentro de casa.', category: 'decor', price: 40, tags: ['light', 'christmas'], w: 70, h: 104, on: ['ceiling'], light: { x: 35, y: 68, color: '#ffc070', reach: 170, power: 0.75, flicker: 0.02 }, use: 'lamp' },
  { id: 'heart-neon', name: 'Corazón de neón', en: 'neon heart', about: 'Brilla rosita toda la noche.', category: 'decor', price: 62, tags: ['light', 'love'], w: 72, h: 64, on: ['wall'], light: { x: 36, y: 32, color: '#ff6fa6', reach: 160, power: 0.7, flicker: 0.04 }, use: 'lamp', flip: false },
  { id: 'candles', name: 'Velitas', en: 'three candles on a plate', about: 'Tres llamitas quietas.', category: 'decor', price: 16, tags: ['light'], w: 44, h: 36, on: ['table', 'shelf', 'floor'], light: { x: 22, y: 10, color: '#ffb45e', reach: 105, power: 0.6, flicker: 0.3 }, fps: 8, use: 'lamp' },
  { id: 'lantern-iron', name: 'Farolito', en: 'iron lantern', about: 'El que guía a casa.', category: 'decor', price: 30, tags: ['light'], w: 36, h: 58, on: ['floor', 'table', 'shelf'], light: { x: 18, y: 36, color: '#ffae55', reach: 130, power: 0.7, flicker: 0.22 }, fps: 7, use: 'lamp' },
  { id: 'bunting', name: 'Banderines', en: 'cloth bunting', about: 'Hoy se celebra cualquier cosa.', category: 'decor', price: 18, tags: ['fabric'], w: 250, h: 42, on: ['wall', 'ceiling'] },
  { id: 'mirror-round', name: 'Espejo redondo', en: 'round mirror with a gold rim', about: 'Para verte bonita al pasar.', category: 'decor', price: 32, tags: ['mirror'], w: 66, h: 66, on: ['wall'] },
  { id: 'clock-cuckoo', name: 'Reloj cucú', en: 'cuckoo clock', about: 'Aquí nunca es tarde.', category: 'decor', price: 58, tags: ['wood'], w: 54, h: 92, on: ['wall'], fps: 8, flip: false },
  { id: 'gramophone', name: 'Gramófono', en: 'gramophone with a brass horn', about: 'Para bailar en calcetines.', category: 'decor', price: 210, tags: ['music'], w: 74, h: 92, on: ['table', 'floor'], fps: 6, use: 'music', most: 1 },
  { id: 'snow-globe', name: 'Bola de nieve', en: 'snow globe with a tiny cabin', about: 'Adentro hay otra cabañita.', category: 'decor', price: 36, tags: ['winter'], w: 36, h: 42, on: ['table', 'shelf'], fps: 8, use: 'shake' },
  { id: 'wreath', name: 'Corona de pino', en: 'pine wreath with a red bow', about: 'Huele a bosque.', category: 'decor', price: 28, tags: ['christmas', 'green'], w: 66, h: 70, on: ['wall'] },
  { id: 'garland-pine', name: 'Guirnalda de pino', en: 'pine garland with berries', about: 'Con bolitas rojas.', category: 'decor', price: 34, tags: ['christmas', 'green'], w: 230, h: 46, on: ['wall', 'ceiling'] },
  { id: 'christmas-tree', name: 'Árbol de Navidad', en: 'Christmas tree with lights and presents', about: 'Con luces, estrella y regalos.', category: 'decor', price: 180, tags: ['christmas', 'light', 'big'], w: 144, h: 205, on: ['floor'], light: { x: 72, y: 110, color: '#ffcc85', reach: 200, power: 0.65, flicker: 0.05 }, fps: 4, use: 'lamp', pet: { who: 'cat', x: 118, y: 203, pose: 'loaf' } },

  /* ---------- Plants ---------- */
  { id: 'plant-fern', name: 'Helecho', en: 'fern in a clay pot', about: 'Despeinado y feliz.', category: 'plants', free: 1, price: 16, tags: ['green'], w: 66, h: 74, on: ['floor', 'table', 'shelf'] },
  { id: 'plant-monstera', name: 'Monstera', en: 'monstera', about: 'Hojas grandes, con ventanitas.', category: 'plants', price: 38, tags: ['green'], w: 100, h: 130, on: ['floor'] },
  { id: 'plant-cactus', name: 'Cactus con flor', en: 'small cactus with a flower', about: 'Pincha poquito.', category: 'plants', price: 12, tags: ['green'], w: 34, h: 46, on: ['table', 'shelf', 'floor'] },
  { id: 'plant-hanging', name: 'Plantita colgante', en: 'hanging pothos', about: 'Crece hacia abajo, por llevar la contraria.', category: 'plants', price: 30, tags: ['green'], w: 66, h: 118, on: ['ceiling'] },
  { id: 'vase-tulips', name: 'Tulipanes', en: 'vase of tulips', about: 'Rositas, recién cortados.', category: 'plants', price: 18, tags: ['flowers'], w: 46, h: 58, on: ['table', 'shelf'] },
  { id: 'vase-sunflowers', name: 'Girasoles', en: 'sunflowers in a jug', about: 'El sol, en una jarra.', category: 'plants', price: 25, tags: ['flowers'], w: 60, h: 76, on: ['table', 'shelf', 'floor'] },
  { id: 'pot-lavender', name: 'Lavanda', en: 'lavender in a pot', about: 'Huele a siesta.', category: 'plants', price: 15, tags: ['flowers'], w: 44, h: 52, on: ['table', 'shelf', 'floor'] },
  { id: 'bonsai-cherry', name: 'Bonsái de cerezo', en: 'cherry blossom bonsai', about: 'Un pedacito de primavera.', category: 'plants', price: 52, tags: ['flowers'], w: 72, h: 64, on: ['table', 'shelf'] },
  { id: 'lemon-tree', name: 'Limonero', en: 'small lemon tree', about: 'Da limones y buena sombra.', category: 'plants', price: 56, tags: ['green'], w: 90, h: 165, on: ['floor'] },
  { id: 'ivy-roses', name: 'Enredadera con rosas', en: 'climbing roses', about: 'Trepa por la pared, sin permiso.', category: 'plants', price: 40, tags: ['flowers'], w: 170, h: 74, on: ['wall'] },

  /* ---------- Cozy ---------- */
  { id: 'cushion-heart', name: 'Cojín de corazón', en: 'heart cushion', about: 'Para abrazar cuando haga falta.', category: 'cozy', free: 1, price: 12, tags: ['fabric', 'love'], w: 44, h: 40, on: ['seat', 'floor'] },
  { id: 'cushions-soft', name: 'Cojines suaves', en: 'two soft cushions', about: 'Nunca hay demasiados.', category: 'cozy', price: 20, tags: ['fabric'], w: 76, h: 44, on: ['seat', 'floor'] },
  { id: 'blanket-knit', name: 'Mantita tejida', en: 'folded knitted blanket', about: 'Tejida con paciencia.', category: 'cozy', price: 26, tags: ['fabric'], w: 78, h: 34, on: ['seat', 'floor'], pet: { who: 'cat', x: 39, y: 6, pose: 'sleeping' } },
  { id: 'pouf-knit', name: 'Puf tejido', en: 'knitted pouf', about: 'Redondo como un pan.', category: 'cozy', price: 34, tags: ['seat'], w: 68, h: 44, on: ['floor'], sit: { x: 34, y: 6 }, pet: { who: 'cat', x: 34, y: 6, pose: 'loaf' } },
  { id: 'books', name: 'Libros', en: 'a small pile of books', about: 'El de arriba es el favorito.', category: 'cozy', free: 1, price: 10, tags: ['read'], w: 44, h: 30, on: ['table', 'shelf', 'floor'] },
  { id: 'tea-set', name: 'Juego de té', en: 'tea pot and two cups', about: 'Una tetera y dos tacitas.', category: 'cozy', price: 28, tags: ['kitchen'], w: 70, h: 38, on: ['table', 'shelf'], fps: 5, use: 'warm' },
  { id: 'cocoa', name: 'Chocolate caliente', en: 'two mugs of cocoa', about: 'Con malvaviscos, obvio.', category: 'cozy', price: 14, tags: ['kitchen', 'winter'], w: 50, h: 36, on: ['table', 'shelf'], fps: 5, use: 'warm' },
  { id: 'cookies', name: 'Galletitas', en: 'plate of heart cookies', about: 'No van a durar mucho.', category: 'cozy', price: 10, tags: ['kitchen'], w: 46, h: 22, on: ['table', 'shelf'] },
  { id: 'teddy', name: 'Osito', en: 'teddy bear', about: 'Buen oyente.', category: 'cozy', price: 30, tags: ['toy'], w: 52, h: 58, on: ['seat', 'floor', 'shelf'], use: 'toy' },
  { id: 'guitar', name: 'Guitarra', en: 'acoustic guitar on its stand', about: 'Para cantarle bajito.', category: 'cozy', free: 1, price: 75, tags: ['music'], w: 52, h: 112, on: ['floor'], gives: 'guitar', use: 'music', most: 2 },
  { id: 'fort-blankets', name: 'Fuerte de mantas', en: 'blanket fort with little lights', about: 'Prohibido el paso a los adultos serios.', category: 'cozy', price: 80, tags: ['fabric', 'light', 'big'], does: 'fort', around: 40, w: 216, h: 150, on: ['floor'], light: { x: 108, y: 100, color: '#ffbf70', reach: 170, power: 0.75, flicker: 0.05 }, fps: 3, use: 'lamp', most: 1 },
  { id: 'game-board', name: 'Juego de mesa', en: 'board game on the floor', about: 'Gana ella. Siempre. Qué raro.', category: 'cozy', price: 30, tags: ['toy'], does: 'game', around: 34, w: 88, h: 22, on: ['floor'] },
  { id: 'basket-wood', name: 'Canasta de leña', en: 'basket of firewood', about: 'Que no falte el fueguito.', category: 'cozy', price: 20, tags: ['wood', 'winter'], w: 70, h: 52, on: ['floor'] },
  { id: 'cake', name: 'Pastel', en: 'birthday cake with candles', about: 'Pide un deseo.', category: 'cozy', gift: true, tags: ['kitchen', 'light'], w: 52, h: 54, on: ['table'], light: { x: 26, y: 8, color: '#ffb45e', reach: 80, power: 0.5, flicker: 0.3 }, fps: 8, use: 'lamp' },

  /* ---------- For the pets ---------- */
  { id: 'cat-bed', name: 'Camita de gato', en: 'cat bed', about: 'Redonda, del tamaño exacto de una siesta.', category: 'pets', free: 1, price: 22, tags: ['cat'], w: 70, h: 36, on: ['floor'], pet: { who: 'cat', x: 35, y: 25, pose: 'sleeping' } },
  { id: 'dog-bed', name: 'Camita de perro', en: 'dog bed', about: 'Para soñar que corre.', category: 'pets', free: 1, price: 28, tags: ['dog'], w: 116, h: 38, on: ['floor'], pet: { who: 'dog', x: 58, y: 27, pose: 'sleeping' } },
  { id: 'pet-bowls', name: 'Platitos', en: 'two bowls', about: 'Uno de agua, otro de croquetas.', category: 'pets', price: 12, tags: ['cat', 'dog'], w: 66, h: 18, on: ['floor'] },
  { id: 'cat-tree', name: 'Árbol para gato', en: 'cat tree', about: 'La torre desde donde todo se vigila.', category: 'pets', price: 105, tags: ['cat', 'big'], w: 96, h: 168, on: ['floor'], pet: { who: 'cat', x: 62, y: 22, pose: 'loaf' } },
  { id: 'cat-box', name: 'Caja de cartón', en: 'cardboard box', about: 'El mejor juguete que existe.', category: 'pets', price: 8, tags: ['cat'], w: 66, h: 46, on: ['floor'], pet: { who: 'cat', x: 33, y: 28, pose: 'loaf' } },
  { id: 'yarn', name: 'Bolita de estambre', en: 'ball of yarn', about: 'Rueda sola, si hay un gato cerca.', category: 'pets', price: 8, tags: ['cat', 'toy'], w: 34, h: 26, on: ['floor'], use: 'toy' },
  { id: 'dog-toys', name: 'Pelota y huesito', en: 'ball and bone', about: 'Tírala otra vez. Y otra.', category: 'pets', price: 12, tags: ['dog', 'toy'], w: 66, h: 28, on: ['floor'], use: 'toy' },
  { id: 'dog-house', name: 'Casita de perro', en: 'dog house', about: 'Su propia cabañita.', category: 'pets', price: 85, tags: ['dog', 'big'], w: 122, h: 118, on: ['floor'], pet: { who: 'dog', x: 61, y: 114, pose: 'lying' } },
  { id: 'cat-flap', name: 'Puertita para mascotas', en: 'flap for the animals', about: 'En todas las puertas. Ya nadie se queda afuera.', category: 'pets', price: 40, tags: ['cat', 'dog'], w: 62, h: 64, fits: 'doors', flip: false, most: 1 },
  { id: 'fish-tank', name: 'Pecera', en: 'fish tank', about: 'La televisión favorita del gato.', category: 'pets', price: 68, tags: ['light'], w: 76, h: 56, on: ['table', 'floor'], light: { x: 38, y: 28, color: '#7fd4e0', reach: 110, power: 0.45, flicker: 0.05 }, fps: 6, use: 'lamp' },

  /* ---------- Papers and floors. The patterns: js/engine/covers.js ---------- */
  { id: 'paper-stripes', name: 'Rayas de dulcería', en: 'candy stripes', about: 'Como la bolsita de una dulcería.', category: 'covers', cover: 'wall', price: 20, tags: ['paper'], most: 1, w: 96, h: 74 },
  { id: 'paper-hearts', name: 'Corazoncitos', en: 'little hearts', about: 'Por si a la pared le faltaba cariño.', category: 'covers', cover: 'wall', price: 28, tags: ['paper'], most: 1, w: 96, h: 74 },
  { id: 'paper-panel', name: 'Madera y verde', en: 'wooden panels with quiet green above', about: 'Seria abajo, tranquila arriba.', category: 'covers', cover: 'wall', price: 36, tags: ['paper'], most: 1, w: 96, h: 74 },
  { id: 'paper-floral', name: 'Flores del jardín', en: 'garden flowers', about: 'Un jardín que no hay que regar.', category: 'covers', cover: 'wall', price: 32, tags: ['paper'], most: 1, w: 96, h: 74 },
  { id: 'paper-night', name: 'Noche estrellada', en: 'night sky with gold stars', about: 'Para dormirse contando estrellas.', category: 'covers', cover: 'wall', price: 38, tags: ['paper'], most: 1, w: 96, h: 74 },
  { id: 'paper-sun', name: 'Amarillo solecito', en: 'sunny yellow with dots', about: 'Aquí siempre es de mañana.', category: 'covers', cover: 'wall', price: 22, tags: ['paper'], most: 1, w: 96, h: 74 },
  { id: 'paper-mint', name: 'Cuadritos menta', en: 'mint gingham', about: 'Fresquita, como mantel de picnic.', category: 'covers', cover: 'wall', price: 24, tags: ['paper'], most: 1, w: 96, h: 74 },
  { id: 'paper-scallop', name: 'Abanicos', en: 'teal and gold fans', about: 'Elegante, para brindar con chocolate.', category: 'covers', cover: 'wall', price: 40, tags: ['paper'], most: 1, w: 96, h: 74 },
  { id: 'paper-tiles', name: 'Azulejos', en: 'blue painted tiles', about: 'Pintados a mano, uno por uno.', category: 'covers', cover: 'wall', price: 34, tags: ['paper'], most: 1, w: 96, h: 74 },
  { id: 'paper-leaves', name: 'Enredaderas', en: 'climbing leaves', about: 'Hojas que suben despacito.', category: 'covers', cover: 'wall', price: 26, tags: ['paper'], most: 1, w: 96, h: 74 },
  { id: 'paper-brick', name: 'Ladrillo claro', en: 'pale brick', about: 'Como una cafetería escondida.', category: 'covers', cover: 'wall', price: 30, tags: ['paper'], most: 1, w: 96, h: 74 },
  { id: 'paper-clouds', name: 'Nubecitas', en: 'clouds', about: 'El cielo, pero adentro.', category: 'covers', cover: 'wall', price: 28, tags: ['paper'], most: 1, w: 96, h: 74 },
  { id: 'floor-honey', name: 'Duela de miel', en: 'honey coloured boards', about: 'Dorada y calientita.', category: 'covers', cover: 'floor', price: 24, tags: ['floor'], most: 1, w: 96, h: 74 },
  { id: 'floor-white', name: 'Duela clara', en: 'pale boards', about: 'Hace la casa más grande.', category: 'covers', cover: 'floor', price: 26, tags: ['floor'], most: 1, w: 96, h: 74 },
  { id: 'floor-walnut', name: 'Duela de nogal', en: 'dark walnut boards', about: 'Oscura, como el chocolate.', category: 'covers', cover: 'floor', price: 30, tags: ['floor'], most: 1, w: 96, h: 74 },
  { id: 'floor-herring', name: 'Espiga', en: 'herringbone parquet', about: 'Tablitas en zigzag, muy de salón.', category: 'covers', cover: 'floor', price: 42, tags: ['floor'], most: 1, w: 96, h: 74 },
  { id: 'floor-checker', name: 'Tablero', en: 'checkered tiles', about: 'Se puede jugar a no pisar las rayas.', category: 'covers', cover: 'floor', price: 36, tags: ['floor'], most: 1, w: 96, h: 74 },
  { id: 'floor-tile', name: 'Mosaico azulito', en: 'light blue tiles', about: 'Fresco para los pies descalzos.', category: 'covers', cover: 'floor', price: 32, tags: ['floor'], most: 1, w: 96, h: 74 },
  { id: 'floor-clay', name: 'Barro cocido', en: 'clay tiles', about: 'De casa de abuelita.', category: 'covers', cover: 'floor', price: 28, tags: ['floor'], most: 1, w: 96, h: 74 },
  { id: 'floor-rush', name: 'Petate', en: 'woven rush', about: 'Tejido, suave y sin ruido.', category: 'covers', cover: 'floor', price: 20, tags: ['floor'], most: 1, w: 96, h: 74 },
  { id: 'floor-hex', name: 'Panalito', en: 'small hexagons', about: 'Como un panal, sin abejas.', category: 'covers', cover: 'floor', price: 44, tags: ['floor'], most: 1, w: 96, h: 74 },
  { id: 'floor-carpet', name: 'Alfombra de pared a pared', en: 'wall to wall carpet', about: 'Para andar siempre en calcetines.', category: 'covers', cover: 'floor', price: 50, tags: ['floor'], most: 1, w: 96, h: 74 },
  { id: 'trim-white', name: 'Zócalo blanco', en: 'white skirting', about: 'El detallito que lo termina todo.', category: 'covers', cover: 'trim', price: 15, tags: ['trim'], most: 1, w: 96, h: 74 },
  { id: 'trim-gold', name: 'Zócalo dorado', en: 'gold skirting', about: 'Un hilito de oro alrededor.', category: 'covers', cover: 'trim', price: 15, tags: ['trim'], most: 1, w: 96, h: 74 },
  { id: 'trim-wood', name: 'Zócalo de madera', en: 'wooden skirting', about: 'Madera oscura en la orilla.', category: 'covers', cover: 'trim', price: 15, tags: ['trim'], most: 1, w: 96, h: 74 },

  /* ---------- Effects: what follows the cursor ---------- */
  { id: 'trail-hearts', name: 'Estela de corazones', en: 'hearts behind the cursor', about: 'Corazoncitos por donde pases.', category: 'effects', kind: 'trail', price: 30, tags: ['trail', 'love'], most: 1, trail: { glyphs: '♥♥♡·', colors: ['#ff5c8a', '#ff8fb3', '#ffc2d4', '#ff7a7a'], life: [0.7, 1.4], rate: 0.5, gravity: -2.5, drift: 5, spread: 1.6, glow: 0.8 } },
  { id: 'trail-petals', name: 'Estela de pétalos', en: 'petals behind the cursor', about: 'Pétalos que se dejan caer.', category: 'effects', kind: 'trail', price: 30, tags: ['trail', 'flowers'], most: 1, trail: { glyphs: '✿❀◗◖•·', colors: ['#ffc4d6', '#ff9dbb', '#fff0f2', '#f77f9d'], life: [1, 2], rate: 0.42, gravity: 4.5, drift: 12, spread: 2, glow: 0.3 } },
  { id: 'trail-stars', name: 'Estela de estrellas', en: 'stars behind the cursor', about: 'Polvo de estrellas en la mano.', category: 'effects', kind: 'trail', price: 35, tags: ['trail'], most: 1, trail: { glyphs: '✦★✧⋆·', colors: ['#fff3c4', '#ffd97a', '#ffffff', '#bfd4ff'], life: [0.6, 1.5], rate: 0.5, gravity: 1.5, drift: 3, spread: 1.8, glow: 1.3 } },
  { id: 'trail-snow', name: 'Estela de nieve', en: 'snow behind the cursor', about: 'Nieva solo donde tú tocas.', category: 'effects', kind: 'trail', price: 30, tags: ['trail', 'winter'], most: 1, trail: { glyphs: '❄❅✻*·', colors: ['#ffffff', '#dcebff', '#b9d6ff'], life: [1, 2.2], rate: 0.4, gravity: 3, drift: 9, spread: 2.2, glow: 0.5 } },
  { id: 'trail-fireflies', name: 'Estela de luciérnagas', en: 'fireflies behind the cursor', about: 'Lucecitas que te siguen.', category: 'effects', kind: 'trail', price: 40, tags: ['trail', 'light'], most: 1, trail: { glyphs: '●•∙·', colors: ['#e8ff8a', '#ffe27a', '#c4f58a'], life: [1.2, 2.6], rate: 0.2, gravity: -1.4, drift: 3, spread: 4, glow: 1.8 } },
  { id: 'trail-music', name: 'Estela de notas', en: 'music notes behind the cursor', about: 'Una melodía detrás de ti.', category: 'effects', kind: 'trail', price: 35, tags: ['trail', 'music'], most: 1, trail: { glyphs: '♪♫♪·', colors: ['#ffd0e4', '#ffe3a6', '#c9d8ff', '#ffffff'], life: [0.9, 1.7], rate: 0.3, gravity: -3, drift: 6, spread: 2, glow: 0.7 } },

  /* ---------- Effects: the cabin ---------- */
  { id: 'frost-fern', name: 'Escarcha de helechos', en: 'fern frost on the window', about: 'El frío dibuja hojas en el vidrio.', category: 'effects', kind: 'frost', price: 32, tags: ['winter', 'cabin'], most: 1, w: 130, h: 130 },
  { id: 'frost-stars', name: 'Escarcha de estrellas', en: 'starry frost on the window', about: 'Estrellitas de hielo en la ventana.', category: 'effects', kind: 'frost', price: 32, tags: ['winter', 'cabin'], most: 1, w: 130, h: 130 },
  { id: 'frost-hearts', name: 'Escarcha de corazones', en: 'hearts drawn on a misty window', about: 'Alguien dibujó en el vidrio empañado.', category: 'effects', kind: 'frost', price: 36, tags: ['winter', 'cabin', 'love'], most: 1, w: 130, h: 130 },
  { id: 'glow-fireflies', name: 'Luciérnagas en casa', en: 'fireflies in the cabin', about: 'Entraron y se quedaron.', category: 'effects', kind: 'glow', price: 45, tags: ['light', 'cabin'], most: 1, glow: { colors: ['#e8ff8a', '#ffe27a', '#c4f58a'], glyphs: '●•∙', amount: 14, speed: 14, rise: 0.05, blink: 0.9 } },
  { id: 'glow-gold', name: 'Polvito dorado', en: 'golden dust in the cabin', about: 'Como cuando entra el sol de la tarde.', category: 'effects', kind: 'glow', price: 45, tags: ['light', 'cabin'], most: 1, glow: { colors: ['#ffe2a0', '#ffc970', '#fff4d6'], glyphs: '✦·∙·', amount: 34, speed: 6, rise: -0.25, blink: 0.45 } },
  { id: 'fire-rose', name: 'Fuego rosa', en: 'rose coloured fire', about: 'La chimenea se pone romántica.', category: 'effects', kind: 'fire', price: 60, tags: ['fire', 'cabin', 'love'], most: 1, fire: { colors: ['#7a1440', '#e83e7c', '#ff93b4', '#fff0f0'], light: '#ff86a8' } },
  { id: 'fire-aurora', name: 'Fuego de aurora', en: 'aurora coloured fire', about: 'Llamas verdes y violetas.', category: 'effects', kind: 'fire', price: 60, tags: ['fire', 'cabin'], most: 1, fire: { colors: ['#3a1f7a', '#3fa58c', '#8af0b4', '#f0fff4'], light: '#9ce8c4' } }
];

/* The effects she has switched on */
const Effect = {
  KINDS: ['trail', 'frost', 'glow', 'fire'],
  now: kind => { const id = GameState.setting(kind, null), it = id && Catalog.get(id); return it && it.kind === kind && GameState.owns(id) ? it : null; },
  // Switches it on, or off again if it was on already
  toggle(id) { const it = Catalog.get(id); if (!it || !it.kind || !GameState.owns(id)) return null; const on = GameState.setting(it.kind, null) === id; GameState.set(it.kind, on ? null : id); return !on; }
};
