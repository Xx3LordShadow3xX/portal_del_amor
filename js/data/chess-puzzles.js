/* ========================================
   DATA / CHESS PUZZLES
   What waits under "Acertijos" (js/game/chess/puzzles.js). What he says there: chess-words.js.

   CHESS_THEMES: name, what is asked for, and the piece on its door. The keys are kept in what
   she has saved. CHESS_PUZZLES: one line for each,

     id level|position before his move|his move|her move his her ...|what is behind it|how it goes on

   level 0 easy, 1 medium, 2 hard, 3 very hard.   The id is kept when she solves it: never change it.
   What is behind it: fork:her piece:his:his   pin:his:behind it   stuck: the same, but it was so before
   open:who moves away:who then looks:at what   and for endings promo, crowned, gain, mate.

   Nobody wrote these by hand: they come out of games the engine played, and each one was proven
   to have a single best move at every step (private/tools/round9/ch/puz: play, motif, ends, make, prove).
   ======================================== */

const CHESS_THEMES = {
  mate1: { name: 'Mate en 1', goal: 'Mate en 1', piece: 6, dark: true },
  mate2: { name: 'Mate en 2', goal: 'Mate en 2', piece: 5 },
  mate3: { name: 'Mate en 3', goal: 'Mate en 3', piece: 4 },
  tenedor: { name: 'Tenedor', goal: 'Encuentra el tenedor', piece: 2 },
  clavada: { name: 'Clavada', goal: 'Usa una clavada', piece: 3 },
  descubierta: { name: 'Descubierta', goal: 'Descubre un ataque', piece: 4, dark: true },
  pieza: { name: 'Ganar una pieza', goal: 'Gana una pieza', piece: 2, dark: true },
  salvar: { name: 'Salvarse', goal: 'Encuentra cómo salvarte', piece: 5, dark: true },
  finales: { name: 'Finales', goal: 'Gana este final', piece: 1 }
};

const CHESS_PUZZLES = {
  mate1: `
y84q5 0|3k4/4n3/p6b/2Pq3p/P1p3rP/4p3/4Q1P1/4KB1N w - - 4 47|e2g4|d5d2||
xj0fd 0|Q4knr/2R5/4pq1p/p7/P4p2/3p1p2/1R4P1/3K1B2 b - - 6 44|f6d8|a8d8||
4f3cs 0|rnk5/1b2qR2/pBp1p3/4P1PB/8/P1P5/P7/3RK1N1 b - - 4 38|e7e8|f7c7||
ani7u 0|1rbk3r/1p1p1ppp/p1p5/n4q2/2P2P2/P2PnN1K/QP2BbPP/RNB1R3 w - - 3 17|g2g4|f5g4||
z6f7m 0|6r1/3b4/1bp1k3/1r2p2p/1Pp2p1q/Q1P1B3/P7/RN2R1NK w - - 4 45|g1h3|h4h3||
qszq3 0|7k/1rp4P/2p5/1rP1p1BR/4p3/Qb1q1NK1/P5P1/2R5 b - - 0 45|b5c5|g5f6||
jfopj 0|2bk4/r1bp4/p1n5/P1p4p/7Q/2PR4/1BK1R1P1/5q2 b - - 1 52|c6e7|h4e7||
2zbgd 0|4k2B/2p5/3p4/p3p3/b7/4Ppp1/3Q3n/q3K1NR w - - 2 37|d2c1|a1c1||
j8lv0 0|r5nr/pbb1pk2/1q5p/pP1pPp1Q/3B1R1p/4P3/2P2PPN/4KB1R b - - 1 22|f7e6|h5f5||
g50il 0|r1bq1bnr/2pkp1pp/p1n2p2/1p3P2/3P3P/BP3Q2/P1P2KP1/RN3BNR b - - 1 12|d8e8|f3d5||
dcxpm 0|8/2r4p/2P5/p4pkp/p2P2n1/P4KP1/1r6/2RR4 w - - 1 44|d1d3|b2f2||
7ibt0 0|1B2k2b/p4p1p/2p5/2n4b/PPPrq3/3p4/3Q1PP1/2R1K1R1 w - - 1 35|d2e2|e4e2||
asaol 0|4kbr1/3b2pp/1Np2B2/1p2p3/3qP1P1/P2n1B1P/5PN1/2R2K1R w - - 0 31|f6d8|d4f2||
yvl3g 0|1r2k3/1p2qpB1/6P1/p2p3p/Pbn2N2/3PqK2/3N1PBP/7R w - - 2 30|f2e3|e7e3||
ukwac 0|1nbq1br1/rp1ppkp1/8/p1p1PQPp/3P4/8/PPP2P1P/RNB1K1NR b KQ - 1 10|f7e8|f5g6||
7jqcv 0|2r1qbkr/1pp1p1pp/n1b1Qn2/pN4N1/2Pp1P2/1P6/P2PP1PP/R1BK1B1R b - - 4 15|e8f7|e6f7||
euxv4 0|rn3b1r/p3npp1/1ppq1kb1/3pp2p/4P2P/2PPQ1PB/PPNN1P2/R1B1K2R b KQ - 4 14|d6a3|e3g5||
1o4w5 0|R4k2/1Qp3R1/1p1q2n1/2rp2Pp/7P/2B1P2b/4N3/3K4 b - - 26 54|d6d8|a8d8||
vdnk0 0|r1b1k3/1p1p4/rqp2p2/pP2n1p1/2P1P1np/bQ4PP/P2BPP1N/3RKBR1 w q - 3 20|g3h4|b6f2||
igdde 0|3rqb2/1r2kp1p/2Bp3n/4pPpN/PPQ5/4P2P/3P2K1/R1B4R b - - 0 33|b7d7|f5f6||
ge0zu 0|3r1r2/5pbp/p6k/2P1Qn1P/PPBp1PN1/6P1/2K5/2R5 b - - 0 42|h6h5|e5f5||
bmram 0|r3k2r/1p1nbpp1/5q2/p3p1Np/P1p2P1P/1P1b2P1/1RK3B1/2BQ3R w q - 0 33|c2c3|e7b4||
ydx9s 0|2Q3k1/6rp/1P6/3p4/3p1n2/3PrP2/1P2BR2/3K4 b - - 6 45|e3e8|c8e8||
llg8p 0|5r2/r1pn1pk1/pp2p1p1/P1b3qp/6b1/3Pp3/RPP1BPPP/1QK3NR w - - 0 22|e2f3|e3e2||
fl00v 0|1k3b1r/pb1P2p1/P7/1R5p/6nP/2N1p1P1/1B1PKP2/6R1 b - - 0 33|g4e5|d7d8q||
xwtee 0|8/3k4/6rp/pp6/P1b1qP1Q/1n5p/2pP1R2/2B1K3 w - - 0 63|f2e2|e4e2||
s7gld 0|7R/3pk3/8/3pK3/1P6/2nbb1P1/8/8 w - - 7 70|h8h2|d7d6||
qo0ic 0|5R2/k7/r5Pp/4p2P/8/1p2P3/1B4B1/4K3 b - - 0 67|a6b6|f8a8||
9h5ii 0|6nr/r1q1p1kp/5p1b/1ppQ1PpB/p7/3P2P1/PPKN3P/R1B1N2R b - - 5 24|a7a5|d5f7||
1fut3 0|Rn2kb2/4ppp1/1ppp1r2/4N2p/4BPbP/4P3/1PPP4/2B3KR b - - 0 22|f6f5|a8b8||
p00i1 0|8/3R4/1R4k1/2p1p3/3p1p1P/r3nP1N/3K4/2N5 b - - 7 57|g6h5|d7h7||
mfi6n 0|1rb1k2r/2p1ppb1/1pn2n2/6Qp/p1p4B/P6P/R3PPP1/1q2KBNR w Kk - 0 15|g5c1|b1c1||
89rrj 0|2b1k3/1p2b3/4p3/p1P3pP/8/NP1P3P/PB1K1r2/R4N1q w - - 3 35|d2c1|h1f1||
lvccl 0|8/8/1PR1P3/3p3k/8/7K/5rN1/5q2 w - - 6 65|h3h2|f1g2||
ku1yk 1|1k3b2/r1p5/p2p1p2/P2P1r1p/1B6/p1RP2Rq/Q1B2K2/8 w - - 1 40|f2g1|f5f1||
20mv8 1|1r4k1/8/p2p3r/p3pBpP/4P3/K1qP2N1/2P5/2RQ4 w - - 2 51|a3a4|c3b4||
xkjue 1|r1k1Nbnr/4q3/1Q1p1p2/B3p2p/p3P2P/P7/1P3P2/2R1K1R1 b - - 2 35|e7c7|b6c7||
dqdcb 1|r4k1r/2ppq3/2n2p1n/p2Q3p/P5p1/6P1/RPp1PP1P/1N2KBR1 w - - 0 25|d5h1|c2c1q||
54hqx 1|rn2r3/p5k1/8/Q2pP3/p5p1/1pP2q1b/3R1K1P/BNN4R w - - 0 38|f2g1|f3f1||
9pyv4 1|5knr/rq2b2p/1p5P/pPp1Qb1B/P1P1p3/4P3/N1N2PK1/3R2R1 b - - 16 37|e7g5|e5e8||
g7oh2 1|3r4/kp5r/3pq1p1/2Pn1p1p/P1PP1b2/B6P/2QK2n1/R4BNR w - - 0 26|d2d1|e6e1||
nwqwu 1|1R2k2r/2Q3q1/3p1b2/8/6pp/3PNp1P/5KP1/8 b - - 2 70|f6d8|b8d8||
f9zt4 1|r6k/4Q3/p3P2p/1P1bqP2/1P5p/8/4p2K/1NR5 w - - 2 53|h2h3|e5g3||
rqc87 1|r1bqkb1r/1pp1pp2/p1n3p1/3N4/3P1Pnp/6K1/PPP1P1PP/1RBQ1BNR w kq - 0 9|g3h3|g4f2||
zhlab 1|1n1k1r2/r3Pq2/4Q2p/2p3pP/8/PPb1P2B/3N1P1R/3RK3 b - - 0 38|f7e7|e6c8||
sqwzj 1|2r1kb1r/3pn1p1/p1N1pq1p/8/P2PNp2/3QP2P/3B1P2/2R1KB2 b k - 4 23|f6h4|e4d6||
8wp9h 1|4r3/4k3/2p3P1/p1np1B2/8/bq2PQ2/3B1RP1/1K6 w - - 7 55|b1a1|b3b2||
t5zo3 1|3qk2r/rppb1p2/4pn1b/p6p/Pn1P2p1/BPP2QP1/4PP1P/1R2KBNR w K - 0 17|b1d1|b4c2||`,
  mate2: `
dmzt6 1|r1q3r1/p4k1N/3Pp2b/2n2Q1p/2B2N1p/1P4P1/4KB2/1R6 b - - 4 30|f7g7|f2d4 e6e5 d4e5||
d17mp 1|r2k1b1r/p2b1N1p/1p2Pnq1/nNp5/1P2p1pP/P1P2pP1/RBB2P2/3QKR2 b - - 4 27|d8e7|d1d6 e7e8 b5c7||
4bves 1|2bk1b1r/rp1pp1p1/2n5/2p2P1p/2P5/P5PN/1qpPBP1P/RN2KQ1R w K - 0 18|e2g4|b2e5 f1e2 c2c1q||
kb3rp 1|6kr/2q5/1r2np2/p1P5/P3P1bp/2Q5/1N3K1P/BR3R2 w - - 4 40|b2c4|c7h2 f2e1 h2e2||
ykcaq 1|8/5p1k/p1R1p3/2P4r/PP2q2N/2B3bK/2P3P1/1N6 w - - 0 45|c3f6|h5h4 h3g3 e4f4||
01db4 1|4rb2/3R4/5p2/1Pk2P1Q/3pP2P/pP1q4/P3KP2/4n3 w - - 7 74|e2e1|e8e4 h5e2 d3e2||
bbhjz 1|5b1r/p3kp1p/1rp1b3/1P2p3/1n1pNP2/P2P3q/3KB2P/1RB1Q1R1 w - - 0 27|c1b2|h3e3 d2d1 e6b3||
z7ek6 1|r2qkbnr/1bpp3p/2n1p1N1/pp3p1Q/2P5/4P3/PP1P1PPP/RNBK1BR1 b kq - 0 10|d7d6|g6e5 e8e7 h5f7||
e4oor 1|2bk4/r1bpnq2/p7/P1p1N2p/4Q3/2PR4/1BK1R1P1/8 b - - 7 50|f7f1|e5c6 e7c6 e4e8||
bd87m 1|1R4nr/5p1p/Pk1r4/1Pp2Q2/1n1b1KPP/8/8/3R4 b - - 2 37|b6a7|b8b7 a7a8 f5c8||
kvrcc 1|5r2/p1kn4/bppq4/P6p/3P3P/1P4N1/2Q5/1R4KR w - - 1 45|b1b2|d6g3 c2g2 f8f1||
3yk0s 1|5r2/1p2nB2/pP1b3r/P1k3N1/1n1p4/RKp2P1P/8/4B2R b - - 4 43|e7c6|g5e4 c5b5 f7c4||
55t1z 1|1nbQ1k1r/1p1p3p/r1p3pq/p7/P3N3/4P2P/1PPP1PP1/R1B1K2R b KQ - 2 22|f8g7|d8e7 g7g8 e4f6||
qzonf 1|b3k1r1/1rp2q1p/N4pp1/1p2pP2/1B6/4P1nP/PNQ5/3RKB2 b - - 0 34|f7g7|c2c6 g7d7 c6d7||
43v13 1|2b5/1rp1Bp2/p3kP2/4p2q/1P1pQp2/1N3N2/P7/3K4 b - - 1 31|b7b5|b3d4 e6d7 e4c6||
3o7v9 1|3k4/N2p4/p4pr1/2p1bn1p/5p2/2P3P1/P3P3/Q1R2KNq w - - 0 28|c1e1|f5e3 f1f2 h1g2||
vce9o 1|2k4r/6p1/3PQ3/1P2p2p/P5pP/5q2/5P1R/6K1 b - - 1 56|c8d8|e6e7 d8c8 e7c7||
uzj1l 1|1n2k2r/rb1B3p/pN3p2/3p2P1/3QP1p1/P3KPb1/8/R5N1 b - - 0 33|e8f8|d4f6 f8g8 d7e6||
kwt18 1|r3k3/2p1Bp2/1p4p1/p6r/P6p/1PPq3P/R2PNP2/1N2QK1b w q - 0 22|e7f6|d3h3 f1g1 h3g2||
niw1o 1|rnb1k1nr/pppp1pp1/3b4/7p/7q/P6P/1PPPN1P1/1RBQKBNR w Kkq - 1 8|e2g3|d6g3 e1e2 h4e4||
yxdux 1|2rq1br1/1p2np2/p1p1kp1p/7P/1P1P1Q2/P2P2PR/2P5/R1B1KB2 b - - 0 23|d8d7|f4e4 e6d6 c1f4||
yvvp7 1|3rk2r/1p1bbppp/5n2/pN2p3/P4qP1/1PN2PRP/R1PPK3/2B3Q1 b - - 8 26|e7f8|b5c7 e8e7 g1c5||
vngll 1|2k3nr/r3b3/P1q5/6p1/2NQ1K1p/P6P/4RP2/6NR w - - 0 54|f4g4|g8h6 g4h5 c6e8||
96chi 1|r5nr/1Q3pbp/2k1b1p1/p1N1p2P/P2PpqPR/2P1PP2/8/R1B2KN1 b - - 0 31|c6d6|c5e4 f4e4 c1a3||
9upp9 1|1r6/1P1nq2p/2pkp1p1/B3N3/3Pp3/4P3/4BP1P/2R1K2R b K - 2 30|g6g5|c1c6 d6d5 e2c4||
q40a4 1|rn3b1r/2qbk3/1p2pnpp/pB1p1p2/Pp5P/2P1PQ1R/R1NPKPP1/2B3N1 w - - 2 15|e2d3|d7b5 a4b5 c7c4||
3z7to 1|1r2kb1r/3n1q2/Q4pb1/p1p2p2/B1P1p2p/N2PB1PP/PP2NR2/R5K1 b - - 3 28|b8b4|a6c8 e8e7 c8d7||
uazd1 1|2r3nr/6k1/4Pppp/pp1pQ3/Rb1P1P2/4BqP1/7P/5K1R w - - 4 42|e3f2|c8c1 e5e1 c1e1||
qqf40 1|4n2k/q3pbb1/2p3pr/8/p1p4p/N6P/3R1RP1/1QBNr2K w - - 4 48|f2f1|e1f1 h1h2 a7g1||
b06np 1|2r1k1nr/6R1/2p1p2p/Nb1pPP2/8/B6P/4B1P1/4K3 b - - 0 45|e6f5|e2h5 e8d8 a5b7||
2cum2 1|r1b2k1r/p1pp1pp1/np3q1p/4p3/P7/R2Pb2P/1PPKP1P1/1NQ2BNR w - - 1 12|d2e1|f6f2 e1d1 f2f1||
wrm97 1|2b1r2k/3p3p/4r3/p1p2pp1/PbPq3P/1P1PB2Q/3RK3/4R3 w - - 12 36|h3f1|d4e3 e2d1 e3d2||
fmmv8 1|5br1/4k2p/rp1p4/p1p5/q1PPPBpP/5nR1/NP3Q2/3K1B2 w - - 0 28|d1e2|a4c2 f4d2 c2d2||
u5dqm 1|4k2r/p7/2p1pp1p/2p3bq/P1Prn3/3p1P1P/N1RP1Q2/2BK3R w - - 8 43|f2g1|h5f3 d1e1 f3e2||
p65b9 1|r1b2br1/2qn1ppn/2Npk3/pPp5/4P2p/PQ1PB2P/1PK1BPP1/1R5R b - - 4 32|d6d5|b3d5 e6f6 d5f5||
tbir5 1|3r4/p1Qb1k2/P4q1p/3P4/3p4/B2Pn3/5KRP/8 w - - 4 48|f2e1|f6f1 e1d2 f1d1||
ov77v 1|5r2/3Bk1n1/6Pp/6b1/2b1P3/P4r2/1P5P/3RKNR1 w - - 1 50|d1c1|f3f1 g1f1 f8f1||
dpi93 1|3rk1n1/p3q3/1p4pp/3P3B/5P1P/2pP3P/P1P5/1K1R1R2 w - - 0 35|f1g1|e7b4 b1a1 b4b2||
yk0vt 1|1k1q4/5p2/4b2r/pP3n1p/p3P1pP/2R2Bb1/4R1P1/4N1QK w - - 6 46|g1f1|d8h4 h1g1 h4h2||
rf0os 1|7k/4b3/1qr1P2P/3p2P1/p1p2QB1/P1P5/1PK5/7R b - - 0 67|e7g5|f4f8 h8h7 g4f5||
yitxn 2|rn3bnr/1pN2k1p/p7/2P2pq1/4p1b1/B6P/P1PPPPB1/R2Q1RK1 w - - 2 14|a1c1|g4h3 c7a6 g5g2||
xt57c 2|6rk/p5p1/b1p3Qp/Pp1p1P2/1Pn5/7N/K7/B7 b - - 3 46|d5d4|h3g5 h6g5 g6h5||
n0zp1 2|2B1rbr1/p1p3p1/6kp/1p2n3/1P1pN2P/1R6/PP3PP1/5KNR b - - 0 28|g6h5|c8f5 f8b4 e4g3||
enaew 2|5b1r/1p1k3p/2b4P/p1P5/P2P3R/R1P5/1B2r1q1/1N1K4 w - - 0 31|h4h1|e2b2 a3a1 g2h1||
x02ti 2|2r4k/7p/P7/RPn2p2/3P4/2N1rPP1/2P4q/1R3K2 w - - 1 34|c3d1|e3e2 d4c5 h2g2||
e94ir 2|1r2r3/p3p3/kpp1Qp1p/8/PR1b3p/6PR/4KNB1/2B5 b - - 1 34|d4f2|e6c6 h4g3 c6b5||`,
  mate3: `
gj212 2|1r4k1/8/ppqp3r/P3pBpP/4P3/3P2N1/1KP5/2RQ4 w - - 2 49|b2b3|b6a5 b3a3 c6c3 a3a4 c3b4||
h3y37 2|3qkn1Q/2b5/4P3/2P4p/1r2nP1P/6P1/4K2R/1NB2B2 b - - 0 37|b4b1|h8h5 f8g6 h5g6 e8f8 g6f7||
880pu 2|1rbq3r/p1pp1Q1p/np3bPR/4k3/P3p3/N1P5/1P1PPPP1/R1B1KB2 b Q - 2 13|c7c5|h6h5 e5f4 e2e3 f4g4 f1e2||
vzbmb 2|3r4/8/rkn1Qp1p/1pb2P1B/p5Pn/P1P1p1qP/7R/2B2R1K w - - 4 38|h5g6|g3f3 f1f3 d8d1 f3f1 d1f1||
2l06p 2|r1q1kb1r/p2np2N/3p4/2p1P1pp/3P3P/1P1BB1PN/8/1R1QK3 b - - 1 22|e8f7|d1h5 f7g8 h5g6 f8g7 g6e6||
jsraf 2|3r2k1/4pp1p/1p2b2B/p2r3p/2N4Q/K4PP1/P3P1B1/3n4 w - - 6 33|g3g4|d5d3 e2d3 d8d3 a3a4 e6d7||
thhc3 2|2r3rn/1p1b2k1/p7/P2p1p2/3PPP1P/bPq3p1/5KP1/R2Q1BNR w - - 0 37|f2e2|d7b5 d1d3 c3d3 e2e1 a3b4||
4whav 2|1Q6/1Rpk2qr/3p1b2/8/6pp/3PNp1P/5KP1/8 b - - 0 68|h7h8|b8c7 d7e6 c7c4 e6e5 c4e4||
qnuno 2|4r3/4k1b1/2p3P1/p1np1B2/8/1q2P3/3BQRP1/2K5 w - - 3 53|e2f3|g7b2 c1b1 b2a3 b1a1 b3b2||
a1ncj 2|rnb4r/pp1p1k1p/2pb1n2/4Q3/2B5/P3P2R/1RPP1PP1/1qBK2N1 b - - 2 17|f6d5|h3f3 f7g6 c4d3 g6h6 f3h3||
zaueg 2|rnNq1b1R/1p1pk3/5pr1/p3p3/2p2Pn1/2P2BP1/PPQPP3/R1B1K3 b Q - 0 20|e7f7|f3d5 f7g7 h8g8 g7h7 c2g6||
utkfp 2|3k4/q1P5/3p3r/pQ2pR2/2P5/1P6/8/5K2 b - - 0 62|d8c8|b5e8 c8c7 f5f7 c7b6 e8b5||
m0cw1 2|r1b1krn1/1ppp3P/p2b1qp1/P3p3/1n2P2P/1P1B4/2PPQ3/R1B1K1NR w KQq - 1 20|e2h2|b4d3 e1e2 f6f1 e2e3 d6c5||
websb 2|5r2/3k1n2/2N1b3/1pKp1p2/1P6/R1P4r/8/R6B b - - 9 48|f7h6|a3a7 d7c8 a7a8 c8b7 a1a7||
8z1xu 2|1n1qk2r/rP5B/2n2P2/p1P1p3/3p2Q1/1P2p3/PB6/2KR2NR b - - 0 28|e8f7|h7g6 f7f6 g4f5 f6e7 f5f7||
gb5jj 2|1Qb1k3/1p1n2p1/rB2Pq2/pB6/P5pr/6N1/1PP2P2/1R3KR1 b - - 4 28|h4h5|b8c8 e8e7 c8d7 e7f8 d7e8||
x432j 2|5k1r/2p2rp1/5nqp/pN6/P7/3Ppp1P/RPP3K1/2BQ1R2 w - - 0 24|g2f3|f6d5 f3e2 g6g2 f1f2 g2f2||
h3lrr 2|8/3bkr2/4p1p1/1pP1q3/1P1p3r/P5R1/1R5K/1N1Q4 w - - 0 45|h2g1|e5g3 b2g2 g3e3 g2f2 e3f2||
tqfcw 2|2r1qbnr/1pp1pkpp/n1b5/pN3Q2/2Pp1P2/1P5N/P2PP1PP/R1BK1B1R b - - 0 13|g8f6|h3g5 f7g8 f5e6 e8f7 e6f7||
7a6ap 2|rn3bkr/p1p1p2p/1qb3pn/1N3pNP/1PQ2P2/3P4/P2KP1P1/R1B2BR1 b - - 2 18|g8g7|c1b2 b6d4 b2d4 e7e5 d4e5||
pmsan 2|rnbqk2r/p1ppb1p1/1p2p1Nn/3N1P1Q/3PP3/8/PPP1BP1P/R1B1K2R b KQ - 2 14|h6g4|g6h8 g7g6 h5g6 e8f8 g6f7||
aaf4w 2|r1b1kb1r/1p3p1p/p2ppq2/2P1np2/1P6/P1P2P2/1B2P2P/RN1QKBNR w KQkq - 2 12|e1f2|f6h4 f2e3 f8h6 f3f4 h4f4||
gzhll 2|1rbqkbnr/ppp3pp/2nP1p2/2P5/P4B1P/6P1/1PQ1PP2/RN2KBNR b KQk - 2 12|h7h5|c2g6 e8d7 f1h3 f6f5 h3f5||
nzhvm 2|r1bq1rk1/1pp2p1p/p1n3p1/3pPn2/1P1P1K2/2N5/1PP1P1PP/R1BQ1BNR w - - 0 11|h2h3|d8h4 g2g4 g6g5 f4f3 h4g3||
cn1pp 2|5br1/p3p3/2Q1k1q1/P2p4/4pB1p/N3P1PP/3K1R2/6r1 b - - 1 43|e6f5|c6d5 f5f6 f4h6 g6f5 d5f5||
zfxl 2|2b2r1r/p6p/1qp1k1p1/3p1NQ1/1n1p2nP/1P1P1P2/P3P1K1/1R3R1B b - - 0 31|f8d8|g5e7 e6f5 f3g4 f5g4 e7g5||
u5o5j 3|5r2/3b4/1bp1k3/1r2p1qp/1Pp2p2/Q1P5/P2B2K1/RN2R1N1 w - - 0 43|g2h1|f8g8 e1e5 b5e5 g1f3 g5g2||
ftpzk 3|4qrk1/5p2/1Pn2Qp1/1pP3R1/1P1P4/7P/bBP2K2/8 b - - 2 37|e8a8|d4d5 c6e5 b2e5 g8h7 f6g7||`,
  tenedor: `
u49nf 0|1r6/p1q1kppr/1p3n2/3b2Bp/PP1Qp2P/8/2P2PP1/1RB1K1R1 b - - 0 26|c7c4|d4e5 e7d7 e5b8|fork:5:6:4|
94vlj 0|1r6/p7/p7/P2p1k1p/3P1pr1/K2b1N1P/5PP1/2RR4 b - - 3 44|g4g2|f3h4 f5g5 h4g2|fork:2:6:4|
44wrc 0|b1r3k1/1rpb1p2/p1npp1pp/1p6/1P1PN2P/PB1KP3/R1PB1P1P/7R b - - 0 26|g8h7|e4f6 h7g7 f6d7|fork:2:6:3|
lyons 0|2r2b1r/p1k1ppp1/2p1q3/Pp4p1/1n1PP2P/5Q2/2P2P2/R1B1KB1R w Q - 0 20|c1g5|b4c2 e1d1 c2a1|fork:2:6:4|
17jhr 0|5r2/1p2ppk1/p1p1q1p1/P3nr1p/2P1Q3/5PP1/1P2PKBP/2R2R2 w - - 8 25|e4e3|e5g4 f2e1 g4e3|fork:2:6:5|
9x54q 0|r1b3k1/1pp2p2/p1n1q1p1/3r3p/1P2NP2/P2P4/1Q4P1/2R1KBR1 b - - 2 29|e6d7|e4f6 g8f8 f6d7|fork:2:5:4|
dc4cg 0|3n2r1/1p3k2/4q1p1/2pp4/1p5p/1P2PN1P/P1P1K1Q1/3R4 b - - 1 35|e6e4|f3g5 f7f6 g5e4|fork:2:6:5|
fz6h5 0|3q1br1/r3n1kp/2p1p2b/4Np1R/1Q1PpP2/P5P1/1P1B4/R3K1N1 b - - 0 29|g7h8|e5f7 h8g7 f7d8|fork:2:6:5|
fyose 0|r6q/2p1r3/p2nk3/1P1pN1p1/PQ1P2P1/1B5P/3K1P2/7R w - - 1 40|b4c5|d6e4 d2e3 e4c5|fork:2:6:5|
iu4c1 0|1r1q2n1/1p1bk1b1/2p1pp2/p1Pp1p1Q/3P1N2/N3P1PB/1P3R1P/2K5 b - - 0 35|d8f8|f4g6 e7f7 g6f8|fork:2:6:5|
9xkvl 1|3rkr2/5pb1/2p2n1p/4p1p1/1p2P3/bBN1P3/1PP3PP/2R1NRK1 w - - 0 28|b3a4|a3b2 c3e2 b2c1|fork:3:4:2|
sph31 1|2rk4/1pp2pp1/pqnp1b2/4p2r/P4P1p/RPN1P3/2PPQ1PP/2B1R1K1 b - - 0 17|g7g6|c3d5 b6c5 d5f6|fork:2:5:3|
icp5m 1|r1B1kbnr/1pp1pp1p/2n3p1/p2p3q/3P2P1/1PN2N2/P1P1PP1P/R2QK2R b - - 0 8|h5h3|c8b7 a8b8 b7c6|fork:3:4:2|
fs7zv 1|2r1b2k/n4p2/pr2pbpp/1ppp3P/1P1P1P2/PB1KP1R1/1RPB1N1P/8 w - - 0 34|g3f3|c5c4 d3c3 c4b3|fork:1:6:3|
5ijln 1|4r2k/5p1r/np1b1nq1/p1p3pp/P3P1P1/1P1PNP1b/1BPQB2P/R2R2K1 b - - 0 35|h8g7|e3f5 g7g8 f5d6|fork:2:6:3|
kwvnf 1|rnbqkb1r/pp4pp/2N5/1N3p2/P1Pp1B2/1P5P/4KPP1/R2Q1B1R b - - 4 14|b8c6|b5c7 e8f7 c7a8|fork:2:6:4|
kw85g 1|rnb2rk1/p1qppp1p/1pp3pb/3n4/P2P4/1P2P2P/R1PQ1PP1/1NB1KBNR w K - 3 10|d2d3|d5b4 d3d2 b4a2|fork:2:5:4|
8mncb 1|2kr1b1r/pppqpppp/n2p4/6N1/3P1Pn1/P1N1P3/1PP3PP/R1BQK2R b - - 0 8|g4f6|g5f7 h8g8 f7d8|fork:2:4:4|
66kgq 1|5k2/1r1p1rpn/8/5pP1/B1p1pR1P/2B5/bP3KP1/3R4 b - - 3 44|f8e7|g5g6 h7f6 g6f7|fork:1:4:2|
516rg 1|r1b1kb1r/1p1p2pp/q4p2/1pP5/1P1PP1n1/2PQ4/P5PP/RKB2B1R w - - 1 16|c1f4|g4f2 d3f3 f2h1|fork:2:5:4|
7tfcx 1|3qk3/2p2p1p/3bp2p/1R1pn2P/6P1/2Pr1P2/5P2/1Q3K1R w - - 0 25|b5b8|d3d1 f1e2 d1b1|fork:4:6:5|
fafe0 1|1r2qrk1/pp3ppp/2pb4/P2p4/RnPPn3/2b1PNP1/1B1NBP1P/3QK2R w - - 0 16|b2c3|e4c3 d1b3 c3a4|fork:2:5:4|
7xonb 1|3k1b1r/1bp3qp/3p1p1n/3p4/2PB1Q1p/1P1P2P1/5P2/2R1N2K b - - 4 29|b7c8|d4f6 d8d7 f6g7|fork:3:6:5|
biyih 1|1q2k1n1/3pp3/bpr2ppr/pn5p/2P1NP1P/PQ2P3/1R1P2P1/3K1BR1 b - - 13 25|h6h7|c4b5 c6e6 b5a6|fork:1:4:3|
va6hd 1|r1b1kr2/1ppp1ppp/p1n1pn2/2P5/1P2q1P1/B6P/P1P1NP1R/RN1QKB2 w Qq - 4 10|d1d3|e4e5 b1c3 e5h2|fork:5:4:4|
g6lt3 2|2r4k/3p3p/2r2p2/P3p1p1/b1p1P1n1/3P4/1N1B1P1P/R3K2B w - - 0 40|a1a4|c4c3 b2c4 c3d2|fork:1:2:3|
t8g1l 2|2b1kb1r/1pp1pp1p/2n3pr/p2q4/3P4/4BQ2/PPP2PPP/R3KBNR b - - 1 8|d5e6|d4d5 e6e5 d5c6|fork:1:5:2|
5xyn0 2|rnb2bkr/1pp4p/4pp1n/p2p2pq/8/P1PPPN2/1P1BQPPP/RN2KBR1 b - - 1 11|h6f5|g2g4 h5e8 g4f5|fork:1:5:2|
po0cj 2|1nbq2k1/1ppp1rp1/r2n3p/p2N3Q/P2P4/4P3/1P3PPP/R1B1K1NR w - - 3 16|b2b3|f7f5 h5e2 f5d5|fork:4:5:2|
vleqq 2|qrb1k2r/ppp1npbp/2n3p1/3pp3/4PP2/1PN1Q2N/P1PP2PP/R1B1KB1R w - - 0 10|f1d3|d5d4 c3b5 d4e3|fork:1:5:2|
r5vkg 2|r1bqr1k1/1pp2ppp/1bn1pn2/p2p4/3PP2P/2NBBN2/PPP2PP1/2RQK2R b - - 0 11|d8d6|e4e5 d6b4 e5f6|fork:1:5:2|
74sq2 2|rnbqkb1r/1pp2ppp/p2p1n2/6B1/P2Q4/2P4N/1P2PPPP/RN2KB1R b KQkq - 0 6|b7b6|g5f6 d8f6 d4e4 c8e6 e4a8|fork:5:6:4|
vtn85 2|1rbqkb1r/2pppp1p/1p3np1/p5B1/P1Pn2P1/1P1P1P2/4PN1P/RN2KBQR w - - 0 10|b1d2|d4c2 e1d1 c2a1 g5f6 e7f6|fork:2:6:4|
nbc3g 2|5b2/3k2p1/8/p3pP2/1p1qp1n1/1P6/4P1BP/1Q2K2R w - - 0 37|b1d1|d4d1 e1d1 g4e3 d1d2 e3g2|fork:2:6:3|
d6064 3|r3k1n1/5q2/p1p1pppr/pb6/Pb1PNQ1p/1R3N2/1BP2PPP/1RK5 b - - 8 29|b5a4|b3b4 a5b4 e4d6 e8f8 d6f7|fork:2:6:5|
apwjo 3|r1bqkbn1/p1pp2p1/2n2p1r/1p2p2P/4P3/5Q1N/PPPPBP1P/RNB1K2R w KQq - 0 7|d2d3|c6d4 f3g2 d4c2 e1d1 c2a1 c1h6 g8h6|fork:2:6:4|`,
  clavada: `
du1mq 0|8/7k/2qp3p/P1p2bb1/2P1pp1P/1Q1P4/KP2P3/7R b - - 0 51|c6a8|h4g5|stuck:1:6|
d2iit 0|1r1qk2r/pp1b2bp/3p1p1n/nBp1p1p1/P3P3/N6Q/1BPPNPPP/3RK2R b - - 3 17|h6f7|h3e6 d8e7 b5d7|stuck:5:6|
irqlf 1|2kb4/1q1n4/5B2/1pp3Pp/4P3/1B3P1Q/rP6/2KN4 b - - 6 52|b7b8|b3a2 d8f6 g5f6|stuck:2:6|
isqjr 1|1r1k3r/2pnp1b1/pp4pp/5p2/1n2P2P/N3BP2/P2R1PB1/R3K3 w - - 6 25|a1d1|g7c3 e1e2 c3d2|pin:4:6|
pea7a 1|1r6/7k/4Pp2/p1b2P1p/P4P1P/8/4R3/K7 w - - 11 61|e2b2|c5d4 a1b1 b8b2|pin:4:6|
38kvv 2|1n3b1r/1p2k1p1/2b1N1Q1/p1p1qPp1/n7/P3BP1P/1P2K3/1R3BN1 b - - 1 26|e5f6|e3g5 c6e8 g5f6|pin:5:6|
zdoxn 2|1nbqkb1r/2ppp1pp/1r3p1n/8/2pP4/PQ1BP2N/2K2PPP/RNB3R1 w - - 0 10|b3c4|b6c6 b1c3 c6c4|pin:5:6|
ehqph 2|r2k1rn1/5q2/3p2pp/p5b1/2PB2P1/pQN1P3/3P4/1R1K2R1 b - - 5 28|f7c7|d4b6 a8b8 b6c7|pin:5:6|
pf7lh 2|N4b1r/p3p1pp/1pq2k2/1B3n2/P3p1p1/NPP3P1/n4Q1P/2B2K1R b - - 1 26|c6c3|c1b2 e7e5 b2c3|pin:5:6|
2jo6b 2|r3kb1r/1p1qpppp/n2pb2n/p1p5/P7/N3PQ1P/1PPP1PP1/RNB1KBR1 b - - 4 8|d6d5|f1b5 a6b4 b5d7|pin:5:6|
wyyuy 2|rnb1kbr1/ppp1p2p/3q1p1n/6p1/3Pp1P1/N1P4P/PPQ1BP2/R1B1K1NR b - d3 0 8|d6c6|e2b5 c8d7 b5c6|pin:5:6|
wac7o 2|rnbqk3/1ppp2pr/3bpn2/p3Np2/5P1p/1PQ4P/P1PPP1P1/RNB1KB1R w - - 0 10|d2d4|d6b4 c1a3 b4c3|pin:5:6|
hyz8c 2|3k4/3b3r/7p/p1P2p2/Pp2q2P/3Q1R2/8/2KR4 b - - 0 44|d8e8|f3e3 h7e7 e3e4|pin:5:6|
eh6k8 2|1rb4r/2pqk2p/1p1p1bpn/3QppN1/7P/2RBP1P1/PB3P2/R4N1K w - - 3 31|a1d1|c8b7 d3b5 b7d5|pin:5:6|
wbpr3 2|2r1r3/3kpp2/p1nq1bp1/6B1/1Pp5/4PNRP/1bPQ1P2/3RKB2 w - - 2 28|f1c4|f6c3 e1f1 c3d2|pin:5:6|
oq85c 2|1rbkr3/Rpqn4/n2p1bN1/p1p1PP1p/N1P5/P2P1RPp/1PKB3P/4Q3 b - - 0 23|d6e5|d2a5 b7b6 a7c7|pin:5:6|
ex931 2|1r1kq1nr/2p5/3p1p1p/Q3nNpN/p5P1/b4P2/PBP1P2P/1R2KR2 w - - 2 31|a5c3|a3b4 e1f2 b4c3|pin:5:6|
5ax3s 2|3k2r1/r2q4/pbp2ppp/8/6P1/R3PN1P/1PPQ1PK1/5N2 b - - 0 35|f6f5|a3d3 d8c8 d3d7|pin:5:6|
2ox65 2|r3rk2/pN1nqbb1/1n5p/3pp1p1/6P1/RB1PB2P/1PPNQPK1/7R b - - 10 26|d7f6|e3c5 f8g8 c5e7|pin:5:6|
hut8t 2|r1bqkb2/pp3p2/r4np1/2pPp3/Pn6/1PNP1QB1/2P2PPP/R2KB1NR w - - 2 13|e1d2|c8g4 d1c1 g4f3|pin:5:6|
gge5l 2|6kr/p2p1pbp/4p3/n1rPB1pn/Q1P4P/N3P3/Pq3PB1/R2K2NR w - - 1 19|e5h2|b2a1 d1e2 a1a2 a4c2 a2a3|pin:2:5|`,
  descubierta: `
yncm3 0|1rk2br1/5pp1/2np1q2/pNp4p/2P2b2/PP1QP1P1/3N1K1P/R1B1R3 w - - 3 25|c1b2|f4e5 f2g1 e5b2|open:3:5:6|
lpbmw 0|b7/r3k1pp/8/3r4/3bp1P1/4N2P/P2Q2P1/5RK1 w - - 4 46|g1h2|d4e5 h2h1 d5d2|open:3:4:5|
8gwxj 0|r4rk1/p1pb1p1p/1p4pq/1B1p4/Pn1P1P1b/2N5/1PPQ2P1/R1B3NK w - - 2 16|b5d7|h4e1 d7h3 e1d2|open:3:5:6|
dq1zg 0|7r/4rp1k/3p3p/pR1PbP1P/2P5/5B2/8/4K1R1 w - - 1 43|b5a5|e5c3 e1d1 c3a5|open:3:4:6|
d6tx1 0|3q3r/1b4p1/1Ppbk3/4pp2/1pP4p/1Q1P3P/4PPB1/2BK3R b - - 0 32|d8b6|c4c5 e6f6 c5b6|open:1:5:6|
t2hzz 0|4kr2/1b4p1/1qp3R1/2b1p2B/Q1P4p/1pBPP2P/3K4/8 b - - 4 41|f8f5|g6c6 e8e7 c6b6|open:4:3:6|
q9if3 0|1nq1k3/pbp1p1br/3pr2p/1P3pp1/1PN1n3/5Q2/P1BP1PPP/1RB1K1NR w - - 2 19|f3f5|e4g3 f5e6 c8e6|open:2:4:6|
xwsg4 0|8/kB2Rp2/p2p1np1/r6p/5P2/P2b2B1/2r2P1P/R2K4 b - - 4 26|a5b5|b7e4 a7b8 e4d3|open:3:4:6|
nzsju 0|r4rk1/p5bp/4q1p1/2RQn3/6b1/3p2P1/PP1N1PBP/R1B1K3 w - - 2 22|c5c7|e5f3 e1f1 e6d5|open:2:5:6|
e0sho 0|4r2k/3b1p2/7p/P3P2p/3BB3/3p1PP1/4b1K1/RNr5 b - - 10 44|c1c2|e5e6 h8g8 e6d7|open:1:3:6|
fj99k 0|n1k4r/ppp1pp2/2b2b1p/8/1P2p3/8/P1PrNQPP/2R2R1K w - - 2 19|g2g3|e4e3 h1g1 e3f2|open:1:3:6|
5rct1 0|r1bqkbr1/2p1npp1/1p2pn1p/p2p4/P2P1B1P/2N2N1K/1PP1PPP1/R3QB1R w - - 0 10|g2g3|e6e5 h3g2 e5f4|open:1:3:6|
7c2zp 1|2rr4/p3bkpp/1p1q1p2/2nb4/3Q3P/P2B4/1P1N1RP1/R1B1NK2 w - - 6 22|g2g4|d5g2 f1g2 d6d4|open:3:5:5|
0giya 1|2bk2rr/2p2ppp/p1n1p1q1/1p4b1/1P1PP3/PNP3Q1/1B2N1P1/1R2KB1R w - - 1 25|g3g4|g5d2 e1d2 g6g4|open:3:5:5|
j2ioc 1|6k1/1p1nqrp1/p2pppb1/3p3p/1P1Pn2P/PRP1PNPB/1B3P2/1rQ2K1R w - - 1 25|c1b1|e4g3 f1g2 g6b1|open:2:3:5|
huoi7 2|2rqkb1r/pppb1p2/2np1np1/1Q2p3/2NP3p/5NPP/PPP1PP2/R1B1KB1R w - - 0 10|d4d5|c6d4 f3d4 d7b5|open:2:3:5|
urvca 2|r1b1k2r/ppq2pp1/3b4/2ppp2p/7P/PPPN1Q2/2PK1PPn/1RB2B1R w - - 1 13|h1h2|e5e4 f3e3 d6h2|open:1:3:4|
b5yfm 2|3q1k2/R1p5/4p1p1/1p1pP2p/1b6/1PPK1PB1/7P/R7 b - - 0 38|b4c5|a7a8 d8a8 a1a8|open:4:4:4|
nb71v 2|rnbr4/1p3p1p/p2k1q1b/2ppp1p1/2P1P3/3PQN1P/PP1N1PP1/R1K2B1R w - - 4 12|d2b3|g5g4 f3d2 h6e3|open:1:3:5|
qh3vk 2|rnbq1bnr/1p3ppp/2p1p2k/p3P3/P2p2PP/2P2P2/1P1P1KB1/RNBQ2NR b - - 0 11|f8c5|d2d3 g7g5 c1g5 d8g5 h4g5|open:1:3:6|
lm3bv 2|r6r/2p1q3/1pb2k1p/p3pPpP/P5P1/2P1KN2/3R1P2/Q4R2 b - - 3 32|e5e4|c3c4 f6f7 f3e5 f7g8 e5c6|open:1:5:6|
gfflx 2|8/r1n3bk/3q1B1p/1p5p/1p2P3/1B3N2/2Q2PP1/6KR b - - 0 38|d6f6|e4e5 f6g6 b3g8 h7g8 c2g6|open:1:5:6|
psf4i 2|1rbqkb1r/1pp2ppp/5n2/p3N3/P1pn3P/4Q3/1P1RPPPR/1NB1KB2 b - - 1 11|f8c5|e5c6 d8e7 c6e7 d4c2 d2c2|open:2:5:6|
9b6cd 3|3r1k2/rp1n2p1/p4p1p/1p5P/PP4PR/5R2/1B3P2/3K4 w - - 1 43|a4a5|d7e5 d1e2 d8d2 e2d2 e5f3 d2e3 f3h4|open:2:4:6|
0uj07 3|rr4k1/3q3p/b1n2pP1/ppp5/1b2PpR1/3P1P2/PP3RQP/2K2B2 b - - 0 30|a8a7|g6h7 g8f7 g4g7 f7e6 g2g4 e6d6 g4f4|open:1:4:6|`,
  pieza: `
v8yss 0|3r4/5k2/3p1p1B/pp3P2/bp6/2NB2K1/1P3b1P/3R4 w - - 2 39|g3f4|b4c3||
a03xl 0|2b1rk2/p5r1/3P1n1p/4R2P/2PP3B/NP6/5P2/4K3 b - - 8 39|c8h3|h4f6||
odtvz 0|2rk1n2/p2b4/4n3/6P1/P1pPpN1p/2P4P/R3K3/B5N1 w - - 4 46|e2e1|e6f4||
twv5s 0|8/3R3k/2nb1p2/7p/4P2P/P7/8/4K3 b - - 0 62|h7g8|d7d6||
jm65l 0|1r6/5p2/rp3P1p/6p1/Pp1p1k2/R2P4/1K1N1N2/5B2 w - - 5 48|f1h3|b4a3||
zumdn 0|1rb1k1r1/p2q1pp1/2p2b1p/3n1p1P/R2P2P1/4P3/1P1N1P2/2BQ1KNR b - - 1 24|c8a6|a4a6||
dktvh 0|1r1k2n1/p3r3/1pB3p1/P1q4p/2P1pBb1/2Q5/RP3R1P/6K1 w - - 2 23|f4g5|c5g5||
uq4j2 0|1rBqkbnr/2ppppp1/1p5p/p7/P2nP1P1/7P/1PPPNP2/R1BQK1NR b KQk - 3 9|d8c8|e2d4||
n882i 0|1r4nr/1p3pbp/2k1b1p1/p1N1p1qP/P2Pp1P1/1QP1PP2/8/R1B1K1NR w - - 5 29|e1f1|e6b3||
l66pp 0|3r1k2/8/p3p3/P1Ppp2p/5b2/1P3Pr1/2PN1K1N/R1R5 b - - 1 32|f4d2|f2g3||
4x5pv 0|2rq1b1r/pp1kpp1p/3p2pn/n1p5/2P1P1b1/P2PBQ2/RP3PPP/1N1K1BNR w - - 5 11|h2h3|g4f3||
ioitu 0|rnb1kbnr/1ppp2p1/p3q2p/4pp2/8/2NPP2N/PPPQ1PPP/R1B1KB1R b KQkq - 2 7|f8a3|b2a3||
5s2tg 0|4k2r/1p1nqp1p/4p3/r1bp2Pn/p1N3P1/4PN2/P2P1P2/R1BQK2R b KQk - 2 16|a4a3|c4a5||
aus6u 0|r1b3nr/ppppkpbp/4p3/n3q1pP/4P1P1/1PNQ4/P1PPKP2/R1B2BNR w - - 1 12|c3d5|e6d5||
gk1eu 0|1r1kq1r1/2p2p2/2npp1pp/1p6/Q1bP1Pn1/P1P1PN1P/PB3KP1/3R2R1 w - - 16 31|h3g4|b5a4||
32569 0|6k1/8/3NP3/p1Pn3p/P6P/5P2/1Pp1p3/4R1K1 b - - 2 46|c2c1q|e1c1||
ckper 0|1rbq4/1p1krpb1/p1p1p3/PP1n2p1/1B1Q4/3P2Pp/2P1KP1P/RN4R1 w - - 0 25|d4g7|d5b4||
f0aol 0|rn2k3/p2pr3/2p2nPb/2P2P2/1P2p3/2q1N1RR/3QPP2/4KB2 b q - 1 27|c3a3|h3h6||
evdkn 1|r1q1kbR1/p5B1/3nb3/7p/5p1P/P1pP1P2/4Q3/RN4K1 b - - 1 31|e8d7|g8f8||
2wvwi 1|5k1r/4r2p/2b1p2P/4P3/p1pP2P1/n5B1/6B1/2RK1R2 b - - 7 48|e7f7|f1f7 f8f7 g2c6||
y3m74 1|r5r1/1k5q/4bp2/2p2p1p/2P1p2P/3PB1PN/4QP2/4KB1R w - - 0 40|e3f4|a8a1 f4c1 a1c1||
g042s 1|rnb1kbnr/pp1pppp1/1q5p/2p5/8/3PQ3/PPPBPPPP/RN2KBNR w KQkq - 4 5|e3e4|b6b2 e4c4 b2a1||
1uu40 1|2r1kbnr/1q5p/b1p1p3/N1PpP3/p4P2/B5QP/6P1/2RK1B1R b - - 1 35|b7g7|g3g7 f8g7 f1a6||
cdnsu 1|5k2/1q4p1/7p/p4P1P/B2p1PPR/3P4/2P4K/8 w - - 0 63|h2g1|b7b4 h4h2 b4a4||
4fzdc 1|r2qkbnr/2pppppp/b1n5/pp6/P5P1/1P6/1BPPPPBP/RN1QK1NR b KQkq - 2 5|a6b7|a4b5 d7d5 b5c6||
rly7v 1|rq4rb/4k3/bp5p/1N2p3/2PP2QP/1P2P1P1/B1nK4/R5R1 w - - 8 30|d4d5|g8g4 d2c2 a6b5||
vyw2u 1|rnbqkb1r/1pppppp1/5n2/p6p/P5P1/3P3B/1PP1PP1P/RNBQK1NR w KQkq - 0 5|g1f3|h5g4 h3g4 f6g4||
mgcwo 1|1nb1kbnr/2r1p3/Pp1q3p/2p2Pp1/P3p3/2P4P/1R1P1P2/1NBQKBNR w Kk - 4 19|h1h2|d6h2 a6a7 c7a7||
0j97y 1|r1bqkbnr/2p1pppp/2np1P2/pp6/4P3/8/PPPP2PP/RNBQKBNR w KQkq - 1 5|f1c4|b5c4 f6g7 f8g7||
ef7ub 1|r1b1kbn1/4p1p1/q1n4r/pppp1pNp/3P3P/1PN1B1P1/P1PKPP2/R3QB1R w q - 4 12|b3b4|c5d4 e3d4 c6d4||
0z3co 1|2bqkb2/2p1p1r1/3nB1pp/1r1P4/7Q/2p1NN2/2P2P2/3RK2R b - - 0 32|d6f5|e3f5 b5a5 f5g7||
mpiol 1|rnq1kbnr/4pppp/p3b3/1ppp4/4P3/P2P1N1P/RPPN1PP1/2BQKB1R w kq - 3 11|f1e2|d5e4 b2b3 e4f3||
hrta4 2|3qkbnr/rp3pp1/2P1p3/1Bn4p/P2Q1P2/1P3P2/3P2PP/R1B1K2R b KQ - 0 17|c5d3|d4d3 b7c6 b5c6||
lhzg9 2|rn1qkb1r/pb1p1p1p/2p2pp1/1p1P4/7P/R6N/PPP1PPP1/RN1QKB2 b Qkq - 2 9|d8e7|a3e3 e7e3 f2e3||
x1yxl 2|rqb2bnr/p5p1/1p2k2p/nN2pp2/2ppPP2/2P2BP1/1PQP1K1P/R1B3NR w - - 0 15|f2e2|d4d3 c2d3 c4d3||
757o6 2|5r2/p6p/Pk1p1p2/q2P4/2P3R1/8/4B2P/3R1K2 b - - 1 46|f8a8|d1b1 b6c5 b1b5 a5b5 c4b5||
9ycnp 2|r1bqkbnr/1p3p2/n2pp2p/p1P5/3QP3/PP4NP/2P2PP1/RN2KB1R b KQkq - 1 11|f8g7|d4g7 d8f6 g7f6 g8f6 c5d6||
mgsw2 2|1rb5/4k3/2Bbp3/rP2N1pp/3P3P/4K3/8/5R1R w - - 3 40|h1h3|d6e5 d4e5 a5a3 e3e4 a3h3||
2jayn 3|r3q3/1b3pkr/p6b/P1NP4/R5Qp/7P/1P4P1/6KR b - - 10 43|g7f8|c5d7 f8e7 a4e4 e7d6 e4e8||
zkxss 3|6q1/3k4/1P5p/3r3P/1P6/3P4/2K5/b4N1Q b - - 5 56|d5b5|h1b7 d7d6 b7c7 d6e6 c7c6 e6e7 c6b5||`,
  salvar: `
9stg8 0|1r6/5B2/2k3p1/2P3p1/1K1bp1P1/8/P4P2/1R6 w - - 10 71|b4c4|b8b1||
qrrhr 0|rnb1k1n1/2pq1pp1/8/pp1p2P1/1P1RN2r/7p/1BP1PP1P/3QKB1R w q - 0 19|e4c5|h4d4||
2all4 0|8/4k1q1/2p2p2/p1Pb1P2/B2PKNP1/2B3P1/4Rr2/8 w - - 4 54|e4d3|f2e2||
yth76 0|r2qk1nr/1ppb1p2/p5p1/2bpp2p/Pn2P1P1/3P1PNN/2P4P/R1BQKBR1 b Qq - 1 14|c5e3|c1e3||
ptrwr 0|2r2knQ/p7/2pp4/1P2p3/3q4/1P1Rb3/2PK1P2/R7 w - - 0 38|f2e3|d4a1||
8vgda 0|4kb2/r3p2r/1p1p1P1p/p1qb2pn/P1P2PP1/2P5/R6Q/1N2KBNR b K - 1 31|h5f6|c4d5||
aw3s9 0|r1b1knr1/1pp2qp1/1b3p2/4p1P1/pP1PB1P1/P3PR2/RBPN3P/3QK3 w - - 0 30|d4d5|c8g4||
9g5ry 0|2bqk2r/r2p1ppp/n2bp2n/1pp5/p2PP2P/N1P5/PP1BKPPR/R2Q1BN1 w k - 2 11|a3b5|d6h2||
49kgw 0|6n1/r1kp1P1p/2r1p3/p1P3p1/Pp1PP1P1/5K2/b3N3/1R6 w - - 3 54|f7g8q|a2b1||
2pbu6 1|r3kb1r/pppb2pp/2nqpp1n/3p4/2PP1P2/1P3N1P/P3P1P1/RNBQKB1R w KQkq - 1 8|c4c5|d6e7||
3q4rg 1|r3kbnr/pp2p1pp/n3b3/2p2p2/7P/2NPBPPR/PqPQK3/R2B2N1 w k - 0 18|a1b1|b2a3||
00au5 1|r2qkbnr/p1pnp3/1P2b2p/B2p1p2/5p1P/N2P4/1PP1P1P1/R2QKBNR w KQkq - 0 11|b6b7|a8b8||
xm2tt 1|1rbqk1n1/n1pp1pbr/7p/p2Np3/2p3Q1/3P1PPB/PP2P2P/R1B1K1NR w KQ - 0 18|g4f5|h7h8||
zecep 1|rnb1kb1r/pppp2p1/5n2/4ppqp/5N2/4P2P/PPPPNPP1/R1BQKB1R w KQkq - 1 7|h3h4|g5h6||
4c0bg 1|r7/3P4/2k1P2p/p7/P3P1P1/1p4Q1/8/2r4K w - - 4 73|h1h2|b3b2||
e3njt 1|7R/1bk5/6B1/2p5/2Pp2n1/3P1r2/8/2N1K3 w - - 4 74|h8h7|c7c8||
d5vzu 1|r1bk4/2bp1q2/p7/P1pn3p/4Q3/2P4R/1BK1R1P1/6N1 w - - 2 48|h3d3|c8b7||
9wife 1|rnb3r1/p3kp2/4pq2/1pp4P/4P3/P1P2B1Q/1P2NP1P/3R1K1R w - - 2 28|a3a4|e6e5||
sf2b9 1|r4knr/p4pp1/1p1p4/5P1p/3n4/2N2P1B/1K2P2P/R5NR w - - 0 22|a1a4|d4c6||
fkxni 1|rnbqk2r/pp1p3p/5pPn/4p3/2p2P1N/b1P3P1/PP1PP3/R1BQKB1R w KQkq - 0 10|g6g7|h8g8||
zmouf 1|r2q1b2/p1p1p1pr/bp1n2kp/1N1p1p2/3P2PP/1P2B3/n1PNQP1R/R1K2B2 w - - 0 21|a1a2|a6b5 g4f5 g6f7||
8rosg 1|r3kbr1/pp1b1p1p/4p3/2p1q2n/P1PpB3/R4Q1P/3P1PPR/1NBK4 b - - 1 20|d7c6|e4c6 b7c6 f3c6||
8cwga 1|8/4Bk2/5P1r/p3p2p/K3n1r1/2p2R2/2P2P2/R6B w - - 1 41|f3e3|e4f6 a4a5 f7e7||
raxxb 2|rnb1kbnr/1p1p1p1p/pqp1p1p1/7Q/5P1P/4P3/PPPPN1P1/RNB1KB1R w KQkq - 0 6|h5e5|f7f6||
6o3xy 2|r1n2br1/p3kp2/P1Q4p/6pP/3pP2n/1P1P4/2p1R3/1B3K2 w - - 0 58|e2c2|c8b6||
noung 2|rnb1kbnr/p1pp1ppp/8/1p2p1q1/3P4/2P1P3/PP2BPPP/RNBQK1NR b KQkq - 2 4|g5g2|e2f3||
k7u4v 2|rnbqkb1r/pppp3p/4pP2/8/4n3/1QP4P/PP1PP1P1/RNB1KBNR b KQkq - 0 6|d8f6|g1f3||
lnl8u 2|rnbqkb1r/1ppp1n1p/8/p4pp1/2B1pP2/2P1P1N1/PP1P2PP/RNBQKR2 w Qkq - 1 8|d1h5|d7d5||
hdiro 2|1r1qkb1r/p1pp4/Q1n1pppp/1B1n4/8/2P1PNP1/PP1P1P1P/RNB1K1R1 w Qk - 0 11|a2a4|b8b6||
2dvfy 2|q3kb1r/p3pp2/1P2bn2/1P5p/2Bp2p1/2N1PPnP/RBPQ2P1/1N2K3 b k - 0 30|e6c4|a2a7 a8b8 d2d4||
45j4s 3|3rkb2/p1nbqppr/4p3/Pp3P2/1Pp1N2n/2P4Q/3P1K1P/RNB4R b - - 0 26|g7g6|f5f6 e7d6 e4d6||
uafcd 3|5rk1/5p2/qPn1b1p1/1pPp2Q1/1P6/4P2P/1BP5/4K2R w - - 1 33|g5f6|d5d4 b2d4 c6d4||
c9yin 3|1rb1kb2/ppq2p1r/1n3B2/2ppP1Pp/5N2/3P1Q2/PP3P1P/RN2KB1R w KQ - 7 16|e1d1|c8g4 f1e2 g4f3||`,
  finales: `
6dgx9 0|7K/3p4/8/8/P7/8/8/7k b - - 0 1|d7d5|a4a5|promo|h1g2 a5a6 d5d4 a6a7 g2f2 a7a8q
go8ig 0|8/4P3/7k/8/8/K5p1/8/8 b - - 0 1|g3g2|e7e8q|crowned|
et12c 0|8/5P2/8/8/2p4K/8/3k4/8 b - - 0 1|c4c3|f7f8q|crowned|
nzzk4 0|8/8/8/5pP1/8/8/3K4/7k b - - 0 1|f5f4|g5g6|promo|h1g2 g6g7 g2f3 d2d3 f3g4 d3e4 g4g5 g7g8q
61hde 0|8/8/5P2/1K2p3/8/3k4/8/8 b - - 0 1|e5e4|f6f7|promo|d3d4 f7f8q
zcp3g 0|2K5/8/7P/8/p7/8/8/7k b - - 0 1|a4a3|h6h7|promo|h1g2 c8c7 g2f3 h7h8q
t1r5l 0|8/1k6/4P3/2K5/8/8/8/8 b - - 0 1|b7c7|c5d5|promo|c7c8 d5c6 c8d8 c6d6 d8e8 e6e7 e8f7 d6d7 f7f6 e7e8q
3ichk 0|8/6K1/8/8/3P4/8/2k5/8 b - - 0 1|c2d3|d4d5|promo|d3c4 d5d6 c4d3 g7f6 d3d4 f6f7 d4c4 d6d7 c4c3 d7d8q
yjfcl 0|8/8/5P2/1k6/8/8/8/5K2 b - - 0 1|b5c5|f6f7|promo|c5d5 f1e1 d5e4 f7f8q
ug5p2 0|8/8/7P/8/3k4/8/8/5K2 b - - 0 1|d4e5|h6h7|promo|e5d5 h7h8q
pw8n4 0|8/8/P7/8/7p/8/1k1K4/8 b - - 0 1|h4h3|a6a7|promo|b2a3 a7a8q
k4csg 1|2K5/4p3/P7/8/3k2p1/8/P7/8 b - - 0 1|g4g3|a6a7|promo|d4e3 a7a8q
ggs9x 1|7k/4P3/K7/8/8/1p3p2/4P3/8 b - - 0 1|h8g7|e7e8q|crowned|
yi28s 1|8/6P1/4p3/8/3P2p1/6Pp/3k4/5K2 b - - 0 1|h3h2|f1g2|promo|d2c3 g7g8q
x886v 1|8/1p3p2/3p4/8/4P2P/5P2/8/4k2K b - - 0 1|e1f2|h4h5|promo|f2f3 h5h6 f3e4 h6h7 f7f5 h7h8q
7cxbz 1|8/1P6/2n5/B1K5/8/2Pp4/k7/8 b - - 0 1|c6b8|c3c4|promo|a2b2 c5b5 b2c2 c4c5 c2c1 c5c6 b8c6 b5c6 d3d2 a5d2 c1d2 b7b8q
0ga0c 1|K7/6P1/8/8/2p2k2/p5P1/8/8 b - - 0 1|f4f3|g7g8q|crowned|
2j0bh 1|8/4PK2/8/1p4k1/8/6p1/8/8 b - - 0 1|g3g2|e7e8q|crowned|
0h20n 1|8/3P2p1/8/8/4p3/K7/5k2/8 b - - 0 1|e4e3|d7d8q|crowned|
4jcov 1|2K5/7B/6P1/8/1k1p4/1P6/8/6n1 b - - 0 1|d4d3|g6g7|promo|g1f3 g7g8q
wuwyv 1|8/3p3p/8/2K5/4pP2/4P3/4P3/7k b - - 0 1|h1g2|f4f5 h7h5 f5f6|promo|h5h4 f6f7 d7d6 c5d5 h4h3 f7f8q
2h27g 1|8/4k3/8/p3P1P1/8/8/3pK3/8 b - - 0 1|e7e6|g5g6 d2d1q e2d1|crowned|
39d8w 1|8/1K6/2P5/8/6p1/4k3/8/8 b - - 0 1|g4g3|c6c7 g3g2 c7c8q|crowned|
fz7ph 1|8/8/8/2P5/8/2k5/6pK/8 b - - 0 1|c3b4|c5c6 b4b5 c6c7|promo|g2g1q h2g1 b5c4 g1f2 c4d5 c7c8q
v5pit 1|8/p7/8/8/1K5P/8/7k/8 b - - 0 1|h2g3|h4h5 g3f4 h5h6|promo|f4e5 h6h7 e5e4 h7h8q
myy5c 1|3K4/8/1P6/8/5p2/1k6/8/8 b - - 0 1|f4f3|b6b7 b3c2 b7b8q|crowned|
w16up 1|8/8/3Pp3/8/4pk2/2K5/8/8 b - - 0 1|e4e3|d6d7 e3e2 c3d2|promo|e2e1r d2e1 f4e5 e1d2 e5f5 d2e3 f5f6 d7d8q
0j4dg 1|8/8/3K4/2n5/P7/4k3/8/2B5 b - - 0 1|e3d4|c1e3 d4e3 d6c5|promo|e3e4 a4a5 e4e5 a5a6 e5e4 a6a7 e4f5 a7a8q
nol5h 1|8/6p1/4P1P1/8/p7/2P4p/4k3/6K1 b - - 0 1|e2d3|e6e7 a4a3 e7e8q|crowned|
xnn5b 2|8/8/8/4P3/1pk3K1/8/2P5/8 b - - 0 1|c4c3|e5e6 c3c2 e6e7 b4b3 e7e8q|crowned|
f1lhj 2|8/8/8/2p4P/3k2Kp/8/8/8 b - - 0 1|c5c4|h5h6 c4c3 h6h7 d4d3 h7h8q|crowned|
3sg0h 2|8/2P5/8/7k/3p4/3K1p2/8/8 b - - 0 1|f3f2|d3e2 d4d3 e2f2 d3d2 f2e2|promo|h5g5 c7c8q
k6p06 2|8/3p4/3P3K/8/1P6/8/k7/8 b - - 0 1|a2b3|b4b5 b3c4 b5b6 c4d5 b6b7|promo|d5d6 b7b8q
01u9z 2|8/6k1/8/8/P3p2K/P7/8/8 b - - 0 1|e4e3|h4g3 e3e2 g3f2 e2e1n f2e1|crowned|
mue8k 2|8/5P2/5P2/7p/8/2p1K3/8/5k2 b - - 0 1|c3c2|e3d2 h5h4 f7f8q c2c1r d2c1|crowned|
elhrd 2|8/5Kp1/8/P3p3/8/8/8/4k3 b - - 0 1|e5e4|a5a6 e1f2 a6a7 e4e3 a7a8q|crowned|
1xkl3 2|8/2p5/8/8/1k3P2/5K2/8/8 b - - 0 1|c7c5|f4f5 c5c4 f5f6 c4c3 f6f7 b4b3 f7f8q|crowned|`
};
