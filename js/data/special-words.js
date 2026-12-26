/* ========================================
   WORDS FOR SPECIAL DAYS
   What the house says when it celebrates (js/themes/party.js). Which days those
   are is not in here and nowhere else in this folder: see js/save/special-days.js.

     her   her birthday, him: his, us: the day of the two, day: any other one
       hello    when she opens her eyes. {name}: what she called the day
       wish     when the candles are out, or at the end of the evening
     Change them as you like.
   ======================================== */

const SPECIAL_WORDS = {
  door: 'Hoy hay algo esperándote en la casa',        // anywhere in the page, on the day itself
  close: 'Cierra los ojos…',
  hush: ['Shhh…', '¿Ya?', 'Todavía no…'],
  open: '¡Ya, ábrelos!',
  shout: '¡Sorpresa!',
  ask: 'Pide un deseo',
  how: 'Mantén presionado para soplar las velas',
  years: ['1 año contigo', '{n} años contigo'],

  her: { hello: '¡Feliz cumpleaños, mi amor!', wish: 'Que se te cumpla todito' },
  him: { hello: 'Hoy cumplo años, y los paso contigo', wish: 'Mi deseo ya se cumplió. Eres tú' },
  us:  { hello: 'Feliz aniversario, mi amor', wish: 'Y todos los que faltan' },
  day: { hello: '{name}', wish: 'Que se repita' }
};
