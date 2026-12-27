/* ========================================
   ITEM TAGS: where a thing belongs, and with what it goes.

     SHOP_ROOMS   the rooms the shop can look for. need: only shown once that
                  door is open, so nothing gives a surprise away
     STYLES       the style families
     SETS         pieces that were made for each other
   A thing says it itself: rooms: ['cocina'], style: 'cabana', set: 'cocina-cabana'.
   What was here before the shop grew gets its tags in this file.
   ======================================== */

const SHOP_ROOMS = {
  sala: { name: 'Para la sala' }, cocina: { name: 'Para la cocina' }, habitacion: { name: 'Para la habitación' }, closet: { name: 'Para el closet' }, bano: { name: 'Para el baño' },
  estudio: { name: 'Para el estudio' }, musica: { name: 'Para la música' }, taller: { name: 'Para el taller' }, jardin: { name: 'Para el jardín' }, terraza: { name: 'Para la terraza' }, piscina: { name: 'Para la piscina' }, invernadero: { name: 'Para el invernadero' },
  pasillo: { name: 'Para el pasillo' }, altillo: { name: 'Para el altillo' }, sotano: { name: 'Para el sótano' },
  cine: { name: 'Para el cine', need: ['nieve/cine', 'sol/verano'] }, spa: { name: 'Para el spa', need: ['nieve/spa'] }, sauna: { name: 'Para el sauna', need: ['nieve/sauna'] }, arbol: { name: 'Para la casita del árbol', need: ['sol/arbol'] }
};

const STYLES = {
  cabana: 'Cabaña', nordico: 'Nórdico', rustico: 'Rústico', navidad: 'Navidad suave',
  sol: 'Sol', mediterraneo: 'Mediterráneo', jardin: 'Jardín', playa: 'Playa',
  clasico: 'Clásico', moderno: 'Moderno suave', vintage: 'Vintage', cuento: 'Cuento'
};

// id: name. Every new file of items adds its own with Object.assign(SETS, { ... })
const SETS = {
  'cocina-menta': 'La cocina menta',
  'bano-cabana': 'El baño de la cabaña',
  'escritorio': 'El rincón de escribir',
  'cine-rojo': 'El cine de terciopelo',
  'spa-piedra': 'El spa de piedra',
  'sauna-madera': 'El sauna',
  'sala-lino': 'La sala de lino',
  'cocina-azul': 'La cocina azul',
  'bano-miel': 'El baño color miel',
  'piscina-rayas': 'La piscina de rayas',
  'flotadores': 'Los flotadores',
  'siembra': 'El rincón de siembra',
  'taller-color': 'El taller de colores',
  'cine-verano': 'El cine de verano',
  'club-arbol': 'El club del árbol',
  'navidad-suave': 'Navidad suave'
};

// Everything from before the shop grew: 'rooms|style|set'
const TAGS = {
  'sofa-rose': 'sala|clasico', 'sofa-velvet': 'sala,musica|vintage', 'armchair-moss': 'sala,estudio|clasico', 'bed-quilt': 'habitacion|cabana', 'rocking-chair': 'sala,habitacion|cabana', 'table-round': 'sala,habitacion|cabana',
  'table-low': 'sala|cabana', 'stool-wood': 'cocina,sala,taller|cabana', 'dresser-blue': 'habitacion,closet|vintage', 'vanity-cream': 'habitacion,closet|clasico', 'trunk-old': 'habitacion,altillo,sotano|vintage',
  'bookcase': 'sala,estudio|cabana', 'nightstand': 'habitacion|cabana',
  'stove-cream': 'cocina|cabana|cocina-menta', 'fridge-mint': 'cocina|cabana|cocina-menta', 'counter-sink': 'cocina|cabana|cocina-menta', 'table-dining': 'cocina,sala|cabana|cocina-menta',
  'chair-wood': 'cocina,sala|cabana|cocina-menta', 'shower-cabin': 'bano|cabana|bano-cabana', 'tub-screen': 'bano|cabana|bano-cabana', 'sink-double': 'bano|cabana|bano-cabana', 'mirror-wide': 'bano|clasico|bano-cabana',
  'towel-rail': 'bano,spa|clasico|bano-cabana',
  'shelf-wood': 'sala,cocina,estudio,habitacion|cabana', 'lamp-bedside': 'habitacion,sala|clasico', 'lamp-lava': 'sala,estudio,musica|vintage', 'rail-hers': 'closet|clasico', 'rail-his': 'closet|clasico',
  'shoe-shelf': 'closet,pasillo|clasico', 'hat-shelf': 'closet,pasillo|clasico', 'mirror-tall': 'closet,habitacion|clasico', 'vanity': 'closet,habitacion|clasico', 'fitting-booth': 'closet|clasico',
  'jewel-box': 'closet,habitacion|clasico', 'watch-case': 'closet,habitacion|clasico',
  'piano-upright': 'musica,sala|clasico', 'music-stand': 'musica|clasico', 'lamp-amber': 'sala,musica,estudio|vintage', 'record-shelf': 'musica,sala|vintage', 'desk-oak': 'estudio|cabana|escritorio',
  'lamp-desk': 'estudio|clasico|escritorio', 'easel': 'estudio,taller|cabana', 'globe': 'estudio|vintage|escritorio', 'tv-retro': 'sala|vintage', 'lamp-paper': 'sala,habitacion|nordico', 'lamp-mushroom': 'habitacion,sala|cuento',
  'screen-cinema': 'cine|clasico|cine-rojo', 'sofa-cinema': 'cine|clasico|cine-rojo', 'projector': 'cine|vintage|cine-rojo', 'popcorn-cart': 'cine|vintage|cine-rojo', 'poster-moon': 'cine,sala|vintage',
  'poster-boat': 'cine,sala|vintage', 'hot-tub': 'spa|nordico|spa-piedra', 'screen-bamboo': 'spa,bano|nordico|spa-piedra', 'candles-spa': 'spa,bano|nordico|spa-piedra', 'towel-stack': 'spa,bano|nordico|spa-piedra',
  'palm-spa': 'spa,bano|nordico|spa-piedra', 'sauna-bench': 'sauna|nordico|sauna-madera', 'sauna-stove': 'sauna|nordico|sauna-madera', 'bucket-ladle': 'sauna|nordico|sauna-madera', 'sauna-door': 'sauna|nordico|sauna-madera',
  'sofa-linen': 'sala|sol|sala-lino', 'rug-jute': 'sala,terraza|sol|sala-lino', 'palm-basket': 'sala,terraza|sol|sala-lino', 'table-cane': 'sala,terraza|sol|sala-lino', 'lamp-rattan': 'sala,habitacion|sol|sala-lino',
  'curtains-linen': 'sala,habitacion|sol|sala-lino', 'vase-lemon': 'cocina,sala|sol', 'frame-sea': 'sala,bano|playa', 'basket-fruit': 'cocina|sol|cocina-azul', 'stove-sun': 'cocina|sol|cocina-azul',
  'counter-sun': 'cocina|sol|cocina-azul', 'fridge-sun': 'cocina|sol|cocina-azul', 'table-sun': 'cocina,terraza|sol|cocina-azul', 'chair-sun': 'cocina,terraza|sol|cocina-azul',
  'bed-sun': 'habitacion|mediterraneo', 'nightstand-sun': 'habitacion|mediterraneo', 'shower-sun': 'bano|sol|bano-miel', 'tub-sun': 'bano|sol|bano-miel', 'sink-sun': 'bano|sol|bano-miel',
  'pot-geranium': 'terraza,jardin,cocina|mediterraneo', 'olive-pot': 'terraza,jardin,sala|mediterraneo', 'bench-terrace': 'terraza,jardin|mediterraneo', 'telescope': 'terraza,arbol,altillo|vintage', 'tree-shade': 'jardin|jardin',
  'hammock': 'jardin,terraza|jardin', 'grill': 'jardin,terraza|sol', 'flowerbed': 'jardin|jardin', 'ball-beach': 'piscina,jardin|playa', 'garden-swing': 'jardin,terraza|jardin', 'fence-low': 'jardin|jardin',
  'parasol': 'piscina,terraza,jardin|playa|piscina-rayas', 'string-bulbs': 'terraza,jardin,piscina|sol', 'lounger': 'piscina,terraza|playa|piscina-rayas', 'cabana': 'piscina|playa|piscina-rayas',
  'float-bed': 'piscina|playa|flotadores', 'float-flamingo': 'piscina|playa|flotadores', 'float-donut': 'piscina|playa|flotadores', 'towel-pool': 'piscina,bano|playa|piscina-rayas',
  'bench-potting': 'invernadero,jardin|jardin|siembra', 'shelf-plants': 'invernadero,terraza|jardin|siembra', 'watering-can': 'invernadero,jardin,terraza|jardin|siembra', 'chair-rattan': 'invernadero,terraza,sala|jardin',
  'lemon-pot': 'invernadero,terraza,jardin|mediterraneo', 'basket-fern': 'invernadero,terraza,sala|jardin',
  'table-art': 'taller,estudio|sol|taller-color', 'paint-rack': 'taller|sol|taller-color', 'canvases': 'taller,estudio|sol|taller-color', 'rug-paint': 'taller|sol|taller-color', 'screen-sheet': 'cine|jardin|cine-verano',
  'sofa-summer': 'cine|jardin|cine-verano', 'projector-sun': 'cine|vintage|cine-verano', 'lantern-garden': 'jardin,terraza,piscina|jardin', 'bench-nook': 'arbol,altillo|cuento|club-arbol',
  'rope-ladder': 'arbol|cuento|club-arbol', 'lantern-tree': 'arbol,terraza|cuento|club-arbol', 'rug-quilt': 'arbol,jardin|cuento|club-arbol', 'birdhouse': 'arbol,jardin|cuento|club-arbol',
  'sign-heart': 'arbol,pasillo|cuento|club-arbol',
  'rug-round': 'sala,habitacion|cabana', 'rug-rosy': 'sala,habitacion|clasico', 'rug-amber': 'sala,musica|vintage', 'rug-forest': 'sala,estudio|cabana', 'rug-berry': 'sala,habitacion|clasico',
  'rug-sheep': 'habitacion,sala|nordico', 'curtains-cream': 'sala,habitacion|clasico', 'curtains-berry': 'sala,musica|clasico', 'frame-hills': 'sala,pasillo|cabana', 'frame-moon': 'habitacion,sala|cuento',
  'frame-two': 'sala,habitacion|clasico', 'frame-gallery': 'pasillo,sala|clasico', 'frame-heart': 'habitacion,sala|clasico', 'photo-string': 'habitacion,sala,estudio|cuento', 'fairy-lights': 'sala,habitacion|cuento',
  'string-globes': 'sala,terraza|cuento', 'star-paper': 'habitacion,sala|navidad', 'heart-neon': 'habitacion,sala|moderno', 'candles': 'sala,bano,habitacion|clasico', 'lantern-iron': 'sala,pasillo,terraza|rustico',
  'bunting': 'sala,jardin,habitacion|cuento', 'mirror-round': 'pasillo,sala,habitacion|clasico', 'clock-cuckoo': 'sala,cocina|cabana', 'gramophone': 'sala,musica|vintage', 'snow-globe': 'sala,habitacion,estudio|navidad',
  'wreath': 'sala,pasillo|navidad|navidad-suave', 'garland-pine': 'sala,pasillo|navidad|navidad-suave', 'christmas-tree': 'sala|navidad|navidad-suave',
  'plant-fern': 'sala,bano|clasico', 'plant-monstera': 'sala,estudio|moderno', 'plant-cactus': 'sala,estudio,cocina|sol', 'plant-hanging': 'sala,cocina,bano|jardin', 'vase-tulips': 'sala,cocina,habitacion|clasico',
  'vase-sunflowers': 'cocina,sala|sol', 'pot-lavender': 'cocina,habitacion,terraza|jardin', 'bonsai-cherry': 'sala,estudio|cuento', 'lemon-tree': 'sala,terraza|mediterraneo', 'ivy-roses': 'terraza,sala,jardin|jardin',
  'cushion-heart': 'sala,habitacion|cuento', 'cushions-soft': 'sala,habitacion|clasico', 'blanket-knit': 'sala,habitacion|cabana', 'pouf-knit': 'sala,habitacion|nordico', 'books': 'sala,estudio,habitacion|vintage',
  'tea-set': 'cocina,sala|clasico', 'cocoa': 'cocina,sala|cabana', 'cookies': 'cocina,sala|cabana', 'teddy': 'habitacion|cuento', 'guitar': 'musica,sala|clasico', 'fort-blankets': 'sala,habitacion,sotano|cuento',
  'game-board': 'sala|vintage', 'basket-wood': 'sala|rustico', 'cake': 'cocina|cuento',
  'cat-bed': 'sala,habitacion|cabana', 'dog-bed': 'sala,habitacion|cabana', 'pet-bowls': 'cocina,sala|clasico', 'cat-tree': 'sala,estudio|nordico', 'cat-box': 'sala,sotano|cuento', 'yarn': 'sala,estudio|cabana',
  'dog-toys': 'sala,jardin|clasico', 'dog-house': 'jardin,sala|cabana', 'cat-flap': 'pasillo,sala|clasico', 'fish-tank': 'sala,estudio|clasico',
  'paper-stripes': 'habitacion,closet,cocina', 'paper-hearts': 'habitacion,closet', 'paper-panel': 'sala,pasillo,estudio', 'paper-floral': 'habitacion,sala', 'paper-night': 'habitacion,estudio,cine', 'paper-sun': 'cocina,taller',
  'paper-mint': 'cocina,bano', 'paper-scallop': 'bano,closet', 'paper-tiles': 'bano,cocina', 'paper-leaves': 'sala,invernadero,terraza', 'paper-brick': 'sala,cocina,taller', 'paper-clouds': 'habitacion,altillo',
  'floor-honey': 'sala,habitacion', 'floor-white': 'sala,habitacion', 'floor-walnut': 'estudio,musica,cine', 'floor-herring': 'sala,pasillo', 'floor-checker': 'cocina,pasillo', 'floor-tile': 'bano,cocina',
  'floor-clay': 'terraza,cocina,sala', 'floor-rush': 'sala,habitacion', 'floor-hex': 'bano,cocina', 'floor-carpet': 'habitacion,cine,closet', 'trim-white': 'sala,habitacion', 'trim-gold': 'sala,closet',
  'trim-wood': 'sala,estudio'
};
for (const it of ITEMS) { const t = TAGS[it.id]; if (!t) continue; const [rooms, style, set] = t.split('|'); it.rooms = rooms.split(','); if (style) it.style = style; if (set) it.set = set; it.since = 1; }
