/* ========================================
   DATA / REAL RECIPES
   The dishes of the cookbook, for a real kitchen. One block for each recipe of recipes.js and
   recipes-more.js, under the same id.

     portions, yield   for how many, and what comes out
     time              minutes: prep (hands), cook (fire or oven), wait (it does it alone). Added up from the steps,
                       one after the other: with two things on the stove at once it is less
     level             1 fácil, 2 con calma, 3 para un día con tiempo
     tools             what has to be at hand
     parts             [{ name, items: [{ n, unit, what, home, note }] }]
                       n and unit: weighed (g, ml, unidad). home: the same with cups and spoons
     steps             [{ t, min, sign, kind }]   what to do, minutes, how one sees that it is ready
     tips, safe        advice, and what matters for health
     alerg             what may cause an allergy
     keep              how long it lasts

   Cup 240 ml, cucharada 15 ml, cucharadita 5 ml, always level. Where weight and cup differ a little, the weight is right.
   ======================================== */

const REAL = (function () {
  const R = {};
  const i = (n, unit, what, home, note) => ({ n, unit, what, home, note: note || '' });
  const step = kind => (t, min, sign) => ({ t, min, sign, kind }), p = step('prep'), c = step('cook'), w = step('wait');
  const add = (id, o) => { const time = { prep: 0, cook: 0, wait: 0 }; for (const q of o.steps) time[q.kind] += q.min; R[id] = Object.assign({ time }, o); };

  /* ---------- Said the same way everywhere ---------- */

  const OIL = 'Con aceite caliente: olla honda, llena solo hasta la mitad como máximo, el mango hacia adentro, y no te vayas de la cocina ni un momento. Seca bien todo antes de echarlo, porque el agua hace saltar el aceite.';
  const FIRE = 'Si el aceite echa humo, apaga y espera. Si llegara a prenderse: apaga la estufa si puedes hacerlo sin quemarte, tapa la olla con una tapa de metal y no la muevas. Nunca le eches agua. Si no se apaga enseguida, sal y llama a los bomberos (en Colombia, al 123 o al 119; ten a la mano también el número de los de tu ciudad).';
  const RAW = 'El pescado que se come crudo tiene que venir de una pescadería de confianza, vendido para comer crudo (para sushi) y congelado antes por ellos: a -20 °C durante 7 días, o a -35 °C durante 15 horas. El congelador de la casa casi nunca llega a eso. Si no lo consigues así, usa salmón ahumado o camarón cocido: queda delicioso.';
  const RAW2 = 'El pescado crudo no es para embarazadas, niños pequeños, personas mayores ni personas con defensas bajas. Congelarlo mata los parásitos, pero no todas las bacterias: sácalo de la nevera a último momento y cómetelo el mismo día.';
  const RICE = 'El arroz cocido no se deja horas afuera. Usa el de sushi el mismo día, apenas se entibie. El arroz que sobre, a la nevera antes de una hora y se come antes de 24 horas.';
  const CHICK = 'El pollo está listo a 74 °C en la parte más gruesa. Sin termómetro: córtalo por ahí; no debe quedar nada rosado y el jugo sale transparente. No laves el pollo crudo, y lava con jabón la tabla, el cuchillo y las manos después de tocarlo.';
  const GROUND = 'La carne molida se cocina completa: 71 °C en el centro. El color engaña, así que lo seguro es el termómetro.';
  const SHRIMP = 'El camarón está listo cuando se pone rosado y opaco por completo (63 °C). Si queda transparente, le falta.';
  const TERMO = 'Un termómetro de cocina cuesta poco y quita todas las dudas, tanto con el aceite como con la carne.';

  /* ---------- Rice for sushi: g of raw rice -> what goes in, and how ---------- */

  const RICES = {
    150: [i(150, 'g', 'arroz para sushi (de grano corto)', '¾ de taza'), i(180, 'ml', 'agua para el arroz', '¾ de taza'), i(30, 'ml', 'vinagre de arroz', '2 cucharadas', 'del que no trae azúcar'), i(12, 'g', 'azúcar para el arroz', '1 cucharada'), i(3, 'g', 'sal para el arroz', '½ cucharadita')],
    200: [i(200, 'g', 'arroz para sushi (de grano corto)', '1 taza'), i(240, 'ml', 'agua para el arroz', '1 taza'), i(38, 'ml', 'vinagre de arroz', '2½ cucharadas', 'del que no trae azúcar'), i(19, 'g', 'azúcar para el arroz', '1½ cucharadas'), i(4.5, 'g', 'sal para el arroz', '¾ de cucharadita')],
    300: [i(300, 'g', 'arroz para sushi (de grano corto)', '1½ tazas'), i(360, 'ml', 'agua para el arroz', '1½ tazas'), i(60, 'ml', 'vinagre de arroz', '4 cucharadas', 'del que no trae azúcar'), i(31, 'g', 'azúcar para el arroz', '2½ cucharadas'), i(6, 'g', 'sal para el arroz', '1 cucharadita')]
  };
  const rice = g => ({ name: 'El arroz', items: RICES[g] });
  const riceSteps = () => [
    p('Pon el arroz en un tazón con agua fría, revuélvelo con la mano y bota el agua blanca. Repite unas 4 veces.', 5, 'El agua sale casi clara.'),
    w('Escúrrelo en un colador y déjalo ahí quieto.', 15, 'Los granos se ven blancos y ya no gotean.'),
    c('Pon el arroz y el agua medida en una olla pequeña con tapa. Llévala a fuego medio alto, tapada, hasta que hierva.', 5, 'Se oye hervir y sale vapor por la tapa.'),
    c('Baja el fuego al mínimo y no levantes la tapa.', 12, 'Ya no se oye agua en el fondo.'),
    w('Apaga y deja la olla tapada. El vapor termina de cocinarlo.', 10, 'Los granos están tiernos y brillantes, sin agua abajo.'),
    p('Mientras tanto, mezcla el vinagre de arroz, el azúcar y la sal del arroz. Caliéntalos apenas, sin que hiervan, y revuelve.', 2, 'No se siente ningún granito al revolver.'),
    p('Pasa el arroz a una fuente ancha que no sea de metal. Échale el vinagre por encima y mézclalo como cortando con una cuchara de palo, sin aplastarlo.', 3, 'Todos los granos brillan.'),
    w('Tápalo con un trapo limpio y húmedo mientras se entibia.', 15, 'Está tibio, como tu mano. Así es como mejor se deja trabajar.')
  ];
  const ROLLTOOLS = ['Olla pequeña con tapa', 'Colador', 'Esterilla de bambú (makisu) forrada en plástico de cocina', 'Cuchillo bien afilado', 'Un tazón con agua y un chorrito de vinagre para los dedos'];
  // nori outside
  const maki = (what, n, each) => [
    p('Pon la esterilla con las tiras de lado a lado. Encima, una hoja de alga nori con el lado brillante hacia abajo.', 1, 'El borde del alga queda parejo con el borde de la esterilla.'),
    p('Mójate los dedos. Reparte ' + each + ' arroz sobre el alga, en una capa delgada, y deja libre una franja de 2 cm en el borde de arriba.', 2 * n, 'Todavía se alcanza a ver el alga entre algunos granos.'),
    p(what, 2 * n, 'El relleno forma una sola línea, delgada y pareja.'),
    p('Levanta la esterilla desde abajo, pasa el arroz por encima del relleno y aprieta suave hacia ti. Sigue enrollando, moja la franja libre y cierra. Repite con los demás.', 2 * n, 'El rollo queda redondo y no se abre al soltarlo.')
  ];
  // rice outside, half a sheet each
  const ura = (what, n, each) => [
    p('Corta las hojas de alga nori por la mitad con tijeras. Pon media hoja sobre la esterilla forrada en plástico.', 2, 'Tienes ' + n + ' medias hojas.'),
    p('Mójate los dedos y cubre toda la media hoja con ' + each + ' arroz, hasta los bordes, sin aplastarlo.', 2 * n, 'No se ven huecos grandes.'),
    p('Voltéala con cuidado: ahora el arroz queda abajo y el alga arriba.', n, 'El arroz se queda pegado al alga.'),
    p(what, 2 * n, 'El relleno forma una sola línea en la mitad.'),
    p('Levanta la esterilla desde abajo, envuelve el relleno y aprieta suave para que quede cerrado. Repite con los demás.', 2 * n, 'El rollo queda firme y parejo.')
  ];
  const cut = n => p('Moja el cuchillo y corta cada rollo por la mitad, y cada mitad en ' + (n / 2) + '. Limpia el cuchillo con un trapo húmedo entre corte y corte.', 6, 'Salen ' + n + ' pedazos por rollo y el arroz no se aplasta.');
  const KNIFE = 'Un cuchillo afilado y mojado corta el rollo; uno sin filo lo aplasta.';

  /* ---------- Tempura ---------- */

  const tempA = { name: 'La masa de tempura', items: [i(100, 'g', 'harina de trigo', '¾ de taza y 1 cucharada', 'fría, de la nevera'), i(1, 'unidad', 'huevo frío', '1 huevo'), i(120, 'ml', 'agua helada', '½ taza', 'de un vaso con hielo, sin los cubos'), i(23, 'g', 'harina para empolvar', '3 cucharadas')] };
  const tempB = { name: 'La masa de tempura', items: [i(60, 'g', 'harina de trigo', '½ taza', 'fría, de la nevera'), i(16, 'g', 'maicena (fécula de maíz)', '2 cucharadas'), i(120, 'ml', 'agua helada', '½ taza', 'de un vaso con hielo, sin los cubos'), i(15, 'g', 'harina para empolvar', '2 cucharadas')] };
  const mixA = p('Justo antes de freír, bate el huevo con el agua helada. Echa de una vez los 100 g de harina de trigo y dale solo unas 10 vueltas con palitos o un tenedor.', 2, 'Queda líquida y con grumos. Así debe ser: si la bates mucho, sale dura.');
  const mixB = p('Justo antes de freír, mezcla la harina de trigo con la maicena. Echa el agua helada de una vez y dale solo unas 10 vueltas con palitos o un tenedor.', 2, 'Queda como crema de leche líquida, con grumos. Así debe ser.');
  const shrimpPrep = n => p('Pela los camarones y déjales la colita. Quítales la vena del lomo con la punta del cuchillo. Hazles 3 cortes pequeños en la barriga, estíralos con los dedos y sécalos muy bien con papel de cocina.', n, 'Quedan derechos y secos.');
  const oil180 = c('Calienta el aceite a 180 °C, a fuego medio alto.', 8, 'Una gota de masa baja un poquito y sube enseguida con burbujas.');
  const fryShrimp = c('Pasa cada camarón por la harina para empolvar, sacúdelo y mételo en la masa agarrado de la cola. Bájalo despacio al aceite, alejándolo de ti. Fríe 3 o 4 a la vez, a 180 °C, 1 minuto por cada lado.', 8, 'La masa está crocante, apenas dorada, y el camarón se ve rosado y opaco por dentro.');
  const drain = p('Sácalos con pinzas o espumadera y déjalos sobre una rejilla o papel de cocina, sin amontonarlos.', 1, 'Siguen crocantes y no gotean aceite.');
  const FRYTOOLS = ['Olla honda y pesada', 'Termómetro de cocina', 'Espumadera o pinzas', 'Rejilla o papel de cocina'];
  const eel = { name: 'La salsa de anguila (no lleva anguila)', items: [i(60, 'ml', 'salsa de soya para la salsa', '4 cucharadas'), i(60, 'ml', 'mirin', '4 cucharadas', 'vino dulce de arroz para cocinar'), i(31, 'g', 'azúcar para la salsa', '2½ cucharadas')] };
  const eelStep = c('Para la salsa de anguila, pon en una ollita la salsa de soya, el mirin y el azúcar de la salsa. Déjala a fuego medio bajo, revolviendo de vez en cuando. Al enfriarse espesa más.', 10, 'Hace burbujas grandes y cubre la cuchara como un jarabe liviano.');

  /* ---------- Fries, cooked twice ---------- */

  const fries = g => ({ name: 'Las papas', items: [i(g, 'g', 'papas (R-12, pastusa o Russet)', g === 500 ? '3 medianas' : '3 grandes'), i(750, 'ml', 'aceite para freír', '3 tazas', 'de girasol, canola o vegetal'), i(3, 'g', 'sal para las papas', '½ cucharadita')] });
  const friesPrep = [
    p('Pela las papas y córtalas en bastones de 1 cm de grosor, todos parecidos.', 8, 'Parejos: así se cocinan al mismo tiempo.'),
    w('Déjalas en un tazón con agua fría para quitarles el almidón.', 20, 'El agua se pone blanquecina.'),
    p('Bota el agua y sécalas muy bien con un trapo limpio, una por una si hace falta.', 4, 'El trapo ya no se moja.')
  ];
  const friesOne = [
    c('Calienta el aceite a 160 °C, a fuego medio.', 7, 'Una papa de prueba hace burbujas suaves.'),
    c('Fríe las papas en dos tandas, 6 minutos cada una, con el aceite entre 150 y 160 °C. Sácalas a papel de cocina.', 12, 'Están blandas por dentro y todavía pálidas.')
  ];
  const friesTwo = [
    c('Sube el fuego hasta que el aceite llegue a 190 °C.', 4, 'La papa de prueba hace burbujas fuertes enseguida.'),
    c('Vuelve a freír las papas en dos tandas, a fuego medio alto, 2 o 3 minutos cada una. Escúrrelas y échales la sal de las papas de una vez.', 6, 'Doradas, y suenan crocantes al moverlas.')
  ];

  /* ======================================== DE LA CASA ======================================== */

  add('huevos', { portions: 1, yield: '2 huevos', level: 1, tools: ['Sartén antiadherente con tapa', 'Espátula'], alerg: ['huevo'],
    parts: [{ name: '', items: [i(2, 'unidad', 'huevos', '2 huevos'), i(15, 'ml', 'aceite', '1 cucharada'), i(1, 'g', 'sal', '1 pizca')] }],
    steps: [
      p('Rompe cada huevo en una tacita, con un golpe seco contra la mesa.', 1, 'La yema está entera y no cayó cáscara.'),
      c('Pon el sartén a fuego medio con el aceite.', 1, 'El aceite corre como agua al inclinar el sartén. Si humea, está demasiado caliente: bájale.'),
      c('Acerca la tacita al sartén y deja resbalar los huevos, uno a cada lado. No los muevas.', 2, 'La clara se pone blanca y los bordes se doran.'),
      c('Baja un poco el fuego y ponle la tapa.', 1, 'La clara ya no se ve transparente cerca de la yema.'),
      p('Échales la sal, pásales la espátula por debajo y sírvelos.', 1, 'Se deslizan sin romperse.')],
    tips: ['Yema dura: déjalos tapados 2 o 3 minutos más, a fuego bajo.', 'Romperlos en una tacita salva el desayuno si una yema se rompe.'],
    safe: ['Con la yema líquida el huevo no está cocido del todo. Para embarazadas, niños pequeños o personas con defensas bajas, la yema tiene que quedar firme.'], keep: 'Se comen de una vez.' });

  add('pancakes', { portions: 3, yield: '8 o 9 pancakes', level: 1, tools: ['2 tazones', 'Batidor de mano', 'Sartén antiadherente', 'Espátula'], alerg: ['gluten', 'leche', 'huevo'],
    parts: [{ name: 'La mezcla', items: [i(180, 'g', 'harina de trigo', '1½ tazas'), i(25, 'g', 'azúcar', '2 cucharadas'), i(8, 'g', 'polvo de hornear', '2 cucharaditas'), i(2, 'g', 'sal', '⅓ de cucharadita'), i(1, 'unidad', 'huevo', '1 huevo'), i(270, 'ml', 'leche', '1 taza y 2 cucharadas'), i(28, 'g', 'mantequilla derretida', '2 cucharadas')] },
      { name: 'Para el sartén y para servir', items: [i(14, 'g', 'mantequilla para el sartén', '1 cucharada'), i(60, 'ml', 'miel de maple o miel de abejas', '4 cucharadas')] }],
    steps: [
      p('En un tazón mezcla la harina, el azúcar, el polvo de hornear y la sal.', 2, 'Todo se ve del mismo color.'),
      p('En el otro tazón bate el huevo con la leche. Agrega la mantequilla derretida, que ya no esté caliente.', 2, 'Queda un líquido amarillo claro.'),
      p('Echa el líquido sobre lo seco y revuelve solo hasta que no veas harina.', 1, 'Quedan grumos pequeños. Déjalos: si bates de más, los pancakes salen duros.'),
      w('Deja quieta la mezcla.', 10, 'Se ven burbujitas y está más espesa.'),
      c('Pon el sartén a fuego medio bajo con un poquito de la mantequilla para el sartén.', 2, 'La mantequilla hace espuma sin ponerse café.'),
      c('Con el fuego igual, echa ¼ de taza de mezcla por pancake. Espera sin tocarlo unos 2 minutos.', 9, 'Salen burbujas arriba, se revientan y el borde se ve seco.'),
      c('Voltéalo una sola vez y dale 1 o 2 minutos más, a fuego medio bajo. Repite con el resto de la mezcla.', 7, 'Dorado por los dos lados. Al tocarlo en el centro, vuelve a subir.'),
      p('Sírvelos calientes con la miel.', 1, 'La miel corre por los lados.')],
    tips: ['El primero casi siempre sale raro. Es para probar el fuego.', 'Si se doran rápido y quedan crudos adentro, baja el fuego.'],
    safe: ['La miel de abejas no se les da a bebés menores de un año.'], keep: 'Los que sobren, 2 días en la nevera. Se calientan en el sartén.' });

  add('arepas', { portions: 4, yield: '8 arepas', level: 1, tools: ['Tazón grande', 'Sartén pesado, plancha o parrilla de arepas', '2 pedazos de plástico de cocina', 'Espátula'], alerg: ['leche'],
    parts: [{ name: 'La masa', items: [i(300, 'g', 'harina de maíz precocida para arepas', '2 tazas', 'blanca o amarilla. No sirve la maicena'), i(540, 'ml', 'agua tibia', '2¼ tazas'), i(5, 'g', 'sal', '¾ de cucharadita', 'con queso costeño, solo una pizca'), i(200, 'g', 'queso campesino o costeño rallado', '1⅔ tazas')] },
      { name: 'Para cocinar y servir', items: [i(5, 'ml', 'aceite para el sartén', '1 cucharadita'), i(56, 'g', 'mantequilla', '4 cucharadas')] }],
    steps: [
      p('Pon en el tazón 2 tazas del agua tibia y la sal. Revuelve.', 1, 'La sal desaparece.'),
      p('Echa la harina de maíz en forma de lluvia mientras revuelves con la otra mano.', 2, 'Queda como un puré espeso.'),
      w('Déjala quieta para que la harina se tome el agua.', 5, 'La masa está más firme que antes.'),
      p('Agrega el queso y amasa. Si la masa se agrieta, añade el resto del agua de a una cucharada.', 4, 'Haces una bolita, la aplastas y el borde no se rompe.'),
      p('Divide la masa en 8 bolas. Aplástalas entre los plásticos hasta 1,5 cm de alto.', 6, 'Redondas, de unos 10 cm, con el borde liso.'),
      c('Unta el sartén con el aceite y caliéntalo a fuego medio.', 3, 'Una gota de agua chispea.'),
      c('Cocina 4 arepas a la vez, a fuego medio, 6 minutos por cada lado.', 24, 'Se despegan solas, tienen manchas doradas y suenan huecas al darles un golpecito.'),
      p('Úntales la mantequilla mientras están calientes.', 1, 'La mantequilla se derrite.')],
    tips: ['Cada marca de harina toma distinta cantidad de agua. Manda la bolita, no la medida.', 'Con queso que se derrite mucho, haz el fuego un poco más bajo para que no se pegue.'],
    safe: ['Usa queso hecho con leche pasteurizada, sobre todo si hay una embarazada.'], keep: 'Crudas y separadas con plástico, 2 días en la nevera o 2 meses en el congelador.' });

  add('salchipapa', { portions: 2, yield: '1 plato grande', level: 2, tools: [...FRYTOOLS, 'Cuchillo y tabla'], alerg: ['huevo (mayonesa)', 'según la salchicha: soya, leche o gluten'],
    parts: [fries(600), { name: 'Las salchichas', items: [i(200, 'g', 'salchichas', '4 salchichas')] },
      { name: 'La salsa rosada', items: [i(110, 'g', 'mayonesa', '½ taza'), i(65, 'g', 'salsa de tomate (kétchup)', '¼ de taza'), i(5, 'ml', 'jugo de limón', '1 cucharadita')] }],
    steps: [...friesPrep,
      p('Mezcla la mayonesa, la salsa de tomate y el jugo de limón.', 2, 'Salsa de un solo color rosado. Guárdala en la nevera.'),
      p('Corta las salchichas en rodajas gruesas, de 2 cm.', 2, 'Todas parecidas.'),
      ...friesOne,
      c('Seca bien las salchichas. Bájalas con la espumadera al mismo aceite, a fuego medio, y dóralas.', 3, 'Los bordes se doran y se abren.'),
      ...friesTwo,
      p('Arma el plato: las papas abajo, las salchichas encima y la salsa rosada al final.', 1, 'Se come enseguida, mientras cruje.')],
    tips: ['Sin termómetro, prueba con una papa: burbujas suaves para la primera fritura, fuertes para la segunda.'], safe: [OIL, FIRE, 'Las salchichas se calientan hasta que echen vapor por dentro (74 °C).', TERMO], keep: 'No se guarda: se ablanda. La salsa rosada dura 3 días en la nevera.' });

  add('galletas', { portions: 8, yield: '16 galletas', level: 1, tools: ['Tazón grande', 'Batidor de mano', 'Bandeja de horno', 'Papel de hornear', 'Rejilla'], alerg: ['gluten', 'leche', 'huevo', 'soya (chocolate)'],
    parts: [{ name: '', items: [i(150, 'g', 'mantequilla sin sal, muy blanda', '⅔ de taza'), i(200, 'g', 'azúcar morena', '1 taza, casi llena y apretada'), i(1, 'unidad', 'huevo', '1 huevo'), i(10, 'ml', 'vainilla', '2 cucharaditas'), i(240, 'g', 'harina de trigo', '2 tazas'), i(4, 'g', 'bicarbonato', '¾ de cucharadita', 'no es lo mismo que polvo de hornear'), i(3, 'g', 'sal', '½ cucharadita'), i(200, 'g', 'chips de chocolate', '1¼ tazas')] }],
    steps: [
      p('Saca la mantequilla de la nevera una hora antes. Bátela con el azúcar morena.', 3, 'Crema de color café claro, sin pedazos de mantequilla.'),
      p('Agrega el huevo y la vainilla. Bate otra vez.', 1, 'La crema se ve más clara y brillante.'),
      p('Echa la harina, el bicarbonato y la sal. Revuelve con una cuchara solo hasta que no veas harina.', 2, 'Masa blanda que se puede coger con la mano.'),
      p('Agrega los chips de chocolate y revuelve dos o tres vueltas.', 1, 'Están repartidos por toda la masa.'),
      w('Tapa la masa y llévala a la nevera.', 30, 'Está firme. Así las galletas no se riegan tanto.'),
      c('Precalienta el horno a 180 °C (350 °F) y pon papel de hornear en la bandeja.', 12, 'El horno avisa, o el termómetro marca 180.'),
      p('Haz 16 bolas de 50 g, del tamaño de una bola de ping-pong grande. Sepáralas 5 cm entre sí.', 5, 'Caben unas 8 por bandeja.'),
      c('Hornea por bandejas, en la mitad del horno, de 11 a 13 minutos.', 24, 'Bordes dorados y centro todavía pálido y blando. Parecen crudas: es justo ahí.'),
      w('Déjalas quietas en la bandeja antes de pasarlas a la rejilla.', 10, 'Ya se levantan sin doblarse.')],
    tips: ['Se endurecen al enfriarse. Si las dejas hasta que se vean listas, quedan tiesas.'], safe: ['No se come la masa cruda: lleva huevo y harina sin cocinar.'], keep: '5 días en un frasco cerrado. Las bolas crudas, 2 meses en el congelador; se hornean congeladas con 2 minutos más.' });

  add('frijoles', { portions: 4, yield: '4 platos', level: 3, tools: ['Olla a presión u olla grande con tapa', 'Olla mediana con tapa', '2 sartenes', 'Cuchara de palo'], alerg: [],
    parts: [{ name: 'Los frijoles', items: [i(300, 'g', 'frijoles cargamanto secos', '1½ tazas'), i(1200, 'ml', 'agua para los frijoles', '5 tazas'), i(9, 'g', 'sal para los frijoles', '1½ cucharaditas')] },
      { name: 'El hogao', items: [i(250, 'g', 'tomates maduros', '2 medianos'), i(60, 'g', 'cebolla larga', '3 tallos'), i(6, 'g', 'ajo', '2 dientes'), i(30, 'ml', 'aceite para el hogao', '2 cucharadas'), i(1, 'g', 'comino molido', '½ cucharadita')] },
      { name: 'El arroz', items: [i(300, 'g', 'arroz blanco', '1½ tazas'), i(630, 'ml', 'agua para el arroz', '2½ tazas y 2 cucharadas'), i(15, 'ml', 'aceite para el arroz', '1 cucharada'), i(5, 'g', 'sal para el arroz', '¾ de cucharadita')] },
      { name: 'La carne y lo demás', items: [i(480, 'g', 'filetes delgados de res', '4 filetes'), i(3, 'g', 'sal para la carne', '½ cucharadita'), i(15, 'ml', 'aceite para la carne', '1 cucharada'), i(2, 'unidad', 'plátanos muy maduros', '2 plátanos', 'con la cáscara casi negra'), i(120, 'ml', 'aceite para las tajadas', '½ taza'), i(1, 'unidad', 'aguacate', '1 aguacate')] }],
    steps: [
      w('La noche anterior, lava los frijoles y déjalos en un tazón con mucha agua, que los cubra unos 5 cm.', 600, 'Al otro día están casi el doble de grandes.'),
      p('Bota esa agua y enjuágalos. Pásalos a la olla con el agua para los frijoles.', 2, 'El agua los cubre unos 3 cm.'),
      c('En olla a presión: cuenta 35 minutos desde que empiece a pitar, a fuego medio bajo. En olla normal: 30 minutos hirviendo fuerte, y luego tapada y a fuego bajo 1½ horas más, con más agua si hace falta.', 45, 'Aplastas un frijol entre los dedos y se deshace como puré.'),
      w('Apaga y espera a que la olla bote sola toda la presión antes de abrirla.', 15, 'La válvula bajó y ya no sale nada de vapor. Antes de eso no se abre.'),
      p('Pica muy chiquito los tomates, la cebolla larga y el ajo.', 6, 'Todo en cuadritos.'),
      c('Haz el hogao: calienta su aceite a fuego medio y cocina el tomate, la cebolla larga, el ajo y el comino, revolviendo.', 15, 'El tomate se deshizo y la salsa está espesa.'),
      c('Echa el hogao y la sal a los frijoles. Aplasta unos cuantos contra la olla y cocina destapado, a fuego bajo.', 25, 'El caldo está espeso y cubre la cuchara.'),
      c('Mientras tanto, el arroz: calienta su aceite en la otra olla, dora el arroz un minuto y agrega el agua y la sal del arroz. Deja que hierva.', 6, 'Se ven huequitos en la superficie y casi no hay agua arriba.'),
      c('Tapa el arroz y baja el fuego al mínimo. No lo destapes.', 18, 'Está seco y suelto.'),
      p('Pela los plátanos y córtalos en tajadas largas, de 1 cm.', 3, 'Tajadas parejas.'),
      c('Calienta el aceite para las tajadas a fuego medio y fríelas unos 2 minutos por cada lado.', 8, 'Bien doradas, con los bordes cafés. Pásalas a papel de cocina.'),
      c('Seca los filetes, ponles la sal de la carne y ásalos en un sartén bien caliente con su aceite, 2 o 3 minutos por cada lado.', 6, 'Dorados por fuera; el centro llega a 63 °C.'),
      w('Deja reposar la carne en un plato.', 3, 'El jugo se queda adentro cuando la cortas.'),
      p('Sirve los frijoles, el arroz, la carne, las tajadas y una rebanada de aguacate para cada plato.', 4, 'El aguacate se abre a último momento, para que no se ponga negro.')],
    tips: ['Los frijoles de un día para otro saben mejor. Hazlos la víspera y ese día solo te quedan el arroz, la carne y las tajadas.', 'La sal va al final, cuando ya están blandos.'],
    safe: ['Los frijoles secos nunca se comen a medio cocinar: crudos o duros tienen una sustancia que hace daño y que solo se va con remojo de mínimo 5 horas, botando esa agua, y con 30 minutos hirviendo a borbotones (o en la olla a presión). No sirve hacerlos crudos en olla de cocción lenta.', 'Olla a presión: no la llenes más de la mitad con frijoles y agua, y no la abras a la fuerza.', OIL, FIRE],
    keep: 'Los frijoles, 3 días en la nevera o 3 meses en el congelador. El arroz, a la nevera antes de una hora y máximo 24 horas.' });

  add('tacos', { portions: 2, yield: '6 tacos', level: 1, tools: ['Sartén pesado o plancha', 'Tabla y cuchillo', 'Trapo limpio para las tortillas', 'Pinzas'], alerg: ['leche (queso)'],
    parts: [{ name: 'La carne', items: [i(350, 'g', 'carne de res para asar, en un trozo delgado', '1 trozo', 'entraña, falda delgada o punta de anca'), i(30, 'ml', 'jugo de limón para la carne', '2 cucharadas'), i(30, 'ml', 'aceite', '2 cucharadas'), i(6, 'g', 'ajo', '2 dientes'), i(1, 'g', 'comino molido', '½ cucharadita'), i(4.5, 'g', 'sal', '¾ de cucharadita')] },
      { name: 'Para armarlos', items: [i(6, 'unidad', 'tortillas de maíz', '6 tortillas'), i(60, 'g', 'cebolla cabezona blanca', '½ cebolla'), i(15, 'g', 'cilantro', '1 manojito'), i(1, 'unidad', 'aguacate', '1 aguacate'), i(60, 'g', 'queso fresco rallado', '½ taza'), i(1, 'unidad', 'limón para servir', '1 limón')] }],
    steps: [
      p('Pica el ajo. Mézclalo con el jugo de limón para la carne, el aceite, el comino y la sal. Unta la carne por todos lados.', 5, 'La carne está cubierta por completo.'),
      w('Tápala y llévala a la nevera. Puede quedarse hasta 8 horas.', 60, 'Más tiempo no: el limón la ablanda demasiado.'),
      p('Pica muy chiquitos la cebolla cabezona y el cilantro, y mézclalos.', 4, 'Un picadito verde y blanco.'),
      c('Calienta el sartén a fuego alto. Escurre la carne.', 3, 'El sartén echa un poquito de humo.'),
      c('Pon la carne, con el fuego todavía alto, y no la muevas: 3 o 4 minutos por cada lado.', 8, 'Costra oscura por fuera. En el centro, 63 °C.'),
      w('Pásala a la tabla y déjala reposar.', 5, 'Al cortarla casi no suelta jugo.'),
      c('Calienta las tortillas en el sartén, 30 segundos por lado, y envuélvelas en el trapo.', 6, 'Se doblan sin partirse.'),
      p('Corta la carne en cubitos. Parte el aguacate en rebanadas.', 4, 'Cortada en contra de las hebras: así queda blanda.'),
      p('Reparte la carne en las 6 tortillas. Encima, la cebolla con cilantro, el aguacate y el queso. Exprime el limón al servir.', 3, 'Cada taco se puede cerrar con la mano.')],
    tips: ['Compra tortillas de maíz del supermercado y caliéntalas siempre: frías se rompen.'], safe: ['63 °C y 3 minutos de reposo es lo que se recomienda para la carne de res entera. Bota lo que quede del adobo crudo.'], keep: 'La carne cocida, 3 días en la nevera. Los tacos se arman al momento.' });

  add('hamburguesa', { portions: 2, yield: '2 hamburguesas con papas', level: 2, tools: [...FRYTOOLS, 'Sartén pesado con tapa', 'Espátula'], alerg: ['gluten', 'leche', 'según el pan: huevo o ajonjolí'],
    parts: [fries(500), { name: 'La hamburguesa', items: [i(300, 'g', 'carne molida de res con algo de grasa (20 %)', '2 puñados grandes'), i(3, 'g', 'sal para la carne', '½ cucharadita'), i(0.5, 'g', 'pimienta', '¼ de cucharadita'), i(15, 'ml', 'aceite para el sartén', '1 cucharada'), i(40, 'g', 'queso en tajadas', '2 tajadas'), i(2, 'unidad', 'panes de hamburguesa', '2 panes'), i(14, 'g', 'mantequilla', '1 cucharada'), i(1, 'unidad', 'tomate', '1 tomate'), i(40, 'g', 'lechuga', '4 hojas')] }],
    steps: [...friesPrep,
      p('Divide la carne molida en 2 partes. Haz tortas de 1,5 cm de alto, un poco más anchas que el pan, sin apretarlas mucho. Húndeles el centro con el dedo.', 4, 'El hueco del centro evita que se inflen.'),
      p('Lava la lechuga y sécala. Corta el tomate en rodajas.', 3, 'La lechuga seca no moja el pan.'),
      ...friesOne,
      c('Unta los panes con la mantequilla y tuéstalos boca abajo en el sartén, a fuego medio.', 2, 'Dorados por dentro.'),
      ...friesTwo,
      p('Apaga el aceite y déjalo quieto hasta que se enfríe. Guarda las papas en el horno a 90 °C, sin tapar, mientras haces la carne.', 1, 'Siguen calientes y secas.'),
      p('Ponles la sal de la carne y la pimienta a las tortas, por los dos lados, justo antes de cocinarlas.', 1, 'Si se salan antes, quedan duras.'),
      c('Calienta el sartén con su aceite a fuego medio alto. Cocina las tortas 4 minutos sin aplastarlas.', 6, 'Se despegan solas y tienen costra café.'),
      c('Voltéalas, ponles el queso y tapa el sartén 3 o 4 minutos más.', 4, 'El queso se derritió y el centro marca 71 °C.'),
      p('Arma: pan, lechuga, carne con queso, tomate y la otra tapa del pan. Las papas al lado.', 2, 'La lechuga abajo protege el pan del jugo.')],
    tips: ['No aplastes la carne en el sartén: se le va todo el jugo.', 'Todo lo frito va primero y la carne al final: así nunca cuidas aceite caliente y carne a la vez.'], safe: [GROUND, OIL, FIRE, TERMO], keep: 'Las tortas crudas, 1 día en la nevera o 3 meses en el congelador, separadas con papel.' });

  add('cupcakes', { portions: 12, yield: '12 cupcakes', level: 2, tools: ['Molde para 12 cupcakes y 12 capacillos', 'Batidora eléctrica (o batidor de mano y paciencia)', '2 tazones', 'Manga pastelera o una bolsa con la punta cortada'], alerg: ['gluten', 'leche', 'huevo'],
    parts: [{ name: 'La masa', items: [i(180, 'g', 'harina de trigo', '1½ tazas'), i(6, 'g', 'polvo de hornear', '1½ cucharaditas'), i(1.5, 'g', 'sal', '¼ de cucharadita'), i(115, 'g', 'mantequilla sin sal, blanda', '½ taza'), i(200, 'g', 'azúcar', '1 taza'), i(2, 'unidad', 'huevos', '2 huevos', 'a temperatura ambiente'), i(10, 'ml', 'vainilla', '2 cucharaditas'), i(120, 'ml', 'leche', '½ taza')] },
      { name: 'La crema', items: [i(150, 'g', 'mantequilla sin sal para la crema, blanda', '⅔ de taza'), i(300, 'g', 'azúcar pulverizada', '2½ tazas'), i(30, 'ml', 'leche para la crema', '2 cucharadas'), i(1, 'unidad', 'colorante de alimentos', 'unas gotas', 'si quieres'), i(20, 'g', 'chispitas', '2 cucharadas')] }],
    steps: [
      c('Precalienta el horno a 180 °C (350 °F). Pon los capacillos en el molde.', 12, 'El horno ya llegó a 180.'),
      p('Mezcla la harina, el polvo de hornear y la sal en un tazón.', 1, 'Sin grumos.'),
      p('En el otro tazón bate la mantequilla de la masa con el azúcar.', 4, 'Se pone casi blanca y esponjosa.'),
      p('Agrega los huevos, uno por uno, y la vainilla. Bate entre uno y otro.', 2, 'Crema lisa. Si se ve cortada, no importa: con la harina se arregla.'),
      p('Echa la mitad de la harina, luego la leche y luego el resto. Mezcla a velocidad baja.', 2, 'Para apenas desaparezca la harina.'),
      p('Llena los capacillos hasta las dos terceras partes, unos 60 g cada uno.', 5, 'Todos iguales, para que se horneen a la vez.'),
      c('Hornéalos en la mitad del horno, 18 a 20 minutos. No abras antes de los 15.', 19, 'Un palillo en el centro sale limpio, y al tocarlos vuelven a subir.'),
      w('Sácalos del molde a los 5 minutos y déjalos enfriar por completo.', 60, 'Nada tibios: la crema se derrite sobre un cupcake caliente.'),
      p('Para la crema, bate la mantequilla para la crema sola. Agrega el azúcar pulverizada en tres partes, la leche para la crema y el colorante.', 7, 'Suave, y se queda en la cuchara al voltearla.'),
      p('Pásala a la manga y haz un remolino en cada uno, de afuera hacia adentro. Ponles las chispitas.', 8, 'Las chispitas se pegan mientras la crema está fresca.')],
    tips: ['Si la crema queda muy blanda, 10 minutos de nevera y la vuelves a batir. Si queda dura, una cucharadita de leche.'], safe: ['No se prueba la masa cruda: lleva huevo y harina sin cocinar.'], keep: '2 días tapados en un lugar fresco, o 4 en la nevera. Sácalos media hora antes de comerlos.' });

  add('empanadas', { portions: 4, yield: '12 empanadas', level: 3, tools: [...FRYTOOLS, 'Olla mediana', 'Sartén', 'Plástico de cocina', 'Rodillo o un plato pesado', 'Taza de 12 cm para cortar'], alerg: [],
    parts: [{ name: 'La masa', items: [i(225, 'g', 'harina de maíz amarilla precocida', '1½ tazas'), i(420, 'ml', 'agua tibia', '1¾ tazas'), i(15, 'ml', 'aceite para la masa', '1 cucharada'), i(3, 'g', 'sal para la masa', '½ cucharadita'), i(1, 'g', 'color (o cúrcuma)', '½ cucharadita')] },
      { name: 'El guiso', items: [i(200, 'g', 'papa criolla', '6 pequeñas'), i(200, 'g', 'carne molida de res', '1 taza, apretada'), i(75, 'g', 'cebolla cabezona', '½ cebolla'), i(120, 'g', 'tomate', '1 tomate'), i(6, 'g', 'ajo', '2 dientes'), i(1, 'g', 'comino molido', '½ cucharadita'), i(4.5, 'g', 'sal para el guiso', '¾ de cucharadita'), i(15, 'ml', 'aceite para el guiso', '1 cucharada')] },
      { name: 'El ají', items: [i(20, 'g', 'cebolla larga', '1 tallo'), i(10, 'g', 'cilantro', '3 cucharadas, picado'), i(1, 'unidad', 'ají picante', '1 pequeño'), i(60, 'ml', 'vinagre blanco', '4 cucharadas'), i(30, 'ml', 'agua para el ají', '2 cucharadas'), i(15, 'ml', 'jugo de limón', '1 cucharada'), i(1.5, 'g', 'sal para el ají', '¼ de cucharadita')] },
      { name: 'Para freír', items: [i(1000, 'ml', 'aceite para freír', '1 litro')] }],
    steps: [
      p('Primero el ají, para que tome sabor: pica muy chiquitos la cebolla larga, el cilantro y el ají picante. Mézclalos con el vinagre, el agua para el ají, el jugo de limón y su sal.', 6, 'Todo flota en el líquido. Guárdalo en la nevera. Lávate bien las manos después del picante.'),
      p('Pela las papas criollas y pártelas en cubitos de 1 cm. Pica la cebolla cabezona, el tomate y el ajo.', 10, 'Todo pequeño: un pedazo grande rompe la masa.'),
      c('Cocina las papas en agua que las cubra, a fuego medio.', 15, 'Entra un tenedor sin esfuerzo. Escúrrelas.'),
      c('En el sartén, con el aceite para el guiso y a fuego medio, cocina la cebolla cabezona 5 minutos. Agrega el ajo, el tomate y el comino.', 12, 'El tomate se deshizo.'),
      c('Echa la carne molida y la sal del guiso, a fuego medio. Desbarátala con la cuchara.', 10, 'No queda nada rosado y ya casi no hay líquido.'),
      p('Agrega las papas y aplástalas un poco al revolver.', 2, 'Relleno húmedo pero no aguado: al hacer una bolita, se sostiene.'),
      w('Deja enfriar el guiso.', 20, 'Está tibio. Caliente, ablanda la masa.'),
      p('Mezcla en un tazón la harina de maíz, la sal de la masa y el color. Agrega el agua tibia y el aceite para la masa. Amasa.', 5, 'Suave y sin grietas. Si se agrieta, una cucharada más de agua; si se pega, una de harina.'),
      w('Tápala con un trapo húmedo.', 15, 'La masa está más firme.'),
      p('Haz 12 bolas de 55 g. Aplasta cada una entre dos plásticos y córtala con la taza.', 14, 'Círculos de 12 cm, de unos 4 mm de grosor.'),
      p('Pon 2 cucharadas de guiso en la mitad, dobla usando el plástico y presiona todo el borde con los dedos.', 12, 'No se ve relleno ni quedan rendijas.'),
      c('Calienta el aceite para freír a 180 °C, a fuego medio alto.', 8, 'Un pedacito de masa sube enseguida con burbujas.'),
      c('Fríe 3 o 4 a la vez, a fuego medio, 2 minutos por cada lado. Deja que el aceite vuelva a 180 °C entre tanda y tanda.', 14, 'Doradas y crocantes. Pásalas a la rejilla.'),
      w('Espera un poco antes de morderlas.', 5, 'El relleno sale hirviendo. Sírvelas con el ají.')],
    tips: ['Se pueden dejar armadas y congelarlas. Se fríen congeladas, a 170 °C y con 2 minutos más.'], safe: [GROUND, 'Si una empanada quedó abierta, no la frías: el relleno mojado hace saltar el aceite.', OIL, FIRE], keep: 'Fritas, 2 días en la nevera; se calientan en el horno. Crudas, 2 meses en el congelador. El ají, 4 días en la nevera.' });

  add('pizza', { portions: 4, yield: '2 pizzas de 28 a 30 cm', level: 2, tools: ['Tazón grande', 'Bandeja de horno', 'Papel de hornear', 'Rodillo, si no quieres hacerlo con las manos'], alerg: ['gluten', 'leche'],
    parts: [{ name: 'La masa', items: [i(360, 'g', 'harina de trigo', '3 tazas'), i(4.5, 'g', 'levadura seca instantánea', '1½ cucharaditas'), i(4, 'g', 'azúcar', '1 cucharadita'), i(9, 'g', 'sal', '1½ cucharaditas'), i(230, 'ml', 'agua tibia', '1 taza, menos 2 cucharaditas'), i(15, 'ml', 'aceite de oliva', '1 cucharada')] },
      { name: 'Encima', items: [i(120, 'ml', 'salsa de tomate para pizza', '½ taza', 'de tomate triturado, no kétchup'), i(260, 'g', 'queso mozzarella rallado', '2⅓ tazas'), i(80, 'g', 'pepperoni', 'unas 40 rodajas pequeñas'), i(10, 'g', 'albahaca fresca', '1 puñado de hojas')] }],
    steps: [
      p('Mezcla la harina, la levadura, el azúcar y la sal. Agrega el agua tibia y el aceite de oliva.', 3, 'El agua se siente tibia en la muñeca, como para un bebé. Si quema, mata la levadura.'),
      p('Amasa sobre la mesa con un poquito de harina: empuja con la palma, dobla y gira.', 9, 'Lisa y elástica: la hundes con el dedo y vuelve.'),
      w('Ponla en el tazón untado de aceite, tápala y déjala en un sitio tibio.', 75, 'Está del doble de grande.'),
      c('Precalienta el horno a 230 °C (450 °F), con la bandeja adentro.', 25, 'Horno y bandeja muy calientes. Ese es el secreto.'),
      p('Divide la masa en 2 bolas y aplástalas para sacarles el aire. Estira cada una sobre papel de hornear, del centro hacia afuera.', 8, 'Círculos de unos 28 a 30 cm. Si la masa se encoge, espera 5 minutos y sigue.'),
      p('Reparte la salsa de tomate con la cuchara, dejando un borde libre de 2 cm. Luego el queso mozzarella y el pepperoni.', 4, 'Capa delgada: con mucha salsa, la masa queda cruda.'),
      c('Pasa la pizza con el papel a la bandeja caliente, con guantes. Hornea una a la vez, de 10 a 14 minutos.', 25, 'Borde bien dorado, queso burbujeando y la base café por debajo.'),
      w('Déjala quieta un momento y ponle la albahaca.', 3, 'El queso ya no se resbala al cortar.')],
    tips: ['La levadura vieja no sube. Para probarla: con agua tibia y azúcar debe hacer espuma en 10 minutos.', 'La masa puede crecer despacio en la nevera de un día para otro. Sabe aún mejor.'], safe: ['El papel de hornear aguanta casi siempre entre 215 y 230 °C: mira la caja. Si el tuyo aguanta menos, hornea la pizza en una bandeja untada de aceite, sin papel. Recorta el papel que sobre, para que no toque las resistencias ni la llama.'], keep: '3 días en la nevera. Se calienta en sartén, tapada, y la base vuelve a quedar crocante.' });

  add('sancocho', { portions: 4, yield: '4 platos hondos bien llenos', level: 2, tools: ['Olla muy grande, de 5 litros o más', 'Cuchillo y tabla', 'Espumadera'], alerg: [],
    parts: [{ name: '', items: [i(1000, 'g', 'pollo en presas, con hueso', '6 a 8 presas'), i(2500, 'ml', 'agua', '10½ tazas'), i(1, 'unidad', 'plátano verde', '1 plátano'), i(2, 'unidad', 'mazorcas', '2 mazorcas'), i(500, 'g', 'papas pastusas', '4 medianas'), i(400, 'g', 'yuca', '1 trozo grande', 'fresca o congelada'), i(60, 'g', 'cebolla larga', '3 tallos'), i(9, 'g', 'ajo', '3 dientes'), i(15, 'g', 'cilantro', '1 manojito'), i(1, 'g', 'comino molido', '½ cucharadita'), i(15, 'g', 'sal', '2½ cucharaditas')] }],
    steps: [
      p('Pon en la olla el pollo, el agua, los tallos de cebolla larga enteros, el ajo machacado, el comino y la sal.', 5, 'El agua cubre el pollo.'),
      c('Llévala a fuego alto hasta que hierva. Quita la espuma con la espumadera.', 15, 'El caldo se ve más claro.'),
      p('Parte cada mazorca en 3. Pela el plátano verde y quiébralo en trozos con la mano.', 5, 'El plátano quebrado espesa mejor el caldo.'),
      c('Agrega el plátano y las mazorcas. Tapa y cocina a fuego medio.', 30, 'El plátano ya no está blanco sino rosado oscuro.'),
      p('Pela las papas y pártelas en dos. Pela la yuca, quitándole también la capa rosada de debajo de la cáscara, y córtala en trozos.', 8, 'La yuca queda completamente blanca.'),
      c('Agrega las papas y la yuca. Sigue tapado a fuego medio.', 30, 'La yuca se abre y entra un tenedor sin esfuerzo.'),
      p('Saca los tallos de cebolla y la vena dura de la yuca. Prueba y ajusta la sal.', 2, 'El caldo está espeso y amarillo.'),
      p('Pica el cilantro, échalo y sirve.', 2, 'El cilantro va al final, para que no pierda el olor.')],
    tips: ['Con gallina de campo es más rico, pero ella sola necesita 1½ o 2 horas antes de echar lo demás.', 'Va muy bien con arroz blanco, aguacate y ají.'], safe: [CHICK, 'La yuca nunca se come cruda ni a medio cocinar: cruda tiene una sustancia tóxica que se va al pelarla y cocinarla bien.'], keep: '3 días en la nevera. Enfríalo pronto, en recipientes bajitos, y caliéntalo hasta que hierva.' });

  add('tres-leches', { portions: 12, yield: '1 molde de 23 × 33 cm', level: 2, tools: ['Molde de 23 × 33 cm', 'Batidora eléctrica', '3 tazones', 'Espátula', 'Tenedor'], alerg: ['gluten', 'leche', 'huevo'],
    parts: [{ name: 'El bizcocho', items: [i(120, 'g', 'harina de trigo', '1 taza'), i(6, 'g', 'polvo de hornear', '1½ cucharaditas'), i(1.5, 'g', 'sal', '¼ de cucharadita'), i(5, 'unidad', 'huevos', '5 huevos', 'a temperatura ambiente'), i(200, 'g', 'azúcar', '1 taza'), i(80, 'ml', 'leche entera', '⅓ de taza'), i(5, 'ml', 'vainilla', '1 cucharadita'), i(5, 'g', 'mantequilla para el molde', '1 cucharadita')] },
      { name: 'Las tres leches', items: [i(355, 'ml', 'leche evaporada', '1½ tazas'), i(255, 'g', 'leche condensada', '¾ de taza y 1 cucharada'), i(80, 'ml', 'crema de leche', '⅓ de taza')] },
      { name: 'Encima', items: [i(480, 'ml', 'crema de leche para batir, muy fría', '2 tazas', 'con 35 % de grasa. La normal de caja o de lata no sube'), i(25, 'g', 'azúcar para la crema', '2 cucharadas'), i(1, 'g', 'canela en polvo', '½ cucharadita')] }],
    steps: [
      c('Precalienta el horno a 175 °C (350 °F). Unta el molde con la mantequilla para el molde.', 12, 'El horno ya llegó.'),
      p('Rompe los huevos y separa las claras de las yemas, en dos tazones.', 4, 'Ni una gota de yema en las claras, o no suben.'),
      p('Mezcla la harina, el polvo de hornear y la sal en el tercer tazón.', 1, 'Sin grumos.'),
      p('Bate las yemas con ¾ de taza del azúcar. Agrega la leche entera y la vainilla.', 3, 'Se ponen espesas y amarillo muy claro.'),
      p('Lava y seca bien las aspas. Bate las claras hasta que hagan espuma blanda, echa el resto del azúcar y sigue.', 3, 'Levantas la batidora y el pico se queda parado.'),
      p('Mezcla la harina con las yemas. Luego incorpora las claras con la espátula, de abajo hacia arriba, sin prisa.', 4, 'Ya no hay rayas blancas y la mezcla sigue llena de aire.'),
      c('Échala al molde, empareja y hornea de 28 a 33 minutos.', 30, 'Dorado, y un palillo en el centro sale limpio.'),
      w('Déjalo enfriar en el molde.', 40, 'Está casi frío.'),
      p('Mezcla la leche evaporada, la leche condensada y los 80 ml de crema de leche. Pincha todo el bizcocho con el tenedor y báñalo muy despacio.', 5, 'Parece demasiada leche. No lo es: se la toma toda.'),
      w('Tápalo y llévalo a la nevera, mínimo 4 horas; de un día para otro es mejor.', 240, 'Ya no hay charcos en los bordes.'),
      p('Bate la crema de leche para batir con el azúcar para la crema. Cubre el pastel y échale la canela.', 5, 'Para cuando la crema guarda la marca de las aspas. Si sigues, se vuelve mantequilla.')],
    tips: ['Compra la crema que diga «para batir». Es lo único difícil de conseguir de esta receta.'], safe: ['Va siempre a la nevera: es pura leche.'], keep: '3 días en la nevera, tapado.' });

  add('sushi', { portions: 2, yield: '3 rollos, 24 pedazos', level: 3, tools: ROLLTOOLS, alerg: ['pescado', 'soya', 'gluten (salsa de soya)'],
    parts: [rice(200), { name: 'Los rollos', items: [i(3, 'unidad', 'hojas de alga nori', '3 hojas'), i(150, 'g', 'salmón para comer crudo, sin piel', '1 trozo', 'o ahumado'), i(1, 'unidad', 'aguacate', '½ grande o 1 pequeño'), i(100, 'g', 'pepino', '½ pepino')] },
      { name: 'Para servir', items: [i(60, 'ml', 'salsa de soya', '4 cucharadas')] }],
    steps: [...riceSteps(),
      p('Quítale las semillas al pepino y córtalo en tiras largas. Corta el aguacate y el salmón en tiras de 1 cm.', 8, 'Tiras tan largas como el alga, o que se puedan poner en fila.'),
      ...maki('Pon una fila de salmón, aguacate y pepino sobre el arroz, un poco más abajo de la mitad.', 3, 'la tercera parte del'), cut(8),
      p('Sírvelos con la salsa de soya.', 1, 'Se comen de una vez, antes de que el alga se ablande.')],
    tips: [KNIFE, 'El primer rollo queda feo. A todo el mundo le pasa, y sabe igual.'], safe: [RAW, RAW2, RICE], keep: 'No se guarda. Se come el mismo día.' });

  add('bandeja', { portions: 2, yield: '2 bandejas de verdad', level: 3, tools: ['Olla a presión u olla grande', 'Olla mediana con tapa', '2 sartenes, uno con tapa', 'Tabla y cuchillo'], alerg: ['huevo', 'según el chorizo: gluten, soya o leche'],
    parts: [{ name: 'Los frijoles', items: [i(200, 'g', 'frijoles cargamanto secos', '1 taza'), i(900, 'ml', 'agua para los frijoles', '3¾ tazas'), i(6, 'g', 'sal para los frijoles', '1 cucharadita')] },
      { name: 'El hogao, para los frijoles y la carne', items: [i(250, 'g', 'tomates maduros', '2 medianos'), i(60, 'g', 'cebolla larga', '3 tallos'), i(6, 'g', 'ajo', '2 dientes'), i(30, 'ml', 'aceite para el hogao', '2 cucharadas'), i(1, 'g', 'comino molido', '½ cucharadita')] },
      { name: 'El arroz', items: [i(150, 'g', 'arroz blanco', '¾ de taza'), i(315, 'ml', 'agua para el arroz', '1⅓ tazas'), i(10, 'ml', 'aceite para el arroz', '2 cucharaditas'), i(3, 'g', 'sal para el arroz', '½ cucharadita')] },
      { name: 'La bandeja', items: [i(300, 'g', 'tocino carnudo con piel, para chicharrón', '2 tiras'), i(1, 'g', 'bicarbonato', '1 pizca grande'), i(240, 'ml', 'agua para el chicharrón', '1 taza'), i(200, 'g', 'carne molida de res', '1 taza, apretada'), i(4, 'g', 'sal para las carnes', '⅔ de cucharadita'), i(2, 'unidad', 'chorizos frescos', '2 chorizos'), i(1, 'unidad', 'plátano muy maduro', '1 plátano'), i(90, 'ml', 'aceite para freír', '6 cucharadas'), i(2, 'unidad', 'huevos', '2 huevos'), i(1, 'unidad', 'aguacate', '1 aguacate'), i(2, 'unidad', 'arepas pequeñas', '2 arepas')] }],
    steps: [
      w('La noche anterior, deja los frijoles en mucha agua.', 600, 'Al otro día están casi el doble de grandes.'),
      p('Bota esa agua, enjuágalos y pásalos a la olla con el agua para los frijoles.', 2, 'El agua los cubre unos 3 cm.'),
      c('A presión, 35 minutos desde que pite. En olla normal, 30 minutos hirviendo fuerte y luego 1½ horas más a fuego bajo, tapada.', 45, 'Un frijol se deshace entre los dedos.'),
      w('Espera a que la olla bote sola la presión.', 15, 'La válvula bajó y no sale vapor.'),
      p('Pica los tomates, la cebolla larga y el ajo.', 6, 'Todo pequeño.'),
      c('Haz el hogao con su aceite y el comino, a fuego medio.', 15, 'Salsa espesa.'),
      c('Echa la mitad del hogao y la sal a los frijoles. Cocina destapado, a fuego bajo.', 25, 'El caldo está espeso.'),
      c('Mientras tanto, el chicharrón: hazle cortes a la carne sin llegar a la piel y frótala con el bicarbonato y la mitad de la sal para las carnes. Ponla en un sartén con el agua para el chicharrón, a fuego medio bajo.', 30, 'El agua se secó y quedó solo la grasa.'),
      c('Súbele a fuego medio y dale vueltas en su propia grasa. Tapa a medias, porque salta.', 20, 'Dorado, y la piel suena dura al golpearla.'),
      c('El arroz: dora el arroz un minuto en su aceite, agrega el agua y la sal del arroz, deja que hierva, tapa y baja al mínimo.', 24, 'Seco y suelto.'),
      c('Pon los chorizos en el otro sartén con un dedo de agua, tapados, a fuego medio, 8 minutos. Destápalos, deja que se seque el agua y dóralos.', 14, 'Dorados por fuera; en el centro, 71 °C y nada rosado.'),
      c('En ese sartén, a fuego medio, cocina la carne molida con el resto de la sal, desbaratándola. Agrega el resto del hogao.', 10, 'Seca, suelta y sin nada rosado.'),
      c('Pela el plátano y córtalo en tajadas de 1 cm. Fríelas en el aceite para freír, a fuego medio, 2 minutos por cada lado.', 6, 'Bien doradas.'),
      c('En el mismo aceite, a fuego medio, fríe los huevos. Acércalos bastante antes de soltarlos.', 3, 'La clara está blanca por completo.'),
      c('Calienta las arepas en un sartén seco, a fuego medio.', 4, 'Tostadas por los dos lados.'),
      p('Sirve todo en cada bandeja, con medio aguacate.', 5, 'No se ve el plato. Así es.')],
    tips: ['Los frijoles, el hogao y la carne molida se pueden dejar hechos la víspera. Ese día es mucho más fácil.', 'Las arepas pueden ser compradas, o las de este mismo recetario.'], safe: [GROUND, 'Con la yema líquida el huevo no está cocido del todo: para embarazadas, niños pequeños o personas con defensas bajas, que quede firme.', 'Los frijoles secos se remojan mínimo 5 horas, se bota esa agua y se hierven a borbotones 30 minutos (o van en olla a presión): a medio cocinar hacen daño. No los hagas crudos en olla de cocción lenta.', OIL, FIRE], keep: 'Frijoles y carne molida, 3 días en la nevera. El chicharrón se come recién hecho.' });

  add('picada', { portions: 2, yield: '1 tabla grande', level: 2, tools: ['2 sartenes, uno con tapa', 'Olla mediana', 'Tazón', '2 tablas: una para lo crudo y otra para servir'], alerg: ['según el embutido: gluten, soya o leche'],
    parts: [{ name: 'Lo de la tabla', items: [i(150, 'g', 'carne de res para asar', '1 filete grueso'), i(150, 'g', 'pechuga de pollo', '½ pechuga'), i(4, 'g', 'sal para las carnes', '⅔ de cucharadita'), i(100, 'g', 'chorizo fresco', '1 chorizo'), i(100, 'g', 'morcilla', '1 morcilla', 'de las que ya vienen cocidas'), i(250, 'g', 'papa criolla', '8 pequeñas'), i(1, 'unidad', 'mazorca', '1 mazorca'), i(45, 'ml', 'aceite', '3 cucharadas'), i(60, 'g', 'nachos', '2 puñados'), i(3, 'g', 'sal gruesa', '½ cucharadita')] },
      { name: 'El guacamole', items: [i(1, 'unidad', 'aguacate maduro', '1 aguacate'), i(15, 'g', 'cebolla roja', '1½ cucharadas, picada'), i(5, 'g', 'cilantro', '1½ cucharadas, picado'), i(15, 'ml', 'jugo de limón', '1 cucharada'), i(1.5, 'g', 'sal para el guacamole', '¼ de cucharadita')] },
      { name: 'Para mojar', items: [i(60, 'ml', 'ají', '4 cucharadas', 'el de las empanadas, o comprado')] }],
    steps: [
      p('Lava muy bien las papas criollas y déjales la cáscara. Parte la mazorca en 4 rodajas.', 4, 'Sin tierra.'),
      c('Cocina las papas y la mazorca en agua hirviendo, a fuego medio.', 15, 'Entra un tenedor en la papa, sin que se deshaga. Escúrrelas y sécalas.'),
      p('En la tabla de lo crudo, corta la carne de res y luego la pechuga en cubos de 3 cm. Ponles la sal para las carnes.', 6, 'Cubos iguales. Lava tabla, cuchillo y manos.'),
      c('Cocina el chorizo tapado con un dedo de agua, a fuego medio, 8 minutos. Destápalo, deja que se seque el agua y dóralo.', 14, 'En el centro, 71 °C y nada rosado.'),
      c('En ese sartén, a fuego medio bajo, dora la morcilla por todos lados.', 8, 'Caliente hasta el centro. Despacio, para que no se reviente.'),
      c('En el otro sartén, con 1 cucharada de aceite, cocina el pollo a fuego medio alto.', 8, 'Dorado, y blanco por dentro: 74 °C.'),
      c('Saca el pollo. Con otra cucharada de aceite, dora la carne de res a fuego alto.', 5, 'Dorada por fuera; 63 °C en el centro.'),
      c('Con el último aceite, dora las papas y la mazorca a fuego medio.', 7, 'La cáscara de la papa cruje.'),
      p('Para el guacamole, aplasta el aguacate con un tenedor. Agrega la cebolla roja, el cilantro, el jugo de limón y su sal.', 4, 'Con algunos pedacitos enteros.'),
      p('Corta el chorizo y la morcilla en rodajas. Arma todo en la tabla limpia, con los nachos, el guacamole y el ají. Al final, la sal gruesa sobre las papas.', 5, 'Todo caliente y al alcance de los dos.')],
    tips: ['Lo que ya esté listo espera en el horno a 90 °C, tapado.'], safe: [CHICK, 'Nunca vuelvas a poner la carne cocida en la tabla donde estuvo cruda.'], keep: 'Las carnes, 3 días en la nevera. El guacamole se come el mismo día.' });

  add('cebolla', { portions: 2, yield: '2 hamburguesas sin pan, con papas', level: 2, tools: [...FRYTOOLS, 'Sartén ancho y pesado con tapa', 'Palillos de madera', 'Espátula ancha'], alerg: ['leche', 'huevo (mayonesa)', 'mostaza, según el pepinillo'],
    parts: [fries(500), { name: 'La cebolla, que hace de pan', items: [i(300, 'g', 'cebolla cabezona grande', '1 muy grande'), i(15, 'ml', 'aceite para la cebolla', '1 cucharada'), i(1, 'g', 'sal para la cebolla', '1 pizca')] },
      { name: 'La carne', items: [i(300, 'g', 'carne molida de res con algo de grasa (20 %)', '2 puñados grandes'), i(3, 'g', 'sal para la carne', '½ cucharadita'), i(0.5, 'g', 'pimienta', '¼ de cucharadita'), i(80, 'g', 'queso americano o cheddar', '4 tajadas'), i(1, 'unidad', 'tomate', '1 tomate'), i(40, 'g', 'lechuga', '4 hojas')] },
      { name: 'La salsa', items: [i(42, 'g', 'mayonesa', '3 cucharadas'), i(25, 'g', 'salsa de tomate (kétchup)', '1½ cucharadas'), i(15, 'g', 'pepinillo picado', '1 cucharada'), i(3, 'ml', 'vinagre', '½ cucharadita')] }],
    steps: [...friesPrep,
      p('Mezcla la mayonesa, la salsa de tomate, el pepinillo y el vinagre.', 2, 'Salsa rosada con pedacitos verdes. A la nevera.'),
      p('Pela la cebolla y córtala por el medio en 4 rodajas de 1,5 cm. Atraviesa cada una de lado a lado con un palillo.', 4, 'Los aros no se separan al levantarla.'),
      p('Divide la carne molida en 4 bolas de 75 g y aplánalas entre dos papeles, delgaditas, del ancho de la cebolla.', 4, 'Un poco más anchas que la cebolla, porque se encogen.'),
      ...friesOne,
      c('Calienta el sartén a fuego medio con el aceite para la cebolla. Pon las rodajas, échales su sal, tapa y cocina 5 minutos por cada lado.', 11, 'Bien doradas y blandas, pero todavía enteras. Sácalas y quítales los palillos.'),
      ...friesTwo,
      p('Apaga el aceite y déjalo quieto hasta que se enfríe. Guarda las papas en el horno a 90 °C, sin tapar, mientras haces la carne.', 1, 'Siguen calientes y secas.'),
      c('Vuelve a calentar el sartén, a fuego medio alto. Ponles la sal de la carne y la pimienta a las tortas y cocínalas 2 o 3 minutos.', 4, 'El borde está café.'),
      c('Voltéalas y ponles una tajada de queso a cada una. Dales 1 o 2 minutos más, a fuego medio alto.', 2, 'Queso derretido y el centro a 71 °C.'),
      p('Arma cada una: cebolla, carne con queso, otra carne con queso, tomate, lechuga, salsa y cebolla. Las papas al lado.', 3, 'Se come con servilleta, y con cuidado de que no quede ningún palillo.')],
    tips: ['La cebolla más grande y pareja que encuentres. Si las rodajas son delgadas, se desarman.'], safe: [GROUND, 'Cuenta los palillos: si pusiste 4, tienen que salir 4.', OIL, FIRE], keep: 'Se come de una vez.' });

  /* ======================================== SUSHI Y TEMPURA ======================================== */

  const soy = i(60, 'ml', 'salsa de soya para mojar', '4 cucharadas');
  const nori = n => i(n, 'unidad', 'hojas de alga nori', n + ' hojas');
  const oilFry = (n, home) => i(n, 'ml', 'aceite para freír', home, 'de girasol, canola o vegetal');
  const dip = { name: 'La salsa para mojar', items: [i(120, 'ml', 'caldo dashi', '½ taza', 'se vende en polvo; se prepara como diga el sobre'), i(30, 'ml', 'salsa de soya', '2 cucharadas'), i(30, 'ml', 'mirin', '2 cucharadas', 'vino dulce de arroz para cocinar')] };
  const dipStep = c('Pon en una ollita el dashi, la salsa de soya y el mirin. Déjalos hervir un minuto a fuego medio y apaga.', 3, 'Ya no huele a alcohol. Sírvela tibia.');
  const avoSlices = p('Parte el aguacate, pélalo y córtalo en tiras de 1 cm.', 3, 'Firmes: un aguacate muy maduro se vuelve puré dentro del rollo.');
  const SEA = 'crustáceos (camarón)';

  add('tempura-camaron', { portions: 2, yield: '12 camarones', level: 2, tools: [...FRYTOOLS, 'Tazón', 'Ollita'], alerg: [SEA, 'gluten', 'huevo', 'soya', 'pescado (dashi)'],
    parts: [{ name: 'Los camarones', items: [i(300, 'g', 'camarones grandes crudos', '12 camarones')] }, tempA, dip, { name: 'Para freír', items: [oilFry(1000, '4 tazas y 3 cucharadas')] }],
    steps: [shrimpPrep(12), dipStep, oil180, mixA,
      c('Pasa cada camarón por la harina para empolvar, sacúdelo y mételo en la masa agarrado de la cola. Bájalo despacio al aceite, alejándolo de ti. Fríe 3 o 4 a la vez, a 180 °C, 1 minuto por cada lado.', 12, 'La masa está crocante, apenas dorada, y el camarón se ve rosado y opaco por dentro.'),
      drain, p('Sírvelos de una vez con la salsa.', 1, 'Suenan al morderlos.')],
    tips: ['Agua con hielo, harina fría y pocas vueltas: ese es todo el secreto de la tempura.', 'Entre tanda y tanda saca las migas del aceite, para que no se quemen.', 'Si los camarones están congelados, déjalos en la nevera desde la noche anterior.'], safe: [SHRIMP, OIL, FIRE, TERMO], keep: 'No se guarda: se ablanda en minutos.' });

  add('tempura-verduras', { portions: 2, yield: '1 plato para compartir', level: 2, tools: [...FRYTOOLS, 'Tazón', 'Ollita', 'Cuchillo y tabla'], alerg: ['gluten', 'huevo', 'soya', 'pescado (dashi)'],
    parts: [{ name: 'Las verduras', items: [i(200, 'g', 'camote (batata)', '1 mediano'), i(150, 'g', 'ahuyama (calabaza)', '1 tajada'), i(120, 'g', 'brócoli', '8 ramitos'), i(100, 'g', 'cebolla cabezona', '1 pequeña')] }, tempA, dip, { name: 'Para freír', items: [oilFry(1000, '4 tazas y 3 cucharadas')] }],
    steps: [
      p('Lava el camote y córtalo en rodajas de medio centímetro. Pela la ahuyama y córtala igual.', 6, 'Rodajas parejas: las gruesas quedan crudas.'),
      p('Separa el brócoli en ramitos pequeños. Corta la cebolla en medias lunas gruesas y atraviésalas con un palillo. Seca todo muy bien.', 5, 'No queda ni una gota de agua.'),
      dipStep, c('Calienta el aceite a 170 °C, a fuego medio.', 8, 'Una gota de masa baja hasta el fondo y sube despacio.'), mixA,
      c('Pasa el camote y la ahuyama por la harina para empolvar y luego por la masa. Fríelos a 170 °C en tandas de 4 o 5, unos 3 minutos, volteándolos una vez.', 10, 'Un palillo entra sin esfuerzo.'),
      c('Haz lo mismo con el brócoli y la cebolla, a 170 °C, unos 2 minutos.', 6, 'Crocantes y apenas dorados.'),
      drain, p('Quita los palillos de la cebolla y sirve con la salsa.', 1, 'Cuenta los palillos: que no falte ninguno.')],
    tips: ['Primero las verduras duras, después las tiernas.', 'Si quieres que no lleve nada de pescado, mezcla la soya y el mirin con agua en lugar de dashi.'], safe: [OIL, FIRE, TERMO], keep: 'No se guarda.' });

  add('roll-tempura', { portions: 2, yield: '3 rollos, 24 pedazos', level: 3, tools: [...ROLLTOOLS, ...FRYTOOLS], alerg: [SEA, 'gluten', 'soya', 'ajonjolí'],
    parts: [rice(200), { name: 'Los camarones', items: [i(180, 'g', 'camarones grandes crudos', '6 camarones'), oilFry(750, '3 tazas')] }, tempB, { name: 'Los rollos', items: [nori(3), i(1, 'unidad', 'aguacate', '1 pequeño'), i(9, 'g', 'ajonjolí', '1 cucharada'), soy] }],
    steps: [...riceSteps(), shrimpPrep(7), avoSlices, oil180, mixB, fryShrimp, drain,
      ...maki('Pon 2 camarones en fila, con las colitas hacia afuera, y tiras de aguacate al lado. Échale ajonjolí.', 3, 'la tercera parte del'), cut(8),
      p('Sírvelos enseguida con la salsa de soya.', 1, 'El camarón todavía cruje.')],
    tips: ['Primero el arroz; mientras se entibia, los camarones. Así todo llega a tiempo.', KNIFE], safe: [SHRIMP, OIL, FIRE, RICE], keep: 'Se come al momento.' });

  add('hot-roll', { portions: 2, yield: '3 rollos, 24 pedazos', level: 3, tools: [...ROLLTOOLS, ...FRYTOOLS, 'Olla o sartén hondo de 24 cm, donde quepa el rollo acostado'], alerg: ['pescado', 'leche', 'gluten', 'huevo', 'soya'],
    parts: [rice(200), { name: 'Los rollos', items: [nori(3), i(150, 'g', 'salmón ahumado', '6 tajadas largas', 'o cocido y desmenuzado'), i(120, 'g', 'queso crema', '½ taza', 'muy frío'), i(1, 'unidad', 'aguacate', '1 pequeño')] }, tempA, eel, { name: 'Para freír', items: [oilFry(1000, '4 tazas y 3 cucharadas')] }],
    steps: [...riceSteps(), avoSlices, p('Corta el queso crema en tiras largas de 1 cm.', 2, 'Frío se corta fácil.'),
      ...maki('Pon una fila de salmón, una de queso crema y una de aguacate.', 3, 'la tercera parte del'),
      w('Envuelve los rollos en plástico y llévalos a la nevera mientras haces lo demás.', 15, 'Están firmes. Así no se abren en el aceite.'),
      eelStep, oil180, mixA,
      c('Pasa un rollo entero por la harina para empolvar y luego por la masa. Bájalo con pinzas al aceite, alejándolo de ti. Uno a la vez, a 180 °C, 1 minuto por cada lado.', 9, 'Dorado claro y crocante por todos lados.'),
      drain, w('Déjalos reposar antes de cortarlos.', 2, 'El queso ya no se escurre.'), cut(8), p('Báñalos con la salsa de anguila.', 1, 'Se comen calientes.')],
    tips: ['Cierra bien la orilla del alga y las puntas del rollo: por ahí entra el aceite.', KNIFE], safe: ['Se fríe tan poco tiempo que el pescado de adentro no se cocina. Por eso esta receta usa salmón ahumado o ya cocido. El ahumado en frío tampoco es para embarazadas ni para personas con defensas bajas: para ellas, cocido.', OIL, FIRE, RICE], keep: 'Se come al momento.' });

  add('roll-dinamita', { portions: 2, yield: '3 rollos, 24 pedazos', level: 3, tools: [...ROLLTOOLS, ...FRYTOOLS], alerg: [SEA, 'pescado (masago)', 'gluten', 'huevo (mayonesa)', 'soya'],
    parts: [rice(200), { name: 'Los camarones', items: [i(180, 'g', 'camarones grandes crudos', '6 camarones'), oilFry(750, '3 tazas')] }, tempB, { name: 'La salsa dinamita', items: [i(57, 'g', 'mayonesa', '4 cucharadas'), i(15, 'ml', 'salsa picante sriracha', '1 cucharada', 'empieza con la mitad y prueba')] }, { name: 'Los rollos', items: [nori(3), i(1, 'unidad', 'aguacate', '1 pequeño'), i(30, 'g', 'masago (huevitas de pescado)', '2 cucharadas'), soy] }],
    steps: [...riceSteps(), p('Mezcla la mayonesa con la sriracha. Déjala en la nevera.', 1, 'Color naranja parejo.'), shrimpPrep(7), avoSlices, oil180, mixB, fryShrimp, drain,
      ...maki('Pon 2 camarones en fila, tiras de aguacate y una línea delgada de la salsa dinamita.', 3, 'la tercera parte del'), cut(8),
      p('Pon encima el resto de la salsa y el masago. Sirve con la salsa de soya.', 3, 'Un puntico de salsa y de masago en cada pedazo.')],
    tips: ['¿No consigues masago? Ajonjolí tostado. Ya no sabe a mar, pero cruje igual.', KNIFE], safe: [SHRIMP, 'El masago es crudo: va siempre en la nevera, y no es para embarazadas ni personas con defensas bajas.', OIL, FIRE, RICE], keep: 'Se come al momento.' });

  add('roll-dragon', { portions: 2, yield: '4 rollos, 32 pedazos', level: 3, tools: [...ROLLTOOLS, ...FRYTOOLS, 'Tijeras', 'Plástico de cocina'], alerg: [SEA, 'gluten', 'soya'],
    parts: [rice(200), { name: 'Los camarones', items: [i(240, 'g', 'camarones grandes crudos', '8 camarones'), oilFry(750, '3 tazas')] }, tempB, { name: 'Los rollos', items: [nori(2), i(100, 'g', 'pepino', '½ pepino'), i(2, 'unidad', 'aguacates', '2 aguacates', 'maduros pero firmes')] }, eel],
    steps: [...riceSteps(), eelStep, p('Quítale las semillas al pepino y córtalo en tiras largas y delgadas.', 3, 'Del grueso de un lápiz, o menos.'), shrimpPrep(8), oil180, mixB, fryShrimp, drain,
      ...ura('Pon 2 camarones en fila, con las colitas hacia afuera, y tiras de pepino.', 4, 'la cuarta parte del'),
      p('Parte los aguacates, pélalos y corta cada mitad en tajadas de 2 mm. Con la palma, empújalas de lado para que se abran como un abanico largo.', 8, 'Cada mitad cubre un rollo.'),
      p('Pasa el abanico con el cuchillo encima del rollo. Cubre con plástico y aprieta suave con la esterilla.', 6, 'El aguacate abraza el rollo: esas son las escamas.'),
      p('Con el plástico puesto, corta cada rollo en 8 con el cuchillo mojado. Luego quita el plástico.', 6, 'Las escamas no se mueven.'),
      p('Ponlos en fila, en curva, y báñalos con la salsa de anguila. Las colitas de camarón de las puntas hacen de cola y de cara.', 3, 'Parece un dragón. O una culebra simpática.')],
    tips: ['El aguacate se corta al final, para que no se ponga negro.', KNIFE], safe: [SHRIMP, OIL, FIRE, RICE], keep: 'Se come al momento.' });

  add('california', { portions: 2, yield: '4 rollos, 32 pedazos', level: 3, tools: [...ROLLTOOLS, 'Tijeras'], alerg: ['pescado (kanikama y masago)', 'huevo', 'gluten', 'soya', 'puede tener crustáceos'],
    parts: [rice(200), { name: 'Los rollos', items: [nori(2), i(160, 'g', 'palitos de cangrejo (kanikama)', '8 palitos'), i(28, 'g', 'mayonesa', '2 cucharadas'), i(1, 'unidad', 'aguacate', '1 aguacate'), i(100, 'g', 'pepino', '½ pepino'), i(30, 'g', 'masago (huevitas de pescado)', '2 cucharadas', 'o ajonjolí tostado'), soy] }],
    steps: [...riceSteps(), p('Desmenuza el kanikama en hilos con los dedos y mézclalo con la mayonesa.', 4, 'Ensaladita blanca y roja.'), avoSlices, p('Quítale las semillas al pepino y córtalo en tiras largas y delgadas.', 3, 'Del grueso de un lápiz, o menos.'),
      ...ura('Pon una línea de kanikama, una de aguacate y una de pepino.', 4, 'la cuarta parte del'),
      p('Unta el masago por fuera de los rollos con una cucharita.', 3, 'Punticos naranja por todos lados.'), cut(8), p('Sírvelos con la salsa de soya.', 1, 'Se comen frescos.')],
    tips: ['Es el mejor para empezar: no lleva pescado crudo, si usas ajonjolí en lugar de masago.', KNIFE], safe: ['El kanikama ya viene cocido. Guárdalo en la nevera hasta el momento de usarlo.', 'El masago es crudo: no es para embarazadas ni personas con defensas bajas.', RICE], keep: 'El mismo día.' });

  add('filadelfia', { portions: 2, yield: '4 rollos, 32 pedazos', level: 3, tools: [...ROLLTOOLS, 'Tijeras', 'Plástico de cocina'], alerg: ['pescado', 'leche', 'soya', 'gluten (salsa de soya)'],
    parts: [rice(200), { name: 'Los rollos', items: [nori(2), i(240, 'g', 'salmón para comer crudo, sin piel', '1 trozo', 'o ahumado, en tajadas'), i(100, 'g', 'queso crema', '7 cucharadas', 'muy frío'), i(1, 'unidad', 'aguacate', '1 pequeño'), soy] }],
    steps: [...riceSteps(), p('Corta el queso crema en tiras largas de 1 cm.', 2, 'Frío se corta fácil.'), avoSlices,
      ...ura('Pon una fila de queso crema y una de aguacate.', 4, 'la cuarta parte del'),
      p('Saca el salmón de la nevera. Con el cuchillo inclinado, córtalo en tajadas de 3 mm, sin serruchar.', 6, 'Tajadas anchas y delgadas, unas 5 o 6 por rollo.'),
      p('Acuesta el salmón sobre cada rollo, cubre con plástico y aprieta suave con la esterilla.', 5, 'No se ve arroz por encima.'),
      p('Corta cada rollo en 8, con el plástico puesto y el cuchillo mojado. Quita el plástico.', 6, 'El salmón no se despega.'), p('Sírvelos con la salsa de soya.', 1, 'Enseguida.')],
    tips: ['Corta el salmón en contra de las rayitas blancas: queda más suave.', KNIFE], safe: [RAW, RAW2, RICE], keep: 'No se guarda. Se come al momento.' });

  add('arcoiris', { portions: 2, yield: '4 rollos, 32 pedazos', level: 3, tools: [...ROLLTOOLS, 'Tijeras', 'Plástico de cocina', 'Ollita'], alerg: ['pescado', SEA, 'huevo y gluten (kanikama)', 'soya'],
    parts: [rice(200), { name: 'Por dentro', items: [nori(2), i(160, 'g', 'palitos de cangrejo (kanikama)', '8 palitos'), i(100, 'g', 'pepino', '½ pepino')] }, { name: 'El arcoíris', items: [i(100, 'g', 'salmón para comer crudo, sin piel', '1 trozo pequeño', 'o ahumado'), i(100, 'g', 'atún para comer crudo', '1 trozo pequeño'), i(100, 'g', 'camarones grandes crudos', '4 camarones'), i(1, 'unidad', 'aguacate', '1 aguacate')] }, { name: 'Para servir', items: [soy] }],
    steps: [...riceSteps(), c('Atraviesa cada camarón con un palillo, a lo largo, para que quede derecho. Cocínalos en agua hirviendo, a fuego medio.', 3, 'Rosados y opacos por completo.'),
      p('Pásalos por agua fría. Quítales el palillo, la cáscara y la vena, y ábrelos por la barriga sin separarlos.', 5, 'Quedan como una mariposa plana.'),
      p('Quítale las semillas al pepino y córtalo en tiras largas y delgadas.', 3, 'Del grueso de un lápiz, o menos.'),
      ...ura('Pon 2 palitos de kanikama y tiras de pepino.', 4, 'la cuarta parte del'),
      p('Corta el salmón y el atún en tajadas de 3 mm, con el cuchillo inclinado. Corta el aguacate en tajadas delgadas.', 8, 'Tajadas del ancho de dos dedos.'),
      p('Sobre cada rollo acuesta, inclinados y por turnos, salmón, aguacate, atún y camarón. Cubre con plástico y aprieta suave con la esterilla.', 8, 'Un color al lado del otro, sin huecos.'),
      p('Corta cada rollo en 8, con el plástico puesto y el cuchillo mojado. Quita el plástico.', 6, 'Cada pedazo tiene su color.'), p('Sírvelos con la salsa de soya.', 1, 'Enseguida.')],
    tips: ['Sin pescado crudo también sale: salmón ahumado, mango, aguacate y camarón cocido.', KNIFE], safe: [RAW, RAW2, SHRIMP, RICE], keep: 'No se guarda. Se come al momento.' });

  add('nigiri', { portions: 2, yield: '16 piezas', level: 3, tools: ['Olla pequeña con tapa', 'Colador', 'Cuchillo bien afilado', 'Palillos de madera', 'Un tazón con agua y un chorrito de vinagre para los dedos'], alerg: ['pescado', SEA, 'soya', 'gluten (salsa de soya)'],
    parts: [rice(150), { name: 'Encima', items: [i(160, 'g', 'salmón para comer crudo, sin piel', '1 trozo', 'o ahumado'), i(150, 'g', 'camarones grandes crudos', '6 camarones'), i(5, 'g', 'wasabi en pasta', '1 cucharadita'), soy] }],
    steps: [...riceSteps(), c('Atraviesa cada camarón con un palillo, a lo largo, para que quede derecho. Cocínalos en agua hirviendo, a fuego medio.', 3, 'Rosados y opacos por completo.'),
      p('Pásalos por agua fría. Quítales el palillo, la cáscara y la vena, y ábrelos por la barriga sin separarlos.', 6, 'Quedan como una mariposa plana.'),
      p('Con el cuchillo inclinado, corta el salmón en 10 tajadas de 3 × 7 cm y medio centímetro de grueso.', 6, 'De un solo tirón largo, sin serruchar.'),
      p('Mójate los dedos. Coge 20 g de arroz, una cucharada llena, y dale forma de barrita con la mano, sin apretar.', 10, '16 barritas que se sostienen, pero se deshacen en la boca.'),
      p('Pon un puntico de wasabi debajo de cada tajada de salmón y de cada camarón. Acuéstalos sobre el arroz y presiona suave con dos dedos.', 8, 'El salmón cae por los lados, como una cobijita. 10 de salmón y 6 de camarón.'),
      p('Sírvelos con la salsa de soya. Se moja el pescado, no el arroz.', 1, 'De un bocado.')],
    tips: ['Con las manos secas el arroz se pega; con muchísima agua se deshace. Solo húmedas.'], safe: [RAW, RAW2, SHRIMP, RICE], keep: 'No se guarda. Se come al momento.' });

  add('temaki', { portions: 2, yield: '6 conos', level: 2, tools: ['Olla pequeña con tapa', 'Colador', 'Tijeras', ...FRYTOOLS], alerg: [SEA, 'pescado (masago)', 'gluten', 'soya'],
    parts: [rice(200), { name: 'Los camarones', items: [i(180, 'g', 'camarones grandes crudos', '6 camarones'), oilFry(750, '3 tazas')] }, tempB, { name: 'Los conos', items: [nori(3), i(1, 'unidad', 'aguacate', '1 aguacate'), i(100, 'g', 'pepino', '½ pepino'), i(30, 'g', 'masago (huevitas de pescado)', '2 cucharadas', 'o ajonjolí tostado'), soy] }],
    steps: [...riceSteps(), p('Corta las hojas de alga nori por la mitad. Déjalas en un sitio seco.', 1, '6 rectángulos.'), avoSlices, p('Quítale las semillas al pepino y córtalo en tiras.', 3, 'Del largo de un dedo.'), shrimpPrep(7), oil180, mixB, fryShrimp, drain,
      p('Con la mano seca, sostén media alga a lo ancho, con el lado brillante hacia abajo. Pon 2 cucharadas de arroz en la mitad izquierda.', 4, 'Capa delgada: el cono tiene que poder cerrar.'),
      p('Encima, en diagonal hacia la esquina de arriba, pon un camarón, aguacate y pepino.', 3, 'Todo asoma por la esquina.'),
      p('Trae la esquina de abajo por encima del relleno y sigue enrollando hasta hacer un cono. Pega la punta con un granito de arroz.', 4, 'Cierra abajo, para que no gotee.'),
      p('Pon un poco de masago arriba y cómelo de una vez, con la salsa de soya.', 1, 'El alga todavía cruje.')],
    tips: ['Lo mejor es poner todo en la mesa y que cada persona arme el suyo.'], safe: [SHRIMP, 'El masago es crudo: no es para embarazadas ni personas con defensas bajas.', OIL, FIRE, RICE], keep: 'No se guarda: el alga se ablanda en minutos.' });

  add('onigiri', { portions: 2, yield: '4 triángulos', level: 1, tools: ['Olla pequeña con tapa', 'Colador', 'Sartén', 'Tijeras', 'Tazón con agua'], alerg: ['pescado'],
    parts: [{ name: 'El arroz, esta vez sin vinagre', items: [i(200, 'g', 'arroz para sushi (de grano corto)', '1 taza'), i(240, 'ml', 'agua para el arroz', '1 taza')] },
      { name: 'El relleno y la forma', items: [i(120, 'g', 'filete de salmón', '1 filete pequeño'), i(5, 'ml', 'aceite', '1 cucharadita'), i(6, 'g', 'sal', '1 cucharadita', 'una pizca para el salmón y el resto para las manos'), nori(1)] }],
    steps: [...riceSteps().slice(0, 5),
      c('Ponle una pizca de sal al salmón. Cocínalo en el sartén con el aceite, a fuego medio, 4 minutos por cada lado.', 9, 'Se deshace en láminas y no se ve transparente: 63 °C.'),
      p('Desmenúzalo con un tenedor y quítale la piel y las espinas.', 3, 'Pásale los dedos: no se siente ninguna espina.'),
      w('Destapa el arroz, revuélvelo suave y espera a que lo puedas tocar.', 5, 'Caliente, pero ya no quema. Frío del todo no se pega.'),
      p('Mójate las manos y échate una pizca de sal en las palmas. Coge la cuarta parte del arroz, hazle un hueco y pon el salmón. Tápalo con arroz.', 5, 'No se ve el relleno.'),
      p('Aprieta con las manos en forma de techito, y ve girando: tres lados, tres vueltas.', 5, 'Un triángulo que no se desarma. Firme, sin aplastarlo.'),
      p('Corta el alga en tiras y pega una abajo de cada triángulo. Con los retazos haz los ojos y la boca.', 5, 'Te está mirando.')],
    tips: ['Más fácil: pon el arroz sobre un cuadro de plástico, ciérralo y dale forma por fuera.', 'El alga se pone al final, para que no se ablande.'], safe: [RICE, 'El salmón se cocina hasta 63 °C.'], keep: 'El mismo día. Si son para llevar, en frío, y se comen en pocas horas.' });

  add('udon', { portions: 2, yield: '2 tazones', level: 2, tools: ['Olla mediana', 'Colador', ...FRYTOOLS], alerg: [SEA, 'pescado (dashi y naruto)', 'gluten', 'soya', 'puede tener huevo (naruto)'],
    parts: [{ name: 'La sopa', items: [i(700, 'ml', 'caldo dashi', '3 tazas, menos 4 cucharaditas', 'se vende en polvo; se prepara como diga el sobre'), i(45, 'ml', 'salsa de soya', '3 cucharadas'), i(30, 'ml', 'mirin', '2 cucharadas', 'vino dulce de arroz para cocinar'), i(400, 'g', 'fideos udon ya cocidos', '2 paquetes', 'o 180 g de los secos'), i(20, 'g', 'cebolla larga', '1 tallo'), i(30, 'g', 'naruto (pastel de pescado)', '4 rodajas', 'si lo consigues')] }, { name: 'Los camarones', items: [i(120, 'g', 'camarones grandes crudos', '4 camarones'), oilFry(750, '3 tazas')] }, tempB],
    steps: [shrimpPrep(5), p('Corta la cebolla larga en aritos delgados.', 1, 'Aritos verdes.'),
      c('Pon en la olla el dashi, la salsa de soya y el mirin. Cuando hierva, deja 1 minuto y baja el fuego al mínimo.', 7, 'Caldo oscuro y transparente. Pruébalo: si está muy salado, un chorrito de agua.'),
      oil180, mixB, c('Pasa los camarones por la harina para empolvar y por la masa. Fríelos a 180 °C, 1 minuto por cada lado.', 4, 'Crocantes, apenas dorados, y el camarón rosado y opaco.'), drain,
      c('Cocina los fideos udon en agua hirviendo, a fuego alto, 2 minutos o lo que diga el paquete. Escúrrelos.', 4, 'Se separan solos y están suaves.'),
      p('Reparte los fideos en 2 tazones, echa el caldo bien caliente y pon encima el naruto y la cebolla larga.', 2, 'Sale vapor.'),
      p('Los camarones van de últimos.', 1, 'Mitad afuera del caldo, para que sigan crocantes.')],
    tips: ['Los udon secos se demoran entre 8 y 12 minutos: mira el paquete.', 'Una cucharadita de azúcar en el caldo lo deja más suave, si te gusta así.'], safe: [SHRIMP, OIL, FIRE], keep: 'El caldo, 3 días en la nevera. Los fideos y la tempura, al momento.' });

  add('helado-tempura', { portions: 4, yield: '4 bolas', level: 3, tools: [...FRYTOOLS, 'Cuchara de helado', 'Plástico de cocina', 'Rodillo o vaso', 'Ollita'], alerg: ['gluten', 'leche', 'huevo', 'soya (chocolate)'],
    parts: [{ name: 'Las bolas', items: [i(280, 'g', 'helado de vainilla', '4 bolas grandes'), i(200, 'g', 'pan tajado blando', '8 tajadas', 'sin los bordes. Es el abrigo del helado')] }, tempA, { name: 'La salsa y las fresas', items: [i(100, 'g', 'chocolate oscuro', '1 tableta'), i(80, 'ml', 'crema de leche', '⅓ de taza'), i(8, 'unidad', 'fresas', '8 fresas')] }, { name: 'Para freír', items: [oilFry(1000, '4 tazas y 3 cucharadas')] }],
    steps: [
      p('El día anterior, haz 4 bolas de helado, rápido. Ponlas en un plato en el congelador.', 4, 'Redondas y sin puntas.'), w('Déjalas endurecer.', 60, 'Duras como piedra.'),
      p('Quítale los bordes al pan y aplánalo con el rodillo. Envuelve cada bola con 2 tajadas y aprieta con las manos, sin dejar huecos.', 6, 'No se ve helado por ninguna parte.'),
      w('Envuélvelas en plástico, bien apretadas, y déjalas en el congelador toda la noche.', 480, 'Durísimas. Si ceden al apretarlas, todavía no.'),
      c('Para la salsa, calienta la crema de leche a fuego bajo hasta que salgan burbujas en el borde. Apaga y echa el chocolate en pedazos. Espera un minuto y revuelve.', 4, 'Lisa y brillante.'),
      p('Lava las fresas y pártelas.', 2, 'Secas y listas en los platos.'),
      c('Calienta el aceite a 190 °C, a fuego medio alto.', 9, 'Una gota de masa sube de una vez y se dora.'), mixA,
      c('Saca una sola bola del congelador. Pásala por la harina para empolvar y por la masa, y bájala con la espumadera. Fríela a 190 °C de 45 a 60 segundos, bañándola con aceite por encima.', 5, 'Dorada clara. Ni un segundo más.'),
      p('Escúrrela un momento, pártela en dos y sirve con la salsa y las fresas. Sigue con la otra.', 4, 'Caliente afuera, dura adentro.')],
    tips: ['El pan no aparece en la receta del juego, pero en la vida real es lo que evita que el helado se derrita en el aceite. También sirve ponqué.', 'Pide ayuda: una persona fríe y otra sirve.'], safe: ['Si la bola está abierta o blanda, no la frías: el helado derretido hace saltar el aceite.', OIL, FIRE, TERMO], keep: 'Las bolas envueltas, sin freír, duran 2 semanas en el congelador.' });

  add('barco', { portions: 2, yield: '3 rollos (24 pedazos), 10 nigiris y 4 camarones', level: 3, tools: [...ROLLTOOLS, ...FRYTOOLS, 'Una fuente grande, o un barquito'], alerg: [SEA, 'pescado', 'gluten', 'soya'],
    parts: [rice(300), { name: 'Los camarones', items: [i(240, 'g', 'camarones grandes crudos', '8 camarones'), oilFry(750, '3 tazas')] }, tempB, { name: 'Los rollos y los nigiris', items: [nori(3), i(200, 'g', 'salmón para comer crudo, sin piel', '1 trozo', 'o ahumado'), i(1, 'unidad', 'aguacate', '1 aguacate'), i(100, 'g', 'pepino', '½ pepino')] }, { name: 'Para servir', items: [i(5, 'g', 'wasabi en pasta', '1 cucharadita'), i(40, 'g', 'jengibre encurtido', '3 cucharadas'), soy] }],
    steps: [...riceSteps(), shrimpPrep(8), avoSlices, p('Quítale las semillas al pepino y córtalo en tiras largas.', 3, 'Del grueso de un lápiz.'), oil180, mixB, fryShrimp, drain,
      ...maki('En dos algas pon 2 camarones y aguacate. En la tercera, una fila de 50 g de salmón en tiras y pepino.', 3, 'unos 150 g de'), cut(8),
      p('Corta el resto del salmón en 10 tajadas de medio centímetro, con el cuchillo inclinado.', 6, 'De un solo tirón, sin serruchar.'),
      p('Con los dedos húmedos, haz 10 barritas de 20 g de arroz. Ponle a cada una un puntico de wasabi y su tajada de salmón.', 10, 'El salmón las cubre como una cobijita.'),
      p('Arma el barco: los rollos en fila, los nigiris al lado, los 4 camarones que quedan parados en una punta, y el jengibre, el wasabi y la salsa de soya en la otra.', 5, 'Tan lleno que da pesar tocarlo.')],
    tips: ['Es una tarde entera de cocina, y entre dos es mucho mejor. Una persona fríe, la otra enrolla.', 'Los nigiris van de últimos: el pescado sale de la nevera a último momento.'], safe: [RAW, RAW2, SHRIMP, OIL, FIRE, RICE], keep: 'No se guarda. Se come todo, capitana.' });

  /* ======================================== ANTOJOS ======================================== */

  add('patacones', { portions: 2, yield: '8 patacones', level: 2, tools: [...FRYTOOLS, 'Sartén pequeño', 'Tabla y un plato pesado, o una pataconera', 'Plástico de cocina'], alerg: [],
    parts: [{ name: 'Los patacones', items: [i(2, 'unidad', 'plátanos verdes', '2 plátanos', 'verdes de verdad, sin nada amarillo'), oilFry(750, '3 tazas'), i(3, 'g', 'sal para los patacones', '½ cucharadita')] },
      { name: 'El hogao', items: [i(250, 'g', 'tomates maduros', '2 medianos'), i(60, 'g', 'cebolla larga', '3 tallos'), i(3, 'g', 'ajo', '1 diente'), i(23, 'ml', 'aceite para el hogao', '1½ cucharadas'), i(1.5, 'g', 'sal para el hogao', '¼ de cucharadita'), i(0.5, 'g', 'comino molido', '¼ de cucharadita')] }],
    steps: [
      p('Pica muy chiquitos los tomates, la cebolla larga y el ajo.', 6, 'Todo en cuadritos.'),
      c('Calienta el aceite para el hogao a fuego medio. Cocina la cebolla y el ajo.', 4, 'Blandos y brillantes, sin quemarse.'),
      c('Agrega el tomate, el comino y la sal del hogao. Baja el fuego y revuelve de vez en cuando.', 15, 'El tomate se deshizo y la salsa está espesa.'),
      p('Córtale las puntas a los plátanos. Hazles un corte a lo largo, solo en la cáscara, y pélalos con el dedo. Parte cada uno en 4 trozos iguales, de unos 4 cm.', 5, '8 trozos parejos. Úntate los dedos con aceite antes, porque la cáscara mancha.'),
      c('Calienta el aceite para freír a 165 °C, a fuego medio.', 7, 'Un trozo hace burbujas suaves.'),
      c('Fríe los trozos a fuego medio, 3 o 4 minutos por cada lado. Sácalos a papel de cocina.', 8, 'Amarillos, blandos por dentro y sin dorar.'),
      p('Mientras están calientes, aplástalos entre dos plásticos con el plato pesado.', 4, 'Discos de medio centímetro. Si se parten, les faltó un minuto en el aceite.'),
      c('Sube el aceite a 180 °C y fríelos otra vez, 3 o 4 a la vez, 2 o 3 minutos por cada lado.', 14, 'Dorados, y suenan duros al tocarlos con la espumadera.'),
      p('Escúrrelos, échales la sal de una vez y sírvelos con el hogao caliente.', 2, 'Crocantes en el borde.')],
    tips: ['Un plátano pintón queda dulce y no cruje.', 'Se pueden dejar aplastados y congelados. La segunda fritura se hace sin descongelar.'], safe: [OIL, FIRE, TERMO], keep: 'Los patacones, al momento. El hogao, 4 días en la nevera.' });

  add('bunuelos', { portions: 4, yield: '12 buñuelos pequeños', level: 3, tools: [...FRYTOOLS, 'Tazón', 'Molino, procesador o rallador muy fino'], alerg: ['leche', 'huevo'],
    parts: [{ name: 'La masa', items: [i(250, 'g', 'queso costeño', '2 tazas, molido fino', 'fresco, de sal suave'), i(150, 'g', 'maicena (fécula de maíz)', '1¼ tazas'), i(30, 'g', 'almidón de yuca', '¼ de taza'), i(25, 'g', 'azúcar', '2 cucharadas'), i(2, 'g', 'polvo de hornear', '½ cucharadita'), i(1, 'unidad', 'huevo', '1 huevo'), i(45, 'ml', 'leche', '3 cucharadas', 'de a poquitos: a veces sobra')] },
      { name: 'Para freír', items: [oilFry(1000, '4 tazas y 3 cucharadas')] }],
    steps: [
      p('Muele o ralla el queso costeño lo más fino que puedas.', 5, 'Como arena, sin pedacitos: un pedazo entero puede reventar el buñuelo.'),
      p('Mezcla el queso con la maicena, el almidón de yuca, el azúcar y el polvo de hornear.', 2, 'Todo parejo.'),
      p('Agrega el huevo y amasa. Echa la leche de a una cucharada, solo hasta que la masa se junte.', 5, 'Suave, no se pega en las manos y una bolita no se agrieta. Si se agrieta, unas gotas más de leche.'),
      p('Haz 12 bolas de 45 g, del tamaño de un limón pequeño, muy lisas.', 6, 'Sin grietas ni huecos de aire.'),
      c('Calienta el aceite para freír a 160 °C, a fuego medio bajo. Usa el termómetro.', 8, 'Una bolita de prueba se hunde, y a los pocos segundos sube.'),
      c('Fríe primero uno solo, entre 6 y 9 minutos, y ábrelo: así sabes cuánto necesitan los tuyos. Después fríe 4 a la vez, sin subir el fuego, y muévelos suave con la espumadera para que giren.', 32, 'Dorados parejo por todos lados. Por dentro, secos y esponjosos, sin masa cruda.'),
      p('Escúrrelos sobre papel de cocina.', 2, 'Livianos para su tamaño.')],
    tips: ['¿Tienes harina para buñuelos en caja? Reemplaza la maicena, el almidón, el azúcar y el polvo de hornear. Sigue las cantidades de la caja.', 'Si se doran en 2 minutos, el aceite está muy caliente: quedan crudos adentro.', 'Si no suben, el aceite está frío.'],
    safe: ['Los buñuelos pueden reventar y salpicar aceite. Pasa cuando el aceite está muy caliente (más de 175 °C), cuando son muy grandes, o cuando la masa quedó muy mojada o con trozos de queso. Hazlos pequeños y lisos, no llenes la olla, y no acerques la cara.', OIL, FIRE], keep: 'Recién hechos. Al otro día, 5 minutos en el horno a 170 °C.' });

  add('pandebono', { portions: 5, yield: '10 pandebonos', level: 2, tools: ['Tazón', 'Rallador fino', 'Bandeja de horno', 'Papel de hornear'], alerg: ['leche', 'huevo'],
    parts: [{ name: '', items: [i(250, 'g', 'queso costeño', '2 tazas, rallado fino', 'o mitad costeño y mitad mozzarella'), i(120, 'g', 'almidón de yuca', '1 taza', 'agrio, si lo consigues'), i(40, 'g', 'harina de maíz precocida para arepas', '¼ de taza'), i(12, 'g', 'azúcar', '1 cucharada'), i(4, 'g', 'polvo de hornear', '1 cucharadita'), i(1, 'unidad', 'huevo', '1 huevo'), i(30, 'ml', 'leche', '2 cucharadas', 'de a poquitos')] }],
    steps: [
      c('Precalienta el horno a 200 °C (400 °F). Pon papel de hornear en la bandeja.', 15, 'Bien caliente antes de meterlos: así inflan.'),
      p('Ralla el queso muy fino y mézclalo con el almidón de yuca, la harina de maíz, el azúcar y el polvo de hornear.', 5, 'Parece arena húmeda.'),
      p('Agrega el huevo y amasa. Echa la leche de a una cucharada hasta que la masa se junte.', 6, 'Suave, y no se pega en las manos.'),
      p('Haz 10 bolas de 50 g. Déjalas así, o hazles un hueco para que queden como roscas. Sepáralas 4 cm.', 5, 'Lisas y del mismo tamaño.'),
      c('Hornea en la mitad del horno, de 18 a 22 minutos.', 20, 'Inflados, con pintas doradas.'),
      w('Espera un momento antes de morderlos.', 3, 'Calientes todavía, que es como son ricos.')],
    tips: ['Con un cuadrito de bocadillo adentro quedan de otro mundo. Cierra bien la masa.', 'El almidón de yuca también se llama fécula o harina de tapioca.'], safe: ['El bocadillo sale hirviendo del horno: espera 5 minutos.'], keep: 'El mismo día. Las bolas crudas, 1 mes en el congelador; van directo al horno con 4 minutos más.' });

  add('ajiaco', { portions: 4, yield: '4 platos hondos', level: 2, tools: ['Olla grande, de 5 litros o más', 'Cuchara de palo', 'Pelador'], alerg: ['leche (crema)'],
    parts: [{ name: 'La sopa', items: [i(700, 'g', 'pechuga de pollo con hueso', '1 pechuga grande', 'sin piel'), i(2200, 'ml', 'agua', '9 tazas y 3 cucharadas'), i(60, 'g', 'cebolla larga', '3 tallos'), i(6, 'g', 'ajo', '2 dientes'), i(10, 'g', 'cilantro', '1 manojito'), i(15, 'g', 'sal', '2½ cucharaditas'), i(400, 'g', 'papa sabanera', '3 medianas'), i(400, 'g', 'papa pastusa', '3 medianas'), i(500, 'g', 'papa criolla', '15 pequeñas'), i(2, 'unidad', 'mazorcas', '2 mazorcas'), i(10, 'g', 'guascas secas', '⅓ de taza')] },
      { name: 'Para servir', items: [i(120, 'ml', 'crema de leche', '½ taza'), i(60, 'g', 'alcaparras', '6 cucharadas'), i(1, 'unidad', 'aguacate', '1 aguacate')] }],
    steps: [
      p('Pon en la olla el pollo, el agua, los tallos de cebolla larga, el ajo machacado, el cilantro amarrado y la sal.', 4, 'El agua cubre el pollo.'),
      c('Llévala a hervir a fuego alto. Baja a fuego medio, tapa a medias y cocina.', 40, 'El pollo está blanco hasta el hueso: 74 °C.'),
      p('Mientras tanto, pela la papa sabanera y la pastusa y córtalas en rodajas de medio centímetro. Pela la papa criolla o lávala muy bien. Parte cada mazorca en dos.', 12, 'Las papas quedan en agua, para que no se pongan negras.'),
      p('Saca el pollo, la cebolla y el cilantro. Cuando no queme, desmecha el pollo con dos tenedores.', 8, 'Hebras gruesas.'),
      c('Echa al caldo la sabanera, la pastusa y las mazorcas. Cocina a fuego medio.', 25, 'Las rodajas se parten al tocarlas.'),
      c('Agrega la papa criolla y cocina a fuego medio bajo, revolviendo desde el fondo para que no se pegue.', 20, 'La criolla se deshizo: la sopa está amarilla y espesa.'),
      c('Agrega las guascas y el pollo desmechado, a fuego bajo.', 7, 'Huele a ajiaco. No hay otra forma de decirlo.'),
      p('Sirve bien caliente. La crema de leche, las alcaparras y el aguacate van a la mesa, y cada persona se echa lo que quiera.', 3, 'Una mazorca en cada plato.')],
    tips: ['Fuera de Colombia: la criolla se consigue congelada o en frasco como «papa amarilla»; las otras dos se cambian por una papa blanca firme y una harinosa.', 'Las guascas secas las venden en tiendas latinas. No hay reemplazo que sepa igual.', 'Si queda muy espeso, un poquito de agua caliente.'], safe: [CHICK], keep: '3 días en la nevera, sin la crema ni el aguacate. Caliéntalo hasta que hierva.' });

  add('perro', { portions: 2, yield: '2 perros', level: 1, tools: ['Olla pequeña', 'Sartén o plancha'], alerg: ['gluten', 'leche', 'huevo (mayonesa)', 'mostaza', 'soya, según la salchicha'],
    parts: [{ name: '', items: [i(160, 'g', 'salchichas largas', '2 salchichas'), i(2, 'unidad', 'panes de perro', '2 panes'), i(60, 'g', 'queso mozzarella rallado', '½ taza'), i(40, 'g', 'papas fósforo (papita picada)', '1 taza'), i(28, 'g', 'mayonesa', '2 cucharadas'), i(35, 'g', 'salsa de tomate (kétchup)', '2 cucharadas', 'la mitad para la salsa rosada'), i(10, 'g', 'mostaza', '2 cucharaditas')] }],
    steps: [
      p('Mezcla la mayonesa con la mitad de la salsa de tomate.', 1, 'Ya tienes salsa rosada.'),
      c('Pon las salchichas en agua hirviendo y baja el fuego a medio bajo.', 6, 'Hinchadas y calientes hasta el centro, 74 °C. Sale vapor al pincharlas.'),
      c('Abre los panes sin separarlos y tuéstalos en el sartén, a fuego medio.', 2, 'Dorados por dentro y blandos por fuera.'),
      c('Mete la salchicha en el pan, ponle el queso y tapa el sartén a fuego bajo.', 2, 'El queso se derritió.'),
      p('Encima, la salsa rosada, el resto de la salsa de tomate, la mostaza y, de últimas, las papas fósforo.', 2, 'Las papitas se pegan a las salsas. Por eso van al final.')],
    tips: ['Si las prefieres doradas, pasa las salchichas un minuto por el sartén.', 'Con un poco de piña picada o de cebolla queda como el de la calle.'], safe: ['Aunque ya vienen cocidas, las salchichas se calientan hasta que echen vapor. Es importante sobre todo en el embarazo.', 'Para niños pequeños, córtalas a lo largo: en rodajas se pueden atorar.'], keep: 'Se come de una vez.' });

  add('espagueti', { portions: 4, yield: '4 platos', level: 2, tools: ['Olla grande', 'Sartén hondo y ancho', 'Colador', 'Cuchara de palo'], alerg: ['gluten', 'leche (parmesano)'],
    parts: [{ name: 'La salsa', items: [i(400, 'g', 'carne molida de res', '2 tazas, apretada'), i(150, 'g', 'cebolla cabezona', '1 mediana'), i(6, 'g', 'ajo', '2 dientes'), i(23, 'ml', 'aceite de oliva', '1½ cucharadas'), i(16, 'g', 'pasta de tomate', '1 cucharada'), i(600, 'g', 'tomate triturado', '2½ tazas', 'de lata o en caja'), i(120, 'ml', 'agua para la salsa', '½ taza'), i(6, 'g', 'sal para la salsa', '1 cucharadita'), i(0.5, 'g', 'orégano seco', '½ cucharadita')] },
      { name: 'La pasta', items: [i(350, 'g', 'espaguetis', '¾ de un paquete de 500 g, menos un poquito'), i(3500, 'ml', 'agua para la pasta', '14½ tazas'), i(30, 'g', 'sal para el agua', '5 cucharaditas', 'casi toda se va con el agua')] },
      { name: 'Encima', items: [i(50, 'g', 'queso parmesano rallado', '½ taza'), i(5, 'g', 'albahaca fresca', '12 hojas')] }],
    steps: [
      p('Pica muy chiquitos la cebolla y el ajo.', 5, 'Casi del tamaño de un arroz.'),
      c('Calienta el aceite de oliva a fuego medio y cocina la cebolla.', 7, 'Transparente y blanda, sin dorarse mucho.'),
      c('Sube a fuego medio alto y agrega la carne molida. Desbarátala con la cuchara.', 8, 'Café, sin nada rosado, y ya no tiene agua.'),
      c('Agrega el ajo y la pasta de tomate, a fuego medio. Revuelve sin parar.', 1, 'Huele rico y el tomate se oscurece un poco.'),
      c('Echa el tomate triturado, el agua para la salsa, la sal de la salsa y el orégano. Baja el fuego y tapa a medias.', 30, 'Espesa, con burbujas lentas. Si se seca, un chorrito de agua.'),
      c('A la mitad de ese tiempo, pon a hervir el agua para la pasta. Cuando hierva fuerte, échale su sal y los espaguetis. Empújalos con la cuchara a medida que se ablandan.', 10, 'Lo que diga el paquete. Muerde uno: blando, con el centro firme.'),
      p('Antes de escurrir, guarda media taza del agua de la pasta. Escurre los espaguetis, sin enjuagarlos.', 1, 'Brillan un poquito.'),
      c('Echa los espaguetis a la salsa con un chorrito de esa agua y revuelve a fuego medio.', 1, 'La salsa se agarra a la pasta.'),
      p('Sirve con el parmesano y la albahaca.', 1, 'Las hojas van enteras.')],
    tips: ['Con más tiempo queda mejor: una hora y media a fuego muy bajo, con agua de a poquitos.', 'Es la boloñesa de la casa. La italiana de verdad lleva además zanahoria, apio, vino y leche.'], safe: [GROUND, 'La olla con agua hirviendo se lleva al lavaplatos con las dos manos y sin afán.'], keep: 'La salsa, 3 días en la nevera o 3 meses en el congelador.' });

  add('lasana', { portions: 6, yield: '1 refractaria de 20 × 30 cm', level: 3, tools: ['Refractaria de 20 × 30 cm', 'Sartén hondo', 'Olla mediana', 'Batidor de mano', 'Papel aluminio'], alerg: ['gluten', 'leche', 'según la pasta: huevo'],
    parts: [{ name: 'La carne', items: [i(500, 'g', 'carne molida de res', '2½ tazas, apretada'), i(150, 'g', 'cebolla cabezona', '1 mediana'), i(6, 'g', 'ajo', '2 dientes'), i(15, 'ml', 'aceite', '1 cucharada'), i(32, 'g', 'pasta de tomate', '2 cucharadas'), i(700, 'g', 'tomate triturado', '3 tazas, menos 4 cucharaditas'), i(6, 'g', 'sal para la carne', '1 cucharadita')] },
      { name: 'La salsa blanca', items: [i(60, 'g', 'mantequilla', '4 cucharadas'), i(60, 'g', 'harina de trigo', '½ taza'), i(800, 'ml', 'leche', '3⅓ tazas'), i(3, 'g', 'sal para la salsa blanca', '½ cucharadita'), i(0.5, 'g', 'nuez moscada', '1 pizca')] },
      { name: 'Las capas', items: [i(220, 'g', 'láminas de lasaña que no se precocinan', '12 láminas'), i(200, 'g', 'queso mozzarella rallado', '1¾ tazas'), i(50, 'g', 'queso parmesano rallado', '½ taza')] }],
    steps: [
      p('Pica muy chiquitos la cebolla y el ajo.', 5, 'Casi del tamaño de un arroz.'),
      c('Calienta el aceite a fuego medio y cocina la cebolla. Al final, el ajo.', 7, 'Blanda y transparente.'),
      c('Agrega la carne molida, a fuego medio alto, desbaratándola.', 8, 'Café, sin nada rosado.'),
      c('Echa la pasta de tomate, el tomate triturado y la sal de la carne. Baja a fuego medio bajo.', 20, 'Espesa, pero todavía jugosa: la pasta se va a tomar ese jugo.'),
      c('Para la salsa blanca, derrite la mantequilla a fuego medio, echa la harina y revuelve sin parar.', 2, 'Pasta amarilla que hace burbujas y no se dora.'),
      c('A fuego medio, agrega la leche de a chorritos, batiendo siempre. Échale su sal y la nuez moscada.', 10, 'Cubre la cuchara; pasas el dedo y queda la raya. Sin grumos.'),
      c('Precalienta el horno a 180 °C (350 °F).', 12, 'Se puede hacer mientras armas.'),
      p('Unta el fondo de la refractaria con un poco de salsa blanca. Luego, por capas: 3 láminas, la cuarta parte de la carne, la cuarta parte de la salsa blanca que queda y un puñado de queso mozzarella. Repite hasta tener 4 pisos.', 10, 'La última capa queda toda cubierta de salsa: la pasta al aire se pone dura.'),
      p('Termina con el resto del mozzarella y el queso parmesano. Tápala con papel aluminio, sin que toque el queso.', 2, 'Queda un dedo libre hasta el borde, para que no se riegue.'),
      c('Hornéala a 180 °C, 25 minutos tapada.', 25, 'Se ven burbujas en los bordes.'),
      c('Quítale el papel y dale 15 o 20 minutos más de horno, a 180 °C.', 18, 'Dorada arriba, y un cuchillo entra en el centro sin tropezar con pasta dura.'),
      w('Déjala reposar antes de cortarla.', 15, 'Los pedazos salen enteros. Recién sacada, se desarma.')],
    tips: ['Si la salsa blanca queda con grumos, pásala por un colador. Nadie se entera.', 'La puedes armar el día anterior y dejarla en la nevera. Ese día, 10 minutos más de horno.', 'Si tus láminas sí se precocinan, sigue el paquete y sécalas bien.'], safe: [GROUND], keep: '3 días en la nevera, o 3 meses en el congelador, en porciones.' });

  add('ceviche', { portions: 3, yield: '3 copas', level: 1, tools: ['Olla mediana', 'Tazón de vidrio', 'Tabla y cuchillo', 'Un tazón con agua y hielo'], alerg: [SEA, 'huevo (mayonesa)', 'gluten (galletas)', 'soya, según las galletas'],
    parts: [{ name: '', items: [i(400, 'g', 'camarones medianos crudos, pelados', '35 a 40 camarones'), i(100, 'g', 'cebolla morada', '1 pequeña'), i(120, 'ml', 'jugo de limón', '½ taza', '4 limones'), i(120, 'g', 'tomate', '1 tomate'), i(10, 'g', 'cilantro', '3 cucharadas, picado'), i(100, 'g', 'salsa de tomate (kétchup)', '6 cucharadas'), i(42, 'g', 'mayonesa', '3 cucharadas'), i(4, 'g', 'sal', '⅔ de cucharadita', 'más la del agua'), i(12, 'unidad', 'galletas de sal', '12 galletas')] }],
    steps: [
      p('Quítales la vena a los camarones.', 8, 'Sin la rayita negra del lomo.'),
      c('Pon a hervir agua con una cucharada de sal. Echa los camarones, a fuego alto.', 8, 'A los 2 minutos de haberlos echado están rosados, opacos y en forma de C.'),
      p('Escúrrelos y pásalos de una vez al agua con hielo. Escúrrelos otra vez.', 3, 'Fríos y firmes. Así no se pasan.'),
      p('Corta la cebolla morada en tiras muy delgadas. Mézclala con el jugo de limón y la sal.', 4, 'Se pone rosada clara y ya no pica tanto.'),
      p('Corta el tomate en cuadritos, sin semillas, y pica el cilantro.', 4, 'Todo pequeño.'),
      p('Echa los camarones a la cebolla con el limón. Agrega la salsa de tomate y la mayonesa, y luego el tomate y el cilantro.', 2, 'Salsa rosada y brillante. Prueba: ¿más limón, más dulce?'),
      w('Tápalo y llévalo a la nevera.', 25, 'Bien frío.'), p('Sírvelo en copas con las galletas de sal.', 2, 'Se come frío.')],
    tips: ['La salsa rosada cambia de casa en casa. Empieza con la mitad de la salsa de tomate y la mayonesa, y ve probando.', 'Un chorrito de jugo de naranja lo pone más costeño.'], safe: ['Aquí el camarón se cocina primero. El limón solo lo pone blanco: no mata los microbios como el calor.', SHRIMP], keep: 'Máximo 1 día en la nevera.' });

  /* ======================================== DULCES ======================================== */

  add('brownies', { portions: 9, yield: '9 brownies', level: 1, tools: ['Molde cuadrado de 20 cm', 'Papel de hornear', 'Tazón', 'Olla pequeña', 'Batidor de mano'], alerg: ['gluten', 'leche', 'huevo', 'soya (chocolate)'],
    parts: [{ name: 'Los brownies', items: [i(150, 'g', 'chocolate oscuro', '1½ tabletas de 100 g', 'del 50 al 60 % de cacao'), i(120, 'g', 'mantequilla', '½ taza y 1 cucharadita'), i(180, 'g', 'azúcar', '¾ de taza y 2 cucharadas'), i(2, 'unidad', 'huevos', '2 huevos'), i(5, 'ml', 'vainilla', '1 cucharadita'), i(70, 'g', 'harina de trigo', '½ taza y 1 cucharada'), i(20, 'g', 'cocoa sin azúcar', '¼ de taza'), i(1.5, 'g', 'sal', '¼ de cucharadita')] }, { name: 'Para servir', items: [i(500, 'g', 'helado de vainilla', '9 bolas pequeñas')] }],
    steps: [
      c('Precalienta el horno a 180 °C (350 °F). Forra el molde con papel de hornear, dejando que sobre por los lados.', 12, 'De ese papel lo sacas después.'),
      c('Pon el chocolate en pedazos y la mantequilla en un tazón sobre una olla con un dedo de agua que apenas hierva. Revuelve a fuego bajo.', 5, 'Liso y brillante. Que no le caiga agua.'),
      p('Retira el tazón. Agrega el azúcar y revuelve. Espera a que esté tibio.', 5, 'Metes el dedo y no quema: si no, los huevos se cocinan.'),
      p('Agrega los huevos y la vainilla. Bate con fuerza.', 2, 'Espesa y muy brillante. De ahí sale la costrita de arriba.'),
      p('Echa la harina, la cocoa y la sal. Mezcla con una cuchara solo hasta que desaparezcan.', 1, 'Sin rayas blancas.'),
      c('Pasa la mezcla al molde y hornea de 20 a 24 minutos.', 22, 'Los bordes están firmes y un palillo en el centro sale con migas húmedas, pero no con mezcla líquida.'),
      w('Déjalo enfriar en el molde.', 40, 'Se termina de hacer mientras se enfría.'),
      p('Sácalo con el papel, córtalo en 9 y sírvelo con el helado.', 3, 'Corta con un cuchillo pasado por agua caliente.')],
    tips: ['Para que quede húmedo, mejor sacarlo 2 minutos antes que 2 minutos después.', 'Si lo quieres caliente con helado, 15 segundos de microondas.'], safe: ['Húmedo sí, crudo no: lleva huevo y harina, así que en el centro no puede quedar líquido (71 °C).'], keep: '4 días en un recipiente cerrado, o 2 meses en el congelador.' });

  add('cheesecake', { portions: 8, yield: '1 molde de 22 o 23 cm', level: 2, tools: ['Molde redondo desarmable de 22 o 23 cm', 'Batidora o batidor de mano', 'Tazón', 'Olla pequeña'], alerg: ['gluten', 'leche', 'huevo'],
    parts: [{ name: 'La base', items: [i(150, 'g', 'galletas María o de vainilla', '1½ tazas, trituradas'), i(75, 'g', 'mantequilla derretida', '⅓ de taza')] },
      { name: 'La crema', items: [i(450, 'g', 'queso crema entero', '2 tazas, casi llenas', 'fuera de la nevera desde una hora antes'), i(130, 'g', 'azúcar', '⅔ de taza'), i(2, 'unidad', 'huevos', '2 huevos', 'a temperatura ambiente'), i(5, 'ml', 'vainilla', '1 cucharadita')] },
      { name: 'La salsa de fresa', items: [i(400, 'g', 'fresas', '2½ tazas'), i(60, 'g', 'azúcar para la salsa', '5 cucharadas'), i(15, 'ml', 'jugo de limón', '1 cucharada'), i(3, 'g', 'maicena (fécula de maíz)', '1 cucharadita'), i(15, 'ml', 'agua', '1 cucharada')] }],
    steps: [
      c('Precalienta el horno a 175 °C (350 °F).', 12, 'El horno ya llegó.'),
      p('Tritura las galletas en una bolsa, golpeándolas con un vaso pesado, y mézclalas con la mantequilla derretida. Apriétalas en el fondo del molde con un vaso.', 7, 'Como arena mojada, y no se mueve al inclinar el molde.'),
      p('Bate el queso crema con el azúcar, despacio.', 2, 'Liso, sin grumos. Si tiene grumos, está muy frío: espera un rato.'),
      p('Agrega los huevos, uno por uno, y la vainilla. Mezcla a velocidad baja, lo justo.', 2, 'Mucho aire lo infla y después lo agrieta.'),
      c('Échala sobre la base y hornea de 30 a 35 minutos.', 33, 'Los bordes están firmes y el centro tiembla como gelatina. Con termómetro, 74 °C a 3 cm del borde.'),
      w('Apaga, abre un poco la puerta del horno y déjalo ahí. Después, a la mesa hasta que se enfríe.', 90, 'Molde frío al tocarlo.'),
      w('Tápalo y llévalo a la nevera, mínimo 4 horas. Mejor toda la noche.', 240, 'Firme al centro.'),
      c('Para la salsa, corta la mitad de las fresas y cocínalas con su azúcar y el jugo de limón a fuego medio.', 7, 'Sueltan jugo y se ablandan.'),
      c('Disuelve la maicena en el agua fría y échala a las fresas, a fuego medio. Revuelve.', 2, 'Hierve, se espesa y se pone brillante. Déjala enfriar.'),
      p('Pasa un cuchillo por el borde, abre el molde, y ponle la salsa y las demás fresas encima.', 5, 'Para cortar, cuchillo caliente y limpio en cada tajada.')],
    tips: ['Si se agrieta, no pasa nada: para eso están las fresas.', 'En un molde de 20 cm queda más alto y necesita unos 5 minutos más.'], safe: ['Va siempre a la nevera.'], keep: '4 días en la nevera, tapado y sin las fresas frescas.' });

  add('donas', { portions: 6, yield: '12 donas', level: 3, tools: [...FRYTOOLS, 'Tazón grande', 'Rodillo', 'Cortadores de 8 y 3 cm, o un vaso y una tapita'], alerg: ['gluten', 'leche', 'huevo'],
    parts: [{ name: 'La masa', items: [i(360, 'g', 'harina de trigo', '3 tazas', 'y un poco más para la mesa'), i(50, 'g', 'azúcar', '¼ de taza'), i(6, 'g', 'levadura seca instantánea', '2 cucharaditas'), i(3, 'g', 'sal', '½ cucharadita'), i(230, 'ml', 'leche tibia', '1 taza, menos 2 cucharaditas'), i(1, 'unidad', 'huevo', '1 huevo'), i(42, 'g', 'mantequilla blanda', '3 cucharadas'), i(5, 'ml', 'vainilla', '1 cucharadita')] },
      { name: 'Para freír', items: [oilFry(1000, '4 tazas y 3 cucharadas')] },
      { name: 'El glaseado', items: [i(240, 'g', 'azúcar pulverizada', '2 tazas'), i(60, 'ml', 'leche para el glaseado', '4 cucharadas', 'de a poquitos: a veces sobra'), i(1, 'unidad', 'colorantes de alimentos', 'unas gotas'), i(20, 'g', 'chispitas', '2 cucharadas')] }],
    steps: [
      p('Mezcla la harina, el azúcar, la levadura y la sal. Agrega la leche tibia, el huevo y la vainilla.', 4, 'La leche se siente tibia en la muñeca. Si quema, mata la levadura.'),
      p('Amasa y ve agregando la mantequilla en pedacitos.', 10, 'Lisa y elástica. Se pega un poquito, y está bien: no le eches mucha más harina.'),
      w('Tápala y déjala en un sitio tibio.', 105, 'Está del doble de grande.'),
      p('Estírala con el rodillo hasta 1,25 cm de alto. Corta 12 donas y sus huequitos. Pon cada una en un cuadrado de papel de hornear.', 12, 'Une los retazos y vuelve a estirarlos.'),
      w('Cúbrelas con un trapo liviano.', 40, 'Infladas. Las tocas y la marca vuelve despacio.'),
      c('Calienta el aceite para freír a 175 °C, a fuego medio.', 8, 'Un retazo sube y se dora en un minuto.'),
      c('Baja las donas al aceite, 2 o 3 a la vez, sin dejar que pase de 180 °C. Si se pegan al papel, bájalas con él y retíralo con pinzas. De 1 a 1½ minutos por cada lado.', 15, 'Doradas, con una línea clara en la mitad.'),
      w('Déjalas enfriar en la rejilla.', 15, 'Apenas tibias.'),
      p('Echa la leche para el glaseado al azúcar pulverizada, de a una cucharada, y revuelve. Repártelo en tazas y ponle un colorante a cada una.', 4, 'Espeso como miel. Cuando esté así, no le eches más leche.'),
      p('Moja cada dona boca abajo en el glaseado, dale la vuelta y échale las chispitas.', 8, 'Rápido: el glaseado se seca en minutos.')],
    tips: ['Los huequitos se fríen también, un minuto en total. Son el premio de quien cocina.', 'La masa puede crecer en la nevera toda la noche.'], safe: [OIL, FIRE, TERMO], keep: 'El mismo día. Al siguiente, 10 segundos de microondas.' });

  add('arroz-leche', { portions: 6, yield: '6 pocillos', level: 1, tools: ['Olla mediana de fondo grueso', 'Cuchara de palo'], alerg: ['leche'],
    parts: [{ name: '', items: [i(200, 'g', 'arroz blanco', '1 taza'), i(500, 'ml', 'agua', '2 tazas y 4 cucharaditas'), i(2, 'unidad', 'astillas de canela', '2 astillas'), i(1, 'g', 'sal', '1 pizca'), i(1000, 'ml', 'leche entera', '4 tazas y 3 cucharadas'), i(200, 'g', 'leche condensada', '⅔ de taza'), i(50, 'g', 'azúcar', '¼ de taza', 'prueba antes de echarla toda'), i(50, 'g', 'uvas pasas', '⅓ de taza', 'si te gustan'), i(1, 'g', 'canela en polvo', '½ cucharadita')] }],
    steps: [
      p('Lava el arroz una sola vez y escúrrelo.', 2, 'Una sola, porque el almidón es el que lo pone cremoso.'),
      c('Ponlo en la olla con el agua, las astillas de canela y la sal. Hierve, baja a fuego medio bajo y cocina destapado.', 18, 'Casi no queda agua y el arroz está blando.'),
      c('Agrega la leche entera. A fuego medio bajo, revuelve cada par de minutos, desde el fondo.', 25, 'Espeso, con burbujas lentas. No lo dejes solo: la leche se sube.'),
      c('Agrega la leche condensada, el azúcar y las uvas pasas. Sigue a fuego bajo, revolviendo.', 12, 'Pasas la cuchara y se ve el fondo un segundo. Todavía parece un poco líquido.'),
      w('Apaga y déjalo reposar.', 20, 'Se espesa mucho al enfriarse.'),
      p('Saca las astillas, sirve y ponle la canela en polvo.', 2, 'Tibio o frío, como más te guste.')],
    tips: ['Si al otro día amanece muy espeso, un chorrito de leche y a revolver.', 'La raspa del fondo se comparte.'], safe: ['A la nevera antes de una hora, en recipientes bajitos.'], keep: '3 días en la nevera.' });

  add('obleas', { portions: 2, yield: '2 obleas grandes', level: 1, tools: ['Olla pequeña', 'Cuchillo sin filo o espátula'], alerg: ['gluten', 'leche', 'maní'],
    parts: [{ name: 'Las obleas', items: [i(4, 'unidad', 'discos de oblea', '4 discos'), i(100, 'g', 'arequipe (dulce de leche)', '⅓ de taza'), i(40, 'g', 'queso rallado', '⅓ de taza', 'campesino o costeño suave'), i(18, 'g', 'maní picado', '2 cucharadas', 'si pueden comerlo')] },
      { name: 'La salsa de mora', items: [i(150, 'g', 'moras', '1 taza'), i(45, 'g', 'azúcar', '3½ cucharadas'), i(15, 'ml', 'agua', '1 cucharada')] }],
    steps: [
      c('Pon las moras, el azúcar y el agua en la olla, a fuego medio bajo. Aplasta las moras con la cuchara.', 10, 'Espesa: cae de la cuchara en gotas gordas.'),
      w('Déjala enfriar.', 20, 'Fría y como mermelada. Caliente, ablanda la oblea.'),
      p('Unta la mitad del arequipe en un disco, del centro hacia afuera, sin apretar.', 3, 'Si el arequipe está duro, 10 segundos de microondas.'),
      p('Encima, la mitad del queso, del maní y un poco de salsa de mora. Tapa con otro disco y presiona con la palma. Repite.', 3, 'Se come ya, antes de que se ablande.')],
    tips: ['Sobra salsa de mora. Es buenísima con pancakes.', 'Las obleas se guardan en su bolsa bien cerrada: la humedad les quita lo crocante.'], safe: ['El maní puede causar alergias fuertes. Pregunta antes.'], keep: 'La salsa, 1 semana en la nevera. La oblea armada, ni 10 minutos.' });

  add('fresas', { portions: 2, yield: '2 vasos grandes', level: 1, tools: ['Batidora o batidor de mano', 'Tazón frío'], alerg: ['leche'],
    parts: [{ name: '', items: [i(300, 'g', 'fresas', '2 tazas'), i(240, 'ml', 'crema de leche para batir, muy fría', '1 taza', 'con 35 % de grasa'), i(12, 'g', 'azúcar', '1 cucharada'), i(40, 'g', 'leche condensada', '2 cucharadas')] }],
    steps: [
      p('Lava las fresas enteras, sécalas y después quítales las hojas. Pártelas en cuatro.', 5, 'Secas, o la crema se vuelve agua.'),
      p('Bate la crema de leche con el azúcar en el tazón frío.', 4, 'Hace picos blandos. Para ahí: si sigues, se corta.'),
      p('En cada vaso pon fresas, crema, un hilo de leche condensada, y repite.', 3, 'Termina con una fresa.')],
    tips: ['Tazón y aspas, 10 minutos en el congelador. La crema sube el doble de rápido.', 'Con la crema normal, de bolsa o de lata, no sube, pero también es rico: mézclala con la leche condensada y listo.'], safe: ['Lava las fresas justo antes de comerlas.'], keep: 'Máximo 1 día en la nevera.' });

  add('malteada', { portions: 2, yield: '2 vasos altos', level: 1, tools: ['Licuadora', 'Batidor de mano'], alerg: ['leche', 'según el helado: huevo'],
    parts: [{ name: '', items: [i(250, 'g', 'fresas', '1⅔ tazas'), i(120, 'ml', 'leche fría', '½ taza'), i(300, 'g', 'helado de vainilla o de fresa', '4 bolas grandes'), i(80, 'ml', 'crema de leche para batir, muy fría', '⅓ de taza', 'con 35 % de grasa'), i(4, 'g', 'azúcar', '1 cucharadita'), i(10, 'g', 'chispitas', '1 cucharada')] }],
    steps: [
      p('Pon los vasos en el congelador. Lava las fresas, guarda 2 enteras y quítales las hojas a las demás.', 4, 'Vasos fríos, malteada espesa.'),
      p('Bate la crema de leche con el azúcar.', 3, 'Hace picos blandos.'),
      p('Licúa las fresas con la leche.', 1, 'Sin pedazos.'),
      p('Agrega el helado y licúa muy poquito, unos 20 segundos.', 1, 'Espesa: cae de la jarra despacio. Si licúas más, se vuelve jugo.'),
      p('Sirve en los vasos. Encima, la crema batida, las chispitas y una fresa en cada uno.', 2, 'Dos pitillos.')],
    tips: ['Si quedó líquida, más helado. Si la licuadora se traba, un chorrito de leche.'], safe: ['Desconecta la licuadora antes de meter una cuchara.'], keep: 'Se toma de una vez.' });

  add('limonada', { portions: 2, yield: '2 vasos grandes', level: 1, tools: ['Licuadora', 'Exprimidor'], alerg: ['leche', 'coco'],
    parts: [{ name: '', items: [i(80, 'ml', 'jugo de limón', '⅓ de taza', '3 o 4 limones verdes'), i(240, 'ml', 'leche de coco', '1 taza', 'de lata, sin azúcar'), i(100, 'g', 'leche condensada', '⅓ de taza'), i(350, 'g', 'hielo', '2½ tazas'), i(10, 'g', 'coco rallado', '2 cucharadas', 'para decorar')] }],
    steps: [
      p('Agita la lata de leche de coco antes de abrirla. Exprime los limones.', 4, 'Jugo sin semillas.'),
      p('Pon en la licuadora la leche de coco, la leche condensada y el jugo de limón. Licúa.', 1, 'Blanca y pareja.'),
      p('Agrega el hielo y licúa hasta que no suene.', 2, 'Como un granizado cremoso.'),
      p('Prueba. ¿Más dulce? Leche condensada. ¿Más ácida? Limón. Sirve con el coco rallado encima.', 2, 'Se toma de una vez, porque se separa.')],
    tips: ['Exprime los limones con la mano, no los licúes con cáscara: amarga.'], safe: ['Si te cayó limón en las manos, lávalas antes de salir al sol: mancha y quema la piel.'], keep: 'Se toma al momento.' });

  add('chocolate', { portions: 2, yield: '2 pocillos grandes', level: 1, tools: ['Olleta u olla pequeña', 'Molinillo o batidor de mano'], alerg: ['leche', 'gluten, si es con pan', 'soya, según el chocolate'],
    parts: [{ name: '', items: [i(500, 'ml', 'leche entera', '2 tazas y 4 cucharaditas'), i(75, 'g', 'chocolate de mesa', '3 pastillas de unos 25 g', 'mira en el paquete cuánto pesa cada una'), i(1, 'unidad', 'astilla de canela', '1 astilla'), i(2, 'unidad', 'clavos de olor', '2 clavos'), i(100, 'g', 'queso campesino o doble crema', '4 tajadas gruesas'), i(2, 'unidad', 'arepas o panes', '2 arepas')] }],
    steps: [
      c('Pon la leche en la olla con la canela y los clavos, a fuego medio.', 5, 'Salen burbujitas en el borde.'),
      c('Agrega el chocolate en pedazos. Revuelve a fuego medio bajo.', 5, 'Se derritió por completo.'),
      c('Deja que suba, retíralo del fuego y bátelo con el molinillo entre las manos. Devuélvelo y repite una vez más.', 3, 'Con mucha espuma. No le quites el ojo: se riega en un segundo.'),
      c('Calienta las arepas en un sartén seco, a fuego medio.', 4, 'Tostadas por los dos lados.'),
      p('Saca la canela y los clavos. Corta el queso en cubos, ponlo en los pocillos y échale el chocolate encima.', 2, 'Espera un minuto: el queso se estira.')],
    tips: ['También se hace con agua, o mitad y mitad.', 'Si el chocolate es sin azúcar, endúlzalo con panela a tu gusto.', 'El queso se saca con la cuchara. Es la mejor parte.'], safe: ['Queso hecho con leche pasteurizada.'], keep: '1 día en la nevera. Se vuelve a batir al calentarlo.' });

  add('tiramisu', { portions: 8, yield: '1 molde de 20 × 20 cm', level: 2, tools: ['Molde cuadrado de 20 cm', 'Batidora eléctrica', 'Tazón resistente al calor y una olla donde se apoye', 'Termómetro de cocina', 'Colador fino'], alerg: ['huevo', 'leche', 'gluten'],
    parts: [{ name: '', items: [i(300, 'ml', 'café muy cargado, frío', '1¼ tazas', 'sin azúcar'), i(4, 'unidad', 'yemas de huevo', '4 yemas'), i(100, 'g', 'azúcar', '½ taza'), i(300, 'g', 'queso mascarpone', '1¼ tazas'), i(320, 'ml', 'crema de leche para batir, muy fría', '1⅓ tazas', 'con 35 % de grasa'), i(200, 'g', 'soletillas (galletas de tiramisú)', '24 a 26'), i(8, 'g', 'cocoa sin azúcar', '1½ cucharadas')] }],
    steps: [
      p('Haz el café y ponlo en un plato hondo.', 5, 'Frío del todo antes de usarlo.'),
      c('Pon las yemas y el azúcar en el tazón, sobre la olla con un dedo de agua que apenas hierva. Bate sin parar a fuego bajo.', 11, 'Espesa, casi blanca, y el termómetro marca 71 °C. Así las yemas quedan cocidas.'),
      w('Retira el tazón y deja que se enfríe.', 15, 'Fría al tocar el tazón.'),
      p('Agrega el mascarpone a las yemas. Bate apenas.', 1, 'Liso. Si bates mucho, se corta.'),
      p('En otro tazón bate la crema de leche. Incorpórala a la mezcla con la espátula, de abajo hacia arriba.', 6, 'Crema firme y esponjosa.'),
      p('Moja las soletillas en el café, un segundo por cada lado, y haz con la mitad un piso en el molde.', 5, 'Mojadas por fuera y duras por dentro. Si se quedan más, se deshacen.'),
      p('Cúbrelas con la mitad de la crema. Haz otro piso de soletillas y termina con la crema.', 5, 'Parejo y hasta los bordes.'),
      w('Tápalo y llévalo a la nevera, mínimo 6 horas.', 360, 'Se corta sin desarmarse.'),
      p('Pásale la cocoa por el colador, justo antes de servir.', 1, 'Una capa delgada y oscura.')],
    tips: ['Si hay alguien a quien el café le quita el sueño, sale igual de rico con descafeinado.'], safe: ['El tiramisú clásico lleva huevo crudo. Este no: las yemas se calientan a 71 °C. Si no tienes termómetro, compra huevo pasteurizado. No es buena receta para adivinar.'], keep: '3 días en la nevera.' });
  return R;
})();
if (typeof module !== 'undefined') module.exports = { REAL };
