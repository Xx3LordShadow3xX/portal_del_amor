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
| let a **chair be seen from the side** (at a dining table) | `js/engine/item-art-side.js` | one line in `CHAIRS`: its colours and its shape |
| add a **wallpaper, floor or trim** | `js/data/items.js` and `js/engine/covers.js` | one entry with `category: 'covers'` and `cover: 'wall'`, `'floor'` or `'trim'`, and one small function `C.define(id, (a, b, o) => ...)` that says which colour is at a point, in cm |
| add a **channel** for the televisions | `js/data/shows.js` | one entry with a few scenes, drawn with the pen of `js/engine/shows-art.js`. The remote finds it by itself |
| add a **film** for the cinemas | `js/data/films.js`, `js/data/films-more.js` | one entry with its scenes, a title card, a poster and one last line. Only stories of our own |
| add a **television** | `js/data/items.js` and `js/engine/item-art.js` | a thing with `screen`, explained at the top of `js/engine/shows.js` |
| change the **size of a room**, its window, door or first furniture | `js/data/rooms.js` | centimetres, explained at the top of the file |
| change the **letter** that comes with the bedroom | `js/data/letters.js` | the text between the two backticks |
| change **how many hearts a door takes** | `js/data/economy.js` | `rooms`, one number per room. What is already in a lock stays in it |
| add a **room** or a **door** | `js/data/rooms.js` | an entry in `rooms`, its place in `floors` and `map.at`, and one line in `doors`. A room with only a name keeps its door closed |
| show a new room **from outside** | `js/themes/love-snow.js` | one entry in `WINGS` and its walls in `paintWings` |
| the same for the **sunny house** | `js/themes/villa.js` | it grows with the open rooms of `sol` |
| give a room **open sky, a pool or glass walls** | `js/data/rooms.js` | `open`, `pool`, `glass`, explained at the top of the file |
| say **in which shop** something is sold | `js/ui/shop.js` | it follows from its `category` (`pets` goes to the animals, clothes to the clothes, all the rest to the house). The shelves of each shop are in `SHOPS` |
| give a thing a floating **sign** ("Cocinar", "Pintar") | `js/ui/signs.js` | one line in `KIND` for its `use`, and its drawing in `PICTURE` |
| change **prices, rewards, achievements** | `js/data/economy.js`, prices next to each thing | plain numbers |
| send her a **gift code** | `js/data/gifts.js` | one line per code; it works once |
| say that a **wish** from the "Buzón de deseos" is here | `js/data/wishes.js` | one line in `granted` with the code that came in the message. She sees her own words again, which never leave her browser except when she sends them |
| tell the house about a **special day** | Mis corazones, "Fechas especiales" | by hand, or with a code in Tienditas > "Tengo una palabra secreta" that begins with DIAS. No day is written in this folder, please keep it like that: the site is public |
| change **what is said** on such a day | `js/data/special-words.js` | plain lines |
| add **reference photos** | `reference-photos/` | private, ignored by git, see the README there |
| change the shape of the **saved progress** | `js/save/storage.js` | raise `VERSION`, add a step to `MIGRATIONS`, never remove one |

Testing: open `index.html?scene=love-snow` (any weather, or `cabin`). More switches are listed at the top of `js/main.js`.

**Never rename an `id`** of a thing or a piece of clothing. Her saved progress remembers it.

## The chess

- **What he teaches**: `js/data/chess-lessons.js`. A lesson is a list of small steps, each with one short sentence (`say`), a position (`fen`, hers are the light ones) and what she should do (`go`, `hearts`, `tap`, `want`, `line`, `play`). The top of the file explains each one. `quick` are the three moves behind "Ya entendí".
- **His letters and the way in**: `letters` and `path` in `js/data/chess-words.js`. At first only the lessons are open, then one game together, then everything. Whoever has finished a game before keeps everything open. To open everything by hand (F12, console): `Chess.unlock()`. The paper itself is `js/ui/letter.js`, for any stage.
- **Its sounds**: `js/game/chess/sounds.js` (move, take, check, mate, crown).
- **What he says**: `js/data/chess-words.js`. `{mine}` and `{yours}` become the name of a piece. What he explains while they play together is `coach` in there; when he says it: `js/game/chess/coach.js`.
- **The Spanish**: neutral, at most a little Colombian (dale, listo, de una). No Mexican words.
- **Her notebook**: `CHESS_PAGES` in `js/data/chess-book.js`, a page each, explained at the top of the file. How a page is recognised in a real game: `scan` in `js/game/chess/book.js`. Never change an `id`.
- **Puzzles ("Acertijos")**: `js/data/chess-puzzles.js`, one line each, explained at the top of the file. Every one was checked to have a single best solution, so do not change a position by hand. What he says there: `puzzles` in `js/data/chess-words.js`; the pages: `js/game/chess/puzzles.js`; crowns: `chess.puzzle` in `js/data/economy.js`. They open after all lessons and one win.
- **An open book**: the paper, and pages that turn by hand, are `js/ui/open-book.js`. Any other book can use it.
- **What he says about a finished game**: `review` in `js/data/chess-words.js`. The reasons he can give are `why` in there, and how they are found is `js/game/chess/review.js`. Names of openings: `js/data/chess-book.js`.
- **What it pays**: `chess` in `js/data/economy.js`. A game that is given up pays nothing.
- **How strong he is**: `LEVELS` at the top of `js/game/chess/engine.js`. `miss` is how often he overlooks something, `depth` how far he thinks.
- **What the animals say across the board**: `js/data/chess-rivals.js`. How each of them plays: `RIVALS` in `engine.js`.
- **New pieces or boards**: `js/game/chess/styles.js`, a line each; the price goes in `chess.styles` in `js/data/economy.js`. Look at every new one on every board: the pieces must stay clear.
- **What lies on the chess table** (the tab "Mesa" of the showcase): prices in `chess.table` in `js/data/economy.js`. A tablecloth is a line in `CLOTHS` in `js/game/chess/table.js`; a decoration is the id of any small thing of the shop. What she owns at home is free on this table.
- **Another chess set for the house**: any thing with `use: 'chess'` in its line opens it. With `does: 'chess', around: 44` (or `does: 'chess'` for a small one that stands on something) the two of them also sit down there on their own. When she sends them there, or touches it, they walk over, sit, and then the game opens; until she has begun something in it, a small sign hangs over it.

## The cooking

- **Recipes**: `js/data/recipes.js`, one each, explained at the top of the file: what he says in the book (`about`, `note`), at every step (`say`) and at the first bite (`end`), when it unlocks (`after`) and what it needs from the shop (`needs`). Never change an `id`.
- **More recipes**: `js/data/recipes-more.js`, written the same way, in chapters (`sushi`, `antojos`, `dulces`). They are opened with little spoons ("cucharitas"), which she only gets by cooking: what each one costs and what cooking gives is `recipes` and `spoons` under `kitchen` in `js/data/economy.js`. The tiramisu stays the last page.
- **What he says the rest of the time**: `js/data/kitchen-words.js`.
- **What it pays**: `kitchen` in `js/data/economy.js`: the first time, the last recipe, and again.
- **"Vajilla": plates, boards and knives**: drawn in `js/game/kitchen/food-tools.js`, named in `js/data/kitchen-words.js`, priced in `kitchen.plates`, `kitchen.boards` and `kitchen.knives` in `js/data/economy.js`.
- **The two letters** (the first time in the kitchen, and after the last recipe of all): `letters` in `js/data/kitchen-words.js`. One text for each paragraph.
- **"Haz la tuya"** (a pizza, cupcakes and a burger of her own): `js/data/kitchen-own.js`. One more topping is one more line `[id, name, look]`; its picture must exist in `js/game/kitchen/food-*.js`, and both the finished picture and the steps use it. Never change an `id`: what she has made is kept with them.
- **The real recipes ("Hacerla de verdad")**: `js/data/real-recipes.js`, one block for each dish, explained at the top of the file. Weight first, cups and spoons beside it. If you change an amount, change it in both, and look at the steps that name it. The times at the top add themselves up from the steps. They were put together from published recipes and checked on paper; if one of you cooks one and something should be different, this is the file.
- **A new step**: the verbs (`add`, `crack`, `stir`...) are in `js/game/kitchen/steps.js`. Every one must also work with clicks alone.
- **A tool in a step** is made with `tool()` in `steps.js`: it lies on the table and nothing moves before she takes it. Never let anything follow the mouse on its own.
- **He, she or both cook it in the room**: `js/themes/cooking.js`. There is nothing to write for a new recipe: what they do at the stove comes from its steps, and its picture is carried to the table. What they say: `room` in `js/data/kitchen-words.js`. What stands on the table is eaten at the next dinner.
- **The food**: drawn in `js/game/kitchen/food-*.js` and turned into characters by `food.js`. Look at anything new beside him and the table: same letters, same light.
- **Another stove**: any thing with `use: 'cook'` in its line opens the cookbook.

## The tutorials

- **What he says the first time** in the kitchen, at the garden table, at the pond and on the ice: `js/data/tours.js`. One block for each, in chapters; short sentences, one thing at a time.
- **What a step can do** (point at something, wait until she has done it, leave only one thing awake) is explained at the top of `js/ui/tour.js`. What each game lets it see and touch is `K`, at the end of its own file.
- They start on their own only for somebody who has done nothing in that game yet. Whoever has, is asked once. Where she is in it is kept in `tour` (`itour` for the ice) in the bag of the game.
- **Baits run out.** When the last one is eaten, the tray opens to make more. That is how the pond is meant to be played, so nothing may refill them on its own.

## The painting

- **What he says, names of tools, colours and frames**: `js/data/paint-words.js`. A comment on a finished drawing goes under `about`, with the id of the drawing.
- **A new drawing to colour in**: one block in `js/game/paint/drawings.js`, explained at the top of the file. Whatever is in front comes last, and it hides the lines behind it.
- **A new brush or stamp**: `TOOLS` and `STAMPS` in `js/game/paint/brush.js`.
- **Her pictures** are kept in her progress, up to 40, and are things of the house without a price: `js/game/paint/gallery.js`. The export code takes them along.
- **Another easel**: any thing with `does: 'easel'` and `use: 'paint'` in its line.

## The books

- **What he says, and the inks**: `js/data/book-words.js`.
- **A new cover drawing or colour**: `COVERS` and `COLORS` in `js/game/books/shelf.js`; the drawing itself goes under `motif`.
- **Her books** are kept in her progress, up to 40 of 80 pages each, and are things of the house without a price. The export code takes them along.
- **Another desk or bookcase**: `use: 'write'` or `use: 'library'` in its line.

## The garden

- **What can be sown, how long it takes, when it opens, and what he says**: `js/data/garden.js`. Hearts: `ECONOMY.garden`.
- **A new plant**: a line there with its `size`, what it likes in `care`, and its drawing in `js/game/garden/plants.js`, explained at the top of the file. How it is sown: `HOW` in `js/game/garden/work.js`.
- **What her hands do** (sowing, a visit while it grows, the harvest): `js/game/garden/work.js`, one small game for each step, with the rules of the kitchen's. The words of each step: `steps` in the data. The tools and the pots from close by: `js/game/garden/tools.js`.
- **Hojitas** are the garden's own money. What gives them: `ECONOMY.garden.leaves`. What they buy: `looks` (pots, painted in `DECO` in tools.js), `foods`, `cans` (painted in `CANS` in plants.js) and `things` for her table: how they look, where they stand and what they do is in `js/game/garden/yard.js`. Who asks for something: `asks`.
- **Another table to sow at**: `does: 'water'`, `use: 'garden'` and `gives: 'can'` in its line.

## The pond

- **Who lives in it, at what hour, how big, how strong, and what he says**: `js/data/fish.js`. Hearts: `ECONOMY.fishing`.
- **A new fish**: a line there, and its drawing in `js/game/fishing/art.js`. The fishing book gets its page and its silhouette by itself. `eats`, `place`, `deep` and `play` say what it likes; `fight`, what it does while she pulls (`corre salta hunde cabecea enreda`).
- **Perlitas** are the pond's own money. What gives them: `ECONOMY.fishing.pearls`. What they buy, all in `js/data/fish.js`: `rods`, `lures`, `nets`, `lines`, `cloths`, `toys`, and the `floats` with a price. Every catch also gives hearts.
- **What her hands do at the tray** (baits, lures, the card of a fish, cleaning a treasure): `js/game/fishing/bench.js`, one small game for each step; `steps` of a lure is the list of them. Its pictures: `js/game/fishing/gear.js`. The words of each step: `steps` in the data.
- **Ice fishing** (Cabaña Nevada, the short rod beside the bench): who lives there, the four places, what stands around the hole, the rods with `ice: 1`, the requests and his words are in `js/data/ice.js`. Hours there are what the sky does: `luna`, `aurora`, `nieve`. Pictures: `js/game/fishing/winter.js`. The hole and the water: `js/game/fishing/ice.js`. Opening it by hand: `js/game/fishing/hole.js`. How the lake looks from each place: `VIEWS` in `js/themes/love-snow.js`. A fight there may also have `roza`.
- **The bar while she pulls**: how fast the heart moves, how wide the zone is and how long it takes are in `N.press` and `pull` in `js/game/fishing/pond.js`; how it looks, `.fish-bar` in `css/fishing.css`.
- **A new koi**: also its `coat` in `js/themes/cherry-blossoms.js`, so that it can swim there.
- **The view from the bridge** is the scene `cherry-bridge`, at the end of `js/themes/cherry-blossoms.js`: the same pond with other eyes. It is not a weather, and the menu does not know it.

## What they do in the house

Three small files work together:

- `js/data/activities.js`: one line per activity. Its name, what the tag says, where it can happen, how often, how long, at what hours. `TASTES` says who likes what more than the others.
- `js/data/items.js`: a piece of furniture says what it is good for with `does: 'stove'`, or what it gives the room with `gives: 'tv'`.
- `js/themes/moments.js`: what one sees while it lasts. An activity without a moment simply uses a pose.

To add one: write the line in `ACTIVITIES`, give a piece of furniture the matching `does`, and, if it deserves something to look at, add `M.define('name', { begin, tick, back, front, end })`. The sounds are in `js/ui/house-sounds.js`.

"Probarse ropa": they walk to the mirror, the picture comes close and the wardrobe opens beside them (`js/themes/fitting.js`, `js/ui/wardrobe.js`). In `ACTIVITIES`, `told: true` means only when somebody is told to, `alone: true` only by themselves, `once: true` that there is only one of it in a room.

Music they play, or that the piano teaches: `js/data/tunes.js`. Only very old music that belongs to everybody; the notes are written as text (`C4:1 E4 G4:2`), and `learn: true` puts a tune on the keys of the piano (`js/ui/piano.js`).

What happens the first time a room is opened: `js/themes/openings.js`, for the sunny house `js/themes/openings-sun.js`. A thing with `secret: 'house/room'` in `js/data/items.js` stays out of the shop until that room is open.

Who likes which rooms, how long they stay and how much a full room puts them off: `LIKE`, `OWN` and `mood` in `js/engine/household.js`.

"Buenas noches" (behind "Llamar"): the order of the lights and the words are in `js/ui/good-night.js`.

Two rules that never change: whoever changes clothes is behind steam, a screen or a blanket the whole time, and nothing they do ever costs hearts or takes anything away.
