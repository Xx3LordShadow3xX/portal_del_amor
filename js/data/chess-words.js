/* ========================================
   DATA / CHESS WORDS
   What is said over the board. Every list can be shortened, lengthened and changed freely.
   He speaks now and then, never after every move, and nobody ever jokes about her mistakes.
   ======================================== */

const CHESS_WORDS = {
  hello: ['¿Una partidita?', 'Acomodé las piezas. Bueno, casi todas.', 'Te hice chocolate para que pienses calientita.', 'Hoy juego en serio. Un poquito.', 'Ven, mi vida, ya está puesto el tablero.'],
  back: ['Aquí dejamos la nuestra.', 'No moví nada, lo juro.', 'La cuidé mientras no estabas.'],
  start: ['Tú primero, preciosa.', 'Las claras salen primero. Tú tienes las claras.', 'Sin prisa, tenemos toda la tarde.'],
  startDark: ['Me tocó empezar. A ver…', 'Voy primero. Y luego tú, con calma.'],
  think: ['Mmm…', 'A ver, a ver…', 'Déjame ver bien esto.', 'Ay, qué buena está esta.'],
  took: ['Con permisito.', 'Esta me la llevo.', 'Perdón, perdón. Bueno, no tanto.', 'Me la guardo aquí conmigo.'],
  lost: ['¡Oye, esa era mía!', 'Ay. La quería mucho.', 'Me distraje viéndote.', 'Bien jugado, eh.', 'Tenía nombre, ¿sabes?'],
  lostQueen: ['¡Mi reina no! Bueno, la otra sigue enfrente de mí.', 'Se llevaron a mi reina. Mi reina se la llevó.'],
  check: ['Jaque, mi amor.', 'Jaque. Con cariño, pero jaque.', 'Ojito con tu rey: jaque.'],
  checked: ['Uy, jaque a mí.', 'Me tienes corriendo.', 'Mi rey dice que hola y que adiós.'],
  castle: ['Bien guardadito tu rey.', 'Ya se fue a su casita.'],
  idle: ['Tómate tu tiempo.', 'Aquí te espero, sin prisa.', '¿Más chocolate?', 'Te ves linda cuando piensas.'],
  win: ['¡Jaque mate! Me ganaste, y qué bonito.', '¡Jaque mate! Quiero la revancha y un beso.', 'Mate. Perdí la partida y estoy feliz, qué raro.'],
  loss: ['Jaque mate. Me la peleaste muchísimo.', 'Mate. Estuvo cerradísima, ¿otra?', 'Jaque mate, pero el chocolate lo hago yo.'],
  draw: { stalemate: 'Ahogado: nadie gana, nadie pierde. Empate.', fifty: 'Cincuenta jugadas sin capturas ni peones. Es empate.', three: 'Ya vimos esta posición tres veces. Empate.', material: 'Con lo que queda ya nadie puede dar mate. Empate.' },
  later: ['Aquí se queda, tal cual.', 'La seguimos cuando quieras.'],

  // Practising together. {mine} is a piece of his, {yours} one of hers
  wait: ['Espera, ¿viste {mine}?', 'Un segundito: mira {mine}.', 'Antes de seguir, mira {mine}.'],
  waitMate: 'Espera, ahí tengo un mate. Mira a tu rey.',
  help: { nudge: ['Fíjate en {yours}.', 'Yo miraría {yours}.'], mate: 'Hay un mate escondido por ahí.', square: 'Desde aquí sale algo bueno.', arrow: 'Mira, así.' },
  undone: ['Va de nuevo.', 'Aquí no pasó nada.'],

  // What he tells her while they play together (js/game/chess/coach.js)
  coach: {
    hello: ['Antes de empezar, lo importante: ganas si atrapas a mi rey, y pierdes si yo atrapo al tuyo. Lo demás ayuda a eso.', 'Mueves una, muevo una. Toca una pieza tuya y los puntitos te dicen a dónde puede ir.', 'Yo te voy contando qué hago y por qué. Si te enredas, «Pista». Si te arrepientes, «Regresar jugada». Aquí nadie tiene afán.'],
    go: 'Dale. Los peones de en medio son un buen comienzo.',
    // About her move
    check: ['¡Eso es jaque! Mi rey está en la mira, y tengo que salvarlo antes que cualquier otra cosa.', '¡Jaque otra vez! Vas buscando que no tenga salida.'],
    castle: 'Enroque. Tu rey quedó guardado y tu torre ya puede salir a trabajar.', promo: '¡Tu peón llegó hasta el fondo! Tremendo refuerzo.',
    took: { 1: 'Te llevaste un peón. Vale 1, pero todos cuentan.', 2: 'Te llevaste mi caballo. Vale 3, buen botín.', 3: 'Te llevaste mi alfil. Vale 3, y me duele.', 4: '¡Mi torre! Esa vale 5.', 5: '¡Mi reina! Vale 9. Ahora mandas tú en el tablero.' },
    centre: 'Muy bien: un peón al centro. Desde ahí estorba, y deja salir a los de atrás.', out: 'Eso, una pieza más en el juego. Las que se quedan en su casa no ayudan.', outToo: 'Ya salió también {yours}. Así se arma un buen equipo.', queen: 'Salió tu reina. Vale mucho, así que échale un ojo: todos la van a querer perseguir.',
    // His move gives check. {ways}: what can be done about it
    checked: 'Estás en jaque: {mine} mira a tu rey.', checkedAgain: 'Jaque con {mine}.', ways: ['quitar a tu rey', 'tapar con otra pieza', 'llevarte a quien lo ataca'], can: 'Aquí puedes {ways}.', only: 'Aquí la salida es {way}.',
    // Something of hers can be taken
    bare: ['Ojo: {mine} está mirando a {yours}, y ahí nadie cuida. Puedes quitarte, o poner a alguien que proteja.', 'Fíjate en la flecha: {mine} se podría llevar a {yours} gratis.'], worth: ['Mira la flecha: {mine} ataca a {yours}, que vale más. Ahí conviene quitarse.', 'Cuidado con {yours}: está en la mira de {mine}, y a mí me saldría muy barato.'],
    gift: ['Antes de mover, date una vuelta por el tablero: hay algo mío que nadie está cuidando.', 'Psst. Una pieza mía quedó solita. ¿La encuentras?', 'Pregúntate siempre: ¿puedo llevarme algo gratis? Hoy la respuesta te va a gustar.'],
    // At the beginning
    tipCentre: 'Un consejo: mueve uno de estos dos peones. Les abre la puerta a tu alfil y a tu reina.', tipOut: 'Ahora toca despertar a los demás. Estos caballos y alfiles siguen en su casa.', tipOut2: 'Todavía hay alguien dormido por aquí. Sácalo a pasear.', tipCastle: 'Ya puedes enrocar: mueve a tu rey dos casillas hacia la torre, y queda guardadito.',
    end: 'Ya casi no me queda nadie. Ahora se trata de encerrar a mi rey: jaque, y que no tenga a dónde ir.',
    // Why he went there: by piece
    why: { 1: 'Moví ese peón para hacerles espacio a los de atrás.', 2: 'Saqué mi caballo: desde ahí alcanza el centro del tablero.', 3: 'Puse mi alfil en una diagonal larga, para que mire lejos.', 4: 'Mi torre busca una columna vacía. Ahí es donde sirve.', castle: 'Yo también guardé a mi rey. Se llama enroque, y tú puedes hacer lo mismo.' },
    look: ['Truco para cada turno: primero mira qué ataca mi última jugada. Luego piensa la tuya.', 'Antes de soltar una pieza, pregúntate si alguien mío llega a esa casilla.', 'Busca tres cosas, en orden: jaques, piezas gratis, y luego lo demás.']
  },

  // At the lessons
  yes: ['Eso.', 'Exacto.', 'Así es.', 'Muy bien.', 'Perfecto, mi vida.', 'Eso es.'],
  almost: ['Esa se puede jugar, pero ahora practicamos otra. Lee otra vez, con calma.', 'Esa no es la que buscamos. Te la devuelvo.'],
  // She chose another piece for her pawn: it is allowed, and this is what it is good for
  crown: { 2: 'Un caballo, qué original. Se puede, y a veces hasta conviene, porque salta. Pero casi siempre es mejor la reina.', 3: 'Un alfil. Se puede. Eso sí, la reina camina igual que él y mucho más: casi siempre conviene ella.', 4: 'Una torre. Se puede, y es muy fuerte. La reina hace lo mismo y además va en diagonal: casi siempre conviene ella.' },
  punish: ['Mira lo que puede hacer {mine}.', 'Ojo con {mine}.'],
  stale: 'Así mi rey queda ahogado y es empate. Busca otra.',
  notMate: 'Es jaque, pero todavía me escapo.', nudge: 'Con calma. Mira otra vez.', together: 'Vamos juntos: sigue la flecha.',
  quick: 'Tres rapiditas, a ver.', quickYes: '¡Ya la tienes!', quickBack: 'Vamos otra vez con esto y seguimos.',
  ready: '¿La sientes tuya?', done: ['Ya es tuya. Lo estás haciendo increíble.', 'Listo, ya la sabes. Qué rápido.', 'Una más que ya sabes.'],
  again: 'Antes de lo nuevo, una rapidita.', askAgain: 'Va de nuevo.',

  // The way in: the lessons, one game together, and then everything
  path: { learn: 'Cuando te las sepas todas, jugamos juntos la primera.', count: 'Llevas {a} de {b}.', game: 'Ya te sabes todas las lecciones. ¿Jugamos la primera, los dos juntos?', gameNote: 'Nuestra primera partida, con pistas y sin afán', after: 'Gane quien gane, después de esta se abre todo lo demás.' },
  // His letters: the first time she sits down here, and after their first game together
  letters: {
    left: 'Te dejé algo en la mesa.', again: 'Leer mi carta otra vez',
    hello: { go: 'Enséñame', back: 'Guardarla', hint: 'Léela con calma. Aquí te espero.', lines: ['Mi vida, ¡bienvenida a una de las sorpresas que más me emocionaba que encontraras!', 'Me pediste que te enseñara a jugar ajedrez y lo intentamos. Para que puedas seguir practicando y aprendiendo conmigo, te hice esto.', 'Aquí te voy a enseñar lo básico, para que entiendas cómo se juega. Después vas a poder practicar, hacer acertijos y vencer a muchos oponentes peluditos que pueden aparecer por aquí. La verdad, hasta a mí me costó vencer a algunos, así que ten paciencia.', 'Me va a encantar ver lo buena que te vuelves en ajedrez con esto. ¡Te amooo!'] },
    open: { go: 'A jugar', see: 'Hay algo para ti', hint: 'Ahora sí, todo es tuyo.', lines: ['¡Mírate! Ya te sabes todas las lecciones, y ya jugamos nuestra primera partida.', 'Estás lista para jugar tú sola: contra mí, o contra los peluditos que se animen a sentarse.', 'También se abrieron tu cuaderno, donde queda todo lo que vas logrando, y la vitrina, con piezas y tableros para escoger. Y los acertijos te esperan para cuando ganes la primera.'] }
  },

  // Looking at a finished game again (js/game/chess/review.js). {yours} is one of hers, {mine} one of the other side
  review: {
    list: ['Escoge una y la vemos juntos.', 'Aquí están todas las que hemos terminado.'],
    open: ['Vamos paso a paso. Las flechas del teclado también sirven.', 'A ver esa partida. Dale adelante cuando quieras.'],
    kind: { '!': '¡Muy buena!', '=': 'Buena', '.': 'Está bien', '?': 'Aquí había algo mejor' },
    great: ['¡Esta me encantó!', 'Qué jugada. Era la mejor de todas.', 'Aquí lo viste todo.'],
    worth: ['Aquí había algo mejor. ¿Lo buscas tú, o te lo muestro?', 'Párate aquí un momentito: había otra opción.', 'Esta la podemos mirar otra vez.'],
    end: { win: 'Y así me ganaste.', loss: 'Y hasta aquí llegó esta. La próxima la ves venir.', draw: 'Y quedamos iguales.' },
    same: 'La tuya era la mejor.', paid: 'Mirar una partida otra vez enseña un montón. {n} coronitas para ti.',
    why: {
      mate: 'Era jaque mate.', soon: 'Desde ahí ya salía un mate.', promo: 'Tu peón llegaba al fondo y se volvía otra pieza.', free: 'Te llevabas {mine} gratis: nadie cuidaba ahí.', trade: 'Cambiabas {yours} por {mine}, que vale más.',
      guard: 'Así parabas el jaque mate que venía.', slip: 'Con la que hiciste, {yours} quedaba en peligro.',
      fork: 'Atacaba a dos al tiempo: {a} y {b}.', save: '{yours} estaba en peligro, y así se salvaba.', castle: 'Así tu rey quedaba guardadito.', hit: 'Atacaba a {mine}, y le tocaba correr.', check: 'Era jaque, y tocaba responder primero a eso.', none: 'Era un poquito mejor. Compáralas con calma.'
    }
  },

  // Over her notebook (js/game/chess/book.js)
  book: {
    open: ['Tu cuaderno. Lo vamos llenando de a poquitos.', 'Aquí queda todo lo que ya sabes.', 'Escoge una página.'],
    paid: 'Página nueva. {n} coronitas para ti.', lesson: 'Se abre con la lección «{x}».', rival: 'Gánale una partida a {x}.', rivalHim: 'Gáname una partida, sin ayuda.', theme: 'Se abre con el primer acertijo que resuelvas de este tema.', themes: 'Los acertijos llegan cuando sepas todas las lecciones y hayas ganado una partida.',
    waits: 'Todavía no te ha salido en una partida de verdad. El día que pase, la pego aquí.', yours: 'Tu partida contra {x}', mine: 'Tu partida contra mí', on: ', el {x}',
    // Why this game is pasted here. By page, or else by its part of the notebook. {x}: whom she beat
    first: {
      enroque: '¡Aquí enrocaste por primera vez en una partida!', coronar: '¡Aquí coronaste por primera vez en una partida!', tenedor: '¡Tu primer tenedor en una partida de verdad!', clavada: '¡Tu primera clavada en una partida de verdad!', descubierta: '¡Tu primer jaque a la descubierta en una partida de verdad!', alpaso: '¡Tu primera captura al paso en una partida de verdad!',
      mates: '¡La primera partida que ganaste con este mate!', aperturas: '¡La primera partida que empezaste así!', defensas: '¡La primera partida en la que te defendiste así!',
      primera: 'Así terminó la primera partida que ganaste.', intacta: 'La primera que ganaste con tu reina a salvo.', remontada: 'La primera que volteaste cuando ibas perdiendo.', dificil: 'La primera que ganaste en difícil.',
      rivales: 'La primera vez que le ganaste a {x}.', him: 'La primera vez que me ganaste a mí.'
    },
    other: 'La primera vez que te la jugaron a ti. Cuando la juegues tú, pego esa.',
    begins: 'Así empieza {x}. La pegué en tu cuaderno.', plan: 'Vamos con {x}. Yo te contesto para que te salga.', play: 'Jugarla de verdad',
    done: ['¡Eso! Ya está en el cuaderno.', 'Listo, página sellada.', 'Quedó. Ahora a buscarla en una partida.'],
    prize: { mates: 'Llenaste los jaques mate. Te ganaste las piezas de neón: están en la vitrina.', jugadas: 'Llenaste las jugadas. Te ganaste el tablero de noche estrellada: está en la vitrina.', acertijos: 'Todos los acertijos. TODOS. Te ganaste las piezas de rubí y diamante, y mi respeto para siempre.', tema: 'Terminaste un tema completo. Te ganaste el tablero de letras: está en la vitrina.', todo: 'Está lleno. Completico. Hay algo tuyo y mío esperándote en la vitrina.' }
  },

  // Puzzles (js/game/chess/puzzles.js). {mine} is a piece of his, {yours} one of hers
  puzzles: {
    // The note he leaves her once, the day they open. One line each
    note: ['Ya te sabes todas las piezas y ya me ganaste una. Creo que estás lista para esto.', 'Son acertijos: una posición, y una sola jugada que es la mejor. Sin reloj y sin afán. Si te equivocas no pasa nada, la devuelves y ya.', 'Hay unos que me costaron a mí. No te voy a decir cuáles.'],
    noteOther: 'Ya te sabes todas las piezas y ya le ganaste a {x}. Creo que estás lista para esto.',
    left: 'Te dejé algo en la mesa.', where: 'Los acertijos quedan en el menú, para cuando quieras.',
    hello: ['Escoge un tema, o que te sorprenda.', 'Vamos suavecito. Empieza por donde quieras.'], back: ['¿Otro?', 'Aquí te tengo unos cuantos más.', 'Escoge uno. O que te sorprenda.'],
    find: 'Encuentra la mejor jugada', any: ['Te toca. Mírala con calma.', 'Hay una jugada mejor que todas las demás. ¿Cuál?', 'Esta me gusta. Mira bien quién está cuidando a quién.'],
    own: 'Esto pasó en una partida conmigo. Había una jugada muy buena, y se nos pasó a los dos.', ownOther: 'Esto pasó en tu partida con {x}. Había una jugada muy buena. ¿Lo ves ahora?',
    calm: 'Aquí no hay reloj. Si no sale, «Pista».',
    // The first small help and what he says at the beginning, by theme
    start: {
      mate1: 'Una sola jugada y mi rey se queda sin salida.', mate2: 'Dos jugadas tuyas y es mate. La primera prepara, la segunda remata.', mate3: 'Tres jugadas tuyas. Piensa en qué casillas le quedan a mi rey.',
      tenedor: 'Una pieza tuya puede atacar a dos mías al tiempo.', clavada: 'Hay una pieza mía que no se puede mover, o que está a punto de quedarse quieta.', descubierta: 'Mueve una, y que hable la que está detrás.',
      pieza: 'Algo mío está mal cuidado. ¿Qué te puedes llevar?', salvar: 'Ojo: aquí la que está en problemas eres tú. ¿Cómo te salvas?', finales: 'Quedan poquitas piezas, y cada paso cuenta.'
    },
    hint: {
      mate1: 'Prueba los jaques uno por uno. ¿En cuál no me puedo ir, ni tapar, ni capturar?', mate2: 'Mira primero a dónde se puede ir mi rey, y quítale esa casilla.', mate3: 'Empieza por la jugada que me deja menos opciones.',
      tenedor: 'Busca una casilla desde donde ataques a dos. Si uno es mi rey, mejor.', clavada: 'Mira qué hay en fila: una pieza mía, y detrás otra que vale más.', descubierta: 'Busca una pieza tuya que le esté tapando el camino a otra tuya.',
      pieza: 'Cuenta cuántos cuidan cada pieza mía. Hay una que quedó sola.', salvar: 'Primero mira qué te estoy atacando. Después busca la jugada que lo arregla todo.', finales: '¿Quién llega primero? Cuenta los pasos, los tuyos y los míos.'
    },
    follow: { mate2: 'Ya casi. Ahora sí, el jaque que no tiene respuesta.', mate3: 'Vas bien. Sigue quitándole casillas a mi rey.', tenedor: 'Ya me atacaste a dos. Llévate la que quedó.', descubierta: 'Y ahora cobra lo que quedó abierto.', clavada: 'La que está quieta no se va a ir. Aprovecha.', pieza: 'Falta el remate.', finales: 'Sigue el mismo plan, sin afán.' },
    nudge: 'Mira primero los jaques, después las capturas.', square: 'Empieza por aquí.', arrow: 'Mira, así.', go: ['Eso. ¿Y ahora?', 'Bien. Yo contesto así. ¿Y tú?', 'Vas bien. Sigue.'],
    // When it was another move: what he does then, and she takes hers back
    takes: ['Entonces yo me llevo esto con {mine}.', 'Mira: ahí aprovecha {mine}.'], calmly: ['Con esa me das tiempo de acomodarme.', 'No está mal, pero así me salvo.', 'Así me escapo. Hay una mejor.'], away: 'Fue jaque, pero me escapo por aquí.', mated: 'Así el mate te lo doy yo. Mejor devolvamos esa.', slow: 'Con esa también ganas, pero te demoras más. Hay una más rápida.', drawn: 'Así queda en empate, y aquí hay algo mejor.',
    again: ['Va de nuevo. ¿Qué más ves?', 'Otra vez, sin afán.', 'Mira el tablero completo, también las esquinas.'], yes: ['¡Eso!', '¡La viste!', '¡Qué bonita!', '¡Exacto!'], also: '¡Esa también sirve! Yo tenía otra en mente, pero la tuya es igual de buena.',
    mates: ['Jaque mate. Mi rey no tenía a dónde ir.', 'Jaque mate, y qué bonito quedó.', 'Mate. Así me ganas cualquier día.'], full: 'Terminaste todos los de {x}. Todos. Estoy muy orgulloso de ti.',
    why: {
      fork: 'Era un tenedor: {yours} atacaba al tiempo a {a} y a {b}, y yo solo podía salvar una.', pin: 'Era una clavada: {mine} no se podía quitar, porque detrás estaba {behind}.', stuck: '{mine} parecía cuidar ahí, pero no se podía quitar: detrás estaba {behind}.', open: 'Al moverse {front}, {yours} quedó mirando a {mine}. Dos jugadas en una.',
      pieza: 'Me quedé con una pieza menos, y ya no la recupero.', salvar: 'Era la única que te sacaba del problema.', promo: 'Desde aquí tu peón llega hasta el fondo y nadie lo para. Mira.', crowned: 'Tu peón llegó, y con una pieza así ya está ganada.', gain: 'Con esa ventaja, el final ya es tuyo.', mate: 'Y de aquí ya sale el mate. Mira.'
    }
  },

  his: { 1: 'mi peón', 2: 'mi caballo', 3: 'mi alfil', 4: 'mi torre', 5: 'mi reina', 6: 'mi rey' },
  hers: { 1: 'tu peón', 2: 'tu caballo', 3: 'tu alfil', 4: 'tu torre', 5: 'tu reina', 6: 'tu rey' }
};
