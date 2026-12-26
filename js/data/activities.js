/* ========================================
   ACTIVITIES: what one can do in the house, and who likes what.

   A line in ACTIVITIES
     name      on the button she sends somebody with (Spanish)
     doing     what the little tag says: [he, she, both]. Animals: one text
     at        the kinds of places it needs. Furniture names them itself in
               js/data/items.js (`does`), the rooms add some of their own:
                 'sofa' 'chair' 'bed' 'hearth' 'window' 'floor' 'dance'
     needs     a thing that has to be in the same room (`gives` in js/data/items.js)
     who       'two' together | 'one' alone | 'any' | 'pet'
     like      how often, next to the others. 1 is ordinary
     last      [seconds, seconds] it takes
     hours     { from, to, more }   between these hours of the day `more` times as often
     weekend   more on Saturday and Sunday
     storm     more while it storms outside
     dear      true: one of the romantic ones. They stay rare, so they stay special
     glyph     the sign above the furniture that can be used for it
   TASTES      for each of them, how much more (or less) than the others. Animals
               have tastes for kinds of places.
   New ones only need a line here and a place that offers them.
   ======================================== */

const ACTIVITIES = {
  cuddle: { name: 'Acurrucarse', doing: ['', '', 'acurrucados'], at: ['sofa', 'hearth'], who: 'two', like: 1.9, last: [16, 34], hours: { from: 19, to: 2, more: 1.6 }, storm: 1.8, glyph: '♥' },
  read: { name: 'Leer', doing: ['leyendo', 'leyendo', 'leyendo juntos'], at: ['sofa', 'chair', 'bed'], who: 'any', like: 1.7, last: [22, 46], hours: { from: 15, to: 23, more: 1.3 }, glyph: '≡' },
  tea: { name: 'Tomar algo calientito', doing: ['tomando chocolate', 'tomando té', 'tomando algo calientito'], at: ['sofa', 'chair', 'hearth'], who: 'any', like: 1.3, last: [16, 30], hours: { from: 6, to: 11, more: 1.7 }, storm: 1.6, glyph: '~' },
  talk: { name: 'Platicar', doing: ['', '', 'platicando'], at: ['sofa', 'hearth'], who: 'two', like: 1, last: [14, 28], glyph: '°' },
  look: { name: 'Mirar por la ventana', doing: ['mirando la nieve', 'mirando la nieve', 'mirando la nieve'], at: ['window'], who: 'any', like: 1.1, last: [12, 24], storm: 1.8, glyph: '✻' },
  hug: { name: 'Abrazarse', doing: ['', '', 'abrazados'], at: ['window', 'floor'], who: 'two', like: 0.7, last: [9, 16], dear: true, glyph: '♥' },
  dance: { name: 'Bailar', doing: ['', '', 'bailando'], at: ['dance'], who: 'two', like: 0.9, last: [20, 36], hours: { from: 18, to: 24, more: 1.4 }, dear: true, glyph: '♪' },
  rest: { name: 'Sentarse un rato', doing: ['descansando', 'descansando', 'descansando'], at: ['sofa', 'chair', 'bed', 'hearth'], who: 'any', like: 0.6, last: [10, 20], glyph: '•' },
  marsh: { name: 'Asar malvaviscos', doing: ['asando malvaviscos', 'asando malvaviscos', 'asando malvaviscos'], at: ['hearth'], who: 'any', like: 1.7, last: [22, 38], hours: { from: 17, to: 24, more: 1.5 }, storm: 1.5, glyph: '○' },
  tv: { name: 'Ver la tele', doing: ['viendo la tele', 'viendo la tele', 'viendo la tele'], at: ['sofa', 'chair'], needs: 'tv', who: 'any', like: 2.4, last: [28, 50], hours: { from: 18, to: 1, more: 1.5 }, glyph: '▀' },
  lava: { name: 'Mirar la lámpara', doing: ['mirando la lámpara de lava', 'mirando la lámpara de lava', 'mirando la lámpara de lava'], at: ['lava'], who: 'any', like: 1.3, last: [18, 32], hours: { from: 19, to: 3, more: 1.5 }, glyph: '°' },
  fort: { name: 'Meterse al fuerte', doing: ['en el fuerte', 'en el fuerte', 'en el fuerte de mantas'], at: ['fort'], who: 'any', like: 2.2, last: [28, 50], storm: 1.6, glyph: '✦' },
  game: { name: 'Jugar', doing: ['', '', 'jugando'], at: ['game'], who: 'two', like: 1.8, last: [30, 42], glyph: '•' },
  sleep: { name: 'Dormir', doing: ['durmiendo', 'durmiendo', 'durmiendo abrazados'], at: ['bed'], who: 'any', like: 1.6, last: [40, 80], hours: { from: 21, to: 9, more: 3 }, glyph: 'z' },
  breakfast: { name: 'Desayunar en la cama', doing: ['desayunando', 'desayunando', 'desayunando en la cama'], at: ['bed'], who: 'two', like: 0.8, last: [24, 38], hours: { from: 6, to: 12, more: 3 }, weekend: 1.6, glyph: '○' },
  cook: { name: 'Cocinar', doing: ['haciendo pancakes', 'haciendo pancakes', 'haciendo pancakes juntos'], at: ['stove'], who: 'any', like: 2.2, last: [24, 40], hours: { from: 7, to: 13, more: 1.6 }, weekend: 1.5, glyph: '○' },
  dinner: { name: 'Cenar con velas', doing: ['', '', 'cenando con velas'], at: ['table'], who: 'two', like: 1.6, last: [30, 40], hours: { from: 18, to: 23, more: 2 }, dear: true, glyph: '♥' },
  wash: { name: 'Lavar los platos', doing: ['lavando los platos', 'lavando los platos', 'lavando los platos'], at: ['sink'], who: 'any', like: 0.8, last: [14, 26], glyph: '~' },
  snack: { name: 'Buscar algo rico', doing: ['buscando algo rico', 'buscando algo rico', ''], at: ['fridge'], who: 'one', like: 1, last: [8, 15], hours: { from: 21, to: 3, more: 1.8 }, glyph: '?' },
  freshen: { name: 'Lavarse los dientes', doing: ['lavándose los dientes', 'lavándose los dientes', 'lavándose los dientes'], at: ['basin'], who: 'any', like: 1.2, last: [12, 20], hours: { from: 6, to: 10, more: 1.8 }, glyph: '~' },
  shower: { name: 'Bañarse', doing: ['en la regadera', 'en la regadera', ''], at: ['shower'], who: 'one', like: 1.8, last: [20, 32], hours: { from: 6, to: 10, more: 2 }, glyph: "'" },
  bath: { name: 'Darse un baño de burbujas', doing: ['en la tina', 'en la tina', ''], at: ['bath'], who: 'one', like: 1.4, last: [26, 42], hours: { from: 19, to: 23, more: 1.8 }, glyph: 'o' },
  pet: { name: 'Hacer cariñitos', doing: ['haciendo cariñitos', 'haciendo cariñitos', 'haciendo cariñitos'], at: ['pet'], who: 'any', like: 1.5, last: [10, 20], glyph: '♥' },
  stand: { name: 'Quedarse ahí', doing: ['pensando', 'pensando', 'juntitos'], at: ['floor'], who: 'any', like: 0.35, last: [6, 12], glyph: '•' }
};

// What the tag of an animal says, by how it lies or sits there
const PET_DOING = { sleeping: 'durmiendo', loaf: 'hecha un pan', lying: 'descansando', sitting: 'mirándolo todo', grooming: 'lavándose', playing: 'jugando', walking: 'dando una vuelta', trotting: 'corriendo', waiting: 'esperando en la puerta' };

const TASTES = {
  he: { cook: 1.7, tea: 1.2, snack: 1.6, look: 0.9, read: 0.8 },
  she: { read: 1.7, look: 1.4, freshen: 1.3, tea: 1.2, cook: 0.8 },
  two: {},
  // Animals: kinds of places. high: a shelf, a table, a sill. Soft: a bed, a cushion
  cat: { high: 2.2, window: 2, fire: 1.2, soft: 1, sofa: 1, beside: 0.8, rug: 0.7 },
  luna: { high: 1.3, bed: 2.2, soft: 1.6, fire: 1.3, sofa: 1.2, window: 1.1, beside: 0.7, rug: 0.8 },
  pup: { sofa: 2.4, bed: 2, beside: 1.8, soft: 1.2, fire: 0.9, rug: 0.8 },
  dog: { rug: 1.5, fire: 1.4, door: 1.6, soft: 1.3, beside: 1 },
  saga: { rug: 1.4, fire: 1.2, door: 1.6, soft: 1.2, beside: 1.3 }
};
