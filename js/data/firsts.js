/* ============================================================================
   EL FRASCO DE LAS PRIMERAS VECES  ·  change the words here, nothing else
   ============================================================================

   There is a jar on the mantelpiece of the living room. Every time something
   happens for the first time, a paper star falls into it by itself, and inside
   the star there is a line from him. Replace the text BETWEEN the two backticks.

     name    what is written on top of the note
     text    the note. {cat}, {dog}, {luna}... stand for their names, and
             {cosa} for the thing itself: the dish, the fish, the flower
     color   of the star: rosa, oro, azul, verde, lila, rojo

   Leave id as it is, js/ui/memory-jar.js knows it by that name.
   The repository of this page is PUBLIC: nothing in here that only the two of
   you may know.
   ============================================================================ */

const FIRSTS = {
  title: 'El frasco de las primeras veces',
  empty: 'Todavía está vacío. Dale tiempo, que apenas empezamos.',
  one: 'Hay una primera vez guardada.',
  many: 'Hay {n} primeras veces guardadas.',
  fresh: 'Cayó una nueva.',
  freshMany: 'Cayeron {n} nuevas.',
  how: 'Agarra una estrella y sácala por la boca del frasco. También puedes revolverlas.',
  lucky: 'Sácame una',
  back: 'Guardarla otra vez',
  more: 'Sacar otra',
  list: [
    { id: 'cielo', color: 'azul', name: 'Tu primer cielo', text: `Aquí empezó todo. Yo estaba del otro lado, haciéndome el tranquilo.` },
    { id: 'notita', color: 'rosa', name: 'La primera notita', text: `La encontraste. Hay más, y ninguna está escondida por accidente.` },
    { id: 'casa', color: 'oro', name: 'La primera vez en casa', text: `Tocaste la puerta y ya no fue mi casa. Fue la nuestra.` },
    { id: 'cat', color: 'lila', name: 'El día que llegó {cat}', text: `Entró como si pagara arriendo. A los cinco minutos ya tenía puesto fijo.` },
    { id: 'dog', color: 'oro', name: 'El día que llegó {dog}', text: `Llegó con las orejas primero y el resto después. Y con el corazón por delante.` },
    { id: 'pup', color: 'rosa', name: 'El día que llegó {pup}', text: `Tan pequeña y ya mandaba. Nadie le explicó que era la menor.` },
    { id: 'luna', color: 'azul', name: 'El día que llegó {luna}', text: `Oscurita y despeinada, como una noche con sueño. Le abriste y se quedó.` },
    { id: 'saga', color: 'verde', name: 'El día que llegó {saga}', text: `Miró todo con calma, olió la alfombra y decidió que sí. Que aquí era.` },
    { id: 'plato', color: 'rojo', name: 'Lo primero que cocinaste', text: `{cosa}. No sé qué quedó mejor, si el plato o tu cara cuando lo probamos.` },
    { id: 'jaque', color: 'lila', name: 'La primera partida', text: `Te sentaste al frente mío y te quedaste mirando el caballo. Yo te estaba mirando a ti.` },
    { id: 'mate', color: 'oro', name: 'La primera vez que ganaste', text: `Jaque mate. Lo dijiste pasito, pero lo dijiste. Yo todavía estoy buscando a mi rey.` },
    { id: 'pez', color: 'azul', name: 'El primer pez', text: `{cosa}. Lo miraste, te miró, y lo devolviste al agua. Hasta los peces salen queriéndote.` },
    { id: 'hielo', color: 'azul', name: 'El primero bajo el hielo', text: `{cosa}. Tú con la nariz roja, y feliz. Eso fue lo que pesqué yo.` },
    { id: 'cosecha', color: 'verde', name: 'La primera cosecha', text: `{cosa}. Salió de una semillita y de tu paciencia. De la segunda no sabía que había tanta.` },
    { id: 'barro', color: 'oro', name: 'Lo primero que hiciste con barro', text: `{cosa}. Era un pedazo de tierra y tú le viste forma. Eso mismo hiciste conmigo.` },
    { id: 'parques', color: 'verde', name: 'El primer parqués', text: `Todos apretados en la misma cobija, mirando dos dados. No me acuerdo de quién ganó. Mentira, sí me acuerdo.` },
    { id: 'lluvia', color: 'azul', name: 'La primera canción con la lluvia', text: `La lluvia puso las gotas y tú el ritmo. Yo puse la guitarra y la cara de bobo.` },
    { id: 'cuadro', color: 'rojo', name: 'El primer cuadro', text: `Lo colgamos chueco. No lo vamos a enderezar nunca.` },
    { id: 'libro', color: 'oro', name: 'El primer libro', text: `Le pusiste título y todo. Ya puedo decir que vivo con una escritora.` },
    { id: 'carrera', color: 'rojo', name: 'La primera carrera', text: `Corrimos como si llegáramos tarde a algo. No llegábamos tarde a nada.` },
    { id: 'foto', color: 'lila', name: 'La primera foto', text: `Salimos los dos. Con eso ya es buena foto.` },
    { id: 'sol', color: 'oro', name: 'La primera vez en la Casa del Sol', text: `La pintaste, y ahí estaba. Con tus colores en la puerta.` },
    { id: 'cine', color: 'rojo', name: 'La primera función', text: `Dos puestos, una cobija y cero idea de qué trataba la película.` },
    { id: 'spa', color: 'verde', name: 'La primera vez en el spa', text: `Media hora sin decir nada. Qué rico es no decir nada contigo.` },
    { id: 'sauna', color: 'rojo', name: 'La primera vez en el sauna', text: `Afuera nevando y nosotros derretidos. Tiene toda la lógica.` },
    { id: 'arbol', color: 'verde', name: 'La primera vez en el árbol', text: `Subiste sin mirar para abajo. Yo sí miré. No lo vuelvo a hacer.` },
    { id: 'verano', color: 'lila', name: 'El primer cine de verano', text: `Las luciérnagas se quedaron hasta el final. Nosotros también.` },
    { id: 'diez', color: 'rosa', name: 'Diez días aquí', text: `Diez veces abriste esta puerta. Las conté. No se lo digas a nadie.` }
  ]
};
