/* ========================================
   DATA / KITCHEN WORDS
   What he says while she cooks. The recipes and their own texts: js/data/recipes.js.
   ======================================== */

const KITCHEN_WORDS = {
  first: 'Este es nuestro recetario. Escoge una receta y la hacemos.', open: ['¿Qué hacemos hoy?', 'Pasa las páginas. Yo ya tengo hambre.', '¿Algo salado o algo dulce?', 'La que escojas. Yo pongo la mesa.'], back: 'Aquí te cuidé todo. ¿Seguimos?', goOn: 'Seguir', other: 'Otra receta', quit: 'Listo, esa la dejamos para otro día.',
  full: 'Las hiciste todas. Este recetario ya es tuyo.', closed: 'Se abre cuando hayas hecho {n} receta(s) más.', needs: 'Para esta hace falta una cosa: {x}. La venden en la tienda.', grand: 'La última página. Se abre cuando hayas hecho todas las de la casa. Te faltan {n}.',
  good: ['¡Eso!', 'Quedó perfecto.', 'Mira qué manos.', 'Así, tal cual.', 'Qué chévere te quedó.', 'Huele rico ya.', 'Muy bien, chef.'], help: ['Dale, yo te ayudo con esta.', 'Listo, esta parte la hago contigo.', 'Entre los dos es más rápido.'],
  taste: ['A ver, a ver… déjame probar.', '¿Puedo probar ya?', 'La primera cucharada es mía.'], made: 'Lo hiciste tú, de principio a fin. Ganaste {n} corazones y {k}.', again: 'Cada vez te queda mejor. {n} corazones y {k} más.', promise: 'Esta página vale por una hamburguesa de verdad, con cebolla en vez de pan, cuando tú digas.',

  // His letters: the first time she opens the kitchen, and after the last recipe of all
  letters: {
    title: 'Para ti', left: 'Te dejé algo en la mesa.', again: 'Leer mi carta otra vez', back: 'Guardarla', see: 'Hay algo para ti',
    hello: { go: 'A cocinar', hint: 'Léela con calma. La cocina no se va a ninguna parte.', wait: 2.6, lines: ['Mi amor, ¡bienvenida! Descubriste otra de las sorpresas que tenía para ti.', 'Aquí puedes cocinar tus recetas favoritas. Y si quieres que añada alguna en específico, me lo puedes hacer saber en el buzón.', 'Y no solo eso: cuando las hayas cocinado todas, hay una sorpresa secreta para ti.', '¡Te amo! ¡Disfruta!'] },
    end: { go: 'Ver mis recetas', hint: 'Esta sí te la ganaste, chef.', wait: 2.6, lines: ['Mi vida, ¡wow! Te has convertido en una chef profesional. ¡Quién lo diría!', 'Ahora quiero ver cómo pones a prueba esas habilidades en la vida real.', 'Te he dado acceso a todas estas recetas que has venido cocinando, para que las hagas en casa: ingredientes, tiempos, porciones, ¡de todo!', 'Revísalas. Espero poder degustarlas, porque sé que te van a quedar deliciosas. ¡Te amo!'] }
  },
  sushi: 'Y el recetario tiene un capítulo nuevo: Sushi, con {n} recetas.',

  // The recipes for a real kitchen (js/game/kitchen/real.js, js/data/real-recipes.js)
  real: {
    open: 'Hacerla de verdad', title: 'De verdad', first: 'Mira: cada página tiene un botón nuevo, Hacerla de verdad.', wait: 'Buscando la receta…', none: 'No pude traer la receta. Revisa el internet y vuelve a tocar el botón.', again: 'Intentarlo otra vez',
    hi: ['Primero lee todo una vez. Después empezamos.', 'Lávate las manos y saca todo antes de prender la estufa.', 'Con calma. Yo te voy pasando las cosas.'],
    list: 'Lo que necesitas', before: 'Antes de empezar', tools: 'Ten a la mano', safe: 'Para que salga bien y sin sustos', alerg: 'Lleva', step: 'Paso {n} de {m}', figure: 'Dibujo de este paso', sign: 'Así sabes que está:', end: '¡Buen provecho!', tips: 'Consejos', keep: 'Cómo se guarda',
    note: 'Esta receta se armó con mucho cuidado, pero todavía nadie la ha cocinado tal cual. Vas a ser la primera: prueba, y si algo cambia en tu cocina, anótalo para la próxima.', copy: 'Copiar la receta', copied: 'Copiada. Pégala donde quieras.', copyNo: 'No se pudo copiar.', level: ['', 'Fácil', 'Con calma', 'Para un día con tiempo'], clock: 'Poner {n}', stop: 'Quitar el reloj', ring: '¡Ya! Se cumplió el tiempo del paso {n}.', times: { prep: 'de preparación', cook: 'de fuego', wait: 'de espera' }, sum: 'Los tiempos están sumados uno tras otro. Con dos cosas a la vez, es menos.', reset: 'Empezar de cero'
  },

  // Her own (js/game/kitchen/own.js, js/data/kitchen-own.js)
  own: { make: 'Haz la tuya', opened: 'En esta página hay algo nuevo: {x}.', hi: ['Escoge lo que quieras. Aquí no hay reglas.', 'Tú mandas, yo cocino contigo.', 'A ver qué se te ocurre.'], lucky: 'Sorpréndeme', cook: 'Cocinarla', upTo: 'hasta {n}', empty: 'Así, sencilla, también se vale.', none: 'Todavía no has hecho ninguno tuyo. Empieza uno y queda guardado aquí.', list: ['Mira todo lo que te has inventado.', 'Yo votaría por repetirlos todos.'], name: 'Ponle nombre', again: 'Hacerla otra vez', change: 'Cambiarle algo', ends: ['Esta receta no existe en ningún libro. Es tuya.', 'Patenta esto antes de que alguien lo copie.', 'Me ganaste. Yo nunca lo hubiera pensado.', 'Diez de diez. Y no lo digo porque te amo. Bueno, también.'] },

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
  plates: { talavera: 'Pintado a mano', cerezo: 'Cerezos', gatitos: 'Gatitos', girasol: 'Girasoles', amor: 'Corazones', hojas: 'Hojitas', estrellas: 'Noche', oro: 'De gala' }, usual: 'Los de siempre', usualAbout: 'Cada receta con el suyo', crockery: 'Vajilla', crockeryAbout: 'Platos, tablas y cuchillos',
  shelves: { plates: 'Platos', boards: 'Tablas', knives: 'Cuchillos' }, boards: { nogal: 'Nogal', marmol: 'Mármol', pizarra: 'Pizarra', gatito: 'Gatito', cerezo: 'Cerezos', girasol: 'Girasoles', corazon: 'Corazón', oro: 'De gala' }, usualBoard: 'La de siempre', usualBoardAbout: 'La que siempre ha estado aquí',
  knives: { cerezo: 'Cerezo', noche: 'Noche', girasol: 'Girasol', menta: 'Menta', oro: 'De gala' }, usualKnife: 'El de siempre', usualKnifeAbout: 'Corta perfecto',
  platesHi: ['Escoge en qué servimos.', 'Toca uno y lo ves en la mesa.', 'La comida entra por los ojos.'], platesTook: ['Qué belleza. Ese lo lavo yo, con cuidado.', 'Con ese plato todo sabe mejor.', 'Qué buen gusto tienes.'], platesAll: 'Llega cuando hayas hecho todas las recetas'
};
