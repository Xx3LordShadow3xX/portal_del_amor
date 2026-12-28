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
    ['paper-metro-green', 'Azulejo botella', 'bottle green brick tiles', 'Brilla un poquito cuando pasa la luz.', 36, 'cocina bano', 'vintage'],
    ['paper-tile-blush', 'Azulejo rubor', 'blush tiles, plaster above', 'Para un baño que se sonroja.', 36, 'bano cocina', 'cuento'],
    ['paper-talavera', 'Azulejo pintado', 'painted blue and yellow tiles', 'Cada uno pintado a mano, ninguno igual.', 48, 'cocina bano terraza', 'sol'],
    ['paper-diamond-tile', 'Rombos de agua', 'aqua diamond tiles', 'Como mirar el fondo del agua quieta.', 38, 'bano piscina spa', 'playa'],
    ['paper-river-stone', 'Piedra de río', 'river stone wall', 'Fresca en verano, abrigadora en invierno.', 44, 'sala sotano spa sauna', 'rustico'],
    ['paper-white-stone', 'Piedra encalada', 'whitewashed stone', 'Paredes gruesas, siesta larga.', 40, 'sala cocina terraza spa', 'mediterraneo'],
    ['paper-pyjama', 'Rayitas de pijama', 'pyjama stripes', 'La pared que ya se quiere dormir.', 22, 'habitacion closet bano', 'clasico'],
    ['paper-apothecary', 'Rayas de botica', 'apothecary stripes', 'Verde de frasquito antiguo.', 26, 'estudio sala pasillo', 'vintage'],
    ['paper-daisies', 'Campo de margaritas', 'daisies on blue', 'Me quiere, me quiere, me quiere.', 32, 'habitacion cocina bano', 'jardin'],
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
    ['floor-carpet-cloud', 'Alfombra nube', 'cloud carpet', 'Quítate los zapatos, de una.', 46, 'habitacion closet sala', 'nordico'],
    ['floor-carpet-moss', 'Alfombra musgo', 'moss carpet', 'Como caminar por el bosque en medias.', 46, 'habitacion estudio sala', 'cabana'],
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
  { id: 'desk-walnut', name: 'Escritorio de nogal', en: 'walnut desk with green leather', about: 'Seis cajones, y en uno hay chocolates.', category: 'furniture', price: 190, tags: ['big', 'wood'], rooms: ['estudio', 'sala'], style: 'clasico', set: 'estudio-nogal', does: 'desk', use: 'write', stand: { x: 74, z: 40, facing: 'away' }, w: 148, h: 80, on: ['floor'], surface: { y: 5, x0: 6, x1: 142, kind: 'table' }, most: 3 },
  { id: 'desk-nordic', name: 'Escritorio de caballetes', en: 'pale trestle desk', about: 'Ligero, para ideas ligeras.', category: 'furniture', price: 110, tags: ['big', 'wood'], rooms: ['estudio', 'habitacion', 'taller'], style: 'nordico', set: 'estudio-nordico', does: 'desk', use: 'write', stand: { x: 74, z: 40, facing: 'away' }, w: 148, h: 80, on: ['floor'], surface: { y: 5, x0: 6, x1: 142, kind: 'table' }, most: 3 },
  { id: 'chair-swivel', name: 'Silla giratoria de cuero', en: 'leather swivel chair', about: 'Una vuelta completa por cada buena idea.', category: 'furniture', price: 85, tags: ['seat'], rooms: ['estudio'], style: 'clasico', set: 'estudio-nogal', w: 60, h: 102, on: ['floor'], sit: { x: 30, y: 53 }, pet: { who: 'cat', x: 30, y: 53, pose: 'loaf' } },
  { id: 'chair-bent', name: 'Silla de café', en: 'bentwood chair', about: 'De las que hay en los cafecitos con historia.', category: 'furniture', price: 38, tags: ['seat', 'wood'], rooms: ['estudio', 'cocina', 'musica', 'terraza'], style: 'vintage', w: 48, h: 94, on: ['floor'], sit: { x: 24, y: 48 }, pet: { who: 'cat', x: 24, y: 48, pose: 'loaf' } },
  { id: 'bookcase-tree', name: 'Biblioteca de árbol', en: 'tree bookcase', about: 'Da sombra, manzanas y cuentos.', category: 'furniture', use: 'library', price: 240, tags: ['wood', 'big'], rooms: ['estudio', 'habitacion', 'sala'], style: 'cuento', w: 116, h: 188, on: ['floor'], most: 3 },
  { id: 'bookcase-white', name: 'Biblioteca blanca', en: 'white bookcase with cupboards', about: 'Arriba lo bonito, abajo lo que no se enseña.', category: 'furniture', use: 'library', price: 130, tags: ['wood', 'big'], rooms: ['estudio', 'sala', 'habitacion'], style: 'nordico', set: 'estudio-nordico', w: 104, h: 190, on: ['floor'], surface: { y: 3, x0: 8, x1: 96, kind: 'shelf' } },
  { id: 'wall-books', name: 'Repisa de lecturas', en: 'wall shelf full of books', about: 'Los que se leen dos veces.', category: 'decor', price: 36, tags: ['wood'], rooms: ['estudio', 'sala', 'habitacion'], style: 'rustico', w: 110, h: 50, on: ['wall'] },
  { id: 'globe-floor', name: 'Globo de piso', en: 'standing globe', about: 'Cierra los ojos, gíralo y pon el dedo.', category: 'decor', price: 90, tags: ['wood'], rooms: ['estudio', 'sala'], style: 'clasico', set: 'estudio-nogal', w: 62, h: 98, on: ['floor'], use: 'shake' },
  { id: 'lamp-architect', name: 'Lámpara de brazo', en: 'desk lamp with a long arm', about: 'Se agacha a ver qué escribes.', category: 'furniture', price: 30, tags: ['light'], rooms: ['estudio', 'taller'], style: 'nordico', set: 'estudio-nordico', w: 54, h: 62, on: ['table', 'shelf'], light: { x: 16, y: 24, color: '#ffe0a0', reach: 140, power: 0.75, flicker: 0.01 }, use: 'lamp' },
  { id: 'lamp-vitral', name: 'Lámpara de cristalitos', en: 'stained glass lamp', about: 'Pinta la mesa de colores.', category: 'furniture', price: 95, tags: ['light'], rooms: ['estudio', 'sala', 'habitacion'], style: 'vintage', set: 'estudio-nogal', w: 48, h: 60, on: ['table', 'shelf'], light: { x: 24, y: 24, color: '#ffc890', reach: 150, power: 0.75, flicker: 0.02 }, use: 'lamp' },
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
  { id: 'easel-white', name: 'Caballete blanco', en: 'white easel', about: 'Con las manchas de otros cuadros felices.', category: 'furniture', price: 80, tags: ['art'], rooms: ['taller', 'terraza', 'jardin', 'estudio'], style: 'sol', set: 'taller-pintura', does: 'easel', use: 'paint', stand: { x: 84, z: 24, facing: 'left' }, w: 84, h: 168, on: ['floor'], fps: 2, flip: false, most: 2 },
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
  { id: 'guitar-wall', name: 'Guitarras colgadas', en: 'guitars on wall hooks', about: 'La grande, la eléctrica y la chiquita.', category: 'decor', price: 130, tags: ['music', 'big'], rooms: ['musica', 'sala', 'sotano'], style: 'rustico', w: 122, h: 124, on: ['wall'], gives: 'guitar', flip: false },
  { id: 'cello', name: 'Violonchelo', en: 'cello on its stand', about: 'Habla bajito, con voz de madera.', category: 'decor', price: 160, tags: ['music'], rooms: ['musica', 'sala'], style: 'clasico', w: 60, h: 146, on: ['floor'], most: 2 },
  { id: 'drum-kit', name: 'Batería de cojines', en: 'soft drum kit', about: 'Suena a puf, puf, y nadie se despierta.', category: 'furniture', price: 220, tags: ['music', 'big', 'soft'], rooms: ['musica', 'sotano'], style: 'cuento', set: 'musica-escenario', w: 172, h: 118, on: ['floor'], use: 'shake', most: 2 },
  { id: 'record-player', name: 'Tocadiscos', en: 'record player', about: 'Pon la aguja y ven.', category: 'decor', price: 110, tags: ['music'], rooms: ['musica', 'sala', 'habitacion'], style: 'vintage', set: 'musica-discos', w: 62, h: 50, on: ['table', 'shelf'], fps: 6, use: 'music', waltz: true, most: 2 },
  { id: 'records-wall', name: 'Discos en la pared', en: 'records on the wall', about: 'Los que ya se saben de memoria.', category: 'decor', price: 38, tags: ['music'], rooms: ['musica', 'sala', 'sotano'], style: 'vintage', set: 'musica-discos', w: 132, h: 90, on: ['wall'] },
  { id: 'speaker-wood', name: 'Parlante grandote', en: 'wooden loudspeaker', about: 'Pon dos y baila en medio.', category: 'decor', price: 46, tags: ['music', 'wood'], rooms: ['musica', 'sala', 'cine'], style: 'vintage', set: 'musica-discos', w: 44, h: 92, on: ['floor'], surface: { y: 2, x0: 3, x1: 41, kind: 'shelf' } },
  { id: 'rug-stage', name: 'Tapete de escenario', en: 'stage rug with stars', about: 'Quien lo pisa ya es artista.', category: 'decor', price: 55, tags: ['rug', 'music'], rooms: ['musica', 'cine', 'sala'], style: 'cuento', set: 'musica-escenario', w: 240, h: 48, on: ['rug'] },
  { id: 'mic-stand', name: 'Micrófono de pie', en: 'microphone on a stand', about: 'También sirve el cepillo, pero este brilla.', category: 'decor', price: 36, tags: ['music'], rooms: ['musica', 'sotano'], style: 'vintage', set: 'musica-escenario', w: 44, h: 146, on: ['floor'] },
  { id: 'percussion-wall', name: 'Maracas y pandero', en: 'maracas, tambourine and triangle', about: 'Por si la canción pide fiesta.', category: 'decor', price: 28, tags: ['music'], rooms: ['musica', 'taller'], style: 'sol', set: 'musica-escenario', w: 108, h: 66, on: ['wall'], use: 'shake' },
  { id: 'record-crate', name: 'Caja de discos', en: 'crate of records', about: 'Saca uno sin mirar.', category: 'decor', price: 18, tags: ['music', 'wood'], rooms: ['musica', 'altillo', 'sala'], style: 'vintage', set: 'musica-discos', w: 56, h: 38, on: ['floor', 'table', 'shelf'] },
  { id: 'xylophone', name: 'Xilófono de colores', en: 'rainbow xylophone', about: 'Siete notas y todas sonríen.', category: 'cozy', free: 1, price: 15, tags: ['music', 'toy', 'cat'], rooms: ['musica', 'habitacion'], style: 'cuento', set: 'musica-escenario', w: 72, h: 36, on: ['floor', 'table', 'shelf'], use: 'shake' }
);

/* ---------- Hallway, attic, cellar ---------- */
Object.assign(SETS, { 'entrada-casa': 'Entrada de la casa', 'altillo-recuerdos': 'Altillo de recuerdos', 'dia-de-nieve': 'Día de nieve', 'sotano-juegos': 'Sótano de juegos' });
ITEMS.push(
  { id: 'shelf-storage', name: 'Estantería del sótano', en: 'cellar shelf with jars and boxes', about: 'Todo lo que algún día va a servir.', category: 'furniture', price: 90, tags: ['big'], rooms: ['sotano', 'taller', 'altillo'], style: 'rustico', w: 124, h: 172, on: ['floor'] },
  { id: 'crates-stack', name: 'Huacales', en: 'stacked wooden crates', about: 'Con manzanas y dos naranjas de regalo.', category: 'furniture', price: 26, tags: ['wood'], rooms: ['sotano', 'cocina', 'altillo'], style: 'rustico', w: 84, h: 76, on: ['floor'] },
  { id: 'trunk-travel', name: 'Baúl viajero', en: 'travelling trunk with stickers', about: 'Ya conoce el mar, la montaña y tu casa.', category: 'furniture', price: 70, tags: ['wood'], rooms: ['altillo', 'habitacion', 'pasillo'], style: 'vintage', set: 'altillo-recuerdos', w: 104, h: 64, on: ['floor'], surface: { y: 4, x0: 12, x1: 92, kind: 'table' } },
  { id: 'coat-rack', name: 'Perchero de árbol', en: 'coat tree with a scarf and a hat', about: 'Lo primero que te abraza al llegar.', category: 'furniture', price: 52, tags: ['clothes', 'wood'], rooms: ['pasillo', 'sala', 'closet'], style: 'clasico', set: 'entrada-casa', w: 70, h: 178, on: ['floor'] },
  { id: 'coat-hooks', name: 'Ganchitos con abrigos', en: 'row of hooks with a raincoat', about: 'Un impermeable, por si llueve bonito.', category: 'decor', price: 38, tags: ['clothes'], rooms: ['pasillo', 'closet'], style: 'nordico', set: 'dia-de-nieve', w: 122, h: 94, on: ['wall'] },
  { id: 'boots-tray', name: 'Botas de lluvia', en: 'two pairs of rain boots', about: 'Las grandes y las que saltan charcos.', category: 'decor', free: 1, price: 15, tags: ['clothes'], rooms: ['pasillo', 'terraza', 'jardin'], style: 'cabana', set: 'entrada-casa', w: 84, h: 46, on: ['floor'] },
  { id: 'umbrella-stand', name: 'Paragüero', en: 'umbrella stand', about: 'Siempre hay uno grande, para dos.', category: 'decor', price: 24, tags: ['clothes'], rooms: ['pasillo'], style: 'clasico', set: 'entrada-casa', w: 44, h: 90, on: ['floor'] },
  { id: 'bike', name: 'Bicicleta con canasta', en: 'bicycle with a flower basket', about: 'Trae flores del camino.', category: 'decor', price: 170, tags: ['big', 'flowers'], rooms: ['pasillo', 'jardin', 'terraza', 'sotano'], style: 'vintage', w: 168, h: 106, on: ['floor'], most: 2 },
  { id: 'skis', name: 'Esquís recargados', en: 'skis leaning on the wall', about: 'Bajan rápido, suben con chocolate.', category: 'decor', price: 58, tags: ['winter'], rooms: ['pasillo', 'sotano'], style: 'cabana', set: 'dia-de-nieve', w: 56, h: 176, on: ['floor'] },
  { id: 'sled', name: 'Trineo', en: 'wooden sled', about: 'Caben dos y un grito de emoción.', category: 'decor', price: 64, tags: ['winter', 'wood'], rooms: ['pasillo', 'sotano', 'altillo'], style: 'cabana', set: 'dia-de-nieve', w: 128, h: 50, on: ['floor'], pet: { who: 'cat', x: 40, y: 6, pose: 'loaf' } },
  { id: 'suitcases', name: 'Maletas viejas', en: 'stack of old suitcases', about: 'Listas para irse, felices de quedarse.', category: 'decor', price: 45, tags: ['wood'], rooms: ['altillo', 'habitacion', 'pasillo'], style: 'vintage', set: 'altillo-recuerdos', w: 88, h: 78, on: ['floor'] },
  { id: 'shelf-games', name: 'Mueble de juegos', en: 'shelf full of board games', about: 'Gana quien se ría más.', category: 'furniture', price: 95, tags: ['wood', 'toy'], rooms: ['sotano', 'sala', 'altillo'], style: 'cabana', set: 'sotano-juegos', w: 96, h: 122, on: ['floor'], surface: { y: 3, x0: 6, x1: 90, kind: 'shelf' } },
  { id: 'foosball', name: 'Futbolito', en: 'table football', about: 'Rojos contra azules, y revancha.', category: 'furniture', price: 260, tags: ['big', 'toy'], rooms: ['sotano', 'sala'], style: 'vintage', set: 'sotano-juegos', w: 150, h: 92, on: ['floor'], use: 'shake', most: 2 },
  { id: 'dartboard', name: 'Tiro al blanco suavecito', en: 'soft target with sticky balls', about: 'Con pelotitas que se pegan, no con dardos.', category: 'decor', price: 34, tags: ['toy'], rooms: ['sotano', 'pasillo'], style: 'cuento', set: 'sotano-juegos', w: 66, h: 66, on: ['wall'] }
);

ITEMS.push(
  { id: 'nook-lantern', name: 'Rinconcito con farol', en: 'reading nook with a lantern', about: 'Un capítulo más y ya. Mentira, dos.', category: 'furniture', price: 280, tags: ['seat', 'light', 'big', 'wood'], rooms: ['altillo', 'pasillo', 'habitacion', 'estudio'], style: 'cuento', set: 'altillo-recuerdos', w: 164, h: 178, on: ['floor'], light: { x: 116, y: 42, color: '#ffc478', reach: 150, power: 0.42, flicker: 0.1 }, use: 'lamp', surface: { y: 134, x0: 24, x1: 140, kind: 'seat' }, sit: { x: 82, y: 134 }, pet: { who: 'cat', x: 116, y: 134, pose: 'sleeping' } },
  { id: 'fort-mattress', name: 'Fuerte de colchones', en: 'mattress fort with little lights', about: 'La contraseña es un beso.', category: 'cozy', price: 95, tags: ['fabric', 'light', 'big'], rooms: ['altillo', 'sotano', 'habitacion', 'sala'], style: 'cuento', does: 'fort', around: 40, w: 216, h: 150, on: ['floor'], light: { x: 108, y: 100, color: '#ffbf70', reach: 170, power: 0.5, flicker: 0.05 }, fps: 3, use: 'lamp', most: 1 },
  { id: 'ladder-wood', name: 'Escalera con mantas', en: 'old ladder with blankets', about: 'Sube al altillo o carga cobijas, tú dile.', category: 'decor', price: 36, tags: ['wood', 'fabric'], rooms: ['altillo', 'sotano', 'sala', 'pasillo'], style: 'rustico', w: 58, h: 178, on: ['floor'] },
  { id: 'radio-old', name: 'Radio del abuelo', en: 'old wooden radio', about: 'Toca despacito y suena a domingo.', category: 'decor', price: 48, tags: ['music', 'wood'], rooms: ['altillo', 'sala', 'cocina', 'sotano'], style: 'vintage', set: 'altillo-recuerdos', w: 52, h: 42, on: ['table', 'shelf'], fps: 4, use: 'music', most: 2 },
  { id: 'boxes-dusty', name: 'Cajas del altillo', en: 'boxes with an old bear', about: 'Abriste una, y ya son las seis.', category: 'decor', free: 1, price: 14, tags: ['toy'], rooms: ['altillo', 'sotano'], style: 'cabana', set: 'altillo-recuerdos', w: 112, h: 76, on: ['floor'] },
  { id: 'bench-shoes', name: 'Banca zapatera', en: 'bench with shoes below', about: 'Tus zapatos junto a los míos.', category: 'furniture', price: 46, tags: ['wood', 'seat', 'clothes'], rooms: ['pasillo', 'closet'], style: 'nordico', set: 'entrada-casa', w: 124, h: 50, on: ['floor'], sit: { x: 40, y: 5 } },
  { id: 'toy-chest', name: 'Baúl de juguetes', en: 'toy chest', about: 'El conejo dice que nunca se fue.', category: 'decor', price: 40, tags: ['toy', 'wood'], rooms: ['altillo', 'sotano', 'habitacion'], style: 'cuento', w: 100, h: 72, on: ['floor'] },
  { id: 'rocking-horse', name: 'Caballito mecedor', en: 'rocking horse', about: 'Tócalo y galopa sin moverse.', category: 'decor', price: 60, tags: ['toy', 'wood'], rooms: ['altillo', 'habitacion', 'sala'], style: 'vintage', w: 118, h: 98, on: ['floor'], use: 'shake' }
);

/* ---------- The animals ---------- */
Object.assign(SETS, { 'reino-gato': 'Reino gatuno', 'mundo-perro': 'Mundo perruno' });
ITEMS.push(
  { id: 'cat-tree-oak', name: 'Roble para gatos', en: 'cat tree like a real little tree', about: 'Un árbol donde sí dejan trepar.', category: 'pets', price: 190, tags: ['cat', 'big'], rooms: ['sala', 'habitacion', 'estudio', 'pasillo'], style: 'cuento', set: 'reino-gato', w: 118, h: 172, on: ['floor'], pet: { who: 'cat', x: 62, y: 49, pose: 'loaf' } },
  { id: 'cat-castle', name: 'Castillo gatuno', en: 'cat castle with towers', about: 'Su majestad ya eligió la torre.', category: 'pets', price: 220, tags: ['cat', 'big'], rooms: ['sala', 'habitacion', 'altillo'], style: 'cuento', set: 'reino-gato', w: 138, h: 158, on: ['floor'], pet: { who: 'cat', x: 107, y: 34, pose: 'loaf' } },
  { id: 'scratch-post', name: 'Rascador con orejitas', en: 'scratching post with ears', about: 'El sofá te lo agradece.', category: 'pets', free: 1, price: 24, tags: ['cat'], rooms: ['sala', 'pasillo', 'habitacion'], style: 'cuento', set: 'reino-gato', w: 58, h: 82, on: ['floor'] },
  { id: 'scratch-cactus', name: 'Rascador de cactus', en: 'cactus scratching post', about: 'El único cactus que no pica.', category: 'pets', price: 42, tags: ['cat'], rooms: ['sala', 'terraza', 'estudio'], style: 'mediterraneo', w: 74, h: 104, on: ['floor'] },
  { id: 'window-perch', name: 'Balconcito de gato', en: 'cat shelf on the wall', about: 'Para vigilar a los pajaritos.', category: 'pets', price: 44, tags: ['cat'], rooms: ['sala', 'habitacion', 'estudio', 'cocina'], style: 'nordico', w: 92, h: 48, on: ['wall'], pet: { who: 'cat', x: 46, y: 9, pose: 'loaf' } },
  { id: 'cat-tunnel', name: 'Túnel de gato', en: 'play tunnel for cats', about: 'Entra un gato, sale un cohete.', category: 'pets', price: 38, tags: ['cat', 'toy'], rooms: ['sala', 'habitacion', 'sotano'], style: 'moderno', w: 160, h: 50, on: ['floor'], use: 'toy' },
  { id: 'cat-basket', name: 'Cuevita de mimbre', en: 'wicker cat cave', about: 'Solo se ven los bigotes.', category: 'pets', price: 48, tags: ['cat'], rooms: ['sala', 'habitacion', 'pasillo'], style: 'rustico', w: 84, h: 62, on: ['floor'], pet: { who: 'cat', x: 42, y: 52, pose: 'sleeping' } },
  { id: 'cat-cushion', name: 'Cojín de estrellitas', en: 'starry cushion for a cat', about: 'Para siestas con sueños bonitos.', category: 'pets', price: 15, tags: ['cat', 'fabric'], rooms: ['habitacion', 'sala', 'estudio'], style: 'cuento', set: 'reino-gato', w: 74, h: 30, on: ['floor'], pet: { who: 'cat', x: 37, y: 15, pose: 'sleeping' } },
  { id: 'bed-paw', name: 'Cama de huellitas', en: 'dog bed with paw prints', about: 'Cabe entero, menos la cola.', category: 'pets', price: 40, tags: ['dog', 'fabric'], rooms: ['sala', 'habitacion', 'pasillo'], style: 'cabana', set: 'mundo-perro', w: 124, h: 44, on: ['floor'], pet: { who: 'dog', x: 58, y: 28, pose: 'sleeping' } },
  { id: 'dog-sofa', name: 'Sofacito de perro', en: 'small sofa for a dog', about: 'Ahora sí tiene el suyo. Usará el tuyo igual.', category: 'pets', price: 88, tags: ['dog', 'fabric'], rooms: ['sala', 'cine', 'habitacion'], style: 'clasico', set: 'mundo-perro', w: 124, h: 58, on: ['floor'], pet: { who: 'dog', x: 62, y: 32, pose: 'sleeping' } },
  { id: 'kennel-snow', name: 'Casita azul de perro', en: 'blue dog house with flowers', about: 'Con jardincito propio y todo.', category: 'pets', price: 110, tags: ['dog', 'big', 'flowers'], rooms: ['jardin', 'terraza', 'pasillo'], style: 'jardin', set: 'mundo-perro', w: 132, h: 124, on: ['floor'], pet: { who: 'dog', x: 66, y: 119, pose: 'lying' } },
  { id: 'bowls-stand', name: 'Comedor de mascotas', en: 'raised bowls', about: 'Mesa para uno, con vista a la cocina.', category: 'pets', price: 20, tags: ['cat', 'dog'], rooms: ['cocina', 'pasillo'], style: 'nordico', set: 'mundo-perro', w: 78, h: 32, on: ['floor'] },
  { id: 'toy-basket', name: 'Canasta de juguetes', en: 'basket of pet toys', about: 'Siempre sacan el del fondo.', category: 'pets', price: 26, tags: ['cat', 'dog', 'toy'], rooms: ['sala', 'pasillo'], style: 'rustico', set: 'mundo-perro', w: 72, h: 46, on: ['floor'], use: 'toy' },
  { id: 'mouse-toy', name: 'Ratoncito de tela', en: 'felt mouse and a bell', about: 'Lo atrapa y te lo regala.', category: 'pets', price: 9, tags: ['cat', 'toy'], rooms: ['sala', 'habitacion'], style: 'cuento', w: 68, h: 26, on: ['floor'], use: 'toy' },
  { id: 'puppy-rope', name: 'Cuerda para halar', en: 'tug rope for a dog', about: 'Tú halas, él gana.', category: 'pets', price: 10, tags: ['dog', 'toy'], rooms: ['sala', 'jardin'], style: 'cabana', w: 72, h: 22, on: ['floor'], use: 'toy' },
  { id: 'shelf-leash', name: 'Repisa de paseo', en: 'shelf with leashes and treats', about: 'Suena la correa y ya están en la puerta.', category: 'pets', price: 32, tags: ['dog', 'cat'], rooms: ['pasillo', 'cocina'], style: 'cabana', w: 94, h: 76, on: ['wall'] }
);

/* ---------- The walls ---------- */
Object.assign(SETS, { 'muro-botanico': 'Muro botánico', 'muro-luna': 'Muro de luna' });
ITEMS.push(
  { id: 'frame-pressed', name: 'Flores prensadas', en: 'pressed flowers in a frame', about: 'Guardadas entre dos páginas, para siempre.', category: 'decor', price: 24, tags: ['art', 'flowers'], rooms: ['habitacion', 'estudio', 'sala', 'pasillo'], style: 'jardin', set: 'muro-botanico', w: 58, h: 74, on: ['wall'] },
  { id: 'frame-fern', name: 'Helecho enmarcado', en: 'pressed fern in a frame', about: 'Un pedacito de bosque, quietecito.', category: 'decor', price: 18, tags: ['art', 'green'], rooms: ['estudio', 'bano', 'pasillo', 'sala'], style: 'jardin', set: 'muro-botanico', w: 48, h: 66, on: ['wall'] },
  { id: 'frame-suns', name: 'Cuadro de medios soles', en: 'abstract painting with half suns', about: 'Dos mitades que se buscan.', category: 'decor', price: 34, tags: ['art'], rooms: ['sala', 'estudio', 'habitacion'], style: 'moderno', w: 64, h: 88, on: ['wall'] },
  { id: 'frame-faces', name: 'Frente a frente', en: 'two paper profiles nose to nose', about: 'Un segundo antes del beso.', category: 'decor', price: 40, tags: ['art'], rooms: ['habitacion', 'sala', 'estudio'], style: 'moderno', w: 76, h: 76, on: ['wall'] },
  { id: 'frame-bigwave', name: 'Cuadro de olas', en: 'wide picture of waves at sunset', about: 'Si te acercas, casi suena.', category: 'decor', price: 46, tags: ['art'], rooms: ['sala', 'habitacion', 'bano'], style: 'playa', w: 118, h: 78, on: ['wall'] },
  { id: 'frame-trio', name: 'Tres florecitas', en: 'three small flower prints', about: 'Un tulipán, una lavanda y un girasol.', category: 'decor', price: 36, tags: ['art', 'flowers'], rooms: ['cocina', 'pasillo', 'habitacion', 'sala'], style: 'jardin', set: 'muro-botanico', w: 138, h: 64, on: ['wall'] },
  { id: 'frame-catmoon', name: 'Gatito mirando la luna', en: 'cat looking at the moon', about: 'Le está contando su día.', category: 'decor', price: 30, tags: ['art', 'cat'], rooms: ['habitacion', 'estudio', 'altillo'], style: 'cuento', set: 'muro-luna', w: 66, h: 66, on: ['wall'] },
  { id: 'shelf-heart', name: 'Repisita de corazones', en: 'small white shelf with hearts', about: 'Para lo chiquito que más quieres.', category: 'decor', free: 1, price: 15, tags: ['wood'], rooms: ['habitacion', 'cocina', 'sala', 'bano'], style: 'cuento', w: 92, h: 27, on: ['wall'], surface: { y: 1, x0: 3, x1: 89, kind: 'shelf' } },
  { id: 'shelf-cubes', name: 'Repisas de cubos', en: 'three box shelves', about: 'Cada cosa en su cuadrito.', category: 'decor', price: 48, tags: ['wood'], rooms: ['sala', 'estudio', 'habitacion'], style: 'moderno', w: 118, h: 74, on: ['wall'] },
  { id: 'shelf-hive', name: 'Repisas de panal', en: 'honeycomb shelves', about: 'Con miel de verdad y una abejita.', category: 'decor', price: 52, tags: ['wood'], rooms: ['cocina', 'sala', 'taller'], style: 'jardin', w: 130, h: 98, on: ['wall'] },
  { id: 'hooks-keys', name: 'Casita de llaves', en: 'little house for the keys', about: 'Las tuyas y las mías, juntas.', category: 'decor', price: 14, tags: ['wood'], rooms: ['pasillo', 'cocina'], style: 'cuento', set: 'entrada-casa', w: 52, h: 66, on: ['wall'] },
  { id: 'hooks-branch', name: 'Rama con ganchitos', en: 'branch with hooks', about: 'La encontramos caminando.', category: 'decor', price: 22, tags: ['wood', 'clothes'], rooms: ['pasillo', 'habitacion', 'closet'], style: 'rustico', w: 112, h: 54, on: ['wall'] }
);

ITEMS.push(
  { id: 'clock-sunny', name: 'Reloj solecito', en: 'clock like a sun', about: 'Siempre marca hora de desayunar juntos.', category: 'decor', price: 44, tags: ['light'], rooms: ['cocina', 'sala', 'terraza'], style: 'mediterraneo', w: 76, h: 76, on: ['wall'], flip: false },
  { id: 'clock-cat', name: 'Reloj de gatito', en: 'cat clock with a tail that swings', about: 'Mueve la cola y los ojos. Te sigue.', category: 'decor', price: 56, tags: ['cat'], rooms: ['cocina', 'pasillo', 'estudio'], style: 'cuento', w: 46, h: 92, on: ['wall'], fps: 8, flip: false },
  { id: 'clock-log', name: 'Reloj de tronco', en: 'clock from a slice of wood', about: 'Cada anillo, un año. Cada hora, contigo.', category: 'decor', price: 36, tags: ['wood'], rooms: ['sala', 'pasillo', 'estudio'], style: 'cabana', w: 58, h: 62, on: ['wall'], flip: false },
  { id: 'mirror-moon', name: 'Espejo lunita', en: 'moon shaped mirror', about: 'La luna quería ver cómo te peinas.', category: 'decor', price: 58, tags: ['mirror'], rooms: ['habitacion', 'closet', 'bano'], style: 'cuento', set: 'muro-luna', w: 74, h: 80, on: ['wall'] },
  { id: 'mirror-window', name: 'Espejo de ventana', en: 'window shaped mirror', about: 'Una ventana que da hacia ti.', category: 'decor', price: 72, tags: ['mirror'], rooms: ['pasillo', 'sala', 'habitacion', 'closet'], style: 'clasico', w: 80, h: 116, on: ['wall'] },
  { id: 'banner-star', name: 'Estandarte de luna', en: 'cloth banner with a moon', about: 'Bandera oficial de esta casa.', category: 'decor', price: 28, tags: ['fabric'], rooms: ['habitacion', 'altillo', 'estudio'], style: 'cuento', set: 'muro-luna', w: 50, h: 100, on: ['wall'] },
  { id: 'garland-felt', name: 'Guirnalda de fieltro', en: 'felt garland', about: 'Cosida un domingo de lluvia.', category: 'decor', price: 20, tags: ['fabric'], rooms: ['habitacion', 'sala', 'altillo', 'taller'], style: 'nordico', w: 210, h: 38, on: ['wall', 'ceiling'] },
  { id: 'tapestry-forest', name: 'Tapiz del venado', en: 'woven forest with a deer', about: 'Se asoma cada tarde a la misma hora.', category: 'decor', price: 130, tags: ['fabric', 'big'], rooms: ['sala', 'habitacion', 'pasillo'], style: 'cabana', w: 132, h: 122, on: ['wall'] },
  { id: 'tapestry-sunmoon', name: 'Tapiz de sol y luna', en: 'tapestry with sun and moon', about: 'Se turnan, pero duermen juntos.', category: 'decor', price: 125, tags: ['fabric', 'big'], rooms: ['habitacion', 'sala', 'altillo', 'musica'], style: 'cuento', set: 'muro-luna', w: 116, h: 128, on: ['wall'] },
  { id: 'macrame', name: 'Macramé', en: 'knotted wall hanging', about: 'Nudo por nudo, con paciencia.', category: 'decor', price: 48, tags: ['fabric'], rooms: ['habitacion', 'sala', 'bano'], style: 'nordico', w: 84, h: 112, on: ['wall'] },
  { id: 'wreath-lavender', name: 'Corona de lavanda', en: 'lavender wreath', about: 'La puerta huele a siesta.', category: 'decor', price: 26, tags: ['flowers'], rooms: ['habitacion', 'bano', 'pasillo'], style: 'jardin', set: 'muro-botanico', w: 62, h: 68, on: ['wall'] },
  { id: 'wreath-autumn', name: 'Corona de otoño', en: 'autumn wreath', about: 'Hojas que se quedaron a cenar.', category: 'decor', price: 26, tags: ['green'], rooms: ['pasillo', 'sala', 'cocina'], style: 'cabana', w: 68, h: 68, on: ['wall'] },
  { id: 'flowers-dried', name: 'Ramitos secos', en: 'bunches of dried flowers', about: 'Todos los ramos, guardados de cabeza.', category: 'decor', free: 1, price: 18, tags: ['flowers'], rooms: ['cocina', 'taller', 'habitacion', 'invernadero'], style: 'rustico', set: 'muro-botanico', w: 124, h: 58, on: ['wall'] },
  { id: 'plates-garden', name: 'Platitos en la pared', en: 'painted plates on the wall', about: 'Demasiado bonitos para la sopa.', category: 'decor', price: 40, tags: ['kitchen'], rooms: ['cocina', 'pasillo', 'terraza'], style: 'mediterraneo', w: 124, h: 92, on: ['wall'] }
);

/* ---------- Small presents ---------- */
Object.assign(SETS, { 'detallitos': 'Detallitos' });
ITEMS.push(
  { id: 'mugs-pair', name: 'Tazas que se completan', en: 'two mugs that make one heart', about: 'Medio corazón cada quien, hasta juntarlas.', category: 'cozy', price: 20, tags: ['kitchen', 'love'], rooms: ['cocina', 'sala', 'habitacion'], style: 'cuento', set: 'detallitos', w: 57, h: 36, on: ['table', 'shelf'], fps: 5 },
  { id: 'mug-kitten', name: 'Taza de gatito', en: 'kitten mug', about: 'Ronronea si le pones chocolate.', category: 'cozy', free: 1, price: 9, tags: ['kitchen', 'cat'], rooms: ['cocina', 'estudio', 'sala'], style: 'cuento', set: 'detallitos', w: 34, h: 36, on: ['table', 'shelf'], fps: 5 },
  { id: 'pillow-cloudy', name: 'Cojín de nubecita', en: 'cloud pillow that smiles', about: 'Duerme mejor que nadie, y se le nota.', category: 'cozy', price: 18, tags: ['fabric', 'pillow'], rooms: ['habitacion', 'sala'], style: 'cuento', w: 66, h: 42, on: ['seat', 'floor'] },
  { id: 'pillow-kitty', name: 'Cojín de gatito', en: 'cat pillow', about: 'El único que no te quita la cobija.', category: 'cozy', price: 18, tags: ['fabric', 'pillow', 'cat'], rooms: ['habitacion', 'sala', 'cine'], style: 'cuento', w: 54, h: 46, on: ['seat', 'floor'] },
  { id: 'drawing-house', name: 'Dibujo de una casita', en: 'crayon drawing of a house, framed', about: 'La casa, el sol y los dos. Lo importante.', category: 'cozy', price: 16, tags: ['art', 'love'], rooms: ['cocina', 'habitacion', 'estudio', 'pasillo'], style: 'cuento', set: 'detallitos', w: 66, h: 56, on: ['wall'] },
  { id: 'jar-notes', name: 'Frasco de razones', en: 'jar full of little notes', about: 'Saca una cuando haga falta.', category: 'cozy', price: 22, tags: ['love'], rooms: ['habitacion', 'estudio', 'cocina'], style: 'cuento', set: 'detallitos', w: 30, h: 38, on: ['table', 'shelf'] },
  { id: 'box-treasure', name: 'Cajita de tesoros', en: 'little box of keepsakes', about: 'Piedritas, boletos y un corazón doblado.', category: 'cozy', price: 26, tags: ['wood', 'love'], rooms: ['habitacion', 'altillo', 'closet'], style: 'vintage', set: 'detallitos', w: 44, h: 31, on: ['table', 'shelf'] },
  { id: 'letters-tied', name: 'Cartitas con listón', en: 'letters tied with a ribbon', about: 'Para leer despacio y otra vez.', category: 'cozy', price: 12, tags: ['love'], rooms: ['estudio', 'habitacion', 'altillo'], style: 'vintage', w: 46, h: 34, on: ['table', 'shelf'] },
  { id: 'cranes-paper', name: 'Grullitas de papel', en: 'paper cranes on threads', about: 'Un deseo por cada doblez.', category: 'cozy', price: 24, tags: ['art'], rooms: ['habitacion', 'estudio', 'taller'], style: 'nordico', w: 84, h: 56, on: ['ceiling', 'wall'], fps: 5 },
  { id: 'bouquet-felt', name: 'Ramito de fieltro', en: 'felt flowers in paper', about: 'No se marchita ni aunque quiera.', category: 'cozy', price: 15, tags: ['flowers', 'love'], rooms: ['habitacion', 'sala', 'taller'], style: 'jardin', w: 44, h: 54, on: ['table', 'shelf'] },
  /* ---------- Effects ---------- */
  { id: 'trail-dandelion', name: 'Estela de diente de león', en: 'dandelion seeds behind the cursor', about: 'Pide un deseo y mueve la mano.', category: 'effects', kind: 'trail', price: 30, tags: ['trail', 'flowers'], style: 'jardin', most: 1, trail: { glyphs: '✻✼*⁘·', colors: ['#fffdf2', '#f0f4e4', '#dfe8d0', '#fff0c8'], life: [1.4, 2.8], rate: 0.34, gravity: -2.2, drift: 16, spread: 2.6, glow: 0.35 } },
  { id: 'trail-bubbles', name: 'Estela de burbujas', en: 'bubbles behind the cursor', about: 'Suben, brillan y hacen plop.', category: 'effects', kind: 'trail', price: 30, tags: ['trail'], style: 'playa', most: 1, trail: { glyphs: '◯○°•·', colors: ['#a8e4ff', '#d8f6ff', '#ffc8e8', '#c8d0ff', '#fff4d0'], life: [1.1, 2.3], rate: 0.34, gravity: -6, drift: 12, spread: 3, glow: 0.4 } },
  { id: 'glow-sunbeam', name: 'Polvito de sol', en: 'dust in the sunlight', about: 'Flota despacio, como los domingos.', category: 'effects', kind: 'glow', price: 40, tags: ['light', 'cabin'], style: 'cabana', most: 1, glow: { colors: ['#fff6dc', '#ffe6b0', '#ffffff'], glyphs: '·∙.•', amount: 80, speed: 2.4, rise: 0.12, blink: 0.25 } },
  { id: 'glow-lamps', name: 'Burbujitas de luz', en: 'soft round lights', about: 'Como lámparas chiquitas que se sueltan.', category: 'effects', kind: 'glow', price: 50, tags: ['light', 'cabin'], style: 'cuento', most: 1, glow: { colors: ['#ffcf8a', '#ffb0a0', '#ffe8b8', '#f8c4e0'], glyphs: '●○•◌', amount: 46, speed: 4, rise: 0.4, blink: 0.6 } },
  { id: 'frost-garden', name: 'Escarcha de flores', en: 'ice flowers on the window', about: 'Un jardín que solo crece con frío.', category: 'effects', kind: 'frost', price: 38, tags: ['winter', 'cabin', 'flowers'], style: 'nordico', most: 1, w: 130, h: 130 },
  { id: 'fire-honey', name: 'Fuego de miel', en: 'honey coloured fire', about: 'Dorado, lento y dulce.', category: 'effects', kind: 'fire', price: 55, tags: ['fire', 'cabin'], style: 'cabana', most: 1, fire: { colors: ['#8a3f12', '#f09a24', '#ffd45e', '#fffbe0'], light: '#ffc46a' } }
);
