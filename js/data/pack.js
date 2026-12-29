/* ========================================
   PACK: what is said while the animals arrive, one after the other

   By the front door of both houses there is a little mat with a bowl. She fills it
   with hearts, and whoever has been prowling outside dares to come in. How many
   hearts, and in which order: `pack` in js/data/economy.js. Their names:
   js/data/characters.js. What happens then: js/themes/arrivals.js.

     {n} {has} {need}    numbers      {name}    the name of the one who arrives
   ======================================== */

const PACK_WORDS = {
  title: 'Alguien ronda por aquí...',

  // What has been seen and heard of the next one, on the card at the bowl
  traces: {
    cat: 'Hay huellitas en el tapete, y algo maúlla bajito detrás de la puerta.',
    luna: 'Dejó una bola de pelo en el tapete. De noche, dos ojos se asoman a la ventana.',
    dog: 'Alguien mordió una pantufla y salió corriendo. Las huellas son grandes.',
    saga: 'Alguien se sienta afuera, muy calladita, y espera. Hoy dejó una flor.',
    pup: 'Se oyen pasitos a toda velocidad. Dan vueltas y vueltas a la casa.'
  },
  bowl: 'Su plato tiene {has} de {need} corazones.',
  none: 'Ahora no te queda ninguno.',
  all: 'Llenar el plato ({n})', some: 'Poner los {n}', ten: 'Poner 10', hold: 'Mantén presionado para poner más', later: 'Ahora no',

  // In "Llamar" and wherever somebody is still missing
  hidden: '???', missing: 'Faltan {n}', after: 'Todavía no', toBowl: 'Su plato está junto a la puerta de la sala.', turn: 'Primero llega alguien más. Cada quien a su tiempo.', absent: 'Todavía no llega a casa. Su plato está junto a la puerta de la sala.',

  // At the door, now and then
  voices: { cat: ['¿Miau?', 'miau...'], luna: ['mrrr...', '¿mrau?'], dog: ['¡Guau!', '¿guau?'], saga: ['snif, snif...', 'uf...'], pup: ['¡guau, guau!', '¡yip!'] },

  // The end of each arrival: the name stands there in large letters, and below it this
  lines: {
    cat: 'Cazadora de corazones y dueña de todas las cajas.',
    luna: 'Pone cara de enojada, pero ronronea bajito.',
    dog: 'Una oreja siempre lista para ti, y la otra para la cocina.',
    saga: 'Te pone la nariz en la mano, y la mano ya es suya.',
    pup: 'Chiquita, despeinada y sin freno. Ya estamos todos.'
  },
  home: 'Ya está en casa.', bed: 'Trajo su camita: está en el Inventario.', on: 'Toca para seguir',

  // In "Mis corazones"
  count: 'Peludos en casa: {n} de {all}',
  past: 'Cuando llegaron', pastNone: 'Todavía no llega nadie. En la sala hay un plato junto a la puerta.', again: 'Ver otra vez'
};

/* The bed each of them brings along when it comes home (js/data/items.js). It is given once and waits
   in the Inventario; more of them, and other ones, are in the shop. js/save/game-state.js gives it */
const PACK_BEDS = { cat: 'cat-bed', luna: 'cat-cushion', dog: 'dog-bed', saga: 'bed-paw', pup: 'dog-sofa' };
