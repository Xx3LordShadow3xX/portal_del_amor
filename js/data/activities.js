/* ========================================
   ACTIVITIES: what one can do in the house, and who likes what.

   A line in ACTIVITIES
     name      on the button she sends somebody with (Spanish)
     doing     what the little tag says: [he, she, both]. Animals: one text
     at        the kinds of places it needs. Furniture names them itself in
               js/data/items.js (`does`), the rooms add some of their own:
                 'sofa' 'chair' 'bed' 'hearth' 'window' 'floor' 'dance'
     needs     a thing that has to be in the same room (`gives` in js/data/items.js)
     who       a list of units, or 'two' together | 'one' alone | 'any' | 'pet'
     like      how often, next to the others. 1 is ordinary
     last      [seconds, seconds] it takes
     hours     { from, to, more }   between these hours of the day `more` times as often
     weekend   more on Saturday and Sunday
     storm     more while it storms outside
     only      { from, to }   never at another hour
     sun       another `doing` for the sunny house
     once      true: there is only one of it (a guitar), so not both of them on their own
     told      true: only when she says so, nobody thinks of it alone
     alone     true: the other way round, she is not asked for it
     dear      true: one of the romantic ones. They stay rare, so they stay special
     glyph     the sign above the furniture that can be used for it
   TASTES      for each of them, how much more (or less) than the others. Animals
               have tastes for kinds of places.
   New ones only need a line here and a place that offers them.
   ======================================== */

const ACTIVITIES = {
  cuddle: { name: 'Acurrucarse', doing: ['', '', 'acurrucados'], at: ['sofa', 'nest', 'hearth'], who: 'two', like: 1.9, last: [16, 34], hours: { from: 19, to: 2, more: 1.6 }, storm: 1.8, glyph: '♥' },
  read: { name: 'Leer', doing: ['leyendo', 'leyendo', 'leyendo juntos'], at: ['sofa', 'nest', 'chair', 'bed'], who: 'any', like: 1.7, last: [22, 46], hours: { from: 15, to: 23, more: 1.3 }, glyph: '≡' },
  tea: { name: 'Tomar algo calientito', doing: ['tomando chocolate', 'tomando té', 'tomando algo calientito'], at: ['sofa', 'chair', 'hearth'], who: 'any', like: 1.3, last: [16, 30], hours: { from: 6, to: 11, more: 1.7 }, storm: 1.6, glyph: '~' },
  talk: { name: 'Conversar', doing: ['', '', 'conversando'], at: ['sofa', 'nest', 'hearth'], who: 'two', like: 1, last: [14, 28], glyph: '°' },
  look: { name: 'Mirar por la ventana', doing: ['mirando la nieve', 'mirando la nieve', 'mirando la nieve'], sun: ['mirando el campo', 'mirando el campo', 'mirando el campo'], at: ['window'], who: 'any', like: 1.1, last: [12, 24], storm: 1.8, glyph: '✻' },
  hug: { name: 'Abrazarse', doing: ['', '', 'abrazados'], at: ['window', 'floor'], who: 'two', like: 0.7, last: [9, 16], dear: true, glyph: '♥' },
  dance: { name: 'Bailar', doing: ['', '', 'bailando'], at: ['dance'], who: 'two', like: 0.9, last: [20, 36], hours: { from: 18, to: 24, more: 1.4 }, dear: true, glyph: '♪' },
  rest: { name: 'Sentarse un rato', doing: ['descansando', 'descansando', 'descansando'], at: ['sofa', 'chair', 'bed', 'hearth'], who: 'any', like: 0.6, last: [10, 20], glyph: '•' },
  marsh: { name: 'Asar masmelos', doing: ['asando masmelos', 'asando masmelos', 'asando masmelos'], at: ['hearth'], who: 'any', like: 1.7, last: [22, 38], hours: { from: 17, to: 24, more: 1.5 }, storm: 1.5, glyph: '○' },
  tv: { name: 'Ver la tele', doing: ['viendo la tele', 'viendo la tele', 'viendo la tele'], at: ['sofa', 'chair'], needs: 'tv', who: 'any', like: 2.4, last: [28, 50], hours: { from: 18, to: 1, more: 1.5 }, glyph: '▀' },
  lava: { name: 'Mirar la lámpara', doing: ['mirando la lámpara de lava', 'mirando la lámpara de lava', 'mirando la lámpara de lava'], at: ['lava'], who: 'any', like: 1.3, last: [18, 32], hours: { from: 19, to: 3, more: 1.5 }, glyph: '°' },
  fort: { name: 'Meterse al fuerte', doing: ['en el fuerte', 'en el fuerte', 'en el fuerte de mantas'], at: ['fort'], who: 'any', like: 2.2, last: [28, 50], storm: 1.6, glyph: '✦' },
  game: { name: 'Jugar', doing: ['', '', 'jugando'], at: ['game'], who: 'two', like: 1.8, last: [30, 42], glyph: '•' },
  chess: { name: 'Jugar ajedrez', once: true, doing: ['practicando ajedrez', 'practicando ajedrez', 'jugando ajedrez'], at: ['chess'], who: 'any', like: 1.8, last: [34, 50], hours: { from: 16, to: 24, more: 1.4 }, glyph: '◆' },
  sleep: { name: 'Dormir', doing: ['durmiendo', 'durmiendo', 'durmiendo abrazados'], at: ['bed'], who: 'any', like: 1.6, last: [40, 80], hours: { from: 21, to: 9, more: 3 }, glyph: 'z' },
  breakfast: { name: 'Desayunar en la cama', doing: ['desayunando', 'desayunando', 'desayunando en la cama'], at: ['bed'], who: 'two', like: 0.8, last: [24, 38], hours: { from: 6, to: 12, more: 3 }, weekend: 1.6, glyph: '○' },
  cook: { name: 'Cocinar', doing: ['haciendo pancakes', 'haciendo pancakes', 'haciendo pancakes juntos'], at: ['stove'], who: 'any', like: 2.2, last: [24, 40], hours: { from: 7, to: 13, more: 1.6 }, weekend: 1.5, glyph: '○' },
  dinner: { name: 'Cenar con velas', doing: ['', '', 'cenando con velas'], at: ['table'], who: 'two', like: 1.6, last: [30, 40], hours: { from: 18, to: 23, more: 2 }, dear: true, glyph: '♥' },
  wash: { name: 'Lavar los platos', doing: ['lavando los platos', 'lavando los platos', 'lavando los platos'], at: ['sink'], who: 'any', like: 0.8, last: [14, 26], glyph: '~' },
  snack: { name: 'Buscar algo rico', doing: ['buscando algo rico', 'buscando algo rico', ''], at: ['fridge'], who: 'one', like: 1, last: [8, 15], hours: { from: 21, to: 3, more: 1.8 }, glyph: '?' },
  freshen: { name: 'Lavarse los dientes', doing: ['lavándose los dientes', 'lavándose los dientes', 'lavándose los dientes'], at: ['basin'], who: 'any', like: 1.2, last: [12, 20], hours: { from: 6, to: 10, more: 1.8 }, glyph: '~' },
  shower: { name: 'Bañarse', doing: ['en la ducha', 'en la ducha', ''], at: ['shower'], who: 'one', like: 1.8, last: [20, 32], hours: { from: 6, to: 10, more: 2 }, glyph: "'" },
  bath: { name: 'Darse un baño de burbujas', doing: ['en la tina', 'en la tina', ''], at: ['bath'], who: 'one', like: 1.4, last: [26, 42], hours: { from: 19, to: 23, more: 1.8 }, glyph: 'o' },
  piano: { name: 'Tocar el piano', doing: ['tocando el piano', 'tocando el piano', 'tocando a cuatro manos'], at: ['piano'], who: 'any', like: 2.4, last: [30, 40], hours: { from: 17, to: 23, more: 1.3 }, glyph: '♪' },
  guitar: { name: 'Tocar la guitarra', once: true, doing: ['tocando la guitarra', 'tocando la guitarra', 'cantándose bajito'], at: ['sofa', 'chair', 'hearth'], needs: 'guitar', who: 'any', like: 1.6, last: [30, 38], hours: { from: 18, to: 24, more: 1.5 }, glyph: '♫' },
  dressup: { name: 'Probarse ropa', doing: ['probándose ropa', 'probándose ropa', ''], at: ['booth', 'mirror'], who: 'one', told: true, like: 1, last: [26, 34], glyph: '✦' },
  tryon: { name: 'Probarse ropa', doing: ['probándose ropa', 'probándose ropa', ''], at: ['booth'], who: 'one', alone: true, like: 2, last: [26, 34], glyph: '✦' },
  mirror: { name: 'Mirarse al espejo', doing: ['acomodándose el pelo', 'mirándose al espejo', ''], at: ['mirror'], who: 'one', like: 1.2, last: [9, 15], glyph: '✧' },
  vanity: { name: 'Arreglarse en el tocador', doing: ['', 'arreglándose', 'arreglándose, y él de ayudante'], at: ['vanity'], who: ['she', 'two'], like: 1.9, last: [22, 34], glyph: '✧' },
  study: { name: 'Sentarse a escribir', doing: ['escribiendo algo importante', 'escribiendo algo bonito', ''], at: ['desk'], who: 'one', like: 1.8, last: [24, 40], hours: { from: 9, to: 19, more: 1.4 }, glyph: '≡' },
  paint: { name: 'Pintar', doing: ['pintando un cuadro', 'pintando un cuadro', ''], at: ['easel'], who: 'one', like: 2, last: [30, 44], hours: { from: 9, to: 19, more: 1.3 }, glyph: '✿' },
  cinema: { name: 'Ver una película', doing: ['viendo una película', 'viendo una película', 'viendo una película'], at: ['cinema'], who: 'any', like: 2.6, last: [44, 64], hours: { from: 18, to: 1, more: 1.6 }, storm: 1.4, glyph: '▀' },
  spa: { name: 'Meter los pies en la tina', doing: ['con los pies en la tina', 'con los pies en la tina', 'en pleno spa'], at: ['spa'], who: 'any', like: 2.4, last: [36, 52], glyph: 'o' },
  sauna: { name: 'Entrar al sauna', doing: ['en el sauna', 'en el sauna', 'en el sauna'], at: ['sauna'], who: 'any', like: 2.4, last: [44, 56], storm: 1.4, glyph: '~' },
  // The sunny house
  float: { name: 'Meterse a la piscina', doing: ['flotando', 'flotando', 'flotando en la piscina'], at: ['float'], needs: 'changing', who: 'any', like: 3, last: [46, 60], hours: { from: 11, to: 19, more: 1.6 }, glyph: '≈' },
  edge: { name: 'Mojarse los pies', doing: ['con los pies en el agua', 'con los pies en el agua', 'con los pies en el agua'], at: ['edge'], who: 'any', like: 2, last: [28, 42], glyph: '~' },
  grill: { name: 'Hacer carne asada', doing: ['echándose una carne asada', 'echándose una carne asada', ''], at: ['grill'], who: 'one', like: 2.4, last: [34, 44], hours: { from: 12, to: 20, more: 1.6 }, weekend: 1.6, glyph: '~' },
  hammock: { name: 'Echarse en la hamaca', doing: ['en la hamaca', 'en la hamaca', 'juntitos en la hamaca'], at: ['hammock'], who: 'any', like: 2.4, last: [40, 56], hours: { from: 13, to: 18, more: 1.5 }, glyph: 'z' },
  water: { name: 'Regar las plantas', once: true, doing: ['regando las plantas', 'regando las plantas', ''], at: ['water'], needs: 'can', who: 'one', like: 1.8, last: [30, 42], hours: { from: 7, to: 11, more: 1.7 }, glyph: "'" },
  fetch: { name: 'Jugar a la pelota', doing: ['jugando con {dogs}', 'jugando con {dogs}', 'jugando con {dogs}'], at: ['fetch'], needs: 'dog', who: 'any', like: 1.8, last: [34, 46], glyph: 'o' },
  sunset: { name: 'Ver el atardecer', doing: ['viendo el atardecer', 'viendo el atardecer', 'viendo el atardecer'], at: ['rail'], who: 'any', like: 2.4, last: [40, 48], only: { from: 7, to: 20.6 }, hours: { from: 17, to: 20, more: 2 }, dear: true, glyph: '☼' },
  stars: { name: 'Buscar estrellas', doing: ['buscando estrellas', 'buscando estrellas', 'buscando estrellas'], at: ['rail'], who: 'any', like: 2.2, last: [28, 40], only: { from: 20.6, to: 5.6 }, glyph: '✦' },
  scope: { name: 'Ver por el telescopio', doing: ['viendo por el telescopio', 'viendo por el telescopio', ''], at: ['telescope'], who: 'one', like: 2, last: [20, 32], hours: { from: 20, to: 5, more: 2 }, glyph: '✦' },
  draw: { name: 'Dibujar', doing: ['dibujando', 'dibujando', ''], at: ['draw'], who: 'one', like: 2, last: [30, 40], glyph: '✎' },
  nest: { name: 'Mirar desde arriba', doing: ['mirando desde arriba', 'mirando desde arriba', 'escondidos en la casita'], at: ['nest'], who: 'any', like: 2.6, last: [30, 46], glyph: '♥' },
  party: { name: 'Festejar', doing: ['de fiesta', 'de fiesta', 'de fiesta'], at: ['party'], who: 'two', like: 0, last: [40, 60], glyph: '♪' },
  pet: { name: 'Hacer cariñitos', doing: ['haciendo cariñitos', 'haciendo cariñitos', 'haciendo cariñitos'], at: ['pet'], who: 'any', like: 1.5, last: [10, 20], glyph: '♥' },
  stand: { name: 'Quedarse ahí', doing: ['pensando', 'pensando', 'juntitos'], at: ['floor'], who: 'any', like: 0.35, last: [6, 12], glyph: '•' }
};

// What the tag of an animal says, by how it lies or sits there
const PET_DOING = { sleeping: 'durmiendo', loaf: 'hecha un pan', lying: 'descansando', sitting: 'mirándolo todo', grooming: 'lavándose', playing: 'jugando', happy: 'feliz', stretching: 'estirándose', sniffing: 'oliéndolo todo', alert: 'atenta', nudging: 'pidiendo cariñitos', cuddling: 'acurrucada', crouching: 'al acecho', stalking: 'al acecho', pawing: 'dando la patita', refusing: 'diciendo que no', flopped: 'dormida de golpe', running: 'corriendo como loca', begging: 'pidiendo', walking: 'dando una vuelta', trotting: 'corriendo', waiting: 'esperando en la puerta' };

const TASTES = {
  he: { grill: 2, fetch: 1.3, piano: 1.6, guitar: 1.7, study: 1.2, paint: 0.8, cook: 1.7, tea: 1.2, snack: 1.6, look: 0.9, read: 0.8 },
  she: { water: 1.5, draw: 1.5, hammock: 1.2, paint: 1.7, vanity: 1.3, tryon: 1.4, read: 1.7, look: 1.4, freshen: 1.3, tea: 1.2, cook: 0.8 },
  two: {},
  // Animals: kinds of places. high: a shelf, a table, a sill. Soft: a bed, a cushion
  cat: { high: 2.2, window: 2, fire: 1.2, soft: 1, sofa: 1, beside: 0.8, rug: 0.7 },
  luna: { high: 1.3, bed: 2.2, soft: 1.6, fire: 1.3, sofa: 1.2, window: 1.1, beside: 0.7, rug: 0.8 },
  pup: { sofa: 2.4, bed: 2, beside: 1.8, soft: 1.2, fire: 0.9, rug: 0.8 },
  dog: { rug: 1.5, fire: 1.4, door: 1.6, soft: 1.3, beside: 1 },
  saga: { rug: 1.4, fire: 1.2, door: 1.6, soft: 1.2, beside: 1.3 }
};
