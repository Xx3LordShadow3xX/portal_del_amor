/* ========================================
   DATA / PAINT WORDS
   What he says while she paints, and the names on the card. The page: js/game/paint/paint.js.
   ======================================== */

const PAINT_WORDS = {
  first: 'Hoy pintas tú. Yo me siento aquí y no toco nada, lo prometo.', open: ['¿Qué pintamos hoy?', 'Lienzo limpio, artista lista.', 'Ya te puse agua limpia.', 'Escoge. Yo sostengo la paleta.'], fresh: ['¿Un lienzo en blanco o un dibujo para colorear?', 'Escoge con calma. Los dos quedan lindos.'],
  blank: ['Todo tuyo. Empieza por donde quieras.', 'La primera pincelada es la más valiente.', 'Aquí no hay errores, solo ideas.'], lines: ['El balde llena de una. El pincel es para los detalles.', 'Tú pones los colores. Si te sales de la línea, también se ve lindo.'], back: ['Aquí te lo cuidé. Sigue tranquila.', 'Está tal cual lo dejaste.'],
  full: 'Ya tienes {n} cuadros guardados. Para pintar otro, primero borra uno.',

  // While she paints, now and then
  watch: ['Me encanta verte tan concentrada.', 'Qué bonito va quedando.', 'No me muevo, para no distraerte.', 'Esa parte me gusta mucho.', 'Tienes pintura en la nariz. Mentira, pero te verías linda.', 'Sin afán. Yo tengo toda la tarde.', '¿Eso es un…? No me digas. Yo adivino.', 'Yo una vez pinté una vaca y todos vieron una mesa.'],
  idle: ['Si no sabes qué sigue, prueba la acuarela encima. Se ve lindo.', 'Mira el cuadro de lejos un ratico. A veces te dice qué le falta.', 'Con «Espejo» lo que pintas sale en los dos lados.', '¿Y si le pones una estrella?'],
  tool: { water: 'La acuarela es suavecita. Pasa otra vez y se pone más fuerte.', finger: 'Con el dedo, como en el jardín infantil. Mi favorito.', sponge: 'La esponja es buenísima para hojas y espuma.', bucket: 'Ojo, el balde llena todo lo que encuentre.', pencil: 'Con el lápiz salen los detalles chiquitos.', drop: 'Toca un color del cuadro y te lo llevas.', mirror: '¡Uy, con espejo! Eso va a quedar elegante.' },
  stamp: { heart: ['¿Ese corazón es para mí?', 'Otro corazón. No me quejo.'], star: ['Pide un deseo.'], flower: ['Esa huele rico hasta aquí.'], paw: ['Misi dice que ella no fue.', 'Esa huellita es de Haru, seguro.'], moon: ['Luna va a creer que es un retrato.'], cloud: ['Una nube de las que no traen lluvia.'], butterfly: ['Quieta, que se vuela.'], leaf: ['Una hojita más y tenemos jardín.'] },
  color: { pink: 'Cuánto rosado. Se nota que es tuyo.', blue: 'Ese azul da ganas de meter los pies.', yellow: 'Ya se puso soleado por aquí.', green: 'Huele a pasto recién cortado.', red: 'Rojo. Qué carácter.', dark: 'Se hizo de noche en el cuadro.' }, undo: 'Tranquila, para eso está «Deshacer».',

  // When it is finished
  done: ['¡Quedó precioso! ¿Cómo se llama?', 'Eso va para la pared. ¿Qué nombre le ponemos?', 'No, no, no. Es demasiado lindo. ¿Cómo se llama?'], about: { gatica: 'Igualita a Misi cuando quiere atún.', perrita: 'Es Haru cuando escucha la bolsa del pan.', cabana: 'Esa es nuestra casa. La del corazón en la puerta.', velero: 'Algún día, en ese barquito.', cerezo: 'Ese pajarito está cantando y lo sabe.', girasoles: 'Esos sí miran para tu lado.', globo: 'Los de la canasta somos nosotros, ¿cierto?', koi: 'Dan vueltas y nunca se pierden. Como tú y yo.', mariposa: 'Se va a volar de la pared.', cupcake: 'Me dio hambre. Es un cumplido.', mandala: 'Eso necesita paciencia. Qué orgullo.', luna: 'Shh. Está dormida.' },
  named: ['«{n}». Me encanta.', '«{n}». Suena a museo.', '«{n}». Quedó oficial.'], named1: 'Un nombre perfecto.', thin: 'Todavía está casi en blanco. ¿Le ponemos un poquito más?', sure: '¿Seguro que lo borramos? No se puede recuperar.', gone: 'Listo. Hacemos otro.', hung: 'Está colgado en tu casa.',
  tools: { brush: 'Pincel', water: 'Acuarela', pencil: 'Lápiz', sponge: 'Esponja', finger: 'Dedo', rubber: 'Borrador', bucket: 'Balde', stamp: 'Sellos', drop: 'Gotero' }, sizes: ['Finito', 'Mediano', 'Grueso', 'Enorme'],
  shapes: { wide: 'Acostado', tall: 'Parado', square: 'Cuadrado' }, frames: { oak: 'Madera', white: 'Blanco', gold: 'Dorado', rose: 'Rosado', dark: 'Oscuro', none: 'Sin marco' },
  colors: [['#fffaf0', 'Blanco'], ['#8d8590', 'Gris'], ['#2c1c2a', 'Negro'], ['#7a4a30', 'Café'], ['#c98d5a', 'Canela'], ['#f3c9a6', 'Durazno'], ['#d5303e', 'Rojo'], ['#f2773a', 'Naranja'], ['#f7bd3a', 'Amarillo'], ['#fbe88a', 'Vainilla'], ['#9cc558', 'Verde limón'], ['#3f8a52', 'Verde'], ['#58b8a8', 'Menta'], ['#7cc4ee', 'Celeste'], ['#3566b0', 'Azul'], ['#7a58b4', 'Morado'], ['#f08cae', 'Rosado'], ['#c93a78', 'Fucsia']]
};
