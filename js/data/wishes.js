/* ========================================
   WISHES: the "Buzón de deseos".

   She writes down what she would like the site to have. What she writes stays in
   her browser (GameState.bag('wishes')) and is sent only when she presses the button,
   to the address in `to` (a form of Formspree, which passes it on by e-mail).

   Every wish has a short code, which travels in the message. When a wish has been
   built, put its code here and she is shown HER OWN words again, with "Tú lo pediste":

     granted: [
       { code: 'K7QF', where: 'Está en la tiendita, en Muebles.', open: ['shop', { id: 'sofa-pink' }] },
     ]
     where   one line that says where it is. Neutral: this file is public
     open    optional: what the button "Verlo" opens, like Panels.open(...)

   Her words never go into this file.
   ======================================== */

const WISHES = {
  to: 'https://formspree.io/f/meaknjgo',
  most: 6000,                                        // letters in one wish
  kinds: ['Para la casa', 'Ropa', 'Música', 'Un juego', 'Algo se ve raro', 'Otra cosa'],
  granted: []
};
