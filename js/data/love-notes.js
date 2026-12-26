/* ============================================================================
   HIDDEN LOVE NOTES  ·  the only file you need to edit to change the messages
   ============================================================================

   Every weather hides one thing she can click. Clicking it opens a note, which
   writes itself in handwriting. Clicking it again (after closing) opens the
   next note of that weather, and after the last one it starts over.

   HOW TO WRITE YOUR OWN
     1. Open this file in any text editor (Notepad works).
     2. Find the weather. Above its notes it says what she has to click.
     3. Replace the text BETWEEN the two backticks ` ` with your own words.
        Leave the backticks and the comma after them where they are:

            `Write anything you like here`,

     4. Save the file (as UTF-8, which Notepad does by default) and reload
        the page.

   HOW TO ADD MORE
     Copy a whole line, from ` to the comma, and paste it below. A weather can
     have as many notes as you want. Delete lines to have fewer. With no lines
     at all, clicking the hidden thing simply does nothing.

   GOOD TO KNOW
     · Accents, ñ, ¡ ¿, "quotes", 'apostrophes' and emojis all work as they are.
     · Press Enter inside a note for a new line, exactly as you want it to look.
     · The only character you cannot use inside a note is the backtick ` itself.
       (And do not type a dollar sign directly followed by an opening brace.)
     · One to four short sentences look best. Longer notes get smaller letters.
     · If you break something by accident the page still works, only without
       notes. Check for a missing backtick or comma.

   PRIVACY
     The repository of this page is PUBLIC. Anyone who finds it can read this
     file, also the notes she has not discovered yet. Do not write anything here
     that only the two of you may know: no addresses, phone numbers, full names
     or secrets.
   ============================================================================ */

const LOVE_NOTES = {

  // HEART RAIN: the giant heart in the sky
  'heart-rain': [
    `Mi corazón late así de fuerte por ti, todos los días. <3`,
    `Cada día lluvioso me recuerda a ti, te amo. <3`,
    `Aunque odie la lluvia, si estuviera contigo bajo ella, sé que sería hermosa. <3`,
  ],

  // LOVE SNOW: the lit window of the cabin
  'love-snow': [
    `Con fríos como estos, solo se me antojan tus abrazos. <3`,
    `Te imaginas una cabaña así para nuestra familia? <3`,
    `Te amo con toda mi alma, mi cati hermosa. <3`,
  ],

  // ROSE PETALS: the heart balloon with the two of us
  'rose-petals': [
    `Me quiere, no me quiere, me quiere!!! <3`,
    `Aunque las rosas no sean tus favoritas, su florecer siempre me recordará a ti. <3`,
    `Te amo mi florecita. <3`,
  ],

  // CHERRY BLOSSOMS: the red torii gate
  'cherry-blossoms': [
    `Algún día visitaremos un lugar asi, te lo prometo. <3`,
    `Te adoro de aquí a Japón. <3`,
    `Me encantas, eres mi razón de ser. <3`,
  ],

  // STARRY ROMANCE: the lantern
  'starry-romance': [
    `Un deseo por que todos nuestros sueños se cumplan, estando juntos siempre. <3`,
    `Sería maravilloso pasar una noche como esta junto a ti. <3`,
    `Tú llenas de estrellas mi cielo, mi cielo. <3`,
  ],

  // SUNNY BLISS: the giant sunflower
  'sunny-bliss': [
    `Sé cuánto amas los girasoles, espero tú sepas cuánto te amo a ti. <3`,
    `Eres el sol que irradia luz en mi vida, te amo infinitamente. <3`,
    `Alumbras mi vida con cada sonrisa que veo en ti. <3`,
  ],

  // CLEAR SKY AT NIGHT: the warm star. Only while the stars are out
  'clear-sky': [
    `Pueden haber muchas estrellas, pero ninguna brilla como tú. <3`,
    `Te regalaría la luna y las estrellas, pero ya eres dueña del cielo, mi ángel. <3`,
    `Y a cada estrella fugaz que veo, le agradezco por haberme concedido el deseo de conocerte. <3`,
  ],

  // CLEAR SKY BY DAY: the sun. This weather follows the real clock,
  // so nothing about stars or the moon here. While the list is empty, the sun
  // is only the sun and cannot be clicked
  'clear-sky-day': [
    `Hasta las nubes toman forma de corazón cuando pienso en ti. <3`,
    `No importa la hora que sea, siempre estoy pensando en ti. <3`,
    `Eres mi cielo, de día y de noche. <3`,
  ],

  // THE ANIMALS: not letters, only a little thought of theirs now and then, when
  // somebody pets them. {cat}, {dog}, {pup}, {luna} and {saga} become their names
  'pet-cat': [
    `{cat} ronronea. Eso significa «un ratito más».`,
    `{cat} finge que no le gustó. Le encantó.`,
    `{cat} estaba en una reunión muy importante con su siesta.`,
    `{cat} acepta la caricia y decide quedarse.`,
  ],
  'pet-dog': [
    `¡{dog} dice guau! O sea: «otra vez».`,
    `{dog} mueve la cola tan fuerte que casi despega.`,
    `{dog} te cuida el paisaje. Todo en orden por aquí.`,
    `{dog} encontró un palito perfecto. Luego te lo enseña.`,
  ],
  'pet-pup': [
    `{pup} pide que la carguen. Dos minutos. O toda la tarde.`,
    `{pup} es mitad perrita, mitad nube.`,
    `{pup} se tropezó, pero fue a propósito.`,
    `{pup} guardó este abrazo para ti.`,
    `{pup} no ve nada con tanto pelito, pero sabe que eres tú.`,
  ],
  'pet-luna': [
    `{luna} pone cara de enojada. Es su cara de feliz.`,
    `{luna} es noventa por ciento pelo y diez por ciento opinión.`,
    `{luna} te mira muy seria. Quiere otra caricia.`,
    `{luna} soltó un poquito de pelo en tu ropa. Es un regalo.`,
  ],
  'pet-saga': [
    `{saga} pregunta si ya viste a su hermana {dog}. La dejó por aquí.`,
    `{saga} te puso la nariz en la mano. Ahora la mano es suya.`,
    `{saga} vio pasar algo, pero prefirió quedarse contigo.`,
    `{saga} y {dog} compartieron un secreto. Hablaba de ti.`,
  ],

};
