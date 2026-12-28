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
      pieces: { marble: 20, paper: 20, china: 40, candy: 40, glass: 60, gold: 90, neon: 'mates', gem: 'acertijos', us: 'todo' },
      boards: { green: 15, pink: 15, gingham: 20, slate: 20, lavender: 20, sea: 25, snow: 25, blossom: 30, night: 'jugadas', letters: 'tema' }
    }
  },

  /* Cooking (js/game/kitchen/kitchen.js), in hearts: a recipe for the first time, the last one of the
     book, and every other time */
  kitchen: { first: 20, grand: 100, again: 3 },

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
  pack: { cat: 60, luna: 140, dog: 220, saga: 320, pup: 500 },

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
