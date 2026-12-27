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
