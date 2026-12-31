/* ========================================
   DATA / TOURS
   The first time: what he shows her in the kitchen, at the garden table, at the pond and on the ice.
   How it works, and what a step may say: js/ui/tour.js.

     name, about, sub      the first page           names     the chapters, in the order of chapters(K)
     hi                    what he says there       end       the last page: { title, about, go, sub, say }
   K: what the game lets it see and do. It is at the end of kitchen.js, garden.js and fishing.js.
   Short sentences, one thing at a time, and she does it herself. Nothing can go wrong in it.
   ======================================== */

const TOURS = (function () {
  const N = { go: 'Empezar el tutorial', go2: 'Seguir el tutorial', again: 'Ver el tutorial otra vez', next: 'Sigue', back: 'Vamos justo donde lo dejamos.', hello: 'Aquí te cuidé el puesto. Seguimos.', know: 'Ya sé cómo es, gracias', later: 'Listo. Cuando quieras verlo, está abajo en la tarjeta.' };
  const help = '.chess-acts .pill[title="Hago esta parte contigo"]', main = '.chess-body .pill.main', back = '.chess-back';

  /* ---------- Cooking ---------- */

  N.kitchen = {
    name: 'Tu primera receta', about: 'Vamos a hacer unos huevos fritos, de principio a fin. De paso te muestro dónde está todo.', sub: 'Yo te voy diciendo qué hacer', hi: 'Hoy cocinas tu primera receta, y yo te acompaño en cada paso.', names: ['El recetario', 'Manos a la obra', 'Lo que hay adentro'],
    end: { title: 'Ya estás lista', about: 'Ahora te toca a ti: escoge la receta que quieras. Si un paso no te sale, ahí está Ayúdame.', go: 'Abrir el recetario', sub: 'Todo tuyo, chef', say: 'Listo, ya sabes todo lo que hay que saber. ¿Qué comemos?' },
    chapters: K => [[
      { go: () => K.alone(), say: 'Este es nuestro recetario. Cada página es un plato distinto.', look: () => K.leaf(0) },
      { say: 'Aquí dice lo que lleva y cuántos pasos son. Los ingredientes ya están en la cocina, no hay que comprarlos.', look: '.cook-list, p.cook-steps' },
      { when: () => K.leaf(1).querySelector('.cook-who'), say: 'Si un día prefieres mirar, escoge aquí quién cocina y lo ves en la casa.', look: '.cook-who' },
      { say: 'Hoy cocinas tú. Toca Cocinar.', look: '.cook-go', until: () => K.view === 'cook' }
    ], [
      { go: () => { if (K.view !== 'cook' || !K.G || K.G.end) K.cook(); }, say: 'Esta es la mesa. Aquí haces todo con tus manos, y nada se quema ni se daña.', look: () => K.table() },
      { say: 'Estos son los pasos, en orden. El que está marcado es el que toca ahora.', look: '.cook-todo' },
      { say: 'Primero, el aceite. Pon el mouse sobre la botella, deja apretado y espera a que caiga.', hand: true, until: () => K.G.i > 0 },
      { say: '¡Eso! Cuando un paso queda hecho, empieza el siguiente.', look: '.cook-todo' },
      { say: 'Si no sabes dónde tocar, espera un segundito: salen unos puntos dorados que te muestran.' },
      { say: 'Ahora los huevos. Agarra uno y bájalo contra el borde del sartén, dos veces.', hand: true, until: () => K.G.i > 1 },
      { say: 'Falta la sal. Esta vez toca Ayúdame, para que veas qué hace.', look: help, until: () => K.G.helping || K.G.i > 2 },
      { say: '¿Ves? La hacemos entre los dos. Sirve en cualquier paso, todas las veces que quieras.', hand: true, until: () => K.G.i > 2 },
      { say: () => K.G.i > 3 ? '¡A la mesa!' : 'Algunos pasos van solos, como este. Mira el reloj y espera a que se cocinen.', until: () => K.G.end },
      { say: () => K.G.r.end, mood: 'laugh' },
      { say: 'Por cada plato te ganas corazones, los mismos de siempre. Con ellos compras en la tienda y abres los cuartos.', look: '.cook-end p' },
      { say: 'Y también cucharitas, que solo salen de esta cocina. Aquí ves cuántas llevas.', look: '.chess-crowns' },
      { say: 'Ya te muestro para qué sirven. Toca Al recetario.', look: '.cook-end .pill.main', until: () => K.view === 'book' }
    ], [
      { go: () => { if (K.view !== 'book') K.book(); }, say: 'Este es el índice. Tocas una receta y el libro se abre en esa página.', look: '.chess-pages' },
      { when: () => K.shut(), say: 'Las que dicen ??? se abren solas a medida que cocinas las otras.', look: () => K.shut() },
      { say: 'Arriba hay más capítulos. Toca Antojos.', look: () => K.tab('antojos'), until: () => K.part === 'antojos' },
      { say: 'Estas las abres tú con cucharitas, en el orden que quieras. Al lado dice cuántas cuesta cada una.', look: '.chess-pages', mood: 'look' },
      { say: 'Ahora vuelve a Casa.', look: () => K.tab('casa'), until: () => K.part === 'casa' },
      { say: 'Las cucharitas también sirven para otra cosa. Toca Vajilla.', look: '.cook-more .chess-big', until: () => K.view === 'vajilla' },
      { say: 'Aquí hay platos, tablas y cuchillos más bonitos. Tocas uno y lo ves en la mesa, sin gastar nada.', look: '.chess-shelf' },
      { say: 'Solo se compra con el botón que dice Llevármelo, que sale aquí arriba.', look: '.chess-buy' },
      { say: 'Con esta flecha siempre vuelves a donde estabas.', look: back, until: () => K.view === 'book' }
    ]]
  };

  /* ---------- The garden ---------- */

  const pot = e => K0.over(e) === K0.pot, tag = () => K0.tag(K0.pot); let K0 = null;
  N.garden = {
    name: 'Tu primera siembra', about: 'Un rábano, desde la semilla hasta la canasta. Es el más rápido de la huerta.', sub: 'Tú pones las manos y yo te cuento', hi: 'Hoy sembramos la primera juntos. Yo te voy contando cómo es.', names: ['Sembrar', 'Cuidarla', 'Cosechar', 'Lo que hay en la mesa'],
    end: { title: 'Ya eres jardinera', about: 'Siembra lo que quieras. Riégalas cuando tengan sed y cuídalas en cada etapa. Si un día no puedes venir, ellas te esperan.', go: 'A la mesa', sub: 'Todas esas semillas son tuyas', say: 'Listo, jardinera. ¿Qué sembramos ahora?' },
    chapters: K => { K0 = K; return [[
      { go: () => K.home(), say: 'Esta es nuestra mesa de siembra. En cada maceta cabe una planta.', look: () => K.pots() },
      { say: 'Estas son las semillas. Nunca se acaban, así que siembra sin miedo.', look: '.grow-seeds' },
      { say: () => 'Debajo de cada una dice cuánto se demora. El rábano se demora ' + K.time() + '.', look: () => K.seed() },
      { say: 'Toca el rábano para coger el sobre.', look: () => K.seed(), until: () => K.hand || K.view === 'work' },
      { say: 'Ahora toca la maceta donde lo quieres.', look: () => K.pots(), free: '.grow-pot', hand: e => typeof K.over(e) === 'number', until: () => K.view === 'work', need: () => K.hand || K.view === 'work', or: 'home' },
      { say: 'Sembrar tiene sus pasos. El que está marcado es el que toca ahora.', look: '.cook-todo' },
      { say: 'Si uno no te sale, toca Ayúdame y lo hago contigo.', look: help },
      { say: () => K.words(), hand: true, until: () => K.view !== 'work' }
    ], [
      { go: () => K.home(), tick: K.still, say: 'Quedó sembrado. Aquí dice cuánto le falta, y sigue creciendo aunque cierres la página.', look: tag },
      { tick: K.still, say: 'Aquí nada se marchita. Si te demoras en volver, te espera.' },
      { tick: K.still, when: () => K.dry(), say: 'La gotica azul quiere decir que tiene sed. Toca la regadera.', look: () => K.can(), hand: e => K.over(e) === 'can', key: () => K.takeCan(), until: () => K.hand === 'can' },
      { tick: K.still, when: () => K.dry(), say: 'Y ahora toca la maceta.', look: () => K.spot(), hand: pot, free: tag, until: () => !K.dry(), rest: 0.6 },
      { go: () => K.put(), tick: K.still, say: 'Con agua crece más rápido. Cada vez que crece un poco, le vuelve a dar sed.', look: tag },
      { tick: K.still, say: 'Toca la planta para verla de cerca.', look: () => K.spot(), hand: pot, free: tag, until: () => K.view === 'plant' },
      { tick: K.still, say: 'Cada planta quiere cuatro cuidados, uno en cada etapa. Con los cuatro sale más grande, y de concurso.', look: '.grow-care' },
      { tick: K.still, when: () => K.care(), say: 'Aquí dice qué le gustaría hoy. Toca Cuidarla.', look: () => K.care(), until: () => K.view === 'work' },
      { tick: K.still, when: () => K.view === 'work', say: () => K.words(), hand: true, until: () => K.view !== 'work' },
      { tick: K.still, say: 'Mírala, quedó feliz. Cada cuidado te da una hojita, que es la plata del jardín.', look: '.grow-leaves' }
    ], [
      { go: () => K.home(), tick: K.still, say: 'Ahora tocaría esperar un ratico a que crezca. Esta primera la apuro yo, solo por hoy.', look: () => K.spot() },
      { tick: K.hurry, say: 'Mírala crecer.', until: () => K.ripe(), rest: 1.2 },
      { say: '¡Ya está! Las que brillan se pueden cosechar. Tócala.', look: () => K.spot(), hand: pot, free: tag, until: () => K.view === 'plant' },
      { say: 'Toca Cosechar.', look: main, until: () => K.view === 'work' },
      { say: () => K.words(), hand: true, until: () => K.view !== 'work' },
      { when: () => K.view === 'got', say: 'Mira lo que salió. Aquí dice qué tan grande fue.', look: '.fish-size', mood: 'cheer' },
      { when: () => K.view === 'got', say: 'Y aquí, lo que te ganaste. Los corazones son para la tienda; las hojitas se gastan en el jardín.', look: '.fish-hearts' },
      { when: () => K.view === 'got' && K.news(), say: 'Cada cosecha va abriendo semillas nuevas.', look: '.grow-news' },
      { when: () => K.view === 'got', say: 'Toca A la mesa.', look: main, until: () => K.view === 'home' }
    ], [
      { go: () => { if (K.view !== 'home') K.home(); }, say: 'Lo que cosechas se guarda en la canasta. Tócala.', look: () => K.way(1), until: () => K.view === 'basket' },
      { say: 'Con esto armas floreros y canasticas para la casa. Y si tocas algo suelto, me lo regalas a mí.', look: '.chess-body .chess-big, .chess-body .paint-shelf' },
      { say: 'Vuelve con la flecha.', look: back, until: () => K.view === 'home' },
      { say: 'En Materiales se gastan las hojitas. Entra a ver.', look: () => K.way(2), until: () => K.view === 'shed' },
      { say: 'Hay macetas, tierra, regaderas y adornos. Tocas algo para verlo, y solo se compra con el botón.', look: '.chess-tabs' },
      { say: 'Lo que hay en Tierra ayuda de verdad: con unos abonos crecen más rápido y con otros salen más grandes.', look: () => K.tab(1) },
      { say: 'Vuelve con la flecha.', look: back, until: () => K.view === 'home' },
      { say: 'Y el cuaderno se va llenando con cada planta que conoces. Ábrelo.', look: () => K.way(0), until: () => K.view === 'book' },
      { say: 'Aquí está todo lo que has sembrado, y lo que te falta por conocer.', look: '.chess-body' },
      { say: 'Volvamos a la mesa.', look: back, until: () => K.view === 'home' },
      { when: () => K.asked(), say: 'A veces alguien te pide algo. Cuando lo tengas, aquí mismo sale el botón para entregarlo.', look: '.grow-ask' }
    ]]; }
  };

  /* ---------- Fishing ----------
     What the pond and the lake have in common: it comes, it looks, it bites, the bar */

  const LIKES = { toques: 'A este le gustan los toquecitos. Toca cortico, varias veces, hasta que se llenen los corazones de arriba.', quieto: 'A este le gusta quietecita. No toques nada, y mira cómo se van llenando los corazones.', lento: 'A este le gusta despacio. Deja apretado, hasta que se llenen los corazones de arriba.' }, DEEP = ['arriba, cerca de la luz', 'a media agua', 'en el fondo'], here = '.fish-acts .chess-big';
  const comes = K => [
    { id: 'wait', need: () => K.line, or: 'cast', say: () => K.st === 'come' ? '¿Ves? Ahí viene uno por la carnada.' : K.lake ? 'Ahora esperamos. Yo pongo el abrazo.' : 'Ahora esperamos tantico. Paciencia y buena compañía.', until: () => ['look', 'nibble', 'bite', 'pull'].includes(K.st) },
    { hold: true, say: 'Se acercó a mirarla. Antes de morder, lo piensa un ratico.', look: '.fish-bar' },
    { hold: true, say: 'A cada pez le gusta que la carnada se mueva distinto: quieta, con toquecitos, o despacio.', look: '.fish-bar' },
    { need: () => K.line, or: 'cast', say: () => LIKES[K.play], look: '.fish-moods', hand: () => K.play !== 'quieto', free: () => K.play !== 'quieto' && here, until: () => K.st !== 'look' },
    { need: () => K.line, or: 'cast', say: K.lake ? 'Está probando. Todavía no toques: espera a que jale de verdad.' : 'Está probando. Todavía no toques: espera a que la boya se hunda.', until: () => ['bite', 'pull'].includes(K.st) },
    { hold: true, need: () => K.line, or: 'cast', say: K.lake ? '¡Ahora sí! Toca donde sea.' : '¡Se hundió! Ahora sí, toca el agua.', hand: true, free: here, until: () => K.st === 'pull' }
  ], bar = [
    { hold: true, say: '¡Lo tienes! Mira esta barra: el corazón es tu mano, y la franja es el pez.', look: '.fish-track' },
    { hold: true, say: 'Si dejas apretado, el corazón sube. Si sueltas, baja. La idea es que se quede dentro de la franja, y ahí se pone verde.', look: '.fish-track' },
    { hold: true, say: 'Mientras esté verde, el pez se va acercando. Cuando llega al final, ya casi es tuyo.', look: '.fish-run' },
    { hold: true, say: 'Otros peces corren, saltan o se hunden, y la franja se mueve. Síguelos sin afán.' }
  ], pulls = K => [{ need: () => K.line, or: 'cast', say: 'Dale: aprieta para subir, suelta para bajar.', hand: true, free: here, until: () => K.st !== 'pull' }];
  const card = K => [
    { say: () => 'Te presento: ' + K.name() + '. Aquí te cuento quién es.', look: '.fish-title, .fish-about', mood: 'cheer' },
    { say: 'Cada pez te da corazones, y muchos más la primera vez que se conocen.', look: '.fish-hearts' },
    { say: 'Puedes soltarlo de una, o hacerle primero la ficha: lo mides, lo pesas y lo pintas. Hagámosela.', look: main, until: () => K.view === 'work' },
    { say: () => K.words(), hand: true, until: () => K.view === 'home' },
    { say: 'Cada ficha te da perlitas, que solo salen del agua. Aquí ves cuántas llevas.', look: '.grow-leaves' }
  ], bait = K => [
    { go: () => K.home(), say: 'Para que un pez se acerque, hay que ponerle algo rico en el anzuelo. Eso es la carnada.', look: '.fish-on' },
    { say: 'La hacemos a mano, y se acaba: cada una alcanza para cinco peces. Toca aquí y preparamos una.', look: '.fish-on', until: () => K.view === 'box' },
    { say: 'Estas son las carnadas. A cada pez le gustan unas más que otras.', look: () => K.shelf() },
    { when: () => K.closed(), say: 'Las que dicen ??? se abren cuando conozcas más peces.', look: () => K.closed() },
    { say: () => 'Al que vamos a buscar hoy le gusta esta: ' + K.bait.name.toLowerCase() + '. Tócala.', look: () => K.tile(), until: () => K.view === 'work' },
    { say: () => K.words(), hand: true, until: () => K.view === 'home' },
    { say: 'Quedó en el anzuelo. Aquí ves para cuántos peces alcanza. Cuando se acabe, haces otra, o pruebas una distinta.', look: '.fish-on' }
  ];

  N.pond = {
    name: 'Tu primer pez', about: 'Haces la carnada, la lanzas, sacas el pez y lo anotas en tu cuaderno. Yo te voy diciendo.', sub: 'Aquí nadie se lastima', hi: 'Hoy te enseño a pescar. Los conocemos, los anotamos y vuelven al agua.', names: ['La carnada', 'Dónde lanzar', 'Sacar el primero', 'Tu caja y tu cuaderno'],
    end: { title: 'Ya eres pescadora', about: 'La carnada, la altura, el lugar y la hora: con esas cuatro cosas encuentras a cualquiera. Y si ninguna coincide, igual llega alguien.', go: 'Al agua', sub: 'Lanza donde quieras', say: 'Listo, pescadora. Ahora lanza tú, que yo miro.' },
    chapters: K => [bait(K), [
      { go: () => K.home(), say: 'No todos nadan a la misma altura. Unos viven arriba, otros a media agua y otros en el fondo.', look: '.fish-deep' },
      { say: 'Para eso son estos botones: deciden hasta dónde baja la carnada. Si llega a donde vive el pez, él viene más rápido.', look: '.fish-deep' },
      { say: () => 'El de hoy vive ' + DEEP[K.fish.deep] + '. Toca ' + ['Arriba', 'Medio', 'Fondo'][K.fish.deep] + '.', look: () => K.chip(), tap: true },
      { say: 'Estos son los que están despiertos a esta hora. De los que no conoces, solo ves la sombra.', look: '.fish-awake' },
      { say: 'De día, al atardecer, de noche y al amanecer salen peces distintos.', look: '.fish-awake' },
      { say: () => 'El estanque también tiene lugares, y en cada uno viven otros. El de hoy vive aquí, ' + K.place + '.', look: () => K.spot() }
    ], [
      { id: 'cast', go: () => { K.home(); K.ready(); }, say: 'Deja apretado ahí en el agua. Sale un círculo que se agranda y se encoge: cuando esté chiquito, suelta.', look: () => K.aiming ? null : K.spot(), hand: true, free: here, until: () => K.line },
      ...comes(K), ...bar, ...pulls(K),
      { hold: true, need: () => K.line, or: 'cast', say: 'Ya casi. Para sacarlo está la red: la mueves con el mouse, y tocas cuando el pez pase por encima.', look: () => K.pool() },
      { need: () => K.line || K.view === 'caught', or: 'cast', say: 'Espera a que pase por encima de la red… y toca.', hand: true, free: here, until: () => K.view === 'caught' },
      ...card(K)
    ], [
      { go: () => { if (K.view !== 'home') K.home(); }, say: 'Las perlitas se gastan en tu caja. Ábrela.', look: () => K.way(1), until: () => K.view === 'box' },
      { go: () => K.box('bait'), say: 'Aquí abajo están los señuelos. Los haces a mano una sola vez y nunca se acaban, y a algunos peces les gustan más que la carnada.', look: '.chess-body > .fish-rod' },
      { say: 'En las otras partes hay cañas, boyas y cositas para el estanque. Tocas algo para verlo, y solo se compra con el botón.', look: '.chess-tabs' },
      { say: 'Vuelve con la flecha.', look: back, until: () => K.view === 'home' },
      { say: 'Y este es tu cuaderno de pesca. Ábrelo.', look: () => K.way(0), until: () => K.view === 'book' },
      { say: 'Cada vez que sacas el mismo pez, su página te cuenta algo más: dónde vive, qué come, a qué altura nada y cómo le gusta.', look: '.fish-facts' },
      { say: 'Si quieres encontrar a uno en especial, léelo aquí y vas por él.', look: '.fish-facts' },
      { say: 'Volvamos al agua.', look: back, until: () => K.view === 'home' },
      { when: () => K.asked(), say: 'Aquí quedan los encargos de la familia. Cuando completas uno, te ganas perlitas y corazones.', look: '.fish-ask' }
    ]]
  };

  N.lake = {
    name: 'Pesca en el hielo', about: 'En el lago se pesca distinto: abres un hueco, bajas la línea y tú decides dónde para.', sub: 'Yo sostengo la linterna', hi: 'Aquí el lago se congela de verdad. Ven, que te enseño cómo se pesca en el hielo.', names: ['Abrir el hueco', 'La carnada y el cielo', 'Sacar el primero', 'Antes de seguir'],
    end: { title: 'Ya sabes pescar en el hielo', about: 'El puesto, el cielo y la hondura: eso decide quién llega. Y si tienes frío, me avisas.', go: 'Al hielo', sub: 'Baja la línea cuando quieras', say: 'Listo, exploradora. Ahora baja la línea tú, que yo te caliento las manos.' },
    chapters: K => [[
      { go: () => K.start(), say: 'En el lago hay cuatro puestos, y en cada uno viven peces distintos.', look: '.fish-place' },
      { say: 'Hoy empezamos frente a la cabaña. Tócalo.', look: '[data-id="cabana"]', until: () => K.view === 'work' },
      { say: 'Primero hay que abrir el hueco. Estos son los pasos, y el marcado es el que toca ahora.', look: '.cook-todo' },
      { say: 'Si uno no te sale, toca Ayúdame y lo hago contigo.', look: help },
      { say: () => K.words(), hand: true, until: () => K.view === 'home' }
    ], [
      ...(K.knows && K.left ? [{ go: () => { K.dig(); K.home(); }, say: 'La carnada es la misma del estanque, y también se acaba. Aquí ves para cuántos peces alcanza.', look: '.fish-on' }] : bait(K).map((s, i) => i ? s : Object.assign({}, s, { go: () => { K.dig(); K.home(); } }))),
      { say: 'Aquí no importa la hora: manda el cielo. Con luna clara, con aurora o nevando salen peces distintos.', look: '.fish-awake' },
      { say: 'Estos son los que están despiertos ahora. De los que no conoces, solo ves la sombra.', look: '.fish-awake' }
    ], [
      { go: () => { K.dig(); K.home(); }, say: 'Aquí no se lanza: la línea baja derechito por el hueco.', look: () => K.pool() },
      { say: 'Unos peces viven junto al hielo, otros a media agua y otros en el fondo. Tú decides dónde para la carnada.' },
      { id: 'cast', go: () => { if (K.view !== 'home') K.home(); K.ready(); K.shy(true); }, say: 'El de hoy vive arribita, junto al hielo. Toca el hueco para bajar la línea.', look: () => K.line ? null : K.pool(), hand: () => !K.line, free: here, until: () => K.line && K.sunk },
      { hold: true, need: () => K.line, or: 'cast', say: '¡Va bajando! Aquí ves cuántos metros lleva.', look: '.fish-bar' },
      { need: () => K.line, or: 'cast', say: 'Toca otra vez para que pare donde está.', hand: true, free: here, until: () => K.st !== 'fly' },
      { need: () => K.line, or: 'cast', when: () => K.zone() > 0, say: 'Quedó más abajo, y no pasa nada: toca cerca del hielo y la línea sube hasta ahí.', look: () => K.top(), hand: true, until: () => K.zone() === 0, rest: 0.3 },
      { need: () => K.line, or: 'cast', say: 'Ahí está perfecto. Cuando quieras cambiar, tocas más arriba o más abajo y la línea va.' },
      Object.assign(comes(K)[0], { go: () => K.shy(false) }), ...comes(K).slice(1),
      ...(K.knows ? [{ hold: true, say: '¡Lo tienes! La barra es la misma del estanque: el corazón, siempre dentro de la franja.', look: '.fish-track' }] : bar.slice(0, 3)),
      { hold: true, say: 'Lo distinto es esto: a veces se mete debajo del hielo y la línea roza. Ahí sueltas un momentico.', look: '.fish-track' },
      ...pulls(K),
      { hold: true, need: () => K.line, or: 'cast', say: 'Aquí no hay red. El pez va y viene debajo del hielo, y lo sacas cuando pase justo por el hueco.', look: () => K.gap() },
      { need: () => K.line || K.view === 'caught', or: 'cast', say: 'Espera a que pase por el hueco… y toca.', hand: true, free: here, until: () => K.view === 'caught' },
      ...(K.knows ? [{ say: () => 'Te presento: ' + K.name() + '. De los que viven bajo el hielo, el primero.', look: '.fish-title, .fish-about', mood: 'cheer' }, { say: 'La ficha se hace igual que en el estanque, y da las mismas perlitas. Hagámosela.', look: main, until: () => K.view === 'work' }, { say: () => K.words(), hand: true, until: () => K.view === 'home' }] : card(K))
    ], [
      { go: () => { K.dig(); if (K.view !== 'home') K.home(); }, say: 'Cada cuatro peces, al hueco le vuelve a salir una capita de hielo. Este botón te avisa, y la rompes en un momento.', look: here },
      { say: 'En Lugares cambias de puesto cuando quieras.', look: () => K.way(2) },
      { say: 'Tu caja también cambia aquí. Ábrela.', look: () => K.way(1), until: () => K.view === 'box' },
      { say: 'Hay cañas para el hielo, y en Lago, cosas para armar nuestro campamento. Tocas para ver, y se compra con el botón.', look: '.chess-tabs' },
      { say: 'Vuelve con la flecha.', look: back, until: () => K.view === 'home' },
      { say: 'Y en el cuaderno, los de aquí tienen su propio capítulo: Bajo el hielo.', look: () => K.way(0) }
    ]]
  };
  /* ---------- The workshop: the whole way of a first bowl ---------- */

  const step = (id, say, o) => Object.assign({ when: K => K.waits(id), say, look: K => K.hands, hand: true, free: '.clay-tools .chess-big', until: K => !K.waits(id), rest: 0.5 }, o);
  N.barro = {
    name: 'Tu primer cuenquito', about: 'De una bola de barro a algo que se queda en la casa. Yo te voy diciendo, y tú lo haces.', sub: 'Vas a quedar embarrada, y eso es lo bueno', hi: 'Hoy te enseño a hacer un cuenquito.', names: ['La bola y el torno', 'Subirlo y darle forma', 'El pie y el esmalte', 'El fuego y tu taller'],
    end: { title: 'Ya eres ceramista', about: 'Todo lo demás es esto mismo con más confianza. Asas, picos, orejas, sellos: cada forma te enseña una cosa nueva.', go: 'Al taller', sub: 'Haz lo que quieras', say: 'Listo, ceramista. Ahora manda tú, que yo te paso el agua.' },
    chapters: K => [[
      { go: () => K.home(), say: () => N.barro.hi + ' Toca aquí.', look: () => K.main, tap: true, when: () => !K.half, until: () => K.view === 'pick' },
      { when: () => !K.half, say: 'Estas son las formas. Empecemos por el cuenquito, que perdona todo.', look: () => K.tile, until: () => K.view === 'of' },
      { when: () => !K.half, say: 'Y este es el barro. El rojo es el más noble. Dale a Empezar.', look: () => K.main, until: () => K.view === 'work' },
      { go: () => K.from(), say: 'Aquí a la derecha siempre ves en qué paso vas. Y si no sabes cómo se hace uno, el botón grande lo hace por ti una vez.', look: '.clay-tools .chess-big' },
      step('amasar', 'Primero se amasa, para sacarle el aire. Aprieta la bola, arrastra hacia abajo y suelta.'),
      step('center', 'Ahora hay que centrarlo. Tócalo, deja apretado y quédate quieta. El torno hace el resto.'),
      step('open', 'Mira qué quietecito quedó. Tócalo en el centro y arrastra hacia abajo, y después hacia un lado, para abrirlo.')
    ], [
      { go: () => K.from(), say: 'Ya hay un hueco. Ahora vamos a subir la pared.', look: () => K.hands, when: () => K.waits('pull') },
      step('pull', 'Toca la pared abajo y sube despacito, hasta pasar el borde. Varias subidas suaves, mejor que una fuerte.'),
      step('shape', 'Las cuentas son el dibujo. Toca la pared y llévala hasta ellas: donde quede bien, se vuelven doradas.', { free: '.clay-tools .chess-big, .clay-tools .pill' }),
      step('borde', 'Qué bonito. Pásale la esponja por el borde, para que después dé gusto beber de ahí.'),
      step('alambre', 'Y ahora el alambre: deslízalo de un lado al otro, por debajo, de una sola pasada.')
    ], [
      { go: () => K.from(), say: 'Esto se deja orear hasta que quede como cuero. Aquí le hacemos trampa, con un abanico.', look: () => K.hands, when: () => K.waits('secar') },
      step('secar', 'Abanícalo de lado a lado hasta que se aclare.'),
      step('pie', 'De cabeza. Con la herramienta, sigue la línea: así le sale su pie.'),
      step('sellos', 'Aquí se le pueden hundir sellos o rayarlo. Haz lo que quieras, o nada, y le das a Listo.', { free: '.clay-tools button' }),
      step('pintar', 'Y aquí se pinta. Escoge un color y pásale el pincel. Cuando te guste, Listo.', { free: '.clay-tools button' }),
      step('horno1', 'Primer fuego. Llévalo hasta el horno: sale duro, pero todavía bebe agua.'),
      step('esmaltar', 'El esmalte. Escoge uno, baja la pieza hasta el fondo y súbela. Ahora se ve polvoso; el color de verdad lo pone el fuego.', { free: '.clay-tools button' })
    ], [
      { go: () => K.from(), say: 'Ahora sí, el fuego grande. De aquí salen las sorpresas.', look: () => K.hands, when: () => K.waits('cargar') },
      step('cargar', 'Llévalo a la boca del horno.'),
      step('quemar', 'Échale leña. Mira los tres conos: cuando se doble el del medio, cierra.', { free: '.clay-tools .chess-big' }),
      step('abrir', 'Ya se enfrió. Corre la puerta despacio, que quiero verte la cara.'),
      { when: () => K.view === 'made', say: 'Míralo. Lo hiciste tú, desde la bola.', look: '.clay-pay', mood: 'cheer' },
      { say: 'Con las chispitas compras barros, esmaltes, sellos y formas nuevas en la tienda. Y tus piezas se ponen en la casa, como cualquier cosa.', look: '.clay-pay', rest: 0 }
    ]]
  };
  /* ---------- Running ----------
     [W] is written as a key. wants: the key it is about, which lights up on the card: up, low, fast. lit: others that light up: all, both */

  const t = (keys, touch) => K => K.touch ? touch : keys, met = (kind, text, o) => Object.assign({ go: K => K.put(kind), say: text, wants: kind === 'jump' ? 'up' : 'low', hand: true, tick: K => K.oops('No pasa nada, aquí los tropiezos no cuentan. Ahí viene otro.'), until: K => K.over, rest: 0.7 }, o);
  N.runner = {
    name: 'Tu primera carrera', about: 'Es cortico: un minuto y ya sabes todo. Aquí nadie pierde, así que prueba tranquila.', sub: 'Yo te voy diciendo qué hacer', names: ['Saltar', 'Agacharse', 'Acelerar', 'Antes de salir'],
    end: { title: 'Ya estás lista', about: 'Ahora sí, a ver hasta dónde llegas. El camino pasa por todos los climas.', go: 'Escoger quién corre', sub: 'Y salimos' }, got: n => 'De paso te ganaste ' + (n === 1 ? 'un corazón' : n + ' corazones'),
    not: { up: 'Esa es para saltar.', low: 'Esa es para agacharte.', fast: 'Esa es para acelerar.', back: 'Esa aquí no hace nada, siempre vamos hacia adelante.' }, is: { up: 'Prueba con [W] o [↑].', low: 'Prueba con [S] o [↓].', fast: 'Prueba con [D] o [→].' },
    chapters: K => [[
      { go: () => K.begin(), when: () => !K.touch, say: 'Puedes jugar con [W] [A] [S] [D] o con las flechas. Usa las que te queden más cómodas.', look: K => K.keys(), hand: true, lit: 'all' },
      { go: () => K.begin(), say: t('Para saltar, toca [W] o [↑]. Pruébalo.', 'Para saltar, toca la pantalla. Pruébalo.'), wants: 'up', hand: true, until: () => K.jumps > 0 && !K.air, rest: 0.3 },
      { go: () => K.begin(), say: t('¡Eso! Si la dejas apretada, saltas más alto. Prueba otra vez.', '¡Eso! Si dejas el dedo, saltas más alto. Prueba otra vez.'), wants: 'up', hand: true, until: () => K.jumps > 0 && !K.air, rest: 0.3 },
      met('jump', 'Ahora sí, algo en el camino. Cuando lo tengas cerquita, salta.')
    ], [
      { go: () => K.begin(), say: t('Para agacharte, deja apretada [S] o [↓].', 'Para agacharte, deja apretada la flecha de abajo.'), wants: 'low', hand: true, until: () => K.low, rest: 0.8 },
      met('duck', 'Esto cuelga bajito. Agáchate y quédate así hasta que pase.')
    ], [
      { go: () => K.begin(), say: t('Para correr más rápido, deja apretada [D] o [→].', 'Para correr más rápido, deja apretada la doble flecha.'), wants: 'fast', hand: true, until: () => K.dashed > 1.5 },
      { say: '¡Mírate! Cuando la sueltas, vuelves a tu paso. Suéltala.', wants: 'fast', hand: true, until: () => !K.fast, rest: 1.4 },
      met('jump', 'También puedes saltar mientras aceleras. Inténtalo con este.', { wants: '', lit: 'both' }),
      { go: () => K.begin(), say: 'Acelerar no gasta nada. Úsalo cuando quieras, todo lo que quieras.', hand: true }
    ], [
      { go: () => K.put('hearts'), say: 'Los corazones del camino se cogen al pasar, y son tuyos: sirven en la tiendita.', look: () => K.purse(), hand: true },
      { say: 'Si te tropiezas, la carrera termina. Pero lo que recogiste se queda contigo.', hand: true },
      { say: 'Y si prefieres ir con calma, prende Más tranqui antes de salir: vas más despacio y con tres vidas.', hand: true },
      { say: t('Para hacer una pausa, toca [P] o este botón.', 'Para hacer una pausa, toca este botón.'), look: () => K.stop(), hand: true }
    ]]
  };
  return N;
})();
