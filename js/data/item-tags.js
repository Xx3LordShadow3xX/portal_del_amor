/* ========================================
   ITEM TAGS: where a thing belongs, and with what it goes.

     SHOP_ROOMS   the rooms the shop can look for. need: only shown once that
                  door is open, so nothing gives a surprise away
     STYLES       the style families
     SETS         pieces that were made for each other
   A thing says it itself: rooms: ['cocina'], style: 'cabana', set: 'cocina-cabana'.
   What was here before the shop grew gets its tags in this file.
   ======================================== */

const SHOP_ROOMS = {
  sala: { name: 'Para la sala' }, cocina: { name: 'Para la cocina' }, habitacion: { name: 'Para la habitación' }, closet: { name: 'Para el closet' }, bano: { name: 'Para el baño' },
  estudio: { name: 'Para el estudio' }, musica: { name: 'Para la música' }, taller: { name: 'Para el taller' }, jardin: { name: 'Para el jardín' }, terraza: { name: 'Para la terraza' }, piscina: { name: 'Para la piscina' }, invernadero: { name: 'Para el invernadero' },
  pasillo: { name: 'Para el pasillo' }, altillo: { name: 'Para el altillo' }, sotano: { name: 'Para el sótano' },
  cine: { name: 'Para el cine', need: ['nieve/cine', 'sol/verano'] }, spa: { name: 'Para el spa', need: ['nieve/spa'] }, sauna: { name: 'Para el sauna', need: ['nieve/sauna'] }, arbol: { name: 'Para la casita del árbol', need: ['sol/arbol'] }
};

const STYLES = {
  cabana: 'Cabaña', nordico: 'Nórdico', rustico: 'Rústico', navidad: 'Navidad suave',
  sol: 'Sol', mediterraneo: 'Mediterráneo', jardin: 'Jardín', playa: 'Playa',
  clasico: 'Clásico', moderno: 'Moderno suave', vintage: 'Vintage', cuento: 'Cuento'
};

// id: name. Every new file of items adds its own with Object.assign(SETS, { ... })
const SETS = {};
