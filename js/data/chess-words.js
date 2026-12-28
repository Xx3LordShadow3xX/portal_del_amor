/* ========================================
   DATA / CHESS WORDS
   What is said over the board. Every list can be shortened, lengthened and changed freely.
   He speaks now and then, never after every move, and nobody ever jokes about her mistakes.
   ======================================== */

const CHESS_WORDS = {
  hello: ['¿Una partidita?', 'Acomodé las piezas. Bueno, casi todas.', 'Te hice chocolate para que pienses calientita.', 'Hoy juego en serio. Un poquito.', 'Pásale, mi vida, ya está puesto el tablero.'],
  back: ['Aquí dejamos la nuestra.', 'No moví nada, lo juro.', 'La cuidé mientras no estabas.'],
  start: ['Tú primero, preciosa.', 'Las claras salen primero. Tú tienes las claras.', 'Sin prisa, tenemos toda la tarde.'],
  startDark: ['Me tocó empezar. A ver…', 'Voy primero. Y luego tú, con calma.'],
  think: ['Mmm…', 'A ver, a ver…', 'Déjame ver bien esto.', 'Ay, qué buena está esta.'],
  took: ['Con permisito.', 'Esta me la llevo.', 'Perdón, perdón. Bueno, no tanto.', 'Me la guardo aquí conmigo.'],
  lost: ['¡Oye, esa era mía!', 'Ay. La quería mucho.', 'Me distraje viéndote.', 'Bien jugado, eh.', 'Tenía nombre, ¿sabes?'],
  lostQueen: ['¡Mi reina no! Bueno, la otra sigue enfrente de mí.', 'Se llevaron a mi reina. Mi reina se la llevó.'],
  check: ['Jaque, mi amor.', 'Jaque. Con cariño, pero jaque.', 'Ojito con tu rey: jaque.'],
  checked: ['Uy, jaque a mí.', 'Ya me estás correteando.', 'Mi rey dice que hola y que adiós.'],
  castle: ['Bien guardadito tu rey.', 'Ya se fue a su casita.'],
  idle: ['Tómate tu tiempo.', 'Aquí te espero, sin prisa.', '¿Más chocolate?', 'Te ves linda cuando piensas.'],
  win: ['¡Jaque mate! Me ganaste, y qué bonito.', '¡Jaque mate! Quiero la revancha y un beso.', 'Mate. Perdí la partida y estoy feliz, qué raro.'],
  loss: ['Jaque mate. Me la peleaste muchísimo.', 'Mate. Estuvo cerradísima, ¿otra?', 'Jaque mate, pero el chocolate lo hago yo.'],
  draw: { stalemate: 'Ahogado: nadie gana, nadie pierde. Empate.', fifty: 'Cincuenta jugadas sin capturas ni peones. Es empate.', three: 'Ya vimos esta posición tres veces. Empate.', material: 'Con lo que queda ya nadie puede dar mate. Empate.' },
  later: ['Aquí se queda, tal cual.', 'La seguimos cuando quieras.'],

  // Practising together. {mine} is a piece of his, {yours} one of hers
  wait: ['Espera, ¿viste {mine}?', 'Un segundito: mira {mine}.', 'Antes de seguir, checa {mine}.'],
  waitMate: 'Espera, ahí tengo un mate. Mira a tu rey.',
  help: { nudge: ['Fíjate en {yours}.', 'Yo miraría {yours}.'], mate: 'Hay un mate escondido por ahí.', square: 'Desde aquí sale algo bueno.', arrow: 'Mira, así.' },
  undone: ['Va de nuevo.', 'Aquí no pasó nada.'],

  // At the lessons
  yes: ['Eso.', 'Exacto.', 'Así mero.', 'Muy bien.', 'Perfecto, mi vida.', 'Eso es.'],
  almost: ['Esa también se puede. Ahora busca la otra.', 'No está mal, pero hay algo mejor.'],
  punish: ['Mira lo que puede hacer {mine}.', 'Ojo con {mine}.'],
  stale: 'Así mi rey queda ahogado y es empate. Busca otra.',
  notMate: 'Es jaque, pero todavía me escapo.', nudge: 'Con calma. Mira otra vez.', together: 'Vamos juntos: sigue la flecha.',
  quick: 'Tres rapiditas, a ver.', quickYes: '¡Ya la tienes!', quickBack: 'Vamos otra vez con esto y seguimos.',
  ready: '¿La sientes tuya?', done: ['Ya es tuya. Lo estás haciendo increíble.', 'Listo, ya la sabes. Qué rápido.', 'Una más que ya sabes.'],
  again: 'Antes de lo nuevo, una rapidita.',

  his: { 1: 'mi peón', 2: 'mi caballo', 3: 'mi alfil', 4: 'mi torre', 5: 'mi reina', 6: 'mi rey' },
  hers: { 1: 'tu peón', 2: 'tu caballo', 3: 'tu alfil', 4: 'tu torre', 5: 'tu reina', 6: 'tu rey' }
};
