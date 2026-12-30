/* ============================================================================
   NUESTRA HISTORIA  ·  change the words here, nothing else
   ============================================================================

   The places are found one after the other. Each of these notes comes a single
   time, when its place opens, and stays in "Mis corazones", under the title
   below. Replace the text BETWEEN the two backticks ` ` with your own words.

     name    how the chapter is called on that page
     text    the note. {cat}, {dog}, {luna}... stand for their names
     hint    the one line that is shown while this chapter is the next one.
             It should make curious, and never tell everything
     go      the button that leads there

   Leave id and world as they are.
   The repository of this page is PUBLIC: nothing in here that only the two of
   you may know.
   ============================================================================ */

const STORY = {
  title: 'Nuestra historia',
  later: 'Luego',
  empty: 'Todo empieza con un botón rosado.',
  end: 'Por ahora ya encontraste todo lo que escondí. Por ahora.',

  chapters: [
    { id: 'casa', world: 'love-snow', name: 'Una luz prendida', go: 'Vamos',
      hint: 'Mira unos cuantos cielos. En uno de ellos hay una ventana sin luz.',
      text: `Dejé una luz prendida para ti.
Ve a Cabaña Nevada y toca la puerta. Afuera hace frío, pero adentro no.` },

    { id: 'pesca', world: 'cherry-blossoms', name: 'Huellitas', go: 'Vamos',
      hint: 'Junto a la puerta de la sala hay un plato vacío. Alguien ronda por ahí.',
      text: `{cat} huele a pescado y no quiere contar por qué.
Ve a Cerezos en Flor y mira en el puente. Creo que por ahí dejaron una caña.` },

    { id: 'ajedrez', world: 'cabin', room: 'nieve/sala', name: 'El que pierda lava los platos', go: 'Vamos',
      hint: 'La cocina está detrás de una puerta con candado. Cuando hayas cocinado tres veces, alguien va a querer revancha.',
      text: `Qué rico cocinas. Ahora, ¿quién lava los platos?
Puse el tablero en la sala. El que pierda, lava. Te espero ahí.` },

    { id: 'hielo', world: 'love-snow', name: 'Cartas mojadas', go: 'Vamos',
      hint: 'En el estanque no solo viven peces. Conoce unos ocho y sigue mirando el agua.',
      text: `¡Pescaste una invitación!
El lago de Cabaña Nevada ya está congelado. Ponte guantes y busca la lucecita sobre el hielo.` },

    { id: 'dibujo', world: 'cabin', room: 'nieve/estudio', name: 'Una hoja en blanco', go: 'Ver el dibujo',
      hint: 'Arriba, al final del altillo, hay una puerta que huele a lápiz.',
      text: `Te dejé un dibujo en el caballete.
Yo solo sé hacer las líneas. ¿Me ayudas con los colores?` },

    { id: 'sol', world: 'sunny-bliss', name: 'Donde siempre es verano', go: 'Vamos',
      hint: 'Mi dibujo del estudio sigue sin colores.',
      text: `Ay. ¿Viste lo que hiciste?
Lo pintaste y ahora existe. Ve a Día Soleado.` },

    { id: 'jardin', world: 'cabin', room: 'sol/terraza', name: 'Algo enterrado', go: 'A sembrarlas',
      hint: 'En la Casa del Sol hay una puerta que da a la tierra.',
      text: `{who} desenterró esto y me lo puso en el zapato.
Son semillas. Creo que quiere que las siembres.
En la terraza te puse una mesita con macetas.` },

    { id: 'ceramica', world: 'rose-petals', name: 'Dice que fue el viento', go: 'Vamos',
      hint: 'Cuando recojas tu primera cosecha, sobra una matera. No la pierdas de vista.',
      text: `{cat} tumbó la matera. Dice que fue el viento.
Encontré barro debajo de los rosales. Ve a Pétalos de Rosa y hacemos otra.` },

    { id: 'parques', world: 'starry-romance', name: 'Ya somos cuatro', go: 'Vamos',
      hint: 'Falta alguien en la casa. Peluda, tranquila y experta en dormir.',
      text: `Ya somos cuatro. Trae los dados.
Ve a Noche Estrellada. Tendí la manta junto al lago y puse algo de comer.` },

    { id: 'lluvia', world: 'heart-rain', name: 'Una gotera', go: 'Vamos',
      hint: 'Arriba, en el altillo, algo suena cuando nadie habla.',
      text: `Esa gota suena a canción.
Ve a Lluvia de Corazones y lleva los tazones.` },

    { id: 'cine', opens: 'nieve/cine', world: 'cabin', room: 'nieve/sotano', name: 'Una boleta', go: 'Vamos', secret: true,
      hint: 'A veces, entre las páginas de un libro, se queda guardada una sorpresa.',
      text: `Se cayó una boleta de entre las páginas. Función única, dos puestos.
Es para abajo, en el sótano. No dice qué dan.` },

    { id: 'spa', opens: 'nieve/spa', world: 'cabin', room: 'nieve/sotano', name: 'Vapor', go: 'Vamos', secret: true,
      hint: 'El baño de abajo guarda más vapor del que parece.',
      text: `Sale vapor por debajo de una puerta del sótano, y huele a eucalipto.
Yo no dejé nada prendido. ¿Vamos a ver?` },

    { id: 'sauna', opens: 'nieve/sauna', world: 'cabin', room: 'nieve/sotano', name: 'Una piedra tibia', go: 'Vamos', secret: true,
      hint: 'En la nieve de afuera hay una piedra que no se enfría.',
      text: `¿Una piedra tibia en plena nieve?
Hay más de donde salió esa. Busca en el sótano la puerta de madera clara.` },

    { id: 'arbol', opens: 'sol/arbol', world: 'cabin', room: 'sol/jardin', name: 'Una escalera de cuerda', go: 'Vamos', secret: true,
      hint: 'Alguien peludo ya encontró el mejor lugar del jardín para dormir.',
      text: `{luna} no aparecía, y estaba arriba del árbol, dormida.
Bajó una escalera de cuerda. Creo que nos está invitando.` },

    { id: 'verano', opens: 'sol/verano', world: 'cabin', room: 'sol/jardin', name: 'Luciérnagas', go: 'Vamos', secret: true,
      hint: 'Ve al jardín cuando ya esté oscuro.',
      text: `Las luciérnagas del jardín se pusieron en fila, como una flecha.
Yo no les enseñé eso, te lo juro. ¿Las seguimos?` }
  ]
};
