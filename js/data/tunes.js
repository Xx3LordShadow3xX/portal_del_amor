/* ========================================
   TUNES: what they play on the piano and on the guitar, and what the piano can
   teach. Only very old music that belongs to everybody, and nothing else.

   { id, name (Spanish), by, on: 'piano' | 'guitar', beat (seconds), right, left?, mid?, learn? }
     right, left, mid   notes one after the other: 'E5:.5 D#5 B4+D5:2 -:1'
                        name and octave, + for together, - for silence, and how many
                        beats after the colon (left out: the same as the one before).
                        | is only there to read it more easily
     learn              true: the piano shows it key by key. Only notes from C4 to E5
   Tunes.notes(tune) -> [{ b: beat, n: 60 = C4, len, h: hand }], in order
   ======================================== */

const TUNES = [
  { id: 'estrellita', name: 'Estrellita', by: 'canción francesa, 1761', on: 'piano', beat: 0.56, learn: true,
    right: 'C4:1 C4 G4 G4 | A4 A4 G4:2 | F4:1 F4 E4 E4 | D4 D4 C4:2 | G4:1 G4 F4 F4 | E4 E4 D4:2 | G4:1 G4 F4 F4 | E4 E4 D4:2 | C4:1 C4 G4 G4 | A4 A4 G4:2 | F4:1 F4 E4 E4 | D4 D4 C4:2',
    left: 'C3:1 G3 E3 G3 | F3 A3 E3 G3 | D3 F3 C3 E3 | G2 F3 C3:2 | E3:1 G3 D3 F3 | C3 E3 G2 G3 | E3 G3 D3 F3 | C3 E3 G2 G3 | C3 G3 E3 G3 | F3 A3 E3 G3 | D3 F3 C3 E3 | G2 F3 C3:2' },
  { id: 'alegria', name: 'Himno a la alegría', by: 'Beethoven, 1824', on: 'piano', beat: 0.5, learn: true,
    right: 'E4:1 E4 F4 G4 | G4 F4 E4 D4 | C4 C4 D4 E4 | E4:1.5 D4:.5 D4:2 | E4:1 E4 F4 G4 | G4 F4 E4 D4 | C4 C4 D4 E4 | D4:1.5 C4:.5 C4:2 | D4:1 D4 E4 C4 | D4 E4:.5 F4 E4:1 C4 | D4 E4:.5 F4 E4:1 D4 | C4 D4 G4:2 | E4:1 E4 F4 G4 | G4 F4 E4 D4 | C4 C4 D4 E4 | D4:1.5 C4:.5 C4:2',
    left: 'C3+G3:2 C3+G3 | G2+F3 G2+F3 | C3+E3 C3+G3 | G2+F3 G2+F3 | C3+G3 C3+G3 | G2+F3 G2+F3 | C3+E3 C3+G3 | G2+F3 C3+E3 | G2+F3 C3+E3 | G2+F3 C3+G3 | G2+F3 A2+E3 | D3+F3 G2+F3 | C3+G3 C3+G3 | G2+F3 G2+F3 | C3+E3 C3+G3 | G2+F3 C3+E3' },
  { id: 'cuna', name: 'Canción de cuna', by: 'Brahms, 1868', on: 'piano', beat: 0.62, learn: true,
    right: 'E4:.5 E4 | G4:2 E4:.5 E4 | G4:2 E4:.5 G4 | C5:1 B4 A4 | A4 G4 D4:.5 E4 | F4:1 D4 D4:.5 E4 | F4:2 D4:.5 F4 | B4 A4 G4:1 B4 | C5:2 C4:.5 C4 | C5:2 A4:.5 F4 | G4:2 E4:.5 C4 | F4:1 G4 A4 | G4:2 C4:.5 C4 | C5:2 A4:.5 F4 | G4:2 E4:.5 C4 | F4:1 E4 D4 | C4:2',
    left: '-:1 | C3:1 G3 E3 | C3 G3 E3 | C3 G3 E3 | C3 G3 E3 | G2 F3 D3 | G2 F3 D3 | G2 F3 D3 | C3 G3 E3 | F3 C4 A3 | C3 G3 E3 | G2 F3 D3 | C3 G3 E3 | F3 C4 A3 | C3 G3 E3 | G2 F3 D3 | C3+E3:2' },
  { id: 'elisa', name: 'Para Elisa', by: 'Beethoven, 1810', on: 'piano', beat: 0.36,
    right: 'E5:.5 D#5 | E5 D#5 E5 B4 D5 C5 | A4:1 -:.5 C4 E4 A4 | B4:1 -:.5 E4 G#4 B4 | C5:1 -:.5 E4 E5 D#5 | E5 D#5 E5 B4 D5 C5 | A4:1 -:.5 C4 E4 A4 | B4:1 -:.5 E4 C5 B4 | A4:1 -:.5 B4 C5 D5 | E5:1.5 G4:.5 F5 E5 | D5:1.5 F4:.5 E5 D5 | C5:1.5 E4:.5 D5 C5 | B4:1 -:.5 E4 E5 -:.5 | -:.5 E5 -:.5 -:.5 E5 D#5 | E5 D#5 E5 B4 D5 C5 | A4:1 -:.5 C4 E4 A4 | B4:1 -:.5 E4 G#4 B4 | C5:1 -:.5 E4 E5 D#5 | E5 D#5 E5 B4 D5 C5 | A4:1 -:.5 C4 E4 A4 | B4:1 -:.5 E4 C5 B4 | A4:3',
    left: '-:1 | -:3 | A2:.5 E3 A3 -:1.5 | E2:.5 E3 G#3 -:1.5 | A2:.5 E3 A3 -:1.5 | -:3 | A2:.5 E3 A3 -:1.5 | E2:.5 E3 G#3 -:1.5 | A2:.5 E3 A3 -:1.5 | C3:.5 G3 C4 -:1.5 | G2:.5 G3 B3 -:1.5 | A2:.5 E3 A3 -:1.5 | E2:.5 E3 E4 -:1.5 | -:3 | -:3 | A2:.5 E3 A3 -:1.5 | E2:.5 E3 G#3 -:1.5 | A2:.5 E3 A3 -:1.5 | -:3 | A2:.5 E3 A3 -:1.5 | E2:.5 E3 G#3 -:1.5 | A2+E3:3' },
  { id: 'canon', name: 'Canon', by: 'Pachelbel, hacia 1690', on: 'piano', beat: 0.5,
    right: 'F#5:2 E5 | D5 C#5 | B4 A4 | B4 C#5 | D5:1 F#5 A5 G5 | F#5 D5 F#5 E5 | D5 B4 D5 A5 | G5 B5 A5 G5 | F#5:.5 D5 E5 C#5 D5 F#5 A4 A5 | B5 G5 A5 F#5 D5 A5 A4 B4 | C#5:1 D5 B4 C#5 | D5:4',
    left: 'D3:.5 A3 D4 F#3 A2 E3 A3 C#4 | B2 F#3 B3 D4 F#2 C#3 F#3 A3 | G2 D3 G3 B3 D2 A2 D3 F#3 | G2 D3 G3 B3 A2 E3 A3 C#4 | D3 A3 D4 F#3 A2 E3 A3 C#4 | B2 F#3 B3 D4 F#2 C#3 F#3 A3 | G2 D3 G3 B3 D2 A2 D3 F#3 | G2 D3 G3 B3 A2 E3 A3 C#4 | D3 A3 D4 F#3 A2 E3 A3 C#4 | B2 F#3 B3 D4 F#2 C#3 F#3 A3 | G2 D3 G3 B3 A2 E3 A3 C#4 | D3+A3+D4:4' },
  { id: 'gymnopedie', name: 'Gymnopédie', by: 'Satie, 1888', on: 'piano', beat: 0.8,
    right: '-:12 | -:1 F#5 A5 | G5 F#5 C#5 | B4 C#5 D5 | A4:3 | F#4:12 | -:1 F#5 A5 | G5 F#5 C#5 | B4 C#5 D5 | A4:3 | C#5 | F#5 | E4:6',
    left: 'G2:1 B3+D4+F#4:2 | D2:1 A3+C#4+F#4:2 | G2:1 B3+D4+F#4:2 | D2:1 A3+C#4+F#4:2 | G2:1 B3+D4+F#4:2 | D2:1 A3+C#4+F#4:2 | G2:1 B3+D4+F#4:2 | D2:1 A3+C#4+F#4:2 | G2:1 B3+D4+F#4:2 | D2:1 A3+C#4+F#4:2 | G2:1 B3+D4+F#4:2 | D2:1 A3+C#4+F#4:2 | G2:1 B3+D4+F#4:2 | D2:1 A3+C#4+F#4:2 | G2:1 B3+D4+F#4:2 | D2:1 A3+C#4+F#4:2 | F#2:1 A3+C#4+F#4:2 | B2:1 A3+B3+D4:2 | E2:1 G3+B3+E4:2 | E2+B2:3' },
  { id: 'romance', name: 'Romance', by: 'anónimo español', on: 'guitar', beat: 0.72,
    right: 'B4:1 B4 B4 | B4 A4 G4 | G4 F#4 E4 | E4 G4 B4 | E5 E5 E5 | E5 D5 C5 | C5 B4 A4 | A4 B4 C5 | B4 C5 B4 | D#5 C5 B4 | B4 A4 G4 | G4 F#4 E4 | F#4 F#4 F#4 | F#4 G4 F#4 | E4 E4 E4 | E4:3',
    mid: ('-:.3333 B3 G3 '.repeat(15) + '-:.3333 C4 A3 '.repeat(9) + '-:.3333 A3 F#3 '.repeat(6) + '-:.3333 B3 G3 '.repeat(6) + '-:.3333 A3 F#3 '.repeat(6) + '-:.3333 B3 G3 '.repeat(3)).trim(),
    left: 'E2:3 E2 E2 E2 E2 A2 A2 A2 B2 B2 E2 E2 B2 B2 E2 E2+B2+G3' },
  { id: 'serenata', name: 'Estrellita', by: 'canción francesa, 1761', on: 'guitar', beat: 0.66,
    right: 'C4:1 C4 G4 G4 | A4 A4 G4:2 | F4:1 F4 E4 E4 | D4 D4 C4:2 | G4:1 G4 F4 F4 | E4 E4 D4:2 | G4:1 G4 F4 F4 | E4 E4 D4:2 | C4:1 C4 G4 G4 | A4 A4 G4:2 | F4:1 F4 E4 E4 | D4 D4 C4:2',
    left: 'C3:.5 G3 E3 G3 C3 G3 E3 G3 | F3 A3 C4 A3 C3 G3 E3 G3 | D3 F3 A3 F3 C3 G3 E3 G3 | G2 D3 G3 F3 C3 G3 E3 C3 | C3 G3 E3 G3 D3 F3 A3 F3 | C3 G3 E3 G3 G2 D3 G3 D3 | C3 G3 E3 G3 D3 F3 A3 F3 | C3 G3 E3 G3 G2 D3 G3 D3 | C3 G3 E3 G3 C3 G3 E3 G3 | F3 A3 C4 A3 C3 G3 E3 G3 | D3 F3 A3 F3 C3 G3 E3 G3 | G2 D3 G3 F3 C3+E3+G3:2' },
  // Only on special days, see js/themes/party.js
  { id: 'mananitas', name: 'Las mañanitas', by: 'canción tradicional mexicana', on: 'party', beat: 0.62,
    right: 'E4:.5 E4 | A4:1.5 A4:.5 G#4 A4 | B4:1.5 G#4:.5 A4 B4 | C#5:1.5 A4:.5 B4 C#5 | D5:2 D5:.5 D5 | C#5:1.5 B4:.5 A4 G#4 | B4:1 A4:.5 G#4 A4 B4 | C#5:1 D5 B4 | A4:2 C#5:1 | B4 G#4:.5 G#4 A4 B4 | C#5:1 A4 C#5 | B4 G#4:.5 G#4 A4 B4 | C#5:2 A4:.5 A4 | D5:1.5 D5:.5 E5 D5 | C#5:1 A4:.5 G#4 A4 B4 | C#5:1 D5 B4 | A4:3',
    left: '-:1 | A2:1 E3+A3 C#4 | E2 D3+G#3 B3 | A2 E3+A3 C#4 | D3 A3 F#4 | A2 E3+A3 C#4 | E2 D3+G#3 B3 | A2 D3+F#3 E2 | A2 E3 A3 | E2 E3+G#3 B3 | A2 E3+A3 C#4 | E2 D3+G#3 B3 | A2 E3+A3 C#4 | D3 A3 F#4 | A2 E3+A3 C#4 | A2 D3+F#3 E2+D3 | A2+E3+A3+C#4:3' }
];

const Tunes = (function () {
  const STEP = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }, kept = new Map();
  const number = s => { const q = /^([A-G])(#?)(\d)$/.exec(s); return q ? STEP[q[1]] + (q[2] ? 1 : 0) + 12 * (+q[3] + 1) : 0; };
  function read(text, h) { const out = []; let b = 0, len = 1; for (const w of (text || '').split(/\s+/)) { if (!w || w === '|') continue; const [names, l] = w.split(':'); if (l) len = +l; if (names !== '-') for (const n of names.split('+')) out.push({ b, n: number(n), len, h }); b += len; } return [out, b]; }
  return {
    get: id => TUNES.find(t => t.id === id), on: what => TUNES.filter(t => t.on === what),
    notes(t) { let q = kept.get(t.id); if (!q) { const parts = [read(t.right, 'right'), read(t.mid, 'mid'), read(t.left, 'left')]; q = [].concat(...parts.map(p => p[0])).sort((a, b) => a.b - b.b); q.beats = Math.max(...parts.map(p => p[1])); q.sizes = parts.map(p => p[1]); kept.set(t.id, q); } return q; }
  };
})();
