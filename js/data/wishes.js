/* ========================================
   WISHES: the "Buzón de deseos".

   She writes down what she would like the site to have. What she writes stays in
   her browser (GameState.bag('wishes')) and is sent only when she presses the button,
   to the address in `to` (a form of Formspree, which passes it on by e-mail).

   Every wish has a short code, which travels in the message. When a wish has been
   built, put its code here and she is shown HER OWN words again, with "Tú lo pediste":

     granted: [
       { code: 'K7QF', where: 'Está en la tiendita, en Muebles.', open: ['shop', { id: 'sofa-pink' }] },
       { code: 'M3XA', where: 'En el jardín.', open: 'runner', go: 'Ir a verlo' },
     ]
     where   one line that says where it is. Neutral: this file is public
     open    optional: what the button opens. A list like Panels.open(...), or the name of a button of the dock
     go      optional: what the button says instead of "Verlo"

   Her words never go into this file.
   ======================================== */

const WISHES = {
  to: 'https://formspree.io/f/meaknjgo',
  most: 6000,                                        // letters in one wish
  kinds: ['Para la casa', 'Ropa', 'Música', 'Un juego', 'Algo se ve raro', 'Otra cosa'],
  granted: [
    { code: 'UYH6', where: 'En Corre conmigo, deja apretada la D o la flecha → y sales volando. La primera vez te muestro todas las teclas.', open: 'runner', go: 'Ir a correr' }
  ]
};
