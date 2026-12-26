# Reference photos (private, never published)

Drop photos of the two of you and of the animals in here. They are only looked at to
draw the characters. **Git ignores everything in this folder except this file and the empty
`.gitkeep` files**, so no photo can end up on the public website or in the public repository.

```
reference-photos/
  him/        face-front.jpg, face-side.jpg, full-body-1.jpg, hair-1.jpg
  her/        face-front.jpg, face-side.jpg, full-body-1.jpg, hair-1.jpg
  misi/       any names, for example sleeping.jpg, side.jpg, face.jpg
  haru/       any names
  bambi/      any names
  luna/       any names
  saga/       any names
  together/   both of you in one photo: height next to each other, and what you wear
  outfits/
    him/      cold-coat.jpg, hot-tshirt.jpg, rain-jacket.jpg, casual-1.jpg, formal-suit.jpg, accessory-cap.jpg
    her/      the same tags: cold, hot, rain, casual, formal, accessory
```

## What helps most

| Folder | Best photos | What they decide |
|---|---|---|
| `him`, `her` | front and side of the face, one of the whole body, one of the hair from behind, daylight | skin, hair colour and style, beard, glasses, freckles, height next to each other |
| `misi`, `luna`, `haru`, `saga`, `bambi` | from the side, standing; one of the face; one asleep | colours, markings, ears, tail, size |
| `outfits` | one piece of clothing per photo, whole and flat or worn | shape, length, colours, pattern |

One or two good ones per kind are enough. The figures are small: colours and shapes count, details do not.

## Then

Ask Claude Code: *"The reference photos are in. Follow docs/likeness-guide.md."*
For clothes: *"Follow docs/outfit-guide.md for the photos in reference-photos/outfits."*

## Please do not

- rename this folder or move photos elsewhere in the project. (Pictures are ignored everywhere in the
  project as a second safety net, but this folder is the right place.)
- use `git add -f`. The `-f` means "even if it is ignored".
