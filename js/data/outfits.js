/* ========================================
   OUTFITS: everything that can be worn, and when it is worn.

   A wearable is a layer that the rig (js/engine/couple.js) paints on the
   body in every pose. It is described with words and numbers, never with a
   picture. How to add one from a photo: docs/outfit-guide.md

   { id, name (Spanish), en, who, slot, price | free: true, tags, wear }
     who    'him' | 'her' | 'both' | 'cat' | 'dog' | 'pup' | 'luna' | 'saga' | 'pets' (any of them)
     slot   dress | top | bottom | outer | shoes | hat | hair | glasses | scarf | jewelry | ears | wrist | gloves | bag
            (pets: collar | hat). One thing per slot; a dress takes the place of top and bottom.
            'scarf' is everything around the neck: ties too. 'jewelry' is a necklace, 'ears' earrings,
            'wrist' a bracelet
     tags   cold | hot | rain | casual | formal | night | accessory   where it feels at home. The
            wardrobe shows those first, and "Sorpréndeme" chooses by them
     wear   what is painted. Colours '#hex', everything with ? may be left out
       dress    { color, hem, flare, sleeves, skirt?, trim?, belt?, print?, + details }
       top      { color, sleeves, hem?, trim?, belt?, print?, + details }
       bottom   { color, cut: 'pants' | 'shorts' | 'skirt', to?, hem?, flare?, trim?, print?, pleats?, bib?, wide?, pocket?, belt?, buckle? }
       outer    { color, hem, flare?, sleeves? (0 = a vest: the sleeves below show), trim?, belt?, print?, open?, thin?, + details }
       shoes    { color, high?, sole?, cuff?, sock?, open?, heel? }
                high: 0 shoe, 0.3 ankle boot, 0.9 tall boot. cuff: fur or lining at the top of a boot.
                sock: a sock above the shoe. open: a sandal. heel: a small heel
       gloves   { color }
       scarf    { color, stripe?, long? }     long: its end is seen from every side
       tie      { color }
       wrist    { color, face? }   face: a watch
       bag      { color, kind: 'side' | 'back', flap?, size? }     over the shoulder, or on the back
       head     [ parts ]   for hat, hair, glasses, jewelry and ears, see below
     hem      how far it reaches down the leg: 0.12 hip, 0.5 half thigh, 1 knee, 2 ankle
     flare    how wide the hem swings: 0.004 straight, 0.05 a full skirt
     sleeves  0 none, 1 short, 2 long
     to       where trousers end: 0.3 short shorts, 0.5 knee, 1 ankle
     print    { kind: 'stripes' | 'pinstripes' | 'dots' | 'plaid' | 'flowers' | 'hearts' | 'stars' |
              'sequins' | 'zigzag', color, size?, r? }
              size: 1 = as drawn. r: how large each dot is (0.26)
     pleats   folds from waist to hem: 6 wide ones, 10 fine ones
     bib      true: dungarees, with straps over the shoulders
     wide     0..1 how wide the legs of trousers are     pocket  '#hex' a flap pocket on each thigh
     cord     '#hex' the ends of a drawstring
     buckle   '#hex' studs and a buckle on the belt of a skirt or trousers
     details of dress, top and outer
       neck     true: closed up to the chin        low    0..1 a neckline that shows the skin
       front    '#hex' a line of buttons down the front
       chest    '#hex' a band across the chest     mark   { shape: 'heart' | 'star' | 'flower' | 'disc' | 'patch', color, r?, side? }
       straps   true: bare shoulders with thin straps     strapless  true: bare shoulders without them
       lace     '#hex' lace along such a neckline, with a tiny bow     edge  '#hex' a thin chain there
       crop     true: ends above the waist     zip  '#hex' a zip     henley  '#hex' three small buttons
       arms     a print of its own for the sleeves of a jacket
       ruffles  1..3 flounces at the hem of a dress
       collar   '#hex' the collar of a shirt
       motif    { kind: 'deer' | 'oars' | 'faded' | 'star' | 'ball', color, back? }  a picture on
              the chest. back = the trees behind the deer, the ring around the star, the
              string of the mirror ball. faded: any washed-out print
       puff     true: round little sleeves         knit   true: ribbed wool
       hood     'up' | 'down'                      fur    '#hex' the edge of the hood
       gloss    0..1 how much it shines, like a raincoat. In the rain everything over it shines a little

     Parts of the head. Heads are balls: lon = degrees around it (0 between
     the eyes, 90 her left ear, 180 the back), v = height (-1 chin, 0 eyes, 1 crown),
     sizes in half heads. The rig turns them with the head and hides what is behind.
       { cap: '#hex', base?, tall?, wide?, flat?, flowers?: ['#hex', ...] }  something that covers the
                                                   crown. flat: 0 round, 1 like a box. flowers: a print
       { brim: '#hex', at?, wide?, droop?, deep? } a brim all around. deep: how much of it is seen from above
       { peak: '#hex', at?, long? }                the visor of a cap
       { beret: '#hex' }                           soft and tilted to one side
       { band: '#hex', at?, thick?, wide? }        a ribbon or headband around the head
       { pom: '#hex' }                             a pompom on top
       { arc: '#hex' }                             a band over the crown, from ear to ear
       { crown: '#hex', gem? }                     a small tiara
       { wreath: ['#hex', ...], at? }              flowers all around
       { bead: '#hex', shape?, lon, v, r, both? }  shape: disc | heart | bow | flower | star | ear |
                                                   strawberry | hoop | stone | patch
                                                   both: the same on the other side
       { lens: '#hex' | null, frame: '#hex', r?, square? }        glasses
       { chain: '#hex', bead?: '#hex', shape?, r?, long?, thick? }  a necklace and what hangs on it

     For the pets: { collar: { color, bell?, bow?, tag? }, scarf: { color, stripe? }, head: [ parts ] }
     Of the parts they know cap, brim, peak, band, pom, bead and frame/lens
   ======================================== */

/* When each weather is worn how. A name, or a function of the hour (0..24).
   Change it freely: the wardrobe reads from here which weathers it names */
const THEME_CONTEXT = {
  'clear-sky': hour => hour >= 19 || hour < 6 ? 'night' : 'default',
  'heart-rain': 'rain',
  'love-snow': 'cold',
  'rose-petals': 'default',
  'cherry-blossoms': 'hot',
  'starry-romance': 'night',
  'sunny-bliss': 'hot',
  'cabin': 'default'
};

/* What they wear until she changes it */
const ORIGINAL_OUTFITS = {
  him: {
    default: { top: 'him-tee-deer', bottom: 'him-cargo-khaki', shoes: 'him-sneakers-leather' },
    hot:     { top: 'him-tee-oars', bottom: 'him-shorts-olive', shoes: 'him-sneakers-leather' },
    cold:    { outer: 'him-coat-blue', bottom: 'him-trousers-dark', shoes: 'him-boots-brown', scarf: 'him-scarf-mustard' },
    rain:    { outer: 'him-raincoat-indigo', bottom: 'him-trousers-dark', shoes: 'him-shoes-black' },
    night:   { top: 'him-jacket-evening', bottom: 'him-trousers-evening', shoes: 'him-shoes-evening' }
  },
  her: {
    default: { dress: 'her-dress-dotted', shoes: 'her-flipflops', jewelry: 'her-necklace-strawberry' },
    hot:     { top: 'her-top-red', bottom: 'her-jeans-cargo', shoes: 'her-sneakers', jewelry: 'her-necklace-strawberry' },
    cold:    { outer: 'her-coat-rose', bottom: 'her-tights-plum', shoes: 'her-boots-brown', scarf: 'her-scarf-cream', hat: 'her-hat-cream' },
    rain:    { outer: 'her-raincoat-cherry', bottom: 'her-tights-plum-dark', shoes: 'her-rainboots-wine' },
    night:   { dress: 'her-gown-orchid', shoes: 'her-shoes-orchid' }
  },
  cat: { default: {} },
  dog: { default: {} },
  pup: { default: {} },
  luna: { default: {} },
  saga: { default: {} }
};

const WEARABLES = [
  /* ---------- His: the first clothes he wore here ---------- */
  { id: 'him-shirt-sky', name: 'Camisa celeste', en: 'sky blue shirt', who: 'him', slot: 'top', free: true, tags: ['casual', 'hot'], wear: { top: { color: '#ccdbfa', sleeves: 2 } } },
  { id: 'him-trousers-navy', name: 'Pantalón azul', en: 'navy trousers', who: 'him', slot: 'bottom', free: true, tags: ['casual'], wear: { bottom: { color: '#384575', cut: 'pants' } } },
  { id: 'him-shoes-brown', name: 'Zapatos cafés', en: 'brown shoes', who: 'him', slot: 'shoes', free: true, tags: ['casual'], wear: { shoes: { color: '#4d332e' } } },
  { id: 'him-coat-blue', name: 'Abrigo azul', en: 'blue winter coat', who: 'him', slot: 'outer', free: true, tags: ['cold'], wear: { outer: { color: '#38579e', hem: 0.5, flare: 0.012 } } },
  { id: 'him-trousers-dark', name: 'Pantalón oscuro', en: 'dark trousers', who: 'him', slot: 'bottom', free: true, tags: ['cold', 'rain'], wear: { bottom: { color: '#292b47', cut: 'pants' } } },
  { id: 'him-boots-brown', name: 'Botas de nieve', en: 'snow boots', who: 'him', slot: 'shoes', free: true, tags: ['cold'], wear: { shoes: { color: '#33211a' } } },
  { id: 'him-scarf-mustard', name: 'Bufanda mostaza', en: 'mustard scarf', who: 'him', slot: 'scarf', free: true, tags: ['cold'], wear: { scarf: { color: '#f2b84d' } } },
  { id: 'him-raincoat-indigo', name: 'Gabardina índigo', en: 'indigo raincoat', who: 'him', slot: 'outer', free: true, tags: ['rain'], wear: { outer: { color: '#4d528f', hem: 0.62, flare: 0.012 } } },
  { id: 'him-shoes-black', name: 'Zapatos negros', en: 'black shoes', who: 'him', slot: 'shoes', free: true, tags: ['rain', 'formal', 'night'], wear: { shoes: { color: '#1f1a24' } } },
  { id: 'him-jacket-evening', name: 'Saco de noche', en: 'evening jacket', who: 'him', slot: 'top', free: true, tags: ['formal', 'night'], wear: { top: { color: '#3d4580', sleeves: 2, hem: 0.2, flare: 0.006 } } },
  { id: 'him-trousers-evening', name: 'Pantalón de vestir', en: 'evening trousers', who: 'him', slot: 'bottom', free: true, tags: ['formal', 'night'], wear: { bottom: { color: '#292e57', cut: 'pants' } } },
  { id: 'him-shoes-evening', name: 'Zapatos de gala', en: 'evening shoes', who: 'him', slot: 'shoes', free: true, tags: ['formal', 'night'], wear: { shoes: { color: '#1a141a' } } },

  /* ---------- Hers: the first clothes she wore here ---------- */
  { id: 'her-dress-coral', name: 'Vestido coral', en: 'coral summer dress', who: 'her', slot: 'dress', free: true, tags: ['hot', 'casual'], wear: { dress: { color: '#ff5c7a', hem: 0.98, flare: 0.052, sleeves: 0 } } },
  { id: 'her-shoes-coral', name: 'Zapatitos coral', en: 'coral shoes', who: 'her', slot: 'shoes', free: true, tags: ['hot', 'casual'], wear: { shoes: { color: '#e64d5c' } } },
  { id: 'her-coat-rose', name: 'Abrigo rosa', en: 'rose winter coat', who: 'her', slot: 'outer', free: true, tags: ['cold'], wear: { outer: { color: '#fa6b80', hem: 0.85, flare: 0.036 } } },
  { id: 'her-tights-plum', name: 'Medias ciruela', en: 'plum tights', who: 'her', slot: 'bottom', free: true, tags: ['cold'], wear: { bottom: { color: '#4d3347', cut: 'pants' } } },
  { id: 'her-boots-brown', name: 'Botas cafés', en: 'brown boots', who: 'her', slot: 'shoes', free: true, tags: ['cold'], wear: { shoes: { color: '#804d33' } } },
  { id: 'her-scarf-cream', name: 'Bufanda crema', en: 'cream scarf', who: 'her', slot: 'scarf', free: true, tags: ['cold'], wear: { scarf: { color: '#fff0e6' } } },
  { id: 'her-hat-cream', name: 'Gorrito de lana', en: 'wool hat with a pompom', who: 'her', slot: 'hat', free: true, tags: ['cold'], wear: { head: [{ cap: '#fff0e6' }, { pom: '#fff0e6' }] } },
  { id: 'her-raincoat-cherry', name: 'Impermeable cereza', en: 'cherry raincoat', who: 'her', slot: 'outer', free: true, tags: ['rain'], wear: { outer: { color: '#f2476b', hem: 0.92, flare: 0.04 } } },
  { id: 'her-tights-plum-dark', name: 'Medias oscuras', en: 'dark tights', who: 'her', slot: 'bottom', free: true, tags: ['rain'], wear: { bottom: { color: '#472942', cut: 'pants' } } },
  { id: 'her-rainboots-wine', name: 'Botas de lluvia', en: 'wine rain boots', who: 'her', slot: 'shoes', free: true, tags: ['rain'], wear: { shoes: { color: '#801f33' } } },
  { id: 'her-gown-orchid', name: 'Vestido de noche', en: 'long orchid gown', who: 'her', slot: 'dress', free: true, tags: ['formal', 'night'], wear: { dress: { color: '#db57b8', hem: 1.8, flare: 0.042, sleeves: 0 } } },
  { id: 'her-shoes-orchid', name: 'Zapatos orquídea', en: 'orchid shoes', who: 'her', slot: 'shoes', free: true, tags: ['formal', 'night'], wear: { shoes: { color: '#b34d80' } } },

  /* ---------- The clothes they really wear: his ---------- */
  { id: 'him-tee-deer', name: 'Camiseta del venado', en: 'green T-shirt with a deer', who: 'him', slot: 'top', free: true, tags: ['casual'], wear: { top: { color: '#1f5a45', sleeves: 1, motif: { kind: 'deer', color: '#c8703a', back: '#6d8a80' } } } },
  { id: 'him-tee-oars', name: 'Camiseta de los remos', en: 'white T-shirt with crossed oars', who: 'him', slot: 'top', free: true, tags: ['casual', 'hot'], wear: { top: { color: '#f4f2ec', sleeves: 1, motif: { kind: 'oars', color: '#6f7a3c' } } } },
  { id: 'him-tee-faded', name: 'Camiseta gris estampada', en: 'grey T-shirt with a faded print', who: 'him', slot: 'top', free: true, tags: ['casual', 'hot'], wear: { top: { color: '#a9abb2', sleeves: 1, motif: { kind: 'faded', color: '#6f7650' } } } },
  { id: 'him-polo-pink', name: 'Polo rosa', en: 'pale pink polo shirt', who: 'him', slot: 'top', free: true, tags: ['casual', 'hot', 'formal'], wear: { top: { color: '#f3cdd2', sleeves: 1, collar: '#fbe2e4' } } },
  { id: 'him-polo-white', name: 'Polo blanco', en: 'white polo shirt', who: 'him', slot: 'top', free: true, tags: ['casual', 'hot', 'formal'], wear: { top: { color: '#f3f0ee', sleeves: 1, collar: '#cfd2de' } } },
  { id: 'him-cargo-khaki', name: 'Pantalón cargo', en: 'khaki cargo trousers', who: 'him', slot: 'bottom', free: true, tags: ['casual'], wear: { bottom: { color: '#b89f78', cut: 'pants', wide: 0.25, pocket: '#a08962' } } },
  { id: 'him-shorts-olive', name: 'Bermuda oliva', en: 'dark olive shorts', who: 'him', slot: 'bottom', free: true, tags: ['hot', 'casual'], wear: { bottom: { color: '#4a4a3a', cut: 'shorts', to: 0.44 } } },
  { id: 'him-sneakers-leather', name: 'Tenis de cuero blancos', en: 'white leather trainers', who: 'him', slot: 'shoes', free: true, tags: ['casual', 'hot', 'night'], wear: { shoes: { color: '#fbf9f6', sole: '#e4ded6' } } },
  { id: 'him-bracelet-braided', name: 'Pulsera trenzada', en: 'thin braided bracelet', who: 'him', slot: 'wrist', free: true, tags: ['casual', 'accessory'], wear: { wrist: { color: '#1c181c' } } },
  { id: 'him-tee-star', name: 'Camiseta de la estrella', en: 'navy T-shirt with a big star', who: 'him', slot: 'top', free: true, tags: ['casual', 'hot'], wear: { top: { color: '#27325c', sleeves: 1, motif: { kind: 'star', color: '#f2efe8', back: '#c23a3e' } } } },
  { id: 'him-tee-charcoal', name: 'Camiseta gris oscura', en: 'dark grey T-shirt', who: 'him', slot: 'top', free: true, tags: ['casual', 'hot', 'night'], wear: { top: { color: '#4a4a54', sleeves: 1 } } },
  { id: 'him-tee-sand', name: 'Camiseta arena', en: 'sand T-shirt', who: 'him', slot: 'top', free: true, tags: ['casual', 'hot'], wear: { top: { color: '#d3b78e', sleeves: 1 } } },
  { id: 'him-polo-navy', name: 'Polo azul marino', en: 'navy polo shirt', who: 'him', slot: 'top', free: true, tags: ['casual', 'hot', 'formal', 'night'], wear: { top: { color: '#2b3766', sleeves: 1, collar: '#3d4b82' } } },
  { id: 'him-polo-grey', name: 'Polo gris', en: 'heather grey polo shirt', who: 'him', slot: 'top', free: true, tags: ['casual', 'hot', 'formal'], wear: { top: { color: '#a3a6b0', sleeves: 1, collar: '#8b8e9a' } } },
  { id: 'him-jacket-bomber', name: 'Chaqueta bomber negra', en: 'black bomber jacket', who: 'him', slot: 'outer', free: true, tags: ['cold', 'casual', 'night'], wear: { outer: { color: '#34323e', hem: 0.16, flare: 0.012, trim: '#7c7f90', thin: true, open: true, zip: '#d6dbe6', mark: { shape: 'patch', color: '#f4f2f0', r: 0.017, side: 0.62 } } } },
  { id: 'him-jacket-canvas', name: 'Chaqueta gris con capucha', en: 'grey canvas jacket with a hood', who: 'him', slot: 'outer', free: true, tags: ['cold', 'casual', 'rain'], wear: { outer: { color: '#8b8d94', hem: 0.24, flare: 0.01, thin: true, open: true, hood: 'down', zip: '#3a3842' } } },
  { id: 'him-trousers-olive', name: 'Pantalón oliva con correa', en: 'olive trousers with a leather belt', who: 'him', slot: 'bottom', free: true, tags: ['casual', 'formal'], wear: { bottom: { color: '#6a6c44', cut: 'pants', belt: '#7a4a2a' } } },
  { id: 'him-jeans-light', name: 'Jean claro', en: 'light blue jeans', who: 'him', slot: 'bottom', free: true, tags: ['casual', 'hot'], wear: { bottom: { color: '#93b2d6', cut: 'pants' } } },
  { id: 'him-trousers-black', name: 'Pantalón negro', en: 'black trousers', who: 'him', slot: 'bottom', free: true, tags: ['casual', 'night', 'cold'], wear: { bottom: { color: '#282630', cut: 'pants' } } },
  { id: 'him-cargo-grey', name: 'Pantalón cargo gris', en: 'grey cargo trousers', who: 'him', slot: 'bottom', free: true, tags: ['casual', 'cold', 'rain'], wear: { bottom: { color: '#7e818c', cut: 'pants', wide: 0.25, pocket: '#686b78' } } },
  { id: 'him-chinos-sand', name: 'Pantalón arena de cordón', en: 'sand drawstring trousers', who: 'him', slot: 'bottom', free: true, tags: ['casual', 'hot', 'formal'], wear: { bottom: { color: '#d9c39c', cut: 'pants', wide: 0.15, cord: '#fbf4e6' } } },
  { id: 'him-runners-silver', name: 'Tenis plateados', en: 'silver-grey running shoes', who: 'him', slot: 'shoes', free: true, tags: ['casual', 'hot', 'cold'], wear: { shoes: { color: '#b4bac8', sole: '#eef0f6' } } },
  { id: 'him-watch-dark', name: 'Reloj oscuro', en: 'dark wristwatch', who: 'him', slot: 'wrist', free: true, tags: ['casual', 'formal', 'night', 'accessory'], wear: { wrist: { color: '#221e26', face: '#8fa2c0' } } },
  { id: 'him-cap-tropical', name: 'Gorra tropical', en: 'cap with leaves and flowers', who: 'him', slot: 'hat', free: true, tags: ['hot', 'casual', 'accessory'], wear: { head: [{ cap: '#223056', base: 0.4, tall: 0.84, wide: 1.12, flowers: ['#36a89e', '#e8483c', '#3fb8a6', '#f29a3c'] }, { peak: '#1c2848', at: 0.42, long: 0.8 }] } },

  /* ---------- The clothes they really wear: hers ---------- */
  { id: 'her-dress-dotted', name: 'Vestido negro de puntitos', en: 'short black dress with small white dots', who: 'her', slot: 'dress', free: true, tags: ['hot', 'casual'], wear: { dress: { color: '#26212e', hem: 0.6, flare: 0.034, sleeves: 0, straps: true, lace: '#fbf6f2', ruffles: 2, print: { kind: 'dots', color: '#f2eef2', size: 0.95, r: 0.17 } } } },
  { id: 'her-gown-sequins', name: 'Vestido de lentejuelas', en: 'wine red evening dress with sequins', who: 'her', slot: 'dress', free: true, tags: ['night', 'formal'], wear: { dress: { color: '#8a1230', hem: 1.55, flare: 0.012, sleeves: 0, straps: true, print: { kind: 'sequins', color: '#ffb4b8', size: 0.9 } } } },
  { id: 'her-dress-black', name: 'Vestido negro recto', en: 'short black strapless dress', who: 'her', slot: 'dress', free: true, tags: ['night', 'formal'], wear: { dress: { color: '#24202c', hem: 0.56, flare: 0.006, sleeves: 0, strapless: true } } },
  { id: 'her-skirt-burgundy', name: 'Minifalda de cuero', en: 'burgundy leather mini skirt', who: 'her', slot: 'bottom', free: true, tags: ['casual', 'night'], wear: { bottom: { color: '#6e1f34', cut: 'skirt', hem: 0.48, flare: 0.02, belt: '#2a1c22', buckle: '#d8dce6' } } },
  { id: 'her-top-black', name: 'Blusa negra de tiritas', en: 'black top with thin straps', who: 'her', slot: 'top', free: true, tags: ['casual', 'night', 'hot'], wear: { top: { color: '#28232e', sleeves: 0, straps: true } } },
  { id: 'her-top-red', name: 'Top rojo con encaje', en: 'red strapless top with lace', who: 'her', slot: 'top', free: true, tags: ['hot', 'casual', 'night'], wear: { top: { color: '#c9263a', sleeves: 0, strapless: true, lace: '#f7c9cd' } } },
  { id: 'her-jeans-cargo', name: 'Jean cargo claro', en: 'light blue wide cargo jeans', who: 'her', slot: 'bottom', free: true, tags: ['casual', 'hot'], wear: { bottom: { color: '#9dbbdc', cut: 'pants', wide: 1, pocket: '#86a6cc' } } },
  { id: 'her-necklace-strawberry', name: 'Collar de fresa', en: 'gold necklace with a strawberry', who: 'her', slot: 'jewelry', free: true, tags: ['casual', 'hot', 'night', 'accessory'], wear: { head: [{ chain: '#ffd98a', bead: '#ee2a3c', shape: 'strawberry', r: 0.36, long: 0.03 }] } },
  { id: 'her-earrings-hoops', name: 'Argollas doradas', en: 'gold hoop earrings', who: 'her', slot: 'ears', free: true, tags: ['casual', 'night', 'accessory'], wear: { head: [{ bead: '#ffd24a', shape: 'hoop', lon: 86, v: -0.4, r: 0.26, both: true }] } },
  { id: 'her-bracelet-gold', name: 'Pulsera dorada', en: 'thin gold bracelet', who: 'her', slot: 'wrist', free: true, tags: ['casual', 'night', 'accessory'], wear: { wrist: { color: '#ffce54' } } },
  { id: 'her-flipflops', name: 'Chanclas negras', en: 'black flip-flops', who: 'her', slot: 'shoes', free: true, tags: ['hot', 'casual'], wear: { shoes: { color: '#1f1b22', open: true } } },
  { id: 'her-hoodie-crop', name: 'Buzo corto negro', en: 'black cropped hoodie', who: 'her', slot: 'top', free: true, tags: ['casual', 'cold', 'rain'], wear: { top: { color: '#2a2630', sleeves: 2, crop: true, hood: 'down', zip: '#d6dbe6' } } },
  { id: 'her-top-ribbed', name: 'Blusa negra manga larga', en: 'black ribbed top with small buttons', who: 'her', slot: 'top', free: true, tags: ['casual', 'cold', 'night', 'rain', 'formal'], wear: { top: { color: '#2b2732', sleeves: 2, low: 0.35, knit: true, henley: '#e6e0ea' } } },
  { id: 'her-top-white', name: 'Top blanco con cadenita', en: 'white strapless top with a gold chain', who: 'her', slot: 'top', free: true, tags: ['hot', 'casual', 'night'], wear: { top: { color: '#f7f3f0', sleeves: 0, strapless: true, edge: '#e8b84a' } } },
  { id: 'her-tee-disco', name: 'Camiseta de bola disco', en: 'white cropped T-shirt with a mirror ball', who: 'her', slot: 'top', free: true, tags: ['casual', 'hot', 'night'], wear: { top: { color: '#f5f2f4', sleeves: 1, crop: true, motif: { kind: 'ball', color: '#7d86a4', back: '#5c627c' } } } },
  { id: 'her-jacket-stripes', name: 'Chaqueta de cuero con rayas', en: 'black leather jacket with white stripes', who: 'her', slot: 'outer', free: true, tags: ['cold', 'casual', 'night'], wear: { outer: { color: '#24212a', hem: 0.12, flare: 0.01, thin: true, open: true, gloss: 0.5, arms: { kind: 'stripes', color: '#f0eef2', size: 1.5 }, mark: { shape: 'star', color: '#f4f2f4', r: 0.024, side: 0.6 } } } },
  { id: 'her-jacket-leather', name: 'Chaqueta de cuero café', en: 'brown leather jacket', who: 'her', slot: 'outer', free: true, tags: ['cold', 'casual', 'night'], wear: { outer: { color: '#7a4a30', hem: 0.12, flare: 0.01, thin: true, open: true, gloss: 0.5, zip: '#e2c79a' } } },
  { id: 'her-skirt-denim', name: 'Minifalda de jean', en: 'denim mini skirt with a frayed hem', who: 'her', slot: 'bottom', free: true, tags: ['casual', 'hot', 'night'], wear: { bottom: { color: '#5a82bc', cut: 'skirt', hem: 0.48, flare: 0.022, trim: '#dfe8f4' } } },
  { id: 'her-jeans-grey', name: 'Jean gris', en: 'grey jeans', who: 'her', slot: 'bottom', free: true, tags: ['casual', 'cold', 'rain'], wear: { bottom: { color: '#878a96', cut: 'pants', wide: 0.3 } } },
  { id: 'her-necklace-stone', name: 'Collar de piedra oscura', en: 'silver necklace with a dark stone', who: 'her', slot: 'jewelry', free: true, tags: ['night', 'formal', 'casual', 'accessory'], wear: { head: [{ chain: '#e4e8f4', bead: '#e8ecf6', shape: 'stone', r: 0.3, long: 0.035 }] } },
  { id: 'her-watch-silver', name: 'Reloj plateado', en: 'silver wristwatch', who: 'her', slot: 'wrist', free: true, tags: ['casual', 'formal', 'accessory'], wear: { wrist: { color: '#ccd2e0', face: '#fbfbff' } } },
  { id: 'her-bracelet-thread', name: 'Pulsera de hilo rojo', en: 'red thread bracelet', who: 'her', slot: 'wrist', free: true, tags: ['casual', 'hot', 'accessory'], wear: { wrist: { color: '#d8283a' } } },

  /* ---------- His: more to choose from ---------- */
  { id: 'him-tee-white', name: 'Camiseta blanca', en: 'white T-shirt', who: 'him', slot: 'top', free: true, tags: ['casual', 'hot'], wear: { top: { color: '#f6f1ea', sleeves: 1 } } },
  { id: 'him-tee-sailor', name: 'Camiseta marinera', en: 'striped T-shirt', who: 'him', slot: 'top', free: true, tags: ['casual', 'hot'], wear: { top: { color: '#f6efe4', sleeves: 1, print: { kind: 'stripes', color: '#2c4a90', size: 1.1 } } } },
  { id: 'him-shirt-guayabera', name: 'Guayabera blanca', en: 'white guayabera shirt', who: 'him', slot: 'top', price: 35, tags: ['hot', 'formal', 'casual', 'night'], wear: { top: { color: '#fbf6ea', sleeves: 1, hem: 0.24, flare: 0.006, front: '#cbb99c', print: { kind: 'pinstripes', color: '#e6dbc6', size: 1.5 } } } },
  { id: 'him-shirt-plaid', name: 'Camisa de cuadros', en: 'red plaid shirt', who: 'him', slot: 'top', price: 25, tags: ['casual', 'cold'], wear: { top: { color: '#b8433c', sleeves: 2, print: { kind: 'plaid', color: '#2c1a30', size: 1.4 } } } },
  { id: 'him-sweater-pine', name: 'Suéter verde pino', en: 'pine green sweater', who: 'him', slot: 'top', free: true, tags: ['cold', 'casual', 'rain'], wear: { top: { color: '#3f7a5e', sleeves: 2, hem: 0.16, neck: true, knit: true } } },
  { id: 'him-sweater-nordic', name: 'Suéter nórdico', en: 'Nordic sweater', who: 'him', slot: 'top', price: 45, tags: ['cold', 'casual'], wear: { top: { color: '#2f4a78', sleeves: 2, hem: 0.16, neck: true, chest: '#f4ece0', trim: '#f4ece0' } } },
  { id: 'him-jacket-denim', name: 'Chaqueta de jean', en: 'denim jacket', who: 'him', slot: 'outer', price: 40, tags: ['casual', 'hot'], wear: { outer: { color: '#5b84b8', hem: 0.14, flare: 0.004, thin: true, open: true, trim: '#86a8d0' } } },
  { id: 'him-hoodie-grey', name: 'Buzo con capucha', en: 'grey hoodie', who: 'him', slot: 'top', price: 30, tags: ['casual', 'cold', 'rain'], wear: { top: { color: '#a3a6b8', sleeves: 2, hem: 0.16, hood: 'down', knit: true, front: '#e8e6ee' } } },
  { id: 'him-coat-camel', name: 'Abrigo camel', en: 'camel coat', who: 'him', slot: 'outer', price: 60, tags: ['cold', 'formal', 'night'], wear: { outer: { color: '#c08a52', hem: 0.86, flare: 0.014, open: true } } },
  { id: 'him-parka-olive', name: 'Parka con capucha', en: 'olive parka with a fur hood', who: 'him', slot: 'outer', price: 70, tags: ['cold'], wear: { outer: { color: '#68744a', hem: 0.5, flare: 0.012, hood: 'up', fur: '#e6d6bc', front: '#4a5434' } } },
  { id: 'him-raincoat-green', name: 'Impermeable verde', en: 'green raincoat', who: 'him', slot: 'outer', free: true, tags: ['rain'], wear: { outer: { color: '#2f8a72', hem: 0.6, flare: 0.016, hood: 'up', gloss: 0.8, front: '#1f5f50' } } },
  { id: 'him-jeans', name: 'Jean azul', en: 'blue jeans', who: 'him', slot: 'bottom', free: true, tags: ['casual', 'cold', 'rain'], wear: { bottom: { color: '#47689e', cut: 'pants' } } },
  { id: 'him-shorts-navy', name: 'Bermuda azul', en: 'navy shorts', who: 'him', slot: 'bottom', free: true, tags: ['hot', 'casual'], wear: { bottom: { color: '#3c4f86', cut: 'shorts', to: 0.46 } } },
  { id: 'him-trousers-grey', name: 'Pantalón gris', en: 'grey pinstriped trousers', who: 'him', slot: 'bottom', price: 25, tags: ['formal', 'night'], wear: { bottom: { color: '#8488a0', cut: 'pants', print: { kind: 'pinstripes', color: '#666a86', size: 1.1 } } } },
  { id: 'him-sneakers', name: 'Tenis blancos', en: 'white trainers', who: 'him', slot: 'shoes', free: true, tags: ['casual', 'hot'], wear: { shoes: { color: '#f2f0ee', sole: '#c8c6cc' } } },
  { id: 'him-boots-leather', name: 'Botas de cuero', en: 'leather boots', who: 'him', slot: 'shoes', price: 40, tags: ['cold', 'casual', 'rain'], wear: { shoes: { color: '#7a4a2c', high: 0.34, sole: '#3a241c' } } },
  { id: 'him-rainboots', name: 'Botas de lluvia', en: 'rain boots', who: 'him', slot: 'shoes', price: 20, tags: ['rain'], wear: { shoes: { color: '#2c5f56', high: 0.7, sole: '#e8d08a' } } },
  { id: 'him-sandals', name: 'Sandalias de cuero', en: 'leather sandals', who: 'him', slot: 'shoes', price: 15, tags: ['hot'], wear: { shoes: { color: '#6a4028', open: true } } },
  { id: 'him-cap-red', name: 'Gorra roja', en: 'red cap', who: 'him', slot: 'hat', free: true, tags: ['casual', 'hot', 'accessory'], wear: { head: [{ cap: '#d0413e', tall: 0.8 }, { peak: '#9c2a30' }] } },
  { id: 'him-beanie', name: 'Gorro de lana', en: 'wool beanie', who: 'him', slot: 'hat', price: 20, tags: ['cold', 'accessory'], wear: { head: [{ cap: '#c9782f', tall: 0.98 }, { band: '#e39a4e', at: 0.3, thick: 0.34, wide: 1.09 }] } },
  { id: 'him-hat-straw', name: 'Sombrero de paja', en: 'straw hat', who: 'him', slot: 'hat', price: 30, tags: ['hot', 'accessory'], wear: { head: [{ brim: '#e0bc74', wide: 1.95 }, { cap: '#f0d698', base: 0.46, tall: 0.9, wide: 1.08, flat: 0.55 }, { band: '#3c2a3a', at: 0.58, thick: 0.28, wide: 1.1 }] } },
  { id: 'him-tie-wine', name: 'Corbata vino', en: 'wine red tie', who: 'him', slot: 'scarf', price: 15, tags: ['formal', 'night', 'accessory'], wear: { tie: { color: '#a02848' } } },
  { id: 'him-backpack', name: 'Mochila de viaje', en: 'canvas backpack', who: 'him', slot: 'bag', price: 35, tags: ['casual', 'accessory'], wear: { bag: { color: '#b0713c', kind: 'back', flap: '#8a5228' } } },
  { id: 'him-blazer-linen', name: 'Blazer de lino', en: 'linen blazer', who: 'him', slot: 'outer', price: 45, tags: ['formal', 'hot', 'night'], wear: { outer: { color: '#d8c09a', hem: 0.24, flare: 0.006, thin: true, open: true } } },
  { id: 'him-vest-grey', name: 'Chaleco de vestir', en: 'grey waistcoat', who: 'him', slot: 'outer', price: 30, tags: ['formal', 'night'], wear: { outer: { color: '#5c6078', hem: 0.1, flare: 0.002, thin: true, sleeves: 0, front: '#c8cad8' } } },
  { id: 'him-vest-puffer', name: 'Chaleco acolchado', en: 'quilted vest', who: 'him', slot: 'outer', price: 35, tags: ['cold', 'casual', 'rain'], wear: { outer: { color: '#d8743a', hem: 0.18, flare: 0.008, sleeves: 0, neck: true, print: { kind: 'stripes', color: '#a8521f', size: 1.5 } } } },
  { id: 'him-anorak-mustard', name: 'Chubasquero mostaza', en: 'mustard anorak', who: 'him', slot: 'outer', price: 35, tags: ['rain', 'casual'], wear: { outer: { color: '#d8a02c', hem: 0.26, flare: 0.01, hood: 'down', gloss: 0.6, chest: '#2f3f66' } } },
  { id: 'him-hat-bucket', name: 'Gorro pescador', en: 'bucket hat', who: 'him', slot: 'hat', price: 20, tags: ['rain', 'hot', 'casual', 'accessory'], wear: { head: [{ brim: '#4f6a5a', wide: 1.5, droop: 0.34, at: 0.44, deep: 0.3 }, { cap: '#66846f', base: 0.4, tall: 0.86, wide: 1.1, flat: 0.8 }] } },
  { id: 'him-chain-silver', name: 'Cadenita de plata', en: 'silver chain', who: 'him', slot: 'jewelry', price: 15, tags: ['casual', 'night', 'accessory'], wear: { head: [{ chain: '#e4e8f4', long: 0.045 }] } },
  { id: 'him-bag-messenger', name: 'Bolso cruzado', en: 'canvas messenger bag', who: 'him', slot: 'bag', price: 25, tags: ['casual', 'accessory'], wear: { bag: { color: '#56664e', kind: 'side', flap: '#7a8a66', size: 1.35 } } },

  /* ---------- Hers: more to choose from ---------- */
  { id: 'her-dress-sunflower', name: 'Vestido girasol', en: 'sunflower dress', who: 'her', slot: 'dress', free: true, tags: ['hot', 'casual'], wear: { dress: { color: '#ffcf4f', hem: 1, flare: 0.056, sleeves: 1, belt: '#a8582c', print: { kind: 'flowers', color: '#e0603a', size: 1.35 } } } },
  { id: 'her-dress-polka', name: 'Vestido de lunares', en: 'polka dot dress', who: 'her', slot: 'dress', price: 35, tags: ['hot', 'casual', 'formal'], wear: { dress: { color: '#d8364e', hem: 0.96, flare: 0.064, sleeves: 0, low: 0.5, belt: '#fff2ec', print: { kind: 'dots', color: '#fff2ec', size: 1.2 } } } },
  { id: 'her-dress-lavender', name: 'Vestido lavanda', en: 'long lavender dress', who: 'her', slot: 'dress', price: 40, tags: ['hot', 'casual', 'night'], wear: { dress: { color: '#b9a2ea', hem: 1.62, flare: 0.05, sleeves: 1, puff: true, low: 0.4, pleats: 8, trim: '#e6dafa' } } },
  { id: 'her-dress-knit', name: 'Vestido tejido', en: 'knitted dress', who: 'her', slot: 'dress', price: 35, tags: ['cold', 'casual'], wear: { dress: { color: '#c4705a', hem: 0.74, flare: 0.012, sleeves: 2, neck: true, knit: true, belt: '#5a2f2c' } } },
  { id: 'her-gown-stars', name: 'Vestido de estrellas', en: 'gown full of stars', who: 'her', slot: 'dress', price: 90, tags: ['night', 'formal'], wear: { dress: { color: '#2f3f9a', hem: 1.84, flare: 0.05, sleeves: 0, low: 0.7, belt: '#ffe6a0', print: { kind: 'stars', color: '#fff2c4', size: 1 } } } },
  { id: 'her-gown-ruby', name: 'Vestido rubí', en: 'ruby evening gown', who: 'her', slot: 'dress', price: 70, tags: ['night', 'formal'], wear: { dress: { color: '#c81e44', hem: 1.84, flare: 0.034, sleeves: 0, low: 1, pleats: 6 } } },
  { id: 'her-blouse-white', name: 'Blusa blanca', en: 'white blouse', who: 'her', slot: 'top', free: true, tags: ['casual', 'hot', 'formal', 'night'], wear: { top: { color: '#fff7f2', sleeves: 1, puff: true, low: 0.4 } } },
  { id: 'her-tee-heart', name: 'Camiseta con corazón', en: 'T-shirt with a heart', who: 'her', slot: 'top', free: true, tags: ['casual', 'hot'], wear: { top: { color: '#ffe9ec', sleeves: 1, mark: { shape: 'heart', color: '#e8345c' } } } },
  { id: 'her-tee-sailor', name: 'Camiseta marinera', en: 'striped T-shirt', who: 'her', slot: 'top', price: 15, tags: ['casual', 'hot'], wear: { top: { color: '#fff4ee', sleeves: 1, print: { kind: 'stripes', color: '#d8465e', size: 1.1 } } } },
  { id: 'her-sweater-hearts', name: 'Suéter de corazones', en: 'sweater with hearts', who: 'her', slot: 'top', price: 45, tags: ['cold', 'casual'], wear: { top: { color: '#f7b9c6', sleeves: 2, hem: 0.18, neck: true, print: { kind: 'hearts', color: '#d8305a', size: 1.7 } } } },
  { id: 'her-sweater-cream', name: 'Suéter crema', en: 'cream sweater', who: 'her', slot: 'top', free: true, tags: ['cold', 'casual', 'rain'], wear: { top: { color: '#f4e4cc', sleeves: 2, hem: 0.18, neck: true, knit: true } } },
  { id: 'her-skirt-pleated', name: 'Falda plisada', en: 'pleated skirt', who: 'her', slot: 'bottom', price: 35, tags: ['casual', 'cold', 'rain'], wear: { bottom: { color: '#8a3458', cut: 'skirt', hem: 0.78, flare: 0.046, pleats: 9 } } },
  { id: 'her-skirt-flowers', name: 'Falda de flores', en: 'long flowered skirt', who: 'her', slot: 'bottom', price: 40, tags: ['hot', 'casual'], wear: { bottom: { color: '#3f8f86', cut: 'skirt', hem: 1.56, flare: 0.05, print: { kind: 'flowers', color: '#ffd9c4', size: 1.3 } } } },
  { id: 'her-skirt-tulle', name: 'Falda de tul', en: 'tulle skirt', who: 'her', slot: 'bottom', price: 55, tags: ['night', 'formal'], wear: { bottom: { color: '#f4a6c4', cut: 'skirt', hem: 1.06, flare: 0.085, pleats: 13, trim: '#ffd6e4' } } },
  { id: 'her-jeans', name: 'Jean azul', en: 'blue jeans', who: 'her', slot: 'bottom', free: true, tags: ['casual', 'cold', 'rain'], wear: { bottom: { color: '#5a7db4', cut: 'pants' } } },
  { id: 'her-shorts-denim', name: 'Shorts de jean', en: 'denim shorts', who: 'her', slot: 'bottom', free: true, tags: ['hot', 'casual'], wear: { bottom: { color: '#6f98d0', cut: 'shorts', to: 0.24 } } },
  { id: 'her-overalls', name: 'Overol de jean', en: 'denim dungarees', who: 'her', slot: 'bottom', price: 45, tags: ['casual', 'hot'], wear: { bottom: { color: '#4f76b0', cut: 'pants', to: 0.92, bib: true } } },
  { id: 'her-cardigan', name: 'Cárdigan lila', en: 'lilac cardigan', who: 'her', slot: 'outer', price: 35, tags: ['casual', 'cold', 'hot'], wear: { outer: { color: '#c3aee0', hem: 0.26, flare: 0.008, thin: true, open: true, trim: '#e6daf6' } } },
  { id: 'her-jacket-denim', name: 'Chaqueta de jean', en: 'denim jacket', who: 'her', slot: 'outer', price: 40, tags: ['casual', 'hot'], wear: { outer: { color: '#6a94c8', hem: 0.1, flare: 0.004, thin: true, open: true, trim: '#98b8dc' } } },
  { id: 'her-coat-red', name: 'Abrigo rojo con cinturón', en: 'red belted coat', who: 'her', slot: 'outer', price: 65, tags: ['cold', 'formal', 'night'], wear: { outer: { color: '#c42c3c', hem: 0.9, flare: 0.046, belt: '#3a1420', front: '#f0c8a0', trim: '#f6e6da' } } },
  { id: 'her-coat-teddy', name: 'Abrigo de peluche', en: 'teddy coat', who: 'her', slot: 'outer', price: 60, tags: ['cold', 'casual'], wear: { outer: { color: '#e8cfa8', hem: 0.62, flare: 0.02, hood: 'down', knit: true, front: '#a87848' } } },
  { id: 'her-raincoat-yellow', name: 'Impermeable amarillo', en: 'yellow raincoat', who: 'her', slot: 'outer', free: true, tags: ['rain'], wear: { outer: { color: '#ffc93a', hem: 0.8, flare: 0.044, hood: 'up', gloss: 0.8, front: '#c08a1c' } } },
  { id: 'her-sneakers', name: 'Tenis blancos', en: 'white trainers', who: 'her', slot: 'shoes', free: true, tags: ['casual', 'hot', 'rain'], wear: { shoes: { color: '#fbf4f2', sole: '#f0a8b8', sock: '#fff2ee' } } },
  { id: 'her-boots-tall', name: 'Botas altas', en: 'tall boots', who: 'her', slot: 'shoes', price: 45, tags: ['cold', 'casual', 'formal', 'rain'], wear: { shoes: { color: '#6a3a2a', high: 0.86 } } },
  { id: 'her-boots-fur', name: 'Botitas de peluche', en: 'furry ankle boots', who: 'her', slot: 'shoes', price: 35, tags: ['cold'], wear: { shoes: { color: '#b07a4c', high: 0.36, cuff: '#fbeedc' } } },
  { id: 'her-rainboots-yellow', name: 'Botas de lluvia amarillas', en: 'yellow rain boots', who: 'her', slot: 'shoes', price: 20, tags: ['rain'], wear: { shoes: { color: '#ffc02e', high: 0.66, sole: '#7a4a1c' } } },
  { id: 'her-sandals', name: 'Sandalias doradas', en: 'golden sandals', who: 'her', slot: 'shoes', price: 15, tags: ['hot', 'night'], wear: { shoes: { color: '#e0b050', open: true } } },
  { id: 'her-heels-red', name: 'Tacones rojos', en: 'red heels', who: 'her', slot: 'shoes', price: 35, tags: ['formal', 'night'], wear: { shoes: { color: '#d42a44', heel: true } } },
  { id: 'her-beret-red', name: 'Boina roja', en: 'red beret', who: 'her', slot: 'hat', price: 25, tags: ['casual', 'cold', 'accessory'], wear: { head: [{ beret: '#cf2f45' }] } },
  { id: 'her-hat-sun', name: 'Sombrero de sol', en: 'sun hat with a ribbon', who: 'her', slot: 'hat', price: 30, tags: ['hot', 'accessory'], wear: { head: [{ brim: '#f0d28c', wide: 2.35, droop: 0.16, deep: 0.36 }, { cap: '#f8e2a8', base: 0.5, tall: 0.84, wide: 1.08, flat: 0.3 }, { band: '#e8527a', at: 0.6, thick: 0.28, wide: 1.1 }] } },
  { id: 'her-hat-kitty', name: 'Gorrito de gatita', en: 'wool hat with cat ears', who: 'her', slot: 'hat', price: 35, tags: ['cold', 'accessory'], wear: { head: [{ bead: '#f29ab4', shape: 'ear', lon: 90, v: 1.2, r: 0.5, both: true }, { cap: '#f29ab4' }, { band: '#fbd0dc', at: 0.3, thick: 0.3, wide: 1.08 }] } },
  { id: 'her-earmuffs', name: 'Orejeras de peluche', en: 'fluffy earmuffs', who: 'her', slot: 'hat', price: 20, tags: ['cold', 'accessory'], wear: { head: [{ arc: '#e85a82' }, { bead: '#ffd9e2', lon: 90, v: 0.02, r: 0.46, both: true }] } },
  { id: 'her-hair-flower', name: 'Flor en el pelo', en: 'flower in her hair', who: 'her', slot: 'hair', free: true, tags: ['hot', 'casual', 'accessory'], wear: { head: [{ bead: '#ff7a9c', shape: 'flower', lon: 58, v: 0.62, r: 0.52 }] } },
  { id: 'her-hair-bow', name: 'Lazo rosa', en: 'pink bow', who: 'her', slot: 'hair', price: 15, tags: ['casual', 'accessory'], wear: { head: [{ bead: '#ff8fb4', shape: 'bow', lon: 180, v: 0.62, r: 0.62 }, { bead: '#ff8fb4', shape: 'bow', lon: 48, v: 0.8, r: 0.4 }] } },
  { id: 'her-hair-wreath', name: 'Corona de flores', en: 'flower crown', who: 'her', slot: 'hair', price: 35, tags: ['hot', 'accessory'], wear: { head: [{ wreath: ['#ff8fae', '#fff2e4', '#ffd05a', '#f6b0dc'], at: 0.56 }] } },
  { id: 'her-hair-tiara', name: 'Tiara de cristal', en: 'crystal tiara', who: 'her', slot: 'hair', price: 60, tags: ['night', 'formal', 'accessory'], wear: { head: [{ crown: '#ffe9b8', gem: '#ff7aa8' }] } },
  { id: 'her-glasses-heart', name: 'Gafas de corazón', en: 'heart-shaped sunglasses', who: 'her', slot: 'glasses', price: 20, tags: ['hot', 'casual', 'accessory'], wear: { head: [{ frame: '#f04a78', lens: '#8a1f48', shape: 'heart', r: 0.36 }] } },
  { id: 'her-necklace-heart', name: 'Collar de corazón', en: 'heart necklace', who: 'her', slot: 'jewelry', free: true, tags: ['casual', 'formal', 'night', 'accessory'], wear: { head: [{ chain: '#ffe08a', bead: '#ff4f78', shape: 'heart', r: 0.2 }] } },
  { id: 'her-earrings-star', name: 'Aretes de estrella', en: 'star earrings', who: 'her', slot: 'ears', price: 25, tags: ['night', 'formal', 'accessory'], wear: { head: [{ bead: '#ffe28a', shape: 'star', lon: 86, v: -0.36, r: 0.22, both: true }] } },
  { id: 'her-pearls', name: 'Collar de perlas', en: 'pearl necklace', who: 'her', slot: 'jewelry', price: 40, tags: ['formal', 'night', 'accessory'], wear: { head: [{ chain: '#fff4ea', thick: true, long: 0.034 }, { bead: '#fff4ea', lon: 88, v: -0.34, r: 0.14, both: true }] } },
  { id: 'her-bag-cross', name: 'Bolsito cruzado', en: 'small crossbody bag', who: 'her', slot: 'bag', price: 30, tags: ['casual', 'accessory'], wear: { bag: { color: '#8a4a34', kind: 'side', flap: '#a8603f' } } },
  { id: 'her-bag-straw', name: 'Bolso de paja', en: 'straw bag', who: 'her', slot: 'bag', price: 25, tags: ['hot', 'accessory'], wear: { bag: { color: '#dcb676', kind: 'side', flap: '#b98a48', size: 1.3 } } },
  { id: 'her-coat-velvet', name: 'Abrigo de terciopelo', en: 'long velvet evening coat', who: 'her', slot: 'outer', price: 75, tags: ['night', 'formal'], wear: { outer: { color: '#5a2a78', hem: 1.5, flare: 0.05, belt: '#e8c070', trim: '#8a58a8' } } },
  { id: 'her-raincoat-dots', name: 'Impermeable de lunares', en: 'spotted raincoat', who: 'her', slot: 'outer', price: 40, tags: ['rain'], wear: { outer: { color: '#7f9fe0', hem: 0.72, flare: 0.05, hood: 'down', gloss: 0.6, print: { kind: 'dots', color: '#f6f4ff', size: 1.5 } } } },
  { id: 'her-backpack-mini', name: 'Mochilita rosa', en: 'little pink backpack', who: 'her', slot: 'bag', price: 30, tags: ['casual', 'accessory'], wear: { bag: { color: '#f29ab4', kind: 'back', flap: '#d8688c', size: 0.86 } } },
  { id: 'her-gloves-cream', name: 'Mitones crema', en: 'cream mittens', who: 'her', slot: 'gloves', price: 10, tags: ['cold', 'accessory'], wear: { gloves: { color: '#fbeedc' } } },
  { id: 'her-bracelet-beads', name: 'Pulsera de cuentas', en: 'bead bracelet', who: 'her', slot: 'wrist', price: 10, tags: ['casual', 'hot', 'accessory'], wear: { wrist: { color: '#58b8c8' } } },

  /* ---------- For either of them. One is enough for both ---------- */
  { id: 'sunglasses', name: 'Gafas de sol', en: 'sunglasses', who: 'both', slot: 'glasses', free: true, tags: ['hot', 'casual', 'accessory'], wear: { head: [{ frame: '#1c1826', lens: '#34304c', r: 0.32 }] } },
  { id: 'glasses-round', name: 'Gafas redondas', en: 'round glasses', who: 'both', slot: 'glasses', price: 15, tags: ['casual', 'accessory'], wear: { head: [{ frame: '#6a4030', lens: null, r: 0.3 }] } },
  { id: 'scarf-stripes', name: 'Bufanda de rayas', en: 'striped scarf', who: 'both', slot: 'scarf', price: 20, tags: ['cold', 'accessory'], wear: { scarf: { color: '#c23a4c', stripe: '#fbeadb', long: true } } },
  { id: 'scarf-mint', name: 'Bufanda menta', en: 'mint scarf', who: 'both', slot: 'scarf', price: 15, tags: ['cold', 'rain', 'accessory'], wear: { scarf: { color: '#8fd0bc', long: true } } },
  { id: 'gloves-wool', name: 'Guantes de lana', en: 'wool gloves', who: 'both', slot: 'gloves', price: 10, tags: ['cold', 'accessory'], wear: { gloves: { color: '#e0566e' } } },
  // The house has these ready for everybody: no price, never in the shop. `home: true`
  { id: 'home-hat-party-him', name: 'Gorrito de fiesta', en: 'paper party hat', who: 'him', slot: 'hat', home: true, tags: ['casual'], wear: { head: [{ cap: '#58bfe0', base: 0.68, tall: 0.56, wide: 0.66 }, { cap: '#fff3d2', base: 0.94, tall: 0.54, wide: 0.46 }, { cap: '#58bfe0', base: 1.18, tall: 0.5, wide: 0.26 }, { pom: '#ffc94d' }] } },
  { id: 'home-hat-party-her', name: 'Gorrito de fiesta', en: 'paper party hat', who: 'her', slot: 'hat', home: true, tags: ['casual'], wear: { head: [{ cap: '#f2607e', base: 0.68, tall: 0.56, wide: 0.66 }, { cap: '#fff3d2', base: 0.94, tall: 0.54, wide: 0.46 }, { cap: '#f2607e', base: 1.18, tall: 0.5, wide: 0.26 }, { pom: '#fffaf0' }] } },
  { id: 'home-pajamas-him', name: 'Su pijama', en: 'his plaid pyjamas', who: 'him', slot: 'dress', home: true, tags: ['night'], wear: { top: { color: '#4f7f9c', sleeves: 2, hem: 0.2, front: '#e9f3f6', print: { kind: 'plaid', color: '#86b3c8', size: 1.3 } }, bottom: { color: '#4f7f9c', cut: 'pants', wide: 0.4, print: { kind: 'plaid', color: '#86b3c8', size: 1.3 } } } },
  { id: 'home-pajamas-her', name: 'Tu pijama', en: 'her pink heart pyjamas', who: 'her', slot: 'dress', home: true, tags: ['night'], wear: { top: { color: '#f0a3b8', sleeves: 2, hem: 0.2, front: '#fff2f4', print: { kind: 'hearts', color: '#fff0f3', size: 1.2 } }, bottom: { color: '#f0a3b8', cut: 'pants', wide: 0.4, print: { kind: 'hearts', color: '#fff0f3', size: 1.2 } } } },
  { id: 'home-slippers', name: 'Pantuflas', en: 'soft slippers', who: 'both', slot: 'shoes', home: true, tags: ['night'], wear: { shoes: { color: '#e9d6c4', sole: '#b98f78', cuff: '#fff6ec' } } },
  { id: 'home-robe-him', name: 'Su bata', en: 'his blue bathrobe', who: 'him', slot: 'outer', home: true, tags: ['night'], wear: { outer: { color: '#7fa6c9', hem: 1.35, flare: 0.012, sleeves: 2, belt: '#4f7396', trim: '#dcebf5', neck: true } } },
  { id: 'home-robe-her', name: 'Tu bata', en: 'her white bathrobe', who: 'her', slot: 'outer', home: true, tags: ['night'], wear: { outer: { color: '#fbf3ee', hem: 1.45, flare: 0.014, sleeves: 2, belt: '#ef9fb2', trim: '#f6c6d0', neck: true } } },
  { id: 'home-swim-him', name: 'Su vestido de baño', en: 'his swim shirt and shorts', who: 'him', slot: 'dress', home: true, swim: true, tags: ['hot'], wear: { top: { color: '#3f7fa8', sleeves: 1, hem: 0.16, chest: '#f4efe4' }, bottom: { color: '#ef8a5c', cut: 'shorts', to: 0.46, wide: 0.6, print: { kind: 'flowers', color: '#fff0d8', size: 1.2 } } } },
  { id: 'home-swim-her', name: 'Tu vestido de baño', en: 'her swimsuit with sleeves', who: 'her', slot: 'dress', home: true, swim: true, tags: ['hot'], wear: { top: { color: '#e8607e', sleeves: 1, hem: 0.2, flare: 0.012, print: { kind: 'dots', color: '#fff2ee', size: 1.1 } }, bottom: { color: '#e8607e', cut: 'shorts', to: 0.32, trim: '#fff2ee' } } },
  { id: 'home-bare', name: 'Descalzos', en: 'bare feet', who: 'both', slot: 'shoes', home: true, tags: ['hot'], wear: { shoes: { color: '#e8b89a', bare: true } } },
  // For the pool: shirts with sleeves, loose shorts. `swim: true`: worn there by itself once it is hers
  { id: 'him-swim-waves', name: 'Vestido de baño de olas', en: 'navy swim shirt and wave shorts', who: 'him', slot: 'dress', swim: true, price: 45, tags: ['hot', 'casual'], wear: { top: { color: '#24406e', sleeves: 1, hem: 0.16 }, bottom: { color: '#5fc0cc', cut: 'shorts', to: 0.48, wide: 0.6, print: { kind: 'zigzag', color: '#f4fbff', size: 1.3 } } } },
  { id: 'him-swim-stripes', name: 'Vestido de baño de rayas', en: 'striped swim shirt and yellow shorts', who: 'him', slot: 'dress', swim: true, price: 45, tags: ['hot', 'casual'], wear: { top: { color: '#f6f1e6', sleeves: 2, hem: 0.16, print: { kind: 'stripes', color: '#3f6fa0', size: 1.2 } }, bottom: { color: '#f2b83e', cut: 'shorts', to: 0.46, wide: 0.6 } } },
  { id: 'her-swim-lemon', name: 'Vestido de baño de limones', en: 'swimsuit with sleeves and a little skirt, yellow flowers', who: 'her', slot: 'dress', swim: true, price: 45, tags: ['hot', 'casual'], wear: { dress: { color: '#fff6dc', hem: 0.42, flare: 0.034, sleeves: 1, trim: '#f2b83e', print: { kind: 'flowers', color: '#f2c23e', size: 1.3 } } } },
  { id: 'her-swim-sea', name: 'Vestido de baño azul mar', en: 'long sleeved swimsuit in sea blue with a skirt', who: 'her', slot: 'dress', swim: true, price: 45, tags: ['hot', 'casual'], wear: { dress: { color: '#2f8fa8', hem: 0.4, flare: 0.03, sleeves: 2, trim: '#d8f4f2', belt: '#d8f4f2' } } },
  { id: 'pajamas-moon', name: 'Pijama de luna', en: 'moon pyjamas', who: 'both', slot: 'dress', price: 50, tags: ['casual', 'night'], wear: { top: { color: '#6f7fc4', sleeves: 2, hem: 0.2, print: { kind: 'stars', color: '#fff0b8', size: 1.1 }, front: '#dfe4ff' }, bottom: { color: '#6f7fc4', cut: 'pants', print: { kind: 'stars', color: '#fff0b8', size: 1.1 } } } },

  /* ---------- For her cat and the two dogs ---------- */
  { id: 'pet-collar-bell', name: 'Collar con cascabel', en: 'collar with a bell', who: 'pets', slot: 'collar', free: true, tags: ['casual', 'accessory'], wear: { collar: { color: '#d83a56', bell: '#ffd35a' } } },
  { id: 'pet-collar-sky', name: 'Collar celeste', en: 'sky blue collar', who: 'pets', slot: 'collar', free: true, tags: ['casual', 'accessory'], wear: { collar: { color: '#58a8e0', bell: '#f4f0ff' } } },
  { id: 'pet-bow-red', name: 'Lazo rojo', en: 'red bow', who: 'pets', slot: 'collar', price: 15, tags: ['formal', 'accessory'], wear: { collar: { color: '#c42c40', bow: '#e8485c' } } },
  { id: 'pet-bandana', name: 'Pañoleta de verano', en: 'summer bandana', who: 'pets', slot: 'collar', price: 20, tags: ['hot', 'accessory'], wear: { scarf: { color: '#f08a3c', stripe: '#fff2dc' } } },
  { id: 'pet-scarf-wool', name: 'Bufandita de lana', en: 'little wool scarf', who: 'pets', slot: 'collar', price: 20, tags: ['cold', 'rain', 'accessory'], wear: { scarf: { color: '#5fae94' } } },
  { id: 'pet-hat-party', name: 'Gorrito de fiesta', en: 'party hat', who: 'pets', slot: 'hat', price: 20, tags: ['casual', 'accessory'], wear: { head: [{ cap: '#ff6f9c', base: 0.3, tall: 0.6, wide: 0.86 }, { cap: '#ffe08a', base: 0.52, tall: 0.62, wide: 0.62 }, { cap: '#ff6f9c', base: 0.72, tall: 0.6, wide: 0.4 }, { pom: '#fff2dc' }] } },
  { id: 'pet-hat-wool', name: 'Gorrito tejido', en: 'tiny wool hat', who: 'pets', slot: 'hat', price: 25, tags: ['cold', 'accessory'], wear: { head: [{ cap: '#e8646e' }, { band: '#fbeadb', at: 0.3, thick: 0.3 }, { pom: '#fbeadb' }] } },
  { id: 'pet-hat-straw', name: 'Sombrerito de paja', en: 'tiny straw hat', who: 'pets', slot: 'hat', price: 25, tags: ['hot', 'accessory'], wear: { head: [{ brim: '#e6c684', wide: 1.5 }, { cap: '#efd498', base: 0.42, tall: 0.7, wide: 0.9 }, { band: '#d8465e', at: 0.52, thick: 0.18 }] } },
  { id: 'pet-flower', name: 'Florecita en la oreja', en: 'flower by the ear', who: 'pets', slot: 'hat', free: true, tags: ['hot', 'accessory'], wear: { head: [{ bead: '#ff8fae', shape: 'flower', lon: 50, v: 0.8, r: 0.36 }] } },
  { id: 'pet-crown', name: 'Coronita dorada', en: 'little golden crown', who: 'pets', slot: 'hat', price: 50, tags: ['formal', 'night', 'accessory'], wear: { head: [{ band: '#ffcf4a', at: 0.6, thick: 0.26 }, { bead: '#ffcf4a', shape: 'star', lon: 0, v: 0.98, r: 0.26 }, { bead: '#ffcf4a', shape: 'star', lon: 62, v: 0.94, r: 0.22, both: true }, { bead: '#ff5c8a', lon: 0, v: 0.66, r: 0.1 }] } },
  { id: 'pet-glasses', name: 'Gafitas de sol', en: 'tiny sunglasses', who: 'pets', slot: 'hat', price: 25, tags: ['hot', 'casual', 'accessory'], wear: { head: [{ frame: '#2a2230', lens: '#4a3a5c', r: 0.32 }] } },
  { id: 'pet-beret', name: 'Boinita azul', en: 'tiny blue beret', who: 'pets', slot: 'hat', price: 20, tags: ['casual', 'rain', 'cold', 'accessory'], wear: { head: [{ cap: '#4a62b8', base: 0.34, tall: 0.5, wide: 1.24 }, { band: '#35468c', at: 0.3, thick: 0.1 }] } }
];
