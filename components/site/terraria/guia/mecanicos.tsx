import type { Guide } from "@/components/site/terraria/guia/guide"
import { Boss, Callout, Classes, Clip, Facts, Figures, Name, Quote, Steps, Termo, Text, type Source } from "@/components/site/terraria/guia/parts"

/**
 * The mechanical bosses (the trail's "mecanicos" stage), from the official wiki (terraria.wiki.gg, which documents
 * 1.4.5) read on 2026-12-06. Names are the game's Brazilian Portuguese, from the wiki's copy of the game's
 * localization (Module:GameText/db-pt.json, PC 1.4.6.2): "Retinaser" and "Spazmatismo", "Esqueletron Alfa" with its
 * "Canhão/Serra/Torno/Laser Alfa", "Barra Consagrada". Numbers are Classic's.
 */

const wiki = (page: string, label = page): Source => ({ label: `Terraria Wiki: ${label}`, href: `https://terraria.wiki.gg/wiki/${page.replace(/ /g, "_")}` })

const MECANICOS = wiki("Mechanical bosses")
const DESTRUIDOR = wiki("The Destroyer")
const GEMEOS = wiki("The Twins")
const ALFA = wiki("Skeletron Prime")
const DESTRUIDOR_GUIA = wiki("Guide:The Destroyer strategies")
const GEMEOS_GUIA = wiki("Guide:The Twins strategies")
const ALFA_GUIA = wiki("Guide:Skeletron Prime strategies")
const STEAMPUNKER = wiki("Steampunker")
const LIMPAMINADOR = wiki("Clentaminator")
const BARRA = wiki("Hallowed Bar")
const ARMADURA = wiki("Hallowed armor")
const MACHADO = wiki("Pickaxe Axe")
const FRUTA = wiki("Life Fruit")
const CLASSES = wiki("Guide:Class setups")
const COMECO = wiki("Guide:Getting started with Hardmode")
const HARDMODE = wiki("Hardmode")
const MULTIPLAYER = wiki("Multiplayer")
const VERSAO = wiki("1.4.5.0", "1.4.5.0 (as mudanças da versão)")
const NOMES: Source = { label: "Terraria Wiki: os textos do jogo em português (Module:GameText/db-pt.json)", href: "https://terraria.wiki.gg/wiki/Module:GameText/db-pt.json" }

export function mecanicos(): Guide {
  return {
    lede: "Os três chefes de metal, versões novas do Olho, do Devorador e do Esqueletron, cada um numa noite.",
    meta: [
      { label: "Chefes", value: "3" },
      { label: "Barras por chefe", value: "15–30" },
      { label: "Dificuldade", value: "Clássico" },
    ],
    summary: [
      {
        title: "Invocar",
        items: [
          { en: "Mythril Anvil", label: "Bigorna de Mithril", note: "ou a de Oricalco" },
          { en: "Iron Bar", label: "5 barras de Ferro", note: "ou de Chumbo, em cada um" },
          { en: "Mechanical Worm", label: "Verme Mecânico", note: "6 Pedaços Podres ou Vértebras" },
          { en: "Mechanical Eye", label: "Olho Mecânico", note: "3 Lentes e 6 Almas da Luz" },
          { en: "Mechanical Skull", label: "Caveira Mecânica", note: "30 Ossos, 3 Almas da Luz e 3 da Noite" },
        ],
      },
      {
        title: "Arena",
        items: [
          { en: "Wood Platform", label: "Fileiras de plataforma", note: "no alto, serve pros três" },
          { en: "Campfire", label: "Fogueiras", note: "e Lanternas do Coração" },
          { en: "Nurse", label: "Enfermeira", note: "cura e tira os efeitos ruins" },
          { en: "Dryad", label: "Dríade", note: "dá a Bênção da Dríade" },
          { en: "Greater Healing Potion", label: "Cura Avançada", note: "uma pilha" },
          { en: "Gravitation Potion", label: "Poção da Gravidade", note: "nos Gêmeos e no Destruidor" },
        ],
      },
      {
        title: "Lutar",
        items: [
          { en: "The Destroyer", label: "O Destruidor", note: "o primeiro: foge pra cima" },
          { en: "Probe", label: "Sondas", note: "mata logo: soltam corações" },
          { en: "The Twins", label: "Os Gêmeos", note: "um de cada vez, Spazmatismo primeiro" },
          { en: "Skeletron Prime", label: "Esqueletron Alfa", note: "braços primeiro, antes das 4h30" },
        ],
      },
      {
        title: "Ganhar",
        items: [
          { en: "Hallowed Bar", label: "15 a 30 barras", note: "Consagradas, por chefe" },
          { en: "Soul of Might", label: "25 a 40 almas", note: "da Força, da Visão ou do Medo" },
          { en: "Hallowed Plate Mail", label: "Armadura Consagrada", note: "54 barras no total" },
          { en: "Pickaxe Axe", label: "Machado Picareta", note: "18 barras e uma alma de cada" },
          { en: "Steampunker", label: "A Steampunker", note: "vende o Limpaminador" },
          { en: "Plantera's Bulb", label: "Bulbo da Plantera", note: "nasce com os três mortos" },
        ],
      },
    ],
    sections: [
      {
        id: "o-que-fazer",
        title: "O que fazer",
        body: (
          <div className="space-y-6">
            <Steps
              items={[
                {
                  title: "Faz os três itens que chamam",
                  children: (
                    <p>
                      Na Bigorna de Mithril ou de Oricalco. Cada um leva 5 barras de Ferro ou de Chumbo, almas e um pedaço do chefe antigo. Eles também caem de qualquer inimigo do <Termo en="Hardmode">hardmode</Termo>, bem raro (1 em 2.500), enquanto o chefe deles não morreu.
                    </p>
                  ),
                },
                {
                  title: "Monta a arena e junta as poções",
                  children: <p>Uma noite por chefe, e eles não esperam: o Destruidor e os Gêmeos vão embora às 4h30 e o Esqueletron Alfa fica furioso. A seção da arena tem o que levar.</p>,
                },
                {
                  title: "Começa pelo Destruidor",
                  children: <p>A wiki considera ele o mais fácil dos três, porque apanha muito de arma que atravessa inimigos. Ele ainda libera o Megatubarão e o Disco de Luz, que ajudam nos outros dois.</p>,
                },
                {
                  title: "Depois os Gêmeos e o Esqueletron Alfa",
                  children: <p>Na ordem que o equipamento pedir. Matar os Gêmeos libera o Bastão de Arco-íris e a Harpa Mágica pro mago e o Cajado Ótico pro invocador; o Alfa libera o Lança-chamas pro atirador.</p>,
                },
                {
                  title: "Faz a armadura Consagrada",
                  children: <p>As barras de cada chefe somadas fazem a armadura e as armas Consagradas. Com uma alma de cada chefe, a picareta que abre a Clorofita.</p>,
                },
              ]}
            />
            <Callout title="Eles podem vir sem você chamar">
              <p>
                Com pelo menos um <Termo en="Demon Altar">altar</Termo> quebrado, cada anoitecer tem 10% de chance de trazer um chefe mecânico que ainda não morreu no mundo. O chat avisa às 19h30, e ele chega às 20h51 se alguém do servidor estiver na superfície ou no Espaço. Quem não estiver pronto: todo mundo no subterrâneo às 20h51 e ele não vem.
              </p>
            </Callout>
          </div>
        ),
      },
      {
        id: "equipamento",
        title: "Equipamento por classe",
        description: "O que dá pra ter antes do primeiro e o que cada chefe libera.",
        body: (
          <div className="space-y-6">
            <Text>
              <p>
                A wiki é clara nessa: contra os mecânicos, atirador e mago são de longe os melhores, pelo alcance e pela mira. Depois vem o guerreiro, que compensa com defesa, e por fim o invocador, que tem muito dano mas pouca defesa e dificuldade pra acertar a parte certa do chefe. Depois do primeiro mecânico morto, a armadura Consagrada serve pra todo mundo: cada classe tem o seu capacete.
              </p>
            </Text>
            <Classes
              id="mecanicos"
              sets={{
                guerreiro: {
                  armor: (
                    <p>
                      O Elmo de Adamantina com o Peitoral Congelado e as <Name en="Mythril Greaves">Grevas de Mithril</Name>, ou a Máscara de Titânio pra defesa. Depois do primeiro chefe, a <Name en="Hallowed Mask">Máscara Consagrada</Name>.
                    </p>
                  ),
                  weapons: (
                    <p>
                      Faca das Chamas das Sombras, <Name en="Bananarang">Bananarangue</Name>, Amarok e <Name en="Dao of Pow">Poder de Dao</Name>. Depois do Destruidor, o <Name en="Light Disc">Disco de Luz</Name>. Depois de um chefe qualquer, a <Name en="Mushroom Spear">Lança de Cogumelos</Name> e o ioiô <Name en="Yelets">Yelets</Name>.
                    </p>
                  ),
                  accessories: <p>Emblema do Guerreiro, Luva do Carcaju, Amuleto da Lua e, com ioiô, a Bolsa de Ioiô.</p>,
                  extra: <p>Frasco de Ichor ou de Chamas Amaldiçoadas, Estação de Afiar e Cerveja.</p>,
                },
                atirador: {
                  armor: (
                    <p>
                      A Máscara de Adamantina com o Peitoral Congelado e as Grevas de Mithril, ou a armadura Congelada inteira. Depois do primeiro chefe, o <Name en="Hallowed Helmet">Elmo Consagrado</Name>.
                    </p>
                  ),
                  weapons: (
                    <p>
                      <Name en="Dart Rifle">Fuzil de Dardos</Name> ou <Name en="Dart Pistol">Pistola de Dardos</Name> com <Name en="Ichor Dart">Dardos de Ichor</Name> ou <Name en="Cursed Dart">Amaldiçoados</Name>, o Detonador de Ônix e o <Name en="Daedalus Stormbow">Arco Tempestuoso de Dédalo</Name>. Depois do Destruidor, o <Name en="Megashark">Megatubarão</Name>. Depois do Alfa, o <Name en="Flamethrower">Lança-chamas</Name>. Com as barras, a <Name en="Hallowed Repeater">Repetidora Consagrada</Name>.
                    </p>
                  ),
                  accessories: <p>Emblema do Vigia e uma aljava. Mais de uma aljava não compensa: os bônus delas quase não se somam.</p>,
                  extra: (
                    <p>
                      <Name en="Ammo Box">Caixa de Munição</Name>, <Name en="Archery Potion">Poção do Arqueiro</Name> e <Name en="Ammo Reservation Potion">Poção de Reserva de Munição</Name>. Munição: <Name en="Crystal Bullet">Projétil de Cristal</Name>, <Name en="Ichor Bullet">de Ichor</Name>, <Name en="Holy Arrow">Flecha Consagrada</Name> e <Name en="Ichor Arrow">Flecha de Ichor</Name>.
                    </p>
                  ),
                },
                mago: {
                  armor: (
                    <p>
                      O Capacete de Adamantina com o <Name en="Adamantite Breastplate">Peitoral de Adamantina</Name> e as Botas Proibidas. Depois do primeiro chefe, o <Name en="Hallowed Headgear">Capacete Consagrado</Name>.
                    </p>
                  ),
                  weapons: (
                    <p>
                      <Name en="Blood Thorn">Espinho Sangrento</Name>, <Name en="Life Drain">Drenagem da Vida</Name> (boa contra o Destruidor), <Name en="Meteor Staff">Cajado de Meteoro</Name>, Tempestade de Cristal, Chuveiro Dourado, Fratura do Céu e Chamas Espirituais. Depois dos Gêmeos, o <Name en="Rainbow Rod">Bastão de Arco-íris</Name> e a <Name en="Magical Harp">Harpa Mágica</Name>.
                    </p>
                  ),
                  accessories: (
                    <p>
                      Emblema do Feiticeiro, Capa de Mana e as <Name en="Celestial Cuffs">Algemas Celestiais</Name>.
                    </p>
                  ),
                  extra: (
                    <p>
                      Bola de Cristal, <Name en="Mana Regeneration Potion">Poção de Regeneração de Mana</Name> e <Name en="Magic Power Potion">Poção do Poder Mágico</Name>. Numa arena com várias plataformas, os espinhos do Espinho Sangrento acompanham o chefe.
                    </p>
                  ),
                },
                invocador: {
                  armor: (
                    <p>
                      A armadura de Aranha, ou a Máscara de Titânio pra defesa. Depois do primeiro chefe, o <Name en="Hallowed Hood">Capuz Consagrado</Name>.
                    </p>
                  ),
                  weapons: (
                    <p>
                      O Cajado com Lâminas com o Chicote Gelado, ou o Cajado Sanguinário com o Fogo de Artifício. O Cajado de Aranha pra misturar. Depois dos Gêmeos, o <Name en="Optic Staff">Cajado Ótico</Name>. Depois de um chefe qualquer, o chicote <Name en="Durendal">Durindana</Name>.
                    </p>
                  ),
                  accessories: <p>Emblema do Invocador e o Colar Pigmeu.</p>,
                  extra: <p>Frasco de Ichor, Mesa de Feitiçaria e Poção de Invocação. Contra o Alfa, as aranhas grudam bem no laser e no canhão, que mexem pouco.</p>,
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
                A arena de sempre funciona pros três: várias fileiras de <Name en="Wood Platform">Plataformas de Madeira</Name> no alto, com <Name en="Campfire">Fogueiras</Name> e <Name en="Heart Lantern">Lanternas do Coração</Name> pra regenerar, <Name en="Star in a Bottle">Estrela na Garrafa</Name> pro mago e a <Name en="Bast Statue">Estátua de Bastet</Name> pra defesa. Casa pra <Name en="Nurse">Enfermeira</Name> e pra <Name en="Dryad">Dríade</Name> perto da arena: uma cura e tira os efeitos ruins, a outra dá a <Name en="Dryad's Blessing">Bênção da Dríade</Name>. Com <Name en="Wire">Fio</Name> da Mecânica, <Name en="Heart Statue">Estátuas de Coração</Name> num <Name en="1 Second Timer">Temporizador de 1 Segundo</Name> soltam corações sem parar.
              </p>
            </Text>
            <Figures
              items={[
                { label: "Destruidor", value: "Larga e alta", note: "Fileiras de plataformas, nunca preso embaixo dele." },
                { label: "Gêmeos", value: "No céu", note: "Precisa de espaço pra subir e descer." },
                { label: "Esqueletron Alfa", value: "Plataformas soltas", note: "Fileiras de uns 50 blocos, sem teto sólido." },
              ]}
            />
            <Text>
              <p>
                As poções: <Name en="Ironskin Potion">Pele de Ferro</Name>, <Name en="Regeneration Potion">Regeneração</Name>, <Name en="Endurance Potion">Resistência</Name>, <Name en="Swiftness Potion">Velocidade</Name> e, se tiver, <Name en="Lifeforce Potion">Força-vital</Name>. A <Name en="Gravitation Potion">Poção da Gravidade</Name> ajuda nos Gêmeos e no Destruidor. Leva uma pilha de <Name en="Greater Healing Potion">Poção de Cura Avançada</Name>, que sai de Pó de Pixie e Fragmento de Cristal.
              </p>
              <p>
                Pra fugir, as asas resolvem quase tudo. As <Name en="Lightning Boots">Botas Relâmpago</Name> e o <Name en="Cobalt Shield">Escudo de Cobalto</Name> ajudam nos Gêmeos, e o <Name en="Charm of Myths">Amuleto dos Mitos</Name> regenera e encurta a espera entre poções.
              </p>
            </Text>
            <Callout title="No servidor">
              <p>
                No Clássico, a vida dos chefes não cresce com o número de jogadores, isso é só no Expert e no Master: chamar a galera toda deixa a luta mais fácil. Em compensação, cada chefe solta uma vez só, pro servidor inteiro. As 15 a 30 barras de uma luta não vestem todo mundo, e chamar o chefe de novo é o jeito de juntar mais. Desde a 1.4.5 dá pra usar os <Name en="Pylons">Pilares de Teleporte</Name> durante a luta, pra quem morre voltar rápido.
              </p>
            </Callout>
          </div>
        ),
      },
      {
        id: "o-chefe",
        title: "Os chefes",
        description: "Os três atiram o mesmo Laser da Morte vermelho.",
        body: (
          <div className="space-y-10">
            <div className="space-y-6">
              <Boss
                name="O Destruidor"
                en="The Destroyer"
                rows={[
                  { label: "Vida", value: "80.000, numa barra só pro corpo inteiro" },
                  { label: "Defesa", value: "0 na cabeça, 30 no corpo, 35 na cauda" },
                  {
                    label: "Como invocar",
                    value: (
                      <>
                        O <Name en="Mechanical Worm">Verme Mecânico</Name>, à noite (19h30 às 4h30): 6 <Name en="Rotten Chunk">Pedaços Podres</Name> ou 6 <Name en="Vertebra">Vértebras</Name>, 5 barras de Ferro ou Chumbo e 6 Almas da Noite.
                      </>
                    ),
                  },
                  { label: "Quando aparece sozinho", value: "Ao anoitecer, com um altar quebrado. Aviso: “Você sente as vibrações das profundezas...”" },
                  {
                    label: "O que solta",
                    value: (
                      <>
                        25 a 40 <Name en="Soul of Might">Almas da Força</Name>, 15 a 30 <Name en="Hallowed Bar">Barras Consagradas</Name> e 5 a 15 Poções de Cura Avançada.
                      </>
                    ),
                  },
                ]}
              />
              <Clip scene="destruidor-luta">Na arena de sempre, com o Arco Tempestuoso de Dédalo: as flechas caem do céu em cima do corpo comprido.</Clip>
              <Text>
                <p>
                  A versão mecânica do Devorador de Mundos, mas não se divide: o corpo todo divide a mesma vida, e dá pra chamar ele em mundo de <Termo en="The Crimson">Carmim</Termo> também. Ele te segue de qualquer distância, pula do chão pra te atropelar, tenta te cercar com o corpo e dispara lasers de cada segmento. Ao apanhar, cada segmento tem 4% de chance de soltar uma <Name en="Probe">Sonda</Name>, que voa atirando laser e continua viva mesmo depois que ele morre.
                </p>
                <p>
                  Fuja pra cima, nunca pra baixo: preso embaixo do corpo dele, não sobra espaço pra desviar da cabeça e das Sondas. Arma que atravessa vários inimigos é a melhor, e mirar na cabeça e atirar ao longo do corpo rende muito. Ele é imune a quase todos os efeitos (só os dos chicotes pegam), então frasco não ajuda. Mata as Sondas logo: atrapalham e soltam corações. O minimapa mostra por onde ele vai sair.
                </p>
              </Text>
            </div>
            <div className="space-y-6">
              <Boss
                name="Os Gêmeos"
                en="The Twins"
                rows={[
                  {
                    label: "Vida",
                    value: (
                      <>
                        43.000: 20.000 do <Name en="Retinazer">Retinaser</Name> e 23.000 do <Name en="Spazmatism">Spazmatismo</Name>
                      </>
                    ),
                  },
                  { label: "Defesa", value: "10 (20 e 28 na segunda forma)" },
                  {
                    label: "Como invocar",
                    value: (
                      <>
                        O <Name en="Mechanical Eye">Olho Mecânico</Name>, à noite (19h30 às 4h30): 3 <Name en="Lens">Lentes</Name>, 5 barras de Ferro ou Chumbo e 6 Almas da Luz.
                      </>
                    ),
                  },
                  { label: "Quando aparece sozinho", value: "Ao anoitecer, com um altar quebrado. Aviso: “Esta noite vai ser terrível...”" },
                  {
                    label: "O que solta",
                    value: (
                      <>
                        25 a 40 <Name en="Soul of Sight">Almas da Visão</Name>, 15 a 30 Barras Consagradas e 5 a 15 Poções de Cura Avançada. Só soltam com os dois mortos.
                      </>
                    ),
                  },
                ]}
              />
              <Clip scene="gemeos-luta">Os dois na mesma arena, presos pelo cordão: o Retinaser de cima, atirando laser, e o Spazmatismo investindo.</Clip>
              <Text>
                <p>
                  Dois olhos presos por um cordão, cada um com a sua vida. O Retinaser, de íris vermelha, fica na diagonal acima de você atirando laser, com pouca mira. O Spazmatismo, de íris verde, fica na sua altura cuspindo bolas de <Name en="Cursed Flame">Chama Amaldiçoada</Name>, que podem dar o <Name en="Cursed Inferno">Inferno Amaldiçoado</Name>. Os dois alternam os tiros com investidas, como o Olho de Cthulhu.
                </p>
                <p>
                  Com 40% da vida cada um vira máquina. O Retinaser para de investir e atira lasers certeiros, cada vez mais rápido. O Spazmatismo vira uma boca que te persegue, alternando seis investidas com um lança-chamas de uns sete segundos.
                </p>
                <p>
                  Mata um de cada vez, sem bater muito no outro: os dois na segunda forma juntos é bem pior. A wiki sugere o Spazmatismo primeiro, porque o fogo dele é difícil de fugir sem mobilidade. Na segunda forma, o Retinaser só acerta com a linha de visão livre: uma caixa fechada bloqueia os lasers dele.
                </p>
              </Text>
            </div>
            <div className="space-y-6">
              <Boss
                name="Esqueletron Alfa"
                en="Skeletron Prime"
                rows={[
                  { label: "Vida", value: "28.000 na cabeça, mais os quatro braços (de 6.000 a 9.000 cada)" },
                  { label: "Defesa", value: "24 (48 girando)" },
                  {
                    label: "Como invocar",
                    value: (
                      <>
                        A <Name en="Mechanical Skull">Caveira Mecânica</Name>, à noite (19h30 às 4h30): 30 <Name en="Bone">Ossos</Name>, 5 barras de Ferro ou Chumbo, 3 Almas da Luz e 3 Almas da Noite.
                      </>
                    ),
                  },
                  { label: "Quando aparece sozinho", value: "Ao anoitecer, com um altar quebrado. Aviso: “O ar está ficando mais frio ao seu redor...”" },
                  {
                    label: "O que solta",
                    value: (
                      <>
                        25 a 40 <Name en="Soul of Fright">Almas do Medo</Name>, 15 a 30 Barras Consagradas e 5 a 15 Poções de Cura Avançada.
                      </>
                    ),
                  },
                ]}
              />
              <Clip scene="alfa-luta">A cabeça e os quatro braços, cada um com o seu ataque, contra o Megatubarão.</Clip>
              <Text>
                <p>
                  Só a cabeça precisa morrer, e ela fica entre 12,5 e 31,5 blocos acima de você. Cada braço tem a sua arma: o <Name en="Prime Cannon">Canhão Alfa</Name> joga bombas pro alto, a <Name en="Prime Saw">Serra Alfa</Name> fica embaixo de você, o <Name en="Prime Vice">Torno Alfa</Name> dá botes na diagonal e o <Name en="Prime Laser">Laser Alfa</Name> atira na sua altura. A cada 10 segundos a cabeça gira por uns 6,7 segundos, como o Esqueletron, com o dobro de dano e de defesa, e os braços ficam mais agressivos.
                </p>
                <p>
                  Derruba os braços primeiro, a começar pelo Laser, o mais difícil de desviar: sem eles a luta fica bem mais fácil. Ele não é imune ao Ichor, que ajuda contra a defesa alta. As bombas explodem ao tocar plataformas.
                </p>
              </Text>
              <Callout title="Mata antes das 4h30">
                <p>
                  Se ele ainda estiver vivo quando amanhece, fica furioso de vez: muito mais rápido, com 9.999 de dano e de defesa, mesmo que a noite volte. Na 1.4.5 o dano de dia subiu de 1.000 pra 9.999, e nenhum acessório desvia mais esse golpe.
                </p>
              </Callout>
            </div>
          </div>
        ),
      },
      {
        id: "depois",
        title: "O que muda depois",
        body: (
          <div className="space-y-8">
            <Text>
              <p>Com o primeiro mecânico morto, muita coisa abre:</p>
            </Text>
            <Steps
              items={[
                {
                  title: "A Steampunker se muda",
                  children: (
                    <p>
                      Com uma casa vaga, a <Name en="Steampunker">Steampunker</Name> chega. Ela vende o <Name en="Clentaminator">Limpaminador</Name> (2 platinas), que borrifa soluções a 60 blocos e atravessa parede: a <Name en="Green Solution">Solução Verde</Name> limpa o mal e o <Termo en="The Hallow">Sagrado</Termo>, a <Name en="Blue Solution">Azul</Name> faz Sagrado, e cada solução custa 15 pratas. Vende também o <Name en="Jetpack">Jetpack</Name> em algumas fases da lua e, depois do Golem, as <Name en="Steampunk Wings">Asas Steampunk</Name>.
                    </p>
                  ),
                },
                {
                  title: "A Fruta da Vida começa a nascer",
                  children: (
                    <p>
                      Na grama da Selva, do subterrâneo pra baixo. Cada <Name en="Life Fruit">Fruta da Vida</Name> dá 5 de vida a mais, depois dos 400 dos Cristais. São 20 pra chegar a 500.
                    </p>
                  ),
                },
                {
                  title: "O Eclipse Solar passa a acontecer",
                  children: <p>E o <Termo en="The Underworld">Submundo</Termo> ganha inimigos novos.</p>,
                },
                {
                  title: "A armadura Consagrada fica possível",
                  children: (
                    <p>
                      São 12 barras no capacete, 24 na <Name en="Hallowed Plate Mail">Armadura de Placas Consagradas</Name> e 18 nas <Name en="Hallowed Greaves">Grevas Consagradas</Name>: 54 no total, mais que uma luta solta. O conjunto dá a <Name en="Holy Protection">Proteção Divina</Name>: depois de acertar um inimigo, você desvia do próximo golpe, uma vez a cada 30 segundos.
                    </p>
                  ),
                },
              ]}
            />
            <Text>
              <p>
                Com os três mortos, o chat avisa que a Selva acordou, e um <Name en="Plantera's Bulb">Bulbo da Plantera</Name> nasce na <Termo en="Underground Jungle">Selva Subterrânea</Termo> na hora. 18 Barras Consagradas e uma alma de cada chefe fazem o <Name en="Pickaxe Axe">Machado Picareta</Name>, que minera a Clorofita. O <Name en="Drax">Drax</Name>, a alternativa, também pede as três almas.
              </p>
            </Text>
            <Quote original="The jungle grows restless..." by="O chat, com os três chefes mecânicos mortos">
              A selva está cada vez mais inquieta...
            </Quote>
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
                title: "O Destruidor tem 174 metros",
                children: <p>São 82 segmentos com a cabeça e a cauda, 239 blocos de comprimento. Pela bússola do jogo, cada bloco tem 2 pés, o que dá uns 174 metros. É a maior barra de vida de um chefe só no jogo.</p>,
                source: DESTRUIDOR,
              },
              {
                title: "Pedaços de Cthulhu",
                children: (
                  <p>
                    Pelo Bestiário, o Destruidor é uma cópia mecânica da coluna de Cthulhu e os Gêmeos, dos olhos dele. As páginas de lore do jogo põem o Alfa como parte do esqueleto. Elas também sugerem que foi a Mecânica quem construiu, obrigada, e que por isso não existe um Cérebro mecânico: ela nunca terminou.
                  </p>
                ),
                source: [DESTRUIDOR, MECANICOS],
              },
              {
                title: "Os nomes dos Gêmeos",
                children: <p>Retinazer junta retina com laser. Spazmatism junta espasmo com astigmatismo. Em português o jogo virou um em Retinaser e o outro em Spazmatismo.</p>,
                source: [GEMEOS, NOMES],
              },
              {
                title: "Cada um com a sua música, desde a 1.4.5",
                children: <p>Até a 1.4.5 os mecânicos dividiam faixas de chefe com outros (o Alfa usava a mesma do Esqueletron). Agora o Destruidor, os Gêmeos e o Esqueletron Alfa têm uma música só deles cada.</p>,
                source: [VERSAO, ALFA],
              },
              {
                title: "A Steampunker tem o nome da Cenx",
                children: (
                  <p>
                    Um dos nomes possíveis dela é Whitney, o nome da Cenx, uma das desenvolvedoras principais do Terraria e esposa do Redigit. Se a Steampunker chamada Whitney morre, ela solta a <Name en="Ivy">Hera</Name>. A versão dela no Shimmer tem cabelo verde, outra homenagem à Cenx.
                  </p>
                ),
                source: STEAMPUNKER,
              },
              {
                title: "Os mais caros de qualquer loja",
                children: <p>As Asas Steampunk (3 platinas) e o Limpaminador (2 platinas) estão entre os itens mais caros que um morador vende. Só a <Name en="Parrot Cracker">Bolacha para Papagaio</Name> e o <Name en="Companion Cube">Cubo Companheiro</Name> custam mais.</p>,
                source: STEAMPUNKER,
              },
              {
                title: "Os Gêmeos foram parar em Don’t Starve",
                children: <p>Em Don’t Starve Together eles aparecem como os Gêmeos do Terror, a versão difícil do Olho do Terror, com o Retinazer chamado de “Retinazor”.</p>,
                source: GEMEOS,
              },
            ]}
          />
        ),
      },
    ],
    sources: [MECANICOS, DESTRUIDOR, GEMEOS, ALFA, DESTRUIDOR_GUIA, GEMEOS_GUIA, ALFA_GUIA, STEAMPUNKER, LIMPAMINADOR, BARRA, ARMADURA, MACHADO, FRUTA, CLASSES, COMECO, HARDMODE, MULTIPLAYER, VERSAO, NOMES],
  }
}
