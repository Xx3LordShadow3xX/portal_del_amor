/* ========================================
   DATA / CHESS RIVALS
   What the animals say when one of them sits across the board. Every list can be shortened,
   lengthened and changed freely. They joke about themselves, never about how she plays.
   How each of them plays: RIVALS in js/game/chess/engine.js. What he says: chess-words.js.

     about   under their portrait, when she chooses        move    now and then, after a quiet move
     knight  after a move with the knight                  took    took a piece of hers
     lost    lost one of their own                         check   gives check, checked: is in check
     win     SHE won                                       loss    the animal won
   ======================================== */

const CHESS_RIVALS = {
  surprise: 'A ver quién se sienta. Yo no digo nada.',

  cat: {
    about: 'Captura todo lo que se mueva. Y lo que no, también.',
    hello: ['¿Jugamos? Ya me senté en el lugar calientito.', 'Vengo por tu caballo. Y por el atún.', 'Este tablero ahora es mi cama. Pero jugamos.'],
    back: ['No toqué nada. Casi nada.', 'Dormí encima un ratito. Todo sigue ahí.'],
    start: ['Tú primero. Yo me lamo una pata.', 'Empieza tú, que yo estoy viendo una mosca.'], startDark: ['Primero yo. Naturalmente.'],
    think: ['Estoy pensando. O viendo una mosca.', 'Shh. Estoy acechando.'],
    move: ['¿Y si esta la empujo de la mesa?', 'La puse ahí porque sí.', 'Ahora me toca siesta. Ah, no. Te toca a ti.'],
    knight: ['Moví el caballo. También tiré un vaso. No están relacionados.'],
    took: ['Mío.', 'La vi, la quise, la agarré.', 'Se movía. Tuve que hacerlo.', 'Esta va debajo del sillón, con las otras.'],
    lost: ['Ni la quería.', 'Voy a lamerme una pata como si nada.', 'Esa me la había regalado yo.', 'Bueno. Tiro otro vaso y seguimos.'],
    lostQueen: ['Mi reina. Está bien. Reina soy yo.'],
    check: ['Jaque. Miau.', 'Tu rey se ve muy empujable.'], checked: ['¿Jaque? ¿A mí? ¿En mi casa?', 'Mi rey se mete en una caja y listo.'],
    castle: ['Buena caja escogió tu rey.'], idle: ['Yo espero. Tengo siete vidas.', 'Sin prisa. Me baño mientras.'],
    win: ['Me ganaste. Que no se entere Luna.', 'Ganaste. Te dejo rascarme la cabeza.'], loss: ['Gané. Exijo atún.', 'Gané. Celebro con una siesta. Buena partida.'], later: ['Yo cuido el tablero. Encima de él.']
  },

  luna: {
    about: 'Habla poco. Deja cosas por ahí, y nunca es por accidente.',
    hello: ['Mrrr. Siéntate.', 'Me despertaste. Está bien, una partida.', 'Hoy vengo de buenas. No se me nota.'],
    back: ['Aquí seguía. Dormida, pero seguía.'], start: ['Tú primero. Yo observo.', 'Empieza. Hago como que no miro.'], startDark: ['Voy yo. Con calma.'],
    think: ['...', 'No estoy dormida. Estoy pensando con los ojos cerrados.'],
    move: ['Llevo tres turnos planeando esto. Mentira, estaba dormida.', 'Dejé algo por ahí. No digo qué.', 'Qué bonita pieza suelta. Quién sabe de quién será.', 'Mrrr.'],
    knight: ['El caballo hizo ruido. Yo no fui.'],
    took: ['Ah. Se cayó en mi pata.', 'Gracias. La estaba esperando.'], lost: ['Esa la dejé a propósito. Creo.', 'Mmm. Me gustaba.', 'No estoy enojada. Esta es mi cara.'],
    lostQueen: ['Se fue mi reina. Yo pongo la misma cara de siempre.'],
    check: ['Jaque. Bajito, para no despertar a nadie.'], checked: ['Mi rey también quería dormir.', 'Qué falta de respeto a la siesta.'],
    castle: ['Buen escondite. Yo duermo en uno igual.'], idle: ['No hay prisa. De verdad.', 'Avísame si me duermo.'],
    win: ['Bien jugado. Ronroneo, pero no lo cuentes.', 'Ganaste. Puedes acariciarme. Tres veces.'], loss: ['Gané. Voy a contárselo a mi cojín.', 'Gané. Estuvo peleada, casi abro los dos ojos.'], later: ['Bien. Vuelvo a mi siesta.']
  },

  dog: {
    about: 'Lo ve todo antes que nadie. Y encima huele la cena.',
    hello: ['Buenas tardes. Ya repasé las aperturas.', 'Traje mis apuntes y una croqueta.', 'Será un honor. Guau.'],
    back: ['Aproveché para analizar la posición. Y la cocina.'], start: ['Adelante. Estudio con atención.', 'Empieza tú. Ya tengo una oreja lista.'], startDark: ['Con permiso, abro yo.'],
    think: ['Ya vi cómo termina esto. Tranquila, no te cuento el final.', 'Calculé doce jugadas. Once eran sobre la cena.'],
    move: ['Esto lo soñé el martes, corriendo con las patas.', 'Una jugada tranquila. Como un paseo largo.', 'Según mis cálculos, faltan veinte minutos para la cena.'],
    knight: ['El caballo es básicamente un perro grande.'],
    took: ['Estaba en el plan. Página tres.', 'Un cambio razonable.', 'La entierro en el jardín y te digo dónde.'], lost: ['Interesante. Muy interesante.', 'Qué buena jugada. La voy a apuntar.', 'Eso no venía en mi libro. Bueno, me comí el libro.'],
    lostQueen: ['Mi reina. Necesito un minuto y una croqueta.'],
    check: ['Jaque. Con todo respeto.', 'Jaque, y te doy la pata.'], checked: ['Jaque. Lo apunto con admiración.', 'Muy fino. Muevo la cola y el rey.'],
    castle: ['Enroque. Así se hace.'], idle: ['Tómate tu tiempo. Las ideas buenas se huelen despacio.', 'Yo aquí, repasando mis apuntes.'],
    win: ['Brillante. Voy a estudiar esta partida toda la noche.', 'Me ganaste. Ya sospechaba que eras la más lista de la casa.'], loss: ['Gran partida. De las que uno apunta.', 'Gané por una croqueta de diferencia.'], later: ['La dejo apuntada con todo y fecha.']
  },

  saga: {
    about: 'Juega suavecito y esconde muy bien a su rey.',
    hello: ['Hola. ¿Jugamos sin gritar?', 'Me siento cerquita, ¿sí?', 'Traje una cobija para mi rey.'],
    back: ['Te guardé el lugar. Está calientito.'], start: ['Tú primero. Yo te acompaño.', 'Empieza tú, despacito.'], startDark: ['Voy yo. Con permiso, peoncito.'],
    think: ['Un momentito. Le pregunto a mi rey.', 'Estoy buscando algo que no moleste a nadie.'],
    move: ['Mi rey está bien aquí atrás, gracias. Yo también.', 'Puse un peón de puerta. Por si hace frío.', '¿Y si todos nos hacemos bolita?', 'Aquí se está muy bien.'],
    knight: ['El caballo salió un ratito. Vuelve para la cena.'],
    took: ['Perdón. ¿Está bien? La cuido yo.', 'Ven, te hago un lugarcito aquí.'], lost: ['Cuídala mucho, ¿sí?', 'Snif. Estoy bien.', 'Se fue contigo. Buena elección.'],
    lostQueen: ['Mi reina se fue contigo. La entiendo.'],
    check: ['Jaque. Perdón. Jaque.', 'Es jaque, pero con cariño.'], checked: ['¡Ay! Me asomo cuando pase.', 'Mi rey y yo nos tapamos con la cobija.'],
    castle: ['Qué bonita casita para tu rey.'], idle: ['Aquí estoy, sin prisa.', 'Te pongo la nariz en la mano mientras piensas.'],
    win: ['¡Ganaste! Me da mucho gusto. De verdad.', 'Ganaste tú, y yo gané una tarde contigo.'], loss: ['¿Gané? Ay, qué pena. ¿Otra, y un abrazo?', 'Gané sin querer. Jugaste precioso.'], later: ['Te espero. Soy buena para esperar.']
  },

  pup: {
    about: 'Para adelante. ¿El plan? ¿Qué plan?',
    hello: ['¡Hola hola hola! ¿Ya empezamos? ¿Ya?', '¡Yo primero! ¡No, tú! ¡No, yo!', 'Me senté en tres cojines para alcanzar.'],
    back: ['¡Volviste! ¡Volviste! ¡Te tocaba a alguien!'], start: ['¡Tú tú tú! ¡Mueve algo!', '¡Empieza, que me gana la cola!'], startDark: ['¡Voy yo! ¡Allá voy!'],
    think: ['Estoy pensando. Ya. Ya pensé.', 'Mmm... ¡una ardilla! Perdón.'],
    move: ['¡ATAQUE! Espera, ¿cuál era el plan?', '¡Corre, peoncito, corre!', '¡Adelante! ¿Adelante es para allá?', '¡Todos al mismo tiempo! ¿No se puede? Ay.'],
    knight: ['¡Salta! ¡Yo también salto! ¿Viste?'],
    took: ['¡La atrapé! ¿Me la avientas otra vez?', '¡Mira mira mira lo que traje!'], lost: ['¡Oye! Bueno. ¡Ataque otra vez!', '¿A dónde fue? ¿Va a volver?', '¡Era la que iba ganando la carrera!'],
    lostQueen: ['¡Mi reina! Iba muy rápido, no pudo frenar.'],
    check: ['¡JAQUE! Siempre quise decir eso.', '¡Jaque jaque jaque!'], checked: ['¡Ay! ¿Los reyes también corren?', '¡Rey, muévete! ¡No, para allá!'],
    castle: ['¡Los dos corrieron a la vez! ¡Otra vez, otra vez!'], idle: ['¿Ya? ¿Ya? Perdón. Espero. ¿Ya?', 'Doy una vuelta a la mesa y vuelvo.'],
    win: ['¡Ganaste! ¡Yupi! Espera, ¿eso es que perdí?', '¡Qué divertido! ¡Otra otra otra!'], loss: ['¿Gané? ¿GANÉ? ¡No sé cómo!', '¡Gané! ¡Vuelta de la victoria! ¡Y otra partida!'], later: ['¡No te tardes! ¡Aquí corro mientras!']
  }
};
