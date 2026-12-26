/* ========================================
   CHARACTERS: how the two of them, the cat and the two dogs look.
   Every scene, the cabin and the game read it from here and nowhere else.

   Matched by eye to photos that never go online. How to do it again with
   newer ones, step by step: docs/likeness-guide.md

   PEOPLE
     skin       '#hex'
     height     1 = his height. Hers is a share of it
     build      1 = as drawn. 0.9 slimmer, 1.12 broader
     head       1 = as drawn, bigger or smaller
     eyes       '#hex', seen when they are drawn large
     hair       color  '#hex'
                style  'short'  close to the head, a little up at the front
                       'buzz'   very short       'swept'  long on top, to one side
                       'curly'  round curls      'afro'   big round curls
                       'long'   down the back    'bob'    to the chin
                       'ponytail'  tied up high  'bun'    a knot on top
                       'curtain'   parted in the middle, falling in waves on
                                   both sides of the face, down to the collar
                roots  '#hex' | null, a darker colour at the parting
                length 0.3 to 1.2, for long hair: 0.6 shoulders, 1 waist
                wave   0 straight to 1 very wavy, for long hair
                fringe true = hair over the forehead
     beard      null | { color: '#hex', full: 0..1 }   0.2 stubble, 1 full
     moustache  null | '#hex'
     glasses    null | '#hex' colour of the frame, if they always wear them
     freckles   true | false
     blush      0..1 colour in the cheeks
     lips       null | '#hex' lipstick
     mole       null | { lon, v } a beauty mark. lon: degrees from the nose,
                positive to their own left. v: -1 chin, 0 eyes, 1 crown

   ANIMALS (js/engine/companions.js)
     name       used wherever the page mentions them. Change it right here
     coat       main colour, belly, marks: '#hex'
     pattern    'plain' | 'tabby' | 'tuxedo' | 'patches' | 'points'
                'calico'  white below, coat and striped marks in big patches on top
                'collie'  white blaze, collar, chest, paws and tail tip, mottled coat
                'cream'   one light coat; ears, tail and the tip of the muzzle in marks
     size       1 = as drawn
     fur        0 short to 1 long
     curl       0 smooth to 1 woolly and tousled
     ears       cat: 'pointed' | 'folded'     dog: 'floppy' | 'pointed' | 'tipped'
     tail       cat: 'long' | 'fluffy'        dog: 'curly' | 'long' | 'short' | 'plume'
     eyes, nose, collar   '#hex' (collar: null for none)
   ======================================== */

const CHARACTERS = {
  him: {
    name: 'Él', skin: '#ffcfb3', height: 1, build: 1.04, head: 1, eyes: '#2b1610',
    hair: { style: 'curtain', color: '#3d2723', roots: null, length: 0.45, wave: 0.8, fringe: false },
    beard: null, moustache: null, glasses: null, freckles: false, blush: 0.15, lips: null, mole: { lon: 42, v: -0.12 }
  },
  her: {
    name: 'Ella', skin: '#ffd2b8', height: 0.9, build: 1, head: 1, eyes: '#24110f',
    hair: { style: 'long', color: '#94203f', roots: '#43181f', length: 0.85, wave: 0.7, fringe: false },
    beard: null, moustache: null, glasses: null, freckles: false, blush: 0.8, lips: '#cf2438', mole: null
  },
  cat: {
    name: 'Misi', coat: '#cf7a36', belly: '#fff6ee', marks: '#46372f', pattern: 'calico', size: 1, fur: 0.35,
    ears: 'pointed', tail: 'long', eyes: '#b9bb5e', nose: '#f2a3a0', collar: null
  },
  dog: {
    name: 'Haru', coat: '#77747f', belly: '#fff8f2', marks: '#3b3843', pattern: 'collie', size: 1, fur: 0.8,
    ears: 'tipped', tail: 'plume', eyes: '#b8763a', nose: '#1f1a1e', collar: null
  },
  // The little dog. 'pup' is her key everywhere in the code; she moves like a dog
  pup: {
    name: 'Bambi', coat: '#fbeedb', belly: '#fff9f0', marks: '#e2b07a', pattern: 'cream', size: 0.68, fur: 1, curl: 0.8,
    ears: 'floppy', tail: 'plume', eyes: '#2a1a16', nose: '#3a2424', collar: null
  }
};
