# How to add things

> This repository is **public**. Never put real names, addresses, photos or private messages in it.


| I want to... | Where | How |
|---|---|---|
| add or change a **love note** | `js/data/love-notes.js` | instructions at the top of the file; one line per note |
| change the **names of the cat and the dogs** | `js/data/characters.js` | `name:` under `cat`, `dog` and `pup`. Every text uses it |
| make the characters **look like us** | `js/data/characters.js` | [likeness-guide.md](likeness-guide.md) |
| add **clothes** | `js/data/outfits.js` | [outfit-guide.md](outfit-guide.md) |
| change **what is worn in which weather** | `js/data/outfits.js` | `THEME_CONTEXT` |
| add a **thing for the cabin** | `js/data/items.js` and `js/engine/item-art.js` | one entry, and one drawing under the same id |
| add a **wallpaper, floor or trim** | `js/data/items.js` and `js/engine/covers.js` | one entry with `category: 'covers'` and `cover: 'wall'`, `'floor'` or `'trim'`, and one small function `C.define(id, (a, b, o) => ...)` that says which colour is at a point, in cm |
| change the **size of a room**, its window, door or first furniture | `js/data/rooms.js` | centimetres, explained at the top of the file |
| change **prices, rewards, achievements** | `js/data/economy.js`, prices next to each thing | plain numbers |
| send her a **gift code** | `js/data/gifts.js` | one line per code; it works once |
| add **reference photos** | `reference-photos/` | private, ignored by git, see the README there |
| change the shape of the **saved progress** | `js/save/storage.js` | raise `VERSION`, add a step to `MIGRATIONS`, never remove one |

Testing: open `index.html?scene=love-snow` (any weather, or `cabin`). More switches are listed at the top of `js/main.js`.

**Never rename an `id`** of a thing or a piece of clothing. Her saved progress remembers it.
