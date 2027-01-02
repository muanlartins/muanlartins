// A sample game for ?demo: Morphy's at the Paris Opera, 1858. ?lance= stops after that many moves.
const LANCES = [
  ["e4","e2","e4","w","p",null,null,"rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1",0],
  ["e5","e7","e5","b","p",null,null,"rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2",0],
  ["Nf3","g1","f3","w","n",null,null,"rnbqkbnr/pppp1ppp/8/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R b KQkq - 1 2",0],
  ["d6","d7","d6","b","p",null,null,"rnbqkbnr/ppp2ppp/3p4/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 0 3",0],
  ["d4","d2","d4","w","p",null,null,"rnbqkbnr/ppp2ppp/3p4/4p3/3PP3/5N2/PPP2PPP/RNBQKB1R b KQkq - 0 3",0],
  ["Bg4","c8","g4","b","b",null,null,"rn1qkbnr/ppp2ppp/3p4/4p3/3PP1b1/5N2/PPP2PPP/RNBQKB1R w KQkq - 1 4",0],
  ["dxe5","d4","e5","w","p","p",null,"rn1qkbnr/ppp2ppp/3p4/4P3/4P1b1/5N2/PPP2PPP/RNBQKB1R b KQkq - 0 4",0],
  ["Bxf3","g4","f3","b","b","n",null,"rn1qkbnr/ppp2ppp/3p4/4P3/4P3/5b2/PPP2PPP/RNBQKB1R w KQkq - 0 5",0],
  ["Qxf3","d1","f3","w","q","b",null,"rn1qkbnr/ppp2ppp/3p4/4P3/4P3/5Q2/PPP2PPP/RNB1KB1R b KQkq - 0 5",0],
  ["dxe5","d6","e5","b","p","p",null,"rn1qkbnr/ppp2ppp/8/4p3/4P3/5Q2/PPP2PPP/RNB1KB1R w KQkq - 0 6",0],
  ["Bc4","f1","c4","w","b",null,null,"rn1qkbnr/ppp2ppp/8/4p3/2B1P3/5Q2/PPP2PPP/RNB1K2R b KQkq - 1 6",0],
  ["Nf6","g8","f6","b","n",null,null,"rn1qkb1r/ppp2ppp/5n2/4p3/2B1P3/5Q2/PPP2PPP/RNB1K2R w KQkq - 2 7",0],
  ["Qb3","f3","b3","w","q",null,null,"rn1qkb1r/ppp2ppp/5n2/4p3/2B1P3/1Q6/PPP2PPP/RNB1K2R b KQkq - 3 7",0],
  ["Qe7","d8","e7","b","q",null,null,"rn2kb1r/ppp1qppp/5n2/4p3/2B1P3/1Q6/PPP2PPP/RNB1K2R w KQkq - 4 8",0],
  ["Nc3","b1","c3","w","n",null,null,"rn2kb1r/ppp1qppp/5n2/4p3/2B1P3/1QN5/PPP2PPP/R1B1K2R b KQkq - 5 8",0],
  ["c6","c7","c6","b","p",null,null,"rn2kb1r/pp2qppp/2p2n2/4p3/2B1P3/1QN5/PPP2PPP/R1B1K2R w KQkq - 0 9",0],
  ["Bg5","c1","g5","w","b",null,null,"rn2kb1r/pp2qppp/2p2n2/4p1B1/2B1P3/1QN5/PPP2PPP/R3K2R b KQkq - 1 9",0],
  ["b5","b7","b5","b","p",null,null,"rn2kb1r/p3qppp/2p2n2/1p2p1B1/2B1P3/1QN5/PPP2PPP/R3K2R w KQkq - 0 10",0],
  ["Nxb5","c3","b5","w","n","p",null,"rn2kb1r/p3qppp/2p2n2/1N2p1B1/2B1P3/1Q6/PPP2PPP/R3K2R b KQkq - 0 10",0],
  ["cxb5","c6","b5","b","p","n",null,"rn2kb1r/p3qppp/5n2/1p2p1B1/2B1P3/1Q6/PPP2PPP/R3K2R w KQkq - 0 11",0],
  ["Bxb5+","c4","b5","w","b","p",null,"rn2kb1r/p3qppp/5n2/1B2p1B1/4P3/1Q6/PPP2PPP/R3K2R b KQkq - 0 11",1],
  ["Nbd7","b8","d7","b","n",null,null,"r3kb1r/p2nqppp/5n2/1B2p1B1/4P3/1Q6/PPP2PPP/R3K2R w KQkq - 1 12",0],
  ["O-O-O","e1","c1","w","k",null,null,"r3kb1r/p2nqppp/5n2/1B2p1B1/4P3/1Q6/PPP2PPP/2KR3R b kq - 2 12",0],
  ["Rd8","a8","d8","b","r",null,null,"3rkb1r/p2nqppp/5n2/1B2p1B1/4P3/1Q6/PPP2PPP/2KR3R w k - 3 13",0],
  ["Rxd7","d1","d7","w","r","n",null,"3rkb1r/p2Rqppp/5n2/1B2p1B1/4P3/1Q6/PPP2PPP/2K4R b k - 0 13",0],
  ["Rxd7","d8","d7","b","r","r",null,"4kb1r/p2rqppp/5n2/1B2p1B1/4P3/1Q6/PPP2PPP/2K4R w k - 0 14",0],
  ["Rd1","h1","d1","w","r",null,null,"4kb1r/p2rqppp/5n2/1B2p1B1/4P3/1Q6/PPP2PPP/2KR4 b k - 1 14",0],
  ["Qe6","e7","e6","b","q",null,null,"4kb1r/p2r1ppp/4qn2/1B2p1B1/4P3/1Q6/PPP2PPP/2KR4 w k - 2 15",0],
  ["Bxd7+","b5","d7","w","b","r",null,"4kb1r/p2B1ppp/4qn2/4p1B1/4P3/1Q6/PPP2PPP/2KR4 b k - 0 15",1],
  ["Nxd7","f6","d7","b","n","b",null,"4kb1r/p2n1ppp/4q3/4p1B1/4P3/1Q6/PPP2PPP/2KR4 w k - 0 16",0],
  ["Qb8+","b3","b8","w","q",null,null,"1Q2kb1r/p2n1ppp/4q3/4p1B1/4P3/8/PPP2PPP/2KR4 b k - 1 16",1],
  ["Nxb8","d7","b8","b","n","q",null,"1n2kb1r/p4ppp/4q3/4p1B1/4P3/8/PPP2PPP/2KR4 w k - 0 17",0],
  ["Rd8#","d1","d8","w","r",null,null,"1n1Rkb1r/p4ppp/4q3/4p1B1/4P3/8/PPP2PPP/2K5 b k - 1 17",1],
]
const INICIO = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1"

export function tocar(mostrar, params) {
  const ate = params.has("lance") ? +params.get("lance") : LANCES.length
  const relogio = { w: { ms: 300000, em: Date.now() }, b: { ms: 300000, em: Date.now() } }
  const partida = Date.now()
  let n = params.has("lance") ? ate : 0
  const passo = () => {
    const feitos = LANCES.slice(0, n).map(([san, de, para, cor, peca, captura, promocao]) => ({ san, de, para, cor, peca, captura, promocao }))
    const vez = n % 2 ? "b" : "w"
    const acabou = n === LANCES.length
    for (const c of ["w", "b"]) relogio[c] = { ms: Math.max(4000, 300000 - Math.ceil((n + (c === "w" ? 1 : 0)) / 2) * (c === "w" ? 9300 : 17900)), em: Date.now() }
    mostrar({
      partida, fase: acabou ? "fim" : "jogando", minhaCor: params.get("cor") ?? "w", fen: n ? LANCES[n - 1][7] : INICIO, inicioFen: INICIO, vez,
      xeque: !!(n && LANCES[n - 1][8]), lances: feitos, relogio: { ...relogio }, resultado: acabou ? { vencedor: "w", motivo: "mate" } : null, leitura: "lendo",
      jogadores: { w: { nome: "muanlartins", rating: 1510 }, b: { nome: "duque_da_praca", rating: 1534 } },
    })
    if (n < ate) { n++; setTimeout(passo, 1400) }
  }
  passo()
}
