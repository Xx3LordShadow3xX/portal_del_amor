/* ============================================================================
   LETTERS OF THE HOUSE  ·  change the words here, nothing else
   ============================================================================

   The notes she finds in the two houses. Each one comes a single time:
     'nieve', 'sol'       the welcome, the first time she is in that house
     '<house>/<room>'     the first time she is in that room, after its door
                          has opened
   All of them can be read again under "Mis corazones".

   Replace the text BETWEEN the two backticks ` ` with your own words. Leave
   the backticks and the comma after them where they are. New lines, accents,
   ñ, ¡ ¿ and emojis all work as they are. {pup} stands for the name of the
   little dog, {cat}, {dog}, {luna} and {saga} for the others. They arrive one
   after the other, so a note that can be found before should not count on them. A room without
   a note here simply has none.

   The repository of this page is PUBLIC: nothing in here that only the two of
   you may know.
   ============================================================================ */

const LETTERS = {

  /* ---------- Casa de la Nieve ---------- */

  // The welcome, in the living room
  'nieve': `¡Bienvenida a nuestra Casa de la Nieve, mi cati!
Afuera hace frío, pero la chimenea ya te estaba esperando. Ponte cómoda.
Y cuando quieras, ve a ver nuestra habitación, que ya está lista para ti. Está arriba, por el pasillo. <3`,

  // The bedroom, upstairs. Its first letter had one more line, from when it was read
  // in the living room: "Sube, {pup} ya no se aguanta las ganas de enseñártelo. <3"
  'nieve/dormitorio': `Mi cati hermosa:
Nuestra salita no es suficiente para tu mente creativa, así que le hice un cuarto más. Es tuyo, no cuesta ni un corazón.
Las otras puertas también se abren, poquito a poquito. ¿Qué habrá detrás? <3`,

  'nieve/cocina': `Aquí el chocolate caliente siempre alcanza para dos. Yo lavo los trastes y tú pruebas las galletas.`,

  'nieve/bano': `Agua calientita, mucha espuma y un patito que ya se siente el dueño de la tina.`,

  'nieve/vestidor': `Un closet enterito para ti. Pruébate todo con calma, que a mí me encantas hasta en pijama.`,

  'nieve/estudio': `Para tus ideas, tus libros y tus dibujos. Si me asomo a cada rato no es por curioso, es que me gusta verte concentrada.`,

  'nieve/musica': `Toca lo que quieras, aunque sea con un solo dedo. Yo aplaudo desde la primera nota, aunque te equivoques. Sobre todo si te equivocas.`,

  // Secret rooms
  'nieve/cine': `¡Lo encontraste! Tú escoges la película y yo llevo las palomitas. Si te duermes a la mitad, luego te cuento el final.`,

  'nieve/spa': `Shhh, aquí no existen los pendientes. Respira hondo y descansa, que te lo has ganado.`,

  'nieve/sauna': `Calorcito de madera mientras afuera cae la nieve. Cinco minutos más, y luego otros cinco.`,

  /* ---------- Casa del Sol ---------- */

  // The welcome, in the living room
  'sol': `¡Bienvenida a la Casa del Sol, mi cati!
Aquí huele a flores y nadie tiene prisa. Quítate los zapatos y quédate todo el rato que quieras.
Afuera te espera el jardín, y arriba, en la terraza, la mejor vista de todas. Bueno, la segunda. <3`,

  // The bedroom has a lock here: she opened it herself
  'sol/dormitorio': `Esta habitación la abriste tú, y por eso me gusta todavía más.
Tu mente creativa necesita mucho espacio, así que en esta casa también hay puertas esperándote. Escoge la que quieras, yo te sigo. <3`,

  'sol/cocina': `Huele a pan y a limón. Aquí se desayuna sin reloj, y el jugo lo exprimo yo.`,

  'sol/bano': `Por la ventana se oyen los pájaros. Canta todo lo que quieras, yo te hago los coros desde la terraza.`,

  'sol/vestidor': `¿Ves? Tu closet te siguió hasta acá. No olvides el sombrero, que hoy el sol anda muy contento.`,

  'sol/taller': `Pinta lo que quieras: el papel, la mesa y, si te ganan las ganas, también mi nariz. Aquí nada se mancha, todo se decora.`,

  'sol/jardin': `Las flores ya preguntaban por ti. Les dije que ibas a llegar, y se pusieron de todos los colores.`,

  'sol/piscina': `El último en llegar al agua prepara las limonadas. (Ya sé que voy a ser yo.)`,

  'sol/invernadero': `Aquí todo crece despacito y bonito, como lo nuestro. Platícales a las plantas, que sí te escuchan.`,

  // Secret rooms
  'sol/verano': `¡Descubriste el cine de las estrellas! Trae una cobijita, que la función empieza cuando se mete el sol.`,

  'sol/arbol': `La contraseña es un abrazo. Listo, ya puedes pasar a nuestro escondite. Aquí arriba nadie nos encuentra.`,
};
