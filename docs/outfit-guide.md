# From a photo of clothes to something to wear

Clothes are not pictures. Each one is a short description in
[`js/data/outfits.js`](../js/data/outfits.js), and the rig paints it on the body in every pose: sitting, hugging,
skating, running. So a new piece works everywhere at once, without drawing it for each pose.

Photos go in `reference-photos/outfits/him` or `/her` (ignored by git), named `<tag>-anything.jpg` with one of the
tags `cold`, `hot`, `rain`, `casual`, `formal`, `accessory`. They are only looked at.

## 1. Describe it

One sentence: *"knee-length mustard dress, short sleeves, white dots, brown belt."* That is already the recipe.
Leave out logos, writing, names, badges and anything else that says something about a real person or place.

## 2. Pick the slot

`dress` · `top` · `bottom` · `outer` (coats, jackets) · `shoes` · `hat` · `hair` · `glasses` · `scarf` · `jewelry` · `ears` · `wrist` · `gloves`

One thing per slot. A dress takes the place of top and bottom; a coat goes over them.

## 3. Write it down

Add an entry to `WEARABLES`. The dress above:

```js
{ id: 'her-dress-mustard', name: 'Vestido mostaza', en: 'mustard dress with dots', who: 'her', slot: 'dress',
  price: 45, tags: ['hot', 'casual'],
  wear: { dress: { color: '#e0a92e', hem: 1, flare: 0.05, sleeves: 1, belt: '#6b3f26',
                   print: { kind: 'dots', color: '#fff6e8' } } } },
```

All possible values are explained at the top of the file. The ones that matter most:

- `hem`: 0.12 hip, 0.5 half thigh, 1 knee, 2 ankle. `flare`: 0.004 straight, 0.05 a full skirt.
- `sleeves`: 0 none, 1 short, 2 long. `to` (trousers): 0.42 shorts, 1 to the ankle.
- `free: true` instead of `price` puts it in the wardrobe from the start.
- `id`: small letters and dashes, starting with `him-` or `her-`. **Never change an id later**: her saved
  outfits remember it.

Things on the head are built from a few parts (`cap`, `brim`, `peak`, `band`, `bead`, `frame`...), placed by
degrees around the head, so they turn with it.

**Colours:** a little clearer than in the photo. Avoid pure black and pure white: `#241f2c` and `#fff4ec` stay
readable at night and in the snow.

## 4. If the shape does not exist yet

A cape, a tie, wide sleeves: add a value to the format at the top of `outfits.js`, carry it through
`js/engine/looks.js` (`compile`), and paint it in `js/engine/couple.js`. Attach it to joints (hips, waist, chest,
shoulders, neck, head), never to screen positions. Then it holds in every pose by itself.

## 5. Check

1. Put it on in the Armario and turn the mirror all the way round.
2. Look at it in the weather it is made for, and in Cabaña Nevada while they skate, hug and spin.
3. Run once in "Corre conmigo": running, jumping, ducking.
4. `git status` must not list a picture.

## Making it a surprise

Give the entry `gift: true` instead of a price, and put its id in a gift code in `js/data/gifts.js`. It then appears
only when she types the code.
