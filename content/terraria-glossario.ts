/**
 * The guide's own words on a name, where the game has none for it (a place, a block of the world, an idea, a boss's
 * attack): the glossary's cards (lib/terraria-glossario.ts) show them under the game's text, or in its place. Short
 * on purpose: what it is and where it's met, the rest is in the guide's page and in the wiki (Luan, 2026-12-07: "não é
 * recriar a wiki"). Drafts for Luan to rewrite. `pt` names a term the game doesn't name (or names otherwise).
 */
export const NOTAS: Record<string, { pt?: string; nota: string }> = {
  // Places and blocks of the world.
  "Demon Altar": {
    nota: "O altar que o mundo gera nas cavernas: Altar Demoníaco num mundo de Corrupção, Altar de Carmim num de Carmim (é o “altar do mal do mundo”). Serve de estação pras invocações, como a Coroa de Geleia. Só quebra com o Pwnhammer, no hardmode, e cada um quebrado espalha minério novo.",
  },
  "Crimson Altar": { nota: "O altar de um mundo de Carmim: faz o mesmo que o Altar Demoníaco da Corrupção." },
  "Shadow Orb": {
    nota: "A esfera roxa no fundo dos abismos da Corrupção. Com martelo ou bomba ela quebra e solta um item bom; a terceira quebrada chama o Devorador de Mundos.",
  },
  "Crimson Heart": {
    nota: "O coração que pulsa no fundo dos abismos do Carmim. Como a Esfera das Sombras: com martelo ou bomba, solta um item bom, e o terceiro quebrado chama o Cérebro de Cthulhu.",
  },
  Chasm: {
    pt: "Abismo",
    nota: "Os poços que descem da superfície do mal do mundo: retos na Corrupção, em forma de dedos no Carmim. No fundo ficam as Esferas das Sombras ou os Corações de Carmim.",
  },
  Larva: { nota: "A larva dentro das colmeias da Selva Subterrânea. Quebrar uma chama a Abelha Rainha." },
  "Plantera's Bulb": { nota: "O bulbo rosa que brota na Selva Subterrânea depois dos três chefes mecânicos. Quebrar chama a Plantera." },
  "Lihzahrd Altar": { pt: "Altar Lagharto", nota: "O altar na última sala do Templo. Com a Bateria Lagharto no inventário, é só interagir com ele que o Golem aparece." },
  "Jungle Temple": {
    pt: "Templo da Selva",
    nota: "O templo de tijolos lagharto no fundo da Selva Subterrânea. A porta só abre com a Chave do Templo, depois da Plantera, e o Golem espera na última sala.",
  },
  House: {
    pt: "Moradia",
    nota: "Uma casa que um morador aceita: fechada por blocos, com parede de fundo posta por você (terra não vale), uma fonte de luz, uma mesa, uma cadeira e uma porta ou plataforma de entrada. A mais barata está em Os primeiros dias.",
  },
  "Gold Chest": { nota: "O baú dourado das cavernas: dentro vem um dos achados das cavernas, como as Botas de Hermes ou o Espelho Mágico." },
  "Locked Gold Chest": { pt: "Baú de Ouro trancado", nota: "O baú dourado trancado do Calabouço. Abre com a Chave Dourada, que cai dos inimigos de lá." },
  "Shadow Chest": { nota: "O baú trancado das casas em ruínas do Submundo. Abre com a Chave das Sombras, que vem num Baú de Ouro trancado do Calabouço." },
  "Heart Statue": { nota: "Estátua das cavernas que, ligada a um fio e a um temporizador, solta corações: perto da arena, cura no meio da luta." },
  "Star Statue": { nota: "Como a Estátua de Coração, mas solta estrelas, que devolvem mana." },
  "Living Fire Block": { nota: "Um bloco de fogo que não queima: ilumina a arena sem tocha e não atrapalha a passagem." },
  "Mysterious Tablet": { nota: "A tábua que os cultistas adoram na porta do Calabouço, depois do Golem. Atacando os cultistas, aparece o Cultista Lunático." },
  "Bound Goblin": { nota: "O Inventor Goblin amarrado nas cavernas, depois da Invasão dos Goblins. Falando com ele, vira morador." },
  "Bound Mechanic": { nota: "A Mecânica amarrada dentro do Calabouço, depois do Esqueletron. Falando com ela, vira moradora." },
  "Unconscious Man": { nota: "O Taberneiro desmaiado na superfície. Acordado, vira morador e vende o que abre o Exército do Ancião." },
  "Truffle Worm": { nota: "Um verme raro dos cogumelos subterrâneos no hardmode, que foge de quem chega perto. Como isca no Oceano, chama o Duque Peixe-dragão." },
  "Celestial Pillars": {
    pt: "Colunas Celestiais",
    nota: "As quatro colunas que aparecem quando o Cultista Lunático morre: Sol, Vórtice, Nébula e Pó das Estrelas. Cada uma tem um escudo que cai depois de matar os inimigos em volta; com as quatro destruídas, vem o Senhor da Lua.",
  },
  Shimmer: { nota: "O lago de líquido brilhante nas cavernas, perto de uma das pontas do mundo. Um item jogado nele vira outro." },

  // The game's ideas.
  Hardmode: {
    nota: "A segunda metade do jogo: começa quando a Parede de Carne morre. O mundo ganha o Sagrado e um mal novo, minérios novos (quebrando altares), inimigos mais fortes e chefes novos.",
  },
  Expert: { pt: "Perito", nota: "A dificuldade acima do Clássico: inimigos com mais vida e dano, chefes com ataques novos e as bolsas de tesouro." },
  Melee: { pt: "Guerreiro", nota: "A classe do corpo a corpo: espadas, lanças, ioiôs, mangual. A mais resistente." },
  Ranged: { pt: "Atirador", nota: "A classe de longe: arcos, armas de fogo, lançadores. Gasta munição." },
  Magic: { pt: "Mago", nota: "A classe da mana: cajados, livros e varinhas. Bate forte, mas é frágil." },
  Summoner: { pt: "Invocador", nota: "A classe dos lacaios e chicotes: os lacaios lutam sozinhos e o chicote marca o alvo." },

  // Bosses' attacks the guide names (each explained in its page).
  "Ice Spike": { nota: "Ataque do Cervoclope: ele bate no chão e solta uma onda de espetos de gelo." },
  "Shadow Hand": { nota: "Ataque do Cervoclope contra quem fica muito tempo acima dele: mãos das sombras em volta." },
  "Regal Gel": { nota: "As gotas que a Geleia Rainha solta ao cair de cima." },
  "Thorn Ball": { nota: "A bola de espinhos da Plantera, que quica nas paredes." },
  "Poison Seed": { nota: "A semente venenosa que a Plantera atira." },
  Spore: { nota: "Os esporos rosa que a Plantera solta, que atravessam bloco." },
  "Eye Beam": { nota: "O raio dos olhos da cabeça do Golem." },
  Fireball: { nota: "As bolas de fogo da cabeça do Golem." },
  "Ancient Light": { nota: "Ataque do Cultista Lunático: luzes que atravessam bloco e explodem." },
  "Phantasmal Bolt": { nota: "Os tiros rápidos dos olhos das mãos do Senhor da Lua." },
  "Phantasmal Eye": { nota: "Os olhos que o Senhor da Lua solta e que vêm atrás de você." },
  "Phantasmal Sphere": { nota: "As esferas grandes que as mãos do Senhor da Lua juntam e atiram." },
  "Phantasmal Deathray": { nota: "O raio do Senhor da Lua: o mais forte dos ataques dele." },
  "Moon Leech": { nota: "A língua do Senhor da Lua: puxa você pra boca dele e tira vida." },
  "True Eye of Cthulhu": { nota: "O olho que sobra quando um olho do Senhor da Lua morre: continua atirando, flutuando em volta." },
}
