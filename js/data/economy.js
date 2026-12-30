/* ========================================
   ECONOMY: every number about hearts, in one place. Change them freely.

   hearts   what she receives
   once     true: only the first time for each thing (each note, each cameo...)
   perDay   at most this many times a day (a day in her own time zone)
   say      the little line shown with the hearts. Leave it out for silence
   how      how the page "Mis corazones" explains it. Leave it out to keep it a surprise

   How it is balanced: a first visit of ten or fifteen minutes gives about 150
   hearts without playing the game, enough for the first animal (see `pack`)
   and for two or three small things. A
   quiet day later on gives 30 to 60, so the dearest thing in the shop
   (js/data/items.js) is about a week away. A run in the game adds up to 60.
   The second animal is a few quiet days away, the last one two weeks or so.
   ======================================== */

const ECONOMY = {
  start: 60,                      // hearts on the very first visit

  rewards: {
    // Coming back. Never a streak: missing a day costs nothing
    'new-day':     { hearts: 15, perDay: 1, say: 'Qué lindo verte por aquí', how: 'Por venir un día nuevo' },

    // Finding things
    'note':        { hearts: 8,  once: true, say: 'Encontraste una notita', how: 'Por cada notita que encuentres' },
    'cameo':       { hearts: 8,  once: true, say: 'Encontraste a {name}', how: 'Por encontrar a cada peludo en un lugar nuevo' },
    'pet':         { hearts: 1,  perDay: 10, how: 'Por hacerles cariños' },
    'weather':     { hearts: 2,  once: true, say: 'Un cielo nuevo', how: 'Por conocer cada clima' },
    'scene':       { hearts: 2,  once: true, say: 'Encontraste algo nuevo', how: 'Por tocar lo que se mueve en cada paisaje' },          // first time she touches a thing in a weather
    'scene-again': { hearts: 1,  perDay: 8 },
    'rainbow':     { hearts: 10, perDay: 1, say: 'Viste el arcoíris', how: 'Por ver el arcoíris, cuando quiera salir' },
    'cabin':       { hearts: 12, once: true, say: 'Bienvenida a casa', how: 'Por entrar a la cabaña' },
    'party':       { hearts: 100, once: true, say: 'Un día para guardar' },
    'paint':       { hearts: 12, perDay: 3, say: 'Un cuadro tuyo', how: 'Por terminar un cuadro' },
    'write':       { hearts: 15, once: true, say: 'Una escritora en casa', how: 'Por cada libro que empieces a escribir' },
    'photo':       { hearts: 2,  perDay: 3, how: 'Por tomar una foto' },

    // Small achievements, see ACHIEVEMENTS below
    'achievement': { hearts: 0 }
  },

  runner: {
    heart: 1,                     // one floating heart
    bigHeart: 5,
    milestone: 3,                 // every so many metres, see js/game/runner/
    record: 10,                   // a new best
    mostPerRun: 60                // so the shop keeps its magic
  },

  /* Chess (js/game/chess/chess.js). Lists: easy, medium, hard. Crowns are only for chess and cannot be
     exchanged. together: [hearts won, hearts not won, crowns won, crowns not won] when he helps.
     A game that is given up pays nothing */
  chess: {
    win:  { hearts: [15, 30, 60], crowns: [12, 20, 35] },
    loss: { hearts: [3, 4, 5],    crowns: [5, 8, 12] },
    draw: { hearts: [6, 10, 20],  crowns: [8, 12, 20] },
    together: [8, 3, 8, 5],
    page: { hearts: 3, crowns: 5 },                   // every page of her notebook, once
    puzzle: { levels: [1, 2, 4, 8], own: 3 },         // crowns, once for each: by how hard it is, and from her own games
    review: 3,                                        // crowns, once for every game she looks at again
    lesson: { hearts: 5, crowns: 8, first: 20 },      // each one once. The very first pays about one set of pieces
    // The showcase, in crowns. A text: not for sale, it is earned with that part of the notebook ('todo': all of it, 'tema': all puzzles of any one theme)
    styles: {
      pieces: { marble: 20, paper: 20, china: 40, candy: 40, clay: 25, melon: 30, choco: 35, petal: 35, wool: 45, moon: 50, amber: 60, glass: 60, gold: 90, neon: 'mates', gem: 'acertijos', us: 'todo' },
      boards: { green: 15, pink: 15, gingham: 20, slate: 20, lavender: 20, sea: 25, snow: 25, blossom: 30, coffee: 15, paws: 25, hearts: 25, autumn: 25, sunflower: 30, quilt: 35, night: 'jugadas', letters: 'tema' }
    },
    // What she can put on the table where they play. What stands in one of her houses costs nothing here
    table: {
      cloths: { dark: 10, white: 10, gingham: 20, rose: 20, lace: 25, stars: 30, petals: 30, winter: 30 },
      things: { candles: 0, cocoa: 0, books: 5, cookies: 5, 'mug-kitten': 5, 'vase-daisy': 5, 'plant-cactus': 6, 'letters-tied': 6, 'frame-heart': 8, 'bowl-fruit': 8, pancakes: 8, 'pot-lavender': 8, 'vase-tulips': 10, 'tea-flowers': 12, 'vase-sunflowers': 12, 'cookie-cat': 12, 'bouquet-peonies': 15, 'gnome-reader': 15, 'jar-fireflies': 15, 'lamp-bunny': 18, 'snow-globe': 18, 'lamp-mushroom': 18, candelabra: 20, terrarium: 20, 'radio-old': 22, 'lamp-moon': 22, 'bonsai-cherry': 25, 'fish-tank': 30 }
    }
  },

  /* Cooking (js/game/kitchen/kitchen.js), in hearts: a recipe for the first time, the last one of the
     book, and every other time. `spoons`: the same three in cucharitas, a currency of the cookbook
     only, and how many she finds there the first time. With them she opens the recipes of the other
     chapters (js/data/recipes-more.js) and takes other plates, boards and knives. One that costs a text is not for
     sale: 'todo' comes with all the recipes made */
  kitchen: {
    first: 20, grand: 100, again: 3, spoons: { start: 3, first: 3, grand: 10, again: 1 },
    recipes: {
      'tempura-camaron': 3, 'tempura-verduras': 3, 'roll-tempura': 4, 'hot-roll': 5, 'roll-dinamita': 5, 'roll-dragon': 6, california: 3, filadelfia: 4, arcoiris: 5, nigiri: 3, temaki: 4, onigiri: 3, udon: 4, 'helado-tempura': 5, barco: 8,
      patacones: 3, bunuelos: 3, pandebono: 3, ajiaco: 5, perro: 3, espagueti: 4, lasana: 5, ceviche: 4,
      brownies: 3, cheesecake: 5, donas: 4, 'arroz-leche': 3, obleas: 3, fresas: 2, malteada: 3, limonada: 3, chocolate: 3
    },
    plates: { talavera: 5, cerezo: 5, gatitos: 6, girasol: 5, amor: 5, hojas: 4, estrellas: 5, oro: 'todo' },
    boards: { nogal: 4, marmol: 6, pizarra: 5, gatito: 6, cerezo: 6, girasol: 5, corazon: 5, oro: 'todo' }, knives: { cerezo: 4, noche: 5, girasol: 4, menta: 4, oro: 'todo' }
  },

  /* The garden (js/game/garden/), in hearts: the first time she harvests a plant, its rare one for the first
     time, and every other time by how long it took (under an hour, under eight, more), at most so many a day and
     then one for each. `ask`: for what somebody asked for.
     What there is to sow, and when it opens: js/data/garden.js */
  garden: { first: 10, rare: 15, again: [1, 2, 4], most: 16, ask: 3,
    // Hojitas, the garden's own money: for looking after a plant, for a harvest, the first of its kind, one that was
    // looked after in every step, and for what somebody asked for. What they buy: foods, looks, cans and things in js/data/garden.js
    leaves: { care: 1, harvest: 1, first: 3, ribbon: 2, ask: 4 } },

  /* Fishing in Cerezos (js/game/fishing/), in hearts, by how rare a kind is (1..4): the first of its kind, any
     other one, and a little more when it is a big one or beats her own record. What is not the first of its
     kind pays `most` a day at the most, and after that one heart each. `find`: a thing from the bottom, for the first time and again.
     `lure`: one made by hand, the first time. `ask`: a request.
     Who lives there, and what things cost: js/data/fish.js */
  fishing: { first: [8, 12, 20, 40], again: [1, 2, 3, 6], big: 1, record: 2, most: 18, find: [5, 1], lure: 5, ask: 3,
    // Perlitas, for what is in her box: a card filled in, a kind for the first time, a record, a request, a steady hand
    pearls: { card: 2, first: 2, record: 1, ask: 5, find: 2, clean: 1 } },

  /* Playing with the rain (js/game/lluvia/), in goticas, its own money: for every song played to its end, up to `drops`
     more by how many of them sounded, once for every song in every way of playing, and once for each of the three
     times the evening wakes in a song. `hearts`: a song for the first time, any other time, and so many a day at the most.
     `songs`: what it costs to open one before its turn. What there is: js/data/lluvia.js */
  rain: {
    play: 4, drops: 8, first: 8, wake: [3, 4, 5], hearts: { first: 8, again: 2, most: 10 }, songs: { aire: 45 },
    shop: {
      bowls: { negro: 45, carmen: 80, noche: 130 }, drops: { corazones: 18, petalos: 34, estrellas: 60 }, lights: { velitas: 25, guirnalda: 50, faroles: 75 },
      cushions: { mochila: 20, nube: 38 }, guitars: { noche: 70, tiple: 120 }
    }
  },
  /* Parqués by the lake (js/game/parques/), in hearts: a game that is won, and one that is played to its end, four with
     four pieces or six with two (half an hour). `short`: four with two. `long`: six with four, an hour and a half. `page`: a new moment of her notebook.
     Daditos, its own money: for winning, for playing, for every piece she sends to its cage or up to the sky, for a page, and for the
     lesson. What they buy: js/data/parques.js. A text instead of a price: it comes with her notebook */
  parques: { win: 25, end: 7, short: 0.5, long: 2.4, page: 3, coins: { win: 12, end: 5, eat: 1, sky: 1, page: 4, lesson: 15 },
    shop: {
      boards: { mochila: 45, cielo: 40, cerezo: 35, nieve: 30, girasol: 35, barro: 25, azulejo: 40, huellas: 40, oro: 'momentos' },
      pieces: { barro: 20, setas: 25, tulipanes: 30, corazones: 30, helados: 35, lana: 35, estrellas: 40, gatitos: 50, vidrio: 55, nosotros: 'cuaderno' },
      dice: { madera: 10, cereza: 12, menta: 12, girasol: 15, chocolate: 15, noche: 18, hielo: 22, oro: 40 }, cups: { cuero: 12, barro: 15, lana: 18, cielo: 25, oro: 40 },
      cloths: { azul: 15, menta: 15, girasol: 18, lunares: 20, petalos: 25, corazones: 25, nieve: 25, cielo: 30, mochila: 35 }, lamps: { papel: 15, frasco: 20, flor: 22, estrella: 28, luna: 35 }, baskets: { azul: 10, miel: 15, flores: 18, gatito: 25 }
    } },
  /* The pottery workshop (js/game/barro/), in hearts: the first piece of each kind, any other one (at the most `most` a day,
     and after that one each), a request. `sparks`: chispitas, its own money, for what is in js/data/barro.js: a piece, a
     technique for the first time, the outline followed closely, luck in the kiln, a request */
  barro: { first: 12, again: 2, most: 12, ask: 3, sparks: { piece: 4, tech: 2, line: 2, luck: 3, ask: 4 } },

  /* How many hearts fill the lock of each door. 0: never locked. What she has put
     in stays in. A room that is not named here has no lock */
  rooms: {
    nieve: { cocina: 90, bano: 150, dormitorio: 0, vestidor: 220, estudio: 250, musica: 300, cine: 450, spa: 600, sauna: 350 },
    sol: { cocina: 90, dormitorio: 120, bano: 150, jardin: 200, taller: 250, invernadero: 250, arbol: 350, piscina: 400, verano: 450 }
  },

  /* The animals come one after the other, in this order, and nobody is bought: there is a
     bowl by the front door, and this many hearts fill it for whoever is prowling outside.
     What she has put in stays in. 0: this one is there from the first day.
     Who they are: js/data/characters.js. What is said about them: js/data/pack.js */
  pack: { cat: 60, luna: 220, dog: 380, saga: 560, pup: 800 },

  /* need: how many of `count` she has. Counters are kept by GameState.add(name).
     The number of notes is counted from js/data/love-notes.js when the page
     starts, so writing more of them is fine */
  achievements: [
    { id: 'first-note',  name: 'La primera notita',      count: 'notes',   need: 1,  hearts: 5 },
    { id: 'all-notes',   name: 'Todas las notitas',      count: 'notes',   need: 12, hearts: 60 },
    { id: 'all-weather', name: 'Los siete climas',       count: 'weather', need: 7,  hearts: 20 },
    { id: 'friends-3',   name: 'Amigos peludos',         count: 'cameos',  need: 3,  hearts: 15 },
    { id: 'friends-8',   name: 'Siempre los encuentras', count: 'cameos',  need: 8,  hearts: 35 },
    { id: 'days-3',      name: 'Tres días contigo',      count: 'days',    need: 3,  hearts: 15 },
    { id: 'days-10',     name: 'Diez días contigo',      count: 'days',    need: 10, hearts: 40 },
    { id: 'days-30',     name: 'Treinta días contigo',   count: 'days',    need: 30, hearts: 100 },
    { id: 'home',        name: 'Nuestra casita',         count: 'placed',  need: 5,  hearts: 10 },
    { id: 'cozy',        name: 'Hogar, dulce hogar',     count: 'placed',  need: 20, hearts: 40 },
    { id: 'run-1',       name: 'La primera carrera',     count: 'runs',    need: 1,  hearts: 10 },
    { id: 'run-1000',    name: 'Mil metros juntos',      count: 'metres',  need: 1000, hearts: 30 },
    { id: 'style',       name: 'Estrenando',             count: 'outfits', need: 1,  hearts: 10 },
    { id: 'photos',      name: 'Fotógrafa',              count: 'photos',  need: 5,  hearts: 15 }
  ]
};
