# From photos to characters

How to make the drawn characters look like the real ones. The photos stay in `reference-photos/`
(ignored by git) and are only looked at. What gets published is a handful of colours and words in
[`js/data/characters.js`](../js/data/characters.js).

**Never** trace, crop, convert, embed or upload a photo. No photo, thumbnail or text describing who the
people are goes into the repository: no names beyond what the owner wants shown, no places, no dates.

## 1. Look

Open every photo of one person. Write down only what is visible at a height of about 30 characters:

- the overall impression in one line (for example: "tall, dark curls, short beard")
- skin in even daylight, not in shadow and not in a yellow lamp
- hair: colour in the light, how it stands or falls, where it ends (chin, shoulder, chest, waist), fringe or not
- beard, moustache, glasses worn every day, freckles
- build and height next to the other person, from a photo with both standing

If photos disagree, trust the one in daylight, and the newest.

## 2. Choose colours

The scenes tint everything with their own light, so pick the colour as it is in soft daylight, a little
clearer and warmer than the photo. Very dark hair needs some colour in it (`#331f1f`, not `#000000`),
or it becomes a hole at night. Skin and hair must differ clearly in brightness or the face disappears.

## 3. Fill in `characters.js`

Each value is explained at the top of that file. People:

| Seen in the photo | Value |
|---|---|
| short, a little up at the front / very short / long on top | `style: 'short'` / `'buzz'` / `'swept'` |
| curls / big round curls | `'curly'` / `'afro'` |
| long, falling / to the chin / tied up / in a knot | `'long'` with `length` and `wave` / `'bob'` / `'ponytail'` / `'bun'` |
| ends at the shoulders, chest, waist | `length: 0.6`, `0.8`, `1` |
| hair over the forehead | `fringe: true` |
| stubble / full beard | `beard: { color, full: 0.25 }` / `full: 1` |
| glasses every day | `glasses: '#hex'` of the frame |
| her height next to his | `height`: 0.94 if she reaches his eyes, 0.9 his nose, 0.86 his mouth. If you know both heights, divide them |
| dark, shiny hair | a nearly black `color`, and `shine`: the colour of the light on it |

Animals: `kind` (cat or dog), main colour, belly, colour of the markings, `pattern`, ears, tail, fur, size, eyes, nose, collar, and
their **names**. Every sentence on the page that mentions them reads the name from there.

Eyes make or break an animal's face. Small and dark with a thin ring of colour looks alive;
a large bright iris looks like a lamp. From afar they are only a dark dot.

If something typical is missing (a white sock, a mole, a streak in the hair), add a value for it and paint it in
`js/engine/couple.js` (`features`, `head`, `mane`) or `js/engine/companions.js`. Keep it to one or two things:
at this size a character is recognised by silhouette, hair and colours.

## 4. Check

1. Open `index.html?scene=sunny-bliss` and the mirror in the wardrobe (Armario). The mirror is the largest view.
2. Look at every weather, from behind and from the front, by day and at night:
   `?scene=clear-sky&time=12`, `?scene=clear-sky&time=22`, `?scene=love-snow`, `?scene=starry-romance`.
3. Compare with the photos from two metres away. Ask: would a friend know who this is?
4. Compare the two with each other. They must stay easy to tell apart as silhouettes.
5. `git status` must not list a single picture.

The file is one source of truth: scenes, cabin, wardrobe and the runner all change together.
