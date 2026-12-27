import type { Guide } from "@/components/site/terraria/guia/guide"
import { Boss, Callout, Classes, Clip, Facts, Name, Quote, Steps, Termo, Text, type Source } from "@/components/site/terraria/guia/parts"

/**
 * The trail's fourth stage (content/terraria.ts, "esqueletron"): the Old Man at the Dungeon's door, Skeletron, the
 * Dungeon after it (the Clothier, the Mechanic, the locked chests) and 400 life, with Queen Bee and Deerclops as its
 * detours. Researched 2026-12-06 on terraria.wiki.gg (its pages document 1.4.5; their history sections and the patch
 * notes up to 1.4.6.2 were checked: 1.4.5.8 and 1.4.6 change nothing on this stage); the Portuguese names are the
 * game's own, checked against its pt-BR text from PC 1.4.6.2 (Module:GameText/db-pt.json). Classic numbers only.
 */

const WIKI = "https://terraria.wiki.gg/wiki/"
const wiki = (page: string, label = page.replace(/_/g, " ")): Source => ({ label: `Terraria Wiki: ${label}`, href: WIKI + page })

const S = {
  skeletron: wiki("Skeletron"),
  skeletronGuide: wiki("Guide:Skeletron_strategies"),
  oldMan: wiki("Old_Man"),
  dungeon: wiki("Dungeon"),
  guardian: wiki("Dungeon_Guardian"),
  clothier: wiki("Clothier"),
  clothierDoll: wiki("Clothier_Voodoo_Doll"),
  mechanic: wiki("Mechanic"),
  guide: wiki("Guide"),
  goldenKey: wiki("Golden_Key"),
  shadowKey: wiki("Shadow_Key"),
  ramRune: wiki("Ram_Rune"),
  silverBracer: wiki("Silver_Bracer"),
  librarian: wiki("Librarian_Skeleton"),
  boltMimic: wiki("Water_Bolt_Mimic"),
  waterBolt: wiki("Water_Bolt"),
  muramasa: wiki("Muramasa"),
  cobaltShield: wiki("Cobalt_Shield"),
  handgun: wiki("Handgun"),
  aqua: wiki("Aqua_Scepter"),
  missile: wiki("Magic_Missile"),
  skulls: wiki("Book_of_Skulls"),
  hooks: wiki("Hooks"),
  couch: wiki("Chippy's_Couch"),
  necro: wiki("Necro_armor"),
  bee: wiki("Bee_armor"),
  obsidian: wiki("Obsidian_armor"),
  jungle: wiki("Jungle_armor"),
  spinal: wiki("Spinal_Tap"),
  starcrash: wiki("Starcrash"),
  imp: wiki("Imp_Staff"),
  hornet: wiki("Hornet_Staff"),
  volcano: wiki("Volcano"),
  classes: wiki("Guide:Class_setups"),
  queenBee: wiki("Queen_Bee"),
  larva: wiki("Larva"),
  abeemination: wiki("Abeemination"),
  beeGun: wiki("Bee_Gun"),
  beeKeeper: wiki("Bee_Keeper"),
  beesKnees: wiki("The_Bee's_Knees"),
  deerclops: wiki("Deerclops"),
  deerThing: wiki("Deer_Thing"),
  horn: wiki("Pew-matic_Horn"),
  weatherPain: wiki("Weather_Pain"),
  houndius: wiki("Houndius_Shootius"),
  lucy: wiki("Lucy_the_Axe"),
  multiplayer: wiki("Multiplayer"),
  patch: wiki("1.4.5"),
  patch146: wiki("1.4.6"),
  names: { label: "Texto do jogo em português (Module:GameText/db-pt.json)", href: `${WIKI}Module:GameText/db-pt.json` },
} satisfies Record<string, Source>

export function esqueletron(): Guide {
  return {
    lede: "O velho na porta do Calabouço vira um chefe à noite. Ganhar dele abre o Calabouço inteiro, traz dois moradores e os baús trancados.",
    meta: [
      { label: "Passos", value: "Esqueletron · 400 de vida" },
      { label: "Desvios", value: "Abelha Rainha · Cervoclope" },
      { label: "Dificuldade", value: "Clássico" },
    ],
    summary: [
      {
        title: "Calabouço",
        items: [
          { en: "Guide", label: "Guia", note: "dá a dica depois dos dois chefes" },
          { en: "Dungeon Guardian", label: "Não desce antes", note: "o Guardião mata num toque" },
          { en: "Old Man", label: "Velho", note: "na porta, vira o chefe à noite" },
        ],
      },
      {
        title: "Preparar",
        items: [
          { en: "Life Crystal", label: "15 Cristais da Vida", note: "400 de vida" },
          { en: "Shadow Helmet", label: "Armadura do mal do mundo", note: "das sombras ou de carmim, no mínimo" },
          { en: "Ironskin Potion", label: "Pele de Ferro", note: "pra todo mundo" },
          { en: "Endurance Potion", label: "Resistência", note: "pra todo mundo" },
          { en: "Regeneration Potion", label: "Regeneração", note: "duas de cada duram a noite toda" },
        ],
      },
      {
        title: "Arena",
        items: [
          { en: "Wood Platform", label: "Plataformas na entrada", note: "espaço pros lados e pra cima" },
          { en: "Bed", label: "Cama", note: "perto, pra voltar pra luta rápido" },
          { en: "Grappling Hook", label: "Gancho com Corrente", note: "sai do giro na hora" },
          { en: "Slimy Saddle", label: "Sela de Geleia", note: "também tira você do giro" },
        ],
      },
      {
        title: "Lutar",
        items: [
          { label: "“Amaldiçoar”, à noite", note: "uma tentativa por noite" },
          { en: "Skeletron Hand", label: "As mãos", note: "pouca vida, recuam antes de bater" },
          { en: "Skeletron", label: "O giro", note: "defesa zero: bate sem parar de se mexer" },
          { label: "Antes das 4h30", note: "senão ele fica furioso" },
        ],
      },
      {
        title: "Ganhar",
        items: [
          { en: "Clothier", label: "Alfaiate", note: "o Velho livre da maldição" },
          { en: "Golden Key", label: "Chave Dourada", note: "abre um baú trancado" },
          { en: "Shadow Key", label: "Chave das Sombras", note: "no primeiro baú, abre os do Submundo" },
          { en: "Muramasa", label: "Muramasa", note: "sai dos baús trancados" },
          { en: "Mechanic", label: "Mecânica", note: "amarrada lá no fundo" },
        ],
      },
    ],
    sections: [
      {
        id: "o-que-fazer",
        title: "O que fazer",
        description: "O Calabouço é a estrutura de tijolo numa das pontas do mapa, com um velho parado na porta.",
        body: (
          <div className="space-y-8">
            <Steps
              items={[
                {
                  title: "Achar o Calabouço",
                  children: (
                    <>
                      <p>
                        Cada mundo tem um <Name en="Dungeon">Calabouço</Name>, numa das duas pontas do mapa: sempre do lado oposto ao da <Name en="Jungle">Selva</Name> e do mesmo lado da <Name en="Snow biome">Neve</Name>. A entrada é um castelo na superfície, e lá dentro ele desce quase até o <Termo en="The Underworld">Submundo</Termo>.
                      </p>
                      <p>
                        Depois do Olho de Cthulhu e do chefe do mal do mundo, o <Name en="Guide">Guia</Name> passa a dar a dica: “Há um velho calabouço não muito longe daqui. Não seria má ideia dar uma olhada nele agora.”
                      </p>
                    </>
                  ),
                },
                {
                  title: "Não descer antes da hora",
                  children: (
                    <p>
                      Dá pra entrar, mas não pra descer. Passou da altura da superfície lá dentro, aparece o <Name en="Dungeon Guardian">Guardião do Calabouço</Name>: uma caveira que atravessa parede e dá 9.999 de dano, ou seja, mata qualquer um num toque. Matar o guardião não libera nada. Se a música mudar pra do Calabouço, volta.
                    </p>
                  ),
                },
                {
                  title: "Chegar forte",
                  children: (
                    <>
                      <p>
                        O <Name en="Old Man">Velho</Name> deixa qualquer um lutar, mas chama de fraco quem tem até 300 de vida máxima ou até 10 de defesa: “Espero que você tenha uns seis amigos em sua retaguarda.” A wiki recomenda 400 de vida, que também é o passo desta etapa: 15 <Name en="Life Crystal">Cristais da Vida</Name>.
                      </p>
                      <p>Armadura do mal do mundo (das sombras ou de carmim) é o mínimo. A próxima seção tem o resto por classe.</p>
                    </>
                  ),
                },
                {
                  title: "Arena na porta",
                  children: (
                    <p>
                      A entrada vira arena fácil: precisa de espaço pros lados, pra fugir das mãos, e pra cima, pro giro da cabeça. Faz em cima do telhado ou do lado. O chão do Calabouço é melhor não mexer: obra grande ali pode impedir que os cultistas apareçam no fim do jogo, e eles são o caminho pro Senhor da Lua.
                    </p>
                  ),
                },
                {
                  title: "À noite, falar com o Velho",
                  children: (
                    <p>
                      De dia ele só manda voltar à noite. À noite aparece a opção “Amaldiçoar”, e ele vira o <Name en="Skeletron">Esqueletron</Name>. Uma tentativa por noite: se der errado, ele volta na porta às 6h30 do dia seguinte. Antes da madrugada acabar o chefe tem que morrer (a seção do chefe explica por quê).
                    </p>
                  ),
                },
                {
                  title: "O Alfaiate se muda",
                  children: (
                    <p>
                      Ganhou, o Velho fica livre da maldição e vira o <Name en="Clothier">Alfaiate</Name>, que se muda quando tem casa vazia. Ele vende roupas e chapéus. O Calabouço fica liberado pra sempre e o Guardião não aparece mais.
                    </p>
                  ),
                },
                {
                  title: "Os baús trancados",
                  children: (
                    <>
                      <p>
                        Cada <Name en="Locked Gold Chest">Baú de Ouro Bloqueado</Name> pede uma <Name en="Golden Key">Chave Dourada</Name>, que some ao abrir. A chave vem de toda <Name en="Dungeon Slime">Geleia do Calabouço</Name>, de 1,52% dos outros inimigos de lá e de 1 em 35 potes quebrados.
                      </p>
                      <p>
                        Cada baú tem uma coisa única: <Name en="Muramasa">Muramasa</Name>, <Name en="Cobalt Shield">Escudo de Cobalto</Name> (imunidade a empurrão), <Name en="Aqua Scepter">{"Cetro d'água"}</Name>, <Name en="Blue Moon">Lua Azul</Name>, <Name en="Magic Missile">Míssil Mágico</Name>, <Name en="Valor">Valor</Name>, <Name en="Handgun">Pistola</Name> ou outra Chave Dourada. Junto podem vir a <Name en="Shadow Key">Chave das Sombras</Name>, a <Name en="Ram Rune">Runa do Carneiro</Name> e a <Name en="Silver Bracer">Pulseira de Prata</Name>.
                      </p>
                      <p>
                        O primeiro baú trancado do mundo, normalmente o mais alto, sempre traz a Chave das Sombras e a Runa do Carneiro. A Chave das Sombras não gasta e abre os baús do Submundo, que são a próxima etapa.
                      </p>
                    </>
                  ),
                },
                {
                  title: "Ossos, livros e armadilhas",
                  children: (
                    <>
                      <p>
                        Os esqueletos soltam <Name en="Bone">Osso</Name>, e com 150 ossos e 135 <Name en="Cobweb">Teias de Aranha</Name> sai a armadura necrosada, a do atirador. Nas estantes tem livro, <Name en="Lesser Healing Potion">Poção de Cura Simples</Name>, <Name en="Lesser Mana Potion">Poção de Mana Simples</Name> e às vezes o <Name en="Water Bolt">{"Raio d'água"}</Name>, um livro de magia azul com uma faixa amarela.
                      </p>
                      <p>
                        Cuidado com as <Name en="Dart Trap">Armadilhas com Dardos</Name> ligadas a placas de pressão e com os tijolos rachados: quebram sozinhos e escondem salas cheias de espinho. A <Name en="Dangersense Potion">Poção do Instinto-perigo</Name> mostra os dois.
                      </p>
                    </>
                  ),
                },
                {
                  title: "A Mecânica amarrada",
                  children: (
                    <p>
                      Lá no fundo, da altura das cavernas pra baixo, às vezes aparece a <Name en="Bound Mechanic">Mecânica Amarrada</Name>. Fala com ela e ela fica livre. Com casa vazia, a <Name en="Mechanic">Mecânica</Name> se muda e vende <Name en="Wire">Fio</Name>, <Name en="Red Wrench">Chave Inglesa Vermelha</Name>, <Name en="Wire Cutter">Corta-fios</Name> e tudo de mecanismo. Com fio dá pra ligar estátuas de coração e de estrela na arena dos próximos chefes.
                    </p>
                  ),
                },
                {
                  title: "400 de vida",
                  children: (
                    <p>
                      Com o Esqueletron morto e menos de 400 de vida, o Guia insiste: “Você precisa tentar maximizar sua vida disponível. Tente juntar vinte corações.” São os 15 cristais. Mais vida só no <Termo en="Hardmode">hardmode</Termo>.
                    </p>
                  ),
                },
              ]}
            />
            <Callout title="Mudou na 1.4.5">
              Dois inimigos novos aparecem na frente dos livros do Calabouço: o <Name en="Librarian Skeleton">Esqueleto Bibliotecário</Name>, que se teleporta e joga livros através da parede, e o <Name en="Water Bolt Mimic">{"Falso Raio d'água"}</Name>, que se faz de livro até apanhar. A entrada ganhou formatos novos (torre, cúpula), os tijolos rachados dão sinal de que vão quebrar, e os baús trancados ganharam a Runa do Carneiro e, na 1.4.5.7, a Pulseira de Prata. A 1.4.6, de novembro de 2026, trouxe o crossplay e não mexeu em nada desta etapa.
            </Callout>
          </div>
        ),
      },
      {
        id: "equipamento",
        title: "Equipamento por classe",
        description: "O que dá pra ter antes do Esqueletron e o que o Calabouço dá depois. Contra ele, segundo a wiki, todas as classes ficam bem parecidas.",
        body: (
          <Classes
            id="esqueletron"
            sets={{
              guerreiro: {
                armor: (
                  <p>
                    Armadura das sombras ou de carmim, do mal do mundo. Quem já desceu ao Submundo e minerou <Name en="Hellstone">Pedra Infernal</Name> pode fazer a derretida, a melhor do guerreiro antes do hardmode (a próxima página).
                  </p>
                ),
                weapons: (
                  <>
                    <p>
                      Ioiôs como a <Name en="Amazon">Amazona</Name> batem de longe e as mãos empurram o ioiô contra elas mesmas. O <Name en="Hive-Five">Colmeioiô</Name>, da Abelha Rainha, é melhor. O <Name en="Volcano">Vulcão</Name> (20 barras de Pedra Infernal) tem alcance maior que as outras espadas. A <Name en="Starfury">Fúria das Estrelas</Name> também serve.
                    </p>
                    <p>
                      Depois, a <Name en="Muramasa">Muramasa</Name> (24 de dano) sai dos baús trancados. Ela é um dos quatro ingredientes da <Name en="Night's Edge">Lâmina da Noite</Name>.
                    </p>
                  </>
                ),
                accessories: (
                  <p>
                    <Name en="Feral Claws">Garras Ferozes</Name>. O Escudo de Cobalto dos baús tira o empurrão, o que ajuda muito quem luta colado.
                  </p>
                ),
                extra: (
                  <p>
                    <Name en="Sharpening Station">Estação de Afiar</Name> e <Name en="Ale">Cerveja</Name> ou <Name en="Sake">Saquê</Name>.
                  </p>
                ),
              },
              atirador: {
                armor: (
                  <p>
                    Das sombras, de carmim ou a de fóssil (<Name en="Fossil Helmet">Elmo de Fóssil</Name> e o resto), que economiza munição e combina com o <Name en="Star Cannon">Canhão de Estrelas</Name>. Depois, a necrosada (<Name en="Necro Helmet">Elmo Necrosado</Name> e o resto): 19 de defesa, mais 15% de dano à distância e 10% de crítico.
                  </p>
                ),
                weapons: (
                  <>
                    <p>
                      O <Name en="The Bee's Knees">Abelharco</Name> da Abelha Rainha transforma <Name en="Wooden Arrow">Flecha de Madeira</Name> numa fila de abelhas. O <Name en="Demon Bow">Arco Demoníaco</Name> ou o <Name en="Tendon Bow">Arco do Tendão</Name> com <Name en="Jester's Arrow">Flecha do Bobo</Name>. <Name en="Minishark">Mini-tubarão</Name>, <Name en="Boomstick">Escopeta</Name>, <Name en="Beenade">Granada de Abelhas</Name> e a <Name en="Pew-matic Horn">Corneta Pou-mática</Name> do Cervoclope.
                    </p>
                    <p>
                      Depois, a <Name en="Handgun">Pistola</Name> dos baús, que vira a <Name en="Phoenix Blaster">Pistola da Fênix</Name> com Pedra Infernal.
                    </p>
                  </>
                ),
                accessories: (
                  <p>
                    <Name en="Sweet Barb">Farpa Doce</Name>, <Name en="Harpy Charm">Amuleto da Harpia</Name> ou a <Name en="Pyroclastic Stone">Pedra Piroclástica</Name>.
                  </p>
                ),
                extra: (
                  <p>
                    <Name en="Archery Potion">Poção do Arqueiro</Name> com arco.
                  </p>
                ),
              },
              mago: {
                armor: (
                  <p>
                    Pra dano, <Name en="Wizard Hat">Chapéu de Mago</Name> e <Name en="Mystic Robe">Roupão Místico</Name>. Pra aguentar, a armadura da selva (<Name en="Jungle Hat">Chapéu da Selva</Name> e o resto: 17 de defesa, mais 80 de mana) ou a de meteoro (<Name en="Meteor Helmet">Elmo de Meteoro</Name>), pra quem usa a <Name en="Space Gun">Arma Espacial</Name>.
                  </p>
                ),
                weapons: (
                  <>
                    <p>
                      A <Name en="Demon Scythe">Foice Demoníaca</Name>, rara dos demônios do Submundo, é a mais forte agora. A <Name en="Bee Gun">Pistola de Abelhas</Name> da Abelha Rainha mira sozinha. A <Name en="Weather Pain">Veleta Dolorosa</Name> do Cervoclope e a <Name en="Crimson Rod">Varinha de Carmim</Name> ajudam junto de outra arma.
                    </p>
                    <p>
                      Depois, o Calabouço dá muito pro mago: <Name en="Water Bolt">{"Raio d'água"}</Name> nas estantes, Cetro d&apos;água e Míssil Mágico nos baús, e o <Name en="Book of Skulls">Livro de Caveiras</Name>, que o próprio Esqueletron pode soltar.
                    </p>
                  </>
                ),
                accessories: (
                  <p>
                    <Name en="Mana Regeneration Band">Pulseira de Regeneração de Mana</Name>, <Name en="Celestial Cuffs">Algemas Celestiais</Name> ou <Name en="Magnet Flower">Flor Imã</Name>.
                  </p>
                ),
                extra: (
                  <p>
                    <Name en="Mana Regeneration Potion">Poção de Regeneração de Mana</Name> e <Name en="Magic Power Potion">Poção do Poder Mágico</Name>.
                  </p>
                ),
              },
              invocador: {
                armor: (
                  <p>
                    A de obsidiana (<Name en="Obsidian Outlaw Hat">Chapéu do Fora-da-lei de Obsidiana</Name> e o resto, feita na <Name en="Hellforge">Forja do Inferno</Name>) pra quem usa chicote: 15 de defesa, mais 31% de dano de invocação, 1 lacaio a mais e chicote mais rápido e mais longo. A de abelha (30 de <Name en="Bee Wax">Cera de Abelhas</Name>) pra quem deixa os lacaios trabalharem: 2 lacaios a mais e 23% de dano.
                  </p>
                ),
                weapons: (
                  <>
                    <p>
                      Lacaios: o <Name en="Imp Staff">Cajado do Demônio</Name> (17 barras de Pedra Infernal), o <Name en="Vampire Frog Staff">Cajado do Sapo Vampiro</Name> da <Termo en="Blood Moon">Lua de Sangue</Termo>, o <Name en="Hornet Staff">Cajado da Vespa</Name> (14 de Cera de Abelhas) e o Cajado de Flinx. A sentinela mais forte é o <Name en="Houndius Shootius">Dispparus Perseguiddorus</Name> do Cervoclope.
                    </p>
                    <p>
                      Chicotes: o <Name en="Snapthorn">Chicotespinho</Name> no geral, ou o <Name en="Starcrash">Starcrash</Name> (novo na 1.4.5) com lacaio de dano alto, como o demônio. Depois do Calabouço, o <Name en="Spinal Tap">Punção Lombar</Name> sai na bancada com 90 ossos e 55 teias.
                    </p>
                  </>
                ),
                accessories: (
                  <p>
                    Garras Ferozes. A <Name en="Silver Bracer">Pulseira de Prata</Name> dos baús trancados deixa duas marcas de chicote valendo ao mesmo tempo e faz elas durarem o triplo.
                  </p>
                ),
                extra: (
                  <p>
                    <Name en="Summoning Potion">Poção de Invocação</Name>. A <Name en="Bewitching Table">Mesa de Feitiçaria</Name> nasce dentro do Calabouço. Desde a 1.4.5 invocar não gasta mana, e as marcas de chicotes diferentes não somam: vale a do último que acertou.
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
                  title: "Espaço pra fugir",
                  children: (
                    <p>
                      O giro da cabeça persegue você. Uma ou duas fileiras de plataforma acima da entrada, com espaço pros lados, já resolvem. <Name en="Grappling Hook">Gancho com Corrente</Name> e a <Name en="Slimy Saddle">Sela de Geleia</Name> ajudam a sair do giro na hora.
                    </p>
                  ),
                },
                {
                  title: "O ponto de volta do servidor",
                  children: (
                    <p>
                      No multijogador, a wiki manda pôr o ponto de nascimento perto do Calabouço, numa <Name en="Bed">Cama</Name>: quem morre volta pra luta rápido. A noite inteira é do chefe, e enquanto alguém estiver vivo a luta continua.
                    </p>
                  ),
                },
                {
                  title: "As poções",
                  children: (
                    <p>
                      <Name en="Ironskin Potion">Poção de Pele de Ferro</Name>, <Name en="Endurance Potion">Poção de Resistência</Name> e <Name en="Regeneration Potion">Poção de Regeneração</Name> pra todo mundo. Duas de cada duram a noite toda, se ninguém morrer. <Name en="Swiftness Potion">Poção de Velocidade</Name> pra fugir do giro, <Name en="Featherfall Potion">Poção das Penas</Name> pra ficar no ar. <Name en="Healing Potion">Poção de Cura</Name> na mão.
                    </p>
                  ),
                },
                {
                  title: "Botas e pulo",
                  children: (
                    <p>
                      Botas que correm e pairam (as <Name en="Spectre Boots">Botas Espectrais</Name> ou as <Name en="Lightning Boots">Botas Relâmpago</Name>) e a <Name en="Cloud in a Bottle">Nuvem na Garrafa</Name> ou outro pulo extra.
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
              name="Esqueletron"
              en="Skeletron"
              rows={[
                { label: "Vida", value: "4.400 na cabeça. Cada mão tem 600" },
                { label: "Defesa", value: "10 na cabeça, 0 enquanto ela gira. As mãos, 14" },
                { label: "Dano", value: "32 a cabeça e 20 cada mão, no contato" },
                {
                  label: "Como invocar",
                  value: <>Falar com o Velho na porta do Calabouço, à noite, e escolher “Amaldiçoar”.</>,
                },
                {
                  label: "Quando aparece sozinho",
                  value: (
                    <>
                      Nunca. Depois de derrotado, só volta com o <Name en="Clothier Voodoo Doll">Boneco de Vodu do Alfaiate</Name> equipado, matando o Alfaiate à noite. O boneco cai de 1 em 300 <Name en="Angry Bones">Furiossos</Name>, <Name en="Dark Caster">Magos das Trevas</Name> e Esqueletos Bibliotecários.
                    </>
                  ),
                },
                {
                  label: "O que solta",
                  value: (
                    <>
                      5 a 15 Poções de Cura e 5 ouro. Talvez uma destas: <Name en="Skeletron Mask">Máscara de Esqueletron</Name> (14,29%), <Name en="Skeletron Hand">Mão de Esqueletron</Name>, um gancho (12,24%), ou o Livro de Caveiras (10,5%). O troféu (10%) e o <Name en="Chippy's Couch">Sofá do Chippy</Name> (14,29%). E uma Forja do Inferno, se o mundo não tiver nenhuma.
                    </>
                  ),
                },
              ]}
            />
            <Clip scene="esqueletron-luta">Na porta do Calabouço, à noite, com as duas fileiras de plataforma por cima: a cabeça e as mãos atrás do personagem.</Clip>
            <Steps
              items={[
                {
                  title: "Duas fases, em ciclo",
                  children: (
                    <p>
                      Por uns 13 segundos a cabeça fica no alto e as mãos dão tapas em você. Depois ela ruge e gira por uns 7 segundos, correndo atrás de você. Isso se repete a luta inteira. Só a cabeça precisa morrer.
                    </p>
                  ),
                },
                {
                  title: "As mãos",
                  children: (
                    <p>
                      Elas recuam antes de bater, então dá pra ver vindo. O problema é a trajetória torta, e uma mão bate num tempo diferente da outra. Elas têm pouca vida: arma que atravessa acerta as duas (e a cabeça, se estiver na linha). Sem as mãos, o resto da luta fica bem mais fácil de desviar.
                    </p>
                  ),
                },
                {
                  title: "O giro",
                  children: (
                    <p>
                      Girando, a cabeça bate mais, mas a defesa vai a zero. É a hora de usar a arma mais rápida, sem parar de se mexer: quem toma o giro pode ficar preso nele e perder muita vida. Ficar muito tempo acima dele ou muito pra um lado faz ele acelerar pra voltar pra cima de você.
                    </p>
                  ),
                },
                {
                  title: "Antes das 4h30",
                  children: (
                    <p>
                      Se amanhecer (4h30 no relógio do jogo) com ele vivo, ele fica furioso: gira sem parar, rápido, com 9.999 de dano e de defesa. Quem estiver perto morre num toque. Matar ele assim ainda conta.
                    </p>
                  ),
                },
                {
                  title: "No servidor",
                  children: (
                    <p>
                      No Clássico a vida dos chefes não aumenta com mais gente no servidor: isso só acontece no Perito e no Mestre. E o que ele solta cai uma vez, pra todo mundo dividir. Desde a 1.4.5, <code>/bossdamage</code> no chat mostra quanto dano cada um deu na última luta.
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
            <Text>
              <p>O Calabouço fica aberto pra sempre e o Velho some da porta. O Alfaiate se muda, e a Mecânica pode ser achada lá no fundo.</p>
              <p>
                O <Name en="Merchant">Comerciante</Name> passa a vender o <Name en="Safe">Cofre</Name>, outro baú que vai com você pra qualquer lugar. Os inimigos do Submundo ganham 1 chance em 400 de soltar o ioiô <Name en="Cascade">Cascata</Name>, até o hardmode começar. A <Name en="Dryad">Dríade</Name> pode se mudar, se ainda não veio.
              </p>
              <p>
                Mas o que importa é a Chave das Sombras do primeiro baú trancado: ela abre os <Name en="Shadow Chest">Baús das Sombras</Name> do Submundo. E o Guia começa a falar de pedra infernal. É a próxima etapa.
              </p>
            </Text>
            <Callout title="Pra muito depois">
              O Esqueletron só é obrigatório lá na frente: os cultistas que levam à Lua só aparecem na porta do Calabouço com ele e o Golem derrotados. Pular ele agora, porém, deixa sem a Chave das Sombras, a Mecânica e tudo do Calabouço.
            </Callout>
          </div>
        ),
      },
      {
        id: "desvios",
        title: "No caminho, se der",
        description: "Nenhum dos dois é obrigatório. Os dois soltam coisa boa pra todas as classes.",
        body: (
          <div className="space-y-10">
            <div className="space-y-8">
              <Boss
                name="Abelha Rainha"
                en="Queen Bee"
                rows={[
                  { label: "Vida", value: "3.400" },
                  { label: "Defesa", value: "8" },
                  { label: "Dano", value: "30 no contato, 22 o ferrão" },
                  {
                    label: "Como invocar",
                    value: (
                      <>
                        Quebrando a <Name en="Larva">Larva</Name> que fica dentro de cada <Name en="Bee Hive">Colmeia</Name> da <Name en="Underground Jungle">Selva Subterrânea</Name>. Ou com a <Name en="Abeemination">Abelhominação</Name>, em qualquer parte da Selva, a qualquer hora: 5 <Name en="Honey Block">Blocos de Mel</Name>, 1 <Name en="Stinger">Ferrão</Name>, 5 de <Name en="Hive">Colmeia</Name> e 1 <Name en="Bottled Honey">Mel Engarrafado</Name>, feita na mão.
                      </>
                    ),
                  },
                  {
                    label: "Quando aparece sozinha",
                    value: <>Nunca sozinha. Mas a larva quebra com qualquer coisa que dê dano, até um chicote atrás do bloco, e aí ela vem sem ninguém pedir.</>,
                  },
                  {
                    label: "O que solta",
                    value: (
                      <>
                        Uma de três armas: Pistola de Abelhas, <Name en="Bee Keeper">Apicultor</Name> ou Abelharco. 16 a 26 de Cera de Abelhas, 10 a 30 Granadas de Abelhas (75%), 5 a 15 Méis Engarrafados, a <Name en="Hive Wand">Varinha de Favo</Name> (33%), o <Name en="Honey Comb">Favo de Mel</Name> (33%), roupas de abelha, o <Name en="Nectar">Néctar</Name> (6,7%), os <Name en="Honeyed Goggles">Óculos de Mel</Name> (5%) e 5 ouro.
                      </>
                    ),
                  },
                ]}
              />
              <Clip scene="abelha-luta">Numa colmeia larga, com o mel no fundo e duas fileiras de plataforma: as investidas de lado a lado e a parada pra soltar abelhas, contra o <Name en="Minishark">Mini-tubarão</Name>.</Clip>
              <Steps
                items={[
                  {
                    title: "Três ataques",
                    children: (
                      <p>
                        Ela se alinha com você e dá três investidas de lado a lado (começa sempre por essa). Depois para e solta 6, 12 ou 18 <Name en="Bee">Abelhas</Name>. Depois atira ferrões, que no Clássico têm 1 chance em 3 de te deixar <Name en="Poisoned">Envenenado</Name> por 10 segundos.
                      </p>
                    ),
                  },
                  {
                    title: "Lutar na casa dela",
                    children: (
                      <p>
                        Fora da Selva Subterrânea ela fica furiosa, mais agressiva e atirando mais rápido. O mel das colmeias regenera vida e ajuda contra o veneno, mas deixa lento: entra e sai. Um mangual girando mata as abelhas no Clássico, e o gancho segura você no lugar quando elas empurram.
                      </p>
                    ),
                  },
                  {
                    title: "Ela não desiste",
                    children: (
                      <p>
                        Ela não some quando você foge: usar o <Name en="Magic Mirror">Espelho Mágico</Name> faz ela atravessar o mapa atrás de você, furiosa. No servidor, se todo mundo que lutava morre e ainda tem gente viva no mundo, ela vai atrás dessa gente, onde estiver. Só some se todos os jogadores morrerem ao mesmo tempo.
                      </p>
                    ),
                  },
                  {
                    title: "O que ela libera",
                    children: (
                      <p>
                        O <Name en="Witch Doctor">Médico Bruxo</Name> pode se mudar. A Cera de Abelhas vira a armadura de abelha (8, 12 e 10 de cera) e o Cajado da Vespa (14).
                      </p>
                    ),
                  },
                ]}
              />
            </div>
            <div className="space-y-8">
              <Boss
                name="Cervoclope"
                en="Deerclops"
                rows={[
                  { label: "Vida", value: "7.000" },
                  { label: "Defesa", value: "10" },
                  { label: "Dano", value: "20 no contato, 26 os espetos de gelo, 36 os destroços, 20 as mãos das sombras" },
                  {
                    label: "Como invocar",
                    value: (
                      <>
                        A <Name en="Deer Thing">Coisa do Cervo</Name>, na Neve ou no gelo, a qualquer hora: 3 <Name en="Flinx Fur">Peles de Flinx</Name>, 5 de <Name en="Demonite Ore">Minério de Demonita</Name> (ou de carminita) e 1 <Name en="Lens">Lente</Name>, num <Termo en="Demon Altar">altar do mal do mundo</Termo>. Desde a 1.4.5 ela também sai de 1 em 5 <Name en="Frozen Chest">Baús Congelados</Name> das cavernas de gelo.
                      </>
                    ),
                  },
                  {
                    label: "Quando aparece sozinho",
                    value: (
                      <>
                        À meia-noite, durante uma <Name en="Blizzard">Nevasca</Name>, se alguém está na Neve da superfície com 200 de vida ou 9 de defesa, sem morador por perto e sem outro chefe vivo. Depois da primeira vitória, só 1 chance em 4 por noite assim.
                      </>
                    ),
                  },
                  {
                    label: "O que solta",
                    value: (
                      <>
                        Uma de quatro: <Name en="Pew-matic Horn">Corneta Pou-mática</Name> (atirador), <Name en="Weather Pain">Veleta Dolorosa</Name> (mago), <Name en="Houndius Shootius">Dispparus Perseguiddorus</Name> (invocador) ou <Name en="Lucy the Axe">Lúcia, o Machado</Name> (guerreiro). Também o <Name en="Eye Bone">Osso do Olho</Name>, o <Name en="Eyebrella">Olho-chuva</Name> e a <Name en="Radio Thing">Coisa do Rádio</Name> (33% cada), 5 a 15 Poções de Cura e 5 ouro.
                      </>
                    ),
                  },
                ]}
              />
              <Clip scene="cervoclope-luta">Na Neve da superfície, perto dele e nunca por cima: as ondas de Espetos de Gelo pelo chão.</Clip>
              <Steps
                items={[
                  {
                    title: "Perto, gelo. Longe, pedra",
                    children: (
                      <p>
                        Perto dele, ele bate no chão e solta uma onda de <Name en="Ice Spike">Espetos de Gelo</Name> que congela por um instante. A cada três ondas, uma vai pros dois lados. Longe, ele cava e joga destroços que caem em arco e atravessam bloco.
                      </p>
                    ),
                  },
                  {
                    title: "O rugido e as mãos",
                    children: (
                      <p>
                        De vez em quando ele ruge e deixa todo mundo a 50 blocos <Name en="Slow">Lento</Name> por 12 segundos. Quem fica muito tempo acima dele ganha cinco <Name en="Shadow Hand">Mãos das Sombras</Name> em volta: são as mais perigosas, então não fica em cima.
                      </p>
                    ),
                  },
                  {
                    title: "Não se afasta",
                    children: (
                      <p>
                        A mais de 30 blocos ele fica roxo, envolto em sombra, e não toma dano nenhum até você voltar. Dá pra passar por baixo das pernas sem dano, bom pras duas primeiras ondas de gelo, nunca pra terceira.
                      </p>
                    ),
                  },
                  {
                    title: "Ele espera",
                    children: (
                      <p>
                        Matar todo mundo não faz ele sumir: ele fica andando pela Neve e volta a lutar quando alguém chega. Só some um dia do jogo depois (24 minutos de verdade), sem ninguém por perto. Enquanto ele vive, ninguém passa a noite dormindo. A <Name en="Warmth Potion">Poção do Calor</Name> diminui o dano dele, e o <Name en="Hand Warmer">Aquecedor de Mãos</Name> evita o congelamento.
                      </p>
                    ),
                  },
                ]}
              />
            </div>
          </div>
        ),
      },
      {
        id: "curiosidades",
        title: "Curiosidades",
        body: (
          <div className="space-y-8">
            <Quote by="Esqueletron Chapéu Vermelho, na tradução do jogo" href={S.names.href} original="Heeellllllo Terraria enthusiasts!">
              Oooollllááá, fãs do Terraria!
            </Quote>
            <Facts
              items={[
                {
                  title: "Um Esqueletron youtuber",
                  children: (
                    <>
                      <p>
                        A 1.4.5 deu um chapéu ao Esqueletron. Sentado no Sofá do Chippy, à noite, com o Boneco de Vodu do Alfaiate equipado e o Alfaiate por perto, sai o Esqueletron Chapéu Vermelho, homenagem ao youtuber e streamer de Terraria ChippyGaming. Ele acelera mais, rebate os tiros enquanto gira (se ainda tiver mão viva) e chama Magos das Trevas de chapéu vermelho.
                      </p>
                      <p>
                        A cada giro ele fala como youtuber: “Você pode economizar 15% usando o código: CHIPPY”, “66,2% das pessoas que assistem a estes vídeos não estão inscritos.” Quando morre: “É isso, por hoje. Te vejo na próxima. Paz.” E sempre solta o conjunto do Chippy. Quando morre, perde o chapéu e mostra uma caveira de cabelo cacheado, como o do Chippy.
                      </p>
                    </>
                  ),
                  source: [S.skeletron, S.names],
                },
                {
                  title: "Já foi o último chefe",
                  children: (
                    <p>
                      No lançamento do Terraria, o Esqueletron era o chefe final do jogo. Antes da versão 1.0.5, quem guardava o Calabouço eram cabeças de Esqueletron, e matar uma contava como derrotar o chefe. Daí nasceu o Guardião do Calabouço, que tem a cara da cabeça antiga.
                    </p>
                  ),
                  source: [S.skeletron, S.dungeon],
                },
                {
                  title: "O Alfaiate lembra de tudo, mais ou menos",
                  children: (
                    <p>
                      Livre da maldição, o Alfaiate solta: “Eu continuo tendo vagas memórias onde amarro uma mulher e a arremesso em um calabouço.” A mulher é a Mecânica. Ela diz: “Odeio o fato de que [o Alfaiate] não saiba como tratar uma mulher!” E ele: “Odeio [a Mecânica], mas não sei por quê.”
                    </p>
                  ),
                  source: [S.clothier, S.mechanic, S.names],
                },
                {
                  title: "Forrest Gump e Wilson",
                  children: (
                    <p>
                      “Obrigado mais uma vez por me libertar de minha maldição. A impressão que tive foi de que algo pulou e me mordeu.” é uma fala do Forrest Gump. E “Ter uma maldição significa viver uma vida solitária, por isso cheguei a criar um amigo de couro. Eu o chamava de Wilson.” é a bola do Náufrago.
                    </p>
                  ),
                  source: [S.clothier, S.names],
                },
                {
                  title: "Música nova",
                  children: (
                    <p>
                      Até a 1.4.4, o Esqueletron e a Abelha Rainha lutavam com músicas de chefe genéricas. A 1.4.5 deu uma faixa própria pra cada um, junto com a Geleia Rei, o Devorador de Mundos, os mecânicos e o Cultista Lunático.
                    </p>
                  ),
                  source: [S.patch, S.skeletron, S.queenBee],
                },
                {
                  title: "O tamanho dele",
                  children: (
                    <p>
                      A bússola e o medidor de profundidade contam cada bloco como 2 pés. Por essa conta, a cabeça do Esqueletron tem uns 4,65 m de altura, e cada mão uns 2,37 m.
                    </p>
                  ),
                  source: S.skeletron,
                },
                {
                  title: "Um cervo ciclope de outro jogo",
                  children: (
                    <p>
                      O Cervoclope veio do Don&apos;t Starve Together, num crossover, e é o primeiro chefe de crossover fora de evento. O nome junta “deer” (cervo) e “cyclops” (ciclope). Entre as versões 1.4.3 e 1.4.3.6 o jogo tinha uma perna do Cervoclope como inimigo separado, invencível, que nunca aparecia na luta e foi apagada na 1.4.4.
                    </p>
                  ),
                  source: S.deerclops,
                },
                {
                  title: "A rainha mais generosa",
                  children: (
                    <p>
                      A Abelha Rainha tem 16 itens possíveis, o maior número entre os chefes de antes do hardmode. A Abelhominação, que chama ela, é o único item de invocar chefe feito na mão, e o nome junta “abomination” e “bee”.
                    </p>
                  ),
                  source: [S.queenBee, S.abeemination],
                },
              ]}
            />
          </div>
        ),
      },
    ],
    sources: [
      S.skeletron,
      S.skeletronGuide,
      S.oldMan,
      S.dungeon,
      S.guardian,
      S.clothier,
      S.clothierDoll,
      S.mechanic,
      S.guide,
      S.goldenKey,
      S.shadowKey,
      S.ramRune,
      S.silverBracer,
      S.librarian,
      S.boltMimic,
      S.waterBolt,
      S.muramasa,
      S.cobaltShield,
      S.handgun,
      S.aqua,
      S.missile,
      S.skulls,
      S.hooks,
      S.couch,
      S.classes,
      S.necro,
      S.bee,
      S.obsidian,
      S.jungle,
      S.spinal,
      S.starcrash,
      S.imp,
      S.hornet,
      S.volcano,
      S.queenBee,
      S.larva,
      S.abeemination,
      S.beeGun,
      S.beeKeeper,
      S.beesKnees,
      S.deerclops,
      S.deerThing,
      S.horn,
      S.weatherPain,
      S.houndius,
      S.lucy,
      S.multiplayer,
      S.patch,
      S.patch146,
      S.names,
    ],
  }
}
