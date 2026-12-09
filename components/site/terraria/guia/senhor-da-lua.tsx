import type { Guide } from "@/components/site/terraria/guia/guide"
import { Boss, Callout, Classes, Clip, Facts, Figures, Name, Quote, Steps, Termo, Text, type Source } from "@/components/site/terraria/guia/parts"

/**
 * The Moon Lord (the trail's "senhor-da-lua" stage, its last), from the official wiki (terraria.wiki.gg, which
 * documents 1.4.5 and on) read on 2026-12-06. Names are the game's own Brazilian Portuguese, from the wiki's copy of
 * the game's localization (Module:GameText/db-pt.json, PC 1.4.6.2). The fight is described as 1.4.5.7 left it (warnings
 * on the attacks, no contact damage). Numbers are Classic's. The lore is Re-Logic's 2019 post, which they call one
 * interpretation among others.
 */

const wiki = (page: string, label = page): Source => ({ label: `Terraria Wiki: ${label}`, href: `https://terraria.wiki.gg/wiki/${page.replace(/ /g, "_")}` })

const SENHOR = wiki("Moon Lord")
const ESTRATEGIA = wiki("Guide:Moon Lord strategies")
const CLASSES = wiki("Guide:Class setups")
const COLUNAS = wiki("Celestial Pillars")
const SIMBOLO = wiki("Celestial Sigil")
const LUMINITA = wiki("Luminite")
const MANIPULADOR = wiki("Ancient Manipulator")
const SOLAR = wiki("Solar Flare armor")
const ZENITE = wiki("Zenith")
const POSSESSAO = wiki("Possession")
const SUPER_CURA = wiki("Super Healing Potion")
const MULTIPLAYER = wiki("Multiplayer")
const LORE = wiki("Lore")
const VERSAO = wiki("1.4.5", "1.4.5.0 (as mudanças da versão)")
const VERSAO_7 = wiki("1.4.5.7", "1.4.5.7 (as mudanças da versão)")
const LORE_FORUM: Source = { label: "Re-Logic: Terraria 8th Anniversary Lore Event (fórum oficial, 2019)", href: "https://forums.terraria.org/index.php?threads/terraria-8th-anniversary-lore-event.79764/" }
const NOMES: Source = { label: "Texto do jogo em português (Module:GameText/db-pt.json)", href: "https://terraria.wiki.gg/wiki/Module:GameText/db-pt.json" }

export function senhorDaLua(): Guide {
  return {
    lede: "O último chefe: três olhos, um coração exposto e o fim da trilha.",
    meta: [
      { label: "Passo", value: "Senhor da Lua" },
      { label: "Vida", value: "145.000" },
      { label: "Dificuldade", value: "Clássico" },
    ],
    summary: [
      {
        title: "Preparar",
        items: [
          { en: "Fishron Wings", label: "Asas", note: "do Peixe-dragão, de Betsy ou da Imperatriz" },
          { en: "Frog Leg", label: "Perna de Rã", note: "sobe mais rápido do que o raio varre" },
          { en: "Master Ninja Gear", label: "Equipamento de Mestre Ninja", note: "o dash" },
          { en: "Super Healing Potion", label: "Super Cura", note: "200 de vida" },
          { en: "Gravitation Potion", label: "Gravidade", note: "com resistência, pele de ferro e ira" },
        ],
      },
      {
        title: "Arena",
        items: [
          { en: "Wood Platform", label: "Ponte de plataformas", note: "700 a 1.000 pra cada lado" },
          { en: "Asphalt Block", label: "Bloco de Asfalto", note: "corre mais rápido, até da língua" },
          { en: "Minecart Track", label: "Trilho de Vagoneta", note: "reto, desvia de quase tudo" },
          { en: "Nurse", label: "Enfermeira", note: "numa casa perto da arena" },
          { en: "Heart Lantern", label: "Lanterna do Coração", note: "com a Fogueira" },
        ],
      },
      {
        title: "Invocar",
        items: [
          { label: "Derruba a quarta coluna", note: "ele vem em 60 segundos" },
          { en: "Celestial Sigil", label: "Símbolo Celestial", note: "12 fragmentos de cada, vem em 12 segundos" },
        ],
      },
      {
        title: "Lutar",
        items: [
          { label: "Olho da testa primeiro", note: "acaba o raio e a língua" },
          { en: "Phantasmal Deathray", label: "Raio da Morte Fantasmagórico", note: "150 de dano, desvia a qualquer custo" },
          { en: "Moon Leech Clot", label: "Coágulos", note: "cada um que chega cura 1.000 dele" },
          { en: "True Eye of Cthulhu", label: "Verdadeiro Olho de Cthulhu", note: "cada olho morto vira um, invencível" },
          { en: "Moon Lord's Core", label: "Núcleo do Senhor da Lua", note: "o coração, por último: corre e bate" },
        ],
      },
      {
        title: "Ganhar",
        items: [
          { en: "Portal Gun", label: "Pistola do Portal", note: "sempre" },
          { en: "Luminite", label: "70 a 90 de Luminita", note: "pras armaduras lunares" },
          { en: "Meowmere", label: "Duas armas", note: "diferentes, entre dez" },
          { en: "Zenith", label: "Zênite", note: "a espada mais forte, junta dez" },
        ],
      },
    ],
    sections: [
      {
        id: "o-que-fazer",
        title: "O que fazer",
        body: (
          <Steps
            items={[
              {
                title: "Deixa tudo pronto antes da quarta coluna",
                children: <p>Poções, arena, a casa da Enfermeira perto. Depois que a última coluna cai, sobra um minuto.</p>,
              },
              {
                title: "Espera o minuto",
                children: (
                  <p>
                    Aparece “A desgraça certa aproxima-se…”, a tela treme cinco vezes, cada vez mais escura, e o som vai sumindo até o silêncio. Um clarão, e ele está ali. Se alguém fechar o mundo nesse minuto, ele não vem.
                  </p>
                ),
              },
              {
                title: "Mata o olho da testa primeiro",
                children: <p>Ele fica fechado mais tempo que os das mãos, mas é dele que sai o raio que varre a tela e a língua que rouba a sua cura. Morto, os dois ataques acabam.</p>,
              },
              {
                title: "Depois os olhos das mãos",
                children: <p>Os olhos só tomam dano abertos. Cada olho que morre se solta e vira um olho voador que ninguém mata, até o fim da luta.</p>,
              },
              {
                title: "Corre e bate no coração",
                children: (
                  <p>
                    Com os três olhos mortos, o coração no peito, o <Name en="Moon Lord's Core">Núcleo do Senhor da Lua</Name>, fica exposto. É a parte mais difícil: três olhos voadores atacando juntos. Correr pra longe ajuda.
                  </p>
                ),
              },
              {
                title: "Assiste aos créditos",
                children: <p>Ele morre numa animação de 10 segundos e os créditos sobem com a música “Journey’s End”.</p>,
              },
              {
                title: "Divide o que ele soltou",
                children: <p>No Clássico, o chefe solta uma vez só, pro servidor inteiro. A gente combina quem fica com o quê.</p>,
              },
            ]}
          />
        ),
      },
      {
        id: "equipamento",
        title: "Equipamento por classe",
        description: "O que dá pra ter antes dele, no Clássico: as armas das colunas e as armaduras de antes. As armaduras lunares vêm depois, com a Luminita que ele solta.",
        body: (
          <Classes
            id="senhor-da-lua"
            sets={{
              guerreiro: {
                armor: (
                  <p>
                    Com o Nascer do Sol, que não depende de velocidade de golpe: <Name en="Chlorophyte Mask">Máscara de Clorofita</Name>, <Name en="Monk's Shirt">Camisa do Monge</Name> e <Name en="Valhalla Knight's Greaves">Grevas do Cavaleiro de Valhalla</Name>. Pra aguentar mais: <Name en="Hallowed Mask">Máscara Consagrada</Name>, <Name en="Valhalla Knight's Breastplate">Peitoral do Cavaleiro de Valhalla</Name> e as grevas. A <Name en="Beetle Shell">Concha de Besouro</Name> puxa os ataques pra você: no servidor, protege quem é mais frágil.
                  </p>
                ),
                weapons: (
                  <p>
                    O <Name en="Daybreak">Nascer do Sol</Name> é a melhor: as lanças grudam nos olhos e explodem quando eles fecham, e o fogo dele acumula no coração. A <Name en="Terra Blade">Lâmina da Terra</Name> e o <Name en="Flying Dragon">Dragão Voador</Name> dão mais dano acertando vários olhos, com mais risco.
                  </p>
                ),
                accessories: (
                  <p>
                    <Name en="Fire Gauntlet">Manopla de Fogo</Name>, <Name en="Mechanical Glove">Luva Mecânica</Name>, <Name en="Destroyer Emblem">Emblema do Destruidor</Name> e <Name en="Celestial Shell">Casco Celestial</Name>, o melhor acessório pra qualquer classe.
                  </p>
                ),
                extra: (
                  <p>
                    Pra todo mundo: asas (<Name en="Fishron Wings">Asas do Peixe-dragão</Name>, <Name en="Betsy's Wings">Asas de Betsy</Name> ou <Name en="Empress Wings">Asas da Imperatriz</Name>), a <Name en="Frog Leg">Perna de Rã</Name> pra subir mais rápido do que o raio varre, e o <Name en="Master Ninja Gear">Equipamento de Mestre Ninja</Name>, com o dash e 10% de chance de não tomar o golpe.
                  </p>
                ),
              },
              atirador: {
                armor: (
                  <p>
                    Um capacete de cogumelita (<Name en="Shroomite Headgear">Capacete</Name> ou <Name en="Shroomite Mask">Máscara de Cogumelita</Name>) com o <Name en="Red Riding Dress">Vestido da Chapeuzinho Vermelho</Name> e as <Name en="Red Riding Leggings">Calças da Chapeuzinho Vermelho</Name>.
                  </p>
                ),
                weapons: (
                  <p>
                    O <Name en="Phantasm">Fantasma</Name> dá o maior dano, com <Name en="Ichor Arrow">Flechas de Ichor</Name>, e pede mira. A <Name en="Vortex Beater">Espingarda do Vórtice</Name> com <Name en="Chlorophyte Bullet">Projétil de Clorofita</Name> é mais segura: tudo persegue o alvo e você só desvia. O <Name en="Sniper Rifle">Fuzil de Precisão</Name> deixa afastar a câmera.
                  </p>
                ),
                accessories: (
                  <p>
                    <Name en="Sniper Scope">Luneta de Precisão</Name> e <Name en="Recon Scope">Luneta de Reconhecimento</Name>, que somam. Com arma de fogo, a luneta também protege: vendo mais longe, você desvia antes.
                  </p>
                ),
                extra: <p>No coração, que tem 70 de defesa, a <Name en="Betsy's Wrath">Ira de Betsy</Name> ajuda o Fantasma a furar a armadura.</p>,
              },
              mago: {
                armor: (
                  <p>
                    O conjunto espectral com a <Name en="Spectre Mask">Máscara Espectral</Name>. O <Name en="Spectre Hood">Capuz Espectral</Name>, que cura, quase não serve aqui: a língua dele corta esse tipo de cura.
                  </p>
                ),
                weapons: (
                  <>
                    <p>
                      A <Name en="Nebula Blaze">Chama de Nébula</Name> persegue o alvo e acerta até fora da tela, mas tende a matar os olhos das mãos antes da testa. Pro olho da testa, o <Name en="Razorpine">Pinheiro Afiado</Name> e o <Name en="Blizzard Staff">Cajado da Nevasca</Name> deixam escolher.
                    </p>
                    <p>
                      O <Name en="Golden Shower">Chuveiro Dourado</Name> com a <Name en="Betsy's Wrath">Ira de Betsy</Name> zera a defesa do olho da testa. Os olhos tiram o efeito quando fecham: reaplica.
                    </p>
                  </>
                ),
                accessories: (
                  <p>
                    <Name en="Celestial Emblem">Emblema Celestial</Name> com a <Name en="Mana Cloak">Capa de Mana</Name>, e a <Name en="Mana Flower">Flor de Mana</Name> pra não ter que beber poção de mana na mão.
                  </p>
                ),
                extra: <p>Poção de regeneração de mana e do poder mágico, como nas <Termo en="Celestial Pillars">colunas</Termo>.</p>,
              },
              invocador: {
                armor: (
                  <p>
                    O conjunto tiki, com a <Name en="Tiki Mask">Máscara Tiki</Name>, pelo alcance do chicote. O <Name en="Valhalla Knight's Breastplate">Peitoral do Cavaleiro de Valhalla</Name> no lugar do peito, se precisar aguentar mais.
                  </p>
                ),
                weapons: (
                  <p>
                    Todos os lacaios no <Name en="Stardust Dragon Staff">Cajado do Dragão de Pó das Estrelas</Name>: ele persegue de mais longe que os outros, e nessa luta você passa o tempo correndo. O chicote é a <Name en="Constellation">Constelação</Name>, que também mata rápido os coágulos que voltam pra boca dele.
                  </p>
                ),
                accessories: (
                  <p>
                    <Name en="Papyrus Scarab">Escaravelho de Papiro</Name>, <Name en="Hercules Beetle">Besouro de Hércules</Name> e <Name en="Necromantic Scroll">Pergaminho do Necromancer</Name>, que somam.
                  </p>
                ),
                extra: <p>Sentinela quase não ajuda: ela fica parada e você não pode.</p>,
              },
            }}
          />
        ),
      },
      {
        id: "preparacao",
        title: "A arena e as poções",
        body: (
          <div className="space-y-6">
            <Text>
              <p>
                A arena dele é uma ponte comprida no céu: de 700 a 1.000 plataformas pra cada lado de onde ele vai nascer. Ele não vai embora enquanto alguém estiver vivo, então dá pra correr e se curar. Só não pode se afastar mais de 150 blocos: ele se teletransporta pra cima de você. Uma ponte de <Name en="Asphalt Block">Bloco de Asfalto</Name> deixa correr mais rápido, até da língua. Um <Name en="Minecart Track">Trilho de Vagoneta</Name> reto, com o <Name en="Minecart Upgrade Kit">Kit de Melhoria de Vagoneta</Name>, desvia de quase tudo.
              </p>
              <p>
                Constrói a casa da <Name en="Nurse">Enfermeira</Name> e a da <Name en="Dryad">Dríade</Name> perto da arena. Fogueira, Lanterna do Coração, <Name en="Star in a Bottle">Estrela na Garrafa</Name> pros magos, <Name en="Bast Statue">Estátua de Bastet</Name> e <Name en="Sunflower">Girassol</Name>. Tira as ilhas flutuantes do caminho, que bloqueiam o voo.
              </p>
              <p>
                Poções: a <Name en="Super Healing Potion">Poção de Super Cura</Name> (200 de vida; 4 de cura avançada e um fragmento de cada fazem 4), a <Name en="Gravitation Potion">Poção da Gravidade</Name>, as de resistência, pele de ferro, força-vital, regeneração, ira e raiva, a da sua classe e a melhor comida que tiver. Enquanto ele está vivo, nenhum inimigo nasce perto.
              </p>
            </Text>
            <Callout title="O raio atravessa parede">
              <p>
                O raio da testa para em bloco, mas, se não tem linha reta entre a cabeça e você, ele atravessa os blocos até te alcançar. Esconder atrás de uma parede inteira não funciona. Uma cobertura embaixo do olho com um buraco no meio, sim: a wiki mostra essa montagem.
              </p>
            </Callout>
          </div>
        ),
      },
      {
        id: "o-chefe",
        title: "O chefe",
        body: (
          <div className="space-y-8">
            <Boss
              name="Senhor da Lua"
              en="Moon Lord"
              rows={[
                { label: "Vida", value: "145.000 no total: 45.000 na cabeça, 25.000 em cada mão e 50.000 no coração" },
                { label: "Defesa", value: "50 na cabeça, 40 nas mãos e 70 no coração" },
                {
                  label: "Como invocar",
                  value: (
                    <>
                      Destruindo as quatro colunas (ele vem em 60 segundos) ou com o Símbolo Celestial, 12 fragmentos de cada no Manipulador Antigo (ele vem em 12 segundos). O símbolo funciona em qualquer mundo depois do Golem, menos durante os eventos lunares.
                    </>
                  ),
                },
                { label: "Quando aparece sozinho", value: "Só depois da quarta coluna. Por acaso, nunca." },
                {
                  label: "O que solta",
                  value: (
                    <>
                      Sempre a <Name en="Portal Gun">Pistola do Portal</Name>, 70 a 90 <Name en="Luminite">Luminita</Name>, 5 a 15 Poções de Super Cura, 1 de platina e duas armas diferentes entre dez: <Name en="Meowmere">Espada-gato</Name>, <Name en="Terrarian">Terrariano</Name>, <Name en="Star Wrath">Ira das Estrelas</Name>, <Name en="S.D.M.G.">M.G.E.</Name>, <Name en="Celebration Mk2">Comemoração v.2</Name>, <Name en="Last Prism">Último Prisma</Name>, <Name en="Lunar Flare">Chamas da Lua</Name>, <Name en="Rainbow Crystal Staff">Cajado de Cristal Arco-íris</Name>, <Name en="Lunar Portal Staff">Cajado do Portal da Lua</Name> e <Name en="Possession">Possessão</Name>. A <Name en="Meowmere Minecart">Vagoneta Espada-gato</Name> sai em 10%, a máscara 1 vez em 7 e o troféu em 10%.
                    </>
                  ),
                },
              ]}
            />
            <Clip scene="lua-luta">Na ponte de plataformas no céu: o olho da testa e os das mãos, contra a Espingarda do Vórtice.</Clip>
            <Figures
              items={[
                { label: "Cabeça", value: "45.000", note: "defesa 50" },
                { label: "Cada mão", value: "25.000", note: "defesa 40" },
                { label: "Coração", value: "50.000", note: "defesa 70, abre por último" },
                { label: "Total", value: "145.000", note: "no Clássico" },
              ]}
            />
            <Facts
              items={[
                {
                  title: "O olho da testa",
                  children: (
                    <>
                      <p>
                        Ele passa uns 14 segundos fechado a cada 20. Quando abre, atira dois <Name en="Phantasmal Bolt">Raios Fantasmagóricos</Name> e carrega, por 3 segundos, o <Name en="Phantasmal Deathray">Raio da Morte Fantasmagórico</Name>: um laser de até 150 blocos que varre 120 graus em 3 segundos, com 150 de dano. É o ataque pra desviar a qualquer custo.
                      </p>
                      <p>Dá pra fugir por cima dele, voando, ou ficando bem perto da cabeça e girando em volta do olho: perto da origem o raio anda mais devagar.</p>
                    </>
                  ),
                  source: [SENHOR, ESTRATEGIA],
                },
                {
                  title: "A língua",
                  children: (
                    <p>
                      Ele abre a boca e lança a <Name en="Moon Leech">Sanguessuga da Lua</Name> em todo mundo a até 187 blocos. Quem é pego fica com <Name en="Moon Bite">Mordida da Lua</Name> por 14 segundos, sem roubo de vida (as Facas Vampiro e o Capuz Espectral param de curar). Por pessoa pega, saem três <Name en="Moon Leech Clot">Coágulos do Sanguessuga da Lua</Name> de volta pra boca, e cada um que chega cura 1.000 de vida dele. Mata eles: perto da boca eles andam mais devagar.
                    </p>
                  ),
                  source: SENHOR,
                },
                {
                  title: "Os olhos das mãos",
                  children: (
                    <p>
                      Eles ficam abertos quase o tempo todo, num ciclo de 10 segundos: giram soltando 7 <Name en="Phantasmal Eye">Olhos Fantasmagóricos</Name>, que perseguem você por um segundo e meio, depois 6 <Name en="Phantasmal Sphere">Esferas Fantasmagóricas</Name> (80 de dano, atravessam blocos) e dois raios. O raio mira onde você vai estar daqui a um terço de segundo e trava a mira pouco antes de sair: mudar de direção na hora engana ele.
                    </p>
                  ),
                  source: SENHOR,
                },
                {
                  title: "Os olhos que ninguém mata",
                  children: (
                    <p>
                      Cada olho morto vira um <Name en="True Eye of Cthulhu">Verdadeiro Olho de Cthulhu</Name>, invencível, que voa por cima de você e repete os ataques: raios, esferas, olhos e o raio da morte, mais fino e sem atravessar blocos. Correndo rápido na horizontal dá pra sair do alcance do raio deles. Por isso o olho da testa vai primeiro: matar ele por último é aguentar dois olhos voadores por mais tempo.
                    </p>
                  ),
                  source: [SENHOR, ESTRATEGIA],
                },
              ]}
            />
            <Text>
              <p>
                Desde a 1.4.5.7, a luta é mais justa: os ataques avisam antes, o corpo dele e os olhos voadores não dão dano de contato, as esferas e o raio passam um instante sem dano quando nascem, e os olhos voadores atacam em turnos, sem se empilhar. Ele também é vulnerável a quase todo debuff, como Ichor e a <Name en="Betsy's Curse">Maldição de Betsy</Name>, que o olho limpa quando fecha.
              </p>
            </Text>
            <Callout title="No servidor">
              <p>
                No Clássico, a vida dele não aumenta com mais gente, e ele solta uma vez só. Ele ataca quem está mais perto, então dá pra revezar: um corre e segura, outro vai até a Enfermeira. Cuidado: se ele te seguir até ela, ela pode morrer. Desde a 1.4.5.7, o raio da testa escolhe o alvo mais cedo, justamente pra quem joga junto se organizar. O escuro em volta dele só pega quem está a até 130 blocos.
              </p>
            </Callout>
          </div>
        ),
      },
      {
        id: "depois",
        title: "O que vem depois",
        body: (
          <div className="space-y-6">
            <Text>
              <p>
                Com ele morto, a trilha acaba. O mundo ganha uma moldura na lista de mundos, e o jogo continua, com o que ele destrava.
              </p>
            </Text>
            <Facts
              items={[
                {
                  title: "As armaduras lunares",
                  children: (
                    <p>
                      A Luminita só sai dele. No Manipulador Antigo, 4 viram uma <Name en="Luminite Bar">Barra de Luminita</Name>, e cada classe tem a sua armadura: <Name en="Solar Flare">Chamas do Sol</Name> pro Guerreiro (78 de defesa no conjunto), <Name en="Vortex">Vórtice</Name>, <Name en="Nebula">Nébula</Name> e <Name en="Stardust">Pó das Estrelas</Name>. O elmo pede 8 barras e 10 fragmentos, o peito 16 e 20, as calças 12 e 15. Tudo de uma cor (armadura, asas, picareta e martelo-machado) são 68 barras: uns quatro Senhores da Lua no Clássico.
                    </p>
                  ),
                  source: [LUMINITA, MANIPULADOR, SOLAR],
                },
                {
                  title: "Lutar de novo",
                  children: <p>O Símbolo Celestial chama ele de novo em 12 segundos, com 12 fragmentos de cada. E agora o escudo das colunas cai com 50 inimigos, não 100.</p>,
                  source: [SIMBOLO, COLUNAS],
                },
                {
                  title: "A Zênite",
                  children: (
                    <p>
                      A espada mais forte do jogo junta dez: a <Name en="Terra Blade">Lâmina da Terra</Name>, a Espada-gato e a Ira das Estrelas (as duas dele), o <Name en="Influx Waver">Ondulador de Fluxo</Name>, a <Name en="The Horseman's Blade">Lâmina do Cavaleiro</Name>, a <Name en="Seedler">Espada Espinho</Name>, a <Name en="Starfury">Fúria das Estrelas</Name>, o <Name en="Bee Keeper">Apicultor</Name>, a <Name en="Enchanted Sword">Espada Encantada</Name> e a <Name en="Copper Shortsword">Espada Curta de Cobre</Name>, numa bigorna de mithril ou oricalco. Vira a <Name en="Zenith">Zênite</Name>.
                    </p>
                  ),
                  source: ZENITE,
                },
                {
                  title: "O resto que destrava",
                  children: (
                    <p>
                      A <Name en="Princess">Princesa</Name> passa a vender a caixinha de música dos créditos, e o <Name en="Steampunker">Steampunker</Name> soluções novas pro <Name en="Clentaminator">Limpaminador</Name>. No <Name en="Shimmer">Brilhante</Name> dá pra transformar itens no <Name en="Rod of Harmony">Bastão da Harmonia</Name>, no <Name en="Terraformer">Terraformador</Name> e no <Name en="Bottomless Shimmer Bucket">Balde de Brilhante Inesgotável</Name>.
                    </p>
                  ),
                  source: SENHOR,
                },
                {
                  title: "Os desvios",
                  children: <p>A conquista <Name en="Slayer of Worlds">Assassino de Mundos</Name> pede todos os chefes do jogo. Os que a trilha deixou de lado, como o Duque Peixe-dragão e a Imperatriz da Luz, continuam esperando.</p>,
                  source: [SENHOR, NOMES],
                },
              ]}
            />
          </div>
        ),
      },
      {
        id: "curiosidades",
        title: "Curiosidades",
        body: (
          <div className="space-y-8">
            <Facts
              items={[
                {
                  title: "Ele é o Cthulhu",
                  children: (
                    <>
                      <p>
                        Na história que a Re-Logic publicou em 2019, o Cthulhu chegou ao mundo pra dominar tudo e só foi parado pelas Dríades. Elas não conseguiram matar ele, mas arrancaram os olhos, parte do esqueleto e pedaços do cérebro, e ele fugiu pro lado escuro da Lua. Das Dríades, só uma sobrou. Os olhos do chefe se chamam Verdadeiro Olho de Cthulhu, e o Bestiário aceita “cthulhu” na busca por ele.
                      </p>
                      <p>No meio do desenvolvimento, o Cenx tinha dito que o último chefe não seria o Cthulhu.</p>
                    </>
                  ),
                  source: [LORE_FORUM, LORE, SENHOR],
                },
                {
                  title: "O último chefe ia ser a própria Lua",
                  children: <p>A primeira ideia era a Lua descendo sobre o mundo. O Cenx contou depois que a ideia foi descartada.</p>,
                  source: SENHOR,
                },
                {
                  title: "O jogo acabava no Esqueletron",
                  children: <p>No post dos 8 anos, a Re-Logic lembra que o Terraria começou como um jogo que terminava no Esqueletron, e cresceu até a luta contra o Senhor da Lua.</p>,
                  source: LORE_FORUM,
                },
                {
                  title: "Mais de um mês desenhando",
                  children: <p>Segundo o Cenx, fazer o desenho dele levou mais de um mês. Na 1.4.5.0, ele foi redesenhado, e a 1.4.5 também deu a ele a Possessão, um chicote novo.</p>,
                  source: [SENHOR, VERSAO, POSSESSAO],
                },
                {
                  title: "As pernas viraram item",
                  children: <p>O Redigit brincou que faria da metade de baixo dele um chefe se a comunidade juntasse 10.000 assinaturas e 15 dólares. Não fez, mas na 1.4.0.1 as pernas entraram como um item, as <Name en="Moon Lord Legs">Pernas do Senhor da Lua</Name>, achadas em baús de um mundo de semente secreta.</p>,
                  source: [SENHOR, NOMES],
                },
                {
                  title: "O coração continua batendo",
                  children: <p>É o único chefe com uma animação de morte só dele, e o coração segue batendo enquanto ele se desfaz.</p>,
                  source: SENHOR,
                },
                {
                  title: "A última página do Bestiário",
                  children: <p>É a última entrada, a única sem fundo nem filtro de bioma: só preto. Ela diz: “O mentor por trás de todos os horrores que recaem sobre o mundo, liberto de sua prisão lunar. Praticamente um deus, seu poder não tem limites.”</p>,
                  source: [SENHOR, NOMES],
                },
              ]}
            />
            <Quote
              by="Redigit, em 2022, citado pela wiki"
              href="https://terraria.wiki.gg/wiki/Lore"
              original="The only concrete lore is what you see in the game. The rest is up for the player to interpret how they wish."
            >
              A única lore concreta é o que você vê no jogo. O resto, cada jogador interpreta como quiser.
            </Quote>
          </div>
        ),
      },
    ],
    sources: [SENHOR, ESTRATEGIA, CLASSES, COLUNAS, SIMBOLO, LUMINITA, MANIPULADOR, SOLAR, ZENITE, POSSESSAO, SUPER_CURA, MULTIPLAYER, VERSAO, VERSAO_7, LORE, LORE_FORUM, NOMES],
  }
}
