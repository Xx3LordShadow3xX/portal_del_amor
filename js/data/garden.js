/* ========================================
   DATA / GARDEN
   What she can sow, how long it takes, and what is said about it. How it looks: js/game/garden/plants.js.

     sec     'flores' or 'huerta'            min    minutes from the seed until it is ready
     at      open once she has harvested so many plants      many   the name of several
     size    [small, large]: grams in the huerta, centimetres for flowers
     about   on its page of the notebook     rare   the odd one that grows now and then: its name, and what he says

   Nothing withers. What is ready waits for her for as long as she likes, and it all goes on growing
   while the page is closed. Hearts: ECONOMY.garden
   ======================================== */

const GARDEN = {
  pots: [[0, 4], [3, 6], [10, 8]],      // [plants harvested, pots]
  water: 0.08,                          // watering once in each step: so much of the whole time less
  luck: 0.1, sure: 9,                   // how often the rare one comes, and after how many without it for certain
  love: 0.05,                           // each visit to look after it: so much of the whole time less

  // What each one likes, one thing for every step while it grows (js/game/garden/work.js). Not done yet, it goes on waiting
  care: {
    margarita: 'talk weeds guest prune', rabano: 'weeds hill loosen guest', nomeolvides: 'mist weeds sun prune', hierbabuena: 'mist guest wipe prune', amapola: 'talk loosen weeds guest', lechuga: 'mist guest loosen mist',
    tulipan: 'talk weeds sun wipe', zanahoria: 'weeds loosen hill guest', clavel: 'mist weeds prune stake', fresas: 'weeds straw guest pollen', lavanda: 'talk loosen sun prune', tomate: 'weeds stake pollen prune',
    girasol: 'weeds stake sun guest', aji: 'mist loosen pollen prune', lirio: 'talk stake wipe guest', uchuva: 'weeds stake pollen sun', rosa: 'loosen guest prune talk', papa: 'weeds hill guest loosen',
    hortensia: 'mist feed wipe prune', maiz: 'weeds hill stake talk', peonia: 'talk feed stake guest', calabaza: 'weeds straw guest pollen', orquidea: 'mist wipe stake mist', sandia: 'weeds straw pollen sun'
  },

  // What may go into the earth. leaves: hojitas, once, and then it never runs out
  foods: {
    composta: { name: 'Composta', leaves: 0, about: 'Cascaritas, hojas y paciencia. La de siempre.' },
    cascaras: { name: 'Cáscaras de huevo', leaves: 8, fast: 0.12, about: 'Con esto crecen un poco más rápido.' },
    banano: { name: 'Cáscara de banano', leaves: 12, big: 0.2, about: 'Con esto salen más grandes.' },
    estrellas: { name: 'Polvito de estrellas', leaves: 20, luck: 2.5, about: 'Nadie sabe de qué es. Las raras salen más.' },
    cafe: { name: 'Cuncho de café', leaves: 16, fast: 0.2, about: 'El de la mañana. Se despiertan más temprano.' },
    melaza: { name: 'Melaza', leaves: 18, more: 2, about: 'Quedan tan contentas que dejan más hojitas.' }
  },
  // Other pots. How they look: js/game/garden/tools.js
  looks: [
    { id: 'clay', name: 'De barro', leaves: 0 }, { id: 'blue', name: 'Azul', leaves: 0 }, { id: 'rose', name: 'Rosada', leaves: 0 }, { id: 'cream', name: 'Crema', leaves: 0 }, { id: 'menta', name: 'Menta', leaves: 6 }, { id: 'sol', name: 'Sol', leaves: 8 }, { id: 'cerezo', name: 'Cerezo', leaves: 10 }, { id: 'azulejo', name: 'Azulejo', leaves: 12 }, { id: 'luna', name: 'Luna', leaves: 14 }, { id: 'misi', name: 'Misi', leaves: 16 },
    { id: 'corazones', name: 'Corazones', leaves: 7 }, { id: 'fresita', name: 'Fresa', leaves: 9 }, { id: 'nubes', name: 'Nubes', leaves: 10 }, { id: 'arcoiris', name: 'Arcoíris', leaves: 11 }, { id: 'mar', name: 'Mar', leaves: 12 }, { id: 'haru', name: 'Haru', leaves: 16 }, { id: 'galaxia', name: 'Galaxia', leaves: 18 }, { id: 'oro', name: 'Remendada', leaves: 22 }
  ],

  // Watering cans, and what may stand, walk or fly on her table. How they look and move: js/game/garden/tools.js, garden.js
  cans: [
    { id: 'can-azul', name: 'De siempre', leaves: 0, about: 'Azul, con su corazón.' }, { id: 'can-rosa', name: 'Rosada', leaves: 5, about: 'El agua sale igual, pero más coqueta.' }, { id: 'can-lunares', name: 'De lunares', leaves: 7, about: 'Roja con puntos. Las mariquitas la saludan.' },
    { id: 'can-flores', name: 'De peltre', leaves: 10, about: 'Como las de la abuela, con margaritas.' }, { id: 'can-cobre', name: 'De cobre', leaves: 13, about: 'Brilla tanto que las matas se peinan en ella.' }, { id: 'can-elefante', name: 'Elefantico', leaves: 18, about: 'Riega con la trompa. Se toma el trabajo muy en serio.' }
  ],
  things: [
    { id: 'caracol', name: 'Caracol', leaves: 5, about: 'Salió hace dos días. Ya casi llega.' }, { id: 'mariquitas', name: 'Mariquitas', leaves: 6, about: 'Tres. Pasean por la mesa como si fuera de ellas.' }, { id: 'molino', name: 'Molinillo', leaves: 8, about: 'Da vueltas hasta cuando no hay viento.' },
    { id: 'tacita', name: 'Tacita de café', leaves: 9, about: 'Para la jardinera. Siempre está caliente.' }, { id: 'gnomo', name: 'Gnomo', leaves: 11, about: 'Cuida las matas cuando no estamos. No cobra.' }, { id: 'letrero', name: 'Letrero', leaves: 12, about: 'Para que se sepa de quién es todo esto.' },
    { id: 'luces', name: 'Luces de hadas', leaves: 14, about: 'Una tira de lucecitas al borde de la mesa.' }, { id: 'mariposas', name: 'Mariposas', leaves: 16, about: 'Vienen por las flores y se quedan por ti.' }, { id: 'pajarera', name: 'Casita de pájaros', leaves: 20, about: 'Vive uno solo. Se asoma cuando le parece.' },
    { id: 'colibri', name: 'Colibrí', leaves: 26, about: 'Pasa a saludar las flores, una por una.' }
  ],

  // Somebody would like something. One after the other, those she can already grow
  asks: [
    { who: 'Misi', want: { hierbabuena: 2 }, text: 'Misi quiere dos ramitas de hierbabuena. Dice que son para el té. No toma té.', thanks: 'Se acostó encima de la hierbabuena. Era eso.' },
    { who: 'Yo', want: { margarita: 3 }, text: 'Necesito tres margaritas para una investigación muy seria. Me quiere, no me quiere.', thanks: 'Me quiere. Las tres veces. Ciencia.' },
    { who: 'Bambi', want: { rabano: 3 }, text: 'Bambi vio que los rábanos se sacan de la tierra. Quiere tres para practicar.', thanks: 'Los volvió a enterrar en el jardín. Muy orgullosa.' },
    { who: 'Saga', want: { nomeolvides: 2 }, text: 'Saga pide dos nomeolvides, pero le da pena decirlo. Me lo contó pasito.', thanks: 'Se escondió con ellas. Movía la cola, eso sí.' },
    { who: 'Haru', want: { zanahoria: 2 }, text: 'Haru leyó que las zanahorias son buenas para los ojos. Quiere dos y una explicación.', thanks: 'Se las comió y ahora mira más lejos. Eso dice ella.' },
    { who: 'Luna', want: { amapola: 2 }, text: 'Luna quiere dos amapolas para dormir encima. Con esa cara no se le niega nada.', thanks: 'Ya está dormida. Con las amapolas de almohada.' },
    { who: 'Yo', want: { lechuga: 1, rabano: 2 }, text: 'Voy a hacer ensalada. Me faltan una lechuga y dos rábanos. Y tú, para probarla.', thanks: 'La mejor ensalada de la casa. También la única.' },
    { who: 'Misi', want: { tulipan: 2 }, text: 'Misi necesita dos tulipanes. Le gusta tumbar floreros con clase.', thanks: 'Duraron parados once segundos. Fue hermoso.' },
    { who: 'Bambi', want: { fresas: 4 }, text: 'Bambi pide cuatro fresas. Una para cada pata, según ella.', thanks: 'No quedó ni una. Las patas tampoco sabían.' },
    { who: 'Haru', want: { lavanda: 3 }, text: 'Haru quiere tres ramitas de lavanda para su cama. Duerme con método.', thanks: 'Durmió ocho horas exactas. Está muy satisfecha.' },
    { who: 'Yo', want: { clavel: 3 }, text: 'Tres claveles, por favor. Uno para mi camisa y dos para bailar contigo.', thanks: 'Listo el clavel. Ahora falta la canción.' },
    { who: 'Saga', want: { girasol: 1 }, text: 'A Saga le gusta un girasol en la ventana. Dice que la acompaña.', thanks: 'Se sentó al lado a mirar para el mismo lado.' },
    { who: 'Yo', want: { tomate: 2, aji: 1 }, text: 'Para el hogao necesito dos tomates, y un ají para los valientes.', thanks: 'Quedó picante. No estoy llorando, es la cebolla. No lleva cebolla.' },
    { who: 'Luna', want: { uchuva: 3 }, text: 'Luna quiere tres uchuvas, pero que alguien les quite el vestido.', thanks: 'Las hizo rodar por toda la sala. Aparecerán en unos meses.' },
    { who: 'Yo', want: { papa: 3, maiz: 1 }, text: 'Es día de ajiaco. Tres papas y una mazorca, y yo pongo la olla.', thanks: 'Ya huele a domingo.' },
    { who: 'Misi', want: { hortensia: 1 }, text: 'Misi quiere una hortensia tan grande como ella. Más o menos.', thanks: 'Se metió adentro. Ahora hay una hortensia con ojos.' },
    { who: 'Bambi', want: { calabaza: 1 }, text: 'Bambi quiere una calabaza. No sabemos para qué. Ella tampoco.', thanks: 'Le ladró, la olió y se hicieron amigas.' },
    { who: 'Yo', want: { rosa: 3 }, text: 'Tres rosas. Es para regalárselas a alguien. Tú síguele, no preguntes.', thanks: 'Ten, son para ti. Las sembró la más linda que conozco.' },
    { who: 'Haru', want: { sandia: 1 }, text: 'Haru calculó que una sandía alcanza para todos. Hizo un dibujo y todo.', thanks: 'Repartió los pedazos ella misma. Todos iguales.' }
  ],

  // The steps of her work: their name on the list, and how he tells her the first time
  steps: {
    fill: { t: 'Echar la tierra', say: 'Coge la pala, llénala en el bulto y échala en la maceta.' }, bark: { t: 'Echar la corteza', say: 'La orquídea no quiere tierra: le gusta la corteza, para que le respiren las raíces.' },
    feed: { t: 'Ponerle abono', say: 'Ahora el abono. Pasa el frasco por encima de la tierra.' }, mix: { t: 'Revolver', say: 'Revuélvelo con el tenedor, de un lado al otro, hasta que no se vea.' }, level: { t: 'Emparejar la tierra', say: 'Pásale el rastrillo suavecito, que quede parejita.' },
    scatter: { t: 'Regar las semillas', say: 'Estas son chiquiticas. Sacude el sobre por toda la maceta, sin dejar huecos.' }, sieve: { t: 'Taparlas con tierra fina', say: 'Muy poquita tierra encima, que tienen que alcanzar a ver la luz. Mueve el cernidor.' }, mist1: { t: 'Rociarlas', say: 'Con la regadera se irían nadando. Mejor una nubecita de agua.' },
    furrow: { t: 'Hacer el surco', say: 'Estas van en fila. Sigue los puntos con el palito.' }, poke: { t: 'Abrir los huecos', say: 'Deja apretado en cada punto hasta que el hueco esté hondo.' }, poke2: { t: 'Abrir los huecos', say: 'Los bulbos duermen hondo. Deja apretado en cada punto.' }, big: { t: 'Abrir un hueco grande', say: 'Uno solo, pero grande: ahí tienen que caber las raíces. Deja apretado.' },
    drop: { t: 'Poner las semillas', say: 'Una en cada lugar. Con cuidado, que están dormidas.' }, bulb: { t: 'Acomodar los bulbos', say: 'Tienen que mirar para arriba. Dale la vuelta, y después lo bajas.' }, papa: { t: 'Acomodar las papas', say: 'Los brotes van para arriba. Dale la vuelta, y después la bajas.' }, young: { t: 'Sacarla de su maceta', say: 'Esta ya viene crecidita del vivero. Dale golpecitos a la maceta para que suelte.' },
    close: { t: 'Taparlas', say: 'Ahora arrópalas: pásales la tierra por encima.' }, around: { t: 'Rellenar alrededor', say: 'Acércale la tierra por todos los lados, que no baile.' }, pat: { t: 'Apretar un poquito', say: 'Unas palmaditas en cada punto. Firme, pero con cariño.' },
    water1: { t: 'El primer riego', say: 'El primer trago de agua. Pasa por donde esté seco todavía.' }, soak: { t: 'El primer riego', say: 'Moja toda la corteza. El agua que sobra se va por debajo.' }, sign: { t: 'Ponerle su letrero', say: 'Y su letrerito, para que sepa quién es.' },
    water: { t: 'Regarla', say: 'Tiene sed. Pasa la regadera por donde la tierra esté clarita.' }, weeds: { t: 'Sacar la maleza', say: 'Se colaron unas hierbas. Agárralas de abajo y jala para arriba.' }, loosen: { t: 'Aflojar la tierra', say: 'La tierra está apretada. Muévela con el tenedor para que respire.' }, stake: { t: 'Ponerle un palito', say: 'Está creciendo rápido y necesita de dónde agarrarse. Clava el palito a su lado.' },
    prune: { t: 'Quitar las hojas secas', say: 'Tiene tres hojitas secas. Córtalas y se pone más bonita.' }, guest: { t: 'Atender la visita', say: 'Mira quién llegó. No hace nada malo, pero vive mejor en su propia hoja. ¿La llevas?' }, sun: { t: 'Girarla hacia el sol', say: 'Se está yendo de lado por buscar la luz. Dale la vuelta a la maceta.' }, mist: { t: 'Rociarla', say: 'Le gusta el aire húmedo. Rocíala por todas partes.' },
    pollen: { t: 'Ayudar a las abejas', say: 'Coge el pincel y toca una flor, y después las otras. Así le salen frutos.' }, hill: { t: 'Arrimarle tierra', say: 'Súbele la tierra al pie, de los dos lados. Lo rico crece ahí debajo.' }, straw: { t: 'Hacerle una cama', say: 'Ponle paja alrededor, para que no duerma en lo mojado.' }, wipe: { t: 'Limpiar las hojas', say: 'Tiene polvo en las hojas. Pásales el trapito y vas a ver cómo brillan.' }, talk: { t: 'Hablarle', say: '' },
    cut: { t: 'Cortar las flores', say: 'Corta donde están las rayitas. Con las tijeras, una por una.' }, tie: { t: 'Amarrar el ramo', say: 'Y ahora la cinta: dale la vuelta al ramo.' }, twist: { t: 'Recoger', say: 'Agarra uno y jálalo suavecito hasta que se suelte.' }, corn: { t: 'Arrancar las mazorcas', say: 'Agarra la mazorca y jálala hacia abajo.' }, husk: { t: 'Pelar el maíz', say: 'Quítale el vestido: jala cada hoja para abajo.' }, base: { t: 'Cortarla por debajo', say: 'Un solo corte, abajito, y sale entera.' },
    dig: { t: 'Aflojar la tierra', say: 'Primero afloja la tierra con el tenedor, que están agarradas.' }, haul: { t: 'Sacarlas', say: 'Ahora sí: cógelas de las hojas y jala para arriba, con ganas.' }, wash: { t: 'Lavar la cosecha', say: 'Al agua. Mételas en el balde.' }, knock: { t: 'Preguntarle si está lista', say: 'Dale tres golpecitos con los nudillos. Si suena hueco, ya está.' }, stem: { t: 'Cortar el tallo', say: '¡Sonó hueco! Córtale el tallo.' }, lift: { t: 'Cargarla', say: 'Dobla las rodillas y no sueltes hasta que esté arriba.' }
  },

  plants: [
    { id: 'margarita', sec: 'flores', name: 'Margarita', many: 'margaritas', min: 5, at: 0, size: [5, 11], about: 'Para jugar a me quiere, no me quiere. Con estas siempre sale que sí.', rare: { name: 'Margarita arcoíris', about: 'Un pétalo de cada color. Yo no la pinté, lo juro.' } },
    { id: 'rabano', sec: 'huerta', name: 'Rábano', many: 'rábanos', min: 3, at: 0, size: [12, 70], about: 'El más rápido de la huerta. No tiene paciencia y por eso me cae bien.', rare: { name: 'Rábano enamorado', about: 'Es morado y tiene un corazón dibujado. Se le notó.' } },
    { id: 'nomeolvides', sec: 'flores', name: 'Nomeolvides', many: 'nomeolvides', min: 12, at: 0, size: [1, 2.4], about: 'Chiquitas y azules. El nombre ya lo dice todo.', rare: { name: 'Nomeolvides rosada', about: 'Se puso colorada cuando la miraste.' } },
    { id: 'hierbabuena', sec: 'huerta', name: 'Hierbabuena', many: 'ramitas de hierbabuena', min: 10, at: 0, size: [18, 46], about: 'Con agua caliente y panela, cura casi todo.', rare: { name: 'Hierbabuena blanca', about: 'Tiene las hojas claritas, como si le hubiera nevado.' } },
    { id: 'amapola', sec: 'flores', name: 'Amapola', many: 'amapolas', min: 30, at: 1, size: [6, 14], about: 'Parece de papel. Hay que tratarla con cariño.', rare: { name: 'Amapola de seda', about: 'Rosada y suavecita. Parece un vestido.' } },
    { id: 'lechuga', sec: 'huerta', name: 'Lechuga', many: 'lechugas', min: 20, at: 1, size: [180, 900], about: 'Fresca y crespa. Misi la mira raro.', rare: { name: 'Lechuga morada', about: 'La elegante de la ensalada.' } },
    { id: 'tulipan', sec: 'flores', name: 'Tulipán', many: 'tulipanes', min: 45, at: 2, size: [5, 12], about: 'Se paran derechitos cuando entras tú.', rare: { name: 'Tulipán de medianoche', about: 'Tan oscuro que casi es de noche. Dicen que trae buenos sueños.' } },
    { id: 'zanahoria', sec: 'huerta', name: 'Zanahoria', many: 'zanahorias', min: 60, at: 2, size: [45, 320], about: 'Lo bueno está escondido abajo. Hay que jalar con fe.', rare: { name: 'Zanahorias abrazadas', about: 'Crecieron juntas y no se quieren soltar. Las entiendo.' } },
    { id: 'clavel', sec: 'flores', name: 'Clavel', many: 'claveles', min: 90, at: 4, size: [5, 11], about: 'Todo hecho de vuelitos, como una falda de baile.', rare: { name: 'Clavel de crema', about: 'Parece un postre. No es un postre.' } },
    { id: 'fresas', sec: 'huerta', name: 'Fresa', many: 'fresas', min: 120, at: 4, size: [8, 58], about: 'De cada cuatro, una llega a la canasta. Yo no sé nada.', rare: { name: 'Fresa blanca', about: 'Es blanca y sabe a fresa. La confundieron en la fila.' } },
    { id: 'lavanda', sec: 'flores', name: 'Lavanda', many: 'ramitas de lavanda', min: 150, at: 6, size: [20, 58], about: 'Huele a dormir rico. Debajo de la almohada es mejor.', rare: { name: 'Lavanda rosada', about: 'La misma calma, pero de otro color.' } },
    { id: 'tomate', sec: 'huerta', name: 'Tomate', many: 'tomates', min: 240, at: 6, size: [60, 420], about: 'Crece agarrado de su palito, como yo de tu mano.', rare: { name: 'Tomate de noche', about: 'Morado casi negro. Se quedó despierto hasta tarde.' } },
    { id: 'girasol', sec: 'flores', name: 'Girasol', many: 'girasoles', min: 180, at: 8, size: [14, 42], about: 'Busca el sol todo el día. Hoy se volteó hacia ti.', rare: { name: 'Girasol de atardecer', about: 'Se quedó mirando el atardecer y se le pegó el color.' } },
    { id: 'aji', sec: 'huerta', name: 'Ají', many: 'ajíes', min: 200, at: 8, size: [6, 34], about: 'Pica. Yo digo que no, pero sí.', rare: { name: 'Ají violeta', about: 'Pica igual, pero con más estilo.' } },
    { id: 'lirio', sec: 'flores', name: 'Lirio', many: 'lirios', min: 360, at: 10, size: [10, 24], about: 'Una estrella que decidió vivir en una maceta.', rare: { name: 'Lirio de fuego', about: 'Naranja como una fogata, pero no quema.' } },
    { id: 'uchuva', sec: 'huerta', name: 'Uchuva', many: 'uchuvas', min: 300, at: 10, size: [3, 14], about: 'Viene envuelta en su propio papel de regalo.', rare: { name: 'Uchuva roja', about: 'Se maduró de más de tanto esperarte. Está más dulce.' } },
    { id: 'rosa', sec: 'flores', name: 'Rosa', many: 'rosas', min: 480, at: 13, size: [6, 15], about: 'La clásica. Le quité las espinas antes de dártela.', rare: { name: 'Rosa azul', about: 'Dicen que no existen. Mira.' } },
    { id: 'papa', sec: 'huerta', name: 'Papa', many: 'papas', min: 420, at: 13, size: [70, 620], about: 'Con esto hay ajiaco, y si hay ajiaco hay domingo.', rare: { name: 'Papa corazón', about: 'Salió de la tierra con esta forma. No la pienso pelar.' } },
    { id: 'hortensia', sec: 'flores', name: 'Hortensia', many: 'hortensias', min: 720, at: 16, size: [12, 32], about: 'Son mil flores haciéndose pasar por una.', rare: { name: 'Hortensia de fiesta', about: 'No se decidió por un color. Se los puso todos.' } },
    { id: 'maiz', sec: 'huerta', name: 'Maíz', many: 'mazorcas', min: 600, at: 16, size: [140, 520], about: 'Crece más alto que tú. Bueno, casi todo crece más alto que tú.', rare: { name: 'Maíz de colores', about: 'Cada grano escogió el suyo.' } },
    { id: 'peonia', sec: 'flores', name: 'Peonía', many: 'peonías', min: 1440, at: 20, size: [10, 26], about: 'Se demora un día entero en abrirse, y vale cada minuto.', rare: { name: 'Peonía durazno', about: 'Del color de un cachete después de un beso.' } },
    { id: 'calabaza', sec: 'huerta', name: 'Calabaza', many: 'calabazas', min: 1200, at: 20, size: [1800, 14000], about: 'Cuando la cargues, dobla las rodillas.', rare: { name: 'Calabaza fantasma', about: 'Blanquita. No asusta a nadie, pobre.' } },
    { id: 'orquidea', sec: 'flores', name: 'Orquídea', many: 'orquídeas', min: 2880, at: 25, size: [5, 14], about: 'La flor de Colombia. No se afana por nadie, y así la queremos.', rare: { name: 'Orquídea blanca', about: 'La más difícil de todo el jardín, y te salió a ti.' } },
    { id: 'sandia', sec: 'huerta', name: 'Sandía', many: 'sandías', min: 2160, at: 25, size: [2500, 16000], about: 'Una sola alcanza para los dos, los perros y la visita.', rare: { name: 'Sandía amarilla', about: 'Por dentro también es amarilla. Ya la probé.' } }
  ],

  words: {
    talk: '¿Qué le quieres decir?', tell: ['Estás creciendo muy bonito.', 'Aquí te queremos mucho.', 'No te afanes, tómate tu tiempo.', '¡Tú puedes!', 'Hoy hizo un día lindo.', 'Eres mi preferida. No le cuentes a las otras.'], told: ['Creció un milímetro. Lo vi.', 'Se puso derechita cuando te oyó.', 'A mí también me gusta que me digas eso.', 'Yo creo que te entendió.'],
    likes: { talk: 'le hablen', weeds: 'le quiten la maleza', guest: 'le lleven las visitas a su hoja', prune: 'le corten lo seco', hill: 'le arrimen tierra', loosen: 'le aflojen la tierra', mist: 'la rocíen', sun: 'la giren hacia el sol', wipe: 'le limpien las hojas', stake: 'le pongan un palito', straw: 'le hagan una cama de paja', pollen: 'ayuden a las abejas', feed: 'le den abono' },
    good: ['Eso, así.', 'Qué manos tienes.', 'Perfecto.', 'Se nota que le gusta.', 'Bien hecho, jardinera.', 'Quedó mejor que las mías.'], help: ['Lo hacemos entre los dos.', 'Yo te ayudo con esta parte.', 'Mira, así. Pon tu mano aquí.'], cared: ['Mírala, quedó feliz.', 'Con tanto cariño va a salir grandota.', 'Eso le hacía falta.', 'Ya está. Se ve más contenta.'],
    ribbon: '¡Esta es de concurso! La cuidaste en cada paso.', record: '¡Es la más grande que has cosechado de esas!', work: 'Vamos a sembrar. Yo te voy diciendo.', back: 'La dejamos para después, sin afán.', shed: 'Con las hojitas que te ganas cuidándolas, aquí hay cosas bonitas.', pot: 'Ahora toca en la mesa la maceta que quieres cambiar.', can: ['Esa te queda linda.', 'Lista para regar.'], thing: ['Mira cómo quedó la mesa.', 'Ahí se ve feliz.', 'Le hacía falta a la mesa.'], away: 'Guardado. Cuando quieras vuelve.', poor: 'Todavía nos faltan hojitas. Cuidando las plantas salen rápido.', bought: ['Me encanta esa.', 'Buena elección.', 'Le va a quedar perfecto a la mesa.'], ask: 'Hay un encargo nuevo.', wants: 'Le gustaría algo más: {t}.', nocare: 'Por ahora no le falta nada.',
    first: 'Esta es nuestra mesa de siembra. Escoge una semilla, toca una maceta y la sembramos juntos.', open: ['Buenas, jardinera.', 'Mira cómo van creciendo.', 'Ya les conté que venías.', 'Traje la regadera. Tú pones las manos.'], ready: ['¡Hay algo listo!', 'Mira, ya está. Toca la que está lista.', 'Creció mientras no estabas. Te estaba esperando.'],
    packet: 'Ahora toca la maceta donde la quieres.', sown: ['Quedó bien arropadita.', 'Listo, ahora a esperar sin afán.', 'Crece rico, chiquita.', 'Una más para la familia.'], firstSown: 'Sembrada. Sigue creciendo aunque cierres la página, y nunca se marchita. Con agua va un poquito más rápido.',
    can: 'Pásala por las macetas que tengan sed.', watered: ['Ahí va su agüita.', 'Qué rico, dijo la planta.', 'Con eso crece más rápido.', 'Ni mucha ni poquita. Perfecto.'], wet: 'Esa ya tomó agua. Cuando crezca otro poquito le vuelve a dar sed.', ripe: 'Esa ya está lista. No necesita agua, te necesita a ti.', none: 'Ahí no hay nadie con sed todavía.', nothing: 'Primero escoge una semilla.',
    pull: 'Jala con ganas.', tug: ['¡Ya casi!', 'Otra vez, que está agarrada.', '¡Fuerza!'], more: 'Todavía quedan. Toca cada una.', got: ['¡Qué cosecha!', 'Mira qué belleza.', 'Eso lo hiciste tú, desde la semilla.', 'La más bonita de la mesa. La planta también.'], rare: '¡Mira eso! {n}. De esas casi no salen.', news: 'Se abrió una semilla nueva: {n}.', news2: 'Se abrieron semillas nuevas: {n}.', pots: 'Y te traje dos macetas más.',
    idle: ['Me gusta verte con tierra en las manos.', 'Bambi ya preguntó si se puede escarbar aquí.', 'Si les hablas crecen más bonito. Diles algo.', 'Misi se quedó dormida en la última maceta vacía.', '¿Escuchas? Yo tampoco. Crecen muy calladas.'], out: '¿La sacamos? Se pierde esta, pero las semillas nunca se acaban.', gone: 'Listo, la maceta quedó libre.', full: 'Todas las macetas están ocupadas.', fullTour: 'Para el tutorial necesitamos una maceta vacía. Cosecha una y lo vemos.',
    gift: 'En el Inventario te dejé una mesita con macetas. Ponla donde quieras y sembramos.',
    gift2: 'En la terraza de la Casa del Sol te puse una mesita con macetas. ¿Sembramos?',
    basket: 'Todo esto es tuyo. ¿Hacemos un arreglo?', empty: 'La canasta está vacía. Se llena con lo que coseches.', make: 'Escoge hasta cinco. Yo sostengo el florero.', made: ['Quedó precioso.', 'Eso va en el mejor lugar de la casa.', 'Mira cómo quedó. Tienes ojo.'], undo: 'Todo volvió a la canasta.', most: 'Ya hay muchos arreglos en la casa. Deshaz uno y hacemos otro.',
    eat: { rabano: '¡Crujiente! Y pica un poquito.', hierbabuena: 'Ahora huelo rico. Más rico.', lechuga: 'Muy fresca. Me siento un conejo.', zanahoria: 'Ya veo mejor. Estás más linda todavía.', fresas: 'Otra. Bueno, la última. Otra.', tomate: 'Con sal, y no se necesita nada más en la vida.', aji: 'No pica. No pica. Agua, por favor.', uchuva: 'Ácida y dulce, como cuando tienes sueño.', papa: 'Cruda no era la idea, ¿cierto?', maiz: '¿Se me quedó algo en los dientes?', calabaza: 'Esta la vamos a tener que partir entre todos.', sandia: 'Las pepitas las escupo afuera, prometido.' },
    flower: ['¿Para mí? Nunca me habían dado flores.', 'Me la voy a poner detrás de la oreja.', 'Huele a ti.', 'Esta la guardo en un libro.'],
    vases: { barro: 'De barro', azul: 'Azul', blanco: 'Blanco', rosado: 'Rosado', canasta: 'Canasta' }, book: ['Aquí está todo lo que has sembrado.', 'Este cuaderno ya huele a tierra.'], blank: 'Todavía no la conoces. {w}', soon: 'Se abre cuando hayas cosechado {n} más.', soon1: 'Se abre con tu próxima cosecha.', sow: 'Ya tienes la semilla: siémbrala.'
  }
};
