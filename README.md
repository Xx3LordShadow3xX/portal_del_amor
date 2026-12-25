# Para mi cati hermosa 💗

A love letter that plays music. A small Spanish-language player floats over seven animated worlds, and every one of them is painted live out of text characters.

No framework, no build step, no server: open `index.html` in a browser.

## The seven weathers

| Weather | What is in it | Try |
|---|---|---|
| Heart Rain | A giant heart beating behind storm clouds, two people under an umbrella, rain that leans with the wind | Click anywhere |
| Love Snow | A moonlit canyon with a waterfall, a cabin, northern lights, Santa, frost on the glass | Sweep the snow off the card |
| Rose Petals | A rose that blooms under a flowered arch at sunset | Click for petals |
| Cherry Blossoms | A red bridge and a koi pond on a pale morning | Rest the cursor on the water |
| Starry Romance | Two glowing jellyfish over a quiet lake, a boat with a lantern | Let the cursor rest among the stars |
| Sunny Bliss | Sunflowers and butterflies in the last golden light | Move through the grass |
| Clear Sky | Ribbons of light. The calm one, and the first one you see | Move slowly |

## How it is put together

```
index.html
css/      fonts.css (embedded handwriting), styles.css
js/
  engine/   noise, color, ascii-renderer, raster, physics, composer, interactive
  weather.js    the stage: one canvas, one loop, one scene at a time
  themes/   one file per weather
  ui/       shell, loader, weather-menu, music-visualizer, song-pulse, heart-burst
  music.js      the player
  main.js       puts it all together
songs/
```

**The engine.** The screen is a grid of about 275 x 84 cells. Each cell has a character, an ink colour and a background colour for its upper and lower half. Scenes draw into that grid with noise, particles and lit 3D shapes; the engine then picks the character whose ink best matches the light in each cell. WebGL2 adds the glow and the frosted glass. Without WebGL2, a plain canvas shows a simpler version.

**A scene** is a list of small layers, painted back to front:

```js
WOL.defineTheme('my-weather', {
  accent: '#ff66a3', wind: 'petal',
  setup(S) { /* build things on S */ },
  update(S) { /* move them, S.dt seconds */ },
  layers: [
    { name: 'sky', fps: 15, draw(fb, t, S) {} },   // redrawn 15 times a second
    { name: 'hills', bake(fb, S) {} },             // painted once
    { name: 'petals', draw(fb, t, S) {} }          // every frame
  ]
});
```

Scenes own no timers, listeners or page elements. Everything lives on `S`, which is thrown away when the weather changes, so nothing can leak from one scene into the next.

## Changing things

- **Add a song:** put the MP3 in `songs/` and add a line to `playlist` in `js/music.js`. The water in the player follows measured loudness from `js/ui/song-pulse.js`; a song that is not in that table still plays and gets a gentle made-up pulse.
- **Change the words:** they are in `index.html`.
- **Add a weather:** a new file in `js/themes/`, a script tag and a menu button in `index.html`.

For testing, `index.html?scene=love-snow` opens straight into a weather, and `?2d` forces the plain canvas.

## Credits

Handwriting: Playwrite CO by The Playwrite Project Authors, SIL Open Font License 1.1.

Made with 💗 for Cati
