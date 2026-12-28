/* ========================================
   DATA / CHESS BOOK
   The names of the openings. They are recognised in her games by the position on the board, so
   it does not matter in which order the moves came. The longest one that fits gives the name.

     id     never change it, it is kept in what she has saved      name   what she reads
     lines  the moves as 'e2e4', one text for each way to get there
   ======================================== */

const CHESS_OPENINGS = [
  { id: 'italiana', name: 'Italiana', lines: ['e2e4 e7e5 g1f3 b8c6 f1c4'] },
  { id: 'espanola', name: 'Española', lines: ['e2e4 e7e5 g1f3 b8c6 f1b5'] },
  { id: 'caballos', name: 'Cuatro caballos', lines: ['e2e4 e7e5 g1f3 b8c6 b1c3 g8f6'] },
  { id: 'gambito', name: 'Gambito de dama', lines: ['d2d4 d7d5 c2c4'] },
  { id: 'londres', name: 'Londres', lines: ['d2d4 d7d5 c1f4', 'd2d4 g8f6 c1f4', 'd2d4 d7d5 g1f3 g8f6 c1f4', 'd2d4 e7e6 c1f4'] },
  { id: 'siciliana', name: 'Siciliana', lines: ['e2e4 c7c5'] },
  { id: 'francesa', name: 'Francesa', lines: ['e2e4 e7e6', 'e2e4 e7e6 d2d4 d7d5'] },
  { id: 'caro', name: 'Caro-Kann', lines: ['e2e4 c7c6', 'e2e4 c7c6 d2d4 d7d5'] },
  { id: 'escandinava', name: 'Escandinava', lines: ['e2e4 d7d5'] },
  { id: 'escocesa', name: 'Escocesa', lines: ['e2e4 e7e5 g1f3 b8c6 d2d4'] },
  { id: 'vienesa', name: 'Vienesa', lines: ['e2e4 e7e5 b1c3'] },
  { id: 'alfil', name: 'Apertura de alfil', lines: ['e2e4 e7e5 f1c4'] },
  { id: 'gambitorey', name: 'Gambito de rey', lines: ['e2e4 e7e5 f2f4'] },
  { id: 'rusa', name: 'Defensa rusa', lines: ['e2e4 e7e5 g1f3 g8f6'] },
  { id: 'philidor', name: 'Philidor', lines: ['e2e4 e7e5 g1f3 d7d6'] },
  { id: 'pirc', name: 'Pirc', lines: ['e2e4 d7d6'] },
  { id: 'moderna', name: 'Moderna', lines: ['e2e4 g7g6'] },
  { id: 'alekhine', name: 'Alekhine', lines: ['e2e4 g8f6'] },
  { id: 'eslava', name: 'Eslava', lines: ['d2d4 d7d5 c2c4 c7c6'] },
  { id: 'indiarey', name: 'India de rey', lines: ['d2d4 g8f6 c2c4 g7g6'] },
  { id: 'holandesa', name: 'Holandesa', lines: ['d2d4 f7f5'] },
  { id: 'inglesa', name: 'Inglesa', lines: ['c2c4'] },
  { id: 'reti', name: 'Réti', lines: ['g1f3'] },
  { id: 'peonrey', name: 'Peón de rey', lines: ['e2e4', 'e2e4 e7e5', 'e2e4 e7e5 g1f3', 'e2e4 e7e5 g1f3 b8c6'] },
  { id: 'peondama', name: 'Peón de dama', lines: ['d2d4', 'd2d4 d7d5', 'd2d4 g8f6'] }
];
