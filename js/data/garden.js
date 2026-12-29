/* ========================================
   DATA / GARDEN
   What she can sow, how long it takes, and what is said about it. How it looks: js/game/garden/plants.js.

     sec     'flores' or 'huerta'            min    minutes from the seed until it is ready
     at      open once she has harvested so many plants      many   the name of several
     about   on its page of the notebook     rare   the odd one that grows now and then: its name, and what he says

   Nothing withers. What is ready waits for her for as long as she likes, and it all goes on growing
   while the page is closed. Hearts: ECONOMY.garden
   ======================================== */

const GARDEN = {
  pots: [[0, 4], [3, 6], [10, 8]],      // [plants harvested, pots]
  water: 0.08,                          // watering once in each step: so much of the whole time less
  luck: 0.1, sure: 9,                   // how often the rare one comes, and after how many without it for certain

  plants: [
    { id: 'margarita', sec: 'flores', name: 'Margarita', many: 'margaritas', min: 5, at: 0, about: 'Para jugar a me quiere, no me quiere. Con estas siempre sale que sí.', rare: { name: 'Margarita arcoíris', about: 'Un pétalo de cada color. Yo no la pinté, lo juro.' } },
    { id: 'rabano', sec: 'huerta', name: 'Rábano', many: 'rábanos', min: 3, at: 0, about: 'El más rápido de la huerta. No tiene paciencia y por eso me cae bien.', rare: { name: 'Rábano enamorado', about: 'Es morado y tiene un corazón dibujado. Se le notó.' } },
    { id: 'nomeolvides', sec: 'flores', name: 'Nomeolvides', many: 'nomeolvides', min: 12, at: 0, about: 'Chiquitas y azules. El nombre ya lo dice todo.', rare: { name: 'Nomeolvides rosada', about: 'Se puso colorada cuando la miraste.' } },
    { id: 'hierbabuena', sec: 'huerta', name: 'Hierbabuena', many: 'ramitas de hierbabuena', min: 10, at: 0, about: 'Con agua caliente y panela, cura casi todo.', rare: { name: 'Hierbabuena blanca', about: 'Tiene las hojas claritas, como si le hubiera nevado.' } },
    { id: 'amapola', sec: 'flores', name: 'Amapola', many: 'amapolas', min: 30, at: 1, about: 'Parece de papel. Hay que tratarla con cariño.', rare: { name: 'Amapola de seda', about: 'Rosada y suavecita. Parece un vestido.' } },
    { id: 'lechuga', sec: 'huerta', name: 'Lechuga', many: 'lechugas', min: 20, at: 1, about: 'Fresca y crespa. Misi la mira raro.', rare: { name: 'Lechuga morada', about: 'La elegante de la ensalada.' } },
    { id: 'tulipan', sec: 'flores', name: 'Tulipán', many: 'tulipanes', min: 45, at: 2, about: 'Se paran derechitos cuando entras tú.', rare: { name: 'Tulipán de medianoche', about: 'Tan oscuro que casi es de noche. Dicen que trae buenos sueños.' } },
    { id: 'zanahoria', sec: 'huerta', name: 'Zanahoria', many: 'zanahorias', min: 60, at: 2, about: 'Lo bueno está escondido abajo. Hay que jalar con fe.', rare: { name: 'Zanahorias abrazadas', about: 'Crecieron juntas y no se quieren soltar. Las entiendo.' } },
    { id: 'clavel', sec: 'flores', name: 'Clavel', many: 'claveles', min: 90, at: 4, about: 'Todo hecho de vuelitos, como una falda de baile.', rare: { name: 'Clavel de crema', about: 'Parece un postre. No es un postre.' } },
    { id: 'fresas', sec: 'huerta', name: 'Fresa', many: 'fresas', min: 120, at: 4, about: 'De cada cuatro, una llega a la canasta. Yo no sé nada.', rare: { name: 'Fresa blanca', about: 'Es blanca y sabe a fresa. La confundieron en la fila.' } },
    { id: 'lavanda', sec: 'flores', name: 'Lavanda', many: 'ramitas de lavanda', min: 150, at: 6, about: 'Huele a dormir rico. Debajo de la almohada es mejor.', rare: { name: 'Lavanda rosada', about: 'La misma calma, pero de otro color.' } },
    { id: 'tomate', sec: 'huerta', name: 'Tomate', many: 'tomates', min: 240, at: 6, about: 'Crece agarrado de su palito, como yo de tu mano.', rare: { name: 'Tomate de noche', about: 'Morado casi negro. Se quedó despierto hasta tarde.' } },
    { id: 'girasol', sec: 'flores', name: 'Girasol', many: 'girasoles', min: 180, at: 8, about: 'Busca el sol todo el día. Hoy se volteó hacia ti.', rare: { name: 'Girasol de atardecer', about: 'Se quedó mirando el atardecer y se le pegó el color.' } },
    { id: 'aji', sec: 'huerta', name: 'Ají', many: 'ajíes', min: 200, at: 8, about: 'Pica. Yo digo que no, pero sí.', rare: { name: 'Ají violeta', about: 'Pica igual, pero con más estilo.' } },
    { id: 'lirio', sec: 'flores', name: 'Lirio', many: 'lirios', min: 360, at: 10, about: 'Una estrella que decidió vivir en una maceta.', rare: { name: 'Lirio de fuego', about: 'Naranja como una fogata, pero no quema.' } },
    { id: 'uchuva', sec: 'huerta', name: 'Uchuva', many: 'uchuvas', min: 300, at: 10, about: 'Viene envuelta en su propio papel de regalo.', rare: { name: 'Uchuva roja', about: 'Se maduró de más de tanto esperarte. Está más dulce.' } },
    { id: 'rosa', sec: 'flores', name: 'Rosa', many: 'rosas', min: 480, at: 13, about: 'La clásica. Le quité las espinas antes de dártela.', rare: { name: 'Rosa azul', about: 'Dicen que no existen. Mira.' } },
    { id: 'papa', sec: 'huerta', name: 'Papa', many: 'papas', min: 420, at: 13, about: 'Con esto hay ajiaco, y si hay ajiaco hay domingo.', rare: { name: 'Papa corazón', about: 'Salió de la tierra con esta forma. No la pienso pelar.' } },
    { id: 'hortensia', sec: 'flores', name: 'Hortensia', many: 'hortensias', min: 720, at: 16, about: 'Son mil flores haciéndose pasar por una.', rare: { name: 'Hortensia de fiesta', about: 'No se decidió por un color. Se los puso todos.' } },
    { id: 'maiz', sec: 'huerta', name: 'Maíz', many: 'mazorcas', min: 600, at: 16, about: 'Crece más alto que tú. Bueno, casi todo crece más alto que tú.', rare: { name: 'Maíz de colores', about: 'Cada grano escogió el suyo.' } },
    { id: 'peonia', sec: 'flores', name: 'Peonía', many: 'peonías', min: 1440, at: 20, about: 'Se demora un día entero en abrirse, y vale cada minuto.', rare: { name: 'Peonía durazno', about: 'Del color de un cachete después de un beso.' } },
    { id: 'calabaza', sec: 'huerta', name: 'Calabaza', many: 'calabazas', min: 1200, at: 20, about: 'Cuando la cargues, dobla las rodillas.', rare: { name: 'Calabaza fantasma', about: 'Blanquita. No asusta a nadie, pobre.' } },
    { id: 'orquidea', sec: 'flores', name: 'Orquídea', many: 'orquídeas', min: 2880, at: 25, about: 'La flor de Colombia. No se afana por nadie, y así la queremos.', rare: { name: 'Orquídea blanca', about: 'La más difícil de todo el jardín, y te salió a ti.' } },
    { id: 'sandia', sec: 'huerta', name: 'Sandía', many: 'sandías', min: 2160, at: 25, about: 'Una sola alcanza para los dos, los perros y la visita.', rare: { name: 'Sandía amarilla', about: 'Por dentro también es amarilla. Ya la probé.' } }
  ],

  words: {
    first: 'Esta es nuestra mesa de siembra. Escoge una semilla y ponla en una maceta.', open: ['Buenas, jardinera.', 'Mira cómo van creciendo.', 'Ya les conté que venías.', 'Traje la regadera. Tú pones las manos.'], ready: ['¡Hay algo listo!', 'Mira, ya está. Toca la que está lista.', 'Creció mientras no estabas. Te estaba esperando.'],
    packet: 'Ahora toca la maceta donde la quieres.', sown: ['Quedó bien arropadita.', 'Listo, ahora a esperar sin afán.', 'Crece rico, chiquita.', 'Una más para la familia.'], firstSown: 'Sembrada. Sigue creciendo aunque cierres la página, y nunca se marchita. Con agua va un poquito más rápido.',
    can: 'Pásala por las macetas que tengan sed.', watered: ['Ahí va su agüita.', 'Qué rico, dijo la planta.', 'Con eso crece más rápido.', 'Ni mucha ni poquita. Perfecto.'], wet: 'Esa ya tomó agua. Cuando crezca otro poquito le vuelve a dar sed.', ripe: 'Esa ya está lista. No necesita agua, te necesita a ti.', none: 'Ahí no hay nadie con sed todavía.', nothing: 'Primero escoge una semilla.',
    pull: 'Jala con ganas.', tug: ['¡Ya casi!', 'Otra vez, que está agarrada.', '¡Fuerza!'], more: 'Todavía quedan. Toca cada una.', got: ['¡Qué cosecha!', 'Mira qué belleza.', 'Eso lo hiciste tú, desde la semilla.', 'La más bonita de la mesa. La planta también.'], rare: '¡Mira eso! {n}. De esas casi no salen.', news: 'Se abrió una semilla nueva: {n}.', news2: 'Se abrieron semillas nuevas: {n}.', pots: 'Y te traje dos macetas más.',
    idle: ['Me gusta verte con tierra en las manos.', 'Bambi ya preguntó si se puede escarbar aquí.', 'Si les hablas crecen más bonito. Diles algo.', 'Misi se quedó dormida en la última maceta vacía.', '¿Escuchas? Yo tampoco. Crecen muy calladas.'], out: '¿La sacamos? Se pierde esta, pero las semillas nunca se acaban.', gone: 'Listo, la maceta quedó libre.', full: 'Todas las macetas están ocupadas.',
    gift: 'En el Inventario te dejé una mesita con macetas. Ponla donde quieras y sembramos.',
    gift2: 'En la terraza de la Casa del Sol te puse una mesita con macetas. ¿Sembramos?',
    basket: 'Todo esto es tuyo. ¿Hacemos un arreglo?', empty: 'La canasta está vacía. Se llena con lo que coseches.', make: 'Escoge hasta cinco. Yo sostengo el florero.', made: ['Quedó precioso.', 'Eso va en el mejor lugar de la casa.', 'Mira cómo quedó. Tienes ojo.'], undo: 'Todo volvió a la canasta.', most: 'Ya hay muchos arreglos en la casa. Deshaz uno y hacemos otro.',
    eat: { rabano: '¡Crujiente! Y pica un poquito.', hierbabuena: 'Ahora huelo rico. Más rico.', lechuga: 'Muy fresca. Me siento un conejo.', zanahoria: 'Ya veo mejor. Estás más linda todavía.', fresas: 'Otra. Bueno, la última. Otra.', tomate: 'Con sal, y no se necesita nada más en la vida.', aji: 'No pica. No pica. Agua, por favor.', uchuva: 'Ácida y dulce, como cuando tienes sueño.', papa: 'Cruda no era la idea, ¿cierto?', maiz: '¿Se me quedó algo en los dientes?', calabaza: 'Esta la vamos a tener que partir entre todos.', sandia: 'Las pepitas las escupo afuera, prometido.' },
    flower: ['¿Para mí? Nunca me habían dado flores.', 'Me la voy a poner detrás de la oreja.', 'Huele a ti.', 'Esta la guardo en un libro.'],
    vases: { barro: 'De barro', azul: 'Azul', blanco: 'Blanco', rosado: 'Rosado', canasta: 'Canasta' }, book: ['Aquí está todo lo que has sembrado.', 'Este cuaderno ya huele a tierra.'], blank: 'Todavía no la conoces. {w}', soon: 'Se abre cuando hayas cosechado {n} más.', soon1: 'Se abre con tu próxima cosecha.', sow: 'Ya tienes la semilla: siémbrala.'
  }
};
