import type { Guide } from "@/components/site/terraria/guia/guide"
import { Boss, Callout, Classes, Clip, Facts, Figures, Name, Quote, Steps, Termo, Text, type Source } from "@/components/site/terraria/guia/parts"

/**
 * The Celestial Pillars and the Lunar Events (the trail's "colunas" stage, "As colunas celestiais"), from the official wiki (terraria.wiki.gg,
 * which documents 1.4.5 and on) read on 2026-12-06. Names are the game's own Brazilian Portuguese, from the wiki's
 * copy of the game's localization (Module:GameText/db-pt.json): the pillars are "Coluna do Sol", "Coluna do Vórtice",
 * "Coluna de Nébula" and "Coluna de Pó das Estrelas" (the Guide says "essas Colunas"), while "Pilar" is the game's
 * teleportation pylon. The Lunar Events have no name in the game's text (only "Uma invasão de criaturas celestiais!"),
 * so the page calls them "os eventos lunares", in lowercase. Numbers are Classic's.
 */

const wiki = (page: string, label = page): Source => ({ label: `Terraria Wiki: ${label}`, href: `https://terraria.wiki.gg/wiki/${page.replace(/ /g, "_")}` })

const COLUNAS = wiki("Celestial Pillars")
const EVENTOS = wiki("Lunar Events")
const ESTRATEGIA = wiki("Guide:Lunar Events strategies")
const FRAGMENTOS = wiki("Lunar Fragment")
const MANIPULADOR = wiki("Ancient Manipulator")
const SIMBOLO = wiki("Celestial Sigil")
const SUPER_CURA = wiki("Super Healing Potion")
const CLASSES = wiki("Guide:Class setups")
const CULTISTAS = wiki("Cultists")
const MULTIPLAYER = wiki("Multiplayer")
const VERSAO = wiki("1.4.5", "1.4.5.0 (as mudanças da versão)")
const NOMES: Source = { label: "Texto do jogo em português (Module:GameText/db-pt.json)", href: "https://terraria.wiki.gg/wiki/Module:GameText/db-pt.json" }

export function colunas(): Guide {
  return {
    lede: "Quatro colunas espalhadas pelo mundo, cada uma com o seu escudo, os seus inimigos e os fragmentos que viram as armas de uma classe.",
    meta: [
      { label: "Passos", value: "Sol, Nébula, Vórtice e Pó das Estrelas" },
      { label: "Escudo", value: "100 inimigos" },
      { label: "Dificuldade", value: "Clássico" },
    ],
    summary: [
      {
        title: "Preparar",
        items: [
          { en: "Teleportation Pylon", label: "Pilares de Teleporte", note: "funcionam durante os eventos" },
          { en: "Teleporter", label: "Teletransportadores", note: "uma linha pelo mapa" },
          { en: "Magic Conch", label: "Concha Mágica", note: "leva pro mar, perto das colunas de fora" },
          { en: "Fishron Wings", label: "Asas", note: "obrigatórias aqui" },
          { en: "Jungle Juice", label: "Suco da Selva", note: "a melhor cura antes dos eventos" },
        ],
      },
      {
        title: "Colunas",
        items: [
          { en: "Solar Pillar", label: "Coluna do Sol", note: "do Guerreiro: fica no chão" },
          { en: "Vortex Pillar", label: "Coluna do Vórtice", note: "do Atirador: um túnel embaixo dela" },
          { en: "Nebula Pillar", label: "Coluna de Nébula", note: "do Mago: atacam através de blocos" },
          { en: "Stardust Pillar", label: "Coluna de Pó das Estrelas", note: "do Invocador: abrigo de 2 blocos" },
        ],
      },
      {
        title: "Derrubar",
        items: [
          { label: "Começa pela da sua classe", note: "não tem ordem obrigatória" },
          { label: "Derruba o escudo", note: "100 inimigos dela, cada" },
          { label: "Bate na coluna", note: "20.000 de vida, de longe ou de cima" },
        ],
      },
      {
        title: "Fabricar",
        items: [
          { en: "Solar Fragment", label: "12 a 60 fragmentos", note: "por coluna, 18 viram uma arma" },
          { en: "Ancient Manipulator", label: "Manipulador Antigo", note: "fabrica logo e leva pra próxima" },
          { en: "Super Healing Potion", label: "Poções de Super Cura", note: "curam 200" },
          { en: "Lunar Hook", label: "Gancho da Lua", note: "6 de cada" },
        ],
      },
      {
        title: "Última coluna",
        items: [
          { en: "Nurse", label: "Enfermeira", note: "pronta antes do último golpe" },
          { en: "Moon Lord", label: "Senhor da Lua", note: "chega um minuto depois" },
        ],
      },
    ],
    sections: [
      {
        id: "o-que-fazer",
        title: "O que fazer",
        description: "Em português, o jogo chama os pilares de colunas. Pilar, no jogo, é o de teleporte.",
        body: (
          <div className="space-y-6">
            <Quote by="O Guia, no jogo, depois do Cultista" original="Where the heck did those Pillars come from?! You should clear out some of the monsters around them!">
              De onde vieram essas Colunas? Tente eliminar alguns monstros que ficam ao redor delas!
            </Quote>
            <Steps
              items={[
                {
                  title: "Abre o mapa assim que o Cultista cair",
                  children: (
                    <p>
                      Cada coluna aparece no mapa com um ícone. Elas nascem a 20%, 40%, 60% e 80% da largura do mundo, em ordem sorteada, e o centro fica livre: é pra lá que se corre quando aperta. Em volta de cada uma, num raio de 250 blocos, o céu muda de cor e só nascem os inimigos dela, muitos.
                    </p>
                  ),
                },
                {
                  title: "Arma um jeito de chegar rápido",
                  children: (
                    <p>
                      Os <Name en="Teleportation Pylon">Pilares de Teleporte</Name> funcionam durante os eventos desde a 1.4.1. A <Name en="Magic Conch">Concha Mágica</Name> leva pro mar, e as duas colunas de fora ficam bem mais perto dele do que do centro.
                    </p>
                  ),
                },
                {
                  title: "Começa pela coluna da sua classe",
                  children: (
                    <p>
                      Não tem ordem obrigatória. Cada coluna dá as armas de uma classe, então a da sua deixa as outras mais fáceis. A de Pó das Estrelas ajuda todo mundo: o dragão dela vale pra qualquer classe nas colunas que faltam. Se uma coluna nasceu em cima da sua casa, começa por ela.
                    </p>
                  ),
                },
                {
                  title: "Derruba o escudo",
                  children: (
                    <p>
                      Cada coluna tem um escudo que só cai depois de 100 inimigos dela mortos. Cada um que morre solta uma luzinha vermelha que voa até a coluna. Quando para de sair luz, o escudo caiu. Morrer não zera a conta, mas fechar o mundo zera.
                    </p>
                  ),
                },
                {
                  title: "Derruba a coluna",
                  children: <p>Sem escudo, ela tem 20.000 de vida e 20 de defesa, e não se mexe. Os inimigos continuam vindo até ela cair, então vale bater de longe, de cima ou de um canto.</p>,
                },
                {
                  title: "Junta os fragmentos e fabrica",
                  children: (
                    <p>
                      Cada coluna solta 12 a 60 fragmentos da sua cor. No Manipulador Antigo, 18 viram uma arma. Fabrica logo e leva pra próxima coluna.
                    </p>
                  ),
                },
                {
                  title: "Antes da quarta, se prepara pro Senhor da Lua",
                  children: (
                    <p>
                      Um minuto depois da última coluna, ele chega. Poções, arena e a <Name en="Nurse">Enfermeira</Name> ficam prontas antes de dar o último golpe.
                    </p>
                  ),
                },
              ]}
            />
            <Figures
              items={[
                { label: "Colunas", value: "4", note: "uma por classe" },
                { label: "Escudo", value: "100", note: "inimigos dela, cada" },
                { label: "Vida", value: "20.000", note: "cada uma, defesa 20" },
                { label: "Fragmentos", value: "12–60", note: "por coluna, no Clássico" },
              ]}
            />
          </div>
        ),
      },
      {
        id: "equipamento",
        title: "Equipamento por classe",
        description: "O que dá pra ter antes, e a arma que cada coluna destrava. As armaduras lunares só vêm depois do Senhor da Lua.",
        body: (
          <Classes
            id="colunas"
            sets={{
              guerreiro: {
                armor: (
                  <p>
                    <Name en="Beetle Helmet">Elmo de Besouro</Name> com <Name en="Beetle Scale Mail">Armadura de Malha de Besouro</Name> pra bater mais ou <Name en="Beetle Shell">Concha de Besouro</Name> pra aguentar. Pra regenerar, <Name en="Hallowed Mask">Máscara Consagrada</Name> com o <Name en="Valhalla Knight's Breastplate">Peitoral</Name> e as <Name en="Valhalla Knight's Greaves">Grevas do Cavaleiro de Valhalla</Name>.
                  </p>
                ),
                weapons: (
                  <>
                    <p>
                      O <Name en="Flying Dragon">Dragão Voador</Name> ataca através de blocos e atravessa inimigos. O <Name en="Influx Waver">Ondulador de Fluxo</Name> é melhor contra a coluna em si. As <Name en="Vampire Knives">Facas Vampiro</Name>, atiradas colado numa coluna sem escudo, curam muito rápido.
                    </p>
                    <p>
                      Da Coluna do Sol: a <Name en="Solar Eruption">Erupção Solar</Name>, que atravessa paredes e acerta muita gente, ou o <Name en="Daybreak">Nascer do Sol</Name>, que tem mais alcance e dano pro Senhor da Lua.
                    </p>
                  </>
                ),
                accessories: (
                  <p>
                    <Name en="Frozen Shield">Escudo Congelado</Name>, <Name en="Fire Gauntlet">Manopla de Fogo</Name>, <Name en="Celestial Shell">Casco Celestial</Name>, e as peças de movimento da aba “E mais”.
                  </p>
                ),
                extra: (
                  <p>
                    Pra todo mundo: asas são obrigatórias aqui. As <Name en="Fishron Wings">Asas do Peixe-dragão</Name> voam mais tempo e sobem mais rápido, as <Name en="Betsy's Wings">Asas de Betsy</Name> correm mais na horizontal. A <Name en="Frog Leg">Perna de Rã</Name> deixa qualquer asa subir mais rápido, e o <Name en="Master Ninja Gear">Equipamento de Mestre Ninja</Name> dá o dash.
                  </p>
                ),
              },
              atirador: {
                armor: (
                  <p>
                    <Name en="Shroomite Headgear">Capacete de Cogumelita</Name> com o <Name en="Red Riding Dress">Vestido</Name> e as <Name en="Red Riding Leggings">Calças da Chapeuzinho Vermelho</Name>. O conjunto inteiro de cogumelita pede ficar parado, quase impossível com a tela cheia de inimigos.
                  </p>
                ),
                weapons: (
                  <>
                    <p>
                      O <Name en="Xenopopper">Xenopopper</Name> com <Name en="Crystal Bullet">Projétil de Cristal</Name> é a melhor arma de fogo. O <Name en="Snowman Cannon">Canhão do Homem das Neves</Name> tem foguetes teleguiados que o Seleniano não consegue rebater, bom na Coluna do Sol. <Name en="Eventide">Poente</Name> e <Name en="Tsunami">Tsunami</Name> limpam multidão.
                    </p>
                    <p>
                      Da Coluna do Vórtice: a <Name en="Vortex Beater">Espingarda do Vórtice</Name> e o <Name en="Phantasm">Fantasma</Name>, as duas muito fortes.
                    </p>
                  </>
                ),
                accessories: (
                  <p>
                    <Name en="Recon Scope">Luneta de Reconhecimento</Name> ou <Name en="Sniper Scope">Luneta de Precisão</Name> e <Name en="Ranger Emblem">Emblema do Vigia</Name>.
                  </p>
                ),
                extra: (
                  <p>
                    O <Name en="Nano Bullet">Nanoprojétil</Name> deixa o inimigo confuso, e um <Name en="Storm Diver">Mergulhador da Tempestade</Name> confuso não voa nem atira.
                  </p>
                ),
              },
              mago: {
                armor: (
                  <p>
                    <Name en="Spectre Mask">Máscara Espectral</Name>, Peitoral do Cavaleiro de Valhalla e <Name en="Dark Artist's Leggings">Calças do Artista Sombrio</Name>. O conjunto espectral inteiro também serve, com o <Name en="Spectre Hood">Capuz Espectral</Name> só pra se curar.
                  </p>
                ),
                weapons: (
                  <>
                    <p>
                      O <Name en="Razorblade Typhoon">Tufão de Navalhas</Name> é a arma principal contra multidão. O <Name en="Nightglow">Brilho Noturno</Name> vai bem contra poucos e muito bem na Coluna de Nébula. <Name en="Razorpine">Pinheiro Afiado</Name> e <Name en="Blizzard Staff">Cajado da Nevasca</Name> dão muito dano.
                    </p>
                    <p>
                      Da Coluna de Nébula: o <Name en="Nebula Arcanum">Arcano de Nébula</Name>, de dano enorme, e a <Name en="Nebula Blaze">Chama de Nébula</Name>, mais precisa.
                    </p>
                  </>
                ),
                accessories: (
                  <p>
                    <Name en="Celestial Emblem">Emblema Celestial</Name>, <Name en="Sorcerer Emblem">Emblema do Feiticeiro</Name> e <Name en="Mana Cloak">Capa de Mana</Name>.
                  </p>
                ),
                extra: (
                  <p>
                    <Name en="Mana Regeneration Potion">Poção de Regeneração de Mana</Name> sempre, e <Name en="Magic Power Potion">Poção do Poder Mágico</Name>.
                  </p>
                ),
              },
              invocador: {
                armor: (
                  <p>
                    O conjunto assustador, com o <Name en="Spooky Helmet">Elmo Assustador</Name>. A <Name en="Tiki Mask">Máscara Tiki</Name> e o resto do tiki, se quiser mais alcance de chicote.
                  </p>
                ),
                weapons: (
                  <>
                    <p>
                      <Name en="Xeno Staff">Xeno Cajado</Name> ou <Name en="Tempest Staff">Cajado da Tempestade</Name>, e o <Name en="Terraprisma">Terraprisma</Name> se você venceu a Imperatriz de dia. Chicotes: <Name en="Kaleidoscope">Caleidoscópio</Name> e <Name en="Electric Eel">Enguia Elétrica</Name>.
                    </p>
                    <p>
                      Da Coluna de Pó das Estrelas: o <Name en="Stardust Dragon Staff">Cajado do Dragão de Pó das Estrelas</Name>, o <Name en="Stardust Cell Staff">Cajado de Células de Pó das Estrelas</Name> e, desde a 1.4.5, o chicote <Name en="Constellation">Constelação</Name>, melhor que os outros chicotes.
                    </p>
                  </>
                ),
                accessories: (
                  <p>
                    <Name en="Summoner Emblem">Emblema do Invocador</Name>, <Name en="Papyrus Scarab">Escaravelho de Papiro</Name>, <Name en="Necromantic Scroll">Pergaminho do Necromancer</Name> e <Name en="Hercules Beetle">Besouro de Hércules</Name>.
                  </p>
                ),
                extra: (
                  <p>
                    <Name en="Summoning Potion">Poção de Invocação</Name>. As sentinelas continuam batendo numa coluna sem escudo mesmo com você longe ou morto: as colunas não somem.
                  </p>
                ),
              },
            }}
          />
        ),
      },
      {
        id: "preparacao",
        title: "O mapa e as poções",
        body: (
          <div className="space-y-6">
            <Text>
              <p>
                Antes de matar o Cultista, vale espalhar Pilares de Teleporte ou uma linha de <Name en="Teleporter">Teletransportadores</Name> pelo mapa, com estações suficientes pra escolher por qual coluna começar. Nas lutas seguintes, as colunas nascem quase nos mesmos lugares, só trocando qual é qual.
              </p>
              <p>
                Um jeito de não ser engolido é ficar na beira da área da coluna, entrando e saindo, deixando nascer poucos inimigos por vez, e recuar pra se curar. O escudo cai do mesmo jeito.
              </p>
              <p>
                Os buffs somem quando você morre, então muita gente guarda os melhores pro Senhor da Lua. Se der pra gastar, a wiki indica o <Name en="Jungle Juice">Suco da Selva</Name> como a melhor cura antes dos eventos, a <Name en="Heartreach Potion">Poção Agarra-corações</Name>, a <Name en="Endurance Potion">de Resistência</Name>, a <Name en="Ironskin Potion">de Pele de Ferro</Name>, a <Name en="Lifeforce Potion">da Força-vital</Name>, e a <Name en="Wrath Potion">da Ira</Name> com a <Name en="Rage Potion">da Raiva</Name> pro dano. Comida que dá <Name en="Exquisitely Stuffed">Extremamente Satisfeito</Name> fica pro chefe.
              </p>
            </Text>
            <Callout title="No servidor">
              <p>
                No Clássico, nem a vida das colunas nem o escudo crescem com mais gente: continua 100 inimigos. E a coluna solta os mesmos 12 a 60 fragmentos pro servidor inteiro, não pra cada um. Com 18 por arma, a gente divide. Dá pra converter: 1 fragmento de cada um dos outros três vira 1 do que falta, no Manipulador Antigo.
              </p>
            </Callout>
          </div>
        ),
      },
      {
        id: "as-colunas",
        title: "As colunas",
        body: (
          <div className="space-y-8">
            <Boss
              name="As quatro colunas"
              en="Celestial Pillars"
              rows={[
                { label: "Vida", value: "20.000 cada" },
                { label: "Defesa", value: "20. Antes, o escudo não deixa tomar dano nenhum." },
                { label: "Como invocar", value: "Não tem item: as quatro aparecem juntas quando o Cultista Lunático morre." },
                { label: "Quando aparece sozinho", value: "Nunca. E elas não vão embora: ficam no mundo, mesmo com você morto ou fora do jogo, até serem destruídas." },
                {
                  label: "O que solta",
                  value: (
                    <>
                      12 a 60 fragmentos da sua cor: <Name en="Solar Fragment">Fragmento do Sol</Name>, <Name en="Vortex Fragment">Fragmento de Vórtice</Name>, <Name en="Nebula Fragment">Fragmento de Nébula</Name> ou <Name en="Stardust Fragment">Fragmento de Pó das Estrelas</Name>. Os inimigos delas não soltam moeda.
                    </>
                  ),
                },
              ]}
            />
            <Facts
              items={[
                {
                  title: <Name en="Solar Pillar">Coluna do Sol</Name>,
                  children: (
                    <>
                      <p>
                        A do Guerreiro. O mundo fica laranja, e ela atira fragmentos de fogo pro alto que caem em arco e explodem, 120 de dano. Dá pra destruir cada um com um golpe só. Tem a maior variedade de inimigos:
                      </p>
                      <ul className="list-disc space-y-1 pl-5">
                        <li>
                          <Name en="Selenian">Seleniano</Name>: duas espadas de fogo e um giro que rebate projéteis em você, com metade do dano. Mas, girando, ele toma o triplo de outros golpes.
                        </li>
                        <li>
                          <Name en="Crawltipede">Centopeia-lacraia</Name>: uma minhoca enorme que só ataca quem está no ar e só toma dano na bola do rabo, onde o dano é multiplicado por 10.
                        </li>
                        <li>
                          <Name en="Corite">Corite</Name>: voa através dos blocos e se joga em chamas em você.
                        </li>
                        <li>
                          <Name en="Drakanian">Draconiano</Name>, com uma lança de fogo, e o <Name en="Drakomire">Dragão de Lava</Name>, que corre e cospe bolas de fogo, às vezes com um <Name en="Drakomire Rider">Cavaleiro</Name> em cima.
                        </li>
                        <li>
                          <Name en="Sroller">Sroller</Name>: anda devagar e vira uma bola pra rolar em você.
                        </li>
                      </ul>
                      <p>Fica no chão. Uma ponte no céu, ou plataformas, contam como chão pra centopeia. Bala e flecha, o Seleniano rebate; foguete não.</p>
                      <Clip scene="coluna-sol">Com o escudo de pé, no chão e com foguetes: cada inimigo que morre manda a sua luz pra coluna.</Clip>
                    </>
                  ),
                  source: [COLUNAS, ESTRATEGIA],
                },
                {
                  title: <Name en="Vortex Pillar">Coluna do Vórtice</Name>,
                  children: (
                    <>
                      <p>A do Atirador. O mundo fica verde-azulado, e ela abre portais em cima de você que soltam duas vespas ou um raio de 100 de dano. Os portais nascem embaixo do teto que estiver sobre você.</p>
                      <ul className="list-disc space-y-1 pl-5">
                        <li>
                          <Name en="Vortexian">Filho do Vórtice</Name>: vem em bando pelo chão e, quando morre, abre um portal que solta um raio em você.
                        </li>
                        <li>
                          <Name en="Alien Queen">Rainha Vespa</Name>: cospe uma gosma que pode deixar você <Name en="Distorted">Distorcido</Name>, sem conseguir subir nem descer por 6 a 12 segundos. Morta, solta três <Name en="Alien Larva">Larvas Alienígenas</Name>, que viram <Name en="Alien Hornet">Vespas Alienígenas</Name> e depois rainhas.
                        </li>
                        <li>
                          <Name en="Storm Diver">Mergulhador da Tempestade</Name>: voa e atira de espingarda. Com você distorcido, ele não erra: mata ele primeiro.
                        </li>
                      </ul>
                      <p>É a única coluna cujos inimigos não atravessam blocos. Se esconder funciona: um túnel de 2 por 4 bem embaixo dela já resolve muita coisa.</p>
                      <Clip scene="coluna-vortice">O túnel de 2 por 4 bem embaixo dela, com o escudo já derrubado: os inimigos param na borda, e o tiro sobe direto na coluna.</Clip>
                    </>
                  ),
                  source: [COLUNAS, ESTRATEGIA],
                },
                {
                  title: <Name en="Nebula Pillar">Coluna de Nébula</Name>,
                  children: (
                    <>
                      <p>A do Mago. O mundo fica rosa e roxo. Ela não tem ataque próprio, mas quase todos os inimigos dela atacam através de blocos:</p>
                      <ul className="list-disc space-y-1 pl-5">
                        <li>
                          <Name en="Brain Suckler">Sugador de Cérebros</Name>: gruda na sua cabeça, deixa você <Name en="Obstructed">Obstruído</Name> (a tela escurece toda, menos um círculo em volta de você) e tira vida até morrer.
                        </li>
                        <li>
                          <Name en="Evolution Beast">Fera da Evolução</Name>: corre e atira uma bola roxa que persegue você através das paredes. Não dá pra parar: só se mexendo.
                        </li>
                        <li>
                          <Name en="Nebula Floater">Flutuador de Nébula</Name>: o mais perigoso. Atira lasers e se teletransporta, às vezes bem na sua frente.
                        </li>
                        <li>
                          <Name en="Predictor">Vidente</Name>: fica de longe e atira cinco tiros juntos. É o único daqui que bloco segura.
                        </li>
                      </ul>
                      <Clip scene="coluna-nebula">Com o escudo de pé: os inimigos chegam pelos dois lados e pelo alto, e cada um que morre manda a sua luz pra coluna.</Clip>
                    </>
                  ),
                  source: [COLUNAS, ESTRATEGIA],
                },
                {
                  title: <Name en="Stardust Pillar">Coluna de Pó das Estrelas</Name>,
                  children: (
                    <>
                      <p>A do Invocador. O mundo fica azul, e de tempos em tempos ela desenha uma constelação em cima dela que termina num inimigo novo.</p>
                      <ul className="list-disc space-y-1 pl-5">
                        <li>
                          <Name en="Star Cell">Célula de Estrelas</Name>: morta, se divide em até quatro menores, que crescem de novo.
                        </li>
                        <li>
                          <Name en="Flow Invader">Invasor de Fluxo</Name>: junta bichinhos em volta e atira eles em você, e quando morre atira todos de uma vez. Desvia na hora em que ele morre.
                        </li>
                        <li>
                          <Name en="Milkyway Weaver">Explorador da Via-Láctea</Name>: uma minhoca que atravessa blocos e só toma dano na cabeça.
                        </li>
                        <li>
                          <Name en="Stargazer">Observador das Estrelas</Name>: anda devagar e atira um laser fino e forte.
                        </li>
                        <li>
                          <Name en="Twinkle Popper">Criador de Brilhos</Name>: vomita <Name en="Twinkle">Brilhos</Name> que correm pelo chão e explodem.
                        </li>
                      </ul>
                      <p>
                        O laser e os tiros do invasor atravessam parede de um bloco: abrigo aqui tem 2 blocos de espessura. E o truque da wiki pro escudo: leva umas Células pra longe, mata, espera as pequenas crescerem e mata de novo. Cada uma conta.
                      </p>
                      <Clip scene="coluna-po">Com o escudo de pé: as Células de Estrelas se dividindo, e os outros chegando pelo chão e pelo alto.</Clip>
                    </>
                  ),
                  source: [COLUNAS, ESTRATEGIA],
                },
              ]}
            />
            <Text>
              <p>Cada coluna que cai solta uma mensagem, na ordem em que caem:</p>
              <ul className="list-disc space-y-1 pl-5">
                <li>Primeira: “Sua mente foi paralisada…”</li>
                <li>Segunda: “Você foi tomado pela dor…”</li>
                <li>Terceira: “Vozes de outro mundo acompanham você…”</li>
                <li>Quarta: “A desgraça certa aproxima-se…”</li>
              </ul>
            </Text>
          </div>
        ),
      },
      {
        id: "fragmentos",
        title: "Os fragmentos e o que eles fazem",
        description: "Tudo no Manipulador Antigo. Armadura, asas e ferramentas lunares pedem Luminita, que só o Senhor da Lua solta.",
        body: (
          <div className="space-y-6">
            <Facts
              items={[
                {
                  title: "Fragmento do Sol: Guerreiro",
                  children: <p>18 fazem a Erupção Solar (multidão, através de parede) ou o Nascer do Sol (um alvo só, o melhor contra o Senhor da Lua).</p>,
                  source: MANIPULADOR,
                },
                {
                  title: "Fragmento de Vórtice: Atirador",
                  children: <p>18 fazem a Espingarda do Vórtice (multidão; com Projétil de Clorofita, vira arma de alvo único) ou o Fantasma, um arco.</p>,
                  source: [MANIPULADOR, FRAGMENTOS],
                },
                {
                  title: "Fragmento de Nébula: Mago",
                  children: <p>18 fazem o Arcano de Nébula (multidão) ou a Chama de Nébula (um alvo só, teleguiada).</p>,
                  source: [MANIPULADOR, FRAGMENTOS],
                },
                {
                  title: "Fragmento de Pó das Estrelas: Invocador",
                  children: <p>18 fazem o Cajado de Células (multidão), o Cajado do Dragão (um alvo só) ou a Constelação, o chicote que a 1.4.5 trouxe.</p>,
                  source: [MANIPULADOR, FRAGMENTOS, VERSAO],
                },
                {
                  title: "De todos",
                  children: (
                    <p>
                      6 de cada fazem o <Name en="Lunar Hook">Gancho da Lua</Name>. 4 <Name en="Greater Healing Potion">Poções de Cura Avançada</Name> e 1 de cada fazem 4 <Name en="Super Healing Potion">Poções de Super Cura</Name>, que curam 200, a melhor cura do jogo. E 12 de cada fazem o <Name en="Celestial Sigil">Símbolo Celestial</Name>, que chama o Senhor da Lua de novo, mas só fora dos eventos lunares.
                    </p>
                  ),
                  source: [FRAGMENTOS, SUPER_CURA, SIMBOLO],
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
          <Text>
            <p>
              Quando a quarta coluna cai, aparece “A desgraça certa aproxima-se…”. A tela treme cinco vezes, cada vez mais escura, o som vai sumindo até o silêncio, e 60 segundos depois o Senhor da Lua aparece. Se alguém fechar o mundo depois da mensagem, ele não vem e os eventos acabam.
            </p>
            <p>
              Destruídas as quatro, os cultistas voltam pra porta do <Termo en="The Dungeon">Calabouço</Termo>, e dá pra repetir tudo. Depois que o Senhor da Lua morre pela primeira vez, o escudo de cada coluna cai com 50 inimigos em vez de 100.
            </p>
          </Text>
        ),
      },
      {
        id: "curiosidades",
        title: "Curiosidades",
        body: (
          <Facts
            items={[
              {
                title: "Colunas, não pilares",
                children: <p>Em inglês são “Pillars”. Na tradução brasileira, as quatro são colunas, até na fala do Guia. O nome pilar ficou com os Pilares de Teleporte, que chegaram depois, na 1.4.</p>,
                source: NOMES,
              },
              {
                title: "Cada uma guarda um selo",
                children: <p>O Bestiário descreve cada coluna igual, mudando só o fenômeno: a do Sol, por exemplo, representa “um evento celeste flamejante conhecido como ‘erupção solar’, esta torre contém o selo que prende um tirano terrível.” O tirano é quem chega depois da quarta.</p>,
                source: [COLUNAS, NOMES],
              },
              {
                title: "Os únicos chefes com duas barras",
                children: <p>Uma azul, do escudo, por cima da vermelha, da vida. Também são os únicos chefes que não dão dano de contato. E a de Nébula é a única sem ataque nenhum.</p>,
                source: COLUNAS,
              },
              {
                title: "Uns 16 metros de altura",
                children: <p>Pela bússola e pelo medidor de profundidade, cada bloco tem 2 pés. Por essa conta, cada coluna tem uns 45 pés, ou 16,4 metros.</p>,
                source: COLUNAS,
              },
              {
                title: "Os fragmentos flutuam",
                children: <p>Estão entre os poucos itens que a gravidade ignora: largados no chão, ficam parados no ar.</p>,
                source: FRAGMENTOS,
              },
              {
                title: "Três armas numa coluna, pela primeira vez",
                children: <p>Desde que as colunas existem, cada fragmento fazia duas armas da sua classe. A Constelação, na 1.4.5.0, foi a primeira terceira, e é da de Pó das Estrelas.</p>,
                source: [FRAGMENTOS, VERSAO],
              },
              {
                title: "A música que não entrou",
                children: <p>A música dos eventos lunares saiu no segundo volume da trilha do Terraria com o nome “Lunar Boss”, mas nunca entrou no jogo. A que toca perto das colunas, na caixinha de música, se chama “As Torres”.</p>,
                source: [EVENTOS, NOMES],
              },
            ]}
          />
        ),
      },
    ],
    sources: [EVENTOS, COLUNAS, ESTRATEGIA, FRAGMENTOS, MANIPULADOR, SIMBOLO, SUPER_CURA, CLASSES, CULTISTAS, MULTIPLAYER, VERSAO, NOMES],
  }
}
