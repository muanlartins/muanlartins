import type { Guide } from "@/components/site/terraria/guia/guide"
import { Boss, Callout, Classes, Clip, Facts, Name, Photo, Quote, Steps, Termo, Text, type Source } from "@/components/site/terraria/guia/parts"

/**
 * The first stage of the trail (content/terraria.ts, "primeiros-dias"): from the first day to 200 life, with the
 * Merchant and the Nurse, and King Slime as its detour. Researched 2026-12-06 on terraria.wiki.gg (1.4.5 pages and
 * patch notes); the Portuguese names are the game's own, from the wiki's copy of its pt-BR files
 * (Module:GameText/db-pt.json). Classic numbers only.
 */

const WIKI = "https://terraria.wiki.gg/wiki/"
const wiki = (page: string, label = page): Source => ({ label: `Terraria Wiki: ${label}`, href: WIKI + page })

const S = {
  progression: wiki("Guide:Game_progression", "Guide:Game progression"),
  start: wiki("Guide:Getting_started", "Guide:Getting started"),
  house: wiki("House"),
  merchant: wiki("Merchant"),
  nurse: wiki("Nurse"),
  arms: wiki("Arms_Dealer", "Arms Dealer"),
  demolitionist: wiki("Demolitionist"),
  zoologist: wiki("Leather_Whip", "Leather Whip"),
  crystal: wiki("Life_Crystal", "Life Crystal"),
  pickaxes: wiki("Pickaxes"),
  furnace: wiki("Furnace"),
  anvil: wiki("Iron_Anvil", "Iron Anvil"),
  classes: wiki("Guide:Class_setups", "Guide:Class setups"),
  flinx: wiki("Flinx_Staff", "Flinx Staff"),
  slimeWhip: wiki("Slime_Whip", "Slime Whip"),
  cobwhip: wiki("Cobwhip"),
  platinum: wiki("Platinum_armor", "Platinum armor"),
  ninja: wiki("Ninja_armor", "Ninja armor"),
  manaCrystal: wiki("Mana_Crystal", "Mana Crystal"),
  ironskin: wiki("Ironskin_Potion", "Ironskin Potion"),
  kingSlime: wiki("King_Slime", "King Slime"),
  kingSlimeGuide: wiki("Guide:King_Slime_strategies", "Guide:King Slime strategies"),
  crown: wiki("Slime_Crown", "Slime Crown"),
  multiplayer: wiki("Multiplayer"),
  patch: wiki("1.4.5"),
  happiness: wiki("Guide:NPC_Happiness", "Guide:NPC Happiness"),
  pylons: wiki("Pylons"),
  names: { label: "Texto do jogo em português (Module:GameText/db-pt.json)", href: `${WIKI}Module:GameText/db-pt.json` },
} satisfies Record<string, Source>

export function primeirosDias(): Guide {
  return {
    lede: "Do primeiro dia aos 200 de vida: a casa, a picareta melhor, os primeiros moradores e, se ela aparecer, a Geleia Rei.",
    meta: [
      { label: "Meta", value: "200 de vida" },
      { label: "Desvio", value: "Geleia Rei" },
    ],
    summary: [
      {
        title: "Casa",
        items: [
          { en: "Copper Axe", label: "Machado de Cobre", note: "corta árvore" },
          { en: "Work Bench", label: "Bancada de Trabalho", note: "10 de madeira" },
          { en: "Torch", label: "Tocha", note: "a luz da casa" },
          { en: "Wooden Chair", label: "Cadeira de Madeira", note: "4 de madeira" },
          { en: "Wood Platform", label: "Plataforma de Madeira", note: "serve de porta" },
          { label: "10 por 6 blocos", note: "fechada, com parede de fundo" },
        ],
      },
      {
        title: "Metal",
        items: [
          { en: "Furnace", label: "Fornalha", note: "20 de pedra, 4 de madeira e 3 tochas" },
          { en: "Iron Anvil", label: "Bigorna de Ferro", note: "5 barras de ferro ou chumbo" },
          { en: "Gold Pickaxe", label: "Picareta de Ouro", note: "10 barras de ouro e 4 de madeira" },
        ],
      },
      {
        title: "Moradores",
        items: [
          { en: "Merchant", label: "Comerciante", note: "mais de 50 prata no inventário" },
          { en: "Piggy Bank", label: "Porquinho", note: "dinheiro que você não perde" },
          { en: "Nurse", label: "Enfermeira", note: "depois dos 100 de vida" },
          { en: "Arms Dealer", label: "Comerciante de Armas", note: "com arma de fogo ou bala" },
          { en: "Demolitionist", label: "Especialista em Demolição", note: "com um explosivo" },
          { en: "Zoologist", label: "Zoóloga", note: "Bestiário passando de 10%" },
        ],
      },
      {
        title: "Vida",
        items: [
          { en: "Life Crystal", label: "5 Cristais da Vida", note: "20 de vida cada, dos 100 aos 200" },
          { en: "Spelunker Potion", label: "Poção do Espeleólogo", note: "mostra os cristais pela parede" },
          { en: "Lesser Healing Potion", label: "Cura Simples", note: "3 prata no Comerciante" },
        ],
      },
      {
        title: "Desvio",
        items: [
          { en: "Slime Crown", label: "Coroa de Geleia", note: "20 de gel e uma Coroa de Ouro" },
          { en: "King Slime", label: "Geleia Rei", note: "bate de cima das plataformas" },
          { en: "Solidifier", label: "Solidificador", note: "sempre cai" },
          { en: "Ninja Hood", label: "Armadura de ninja", note: "1 em 3 cada peça" },
        ],
      },
    ],
    sections: [
      {
        id: "o-que-fazer",
        title: "O que fazer",
        description: "Na ordem em que costuma acontecer. Nada aqui tem chefe: é montar a base e ficar mais forte.",
        body: (
          <div className="space-y-8">
            <Steps
              items={[
                {
                  title: "Madeira e a bancada",
                  children: (
                    <p>
                      Corta árvore com o <Name en="Copper Axe">Machado de Cobre</Name> que o personagem já traz. Com 10 de madeira sai a <Name en="Work Bench">Bancada de Trabalho</Name>, e quase tudo do começo é feito nela: móveis, armas de madeira, plataformas.
                    </p>
                  ),
                },
                {
                  title: "Uma casa antes da noite",
                  children: (
                    <>
                      <p>
                        Uma casa que serve pra morador precisa estar fechada (blocos, portas ou plataformas em volta), ter parede de fundo colocada por você e ter pelo menos 60 blocos de área contando as bordas: 10 de largura por 6 de altura já dá. Dentro, um de cada: luz, mesa, cadeira e porta.
                      </p>
                      <p>
                        O mais barato que cumpre tudo: uma <Name en="Torch">Tocha</Name>, a própria bancada como mesa, uma <Name en="Wooden Chair">Cadeira de Madeira</Name> (4 de madeira) e uma <Name en="Wood Platform">Plataforma de Madeira</Name> como porta. Pra testar, abre o menu de <Termo en="House">moradia</Termo> no inventário e usa a interrogação dentro da casa.
                      </p>
                      <p>Faz duas ou três casas de uma vez. Cada morador novo precisa da dele.</p>
                      <Photo
                        scene="casa"
                        scale={4}
                        marks={[
                          { x: 20, y: 42, label: "Fechada: 10 por 6 blocos, contando a borda" },
                          { x: 28, y: 26, label: "Parede de fundo, colocada por você" },
                          { x: 77, y: 33, label: "Luz: a Tocha" },
                          { x: 38, y: 53, label: "Mesa: a própria Bancada de Trabalho" },
                          { x: 55, y: 39, label: "Cadeira" },
                          { x: 92, y: 44, label: "Porta" },
                        ]}
                      >
                        Essa casa montada no jogo, com uma Porta de Madeira no lugar da plataforma.
                      </Photo>
                    </>
                  ),
                },
                {
                  title: "Fornalha e bigorna",
                  children: (
                    <p>
                      A <Name en="Furnace">Fornalha</Name> sai na bancada com 20 de pedra, 4 de madeira e 3 tochas, e transforma minério em barra. Com 5 barras de ferro (ou de chumbo) sai a <Name en="Iron Anvil">Bigorna de Ferro</Name>, onde nasce quase todo item de metal. Bancada, fornalha e bigorna são as três estações do começo.
                    </p>
                  ),
                },
                {
                  title: "Uma picareta melhor",
                  children: (
                    <>
                      <p>
                        A de cobre tem 35% de força. Cada minério novo dá uma picareta mais forte: ferro 40%, chumbo 43%, prata 45%, tungstênio 50%, ouro 55%, platina 59%. Mira na <Name en="Gold Pickaxe">Picareta de Ouro</Name> (10 barras de ouro e 4 de madeira) ou na de platina.
                      </p>
                      <p>Elas importam mais pra frente: no subterrâneo, o minério do mal do mundo só sai com picareta de ouro pra cima.</p>
                    </>
                  ),
                },
                {
                  title: "O Comerciante",
                  children: (
                    <p>
                      O <Name en="Merchant">Comerciante</Name> muda pra uma casa vazia quando os jogadores somam mais de 50 moedas de prata no inventário. Moeda em baú não conta. Ele vende o <Name en="Piggy Bank">Porquinho</Name> (1 ouro), que guarda dinheiro que você não perde ao morrer, a bigorna (50 prata), <Name en="Lesser Healing Potion">Poção de Cura Simples</Name> (3 prata), corda e tocha.
                    </p>
                  ),
                },
                {
                  title: "Os Cristais da Vida",
                  children: (
                    <>
                      <p>
                        Cada <Name en="Life Crystal">Cristal da Vida</Name> dá 20 de vida máxima, pra sempre, até 15 cristais (400 de vida). Eles ficam do subterrâneo pra baixo, nunca no <Name en="The Underworld">Submundo</Name> nem no <Name en="The Dungeon">Calabouço</Name>, e saem com a picareta. Cinco cristais levam você dos 100 aos 200.
                      </p>
                      <p>
                        A <Name en="Underground Jungle">Selva Subterrânea</Name> tem muito espaço aberto e costuma ter vários. A <Name en="Spelunker Potion">Poção do Espeleólogo</Name> mostra os cristais através das paredes.
                      </p>
                    </>
                  ),
                },
                {
                  title: "A Enfermeira",
                  children: (
                    <p>
                      A <Name en="Nurse">Enfermeira</Name> chega quando o Comerciante já mora no mundo, tem casa vazia e alguém passou dos 100 de vida máxima, ou seja, logo depois do primeiro cristal. Ela cura toda a vida e tira os efeitos ruins na hora, cobrando 1 cobre por ponto de vida e 1 prata por efeito. O preço sobe a cada chefe derrotado.
                    </p>
                  ),
                },
                {
                  title: "Os outros moradores do começo",
                  children: (
                    <p>
                      O <Name en="Arms Dealer">Comerciante de Armas</Name> vem quando alguém carrega uma arma de fogo ou uma bala no inventário. O <Name en="Demolitionist">Especialista em Demolição</Name>, quando alguém carrega um explosivo. A <Name en="Zoologist">Zoóloga</Name>, quando o Bestiário passa de 10%. Todos precisam de casa vazia.
                    </p>
                  ),
                },
                {
                  title: "200 de vida",
                  children: (
                    <p>
                      É aqui que o jogo começa a andar sozinho. Com alguém do servidor nos 200 de vida máxima, o Olho de Cthulhu pode aparecer à noite (a próxima página explica quando), e o Exército Goblin pode chegar de manhã depois que alguém quebrar uma esfera ou coração do mal do mundo.
                    </p>
                  ),
                },
              ]}
            />
            <Callout title="Mudou na 1.4.5">
              Morador agora pode chegar mesmo sem casa pronta, um por dia, e vai embora ao anoitecer se continuar sem casa. A interrogação do menu de moradia mostra na tela o que falta, e quem chega sem casa tem uma opção de conversa explicando como construir.
            </Callout>
          </div>
        ),
      },
      {
        id: "casas",
        title: "Ideias de casa",
        description: "A mesma casa em cinco conjuntos de móveis do jogo, montada no próprio jogo, pra copiar ou se inspirar. Cada material faz a sua cama, mesa, cadeira, estante, lustre, vela e porta.",
        body: (
          <div className="grid max-w-[48rem] gap-x-6 gap-y-8 sm:grid-cols-2">
            <Photo scene="casa-madeira" credit={false}>
              <Name en="Wood">Madeira</Name>, com um <Name en="Copper Chandelier">Lustre de Cobre</Name>: a madeira comum não faz lustre.
            </Photo>
            <Photo scene="casa-boreal" credit={false}>
              <Name en="Boreal Wood">Madeira Boreal</Name>
            </Photo>
            <Photo scene="casa-palmeira" credit={false}>
              <Name en="Palm Wood">Madeira de Palmeira</Name>
            </Photo>
            <Photo scene="casa-mogno" credit={false}>
              <Name en="Rich Mahogany">Mogno</Name>
            </Photo>
            <Photo scene="casa-abobora" credit={false}>
              <Name en="Pumpkin">Abóbora</Name>
            </Photo>
          </div>
        ),
      },
      {
        id: "bairros",
        title: "Quem mora onde",
        description: "Cada morador gosta de um bioma e de alguns vizinhos, e feliz cobra menos. Estes são os grupos que a wiki sugere pra quando todos já chegaram, depois da Plantera: cada um no seu bioma, nos móveis de lá, com o pilar de lá.",
        body: (
          <div className="max-w-[52rem] space-y-8">
            <Text>
              <p>
                Desde a 1.4.5, quem vende coisas vende o Pilar de Teleporte do bioma onde você está, sem precisar estar feliz: basta outro morador por perto, fora da Corrupção e do Carmim. E o pilar só leva e traz com dois moradores com casa perto dele. Faltam dois grupos nas fotos, os de baixo da terra: <Termo en="Tavernkeep">Taberneiro</Termo> e <Termo en="Demolitionist">Especialista em Demolição</Termo> no Subterrâneo Consagrado, <Termo en="Goblin Tinkerer">Inventor Goblin</Termo>, <Termo en="Mechanic">Mecânica</Termo> e <Termo en="Princess">Princesa</Termo> na Neve Subterrânea.
              </p>
            </Text>
            <Photo scene="bairro-floresta" credit={false}>
              <strong className="font-medium">Floresta.</strong> <Termo en="Zoologist">Zoóloga</Termo>, <Termo en="Golfer">Golfista</Termo> e <Termo en="Merchant">Comerciante</Termo>, em madeira, com o <Name en="Forest Pylon">Pilar da Floresta</Name>.
            </Photo>
            <Photo scene="bairro-selva" credit={false}>
              <strong className="font-medium">Selva.</strong> <Termo en="Dryad">Dríade</Termo>, <Termo en="Painter">Pintor</Termo> e <Termo en="Witch Doctor">Médico Bruxo</Termo>, em mogno, com o <Name en="Jungle Pylon">Pilar da Selva</Name>.
            </Photo>
            <Photo scene="bairro-oceano" credit={false}>
              <strong className="font-medium">Oceano.</strong> <Termo en="Stylist">Cabeleireira</Termo>, <Termo en="Angler">Pescador</Termo> e <Termo en="Pirate">Pirata</Termo>, em madeira de palmeira, com o <Name en="Ocean Pylon">Pilar do Oceano</Name>.
            </Photo>
            <Photo scene="bairro-deserto" credit={false}>
              <strong className="font-medium">Deserto.</strong> <Termo en="Nurse">Enfermeira</Termo>, <Termo en="Dye Trader">Comerciante de Tinturas</Termo> e <Termo en="Arms Dealer">Comerciante de Armas</Termo>, em arenito, com o <Name en="Desert Pylon">Pilar do Deserto</Name>.
            </Photo>
            <Photo scene="bairro-neve" credit={false}>
              <strong className="font-medium">Neve.</strong> <Termo en="Tax Collector">Cobrador de Impostos</Termo>, <Termo en="Steampunker">Steampunker</Termo> e <Termo en="Cyborg">Ciborgue</Termo>, em madeira boreal, com o <Name en="Snow Pylon">Pilar da Neve</Name>.
            </Photo>
            <Photo scene="bairro-sagrado" credit={false}>
              <strong className="font-medium">Sagrado.</strong> <Termo en="Party Girl">Garota da Festa</Termo> e <Termo en="Wizard">Feiticeiro</Termo>, em madeira pérola, com o <Name en="Hallow Pylon">Pilar Consagrado</Name>.
            </Photo>
            <Photo scene="bairro-cogumelo" credit={false}>
              <strong className="font-medium">Cogumelo.</strong> <Termo en="Guide">Guia</Termo>, <Termo en="Clothier">Alfaiate</Termo> e <Termo en="Truffle">Trufa</Termo>, em cogumelo, com o <Name en="Mushroom Pylon">Pilar do Cogumelo</Name>.
            </Photo>
          </div>
        ),
      },
      {
        id: "equipamento",
        title: "Equipamento por classe",
        description: "No começo, qualquer arma serve. O que segue é o melhor que dá pra juntar antes do primeiro chefe.",
        body: (
          <Classes
            id="primeiros-dias"
            sets={{
              guerreiro: {
                armor: (
                  <p>
                    A armadura de platina (<Name en="Platinum Helmet">Elmo de Platina</Name> e o resto do conjunto) dá 20 de defesa com o bônus de conjunto. A de ouro é quase igual. A do gladiador sai dos <Name en="Hoplite">Hoplite</Name> das cavernas de mármore.
                  </p>
                ),
                weapons: (
                  <p>
                    <Name en="Enchanted Boomerang">Bumerangue Encantado</Name>, <Name en="Flaming Mace">Maça Flamejante</Name>, a <Name en="Spear">Lança</Name> dos baús da superfície e as espadas de minério. Se aparecer, a <Name en="Enchanted Sword">Espada Encantada</Name> ou a <Name en="Starfury">Fúria das Estrelas</Name> das ilhas flutuantes.
                  </p>
                ),
                accessories: (
                  <p>
                    <Name en="Hermes Boots">Botas de Hermes</Name> e <Name en="Cloud in a Bottle">Nuvem na Garrafa</Name>, dos baús de ouro das cabanas do subterrâneo. Valem pra todas as classes.
                  </p>
                ),
                extra: (
                  <p>
                    <Name en="Ironskin Potion">Poção de Pele de Ferro</Name>: mais 8 de defesa por 8 minutos.
                  </p>
                ),
              },
              atirador: {
                armor: (
                  <p>
                    A armadura de platina ou, se a <Name en="King Slime">Geleia Rei</Name> já caiu, a de ninja (<Name en="Ninja Hood">Capuz de Ninja</Name>, camiseta e calça): 9 de defesa, mais 9% de chance de crítico e 20% de velocidade.
                  </p>
                ),
                weapons: (
                  <p>
                    <Name en="Gold Bow">Arco de Ouro</Name> ou de platina com <Name en="Frostburn Arrow">Flecha de Queimadura de Gelo</Name>. <Name en="Shuriken">Estrela Ninja</Name> e <Name en="Throwing Knife">Faca de Arremessar</Name> servem enquanto não tem arco. <Name en="Grenade">Granada</Name>, se o Especialista em Demolição já chegou.
                  </p>
                ),
                accessories: <p>Botas de Hermes e Nuvem na Garrafa.</p>,
                extra: (
                  <p>
                    <Name en="Archery Potion">Poção do Arqueiro</Name> quando for brigar com arco.
                  </p>
                ),
              },
              mago: {
                armor: (
                  <p>
                    <Name en="Wizard Hat">Chapéu de Mago</Name> ou <Name en="Magic Hat">Chapéu Mágico</Name> com um roupão. O <Name en="Amethyst Robe">Roupão Ametista</Name> (um <Name en="Robe">Roupão</Name> e 10 ametistas no tear) combina com os cajados de gema.
                  </p>
                ),
                weapons: (
                  <p>
                    A <Name en="Wand of Sparking">Varinha Brilhante</Name> dos baús da superfície, que vira a <Name en="Wand of Frosting">Varinha Congelante</Name>. Depois, os cajados de gema: o <Name en="Ruby Staff">Cajado de Rubi</Name> sai com 7 barras de ouro e 8 rubis.
                  </p>
                ),
                accessories: <p>Botas de Hermes e Nuvem na Garrafa.</p>,
                extra: (
                  <p>
                    <Name en="Mana Crystal">Cristal de Mana</Name>: 5 <Name en="Fallen Star">Estrelas Caídas</Name> cada, mais 20 de mana, até 9 cristais (200 de mana). <Name en="Lesser Mana Potion">Poção de Mana Simples</Name> no Comerciante, a 1 prata.
                  </p>
                ),
              },
              invocador: {
                armor: (
                  <p>
                    O <Name en="Flinx Fur Coat">Casaco de Pele de Flinx</Name> (10 de seda, 8 de pele de flinx e 8 barras de ouro, no tear) é a única peça de invocador agora: mais 5% de dano de invocação.
                  </p>
                ),
                weapons: (
                  <>
                    <p>
                      <Name en="Flinx Staff">Cajado de Flinx</Name> (6 <Name en="Flinx Fur">Pele de Flinx</Name> e 10 barras de ouro, na bancada), <Name en="Finch Staff">Cajado do Canário</Name> (1 em 3 nos <Name en="Living Wood Chest">Baús de Madeira Viva</Name>) ou <Name en="Abigail's Flower">Flor de Abigail</Name>.
                    </p>
                    <p>
                      Chicotes: <Name en="Cobwhip">Cobwhip</Name> (30 teias e 10 de madeira, no tear), <Name en="Leather Whip">Chicote de Couro</Name> (5 ouro na Zoóloga) e, depois da Geleia Rei, o <Name en="Slime Whip">Chicote de Geleia</Name> (50 de gel no <Name en="Solidifier">Solidificador</Name>).
                    </p>
                  </>
                ),
                accessories: <p>Botas de Hermes e Nuvem na Garrafa.</p>,
                extra: (
                  <p>
                    Desde a 1.4.5, invocar não gasta mana, e as marcas de chicotes diferentes não somam mais: o último chicote que acertou é o que vale.
                  </p>
                ),
              },
            }}
          />
        ),
      },
      {
        id: "desvios",
        title: "No caminho, se der",
        description: "A Geleia Rei não é obrigatória. Ela pode aparecer sozinha, e o que ela solta ajuda bastante no começo.",
        body: (
          <div className="space-y-8">
            <Boss
              name="Geleia Rei"
              en="King Slime"
              rows={[
                { label: "Vida", value: "2.000" },
                { label: "Defesa", value: "10" },
                { label: "Dano", value: "40, no contato" },
                {
                  label: "Como invocar",
                  value: (
                    <>
                      <Name en="Slime Crown">Coroa de Geleia</Name>: 20 de gel e uma <Name en="Gold Crown">Coroa de Ouro</Name> ou de platina, num <Termo en="Demon Altar">altar do mal do mundo</Termo>. Funciona em qualquer lugar, a qualquer hora.
                    </>
                  ),
                },
                {
                  label: "Quando aparece sozinha",
                  value: (
                    <>
                      De dia, nas pontas do mapa (o sexto da esquerda e o da direita), em grama: 1 chance em 300 no lugar de uma geleia comum. Ou matando 150 geleias durante a <Name en="Slime Rain">Chuva de Geleias</Name> (75, se ela já foi derrotada).
                    </>
                  ),
                },
                {
                  label: "O que solta",
                  value: (
                    <>
                      Sempre o Solidificador. Uma peça da armadura de ninja (1 em 3 cada), a <Name en="Slime Gun">Arma de Geleia</Name> (66,67%) ou o <Name en="Slime Hook">Gancho de Geleia</Name> (33,33%), a <Name en="Slimy Saddle">Sela de Geleia</Name> (25%), o <Name en="Slime Staff">Cajado da Geleia</Name> (3,33%), 5 a 15 Poções de Cura Simples e 1 ouro.
                    </>
                  ),
                },
              ]}
            />
            <Clip scene="geleia-rei-luta">Duas fileiras de plataforma sobre a grama, com tochas: ela pula embaixo e o <Name en="Gold Bow">Arco de Ouro</Name> atira de cima.</Clip>
            <Steps
              items={[
                {
                  title: "Os pulos",
                  children: (
                    <p>
                      Ela pula sempre na mesma ordem: dois normais, um baixo e um alto, de até 17,2 blocos. Entre um pulo e outro ela para 1 segundo. Quanto menos vida, mais rápido: abaixo de 10%, a pausa cai pra 0,17 segundo. Ela também encolhe, de 125% pra 75% do tamanho.
                    </p>
                  ),
                },
                {
                  title: "As geleias azuis",
                  children: (
                    <p>
                      A cada 5% de vida que ela perde, saem 1 a 3 <Name en="Blue Slime">Geleias Azuis</Name>. Na morte, mais 4 a 7. Arma que atravessa inimigo resolve as duas coisas de uma vez, e as geleias soltam corações e estrelas.
                    </p>
                  ),
                },
                {
                  title: "O teleporte",
                  children: (
                    <p>
                      Se tem bloco entre vocês, ou se você fica mais de 10 blocos acima ou abaixo dela, começa uma contagem de 5 segundos e ela aparece perto de você. Antes, ela encolhe e some. Na 1.4.5 ela passou a poder cair em cima de plataforma.
                    </p>
                  ),
                },
                {
                  title: "A arena",
                  children: (
                    <p>
                      Ela não atravessa bloco. Uma ou duas fileiras longas de plataforma acima do chão bastam: ela volta pro chão, e você bate de cima. Se ela subir junto, desce um pouco e sobe de novo, que ela cai.
                    </p>
                  ),
                },
              ]}
            />
            <Callout title="No Clássico">
              A Bolsa do Tesouro, com o <Name en="Royal Gel">Gel Real</Name>, é do modo Perito. No Clássico tudo cai no chão, uma vez só, pro servidor inteiro dividir. Ganhar dela a primeira vez traz a <Name en="Nerdy Slime">Geleia Nerdy</Name>, um mascote da cidade.
            </Callout>
          </div>
        ),
      },
      {
        id: "curiosidades",
        title: "Curiosidades",
        body: (
          <div className="space-y-8">
            <Quote by="Bestiário do Terraria, na tradução do jogo" href={S.names.href} original="Slimes normally aren't intelligent, but occasionally they merge together to become a powerful force to swallow all things.">
              As geleias normalmente não são inteligentes, mas às vezes elas se unem e se transformam em uma força poderosa que engole tudo.
            </Quote>
            <Facts
              items={[
                {
                  title: "“Shinobi Safadinho”",
                  children: (
                    <p>
                      A conquista de derrotar a Geleia Rei se chama “Slippery Shinobi” em inglês. Na tradução brasileira virou “Shinobi Safadinho”. E a descrição mistura os gêneros: “Derrote a Geleia Rei, o senhor de tudo que é pegajoso.”
                    </p>
                  ),
                  source: S.names,
                },
                {
                  title: "O ninja lá dentro",
                  children: (
                    <p>
                      A armadura de ninja que ela solta vem do ninja preso no corpo dela. O Redigit, criador do jogo, disse uma vez que o ninja é o irmão do Guia, engolido depois de perder a luta. A própria wiki trata isso como piada, não como história oficial.
                    </p>
                  ),
                  source: S.kingSlime,
                },
                {
                  title: "Nem sempre teve coroa",
                  children: <p>Na versão 1.1, quando a coroa que invoca ela foi criada, o desenho da Geleia Rei não tinha nem a coroa nem o ninja. Sem os dois, ela parece uma Geleia Azul gigante.</p>,
                  source: S.kingSlime,
                },
                {
                  title: "Fácil, mas bate forte",
                  children: <p>Muita gente acha ela o chefe mais fácil do jogo, e ainda assim o dano de contato dela é o segundo maior entre os chefes de antes do <Termo en="Hardmode">hardmode</Termo> no Clássico. Só a Parede de Carne bate mais.</p>,
                  source: S.kingSlime,
                },
                {
                  title: "Lava machuca",
                  children: <p>Ela é um dos dois únicos chefes que tomam dano de lava. O outro é o Golem.</p>,
                  source: S.kingSlime,
                },
                {
                  title: "Sem cristal, sem chuva",
                  children: <p>Na 1.4.5, dia de vento e chuva só acontecem quando alguém no mundo já usou pelo menos um Cristal da Vida. Mundo novo começa com tempo bom.</p>,
                  source: S.patch,
                },
                {
                  title: "Quantos cristais existem",
                  children: <p>Um mundo pequeno gera até 100 Cristais da Vida, um médio até 230 e um grande até 403. Cada jogador usa no máximo 15, então mesmo um servidor cheio não esgota um mundo médio.</p>,
                  source: S.crystal,
                },
              ]}
            />
          </div>
        ),
      },
    ],
    sources: [
      S.progression,
      S.happiness,
      S.pylons,
      S.start,
      S.house,
      S.furnace,
      S.anvil,
      S.pickaxes,
      S.merchant,
      S.crystal,
      S.nurse,
      S.arms,
      S.demolitionist,
      S.zoologist,
      S.classes,
      S.platinum,
      S.ninja,
      S.flinx,
      S.cobwhip,
      S.slimeWhip,
      S.manaCrystal,
      S.ironskin,
      S.kingSlime,
      S.kingSlimeGuide,
      S.crown,
      S.multiplayer,
      S.patch,
      S.names,
    ],
  }
}
