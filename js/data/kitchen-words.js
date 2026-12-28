/* ========================================
   DATA / KITCHEN WORDS
   What he says while she cooks. The recipes and their own texts: js/data/recipes.js.
   ======================================== */

const KITCHEN_WORDS = {
  first: 'Este es nuestro recetario. Escoge una receta y la hacemos.', open: ['¿Qué hacemos hoy?', 'Pasa las páginas. Yo ya tengo hambre.', '¿Algo salado o algo dulce?', 'La que escojas. Yo pongo la mesa.'], back: 'Aquí te cuidé todo. Seguimos.',
  full: 'Las hiciste todas. Este recetario ya es tuyo.', closed: 'Se abre cuando hayas hecho {n} receta(s) más.', needs: 'Para esta hace falta una cosa: {x}. La venden en la tienda.', grand: 'La última página. Se abre cuando hayas hecho todas las de la casa. Te faltan {n}.',
  good: ['¡Eso!', 'Quedó perfecto.', 'Mira qué manos.', 'Así, tal cual.', 'Qué chévere te quedó.', 'Huele rico ya.', 'Muy bien, chef.'], help: ['Dale, yo te ayudo con esta.', 'Listo, esta parte la hago contigo.', 'Entre los dos es más rápido.'],
  taste: ['A ver, a ver… déjame probar.', '¿Puedo probar ya?', 'La primera cucharada es mía.'], made: 'Lo hiciste tú, de principio a fin. Ganaste {n} corazones y {k}.', again: 'Cada vez te queda mejor. {n} corazones y {k} más.', promise: 'Esta página vale por una hamburguesa de verdad, con pan de cebolla, cuando tú digas.',

  // The chapters, and what the card says under each one
  chapters: { casa: 'Casa', sushi: 'Sushi', antojos: 'Antojos', dulces: 'Dulces' },
  about: { casa: 'Las de la casa. Se van abriendo a medida que cocinas.', other: 'Estas las abres tú con cucharitas, en el orden que quieras.' },
  open1: 'Abrirla por', lack: 'Cuesta {p} y te faltan {n}. Se juntan cocinando.', also: 'Para hacerla también necesitas: {x}. La venden en la tienda.',
  opened: ['¡Buena esa! Yo también la quería.', 'Abierta. ¿Empezamos ya?', 'Esa la iba a escoger yo.', 'Listo, esa ya es nuestra.'],

  // When they cook it in the room (js/themes/cooking.js)
  room: {
    ask: 'O que la hagan ellos', who: { he: 'Él', she: 'Ella', two: 'Los dos' }, done: ['¡Listo!', '¡A la mesa!', '¡Quedó buenísimo!', 'Mira esto.', '¡A comer!'], taste: ['¡Qué rico!', 'Ay, qué delicia.', 'Me repito.', 'Esto quedó increíble.', '¿Hay más?', 'El mejor plato de la casa.'], smells: ['Huele delicioso.', '¡Qué rico huele!', 'Yo pongo los platos.', '¿Ya se puede probar?']
  },

  // The crockery
  plates: { talavera: 'Pintado a mano', cerezo: 'Cerezos', gatitos: 'Gatitos', girasol: 'Girasoles', amor: 'Corazones', hojas: 'Hojitas', estrellas: 'Noche', oro: 'De gala' }, usual: 'Los de siempre', usualAbout: 'Cada receta con el suyo', crockery: 'Vajilla', crockeryAbout: 'Otros platos para servir',
  platesHi: ['Escoge en qué servimos.', 'Toca uno y lo ves en la mesa.', 'La comida entra por los ojos.'], platesTook: ['Qué belleza. Ese lo lavo yo, con cuidado.', 'Con ese plato todo sabe mejor.', 'Qué buen gusto tienes.'], platesAll: 'Llega cuando hayas hecho todas las recetas'
};
