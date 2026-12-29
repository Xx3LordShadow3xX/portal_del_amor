/* ========================================
   ICE
   Fishing in winter: who lives under the ice of the lake of Cabaña Nevada, where one can open a hole, what
   stands around it, and what he says there. It goes on where js/data/fish.js ends, in the same shapes.

     hielo     hours: what the sky does: luna (a clear moon), aurora, nieve (it snows). The rest as in peces
     hielos    what the lake had kept
     lake      the four places. short: for the card, about: what one hears about them. How they look: VIEWS in js/themes/love-snow.js
     camp      stands on the ice around the hole, for perlitas. x, y in parts of the window, w: how wide
     coldAsks  what somebody would like there      cold  what he says there; whatever is missing he says as at the pond
   ice: a rod for the ice, short, with its own place in her box. Never rename an id: her notebook is kept by it.
   ======================================== */

Object.assign(FISH, {
  hielo: [
    { id: 'eperlano', name: 'Eperlano', many: 'eperlanos', hours: 'luna aurora nieve', rare: 1, g: [8, 60], cm: [8, 18], pull: 0.05, eats: 'miga masa', place: 'cabana', deep: 0, play: 'toques', fight: '', about: 'Huele a pepino recién cortado. Es en serio, y nadie sabe por qué.' },
    { id: 'espinoso', name: 'Espinoso', many: 'espinosos', hours: 'luna nieve', rare: 1, g: [2, 14], cm: [4, 9], pull: 0.08, eats: 'gomita miga', place: 'pinos', deep: 2, play: 'toques', fight: 'cabecea', about: 'Tres espinas y mucho corazón: es el papá el que hace el nido y cuida a los bebés.' },
    { id: 'coregono', name: 'Corégono', many: 'corégonos', hours: 'luna aurora', rare: 1, g: [300, 3200], cm: [25, 60], pull: 0.35, eats: 'masa cuchara', place: 'medio', deep: 1, play: 'quieto', fight: 'corre', about: 'Plateado de los pies a la cabeza. Bueno, de los pies no.' },
    { id: 'salvelino', name: 'Salvelino ártico', many: 'salvelinos', hours: 'aurora luna', rare: 1, g: [400, 5200], cm: [28, 75], pull: 0.5, eats: 'cuchara pluma', place: 'cascada', deep: 1, play: 'lento', fight: 'corre cabecea', about: 'En invierno se pone la barriga roja, como quien saca el saco bueno.' },
    { id: 'lucioperca', name: 'Lucioperca', many: 'luciopercas', hours: 'luna nieve', rare: 1, g: [500, 7000], cm: [30, 85], pull: 0.55, eats: 'pececito gomita', place: 'medio', deep: 2, play: 'lento', fight: 'hunde', about: 'Le brillan los ojos en lo oscuro, igual que a Misi a las tres de la mañana.' },
    { id: 'timalo', name: 'Tímalo', many: 'tímalos', hours: 'aurora luna', rare: 1, g: [150, 1600], cm: [20, 48], pull: 0.35, eats: 'pluma masa', place: 'cascada', deep: 0, play: 'toques', fight: 'corre roza', about: 'Esa aleta tan grande no la necesita. La tiene porque le queda divina.' },
    { id: 'lota', name: 'Lota', many: 'lotas', hours: 'nieve luna', rare: 2, g: [400, 6000], cm: [30, 90], pull: 0.55, eats: 'gomita masa', place: 'pinos', deep: 2, play: 'quieto', fight: 'enreda hunde', about: 'Mientras más frío hace, más contenta se pone. Un solo bigote, muy bien llevado.' },
    { id: 'lucio', name: 'Lucio', many: 'lucios', hours: 'luna aurora', rare: 2, g: [1500, 14000], cm: [50, 120], pull: 0.85, eats: 'pececito cuchara', place: 'pinos', deep: 1, play: 'lento', fight: 'corre roza cabecea', about: 'Con esa boca parece un cocodrilo que se equivocó de lago.' },
    { id: 'bufanda', name: 'Pez bufanda', many: 'peces bufanda', hours: 'nieve', rare: 2, g: [80, 600], cm: [14, 34], pull: 0.25, eats: 'mora miga', place: 'cabana', deep: 1, play: 'quieto', fight: 'enreda', about: 'Alguien le tejió una bufanda. No dice quién, pero mira mucho hacia la cabaña.' },
    { id: 'copito', name: 'Pez copito', many: 'peces copito', hours: 'nieve', rare: 3, g: [20, 160], cm: [7, 18], pull: 0.15, eats: 'estrella miga', place: 'medio', deep: 0, play: 'quieto', fight: 'cabecea', about: 'No hay dos iguales. Haru los revisó uno por uno.' },
    { id: 'pezhielo', name: 'Pez de hielo', many: 'peces de hielo', hours: 'luna aurora', rare: 3, g: [200, 1400], cm: [20, 50], pull: 0.35, eats: 'estrella cuchara', place: 'cascada', deep: 2, play: 'quieto', fight: 'hunde enreda', about: 'Es transparente. Con él los secretos no duran nada.' },
    { id: 'pezaurora', name: 'Pez aurora', many: 'peces aurora', hours: 'aurora', rare: 3, g: [300, 2400], cm: [24, 58], pull: 0.5, eats: 'luciernaga estrella', place: 'medio', deep: 1, play: 'toques', fight: 'corre enreda', about: 'Se tragó un pedacito de cielo verde, y ahora alumbra cuando está feliz.' },
    { id: 'narvalito', name: 'Narvalito', many: 'narvalitos', hours: 'aurora nieve', rare: 3, g: [9000, 32000], cm: [90, 160], pull: 0.8, eats: 'corazoncito pececito', place: 'cabana', deep: 1, play: 'lento', fight: 'corre hunde roza', about: 'El unicornio del agua. Haru dice que aquí es imposible, y él la saluda todos los días.' },
    { id: 'senora', name: 'La señora del lago', many: 'señoras del lago', hours: 'luna aurora', rare: 4, g: [20000, 60000], cm: [130, 210], pull: 1, after: 9, eats: 'corazoncito mora', place: 'medio', deep: 2, play: 'quieto', fight: 'hunde corre roza enreda cabecea', about: 'Más vieja que la cabaña y mucho más elegante. Sube a saludar solo a quien le cae bien.' }
  ],
  hielos: [
    { id: 'guante', name: 'Un guante', about: 'El derecho. El izquierdo lo tengo yo, así que esa mano te la caliento yo.' },
    { id: 'patin', name: 'Un patín', about: 'Alguien salió del lago saltando en un solo pie.' },
    { id: 'campanita', name: 'Campanita de trineo', about: 'Suena sola cuando hace frío. En diciembre, más.' },
    { id: 'copo', name: 'Copo de cristal', about: 'El único copo que no se derrite. El lago te lo tenía guardado.' }
  ],
  lake: [
    { id: 'cabana', name: 'Frente a la cabaña', short: 'La cabaña', about: 'Cerquita del chocolate. A los pequeños les gusta la luz de la ventana.' },
    { id: 'cascada', name: 'Al pie de la cascada', short: 'La cascada', about: 'El agua nunca se queda quieta. Ahí viven los elegantes.' },
    { id: 'pinos', name: 'Junto a los pinos', short: 'Los pinos', about: 'Hay un tronco hundido, y alguien que vive adentro.' },
    { id: 'medio', name: 'En la mitad del lago', short: 'Mitad del lago', about: 'Lo más hondo y lo más callado. Dicen que ahí duerme alguien muy importante.' }
  ],
  camp: [
    { id: 'termo', name: 'Termo de chocolate', pearls: 5, x: 0.478, y: 0.975, w: 30, about: 'Todavía humea. La primera taza es tuya.' }, { id: 'muneco', name: 'Muñeco de nieve', pearls: 8, x: 0.375, y: 0.67, w: 44, about: 'Dice Saga que se parece a mí. Es por la nariz.' },
    { id: 'faroles', name: 'Faroles de hielo', pearls: 10, x: 0.52, y: 0.6, w: 48, about: 'Un balde de agua, una noche de frío y una velita adentro.' }, { id: 'trineo', name: 'Trineo', pearls: 14, x: 0.9, y: 0.72, w: 56, about: 'Con cojín, porque el regreso también es parte del plan.' },
    { id: 'arbolito', name: 'Arbolito con luces', pearls: 16, x: 0.705, y: 0.6, w: 34, about: 'Lo decoré mientras tú mirabas el hueco.' }, { id: 'carpa', name: 'Carpa roja', pearls: 24, x: 0.83, y: 0.58, w: 70, about: 'Para dos. También cabe Misi, si nadie se mueve.' }
  ],
  coldAsks: [
    { who: 'Haru', n: 2, card: 1, text: 'Haru abrió un censo nuevo, el de invierno. Necesita dos fichas con peso y medida.', thanks: 'Las archivó por temperatura. Ya no pregunto.' },
    { who: 'Misi', n: 2, kind: 'eperlano', text: 'A Misi le contaron que hay un pez que huele a pepino. Quiere comprobarlo con dos.', thanks: 'Olió, estornudó y se fue. Está comprobado.' },
    { who: 'Yo', n: 1, big: 3000, text: 'Si sacas uno de más de tres kilos, esta noche el chocolate lo hago yo.', thanks: 'Me ganaste. Con masmelos y todo.' },
    { who: 'Bambi', n: 1, kind: 'salvelino', text: 'Bambi quiere ver al que se pone la barriga roja. Ella también tiene ropa de invierno.', thanks: 'Se miraron las barrigas un buen rato. Empate.' },
    { who: 'Saga', n: 2, play: 'quieto', text: 'Saga dice que con frío nadie quiere correr. Dos de los que pican quietecitos, por favor.', thanks: 'Los saludó sin levantarse. Es su forma de decir gracias.' },
    { who: 'Luna', n: 1, kind: 'lota', text: 'Luna quiere conocer a la que se pone feliz con el frío. No le cree.', thanks: 'Sigue sin creerle, pero ahora duerme junto a la ventana.' },
    { who: 'Yo', n: 2, place: 'cascada', text: 'Abre un hueco al pie de la cascada y muéstrame dos de los que viven ahí. El ruido del agua me gusta contigo.', thanks: 'Casi no los oí. Te estaba mirando la nariz roja.' },
    { who: 'Haru', n: 2, hour: 'aurora', text: 'Haru quiere saber quién sale cuando el cielo se pone verde. Dos, para sacar un promedio.', thanks: 'El promedio salió verde. Está feliz.' },
    { who: 'Misi', n: 1, kind: 'lucioperca', text: 'Misi oyó que abajo hay otra con ojos que brillan. Quiere verla, sin compromiso.', thanks: 'Se miraron sin parpadear. Ganó Misi por dos segundos.' },
    { who: 'Yo', n: 1, kind: 'timalo', text: 'Hay uno que usa la aleta como vestido de gala. Muéstramelo, que hoy hay que vestirse bien.', thanks: 'Muy elegante. Pero tú con ese gorro ganas fácil.' },
    { who: 'Bambi', n: 2, hour: 'nieve', text: 'Bambi no puede dormir cuando nieva. Muéstrale dos de los que salen a esa hora.', thanks: 'Se durmió contándolos. Llegó a dos.' },
    { who: 'Saga', n: 1, kind: 'lucio', text: 'Dicen que hay un cocodrilo en el lago. Saga prefiere que lo mires tú primero.', thanks: 'No era un cocodrilo. Igual ella se quedó detrás de mí.' }
  ],
  cold: {
    first: 'Aquí el lago se congela de verdad. Abrimos un hueco, los conocemos y vuelven a su casa.', open: ['Ven, que te guardé el puesto más calientico.', 'Está bien firme el hielo. Ya lo revisé.', 'Qué linda noche para no hacer nada contigo.'], spot: '¿Dónde abrimos el hueco?', drill: ['Yo sostengo la linterna y tú abres.', 'Manos a la obra, exploradora.'], drilled: ['¡Quedó redondito! Ahora baja la línea.', 'Mira esa agua. Baja la línea y vemos quién está.'], mineHole: 'Listo, lo abrí yo. Tú guarda las fuerzas para los peces.',
    skin: 'Se volvió a congelar un poquito. Lo abrimos en un momento.', skinned: ['Abierto otra vez.', 'Quedó como nuevo.'], take: 'Toca el hueco para bajar la línea. Toca otra vez cuando quieras que pare.', wait: ['Ahora esperamos. Yo pongo el abrazo.', 'Shh, que debajo del hielo se oye todo.', 'Si se te enfrían las manos, aquí están las mías.'], stop: ['Ahí está bien.', 'Buen punto.'], near: ['Mira, ahí viene uno.', 'Alguien vio la carnada.', 'No te muevas, viene uno.'],
    nibble: 'Está probando. Espera a que se la lleve de verdad.', early: 'Todavía no. Cuando jale de verdad, ahí sí.', bite: '¡Ahora, jala!', look: 'Se acercó a mirar. A unos les gusta quieta, a otros con toquecitos y a otros subiendo despacio.', likes: { quieto: 'A este le gusta que no se mueva. Quietecita.', toques: 'A este le gustan los toquecitos. Toca cortico, varias veces.', lento: 'A este le gusta que suba despacio. Deja apretado un ratico.' },
    roza: ['¡La línea está rozando el hielo! Suelta un poquito.', 'Se metió debajo del hielo. Suelta, que la línea sufre.'], net: 'Ya lo tienes debajo. Toca cuando pase justo por el hueco.', miss: ['¡Toc! Se dio con el hielo. Otra vuelta.', 'Casi. Espera a que vuelva a pasar por el hueco.'],
    slip: ['Se soltó. Debe estar contándoles a todos.', 'Casi. Ese vuelve, aquí no hay para dónde ir.', 'Se nos fue, pero ya te conoce.'], fresh: ['¡Uno nuevo para el cuaderno!', '¡A ese no lo conocíamos!', 'Míralo bien, que tiene frío y quiere volver.'], legend: 'Es ella. La señora del lago. Quítate el gorro, que hay que saludar bien.', find: ['Eso no es un pez.', 'Mira lo que tenía guardado el lago.'], free: ['Chao, a lo calientico.', 'Se fue feliz. Allá abajo está menos frío que aquí.', 'Listo, a su casa.', 'Se despidió con la cola.'],
    hour: { luna: 'Se despejó el cielo. Con esta luna salen otros.', aurora: 'Mira arriba, llegó la aurora. Ahora salen los que casi nadie ve.', nieve: 'Empezó a nevar. A algunos les encanta.' }, idle: ['Bambi intentó caminar en el hielo. Prefiere que no hablemos de eso.', 'Oye el hielo cómo suena. Está cantando.', 'Tienes la nariz roja. Te queda muy bien.', 'Misi nos mira desde la ventana de la cabaña. No piensa salir.', 'Me gusta este plan. Frío afuera y tú aquí.'],
    deep: ['Aquí arribita, junto al hielo.', 'A media agua, donde pasa todo el mundo.', 'Hasta el fondo, con los misteriosos.'], toy: ['Ya parece un campamento de verdad.', 'Mira qué bonito quedó en el hielo.'], shop: 'Todo esto se paga con perlitas, las mismas del estanque.', box: 'Esta es tu caja. Sirve igual con hielo.', rods: 'Las del hielo son corticas, para sentarse cerca.', gift: 'El lago se congeló. ¿Pescamos en el hielo?'
  }
});
FISH.rods.push(
  { id: 'pino', name: 'Cañita de pino', ice: 1, pearls: 0, ease: 1, luck: 1, about: 'Cortica, para pescar cerca. Huele a bosque.' }, { id: 'canela', name: 'Cañita de canela', ice: 1, pearls: 9, ease: 0.8, luck: 1.5, about: 'Jala más suave, y combina con el chocolate.' },
  { id: 'cristal', name: 'Cañita de cristal', ice: 1, pearls: 18, ease: 0.66, luck: 2, about: 'Parece de hielo y no se derrite. Llama a los que casi no salen.' }, { id: 'aurora', name: 'Cañita de aurora', ice: 1, pearls: 30, ease: 0.56, luck: 3, about: 'Brilla verde en la mano. Los más raros la reconocen.' }
);
Object.assign(FISH.hours, { luna: 'Con luna clara', aurora: 'Con la aurora', nieve: 'Cuando nieva' });
Object.assign(FISH.steps, {
  barre: { t: 'Barrer la nieve', say: 'Barre la nieve, a ver cómo está el hielo por debajo.' }, taladra: { t: 'Abrir el hueco', say: 'Dale vueltas al taladro. Va bajando solito.' }, cuela: { t: 'Sacar los pedacitos', say: 'Con el colador, saca los pedacitos de hielo.' }, capita: { t: 'Romper la capita', say: 'Toquecitos con el pico donde están los puntos. Es delgadita.' }, limpialago: { t: 'Limpiarlo', say: 'Tiene muchos inviernos encima. Pásale el paño.' }
});
