import type { Guide } from "@/components/site/terraria/guia/guide"
import { Boss, Callout, Classes, Clip, Facts, Figures, Name, Steps, Termo, Text, type Source } from "@/components/site/terraria/guia/parts"

/**
 * The Temple and Golem, from the official wiki (terraria.wiki.gg, English, read 2026-12-06 with its 1.4.5 history
 * lines): Golem, the Jungle Temple, its power cell, altar, key and traps, the strategy and class-setup guides, the
 * armor sets, and the detours (Duke Fishron, the Empress of Light, the moons and Martian Madness). Every number is
 * Classic's. The Portuguese names are the game's own, from the wiki's copy of the game's pt-BR localization
 * (Module:GameText/db-pt.json): Lihzahrd is "Lagharto" there.
 */

const wiki = (page: string, label: string): Source => ({ label: `Terraria Wiki: ${label}`, href: `https://terraria.wiki.gg/wiki/${page}` })

const GOLEM = wiki("Golem", "Golem")
const TEMPLE = wiki("Jungle_Temple", "Jungle Temple")
const CELL = wiki("Lihzahrd_Power_Cell", "Lihzahrd Power Cell")
const ALTAR = wiki("Lihzahrd_Altar", "Lihzahrd Altar")
const TEMPLE_KEY = wiki("Temple_Key", "Temple Key")
const TRAPS = wiki("Traps", "Traps")
const STRATEGIES = wiki("Guide:Golem_strategies", "Guide: Golem strategies")
const SETUPS = wiki("Guide:Class_setups", "Guide: Class setups")
const TURTLE = wiki("Turtle_armor", "Turtle armor")
const BEETLE = wiki("Beetle_armor", "Beetle armor")
const SPECTRE = wiki("Spectre_armor", "Spectre armor")
const SHROOMITE = wiki("Shroomite_armor", "Shroomite armor")
const TIKI = wiki("Tiki_armor", "Tiki armor")
const PICKSAW = wiki("Picksaw", "Picksaw")
const MOBIUS = wiki("Mobius_Strip", "Mobius Strip")
const VULGAR = wiki("Vulgar_Display_of_Flower", "Vulgar Display of Flower")
const DESERT_TIGER = wiki("Biome_Chests", "Biome Chests")
const DEADLY_SPHERE = wiki("Deadly_Sphere_Staff", "Deadly Sphere Staff")
const MORNING_STAR = wiki("Morning_Star", "Morning Star")
const SNIPER = wiki("Sniper_Rifle", "Sniper Rifle")
const SPECTRE_STAFF = wiki("Spectre_Staff", "Spectre Staff")
const INFERNO_FORK = wiki("Inferno_Fork", "Inferno Fork")
const PALADINS_HAMMER = wiki("Paladin%27s_Hammer", "Paladin's Hammer")
const TERRA_BLADE = wiki("Terra_Blade", "Terra Blade")
const FLASK_OF_VENOM = wiki("Flask_of_Venom", "Flask of Venom")
const DUKE = wiki("Duke_Fishron", "Duke Fishron")
const TRUFFLE_WORM = wiki("Truffle_Worm", "Truffle Worm")
const EMPRESS = wiki("Empress_of_Light", "Empress of Light")
const LACEWING = wiki("Prismatic_Lacewing", "Prismatic Lacewing")
const PUMPKIN_MOON = wiki("Pumpkin_Moon", "Pumpkin Moon")
const FROST_MOON = wiki("Frost_Moon", "Frost Moon")
const MARTIAN = wiki("Martian_Madness", "Martian Madness")
const MULTIPLAYER = wiki("Multiplayer", "Multiplayer")
const EXPERT = wiki("Expert_Mode", "Expert Mode")
const PT_BR: Source = { label: "Texto do jogo em português (Module:GameText/db-pt.json)", href: "https://terraria.wiki.gg/wiki/Module:GameText/db-pt.json" }

export function golem(): Guide {
  return {
    lede: "A porta que só a Chave do Templo abre, o corredor de armadilhas, a bateria no altar e o chefe de pedra lá no fundo.",
    meta: [
      { label: "Vida no Clássico", value: "60.000 no total" },
      { label: "Onde", value: "o Templo, na Selva Subterrânea" },
      { label: "Destrava", value: "o Cultista e a Loucura de Marte" },
    ],
    summary: [
      {
        title: "Templo",
        items: [
          { en: "Jungle Temple", label: "Templo", note: "na Selva Subterrânea, procura nas bordas" },
          { en: "Clentaminator", label: "Limpaminador", note: "em volta, pra ele aparecer no mapa" },
          { en: "Lihzahrd Door", label: "Porta Lagharto", note: "num dos cantos de cima" },
          { en: "Temple Key", label: "Chave do Templo", note: "abre a porta pra sempre, pra todo mundo" },
        ],
      },
      {
        title: "Descer",
        items: [
          { en: "Dangersense Potion", label: "Instinto-perigo", note: "mostra armadilhas e placas" },
          { en: "Lihzahrd Pressure Plate", label: "Placas de Pressão", note: "só disparam com jogador" },
          { en: "Lihzahrd Chest", label: "Baú Lagharto", note: "uma bateria em cada" },
          { en: "Lihzahrd Power Cell", label: "Bateria Lagharto", note: "uma por luta: pega mais de uma" },
        ],
      },
      {
        title: "Arena",
        items: [
          { en: "Wood Platform", label: "Plataformas no alto", note: "25 a 30 blocos acima do chão" },
          { en: "Lihzahrd", label: "Lagharto e Cobra Voadora", note: "limpa antes, continuam nascendo" },
          { en: "Ironskin Potion", label: "Pele de Ferro", note: "e as outras poções da Plantera" },
          { en: "Frozen Shield", label: "Escudo Congelado", note: "segura o empurrão" },
        ],
      },
      {
        title: "Lutar",
        items: [
          { en: "Lihzahrd Altar", label: "Altar Lagharto", note: "com a bateria no inventário" },
          { label: "Quebra os punhos", note: "antes da segunda forma" },
          { en: "Fireball", label: "Bolas de Fogo", note: "quicam e deixam Em Chamas!" },
          { en: "Eye Beam", label: "Feixes de Olhos", note: "atravessam bloco" },
          { en: "Golem", label: "Cabeça, depois corpo", note: "o corpo zera e a cabeça explode" },
        ],
      },
      {
        title: "Ganhar",
        items: [
          { en: "Picksaw", label: "Picareta Serrada", note: "1 em 4: tijolos e altar" },
          { en: "Beetle Husk", label: "4 a 8 Cascos de Besouro", note: "pro conjunto de Besouro" },
          { en: "Stynger", label: "Uma de sete armas", note: "14,29% cada" },
          { en: "Lunatic Cultist", label: "Cultistas", note: "no Calabouço: a próxima fase" },
          { en: "Martian Probe", label: "Sonda de Marte", note: "começa a Loucura de Marte" },
        ],
      },
    ],
    sections: [
      {
        id: "o-que-fazer",
        title: "O que fazer",
        description: "Da Chave do Templo até o Golem no chão.",
        body: (
          <Steps
            items={[
              {
                title: "Acha o Templo",
                children: (
                  <p>
                    O <Name en="Jungle Temple">Templo</Name> é uma construção grande e fechada de <Name en="Lihzahrd Brick">Tijolo Lagharto</Name>, dentro da <Name en="Underground Jungle">Selva Subterrânea</Name>. A entrada é a <Name en="Lihzahrd Door">Porta Lagharto</Name>, num dos dois cantos de cima. Muito raramente ele nasce quase todo fora da selva, só com uma ponta encostando nela: se não achar, procura nas bordas. A wiki sugere borrifar com o <Name en="Clentaminator">Limpaminador</Name> em volta pra ele aparecer no mapa.
                  </p>
                ),
              },
              {
                title: "Abre a porta com a Chave do Templo",
                children: (
                  <p>
                    A <Name en="Temple Key">Chave do Templo</Name> é gasta, e a porta fica aberta pra sempre, pra todo mundo do mundo: no servidor, uma chave serve pra galera toda. Os tijolos do templo só quebram com a <Name en="Picksaw">Picareta Serrada</Name>, que o Golem solta, então o caminho é pela porta mesmo.
                  </p>
                ),
              },
              {
                title: "Desce pelo corredor de armadilhas",
                children: (
                  <p>
                    O corredor desce por várias salas até o altar. As armadilhas disparam nas <Name en="Lihzahrd Pressure Plate">Placas de Pressão Lagharto</Name>, que só reagem a jogador (os inimigos pisam à vontade). A <Name en="Dangersense Potion">Poção do Instinto-perigo</Name> mostra armadilhas, placas e os <Name en="Wooden Spike">Espetos de Madeira</Name>. Lá dentro moram o <Name en="Lihzahrd">Lagharto</Name> e a <Name en="Flying Snake">Cobra Voadora</Name>.
                  </p>
                ),
              },
              {
                title: "Junta Baterias Lagharto",
                children: (
                  <p>
                    Cada <Name en="Lihzahrd Chest">Baú Lagharto</Name> tem uma <Name en="Lihzahrd Power Cell">Bateria Lagharto</Name>, com certeza. O Lagharto e a Cobra Voadora também soltam uma em 50. Uma bateria é uma luta: pega mais de uma.
                  </p>
                ),
              },
              {
                title: "Prepara a sala do altar",
                children: <p>A última sala, lá no fundo, tem o <Name en="Lihzahrd Altar">Altar Lagharto</Name>. O que fazer nela está em “A arena e as poções”.</p>,
              },
              {
                title: "Usa a bateria no altar",
                children: <p>Com a bateria em qualquer lugar do inventário, é só interagir com o altar (não precisa segurar). Ela é gasta e o Golem aparece em cima do altar na hora.</p>,
              },
              {
                title: "Torce pela Picareta Serrada",
                children: <p>No Clássico ela cai em 1 de cada 4 lutas. Sem ela, nada de mexer nos tijolos nem levar o altar: vale lutar de novo.</p>,
              },
            ]}
          />
        ),
      },
      {
        id: "equipamento",
        title: "Equipamento por classe",
        description: "O que a Plantera abriu: o Calabouço novo, os baús de bioma, o eclipse e os moradores. Contra o Golem, a wiki põe o guerreiro na frente, pela defesa e pelo dano.",
        body: (
          <div className="space-y-6">
            <Classes
              id="golem"
              sets={{
                guerreiro: {
                  armor: (
                    <>
                      <p>
                        O conjunto de Tartaruga, ou a <Name en="Chlorophyte Mask">Máscara de Clorofita</Name> com o resto pra bater mais.
                      </p>
                      <p>
                        Depois do Golem vem o <Name en="Beetle armor">conjunto de Besouro</Name>: o de Tartaruga inteiro mais 18 <Name en="Beetle Husk">Cascos de Besouro</Name>, com dois peitorais. A <Name en="Beetle Scale Mail">Armadura de Malha de Besouro</Name> é a de ataque (+61 de defesa, e bater aumenta o dano); a <Name en="Beetle Shell">Concha de Besouro</Name> é a de defesa (+73, e até três besouros em volta que cortam 15% do dano cada).
                      </p>
                    </>
                  ),
                  weapons: (
                    <p>
                      <Name en="Terra Blade">Lâmina da Terra</Name>, que dá pra usar de longe e é ótima pra quebrar os punhos. <Name en="Scourge of the Corruptor">Tormento do Corruptor</Name> (Baú Corrompido), que se divide em três e persegue. <Name en="Vampire Knives">Facas Vampiro</Name> (Baú de <Termo en="The Crimson">Carmim</Termo>), que curam. <Name en="Paladin's Hammer">Martelo do Paladino</Name>, que o Paladino do Calabouço solta em 1 de 15.
                    </p>
                  ),
                  accessories: (
                    <p>
                      <Name en="Warrior Emblem">Emblema do Guerreiro</Name>, <Name en="Fire Gauntlet">Manopla de Fogo</Name> e <Name en="Mechanical Glove">Luva Mecânica</Name> juntas, <Name en="Berserker's Glove">Luva do Carcaju</Name>.
                    </p>
                  ),
                  extra: (
                    <p>
                      O <Name en="Flask of Venom">Frasco de Peçonha</Name>, novo depois da Plantera: a arma passa <Name en="Acid Venom">Peçonha Ácida</Name>. Ou o <Name en="Flask of Ichor">Frasco de Ichor</Name>.
                    </p>
                  ),
                },
                atirador: {
                  armor: (
                    <>
                      <p>
                        O <Name en="Shroomite armor">conjunto de Cogumelita</Name>: 54 <Name en="Shroomite Bar">Barras de Cogumelita</Name> (810 <Name en="Glowing Mushroom">Cogumelos Brilhantes</Name> e 270 de Clorofita), feitas com o <Name en="Autohammer">Martelo Automático</Name> da Trufa. A cabeça escolhe a munição: <Name en="Shroomite Headgear">Capacete</Name> pra arco e flecha, <Name en="Shroomite Mask">Máscara</Name> pra arma de fogo e bala, <Name en="Shroomite Helmet">Elmo</Name> pro resto.
                      </p>
                      <p>Parado, você fica quase invisível e os inimigos preferem outro alvo. Sozinho isso é difícil numa luta de chefe, mas no servidor, com alguém puxando o Golem, a wiki diz que vira a melhor armadura da fase.</p>
                    </>
                  ),
                  weapons: (
                    <p>
                      <Name en="Venus Magnum">Magnum de Vênus</Name> (da Plantera) com <Name en="Crystal Bullet">Projétil de Cristal</Name>. <Name en="Sniper Rifle">Fuzil de Precisão</Name>, que o <Name en="Skeleton Sniper">Esqueleto Sniper</Name> solta em 1 de 12, com <Name en="Chlorophyte Bullet">Projétil de Clorofita</Name>. <Name en="Piranha Gun">Pistola de Piranhas</Name> (Baú da Selva).
                    </p>
                  ),
                  accessories: (
                    <p>
                      <Name en="Ranger Emblem">Emblema do Vigia</Name> e asas.
                    </p>
                  ),
                  extra: (
                    <p>
                      <Name en="Ammo Box">Caixa de Munição</Name> e <Name en="Archery Potion">Poção do Arqueiro</Name> se for de arco.
                    </p>
                  ),
                },
                mago: {
                  armor: (
                    <>
                      <p>
                        O <Name en="Spectre armor">conjunto Espectral</Name>: 54 <Name en="Spectre Bar">Barras Espectrais</Name> (27 <Name en="Ectoplasm">Ectoplasma</Name> e 270 de Clorofita). São duas cabeças. A <Name en="Spectre Mask">Máscara Espectral</Name> é a de ataque: +25% de dano mágico e orbes que perseguem o inimigo. O <Name en="Spectre Hood">Capuz Espectral</Name> cura: cada golpe mágico solta orbes que devolvem 20% do dano em vida, mas o dano cai 25%.
                      </p>
                      <p>No servidor, o Capuz cura quem do seu time estiver com menos vida. A wiki sugere deixar o Capuz guardado e trocar quando a vida apertar.</p>
                    </>
                  ),
                  weapons: (
                    <p>
                      <Name en="Leaf Blower">Soprador de Folhas</Name> e <Name en="Wasp Gun">Pistola de Vespas</Name> (da Plantera), <Name en="Inferno Fork">Garfo do Inferno</Name> (o <Name en="Diabolist">Satanista</Name> solta em 1 de 20) e <Name en="Spectre Staff">Cajado dos Espectros</Name> (o <Name en="Ragged Caster">Mago em Trapos</Name>, também 1 de 20). De apoio, a <Name en="Rainbow Gun">Pistola de Arco-íris</Name> (Baú Consagrado).
                    </p>
                  ),
                  accessories: (
                    <p>
                      <Name en="Celestial Emblem">Emblema Celestial</Name>, <Name en="Sorcerer Emblem">Emblema do Feiticeiro</Name> e <Name en="Mana Cloak">Capa de Mana</Name>.
                    </p>
                  ),
                  extra: (
                    <p>
                      <Name en="Crystal Ball">Bola de Cristal</Name>, <Name en="Magic Power Potion">Poção do Poder Mágico</Name> e <Name en="Mana Regeneration Potion">Poção de Regeneração de Mana</Name>.
                    </p>
                  ),
                },
                invocador: {
                  armor: (
                    <p>
                      O <Name en="Tiki armor">conjunto Tiki</Name> (<Name en="Tiki Mask">Máscara</Name>, <Name en="Tiki Shirt">Camisa</Name> e <Name en="Tiki Pants">Calça Tiki</Name>), que o <Name en="Witch Doctor">Médico Bruxo</Name> vende depois da Plantera.
                    </p>
                  ),
                  weapons: (
                    <p>
                      <Name en="Desert Tiger Staff">Cajado do Tigre do Deserto</Name> (Baú do Deserto) com o chicote Vulgar Display of Flower (da Plantera): a wiki diz que essa dupla bate muito no Golem. O <Name en="Deadly Sphere Staff">Cajado da Esfera Mortal</Name>, das Esferas Mortais do eclipse (1 em 30), é um pouco mais fraco e mais fácil de achar. O chicote <Name en="Morning Star">Mangual</Name>, raro (1 em 200 nos ossos com armadura do Calabouço), brilha na segunda forma. De sentinela, o <Name en="Staff of the Frost Hydra">Cajado da Hidra Congelada</Name> (Baú de Gelo).
                    </p>
                  ),
                  accessories: (
                    <p>
                      <Name en="Summoner Emblem">Emblema do Invocador</Name> e asas.
                    </p>
                  ),
                  extra: (
                    <p>
                      <Name en="Summoning Potion">Poção de Invocação</Name> e <Name en="Bewitching Table">Mesa de Feitiçaria</Name>.
                    </p>
                  ),
                },
              }}
            />
          </div>
        ),
      },
      {
        id: "preparacao",
        title: "A arena e as poções",
        body: (
          <div className="space-y-6">
            <Text>
              <p>
                Na primeira luta não tem como mexer nos tijolos, então a arena é a sala do altar como ela veio. O Golem atravessa bloco quando perde você de vista, então parede não segura ele.
              </p>
            </Text>
            <Steps
              items={[
                { title: "Uma fileira de plataformas no alto", children: <p>O guia de estratégia da wiki manda pôr plataformas uns 25 a 30 blocos acima do chão: o Golem não pula tão alto, e o corpo para de cair em cima de você.</p> },
                { title: "Mais plataformas pra desviar", children: <p>As bolas de fogo quicam pela sala e os raios dos olhos atravessam bloco. Asas fazem muita diferença aqui.</p> },
                {
                  title: "Limpa os inimigos do templo",
                  children: <p>O Lagharto e a Cobra Voadora continuam nascendo no templo. Desde a 1.4.4 o Golem ocupa mais vagas de inimigo, e aparecem bem menos durante a luta.</p>,
                },
                {
                  title: "Deixa o altar onde está",
                  children: <p>Com a Picareta Serrada dá pra levar o altar pra qualquer lugar, mas fora da Selva Subterrânea o Golem fica furioso: pula mais rápido e atira os raios mais rápido.</p>,
                },
              ]}
            />
            <Text>
              <p>
                O Golem não sente <Name en="Poisoned">Envenenado</Name> nem <Name en="On Fire!">Em Chamas!</Name>: arma de veneno ou de fogo perde esse extra nele. Já as bolas de fogo dele deixam você Em Chamas! metade das vezes, de 5 a 7 segundos.
              </p>
              <p>
                As poções são as da Plantera: <Name en="Ironskin Potion">Pele de Ferro</Name>, <Name en="Endurance Potion">Resistência</Name>, <Name en="Regeneration Potion">Regeneração</Name>, <Name en="Lifeforce Potion">Força-vital</Name> e <Name en="Wrath Potion">Ira</Name> ou <Name en="Rage Potion">Raiva</Name>. O <Name en="Frozen Shield">Escudo Congelado</Name> segura o empurrão dos golpes.
              </p>
            </Text>
          </div>
        ),
      },
      {
        id: "o-chefe",
        title: "O chefe",
        body: (
          <div className="space-y-8">
            <Boss
              name="Golem"
              en="Golem"
              rows={[
                { label: "Vida", value: "60.000 no total: cabeça 25.000, corpo 15.000, cada punho 10.000." },
                { label: "Defesa", value: "Cabeça 20, corpo 26, punhos 28." },
                { label: "Como invocar", value: "Uma Bateria Lagharto no Altar Lagharto, na última sala do Templo, com a Plantera já derrotada." },
                { label: "Quando aparece sozinho", value: "Nunca." },
                {
                  label: "O que solta",
                  value: (
                    <>
                      <p>
                        4 a 8 Cascos de Besouro, sempre. Uma de sete, 14,29% cada: <Name en="Stynger">Ferroada</Name> (com 60 a 99 <Name en="Stynger Bolt">Ferrões Perfurantes</Name>), <Name en="Possessed Hatchet">Machadinha Possuída</Name>, <Name en="Sun Stone">Pedra do Sol</Name>, <Name en="Eye of the Golem">Olho do Golem</Name>, <Name en="Heat Ray">Raio de Calor</Name>, <Name en="Staff of Earth">Cajado da Terra</Name> e <Name en="Golem Fist">Punho de Golem</Name>.
                      </p>
                      <p>
                        E mais: Picareta Serrada (25%), <Name en="Mobius Strip">Fita de Möbius</Name> (16,67%, nova da 1.4.5), 5 a 15 Poções de Cura Avançada, a máscara (14,29%) e o troféu (10%).
                      </p>
                    </>
                  ),
                },
              ]}
            />
            <Clip scene="golem-luta">Na sala do altar como o mundo fez, com a fileira de plataformas no alto e tochas na parede: os punhos, as bolas de fogo e o corpo pulando.</Clip>
            <Figures
              items={[
                { label: "Corpo", value: "72", note: "encostar" },
                { label: "Punho", value: "59" },
                { label: "Bola de Fogo", value: "36", note: "48 com a cabeça abaixo da metade" },
                { label: "Raio dos olhos", value: "56", note: "48 a 58 na segunda forma" },
              ]}
            />
            <Text>
              <p>
                São quatro partes: a cabeça, o corpo e dois punhos. O corpo não toma dano até a cabeça cair, e os punhos não precisam morrer, como as mãos do Esqueletron. Mas um punho vivo na segunda forma soca mais vezes, então a wiki recomenda quebrar antes.
              </p>
              <p>
                <strong>Primeira forma.</strong> O corpo pula sem parar tentando cair em cima de você e, se perde você de vista, salta atravessando os blocos. Os punhos são lançados em correntes, atravessam bloco com alcance limitado e ficam laranja logo antes do soco. A cabeça cospe <Name en="Fireball">Bolas de Fogo</Name> que quicam. Abaixo da metade da vida dela (12.500), os olhos disparam <Name en="Eye Beam">Feixes de Olhos</Name> amarelos, que atravessam bloco, e tudo fica mais rápido.
              </p>
              <p>
                <strong>Segunda forma.</strong> Quando a cabeça zera, ela se solta, fica invencível e passa a voar em cima de você atravessando bloco, sempre com os dois raios. O alvo agora é o corpo, que pula cada vez mais rápido. Quanto menos vida ele tem, mais forte e mais rápido saem os raios, e eles ficam 50% mais fortes quando tem bloco entre você e a cabeça. O corpo é o que mata a luta: ele zera e a cabeça explode junto.
              </p>
            </Text>
            <Callout title="No servidor">
              Com mais gente no servidor, as bolas de fogo e os raios saem com intervalos ainda menores. A vida dele não aumenta: no Clássico, isso só acontece no Expert e no Mestre.
            </Callout>
          </div>
        ),
      },
      {
        id: "depois",
        title: "O que muda depois",
        body: (
          <Facts
            items={[
              {
                title: "Os cultistas chegam no Calabouço",
                children: (
                  <p>
                    Quatro cultistas aparecem na entrada do <Name en="Dungeon">Calabouço</Name>. Matar eles chama o <Name en="Lunatic Cultist">Cultista Lunático</Name>, a próxima fase. Pra isso o Esqueletron tem que ter morrido pelo menos uma vez, senão o <Name en="Old Man">Velho</Name> fica no lugar deles.
                  </p>
                ),
                source: GOLEM,
              },
              {
                title: "A Loucura de Marte pode começar",
                children: (
                  <p>
                    A <Name en="Martian Probe">Sonda de Marte</Name> começa a aparecer. Se ela te vê e foge, começa a <Name en="Martian Madness">Loucura de Marte</Name> (mais embaixo, nos desvios).
                  </p>
                ),
                source: [GOLEM, MARTIAN],
              },
              {
                title: "O templo é seu",
                children: <p>Com a Picareta Serrada, os tijolos e as armadilhas saem, e o altar vai pra onde você quiser. Os fios do templo, que antes nem apareciam, agora dá pra ver e cortar.</p>,
                source: [TEMPLE, PICKSAW],
              },
              {
                title: "O resto",
                children: (
                  <p>
                    O Exército do Ancião passa pro nível mais difícil, com a Betsy. O Steampunker vende as <Name en="Steampunk Wings">Asas Steampunk</Name>, e a <Name en="Party Girl">Garota da Festa</Name> vende a <Name en="Celebration">Comemoração</Name>. E o Casco de Besouro vira o conjunto de Besouro do guerreiro: com 4 a 8 por luta, são pelo menos três Golems pra fechar um conjunto.
                  </p>
                ),
                source: [GOLEM, BEETLE],
              },
            ]}
          />
        ),
      },
      {
        id: "desvios",
        title: "No caminho, se der",
        description: "Dois chefes que não seguram a trilha e soltam coisa muito boa. A wiki põe os dois no nível de depois do Golem.",
        body: (
          <div className="space-y-10">
            <div className="space-y-6">
              <Boss
                name="Duque Peixe-dragão"
                en="Duke Fishron"
                rows={[
                  { label: "Vida", value: "60.000. A segunda fase começa nos 30.000." },
                  { label: "Defesa", value: "50; 40 na segunda fase. Enfurecido, 100." },
                  {
                    label: "Como invocar",
                    value: (
                      <p>
                        Pescando no <Name en="Ocean">Oceano</Name> com um <Name en="Truffle Worm">Verme da Trufa</Name> de isca. O verme aparece no bioma de cogumelo brilhante subterrâneo, no <Termo en="Hardmode">hardmode</Termo>, e foge cavando quando você chega perto: pega rápido com o <Name en="Bug Net">Puçá</Name>.
                      </p>
                    ),
                  },
                  { label: "Quando aparece sozinho", value: "Nunca." },
                  {
                    label: "O que solta",
                    value: (
                      <p>
                        Uma de sete, 14,29% cada: <Name en="Bubble Gun">Arma de Bolhas</Name>, <Name en="Flairon">Mangual-Dragão</Name>, <Name en="Razorblade Typhoon">Tufão de Navalhas</Name>, <Name en="Tempest Staff">Cajado da Tempestade</Name>, <Name en="Tsunami">Tsunami</Name>, <Name en="Electric Eel">Enguia Elétrica</Name> e <Name en="Kraken">Kraken</Name> (os dois últimos, novos da 1.4.5). E as <Name en="Fishron Wings">Asas do Peixe-dragão</Name> (6,67%), 5 a 15 Poções de Cura Avançada, a máscara e o troféu.
                      </p>
                    ),
                  },
                ]}
              />
              <Clip scene="duque-luta">Sobre o oceano, numa plataforma de lado a lado com as pontas fechadas: as investidas, os tubarões e as bolhas. A câmera segue a luta.</Clip>
              <Text>
                <p>
                  Ele investe em você cinco vezes, atravessando bloco, e depois sopra 21 <Name en="Detonating Bubble">Bolhas Explosivas</Name> (morrem com um golpe) ou solta dois <Name en="Sharknado">Tornados de Tubarões</Name> que disparam <Name en="Sharkron">Tubarões-dragão</Name> em você. Na metade da vida ele escurece, investe três vezes de cada vez e troca o tornado por um Cthulunado bem maior, nascendo embaixo de você. A terceira fase, invisível, é só do Expert: no Clássico não tem.
                </p>
                <p>
                  As investidas miram onde você está, não onde vai estar: correr de lado, em zigue-zague, faz ele errar. Longe do oceano da superfície ele fica furioso, com dano e defesa em dobro. Faz uma plataforma em cima da água (ou toma a <Name en="Water Walking Potion">Poção para Andar Sobre a Água</Name>) e fecha as bordas pra ninguém sair sem querer.
                </p>
              </Text>
            </div>
            <div className="space-y-6">
              <Boss
                name="Imperatriz da Luz"
                en="Empress of Light"
                rows={[
                  { label: "Vida", value: "70.000. A segunda fase começa nos 35.000." },
                  { label: "Defesa", value: "50; 60 na segunda fase." },
                  {
                    label: "Como invocar",
                    value: (
                      <p>
                        Matando um <Name en="Prismatic Lacewing">Crisopídeo Prismático</Name>, a borboleta que aparece no <Termo en="The Hallow">Sagrado</Termo> da superfície entre 19h30 e 0h, depois da Plantera. Pega com o Puçá e solta no Sagrado quando estiver pronto: fora dele ela some quase na hora.
                      </p>
                    ),
                  },
                  { label: "Quando aparece sozinho", value: "Nunca. Mas qualquer crisopídeo que um jogador matar chama ela, até sem querer." },
                  {
                    label: "O que solta",
                    value: (
                      <p>
                        Uma de quatro, 25% cada: <Name en="Nightglow">Brilho Noturno</Name>, <Name en="Starlight">Estrelinha</Name>, <Name en="Kaleidoscope">Caleidoscópio</Name> e <Name en="Eventide">Poente</Name>. E as <Name en="Empress Wings">Asas da Imperatriz</Name> (6,67%), <Name en="Prismatic Dye">Tintura Prismática</Name> (3, em 25%), <Name en="Stellar Tune">Tom Estelar</Name> (2%) e o <Name en="Rainbow Cursor">Cursor de Arco-íris</Name> (5%). O <Name en="Terraprisma">Terraprisma</Name> só cai se todo o dano for de dia.
                      </p>
                    ),
                  },
                ]}
              />
              <Clip scene="imperatriz-luta">No Sagrado, à noite, nas fileiras de plataforma: os ataques de luz dela. A câmera segue a luta.</Clip>
              <Text>
                <p>
                  Ela é um “bullet hell”: <Name en="Prismatic Bolt">Disparos Prismáticos</Name> que perseguem você (uma curva fechada faz eles errarem), uma investida de lado, a <Name en="Sun Dance">Dança do Sol</Name> girando em volta dela, o <Name en="Everlasting Rainbow">Arco-íris Perene</Name> em espiral e as <Name en="Ethereal Lance">Lanças Etéreas</Name>, avisadas por feixes coloridos e que aparecem perto de você, esteja onde estiver. Na segunda fase a ordem muda e o intervalo entre os ataques encurta.
                </p>
                <p>
                  Luta de noite. De dia ela fica furiosa e qualquer ataque mata com um golpe, até no Clássico, e esquiva nenhuma salva. Se ela não levou dano nenhum de noite, ela vai embora às 19h19. No servidor, ela solta disparos e lanças a mais nos outros jogadores a até 150 blocos dela.
                </p>
              </Text>
            </div>
            <Facts
              items={[
                {
                  title: "Lua de Abóbora e Lua Congelada",
                  children: (
                    <p>
                      Dois eventos de 20 ondas, chamados de noite com o <Name en="Pumpkin Moon Medallion">Medalhão da Lua de Abóbora</Name> e o <Name en="Naughty Present">Presente dos Malcriados</Name>, que pedem material de depois da Plantera. Acabam às 4h30, chegando ou não na última onda, e nas últimas aparecem vários chefes juntos: a <Name en="Mourning Wood">Árvore da Morte</Name> e o <Name en="Pumpking">Reibóbora</Name> numa, o <Name en="Everscream">Everscream</Name>, o <Name en="Santa-NK1">Papai-Noel-NK1</Name> e a <Name en="Ice Queen">Rainha do Gelo</Name> na outra, que é a mais difícil.
                    </p>
                  ),
                  source: [PUMPKIN_MOON, FROST_MOON],
                },
                {
                  title: "Loucura de Marte",
                  children: (
                    <p>
                      Depois do Golem. Começa quando uma Sonda de Marte te vê e consegue fugir, se alguém no mundo tiver pelo menos 200 de vida. Os inimigos aparecem perto do ponto de nascimento e dos moradores, e acaba com 160 mortes mais 40 por jogador com 200 de vida ou mais: no servidor, quanto mais gente, mais longo. Depois de 30% do caminho aparece o <Name en="Martian Saucer">Disco Voador de Marte</Name>, que vale 10 mortes.
                    </p>
                  ),
                  source: MARTIAN,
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
          <Facts
            items={[
              {
                title: "No português, Lihzahrd é Lagharto",
                children: <p>A tradução oficial chama o povo do templo de Lagharto, com o “h” do original. A conquista do Golem é “Ídolo dos Laghartos”, e a descrição dele: “o ídolo de rosto de pedra da tribo dos laghartos”.</p>,
                source: PT_BR,
              },
              {
                title: "Um golem de verdade",
                children: <p>No folclore judaico, um golem é um ser criado inteiro de matéria sem vida, normalmente barro ou lama, e trazido à vida.</p>,
                source: GOLEM,
              },
              {
                title: "Quase dez metros",
                children: <p>Pela bússola e pelo medidor de profundidade do jogo, cada bloco tem 2 pés. Por essa conta o Golem teria uns 9,49 metros de altura, e só a cabeça, 4,83.</p>,
                source: GOLEM,
              },
              {
                title: "A cabeça vai se soltando",
                children: <p>Na primeira forma, quanto menos vida, mais frouxa a cabeça fica, quicando sozinha a cada pulo.</p>,
                source: GOLEM,
              },
              {
                title: "A cruz andina em cima do altar",
                children: <p>O símbolo que gira em cima do Altar Lagharto lembra muito a chakana, a cruz em degraus dos incas e de outros povos.</p>,
                source: ALTAR,
              },
              {
                title: "Lava machuca",
                children: <p>Ele é o único chefe, com a Geleia Rei, que toma dano de lava. Mas só o corpo, e só depois que a cabeça se solta.</p>,
                source: GOLEM,
              },
              {
                title: "O Duque nasceu de uma pegadinha",
                children: <p>O Duque Peixe-dragão começou numa piada de 1º de abril da Re-Logic, que anunciava um evento chamado “Aquarian Horde”. Só ele virou verdade.</p>,
                source: DUKE,
              },
              {
                title: "A Imperatriz veio do Touhou",
                children: <p>O Crowno confirmou que ela foi inspirada no Touhou Project e em outros jogos de bullet hell. Na produção, o Cenx chamava ela de “um bullet hell bonito”.</p>,
                source: EMPRESS,
              },
            ]}
          />
        ),
      },
    ],
    sources: [
      GOLEM,
      TEMPLE,
      CELL,
      ALTAR,
      TEMPLE_KEY,
      TRAPS,
      STRATEGIES,
      SETUPS,
      TURTLE,
      BEETLE,
      SPECTRE,
      SHROOMITE,
      TIKI,
      PICKSAW,
      MOBIUS,
      VULGAR,
      DESERT_TIGER,
      DEADLY_SPHERE,
      MORNING_STAR,
      SNIPER,
      SPECTRE_STAFF,
      INFERNO_FORK,
      PALADINS_HAMMER,
      TERRA_BLADE,
      FLASK_OF_VENOM,
      DUKE,
      TRUFFLE_WORM,
      EMPRESS,
      LACEWING,
      PUMPKIN_MOON,
      FROST_MOON,
      MARTIAN,
      MULTIPLAYER,
      EXPERT,
      PT_BR,
    ],
  }
}
