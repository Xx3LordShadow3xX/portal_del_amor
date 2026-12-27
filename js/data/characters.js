/* ========================================
   CHARACTERS: how the two of them, their two cats and three dogs look.
   Every scene, the cabin and the game read it from here and nowhere else.

   Matched by eye to photos that never go online. How to do it again with
   newer ones, step by step: docs/likeness-guide.md

   PEOPLE
     skin       '#hex'
     height     1 = his height. Hers is a share of it: 1.53 m next to 1.75 m = 0.874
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
                shine  '#hex' | null, the colour of the light that runs along the
                       strands. Dark hair needs it, or it is only a shadow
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
     kind       'cat' or 'dog': how it moves, sounds and behaves
     sister     another animal it likes to be with
     pattern    'plain' | 'tabby' | 'tuxedo' | 'patches' | 'points'
                'calico'  white below, coat and striped marks in big patches on top
                'merle'   dog: clouded grey, a mask round the eyes with a narrow white blaze,
                          white muzzle, chest, legs and tail tip
                'border'  dog: black and white, one eye in the black and one in the white
                'tortie'  cat: marks and belly brushed all through the coat, a light streak
                          on the forehead, flat face
                'cream'   one light coat; ears, tail and the tip of the muzzle in marks
     size       1 = as drawn
     fur        0 short to 1 long
     curl       0 smooth to 1 woolly and tousled
     ears       cat: 'pointed' | 'small' | 'folded'     dog: 'floppy' | 'pointed' | 'tipped'
     tail       cat: 'long' | 'fluffy'        dog: 'curly' | 'long' | 'short' | 'plume'
     eyes, nose, collar   '#hex' (collar: null for none)
     ways       its character. How it moves, 1 = as any other:
                tempo   getting up, lying down      pace    walking about
                bounce  up and down in its steps    roll    from side to side
                lift    how high the paws go        nod     the head along with the steps
                sleepy  yawning and stretching before it is up
                and how it is, 0 to 1:
                play    joins in, or starts it      energy  runs for no reason
                food    how fast it is there when somebody cooks
                heed    looks up and comes when it is called or something happens
                hug     wants to be petted, and goes on asking
                calm    keeps away from noise, likes to be alone
                habits  the small things it does while it does nothing, and how often:
                        tilt ears look slow paw lick wash scratch thump wiggle yawn shake
   ======================================== */

const CHARACTERS = {
  him: {
    name: 'Él', skin: '#ffcfb3', height: 1, build: 1.04, head: 1, eyes: '#2b1610',
    hair: { style: 'curtain', color: '#3d2723', roots: null, length: 0.45, wave: 0.8, fringe: false },
    beard: null, moustache: null, glasses: null, freckles: false, blush: 0.15, lips: null, mole: { lon: 42, v: -0.12 }
  },
  her: {
    name: 'Ella', skin: '#ffd2b8', height: 0.874, build: 1, head: 1, eyes: '#24110f',
    hair: { style: 'long', color: '#1b1620', roots: null, shine: '#8b8ea6', length: 0.85, wave: 0.7, fringe: false },
    beard: null, moustache: null, glasses: null, freckles: false, blush: 0.8, lips: '#cf2438', mole: null
  },
  // Hers: Misi, Bambi and Luna. His: Haru and Saga, who are real sisters.
  // The keys (cat, dog, pup, luna, saga) are used everywhere in the code and in what is saved: never rename them
  cat: {
    name: 'Misi', kind: 'cat', coat: '#cf7a36', belly: '#fff6ee', marks: '#46372f', pattern: 'calico', size: 1, fur: 0.35,
    ears: 'pointed', tail: 'long', eyes: '#b9bb5e', nose: '#f2a3a0', collar: null,
    ways: { tempo: 1.15, pace: 1.12, bounce: 0.9, roll: 0.8, lift: 1.15, nod: 0.8, sleepy: 0.7, play: 1, energy: 0.6, food: 0.4, heed: 0.5, hug: 0.5, calm: 0.3,
      habits: { look: 2, ears: 2, wash: 2, lick: 1, paw: 1, tilt: 0.6, wiggle: 1, yawn: 0.6 } }
  },
  dog: {
    name: 'Haru', kind: 'dog', sister: 'saga', coat: '#85807f', belly: '#fffaf4', marks: '#37343a', pattern: 'merle', size: 1, fur: 0.85,
    ears: 'tipped', tail: 'plume', eyes: '#8f5a2c', nose: '#17141a', collar: null,
    ways: { tempo: 1.12, pace: 1.08, bounce: 1.1, roll: 0.8, lift: 1.1, nod: 1, sleepy: 0.8, play: 0.7, energy: 0.4, food: 1, heed: 1, hug: 0.6, calm: 0.2,
      habits: { tilt: 4, ears: 3, look: 2, paw: 1.5, lick: 1, thump: 1, yawn: 0.5, scratch: 0.5 } }
  },
  // The little dog; she moves like a dog, only smaller
  pup: {
    name: 'Bambi', kind: 'dog', coat: '#fbeedb', belly: '#fff9f0', marks: '#e2b07a', pattern: 'cream', size: 0.68, fur: 1, curl: 0.8,
    ears: 'floppy', tail: 'plume', eyes: '#2a1a16', nose: '#3a2424', collar: null,
    ways: { tempo: 1.3, pace: 1.2, bounce: 1.7, roll: 1.3, lift: 1.5, nod: 1.4, sleepy: 1.1, play: 1, energy: 1, food: 0.8, heed: 0.6, hug: 0.6, calm: 0,
      habits: { look: 2, thump: 2, tilt: 1.5, scratch: 1.5, wiggle: 1, ears: 1, lick: 1, yawn: 1, shake: 0.8 } }
  },
  luna: {
    name: 'Luna', kind: 'cat', coat: '#48444b', belly: '#a87648', marks: '#211f26', pattern: 'tortie', size: 1, fur: 1, curl: 0.9,
    ears: 'small', tail: 'fluffy', eyes: '#96692b', nose: '#2c2224', collar: null,
    ways: { tempo: 0.72, pace: 0.84, bounce: 0.8, roll: 1.9, lift: 0.7, nod: 0.7, sleepy: 1.6, play: 0.15, energy: 0.05, food: 0.3, heed: 0.25, hug: 0.4, calm: 1,
      habits: { slow: 4, look: 1.5, wash: 2, yawn: 1.5, lick: 1, ears: 0.7 } }
  },
  saga: {
    name: 'Saga', kind: 'dog', sister: 'dog', coat: '#26232b', belly: '#fffaf4', marks: '#1b1920', pattern: 'border', size: 1, fur: 0.75,
    ears: 'tipped', tail: 'plume', eyes: '#7a4a28', nose: '#141217', collar: '#c8323f',
    ways: { tempo: 0.92, pace: 0.96, bounce: 0.75, roll: 1.3, lift: 0.85, nod: 1.3, sleepy: 1.1, play: 0.5, energy: 0.25, food: 0.6, heed: 0.6, hug: 1, calm: 0.4,
      habits: { thump: 3, look: 1.5, yawn: 1.5, lick: 1.5, scratch: 1.2, tilt: 1, shake: 0.6 } }
  }
};
// All animals, in the order in which they are listed on the page
const PETS = Object.keys(CHARACTERS).filter(k => CHARACTERS[k].kind);
