import type { Guide } from "@/components/site/terraria/guia/guide"
import { Boss, Callout, Classes, Clip, Facts, Figures, Name, Photo, Steps, Termo, Text, type Source } from "@/components/site/terraria/guia/parts"

/**
 * Plantera's stage, from the official wiki (terraria.wiki.gg, English, read 2026-12-06 with its 1.4.5 history lines):
 * Plantera, Plantera's Bulb, Chlorophyte Ore, Life Fruit, the strategy and class-setup guides, the Dungeon and the Biome
 * Keys. Every number is Classic's. The Portuguese names are the game's own, from the wiki's copy of the game's pt-BR
 * localization (Module:GameText/db-pt.json); "Vulgar Display of Flower" has no Portuguese there and keeps its English.
 */

const wiki = (page: string, label: string): Source => ({ label: `Terraria Wiki: ${label}`, href: `https://terraria.wiki.gg/wiki/${page}` })

const PLANTERA = wiki("Plantera", "Plantera")
const BULB = wiki("Plantera%27s_Bulb", "Plantera's Bulb")
const CHLOROPHYTE = wiki("Chlorophyte_Ore", "Chlorophyte Ore")
const LIFE_FRUIT = wiki("Life_Fruit", "Life Fruit")
const STRATEGIES = wiki("Guide:Plantera_strategies", "Guide: Plantera strategies")
const SETUPS = wiki("Guide:Class_setups", "Guide: Class setups")
const TURTLE = wiki("Turtle_armor", "Turtle armor")
const DUNGEON = wiki("Dungeon", "Dungeon")
const BIOME_KEYS = wiki("Biome_Keys", "Biome Keys")
const BIOME_CHESTS = wiki("Biome_Chests", "Biome Chests")
const TEMPLE_KEY = wiki("Temple_Key", "Temple Key")
const MULTIPLAYER = wiki("Multiplayer", "Multiplayer")
const EXPERT = wiki("Expert_Mode", "Expert Mode")
const BAGS = wiki("Treasure_Bags", "Treasure Bags")
const VULGAR = wiki("Vulgar_Display_of_Flower", "Vulgar Display of Flower")
const BLADE_STAFF = wiki("Blade_Staff", "Blade Staff")
const FIRECRACKER = wiki("Firecracker", "Firecracker")
const DURENDAL = wiki("Durendal", "Durendal")
const VENOM_STAFF = wiki("Venom_Staff", "Venom Staff")
const CHLOROPHYTE_BULLET = wiki("Chlorophyte_Bullet", "Chlorophyte Bullet")
const PT_BR: Source = { label: "Texto do jogo em português (Module:GameText/db-pt.json)", href: "https://terraria.wiki.gg/wiki/Module:GameText/db-pt.json" }

export function plantera(): Guide {
  return {
    lede: "O bulbo rosa na Selva Subterrânea, a Fruta da Vida até os 500 de vida, a arena e tudo que a Plantera destrava quando cai.",
    meta: [
      { label: "Vida no Clássico", value: "30.000" },
      { label: "Onde", value: "Selva Subterrânea" },
      { label: "Destrava", value: "o Templo" },
    ],
    summary: [
      {
        title: "Preparar",
        items: [
          { en: "Pickaxe Axe", label: "Machado Picareta", note: "ou o Drax, pra minerar Clorofita" },
          { en: "Chlorophyte Ore", label: "Clorofita", note: "5 por barra, junta bastante" },
          { en: "Life Fruit", label: "Fruta da Vida", note: "+5 cada, 20 até os 500" },
          { en: "Aegis Fruit", label: "Fruta Aegis", note: "a primeira, no Shimmer: 4 de defesa" },
        ],
      },
      {
        title: "Arena",
        items: [
          { en: "Underground Jungle", label: "Na Selva Subterrânea", note: "fora dela ela fica furiosa" },
          { label: "Sem paredes de fundo", note: "tira com o martelo" },
          { en: "Living Fire Block", label: "Bloco de Fogo Vivo", note: "no lugar das tochas" },
          { en: "Gravitation Potion", label: "Poção da Gravidade", note: "ou um buraco fundo pras bolas" },
          { en: "Bed", label: "Corredor com Cama", note: "e o Espelho Mágico pra fugir" },
          { en: "Inferno Potion", label: "Infernal", note: "queima os esporos" },
        ],
      },
      {
        title: "Bulbo",
        items: [
          { en: "Plantera's Bulb", label: "Bulbo da Plantera", note: "flor rosa, rosa no minimapa" },
          { label: "Quebra de perto", note: "a uns 25 blocos, já pronto" },
        ],
      },
      {
        title: "Lutar",
        items: [
          { en: "Seed", label: "Sementes", note: "na primeira forma, dá a volta nela" },
          { en: "Plantera's Tentacle", label: "Tentáculos", note: "na segunda forma, não voltam" },
          { en: "Spore", label: "Esporos", note: "morrem com um golpe" },
          { label: "Mantém distância", note: "na segunda ela corre atrás" },
        ],
      },
      {
        title: "Ganhar",
        items: [
          { en: "Temple Key", label: "Chave do Templo", note: "sempre: abre o Templo" },
          { en: "Grenade Launcher", label: "Lança-granadas", note: "sempre na primeira, depois 1 de 8 armas" },
          { en: "Pygmy Staff", label: "Cajado Pigmeu", note: "25%" },
          { en: "Dungeon", label: "Calabouço", note: "inimigos novos e Ectoplasma" },
          { en: "Jungle Key", label: "Chaves de Bioma", note: "abrem os baús do Calabouço" },
        ],
      },
    ],
    sections: [
      {
        id: "o-que-fazer",
        title: "O que fazer",
        description: "Na ordem, do terceiro chefe mecânico até a Chave do Templo na mão.",
        body: (
          <Steps
            items={[
              {
                title: "Minera Clorofita",
                children: (
                  <p>
                    Depois dos três mecânicos, o <Name en="Chlorophyte Ore">Minério de Clorofita</Name> nasce sozinho na lama da <Name en="Underground Jungle">Selva Subterrânea</Name>, da metade de baixo da camada subterrânea pra baixo, e vai se espalhando. Só sai com o <Name en="Pickaxe Axe">Machado Picareta</Name> ou o <Name en="Drax">Drax</Name>, e explosivo não quebra. São 5 minérios por <Name en="Chlorophyte Bar">Barra de Clorofita</Name>, na <Name en="Adamantite Forge">Forja de Adamantina</Name> ou na <Name en="Titanium Forge">Forja de Titânio</Name>. Junta bastante: ela é a base da armadura desta fase e da próxima.
                  </p>
                ),
              },
              {
                title: "Come Fruta da Vida até os 500",
                children: (
                  <p>
                    A <Name en="Life Fruit">Fruta da Vida</Name> cresce na grama da selva, do subterrâneo pra baixo, depois de qualquer chefe mecânico. Ela só funciona depois dos 400 de vida dos <Name en="Life Crystal">Cristais da Vida</Name>, e cada uma dá +5. São 20 frutas até 500. A <Name en="Spelunker Potion">Poção do Espeleólogo</Name> faz ela brilhar, e no <Name en="Metal Detector">Detector de Metal</Name> ela é o item de maior valor.
                  </p>
                ),
              },
              {
                title: "Monta a arena perto de onde os bulbos nascem",
                children: <p>Na própria Selva Subterrânea, que fora dela a Plantera fica furiosa. O como está em “A arena e as poções”, logo abaixo.</p>,
              },
              {
                title: "Acha o bulbo",
                children: (
                  <p>
                    Quando o terceiro mecânico cai, o jogo avisa: “A selva está cada vez mais inquieta...”. Desde a 1.4.4 um <Name en="Plantera's Bulb">Bulbo da Plantera</Name> nasce na hora, e depois vem um de cada vez, com cerca de meio dia do jogo entre um e outro. O bulbo é uma flor rosa que brilha fraco no escuro, aparece rosa no minimapa nas áreas já exploradas e tem o nome escrito quando você passa o mouse em cima no mapa. O Detector de Metal não acha bulbo.
                  </p>
                ),
              },
              {
                title: "Quebra o bulbo e luta",
                children: <p>Com a picareta, de perto: ela só nasce se tiver alguém a uns 25 blocos do bulbo. Ela costuma aparecer fora da tela, então já quebra pronto.</p>,
              },
              {
                title: "Pega a Chave do Templo",
                children: (
                  <p>
                    A <Name en="Temple Key">Chave do Templo</Name> cai sempre. Ela abre a porta do <Name en="Jungle Temple">Templo</Name>, a próxima fase.
                  </p>
                ),
              },
            ]}
          />
        ),
      },
      {
        id: "equipamento",
        title: "Equipamento por classe",
        description: "O que dá pra ter antes da Plantera. Mago, atirador e invocador lutam melhor contra ela; o guerreiro sofre mais, sem alcance e sem nada que segure os tentáculos.",
        body: (
          <div className="space-y-6">
            <Classes
              id="plantera"
              sets={{
                guerreiro: {
                  armor: (
                    <>
                      <p>
                        O conjunto de Tartaruga: <Name en="Turtle Helmet">Elmo de Tartaruga</Name>, <Name en="Turtle Scale Mail">Armadura de Malha de Tartaruga</Name> e <Name en="Turtle Leggings">Calças de Tartaruga</Name>. É a que mais defende agora (+65 de defesa e 15% de redução de dano no conjunto), devolve o dano de quem encosta e pede 3 <Name en="Turtle Shell">Cascos de Tartaruga</Name>, das <Name en="Giant Tortoise">Tartarugas Gigantes</Name> da selva.
                      </p>
                      <p>
                        Pra bater mais forte, a <Name en="Chlorophyte Mask">Máscara de Clorofita</Name> com o resto da Clorofita.
                      </p>
                    </>
                  ),
                  weapons: (
                    <p>
                      <Name en="True Excalibur">Verdadeira Excalibur</Name> e <Name en="Chlorophyte Claymore">Claymore de Clorofita</Name>, que alcançam longe e atravessam os tentáculos. A <Name en="Death Sickle">Foice da Morte</Name> também rasga ela e os tentáculos. A <Name en="True Night's Edge">Verdadeira Lâmina da Noite</Name> bate mais, mas os tentáculos da segunda forma seguram o golpe.
                    </p>
                  ),
                  accessories: (
                    <p>
                      <Name en="Warrior Emblem">Emblema do Guerreiro</Name>, <Name en="Fire Gauntlet">Manopla de Fogo</Name> (ou a <Name en="Mechanical Glove">Luva Mecânica</Name>, que vem antes dela) e <Name en="Berserker's Glove">Luva do Carcaju</Name>.
                    </p>
                  ),
                  extra: (
                    <p>
                      <Name en="Flask of Ichor">Frasco de Ichor</Name> num mundo de <Termo en="The Crimson">Carmim</Termo>, <Name en="Flask of Cursed Flames">Frasco de Chamas Amaldiçoadas</Name> num de <Termo en="The Corruption">Corrupção</Termo>, a <Name en="Sharpening Station">Estação de Afiar</Name> e <Name en="Ale">Cerveja</Name>. Num servidor, a Tartaruga ainda puxa a atenção dos inimigos pra você e alivia quem está atrás.
                    </p>
                  ),
                },
                atirador: {
                  armor: (
                    <p>
                      O conjunto de Clorofita com o <Name en="Chlorophyte Helmet">Elmo de Clorofita</Name>, ou o Consagrado com o <Name en="Hallowed Helmet">Elmo Consagrado</Name>, que dá a <Name en="Holy Protection">Proteção Divina</Name> (uma esquiva).
                    </p>
                  ),
                  weapons: (
                    <p>
                      <Name en="Megashark">Megatubarão</Name> com <Name en="Crystal Bullet">Projétil de Cristal</Name>, <Name en="Chlorophyte Shotbow">Besta de Clorofita</Name> com <Name en="Holy Arrow">Flecha Consagrada</Name> e o <Name en="Flamethrower">Lança-chamas</Name>, que atravessa os tentáculos da segunda forma. Numa arena alta, o <Name en="Daedalus Stormbow">Arco Tempestuoso de Dédalo</Name> com <Name en="Chlorophyte Arrow">Flecha de Clorofita</Name>. O <Name en="Chlorophyte Bullet">Projétil de Clorofita</Name> persegue o inimigo mais perto.
                    </p>
                  ),
                  accessories: (
                    <p>
                      <Name en="Ranger Emblem">Emblema do Vigia</Name> e um emblema genérico. Asas antes de tudo.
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
                    <p>
                      O conjunto de Clorofita com o <Name en="Chlorophyte Headgear">Capacete de Clorofita</Name>, ou o Consagrado com o <Name en="Hallowed Headgear">Capacete Consagrado</Name>.
                    </p>
                  ),
                  weapons: (
                    <p>
                      <Name en="Venom Staff">Cajado Peçonhento</Name>, que solta várias presas que atravessam quatro inimigos e aplicam <Name en="Acid Venom">Peçonha Ácida</Name>: bom pra limpar os tentáculos. <Name en="Rainbow Rod">Bastão de Arco-íris</Name>, que persegue e atravessa. <Name en="Magical Harp">Harpa Mágica</Name> pra segunda forma.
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
                      O Consagrado com o <Name en="Hallowed Hood">Capuz Consagrado</Name>, o de Clorofita com o <Name en="Chlorophyte Visor">Visor de clorofita</Name>, ou o de Aranha (<Name en="Spider Mask">Máscara</Name>, <Name en="Spider Breastplate">Peitoral</Name> e <Name en="Spider Greaves">Grevas de Aranha</Name>), que bate um pouco mais que o Consagrado.
                    </p>
                  ),
                  weapons: (
                    <p>
                      <Name en="Optic Staff">Cajado Ótico</Name>, sozinho ou com três aranhas do <Name en="Spider Staff">Cajado de Aranha</Name>. O <Name en="Blade Staff">Cajado com Lâminas</Name>, que a <Name en="Queen Slime">Geleia Rainha</Name> solta em 1 de 4 lutas, pede chicote. Chicotes: <Name en="Durendal">Durindana</Name> e <Name en="Firecracker">Fogo de Artifício</Name>, que a Parede de Carne solta em 1 de 4 lutas.
                    </p>
                  ),
                  accessories: (
                    <p>
                      <Name en="Summoner Emblem">Emblema do Invocador</Name> e asas.
                    </p>
                  ),
                  extra: (
                    <p>
                      <Name en="Summoning Potion">Poção de Invocação</Name> e <Name en="Bewitching Table">Mesa de Feitiçaria</Name>. O Frasco de Ichor também vale pro chicote.
                    </p>
                  ),
                },
              }}
            />
            <Callout title="Pra todo mundo">
              Asas pra desviar, e a vida em 500. A wiki sugere transformar a primeira Fruta da Vida em <Name en="Aegis Fruit">Fruta Aegis</Name>, mergulhando ela no Shimmer: os 4 de defesa valem mais que 5 de vida.
            </Callout>
          </div>
        ),
      },
      {
        id: "preparacao",
        title: "A arena e as poções",
        body: (
          <div className="space-y-6">
            <Photo
              scene="plantera-arena"
              marks={[
                { x: 116, y: 20, label: <>O <Name en="Living Fire Block">Bloco de Fogo Vivo</Name> no teto, nas paredes e no chão, no lugar das tochas</> },
                { x: 276, y: 124, label: "Fileiras de plataforma pra dar a volta nela" },
                { x: 276, y: 268, label: "Um buraco fundo embaixo, pras bolas de espinho" },
                { x: 636, y: 196, label: "O corredor pra fugir na segunda forma" },
                { x: 774, y: 206, label: <>A <Name en="Bed">Cama</Name> no fim dele</> },
              ]}
            >
              A arena desta seção montada no jogo, na Selva Subterrânea e sem parede de fundo.
            </Photo>
            <Text>
              <p>
                A luta tem que ser na Selva Subterrânea. Se quem ela está mirando sai do bioma, a Plantera fica furiosa: dano em dobro, defesa em dobro (o quádruplo na segunda forma), mais rápida e vindo direto em você. Um pedaço de <Termo en="The Hallow">Sagrado</Termo>, Corrupção ou Carmim no meio não estraga, desde que tenha pelo menos 140 blocos de grama da selva, colmeia ou tijolo do templo por perto.
              </p>
              <p>
                Por isso, não cava grande e vazio demais: tirando lama demais, o lugar vira caverna comum e ela enfurece. O guia de estratégia da wiki sugere uma arena comprida e estreita, ou alargar uma caverna da selva e deixar a grama crescer de volta.
              </p>
            </Text>
            <Steps
              items={[
                { title: "Tira as paredes de fundo com o martelo", children: <p>Na segunda forma ela também se agarra em parede de fundo. Sem parede, ela se mexe bem menos.</p> },
                {
                  title: "Ilumina com Bloco de Fogo Vivo",
                  children: (
                    <p>
                      O <Name en="Living Fire Block">Bloco de Fogo Vivo</Name> substitui as tochas, e ela não consegue se agarrar nele.
                    </p>
                  ),
                },
                {
                  title: "Deixa espaço embaixo pras bolas de espinho",
                  children: (
                    <p>
                      As bolas caem com a gravidade e quicam. Uma arena com um buraco fundo embaixo deixa elas lá longe. A <Name en="Gravitation Potion">Poção da Gravidade</Name> também resolve.
                    </p>
                  ),
                },
                {
                  title: "Plataformas pra circular",
                  children: <p>Na primeira forma as sementes vão em linha reta, então dar a volta nela funciona muito bem.</p>,
                },
                {
                  title: "Um corredor pra fugir na segunda forma",
                  children: (
                    <p>
                      Um túnel comprido, com uma <Name en="Bed">Cama</Name> no fim e o <Name en="Magic Mirror">Espelho Mágico</Name> pra chegar nela, ou um <Name en="Teleporter">Teletransportador</Name> com placa de pressão em cada ponta. Comprido demais, ela some: a wiki viu acontecer num corredor de 200 blocos.
                    </p>
                  ),
                },
              ]}
            />
            <Text>
              <p>
                As poções: <Name en="Ironskin Potion">Pele de Ferro</Name>, <Name en="Endurance Potion">Resistência</Name>, <Name en="Regeneration Potion">Regeneração</Name>, <Name en="Lifeforce Potion">Força-vital</Name>, <Name en="Wrath Potion">Ira</Name> ou <Name en="Rage Potion">Raiva</Name>, e a <Name en="Inferno Potion">Infernal</Name>, que queima os esporos antes de chegarem em você. Comida pra ficar alimentado também conta.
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
              name="Plantera"
              en="Plantera"
              rows={[
                { label: "Vida", value: "30.000. A segunda forma começa nos 15.000." },
                { label: "Defesa", value: "36 na primeira forma, 10 na segunda." },
                { label: "Como invocar", value: "Quebrando um Bulbo da Plantera na Selva Subterrânea, depois dos três chefes mecânicos." },
                { label: "Quando aparece sozinho", value: "Nunca. Os bulbos é que nascem sozinhos, um de cada vez, e voltam a nascer depois de quebrados: dá pra lutar quantas vezes quiser." },
                {
                  label: "O que solta",
                  value: (
                    <>
                      <p>
                        A Chave do Templo, sempre. Uma de oito armas, 12,5% cada: <Name en="Grenade Launcher">Lança-granadas</Name> (com 50 a 149 <Name en="Rocket I">Foguetes I</Name>), <Name en="Venus Magnum">Magnum de Vênus</Name>, <Name en="Nettle Burst">Explosão de Urtiga</Name>, <Name en="Leaf Blower">Soprador de Folhas</Name>, <Name en="Flower Pow">Poder das Flores</Name>, <Name en="Wasp Gun">Pistola de Vespas</Name>, <Name en="Seedler">Espada Espinho</Name> e o chicote Vulgar Display of Flower, novo da 1.4.5. Na primeira vez num mundo Clássico, sai sempre o Lança-granadas.
                      </p>
                      <p>
                        E mais: <Name en="Pygmy Staff">Cajado Pigmeu</Name> (25%), <Name en="Thorn Hook">Gancho dos Espinhos</Name> (10%), <Name en="Seedling">Muda</Name> (5%), <Name en="The Axe">O Machado</Name> (2%), 5 a 15 <Name en="Greater Healing Potion">Poções de Cura Avançada</Name>, a máscara (14,29%) e o troféu (10%).
                      </p>
                    </>
                  ),
                },
              ]}
            />
            <Clip scene="plantera-luta">A primeira forma na arena desta página, presa nos ganchos e atirando sementes.</Clip>
            <Figures
              items={[
                { label: "Encostar", value: "50", note: "70 na segunda forma" },
                { label: "Semente", value: "44" },
                { label: "Semente Envenenada", value: "54", note: "metade das vezes deixa Envenenado por 3 a 7 s" },
                { label: "Bola com Espinhos", value: "62" },
              ]}
            />
            <Text>
              <p>
                <strong>Primeira forma.</strong> Ela anda devagar, puxada por três cipós que se agarram nos blocos, e prefere ficar longe atirando. Só atira quando te enxerga. Começa com <Name en="Seed">Sementes</Name> rosa e, abaixo de 80% da vida (24.000), mistura <Name en="Poison Seed">Sementes Envenenadas</Name> e <Name en="Thorn Ball">Bolas com Espinhos</Name>, que quicam rápido e vão te seguindo pelos lados. Quanto menos vida, mais rápido ela atira. No Clássico as sementes não atravessam bloco: um bloco entre você e ela protege.
              </p>
              <p>
                <strong>Segunda forma.</strong> Na metade da vida as pétalas caem e aparece uma boca cheia de espinhos. Ela para de atirar e passa a correr atrás de você, mais rápida e batendo mais, mas a defesa cai pra 10. Nascem oito <Name en="Plantera's Tentacle">Tentáculos da Plantera</Name> presos no corpo dela: têm pouca vida e no Clássico não voltam depois de mortos. De tempos em tempos ela solta <Name en="Spore">Esporos</Name> rosa, que atravessam bloco e machucam muito, mas morrem com um golpe só. Aqui a regra é manter distância.
              </p>
              <p>
                As pontas dos cipós dela não morrem nem tomam dano, e passam por bloco. Prender a Plantera não funciona: ela se solta.
              </p>
            </Text>
            <Callout title="No servidor">
              No Clássico, a vida dela não aumenta com mais gente no servidor: isso é coisa do Expert e do Mestre. A Bolsa do Tesouro, que dá um saque inteiro pra cada jogador que causou dano, também é só de lá. Aqui o que ela solta cai no chão, então combina antes quem fica com o quê.
            </Callout>
          </div>
        ),
      },
      {
        id: "depois",
        title: "O que muda depois",
        body: (
          <div className="space-y-6">
            <Facts
              items={[
                {
                  title: "O Templo abre",
                  children: <p>A Chave do Templo abre a porta do Templo, onde mora o Golem. Antes dela, a porta fica trancada e os tijolos não quebram.</p>,
                  source: [PLANTERA, TEMPLE_KEY],
                },
                {
                  title: "“Gritos ecoam no calabouço...”",
                  children: (
                    <>
                      <p>
                        Esse aviso quer dizer que o <Name en="Dungeon">Calabouço</Name> ganhou inimigos novos, bem mais fortes e com itens bons: o <Name en="Paladin">Paladino</Name>, o Necromancer, o <Name en="Ragged Caster">Mago em Trapos</Name>, o <Name en="Diabolist">Satanista</Name>, o <Name en="Skeleton Sniper">Esqueleto Sniper</Name>, o <Name en="Tactical Skeleton">Esqueleto Tático</Name>, o <Name en="Skeleton Commando">Comando Esqueleto</Name>, os ossos com armadura e o Bone Lee. Quais aparecem depende da parede de fundo de cada trecho, e as bandeiras penduradas avisam qual é.
                      </p>
                      <p>
                        Quando morre um deles com mais de 100 de vida, pode aparecer um <Name en="Dungeon Spirit">Espírito do Calabouço</Name>, que dá <Name en="Ectoplasm">Ectoplasma</Name>: dele saem a <Name en="Spectre Bar">Barra Espectral</Name> e as luas de evento.
                      </p>
                    </>
                  ),
                  source: [DUNGEON, PLANTERA],
                },
                {
                  title: "As Chaves de Bioma funcionam",
                  children: (
                    <>
                      <p>
                        Os baús de bioma do Calabouço só abrem agora. Cada chave tem 1 chance em 2.500 de cair de qualquer inimigo que solta moeda no bioma dela, em qualquer momento do <Termo en="Hardmode">hardmode</Termo>, e some ao abrir o baú.
                      </p>
                      <ul className="list-disc space-y-1 pl-5">
                        <li>
                          <Name en="Jungle Key">Chave da Selva</Name>: <Name en="Piranha Gun">Pistola de Piranhas</Name>
                        </li>
                        <li>
                          <Name en="Corruption Key">Chave Corrompida</Name>: <Name en="Scourge of the Corruptor">Tormento do Corruptor</Name>
                        </li>
                        <li>
                          <Name en="Crimson Key">Chave de Carmim</Name>: <Name en="Vampire Knives">Facas Vampiro</Name>
                        </li>
                        <li>
                          <Name en="Hallowed Key">Chave Consagrada</Name>: <Name en="Rainbow Gun">Pistola de Arco-íris</Name>
                        </li>
                        <li>
                          <Name en="Frozen Key">Chave Congelada</Name>: <Name en="Staff of the Frost Hydra">Cajado da Hidra Congelada</Name>
                        </li>
                        <li>
                          <Name en="Desert Key">Chave do Deserto</Name>: <Name en="Desert Tiger Staff">Cajado do Tigre do Deserto</Name>
                        </li>
                      </ul>
                      <p>O mundo só tem o baú do mal que ele tem: Corrupção ou Carmim.</p>
                    </>
                  ),
                  source: [BIOME_KEYS, BIOME_CHESTS],
                },
                {
                  title: "Os moradores vendem mais",
                  children: (
                    <p>
                      O <Name en="Cyborg">Ciborgue</Name> pode se mudar (e com ele vem a <Name en="Princess">Princesa</Name>). A <Name en="Truffle">Trufa</Name> passa a vender o <Name en="Autohammer">Martelo Automático</Name>, que faz a <Name en="Shroomite Bar">Barra de Cogumelita</Name>. O <Name en="Witch Doctor">Médico Bruxo</Name> vende as <Name en="Leaf Wings">Asas de Folhas</Name>, coisas de invocador e a <Name en="Vial of Venom">Ampola de Veneno</Name>.
                    </p>
                  ),
                  source: PLANTERA,
                },
                {
                  title: "O resto do mundo",
                  children: (
                    <p>
                      O Sagrado, a Corrupção e o Carmim passam a se espalhar na metade da velocidade. O eclipse ganha inimigos novos, como o Mothron. E o <Name en="Prismatic Lacewing">Crisopídeo Prismático</Name> começa a aparecer no Sagrado: é ele que chama a <Name en="Empress of Light">Imperatriz da Luz</Name>, um desvio que está na página do Golem.
                    </p>
                  ),
                  source: PLANTERA,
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
                title: "O nome é de uma banda de metal",
                children: (
                  <p>
                    “Plantera” é um trocadilho com o Pantera, banda de groove metal e uma das preferidas do Cenx. A conquista dela, “A Grande Matança das Plantas do Sul”, vem do disco The Great Southern Trendkill. O Machado, que ela solta em 2% das lutas, é uma guitarra Flying V em homenagem ao Dimebag Darrell, o guitarrista da banda. E a música da luta é heavy metal.
                  </p>
                ),
                source: PLANTERA,
              },
              {
                title: "O chicote que o português não traduziu",
                children: (
                  <p>
                    O chicote que ela solta desde a 1.4.5 se chama Vulgar Display of Flower, brincando com Vulgar Display of Power, outro disco do Pantera. A tradução oficial em português deixou o nome em inglês.
                  </p>
                ),
                source: [VULGAR, PT_BR],
              },
              {
                title: "É “ela”",
                children: <p>Segundo o Cenx, a Plantera é feminina. Ela também foi o primeiro chefe a ter uma música só dela com o nome dela.</p>,
                source: PLANTERA,
              },
              {
                title: "A única que chega calada",
                children: <p>Todo chefe tem um som quando é invocado, menos a Plantera.</p>,
                source: PLANTERA,
              },
              {
                title: "A chave que já fez outras chaves",
                children: (
                  <p>
                    Hoje a Chave do Templo só abre uma porta, e as outras ficam sem uso e sem valor de venda. Antes da 1.3.0.1, ela era usada pra fabricar as Chaves de Bioma, e abrir os baús do Calabouço pedia matar a Plantera várias vezes.
                  </p>
                ),
                source: TEMPLE_KEY,
              },
              {
                title: "Ela vai pro espaço",
                children: <p>Sem nada pra se agarrar, a Plantera flutua devagar pra cima, até achar onde se prender ou chegar no espaço.</p>,
                source: PLANTERA,
              },
            ]}
          />
        ),
      },
    ],
    sources: [
      PLANTERA,
      BULB,
      CHLOROPHYTE,
      LIFE_FRUIT,
      STRATEGIES,
      SETUPS,
      TURTLE,
      VENOM_STAFF,
      CHLOROPHYTE_BULLET,
      BLADE_STAFF,
      FIRECRACKER,
      DURENDAL,
      VULGAR,
      DUNGEON,
      BIOME_KEYS,
      BIOME_CHESTS,
      TEMPLE_KEY,
      MULTIPLAYER,
      EXPERT,
      BAGS,
      PT_BR,
    ],
  }
}
