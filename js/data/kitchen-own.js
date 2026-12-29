/* ========================================
   DATA / HER OWN FOOD
   "Haz la tuya": what she can choose for a pizza, for cupcakes and for a burger of her own, once she
   has made the one of the book. Every mixture is drawn (js/game/kitchen/food-own.js) and can be cooked.

     recipe    the recipe that opens it              art       its picture; it is given what she chose
     parts     [{ id, name, most: how many at a time, free: may be none, say: what goes before its name, of: [...] }]
               one of them: [id, name, look]         look      a colour, or [picture, width, {look}]
     first     what lies there when she begins       steps     how it is cooked: (c, F) => steps of recipes.js,
               c what she chose, F(part) the looks of it
     says      what he says to some of them

   Never change an id: what she has made is kept with them.
   ======================================== */

const OWN_FOOD = {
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
    recipe: 'cupcakes', art: 'own-cupcakes', name: 'Tus cupcakes', many: 'Tus cupcakes', hint: 'Mis cupcakes de…', first: { masa: ['vainilla'], crema: ['fresa'], encima: ['fresa'], lluvia: ['chispitas'] },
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
  }
};
