/* ========================================
   FISH
   Who lives in the pond of Cerezos en Flor, the rods and floats, and what he says there.
   Nobody gets hurt: the hook has no point and everyone goes back into the water.

     peces     hours: 'dia tarde noche alba', the hours of the pond    rare: 1 often, 2 sometimes, 3 hardly ever, 4 the legend
               g: [least, most] grams   cm: [least, most]   pull: 0..1, how strong
               rod: only bites on this one   moon: only when the moon is (nearly) full   after: kinds she must know first
               eats: the baits and lures it likes   place, deep (0 top, 1 middle, 2 bottom), play (quieto, toques, lento):
               where and how it bites best. Nobody is ever shut out by a wrong one   fight: what it does on the line
     koi       the same; coat: how the theme paints them (js/themes/cherry-blossoms.js). home: always in the pond
     tesoros   things that lie at the bottom
     rods      ease: how gentle they are, 1 = the first. luck: more of the rare ones. pearls: what it costs, in perlitas
     floats    at: kinds she must know, or pearls: what it costs
     nets lines cloths toys   how her net, her line and the table look, and what floats on the pond. pearls: the price, once
     baits     at: kinds she must know. Prepared by hand at the box (js/game/fishing/bench.js), good for a few fish
     lures     made by hand, step by step, with materials for perlitas, once; they last for ever. c: three colours to choose from
     places    of the pond, x and y in parts of the window and of the water   deeps, plays: how they are called
     asks      what somebody would like: n of { kind, place, bait, hour, big (grams), cast (well aimed), card, play }
   How they look: js/game/fishing/art.js. Hearts: ECONOMY.fishing in js/data/economy.js.
   Never rename an id: her notebook is kept by it.
   ======================================== */

const FISH = {
  peces: [
    { id: 'sardinita', name: 'Sardinita', many: 'sardinitas', hours: 'dia alba', rare: 1, g: [12, 60], cm: [7, 15], pull: 0.05, eats: 'miga masa', place: 'puente', deep: 0, play: 'toques', fight: '', about: 'Nunca anda sola. Si sacas una, las otras se quedan esperándola.' },
    { id: 'mojarra', name: 'Mojarra', many: 'mojarras', hours: 'dia tarde', rare: 1, g: [180, 950], cm: [14, 32], pull: 0.25, eats: 'masa maiz', place: 'nenufares', deep: 1, play: 'toques', fight: 'corre', about: 'Se cree la dueña del estanque. Nadie le ha llevado la contraria.' },
    { id: 'trucha', name: 'Trucha arcoíris', many: 'truchas', hours: 'alba dia', rare: 1, g: [350, 3200], cm: [25, 62], pull: 0.45, eats: 'pluma gomita', place: 'torii', deep: 0, play: 'toques', fight: 'salta', about: 'Lleva el arcoíris puesto de lado, por si acaso llueve.' },
    { id: 'bocachico', name: 'Bocachico', many: 'bocachicos', hours: 'dia tarde', rare: 1, g: [300, 1700], cm: [20, 42], pull: 0.35, eats: 'masa miga', place: 'hondo', deep: 2, play: 'quieto', fight: 'corre', about: 'Vino de paseo desde el Magdalena y le gustaron los cerezos.' },
    { id: 'perca', name: 'Perca', many: 'percas', hours: 'tarde', rare: 1, g: [150, 1300], cm: [15, 38], pull: 0.35, eats: 'gomita cuchara', place: 'nenufares', deep: 1, play: 'lento', fight: 'cabecea', about: 'A rayas, como la pijama que tanto te gusta.' },
    { id: 'bagre', name: 'Bagre', many: 'bagres', hours: 'tarde noche', rare: 1, g: [900, 9500], cm: [40, 105], pull: 0.7, eats: 'gomita masa', place: 'hondo', deep: 2, play: 'quieto', fight: 'hunde corre', about: 'Con esos bigotes parece el señor de la tienda.' },
    { id: 'capitan', name: 'Capitán de la sabana', many: 'capitanes', hours: 'noche', rare: 1, g: [90, 800], cm: [14, 34], pull: 0.25, eats: 'gomita miga', place: 'puente', deep: 2, play: 'quieto', fight: 'hunde', about: 'Bogotano. Es el único que no se queja del agua fría.' },
    { id: 'ayu', name: 'Ayu', many: 'ayus', hours: 'alba', rare: 2, g: [50, 340], cm: [12, 30], pull: 0.3, eats: 'pluma', place: 'torii', deep: 0, play: 'lento', fight: 'corre', about: 'Huele a melón. En serio, acércate.' },
    { id: 'salmon', name: 'Salmón de los cerezos', many: 'salmones', hours: 'alba tarde', rare: 2, g: [900, 4600], cm: [40, 72], pull: 0.65, eats: 'cuchara pluma', place: 'torii', deep: 1, play: 'lento', fight: 'salta corre', about: 'Sube por el río cuando florecen los cerezos. Llegó a tiempo.' },
    { id: 'tucunare', name: 'Tucunaré', many: 'tucunarés', hours: 'dia', rare: 2, g: [800, 6500], cm: [32, 78], pull: 0.8, eats: 'pececito cuchara', place: 'cerezo', deep: 1, play: 'lento', fight: 'salta cabecea corre', about: 'Tiene un ojo pintado en la cola para que nadie sepa hacia dónde va.' },
    { id: 'cachama', name: 'Cachama', many: 'cachamas', hours: 'tarde', rare: 2, g: [1200, 14000], cm: [35, 92], pull: 0.85, eats: 'mora maiz', place: 'cerezo', deep: 1, play: 'quieto', fight: 'hunde corre cabecea', about: 'Redonda y tranquila. Cuando jala se le quita lo tranquila.' },
    { id: 'anguila', name: 'Anguila', many: 'anguilas', hours: 'noche', rare: 2, g: [250, 2600], cm: [40, 110], pull: 0.55, eats: 'gomita', place: 'puente', deep: 2, play: 'quieto', fight: 'enreda', about: 'Abrazarla es difícil. Lo intenté.' },
    { id: 'globito', name: 'Pez globito', many: 'globitos', hours: 'dia noche', rare: 2, g: [30, 260], cm: [6, 18], pull: 0.1, eats: 'maiz miga', place: 'nenufares', deep: 1, play: 'toques', fight: 'cabecea', about: 'Se infla cuando se asusta, y también cuando le dicen cosas lindas.' },
    { id: 'petalo', name: 'Pez pétalo', many: 'peces pétalo', hours: 'alba dia', rare: 3, g: [40, 280], cm: [10, 24], pull: 0.2, eats: 'petalito mora', place: 'cerezo', deep: 0, play: 'quieto', fight: 'corre', about: 'Se esconde entre las flores que caen. Llevas rato mirándolo sin saber.' },
    { id: 'ajolote', name: 'Ajolote', many: 'ajolotes', hours: 'noche', rare: 3, g: [60, 300], cm: [15, 32], pull: 0.15, eats: 'gomita masa', place: 'hondo', deep: 2, play: 'quieto', fight: 'enreda', about: 'No es un pez. Nadie se lo ha dicho y no vamos a ser nosotros.' },
    { id: 'farolito', name: 'Pez farolito', many: 'peces farolito', hours: 'noche', rare: 3, g: [120, 900], cm: [14, 36], pull: 0.4, rod: 'farol', eats: 'luciernaga', place: 'hondo', deep: 1, play: 'toques', fight: 'corre hunde', about: 'Lleva su propia luz. Solo se acerca a quien también lleve una.' },
    { id: 'pezluna', name: 'Pez de luna', many: 'peces de luna', hours: 'noche', rare: 3, g: [700, 4200], cm: [30, 66], pull: 0.6, moon: 1, eats: 'estrella', place: 'torii', deep: 0, play: 'quieto', fight: 'salta hunde', about: 'Sale cuando la luna está grande. Dicen que es un pedacito que se cayó.' },
    { id: 'abuelo', name: 'El abuelo del estanque', many: 'abuelos', hours: 'tarde noche', rare: 4, g: [15000, 32000], cm: [110, 160], pull: 1, after: 12, eats: 'pececito mora', place: 'hondo', deep: 2, play: 'lento', fight: 'hunde corre cabecea salta hunde', about: 'Lleva aquí más que el puente. Solo se deja ver de quien ya conoce a casi todos.' }
  ],
  koi: [
    { id: 'koi-kohaku', name: 'Kohaku', many: 'kohaku', coat: 'kohaku', home: 1, rare: 1, g: [1200, 9000], cm: [35, 78], pull: 0.5, eats: 'masa miga', place: 'nenufares', deep: 0, play: 'quieto', fight: 'corre', about: 'Blanca con manchas naranja. La más clásica, y ella lo sabe.' },
    { id: 'koi-ogon', name: 'Ogon', many: 'ogon', coat: 'ogon', home: 1, rare: 1, g: [1200, 9000], cm: [35, 75], pull: 0.5, eats: 'maiz masa', place: 'puente', deep: 1, play: 'quieto', fight: 'hunde', about: 'Toda de oro. No presume, pero pasa despacio.' },
    { id: 'koi-sanke', name: 'Sanke', many: 'sanke', coat: 'sanke', home: 1, rare: 1, g: [1200, 9500], cm: [35, 80], pull: 0.55, eats: 'miga maiz', place: 'cerezo', deep: 0, play: 'toques', fight: 'corre cabecea', about: 'Tres colores, y ninguno le queda mal.' },
    { id: 'koi-hi', name: 'Benigoi', many: 'benigoi', coat: 'hi', home: 1, rare: 1, g: [1000, 8000], cm: [32, 72], pull: 0.45, eats: 'mora masa', place: 'torii', deep: 1, play: 'lento', fight: 'corre', about: 'Naranja de la cabeza a la cola, como un atardecer con aletas.' },
    { id: 'koi-showa', name: 'Showa', many: 'showa', coat: 'showa', home: 1, rare: 1, g: [1300, 10000], cm: [36, 82], pull: 0.6, eats: 'masa gomita', place: 'hondo', deep: 1, play: 'quieto', fight: 'corre hunde', about: 'Negra, roja y blanca. Parece pintada con tinta.' },
    { id: 'koi-asagi', name: 'Asagi', many: 'asagi', coat: 'asagi', rare: 2, g: [1300, 9500], cm: [36, 80], pull: 0.55, eats: 'pluma miga', place: 'torii', deep: 0, play: 'toques', fight: 'corre cabecea', about: 'Azul por encima y naranja por los lados. Viene de visita y se va.' },
    { id: 'koi-tancho', name: 'Tancho', many: 'tancho', coat: 'tancho', rare: 3, g: [1500, 11000], cm: [38, 84], pull: 0.6, eats: 'estrella mora', place: 'cerezo', deep: 0, play: 'lento', fight: 'salta corre', about: 'Blanca con un solo círculo rojo en la frente, como el sol cuando se asoma.' },
    { id: 'koi-corazon', name: 'Koi del corazón', many: 'koi del corazón', coat: 'corazon', rare: 4, g: [2000, 12000], cm: [42, 88], pull: 0.65, after: 5, eats: 'corazoncito mora', place: 'nenufares', deep: 0, play: 'quieto', fight: 'corre salta', about: 'Nació con un corazón en la espalda. Vino a buscarte a ti.' }
  ],
  tesoros: [
    { id: 'botella', name: 'Botella con mensaje', about: 'Alguien la lanzó al agua con la esperanza de que la encontraras tú.' },
    { id: 'bota', name: 'Una bota', about: 'La izquierda. Llevo años buscándola.' },
    { id: 'patito', name: 'Patito de hule', about: 'Se escapó de la tina. Se veía muy orgulloso.' },
    { id: 'concha', name: 'Concha rosada', about: 'Si te la pones al oído se escucha el mar, y un poquito a Misi roncando.' },
    { id: 'moneda', name: 'Moneda de los deseos', about: 'Vale un deseo. Piénsalo y no me lo cuentes.' }
  ],

  rods: [
    { id: 'bambu', name: 'Caña de bambú', pearls: 0, ease: 1, luck: 1, about: 'La primera. Liviana y noble.' },
    { id: 'cerezo', name: 'Caña de cerezo', pearls: 8, ease: 0.82, luck: 1.8, about: 'Jala más suave y llama a los que casi no salen.' },
    { id: 'farol', name: 'Caña con farolito', pearls: 14, ease: 0.8, luck: 1.6, night: 2, about: 'Lleva una luz en la punta. De noche se acercan más.' },
    { id: 'luna', name: 'Caña de luna', pearls: 26, ease: 0.62, luck: 3, moon: 1, about: 'La más suave de todas. Para ella, todas las noches son de luna.' },
    { id: 'coral', name: 'Caña de coral', pearls: 18, ease: 0.66, luck: 1.3, about: 'Firme como ella sola. Con los grandes es la mejor.' },
    { id: 'nubes', name: 'Caña de nubes', pearls: 32, ease: 0.56, luck: 2.4, about: 'No pesa. Uno la suelta y se queda un ratico en el aire.' }
  ],

  baits: [
    { id: 'masa', name: 'Bolita de masa', at: 0, about: 'Harina, agua y paciencia. Le gusta a casi todo el mundo.' },
    { id: 'miga', name: 'Miga de pan', at: 0, about: 'Del pan de esta mañana. Misi vigiló que no faltara nada.' },
    { id: 'maiz', name: 'Granos de maíz', at: 2, about: 'Tres granos en fila, como un collar.' },
    { id: 'gomita', name: 'Gusanito de goma', at: 4, about: 'De gomita. Los de verdad se quedaron en el jardín, tranquilos.' },
    { id: 'mora', name: 'Mora', at: 7, about: 'Dulce y morada. Los que nadan bajo el cerezo la esperan.' }
  ],
  lures: [
    { id: 'pluma', name: 'Mosca de pluma', cost: 3, c: ['#e8604c', '#3f9c94', '#f0b83c'], about: 'Se posa en el agua como si pesara nada.', steps: 'prensa hilo:cola pluma:pluma2 hilo:cabeza corta gota' },
    { id: 'cuchara', name: 'Cucharilla brillante', cost: 5, c: ['#e8b84c', '#c8d4dc', '#ee9a84'], about: 'Gira, brilla y se deja mirar. Como tú cuando bailas.', steps: 'golpe pule pinta:raya cuentas pluma:argolla nudo' },
    { id: 'pececito', name: 'Pececito de madera', cost: 7, c: ['#4c9cc0', '#e8743c', '#8abf4c'], about: 'Tallado a mano. Los demás creen que es primo de alguien.', steps: 'lija pinta:lomo pinta:panza pluma:aletas ojos gota' },
    { id: 'petalito', name: 'Mosca de pétalos', cost: 8, c: ['#ffa8c6', '#fff0f4', '#c89af0'], about: 'Hecha con pétalos del cerezo. Solo los que ya se habían caído.', steps: 'prensa hilo:tallo petalos cuentas:centro gota' },
    { id: 'luciernaga', name: 'Luciérnaga', cost: 10, c: ['#ffe27a', '#9cf0a0', '#ffb46a'], about: 'Se carga con la luz del farol y alumbra toda la noche.', steps: 'prensa cuentas:cuerpo hilo:cintura pluma:alas ojos luz' },
    { id: 'estrella', name: 'Estrella de plata', cost: 12, c: ['#e4ecf8', '#ffe6a0', '#b8c8ff'], about: 'Una estrella chiquita para llamar a los que miran la luna.', steps: 'golpe:puntas lija:bordes pule luz:luna cuentas:cadena nudo' },
    { id: 'corazoncito', name: 'Corazoncito', cost: 15, c: ['#ee3a68', '#ff8ab0', '#b8285c'], about: 'Rojo, brillante y hecho por ti. Yo también habría picado.', steps: 'lija:corazon pinta:corazon pule:brillo pluma:lazo nudo gota' }
  ],
  places: [
    { id: 'nenufares', name: 'Entre los nenúfares', short: 'los nenúfares', x: 0.45, y: 0.36, rx: 0.12, ry: 0.2 },
    { id: 'torii', name: 'Al pie del torii', short: 'el torii', x: 0.7, y: 0.14, rx: 0.12, ry: 0.15 },
    { id: 'cerezo', name: 'Bajo el cerezo', short: 'el cerezo', x: 0.89, y: 0.42, rx: 0.1, ry: 0.28 },
    { id: 'hondo', name: 'En lo hondo', short: 'lo hondo', x: 0.62, y: 0.46, rx: 0.1, ry: 0.17 },
    { id: 'puente', name: 'A la sombra del puente', short: 'el puente', x: 0.46, y: 0.84, rx: 0.17, ry: 0.13 }
  ],
  deeps: ['Arriba', 'A media agua', 'En el fondo'], plays: { quieto: 'Que no se mueva', toques: 'Toquecitos', lento: 'Que se la lleven despacio' },
  asks: [
    { who: 'Misi', n: 2, kind: 'sardinita', text: 'Misi quiere conocer dos sardinitas. Solo conocerlas, prometió con una pata cruzada.', thanks: 'Las saludó desde lejos. Se portó mejor que yo.' },
    { who: 'Yo', n: 3, cast: 1, text: 'Quiero verte lanzar tres veces con el círculo bien chiquito. Es que te ves muy linda concentrada.', thanks: 'Tres perfectos. Yo no estaba mirando el agua, la verdad.' },
    { who: 'Haru', n: 2, card: 1, text: 'Haru está haciendo un censo del estanque. Necesita dos fichas completas, con peso y medida.', thanks: 'Las archivó por orden alfabético. No sé cómo.' },
    { who: 'Bambi', n: 1, kind: 'mojarra', text: 'Bambi oyó que la mojarra se cree la dueña del estanque. Quiere hablar con ella.', thanks: 'Hablaron. Ahora las dos se creen dueñas.' },
    { who: 'Saga', n: 3, place: 'nenufares', text: 'A Saga le gustan los que viven entre los nenúfares, porque son calladitos. ¿Le presentas tres?', thanks: 'No dijo nada, pero movió la cola tres veces.' },
    { who: 'Yo', n: 1, big: 2000, text: 'Apuesto un beso a que no sacas uno de más de dos kilos. Quiero perder.', thanks: 'Perdí. Qué felicidad. Pasa a cobrar.' },
    { who: 'Luna', n: 2, hour: 'noche', text: 'Luna duerme de día y se pierde todo. Quiere que le muestres dos de los que salen de noche.', thanks: 'Los miró con un solo ojo. Eso es mucho para ella.' },
    { who: 'Haru', n: 2, play: 'toques', text: 'Haru tiene una teoría sobre los toquecitos. Necesita dos peces que hayan picado así.', thanks: 'Teoría confirmada. Está insoportable.' },
    { who: 'Misi', n: 2, place: 'puente', text: 'Misi dice que debajo del puente vive alguien que le guiña el ojo. Averigua con dos.', thanks: 'No era ninguno de esos. La investigación sigue.' },
    { who: 'Yo', n: 1, kind: 'trucha', text: 'La trucha lleva el arcoíris puesto y quiero verlo de cerca contigo.', thanks: 'Siete colores, y el que más me gusta es el de tus ojos.' },
    { who: 'Bambi', n: 1, kind: 'bagre', text: 'Bambi vio un bigote en el agua y quedó preocupada. Muéstrale un bagre, para que se calme.', thanks: 'Ya no está preocupada. Ahora quiere bigotes.' },
    { who: 'Saga', n: 2, play: 'quieto', text: 'Saga cree que los mejores amigos llegan cuando uno se queda quieto. Dos que piquen así, por favor.', thanks: 'Tenía razón. Casi siempre tiene razón, y nunca lo dice.' },
    { who: 'Yo', n: 3, place: 'cerezo', text: 'Lanza tres veces bajo el cerezo, donde caen los pétalos, y muéstrame quién vive ahí.', thanks: 'Ya sé quién vive ahí. Todos preguntaron por ti.' },
    { who: 'Haru', n: 2, card: 1, text: 'Haru dice que al censo le faltan dos fichas. Ella no se equivoca con los números.', thanks: 'Ahora sí cuadra. Durmió tranquila.' },
    { who: 'Luna', n: 1, kind: 'capitan', text: 'Luna quiere conocer al Capitán de la sabana. Dice que los une el frío y la siesta.', thanks: 'Se cayeron bien. No hicieron nada juntos, que era el plan.' },
    { who: 'Misi', n: 1, big: 5000, text: 'Misi quiere ver uno que pese más que ella. Cinco kilos, para estar seguras.', thanks: 'Lo vio, se dio la vuelta y se fue con mucha dignidad.' }
  ],

  floats: [{ id: 'corcho', name: 'De corcho', at: 0 }, { id: 'pato', name: 'Patico', at: 4 }, { id: 'flor', name: 'Flor de cerezo', at: 8 }, { id: 'corazon', name: 'Corazón', at: 13 }, { id: 'misi', name: 'Misi', at: 19 },
    { id: 'hongo', name: 'Honguito', pearls: 4 }, { id: 'sandia', name: 'Sandía', pearls: 5 }, { id: 'estrellita', name: 'Estrella', pearls: 6 }, { id: 'ballena', name: 'Ballena', pearls: 8 }],
  // Only for the looks, all of it for perlitas. The first of each kind is there from the start
  nets: [{ id: 'cana', name: 'De caña', pearls: 0, c: ['#4a2a1c', '#b8824c', '#f0cc90'] }, { id: 'rosa', name: 'Rosada', pearls: 5, c: ['#8a2a50', '#f0789c', '#ffd0de'] }, { id: 'jade', name: 'De jade', pearls: 8, c: ['#1f5a4c', '#5cb894', '#c4f0d8'] }, { id: 'oro', name: 'Dorada', pearls: 14, c: ['#8a5a14', '#f0b83c', '#fff0a8'] }],
  lines: [{ id: 'blanco', name: 'Blanco', pearls: 0, c: ['#fff7e4'] }, { id: 'rosado', name: 'Rosado', pearls: 3, c: ['#ff8cb4'] }, { id: 'dorado', name: 'Dorado', pearls: 5, c: ['#ffd24c'] }, { id: 'menta', name: 'Menta', pearls: 5, c: ['#8cf0c4'] }, { id: 'arcoiris', name: 'Arcoíris', pearls: 12, c: ['#ff7a8c', '#ffb84c', '#fff07a', '#7ee89c', '#7ac4ff', '#c49aff'] }],
  cloths: [{ id: 'lino', name: 'Lino', pearls: 0, c: ['#ead8bc', '#ce5460'] }, { id: 'mar', name: 'Marinero', pearls: 5, c: ['#dfe8f0', '#3f6ea8'] }, { id: 'cerezo', name: 'Cerezo', pearls: 7, c: ['#fbdce4', '#d8486f'] }, { id: 'noche', name: 'Noche', pearls: 9, c: ['#4a4a78', '#f0d488'] }],
  toys: [
    { id: 'barquito', name: 'Barquito de papel', pearls: 5, about: 'Hecho con una carta que me dio pena mandarte.' }, { id: 'patitos', name: 'Familia de patitos', pearls: 9, about: 'La mamá adelante, tres detrás y uno distraído.' }, { id: 'velitas', name: 'Velitas flotantes', pearls: 12, about: 'De noche se prenden solas.' },
    { id: 'loto', name: 'Lotos rosados', pearls: 10, about: 'Cinco flores que se abren cuando llegas.' }, { id: 'tortuga', name: 'Tortuga', pearls: 16, about: 'Vive en su piedra. Saluda cada tanto, sin afán.' }, { id: 'cisnes', name: 'Pareja de cisnes', pearls: 24, about: 'Andan siempre juntos. Me recuerdan a alguien.' }
  ],
  hours: { dia: 'De día', tarde: 'Al atardecer', noche: 'De noche', alba: 'Al amanecer' }, rarity: ['', 'Se deja ver seguido', 'No sale todos los días', 'Casi nadie lo ha visto', 'De leyenda'],

  words: {
    first: 'Aquí pescamos sin lastimar a nadie: los conocemos, los anotamos y vuelven al agua.', open: ['Buenas, pescadora.', 'Está tranquilo el estanque hoy.', 'Te guardé el mejor puesto del puente.', 'Mira cuántas sombras hay.'],
    take: 'Toca el agua donde quieras lanzar. Cerca de una sombra es mejor.', wait: ['Ahora, paciencia y buena compañía.', 'Shh, que nos oyen.', 'Quietecita. Bueno, puedes respirar.', 'Aquí me quedo contigo lo que haga falta.'], near: ['Ahí viene una sombra…', 'Mira, le dio curiosidad.', 'No te muevas, viene uno.'], nibble: 'Está probando. Espera a que la boya se hunda.', early: 'Todavía no. Cuando se hunda de verdad, ahí sí.',
    bite: '¡Ahora! Toca el agua.', late: 'Se quedó con las ganas. Va a volver.', hold: 'Mira la barra de arriba: si dejas apretado, el corazón sube; si sueltas, baja. Que se quede en lo dorado.', strong: '¡Está jalando! Suelta un tantico.', go: 'Eso, ahora sí, tráelo.', slip: ['Se soltó. No pasa nada, sigue ahí abajo riéndose.', 'Casi. Ese vuelve, ya te conoció.', 'Se nos fue, pero quedó con curiosidad.'],
    fresh: ['¡Uno nuevo para el cuaderno!', '¡A ese no lo conocíamos!', 'Nuevo. Míralo bien antes de que se vaya.'], record: ['¡Es el más grande que has sacado de esos!', '¡Rompiste tu récord!'], again: ['Mira quién volvió.', 'Este ya te saluda.', 'Otra vez tú, qué gusto.'], big: '¡Está enorme! Ayúdame a sostenerlo.', legend: 'No puede ser. Es él. Existe de verdad.', koi: 'Es una de las koi del estanque. ¿Cómo quieres que se llame?', named: '¡Es {n}! Vino a saludarte.', find: ['Eso no es un pez.', 'Mira lo que había en el fondo.'],
    free: ['Chao, pescadito.', 'Que te vaya bien. Vuelve cuando quieras.', 'Listo, a su casa.', 'Se despidió con la cola.'], freeKoi: 'Chao, {n}. Nos vemos en el estanque.', visit: 'Mira, llegó una koi que no es de aquí.', hour: { dia: 'Ya es de día. Salen otros.', tarde: 'Se está poniendo el sol. Ahora salen otros.', noche: 'Se hizo de noche. Los de la noche son más misteriosos.', alba: 'Está amaneciendo. Esta es la hora de los madrugadores.' },
    idle: ['Misi pidió que le presentemos uno. Le dije que no.', 'Saga ladró una vez y espantó hasta a las nubes.', 'Me gusta este plan. No hacer nada, pero contigo.', 'Haru ya se sabe los nombres de todos.', 'Si te da frío, me avisas y te abrazo más.'], rods: 'Escoge con cuál pescamos hoy.', poor: 'Todavía no nos alcanza. Las perlitas salen de las fichas, los encargos y un buen pulso.', bought: ['Te queda perfecta.', 'Con esa se acercan hasta los tímidos.'], float: 'Hay una boya nueva: {n}. Está con las cañas.', wish: 'Pide un deseo. Yo ya pedí el mío y salió.',
    shiny: ['Quedó como el primer día.', 'Mira cómo brilla ahora.'], read: 'Mira lo que decía adentro.',
    shop: 'Todo esto se paga con perlitas, y las perlitas solo salen del agua.', toy: ['Mira cómo quedó el estanque.', 'Ahí se ve feliz.'], clean: 'Ni una vez se te salió de la zona. Qué pulso.',
    // The box, and what she makes there
    box: 'Esta es tu caja. Escoge qué ponemos en el anzuelo.', gone: 'Se comieron la carnada. Preparamos otra en un momento, o lanza y yo te pongo una.', mine: 'Yo te puse otra. Tú sigue.', ready: ['Listo. Con eso pican hasta los distraídos.', 'Quedó perfecta. Vamos al agua.'], made: ['Mira lo que hiciste con tus manos.', 'Eso quedó de vitrina, y es para pescar.'], lacks: 'Para esos materiales nos faltan perlitas. Salen de las fichas y de los encargos.', color: '¿De qué color la hacemos?', help: ['Te ayudo con esta parte.', 'Déjame, la hacemos juntos.'], good: ['Así.', 'Qué pulso.', 'Muy bien.', 'Eso va quedando.'], back: 'La dejamos aquí. Cuando quieras seguimos.',
    deep: ['Que nade arribita, cerca de la luz.', 'A media agua, donde pasa todo el mundo.', 'Hasta el fondo, con los misteriosos.'],
    // What her hands do on the water, each explained the first times
    aim: 'Deja apretado y mira el círculo: cuando esté chiquito, suelta.', perfect: ['¡Lance perfecto! Ni una gota.', 'Cayó como una pluma.', 'Así lanzan las que saben.'], look: 'Se acercó a mirar. A cada uno le gusta que la carnada se mueva distinto: quieta, con toquecitos, o llevándola despacio.',
    likes: { quieto: 'A este le gusta que no se mueva. Quietecita.', toques: 'A este le gustan los toquecitos. Toca cortico, varias veces.', lento: 'A este hay que llevársela despacio. Deja apretado un ratico.' },
    corre: ['¡Está corriendo! Sigue la zona, sin afán.', '¡Se va para un lado! Tú con ella.'], salta: ['¡Va a saltar! Suelta, suelta.', '¡Mira ese salto!'], hunde: ['Se quiere hundir. Deja apretado y súbelo.', 'Va para el fondo. ¡Jala!'], cabecea: ['Está diciendo que no con la cabeza. Toques corticos.', 'Sacude la cabeza. Con paciencia.'], enreda: ['Le está dando vueltas a la línea. Síguelo despacio.', 'Va y viene. Ve con él.'], neat: ['¡Justo a tiempo!', 'Qué reflejos.'],
    net: 'Ya casi. Pon la red debajo y toca cuando pase por ahí.', miss: ['Uy, casi. Espera a que vuelva a pasar.', 'Se corrió. Ya viene otra vez.'],
    card: 'Si quieres, le hacemos la ficha: lo medimos, lo pesamos y lo pintas en el cuaderno.', carded: ['Ficha completa. Haru estaría orgullosa.', 'Quedó en el cuaderno para siempre.'], ask: 'Alguien te dejó un encargo. Está en la tarjeta.',
    gift: 'Dejé una caña al borde del estanque. ¿Pescamos?', blank: 'Todavía no se conocen.'
  },
  // The names of the steps, and what he says at each: js/game/fishing/bench.js
  steps: {
    amasa: { t: 'Hacer la bolita', say: 'Dale vueltas a la masa con la palma hasta que quede redondita.' }, miga: { t: 'Apretar la miga', say: 'Aprieta el pan unas cuantas veces, para que no se deshaga en el agua.' }, lava: { t: 'Lavar la mora', say: 'Pásala por el agua, de un lado al otro.' },
    ensarta: { t: 'Poner la carnada', say: 'Ahora al anzuelo. No tiene punta, así que nadie se chuza.' }, hondura: { t: 'Poner la boya', say: 'Sube o baja la boya. Ahí se decide qué tan hondo llega la carnada.' },
    prensa: { t: 'Poner el anzuelo en la prensa', say: 'Lleva el anzuelo a la prensa y dale vueltas al tornillo hasta que apriete.' }, hilo: { t: 'Enrollar el hilo', say: 'Dale vueltas al hilo, una al lado de la otra.' }, cola: { t: 'Enrollar el hilo', say: 'Empieza por la cola: vueltas parejitas.' }, cabeza: { t: 'Hacer la cabeza', say: 'Otras vueltas adelante, para que la pluma no se vaya a pasear.' }, tallo: { t: 'Hacer el tallo', say: 'Hilo verde, vuelta y vuelta.' }, cintura: { t: 'Amarrar la cintura', say: 'Unas vueltas en la mitad, para que las alas tengan de dónde agarrarse.' },
    pluma2: { t: 'Poner las plumas', say: 'Una por una, sobre el hilo.' }, argolla: { t: 'Poner la argolla', say: 'La argolla arriba, y el anzuelo colgando abajo.' }, aletas: { t: 'Poner las aletas', say: 'Sin aletas nadie le va a creer.' }, alas: { t: 'Poner las alas', say: 'Las alas van a los lados. Con cuidado, que son finitas.' }, lazo: { t: 'Ponerle el lazo', say: 'Un lazo, porque es para alguien especial.' }, petalos: { t: 'Acomodar los pétalos', say: 'Cinco pétalos en ronda, como los del árbol.' },
    corta: { t: 'Cortar lo que sobra', say: 'Corta los hilitos donde están las rayas.' }, gota: { t: 'Barnizar', say: 'Una gota de barniz en cada punto, para que le dure la vida entera.' }, golpe: { t: 'Darle forma', say: 'Golpecitos con el martillo donde brilla. Suavecito.' }, puntas: { t: 'Sacarle las puntas', say: 'Un golpecito en cada punta y va saliendo la estrella.' },
    pule: { t: 'Sacarle brillo', say: 'Pásale el paño hasta que te veas la cara.' }, brillo: { t: 'Sacarle brillo', say: 'Con el paño, por todas partes, hasta que alumbre.' }, lija: { t: 'Lijar la madera', say: 'Con la lija, de un lado al otro, hasta que quede suave.' }, bordes: { t: 'Suavizar los bordes', say: 'Pasa la lija por el borde, que no raspe.' }, corazon: { t: 'Lijar el corazón', say: 'Redondito por los dos lados. Los corazones no tienen esquinas.' },
    raya: { t: 'Pintarle la raya', say: 'Una pasada de pincel, del color que escogiste.' }, lomo: { t: 'Pintar el lomo', say: 'Primero el lomo, con el color que escogiste.' }, panza: { t: 'Pintar las escamas', say: 'Y ahora las escamas, por toda la barriga.' }, pintacorazon: { t: 'Pintarlo', say: 'Todo, todo, sin dejar huecos.' },
    ojos: { t: 'Ponerle los ojos', say: 'Dos puntos y ya te está mirando.' }, cuentas: { t: 'Ensartar las cuentas', say: 'Las cuentas van entrando por el alambre, una detrás de otra.' }, centro: { t: 'Poner el centro', say: 'Las cuenticas del centro, como las de la flor.' }, cuerpo: { t: 'Armar el cuerpo', say: 'El cuerpo es de cuentas, de la más grande a la más chiquita.' }, cadena: { t: 'Armar la cadena', say: 'Tres perlitas en fila, y de ahí cuelga.' },
    luz: { t: 'Cargarla de luz', say: 'Arrímala al farol y déjala un ratico, hasta que alumbre sola.' }, luna: { t: 'Cargarla de luna', say: 'Arrímala a la luz y espera a que se llene.' }, nudo: { t: 'Hacer el nudo', say: 'Sigue los puntos con el hilo: por aquí, por allá, y aprieta.' },
    moja: { t: 'Mojarse las manos', say: 'Primero mójate las manos. A los peces les gusta el agua, no los dedos secos.' }, saca: { t: 'Quitarle el anzuelo', say: 'Sale fácil, por donde entró. Llévalo despacio por los puntos.' }, mide: { t: 'Medirlo', say: 'Estira el metro, de la nariz hasta la cola.' }, pesa: { t: 'Pesarlo', say: 'Acuéstalo en la hamaca de la balanza, y espera a que se quede quieta.' }, colorea: { t: 'Pintarlo en el cuaderno', say: 'Es la primera vez que se ven. Píntalo, para acordarnos.' }, suelta: { t: 'Soltarlo', say: 'Acompáñalo un poquito, de un lado al otro. Cuando se despierte, se va solo.' },
    limpia: { t: 'Limpiarlo', say: 'Tiene años de estanque encima. Pásale el paño.' }, corcho: { t: 'Sacar el corcho', say: 'Dale vueltas al corcho hasta que salga.' }, papel: { t: 'Abrir el mensaje', say: 'Jala el papel para abajo, que está enrollado.' }
  },
  // What the bottles say. Each one comes once before any comes again
  notes: ['Si encontraste esto, ganaste un abrazo. Se cobra hoy.', 'Navegué todo el estanque para decirte que estás muy linda.', 'Vale por una comida que cocino yo. Sin quejas del chef.', 'El que escribió esto está parado a tu lado haciéndose el sorprendido.', 'De todos los puentes del mundo, qué suerte haber coincidido en este.', 'Querida desconocida: ya no eres desconocida. Eres mi persona favorita.', 'Se busca: la risa que hiciste hace un momento. Recompensa: muchos besos.', 'Si algún día te sientes chiquita, acuérdate de que alguien te escribe en botellas.']
};
