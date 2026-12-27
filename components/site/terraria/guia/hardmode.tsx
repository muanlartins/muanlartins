import type { Guide } from "@/components/site/terraria/guia/guide"
import { Boss, Callout, Classes, Clip, Facts, Figures, Name, Quote, Steps, Termo, Text, type Source } from "@/components/site/terraria/guia/parts"

/**
 * The start of hardmode (the trail's "hardmode" stage, its step "3 altares quebrados"), from the official wiki
 * (terraria.wiki.gg, which documents 1.4.5) read on 2026-12-06. The names are the game's own Brazilian Portuguese,
 * from the wiki's copy of the game's localization (Module:GameText/db-pt.json, PC 1.4.6.2): Queen Slime is "Geleia
 * Rainha" there, and the Hallow's biome "o Sagrado" while its items are "Consagrado". Numbers are Classic's.
 */

const wiki = (page: string, label = page): Source => ({ label: `Terraria Wiki: ${label}`, href: `https://terraria.wiki.gg/wiki/${page.replace(/ /g, "_")}` })

const HARDMODE = wiki("Hardmode")
const PWNHAMMER = wiki("Pwnhammer")
const ALTARES = wiki("Altars")
const MINERIOS = wiki("Ores")
const VERSAO = wiki("1.4.5.0", "1.4.5.0 (as mudanças da versão)")
const ESPALHAR = wiki("Biome spread")
const PUREZA = wiki("Guide:Maintaining world purity")
const COMECO = wiki("Guide:Getting started with Hardmode")
const CLASSES = wiki("Guide:Class setups")
const ASAS = wiki("Wings")
const ALMA_DO_VOO = wiki("Soul of Flight")
const SERPE = wiki("Wyvern")
const SAGRADO = wiki("The Hallow")
const CONVERSAO = wiki("Hardmode conversion")
const ASSOMBRACAO = wiki("Wraith")
const RAINHA = wiki("Queen Slime")
const RAINHA_GUIA = wiki("Guide:Queen Slime strategies")
const CRISTAL = wiki("Gelatin Crystal")
const ASSASSINO = wiki("Crystal Assassin armor")
const MULTIPLAYER = wiki("Multiplayer")
const NOMES: Source = { label: "Terraria Wiki: os textos do jogo em português (Module:GameText/db-pt.json)", href: "https://terraria.wiki.gg/wiki/Module:GameText/db-pt.json" }

export function hardmode(): Guide {
  return {
    lede: "A Parede de Carne caiu e o mundo virou: altar pra quebrar, minério novo, asas e o Sagrado se espalhando.",
    meta: [
      { label: "Passo", value: "3 altares quebrados" },
      { label: "Desvio", value: "Geleia Rainha" },
      { label: "Dificuldade", value: "Clássico" },
    ],
    summary: [
      {
        title: "Começar",
        items: [
          { en: "Pwnhammer", label: "Pwnhammer", note: "da Parede, o martelo que quebra altar" },
          { en: "Molten Pickaxe", label: "Picareta Derretida", note: "pro primeiro minério novo" },
          { en: "Hellstone", label: "Pedra Infernal", note: "se faltou, agora explode com dinamite" },
        ],
      },
      {
        title: "Altares",
        items: [
          { en: "Demon Altar", label: "3 altares", note: "Demoníacos ou de Carmim, um minério cada" },
          { en: "Wraith", label: "Assombrações", note: "uma ou duas por altar: limpa antes do próximo" },
          { label: "Guarda um altar", note: "faz os itens dos chefes do começo" },
        ],
      },
      {
        title: "Minérios",
        items: [
          { en: "Spelunker Potion", label: "Poção do Espeleólogo", note: "e a de Mineração" },
          { en: "Cobalt Ore", label: "Cobalto ou Paládio", note: "45 ou 54 pra primeira picareta" },
          { en: "Mythril Ore", label: "Mithril ou Oricalco", note: "100 ou 120 pra bigorna e picareta" },
          { en: "Mythril Anvil", label: "Bigorna de Mithril", note: "ou a de Oricalco: faz as asas" },
          { en: "Adamantite Forge", label: "Forja de Adamantina", note: "pra Adamantina ou Titânio virar barra" },
        ],
      },
      {
        title: "Asas",
        items: [
          { en: "Soul of Night", label: "Almas da Noite e da Luz", note: "dos inimigos do subterrâneo novo" },
          { en: "Wyvern", label: "Serpes", note: "no Espaço, 5 a 10 Almas do Voo cada" },
          { en: "Water Candle", label: "Vela d’água", note: "quase o dobro de Serpes" },
          { en: "Soul of Flight", label: "20 Almas do Voo", note: "pra todo par do começo" },
          { en: "Angel Wings", label: "Asas Angelicais ou Demoníacas", note: "as mais rápidas de juntar" },
        ],
      },
      {
        title: "Conter",
        items: [
          { label: "Túneis em volta", note: "3 a 6 blocos de largura" },
          { en: "Sunflower", label: "Girassóis", note: "seguram a grama da superfície" },
          { en: "Purification Powder", label: "Pó Purificador", note: "limpa pouco por vez" },
          { en: "Clentaminator", label: "Limpaminador", note: "depois do primeiro chefe mecânico" },
        ],
      },
    ],
    sections: [
      {
        id: "o-que-fazer",
        title: "O que fazer",
        description: "O jogo chama essa metade de Modo Difícil. Aqui ela é o hardmode.",
        body: (
          <div className="space-y-6">
            <Steps
              items={[
                {
                  title: "Pega tudo que a Parede deixou",
                  children: (
                    <p>
                      Ela sempre solta o <Name en="Pwnhammer">Pwnhammer</Name>, o martelo que quebra altar, e um emblema da sua classe. Ela põe um quadrado de tijolos embaixo do que soltou, mas com o inventário cheio o resto pode cair na lava.
                    </p>
                  ),
                },
                {
                  title: "Faz a Picareta Derretida antes de sair minerando",
                  children: (
                    <p>
                      O primeiro minério novo só sai com a <Name en="Molten Pickaxe">Picareta Derretida</Name> ou melhor. Se faltou <Name en="Hellstone">Pedra Infernal</Name>, agora ela explode com dinamite.
                    </p>
                  ),
                },
                {
                  title: "Quebra três altares",
                  children: (
                    <>
                      <p>
                        Os <Name en="Demon Altar">Altares Demoníacos</Name> (ou <Name en="Crimson Altar">Altares de Carmim</Name>) ficam nos <Termo en="Chasm">abismos</Termo> da <Termo en="The Corruption">Corrupção</Termo> ou do <Termo en="The Crimson">Carmim</Termo>, e alguns pelo subterrâneo. Cada um quebrado espalha um minério pelo mundo: o primeiro dá Cobalto ou Paládio, o segundo Mithril ou Oricalco, o terceiro Adamantina ou Titânio.
                      </p>
                      <p>Bater num altar com um martelo fraco tira metade da sua vida. Só o Pwnhammer (80% de força de martelo) ou melhor quebra.</p>
                    </>
                  ),
                },
                {
                  title: "Minera em ordem",
                  children: (
                    <p>
                      Cada minério faz a picareta que abre o próximo. São 45 de Cobalto ou 54 de Paládio pra primeira picareta, e 100 de Mithril ou 120 de Oricalco pra bigorna nova e a picareta seguinte. Leva <Name en="Spelunker Potion">Poção do Espeleólogo</Name> e <Name en="Mining Potion">Poção de Mineração</Name>, e minera nas cavernas normais: o resto do subterrâneo ficou perigoso demais pro que paga agora.
                    </p>
                  ),
                },
                {
                  title: "Junta almas no subterrâneo novo",
                  children: (
                    <p>
                      O mal e o Sagrado agora descem até as cavernas. Os inimigos de lá soltam <Name en="Soul of Night">Alma da Noite</Name> e <Name en="Soul of Light">Alma da Luz</Name>, que fazem asas e os itens que chamam os chefes mecânicos.
                    </p>
                  ),
                },
                {
                  title: "Faz as asas",
                  children: <p>20 <Name en="Soul of Flight">Almas do Voo</Name>, que só as Serpes do Espaço soltam, mais o ingrediente de cada par. Está tudo na seção das asas, abaixo.</p>,
                },
                {
                  title: "Segura o Sagrado e o mal",
                  children: <p>Eles começam a se espalhar no mesmo minuto. Com túnel e girassol dá pra segurar até a ferramenta certa chegar, depois do primeiro chefe mecânico.</p>,
                },
              ]}
            />
            <Callout title="Quebrou o primeiro altar, a noite ficou perigosa">
              <p>
                A partir do primeiro altar quebrado, um chefe mecânico pode aparecer sozinho ao anoitecer, e uma Invasão Pirata pode chegar de manhã. Vê a página dos chefes mecânicos pra saber como evitar o que aparece cedo demais.
              </p>
            </Callout>
          </div>
        ),
      },
      {
        id: "altares",
        title: "Os altares e os minérios",
        description: "Por que três, e por que vale quebrar mais.",
        body: (
          <div className="space-y-8">
            <Text>
              <p>
                Cada três altares quebrados contam como uma rodada. Na primeira rodada o jogo sorteia qual minério de cada nível o mundo vai ter, e isso não muda mais: o mundo fica com um dos dois de cada par. Quebrar mais altares repete os mesmos minérios na mesma ordem, cada rodada com um pouco menos. A wiki sugere 9 ou 12 altares, e não tem desvantagem em quebrar mais.
              </p>
              <p>No chat aparece um aviso a cada minério que sai:</p>
            </Text>
            <Quote original="Your world has been blessed with Cobalt!" by="O chat, ao quebrar o primeiro altar (num mundo de Cobalto)">
              Seu mundo foi abençoado com o Cobalto!
            </Quote>
            <Figures
              items={[
                { label: "1º altar", value: "Cobalto ou Paládio", note: "Da superfície pra baixo. Abre com a Picareta Derretida." },
                { label: "2º altar", value: "Mithril ou Oricalco", note: "Das cavernas pra baixo. Abre com a picareta de Cobalto ou Paládio." },
                { label: "3º altar", value: "Adamantina ou Titânio", note: "Bem fundo, perto da lava. Abre com a de Mithril ou Oricalco." },
              ]}
            />
            <Text>
              <p>
                A <Name en="Mythril Anvil">Bigorna de Mithril</Name> sai de 10 barras de Mithril, e a <Name en="Orichalcum Anvil">Bigorna de Oricalco</Name> de 12 de Oricalco. Muita coisa do <Termo en="Hardmode">hardmode</Termo> é feita nela, as asas inclusive. A Adamantina e o Titânio só viram barra numa forja nova: a <Name en="Adamantite Forge">Forja de Adamantina</Name> (ou a de Titânio), feita com a <Name en="Hellforge">Forja do Inferno</Name> e 30 do minério.
              </p>
              <p>
                Cada altar quebrado também solta uma ou duas <Name en="Wraith">Assombrações</Name>, a qualquer hora do dia. Atravessam bloco e são quase invisíveis no escuro, só os olhos vermelhos aparecem. Quebrar vários seguidos junta um bando delas: limpa antes do próximo.
              </p>
            </Text>
            <Callout title="Guarda um altar">
              <p>
                O altar faz os itens que chamam os chefes do começo do jogo. A wiki sugere deixar um inteiro, num lugar fácil. Na 1.4.5, se não sobrar nenhum altar no mundo, o Olho de Cthulhu passa a soltar um que dá pra colocar onde quiser.
              </p>
            </Callout>
          </div>
        ),
      },
      {
        id: "equipamento",
        title: "Equipamento por classe",
        description: "O que dá pra ter nos primeiros dias, até a véspera dos chefes mecânicos.",
        body: (
          <div className="space-y-6">
            <Text>
              <p>
                As armas fracas do hardmode começam em uns 40 de dano, então as melhores do fim do pré-hardmode ainda servem, ainda mais reforjadas. A armadura de minério vem primeiro. A wiki diz que a Adamantina rende mais que o Titânio pra armadura (mais dano e defesa, e mais barata), e que as armas de Titânio são melhores.
              </p>
            </Text>
            <Classes
              id="hardmode"
              sets={{
                guerreiro: {
                  armor: (
                    <p>
                      Cobalto ou Paládio, depois o <Name en="Adamantite Helmet">Elmo de Adamantina</Name> com o resto da armadura de Adamantina, ou a <Name en="Titanium Mask">Máscara de Titânio</Name> pra quem toma muito golpe. O <Name en="Frost Breastplate">Peitoral Congelado</Name> também serve.
                    </p>
                  ),
                  weapons: (
                    <p>
                      <Name en="Night's Edge">Lâmina da Noite</Name>, <Name en="Breaker Blade">Lâmina do Batedor</Name> (da Parede), <Name en="Flamarang">Bumerangue Flamejante</Name>, o ioiô <Name en="Amarok">Amarok</Name>, a <Name en="Shadowflame Knife">Faca das Chamas das Sombras</Name> e as espadas e lanças de minério.
                    </p>
                  ),
                  accessories: (
                    <p>
                      <Name en="Warrior Emblem">Emblema do Guerreiro</Name>, <Name en="Berserker's Glove">Luva do Carcaju</Name>, <Name en="Moon Charm">Amuleto da Lua</Name> e, com ioiô, a <Name en="Yoyo Bag">Bolsa de Ioiô</Name>.
                    </p>
                  ),
                  extra: (
                    <p>
                      <Name en="Flask of Ichor">Frasco de Ichor</Name> ou de Chamas Amaldiçoadas, a <Name en="Sharpening Station">Estação de Afiar</Name> e <Name en="Ale">Cerveja</Name>. As armaduras do guerreiro têm bem mais defesa que as das outras classes.
                    </p>
                  ),
                },
                atirador: {
                  armor: (
                    <p>
                      Cobalto ou Paládio, depois a <Name en="Adamantite Mask">Máscara de Adamantina</Name> com o resto da armadura. A armadura Congelada (dos <Name en="Ice Golem">Golens de Gelo</Name>, na Neve quando chove) é a opção defensiva.
                    </p>
                  ),
                  weapons: (
                    <p>
                      As repetidoras de minério (<Name en="Cobalt Repeater">Repetidora de Cobalto</Name> pra cima), a <Name en="Phoenix Blaster">Pistola da Fênix</Name>, o <Name en="Clockwork Assault Rifle">Fuzil de Assalto Relógio</Name> (da Parede), o <Name en="Star Cannon">Canhão de Estrelas</Name>, a <Name en="Shotgun">Espingarda</Name> e o <Name en="Onyx Blaster">Detonador de Ônix</Name>.
                    </p>
                  ),
                  accessories: (
                    <p>
                      <Name en="Ranger Emblem">Emblema do Vigia</Name> e uma aljava, a <Name en="Magic Quiver">Aljava Mágica</Name> ou a <Name en="Phoenix Quiver">Aljava da Fênix</Name>.
                    </p>
                  ),
                  extra: (
                    <p>
                      A <Name en="Unholy Arrow">Flecha Profana</Name> agora se compra do <Name en="Arms Dealer">Comerciante de Armas</Name> e atravessa inimigos. O <Name en="Exploding Bullet">Projétil Explosivo</Name> sai do <Name en="Empty Bullet">Projétil Vazio</Name> dele com o <Name en="Explosive Powder">Pó Explosivo</Name>. Com fragmentos do Sagrado, o <Name en="Crystal Bullet">Projétil de Cristal</Name>. A wiki considera o atirador a classe com as melhores armas nessa fase.
                    </p>
                  ),
                },
                mago: {
                  armor: (
                    <p>
                      O <Name en="Adamantite Headgear">Capacete de Adamantina</Name> com o peitoral de Adamantina, ou a armadura Proibida, das <Name en="Sand Elemental">Elementais de Areia</Name> das tempestades de areia (as <Name en="Forbidden Treads">Botas Proibidas</Name> vão bem com o resto).
                    </p>
                  ),
                  weapons: (
                    <p>
                      <Name en="Flower of Fire">Flor de Fogo</Name> e <Name en="Laser Rifle">Fuzil de Laser</Name> no começo, depois <Name en="Crystal Serpent">Serpente de Cristal</Name>, <Name en="Spirit Flame">Chamas Espirituais</Name>, <Name en="Sky Fracture">Fratura do Céu</Name> e os livros: <Name en="Crystal Storm">Tempestade de Cristal</Name>, <Name en="Cursed Flames">Chamas Amaldiçoadas</Name> e <Name en="Golden Shower">Chuveiro Dourado</Name>.
                    </p>
                  ),
                  accessories: (
                    <p>
                      <Name en="Sorcerer Emblem">Emblema do Feiticeiro</Name> e a <Name en="Mana Cloak">Capa de Mana</Name>.
                    </p>
                  ),
                  extra: (
                    <p>
                      O <Name en="Wizard">Feiticeiro</Name> aparece preso em alguma caverna: fala com ele e ele se muda. Ele vende a <Name en="Crystal Ball">Bola de Cristal</Name>, a <Name en="Greater Mana Potion">Poção de Mana Avançada</Name> e o <Name en="Spell Tome">Tomo de Feitiço</Name>, que vira livro com 20 do material do bioma e 15 almas.
                    </p>
                  ),
                },
                invocador: {
                  armor: (
                    <p>
                      A armadura de Aranha (<Name en="Spider Mask">Máscara de Aranha</Name>, <Name en="Spider Breastplate">Peitoral de Aranha</Name>, <Name en="Spider Greaves">Grevas de Aranha</Name>), feita com <Name en="Spider Fang">Presas de Aranha</Name> das <Name en="Black Recluse">Aranhas Reclusas Negras</Name>. Na 1.4.5 ela passou a pedir a Bigorna de Mithril ou de Oricalco.
                    </p>
                  ),
                  weapons: (
                    <p>
                      O <Name en="Spider Staff">Cajado de Aranha</Name> e o <Name en="Queen Spider Staff">Cajado da Aranha Rainha</Name>, o <Name en="Blade Staff">Cajado com Lâminas</Name> (da Geleia Rainha) com o <Name en="Cool Whip">Chicote Gelado</Name>, o <Name en="Sanguine Staff">Cajado Sanguinário</Name> e a <Name en="Abigail's Flower">Flor de Abigail</Name>, com o chicote <Name en="Firecracker">Fogo de Artifício</Name> se a Parede soltou.
                    </p>
                  ),
                  accessories: (
                    <p>
                      <Name en="Summoner Emblem">Emblema do Invocador</Name> e o <Name en="Pygmy Necklace">Colar Pigmeu</Name>.
                    </p>
                  ),
                  extra: (
                    <p>
                      Na 1.4.5 as armas de invocação deixaram de gastar mana. Leva a <Name en="Summoning Potion">Poção de Invocação</Name> e usa a <Name en="Bewitching Table">Mesa de Feitiçaria</Name>. Pra fazer a armadura e o cajado são 52 presas, e mais 24 pro cajado da Rainha.
                    </p>
                  ),
                },
              }}
            />
          </div>
        ),
      },
      {
        id: "inimigos",
        title: "Os inimigos novos",
        body: (
          <div className="space-y-6">
            <Text>
              <p>
                Os inimigos do hardmode começam a aparecer assim que a Parede cai, com muito mais vida, defesa e dano. Arma lenta que bate forte e empurra rende mais que arma rápida de dano baixo, porque muita coisa agora tem defesa alta.
              </p>
              <p>
                O Sagrado parece um conto de fadas, com <Name en="Unicorn">Unicórnios</Name> e <Name en="Pixie">Pixies</Name>, e é o contrário: os inimigos são rápidos e resistentes. No subterrâneo do mal ficam os <Name en="Clinger">Prendedores</Name> (Corrupção) e os <Name en="Ichor Sticker">Cuspidores de Ichor</Name> (Carmim). Baú solto à vista pode ser um <Name en="Mimic">Mímico</Name>: atira de longe, porque ele não atravessa bloco e paga bem.
              </p>
              <p>
                Dois lugares ficam calmos por um tempo: o <Termo en="The Underworld">Submundo</Termo> só ganha inimigos novos depois do primeiro chefe mecânico, e a Masmorra só depois da Plantera. A wiki manda procurar o Feiticeiro por lá, justamente por isso.
              </p>
            </Text>
          </div>
        ),
      },
      {
        id: "asas",
        title: "As asas",
        description: "Voo de verdade e nunca mais dano de queda.",
        body: (
          <div className="space-y-6">
            <Text>
              <p>
                Todo par de asas do começo pede 20 Almas do Voo, que só as <Name en="Wyvern">Serpes</Name> soltam (5 a 10 por Serpe no Clássico). Elas aparecem no Espaço, bem alto, e com uma <Name en="Water Candle">Vela d’água</Name> da Masmorra por perto aparecem quase o dobro. Arma que atravessa, como a Flecha Profana, mata rápido, e a <Name en="Featherfall Potion">Poção das Penas</Name> ajuda a cair atirando ao longo do corpo dela.
              </p>
              <p>As asas são feitas na Bigorna de Mithril ou de Oricalco. As do começo:</p>
            </Text>
            <Figures
              items={[
                { label: "Asas Angelicais ou Demoníacas", value: "1,67 s", note: "10 Penas e 15 Almas da Luz (ou da Noite). As mais rápidas de juntar." },
                { label: "Asas de Fada", value: "2,17 s", note: "99 Pós de Pixie, de um inimigo comum do Sagrado." },
                { label: "Asas Congeladas", value: "2,17 s", note: "Uma Pena de Gelo, do Golem de Gelo." },
                { label: "Asas de Harpia", value: "2,17 s", note: "Uma Pena de Harpia Gigante, rara, das Harpias." },
              ]}
            />
            <Text>
              <p>
                O número é o tempo de voo. Os nomes no jogo: <Name en="Angel Wings">Asas Angelicais</Name>, <Name en="Demon Wings">Asas Demoníacas</Name>, <Name en="Fairy Wings">Asas de Fada</Name>, <Name en="Frozen Wings">Asas Congeladas</Name> e <Name en="Harpy Wings">Asas de Harpia</Name>. Junto das asas, o <Name en="Shiny Red Balloon">Balão Vermelho Brilhante</Name> ou a <Name en="Frog Leg">Perna de Rã</Name> fazem muita diferença.
              </p>
            </Text>
          </div>
        ),
      },
      {
        id: "sagrado-e-mal",
        title: "O Sagrado e o mal se espalhando",
        description: "Como conter sem largar tudo pra isso.",
        body: (
          <div className="space-y-6">
            <Quote original="The ancient spirits of light and dark have been released." by="O chat, quando a Parede de Carne cai pela primeira vez">
              Os espíritos antigos da luz e das trevas foram libertados.
            </Quote>
            <Text>
              <p>
                Quando a Parede cai, o jogo desenha duas faixas diagonais em V, da superfície até o Submundo: uma do <Name en="The Hallow">Sagrado</Name> e uma da Corrupção ou do Carmim. O lugar e o lado de cada uma são sorteados. A partir daí os três se espalham bem mais rápido que antes, e não só pela grama: pedra, areia, gelo e a grama da Selva também viram.
              </p>
              <p>
                Um bloco infectado converte os blocos a até 3 de distância. Na superfície isso acontece umas seis vezes mais rápido que embaixo da terra. O mal na sua vila expulsa os moradores, o Sagrado não. O Sagrado também não entra na Selva, já a Corrupção e o Carmim entram.
              </p>
            </Text>
            <Steps
              items={[
                { title: "Não larga tudo pra isso agora", children: <p>A wiki recomenda não correr pra conter logo no começo: os inimigos matam fácil e as ferramentas boas ainda não chegaram. O espalhamento é lento o bastante pra esperar o equipamento.</p> },
                {
                  title: "Cava túneis em volta do que importa",
                  children: <p>Um túnel de 3 a 6 blocos de largura cercando a área segura segura a infecção, inclusive embaixo da terra. Cobre a grama que encosta na borda do túnel com bloco que não vira (madeira, por exemplo): os espinhos crescem por cima e passam o mal adiante.</p>,
                },
                { title: "Planta girassóis na superfície", children: <p>O <Name en="Sunflower">Girassol</Name> segura o espalhamento pela grama na superfície, do mal e do Sagrado.</p> },
                {
                  title: "Limpa o que já pegou",
                  children: (
                    <p>
                      O <Name en="Purification Powder">Pó Purificador</Name> limpa pouco por vez. Na 1.4.5 ele ficou um pouco maior e passou a limpar o Sagrado e as paredes também. A limpeza grande é com o <Name en="Clentaminator">Limpaminador</Name>, que a Steampunker vende depois do primeiro chefe mecânico.
                    </p>
                  ),
                },
              ]}
            />
            <Text>
              <p>Depois da Plantera, o espalhamento cai pela metade. Vale deixar um pedaço do mal e do Sagrado cercado: muita coisa só sai deles, como as almas e os Mímicos de bioma.</p>
            </Text>
          </div>
        ),
      },
      {
        id: "depois",
        title: "O que muda depois",
        body: (
          <Text>
            <p>
              Os chefes mecânicos são o próximo passo da trilha. Os itens que chamam cada um saem da Bigorna de Mithril ou de Oricalco com barras de ferro, almas da Luz ou da Noite e uma peça do chefe antigo: lentes pro Olho, pedaços podres ou vértebras pro Verme, ossos pra Caveira. A página seguinte tem a receita de cada um.
            </p>
            <p>
              No servidor, o mundo é um só: os altares contam pra quem quebrar, e os minérios saem pra todo mundo. A Invasão Pirata, que o primeiro altar libera, dá muito dinheiro pra quem aguentar.
            </p>
          </Text>
        ),
      },
      {
        id: "desvios",
        title: "No caminho, se der",
        description: "A Geleia Rainha, a versão do hardmode do Geleia Rei, mora no Sagrado.",
        body: (
          <div className="space-y-6">
            <Boss
              name="Geleia Rainha"
              en="Queen Slime"
              rows={[
                { label: "Vida", value: "18.000 (ganha asas na metade, com 9.000)" },
                { label: "Defesa", value: "26" },
                {
                  label: "Como invocar",
                  value: (
                    <>
                      Usa o <Name en="Gelatin Crystal">Cristal Gelatinoso</Name> no Sagrado ou no Subterrâneo Consagrado, a qualquer hora. Ele nasce no lugar de um em cada 50 <Name en="Crystal Shard">Fragmentos de Cristal</Name>, piscando entre rosa e azul, e o <Name en="Metal Detector">Detector de Metal</Name> acha.
                    </>
                  ),
                },
                { label: "Quando aparece sozinho", value: "Nunca: só com o cristal." },
                {
                  label: "O que solta",
                  value: (
                    <>
                      Uma peça do <Name en="Crystal Assassin armor">Assassino Cristal</Name> (sempre), o Cajado com Lâminas (25%), a <Name en="Gelatinous Pillion">Garupa Gelatinosa</Name> (25%), o <Name en="Hook of Dissonance">Gancho da Dissonância</Name> (33,33%), 25 a 75 <Name en="Sparkle Slime Balloon">Balões da Geleia Brilhante</Name> e 5 a 15 <Name en="Greater Healing Potion">Poções de Cura Avançada</Name>.
                    </>
                  ),
                },
              ]}
            />
            <Clip scene="geleia-rainha-luta">No Sagrado, de dia, de cima de uma ponte de plataforma: os pulos dela e as geleias que ela solta.</Clip>
            <Text>
              <p>
                Na primeira fase ela pula como o Geleia Rei, só que mais rápido, se teleporta quando você some da vista dela, tenta te esmagar caindo de cima e solta seis gotas de <Name en="Regal Gel">Gel da Realeza</Name> que quicam. Com a metade da vida ela cria asas, voa uns 15 blocos acima de você atravessando bloco e passa a soltar dez gotas.
              </p>
              <p>
                Metade do perigo são as geleias que ela solta ao apanhar: a <Name en="Crystal Slime">Geleia de Cristal</Name> atira espinhos, a <Name en="Bouncy Slime">Geleia Saltitante</Name> atira gotas que quicam e a <Name en="Heavenly Slime">Geleia Celestial</Name> voa em você. Mata elas primeiro. Na primeira fase fica no ar, com asas ou montaria, que muito do que ela faz não te alcança. Na segunda, fica mais perto do chão.
              </p>
              <p>
                A arena boa é uma ponte de plataformas no alto, pra as gotas caírem por entre elas. Luta de dia, que de noite os ataques dela são difíceis de ver. Na 1.4.5 ela também passou a se teleportar pra plataformas.
              </p>
            </Text>
            <Callout title="Por que vale a pena">
              <p>
                Dá pra matar ela antes de qualquer outro chefe do hardmode, até antes de quebrar o primeiro altar. A armadura do Assassino Cristal tem 36 de defesa no conjunto, 15% de dano e de crítico e um dash, e é boa pra qualquer classe. O Cajado com Lâminas é uma das melhores armas do invocador nessa fase.
              </p>
            </Callout>
          </div>
        ),
      },
      {
        id: "curiosidades",
        title: "Curiosidades",
        body: (
          <Facts
            items={[
              {
                title: "O Pwnhammer veio de uma fase de Mario",
                children: (
                  <p>
                    O nome é uma referência a uma série de fases baseadas em Metroid num pacote chamado “The Invasion 2”, do Super Mario Bros. X, um jogo em que o Redigit, criador do Terraria, trabalhou antes. O “pwn” é gíria de jogo, um erro de digitação de “own”, que virou dominar.
                  </p>
                ),
                source: PWNHAMMER,
              },
              {
                title: "“Que coisa roxa espinhenta é essa?”",
                children: (
                  <p>
                    Novato que não sabe o que é um altar virou piada da comunidade, com post em fórum perguntando das “purple spiky things”. O jogo entrou na piada: um dos títulos da janela do Terraria no PC é “Terraria: What’s that purple spiked thing?”.
                  </p>
                ),
                source: ALTARES,
              },
              {
                title: "O jogo quase nunca fala “hardmode”",
                children: (
                  <p>
                    A palavra só aparece nas dicas da <Name en="Power Bomb">Bomba de Poder</Name>, nas condições do Bestiário e na descrição de uma semente secreta. Por dentro, ele é um marcador igual ao de qualquer chefe derrotado, só com um nome diferente porque deixava o jogo muito mais difícil.
                  </p>
                ),
                source: [HARDMODE, NOMES],
              },
              {
                title: "O V não vem da semente",
                children: <p>A faixa do Sagrado é sempre gerada primeiro. O lugar das duas depende do tamanho do mundo e do lado da Masmorra, não da semente nem de onde a Parede morreu: duas cópias do mesmo mundo podem ganhar faixas diferentes.</p>,
                source: [HARDMODE, CONVERSAO],
              },
              {
                title: "Na 1.4.5 o segundo e o terceiro altar renderam mais",
                children: <p>Os veios novos de Mithril, Oricalco, Adamantina e Titânio agora saem do mesmo tamanho que os de Cobalto e Paládio. Na mesma versão, os meteoros passaram a desviar dos altares.</p>,
                source: VERSAO,
              },
              {
                title: "O altar que o Olho solta",
                children: <p>Desde a 1.4.5, quem quebrou todos os altares do mundo não fica sem: o Olho de Cthulhu solta um. A dica do item no jogo em português: “Esse é o lance de verdade”.</p>,
                source: [ALTARES, NOMES],
              },
              {
                title: "No Clássico, mais gente não deixa o chefe mais forte",
                children: <p>No multiplayer do Clássico a vida dos chefes não aumenta com o número de jogadores, isso é do Expert e do Master. Em compensação, o chefe solta uma vez só, pro servidor todo.</p>,
                source: MULTIPLAYER,
              },
            ]}
          />
        ),
      },
    ],
    sources: [
      HARDMODE,
      PWNHAMMER,
      ALTARES,
      MINERIOS,
      VERSAO,
      CONVERSAO,
      ESPALHAR,
      PUREZA,
      COMECO,
      CLASSES,
      ASAS,
      ALMA_DO_VOO,
      SERPE,
      SAGRADO,
      ASSOMBRACAO,
      RAINHA,
      RAINHA_GUIA,
      CRISTAL,
      ASSASSINO,
      MULTIPLAYER,
      NOMES,
    ],
  }
}
