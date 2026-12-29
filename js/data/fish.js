/* ========================================
   FISH
   Who lives in the pond of Cerezos en Flor, the rods and floats, and what he says there.
   Nobody gets hurt: the hook has no point and everyone goes back into the water.

     peces     hours: 'dia tarde noche alba', the hours of the pond    rare: 1 often, 2 sometimes, 3 hardly ever, 4 the legend
               g: [least, most] grams   cm: [least, most]   pull: 0..1, how strong
               rod: only bites on this one   moon: only when the moon is (nearly) full   after: kinds she must know first
     koi       the same; coat: how the theme paints them (js/themes/cherry-blossoms.js). home: always in the pond
     tesoros   things that lie at the bottom
     rods      ease: how gentle they are, 1 = the first. luck: more of the rare ones. price: hearts
     floats    at: kinds she must know
   How they look: js/game/fishing/art.js. Hearts: ECONOMY.fishing in js/data/economy.js.
   Never rename an id: her notebook is kept by it.
   ======================================== */

const FISH = {
  peces: [
    { id: 'sardinita', name: 'Sardinita', many: 'sardinitas', hours: 'dia alba', rare: 1, g: [12, 60], cm: [7, 15], pull: 0.05, about: 'Nunca anda sola. Si sacas una, las otras se quedan esperándola.' },
    { id: 'mojarra', name: 'Mojarra', many: 'mojarras', hours: 'dia tarde', rare: 1, g: [180, 950], cm: [14, 32], pull: 0.25, about: 'Se cree la dueña del estanque. Nadie le ha llevado la contraria.' },
    { id: 'trucha', name: 'Trucha arcoíris', many: 'truchas', hours: 'alba dia', rare: 1, g: [350, 3200], cm: [25, 62], pull: 0.45, about: 'Lleva el arcoíris puesto de lado, por si acaso llueve.' },
    { id: 'bocachico', name: 'Bocachico', many: 'bocachicos', hours: 'dia tarde', rare: 1, g: [300, 1700], cm: [20, 42], pull: 0.35, about: 'Vino de paseo desde el Magdalena y le gustaron los cerezos.' },
    { id: 'perca', name: 'Perca', many: 'percas', hours: 'tarde', rare: 1, g: [150, 1300], cm: [15, 38], pull: 0.35, about: 'A rayas, como la pijama que tanto te gusta.' },
    { id: 'bagre', name: 'Bagre', many: 'bagres', hours: 'tarde noche', rare: 1, g: [900, 9500], cm: [40, 105], pull: 0.7, about: 'Con esos bigotes parece el señor de la tienda.' },
    { id: 'capitan', name: 'Capitán de la sabana', many: 'capitanes', hours: 'noche', rare: 1, g: [90, 800], cm: [14, 34], pull: 0.25, about: 'Bogotano. Es el único que no se queja del agua fría.' },
    { id: 'ayu', name: 'Ayu', many: 'ayus', hours: 'alba', rare: 2, g: [50, 340], cm: [12, 30], pull: 0.3, about: 'Huele a melón. En serio, acércate.' },
    { id: 'salmon', name: 'Salmón de los cerezos', many: 'salmones', hours: 'alba tarde', rare: 2, g: [900, 4600], cm: [40, 72], pull: 0.65, about: 'Sube por el río cuando florecen los cerezos. Llegó a tiempo.' },
    { id: 'tucunare', name: 'Tucunaré', many: 'tucunarés', hours: 'dia', rare: 2, g: [800, 6500], cm: [32, 78], pull: 0.8, about: 'Tiene un ojo pintado en la cola para que nadie sepa hacia dónde va.' },
    { id: 'cachama', name: 'Cachama', many: 'cachamas', hours: 'tarde', rare: 2, g: [1200, 14000], cm: [35, 92], pull: 0.85, about: 'Redonda y tranquila. Cuando jala se le quita lo tranquila.' },
    { id: 'anguila', name: 'Anguila', many: 'anguilas', hours: 'noche', rare: 2, g: [250, 2600], cm: [40, 110], pull: 0.55, about: 'Abrazarla es difícil. Lo intenté.' },
    { id: 'globito', name: 'Pez globito', many: 'globitos', hours: 'dia noche', rare: 2, g: [30, 260], cm: [6, 18], pull: 0.1, about: 'Se infla cuando se asusta, y también cuando le dicen cosas lindas.' },
    { id: 'petalo', name: 'Pez pétalo', many: 'peces pétalo', hours: 'alba dia', rare: 3, g: [40, 280], cm: [10, 24], pull: 0.2, about: 'Se esconde entre las flores que caen. Llevas rato mirándolo sin saber.' },
    { id: 'ajolote', name: 'Ajolote', many: 'ajolotes', hours: 'noche', rare: 3, g: [60, 300], cm: [15, 32], pull: 0.15, about: 'No es un pez. Nadie se lo ha dicho y no vamos a ser nosotros.' },
    { id: 'farolito', name: 'Pez farolito', many: 'peces farolito', hours: 'noche', rare: 3, g: [120, 900], cm: [14, 36], pull: 0.4, rod: 'farol', about: 'Lleva su propia luz. Solo se acerca a quien también lleve una.' },
    { id: 'pezluna', name: 'Pez de luna', many: 'peces de luna', hours: 'noche', rare: 3, g: [700, 4200], cm: [30, 66], pull: 0.6, moon: 1, about: 'Sale cuando la luna está grande. Dicen que es un pedacito que se cayó.' },
    { id: 'abuelo', name: 'El abuelo del estanque', many: 'abuelos', hours: 'tarde noche', rare: 4, g: [15000, 32000], cm: [110, 160], pull: 1, after: 12, about: 'Lleva aquí más que el puente. Solo se deja ver de quien ya conoce a casi todos.' }
  ],
  koi: [
    { id: 'koi-kohaku', name: 'Kohaku', many: 'kohaku', coat: 'kohaku', home: 1, rare: 1, g: [1200, 9000], cm: [35, 78], pull: 0.5, about: 'Blanca con manchas naranja. La más clásica, y ella lo sabe.' },
    { id: 'koi-ogon', name: 'Ogon', many: 'ogon', coat: 'ogon', home: 1, rare: 1, g: [1200, 9000], cm: [35, 75], pull: 0.5, about: 'Toda de oro. No presume, pero pasa despacio.' },
    { id: 'koi-sanke', name: 'Sanke', many: 'sanke', coat: 'sanke', home: 1, rare: 1, g: [1200, 9500], cm: [35, 80], pull: 0.55, about: 'Tres colores, y ninguno le queda mal.' },
    { id: 'koi-hi', name: 'Benigoi', many: 'benigoi', coat: 'hi', home: 1, rare: 1, g: [1000, 8000], cm: [32, 72], pull: 0.45, about: 'Naranja de la cabeza a la cola, como un atardecer con aletas.' },
    { id: 'koi-showa', name: 'Showa', many: 'showa', coat: 'showa', home: 1, rare: 1, g: [1300, 10000], cm: [36, 82], pull: 0.6, about: 'Negra, roja y blanca. Parece pintada con tinta.' },
    { id: 'koi-asagi', name: 'Asagi', many: 'asagi', coat: 'asagi', rare: 2, g: [1300, 9500], cm: [36, 80], pull: 0.55, about: 'Azul por encima y naranja por los lados. Viene de visita y se va.' },
    { id: 'koi-tancho', name: 'Tancho', many: 'tancho', coat: 'tancho', rare: 3, g: [1500, 11000], cm: [38, 84], pull: 0.6, about: 'Blanca con un solo círculo rojo en la frente, como el sol cuando se asoma.' },
    { id: 'koi-corazon', name: 'Koi del corazón', many: 'koi del corazón', coat: 'corazon', rare: 4, g: [2000, 12000], cm: [42, 88], pull: 0.65, after: 5, about: 'Nació con un corazón en la espalda. Vino a buscarte a ti.' }
  ],
  tesoros: [
    { id: 'botella', name: 'Botella con mensaje', about: 'Alguien la lanzó al agua con la esperanza de que la encontraras tú.' },
    { id: 'bota', name: 'Una bota', about: 'La izquierda. Llevo años buscándola.' },
    { id: 'patito', name: 'Patito de hule', about: 'Se escapó de la tina. Se veía muy orgulloso.' },
    { id: 'concha', name: 'Concha rosada', about: 'Si te la pones al oído se escucha el mar, y un poquito a Misi roncando.' },
    { id: 'moneda', name: 'Moneda de los deseos', about: 'Vale un deseo. Piénsalo y no me lo cuentes.' }
  ],

  rods: [
    { id: 'bambu', name: 'Caña de bambú', price: 0, ease: 1, luck: 1, about: 'La primera. Liviana y noble.' },
    { id: 'cerezo', name: 'Caña de cerezo', price: 45, ease: 0.82, luck: 1.8, about: 'Jala más suave y llama a los que casi no salen.' },
    { id: 'farol', name: 'Caña con farolito', price: 80, ease: 0.8, luck: 1.6, night: 2, about: 'Lleva una luz en la punta. De noche se acercan más.' },
    { id: 'luna', name: 'Caña de luna', price: 150, ease: 0.62, luck: 3, moon: 1, about: 'La más suave de todas. Para ella, todas las noches son de luna.' }
  ],
  floats: [{ id: 'corcho', name: 'De corcho', at: 0 }, { id: 'pato', name: 'Patico', at: 4 }, { id: 'flor', name: 'Flor de cerezo', at: 8 }, { id: 'corazon', name: 'Corazón', at: 13 }, { id: 'misi', name: 'Misi', at: 19 }],
  hours: { dia: 'De día', tarde: 'Al atardecer', noche: 'De noche', alba: 'Al amanecer' }, rarity: ['', 'Se deja ver seguido', 'No sale todos los días', 'Casi nadie lo ha visto', 'De leyenda'],

  words: {
    first: 'Aquí pescamos sin lastimar a nadie: los conocemos, los anotamos y vuelven al agua.', open: ['Buenas, pescadora.', 'Está tranquilo el estanque hoy.', 'Te guardé el mejor puesto del puente.', 'Mira cuántas sombras hay.'],
    take: 'Toca el agua donde quieras lanzar. Cerca de una sombra es mejor.', wait: ['Ahora, paciencia y buena compañía.', 'Shh, que nos oyen.', 'Quietecita. Bueno, puedes respirar.', 'Aquí me quedo contigo lo que haga falta.'], near: ['Ahí viene una sombra…', 'Mira, le dio curiosidad.', 'No te muevas, viene uno.'], nibble: 'Está probando. Espera a que la boya se hunda.', early: 'Todavía no. Cuando se hunda de verdad, ahí sí.',
    bite: '¡Ahora! Toca el agua.', late: 'Se quedó con las ganas. Va a volver.', hold: 'Deja apretado para traerlo. Si la línea se pone roja, suelta un ratico.', strong: '¡Está jalando! Suelta un tantico.', go: 'Eso, ahora sí, tráelo.', slip: ['Se soltó. No pasa nada, sigue ahí abajo riéndose.', 'Casi. Ese vuelve, ya te conoció.', 'Se nos fue, pero quedó con curiosidad.'],
    fresh: ['¡Uno nuevo para el cuaderno!', '¡A ese no lo conocíamos!', 'Nuevo. Míralo bien antes de que se vaya.'], record: ['¡Es el más grande que has sacado de esos!', '¡Rompiste tu récord!'], again: ['Mira quién volvió.', 'Este ya te saluda.', 'Otra vez tú, qué gusto.'], big: '¡Está enorme! Ayúdame a sostenerlo.', legend: 'No puede ser. Es él. Existe de verdad.', koi: 'Es una de las koi del estanque. ¿Cómo quieres que se llame?', named: '¡Es {n}! Vino a saludarte.', find: ['Eso no es un pez.', 'Mira lo que había en el fondo.'],
    free: ['Chao, pescadito.', 'Que te vaya bien. Vuelve cuando quieras.', 'Listo, a su casa.', 'Se despidió con la cola.'], freeKoi: 'Chao, {n}. Nos vemos en el estanque.', visit: 'Mira, llegó una koi que no es de aquí.', hour: { dia: 'Ya es de día. Salen otros.', tarde: 'Se está poniendo el sol. Ahora salen otros.', noche: 'Se hizo de noche. Los de la noche son más misteriosos.', alba: 'Está amaneciendo. Esta es la hora de los madrugadores.' },
    idle: ['Misi pidió que le presentemos uno. Le dije que no.', 'Saga ladró una vez y espantó hasta a las nubes.', 'Me gusta este plan. No hacer nada, pero contigo.', 'Haru ya se sabe los nombres de todos.', 'Si te da frío, me avisas y te abrazo más.'], rods: 'Escoge con cuál pescamos hoy.', poor: 'Todavía no nos alcanza. Ya casi.', bought: ['Te queda perfecta.', 'Con esa se acercan hasta los tímidos.'], float: 'Hay una boya nueva: {n}. Está con las cañas.', wish: 'Pide un deseo. Yo ya pedí el mío y salió.',
    gift: 'Dejé una caña al borde del estanque. ¿Pescamos?', blank: 'Todavía no se conocen.'
  },
  // What the bottles say. Each one comes once before any comes again
  notes: ['Si encontraste esto, ganaste un abrazo. Se cobra hoy.', 'Navegué todo el estanque para decirte que estás muy linda.', 'Vale por una comida que cocino yo. Sin quejas del chef.', 'El que escribió esto está parado a tu lado haciéndose el sorprendido.', 'De todos los puentes del mundo, qué suerte haber coincidido en este.', 'Querida desconocida: ya no eres desconocida. Eres mi persona favorita.', 'Se busca: la risa que hiciste hace un momento. Recompensa: muchos besos.', 'Si algún día te sientes chiquita, acuérdate de que alguien te escribe en botellas.']
};
