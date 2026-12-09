import type { Guide } from "@/components/site/terraria/guia/guide"
import { Boss, Callout, Classes, Clip, Facts, Name, Quote, Steps, Termo, Text, type Source } from "@/components/site/terraria/guia/parts"

/**
 * The Lunatic Cultist (the trail's "cultista" stage), from the official wiki (terraria.wiki.gg, which documents 1.4.5
 * and on) read on 2026-12-06. Names are the game's own Brazilian Portuguese, from the wiki's copy of the game's
 * localization (Module:GameText/db-pt.json): the Dungeon is "o Calabouço" there, the Mysterious Tablet "Placa
 * Misteriosa", and the Celestial Pillars "Colunas" (the Guide's own line says "essas Colunas"; "Pilar" is the
 * teleportation pylon). Numbers are Classic's.
 */

const wiki = (page: string, label = page): Source => ({ label: `Terraria Wiki: ${label}`, href: `https://terraria.wiki.gg/wiki/${page.replace(/ /g, "_")}` })

const CULTISTA = wiki("Lunatic Cultist")
const CULTISTAS = wiki("Cultists")
const ESTRATEGIA = wiki("Guide:Lunatic Cultist strategies")
const CLASSES = wiki("Guide:Class setups")
const EVENTOS = wiki("Lunar Events")
const MULTIPLAYER = wiki("Multiplayer")
const LORE = wiki("Lore")
const VERSAO = wiki("1.4.5", "1.4.5.0 (as mudanças da versão)")
const LORE_FORUM: Source = { label: "Re-Logic: Terraria 8th Anniversary Lore Event (fórum oficial, 2019)", href: "https://forums.terraria.org/index.php?threads/terraria-8th-anniversary-lore-event.79764/" }
const NOMES: Source = { label: "Texto do jogo em português (Module:GameText/db-pt.json)", href: "https://terraria.wiki.gg/wiki/Module:GameText/db-pt.json" }

export function cultista(): Guide {
  return {
    lede: "Quatro encapuzados na porta do Calabouço, um chefe pequeno que se multiplica e a luta que chama a Lua.",
    meta: [
      { label: "Passo", value: "Cultista Lunático" },
      { label: "Vida", value: "32.000" },
      { label: "Dificuldade", value: "Clássico" },
    ],
    summary: [
      {
        title: "Preparar",
        items: [
          { en: "Golem", label: "Golem", note: "derrubado, com o Esqueletron" },
          { en: "Endurance Potion", label: "Resistência", note: "com Pele de Ferro e Força-vital" },
          { en: "Obsidian Skin Potion", label: "Pele Obsidiana", note: "imune ao fogo das bolas de fogo" },
          { en: "Hunter Potion", label: "Caçador", note: "mostra o verdadeiro no ritual" },
          { en: "Rage Potion", label: "Raiva", note: "com a da Ira, pro dano" },
        ],
      },
      {
        title: "Arena",
        items: [
          { en: "Wood Platform", label: "Fileiras de plataforma", note: "na porta do Calabouço" },
          { en: "Campfire", label: "Fogueira", note: "perto, pra regenerar" },
          { en: "Heart Lantern", label: "Lanterna do Coração", note: "também perto" },
          { en: "Old Man", label: "Não tira o chão do Velho", note: "sem ele, os cultistas não aparecem" },
        ],
      },
      {
        title: "Invocar",
        items: [
          { en: "Lunatic Devotee", label: "2 Devotos Lunáticos", note: "rezam e nunca atacam" },
          { en: "Cultist Archer", label: "2 Arqueiros Cultistas", note: "flechas de 80 de dano" },
          { en: "Mysterious Tablet", label: "Placa Misteriosa", note: "quebra quando ele sobe" },
          { label: "Mata os quatro na entrada", note: "longe dela, o chefe não aparece" },
        ],
      },
      {
        title: "Lutar",
        items: [
          { label: "Fogo, gelo e raio", note: "o raio para em bloco" },
          { label: "No ritual, bate no verdadeiro", note: "olhos pontudos, não brilha" },
          { en: "Phantasm Dragon", label: "Dragão Fantasma", note: "nasce se você acerta uma cópia" },
          { en: "Ancient Light", label: "Luz Antiga", note: "abaixo da metade, 120 de dano" },
        ],
      },
      {
        title: "Ganhar",
        items: [
          { en: "Ancient Manipulator", label: "Manipulador Antigo", note: "sempre: a mesa dos fragmentos" },
          { en: "Greater Healing Potion", label: "Cura Avançada", note: "5 a 15 poções" },
          { en: "Magic Mirror", label: "Espelho Mágico", note: "volta pra casa antes de ser cercado" },
          { en: "Clothier", label: "Alfaiate", note: "vende as roupas de cultista" },
        ],
      },
    ],
    sections: [
      {
        id: "o-que-fazer",
        title: "O que fazer",
        body: (
          <div className="space-y-6">
            <Quote by="O Guia, no jogo, depois do Golem" original="There are some strange people in hoods loitering outside of the Dungeon. Maybe you should check it out?">
              Tem umas pessoas estranhas de capuz paradas na entrada do Calabouço. Que tal ir lá ver do que se trata?
            </Quote>
            <Steps
              items={[
                {
                  title: "Derruba o Golem",
                  children: (
                    <p>
                      Os cultistas só aparecem na porta do <Name en="Dungeon">Calabouço</Name> num mundo em que o Esqueletron e o Golem já caíram. E só quando não tem chefe vivo nem evento rolando, e ninguém está perto da entrada: se você fica parado lá esperando, eles não nascem.
                    </p>
                  ),
                },
                {
                  title: "Prepara tudo antes de encostar neles",
                  children: (
                    <p>
                      A morte do Cultista começa os eventos lunares na hora, e não tem como cancelar: eles só acabam com as quatro <Termo en="Celestial Pillars">colunas</Termo> destruídas. Arena, poções e um jeito rápido de atravessar o mapa ficam prontos antes, não depois.
                    </p>
                  ),
                },
                {
                  title: "Monta a arena na entrada do Calabouço",
                  children: (
                    <p>
                      Umas fileiras de plataformas bastam. Se a arena do Esqueletron ainda está lá, serve. Só não tira o chão da entrada, onde o <Name en="Old Man">Velho</Name> ficava: sem ele, os cultistas não aparecem.
                    </p>
                  ),
                },
                {
                  title: "Mata os quatro cultistas",
                  children: (
                    <>
                      <p>
                        São dois <Name en="Lunatic Devotee">Devotos Lunáticos</Name>, rezando em volta da <Name en="Mysterious Tablet">Placa Misteriosa</Name>, e dois <Name en="Cultist Archer">Arqueiros Cultistas</Name>. Ninguém ataca até alguém bater em um deles. Aí os arqueiros acordam e atiram flechas de 80 de dano. Os devotos nunca atacam.
                      </p>
                      <p>Mata os quatro perto da entrada. Se um arqueiro te seguir pra longe e morrer lá, o chefe não aparece.</p>
                    </>
                  ),
                },
                {
                  title: "Usa a entrada dele pra se posicionar",
                  children: (
                    <p>
                      Com os quatro mortos, o Cultista Lunático puxa a energia da placa, que se quebra, e sobe rindo de você. Nessa animação ele não toma dano. Depois ele se teletransporta pra cima de onde você estava e começa.
                    </p>
                  ),
                },
                {
                  title: "No ritual, bate só no verdadeiro",
                  children: <p>De tempos em tempos ele some e reaparece com cópias. Acertar o verdadeiro apaga as cópias. Como reconhecer está logo abaixo, em “O chefe”.</p>,
                },
                {
                  title: "Pega o Manipulador Antigo e olha o mapa",
                  children: (
                    <p>
                      Ele sempre solta o <Name en="Ancient Manipulator">Manipulador Antigo</Name>, a mesa onde os fragmentos e a Luminita viram equipamento. Abre o mapa: se uma coluna nasceu perto e o céu mudou de cor, pega o que caiu e volta pra casa com o <Name en="Magic Mirror">Espelho Mágico</Name> antes de ser cercado.
                    </p>
                  ),
                },
              ]}
            />
          </div>
        ),
      },
      {
        id: "equipamento",
        title: "Equipamento por classe",
        description: "O que dá pra ter depois do Golem, no Clássico. Ele é imune a quase todo debuff: dos frascos, só o de nanobôs funciona.",
        body: (
          <Classes
            id="cultista"
            sets={{
              guerreiro: {
                armor: (
                  <p>
                    O conjunto de besouro: <Name en="Beetle Helmet">Elmo de Besouro</Name> com a <Name en="Beetle Scale Mail">Armadura de Malha de Besouro</Name> pra bater mais, ou com a <Name en="Beetle Shell">Concha de Besouro</Name> se você apanha muito. Outra opção: <Name en="Hallowed Mask">Máscara Consagrada</Name>, <Name en="Valhalla Knight's Breastplate">Peitoral do Cavaleiro de Valhalla</Name> (regeneração) e <Name en="Valhalla Knight's Greaves">Grevas do Cavaleiro de Valhalla</Name>.
                  </p>
                ),
                weapons: (
                  <>
                    <p>
                      <Name en="Flying Dragon">Dragão Voador</Name>, <Name en="Terra Blade">Lâmina da Terra</Name> e <Name en="Influx Waver">Ondulador de Fluxo</Name>, o melhor contra um alvo só. O projétil grande da Lâmina da Terra pode acertar as cópias sem querer.
                    </p>
                    <p>
                      A <Name en="Starlight">Estrelinha</Name> dá mais dano ainda e pede ficar colado nele, onde os ataques são mais fáceis de desviar. O <Name en="Flairon">Mangual-Dragão</Name> tem projéteis teleguiados. As <Name en="Vampire Knives">Facas Vampiro</Name> curam quando a vida estiver baixa.
                    </p>
                  </>
                ),
                accessories: (
                  <p>
                    <Name en="Warrior Emblem">Emblema do Guerreiro</Name>, <Name en="Fire Gauntlet">Manopla de Fogo</Name>, <Name en="Mechanical Glove">Luva Mecânica</Name>, <Name en="Frozen Shield">Escudo Congelado</Name> e as peças de movimento da aba “E mais”.
                  </p>
                ),
                extra: (
                  <p>
                    Pra todo mundo: asas (as <Name en="Fishron Wings">Asas do Peixe-dragão</Name> são as melhores agora, as <Name en="Betsy's Wings">Asas de Betsy</Name> correm mais na horizontal), a <Name en="Frog Leg">Perna de Rã</Name>, que deixa qualquer asa mais rápida, e o <Name en="Master Ninja Gear">Equipamento de Mestre Ninja</Name>, com o dash. O <Name en="Flask of Nanites">Frasco de Nanobôs</Name> é o único frasco que funciona nele.
                  </p>
                ),
              },
              atirador: {
                armor: (
                  <p>
                    Um capacete de cogumelita, o <Name en="Shroomite Headgear">Capacete de Cogumelita</Name> pra arco ou a <Name en="Shroomite Mask">Máscara de Cogumelita</Name> pra arma de fogo, com o <Name en="Red Riding Dress">Vestido da Chapeuzinho Vermelho</Name> e as <Name en="Red Riding Leggings">Calças da Chapeuzinho Vermelho</Name>. O bônus do conjunto inteiro de cogumelita pede ficar parado, o que é difícil aqui. Se precisar aguentar mais, troca o vestido pelo Peitoral do Cavaleiro de Valhalla.
                  </p>
                ),
                weapons: (
                  <>
                    <p>
                      O <Name en="Xenopopper">Xenopopper</Name> com <Name en="Nano Bullet">Nanoprojétil</Name> é a melhor arma de fogo. A <Name en="Chain Gun">Metralhadora Giratória</Name> espalha muito: usa com <Name en="Chlorophyte Bullet">Projétil de Clorofita</Name>, que persegue o alvo.
                    </p>
                    <p>
                      O <Name en="Snowman Cannon">Canhão do Homem das Neves</Name> tem foguetes teleguiados e derruba rápido o dragão que ele invoca. <Name en="Eventide">Poente</Name> e <Name en="Tsunami">Tsunami</Name> são os melhores arcos, mas as flechas que caem podem acertar as cópias.
                    </p>
                  </>
                ),
                accessories: (
                  <p>
                    <Name en="Recon Scope">Luneta de Reconhecimento</Name> ou <Name en="Sniper Scope">Luneta de Precisão</Name> e <Name en="Ranger Emblem">Emblema do Vigia</Name>, com as asas e o Equipamento de Mestre Ninja.
                  </p>
                ),
                extra: (
                  <p>
                    <Name en="Archery Potion">Poção do Arqueiro</Name> e <Name en="Ammo Reservation Potion">Poção de Reserva de Munição</Name>.
                  </p>
                ),
              },
              mago: {
                armor: (
                  <p>
                    O conjunto espectral: a <Name en="Spectre Mask">Máscara Espectral</Name> pra dano e o <Name en="Spectre Hood">Capuz Espectral</Name> quando precisar se curar. A wiki sugere salvar os dois em equipamentos diferentes e trocar no meio da luta.
                  </p>
                ),
                weapons: (
                  <>
                    <p>
                      O <Name en="Nightglow">Brilho Noturno</Name> não precisa de mira. O <Name en="Razorblade Typhoon">Tufão de Navalhas</Name> é um pouco mais fraco e mata o dragão mais rápido. Teleguiados tiram só 75% do dano nele, e mesmo assim os dois valem, porque deixam você só desviando.
                    </p>
                    <p>
                      Com mira, o <Name en="Razorpine">Pinheiro Afiado</Name>, o <Name en="Blizzard Staff">Cajado da Nevasca</Name> e a <Name en="Betsy's Wrath">Ira de Betsy</Name> dão mais dano. O <Name en="Arc Surge">Surto em Arco</Name> é o melhor de todos, mas sai raramente do disco voador da <Name en="Martian Madness">Loucura de Marte</Name>.
                    </p>
                  </>
                ),
                accessories: (
                  <p>
                    <Name en="Celestial Emblem">Emblema Celestial</Name>, <Name en="Sorcerer Emblem">Emblema do Feiticeiro</Name> e <Name en="Mana Cloak">Capa de Mana</Name>, com as asas e o Equipamento de Mestre Ninja.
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
                    O conjunto assustador (<Name en="Spooky Helmet">Elmo Assustador</Name>, <Name en="Spooky Breastplate">Peitoral Assustador</Name>, <Name en="Spooky Leggings">Calças Assustadoras</Name>) dá mais dano. O tiki, com a <Name en="Tiki Mask">Máscara Tiki</Name>, dá mais defesa e alcance de chicote.
                  </p>
                ),
                weapons: (
                  <>
                    <p>
                      O <Name en="Terraprisma">Terraprisma</Name> é o melhor lacaio, mas sai da Imperatriz da Luz derrotada de dia. Sem ele, <Name en="Tempest Staff">Cajado da Tempestade</Name> ou <Name en="Xeno Staff">Xeno Cajado</Name>.
                    </p>
                    <p>
                      Chicotes: o <Name en="Kaleidoscope">Caleidoscópio</Name> é o melhor contra ele, a <Name en="Electric Eel">Enguia Elétrica</Name> contra o dragão, e a <Name en="Dark Harvest">Colheita Maldita</Name> se você não enfrentou a Imperatriz nem o Duque. O <Name en="Ballista Staff">Cajado da Balista</Name> é a melhor sentinela.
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
                    <Name en="Summoning Potion">Poção de Invocação</Name>. No ritual, os lacaios não miram o Cultista verdadeiro: é o chicote que acerta ele e apaga as cópias.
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
          <div className="space-y-6">
            <Text>
              <p>
                A luta é curta e a arena é simples: plataformas na porta do Calabouço, uma <Name en="Campfire">Fogueira</Name> e uma <Name en="Heart Lantern">Lanterna do Coração</Name> perto, pra regenerar. Muitos ataques dele param em bloco sólido, inclusive os raios e as bolas de fogo, então uma parede pra se esconder ajuda, se a sua arma atravessa blocos ou é um ioiô.
              </p>
              <p>
                De noite fica mais fácil achar o verdadeiro: as cópias brilham e ele não. Leva <Name en="Regeneration Potion">Poção de Regeneração</Name>, <Name en="Endurance Potion">Poção de Resistência</Name>, <Name en="Lifeforce Potion">Poção da Força-vital</Name>, <Name en="Ironskin Potion">Poção de Pele de Ferro</Name> e <Name en="Swiftness Potion">Poção de Velocidade</Name>. A <Name en="Obsidian Skin Potion">Poção de Pele Obsidiana</Name> deixa você imune ao fogo das bolas de fogo, e a <Name en="Hunter Potion">Poção do Caçador</Name> mostra quem é o verdadeiro no ritual. <Name en="Rage Potion">Poção da Raiva</Name> e <Name en="Wrath Potion">Poção da Ira</Name> aumentam o dano.
              </p>
            </Text>
            <Callout title="Guarda poção pro que vem depois">
              <p>Logo depois dele começam as colunas, e depois delas o Senhor da Lua. Vale gastar o melhor equipamento aqui, porque não tem pausa entre uma coisa e outra.</p>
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
              name="Cultista Lunático"
              en="Lunatic Cultist"
              rows={[
                { label: "Vida", value: "32.000" },
                { label: "Defesa", value: "42, que cai pra 27 quando a vida fica abaixo da metade (16.000)" },
                { label: "Como invocar", value: "Não tem item: ele aparece quando os quatro cultistas da porta do Calabouço morrem." },
                {
                  label: "Quando aparece sozinho",
                  value: "Os cultistas aparecem sozinhos depois do Golem. Se você perder ou fugir, eles voltam 12 minutos depois (12 horas do jogo), ou quando o mundo é fechado e aberto de novo.",
                },
                {
                  label: "O que solta",
                  value: (
                    <>
                      Sempre o Manipulador Antigo e 5 a 15 <Name en="Greater Healing Potion">Poções de Cura Avançada</Name>. A máscara dele sai 1 vez em 7, o troféu em 10%, e 10 de ouro. Nenhuma arma.
                    </>
                  ),
                },
              ]}
            />
            <Clip scene="cultista-luta">Na porta do Calabouço, com a arena do Esqueletron: os raios e as bolas de fogo dele.</Clip>
            <Text>
              <p>Entre um ataque e outro ele se teletransporta pra cima de você. A ordem é sempre a mesma:</p>
              <ul className="list-disc space-y-2 pl-5">
                <li>
                  <span className="font-medium">Bola de Fogo:</span> três bolas teleguiadas e rápidas, 60 de dano cada, que explodem e põem fogo em você.
                </li>
                <li>
                  <span className="font-medium">Névoa de Gelo:</span> uma bola de gelo que gira, atravessa blocos e solta seis estilhaços em hexágono, quatro vezes. 70 de dano.
                </li>
                <li>
                  <span className="font-medium">Esfera Relâmpago:</span> uma esfera em cima dele que solta 5 raios em você, um a cada meio segundo, 90 de dano. Ela só atira se tiver linha reta até você: atrás de um bloco, ela não acerta.
                </li>
                <li>
                  <span className="font-medium">O ritual:</span> ele some e aparece uma runa com ele e duas cópias em volta.
                </li>
              </ul>
              <p>
                O ciclo é bola de fogo, névoa de gelo, esfera, bola de fogo, névoa de gelo e ritual. Com menos da metade da vida entra a <Name en="Ancient Light">Luz Antiga</Name>: duas levas de cinco luzes que atravessam blocos e explodem em você, 120 de dano cada. Elas dá pra destruir.
              </p>
            </Text>
            <Facts
              items={[
                {
                  title: "O ritual e o truque das cópias",
                  children: (
                    <>
                      <p>
                        Se você acerta o verdadeiro, as cópias somem e nada nasce. Se acerta uma cópia, ou se passam 5 segundos sem ninguém apanhar, os três riem de você e nasce um <Name en="Phantasm Dragon">Dragão Fantasma</Name> no meio da runa (ou uma <Name en="Ancient Vision">Visão Antiga</Name>, se o dragão já estiver vivo). As cópias que sobram passam a seguir ele e atirar bolas de fogo de sombra, e voltam no ritual seguinte. Chegam a seis.
                      </p>
                      <p>Durante o ritual, a barra de vida dele some, e projéteis teleguiados e lacaios não miram o verdadeiro. A mira é sua.</p>
                    </>
                  ),
                  source: CULTISTA,
                },
                {
                  title: "Como saber quem é o verdadeiro",
                  children: (
                    <ul className="list-disc space-y-1 pl-5">
                      <li>Os olhos dele são pontudos e bravos. Os das cópias são redondos.</li>
                      <li>Ele tem uma linha no capuz. As cópias não.</li>
                      <li>As cópias brilham e ele não, o que aparece melhor de noite.</li>
                      <li>Quando o ritual começa, ele é o mais longe de você.</li>
                      <li>Passando o mouse em cima, a cópia mostra 10000/10000 de vida. Ele mostra a vida de verdade.</li>
                    </ul>
                  ),
                  source: CULTISTA,
                },
              ]}
            />
            <Callout title="No servidor">
              <p>
                No Clássico, a vida dos chefes não aumenta com mais gente jogando. A Esfera Relâmpago atira em todo mundo a até 125 blocos dela, e o Cultista mira todos os jogadores: a wiki avisa que, se alguém se afasta demais (com o Espelho Mágico, por exemplo), ele some. A gente combina antes que ninguém volta pra casa no meio da luta.
              </p>
            </Callout>
          </div>
        ),
      },
      {
        id: "depois",
        title: "O que muda depois",
        body: (
          <div className="space-y-6">
            <Text>
              <p>
                Quando ele morre, aparece “Uma invasão de criaturas celestiais!” e as quatro colunas surgem pelo mundo. Os eventos lunares não param até a última cair, e enquanto eles rolam não dá pra dormir nem ter Lua Sangrenta, goblins ou piratas.
              </p>
              <p>
                O Manipulador Antigo vai pra base: é nele que os fragmentos das colunas viram armas. E o <Name en="Clothier">Alfaiate</Name> começa a vender as roupas de cultista, a do sol de dia e a da lua de noite.
              </p>
            </Text>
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
                title: "Ele quer o Cthulhu de volta",
                children: (
                  <>
                    <p>
                      Na história que a Re-Logic publicou em 2019, o Cultista lidera um culto que quer reviver o Cthulhu e acabar com o mundo. Pra isso, sequestraram a <Name en="Mechanic">Mecânica</Name> e obrigaram ela a construir órgãos mecânicos pra ele: os chefes mecânicos. Faltava só o cérebro.
                    </p>
                    <p>O Bestiário do jogo diz o mesmo: “Um líder fanático determinado a causar o apocalipse ao reviver o grande Cthulhu por meio de esquemas ardilosos.”</p>
                  </>
                ),
                source: [LORE_FORUM, LORE, NOMES],
              },
              {
                title: "Os ataques dele são as quatro colunas",
                children: <p>O fogo lembra a Coluna do Sol, o raio a do Vórtice, o gelo os projéteis estranhos das armas mágicas de Nébula, e as cópias com o dragão o invocador de Pó das Estrelas. É um ensaio do que vem depois.</p>,
                source: CULTISTA,
              },
              {
                title: "O menor chefe do jogo",
                children: <p>É o menor de todos e o único sem mensagem de “acordou”. A máscara lembra a dos médicos da peste negra, nos séculos 16 e 17.</p>,
                source: CULTISTA,
              },
              {
                title: "Já se chamou Cultista Insano",
                children: <p>Uma conquista que nunca entrou no jogo chama ele de “Insane Cultist”. A conquista que entrou, Devoção Obsessiva, ainda chama ele de outro jeito: “Derrote o Cultista Antigo, líder fanático do culto do calabouço.”</p>,
                source: [CULTISTA, NOMES],
              },
              {
                title: "Uma bolsa que nunca cai",
                children: <p>Os arquivos do jogo têm uma bolsa de tesouro do Cultista, mas nenhuma dificuldade solta. Ele também é o único chefe fora de evento sem item exclusivo do Expert.</p>,
                source: CULTISTA,
              },
              {
                title: "Música nova na 1.4.5",
                children: <p>Até a 1.4.4 ele usava uma música de chefe genérica. Na 1.4.5.0 ganhou uma só dele, que toca assim que alguém bate num cultista, antes de o chefe existir. Ele é o único chefe cuja música começa antes dele.</p>,
                source: [VERSAO, CULTISTAS, CULTISTA],
              },
              {
                title: "Lunático vem da Lua",
                children: <p>A palavra vem da ideia antiga de que a Lua causava doenças da mente. Faz sentido pro chefe que abre os eventos lunares.</p>,
                source: CULTISTA,
              },
            ]}
          />
        ),
      },
    ],
    sources: [CULTISTA, CULTISTAS, ESTRATEGIA, CLASSES, EVENTOS, MULTIPLAYER, VERSAO, LORE, LORE_FORUM, NOMES],
  }
}
