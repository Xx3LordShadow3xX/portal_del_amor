/* ========================================
   DATA / RECIPES
   The cookbook. Each recipe is written once: she can follow it herself, step by step
   (js/game/kitchen/steps.js), or the two of them make it in the room.

     id, name     never change an id: her book is kept under it
     art          the picture when it is ready (js/game/kitchen/food-dishes.js)
     about        what he says about it in the book          end   what he says at the first bite
     after        how many other recipes she must have made. 'all': every one of the house, that is, of this file
     needs        something from the shop that has to be in one of the houses
     note         a line of his own under it, only where there is one
     list         what goes in, as one reads it in a book
     steps        { v: verb, t: 'what the card says', say: 'what he says', ... }

   The other chapters, opened with cucharitas: js/data/recipes-more.js.

   The verbs and what each one wants (all pictures by their names in KitchenArt):
     add      at, what: [[picture, 'its name', {look}, { heap: how many pieces, color }]], mix, level, rough, bits
     crack    at, n                    eggs, two knocks on the edge and pulled open
     stir     at, tool, mix            round and round
     pour     at, from, color, mix, level       press and hold
     blend    what, raw, mix, whole    first all of it goes in, then press and hold
     chop     what: [[picture, piece, cuts]]
     knead    color, n                 roll    color
     each     at, n, art, from, to, w  n things alike, one touch each: from and to are looks
     dress lay squirt grate juice      with a tool, with what lies beside, sauce in a string, cheese, lemons:
                                       all of it is explained in js/game/kitchen/steps-more.js
     fry      at, n, art, w, flip, oil, out      it cooks, she turns it over, she takes it out
     boil     at, time, mix, tool      it cooks by itself, faster if she stirs
     bake     art, time, look          the door, the tray, the door; and out again
     spread   at, color, shape         painting with the spoon
     place    at, n, what: [[picture, width, {look}]]     wherever she likes
     stack    at, what: [[picture, 'its name', width, height, {look}]]     in this order, one on top of the other
     sprinkle at, color, glyph, tool, melt   shaking it over; melt: what the layer below turns into
     dip      n                        biscuits into the coffee, then into the dish
     fold     art, to, way             'half' 'roll' or 'cone'
     serve                             always the last one, it is added by itself
   ======================================== */

// What is in the tacos, for when they are folded
const TACO = { tone: '#f7dca0', green: 1, in: [['ground', 72, { done: 1 }], ['cube-onion', 42], ['avocado-slice', 58], ['shred', 48]] };

const RECIPES = [
  { id: 'huevos', name: 'Huevos fritos', art: 'eggs', about: 'El primero que aprende uno. Si te sale este, te salen todos.', note: 'No te preocupes: ya sé que la yema no te gusta. Yo me la como por ti.', end: 'La clara para ti y la yema para mí. Por eso somos tan buen equipo.', list: ['2 huevos', 'Un poquito de aceite', 'Sal'], steps: [
    { v: 'pour', at: 'pan', from: 'bottle', look: { color: '#e8b830' }, color: '#f0c850', oil: 1, t: 'Echa el aceite', say: 'Un chorrito de aceite. Mantén presionado.' },
    { v: 'crack', at: 'pan', n: 2, keep: true, t: 'Rompe los huevos', say: 'Agárralo y dale dos golpecitos contra el borde. Sin miedo.' },
    { v: 'sprinkle', at: 'pan', color: '#ffffff', glyph: '·', t: 'Sal al gusto', say: 'Agarra el salero y sacúdelo por encima.' },
    { v: 'boil', at: 'pan', time: '3 minutos', t: 'Déjalos cocinar', say: 'Ya casi. Y tranquila por las yemas: yo me sacrifico.' }] },

  { id: 'pancakes', name: 'Pancakes', art: 'pancakes', about: 'Los de siempre. Los de los domingos.', end: 'El primero siempre me lo robo yo. Tradición.', list: ['1 taza y media de harina', '1 taza de leche', '1 huevo', '2 cucharadas de azúcar', 'Polvo de hornear', 'Mantequilla'], steps: [
    { v: 'add', at: 'bowl', what: [['bag', 'Harina'], ['sugar', 'Azúcar'], ['salt', 'Polvo de hornear']], mix: '#f6ead2', level: 0.4, rough: 1, t: 'Lo seco primero', say: 'Lo seco va primero: arrastra cada cosa al tazón.' },
    { v: 'crack', at: 'bowl', n: 1, t: 'Un huevo', say: 'Dos golpecitos en el borde y lo abres hacia un lado.' },
    { v: 'pour', at: 'bowl', from: 'jug', color: '#fffdf8', mix: '#f7ecd0', level: 0.7, t: 'La leche', say: 'Ahora la leche, despacio. Mantén presionado.' },
    { v: 'stir', at: 'bowl', tool: 'whisk', mix: '#f5dfa6', t: 'Bate la mezcla', say: 'Dale vueltas hasta que no queden grumos.' },
    { v: 'fry', at: 'pan', n: 3, art: 'disc', w: 118, look: { color: '#f5dfa6', edge: '#d98d3c' }, flip: true, t: 'Al sartén, y voltéalos', say: 'Cuando brillen, lánzalos hacia arriba para voltearlos. Yo hago como que no miro.' },
    { v: 'pour', at: 'dish', from: 'bottle', look: { color: '#a8501c' }, color: '#a8501c', t: 'Miel encima', say: 'Y mucha miel. Mucha.' }] },

  { id: 'arepas', name: 'Arepas con queso', art: 'arepas', about: 'Un desayuno sin arepa no cuenta como desayuno.', end: 'Mira cómo se estira ese queso.', list: ['2 tazas de harina de maíz', '2 tazas y media de agua tibia', 'Sal', 'Queso', 'Mantequilla'], steps: [
    { v: 'add', at: 'bowl', what: [['bag', 'Harina de maíz', { label: '#e8b43c' }], ['salt', 'Sal'], ['white-cheese', 'Queso']], mix: '#fbeec2', level: 0.5, rough: 1, t: 'Harina, sal y queso', say: 'Todo al tazón. El queso también, sin pena.' },
    { v: 'pour', at: 'bowl', from: 'jug', look: { color: '#cfe8f4' }, color: '#d8eef8', mix: '#fae9b4', level: 0.7, t: 'Agua tibia', say: 'El agua tibia, de a poquitos.' },
    { v: 'knead', color: '#fae9b4', n: 8, t: 'Amasa', say: 'Dóblala hacia ti y empújala. Eso es todo el secreto.' },
    { v: 'dress', at: 'board', n: 4, art: 'lump', w: 132, from: { color: '#fae9b4', k: 0 }, to: { color: '#fae9b4', k: 1 }, src: ['dough', 190, { color: '#fae9b4', flat: 0.2 }, 'La masa'], sound: 'pop', t: 'Haz las bolitas', say: 'Cuatro bolitas: frota cada una hasta que quede redonda.' },
    { v: 'dress', at: 'board', n: 4, art: 'disc', w: 170, from: { color: '#fae9b4', ball: 1 }, to: { color: '#fae9b4', ball: 0 }, tool: 'press', how: 'press', sound: 'pat', t: 'Aplástalas', say: 'Ahora la prensa: ponla encima y aprieta. ¡Plas!' },
    { v: 'fry', at: 'comal', n: 4, art: 'disc', w: 132, look: { color: '#fae9b4', edge: '#c98a3c', spots: 1 }, flip: true, t: 'A la parrilla, por los dos lados', say: 'Cuando se doren por debajo, dales la vuelta.' },
    { v: 'dress', at: 'plate', n: 4, cols: 2, gx: 190, gy: 92, art: 'disc', w: 168, from: { color: '#f6d99a', edge: '#c98a3c', spots: 1, done: 1, butter: 0 }, to: { color: '#f6d99a', edge: '#c98a3c', spots: 1, done: 1, butter: 1 }, tool: 'butter-knife', how: 'rub', sound: 'tap', puff: '#ffe58a', t: 'Mantequilla', say: 'Pasa el cuchillo por encima de cada una, que se derrita.' }] },

  { id: 'salchipapa', name: 'Salchipapa', art: 'salchipapa', after: 1, about: 'La cena de después de la fiesta. O de cualquier martes.', end: 'No me mires así, yo compartía. Un poquito.', list: ['3 papas', '4 salchichas', 'Aceite', 'Salsa de tomate', 'Mayonesa', 'Salsa rosada'], steps: [
    { v: 'chop', what: [['potato', 'stick', 5], ['sausage', 'coin', 5]], t: 'Corta papas y salchichas', say: 'Papas en palitos, salchichas en rueditas. Desliza el cuchillo por la línea, de arriba abajo.' },
    { v: 'fry', at: 'pot', n: 4, art: 'fries', w: 128, oil: 1, t: 'Fríe las papas', say: 'Al aceite caliente. Sácalas cuando estén doraditas.' },
    { v: 'fry', at: 'pan', n: 4, art: 'coin', w: 78, flip: true, t: 'Dora las salchichas', say: 'Las salchichas, vuelta y vuelta.' },
    { v: 'place', at: 'plate', n: 7, what: [['fries', 150, { done: 1 }], ['coin', 58]], t: 'Arma el plato', say: 'Ahora el plato, como tú quieras. Aquí mandas tú.' },
    { v: 'squirt', at: 'plate', sauces: [['#d5232c', 'Salsa de tomate'], ['#fff0b4', 'Mayonesa'], ['#ff9ab0', 'Salsa rosada']], turns: 5, t: 'Las salsas', say: 'Todas las salsas. Aprieta el frasco y sigue la línea, sin dieta.' }] },

  { id: 'galletas', name: 'Galletas con chips de chocolate', art: 'cookies', after: 1, about: 'La casa huele a esto y uno ya no quiere salir.', end: 'Calientitas todavía. ¿Leche?', list: ['2 tazas de harina', '1 taza de azúcar morena', 'Mantequilla suave', '1 huevo', 'Vainilla', 'Chips de chocolate, sin medir'], steps: [
    { v: 'add', at: 'bowl', what: [['butter', 'Mantequilla'], ['sugar', 'Azúcar morena', { color: '#c98a52' }, { color: '#c98a52' }], ['vanilla', 'Vainilla']], mix: '#dcae72', level: 0.4, rough: 1, t: 'Mantequilla, azúcar y vainilla', say: 'Mantequilla suave, azúcar morena y vainilla.' },
    { v: 'crack', at: 'bowl', n: 1, t: 'Un huevo', say: 'Un huevo. Ya sabes cómo.' },
    { v: 'stir', at: 'bowl', tool: 'whisk', mix: '#e8c088', t: 'Bate', say: 'Bate hasta que quede cremoso.' },
    { v: 'add', at: 'bowl', what: [['bag', 'Harina'], ['chips', 'Chips de chocolate'], ['chips', 'Más chips']], mix: '#e2b478', level: 0.75, rough: 0.7, bits: ['#3c1a10', '#5a2c18'], t: 'Harina y chips', say: 'La harina, y los chips. Y más chips.' },
    { v: 'stir', at: 'bowl', tool: 'spoon', mix: '#deb074', t: 'Mezcla con cuchara', say: 'Con la cuchara, suave, que no se rompan.' },
    { v: 'dress', at: 'tray', n: 6, art: 'disc', w: 124, empty: true, from: { color: '#deb074', chips: 1, ball: 1 }, to: { color: '#deb074', chips: 1, ball: 0.6 }, tool: 'scoop', load: { color: '#deb074' }, src: ['bowl', 196, { level: 0.7, mix: '#deb074', bits: ['#3c1a10', '#5a2c18'] }, 'La masa'], of: 'masa', sound: 'pat', t: 'Bolitas en la bandeja', say: 'Una bola del tazón, y a la bandeja. Con espacio, que se expanden.' },
    { v: 'bake', art: 'disc', n: 6, look: { color: '#deb074', chips: 1, ball: 0.6 }, done: { color: '#e8b468', edge: '#b5702c', chips: 1, done: 1 }, time: '12 minutos', t: 'Al horno', say: 'Al horno, y nadie abre la puerta antes de tiempo.' }] },

  { id: 'frijoles', name: 'Frijoles con arroz y carne', art: 'frijoles', after: 2, about: 'Comida de casa. De la que arregla el día.', end: 'Repito. De una vez te digo que repito.', list: ['Frijoles, en agua desde anoche', 'Arroz', 'Carne', 'Tomate y cebolla larga', '1 plátano maduro', 'Aguacate'], steps: [
    { v: 'chop', what: [['tomato', 'cube', 5], ['scallion', 'ringlet', 5]], t: 'Pica el hogao', say: 'Tomate y cebolla larga, picaditos. Para el hogao.' },
    { v: 'add', at: 'pot', what: [['beans', 'Frijoles', null, { heap: 3 }], ['cube', 'Tomate', null, { heap: 5 }], ['ringlet', 'Cebolla', null, { heap: 5 }], ['salt', 'Sal']], mix: '#7a2a24', level: 0.7, rough: 0.3, bits: ['#93262c', '#5c1418', '#c8584c'], t: 'Todo a la olla', say: 'Los frijoles a la olla, con el hogao.' },
    { v: 'boil', at: 'pot', tool: 'spoon', time: '1 hora', mix: '#6a201e', t: 'Que hiervan', say: 'Aquí el secreto es la paciencia. Si revuelves, se hace más corto.' },
    { v: 'add', at: 'pot2', what: [['bag', 'Arroz', { label: '#5f9ad8' }], ['jug', 'Agua', { color: '#cfe8f4' }], ['salt', 'Sal']], mix: '#fbf6ea', level: 0.7, rough: 0.4, bits: ['#ffffff', '#efe6d4'], t: 'Arroz en la otra olla', say: 'El arroz, en su olla aparte.' },
    { v: 'fry', at: 'pan', n: 2, art: 'beef', w: 150, flip: true, t: 'Asa la carne', say: 'La carne, vuelta y vuelta.' },
    { v: 'chop', what: [['plantain', 'tajada', 3, null, { done: 0 }], ['avocado', 'avocado-slice', 3]], t: 'Plátano y aguacate', say: 'El maduro en tajadas largas, y el aguacate.' },
    { v: 'fry', at: 'pan', n: 4, art: 'tajada', w: 108, flip: true, oil: 1, t: 'Fríe las tajadas', say: 'Y al aceite. Las tajadas no se negocian.' }] },

  { id: 'tacos', name: 'Tacos', art: 'tacos', after: 2, about: 'Se comen con la mano y con la cabeza de lado.', end: 'Se me cayó la mitad. Valió la pena.', list: ['Tortillas', 'Carne', 'Cebolla y cilantro', 'Aguacate', 'Queso', 'Limón'], steps: [
    { v: 'chop', what: [['onion', 'cube-onion', 4], ['avocado', 'avocado-slice', 3]], t: 'Pica cebolla y aguacate', say: 'Con calma y sin dedos.' },
    { v: 'fry', at: 'pan', n: 3, art: 'ground', w: 124, flip: true, oil: 1, t: 'Cocina la carne', say: 'La carne al sartén, que suene.' },
    { v: 'fry', at: 'comal', n: 3, art: 'tortilla', w: 142, flip: true, t: 'Calienta las tortillas', say: 'Calienta las tortillas, unos segundos por lado.' },
    { v: 'place', at: 'tortillas', n: 12, what: [['ground', 70, { done: 1 }], ['ground', 70, { done: 1 }], ['ground', 70, { done: 1 }], ['cube-onion', 40], ['cube-onion', 40], ['cube-onion', 40], ['avocado-slice', 58], ['avocado-slice', 58], ['avocado-slice', 58], ['shred', 46], ['shred', 46], ['shred', 46]], t: 'Rellénalos', say: 'Carne, cebolla, aguacate y queso: de todo en cada uno.' },
    { v: 'sprinkle', at: 'tortillas', keep: true, color: '#5fa83c', color2: '#9fd268', glyph: '*', tool: 'cilantro', much: 0.7, t: 'Cilantro', say: 'Una lluvia de cilantro.' },
    { v: 'dress', at: 'board', n: 3, art: 'taco', w: 218, from: Object.assign({ shut: 0 }, TACO), to: Object.assign({ shut: 1 }, TACO), sound: 'pat', secs: 0.5, t: 'Dóblalos', say: 'Y se doblan. Con cariño.' }] },

  { id: 'hamburguesa', name: 'Hamburguesa', art: 'burger', after: 3, about: 'Más alta que la boca. Esa es la idea.', end: 'No hay forma elegante de comerse esto.', list: ['Carne molida', 'Pan', 'Queso', 'Tomate', 'Lechuga', '2 papas, para las papitas', 'Sal y pimienta'], steps: [
    { v: 'chop', what: [['potato', 'stick', 5], ['tomato', 'tomato-slice', 4]], t: 'Corta papas y tomate', say: 'Las papas en palitos y el tomate en ruedas.' },
    { v: 'fry', at: 'pot', n: 4, art: 'fries', w: 128, oil: 1, t: 'Las papitas', say: 'Las papitas al aceite, que ellas se demoran más.' },
    { v: 'dress', at: 'board', n: 2, art: 'patty', w: 230, from: { ball: 1 }, to: { ball: 0 }, tool: 'press', how: 'press', sound: 'pat', t: 'Aplasta las carnes', say: 'Dos bolas de carne y la prensa. ¡Plas!' },
    { v: 'sprinkle', at: 'patties', color: '#ffffff', color2: '#4a3a34', glyph: '·', t: 'Sal y pimienta', say: 'Sal y pimienta por encima.' },
    { v: 'fry', at: 'pan', n: 2, art: 'patty', w: 150, flip: true, t: 'Al sartén', say: 'Aquí ya no la aplastes, que se le va el juguito.' },
    { v: 'stack', at: 'plate', what: [['bun', 'Pan', 250, 26, { part: 'low' }], ['lettuce', 'Lechuga', 250, 12], ['patty', 'Carne', 230, 26, { done: 1 }], ['cheese-slice', 'Queso', 220, 10], ['tomato-slice', 'Tomate', 190, 12], ['bun', 'La tapa', 250, 0, { part: 'top' }]], t: 'Ármala', say: 'De abajo hacia arriba. Yo voy abriendo la boca.' }] },

  { id: 'cupcakes', name: 'Cupcakes', art: 'cupcakes', after: 3, needs: 'mixer-rose', about: 'Chiquitos, para poder decir que solo comiste uno.', end: 'Tienes crema en la nariz. No te la voy a quitar.', list: ['1 taza y media de harina', '1 taza de azúcar', '2 huevos', 'Mantequilla', 'Leche', 'Crema de colores', 'Chispitas'], steps: [
    { v: 'add', at: 'bowl', what: [['bag', 'Harina'], ['sugar', 'Azúcar'], ['butter', 'Mantequilla'], ['milk', 'Leche']], mix: '#f3dcae', level: 0.55, rough: 1, t: 'Todo al tazón', say: 'Harina, azúcar, mantequilla y leche.' },
    { v: 'crack', at: 'bowl', n: 2, t: 'Dos huevos', say: 'Dos huevos. Vas para experta.' },
    { v: 'stir', at: 'bowl', tool: 'whisk', mix: '#f7dc9c', t: 'Bate', say: 'Bate hasta que quede lisita.' },
    { v: 'dress', at: 'tray', n: 6, art: 'cup', w: 112, from: { fill: 0 }, to: { fill: 1 }, tool: 'jug', how: 'hold', pour: '#f7dc9c', sound: 'plop', t: 'Llena los moldes', say: 'Toma la jarra y sirve la mezcla en cada molde. Hasta la mitad, que crecen.' },
    { v: 'bake', art: 'cup', n: 6, look: { fill: 1 }, done: { fill: 1, done: 1 }, time: '20 minutos', t: 'Al horno', say: 'Mira cómo suben.' },
    { v: 'dress', at: 'tray', n: 6, art: 'cup', w: 112, from: { fill: 1, done: 1, frost: 0 }, to: { fill: 1, done: 1, frost: 1 }, colors: ['#ff9fb8', '#a5dcc4', '#ffd98a', '#c8a8ec', '#ff9fb8', '#a5dcc4'], tool: 'piping', how: 'hold', sound: 'pat', t: 'La crema', say: 'La manga encima de cada uno, y aprieta hasta que quede la espiral.' },
    { v: 'sprinkle', at: 'tray', keep: true, color: '#d8486f', color2: '#5f9ad8', color3: '#ffffff', glyph: '\'', t: 'Chispitas', say: 'Y chispitas. Nunca son demasiadas.' }] },

  { id: 'empanadas', name: 'Empanadas', art: 'empanadas', after: 4, about: 'Con ají. Siempre con ají.', end: 'Quema, quema, quema. Está buenísima.', list: ['Harina de maíz amarilla', 'Carne', '2 papas criollas', 'Cebolla', 'Aceite', 'Ají'], steps: [
    { v: 'chop', what: [['criolla', 'cube-potato', 4], ['onion', 'cube-onion', 5]], t: 'Pica papa y cebolla', say: 'Papa y cebolla, bien picaditas.' },
    { v: 'fry', at: 'pan', n: 3, art: 'ground', w: 124, flip: true, oil: 1, t: 'El guiso', say: 'La carne con todo. Ya huele a esquina.' },
    { v: 'knead', color: '#f3c95c', n: 7, t: 'Amasa', say: 'La masa amarilla. Dóblala y empújala.' },
    { v: 'roll', color: '#f3c95c', t: 'Estírala', say: 'Pasa el rodillo de arriba abajo.' },
    { v: 'dress', at: 'board', n: 3, art: 'round', w: 226, from: { color: '#f3c95c', fill: 0 }, to: { color: '#f3c95c', fill: '#8a4e28' }, tool: 'spoon', how: 'hold', secs: 0.5, load: { of: 'meat', color: '#8a4e28' }, src: ['dip', 176, { of: 'meat', color: '#8a4e28' }, 'El guiso'], of: 'guiso', sound: 'plop', t: 'El relleno', say: 'Una cucharada de guiso en cada una. Sin exagerar. Bueno, un poquito.' },
    { v: 'fold', art: 'round', look: { color: '#f3c95c', fill: '#8a4e28' }, to: 'half', way: 'half', n: 3, t: 'Dobla y cierra', say: 'Se dobla por la mitad: arrastra el borde de arriba hacia abajo.' },
    { v: 'fry', at: 'pot', n: 3, art: 'half', w: 142, oil: 1, t: 'A fritar', say: 'Al aceite. Con cuidado, que salpica.' }] },

  { id: 'pizza', name: 'Pizza', art: 'pizza', after: 4, needs: 'pizza-stone', about: 'Viernes, película, cobija y esto.', end: 'La del borde es tuya. No, espera, es mía.', list: ['3 tazas de harina', 'Levadura y agua tibia', 'Salsa de tomate', 'Mozzarella', 'Pepperoni', 'Albahaca'], steps: [
    { v: 'add', at: 'bowl', what: [['bag', 'Harina'], ['salt', 'Levadura', { color: '#d8b888' }], ['jug', 'Agua tibia', { color: '#cfe8f4' }]], mix: '#f3dcae', level: 0.6, rough: 1, t: 'Harina, levadura y agua', say: 'Harina, levadura y agua tibia.' },
    { v: 'knead', color: '#f3dcae', n: 9, t: 'Amasa', say: 'Amasa como si estuvieras brava con ella. Sin estarlo.' },
    { v: 'roll', color: '#f3dcae', t: 'Estira la masa', say: 'Redonda. O casi. Las casi redondas saben igual.' },
    { v: 'spread', at: 'sheet', color: '#c8362a', tool: 'spoon', name: 'Salsa', t: 'Salsa de tomate', say: 'La salsa, con la cuchara, sin llegar al borde.' },
    { v: 'grate', at: 'sheet', color: '#fff0a4', color2: '#ffd25a', much: 1.2, melt: '#f0b048', t: 'Queso', say: 'Ralla el queso de arriba abajo, por toda la pizza. Cuando creas que ya, un poquito más.' },
    { v: 'place', at: 'sheet', keep: true, n: 9, what: [['pepperoni', 66], ['pepperoni', 66], ['basil', 54]], t: 'Pepperoni y albahaca', say: 'Ponlos donde quieras. Si haces una carita, no digo nada.' },
    { v: 'bake', art: 'pizza', done: {}, time: '15 minutos', t: 'Al horno', say: 'Y al horno, bien caliente.' }] },

  { id: 'sancocho', name: 'Sancocho', art: 'sancocho', after: 5, needs: 'stew-pot', about: 'Para domingos largos y mucha familia. Nosotros dos también contamos.', end: 'Esto cura todo. Comprobado.', list: ['Pollo', '4 papas', 'Yuca', 'Plátano verde', 'Mazorca', 'Cebolla larga y cilantro'], steps: [
    { v: 'chop', what: [['yuca', 'chunk', 3], ['plantain', 'chunk', 3], ['corn', 'corn-bit', 3], ['potato', 'chunk', 3], ['scallion', 'ringlet', 4]], t: 'Pica todo', say: 'Trozos grandes. Aquí nadie anda con finuras.' },
    { v: 'pour', at: 'pot', from: 'jug', look: { color: '#cfe8f4' }, color: '#d8eef8', mix: '#d8dcc0', level: 0.65, t: 'El agua', say: 'La olla grande, con agua.' },
    { v: 'add', at: 'pot', what: [['chicken', 'Pollo'], ['chunk', 'Papa', null, { heap: 4 }], ['chunk', 'Yuca', null, { heap: 4 }], ['chunk', 'Plátano', null, { heap: 4 }], ['corn-bit', 'Mazorca', null, { heap: 4 }], ['ringlet', 'Cebolla larga', null, { heap: 5 }]], mix: '#e8c868', level: 0.85, rough: 0.6, t: 'Todo adentro', say: 'El pollo primero, y después todo lo demás.' },
    { v: 'boil', at: 'pot', tool: 'spoon', time: '1 hora y media', mix: '#eab044', t: 'Fuego lento', say: 'A fuego lento. Mientras tanto, ven y me abrazas.' },
    { v: 'sprinkle', at: 'pot', color: '#5fa83c', color2: '#9fd268', glyph: '*', tool: 'cilantro', t: 'Cilantro', say: 'El cilantro al final, picadito.' }] },

  { id: 'tres-leches', name: 'Tres leches', art: 'tres-leches', after: 5, needs: 'blender', about: 'Tres leches, y ninguna sobra.', end: 'Silencio. Estoy concentrado en esta cucharada.', list: ['5 huevos', '1 taza de harina', '1 taza de azúcar', 'Leche condensada', 'Leche evaporada', 'Crema de leche', 'Canela'], steps: [
    { v: 'crack', at: 'bowl', n: 3, t: 'Los huevos', say: 'Hoy van varios. Uno por uno.' },
    { v: 'add', at: 'bowl', what: [['sugar', 'Azúcar'], ['bag', 'Harina'], ['vanilla', 'Vainilla']], mix: '#f6e2b0', level: 0.6, rough: 0.9, t: 'Azúcar, harina y vainilla', say: 'Azúcar, harina y vainilla.' },
    { v: 'stir', at: 'bowl', tool: 'whisk', mix: '#fbe9b4', t: 'Bate mucho', say: 'Que quede esponjosa. Bate, bate.' },
    { v: 'bake', art: 'cake', look: {}, done: { done: 1 }, time: '30 minutos', t: 'Al horno', say: 'El bizcocho, al horno.' },
    { v: 'blend', what: [['can', 'Condensada', null, { color: '#fff2cc' }], ['milk', 'Evaporada'], ['cream', 'Crema de leche']], raw: '#fff8ea', whole: ['#fff6dc', '#ffffff', '#f7e6c0'], mix: '#fff6e6', t: 'Licúa las tres leches', say: 'Las tres leches, a la licuadora.' },
    { v: 'pour', at: 'cake', from: 'jug', color: '#fffaf0', soak: 1, t: 'Báñalo', say: 'Y se baña. Todo. Sin miedo.' },
    { v: 'spread', at: 'cake', color: '#fffdf6', tool: 'spatula', name: 'Crema', t: 'Crema encima', say: 'La crema, por todas partes.' },
    { v: 'sprinkle', at: 'cake', keep: true, color: '#a85c2c', glyph: '·', t: 'Canela', say: 'Un poquito de canela.' }] },

  { id: 'sushi', name: 'Sushi', art: 'sushi', after: 7, needs: 'sushi-mat', about: 'Parece difícil. Enróllalo sin pensarlo y sale.', end: 'Con palitos. Bueno, este con la mano, que se me cayó.', list: ['Arroz de sushi', 'Vinagre de arroz', 'Alga nori', 'Salmón', 'Aguacate y pepino', 'Salsa de soya'], steps: [
    { v: 'chop', what: [['salmon', 'strip', 4], ['cucumber', 'strip-green', 4], ['avocado', 'avocado-slice', 4]], t: 'Corta en tiras', say: 'Salmón, pepino y aguacate, en tiras.' },
    { v: 'spread', at: 'nori', color: '#fffdf8', tool: 'spatula', rice: 1, t: 'Extiende el arroz', say: 'El arroz sobre el alga, parejito.' },
    { v: 'place', at: 'nori', keep: true, n: 6, line: true, what: [['strip', 130], ['strip-green', 130], ['avocado-slice', 90]], t: 'El relleno', say: 'El relleno, en una fila.' },
    { v: 'fold', way: 'roll', t: 'Enróllalo', say: 'Y ahora arrastra hacia arriba. Despacito y apretado.' },
    { v: 'chop', what: [['roll', 'maki', 6]], t: 'Córtalo', say: 'En rueditas, con el cuchillo mojado.' }] },

  { id: 'bandeja', name: 'Bandeja paisa', art: 'bandeja', after: 7, about: 'No es un plato. Es un compromiso.', end: 'Me va a tocar dormir siesta. Contigo, claro.', list: ['Frijoles', 'Arroz', 'Carne molida', 'Chicharrón', 'Chorizo', 'Huevo', 'Tajadas, aguacate y arepa'], steps: [
    { v: 'boil', at: 'pot', tool: 'spoon', start: { level: 0.75, mix: '#8a342c', bits: ['#93262c', '#5c1418', '#c8584c'] }, time: '1 hora', mix: '#6a201e', t: 'Los frijoles', say: 'Los frijoles ya sabes hacerlos. Dales vuelta.' },
    { v: 'fry', at: 'pan', n: 2, art: 'chicharron', w: 170, look: { done: 0 }, flip: true, oil: 1, t: 'El chicharrón', say: 'El chicharrón, que crocante es que es.' },
    { v: 'fry', at: 'pan', n: 3, art: 'chorizo', w: 128, flip: true, t: 'Los chorizos', say: 'Los chorizos, doraditos.' },
    { v: 'fry', at: 'pan', n: 3, art: 'ground', w: 118, flip: true, t: 'La carne molida', say: 'La carne molida con su hogao.' },
    { v: 'crack', at: 'pan', n: 1, keep: true, t: 'El huevo', say: 'Y el huevo encima de todo. La yema es mía, ya sabes.' },
    { v: 'place', at: 'platter', n: 9, each: true, what: [['rice', 186], ['beans', 186], ['ground', 158, { done: 1 }], ['chicharron', 180], ['chorizo', 168], ['yolk', 134], ['tajada', 128], ['avocado-row', 118], ['disc', 122, { color: '#f6d99a', edge: '#c98a3c', spots: 1, done: 1 }]], t: 'Sirve la bandeja', say: 'A ver si cabe todo. Siempre cabe.' }] },

  { id: 'picada', name: 'Picada para dos', art: 'picada', after: 9, about: 'Una tabla, dos tenedores y ningún afán.', end: 'La última papita criolla la peleamos.', list: ['Pollo y carne', 'Chorizo y morcilla', 'Nachos', 'Mazorca salada', 'Papa criolla', 'Guacamole y ají'], steps: [
    { v: 'chop', what: [['chorizo', 'coin', 4, null, { of: 'chorizo' }], ['corn', 'corn-bit', 3], ['avocado', 'avocado-slice', 3]], t: 'Corta', say: 'En bocados, para picar.' },
    { v: 'fry', at: 'comal', n: 4, art: 'beef', w: 118, flip: true, t: 'La carne', say: 'La carne a la parrilla.' },
    { v: 'fry', at: 'comal', n: 4, art: 'chicken', w: 118, flip: true, t: 'El pollo', say: 'El pollo, con su marquita de parrilla.' },
    { v: 'fry', at: 'comal', n: 4, art: 'morcilla', w: 124, flip: true, t: 'La morcilla', say: 'La morcilla. Los valientes primero.' },
    { v: 'fry', at: 'pot', n: 4, art: 'criolla', w: 84, oil: 1, t: 'Las papas criollas', say: 'Las criollas, enteritas y doradas.' },
    { v: 'place', at: 'board', n: 14, what: [['chorizo', 146], ['morcilla', 146], ['beef', 128, { done: 1 }], ['chicken', 128, { done: 1 }], ['criolla', 76], ['totopo', 104], ['corn', 166], ['criolla', 76]], t: 'Arma la tabla', say: 'La tabla es tuya. Pon todo como te guste.' },
    { v: 'sprinkle', at: 'board', keep: true, color: '#ffffff', glyph: '·', t: 'Sal gruesa', say: 'Sal gruesa, sobre todo en la mazorca.' }] },

  { id: 'cebolla', name: 'La que te debo', art: 'onion-burger', after: 10, about: 'La que tiene cebolla en vez de pan. Aquí la haces tú; la de verdad te la debo yo.', end: 'Guarda esta página. Es un vale, y no se vence.', promise: true, list: ['Carne, de la buena', 'Cebolla grande: ella es el pan', 'Queso derretido', 'Tomate y lechuga', 'Papas', '1 promesa'], steps: [
    { v: 'chop', what: [['onion', 'onion-slab', 3], ['potato', 'stick', 5], ['tomato', 'tomato-slice', 4]], t: 'Cebolla, papas y tomate', say: 'La cebolla en tajadas bien gruesas, que aquí ella es el pan.' },
    { v: 'fry', at: 'pan', n: 2, art: 'onion-slab', w: 160, flip: true, oil: 1, t: 'Dora la cebolla', say: 'Vuelta y vuelta, hasta que quede dorada y dulce. Ese olor. Ese.' },
    { v: 'dress', at: 'board', n: 2, art: 'patty', w: 230, from: { ball: 1 }, to: { ball: 0 }, tool: 'press', how: 'press', sound: 'pat', t: 'Aplasta las carnes', say: 'Dos bolas de carne y la prensa. ¡Plas!' },
    { v: 'sprinkle', at: 'patties', color: '#ffffff', color2: '#4a3a34', glyph: '·', t: 'Sal y pimienta', say: 'Sal y pimienta por encima.' },
    { v: 'fry', at: 'pan', n: 2, art: 'patty', w: 150, flip: true, t: 'La carne', say: 'La carne, al punto que te gusta.' },
    { v: 'fry', at: 'pot', n: 4, art: 'fries', w: 128, oil: 1, t: 'Las papitas', say: 'Y las papitas, que sin ellas no hay trato.' },
    { v: 'stack', at: 'plate', what: [['onion-slab', 'Cebolla', 236, 40, { done: 1 }], ['patty', 'Carne', 230, 26, { done: 1 }], ['cheese-slice', 'Queso', 220, 10], ['tomato-slice', 'Tomate', 190, 12], ['lettuce', 'Lechuga', 250, 12], ['onion-slab', 'La tapa', 236, 0, { done: 1 }]], t: 'Ármala', say: 'Tal cual la de esa vez.' }] },

  { id: 'tiramisu', name: 'Tiramisú', art: 'tiramisu', after: 'all', about: 'Tu favorito. Por eso es la última página: lo mejor se guarda para el final.', end: 'La última página, y tú aquí conmigo. No me falta nada.', grand: true, list: ['4 yemas', 'Azúcar', 'Mascarpone', 'Café bien cargado', 'Bizcochos de soletilla', 'Cacao', 'Todo el tiempo del mundo'], steps: [
    { v: 'crack', at: 'bowl', n: 3, t: 'Las yemas', say: 'Este lo hacemos sin afán. Primero, las yemas.' },
    { v: 'add', at: 'bowl', what: [['sugar', 'Azúcar']], mix: '#fbe08a', level: 0.3, rough: 0.5, t: 'El azúcar', say: 'El azúcar, como lluvia.' },
    { v: 'stir', at: 'bowl', tool: 'whisk', mix: '#fff0b8', t: 'Bate hasta que aclaren', say: 'Bate hasta que se pongan claritas.' },
    { v: 'add', at: 'bowl', what: [['tub', 'Mascarpone'], ['cream', 'Crema batida']], mix: '#fff4d8', level: 0.8, rough: 0.7, t: 'Mascarpone y crema', say: 'El mascarpone y la crema.' },
    { v: 'stir', at: 'bowl', tool: 'spatula', mix: '#fff8e6', t: 'Envuelve con suavidad', say: 'Suave, de abajo hacia arriba. Que no pierda el aire.' },
    { v: 'dip', n: 6, layer: 0, t: 'Bizcochos al café', say: 'Un chapuzón en el café y a la fuente. Rapidito, que se deshacen.' },
    { v: 'spread', at: 'pyrex', color: '#fff4dc', tool: 'spatula', name: 'Crema', layer: 1, t: 'Una capa de crema', say: 'Crema por toda la fuente.' },
    { v: 'dip', n: 6, layer: 2, t: 'Otra capa de bizcochos', say: 'Otra vez. Ya le cogiste el tiro.' },
    { v: 'spread', at: 'pyrex', color: '#fffaf0', tool: 'spatula', name: 'Crema', layer: 3, t: 'Más crema', say: 'La última capa. Que quede bonita.' },
    { v: 'sprinkle', at: 'pyrex', keep: true, color: '#5a2c18', color2: '#8a5232', glyph: '·', much: 1.7, tool: 'cocoa', t: 'Cacao, como nieve', say: 'Y el cacao, como si nevara.' }] }
];
