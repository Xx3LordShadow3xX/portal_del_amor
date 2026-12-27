/* ========================================
   ITEMS for the walls and floors, the study, the workshop, the music room,
   the hallway, the attic and the cellar, the animals, the walls, and small gifts.
   Fields: js/data/items.js. Drawings: js/engine/covers-taller.js and
   js/engine/item-art-taller.js, under the same id
   ======================================== */

/* ---------- Papers, floors and skirtings: [id, name, en, about, price, rooms, style] ---------- */
{
  const roll = (cover, tag, list) => ITEMS.push(...list.map(([id, name, en, about, price, rooms, style]) => ({ id, name, en, about, category: 'covers', cover, price, tags: [tag], rooms: rooms.split(' '), style, most: 1, w: 96, h: 74 })));

  roll('wall', 'paper', [
    ['paper-plaster-cream', 'Yeso crema', 'cream plaster', 'Lisita, cálida y sin prisa.', 12, 'sala cocina habitacion pasillo', 'clasico'],
    ['paper-plaster-sage', 'Yeso salvia', 'sage plaster', 'Del verde que baja la voz.', 16, 'habitacion sala estudio bano', 'moderno'],
    ['paper-plaster-smoke', 'Azul de humo', 'smoke blue plaster', 'Como una mañana con neblina.', 16, 'habitacion estudio musica', 'nordico'],
    ['paper-plaster-clay', 'Terracota suave', 'soft terracotta plaster', 'Guarda el calor de la tarde.', 18, 'sala cocina terraza taller', 'sol'],
    ['paper-plaster-rose', 'Rosa empolvado', 'powder rose plaster', 'Un rubor chiquito en la pared.', 18, 'habitacion closet bano', 'vintage'],
    ['paper-seaside', 'Cal con franja azul', 'whitewash with a blue band', 'Como las casitas que miran al mar.', 34, 'cocina sala terraza bano piscina', 'mediterraneo'],
    ['paper-peach-half', 'Media pared durazno', 'half a wall in peach', 'Dos colores que se llevan bien.', 26, 'habitacion cocina pasillo', 'moderno'],
    ['paper-shiplap', 'Tablas blancas', 'white boards', 'Huele a madera recién pintada.', 30, 'sala cocina bano habitacion', 'nordico'],
    ['paper-pine-upright', 'Pino de pie', 'upright pine boards', 'Con sus nudos y todo.', 28, 'sala altillo sotano sauna habitacion', 'cabana'],
    ['paper-library', 'Pared de biblioteca', 'library panelling', 'Pide un libro gordo y un té.', 48, 'estudio sala pasillo', 'clasico'],
    ['paper-slats', 'Listones de roble', 'oak slats', 'Rayitas de madera y de sombra.', 40, 'sala estudio musica cine', 'moderno'],
    ['paper-wainscot-blue', 'Zócalo azul con florecitas', 'blue beadboard with small flowers', 'Abajo tablitas, arriba primavera.', 42, 'cocina habitacion pasillo', 'vintage'],
    ['paper-wainscot-white', 'Zócalo blanco con rayas', 'white beadboard with soft stripes', 'Fresca como una sábana limpia.', 40, 'bano habitacion pasillo closet', 'clasico'],
    ['paper-metro-white', 'Azulejo blanco', 'white brick tiles', 'Se limpia con una pasadita.', 32, 'cocina bano', 'moderno'],
    ['paper-metro-green', 'Azulejo botella', 'bottle green brick tiles', 'Brilla tantito cuando pasa la luz.', 36, 'cocina bano', 'vintage'],
    ['paper-tile-blush', 'Azulejo rubor', 'blush tiles, plaster above', 'Para un baño que se sonroja.', 36, 'bano cocina', 'cuento'],
    ['paper-talavera', 'Azulejo de talavera', 'painted blue and yellow tiles', 'Cada uno pintado a mano, ninguno igual.', 48, 'cocina bano terraza', 'sol'],
    ['paper-diamond-tile', 'Rombos de agua', 'aqua diamond tiles', 'Como mirar el fondo del agua quieta.', 38, 'bano piscina spa', 'playa'],
    ['paper-river-stone', 'Piedra de río', 'river stone wall', 'Fresca en verano, abrigadora en invierno.', 44, 'sala sotano spa sauna', 'rustico'],
    ['paper-white-stone', 'Piedra encalada', 'whitewashed stone', 'Paredes gruesas, siesta larga.', 40, 'sala cocina terraza spa', 'mediterraneo'],
    ['paper-pyjama', 'Rayitas de pijama', 'pyjama stripes', 'La pared que ya se quiere dormir.', 22, 'habitacion closet bano', 'clasico'],
    ['paper-apothecary', 'Rayas de botica', 'apothecary stripes', 'Verde de frasquito antiguo.', 26, 'estudio sala pasillo', 'vintage'],
    ['paper-daisies', 'Margaritas', 'daisies on blue', 'Me quiere, me quiere, me quiere.', 32, 'habitacion cocina bano', 'jardin'],
    ['paper-old-roses', 'Rosas trepadoras', 'old climbing roses', 'El papel de una casa con historia.', 38, 'habitacion sala closet', 'vintage'],
    ['paper-night-garden', 'Jardín de noche', 'dark garden', 'Las flores también se desvelan.', 44, 'habitacion sala estudio musica', 'cuento'],
    ['paper-folk-tulips', 'Tulipanes bordados', 'embroidered tulips', 'Como el mantel de una abuelita.', 34, 'cocina sala habitacion', 'cuento'],
    ['paper-mountains', 'Montañas de papel', 'paper mountains', 'Una vista que no se nubla.', 46, 'habitacion sala estudio', 'nordico'],
    ['paper-fir-wood', 'Bosque en la niebla', 'fir wood in the fog', 'Se puede ir de paseo con la mirada.', 48, 'habitacion sala estudio altillo', 'cabana'],
    ['paper-dusk-clouds', 'Nubes de algodón', 'cotton clouds at dusk', 'El cielo cuando se pone rosita.', 32, 'habitacion closet', 'cuento'],
    ['paper-gold-stars', 'Estrellitas doradas', 'small golden stars', 'Para dormir bajo un cielo de día.', 34, 'habitacion pasillo closet', 'cuento'],
    ['paper-moon-phases', 'Las caras de la luna', 'phases of the moon', 'Llena, a medias, y otra vez llena.', 40, 'habitacion musica estudio', 'cuento'],
    ['paper-harlequin', 'Rombos de crema', 'soft harlequin', 'Elegante, pero con ganas de jugar.', 30, 'sala closet pasillo', 'vintage'],
    ['paper-rainbows', 'Arcoíris de papel', 'paper rainbows', 'Uno por cada lluvia que ya pasó.', 34, 'habitacion taller', 'moderno'],
    ['paper-little-waves', 'Olitas', 'little waves', 'Van y vienen sin mojar nada.', 32, 'bano piscina habitacion', 'playa'],
    ['paper-golden-comb', 'Panal dorado', 'golden comb', 'Líneas de miel, muy finitas.', 34, 'sala estudio closet', 'moderno'],
    ['paper-sweater-blue', 'Suéter de invierno', 'winter sweater', 'La pared se puso su suéter.', 46, 'sala habitacion', 'nordico'],
    ['paper-sweater-red', 'Suéter de Nochebuena', 'christmas eve sweater', 'Para tomar chocolate junto a ella.', 46, 'sala habitacion', 'navidad'],
    ['paper-cables', 'Trenzas de lana', 'cable knit', 'Dan ganas de recargarse.', 42, 'habitacion sala', 'cabana'],
    ['paper-lemons', 'Limones', 'lemons', 'Casi se puede hacer agua fresca.', 34, 'cocina terraza bano', 'sol'],
    ['paper-confetti', 'Confeti', 'confetti', 'La fiesta se quedó en la pared.', 24, 'taller musica cocina', 'moderno']
  ]);
  roll('floor', 'floor', [
    ['floor-oak-wide', 'Roble ancho', 'wide oak boards', 'Tablas largas, pasos lentos.', 32, 'sala habitacion estudio', 'nordico'],
    ['floor-driftwood', 'Madera de la playa', 'driftwood boards', 'La lavaron el sol y la sal.', 30, 'terraza sala bano', 'playa'],
    ['floor-cherry', 'Duela de cerezo', 'cherry wood boards', 'Rojiza, como el té bien cargado.', 34, 'estudio musica sala', 'clasico'],
    ['floor-parquet', 'Parquet cruzado', 'crossed parquet', 'Suena bonito con zapatos de baile.', 42, 'sala musica pasillo', 'vintage'],
    ['floor-slate', 'Pizarra', 'slate', 'Gris de lluvia, seca y firme.', 38, 'cocina bano sotano spa', 'moderno'],
    ['floor-flagstone', 'Laja', 'flagstones', 'Guarda el sol hasta la noche.', 38, 'terraza cocina jardin', 'mediterraneo'],
    ['floor-cobbles', 'Piedritas de callejón', 'cobbles', 'Para pasear sin salir de casa.', 36, 'terraza jardin sotano', 'rustico'],
    ['floor-diner', 'Cuadros de malteada', 'milkshake checkers', 'Pide dos popotes.', 36, 'cocina bano', 'vintage'],
    ['floor-patio-diamond', 'Damero de patio', 'patio diamonds', 'Barro y crema, tomados de la mano.', 40, 'terraza cocina sala', 'mediterraneo'],
    ['floor-rose-diamond', 'Damero rosita', 'rose diamonds', 'El piso de una pastelería.', 40, 'closet bano cocina', 'cuento'],
    ['floor-marble', 'Mármol blanco', 'white marble', 'Fresquito para los pies descalzos.', 60, 'bano spa pasillo closet', 'clasico'],
    ['floor-sun-mosaic', 'Mosaico de soles', 'sun mosaic', 'Piedrita por piedrita, salió el sol.', 64, 'terraza sala piscina', 'sol'],
    ['floor-patio-tile', 'Mosaico de patio', 'patio tiles', 'Cuatro mosaicos hacen una flor.', 48, 'terraza cocina bano pasillo', 'mediterraneo'],
    ['floor-carpet-cloud', 'Alfombra nube', 'cloud carpet', 'Quítate los zapatos, ándale.', 46, 'habitacion closet sala', 'nordico'],
    ['floor-carpet-moss', 'Alfombra musgo', 'moss carpet', 'Como caminar por el bosque en calcetines.', 46, 'habitacion estudio sala', 'cabana'],
    ['floor-carpet-stars', 'Alfombra con estrellas', 'starry carpet', 'Pide un deseo a cada paso.', 54, 'cine habitacion musica', 'cuento'],
    ['floor-lawn', 'Pastito', 'lawn', 'Con margaritas y sin hormigas.', 30, 'jardin invernadero terraza', 'jardin'],
    ['floor-pool-tile', 'Azulejo de piscina', 'pool tiles', 'La luz baila aunque no haya agua.', 44, 'piscina bano spa', 'playa'],
    ['floor-sand', 'Arena tibia', 'warm sand', 'Y no se mete en los zapatos.', 34, 'terraza piscina', 'playa'],
    ['floor-tatami', 'Esteras de paja', 'straw mats', 'Para sentarse en el piso con gusto.', 40, 'spa habitacion estudio', 'moderno'],
    ['floor-terrazzo', 'Terrazo', 'terrazzo', 'Confeti que se volvió piedra.', 42, 'cocina bano taller', 'moderno'],
    ['floor-cork', 'Corcho', 'cork', 'Calladito y suave.', 28, 'taller estudio musica sotano', 'vintage']
  ]);
  roll('trim', 'trim', [
    ['trim-sea', 'Zócalo azul mar', 'sea blue skirting', 'Una orilla para tu pared.', 15, 'sala bano terraza', 'mediterraneo'],
    ['trim-sage', 'Zócalo salvia', 'sage skirting', 'Una rayita de campo.', 15, 'habitacion cocina', 'jardin'],
    ['trim-berry', 'Zócalo frambuesa', 'raspberry skirting', 'El labial de la casa.', 15, 'sala closet cine', 'vintage'],
    ['trim-rope', 'Cenefa de cuerda', 'rope edging', 'Bien amarrada, por si hay marea.', 22, 'terraza piscina bano', 'playa'],
    ['trim-tiles', 'Cenefa de azulejitos', 'edging of small tiles', 'Azul, blanco, sol, y otra vez.', 24, 'cocina bano terraza', 'sol'],
    ['trim-knit', 'Cenefa tejida', 'knitted edging', 'La bufanda de la habitación.', 22, 'sala habitacion', 'navidad']
  ]);
}

Object.assign(SETS, { 'estudio-nogal': 'Estudio de nogal', 'estudio-nordico': 'Estudio claro' });

/* ---------- The study ---------- */
ITEMS.push(
  { id: 'desk-walnut', name: 'Escritorio de nogal', en: 'walnut desk with green leather', about: 'Seis cajones, y en uno hay chocolates.', category: 'furniture', price: 190, tags: ['big', 'wood'], rooms: ['estudio', 'sala'], style: 'clasico', set: 'estudio-nogal', does: 'desk', stand: { x: 74, z: 40, facing: 'away' }, w: 148, h: 80, on: ['floor'], surface: { y: 5, x0: 6, x1: 142, kind: 'table' }, most: 3 },
  { id: 'desk-nordic', name: 'Escritorio de caballetes', en: 'pale trestle desk', about: 'Ligero, para ideas ligeras.', category: 'furniture', price: 110, tags: ['big', 'wood'], rooms: ['estudio', 'habitacion', 'taller'], style: 'nordico', set: 'estudio-nordico', does: 'desk', stand: { x: 74, z: 40, facing: 'away' }, w: 148, h: 80, on: ['floor'], surface: { y: 5, x0: 6, x1: 142, kind: 'table' }, most: 3 },
  { id: 'chair-swivel', name: 'Silla giratoria de cuero', en: 'leather swivel chair', about: 'Una vuelta completa por cada buena idea.', category: 'furniture', price: 85, tags: ['seat'], rooms: ['estudio'], style: 'clasico', set: 'estudio-nogal', w: 60, h: 102, on: ['floor'], sit: { x: 30, y: 53 }, pet: { who: 'cat', x: 30, y: 53, pose: 'loaf' } },
  { id: 'chair-bent', name: 'Silla de café', en: 'bentwood chair', about: 'De las que hay en los cafecitos con historia.', category: 'furniture', price: 38, tags: ['seat', 'wood'], rooms: ['estudio', 'cocina', 'musica', 'terraza'], style: 'vintage', w: 48, h: 94, on: ['floor'], sit: { x: 24, y: 48 }, pet: { who: 'cat', x: 24, y: 48, pose: 'loaf' } },
  { id: 'bookcase-tree', name: 'Librero arbolito', en: 'tree bookcase', about: 'Da sombra, manzanas y cuentos.', category: 'furniture', price: 240, tags: ['wood', 'big'], rooms: ['estudio', 'habitacion', 'sala'], style: 'cuento', w: 116, h: 188, on: ['floor'], most: 3 },
  { id: 'bookcase-white', name: 'Librero blanco', en: 'white bookcase with cupboards', about: 'Arriba lo bonito, abajo lo que no se enseña.', category: 'furniture', price: 130, tags: ['wood', 'big'], rooms: ['estudio', 'sala', 'habitacion'], style: 'nordico', set: 'estudio-nordico', w: 104, h: 190, on: ['floor'], surface: { y: 3, x0: 8, x1: 96, kind: 'shelf' } },
  { id: 'wall-books', name: 'Repisa de lecturas', en: 'wall shelf full of books', about: 'Los que se leen dos veces.', category: 'decor', price: 36, tags: ['wood'], rooms: ['estudio', 'sala', 'habitacion'], style: 'rustico', w: 110, h: 50, on: ['wall'] },
  { id: 'globe-floor', name: 'Globo de piso', en: 'standing globe', about: 'Cierra los ojos, gíralo y pon el dedo.', category: 'decor', price: 90, tags: ['wood'], rooms: ['estudio', 'sala'], style: 'clasico', set: 'estudio-nogal', w: 62, h: 98, on: ['floor'], use: 'shake' },
  { id: 'lamp-architect', name: 'Lámpara de brazo', en: 'desk lamp with a long arm', about: 'Se agacha a ver qué escribes.', category: 'furniture', price: 30, tags: ['light'], rooms: ['estudio', 'taller'], style: 'nordico', set: 'estudio-nordico', w: 54, h: 62, on: ['table', 'shelf'], light: { x: 16, y: 24, color: '#ffe0a0', reach: 140, power: 0.75, flicker: 0.01 }, use: 'lamp' },
  { id: 'lamp-vitral', name: 'Lámpara de vitral', en: 'stained glass lamp', about: 'Pinta la mesa de colores.', category: 'furniture', price: 95, tags: ['light'], rooms: ['estudio', 'sala', 'habitacion'], style: 'vintage', set: 'estudio-nogal', w: 48, h: 60, on: ['table', 'shelf'], light: { x: 24, y: 24, color: '#ffc890', reach: 150, power: 0.75, flicker: 0.02 }, use: 'lamp' },
  { id: 'typewriter', name: 'Máquina de escribir', en: 'typewriter', about: 'Hace tac, tac, tac, cariño.', category: 'decor', price: 60, tags: ['small'], rooms: ['estudio', 'altillo'], style: 'vintage', set: 'estudio-nogal', w: 50, h: 38, on: ['table', 'shelf'], use: 'shake', flip: false },
  { id: 'notebooks', name: 'Libretas', en: 'notebooks and a pencil', about: 'Una para planes, otra para sueños, otra para listas.', category: 'decor', free: 1, price: 8, tags: ['small'], rooms: ['estudio', 'taller', 'habitacion'], style: 'nordico', w: 44, h: 20, on: ['table', 'shelf'] },
  { id: 'pen-cup', name: 'Lapicero', en: 'cup with coloured pencils', about: 'Todos con punta. Por ahora.', category: 'decor', price: 10, tags: ['small', 'art'], rooms: ['estudio', 'taller'], style: 'nordico', set: 'estudio-nordico', w: 24, h: 33, on: ['table', 'shelf'] },
  { id: 'ink-quill', name: 'Tintero y pluma', en: 'inkwell with a quill', about: 'Para las cartas que se sellan con cera.', category: 'decor', price: 24, tags: ['small'], rooms: ['estudio'], style: 'clasico', set: 'estudio-nogal', w: 42, h: 40, on: ['table', 'shelf'] },
  { id: 'corkboard', name: 'Pizarrón de corcho', en: 'corkboard with notes', about: 'Aquí se clava todo lo importante.', category: 'decor', price: 32, tags: ['wood'], rooms: ['estudio', 'taller', 'cocina'], style: 'nordico', set: 'estudio-nordico', w: 110, h: 74, on: ['wall'] },
  { id: 'frames-blank', name: 'Marcos por llenar', en: 'empty frames', about: 'Esperan lo que todavía no pasa.', category: 'decor', price: 28, tags: ['frame'], rooms: ['estudio', 'pasillo', 'sala'], style: 'clasico', w: 116, h: 80, on: ['wall'] },
  { id: 'map-islands', name: 'Mapa de las islas', en: 'map of islands nobody has visited', about: 'La ruta está marcada en rojo.', category: 'decor', price: 48, tags: ['fabric'], rooms: ['estudio', 'pasillo', 'altillo'], style: 'cuento', w: 118, h: 76, on: ['wall'] },
  { id: 'window-seat', name: 'Asiento con libros', en: 'cushioned seat with books below', about: 'Para dos, una cobija y la lluvia afuera.', category: 'furniture', price: 120, tags: ['seat', 'wood', 'big'], rooms: ['estudio', 'habitacion', 'pasillo', 'sala'], style: 'nordico', w: 160, h: 62, on: ['floor'], surface: { y: 17, x0: 12, x1: 148, kind: 'seat' }, sit: { x: 80, y: 17 }, pet: { who: 'cat', x: 116, y: 17, pose: 'loaf' } }
);

/* ---------- The workshop ---------- */
Object.assign(SETS, { 'taller-costura': 'Rincón de costura', 'taller-pintura': 'Rincón de pintura' });
ITEMS.push(
  { id: 'easel-white', name: 'Caballete blanco', en: 'white easel', about: 'Con las manchas de otros cuadros felices.', category: 'furniture', price: 80, tags: ['art'], rooms: ['taller', 'terraza', 'jardin', 'estudio'], style: 'sol', set: 'taller-pintura', does: 'easel', stand: { x: 84, z: 24, facing: 'left' }, w: 84, h: 168, on: ['floor'], fps: 2, flip: false, most: 2 },
  { id: 'easel-mini', name: 'Caballetito de mesa', en: 'tiny table easel', about: 'Chiquito, con un corazón recién pintado.', category: 'decor', price: 18, tags: ['art', 'small'], rooms: ['taller', 'estudio', 'habitacion'], style: 'sol', set: 'taller-pintura', w: 36, h: 44, on: ['table', 'shelf'] },
  { id: 'paint-pots', name: 'Botes de pintura', en: 'open pots of paint', about: 'Azul cielo, amarillo sol y rojo beso.', category: 'decor', free: 1, price: 14, tags: ['art'], rooms: ['taller'], style: 'sol', set: 'taller-pintura', w: 62, h: 43, on: ['floor', 'table', 'shelf'] },
  { id: 'brush-jar', name: 'Frasco de pinceles', en: 'jar of brushes', about: 'El agua ya es de todos los colores.', category: 'decor', price: 10, tags: ['art', 'small'], rooms: ['taller', 'estudio'], style: 'sol', set: 'taller-pintura', w: 26, h: 40, on: ['table', 'shelf'] },
  { id: 'palette-wall', name: 'Paleta de pintor', en: 'painter’s palette', about: 'Cuélgala aunque esté fresca.', category: 'decor', price: 16, tags: ['art'], rooms: ['taller', 'estudio'], style: 'sol', set: 'taller-pintura', w: 58, h: 48, on: ['wall'] },
  { id: 'painting-lighthouse', name: 'Pintura: El faro', en: 'painting of a lighthouse', about: 'Siempre deja una luz prendida.', category: 'decor', price: 26, tags: ['art', 'frame'], rooms: ['sala', 'bano', 'estudio', 'taller'], style: 'playa', w: 54, h: 66, on: ['wall'] },
  { id: 'painting-field', name: 'Pintura: Campo de girasoles', en: 'painting of a sunflower field', about: 'Todos miran hacia el mismo lado: el tuyo.', category: 'decor', price: 30, tags: ['art', 'frame', 'flowers'], rooms: ['sala', 'cocina', 'taller', 'terraza'], style: 'sol', w: 82, h: 60, on: ['wall'] },
  { id: 'painting-birds', name: 'Pintura: Dos pajaritos', en: 'painting of two birds on a branch', about: 'Uno le está contando su día al otro.', category: 'decor', price: 32, tags: ['art', 'frame', 'love'], rooms: ['habitacion', 'sala', 'pasillo'], style: 'cuento', w: 72, h: 60, on: ['wall'] },
  { id: 'painting-pears', name: 'Pintura: Dos peras', en: 'painting of two pears', about: 'Una es para ti, la otra también.', category: 'decor', price: 24, tags: ['art', 'frame'], rooms: ['cocina', 'sala', 'taller'], style: 'clasico', w: 62, h: 52, on: ['wall'] },
  { id: 'sewing-table', name: 'Máquina de coser', en: 'sewing machine on its iron table', about: 'De pedal, como la de las abuelitas.', category: 'furniture', price: 180, tags: ['art', 'big'], rooms: ['taller', 'altillo', 'closet'], style: 'vintage', set: 'taller-costura', w: 110, h: 104, on: ['floor'], use: 'shake', most: 2 },
  { id: 'yarn-basket', name: 'Canasta de estambres', en: 'basket of yarn', about: 'De aquí va a salir una bufanda.', category: 'cozy', price: 22, tags: ['soft', 'cat'], rooms: ['taller', 'sala', 'habitacion'], style: 'cabana', set: 'taller-costura', w: 58, h: 52, on: ['floor'] },
  { id: 'drying-rack', name: 'Tendedero de acuarelas', en: 'rack with watercolours drying', about: 'No las toques, que siguen soñando.', category: 'decor', price: 48, tags: ['art', 'wood'], rooms: ['taller', 'estudio'], style: 'nordico', set: 'taller-pintura', w: 88, h: 138, on: ['floor'] },
  { id: 'craft-shelf', name: 'Mueble de manualidades', en: 'craft shelf with spools and buttons', about: 'Botones, hilos, telas y mil ideas.', category: 'furniture', price: 135, tags: ['art', 'big'], rooms: ['taller', 'estudio'], style: 'vintage', set: 'taller-costura', w: 110, h: 148, on: ['floor'], surface: { y: 3, x0: 6, x1: 104, kind: 'shelf' } },
  { id: 'mannequin', name: 'Maniquí de costura', en: 'dressmaker’s dummy', about: 'Se prueba todo y nunca se queja.', category: 'decor', price: 70, tags: ['art', 'clothes'], rooms: ['taller', 'closet', 'altillo'], style: 'vintage', set: 'taller-costura', w: 52, h: 146, on: ['floor'] },
  { id: 'hoops-wall', name: 'Bordados en aro', en: 'embroidery hoops', about: 'Puntada a puntada, con cariño.', category: 'decor', price: 34, tags: ['art', 'flowers'], rooms: ['taller', 'habitacion', 'sala'], style: 'cuento', set: 'taller-costura', w: 88, h: 78, on: ['wall'] }
);

/* ---------- Music ---------- */
Object.assign(SETS, { 'musica-escenario': 'Escenario de casa', 'musica-discos': 'Rincón de discos' });
ITEMS.push(
  { id: 'stool-piano', name: 'Banquito de terciopelo', en: 'velvet piano stool', about: 'Gira, sube y baja, como las escalas.', category: 'furniture', price: 42, tags: ['seat', 'music'], rooms: ['musica', 'closet'], style: 'clasico', w: 50, h: 52, on: ['floor'], sit: { x: 25, y: 6 }, pet: { who: 'cat', x: 25, y: 6, pose: 'loaf' } },
  { id: 'sheet-rack', name: 'Revistero de partituras', en: 'rack of sheet music', about: 'Las canciones que faltan por aprender.', category: 'decor', price: 44, tags: ['music', 'wood'], rooms: ['musica', 'estudio'], style: 'clasico', w: 72, h: 100, on: ['floor'], flip: false },
  { id: 'guitar-wall', name: 'Guitarras colgadas', en: 'guitars on wall hooks', about: 'La grande, la eléctrica y la chiquita.', category: 'decor', price: 130, tags: ['music', 'big'], rooms: ['musica', 'sala', 'sotano'], style: 'rustico', w: 122, h: 124, on: ['wall'], flip: false },
  { id: 'cello', name: 'Violonchelo', en: 'cello on its stand', about: 'Habla bajito, con voz de madera.', category: 'decor', price: 160, tags: ['music'], rooms: ['musica', 'sala'], style: 'clasico', w: 60, h: 146, on: ['floor'], most: 2 },
  { id: 'drum-kit', name: 'Batería de cojines', en: 'soft drum kit', about: 'Suena a puf, puf, y nadie se despierta.', category: 'furniture', price: 220, tags: ['music', 'big', 'soft'], rooms: ['musica', 'sotano'], style: 'cuento', set: 'musica-escenario', w: 172, h: 118, on: ['floor'], use: 'shake', most: 2 },
  { id: 'record-player', name: 'Tocadiscos', en: 'record player', about: 'Pon la aguja y ven.', category: 'decor', price: 110, tags: ['music'], rooms: ['musica', 'sala', 'habitacion'], style: 'vintage', set: 'musica-discos', w: 62, h: 50, on: ['table', 'shelf'], fps: 6, use: 'music', most: 2 },
  { id: 'records-wall', name: 'Discos en la pared', en: 'records on the wall', about: 'Los que ya se saben de memoria.', category: 'decor', price: 38, tags: ['music'], rooms: ['musica', 'sala', 'sotano'], style: 'vintage', set: 'musica-discos', w: 132, h: 90, on: ['wall'] },
  { id: 'speaker-wood', name: 'Bocina de madera', en: 'wooden loudspeaker', about: 'Pon dos y baila en medio.', category: 'decor', price: 46, tags: ['music', 'wood'], rooms: ['musica', 'sala', 'cine'], style: 'vintage', set: 'musica-discos', w: 44, h: 92, on: ['floor'], surface: { y: 2, x0: 3, x1: 41, kind: 'shelf' } },
  { id: 'rug-stage', name: 'Tapete de escenario', en: 'stage rug with stars', about: 'Quien lo pisa ya es artista.', category: 'decor', price: 55, tags: ['rug', 'music'], rooms: ['musica', 'cine', 'sala'], style: 'cuento', set: 'musica-escenario', w: 240, h: 48, on: ['rug'] },
  { id: 'mic-stand', name: 'Micrófono de pie', en: 'microphone on a stand', about: 'También sirve el cepillo, pero este brilla.', category: 'decor', price: 36, tags: ['music'], rooms: ['musica', 'sotano'], style: 'vintage', set: 'musica-escenario', w: 44, h: 146, on: ['floor'] },
  { id: 'percussion-wall', name: 'Maracas y pandero', en: 'maracas, tambourine and triangle', about: 'Por si la canción pide fiesta.', category: 'decor', price: 28, tags: ['music'], rooms: ['musica', 'taller'], style: 'sol', set: 'musica-escenario', w: 108, h: 66, on: ['wall'], use: 'shake' },
  { id: 'record-crate', name: 'Caja de discos', en: 'crate of records', about: 'Saca uno sin mirar.', category: 'decor', price: 18, tags: ['music', 'wood'], rooms: ['musica', 'altillo', 'sala'], style: 'vintage', set: 'musica-discos', w: 56, h: 38, on: ['floor', 'table', 'shelf'] },
  { id: 'xylophone', name: 'Xilófono de colores', en: 'rainbow xylophone', about: 'Siete notas y todas sonríen.', category: 'cozy', free: 1, price: 15, tags: ['music', 'toy', 'cat'], rooms: ['musica', 'habitacion'], style: 'cuento', set: 'musica-escenario', w: 72, h: 36, on: ['floor', 'table', 'shelf'], use: 'shake' }
);
