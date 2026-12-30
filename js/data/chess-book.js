/* ========================================
   DATA / CHESS BOOK
   What stands in her chess notebook (js/game/chess/book.js), and the names of the openings.

   A page: { id, sec, name, need, text, tip, show, steps }
     id     never change it, it is kept in what she has saved      sec   its part of the notebook
     need   the lesson that opens it. Without one it opens when it happens in a game
     hint   what a closed page says        value   of a piece      piece   its number in rules.js
     show   what plays on the right, again and again: { fen, line, says }. '-' in a line: the
            other side waits. says: one sentence for every move, '' keeps the one before
     steps  what she does under "Practicar", as in js/data/chess-lessons.js. Without steps it is
            the three quick moves of the lesson     extra   not needed for a full notebook

   An opening or a defence has `says` instead of steps: one sentence for each of her moves. dark: she has the
   dark pieces. A rival has `who`, and is called what the house calls them.

   OPENINGS. They are recognised in her games by the position on the board, so
   it does not matter in which order the moves came. The longest one that fits gives the name.

     id     never change it, it is kept in what she has saved      name   what she reads
     lines  the moves as 'e2e4', one text for each way to get there
   ======================================== */

const CHESS_OPENINGS = [
  { id: 'italiana', name: 'Italiana', lines: ['e2e4 e7e5 g1f3 b8c6 f1c4'] },
  { id: 'espanola', name: 'Española', lines: ['e2e4 e7e5 g1f3 b8c6 f1b5'] },
  { id: 'caballos', name: 'Cuatro caballos', lines: ['e2e4 e7e5 g1f3 b8c6 b1c3 g8f6'] },
  { id: 'gambito', name: 'Gambito de dama', lines: ['d2d4 d7d5 c2c4', 'd2d4 d7d5 c2c4 e7e6', 'd2d4 d7d5 c2c4 d5c4'] },
  { id: 'londres', name: 'Londres', lines: ['d2d4 d7d5 c1f4', 'd2d4 g8f6 c1f4', 'd2d4 d7d5 g1f3 g8f6 c1f4', 'd2d4 e7e6 c1f4'] },
  { id: 'siciliana', name: 'Siciliana', lines: ['e2e4 c7c5'] },
  { id: 'francesa', name: 'Francesa', lines: ['e2e4 e7e6', 'e2e4 e7e6 d2d4 d7d5'] },
  { id: 'caro', name: 'Caro-Kann', lines: ['e2e4 c7c6', 'e2e4 c7c6 d2d4 d7d5'] },
  { id: 'escandinava', name: 'Escandinava', lines: ['e2e4 d7d5'] },
  { id: 'escocesa', name: 'Escocesa', lines: ['e2e4 e7e5 g1f3 b8c6 d2d4'] },
  { id: 'vienesa', name: 'Vienesa', lines: ['e2e4 e7e5 b1c3'] },
  { id: 'alfil', name: 'Apertura de alfil', lines: ['e2e4 e7e5 f1c4'] },
  { id: 'gambitorey', name: 'Gambito de rey', lines: ['e2e4 e7e5 f2f4'] },
  { id: 'rusa', name: 'Defensa rusa', lines: ['e2e4 e7e5 g1f3 g8f6'] },
  { id: 'philidor', name: 'Philidor', lines: ['e2e4 e7e5 g1f3 d7d6'] },
  { id: 'pirc', name: 'Pirc', lines: ['e2e4 d7d6'] },
  { id: 'moderna', name: 'Moderna', lines: ['e2e4 g7g6'] },
  { id: 'alekhine', name: 'Alekhine', lines: ['e2e4 g8f6'] },
  { id: 'eslava', name: 'Eslava', lines: ['d2d4 d7d5 c2c4 c7c6'] },
  { id: 'indiarey', name: 'India de rey', lines: ['d2d4 g8f6 c2c4 g7g6'] },
  { id: 'holandesa', name: 'Holandesa', lines: ['d2d4 f7f5'] },
  { id: 'inglesa', name: 'Inglesa', lines: ['c2c4'] },
  { id: 'reti', name: 'Réti', lines: ['g1f3'] },
  { id: 'peonrey', name: 'Peón de rey', lines: ['e2e4', 'e2e4 e7e5', 'e2e4 e7e5 g1f3', 'e2e4 e7e5 g1f3 b8c6'] },
  { id: 'peondama', name: 'Peón de dama', lines: ['d2d4', 'd2d4 d7d5', 'd2d4 g8f6'] }
];

const CHESS_SECTIONS = { piezas: 'Piezas', jugadas: 'Jugadas', mates: 'Jaques mate', aperturas: 'Aperturas', defensas: 'Defensas', momentos: 'Momentos', rivales: 'Rivales', acertijos: 'Acertijos' };

// A line under the name of a part, where it needs one
const CHESS_ABOUT = { aperturas: 'Tienes las claras, y empiezas tú.', defensas: 'Tienes las oscuras: el otro empieza y tú contestas.' };

const CHESS_PAGES = [
  /* ---------- Piezas ---------- */
  { id: 'peon', sec: 'piezas', name: 'El peón', need: 'peon', piece: 1, value: 'Vale 1', text: 'Es el más chiquito y nunca se devuelve. Camina derecho, pero captura de ladito. Y si llega hasta el fondo, se vuelve la pieza que quieras.', tip: 'Dos peones juntos se cuidan. Uno solito sufre.',
    show: [{ fen: '6k1/8/8/3p4/8/8/4P3/6K1 w - - 0 1', line: ['e2e4', '-', 'e4d5', '-', 'd5d6'], says: ['La primera vez puede dar dos pasos.', '', 'Captura en diagonal.', '', 'Y camina siempre de frente.'] }, { fen: '7k/8/4P3/8/8/8/8/6K1 w - - 0 1', line: ['e6e7', '-', 'e7e8q'], says: ['Le falta un paso…', '', '¡Reina!'] }] },
  { id: 'caballo', sec: 'piezas', name: 'El caballo', need: 'caballo', piece: 2, value: 'Vale 3', text: 'Se mueve en L: dos y una. Es el único que salta por encima de los demás, por eso nadie lo ve venir.', tip: 'En el centro alcanza ocho casillas. En una esquina, apenas dos.',
    show: [{ fen: '6k1/8/8/3p4/1PPP4/1PNP4/1PPP4/6K1 w - - 0 1', line: ['c3d5', '-', 'd5e3', '-', 'e3f5'], says: ['Rodeado, y sale igual: salta.', '', 'Dos y una.', '', 'Siempre cae en el otro color.'] }] },
  { id: 'alfil', sec: 'piezas', name: 'El alfil', need: 'alfil', piece: 3, value: 'Vale 3', text: 'Va en diagonal, lo lejos que quiera, y toda la vida se queda en su color. Tienes uno para cada color.', tip: 'Dale una diagonal larga y sin peones en el camino.',
    show: [{ fen: '6k1/8/1p6/8/8/8/5B2/6K1 w - - 0 1', line: ['f2b6', '-', 'b6d8', '-', 'd8h4'], says: ['De esquina a esquina, y captura lo que encuentra.', '', 'Siempre en diagonal.', '', 'Y siempre en su mismo color.'] }] },
  { id: 'torre', sec: 'piezas', name: 'La torre', need: 'torre', piece: 4, value: 'Vale 5', text: 'Va derecho: adelante, atrás o de lado, lo lejos que quiera. Al principio está encerrada en su esquina, y hay que tenerle paciencia.', tip: 'Ponla en una columna sin peones. Ahí manda ella.',
    show: [{ fen: '6k1/8/8/3p4/8/8/3R4/6K1 w - - 0 1', line: ['d2d5', '-', 'd5a5', '-', 'a5a7'], says: ['Derecho, y se lleva lo que encuentra.', '', 'De lado también.', '', 'Lo lejos que quiera.'] }] },
  { id: 'reina', sec: 'piezas', name: 'La reina', need: 'reina', piece: 5, value: 'Vale 9', text: 'Va derecho y en diagonal, lo lejos que quiera. Es la más fuerte de todas. No sé a quién me recuerda.', tip: 'No la saques tan temprano: todos la van a perseguir.',
    show: [{ fen: '6k1/8/8/7p/8/8/3Q4/6K1 w - - 0 1', line: ['d2d6', '-', 'd6h2', '-', 'h2h5'], says: ['Derecho, como la torre.', '', 'En diagonal, como el alfil.', '', 'Y captura de las dos maneras.'] }] },
  { id: 'rey', sec: 'piezas', name: 'El rey', need: 'rey', piece: 6, value: 'No tiene precio', text: 'Da un solo paso, para cualquier lado. No es rápido, pero sin él se acaba la partida. Por eso los demás lo cuidan.', tip: 'Al principio, bien guardado. Al final, cuando quedan pocos, él también ayuda.',
    show: [{ fen: '6k1/8/8/8/3p4/3K4/8/8 w - - 0 1', line: ['d3d4', '-', 'd4e5', '-', 'e5e6'], says: ['Un pasito, y también captura.', '', 'Para cualquier lado.', '', 'Nunca a donde lo puedan capturar.'] }] },

  /* ---------- Jugadas ---------- */
  { id: 'enroque', sec: 'jugadas', name: 'El enroque', need: 'enroque', text: 'El rey da dos pasos hacia la torre, y la torre salta al otro lado. Es la única vez que se mueven dos piezas juntas.', tip: 'Hazlo temprano. Ni el rey ni esa torre se pueden haber movido antes.',
    show: [{ fen: 'r3k2r/pppppppp/8/8/8/8/PPPPPPPP/R3K2R w KQkq - 0 1', line: ['e1g1', 'e8c8'], says: ['El corto: hacia la torre cercana.', 'El largo: hacia la otra.'] }] },
  { id: 'coronar', sec: 'jugadas', name: 'Coronar', need: 'peon', text: 'Cuando un peón llega hasta el fondo se convierte en la pieza que tú quieras. Casi siempre conviene la reina.', tip: 'Al final de la partida, un peón que ya nadie puede frenar vale oro.',
    show: [{ fen: '8/2P2k2/8/8/8/8/8/6K1 w - - 0 1', line: ['c7c8q', 'f7e7', 'c8c7'], says: ['El último pasito, y se vuelve reina.', '', 'Y de una se pone a trabajar.'] }], steps: [{ say: 'A este peón le falta un paso. Llévalo hasta el fondo.', fen: '8/2P2k2/8/8/8/8/8/6K1 w - - 0 1', go: ['c7c8q'], hint: 'De frente, y escoges la pieza que quieras. La reina es la más fuerte.' }, { say: 'Aquí puede llegar de dos maneras. Una se lleva algo de paso.', fen: '1r3k2/2P5/8/8/8/8/8/6K1 w - - 0 1', go: ['c7b8q'], hint: 'El peón captura en diagonal.', yes: '¡Torre y reina en la misma jugada!' }] },
  { id: 'tenedor', sec: 'jugadas', name: 'El tenedor', need: 'tenedor', text: 'Una sola pieza ataca a dos al tiempo. El otro solo puede salvar a una, y tú te llevas la que quede.', tip: 'El caballo es el mejor para esto. Busca casillas desde donde mire al rey y a algo más.',
    show: [{ fen: 'r3k3/8/8/1N6/8/8/8/6K1 w - - 0 1', line: ['b5c7', 'e8d7', 'c7a8'], says: ['El caballo mira al rey y a la torre.', 'El rey tiene que correr…', '…y la torre se queda sola.'] }] },
  { id: 'clavada', sec: 'jugadas', name: 'La clavada', need: 'clavada', text: 'Una pieza se queda quieta porque detrás de ella está su rey. Si se quitara, sería jaque. Está clavada.', tip: 'A una pieza clavada se le puede atacar con calma: no se va a ir.',
    show: [{ fen: 'r3k3/8/2n5/8/8/8/8/4KB2 w - - 0 1', line: ['f1b5', 'a8b8', 'b5c6'], says: ['El caballo tapa a su rey: no puede moverse.', 'Hace otra cosa, porque el caballo no puede.', 'Y tú te lo llevas.'] }] },
  { id: 'descubierta', sec: 'jugadas', name: 'Jaque a la descubierta', need: 'descubierta', text: 'Mueves una pieza, y la que estaba detrás de ella es la que da jaque. Son dos jugadas en una.', tip: 'Aprovecha: mientras el rey corre, la pieza que moviste puede atacar lo que quiera.',
    show: [{ fen: '4k3/1r6/8/8/4N3/8/8/4RK2 w - - 0 1', line: ['e4c5', 'e8f7', 'c5b7'], says: ['El caballo se quita, y la torre da jaque.', 'El rey tiene que salir de ahí.', 'Y el caballo cobra.'] }] },
  { id: 'alpaso', sec: 'jugadas', name: 'Captura al paso', need: 'alpaso', text: 'Si un peón da dos pasos para pasarte de largo, tu peón lo puede capturar como si hubiera dado uno solo.', tip: 'Solo se puede en la jugada siguiente. Si la dejas pasar, ya no.',
    show: [{ fen: '6k1/3p4/8/4P3/8/8/8/6K1 b - - 0 1', line: ['d7d5', 'e5d6'], says: ['Dos pasos, y queda justo al lado.', 'Y tu peón lo captura al paso.'] }] },

  /* ---------- Jaques mate ---------- */
  { id: 'pasillo', sec: 'mates', name: 'El pasillo', need: 'mate', text: 'El rey está detrás de sus propios peones, muy tranquilo. Una torre entra por la última fila, y no tiene por dónde salir.', tip: 'Que no te pase a ti: súbele un peón a tu rey, para que tenga una ventanita.',
    show: [{ fen: '6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1', line: ['d1d8'], says: ['Sus peones le cierran la puerta. Mate.'] }], steps: [{ say: 'Sus propios peones lo encierran. ¿Por dónde entra la torre?', fen: '6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1', want: 'mate', hint: 'Hasta la última fila.' }, { say: 'Ahora hay una torre cuidando. Pero tú tienes dos.', fen: 'r5k1/5ppp/8/8/8/8/R4PPP/R5K1 w - - 0 1', want: 'mate', hint: 'Captura la que cuida la fila.', yes: 'Una abre y la otra la cuida.' }] },
  { id: 'escalera', sec: 'mates', name: 'La escalera', need: 'escalera', text: 'Dos torres se turnan: una le cierra una fila, la otra le quita la siguiente. El rey va subiendo escalones hasta que no quedan más.', tip: 'Si el rey se le acerca a una torre, llévala lejos por la misma fila.',
    show: [{ fen: '8/8/2k5/7R/8/8/8/K5R1 w - - 0 1', line: ['g1g6', 'c6c7', 'h5h7', 'c7d8', 'g6g8'], says: ['Una le quita esta fila.', '', 'La otra, la siguiente.', '', 'Y se acabó la escalera. Mate.'] }] },
  { id: 'beso', sec: 'mates', name: 'El beso', need: 'dama', text: 'La reina se pone pegadita al rey, y alguien la cuida. No la puede capturar y no se puede ir. El mate más cariñoso que hay.', tip: 'Lo importante es quien la cuida. Sin eso, el rey se la lleva.',
    show: [{ fen: '4k3/8/4K3/8/7Q/8/8/8 w - - 0 1', line: ['h4e7'], says: ['Pegadita a él, y el rey la cuida. Mate.'] }, { fen: '5rk1/5pp1/8/7Q/8/3B4/8/6K1 w - - 0 1', line: ['h5h7'], says: ['Aquí la cuida el alfil, desde lejos.'] }], steps: [{ say: 'Lleva a tu reina pegadita a mi rey. Tu rey la cuida.', fen: '4k3/8/4K3/8/7Q/8/8/8 w - - 0 1', go: ['h4e7'], hint: 'Justo delante de mi rey.' }, { say: 'Aquí la cuida tu alfil. ¿Dónde le da el beso?', fen: '5rk1/5pp1/8/7Q/8/3B4/8/6K1 w - - 0 1', want: 'mate', hint: 'Mira a dónde llega el alfil.' }] },
  { id: 'pastor', sec: 'mates', name: 'El mate del pastor', need: 'inicio', text: 'Cuatro jugadas y listo. La reina y el alfil apuntan los dos al peón de f7, que al principio solo lo cuida el rey.', tip: 'Si te lo quieren hacer a ti: saca un caballo o sube un peón para tapar a la reina.',
    show: [{ fen: '', line: ['e2e4', 'e7e5', 'f1c4', 'b8c6', 'd1h5', 'g8f6', 'h5f7'], says: ['', '', 'El alfil apunta a f7.', '', 'La reina también.', 'Si no se da cuenta…', '…mate.'] }], steps: [{ say: '', fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', line: ['e2e4', 'e7e5', 'f1c4', 'b8c6', 'd1h5', 'g8f6', 'h5f7'], says: ['Primero, el peón de siempre: dos pasos al centro.', 'El alfil, mirando a f7.', 'Ahora la reina, apuntando al mismo peón.', 'No me di cuenta. ¡Captúralo!'], show: true }] },
  { id: 'coz', sec: 'mates', name: 'La coz', need: 'tenedor', text: 'El rey está tan rodeado por los suyos que no puede ni respirar. Entonces llega un caballo, que salta, y es mate. Es rarísimo.', tip: 'Si te sale en una partida de verdad, me llamas. En serio.',
    show: [{ fen: 'r5rk/ppp3pp/8/4N3/8/8/PPP3PP/6K1 w - - 0 1', line: ['e5f7'], says: ['Todos los suyos alrededor, y el caballo salta. Mate.'] }], steps: [{ say: 'Mi rey no tiene ni una casilla libre. ¿Quién llega saltando?', fen: 'r5rk/ppp3pp/8/4N3/8/8/PPP3PP/6K1 w - - 0 1', want: 'mate', hint: 'El único que salta.' }, { say: 'Otra vez, desde el otro lado.', fen: '6rk/6pp/7N/8/8/8/6PP/6K1 w - - 0 1', want: 'mate', hint: 'Dos y una, hacia mi rey.', yes: 'Eso casi nadie lo ve.' }] },

  /* ---------- Aperturas ---------- */
  { id: 'italiana', sec: 'aperturas', name: 'La italiana', need: 'inicio', text: 'La primera que aprende casi todo el mundo, y sigue siendo buena toda la vida. Peón al centro, caballo, y el alfil mirando lejos.', tip: 'Después de esto ya puedes enrocar. Rapidito y bien guardada.',
    show: [{ fen: '', line: ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1c4'], says: ['El centro es tuyo.', '', 'El caballo ataca ese peón.', '', 'Y el alfil mira hacia el rey.'] }], says: ['Peón al centro.', 'El caballo, atacando mi peón.', 'Y el alfil, mirando hacia mi rey.'] },
  { id: 'espanola', sec: 'aperturas', name: 'La española', need: 'inicio', text: 'Empieza igual que la italiana, pero el alfil va un paso más allá y molesta al caballo que cuida el centro.', tip: 'Si te lo espantan con un peón, retíralo con calma. Sigue siendo buena.',
    show: [{ fen: '', line: ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1b5'], says: ['Peón al centro.', '', 'Caballo afuera.', '', 'Y el alfil le respira en la nuca al caballo.'] }], says: ['Peón al centro.', 'El caballo, como siempre.', 'Y el alfil hasta donde está mi caballo.'] },
  { id: 'caballos', sec: 'aperturas', name: 'Los cuatro caballos', need: 'inicio', text: 'Los cuatro salen a saludar antes que nadie. Es tranquila, pareja y muy bonita de ver.', tip: 'Los caballos hacia el centro, nunca hacia el borde.',
    show: [{ fen: '', line: ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'b1c3', 'g8f6'], says: ['', '', 'Uno.', 'Dos.', 'Tres.', 'Y cuatro.'] }], says: ['Peón al centro.', 'Sale el primer caballo.', 'Y ahora el otro.'] },
  { id: 'gambito', sec: 'aperturas', name: 'Gambito de dama', need: 'inicio', text: '«Dama» es otro nombre de la reina. Le ofreces un peón de regalo a cambio del centro. Parece un descuido, y no lo es.', tip: 'Si te lo acepta, no te afanes: casi siempre lo recuperas.',
    show: [{ fen: '', line: ['d2d4', 'd7d5', 'c2c4', 'd5c4', 'e2e3', 'g8f6', 'f1c4'], says: ['El peón de la reina.', '', '¿Lo quieres? Tómalo.', 'Lo tomó.', '', '', 'Y aquí te lo cobras.'] }], says: ['Esta vez, el peón que está delante de tu reina.', 'Y ahora me ofreces este otro.'] },
  { id: 'londres', sec: 'aperturas', name: 'La Londres', need: 'inicio', text: 'La puedes jugar casi igual contra lo que sea. Peón al centro y el alfil sale temprano, antes de que la puerta se le cierre.', tip: 'Perfecta para un día en que no quieres pensar mucho al principio.',
    show: [{ fen: '', line: ['d2d4', 'd7d5', 'c1f4', 'g8f6', 'e2e3'], says: ['El peón de la reina.', '', 'El alfil sale primero.', '', 'Y ahora sí se cierra la puerta.'] }], says: ['El peón que está delante de tu reina.', 'El alfil sale antes que nadie.', 'Y un pasito para cerrar la puerta.'] },
  /* ---------- Defensas: the other side begins ---------- */
  { id: 'siciliana', sec: 'defensas', name: 'La siciliana', need: 'inicio', dark: true, text: 'Para cuando tienes las oscuras. En vez de copiarle el peón, le disputas el centro desde un lado. Es peleona.', tip: 'Salen partidas enredadas. Si quieres calma, hoy no es el día.',
    show: [{ fen: '', line: ['e2e4', 'c7c5', 'g1f3', 'd7d6'], says: ['Él va al centro…', '…y tú contestas de lado.', '', 'Y le abres camino a tu alfil.'] }], says: ['Yo ya moví. Contesta con el peón de c7, dos pasos.', 'Y ahora un pasito con el de d7.'] },
  { id: 'francesa', sec: 'defensas', name: 'La francesa', need: 'inicio', dark: true, text: 'Con las oscuras: un pasito tímido, y a la siguiente le atacas el centro con otro peón que ya está cuidado.', tip: 'Es firme como una pared. Al alfil de las casillas claras le cuesta salir: tenle paciencia.',
    show: [{ fen: '', line: ['e2e4', 'e7e6', 'd2d4', 'd7d5'], says: ['Él va al centro…', 'Un pasito, con cara de inocente.', '', '¡Y ahí le atacas el centro!'] }], says: ['Yo ya moví. Un solo pasito con el peón de e7.', 'Y ahora dos pasos con el de d7.'] },
  { id: 'caro', sec: 'defensas', name: 'La Caro-Kann', need: 'inicio', dark: true, text: 'Prima de la francesa, también para las oscuras. Empieza con el peón de al lado, y así el alfil sí encuentra la puerta abierta.', tip: 'Calmada y sólida. Ideal para que el otro se desespere.',
    show: [{ fen: '', line: ['e2e4', 'c7c6', 'd2d4', 'd7d5'], says: ['Él va al centro…', 'Un pasito por aquí, preparando.', '', 'Y ahora sí, al centro.'] }], says: ['Yo ya moví. Un pasito con el peón de c7.', 'Y ahora dos pasos con el de d7.'] },
  { id: 'escandinava', sec: 'defensas', name: 'La escandinava', need: 'inicio', dark: true, text: 'Sin rodeos: a la primera jugada ya estás peleando el centro. Tu reina sale temprano, captura, y se pone a salvo a un lado.', tip: 'Es la excepción: aquí la reina sí madruga. Pero que no se quede en el centro.',
    show: [{ fen: '', line: ['e2e4', 'd7d5', 'e4d5', 'd8d5', 'b1c3', 'd5a5'], says: ['Él va al centro…', '¡Y tú se lo discutes de una!', '', 'Recuperas el peón.', 'El caballo la ataca…', '…y ella se va para un lado, tranquila.'] }], says: ['Yo ya moví. Atácame el centro con el peón de d7, dos pasos.', 'Me llevé tu peón. Recupéralo con la reina.', 'Mi caballo la mira. Llévala a a5.'] },
  { id: 'indiarey', sec: 'defensas', name: 'La india de rey', need: 'inicio', dark: true, text: 'Para cuando empiezan con el peón de la reina. Dejas que el otro llene el centro, y tú armas una casita para tu rey, con el alfil vigilando desde la esquina.', tip: 'Ese alfil es el alma de todo. No lo cambies así no más.',
    show: [{ fen: '', line: ['d2d4', 'g8f6', 'c2c4', 'g7g6', 'b1c3', 'f8g7'], says: ['Él empieza con el peón de la reina…', 'Tu caballo sale primero.', '', 'Un pasito, y le abres la puerta al alfil.', '', 'Desde ahí mira todo el tablero.'] }], says: ['Yo ya moví. Saca el caballo de g8 hacia el centro.', 'Un solo pasito con el peón de g7.', 'Y tu alfil, a la casilla que quedó libre: g7.'] },

  /* ---------- Momentos ---------- */
  { id: 'primera', sec: 'momentos', name: 'La primera', piece: 6, hint: 'El día que ganes por primera vez, sin ayuda.', text: 'Tu primera victoria. Empezaste sin saber qué era un jaque, y mira. Esta página la voy a leer yo más veces que tú.', tip: 'Aquí a la derecha está cómo terminó. Se puede ver las veces que quieras.' },
  { id: 'intacta', sec: 'momentos', name: 'La reina intacta', piece: 5, hint: 'Gana una partida sin perder tu reina.', text: 'Ganaste, y tu reina llegó al final sin un rasguño. Así se cuida a alguien importante.', tip: 'Cuando tu reina esté atacada, mira primero a dónde se puede ir.' },
  { id: 'remontada', sec: 'momentos', name: 'La remontada', piece: 2, hint: 'Gana una que parecía perdida.', text: 'Ibas perdiendo, y por bastante. Y no te rendiste, y la ganaste. Me encantas cuando te pones terca.', tip: 'Mientras tengas piezas hay partida. Al otro también se le escapan cosas.' },
  { id: 'dificil', sec: 'momentos', name: 'En difícil', piece: 4, extra: true, hint: 'Una muy grande. Solo para cuando tengas ganas.', text: 'Ganaste en difícil. No tengo nada que enseñarte. Bueno, sí: enséñame tú.', tip: 'Guarda esta página para presumirla.' },

  /* ---------- Rivales ---------- */
  { id: 'him', sec: 'rivales', name: 'Yo', who: 'him', text: 'Tu profesor, tu rival y el que hace el chocolate. Me distraigo fácil, porque la rival está muy linda.', tip: 'Cuando digo «a ver, a ver», es que no vi nada.' },
  { id: 'cat', sec: 'rivales', who: 'cat', text: 'Captura todo lo que se mueva, le convenga o no. Si le pones algo delante, le va a dar con la pata.', tip: 'Ofrécele una pieza bien cuidada. No se aguanta.' },
  { id: 'luna', sec: 'rivales', who: 'luna', text: 'Callada, quieta, y de pronto ya caíste. Le gustan las trampas pequeñitas y las siestas largas.', tip: 'Antes de llevarte algo gratis, pregúntate por qué lo dejó ahí.' },
  { id: 'dog', sec: 'rivales', who: 'dog', text: 'La genio de la casa. Planea, no desperdicia nada, y después pide una galleta como si no hubiera pasado nada.', tip: 'Saca todas tus piezas antes de atacarla. Contra ella no sirve ir de afán.' },
  { id: 'saga', sec: 'rivales', who: 'saga', text: 'Juega suavecito y se esconde detrás de sus peones. No es miedo, es estrategia. Bueno, un poquito de miedo.', tip: 'No va a salir a buscarte. Tómate tu tiempo y abre un hueco.' },
  { id: 'pup', sec: 'rivales', who: 'pup', text: 'Ataca primero y piensa después. A veces ni después. Es la rival más feliz que vas a tener.', tip: 'Guarda a tu rey temprano y espera: sola se queda sin defensa.' },

  /* ---------- Acertijos: how far she is with every theme, js/game/chess/puzzles.js ---------- */
  { id: 'a-mate1', sec: 'acertijos', theme: 'mate1', name: 'Mate en una', text: 'Una sola jugada, y se acabó. Son los más cortos y los que más se escapan en las partidas de verdad.', tip: 'Antes de mover, prueba todos los jaques en tu cabeza. No son tantos.' },
  { id: 'a-mate2', sec: 'acertijos', theme: 'mate2', name: 'Mate en dos', text: 'La primera jugada cierra la puerta, la segunda remata. A veces la primera ni siquiera es jaque, y por eso sorprende.', tip: 'Pregúntate: ¿a dónde se puede ir el rey? Quítale eso primero.' },
  { id: 'a-mate3', sec: 'acertijos', theme: 'mate3', name: 'Mate en tres', text: 'Tres jugadas tuyas, y cada una le deja menos aire al rey. Aquí ya estás pensando como una grande.', tip: 'Mira los jaques más fuertes primero: dejan pocas respuestas.' },
  { id: 'a-tenedores', sec: 'acertijos', theme: 'tenedor', name: 'Tenedores', text: 'Una pieza ataca a dos al tiempo, y solo se puede salvar una. Primero la buscas, después la cobras.', tip: 'Los caballos hacen los mejores, pero la reina y los peones también saben.' },
  { id: 'a-clavadas', sec: 'acertijos', theme: 'clavada', name: 'Clavadas', text: 'Una pieza no se puede mover por lo que tiene detrás. Eso significa que tampoco cuida nada.', tip: 'Mira las filas y las diagonales donde está el rey. Ahí se esconden.' },
  { id: 'a-descubiertas', sec: 'acertijos', theme: 'descubierta', name: 'Descubiertas', text: 'Se mueve una, y ataca la que estaba detrás. Es como abrir una cortina.', tip: 'La pieza que se mueve queda libre de hacer daño donde quiera. Aprovecha.' },
  { id: 'a-piezas-gratis', sec: 'acertijos', theme: 'pieza', name: 'Ganar una pieza', text: 'Algo quedó mal cuidado. A veces está a la vista, y a veces hay que dar un pasito antes.', tip: 'Cuenta quién ataca y quién cuida. Si atacan más de los que cuidan, hay algo.' },
  { id: 'a-salvarse', sec: 'acertijos', theme: 'salvar', name: 'Salvarse', text: 'Aquí la que está en problemas eres tú, y hay una sola jugada que lo arregla. Defender también es jugar bonito.', tip: 'Las mejores defensas hacen algo más: atacan, o dan jaque.' },
  { id: 'a-finales', sec: 'acertijos', theme: 'finales', name: 'Finales', text: 'Quedan poquitas piezas, y un paso de más cambia todo. El rey ahora sí sale a trabajar.', tip: 'Un peón que nadie alcanza vale una reina.' }
];
