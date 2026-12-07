import type { Guide } from "@/components/site/terraria/guia/guide"
import { Boss, Callout, Classes, Clip, Facts, Name, Photo, Quote, Steps, Termo, type Source } from "@/components/site/terraria/guia/parts"

/**
 * The second stage of the trail (content/terraria.ts, "olho-de-cthulhu"): the first boss that comes by itself.
 * Researched 2026-12-06 on terraria.wiki.gg (the boss's page and its strategy guide, both for 1.4.5, and the patch
 * notes); the Portuguese names and in-game lines are the game's own, from the wiki's copy of its pt-BR files
 * (Module:GameText/db-pt.json). Classic numbers only.
 */

const WIKI = "https://terraria.wiki.gg/wiki/"
const wiki = (page: string, label = page): Source => ({ label: `Terraria Wiki: ${label}`, href: WIKI + page })

const S = {
  eye: wiki("Eye_of_Cthulhu", "Eye of Cthulhu"),
  guide: wiki("Guide:Eye_of_Cthulhu_strategies", "Guide:Eye of Cthulhu strategies"),
  summon: wiki("Suspicious_Looking_Eye", "Suspicious Looking Eye"),
  lens: wiki("Lens"),
  servant: wiki("Servant_of_Cthulhu", "Servant of Cthulhu"),
  merchant: wiki("Merchant"),
  nurse: wiki("Nurse"),
  dryad: wiki("Dryad"),
  campfire: wiki("Campfire"),
  lantern: wiki("Heart_Lantern", "Heart Lantern"),
  ironskin: wiki("Ironskin_Potion", "Ironskin Potion"),
  regeneration: wiki("Regeneration_Potion", "Regeneration Potion"),
  swiftness: wiki("Swiftness_Potion", "Swiftness Potion"),
  classes: wiki("Guide:Class_setups", "Guide:Class setups"),
  demonBow: wiki("Demon_Bow", "Demon Bow"),
  tendonBow: wiki("Tendon_Bow", "Tendon Bow"),
  lightsBane: wiki("Light's_Bane", "Light's Bane"),
  soulscourge: wiki("Soulscourge"),
  vasculash: wiki("Vasculash"),
  demonite: wiki("Demonite_Ore", "Demonite Ore"),
  multiplayer: wiki("Multiplayer"),
  progression: wiki("Guide:Game_progression", "Guide:Game progression"),
  patch: wiki("1.4.5"),
  names: { label: "Texto do jogo em português (Module:GameText/db-pt.json)", href: `${WIKI}Module:GameText/db-pt.json` },
} satisfies Record<string, Source>

export function olhoDeCthulhu(): Guide {
  return {
    lede: "O primeiro chefe que vem sozinho: uma noite, uma arena de plataformas e muita corrida.",
    meta: [
      { label: "Vida", value: "2.800" },
      { label: "Quando", value: "À noite" },
    ],
    summary: [
      {
        title: "Preparar",
        items: [
          { en: "Hermes Boots", label: "Botas de Hermes", note: "pra correr das investidas" },
          { en: "Cloud in a Bottle", label: "Nuvem na Garrafa", note: "pulo duplo" },
          { en: "Ironskin Potion", label: "Pele de Ferro", note: "+8 de defesa" },
          { en: "Regeneration Potion", label: "Regeneração", note: "+2 de vida por segundo" },
          { en: "Swiftness Potion", label: "Velocidade", note: "25% mais rápido" },
          { en: "Lesser Healing Potion", label: "Cura Simples", note: "uma pilha, 3 prata cada" },
        ],
      },
      {
        title: "Arena",
        items: [
          { en: "Wood Platform", label: "Fileiras de plataforma", note: "do tamanho da tela, 6 blocos entre elas" },
          { en: "Campfire", label: "Fogueira", note: "no meio" },
          { en: "Heart Lantern", label: "Lanterna do Coração", note: "+1 de vida por segundo" },
          { en: "Nurse", label: "Enfermeira", note: "numa casa do lado" },
        ],
      },
      {
        title: "Invocar",
        items: [
          { en: "Lens", label: "6 Lentes", note: "dos Olhos Demoníacos, à noite" },
          { en: "Demon Altar", label: "Altar", note: "Demoníaco ou de Carmesim" },
          { en: "Suspicious Looking Eye", label: "Olho Suspeito", note: "das 19h30 às 4h30" },
        ],
      },
      {
        title: "Lutar",
        items: [
          { en: "Servant of Cthulhu", label: "Mata os servos", note: "soltam corações e estrelas" },
          { label: "Na metade, ele gira", note: "parado: bate com tudo" },
          { label: "Na segunda forma, corre", note: "e bate nas pausas" },
        ],
      },
      {
        title: "Ganhar",
        items: [
          { en: "Demonite Ore", label: "30 a 90 de minério", note: "Demonita ou Carminita" },
          { en: "Demon Bow", label: "As primeiras armas", note: "8 a 12 barras cada" },
          { en: "Dryad", label: "A Dríade", note: "muda pra uma casa vazia" },
        ],
      },
    ],
    sections: [
      {
        id: "o-que-fazer",
        title: "O que fazer",
        body: (
          <div className="space-y-8">
            <Steps
              items={[
                {
                  title: "Entende quando ele vem sozinho",
                  children: (
                    <>
                      <p>
                        O <Name en="Eye of Cthulhu">Olho de Cthulhu</Name> pode aparecer no começo de qualquer noite, 1 vez em 3, quando tudo isso é verdade às 19h30: alguém no mundo tem 200 de vida máxima e 11 de defesa, moram pelo menos 4 moradores no mundo e nenhum chefe está vivo.
                      </p>
                      <p>Aparece no chat “Você sente o olhar de uma presença maligna…”, e ele chega às 20h51, se alguém estiver na superfície.</p>
                    </>
                  ),
                },
                {
                  title: "Ou chama ele quando estiver pronto",
                  children: (
                    <p>
                      O <Name en="Suspicious Looking Eye">Olho Suspeito</Name> sai com 6 <Name en="Lens">Lentes</Name> num <Name en="Demon Altar">Altar Demoníaco</Name> ou num <Name en="Crimson Altar">Altar de Carmesim</Name>. As lentes caem de 1 em 3 <Name en="Demon Eye">Olhos Demoníacos</Name>, os olhos voadores da noite. Ele só funciona à noite, das 19h30 às 4h30. Também aparece em 1 de cada 5 <Name en="Gold Chest">Baús de Ouro</Name> das cavernas.
                    </p>
                  ),
                },
                {
                  title: "Monta a arena",
                  children: <p>Várias fileiras de plataforma, mais ou menos do tamanho da tela, com tocha pra enxergar. A seção de arena abaixo tem as medidas.</p>,
                },
                {
                  title: "Toma as poções no começo da noite",
                  children: <p>Chama ele logo que escurecer: ele vai embora às 4h30, e quanto mais cedo começa, mais tempo sobra pra luta.</p>,
                },
                {
                  title: "Ganha dele uma vez",
                  children: <p>Depois da primeira vitória ele para de aparecer sozinho. Pra lutar de novo, é o Olho Suspeito.</p>,
                },
              ]}
            />
            <Callout title="Não está pronto?">
              Fica abaixo da superfície a noite inteira: com ninguém lá em cima às 20h51, ele não aparece. Ou tira a armadura antes das 19h30, que a defesa cai pra menos de 11. O <Name en="Merchant">Comerciante</Name> avisa quando o mundo está pronto pra ele: “Sinto como se uma presença maléfica estivesse me observando.”
            </Callout>
          </div>
        ),
      },
      {
        id: "equipamento",
        title: "Equipamento por classe",
        description: "O que funciona contra ele, do jeito que a wiki recomenda. Arma que atravessa inimigo e de longe é a melhor, porque pega os servos e o olho de uma vez.",
        body: (
          <Classes
            id="olho-de-cthulhu"
            sets={{
              guerreiro: {
                armor: <p>Platina ou ouro, se der. Prata ou tungstênio já servem bem. A armadura do gladiador tem bastante defesa e não deixa você ser empurrado.</p>,
                weapons: (
                  <p>
                    Espada que solta projétil: a <Name en="Enchanted Sword">Espada Encantada</Name>, a <Name en="Starfury">Fúria das Estrelas</Name> ou a <Name en="Ice Blade">Lâmina de Gelo</Name>. Também a <Name en="Flaming Mace">Maça Flamejante</Name>, a ioiô <Name en="Amazon">Amazona</Name> e o <Name en="Trident">Tridente</Name>. Num mundo de <Termo en="The Crimson">Carmim</Termo>, <Name en="The Rotted Fork">O Garfo Podre</Name>; num de <Termo en="The Corruption">Corrupção</Termo>, a <Name en="Ball O' Hurt">Bola de Dor</Name>.
                  </p>
                ),
                accessories: (
                  <p>
                    <Name en="Hermes Boots">Botas de Hermes</Name> pra correr das investidas, <Name en="Cloud in a Bottle">Nuvem na Garrafa</Name> e o <Name en="Shark Tooth Necklace">Colar do Dente de Tubarão</Name>, que ignora parte da defesa.
                  </p>
                ),
              },
              atirador: {
                armor: <p>A armadura de ninja da Geleia Rei, a de fóssil do Deserto Subterrâneo ou a de platina.</p>,
                weapons: (
                  <>
                    <p>
                      O <Name en="Musket">Mosquete</Name> (da primeira Esfera das Sombras) ou <Name en="The Undertaker">O Coveiro</Name> (do primeiro Coração de Carmim). O <Name en="Minishark">Mini-tubarão</Name> do Comerciante de Armas, se der pra pagar.
                    </p>
                    <p>
                      Arcos: o <Name en="Gold Bow">Arco de Ouro</Name> ou de platina, com <Name en="Jester's Arrow">Flecha do Bobo</Name>, que atravessa os servos e acerta o olho no mesmo tiro, ou <Name en="Frostburn Arrow">Flecha de Queimadura de Gelo</Name>. <Name en="Bone Javelin">Lança de Osso</Name> e <Name en="Grenade">Granada</Name> também funcionam.
                    </p>
                  </>
                ),
                accessories: <p>Botas de Hermes e o Colar do Dente de Tubarão.</p>,
                extra: (
                  <p>
                    <Name en="Archery Potion">Poção do Arqueiro</Name>. Na primeira fase ele tem 12 de defesa, que tira 6 de cada golpe: arma lenta e forte perde menos que arma rápida e fraca.
                  </p>
                ),
              },
              mago: {
                armor: (
                  <p>
                    <Name en="Wizard Hat">Chapéu de Mago</Name> e um roupão. O <Name en="Amethyst Robe">Roupão Ametista</Name> faz os tiros dos cajados de gema perseguirem o alvo.
                  </p>
                ),
                weapons: (
                  <p>
                    Cajados de gema, que atiram longe e atravessam: os mais fortes são o <Name en="Diamond Staff">Cajado de Diamante</Name>, o <Name en="Ruby Staff">Cajado de Rubi</Name> e o <Name en="Amber Staff">Cajado de Âmbar</Name>. A <Name en="Wand of Frosting">Varinha Congelante</Name> é fácil de ter. Num mundo de Carmim, a <Name en="Crimson Rod">Varinha de Carmim</Name> limpa os servos.
                  </p>
                ),
                accessories: <p>Botas de Hermes e Nuvem na Garrafa.</p>,
                extra: (
                  <p>
                    <Name en="Magic Power Potion">Poção do Poder Mágico</Name> e <Name en="Mana Regeneration Potion">Poção de Regeneração de Mana</Name>.
                  </p>
                ),
              },
              invocador: {
                armor: (
                  <p>
                    O <Name en="Flinx Fur Coat">Casaco de Pele de Flinx</Name> é a única peça de invocador agora.
                  </p>
                ),
                weapons: (
                  <p>
                    O <Name en="Flinx Staff">Cajado de Flinx</Name> é o melhor lacaio a essa altura, com o <Name en="Finch Staff">Cajado do Canário</Name> e a <Name en="Abigail's Flower">Flor de Abigail</Name> como opção. Chicotes: <Name en="Leather Whip">Chicote de Couro</Name>, <Name en="Slime Whip">Chicote de Geleia</Name> ou <Name en="Cobwhip">Cobwhip</Name>. O mais forte, o <Name en="Snapthorn">Chicotespinho</Name>, pede a <Termo en="Underground Jungle">Selva Subterrânea</Termo>.
                  </p>
                ),
                accessories: <p>Botas de Hermes e Nuvem na Garrafa.</p>,
                extra: (
                  <p>
                    Se ele entrar no chão depois de uma investida, o chicote ainda acerta através do bloco.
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
            <Photo
              scene="olho-arena"
              marks={[
                { x: 484, y: 50, label: "Uma fileira de plataforma, quase da largura da tela" },
                { x: 532, y: 84, label: "Seis blocos de vão até a próxima, que o pulo alcança" },
                { x: 84, y: 206, label: "Tochas em cima das plataformas, pra enxergar" },
                { x: 292, y: 250, label: "A Fogueira, no meio" },
                { x: 348, y: 228, label: "Lanternas do Coração, penduradas na fileira de baixo" },
              ]}
            >
              A arena desta seção montada no jogo: quatro fileiras de 61 plataformas.
            </Photo>
            <Steps
              items={[
                {
                  title: "Fileiras de plataforma",
                  children: (
                    <p>
                      Do tamanho da tela, mais ou menos. Cada fileira a uma distância que o seu pulo alcança (6 blocos, no mínimo), com algumas escadas de plataforma ou corda entre elas. Fora das plataformas, ele pode entrar no chão por um instante depois de uma investida. Outra opção é uma pista longa e reta pra correr de um lado pro outro com as Botas de Hermes.
                    </p>
                  ),
                },
                {
                  title: "Regeneração no meio da arena",
                  children: (
                    <p>
                      Uma <Name en="Campfire">Fogueira</Name> (10 de madeira e 5 tochas) dá mais 10% de regeneração natural e meio ponto de vida por segundo. A <Name en="Heart Lantern">Lanterna do Coração</Name> (um Cristal da Vida e 4 correntes, feita na mão) dá mais 1 ponto de vida por segundo, numa área grande.
                    </p>
                  ),
                },
                {
                  title: "A Enfermeira perto",
                  children: (
                    <p>
                      Uma casa pra <Name en="Nurse">Enfermeira</Name> do lado da arena. Ela cura na hora, por moeda, e vale cada uma.
                    </p>
                  ),
                },
                {
                  title: "As poções",
                  children: (
                    <ul className="list-disc space-y-1 pl-5">
                      <li>
                        <Name en="Ironskin Potion">Poção de Pele de Ferro</Name>: mais 8 de defesa por 8 minutos. Água engarrafada, <Name en="Daybloom">Nascer do Dia</Name> e minério de ferro.
                      </li>
                      <li>
                        <Name en="Regeneration Potion">Poção de Regeneração</Name>: mais 2 de vida por segundo por 8 minutos. Água engarrafada, Nascer do Dia e cogumelo.
                      </li>
                      <li>
                        <Name en="Swiftness Potion">Poção de Velocidade</Name>: 25% mais rápido por 8 minutos. Água engarrafada, <Name en="Blinkroot">Raiz Brilhante</Name> e cacto.
                      </li>
                      <li>
                        Uma pilha de <Name en="Lesser Healing Potion">Poção de Cura Simples</Name>, a 3 prata no Comerciante. E comida, pra ficar bem alimentado.
                      </li>
                    </ul>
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
              name="Olho de Cthulhu"
              en="Eye of Cthulhu"
              rows={[
                { label: "Vida", value: "2.800. Vira a segunda forma em 1.400." },
                { label: "Defesa", value: "12 na primeira forma, 0 na segunda" },
                { label: "Dano", value: "15 na primeira forma, 23 na segunda, no contato" },
                { label: "Como invocar", value: "Olho Suspeito, à noite, em qualquer lugar" },
                { label: "Quando aparece sozinho", value: "No começo da noite, 1 em 3, com alguém de 200 de vida e 11 de defesa e 4 moradores no mundo. Só até a primeira derrota." },
                {
                  label: "O que solta",
                  value: (
                    <>
                      30 a 90 de <Name en="Demonite Ore">Minério de Demonita</Name> num mundo de Corrupção ou de <Name en="Crimtane Ore">Minério de Carminita</Name> num de Carmim, 1 a 3 sementes do mal do mundo, 20 a 50 <Name en="Unholy Arrow">Flechas Profanas</Name>, 5 a 15 Poções de Cura Simples, <Name en="Binoculars">Binóculos</Name> (2,5%) e 3 ouro.
                    </>
                  ),
                },
              ]}
            />
            <div className="space-y-8">
              <Clip scene="olho-luta">A primeira forma: correndo de um lado pro outro da arena com as Botas de Hermes e atirando Flechas do Bobo, que atravessam.</Clip>
              <Clip scene="olho-troca">Na metade da vida, ele gira parado, troca a íris pela boca e volta a avançar.</Clip>
            </div>
            <Steps
              items={[
                {
                  title: "A primeira forma",
                  children: (
                    <p>
                      Ele flutua em cima de você e solta 3 ou 4 <Name en="Servant of Cthulhu">Servos de Cthulhu</Name>, olhinhos que atravessam parede e morrem com um golpe. Depois avança 3 vezes seguidas e volta pro alto. Começa a desviar quando sair o terceiro servo: costuma dar tempo de escapar da primeira investida. Os servos soltam corações e estrelas.
                    </p>
                  ),
                },
                {
                  title: "A troca de forma",
                  children: <p>Na metade da vida ele gira parado e troca a íris por uma boca cheia de dente. Enquanto gira, não ataca nem se mexe: é a hora de bater com tudo.</p>,
                },
                {
                  title: "A segunda forma",
                  children: (
                    <p>
                      Sem servos e sem defesa, mas bate mais forte e ruge a cada investida. Avança 3 vezes e para um pouco no ar, e é nessa pausa que você bate. Desviar vem antes de bater: correndo em linha reta com as Botas de Hermes, numa arena larga, dá pra escapar das investidas e atirar ao mesmo tempo.
                    </p>
                  ),
                },
                {
                  title: "Quando ele vai embora",
                  children: <p>Às 4h30, se todo mundo morrer ou se ele ficar longe demais da tela. Na próxima noite vale tudo de novo.</p>,
                },
              ]}
            />
            <Callout title="No servidor">
              No Clássico, mais gente no servidor não aumenta a vida do chefe, e o que ele solta cai uma vez só, no chão, pra dividir. A Bolsa do Tesouro com o <Name en="Shield of Cthulhu">Escudo de Cthulhu</Name> é só do modo Perito. Ele olha pro jogador que está perseguindo, então dá pra saber quem precisa correr.
            </Callout>
          </div>
        ),
      },
      {
        id: "depois",
        title: "O que muda depois",
        body: (
          <Steps
            items={[
              {
                title: "As primeiras armas do minério do mal",
                children: (
                  <>
                    <p>
                      Três minérios viram uma barra na fornalha, então uma luta já dá pelo menos 10 barras. Com 8 sai o <Name en="Demon Bow">Arco Demoníaco</Name> ou o <Name en="Tendon Bow">Arco do Tendão</Name>, com 10 o <Name en="Light's Bane">Destruidor da Luz</Name> ou o <Name en="Blood Butcherer">Açougueiro Sangrento</Name>, e com 12 os chicotes novos da 1.4.5, <Name en="Soulscourge">Soulscourge</Name> ou <Name en="Vasculash">Vasculash</Name>.
                    </p>
                    <p>A armadura e a picareta desse minério pedem também o material que só o chefe do mal do mundo solta. Isso é a próxima etapa.</p>
                  </>
                ),
              },
              {
                title: "A Dríade",
                children: (
                  <p>
                    A <Name en="Dryad">Dríade</Name> pode mudar pra uma casa vazia. Ela vende sementes e o <Name en="Purification Powder">Pó Purificador</Name>, e diz quanto do mundo é Corrupção ou Carmim.
                  </p>
                ),
              },
              {
                title: "O Caixeiro-viajante",
                children: (
                  <p>
                    O <Name en="Traveling Merchant">Caixeiro-viajante</Name> passa a poder vender o <Name en="Code 1">Código 1</Name> e o <Name en="Gray Zapinator">Zapinador Cinza</Name>.
                  </p>
                ),
              },
              {
                title: "A cura fica mais cara",
                children: <p>O preço da Enfermeira triplica: curar 100 de vida passa de 1 prata pra 3 prata, antes da felicidade dela.</p>,
              },
              {
                title: "Os moradores ficam mais fortes",
                children: <p>Desde a 1.4.5, cada chefe derrotado dá aos moradores 1,5% de velocidade de ataque, além dos bônus que eles já ganhavam.</p>,
              },
            ]}
          />
        ),
      },
      {
        id: "curiosidades",
        title: "Curiosidades",
        body: (
          <div className="space-y-8">
            <Quote by="Bestiário do Terraria, na tradução do jogo" href={S.names.href} original="A piece of Cthulhu ripped from his body centuries ago in a bloody war. It wanders the night seeking its host body... and revenge!">
              Um pedaço de Cthulhu que foi arrancado de seu corpo há séculos em uma guerra sangrenta. Ele vaga pela noite em busca de seu corpo… e de vingança!
            </Quote>
            <Facts
              items={[
                {
                  title: "Vem do Lovecraft",
                  children: <p>Ele e outros chefes do jogo partem do Cthulhu, a criatura que o escritor americano H. P. Lovecraft inventou no conto “O Chamado de Cthulhu”.</p>,
                  source: S.eye,
                },
                {
                  title: "Um dos três primeiros",
                  children: <p>O Olho, o Devorador de Mundos e o Esqueletron foram os primeiros chefes do jogo, já no lançamento, na 1.0. Na 1.0.6 a vida dele caiu de 3.000 pra 2.800.</p>,
                  source: S.eye,
                },
                {
                  title: "O troféu é um dente",
                  children: <p>O troféu que ele solta é um dente dele, que só aparece na segunda forma, quando a íris vira boca.</p>,
                  source: S.eye,
                },
                {
                  title: "Vendo em dobro",
                  children: (
                    <p>
                      A 1.4.5 corrigiu casos em que dois Olhos apareciam ao mesmo tempo. A nota da atualização brinca: “You were definitely just seeing twice.” (com certeza você só estava vendo em dobro).
                    </p>
                  ),
                  source: S.patch,
                },
                {
                  title: "Ele passa no fundo",
                  children: <p>À noite, às vezes ele aparece voando no fundo da tela só de enfeite. E depois que você ganha dele, nuvens com o formato das duas formas dele podem aparecer no céu.</p>,
                  source: S.eye,
                },
                {
                  title: "Chefe em outros jogos",
                  children: <p>Ele virou chefe em três jogos por parcerias: Dungeon Defenders 2, Don’t Starve Together (onde se chama Eye of Terror) e Palworld.</p>,
                  source: S.eye,
                },
                {
                  title: "Até no teclado",
                  children: <p>No PC, com um teclado com luz RGB, um Olho pequeno atravessa as teclas da esquerda pra direita durante a luta.</p>,
                  source: S.eye,
                },
                {
                  title: "“De Olho em Você”",
                  children: <p>A conquista por derrotar ele, “Eye on You” em inglês, chama “De Olho em Você” na tradução brasileira: “Derrote o Olho de Cthulhu, uma ameaça ocular que só aparece à noite.”</p>,
                  source: S.names,
                },
              ]}
            />
          </div>
        ),
      },
    ],
    sources: [
      S.eye,
      S.guide,
      S.summon,
      S.lens,
      S.servant,
      S.merchant,
      S.classes,
      S.campfire,
      S.lantern,
      S.ironskin,
      S.regeneration,
      S.swiftness,
      S.nurse,
      S.dryad,
      S.demonite,
      S.demonBow,
      S.tendonBow,
      S.lightsBane,
      S.soulscourge,
      S.vasculash,
      S.multiplayer,
      S.progression,
      S.patch,
      S.names,
    ],
  }
}
