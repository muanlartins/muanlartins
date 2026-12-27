import type { Guide } from "@/components/site/terraria/guia/guide"
import { Boss, Callout, Classes, Clip, Facts, Name, Quote, Steps, Termo, Text, type Source } from "@/components/site/terraria/guia/parts"

/**
 * The trail's fifth stage (content/terraria.ts, "parede-de-carne"): hellstone and the molten gear, the hellevator and
 * the bridge in the Underworld, the Guide Voodoo Doll and the Wall of Flesh, up to the moment the world turns to
 * hardmode (the next page, hardmode.tsx, takes it from there). Researched 2026-12-06 on terraria.wiki.gg (its pages
 * document 1.4.5; the patch notes up to 1.4.6.2 were checked); the Portuguese names are the game's own, checked
 * against its pt-BR text from PC 1.4.6.2 (Module:GameText/db-pt.json). Classic numbers only. "Hellevator" and
 * "hellbridge" have no name in the game; the page explains them in words.
 */

const WIKI = "https://terraria.wiki.gg/wiki/"
const wiki = (page: string, label = page.replace(/_/g, " ")): Source => ({ label: `Terraria Wiki: ${label}`, href: WIKI + page })

const S = {
  wof: wiki("Wall_of_Flesh"),
  wofGuide: wiki("Guide:Wall_of_Flesh_strategies"),
  doll: wiki("Guide_Voodoo_Doll"),
  voodooDemon: wiki("Voodoo_Demon"),
  guide: wiki("Guide"),
  underworld: wiki("The_Underworld"),
  tips: wiki("Guide:Practical_tips", "Guide:Practical tips (Hellbridge e Hellevator)"),
  hellstone: wiki("Hellstone"),
  bar: wiki("Hellstone_Bar"),
  hellforge: wiki("Hellforge"),
  obsidian: wiki("Obsidian"),
  obsidianSkin: wiki("Obsidian_Skin_Potion"),
  molten: wiki("Molten_armor"),
  moltenPick: wiki("Molten_Pickaxe"),
  moltenFury: wiki("Molten_Fury"),
  phoenix: wiki("Phoenix_Blaster"),
  imp: wiki("Imp_Staff"),
  volcano: wiki("Volcano"),
  nightsEdge: wiki("Night's_Edge"),
  shadowKey: wiki("Shadow_Key"),
  shadowChest: wiki("Shadow_Chest"),
  sunfury: wiki("Sunfury"),
  darkLance: wiki("Dark_Lance"),
  flamelash: wiki("Flamelash"),
  flowerOfFire: wiki("Flower_of_Fire"),
  hellwing: wiki("Hellwing_Bow"),
  demonScythe: wiki("Demon_Scythe"),
  aqua: wiki("Aqua_Scepter"),
  spinal: wiki("Spinal_Tap"),
  starcrash: wiki("Starcrash"),
  mushroom: wiki("Mushroom_Staff"),
  classes: wiki("Guide:Class_setups"),
  pwnhammer: wiki("Pwnhammer"),
  hardmode: wiki("Hardmode"),
  hardmodeGuide: wiki("Guide:Getting_started_with_Hardmode"),
  multiplayer: wiki("Multiplayer"),
  patch: wiki("1.4.5"),
  patch146: wiki("1.4.6"),
  names: { label: "Texto do jogo em português (Module:GameText/db-pt.json)", href: `${WIKI}Module:GameText/db-pt.json` },
} satisfies Record<string, Source>

export function paredeDeCarne(): Guide {
  return {
    lede: "Lá no fundo do mundo tem pedra infernal, baú das sombras e um boneco do Guia. Jogado na lava, ele chama a Parede de Carne, e ganhar dela vira o mundo do avesso.",
    meta: [
      { label: "Passo", value: "Parede de Carne" },
      { label: "Lugar", value: "Submundo" },
      { label: "Dificuldade", value: "Clássico" },
    ],
    summary: [
      {
        title: "Descer",
        items: [
          { en: "Obsidian Skull", label: "Caveira de Obsidiana", note: "tira a queimadura do bloco" },
          { en: "Obsidian Skin Potion", label: "Poção de Pele Obsidiana", note: "imune à lava por 6 minutos" },
          { en: "Rope", label: "Um poço reto até lá", note: "com corda pra não morrer na queda" },
          { en: "Featherfall Potion", label: "Poção das Penas", note: "também segura a queda" },
        ],
      },
      {
        title: "Equipar",
        items: [
          { en: "Nightmare Pickaxe", label: "Picareta de Pesadelos", note: "ou da Morte, pra Pedra Infernal" },
          { en: "Hellstone", label: "Pedra Infernal", note: "minera de cima ou do lado" },
          { en: "Hellforge", label: "Forja do Inferno", note: "nas casas em ruínas do meio" },
          { en: "Molten Helmet", label: "Armadura derretida", note: "45 barras, 25 de defesa" },
          { en: "Molten Pickaxe", label: "Picareta Derretida", note: "20 barras, antes da Parede" },
          { en: "Shadow Key", label: "Chave das Sombras", note: "abre os baús das sombras" },
        ],
      },
      {
        title: "Ponte",
        items: [
          { en: "Ash Block", label: "Ponte de Bloco de Cinzas", note: "uns 1.000 blocos, tapa o olho de baixo" },
          { en: "Hermes Boots", label: "Botas de Hermes", note: "o mínimo pra correr dela" },
          { en: "Heartreach Potion", label: "Poção Agarra-corações", note: "a poção mais importante" },
          { en: "Heart Statue", label: "Estátuas de Coração", note: "com fio, ao longo da ponte" },
          { en: "Bed", label: "Cama", note: "perto da ponte" },
        ],
      },
      {
        title: "Invocar",
        items: [
          { en: "Voodoo Demon", label: "Demônio Vodu", note: "mata em cima da ponte" },
          { en: "Guide Voodoo Doll", label: "Boneco de Vodu Guia", note: "um só, na lava" },
          { en: "Guide", label: "O Guia vivo", note: "só renasce de dia" },
          { en: "Life Crystal", label: "400 de vida", note: "praticamente obrigatório" },
        ],
      },
      {
        title: "Lutar",
        items: [
          { en: "Horrified", label: "Aterrorizado", note: "ninguém sai do Submundo" },
          { en: "The Hungry", label: "Os Famintos primeiro", note: "soltam corações" },
          { en: "Wall of Flesh", label: "Mira nos olhos", note: "defesa zero" },
          { en: "Pwnhammer", label: "Pwnhammer", note: "sempre cai: quebra os altares" },
        ],
      },
    ],
    sections: [
      {
        id: "o-que-fazer",
        title: "O que fazer",
        description: "O Submundo é a última camada do mapa. Tudo desta etapa acontece lá.",
        body: (
          <div className="space-y-8">
            <Steps
              items={[
                {
                  title: "Proteção pro chão quente",
                  children: (
                    <>
                      <p>
                        A <Name en="Hellstone">Pedra Infernal</Name> queima quem pisa ou encosta nela. Resolve com a <Name en="Obsidian Skull">Caveira de Obsidiana</Name> (20 de <Name en="Obsidian">Obsidiana</Name>, na <Name en="Furnace">Fornalha</Name>), que tira a queimadura do bloco, ou com a <Name en="Obsidian Skin Potion">Poção de Pele Obsidiana</Name>: imunidade à lava por 6 minutos, bom pra mergulhar atrás da pedra que fica embaixo dos lagos.
                      </p>
                      <p>
                        A poção sai de <Name en="Bottled Water">Água Engarrafada</Name>, <Name en="Fireblossom">Florescer de Fogo</Name>, <Name en="Waterleaf">{"Folha d'água"}</Name> e Obsidiana. A obsidiana aparece onde água encontra lava.
                      </p>
                    </>
                  ),
                },
                {
                  title: "Um poço até lá embaixo",
                  children: (
                    <>
                      <p>
                        O <Termo en="The Underworld">Submundo</Termo> começa a uns 1.500 blocos de profundidade num mundo grande, 1.000 num médio e 650 num pequeno. Vale cavar um poço reto da superfície até ele, que o pessoal chama de hellevator. Ele serve de caminho rápido agora e, no hardmode, de vitrine pros minérios novos.
                      </p>
                      <p>
                        Longe da Selva: lá embaixo dela pode ter o templo, que não quebra tão cedo. Explosivo e <Name en="Mining Potion">Poção de Mineração</Name> aceleram muito. Com 3 blocos de largura, o poço ainda segura o avanço do mal e do Sagrado mais tarde.
                      </p>
                      <p>
                        Pra não morrer na queda: uma poça de água logo acima do Submundo (lá dentro ela evapora), uma linha de <Name en="Rope">Corda</Name>, a <Name en="Lucky Horseshoe">Ferradura da Sorte</Name>, a <Name en="Featherfall Potion">Poção das Penas</Name>, um gancho ou a Nuvem na Garrafa na hora certa. A <Name en="Ram Rune">Runa do Carneiro</Name> do <Termo en="The Dungeon">Calabouço</Termo> também anula a queda.
                      </p>
                    </>
                  ),
                },
                {
                  title: "A picareta certa",
                  children: (
                    <p>
                      Pedra Infernal só sai com a <Name en="Nightmare Pickaxe">Picareta de Pesadelos</Name>, a <Name en="Deathbringer Pickaxe">Picareta da Morte</Name> ou melhor. Explosivo não quebra antes do hardmode. Cada bloco minerado solta meio bloco de lava, então minera de cima ou do lado. A <Name en="Spelunker Potion">Poção do Espeleólogo</Name> não mostra a Pedra Infernal. A Poção do Instinto-perigo mostra.
                    </p>
                  ),
                },
                {
                  title: "A Forja do Inferno",
                  children: (
                    <>
                      <p>
                        A barra (3 de Pedra Infernal e 1 de Obsidiana) só sai na <Name en="Hellforge">Forja do Inferno</Name>, que não dá pra fabricar. Ela fica nas casas em ruínas do meio do Submundo, e sai com a mesma picareta. Se o mundo não tinha nenhuma, o Esqueletron já soltou uma.
                      </p>
                      <p>O Guia avisa: “É hora de aprimorar a velha Fornalha. Procure uma Forja do Inferno no Submundo, é o único jeito de criar barras de Pedra Infernal.”</p>
                    </>
                  ),
                },
                {
                  title: "O equipamento de fogo",
                  children: (
                    <>
                      <p>
                        A armadura derretida (<Name en="Molten Helmet">Elmo Derretido</Name>, <Name en="Molten Breastplate">Peitoral Derretido</Name> e <Name en="Molten Greaves">Grevas Derretidas</Name>) custa 45 barras: 135 de Pedra Infernal e 45 de Obsidiana. Dá 25 de defesa, 17% de dano corpo a corpo e imunidade a fogo e a bloco quente. É do guerreiro, mas a defesa serve pra qualquer um.
                      </p>
                      <p>
                        A <Name en="Molten Pickaxe">Picareta Derretida</Name> (20 barras) é a única de antes do hardmode que minera cobalto e paládio. Faz antes de enfrentar a Parede. Pras classes: o <Name en="Volcano">Vulcão</Name>, a <Name en="Phoenix Blaster">Pistola da Fênix</Name> (a Pistola do Calabouço com 10 barras), a <Name en="Molten Fury">Fúria Derretida</Name> e o <Name en="Imp Staff">Cajado do Demônio</Name>.
                      </p>
                    </>
                  ),
                },
                {
                  title: "Os baús das sombras",
                  children: (
                    <p>
                      Nas casas em ruínas tem <Name en="Shadow Chest">Baús das Sombras</Name>. A <Name en="Shadow Key">Chave das Sombras</Name> do Calabouço abre todos e não gasta. Cada um traz uma de cinco armas: <Name en="Sunfury">Fúria do Sol</Name>, <Name en="Flower of Fire">Flor de Fogo</Name>, <Name en="Flamelash">Chicote Flamejante</Name>, <Name en="Dark Lance">Lança das Trevas</Name> ou <Name en="Hellwing Bow">Arco de Asas do Inferno</Name>. Às vezes vem também o <Name en="Treasure Magnet">Ímã de Tesouros</Name>, e em metade dos baús, <Name en="Hellfire Arrow">Flechas do Inferno</Name>.
                    </p>
                  ),
                },
                {
                  title: "A ponte",
                  children: (
                    <>
                      <p>
                        A arena da Parede é uma ponte comprida no Submundo, de uns 1.000 blocos ou mais, com espaço livre acima. As casas em ruínas ficam no terço do meio, então as duas pontas do Submundo são mais limpas pra construir.
                      </p>
                      <p>
                        Com bloco, a ponte tapa o olho de baixo e corta pela metade os lasers. <Name en="Ash Block">Bloco de Cinzas</Name> tem de sobra lá. Bloco de pedra vira chão de Sagrado ou do mal mais tarde, bom pra farmar almas. A ponte também segura os bonecos de vodu antes de caírem na lava.
                      </p>
                    </>
                  ),
                },
                {
                  title: "O boneco do Guia",
                  children: (
                    <>
                      <p>
                        O <Name en="Voodoo Demon">Demônio Vodu</Name> é um <Name en="Demon">Demônio</Name> com um bonequinho pendurado na garra, e sai em cerca de 1 em 70. Ele sempre solta o <Name en="Guide Voodoo Doll">Boneco de Vodu Guia</Name>.
                      </p>
                      <p>
                        Cuidado: se ele morre em cima da lava e o boneco cai nela, a Parede aparece na hora, sem ninguém pronto. Mata Demônio Vodu em cima da ponte. Quem pega o boneco guarda até o servidor estar pronto.
                      </p>
                    </>
                  ),
                },
                {
                  title: "Antes de chamar",
                  children: (
                    <p>
                      400 de vida é praticamente obrigatório, segundo a wiki, porque o hardmode começa no instante em que ela morre. O Guia tem que estar vivo, e ele só renasce de dia. Lê a seção “O que muda depois” antes da luta: tem coisa pra fazer antes, e o mundo não volta atrás.
                    </p>
                  ),
                },
              ]}
            />
            <Callout title="Mudou na 1.4.5">
              A Forja do Inferno e a Pedra Infernal passaram a sair nos caixotes de pesca do Submundo (<Name en="Obsidian Crate">Caixote de Obsidiana</Name>). A armadura derretida ganhou imunidade aos blocos que queimam. O <Name en="Aqua Scepter">{"Cetro d'água"}</Name> agora quica na lava e, depois de quicar, atravessa inimigos sem limite, ótimo contra a Parede. A 1.4.6, de novembro de 2026, trouxe o crossplay e não mudou nada da luta.
            </Callout>
          </div>
        ),
      },
      {
        id: "equipamento",
        title: "Equipamento por classe",
        description: "O melhor de antes do hardmode. Contra a Parede, a wiki põe o atirador na frente, depois invocador, mago e guerreiro.",
        body: (
          <Classes
            id="parede-de-carne"
            sets={{
              guerreiro: {
                armor: <p>A derretida: 25 de defesa e 17% de dano corpo a corpo.</p>,
                weapons: (
                  <>
                    <p>
                      A <Name en="Night's Edge">Lâmina da Noite</Name> é a melhor: bate em arco, acerta a Parede e afasta os Famintos de uma vez. Sai num altar do mal com quatro espadas: o <Name en="Light's Bane">Destruidor da Luz</Name> (ou o <Name en="Blood Butcherer">Açougueiro Sangrento</Name>), a Muramasa, a <Name en="Blade of Grass">Lâmina de Grama</Name> e o Vulcão.
                    </p>
                    <p>
                      A Fúria do Sol atravessa inimigo e vai bem com a <Name en="Blue Moon">Lua Azul</Name> do Calabouço. A Lança das Trevas tem dano alto, mas acerta uma parte da Parede de cada vez. Ioiô a wiki não recomenda aqui.
                    </p>
                  </>
                ),
                accessories: (
                  <p>
                    O <Name en="Obsidian Shield">Escudo de Obsidiana</Name> (Escudo de Cobalto e Caveira de Obsidiana, na <Name en="Tinkerer's Workshop">Oficina do Inventor</Name>) é obrigatório pra quem luta colado: tira o empurrão. A <Name en="Pyroclastic Stone">Pedra Piroclástica</Name> e as Garras Ferozes.
                  </p>
                ),
                extra: (
                  <p>
                    Cerveja ou Saquê, <Name en="Flask of Poison">Frasco de Veneno</Name> e Estação de Afiar.
                  </p>
                ),
              },
              atirador: {
                armor: <p>A necrosada, do Calabouço: a melhor do atirador agora.</p>,
                weapons: (
                  <>
                    <p>
                      A Pistola da Fênix com <Name en="Meteor Shot">Tiro de Meteoros</Name> é a arma mais certeira. O Arco de Asas do Inferno, dos baús das sombras, transforma Flecha de Madeira em morcegos que atravessam, e com o tamanho da Parede a pontaria ruim nem importa.
                    </p>
                    <p>
                      As Granadas de Abelhas da Abelha Rainha são o jeito mais seguro, mas pedem várias lutas com ela. O <Name en="Star Cannon">Canhão de Estrelas</Name> derruba a Parede rapidinho, se tiver Estrela Caída pra gastar (a <Name en="Ammo Reservation Potion">Poção de Reserva de Munição</Name> ajuda). A <Name en="Quad-Barrel Shotgun">Espingarda de Quatro Canos</Name> é forte, mas de perto.
                    </p>
                  </>
                ),
                accessories: (
                  <p>
                    Farpa Doce com arco, Amuleto da Harpia, Pedra Piroclástica. Desde a 1.4.6 a pedra também cresce com o dano à distância nos golpes de lado (antes só com o corpo a corpo).
                  </p>
                ),
                extra: <p>Poção do Arqueiro com arco.</p>,
              },
              mago: {
                armor: <p>Chapéu de Mago, Roupão Místico e as <Name en="Meteor Leggings">Calças de Meteoro</Name>: o máximo de bônus mágico.</p>,
                weapons: (
                  <>
                    <p>
                      A <Name en="Demon Scythe">Foice Demoníaca</Name> tem o maior dano: cada foice acerta várias vezes, mais ainda mirando na vertical. O Cetro d&apos;água é um pouco mais fraco e mais fácil. O <Name en="Water Bolt">{"Raio d'água"}</Name> acerta as três partes quicando no teto.
                    </p>
                    <p>
                      O Chicote Flamejante e a Flor de Fogo dos baús das sombras e o <Name en="Gray Zapinator">Zapinador Cinza</Name>, que atravessa muito, também servem.
                    </p>
                  </>
                ),
                accessories: (
                  <p>
                    A <Name en="Magnet Flower">Flor Imã</Name> puxa as estrelas que caem dos Famintos. As <Name en="Celestial Cuffs">Algemas Celestiais</Name> ou o <Name en="Restoration Shield">Escudo da Restauração</Name>.
                  </p>
                ),
                extra: (
                  <p>
                    <Name en="Magic Power Potion">Poção do Poder Mágico</Name> e <Name en="Mana Regeneration Potion">Poção de Regeneração de Mana</Name>, sempre.
                  </p>
                ),
              },
              invocador: {
                armor: <p>A de abelha, pelo lacaio a mais, ou a de obsidiana, pelo chicote.</p>,
                weapons: (
                  <>
                    <p>
                      A melhor mistura de lacaios, segundo a wiki: dois Sapos Vampiros, dois Flinx e um demônio do <Name en="Imp Staff">Cajado do Demônio</Name>. O <Name en="Mushroom Staff">Cajado de Cogumelo</Name> (crossover com o Dead Cells, novo na 1.4.5) entra na mistura também.
                    </p>
                    <p>
                      Chicotes: o <Name en="Spinal Tap">Punção Lombar</Name> dá mais dano marcado, o Starcrash solta meteoros que acertam vários Famintos de uma vez. Bater nos Famintos muda o alvo dos lacaios: volta a marcar o olho ou a boca.
                    </p>
                  </>
                ),
                accessories: (
                  <p>
                    O <Name en="Pygmy Necklace">Colar Pigmeu</Name>, se a Abelha Rainha já caiu. O <Name en="Silver Shield">Escudo de Prata</Name> ou a Pulseira de Prata.
                  </p>
                ),
                extra: (
                  <p>
                    <Name en="Summoning Potion">Poção de Invocação</Name>, Mesa de Feitiçaria e <Name en="War Table">Mesa de Guerra</Name>.
                  </p>
                ),
              },
            }}
          />
        ),
      },
      {
        id: "preparacao",
        title: "A arena e as poções",
        body: (
          <div className="space-y-8">
            <Steps
              items={[
                {
                  title: "Correr mais que ela",
                  children: (
                    <p>
                      A Parede acelera quando perde vida: começa a 8 mph e chega a 17 mph abaixo de 10%. <Name en="Hermes Boots">Botas de Hermes</Name> ou melhores são o mínimo. <Name en="Lightning Boots">Botas Relâmpago</Name> com a <Name en="Magiluminescence">Magiluminescência</Name> chegam a 39 mph. A Nuvem na Garrafa ajuda a pular os lasers.
                    </p>
                  ),
                },
                {
                  title: "Sem ponte, sobre a lava",
                  children: (
                    <p>
                      Dá pra pular a construção com a <Name en="Water Walking Potion">Poção para Andar Sobre a Água</Name> ou as <Name en="Terraspark Boots">Botas Terraísca</Name>, que andam em cima da lava. As <Name en="Lava Waders">Botas de Lava</Name> também. Só limpa antes os montes de cinza e as casas no caminho, que prendem.
                    </p>
                  ),
                },
                {
                  title: "As poções",
                  children: (
                    <p>
                      A <Name en="Heartreach Potion">Poção Agarra-corações</Name> é a mais importante: os Famintos e as Sanguessugas soltam corações, e ela puxa de longe. A <Name en="Inferno Potion">Poção Infernal</Name> queima os dois. <Name en="Wrath Potion">Poção da Ira</Name> ou <Name en="Rage Potion">Poção da Raiva</Name> pra todo mundo, mais a de Pele de Ferro, a de Regeneração e a de Resistência. Comida que dá <Name en="Well Fed">Bem Alimentado</Name>.
                    </p>
                  ),
                },
                {
                  title: "Coração na ponte",
                  children: (
                    <p>
                      Com a Mecânica em casa, dá pra ligar <Name en="Heart Statue">Estátuas de Coração</Name> e <Name en="Star Statue">Estátuas de Estrela</Name> a temporizadores ao longo da ponte. <Name en="Campfire">Fogueira</Name> e <Name en="Heart Lantern">Lanterna do Coração</Name> no começo, pra quem espera.
                    </p>
                  ),
                },
                {
                  title: "Onde nascer de novo",
                  children: (
                    <p>
                      Durante a luta, <Name en="Magic Mirror">Espelho Mágico</Name>, <Name en="Recall Potion">Poção da Lembrança</Name> e teletransportador matam você assim que chega em casa. Isso só não acontece se o ponto de nascimento estiver no Submundo e na frente da Parede. Uma <Name en="Bed">Cama</Name> perto da ponte ajuda o servidor a voltar pra luta.
                    </p>
                  ),
                },
              ]}
            />
          </div>
        ),
      },
      {
        id: "o-chefe",
        title: "O chefe",
        body: (
          <div className="space-y-8">
            <Boss
              name="Parede de Carne"
              en="Wall of Flesh"
              rows={[
                { label: "Vida", value: "8.000, divididos entre os dois olhos e a boca" },
                { label: "Defesa", value: "12 na boca, 0 nos olhos" },
                { label: "Dano", value: "50 no contato. Os lasers dos olhos, de 22 a 30, mais fortes conforme ela perde vida" },
                {
                  label: "Como invocar",
                  value: <>Jogar o Boneco de Vodu Guia na lava do Submundo com o Guia vivo. Ou o próprio Guia morrer na lava do Submundo, de qualquer jeito.</>,
                },
                { label: "Quando aparece sozinha", value: <>Só por acidente: um Demônio Vodu morto em cima da lava, com o boneco caindo nela.</> },
                {
                  label: "O que solta",
                  value: (
                    <>
                      Sempre o <Name en="Pwnhammer">Pwnhammer</Name>, uma de quatro armas (<Name en="Breaker Blade">Lâmina do Batedor</Name>, <Name en="Clockwork Assault Rifle">Fuzil de Assalto Relógio</Name>, <Name en="Laser Rifle">Fuzil de Laser</Name> ou <Name en="Firecracker">Fogo de Artifício</Name>) e um de quatro emblemas (<Name en="Warrior Emblem">Emblema do Guerreiro</Name>, <Name en="Ranger Emblem">Emblema do Vigia</Name>, <Name en="Sorcerer Emblem">Emblema do Feiticeiro</Name> ou <Name en="Summoner Emblem">Emblema do Invocador</Name>). Mais 5 a 15 Poções de Cura e 8 ouro. Tudo numa caixa de tijolo do mal, no ar.
                    </>
                  ),
                },
              ]}
            />
            <Clip scene="parede-luta">Na ponte de Bloco de Cinzas, sobre a lava: correndo à frente dela e atirando pra trás com a Pistola da Fênix.</Clip>
            <Steps
              items={[
                {
                  title: "Quem joga o boneco",
                  children: (
                    <>
                      <p>
                        Qualquer um do servidor, com todo mundo já na ponte. Joga um boneco só: se cair a pilha inteira na lava, morrem outros moradores junto com o Guia (a Parede aparece uma vez só).
                      </p>
                      <p>
                        Ela nasce fora da tela, a pelo menos 75 blocos de todos os jogadores. Na metade esquerda do mundo ela anda da esquerda pra direita, na direita ao contrário. Então a ponte começa do lado de fora, e a gente corre pro meio.
                      </p>
                    </>
                  ),
                },
                {
                  title: "Ninguém sai",
                  children: (
                    <>
                      <p>
                        Todo mundo até 50 blocos acima do Submundo e a menos de 120 blocos dela ganha o <Name en="Horrified">Aterrorizado</Name>, até a luta acabar. Aterrorizado, quem tenta sair do Submundo ou passa pra trás dela é puxado pela <Name en="The Tongue">Língua</Name> direto pra boca, atravessando bloco. Longe demais (187,5 blocos), morre na hora.
                      </p>
                      <p>Se ela chega na ponta do mundo, todo mundo aterrorizado morre. A ponte tem que ser comprida o bastante pra ela morrer antes.</p>
                    </>
                  ),
                },
                {
                  title: "Os Famintos primeiro",
                  children: (
                    <p>
                      <Name en="The Hungry">O Faminto</Name> são bocas presas por veias, com 240 de vida, que ficam mais fortes conforme a Parede apanha. Quando apanham, soltam e voam atrás de você. No Clássico eles sempre soltam um coração, e não voltam. As <Name en="Leech">Sanguessugas</Name> que ela cospe também soltam coração. Mata os Famintos com arma que atravessa ou explosivo, depois foca nos olhos.
                    </p>
                  ),
                },
                {
                  title: "Os olhos",
                  children: (
                    <p>
                      A vida é uma só: bater em olho ou boca tira do mesmo total. Os olhos têm defesa zero, a boca tem 12, então mira nos olhos. Os lasers se desviam pulando quando os olhos atiram. Com a ponte de bloco, o olho de baixo não acerta.
                    </p>
                  ),
                },
                {
                  title: "Se todo mundo cair",
                  children: (
                    <p>
                      Se todos os jogadores no Submundo morrem, a tela escurece por 4 segundos e a Parede some. Aí só de novo com outro boneco, e com o Guia vivo, que não volta de noite. Por isso vale lutar perto do amanhecer: se der errado, o Guia volta logo e dá pra tentar de novo.
                    </p>
                  ),
                },
                {
                  title: "No servidor",
                  children: (
                    <p>
                      No Clássico a vida dela não aumenta com mais gente: isso só no Perito e no Mestre. O que ela solta cai uma vez, na caixa de tijolo. Uma arma e um emblema pro servidor inteiro, então combina antes quem fica com o quê. O Pwnhammer é o que mais importa: ele quebra os altares (a próxima página).
                    </p>
                  ),
                },
              ]}
            />
          </div>
        ),
      },
      {
        id: "depois",
        title: "O que muda depois",
        body: (
          <div className="space-y-8">
            <Quote by="O jogo, quando a Parede de Carne morre" href={S.names.href} original="The ancient spirits of light and dark have been released.">
              Os espíritos antigos da luz e das trevas foram libertados.
            </Quote>
            <Text>
              <p>
                Na hora, o mundo vira <Name en="Hardmode">Modo Difícil</Name>, o hardmode. Um “V” enorme de <Name en="The Hallow">Sagrado</Name> e de mal do mundo (<Name en="The Corruption">Corrupção</Name> ou <Name en="The Crimson">Carmim</Name>) corta o mapa do céu até o Submundo, e os dois passam a se espalhar mais rápido. O mal expulsa os moradores. O Sagrado não.
              </p>
              <p>
                Aparecem inimigos novos e bem mais fortes. O Submundo não ganha nenhum até um chefe mecânico morrer, então ele é o lugar mais calmo do começo do hardmode. Os minérios novos só nascem quando alguém quebra um <Name en="Demon Altar">Altar Demoníaco</Name> ou de carmim com o Pwnhammer.
              </p>
              <p>
                Muita coisa de antes continua boa no começo: Fúria do Sol, Lâmina da Noite, Bumerangue Flamejante, Fúria Derretida, Arco de Asas do Inferno, Pistola da Fênix, Flor de Fogo, Chicote Flamejante, Punção Lombar e o Fogo de Artifício que ela solta.
              </p>
            </Text>
            <Callout tone="strong" title="Antes de matar a Parede">
              <ul className="list-disc space-y-1 pl-5">
                <li>Faz backup do mundo. O hardmode não volta atrás.</li>
                <li>Tem a Picareta Derretida: é ela que minera o primeiro minério novo.</li>
                <li>
                  Guarda ferro ou chumbo, ossos, <Name en="Lens">Lentes</Name>, <Name en="Vertebra">Vértebras</Name> ou <Name en="Rotten Chunk">Pedaços Podres</Name>: são o que invoca os chefes mecânicos.
                </li>
                <li>Pra proteger a base do espalhamento, <Name en="Sunflower">Girassol</Name> e túneis de 3 blocos de largura seguram o avanço.</li>
                <li>Leva poção e deixa o hellevator ou os pilares de teleporte prontos.</li>
              </ul>
            </Callout>
          </div>
        ),
      },
      {
        id: "curiosidades",
        title: "Curiosidades",
        body: (
          <div className="space-y-8">
            <Quote
              by="Bestiário do Terraria, na tradução do jogo"
              href={S.names.href}
              original="Serving as the world's core and guardian, the towering demon lord exists to keep powerful ancient spirits sealed away."
            >
              Atuando como o núcleo e o guardião do mundo, este senhor demoníaco imenso existe para manter poderosos espíritos antigos contidos.
            </Quote>
            <Facts
              items={[
                {
                  title: "O Guia é a Parede, segundo o Redigit",
                  children: (
                    <p>
                      O Redigit, criador do jogo, disse no Discord oficial que o Guia é a Parede de Carne. Faz sentido com a morte dele chamando o chefe, e uma dica de carregamento chama a Parede de “ele”. Só que a carta da Steam, a conquista e o próprio Guia tratam ele como o sacrifício, não como o chefe.
                    </p>
                  ),
                  source: S.wof,
                },
                {
                  title: "O sacrifício perdeu uma palavra",
                  children: (
                    <p>
                      Em inglês o Guia avisa que você vai ter que fazer “a living sacrifice”, um sacrifício vivo. Em português ficou só “você terá que fazer um sacrifício”. O vivo, que era ele mesmo, sumiu na tradução.
                    </p>
                  ),
                  source: [S.doll, S.names],
                },
                {
                  title: "“Você é uma pessoa muito má”",
                  children: (
                    <p>
                      É a descrição do Boneco de Vodu Guia. Em inglês, “You are a terrible person”, provavelmente da GLaDOS, do Portal 2. Antes da Parede cair, o Comerciante de Armas fala que quer dar uns tiros num boneco parecido com o Guia, e a Enfermeira reclama de quantas vezes por semana ele aparece com queimadura de lava.
                    </p>
                  ),
                  source: [S.doll, S.names],
                },
                {
                  title: "Lamberam",
                  children: (
                    <p>
                      Quem morre porque a Parede chegou na ponta do mundo ganha uma mensagem própria. Em inglês, uma delas é “got to 1st base with the Wall of Flesh”. Em português virou “ficou perto demais da Parede de Carne!”. A outra é mais direta: “Lamberam [você].”
                    </p>
                  ),
                  source: [S.wof, S.names],
                },
                {
                  title: "Uma parede de Final Fantasy",
                  children: <p>A Parede foi inspirada no Demon Wall, chefe da série Final Fantasy, segundo o próprio Redigit numa sessão de perguntas de aniversário do jogo, em 2019.</p>,
                  source: S.wof,
                },
                {
                  title: "Pwn",
                  children: (
                    <p>
                      O “pwn” do Pwnhammer vem do leet, a gíria gamer: um erro de digitação de “own”, dominar. O nome também lembra um pacote de fases de Metroid pro Super Mario Bros. X, jogo em que o Redigit trabalhou antes do Terraria.
                    </p>
                  ),
                  source: S.pwnhammer,
                },
                {
                  title: "O primeiro efeito do jogo",
                  children: <p>A Pele Obsidiana, da poção que deixa nadar na lava, foi o primeiro efeito (buff) a existir no Terraria.</p>,
                  source: S.obsidianSkin,
                },
                {
                  title: "Um inferno da Disney",
                  children: <p>Já existiu a ideia de um Submundo alternativo com as cores do inferno do Hércules, da Disney. A ideia foi descartada.</p>,
                  source: S.underworld,
                },
              ]}
            />
          </div>
        ),
      },
    ],
    sources: [
      S.wof,
      S.wofGuide,
      S.doll,
      S.voodooDemon,
      S.guide,
      S.underworld,
      S.tips,
      S.hellstone,
      S.bar,
      S.hellforge,
      S.obsidian,
      S.obsidianSkin,
      S.molten,
      S.moltenPick,
      S.moltenFury,
      S.phoenix,
      S.imp,
      S.volcano,
      S.nightsEdge,
      S.shadowKey,
      S.shadowChest,
      S.sunfury,
      S.darkLance,
      S.flamelash,
      S.flowerOfFire,
      S.hellwing,
      S.demonScythe,
      S.aqua,
      S.spinal,
      S.starcrash,
      S.mushroom,
      S.classes,
      S.pwnhammer,
      S.hardmode,
      S.hardmodeGuide,
      S.multiplayer,
      S.patch,
      S.patch146,
      S.names,
    ],
  }
}
