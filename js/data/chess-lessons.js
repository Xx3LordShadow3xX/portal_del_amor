/* ========================================
   DATA / CHESS LESSONS
   What he teaches her at the board. One idea, one short sentence, and then she moves.
   Change the sentences freely; positions are checked by a test (every one can be solved).

   A lesson: { id, name, group, talk, keep, steps, quick }
     talk    before the first step he explains what it is and shows it: { talk: true, ... } see below
     keep    two or three short lines that stay beside the board, "Para acordarte"
     steps   in this order. Two or three minutes together
     quick   the three quick moves behind "Ya entendí"; back: the step to show again if one does not come out

   A step in which he talks and she only watches, until "Sigue":
     talk: true, say, fen   and if wanted   demo: ['a1a8', '-', 'a8h8']  moves he shows; '-': the other side waits
                            arrows: [...]   when it has been shown      glow: ['e8']   squares that shine

   A step, always with `say` (what he says) and `fen` (where the pieces stand, White is hers):
     hearts: ['a7', ...]    she collects them with her pieces, move after move
     go: ['e2e4', ...]      she makes one of these moves
     want: 'mate'           any mate.  'keep': any move that loses nothing.  'any': any move
                            'breathe': any move that leaves his king one, and loses nothing
     tap: ['c4', ...]       she touches one of these squares
     line: ['e2e4', 'e7e5'] a little game: hers, his, hers ... says: a sentence before each of hers.
                            show: true draws the arrow for it
     play: 'mate'           against him, until it is mate
   And, if wanted:
     pre: ['d7d5']          his move first.   arrows: ['b1c3']   shown from the start
     hint                   the first, small help.   bad: { 'g1h3': 'why not' }
     why                    a little more when it is done; then she presses "Sigue"
     yes                    what he says when it is done, instead of one of the usual words
   ======================================== */

const CHESS_LESSONS = [
  { id: 'juego', name: 'De qué se trata', group: 'Lo primero', keep: ['Se mueve por turnos: una tú, una yo.', 'Jaque: una pieza mira al rey. Hay que salvarlo ya.', 'Jaque mate: el rey no tiene salida. Así se gana.'], steps: [
    { talk: true, say: 'El ajedrez es una batalla entre dos reinos. Tú llevas las piezas claras, y yo las oscuras.', fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1' },
    { say: 'El más importante es tu rey: el de la cruz en la cabeza. Tócalo.', fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', tap: ['e1'], hint: 'Está abajo, en medio, junto a tu reina.', yes: 'Ese es. Si lo atrapan, se acaba la partida. Por eso lo cuidamos.' },
    { talk: true, say: 'Se juega por turnos: mueves una, muevo una. Siempre una sola pieza por turno.', fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', demo: ['e2e4', 'e7e5', 'g1f3', 'b8c6'] },
    { say: 'Te toca. Mueve el peón que quieras: son los chiquitos de adelante.', fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', go: ['a2a3', 'a2a4', 'b2b3', 'b2b4', 'c2c3', 'c2c4', 'd2d3', 'd2d4', 'e2e3', 'e2e4', 'f2f3', 'f2f4', 'g2g3', 'g2g4', 'h2h3', 'h2h4'], hint: 'Toca un peón y luego uno de los puntitos.', yes: '¡Listo, ya jugaste ajedrez! Los puntitos siempre te dicen a dónde se puede.' },
    { talk: true, say: 'Si mi pieza está en tu camino, caes encima de ella y te la llevas. Eso es capturar.', fen: '4k3/8/8/3n4/8/8/8/3RK3 w - - 0 1', demo: ['d1d5'] },
    { say: 'Llévate mi caballo con tu torre.', fen: '4k3/8/8/8/1R3n2/8/8/4K3 w - - 0 1', go: ['b4f4'], hint: 'Mueve la torre justo encima de mi caballo.', yes: 'Eso es capturar. Esa pieza ya no vuelve.' },
    { talk: true, say: 'Pero ojo: no gana quien junta más piezas. Gana quien atrapa al rey del otro. El mío es este.', fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', glow: ['e8'] },
    { talk: true, say: 'Cuando una pieza mira al rey y podría llevárselo en la que sigue, se dice «jaque». Es como avisar: te tengo en la mira.', fen: '4k3/8/8/8/8/8/8/R3K3 w - - 0 1', demo: ['a1a8'], arrows: ['a8e8'] },
    { say: 'Ahora tú: dale jaque a mi rey con la torre.', fen: '4k3/8/8/8/8/8/3K4/7R w - - 0 1', go: ['h1h8', 'h1e1'], hint: 'Ponla en la misma fila que mi rey, para que lo mire.', yes: '¡Jaque!', why: 'Tu torre lo está mirando. Yo ya no puedo hacer otra cosa: tengo que salvarlo.' },
    { say: 'Ahora te tocó a ti: mi torre le da jaque a tu rey. Quítalo de ahí.', fen: '4r1k1/8/8/8/8/8/8/4K3 w - - 0 1', want: 'any', hint: 'Un paso a la izquierda o a la derecha y mi torre ya no lo mira.', yes: 'A salvo. El juego sigue como si nada.' },
    { talk: true, say: '¿Y si está en jaque y no hay forma de salvarlo? Eso es jaque mate. Ahí se acaba todo, y gana quien lo dio.', fen: '6k1/5ppp/8/8/8/8/8/R5K1 w - - 0 1', demo: ['a1a8'], arrows: ['a8g8'] },
    { say: 'Hazlo tú. Un movimiento, y ganas.', fen: '6k1/5ppp/8/8/8/8/8/3R2K1 w - - 0 1', want: 'mate', hint: 'Mete la torre hasta el fondo, donde está mi rey.', yes: '¡Jaque mate! Ganaste.', why: 'Tu torre mira toda la fila, y mis peones no lo dejan salir. No le quedó a dónde ir.' },
    { talk: true, say: 'Y ya, ese es todo el juego: cuidar a tu rey y atrapar al mío. Ahora te presento a cada pieza, sin prisa.', fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1' }],
    quick: [
      { say: 'Mi rey. ¿Cuál es? Tócalo.', fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', tap: ['e8'], back: 1 },
      { say: 'Dame un jaque.', fen: '3k4/8/8/8/8/8/8/R5K1 w - - 0 1', go: ['a1a8', 'a1d1'], back: 8 },
      { say: 'Y ahora gana la partida: jaque mate.', fen: '1k6/ppp5/8/8/8/8/8/4R1K1 w - - 0 1', want: 'mate', back: 11 }] },
  { id: 'torre', name: 'La torre', group: 'Las piezas', piece: 4, keep: ['Va derechito, lo lejos que quiera.', 'No salta a nadie.'],
    talk: [
      { talk: true, say: 'Esta es la torre, la del castillito. Tienes dos, una en cada esquina.', fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', glow: ['a1', 'h1'] },
      { talk: true, say: 'Va derechito: de frente, para atrás o de lado, y todo lo lejos que quiera. Por eso es tan fuerte.', fen: '8/8/8/8/8/8/8/R7 w - - 0 1', demo: ['a1a8', '-', 'a8h8'] }],
    steps: [
    { say: 'La torre camina derechito. Ve por el corazón.', fen: '8/8/8/8/8/8/8/R7 w - - 0 1', hearts: ['a7'], arrows: ['a1a7'] },
    { say: 'Avanza todo lo que quiera de una. Junta los dos.', fen: '8/8/8/8/3R4/8/8/8 w - - 0 1', hearts: ['d8', 'h8'] },
    { say: 'No puede pasar encima de nadie. Dale la vuelta a tu peón.', fen: '8/8/8/8/8/P7/8/R7 w - - 0 1', hearts: ['a6'], hint: 'Primero muévela de lado.' },
    { say: 'Para capturar, cae justo donde está la otra pieza. Llévate mi alfil.', fen: '8/8/3b4/8/8/8/8/3R4 w - - 0 1', go: ['d1d6'] },
    { say: 'Mi peón captura en diagonal, ojo. Llega al corazón por el camino seguro.', fen: '8/1p6/8/8/8/8/8/R7 w - - 0 1', hearts: ['h6'], hint: 'Hay dos caminos. Uno pasa junto a mi peón.' },
    { say: 'Le encantan las columnas vacías. Pon tu torre en una sin peones.', fen: '6k1/ppp2ppp/8/8/8/8/PPP2PPP/R5K1 w - - 0 1', go: ['a1d1', 'a1e1'], hint: 'Busca una columna sin ningún peón.', yes: 'Eso. Desde ahí mira hasta mi lado.' }],
    quick: [
      { say: 'Captura mi caballo.', fen: '8/8/8/1n3p2/8/8/1R6/8 w - - 0 1', go: ['b2b5'], back: 3 },
      { say: 'Ve por el corazón.', fen: '8/8/8/8/8/2R5/8/8 w - - 0 1', hearts: ['g7'], back: 1 },
      { say: 'Tu peón estorba. Llega de todos modos.', fen: '8/8/8/8/3P4/8/3R4/8 w - - 0 1', hearts: ['d7'], back: 2 }] },

  { id: 'alfil', name: 'El alfil', group: 'Las piezas', piece: 3, keep: ['Va en diagonal, lo lejos que quiera.', 'Siempre se queda en su color.'],
    talk: [
      { talk: true, say: 'Este es el alfil, el del cortecito en la cabeza. Tienes dos, uno a cada lado del rey y la reina.', fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', glow: ['c1', 'f1'] },
      { talk: true, say: 'Camina en diagonal, así que nunca cambia de color. Uno vive en las casillas claras y otro en las oscuras.', fen: '8/8/8/8/8/8/8/2B5 w - - 0 1', demo: ['c1h6', '-', 'h6f8'] }],
    steps: [
    { say: 'El alfil camina en diagonal, lo que quiera.', fen: '8/8/8/8/8/8/8/2B5 w - - 0 1', hearts: ['h6'], arrows: ['c1h6'] },
    { say: 'Junta los dos corazones.', fen: '8/8/8/8/8/8/8/5B2 w - - 0 1', hearts: ['b5', 'e8'] },
    { say: 'Nunca cambia de color. Toca el corazón al que jamás va a llegar.', fen: '8/8/8/8/8/4B3/8/8 w - - 0 1', marks: ['g5', 'c4', 'b6'], tap: ['c4'], hint: 'Fíjate en el color de cada casilla.', yes: 'Exacto. Él siempre vive en su color.' },
    { say: 'Captura en diagonal también. Llévate mi torre.', fen: '8/6r1/8/8/8/8/1B6/8 w - - 0 1', go: ['b2g7'] },
    { say: 'Le gusta esconderse y mirar lejos. Ponlo en el huequito junto a tu peón.', fen: '4k3/8/8/8/8/1P6/P1PP4/2B1K3 w - - 0 1', go: ['c1b2'], hint: 'Un solo pasito en diagonal.', yes: 'Desde ahí cruza todo el tablero.' }],
    quick: [
      { say: 'Ve por el corazón.', fen: '8/8/8/8/8/8/B7/8 w - - 0 1', hearts: ['b1', 'h7'], back: 0 },
      { say: 'Captura mi caballo.', fen: '8/8/5n2/2p5/8/2B5/8/8 w - - 0 1', go: ['c3f6'], back: 3 },
      { say: '¿A cuál no puede llegar nunca?', fen: '8/8/8/3B4/8/8/8/8 w - - 0 1', marks: ['a8', 'd8', 'h1'], tap: ['d8'], back: 2 }] },

  { id: 'reina', name: 'La reina', group: 'Las piezas', piece: 5, keep: ['Derecho o en diagonal, lo lejos que quiera.', 'Es la que más vale: no la dejes suelta.'],
    talk: [
      { talk: true, say: 'Tu reina, la de la corona de picos. Solo tienes una, y es la más poderosa de todas.', fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', glow: ['d1'] },
      { talk: true, say: 'Hace lo de la torre y también lo del alfil. Perderla duele muchísimo, así que mira bien dónde la pones.', fen: '8/8/8/8/8/8/8/3Q4 w - - 0 1', demo: ['d1d7', '-', 'd7h3'] }],
    steps: [
    { say: 'La reina camina como torre y como alfil. Pruébala.', fen: '8/8/8/8/8/8/8/3Q4 w - - 0 1', hearts: ['d5', 'g8'] },
    { say: 'Junta los tres. A ella le queda cerca todo.', fen: '8/8/8/8/8/2Q5/8/8 w - - 0 1', hearts: ['c7', 'h7', 'h2'] },
    { say: 'Captura una pieza que nadie esté cuidando.', fen: '4k3/3r4/8/7n/8/8/8/3QK3 w - - 0 1', go: ['d1h5'], hint: 'Si capturas mi torre, ¿quién te responde?', yes: 'Esa estaba solita. Muy bien visto.' },
    { say: 'Ella vale muchísimo, y mi alfil la está mirando. Ponla a salvo.', fen: 'r5k1/5ppp/8/p1b5/8/7P/3Q1PP1/6K1 b - - 0 1', pre: ['c5b4'], want: 'keep', hint: 'Llévala a donde ninguna pieza mía llegue.' }],
    quick: [
      { say: 'Ve por los dos corazones.', fen: '8/8/8/8/Q7/8/8/8 w - - 0 1', hearts: ['e8', 'e1'], back: 0 },
      { say: 'Captura la pieza que nadie cuida.', fen: '4k3/3n4/8/8/6b1/8/8/3QK3 w - - 0 1', go: ['d1g4'], back: 2 },
      { say: 'Mi torre la ataca. Sálvala.', fen: 'r2r2k1/5ppp/8/8/3Q4/7P/5PP1/6K1 w - - 0 1', want: 'keep', back: 3 }] },

  { id: 'rey', name: 'El rey', group: 'Las piezas', piece: 6, keep: ['Un paso, para cualquier lado.', 'No puede pisar donde lo miran.'],
    talk: [
      { talk: true, say: 'El rey es lento, pero sin él no hay juego. Camina un solo paso, para cualquier lado.', fen: '8/8/8/8/8/8/4K3/8 w - - 0 1', demo: ['e2e3', '-', 'e3d4'] },
      { talk: true, say: 'Tiene una regla especial: nunca puede pisar una casilla que alguien mío esté mirando. Aquí mi torre le cierra toda esa columna.', fen: '8/8/8/8/3r4/8/2K5/8 w - - 0 1', arrows: ['d4d1', 'd4d8'] }],
    steps: [
    { say: 'El rey da un solo pasito, hacia donde quiera.', fen: '8/8/8/8/8/8/8/4K3 w - - 0 1', hearts: ['f2', 'g3'] },
    { say: 'No puede pisar donde lo capturarían. Rodea la mirada de mi alfil.', fen: '8/8/8/8/8/4K3/8/1b6 w - - 0 1', hearts: ['e5'], hint: 'Las casillas sin puntito son las que mi alfil mira.' },
    { say: 'También captura, si nadie cuida la pieza.', fen: '7k/8/8/8/3n4/3K4/8/8 w - - 0 1', go: ['d3d4'] },
    { say: 'Si lo atrapan, se acaba la partida. ¿Cuál pieza mía lo está atacando?', fen: '4r2k/8/b7/2n5/8/8/8/4K3 w - - 0 1', tap: ['e8'], hint: 'Una de ellas tiene el camino libre hasta tu rey.' }],
    quick: [
      { say: 'Llega al corazón.', fen: '8/8/8/8/8/8/1K6/8 w - - 0 1', hearts: ['d4'], back: 0 },
      { say: 'Captura lo que nadie cuida.', fen: '7k/8/8/8/8/3nr3/3K4/8 w - - 0 1', want: 'keep', back: 2 },
      { say: '¿Quién ataca a tu rey?', fen: '7k/8/8/b7/5n2/8/8/r3K3 w - - 0 1', tap: ['a1', 'a5'], back: 3 }] },

  { id: 'caballo', name: 'El caballo', group: 'Las piezas', piece: 2, keep: ['Una L: dos y una.', 'Salta por encima de todos.', 'Cae siempre en el color contrario.'],
    talk: [
      { talk: true, say: 'El caballo es el raro del grupo, así que con calma. Camina en L: dos casillas derecho y una de lado.', fen: '8/8/8/8/3N4/8/8/8 w - - 0 1', demo: ['d4e6', '-', 'e6c5'] },
      { talk: true, say: 'Y es el único que salta por encima de las demás. Por eso puede salir desde el principio.', fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', demo: ['g1f3'] }],
    steps: [
    { say: 'El caballo salta en L: dos y uno.', fen: '8/8/8/8/8/8/8/1N6 w - - 0 1', hearts: ['c3'], arrows: ['b1c3'] },
    { say: 'Es el único que salta por encima de los demás.', fen: '8/8/8/8/8/8/4PPPP/6N1 w - - 0 1', hearts: ['f3', 'e5'] },
    { say: 'Junta los tres, de salto en salto.', fen: '8/8/8/8/3N4/8/8/8 w - - 0 1', hearts: ['e6', 'g5', 'f3'] },
    { say: 'Captura donde aterriza. Llévate mi torre.', fen: '8/8/2r5/4b3/3N4/8/8/8 w - - 0 1', go: ['d4c6'] },
    { say: 'La casilla de junto le queda lejísimos. ¿Cómo llegas?', fen: '8/8/8/8/4N3/8/8/8 w - - 0 1', hearts: ['e5'], hint: 'Son tres saltos. No hay prisa.', yes: '¿Ves? Lo de cerquita le cuesta más.' },
    { say: 'En la orilla casi no ve nada. Saca un caballo hacia el centro.', fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', go: ['g1f3', 'b1c3'], bad: { g1h3: 'En la orilla solo alcanza cuatro casillas.', b1a3: 'En la orilla solo alcanza cuatro casillas.' } }],
    quick: [
      { say: 'Ve por el corazón.', fen: '8/8/8/8/8/8/8/6N1 w - - 0 1', hearts: ['e4'], back: 0 },
      { say: 'Captura mi reina.', fen: '8/8/3q4/2P1P3/3PN3/8/8/8 w - - 0 1', go: ['e4d6'], back: 3 },
      { say: 'Uno en cada salto.', fen: '8/8/8/8/8/2N5/8/8 w - - 0 1', hearts: ['d5', 'f6'], back: 2 }] },

  { id: 'peon', name: 'El peón', group: 'Las piezas', piece: 1, keep: ['Camina de frente, un paso. El primero puede ser doble.', 'Captura en diagonal.', 'Si llega al fondo, se convierte en la pieza que quieras. Casi siempre conviene la reina.'],
    talk: [
      { talk: true, say: 'Los peones son los chiquitos de adelante. Tienes ocho, y son más importantes de lo que parecen.', fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', glow: ['a2', 'b2', 'c2', 'd2', 'e2', 'f2', 'g2', 'h2'] },
      { talk: true, say: 'Son los únicos que caminan de una forma y capturan de otra: caminan de frente, capturan en diagonal.', fen: '8/8/8/8/3n4/8/4P3/8 w - - 0 1', demo: ['e2e3', '-', 'e3d4'] }],
    steps: [
    { say: 'El peón camina un pasito de frente, y nunca regresa.', fen: '8/8/8/8/8/4P3/8/8 w - - 0 1', go: ['e3e4'] },
    { say: 'En su primer paso puede dar dos. Dalos.', fen: '8/8/8/8/8/8/4P3/8 w - - 0 1', go: ['e2e4'], bad: { e2e3: 'Ese fue uno. Esta vez da los dos juntos.' } },
    { say: 'Pero captura de ladito, en diagonal.', fen: '8/8/8/3np3/4P3/8/8/8 w - - 0 1', go: ['e4d5'] },
    { say: 'Con alguien enfrente se queda quieto. ¿Cuál de tus peones sí puede caminar?', fen: '8/8/8/p1p5/P1P2P2/8/8/8 w - - 0 1', tap: ['f4'] },
    { say: 'Si llega al fondo, escoges en qué se convierte. Lo normal es la reina, la más fuerte.', fen: '8/1P6/8/8/8/8/8/8 w - - 0 1', go: ['b7b8q'], yes: 'De chiquito a reina, así de fácil.' },
    { say: 'Los peones se cuidan entre ellos. Mi alfil mira a uno: cuídalo con otro.', fen: '4k3/8/1b6/8/3P4/8/2P1P3/4K3 w - - 0 1', go: ['c2c3', 'e2e3'], hint: 'Un peón cuida las dos casillas de adelante, en diagonal.' }],
    quick: [
      { say: 'Captura con tu peón.', fen: '8/8/8/8/2np4/3P4/8/8 w - - 0 1', go: ['d3c4'], back: 2 },
      { say: 'Llévalo al fondo y escoge su nueva pieza.', fen: '6n1/5P2/8/8/8/8/8/8 w - - 0 1', go: ['f7f8q', 'f7g8q'], back: 4 },
      { say: '¿Cuál peón puede dar dos pasos?', fen: '8/8/8/8/6n1/1P4P1/3P4/8 w - - 0 1', tap: ['d2'], back: 1 }] },

  { id: 'jaque', name: 'Jaque', group: 'El rey en peligro', keep: ['En jaque hay que salvar al rey ya.', 'Tres salidas: quitarse, tapar o capturar.'],
    talk: [
      { talk: true, say: 'Jaque quiere decir: «en la que sigue me llevo a tu rey». Todavía no gana nadie, es un aviso muy serio.', fen: '4k3/8/8/8/8/8/8/R5K1 w - - 0 1', demo: ['a1a8'], arrows: ['a8e8'] },
      { talk: true, say: 'A quien le dan jaque no puede mover otra cosa. Tiene que salvar al rey en ese mismo turno.', fen: 'R3k3/8/8/8/8/8/8/6K1 b - - 0 1', glow: ['e8'] },
      { talk: true, say: 'Hay tres maneras: quitar al rey, poner a alguien en medio, o llevarse a quien da el jaque. Vamos a verlas.', fen: '4r1k1/8/8/8/B7/8/3B4/4K3 w - - 0 1', arrows: ['e1d1', 'd2e3', 'a4e8'] }],
    steps: [
    { say: 'Jaque es atacar a mi rey. Dámelo con tu torre.', fen: '4k3/8/8/8/8/8/8/R3K3 w - - 0 1', go: ['a1a8'], hint: 'Ponla en la misma fila que mi rey.' },
    { say: 'Ahora te lo doy yo. ¿Quién ataca a tu rey?', fen: '7k/8/8/7b/1n6/8/8/r3K3 w - - 0 1', tap: ['a1'] },
    { say: 'Primera salida: quitar al rey de ahí.', fen: '4r2k/8/8/8/8/8/8/4K3 w - - 0 1', want: 'any' },
    { say: 'Segunda salida: poner a alguien enfrente.', fen: '4r2k/8/8/8/2B5/8/3P1P2/3RKR2 w - - 0 1', go: ['c4e2'], hint: 'Tu alfil puede meterse en el camino.' },
    { say: 'Tercera, la más rica: capturar a quien ataca.', fen: '7k/8/8/4r3/8/8/1B6/4K3 w - - 0 1', go: ['b2e5'] }],
    quick: [
      { say: 'Dame jaque con el alfil.', fen: '4k3/8/8/8/8/8/8/4KB2 w - - 0 1', go: ['f1b5'], back: 0 },
      { say: 'Estás en jaque. Tápalo.', fen: '4r2k/8/8/8/8/8/3P1P2/R2QKR2 w - - 0 1', go: ['d1e2'], back: 3 },
      { say: 'Estás en jaque. Captura a quien ataca.', fen: 'R3r2k/8/8/8/8/8/3P1P2/4K3 w - - 0 1', go: ['a8e8'], back: 4 }] },

  { id: 'mate', name: 'Jaque mate', group: 'El rey en peligro', keep: ['Que lo mires, y que no tenga a dónde ir.', 'Antes de mover, revisa las casillas junto al rey.', 'Mate es ganar.'],
    talk: [
      { talk: true, say: 'Jaque mate es un jaque sin salida: no puede quitarse, ni tapar, ni capturar. Con eso ganas la partida.', fen: '6k1/5ppp/8/8/8/8/8/3R2K1 w - - 0 1', demo: ['d1d8'], arrows: ['d8g8'] },
      { talk: true, say: 'El secreto es mirar las casillas alrededor del rey. Estas dos las vigila la torre, y las otras las tapan sus propios peones.', fen: '3R2k1/5ppp/8/8/8/8/8/6K1 b - - 0 1', glow: ['f8', 'h8'] }],
    steps: [
    { say: 'Jaque mate es un jaque sin salida. Dámelo con tu torre.', fen: '6k1/5ppp/8/8/8/8/8/R5K1 w - - 0 1', want: 'mate', hint: 'Mis propios peones no me dejan salir.', yes: 'Jaque mate. Así de bonito se siente.' },
    { say: 'La reina de cerquita, cuidada por tu rey. Búscalo.', fen: '7k/8/5K2/8/8/8/6Q1/8 w - - 0 1', want: 'mate', hint: 'Pégala a mi rey, donde tu rey la cuide.' },
    { say: 'Dos torres juntas también pueden.', fen: '6k1/R7/8/8/8/8/8/1R4K1 w - - 0 1', want: 'mate', hint: 'Una ya cierra una fila. La otra remata.' },
    { say: 'Aquí hay dos jaques, pero solo uno es mate.', fen: '5rk1/ppp2ppp/8/7Q/8/3B4/PPP2PPP/6K1 w - - 0 1', want: 'mate', hint: 'Tu alfil mira hacia mi rey. ¿Quién entra con su ayuda?' },
    { say: 'Que no te lo hagan a ti: ábrele una ventanita a tu rey.', fen: '3r2k1/5ppp/8/8/8/8/5PPP/6K1 b - - 0 1', go: ['h2h3', 'h2h4', 'g2g3', 'g2g4', 'f2f3', 'f2f4', 'g1f1'], pre: ['d8c8'], hint: 'Mueve uno de los peones que lo tapan.' }],
    quick: [
      { say: 'Mate en una.', fen: '7k/6pp/8/8/8/8/5PPP/2R3K1 w - - 0 1', want: 'mate', back: 0 },
      { say: 'Mate en una.', fen: 'k7/8/1K6/8/8/8/8/3Q4 w - - 0 1', want: 'mate', back: 1 },
      { say: 'Mate en una.', fen: '3k4/7R/8/8/8/8/8/K5R1 w - - 0 1', want: 'mate', back: 2 }] },

  { id: 'ahogado', name: 'El ahogado', group: 'El rey en peligro', keep: ['Sin jaque y sin poder mover: empate.', 'Si vas ganando, déjale siempre un pasito a mi rey.'],
    talk: [
      { talk: true, say: 'Esta es la única trampa para quien va ganando. Aquí le toca a mi rey: no está en jaque, pero cualquier paso lo pondría en peligro.', fen: '7k/5Q2/6K1/8/8/8/8/8 b - - 0 1', glow: ['h8'] },
      { talk: true, say: 'Como no puede mover y no está en jaque, no es mate. Se llama ahogado, y es empate. Qué rabia, ¿no?', fen: '7k/5Q2/6K1/8/8/8/8/8 b - - 0 1', glow: ['g8', 'g7', 'h7'] }],
    steps: [
    { say: 'Si mi rey no puede moverse y no hay jaque, es empate. Mejor dame mate.', fen: '7k/8/5K2/8/8/8/8/6Q1 w - - 0 1', want: 'mate', hint: 'Pégate a mi rey, cuidada por el tuyo.' },
    { say: 'Aquí ya no tengo a dónde ir, y te toca. Déjame un pasito.', fen: 'k7/2Q5/8/8/8/8/8/4K3 w - - 0 1', want: 'breathe', hint: 'Aleja tu reina para que mi rey respire.' },
    { say: 'O un jaque, que también evita el ahogado. Termínalo.', fen: '1k6/8/1K6/8/8/8/8/7R w - - 0 1', want: 'mate' }],
    quick: [
      { say: 'Mate, sin ahogarme.', fen: 'k7/8/2K5/8/8/8/8/1Q6 w - - 0 1', want: 'mate', back: 0 },
      { say: 'Déjame un pasito.', fen: '7k/5Q2/8/8/8/8/8/K7 w - - 0 1', want: 'breathe', back: 1 },
      { say: 'Mate, sin ahogarme.', fen: '5k2/5P2/4K3/8/8/8/8/Q7 w - - 0 1', want: 'mate', back: 2 }] },

  { id: 'enroque', name: 'El enroque', group: 'El rey en peligro', keep: ['El rey da dos pasos hacia la torre.', 'Nadie en medio, y sin jaque.', 'Hazlo pronto: tu rey se queda tranquilo.'],
    talk: [
      { talk: true, say: 'Es la única jugada donde mueves dos piezas a la vez: el rey se guarda en su casita y la torre sale a trabajar.', fen: '4k3/8/8/8/8/8/5PPP/4K2R w K - 0 1', demo: ['e1g1'] },
      { talk: true, say: 'Se puede si ninguno de los dos se ha movido, si no hay nadie en medio y si tu rey no está en jaque ni pasa por donde lo miran.', fen: '4k3/8/8/8/8/8/5PPP/4K2R w K - 0 1', glow: ['f1', 'g1'] }],
    steps: [
    { say: 'El enroque guarda a tu rey en su casita. Muévelo dos casillas hacia la torre.', fen: '4k3/8/8/8/8/8/5PPP/4K2R w K - 0 1', go: ['e1g1'], yes: 'El rey guardado y la torre lista, en una sola jugada.' },
    { say: 'También se puede hacia el otro lado.', fen: '4k3/8/8/8/8/8/PPP5/R3K3 w Q - 0 1', go: ['e1c1'] },
    { say: 'Con alguien en medio no se puede. Quita al que estorba.', fen: 'r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3', go: ['f1c4', 'f1b5', 'f1e2', 'f1d3'], hint: 'Entre tu rey y tu torre quedó un alfil.' },
    { say: 'Tampoco si yo miro el camino. ¿Hacia qué lado sí?', fen: '5r1k/8/8/8/8/8/PPP3PP/R3K2R w KQ - 0 1', go: ['e1c1'], hint: 'Mi torre mira una columna completa.' },
    { say: 'Hazlo prontito en cada partida. Aquí ya puedes.', fen: 'r1bqk1nr/pppp1ppp/2n5/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4', go: ['e1g1'] }],
    quick: [
      { say: 'Enrócate.', fen: 'r3k2r/ppp2ppp/8/8/8/8/PPP2PPP/R3K2R w KQkq - 0 1', go: ['e1g1', 'e1c1'], back: 0 },
      { say: 'Enrócate por donde se pueda.', fen: '2kr4/ppp5/8/8/8/8/PPP2PPP/R3K2R w KQ - 0 1', go: ['e1g1'], back: 3 },
      { say: 'Prepara el enroque.', fen: 'rnbqkb1r/ppp2ppp/4pn2/3p4/3P4/4PN2/PPP2PPP/RNBQKB1R w KQkq - 0 4', go: ['f1d3', 'f1e2', 'f1b5'], back: 2 }] },

  { id: 'valores', name: 'Cuánto vale cada una', group: 'Trucos', keep: ['Peón 1, caballo 3, alfil 3, torre 5, reina 9.', 'Antes de capturar pregúntate: ¿alguien la cuida?'],
    talk: [
      { talk: true, say: 'No todas valen lo mismo. El peón vale 1, el caballo y el alfil 3, la torre 5 y la reina 9. El rey no tiene precio.', fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1' },
      { talk: true, say: 'Sirve para decidir si un cambio conviene. Aquí das un caballo y te llevas una torre: sales ganando.', fen: '6k1/5pp1/7r/5N2/8/8/8/6K1 w - - 0 1', demo: ['f5h6', 'g7h6'] }],
    steps: [
    { say: 'Peón 1, caballo y alfil 3, torre 5, reina 9. Toca la que vale más.', fen: '8/8/8/1p1n1b2/8/2r2q2/8/8 w - - 0 1', tap: ['f3'] },
    { say: 'Puedes capturar dos piezas. Escoge la que vale más.', fen: '7k/8/2r5/5b2/3N4/8/8/K7 w - - 0 1', go: ['d4c6'] },
    { say: 'Dar 3 para llevarte 5 es buen negocio.', fen: '4k3/8/1p6/2r5/8/4B3/8/4K3 w - - 0 1', go: ['e3c5'], yes: 'Te doy un alfil, me das una torre. Trato hecho.' },
    { say: 'Antes de capturar, mira si alguien cuida. ¿Cuál es gratis?', fen: '4k3/8/4p3/3n4/8/8/4K3/b2R4 w - - 0 1', go: ['d1a1'], hint: 'Mi peón cuida a uno de los dos.' },
    { say: 'Mi peón ataca a dos. Salva a la que vale más.', fen: '4k3/8/3p4/2p5/3p4/2R1N3/8/4K3 w - - 0 1', want: 'keep', hint: 'La torre vale 5, el caballo 3.' }],
    quick: [
      { say: 'Captura la que vale más.', fen: '4k3/8/8/2b3r1/8/4B3/8/4K3 w - - 0 1', go: ['e3g5'], back: 1 },
      { say: '¿Cuál es gratis?', fen: '6k1/5p2/6p1/7n/8/1b3Q2/8/6K1 w - - 0 1', go: ['f3b3'], back: 3 },
      { say: 'Haz un buen cambio.', fen: '4k3/3p4/2r5/8/3N4/8/8/4K3 w - - 0 1', go: ['d4c6'], back: 2 }] },

  { id: 'alpaso', name: 'Captura al paso', group: 'Trucos', keep: ['Solo peón contra peón.', 'Solo justo después de su paso doble.'],
    talk: [
      { talk: true, say: 'Una regla rarita que casi nadie recuerda. Un peón mío da dos pasos y queda justo al lado del tuyo, como escapándose.', fen: '4k3/2p5/8/3P4/8/8/8/4K3 b - - 0 1', demo: ['c7c5'] },
      { talk: true, say: 'Pues no se escapa: puedes capturarlo como si hubiera dado uno solo. Pero nada más en ese turno.', fen: '4k3/8/8/2pP4/8/8/8/4K3 w - c6 0 1', demo: ['d5c6'] }],
    steps: [
    { say: 'Mi peón dio dos pasos para esquivar al tuyo. Captúralo como si hubiera dado uno.', fen: '4k3/3p4/8/4P3/8/8/8/4K3 b - - 0 1', pre: ['d7d5'], go: ['e5d6'], hint: 'Tu peón entra en diagonal, detrás del mío.', yes: 'Parece trampa, pero es regla. Se llama al paso.' },
    { say: 'Otra vez, ahora del otro lado.', fen: '4k3/5p2/8/6P1/8/8/8/4K3 b - - 0 1', pre: ['f7f5'], go: ['g5f6'] },
    { say: 'Solo se vale en ese momento, así que aprovecha.', fen: 'rnbqkbnr/ppp1pppp/8/3pP3/8/8/PPPP1PPP/RNBQKBNR b KQkq - 0 2', pre: ['f7f5'], go: ['e5f6'] }],
    quick: [
      { say: 'Captura al paso.', fen: '4k3/pp6/8/P7/8/8/8/4K3 b - - 0 1', pre: ['b7b5'], go: ['a5b6'], back: 0 },
      { say: 'Captura al paso.', fen: '4k3/2p4p/8/3P4/8/8/8/4K3 b - - 0 1', pre: ['c7c5'], go: ['d5c6'], back: 1 },
      { say: 'Captura al paso.', fen: '4k3/6p1/8/7P/8/8/P7/4K3 b - - 0 1', pre: ['g7g5'], go: ['h5g6'], back: 1 }] },

  { id: 'tenedor', name: 'El tenedor', group: 'Trucos', keep: ['Una pieza ataca a dos.', 'Si una de las dos es el rey, mejor todavía.'],
    talk: [
      { talk: true, say: 'En cada turno solo se puede salvar una pieza. ¿Y si atacas dos a la vez? Una se queda. Eso es un tenedor.', fen: '6k1/8/8/1r3r2/8/8/2N5/6K1 w - - 0 1', demo: ['c2d4'], arrows: ['d4b5', 'd4f5'] }],
    steps: [
    { say: 'Un tenedor es atacar a dos a la vez. Busca el salto que toca a mi rey y a mi torre.', fen: 'r3k3/8/8/3N4/8/8/8/4K3 w - - 0 1', go: ['d5c7'], hint: 'Tu caballo tiene ocho saltos. Uno de ellos da jaque.' },
    { say: 'Mi rey tuvo que quitarse. Cobra.', fen: 'r7/2N2k2/8/8/8/8/8/4K3 w - - 0 1', go: ['c7a8'] },
    { say: 'Un peoncito también puede. Ataca a dos.', fen: '4k3/8/8/2r1b3/8/3PP3/8/4K3 w - - 0 1', go: ['d3d4'] },
    { say: 'Con la reina: jaque, y de paso mi torre.', fen: 'r5k1/6pp/8/8/8/8/5PPP/3Q2K1 w - - 0 1', go: ['d1d5'], hint: 'Busca la diagonal de mi rey.' }],
    quick: [
      { say: 'Encuentra el tenedor.', fen: '3q3k/8/8/4N3/8/8/8/4K3 w - - 0 1', go: ['e5f7'], back: 0 },
      { say: 'Encuentra el tenedor.', fen: '2r3k1/5ppp/8/3N4/8/8/5PPP/6K1 w - - 0 1', go: ['d5e7'], back: 0 },
      { say: 'Encuentra el tenedor.', fen: '4k3/8/8/4n1r1/8/4PP2/8/4K3 w - - 0 1', go: ['f3f4'], back: 2 }] },

  { id: 'clavada', name: 'La clavada', group: 'Trucos', keep: ['Si se quita, su rey queda en jaque: no puede.', 'A una pieza clavada, atácala con otra.'],
    talk: [
      { talk: true, say: 'A veces una pieza no se puede quitar, porque detrás está su rey. Se dice que está clavada.', fen: '6k1/8/8/6n1/8/8/8/R6K w - - 0 1', demo: ['a1g1'], arrows: ['g1g8'] },
      { talk: true, say: 'Si mi caballo se mueve, tu torre se lleva al rey, y eso está prohibido. Se queda ahí, esperando a que vayas por él.', fen: '6k1/8/8/6n1/8/8/8/6RK b - - 0 1', glow: ['g5'] }],
    steps: [
    { say: 'Si mi caballo se quita, queda descubierto mi rey. Clávalo con tu alfil.', fen: '4k3/ppp2ppp/2n5/8/8/8/PPPP1PPP/4KB2 w - - 0 1', go: ['f1b5'], hint: 'Mira la diagonal que pasa por mi caballo y mi rey.', yes: 'Clavado. Ya no se puede mover.' },
    { say: 'No puede escapar. Atácalo con alguien chiquito.', fen: '4k3/ppp2ppp/2n5/1B6/3P4/8/PPP2PPP/4K3 w - - 0 1', go: ['d4d5'] },
    { say: 'Una clavada carísima: mi reina, frente a mi rey.', fen: '4k3/8/4q3/8/8/8/5K2/R7 w - - 0 1', go: ['a1e1'], hint: 'Los dos están en la misma columna.' },
    { say: 'Ahora al revés. ¿Cuál pieza tuya está clavada?', fen: '4r1k1/5ppp/8/8/8/2N1B3/5PPP/4K3 w - - 0 1', tap: ['e3'], hint: 'Mira qué hay entre mi torre y tu rey.' }],
    quick: [
      { say: 'Clava mi caballo.', fen: '3qk3/ppp2ppp/5n2/8/8/8/PPP2PPP/2B1K3 w - - 0 1', go: ['c1g5'], back: 0, yes: 'Si se mueve, pierdo la reina.' },
      { say: '¿Cuál pieza tuya está clavada?', fen: '6k1/5ppp/8/b7/8/2N5/5PPP/R3K3 w - - 0 1', tap: ['c3'], back: 3 },
      { say: 'Está clavado. Atácalo.', fen: '4k3/ppp2ppp/4n3/8/5P2/8/PPP3PP/4R1K1 w - - 0 1', go: ['f4f5'], back: 1 }] },

  { id: 'descubierta', name: 'Jaque a la descubierta', group: 'Trucos', keep: ['Se quita la de enfrente, y la de atrás da jaque.', 'La que se mueve tiene una jugada de regalo.'],
    talk: [
      { talk: true, say: 'Aquí el jaque no lo da la pieza que se mueve, sino la que estaba escondida detrás.', fen: '4k3/8/8/8/4B3/8/8/4R1K1 w - - 0 1', demo: ['e4b7'], arrows: ['e1e8'] },
      { talk: true, say: 'Lo bonito: como yo tengo que salvar a mi rey, la que se movió puede hacer una travesura gratis.', fen: '4k3/1B6/8/8/8/8/8/4R1K1 b - - 0 1', glow: ['b7'] }],
    steps: [
    { say: 'Tu torre está escondida detrás del caballo. Quítalo y llévate mi reina.', fen: '4k3/8/8/8/4N3/2q5/8/4RK2 w - - 0 1', go: ['e4c3'], yes: 'Jaque de la torre, y el caballo cobró. Dos en una.' },
    { say: 'Descubre el jaque y ataca a mi reina con el mismo salto.', fen: '4k3/1q6/8/8/4N3/8/8/4RK2 w - - 0 1', go: ['e4d6'], bad: { e4c5: 'Casi. Mi reina se mete en medio y se salva.' }, hint: 'Cualquier salto descubre a tu torre. ¿Cuál toca a mi reina?' },
    { say: 'Con un alfil atrás funciona igual. Llévate mi torre.', fen: '7k/8/8/1r6/3N4/2B5/8/6K1 w - - 0 1', go: ['d4b5'] }],
    quick: [
      { say: 'Descubre y captura.', fen: '3k4/7q/8/8/8/3B4/8/3R1K2 w - - 0 1', go: ['d3h7'], back: 0 },
      { say: 'Descubre y captura.', fen: '7k/8/2r5/4N3/3B4/8/8/6K1 w - - 0 1', go: ['e5c6'], back: 2 },
      { say: 'Descubre y ataca a mi reina.', fen: '4k3/8/8/8/4N3/6q1/8/3KR3 w - - 0 1', go: ['e4g3'], back: 1 }] },

  { id: 'inicio', name: 'Cómo empezar', group: 'Empezar y terminar', keep: ['Un peón del centro.', 'Saca caballos y alfiles.', 'Enroca pronto.'],
    talk: [
      { talk: true, say: 'Al principio todas están amontonadas. Se trata de abrirles paso, y hay tres cositas que siempre funcionan.', fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1' },
      { talk: true, say: 'Un peón al centro, caballos y alfiles afuera, y el rey a su casita. Míralo.', fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', demo: ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1c4', 'f8c5', 'e1g1'] }],
    steps: [
    { say: 'Vamos a abrir juntos una partida.', fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', line: ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1c4', 'f8c5', 'e1g1'], says: ['Primero, un peón al centro.', 'Un caballo, mirando al centro.', 'Afuera el alfil.', 'Y tu rey, a su casita.'], show: true, yes: 'Centro, piezas afuera, rey guardado. Eso es todo.' },
    { say: 'Ahora tú solita, igualito.', fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', line: ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1c4', 'f8c5', 'e1g1'], says: ['Un peón al centro.', 'Un caballo.', 'El alfil.', 'Tu rey.'] },
    { say: 'Saca una pieza que siga dormida.', fen: 'r1bqk2r/pppp1ppp/2n2n2/2b1p3/2B1P3/3P1N2/PPP2PPP/RNBQ1RK1 w kq - 0 6', go: ['b1c3', 'b1d2', 'c1e3', 'c1g5', 'c1d2'], bad: { c1h6: 'Ahí me lo como con un peón.' }, hint: 'Un caballo y un alfil no se han movido.' },
    { say: 'Ojo: mi reina y mi alfil apuntan junto a tu rey. Cuídate.', fen: 'rnb1k1nr/pppp1ppp/8/2b1p3/4P2q/2N5/PPPP1PPP/R1BQKBNR w KQkq - 4 4', want: 'keep', hint: 'Los dos miran a tu peón de f2. Cuídalo o tápalo.', yes: 'Con eso ya no hay mate rápido.' }],
    quick: [
      { say: 'Empieza bien.', fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', go: ['e2e4', 'd2d4', 'g1f3', 'c2c4', 'b1c3'], back: 0 },
      { say: 'Guarda a tu rey.', fen: 'r1bqkb1r/ppp2ppp/2np1n2/4p3/2B1P3/3P1N2/PPP2PPP/RNBQK2R w KQkq - 0 5', go: ['e1g1'], back: 0 },
      { say: 'Cuídate del mate rápido.', fen: 'rnb1k1nr/pppp1ppp/8/2b1p3/2B1P2q/3P4/PPP2PPP/RNBQK1NR w KQkq - 1 4', want: 'keep', back: 3 }] },

  { id: 'escalera', name: 'Mate con dos torres', group: 'Empezar y terminar', keep: ['Una cierra, la otra empuja.', 'Si mi rey se acerca, vete lejos por la misma fila.'],
    talk: [
      { talk: true, say: 'Tener más piezas no basta: hay que saber terminar. Con dos torres se hace una escalera.', fen: '8/8/8/8/2k5/7R/8/K5R1 w - - 0 1', glow: ['g1', 'h3'] },
      { talk: true, say: 'Una torre cierra una fila y la otra empuja al rey a la siguiente, hasta que se le acaba el tablero.', fen: '8/8/8/8/2k5/7R/8/K5R1 w - - 0 1', demo: ['g1g4', 'c4c5', 'h3h5', 'c5c6', 'g4g6', 'c6c7', 'h5h7', 'c7d8', 'g6g8'] }],
    // One whole ladder, move by move, with everything he answers
    steps: [
    { say: 'Hagamos la escalera completa. Primero cierra la fila 3: la torre de a2 sube a a3.', fen: '8/8/8/8/4k3/8/R7/1R4K1 w - - 0 1', go: ['a2a3'], bad: { b1b3: 'Con esa también se cierra. Esta vez hazlo con la de a2.' }, hint: 'La fila justo debajo de mi rey.' },
    { say: 'Ahora jaque con la otra: de b1 a b4. Mi rey tiene que subir.', fen: '8/8/8/8/4k3/R7/8/1R4K1 b - - 0 1', pre: ['e4d4'], go: ['b1b4'], hint: 'La misma fila donde está mi rey.' },
    { say: 'Mi rey se arrimó a esa torre. Llévala lejos por la misma fila, hasta h4.', fen: '8/8/8/8/1R1k4/R7/8/6K1 b - - 0 1', pre: ['d4c5'], go: ['b4h4', 'b4g4'], hint: 'Al otro lado del tablero está a salvo.' },
    { say: 'Sigue la escalera: la de atrás, de a3 a a5. Jaque.', fen: '8/8/8/2k5/7R/R7/8/6K1 b - - 0 1', pre: ['c5d5'], go: ['a3a5'], hint: 'Una cierra, la otra da jaque.' },
    { say: 'Y ahora la otra: de h4 a h6. Jaque, y sube otra vez.', fen: '8/8/8/R2k4/7R/8/8/6K1 b - - 0 1', pre: ['d5c6'], go: ['h4h6'], hint: 'Siempre sube la que quedó atrás.' },
    { say: 'La de a5 ya no puede subir: ahí la captura mi rey. Pásala primero a g5.', fen: '8/8/2k4R/R7/8/8/8/6K1 b - - 0 1', pre: ['c6b7'], go: ['a5g5', 'a5f5'], hint: 'Lejos de mi rey, por la misma fila.' },
    { say: 'Ahora sí, súbela: de g5 a g7. Jaque.', fen: '8/1k6/7R/6R1/8/8/8/6K1 b - - 0 1', pre: ['b7c7'], go: ['g5g7'], hint: 'La misma fila donde está mi rey.' },
    { say: 'Ya no le quedan filas. El último escalón: de h6 a h8.', fen: '8/2k3R1/7R/8/8/8/8/6K1 b - - 0 1', pre: ['c7d8'], go: ['h6h8'], hint: 'La última fila.', yes: '¡Jaque mate! Esa es la escalera.' },
    { say: 'Ahora tú solita, de principio a fin.', fen: '8/8/8/3k4/8/8/7R/6RK w - - 0 1', play: 'mate', hint: 'Una cierra, la otra da jaque.' }],
    quick: [
      { say: 'Jaque, y que suba.', fen: '8/8/8/8/3k4/7R/8/K5R1 w - - 0 1', go: ['g1g4'], back: 1 },
      { say: 'Sigue la escalera.', fen: '8/8/3k4/6R1/7R/8/8/K7 w - - 0 1', go: ['h4h6'], back: 4 },
      { say: 'El último escalón.', fen: '3k4/7R/6R1/8/8/8/8/K7 w - - 0 1', want: 'mate', back: 7 }] },

  { id: 'dama', name: 'Mate con la reina', group: 'Empezar y terminar', keep: ['La reina encierra, el rey se acerca.', 'Al final, la reina pegadita y cuidada.', 'Que no quede ahogado.'],
    talk: [
      { talk: true, say: 'Con la reina sola no alcanza: necesita a tu rey. Ella encierra al mío, tu rey se acerca, y lo terminan juntos.', fen: '8/8/8/3k4/8/8/1Q6/4K3 w - - 0 1', glow: ['b2', 'e1'] },
      { talk: true, say: 'Y así se ve el final: la reina pegadita a mi rey, y el tuyo cuidándola. Solo cuida no ahogarme.', fen: '6k1/4Q3/6K1/8/8/8/8/8 w - - 0 1', demo: ['e7g7'], arrows: ['g6g7'] }],
    steps: [
    { say: 'Tu reina me encierra a un salto de caballo de mi rey. Búscalo.', fen: '8/8/8/4k3/8/8/8/K2Q4 w - - 0 1', go: ['d1d3', 'd1g4', 'd1f3', 'd1d7'], hint: 'Imagina que la reina es un caballo que quisiera dar jaque.', yes: 'Mi caja ya es más chiquita.' },
    { say: 'Me moví. Sígueme igualito.', fen: '8/8/5k2/8/8/3Q4/8/K7 w - - 0 1', go: ['d3d5', 'd3e4', 'd3d7', 'd3h7'], hint: 'Otra vez a salto de caballo.' },
    { say: 'Ya estoy en la orilla. Trae a tu rey, la reina espera.', fen: '7k/5Q2/8/8/8/4K3/8/8 w - - 0 1', want: 'breathe', hint: 'Cuidado con ahogarme: déjame un pasito.' },
    { say: 'Remata.', fen: '7k/4Q3/5K2/8/8/8/8/8 w - - 0 1', want: 'mate' },
    { say: 'Todo completo: encierra, acércate y mate.', fen: '8/8/8/8/4k3/8/8/K6Q b - - 0 1', play: 'mate', pre: ['e4e5'], hint: 'Primero la reina me encierra. Luego viene tu rey.' }],
    quick: [
      { say: 'Mate en una.', fen: '3k4/8/3K4/8/8/8/8/7Q w - - 0 1', want: 'mate', back: 3 },
      { say: 'Mate en una.', fen: '7k/8/6K1/8/8/8/8/2Q5 w - - 0 1', want: 'mate', back: 3 },
      { say: 'Déjame un pasito.', fen: 'k7/2Q5/8/8/3K4/8/8/8 w - - 0 1', want: 'breathe', back: 2 }] }
];
if (typeof module !== 'undefined') module.exports = { CHESS_LESSONS };
