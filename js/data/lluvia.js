/* ========================================
   THE SONG OF THE RAIN: WORDS AND THINGS (js/data/lluvia.js)

   The five bowls, what the songs are called, what one can take home for goticas, and what he says.
   The scores: js/data/lluvia-songs.js. What everything pays and costs: `rain` in js/data/economy.js.
   ======================================== */

// From left to right. `water`: what each one sounds like in the first song, before and after the rain has filled it more
const LLUVIA_BOWLS = [
  { id: 'barro', name: 'el de barro', key: 'A', water: [74, 78] },
  { id: 'vidrio', name: 'el de vidrio', key: 'S', water: [76, 79] },
  { id: 'cobre', name: 'el de cobre', key: 'D', water: [78, 81] },
  { id: 'porcelana', name: 'el de porcelana', key: 'F', water: [81, 83] },
  { id: 'taza', name: 'la tacita', key: 'G', water: [83, 86] }
];
// In a set they are all of one clay: then they are called by where they stand
const LLUVIA_PLACES = ['el grande', 'el hondo', 'el del medio', 'el bajito', 'la tacita'];

// Names of the songs, how they feel, and how one gets to them. The same order and ids as in js/data/lluvia-songs.js
const LLUVIA_TITLES = {
  lluvia: { name: 'La canción de la lluvia', feel: 'Tranquila, como una tarde sin afán' },
  nana: { name: 'Nana para que escampe', feel: 'Despacito, casi dormida', shut: 'Se abre cuando toquen la primera' },
  aire: { name: 'Pasillo del aguacero', feel: 'Alegre y ligerita, con aire de montaña', shut: 'Se abre después de la nana' }
};

/* What she can have, by kind; the first one of each is hers from the beginning. The look of everything is in
   js/game/lluvia/ (bowls.js, track.js, pier.js), what it sounds like in sound.js, what it costs in js/data/economy.js */
const LLUVIA_SHOP = {
  bowls: { name: 'Tazones', things: { mezcla: 'Los de siempre', negro: 'Barro negro', carmen: 'Flores del Carmen', noche: 'Cielo de noche' } },
  drops: { name: 'Gotas', things: { agua: 'Agüita', corazones: 'Corazones', petalos: 'Pétalos', estrellas: 'Estrellas' } },
  lights: { name: 'Luces', things: { corazon: 'La del corazón', velitas: 'Velitas en el agua', guirnalda: 'Guirnalda', faroles: 'Faroles de papel' } },
  cushions: { name: 'Cojines', things: { rosa: 'El rosadito', mochila: 'Tejido de mochila', nube: 'Nube' } },
  guitars: { name: 'Guitarras', things: { cedro: 'La de siempre', noche: 'Medianoche', tiple: 'El tiple' } }
};

/* What he says. {cat} and the like only when they have arrived (WOL.Pack.tell) */
const LLUVIA_WORDS = {
  tuning: 'Dame un segundito, que con esta lluvia toca volver a afinar.',
  // The very first time she sits down: said one after the other, and then the lesson begins
  hello: ['¡Llegaste! Ven, siéntate aquí conmigo, que te guardé el cojín.', 'Mira: cinco tazones, y cada uno suena distinto cuando le cae una gota.', 'Yo pongo la guitarra, tú pones la lluvia. Te muestro.'],
  how: 'Claro que sí, otra vez con calma.',
  open: ['Llegaste justo, la lluvia ya está calentando.', 'Siéntate, que hoy está lloviendo bonito.', 'Listo, mi reina. Yo pongo la guitarra.'],
  heard: ['Eso lo hizo la lluvia. Yo solo la acompañé.', '¿Viste? Hasta el corazón de arriba llevaba el ritmo.'],
  play: ['Qué bonito suena eso.', 'Sigue, que te voy siguiendo.', 'Ese me gusta.'],
  bowls: ['El de barro. Suena a casa.', 'El de vidrio. Ese se queda flotando.', 'El de cobre, el más terco: no se calla.', 'El de porcelana, finito y claro.', 'Tu tacita. Obvio que tenía que estar.'],
  // The three ways to play: name, what it is
  modes: [
    { id: 'espera', name: 'Te espera', about: 'La gota se queda en el tazón hasta que la toques. Cero afán.' },
    { id: 'suave', name: 'Tranquila', about: 'La lluvia ya no espera, pero cae despacio.' },
    { id: 'viva', name: 'Con todo', about: 'Un poquito más rápida, y con más gotas.' }
  ],
  // The first lesson, one for every moment in it
  lesson: ['Mira cómo baja la gota por su camino. Cuando llegue al agua, toca ese tazón.', 'Esa. Ahora la tacita, igualito.', 'Esta es larga: tócala y no la sueltes hasta que caiga el último corazoncito.', 'Muy bien. Otra cortica.', 'Y dos juntas. Con el mouse basta con tocar una.'],
  taught: 'Ya está, eso es todo. Lo demás es oír la lluvia.',
  start: ['Un, dos, y…', 'Cuando caiga la primera.', 'Yo te sigo a ti.'],
  wakes: [['Mira cómo se está prendiendo el cielo.', 'Ay, qué lindo te está saliendo.'], ['Hasta la lluvia se puso de colores.', 'Míralos, ya están bailando.'], ['No pares, que esto está precioso.', 'Mírate. Pareces lluvia.']],
  slip: 'Esa se fue al piso. Tranquila, ahí viene otra.',
  over: [['Sonó hermoso. Te lo juro.', 'Eso no fue lluvia, eso fuiste tú.', 'Me la quiero aprender como la tocaste tú.'], ['Qué lindo nos quedó.', 'Me gustó mucho tocarla contigo.'], ['Las que cayeron al piso también sonaban bonito.', 'Con la lluvia nadie se equivoca. ¿Otra?']],
  late: 'Con audífonos sin cable suena tardecito. Toca cuando la oigas y yo acomodo la lluvia.',
  lateDone: ['Listo, estaba a tiempo.', 'Listo, ya la acomodé.'],
  /* Her things, her songs, and playing just because */
  money: 'Goticas', things: 'Cosas de la lluvia', songs: 'Elegir canción', free: 'Tocar por tocar', freeAbout: 'Sin gotas que seguir. Tú tocas y él te acompaña',
  lack: 'Se juntan tocando.', poor: ['Una canción más y ya casi.', 'Esa se deja esperar. Vamos tocando.'], bought: ['Quedó precioso ahí.', 'Uy, qué buen gusto.', 'Ya es tuyo. Vamos a estrenarlo.'],
  try: { bowls: ['Barrito, vidrio, cobre, porcelana y tu tacita.', 'Barro negro, como el de La Chamba. Suena hondo.', 'Pintados a mano, flor por flor.', 'Óyelos: suenan a campana lejos.'], guitars: ['La de siempre. Ya se sabe todas.', 'Esta es más brillante, oye.', 'Un tiple. Doce cuerdas y puro campo.'] },
  opened: { nana: 'Te tengo otra: una nana. Está en «Elegir canción».', aire: 'Ahora sí, la alegre: un pasillo. Está en «Elegir canción».' },
  awake: ['El cielo se prendió', 'La lluvia tomó colores', 'Todo bailó'],
  freeStart: ['Toca lo que quieras, yo te busco el acorde.', 'Sin afán. Yo te sigo.'], freeEcho: ['Eso que tocaste, mira cómo suena acá.', 'Te lo devuelvo.', 'Ese pedacito me gustó.'], freeEnd: ['Eso sonó a nosotros.', 'Qué rico tocar así, porque sí.']
};
