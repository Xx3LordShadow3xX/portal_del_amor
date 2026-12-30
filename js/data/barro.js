/* ========================================
   DATA / BARRO
   Everything of the pottery workshop that is words or numbers: what can be made, of which clay, with which
   colours and glazes, the steps, what is in the shop, who asks for what, and what he says.
   Used by js/game/barro/ (barro.js, piece.js, steps.js, notes.js).

     line      the outline to follow: [how wide, how high] from the foot to the rim. 1 is about as wide as the ball of clay
     wall      how thick                   hand: built without the wheel      flat: a wall that may lie down
     more      what comes after the wheel: asa (a handle), asas (two), pico (a spout), tapa (a lid), orejas, hueco, hocico, patas
     cost      in chispitas; 0: hers from the beginning.   at: after how many finished pieces it is there
     clay      raw, dry and fired colour, speck: grains in it
     glaze     raw: as it is in the bucket, c: fired, thin: where it is thin and over edges, pool: where it gathers,
               run: how far it runs 0..3, shine 0..1, cover: how much of what lies under it is hidden, fx: what can happen
   ======================================== */

const BARRO = {
  steps: [
    { id: 'center', name: 'Céntralo', how: 'Tócalo y quédate quietecita' },
    { id: 'open', name: 'Ábrelo', how: 'Hunde el centro y llévalo hacia afuera' },
    { id: 'pull', name: 'Sube las paredes', how: 'Toca abajo y sube despacio' },
    { id: 'shape', name: 'Dale forma', how: 'Hacia afuera o hacia adentro, como quieras' }
  ],
  act: { center: ['Centrar', 'O tócalo y no te muevas'], open: ['Abrir', 'O húndelo tú por el centro'], pull: ['Subir', 'O toca la pared abajo y sube'], shape: ['Subir otro poquito', 'O dale forma tú misma'] },
  wheel: [['Quieto', 0], ['Suave', 0.75], ['Rápido', 1.5]],
  first: 'Bienvenida a mi taller. Bueno, a nuestro taller. Ese barro lleva rato esperándote.',
  open: ['Volviste. El torno ya te estaba extrañando.', 'Listo el barro, listo el torno, y yo listo para mirarte.', 'Ponte cómoda, que hoy nos ensuciamos.'],
  center: 'Baila torcido, ¿ves? Tócalo y no te muevas. Él solito se calma.',
  still: ['Eso, quietecita. Mira cómo se va calmando.', 'Tú quieta, y el barro es el que se mueve.'],
  restless: 'Más quieta. Que el barro te siga a ti, no tú a él.',
  cone: 'Qué chévere, le hiciste un cono. Ahora bájalo otra vez, eso también lo centra.',
  centered: 'Centrado. Míralo: ni un brinco. Ahora húndelo, justo en el corazón.',
  tall: 'Está muy alto para abrirlo. Bájalo un poquito primero.',
  floor: 'Hasta ahí, que ese es el piso. Ahora llévalo hacia afuera.',
  opened: 'Ya tiene cara de taza. Ahora toca la pared abajo y sube, despacito.',
  pulled: ['Mira cómo creció. Una pasada más y le gana al florero de la sala.', 'El barro sube detrás de ti. Eres una dura.', 'Ay, qué paredes tan bonitas.'],
  shape: 'Ahora sí, es todo tuyo. Hacia afuera se abre, hacia adentro se cierra.',
  wide: ['Eso ya parece un tazón de sopa. Me gusta para dónde va.', 'Se abre como una rosa.'],
  neck: ['Qué cinturita. Así, suavecito.', 'Eso ya va para florero.'],
  thin: 'Uy, ahí está delgadito. Suéltalo un momentico y vuelve suave.',
  drop: ['¡Lo tengo, lo tengo! Se quiso acostar. Súbelo otra vez, que no pasó nada.', 'Se nos desmayó el florero. Ya lo desperté, dale de nuevo.', '¡Epa! Ese quería ser plato. Tranquila, aquí está enterito.'],
  slow: 'Con el torno quieto no se deja. Ponlo a girar.',
  sponge: 'Con la esponja queda suavecito. Tus dedos se borran, pero yo sé que estuvieron ahí.',
  again: 'Otra bola, recién amasada. La hice con cariño, por eso está torcida.',
  gift: 'Debajo del arco armé algo para ti. Está ahí abajo, tapado con una telita.',
  quiet: ['Tienes barro en la nariz. No, no te lo quites.', 'Yo podría mirarte hacer esto toda la tarde.', 'La primera que hice yo se la comió el horno. De la pena, digo yo.', 'Huele a lluvia, ¿cierto? Es el barro.'],

  /* ---------- What can be made ---------- */

  things: [
    { id: 'cuenquito', name: 'Cuenquito', fem: 0, wall: 0.17, line: [[0.56, 0], [0.82, 0.18], [1.12, 0.5], [1.32, 0.95], [1.38, 1.22]], about: 'El primero de todos. Cabe en las dos manos.', tech: 'abrir' },
    { id: 'plato', name: 'Plato', fem: 0, wall: 0.18, flat: 1, line: [[1.08, 0], [1.36, 0.1], [1.7, 0.27], [2, 0.5]], about: 'Bajito y ancho. El secreto es apretar bien el piso.', tech: 'plano' },
    { id: 'pocillo', name: 'Pocillo', fem: 0, wall: 0.15, line: [[0.74, 0], [0.84, 0.14], [0.87, 0.6], [0.87, 1.2], [0.91, 1.62]], more: ['asa'], about: 'Para el tinto de la mañana. Lleva asa.', tech: 'asa' },
    { id: 'florero', name: 'Florero', fem: 0, wall: 0.15, line: [[0.62, 0], [0.9, 0.38], [1.06, 0.95], [0.9, 1.6], [0.52, 2.12], [0.43, 2.46], [0.56, 2.76]], about: 'Barriga ancha y cuello angosto. El barro se cierra de a poquitos.', tech: 'cuello' },
    { id: 'matera', name: 'Matera', fem: 1, wall: 0.21, line: [[0.74, 0], [0.86, 0.5], [1, 1.15], [1.1, 1.66], [1.18, 1.86]], more: ['hueco'], about: 'Pared gruesa y un hueco abajo, para que a la planta no se le mojen los pies.', tech: 'hueco' },
    { id: 'tetera', name: 'Tetera', fem: 1, wall: 0.15, line: [[0.72, 0], [1.04, 0.34], [1.2, 0.86], [1.04, 1.34], [0.66, 1.6]], more: ['pico', 'asa', 'tapa'], about: 'Pico, asa y tapa. La graduación, digamos.', tech: 'pico' },
    { id: 'gato', name: 'Pocillo de gato', fem: 0, wall: 0.2, hand: 1, line: [[0.62, 0], [0.86, 0.3], [0.94, 0.8], [0.9, 1.26]], more: ['orejas'], about: 'Sin torno, a puro pellizco. Tiene orejas y opiniones.', tech: 'pellizco' },

    { id: 'velita', name: 'Portavelas', fem: 0, wall: 0.17, cost: 6, line: [[0.7, 0], [0.98, 0.2], [1.02, 0.6], [0.8, 0.92]], about: 'Para una velita y una conversación larga.' },
    { id: 'sopa', name: 'Tazón de sopa', fem: 0, wall: 0.17, cost: 6, line: [[0.62, 0], [0.98, 0.16], [1.26, 0.55], [1.32, 1.12]], more: ['asas'], about: 'Dos asas, para agarrarlo como se agarra una sopa.' },
    { id: 'huella', name: 'Plato de mascota', fem: 0, wall: 0.2, cost: 8, line: [[1.42, 0], [1.36, 0.3], [1.18, 0.72]], about: 'Más ancho abajo que arriba. No se voltea ni con ganas.' },
    { id: 'pinceles', name: 'Vaso para pinceles', fem: 0, wall: 0.16, cost: 6, line: [[0.8, 0], [0.84, 0.3], [0.82, 1.2], [0.86, 2]], about: 'Derechito y alto. Para pinceles, lápices o cucharas.' },
    { id: 'azucarera', name: 'Azucarera', fem: 1, wall: 0.16, cost: 9, line: [[0.64, 0], [0.96, 0.3], [1.04, 0.72], [0.8, 1.1]], more: ['asas', 'tapa'], about: 'Con tapa, porque ya sabemos quién se la come a cucharadas.' },
    { id: 'jarrita', name: 'Jarrita de leche', fem: 1, wall: 0.15, cost: 9, line: [[0.66, 0], [0.92, 0.36], [0.94, 0.8], [0.7, 1.3], [0.76, 1.66]], more: ['pico', 'asa'], about: 'Chiquita y barrigona. Sirve la leche sin gotear, casi siempre.' },
    { id: 'copa', name: 'Copita', fem: 1, wall: 0.17, cost: 10, line: [[0.66, 0], [0.42, 0.24], [0.34, 0.54], [0.62, 0.86], [0.78, 1.3], [0.78, 1.58]], about: 'Un pie, una cintura y una copa. Tres cosas en una.' },
    { id: 'cazuela', name: 'Cazuela', fem: 1, wall: 0.2, cost: 10, line: [[0.92, 0], [1.28, 0.22], [1.4, 0.6], [1.34, 0.95]], more: ['asas', 'tapa'], about: 'Para fríjoles, para ajiaco, para que huela a domingo.' },
    { id: 'botella', name: 'Botella', fem: 1, wall: 0.15, cost: 12, line: [[0.72, 0], [0.98, 0.3], [1, 1], [0.84, 1.55], [0.4, 1.95], [0.3, 2.4], [0.4, 2.72]], about: 'El cuello más angosto que hay. Con calma.' },
    { id: 'mantequillera', name: 'Mantequillera', fem: 1, wall: 0.18, cost: 12, flat: 1, line: [[1.1, 0], [1.4, 0.12], [1.66, 0.3]], more: ['campana'], about: 'Un platico con su campana encima. La mantequilla vive ahí como una reina.' },
    { id: 'alcancia', name: 'Alcancía de marranito', fem: 1, wall: 0.16, cost: 14, line: [[0.62, 0], [1.06, 0.4], [1.2, 0.95], [0.92, 1.46], [0.36, 1.7]], more: ['hocico', 'orejas', 'patas'], about: 'Para ahorrar para el viaje. El marranito no pregunta.' },
    { id: 'campanita', name: 'Campanita de viento', fem: 1, wall: 0.15, cost: 12, hang: 1, line: [[0.34, 0], [0.52, 0.14], [0.66, 0.6], [0.78, 1.1], [1.04, 1.46]], more: ['hueco'], about: 'Se hace al revés y se cuelga de cabeza. Suena cuando pasa el viento.' },
    { id: 'jarron', name: 'Jarrón grande', fem: 0, wall: 0.17, cost: 16, line: [[0.76, 0], [1.16, 0.5], [1.34, 1.2], [1.18, 1.95], [0.74, 2.5], [0.66, 2.8], [0.86, 3.1]], about: 'El grande de la familia. Hay que ponerse de pie para hacerlo.' }
  ],
  free: { id: 'libre', name: 'A tu manera', fem: 0, wall: 0.16, line: null, about: 'Sin dibujo que seguir. Lo que salga, sale.' },

  /* ---------- Of what ---------- */

  clays: [
    { id: 'rojo', name: 'Barro rojo', cost: 0, raw: '#b0553a', dry: '#cf8a68', fired: '#c4603c', about: 'El de toda la vida. Calientico.' },
    { id: 'blanco', name: 'Barro blanco', cost: 0, raw: '#b8a694', dry: '#dccfbf', fired: '#f0e2cc', about: 'Los colores se ven más claros encima.' },
    { id: 'pecas', name: 'Barro con pecas', cost: 8, raw: '#a88a70', dry: '#d2bca2', fired: '#e2c8a4', speck: 1, about: 'Le salen puntitos en el horno. Como el cielo por la noche.' },
    { id: 'negro', name: 'Barro negro', cost: 12, raw: '#43383c', dry: '#7a6c6c', fired: '#3a2f34', about: 'Oscuro y elegante. Los esmaltes claros le brillan encima.' },
    { id: 'miel', name: 'Barro miel', cost: 8, raw: '#a8703c', dry: '#d0a272', fired: '#d99a58', speck: 0.3, about: 'Del color del pan tostado.' },
    { id: 'porcelana', name: 'Porcelana', cost: 18, raw: '#c4bcb8', dry: '#e8e2dc', fired: '#fbf6ee', about: 'Finita y blanca blanquísima. Es la más consentida.' }
  ],
  // Coloured clay, painted on before the first fire
  slips: [
    { id: 'crema', name: 'Crema', raw: '#e6d8c0', fired: '#fff0d4', cost: 0 }, { id: 'rosa', name: 'Rosado', raw: '#cf9a98', fired: '#ee8ea2', cost: 0 }, { id: 'azul', name: 'Azul', raw: '#7a88a8', fired: '#3c5cb0', cost: 0 }, { id: 'verde', name: 'Verde', raw: '#8c9a7c', fired: '#4f8a58', cost: 0 }, { id: 'tinta', name: 'Tinta', raw: '#4c4448', fired: '#2c2230', cost: 0 },
    { id: 'amarillo', name: 'Amarillo', raw: '#cdb070', fired: '#f4be44', cost: 4 }, { id: 'coral', name: 'Coral', raw: '#c47c62', fired: '#f0684c', cost: 4 }, { id: 'lila', name: 'Lila', raw: '#a294ac', fired: '#a884d0', cost: 5 }, { id: 'cielo', name: 'Cielo', raw: '#9cb0b8', fired: '#84c4e4', cost: 5 }, { id: 'vino', name: 'Vino', raw: '#84545c', fired: '#8c2444', cost: 5 }
  ],
  glazes: [
    { id: 'claro', name: 'Transparente', cost: 0, raw: '#ece6e2', c: '#fffaf0', thin: '#fffaf0', pool: '#e8f0e4', run: 0.6, shine: 1, cover: 0.06, about: 'No tapa nada: hace brillar lo que pintaste.' },
    { id: 'leche', name: 'Leche', cost: 0, raw: '#efe8e4', c: '#fbf3e4', thin: '#e2b48e', pool: '#fffdf6', run: 0.8, shine: 0.8, cover: 0.94, about: 'Blanco suave. En los bordes se pone delgadito y asoma el barro.' },
    { id: 'mar', name: 'Mar', cost: 0, raw: '#c8d0cc', c: '#3f9c9c', thin: '#a8784c', pool: '#1c5a78', run: 1.6, shine: 0.95, cover: 0.93, about: 'En el balde es gris. En el horno se acuerda del mar.' },
    { id: 'miel', name: 'Miel', cost: 0, raw: '#dccab4', c: '#d08a34', thin: '#f0c070', pool: '#7c3c14', run: 1.8, shine: 1, cover: 0.82, about: 'Se escurre como la de verdad y se junta abajo.' },
    { id: 'rosa', name: 'Rosa vieja', cost: 6, raw: '#dcccd0', c: '#dc7c94', thin: '#f4d4c4', pool: '#a83c60', run: 0.9, shine: 0.7, cover: 0.95, about: 'Del color de las flores que nos quedan guardadas.' },
    { id: 'noche', name: 'Noche', cost: 8, raw: '#c0bcc8', c: '#2c3c84', thin: '#8c6a84', pool: '#101a44', run: 1.4, shine: 1, cover: 0.97, fx: 'estrellas', about: 'Azul hondo. A veces le salen estrellas.' },
    { id: 'musgo', name: 'Musgo', cost: 6, raw: '#ccd0bc', c: '#6c8c4c', thin: '#c4a45c', pool: '#2c5434', run: 1.2, shine: 0.45, cover: 0.95, about: 'Verde de piedra mojada. Casi no brilla.' },
    { id: 'celadon', name: 'Celadón', cost: 10, raw: '#d8dcd4', c: '#a4ccb0', thin: '#e4ecd8', pool: '#5c9c88', run: 0.8, shine: 1, cover: 0.72, fx: 'craquelado', about: 'Verde agua, muy antiguo. Se junta en lo que talles y lo dibuja.' },
    { id: 'cobre', name: 'Rojo cobre', cost: 12, raw: '#c4ccc4', c: '#b02c34', thin: '#e8d8c4', pool: '#5c1024', run: 1.7, shine: 1, cover: 0.96, about: 'El más caprichoso. Entra verde y sale rojo.' },
    { id: 'nieve', name: 'Nieve', cost: 8, raw: '#f0eeee', c: '#f6f4f6', thin: '#c4a48c', pool: '#ffffff', run: 0.3, shine: 0.25, cover: 1, about: 'Grueso y mate. Parece que hubiera nevado encima.' },
    { id: 'tigre', name: 'Tigre', cost: 10, raw: '#d0b8a4', c: '#a44c1c', thin: '#e8a044', pool: '#38140c', run: 2.4, shine: 1, cover: 0.95, about: 'Se escurre en rayas. Cada una por su lado.' },
    { id: 'lavanda', name: 'Lavanda', cost: 8, raw: '#d8d0dc', c: '#a894d0', thin: '#e4c8c0', pool: '#6454a4', run: 1.1, shine: 0.8, cover: 0.94, about: 'Suavecito, como antes de dormir.' },
    { id: 'cristal', name: 'Flor de escarcha', cost: 16, raw: '#dcdcd4', c: '#bcd4dc', thin: '#ece0c8', pool: '#6c9cc0', run: 2, shine: 1, cover: 0.9, fx: 'cristales', about: 'Al enfriarse le crecen flores de cristal. Ninguna igual.' },
    { id: 'galaxia', name: 'Galaxia', cost: 16, raw: '#b8b0b8', c: '#4c3474', thin: '#d0788c', pool: '#1c1440', run: 1.9, shine: 1, cover: 0.97, fx: 'estrellas', about: 'Morado por aquí, rosado por allá. Uno se queda mirando.' }
  ],
  luck: { estrellas: ['Con estrellas', 'Le salieron estrellas en el fuego.'], craquelado: ['Craquelado', 'Se le hizo una red finita, como hielo que canta.'], cristales: ['Flores de escarcha', 'Le crecieron flores de cristal.'], oro: ['Beso de oro', 'El fuego le dejó una vetica de oro.'], corazon: ['Un corazón', 'Mira bien: el esmalte dibujó un corazón solito.'] },
  stamps: [{ id: 'corazon', name: 'Corazón', cost: 0 }, { id: 'huellita', name: 'Huellita', cost: 0 }, { id: 'flor', name: 'Flor', cost: 0 }, { id: 'carita', name: 'Carita de gato', cost: 0 }, { id: 'estrella', name: 'Estrella', cost: 3 }, { id: 'hoja', name: 'Hoja', cost: 3 }, { id: 'luna', name: 'Luna', cost: 4 }, { id: 'ola', name: 'Olas', cost: 4 }, { id: 'sol', name: 'Sol', cost: 4 }, { id: 'espiral', name: 'Espiral', cost: 4 }],
  brushes: [{ id: 'fino', name: 'Fino', r: 1.2, cost: 0 }, { id: 'medio', name: 'Medio', r: 2.6, cost: 0 }, { id: 'ancho', name: 'Ancho', r: 5, cost: 0 }, { id: 'abanico', name: 'Abanico', r: 6, fan: 1, cost: 6 }, { id: 'esponjita', name: 'Esponjita', r: 5, dab: 1, cost: 5 }],
  wheels: [{ id: 'metal', name: 'Torno de metal', c: ['#4a3f4c', '#a29aa4', '#f3e8e4'], cost: 0 }, { id: 'madera', name: 'Torno de guayacán', c: ['#5a3018', '#b87c48', '#f0c890'], cost: 10 }, { id: 'rosa', name: 'Torno rosado', c: ['#7a3450', '#d88ca4', '#ffe0e4'], cost: 12 }, { id: 'noche', name: 'Torno de medianoche', c: ['#1c1c3c', '#545c94', '#c4ccf4'], cost: 14 }, { id: 'menta', name: 'Torno de menta', c: ['#2c5a50', '#84c4ac', '#e0f8e8'], cost: 14 }],
  aprons: [{ id: 'crudo', name: 'Delantal crudo', c: '#e0ccb0', cost: 0 }, { id: 'rosas', name: 'Delantal de rosas', c: '#d86c84', cost: 6 }, { id: 'mar', name: 'Delantal azul', c: '#5478b0', cost: 6 }, { id: 'oliva', name: 'Delantal oliva', c: '#7c9054', cost: 6 }],
  kilns: [{ id: 'gallito', name: 'Gallito de barro', about: 'Se para encima del horno y cree que manda.', cost: 8 }, { id: 'farolito', name: 'Farolito', about: 'Una lucecita al lado de la chimenea.', cost: 8 }, { id: 'banderines', name: 'Banderines', about: 'Como si siempre fuera día de fiesta.', cost: 10 }, { id: 'gatico', name: 'Gatico de la suerte', about: 'Saluda cada vez que sale algo bonito.', cost: 12 }],

  /* ---------- The steps ---------- */

  todo: {
    amasar: ['Amasar', 'Empuja hacia abajo y recógelo', 'Amasa tú'], center: ['Centrar', 'Tócalo y quédate quieta'], open: ['Abrir', 'Húndelo por el centro'], pull: ['Subir las paredes', 'De abajo hacia arriba'], shape: ['Dar forma', 'Sigue las cuentas'],
    borde: ['Suavizar el borde', 'Pasa la esponja por arriba'], alambre: ['Cortar la base', 'Desliza el alambre de lado a lado'], secar: ['Dejarlo orear', 'Abanícalo hasta que se aclare'], pie: ['Tornear el pie', 'Sigue la línea de una sola pasada'], hueco: ['Abrir el hueco', 'Empuja hacia abajo'],
    asa: ['Poner el asa', 'Jálala, y pégala arriba y abajo'], asas: ['Poner las asas', 'Una a cada lado'], pico: ['Poner el pico', 'Sácalo de la pared'], tapa: ['Ponerle la tapa', 'Llévala hasta la boca'], campana: ['Ponerle la campana', 'Llévala hasta el plato'], orejas: ['Ponerle las orejas', 'Una y luego la otra'], hocico: ['Ponerle el hocico', 'Llévalo a la barriga'], patas: ['Ponerle las patas', 'Una por una'],
    pellizcoA: ['Hundir el pulgar', 'Un hueco en el centro'], pellizcoB: ['Pellizcar la pared', 'Aprieta y dale la vuelta'],
    sellos: ['Sellos y tallado', 'Lo que quieras, o nada'], pintar: ['Pintar con engobe', 'Lo que quieras, o nada'], horno1: ['Primer fuego', 'Llévalo al horno'], esmaltar: ['Esmaltar', 'Sumérgelo o báñalo'], cargar: ['Al horno otra vez', 'Llévalo a la boca del horno'], quemar: ['El fuego grande', 'Leña hasta que se doble el cono del medio'], abrir: ['Abrir el horno', 'Corre la puerta']
  },
  // The first times he says what a step is for. Later only now and then
  why: {
    amasar: ['Amasar le saca el aire y lo deja parejo. Empújalo hacia abajo y recógelo, unas seis veces.'], center: ['Baila torcido, ¿ves? Tócalo y no te muevas. Él solito se calma.'], open: ['Ahora húndelo en el corazón, y llévalo hacia afuera. Abajo se deja un piso de un dedo.'], pull: ['Toca la pared abajo y sube despacito. Mejor tres pasadas suaves que una brava.'], shape: ['Las cuentas son el dibujo. Llévale la pared hasta ahí, y se van poniendo doradas.'],
    borde: ['El borde es lo que toca la boca. Pásale la esponja hasta que quede redondito.'], alambre: ['Está pegado al torno. Pasa el alambre por debajo, de un lado al otro, de una sola.'], secar: ['Hay que esperar a que quede como cuero: firme, pero que todavía se deje. Abanícalo.'], pie: ['Lo volteamos y le hacemos el pie. Baja por la línea de una sola pasada: sobra barro abajo.'], hueco: ['Por aquí sale el agua que la planta no se toma. Empuja derechito.'],
    asa: ['Primero la jalas para que quede larga y suave. Después la pegas arriba, le das la curva y la pegas abajo.'], asas: ['Una a cada lado. Arriba, la curva, y abajo.'], pico: ['Agárralo de la pared y sácalo hacia arriba. La punta tiene que quedar tan alta como el borde, o se bota el té.'], tapa: ['La tapa se hace del mismo barro, para que se encojan juntas.'], campana: ['La campana va encima, sin apretar.'], orejas: ['Se rayan, se les pone barbotina, que es el pegante del barro, y listo: orejas.'], hocico: ['El hocico va justo en el medio de la barriga.'], patas: ['Cuatro paticas, para que no ruede.'],
    pellizcoA: ['Este se hace sin torno. Hunde el pulgar en el centro, y deja piso.'], pellizcoB: ['Aprieta la pared y dale la vuelta, sin afán. Pellizcos chiquitos, todos iguales.'],
    sellos: ['Está como cuero: es el momento de los sellos y de tallar. Si lo quieres liso, así también está lindo.'], pintar: ['El engobe es barro con color. Si giras y dejas quieto el pincel, sale una banda perfecta.'], horno1: ['El primer fuego lo vuelve bizcocho: duro, y con sed de esmalte. Llévalo al horno, que ese lo cuido yo.'], esmaltar: ['El esmalte es vidrio que todavía no lo sabe. En el balde se ve gris: el color sale en el fuego.'], cargar: ['El pie va limpio, para que no se quede pegado. Al horno.'], quemar: ['Échale leña. Los tres conos se van doblando con el calor: cuando se incline el del medio, cerramos.'], abrir: ['Ya está frío. Ahora viene lo mejor: corre la puerta.']
  },
  techs: { abrir: 'Centrar y abrir', plano: 'Paredes acostadas', asa: 'Jalar un asa', cuello: 'Cerrar un cuello', hueco: 'Hueco de drenaje', pico: 'Pico y tapa', pellizco: 'Pellizco, sin torno', sellos: 'Sellos', tallar: 'Tallado', bandas: 'Bandas en el torno', pincel: 'Pincel libre', cera: 'Reserva con cera', plantilla: 'Plantillas', esgrafiado: 'Esgrafiado', sumergir: 'Esmalte por inmersión', banar: 'Esmalte bañado', doble: 'Dos esmaltes', cono: 'Fuego en su punto' },
  techAbout: { abrir: 'El barro se centra con manos quietas, no con fuerza. Después se hunde el centro y se deja un piso de un dedo.', plano: 'El piso se aprieta bien, del centro hacia afuera, para que no se raje ni se levante al secarse.', asa: 'Se jala con agua, de arriba hacia abajo, hasta que queda larga y pareja. Se pega rayando y con barbotina.', cuello: 'Se aprieta por fuera, de a poquitos y subiendo. Al cerrarse, la pared se engorda.', hueco: 'Se abre cuando está como cuero. Muy blando se deforma, muy seco se raja.', pico: 'La punta va tan alta como el borde. Adentro lleva huequitos, para que no se salgan las hojas.', pellizco: 'La técnica más vieja del mundo: el pulgar adentro, los dedos afuera, y vuelta tras vuelta.', sellos: 'Se hunden en el barro como cuero, con apoyo por dentro.', tallar: 'Una línea en el barro. El esmalte se junta en ella y la dibuja.', bandas: 'El pincel quieto y la pieza girando.', pincel: 'A mano alzada. Si tiembla, mejor.', cera: 'Donde hay cera, el esmalte no agarra, y queda el barro a la vista.', plantilla: 'Un papel recortado, y el color encima.', esgrafiado: 'Primero se pinta, y después se raya la pintura para que asome el barro.', sumergir: 'De cabeza y rápido: tres segundos bastan.', banar: 'El esmalte cae desde arriba y se escurre como quiere.', doble: 'Donde se encuentran dos esmaltes pasa algo que nadie sabe de antemano.', cono: 'Los conos se doblan cuando el calor hizo su trabajo. No miden solo los grados: miden también el tiempo.' },
  heat: [[0, 'Apenas prendido'], [480, 'Todavía oscuro'], [640, 'Rojo oscuro'], [780, 'Rojo cereza'], [930, 'Naranja'], [1080, 'Amarillo'], [1190, 'Casi blanco']],

  /* ---------- Who asks for what ----------
     k: which thing, glaze, clay, stamp: with that; who: only when she or he has arrived */

  asks: [
    { who: 'Yo', k: 'pocillo', text: 'Quiero un pocillo hecho por ti para el tinto. Con los otros no me sabe a nada.', thanks: 'Desde hoy el tinto sabe distinto. No es el café, es el pocillo.' },
    { who: 'cat', k: 'cuenquito', text: '{n} pide un cuenquito. No dice para qué. Se sienta al lado y mira.', thanks: 'Era para dormir adentro. No cabe. Está adentro.' },
    { who: 'pup', k: 'plato', text: '{n} necesita un plato que no se voltee. Los otros tres ya volaron.', thanks: 'Lo empujó tres veces y nada. {n} está ofendida y feliz.' },
    { who: 'Yo', k: 'matera', text: 'Hay una matica en la ventana que vive en un tarro. Hazle una casa.', thanks: 'La matica se enderezó apenas la pasé. Te lo juro.' },
    { who: 'luna', k: 'gato', text: '{n} posa de perfil desde hace media hora. Creo que quiere un pocillo con su cara.', thanks: 'Se miró un rato largo. Aprobado.' },
    { who: 'Yo', k: 'florero', text: 'Te quiero dar unas flores y no tengo dónde ponerlas. Es una pista.', thanks: 'Mira qué bonito quedó. Ahora me toca cumplir con las flores.' },
    { who: 'dog', k: 'huella', text: '{n} come como si se fuera a acabar el mundo. Necesita un plato ancho abajo.', thanks: '{n} lo dejó brillando. Eso es un sí.' },
    { who: 'Yo', glaze: 'mar', text: 'Hazme algo con el esmalte de mar. Para tener un pedacito de mar en la mesa.', thanks: 'Lo puse donde le da la luz. Se mueve, te lo juro.' },
    { who: 'saga', k: 'cuenquito', stamp: 'huellita', text: '{n} dejó una huella en el barro fresco y quedó linda. Haz un cuenquito con huellitas a propósito.', thanks: 'Ahora {n} cree que es artista. Quién le dice que no.' },
    { who: 'Yo', k: 'tetera', text: 'Hoy amanecí con ganas de tecito. Una tetera hecha por ti cura cualquier cosa, es ciencia.', thanks: 'El pico no gotea y yo tampoco. Me declaro curado.' },
    { who: 'Yo', stamp: 'corazon', text: 'Algo con un corazón. El que sea. Donde sea.', thanks: 'Lo encontré de una. Está en el lugar perfecto.' }
  ],

  /* ---------- More of what he says ---------- */

  home: ['¿Qué hacemos hoy? Yo ya tengo el agua lista.', 'El horno está tibio y el barro está blandito. Tú dirás.', 'Hay barro, hay tarde y estás tú. No falta nada.'],
  pick: 'Escoge. El que marques lo hacemos juntos, paso a paso.', clayPick: '¿De cuál barro?', done: ['Eso.', 'Quedó.', 'Qué manos.', 'Listo ese paso.', 'Así era.', 'De una.'], help: ['Va, este lo hago contigo.', 'Mira, así.', 'Yo te muestro.'],
  back: 'Lo dejo en el estante, tapado con un trapito húmedo. Te espera.', resume: 'Aquí está, tal como lo dejaste.', full: 'El estante de los que están a medias está lleno. ¿Terminamos uno, o volvemos bola el más viejo?', shelfFull: 'Ya no cabe una pieza más en el estante. Regalemos una.',
  match: ['Igualito al dibujo. Qué ojo.', 'Clavado. Ni con molde.', 'Las cuentas quedaron felices.'], near: ['Muy cerquita, y con carácter propio.', 'Casi igual, y más bonito así.'], far: ['Torcido y encantador. Así se sabe que es tuyo.', 'Eso no estaba en el dibujo. Me gusta más.'],
  tips: { out: 'Le falta barriga {w}: llévala un poquito hacia afuera.', in: 'Está ancho {w}: ciérralo un poquito.', up: 'Pide un poquito más de altura: una pasada de abajo hacia arriba.', down: 'Quedó alto. Bájale desde el borde, suavecito.' }, where: ['abajo', 'en la mitad', 'arriba'],
  bubble: ['Salió una burbuja. Esa en el horno hacía ¡pum!', 'Otra burbuja menos.'], kneaded: 'Quedó como para comérselo. No te lo comas.', cut: 'Salió enterito. Eso es pulso.', dry: 'Ahí está: como cuero.', trimmed: 'Mira ese pie. Ya se puede parar solo.', holed: 'Listo, por ahí respira.', fits: ['Cierra justo. Suena a cocina de abuela.', 'Ni le sobra ni le falta. Qué ojo tienes.'], joined: ['Quedó pegado para siempre.', 'Rayado, barbotina, y un apretoncito. Listo.'], lose: 'Acércalo a la pared y se pega.',
  bisque: 'Este fuego lo cuido yo. Tú descansa las manos.', bisqued: 'Ya es bizcocho. Tócalo: está rosado y tiene sed.', glazed: ['Se lo tomó de una.', 'Se ve gris, ya sé. Confía en el fuego.'], waxed: 'Donde hay cera no agarra el esmalte. Queda como una ventanita.', bare: 'Le falta esmalte. O déjalo así, a lo natural.',
  wood: ['Dale, otra leña.', 'Mira esas chispas.', 'Ya se siente en la cara.'], cone1: 'Se dobló el primer cono. Ya casi.', cone2: '¡Ese! Se inclinó el del medio. Cierra el horno.', cone3: 'Se nos fue la mano, y no pasa nada: el esmalte va a correr más.', shut: ['Ahora a esperar que se enfríe. Es la parte más difícil.', 'Nadie abre todavía. Ni tú. Ni yo. Bueno, una miradita no.'],
  early: 'Cerramos tempranito. Va a quedar más mate, muy bonito también.', perfect: 'En su punto. Los conos hicieron la venia.', opened: ['Ay… míralo.', 'No me lo esperaba así. Qué belleza.', 'El fuego también tiene buen gusto.'], lucky: '¡Mira lo que le hizo el fuego! Esto no se pide, se agradece.',
  named: 'Se llama {n}. Ya es de la familia.', house: 'Ya puede vivir en la casa. La pieza te espera en tu Inventario.', gone: 'Lo regalamos. A alguien le va a alegrar la mañana.', shop: 'Tócalo para verlo. Solo se compra con el botón.', bought: ['Buena elección.', 'Ya es tuyo. Estrenémoslo.'], poor: 'Faltan chispitas. Salen del horno, con cada pieza.', asked: 'Alguien te dejó un encargo.',
  paws: 'Alguien caminó por el barro fresco. Hay huellitas. Yo no las borraría.', undo: 'Borrado. Nadie vio nada.'
};
