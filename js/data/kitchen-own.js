/* ========================================
   DATA / HER OWN FOOD
   "Haz la tuya": what she can choose for a pizza, for cupcakes, for a burger, for sushi and for tacos of her
   own, once she has made the ones of the book. Every mixture is drawn (js/game/kitchen/food-own.js) and can be cooked.

     recipe    the recipe that opens it              art       its picture; it is given what she chose
     parts     [{ id, name, most: how many at a time, free: may be none, say: what goes before its name, of: [...] }]
               one of them: [id, name, look]         look      a colour, or [picture, width, {look}]
     first     what lies there when she begins       steps     how it is cooked: (c, F) => steps of recipes.js,
               c what she chose, F(part) the looks of it
     says      what he says to some of them             words     [make it, cook it, once more] when it is not 'la tuya'

   Never change an id: what she has made is kept with them.
   ======================================== */

const OWN_FOOD = (function () {
  // What comes back in more than one of them
  const coat = (n, say) => ({ v: 'dip', n, art: 'tempura', look: { kind: 'shrimp' }, wet: { kind: 'shrimp', coat: 1 }, into: ['bowl', 300, { level: 0.75, mix: '#fbeec6' }, 'La masa'], on: 'board', drop: '#fff0c2', t: 'Los camarones, a la masa', say });
  const crackle = (n, say) => ({ v: 'fry', at: 'pot', n, art: 'tempura', w: 142, look: { kind: 'shrimp', coat: 1 }, oil: 1, t: 'Fríe los camarones', say }), list = l => l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' y ' + l[l.length - 1], names = l => list(l.map((q, i) => i ? q[1].toLowerCase() : q[1]));
  return {
  pizza: {
    recipe: 'pizza', art: 'own-pizza', name: 'Tu pizza', many: 'Tus pizzas', hint: 'Mi pizza de…', first: { salsa: ['tomate'], queso: ['mozzarella'], encima: ['pepperoni'] },
    parts: [
      { id: 'salsa', name: 'La base', most: 1, of: [['tomate', 'Salsa de tomate', '#c8362a'], ['blanca', 'Salsa blanca', '#fff0d8'], ['pesto', 'Pesto', '#6f9a34'], ['bbq', 'BBQ', '#7a2a18'], ['arequipe', 'Arequipe', '#c07a3a'], ['chocolate', 'Chocolate', '#5a2a18']] },
      { id: 'queso', name: 'El queso', most: 2, free: true, of: [['mozzarella', 'Mozzarella', '#ffe9a0'], ['cheddar', 'Cheddar', '#ffb43c'], ['azul', 'Queso azul', '#dfe6ea'], ['costeno', 'Queso costeño', '#fff8e8'], ['crema', 'Queso crema', '#fffdf6']] },
      { id: 'encima', name: 'Encima', most: 5, free: true, of: [['pepperoni', 'Pepperoni', ['pepperoni', 66]], ['jamon', 'Jamón', ['ham-bit', 58]], ['pollo', 'Pollo', ['chicken', 74, { done: 1 }]], ['tocineta', 'Tocineta', ['bacon-bit', 74]], ['chorizo', 'Chorizo', ['coin', 52]], ['camaron', 'Camarón', ['tempura', 78, { kind: 'shrimp' }]], ['champi', 'Champiñones', ['mushroom-bit', 56]], ['pina', 'Piña', ['pineapple-bit', 56]], ['maiz', 'Maíz tierno', ['kernels', 50]], ['aceituna', 'Aceitunas', ['olive-bit', 40]], ['cebolla', 'Cebolla', ['onion-ring', 62]], ['pimenton', 'Pimentón', ['pepper-bit', 60]], ['tomate', 'Tomate', ['tomato-slice', 60]], ['jalapeno', 'Jalapeño', ['pickle-bit', 42, { seeds: 1 }]], ['maduro', 'Maduro', ['tajada', 76]], ['huevo', 'Huevo', ['yolk', 100]], ['papitas', 'Papitas', ['fries', 70, { done: 1 }]], ['albahaca', 'Albahaca', ['basil', 52]], ['fresa', 'Fresas', ['strawberry', 46]], ['banano', 'Banano', ['banana-bit', 48]], ['masmelo', 'Masmelos', ['mallow-bit', 42]], ['bocadillo', 'Bocadillo', ['guava-bit', 44]]] }
    ],
    says: { pina: '¿Piña? Te amo igual. Más, incluso.', maduro: 'Maduro en pizza. Por fin alguien lo dijo.', masmelo: 'Eso ya es postre. Apoyo total.', huevo: 'La yema es mía, ya sabes.', arequipe: 'Pizza dulce. Mi niña interior, digo, mi niño interior, está llorando.', bocadillo: 'Bocadillo con queso, pero en pizza. Genia.' },
    steps: (c, F) => {
      const tops = F('encima'), cheese = F('queso'), base = F('salsa')[0], n = tops.length; return [
        { v: 'add', at: 'bowl', what: [['bag', 'Harina'], ['salt', 'Levadura', { color: '#d8b888' }], ['jug', 'Agua tibia', { color: '#cfe8f4' }]], mix: '#f3dcae', level: 0.6, rough: 1, t: 'La masa', say: 'La masa, que ya te la sabes.' },
        { v: 'knead', color: '#f3dcae', n: 6, t: 'Amasa', say: 'Dóblala y empújala.' }, { v: 'roll', color: '#f3dcae', t: 'Estírala', say: 'Redonda, o como salga. Es tuya.' },
        { v: 'spread', at: 'sheet', color: base[2], tool: 'spoon', name: base[1], t: base[1], say: base[1] + ', hasta donde tú digas.' },
        ...cheese.map((q, i) => ({ v: 'grate', at: 'sheet', keep: i > 0, color: q[2], color2: KitchenArt.mix(q[2], '#ffffff', 0.3), much: cheese.length > 1 ? 0.7 : 1.1, melt: i ? undefined : KitchenArt.mix(q[2], base[2], 0.35), t: q[1], say: 'Ahora ' + q[1].toLowerCase() + '. Con generosidad.' })),
        ...(n ? [{ v: 'place', at: 'sheet', keep: true, n: n < 3 ? 8 : n * 3, what: tops.map(q => q[2]), t: tops.map((q, i) => i ? q[1].toLowerCase() : q[1]).join(', '), say: 'Ponlos donde quieras. Esta pizza es solo tuya.' }] : []),
        { v: 'bake', art: 'pizza', own: true, done: {}, time: '15 minutos', t: 'Al horno', say: 'Y al horno.' }];
    }
  },

  cupcakes: {
    recipe: 'cupcakes', art: 'own-cupcakes', name: 'Tus cupcakes', many: 'Tus cupcakes', words: ['Haz los tuyos', 'Cocinarlos', 'Hacerlos otra vez'], hint: 'Mis cupcakes de…', first: { masa: ['vainilla'], crema: ['fresa'], encima: ['fresa'], lluvia: ['chispitas'] },
    parts: [
      { id: 'masa', name: 'La masa', most: 1, say: 'Masa de ', of: [['vainilla', 'Vainilla', '#f7dc9c'], ['chocolate', 'Chocolate', '#7a4022'], ['zanahoria', 'Zanahoria', '#e8a04c'], ['terciopelo', 'Terciopelo rojo', '#b8283a'], ['limon', 'Limón', '#e4ec94'], ['cafe', 'Café', '#a8744a'], ['arandano', 'Arándanos', '#b8a4d8']] },
      { id: 'crema', name: 'La crema', most: 1, say: 'Crema de ', of: [['fresa', 'Fresa', '#ff9fb8'], ['vainilla', 'Vainilla', '#fff4dc'], ['chocolate', 'Chocolate', '#6a3820'], ['menta', 'Menta', '#a5dcc4'], ['arequipe', 'Arequipe', '#cf8a4a'], ['mora', 'Mora', '#a84a8c'], ['limon', 'Limón', '#e6f09a'], ['lavanda', 'Lavanda', '#c8a8ec'], ['cielo', 'Azul cielo', '#9fd0f4'], ['maracuya', 'Maracuyá', '#ffc84a']] },
      { id: 'encima', name: 'De corona', most: 1, free: true, of: [['fresa', 'Una fresa', ['strawberry', 44]], ['cereza', 'Una cereza', ['cherry', 44]], ['galleta', 'Una galleta', ['cookie-bit', 54]], ['masmelo', 'Un masmelo', ['mallow-bit', 46]], ['corazon', 'Un corazón', ['heart-bit', 48]], ['banano', 'Banano', ['banana-bit', 50]], ['pepa', 'Chocolate', ['chip', 40]], ['oblea', 'Una oblea', ['oblea', 62]], ['donita', 'Una dona', ['donut', 66, { done: 1, glaze: 1, color: '#ff9fb8' }]]] },
      { id: 'lluvia', name: 'Por encima', most: 1, free: true, of: [['chispitas', 'Chispitas', '#d8486f'], ['coco', 'Coco rallado', '#ffffff'], ['mani', 'Maní', '#d9a05c'], ['cacao', 'Cacao', '#5a2c18'], ['estrellitas', 'Estrellitas', '#ffd84a'], ['sirope', 'Sirope de chocolate', '#4a1e10']] }
    ],
    says: { terciopelo: 'Terciopelo rojo. Hoy hay que vestirse elegante.', corazon: 'Un corazón. Ese me lo pido.', donita: '¿Una dona encima de un cupcake? Eres mi ídola.', arequipe: 'Con arequipe no hay forma de fallar.', maracuya: 'Maracuyá, para que despierte.' },
    steps: (c, F) => {
      const cake = F('masa')[0], cream = F('crema')[0], top = F('encima')[0], rain = F('lluvia')[0], full = { fill: 1, done: 1, cake: cake[2], frost: 1, color: cream[2] }; return [
        { v: 'add', at: 'bowl', what: [['bag', 'Harina'], ['sugar', 'Azúcar'], ['butter', 'Mantequilla'], ['milk', 'Leche']], mix: KitchenArt.mix('#f7dc9c', cake[2], 0.4), level: 0.55, rough: 1, t: 'Todo al tazón', say: 'La base de siempre. Lo tuyo viene ahora.' }, { v: 'crack', at: 'bowl', n: 2, t: 'Dos huevos', say: 'Dos huevos.' },
        { v: 'stir', at: 'bowl', tool: 'whisk', mix: cake[2], t: cake[1], say: 'Bate, y mira cómo coge color.' }, { v: 'dress', at: 'tray', n: 6, art: 'cup', w: 112, from: { fill: 0, cake: cake[2] }, to: { fill: 1, cake: cake[2] }, tool: 'jug', how: 'hold', pour: cake[2], sound: 'plop', t: 'Llena los moldes', say: 'La mezcla a los moldes.' },
        { v: 'bake', art: 'cup', n: 6, look: { fill: 1, cake: cake[2] }, done: { fill: 1, done: 1, cake: cake[2] }, time: '20 minutos', t: 'Al horno', say: 'Al horno.' },
        { v: 'dress', at: 'tray', n: 6, art: 'cup', w: 112, from: { fill: 1, done: 1, cake: cake[2], frost: 0 }, to: { fill: 1, done: 1, cake: cake[2], frost: 1 }, colors: [cream[2]], tool: 'piping', how: 'hold', sound: 'pat', t: 'Crema de ' + cream[1].toLowerCase(), say: 'La crema, en espiral.' },
        ...(top ? [{ v: 'lay', at: 'tray', n: 6, art: 'cup', w: 112, from: full, to: Object.assign({}, full, { top: top[2] }), piece: [top[2][0], top[2][1] * 1.3, top[2][2] || null, top[1]], up: 34, sound: 'pop', t: top[1], say: 'Y de corona, ' + top[1].toLowerCase() + '.' }] : []),
        ...(rain ? [rain[0] === 'sirope' ? { v: 'squirt', at: 'tray', shape: 'items', sauces: [[rain[2], 'Sirope']], tall: 0.12, up: 0.24, t: rain[1], say: 'Un hilito por encima de todos.' } : { v: 'sprinkle', at: 'tray', keep: true, color: rain[2], color2: rain[0] === 'chispitas' ? '#5f9ad8' : KitchenArt.mix(rain[2], '#ffffff', 0.4), color3: rain[0] === 'chispitas' ? '#ffe07a' : undefined, glyph: { chispitas: '\'', estrellitas: '*', cacao: '·', coco: '\'', mani: ',' }[rain[0]], tool: rain[0] === 'cacao' ? 'cocoa' : 'shaker', t: rain[1], say: 'Y ' + rain[1].toLowerCase() + '. Sacude con ganas.' }] : [])];
    }
  },

  hamburguesa: {
    recipe: 'hamburguesa', art: 'own-burger', name: 'Tu hamburguesa', many: 'Tus hamburguesas', hint: 'La hamburguesa…', first: { pan: ['ajonjoli'], carne: ['res'], queso: ['cheddar'], dentro: ['lechuga', 'tomate'], salsa: ['tomate'] },
    parts: [
      { id: 'pan', name: 'El pan', most: 1, of: [['ajonjoli', 'Pan con ajonjolí', ['bun', {}]], ['brioche', 'Brioche', ['bun', { tone: 'brioche' }]], ['negro', 'Pan negro', ['bun', { tone: 'negro' }]], ['rosado', 'Pan rosado', ['bun', { tone: 'rosado' }]], ['cebolla', 'Cebolla', ['onion-slab', { done: 1 }]], ['patacon', 'Patacón', ['patacon', { flat: 1, done: 1 }]], ['arepa', 'Arepa', ['disc', { color: '#f6d99a', edge: '#c98a3c', spots: 1, done: 1 }]]] },
      { id: 'carne', name: 'La carne', most: 2, of: [['res', 'Carne de res', ['patty', { done: 1 }]], ['pollo', 'Pollo crocante', ['crispy', { done: 1 }]], ['frijol', 'De frijol', ['patty', { done: 1, tone: 'frijol' }]], ['chorizo', 'Chorizo', ['patty', { done: 1, tone: 'chorizo' }]], ['portobello', 'Portobello', ['patty', { done: 1, tone: 'hongo' }]]] },
      { id: 'queso', name: 'El queso', most: 2, free: true, of: [['cheddar', 'Cheddar', '#ffcf4a'], ['mozzarella', 'Mozzarella', '#fff6dc'], ['azul', 'Queso azul', '#dfe8ee'], ['pepper', 'Queso con ají', '#ffb06a']] },
      { id: 'dentro', name: 'Adentro', most: 5, free: true, of: [['lechuga', 'Lechuga', ['lettuce', 250, 12]], ['tomate', 'Tomate', ['tomato-slice', 190, 12]], ['cebolla', 'Cebolla', ['onion-ring', 190, 10]], ['caramel', 'Cebolla caramelizada', ['onion-ring', 200, 11, { done: 1 }]], ['pepinillo', 'Pepinillos', ['pickles', 196, 9]], ['tocineta', 'Tocineta', ['bacon-row', 226, 10]], ['huevo', 'Huevo', ['yolk', 210, 13]], ['aguacate', 'Aguacate', ['avocado-row', 210, 12]], ['pina', 'Piña', ['pineapple-ring', 186, 13]], ['champi', 'Champiñones', ['mushroom-row', 200, 13]], ['papitas', 'Papita', ['papita-row', 210, 13]], ['maduro', 'Maduro', ['maduro-row', 210, 12]]] },
      { id: 'salsa', name: 'Las salsas', most: 3, free: true, of: [['tomate', 'Salsa de tomate', '#d5232c'], ['mostaza', 'Mostaza', '#ffc81c'], ['mayonesa', 'Mayonesa', '#fff0c4'], ['rosada', 'Salsa rosada', '#ff9a9c'], ['bbq', 'BBQ', '#6a2414'], ['aji', 'Ají', '#6fae3c'], ['pina', 'Salsa de piña', '#ffd84a']] }
    ],
    says: { patacon: 'De patacón. Se me hizo agua la boca.', papitas: 'Papita ADENTRO. Así se hace.', huevo: 'Con huevo. La yema, para mí.', rosado: 'Pan rosado. Es tu hamburguesa, manda el rosado.', pina: 'Con piña, como en la costa.', aji: 'Pica. Avisada estás.' },
    steps: (c, F) => {
      const bread = F('pan')[0], meats = F('carne'), cheese = F('queso'), extra = F('dentro'), sauces = F('salsa'), wide = bread[2][0] === 'bun' ? 250 : 240, half = part => bread[2][0] === 'bun' ? Object.assign({ part }, bread[2][1]) : bread[2][1], slice = q => ['cheese-slice', q[1], 220, 10, { color: q[2] }];
      const green = extra.filter(q => q[0] === 'lechuga'), rest = extra.filter(q => q[0] !== 'lechuga'), pile = [[bread[2][0], bread[1], wide, bread[2][0] === 'bun' ? 26 : 22, half('low')], ...green.map(q => [q[2][0], q[1], q[2][1], q[2][2], q[2][3]]), ...meats.flatMap((m, i) => [[m[2][0], m[1], 230, 26, m[2][1]], ...(meats.length > 1 ? cheese.slice(i, i + 1) : cheese).map(slice)]), ...rest.map(q => [q[2][0], q[1], q[2][1], q[2][2], q[2][3]]), [bread[2][0], 'La tapa', wide, 0, half('top')]];
      const chop = extra.map(q => ({ tomate: ['tomato', 'tomato-slice', 4], cebolla: ['onion', 'onion-ring', 4], caramel: ['onion', 'onion-ring', 4], pepinillo: ['cucumber', 'pickle-bit', 5], aguacate: ['avocado', 'avocado-slice', 4], maduro: ['plantain', 'tajada', 3, null, { done: 0 }] })[q[0]]).filter(Boolean).slice(0, 3); return [
        ...(chop.length ? [{ v: 'chop', what: chop, t: 'Corta lo tuyo', say: 'Primero, lo que va adentro.' }] : []),
        ...meats.map(m => ({ v: 'dress', at: 'board', n: 1, art: m[2][0], w: 270, from: Object.assign({}, m[2][1], { ball: 1, done: 0 }), to: Object.assign({}, m[2][1], { ball: 0, done: 0 }), tool: 'press', how: 'press', sound: 'pat', t: m[1] + ', a aplastar', say: '¡Plas!' })),
        ...meats.map(m => ({ v: 'fry', at: 'pan', n: 1, art: m[2][0], w: 180, look: m[2][1].tone ? { tone: m[2][1].tone } : {}, flip: true, oil: 1, t: m[1] + ' al sartén', say: 'Al sartén, vuelta y vuelta.' })),
        ...(sauces.length ? [{ v: 'squirt', at: 'bread', on: [bread[2][0], half('low')], shape: 'zig', turns: 4, sauces: sauces.map(q => [q[2], q[1]]), t: 'Las salsas', say: 'Las salsas en el pan de abajo, en zigzag.' }] : []),
        { v: 'stack', at: 'plate', laid: sauces.length ? 2 : 0, what: sauces.length ? pile.slice(0, 1).concat([['smear', 'Salsa', 190, 3, { color: sauces[0][2] }]], pile.slice(1)) : pile, t: 'Ármala', say: 'De abajo hacia arriba, como tú la pensaste.' }];
    }
  },

  sushi: {
    recipe: 'sushi', art: 'own-sushi', name: 'Tu sushi', many: 'Tus rollos', words: ['Haz el tuyo', 'Cocinarlo', 'Hacerlo otra vez'], hint: 'Mi rollo de…', first: { forma: ['arroz'], dentro: ['salmon', 'aguacate'], encima: [], salsa: [], lluvia: ['ajonjoli'] },
    parts: [
      { id: 'forma', name: 'El rollo', most: 1, of: [['alga', 'Alga por fuera', ['maki', 0, {}]], ['arroz', 'Arroz por fuera', ['maki', 0, { out: 1 }]], ['ajonjoli', 'Rebozado en ajonjolí', ['maki', 0, { out: 1, skin: 'sesame' }]], ['masago', 'Rebozado en masago', ['maki', 0, { out: 1, skin: 'masago' }]], ['crocante', 'Crocante, en tempura', ['maki', 0, { crisp: 1 }]]] },
      { id: 'dentro', name: 'Adentro', most: 4, of: [['salmon', 'Salmón', ['strip', 130], '#ff9a7c'], ['atun', 'Atún', ['bar', 130, { color: '#d63a54' }], '#d63a54'], ['camaron', 'Camarón tempura', ['ebi', 150], '#efae42'], ['cangrejo', 'Cangrejo', ['crab', 130], '#ff6f5c'], ['queso', 'Queso crema', ['bar', 130, { color: '#fff6dc' }], '#fff0c8'], ['aguacate', 'Aguacate', ['avocado-slice', 90], '#a8dc62'], ['pepino', 'Pepino', ['strip-green', 130], '#dff2b4'], ['camote', 'Camote', ['bar', 130, { color: '#ffa04e' }], '#ffa04e'], ['tortilla', 'Tortilla de huevo', ['bar', 130, { color: '#ffe27a' }], '#ffe27a'], ['maduro', 'Maduro', ['bar', 130, { color: '#d98f2c' }], '#d98f2c'], ['mango', 'Mango', ['bar', 130, { color: '#ffc234' }], '#ffc234']] },
      { id: 'encima', name: 'Encima', most: 3, free: true, say: 'cobijita de ', of: [['salmon', 'Salmón', ['fillet', 104, { of: 'salmon' }]], ['atun', 'Atún', ['fillet', 104, { of: 'tuna' }]], ['aguacate', 'Aguacate', ['fillet', 104, { of: 'avocado' }]], ['camaron', 'Camarón', ['fillet', 104, { of: 'shrimp' }]], ['anguila', 'Anguila', ['fillet', 104, { of: 'eel' }]], ['mango', 'Mango', ['fillet', 104, { of: 'mango' }]]] },
      { id: 'salsa', name: 'La salsa', most: 2, free: true, of: [['anguila', 'Salsa de anguila', '#5a2410'], ['picante', 'Mayonesa picante', '#ff6a3c'], ['mayonesa', 'Mayonesa', '#fff0c4'], ['maracuya', 'Salsa de maracuyá', '#ffc21c'], ['aguacate', 'Crema de aguacate', '#a4d060']] },
      { id: 'lluvia', name: 'Por encima de todo', most: 1, free: true, of: [['ajonjoli', 'Ajonjolí', '#ffe9b8'], ['cebollin', 'Cebollín', '#5fa83c'], ['crocantico', 'Crocantico de tempura', '#f0b850'], ['masago', 'Masago', '#ff8a2c'], ['aji', 'Ají en polvo', '#d8342c']] }
    ],
    says: { maduro: 'Sushi con maduro. Japón todavía no está listo para ti.', crocante: 'El rollo entero al aceite. Me caes muy bien.', mango: 'Con mango. Eso ya es de tierra caliente.', camote: 'Camote. Ese me lo robo.', queso: 'Queso crema. Nunca es poquito.', aji: 'Pica. Yo te paso el agua.', maracuya: 'Maracuyá en el sushi. Genia.' },
    steps: (c, F) => {
      const shape = F('forma')[0], inside = F('dentro'), tops = F('encima'), sauces = F('salsa'), rain = F('lluvia')[0], has = id => inside.some(q => q[0] === id), crisp = shape[0] === 'crocante', fill = inside.map(q => q[3]), look = Object.assign({}, shape[2][2], { fill }), flat = { fill }, each = tops.length && 6 / tops.length;
      const CUT = { salmon: ['salmon', 'strip', 3], atun: ['tuna', 'bar', 3, null, { color: '#d63a54' }], aguacate: ['avocado', 'avocado-slice', 4], pepino: ['cucumber', 'strip-green', 3], camote: ['camote', 'bar', 3, null, { color: '#ffa04e' }], maduro: ['plantain', 'bar', 3, null, { color: '#d98f2c' }] }, TOP = { salmon: 'salmon', atun: 'tuna', aguacate: 'avocado' };
      const chop = inside.map(q => CUT[q[0]]).filter(Boolean), sheets = tops.filter(q => TOP[q[0]]).map(q => [TOP[q[0]], 'fillet', each - 1, null, { of: TOP[q[0]] }]), at = tops.length ? 'board' : 'platter', of = tops.map(q => q[2][2].of); return [
        ...(chop.length ? [{ v: 'chop', what: chop, t: 'Corta en tiras', say: 'Lo de adentro, en tiras largas.' }] : []), ...(sheets.length ? [{ v: 'chop', what: sheets, t: 'Láminas delgaditas', say: 'Y lo de encima, en láminas bien delgadas.' }] : []),
        ...(has('camaron') ? [coat(3, 'Los camarones, por la masa.'), crackle(3, 'Al aceite. Escucha eso.')] : []),
        { v: 'spread', at: 'nori', color: '#fffdf8', tool: 'spatula', rice: 1, t: 'Extiende el arroz', say: 'El arroz sobre el alga, parejito.' },
        // Every filling in a row of its own, from side to side
        { v: 'place', at: 'nori', keep: true, n: Math.max(4, inside.length * 2), line: true, what: inside.flatMap(q => [q[2], q[2]]), t: names(inside), say: 'El relleno, fila por fila, de lado a lado.' },
        { v: 'fold', way: 'roll', look: crisp ? flat : look, t: 'Enróllalo', say: 'Arrastra hacia arriba. Despacito y apretado.' },
        ...(crisp ? [{ v: 'dip', n: 1, art: 'roll', look: flat, wet: { crisp: 1, done: 0, fill }, into: ['bowl', 330, { level: 0.75, mix: '#fbeec6' }, 'La masa'], on: 'board', drop: '#fff0c2', t: 'El rollo a la masa', say: 'El rollo completo, a la masa.' }, { v: 'fry', at: 'pot', n: 1, art: 'roll', w: 250, look: { crisp: 1, done: 0, fill }, oil: 1, t: 'Al aceite', say: 'Y al aceite, hasta que quede dorado.' }] : []),
        { v: 'chop', what: [['roll', 'maki', tops.length ? 5 : 6, look]], t: 'Córtalo', say: 'En rueditas. Mira cómo te quedó por dentro.' },
        tops.length ? { v: 'lay', at: 'board', n: 6, cols: 3, gx: 190, gy: 124, art: 'maki', w: 128, from: look, tos: of.map(top => Object.assign({}, look, { top })), looks: of.slice().reverse().map(k => ({ of: k })), piece: ['fillet', 104, { of: of[0] }, names(tops)], sound: 'pat', t: names(tops) + ' encima', say: 'Y a cada pedacito, su cobijita.' } : { v: 'place', at: 'platter', n: 7, what: [['maki', 128, look]], t: 'A la tabla', say: 'Ponlos como te gusten.' },
        ...(sauces.length ? [Object.assign({ v: 'squirt', at, sauces: sauces.map(q => [q[2], q[1]]), t: names(sauces), say: 'La salsa, siguiendo la línea.' }, tops.length ? { shape: 'items' } : { shape: 'zig', turns: 7 })] : []),
        ...(rain ? [{ v: 'sprinkle', at, keep: true, color: rain[2], color2: rain[0] === 'ajonjoli' ? '#4a3428' : KitchenArt.mix(rain[2], '#ffffff', 0.4), glyph: { cebollin: '\'', crocantico: ',' }[rain[0]] || '·', much: 0.8, t: rain[1], say: 'Y ' + rain[1].toLowerCase() + ', como lluvia.' }] : [])];
    }
  },

  tacos: {
    recipe: 'tacos', art: 'own-tacos', name: 'Tus tacos', many: 'Tus tacos', words: ['Haz los tuyos', 'Cocinarlos', 'Hacerlos otra vez'], hint: 'Mis tacos de…', first: { tortilla: ['maiz'], relleno: ['molida'], fresco: ['cebolla', 'aguacate'], queso: ['amarillo'], salsa: [], final: ['cilantro'] },
    parts: [
      { id: 'tortilla', name: 'La tortilla', most: 1, say: 'Tortilla ', of: [['maiz', 'De maíz', '#f7dca0'], ['harina', 'De harina', '#fff0d8'], ['azul', 'De maíz azul', '#8c90bc'], ['roja', 'De remolacha', '#e88a9a'], ['espinaca', 'De espinaca', '#b4d488'], ['crocante', 'Crocante', '#f2b04c']] },
      { id: 'relleno', name: 'El relleno', most: 2, of: [['molida', 'Carne molida', ['ground', 72, { done: 1 }]], ['asada', 'Carne asada', ['beef', 72, { done: 1 }]], ['pollo', 'Pollo', ['chicken', 72, { done: 1 }]], ['camaron', 'Camarón crocante', ['tempura', 84, { kind: 'shrimp', coat: 1, done: 0.8 }]], ['chorizo', 'Chorizo', ['coin', 48, { of: 'chorizo' }]], ['hongos', 'Champiñones', ['mushroom-bit', 54, { done: 1 }]], ['frijol', 'Frijoles', ['beans', 74]], ['maduro', 'Maduro', ['tajada', 74, { done: 1 }]]] },
      { id: 'fresco', name: 'Lo fresco', most: 3, free: true, of: [['cebolla', 'Cebolla picada', ['cube-onion', 42]], ['tomate', 'Tomate picado', ['cube', 44]], ['aguacate', 'Aguacate', ['avocado-slice', 58]], ['lechuga', 'Lechuga', ['lettuce', 70]], ['aros', 'Aros de cebolla', ['onion-ring', 54]], ['pina', 'Piña', ['pineapple-bit', 48]], ['mazorca', 'Maíz tierno', ['kernels', 48]], ['jalapeno', 'Jalapeño', ['pickle-bit', 40, { seeds: 1 }]], ['pimenton', 'Pimentón', ['pepper-bit', 54]]] },
      { id: 'queso', name: 'El queso', most: 1, free: true, of: [['amarillo', 'Queso amarillo', ['shred', 48]], ['costeno', 'Queso costeño', ['shred', 48, { color: '#fff4e0' }]], ['azul', 'Queso azul', ['shred', 48, { color: '#cfdde8' }]]] },
      { id: 'salsa', name: 'Las salsas', most: 2, free: true, of: [['verde', 'Salsa verde', '#6fae3c'], ['roja', 'Salsa roja', '#d0301c'], ['crema', 'Crema agria', '#fff8ec'], ['rosada', 'Salsa rosada', '#ff9a9c'], ['mango', 'Salsa de mango', '#ffb428'], ['bbq', 'BBQ', '#6a2414']] },
      { id: 'final', name: 'El toque final', most: 2, free: true, of: [['cilantro', 'Cilantro', '#5fa83c'], ['limon', 'Limón', '#b4dc4c']] }
    ],
    says: { maduro: 'Tacos con maduro. Alguien tenía que inventarlo y fuiste tú.', camaron: 'Camarón crocante. Ya sé cuáles me voy a comer yo.', pina: 'Con piña quedan peligrosos.', azul: 'Azules. Qué elegancia.', jalapeno: 'Pica. Yo voy trayendo el agua.', crocante: 'Crocantes. Se van a oír hasta la calle.', limon: 'Limón, siempre limón.' },
    steps: (c, F) => {
      const wrap = F('tortilla')[0], fill = F('relleno'), fresh = F('fresco'), cheese = F('queso'), sauces = F('salsa'), end = F('final'), tone = wrap[2], crisp = wrap[0] === 'crocante', has = id => fill.some(q => q[0] === id), what = [...fill, ...fresh, ...cheese].map(q => q[2]), green = end.some(q => q[0] === 'cilantro') ? 1 : 0;
      const CUT = { cebolla: ['onion', 'cube-onion', 4], tomate: ['tomato', 'cube', 4], aguacate: ['avocado', 'avocado-slice', 3], aros: ['onion', 'onion-ring', 3], jalapeno: ['jalapeno', 'pickle-bit', 5, null, { seeds: 1 }] }, chop = [...(has('maduro') ? [['plantain', 'tajada', 3, null, { done: 0 }]] : []), ...fresh.map(q => CUT[q[0]]).filter(Boolean)], full = { shut: 1, tone, in: what, green }, pan = (art, n, w, t, say, o) => Object.assign({ v: 'fry', at: 'pan', n, art, w, flip: true, oil: 1, t, say }, o);
      const COOK = { molida: () => [pan('ground', 3, 124, 'La carne molida', 'La carne al sartén, que suene.')], asada: () => [pan('beef', 3, 124, 'Asa la carne', 'La carne a la plancha, vuelta y vuelta.', { at: 'comal' })], pollo: () => [pan('chicken', 3, 124, 'El pollo', 'El pollo, doradito.')], camaron: () => [coat(3, 'Uno para cada taco. Por la masa.'), crackle(3, 'Al aceite, hasta que crujan.')], chorizo: () => [pan('chorizo', 2, 150, 'Dora el chorizo', 'El chorizo, enterito al sartén.'), { v: 'chop', what: [['chorizo', 'coin', 5, null, { of: 'chorizo' }]], t: 'Córtalo en rodajas', say: 'Y ahora en rodajas.' }], hongos: () => [pan('mushroom-bit', 5, 92, 'Los champiñones', 'Los champiñones, hasta que cojan color.')], frijol: () => [{ v: 'boil', at: 'pot', tool: 'spoon', start: { level: 0.75, mix: '#8a342c', bits: ['#93262c', '#5c1418', '#c8584c'] }, time: '1 hora', mix: '#6a201e', t: 'Los frijoles', say: 'Los frijoles, a fuego lento. Dales vuelta.' }], maduro: () => [pan('tajada', 3, 122, 'Fríe el maduro', 'Las tajadas, doradas por los dos lados.')] };
      return [
        ...(chop.length ? [{ v: 'chop', what: chop, t: 'Pica lo tuyo', say: 'Primero, a picar. Con calma.' }] : []), ...fill.flatMap(q => COOK[q[0]]()),
        crisp ? { v: 'fry', at: 'pot', n: 3, art: 'tortilla', w: 142, look: { tone }, oil: 1, t: 'Fríe las tortillas', say: 'Al aceite, para que queden crocantes.' } : { v: 'fry', at: 'comal', n: 3, art: 'tortilla', w: 142, look: { tone }, flip: true, t: 'Calienta las tortillas', say: 'Las tortillas, unos segundos por lado.' },
        { v: 'place', at: 'tortillas', shell: tone, n: what.length * 3, what: what.flatMap(q => [q, q, q]), t: 'Rellénalos', say: 'De todo en cada uno.' },
        ...(green ? [{ v: 'sprinkle', at: 'tortillas', keep: true, color: '#5fa83c', color2: '#9fd268', glyph: '*', tool: 'cilantro', much: 0.7, t: 'Cilantro', say: 'Una lluvia de cilantro.' }] : []),
        { v: 'dress', at: 'board', n: 3, art: 'taco', w: 218, from: Object.assign({}, full, { shut: 0 }), to: full, sound: 'pat', secs: 0.5, t: 'Dóblalos', say: 'Y se doblan. Con cariño.' },
        ...(end.some(q => q[0] === 'limon') ? [{ v: 'lay', at: 'board', keep: true, n: 3, art: 'taco', w: 218, from: full, to: Object.assign({}, full, { lime: 1 }), piece: ['lemon-half', 82, null, 'Limón'], up: -30, sound: 'pop', t: 'Limón', say: 'Medio limón para cada uno.' }] : []),
        ...(sauces.length ? [{ v: 'squirt', at: 'board', shape: 'items', sauces: sauces.map(q => [q[2], q[1]]), tall: 0.12, up: 0.16, t: names(sauces), say: 'La salsa por encima de los tres.' }] : [])];
    }
  }
  };
})();
