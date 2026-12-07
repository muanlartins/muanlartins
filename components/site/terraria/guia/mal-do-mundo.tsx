import type { Guide } from "@/components/site/terraria/guia/guide"
import { Boss, Callout, Classes, Clip, Facts, Name, Quote, Steps, Termo, Text, type Source } from "@/components/site/terraria/guia/parts"

/**
 * The third stage of the trail (content/terraria.ts, "mal-do-mundo"): the world's evil, its boss (the Eater of Worlds
 * in the Corruption, the Brain of Cthulhu in the Crimson) and its ore, with the Goblin Army as the detour. Researched
 * 2026-12-06 on terraria.wiki.gg (the bosses', biomes' and items' pages and the strategy guides, for 1.4.5, and the
 * patch notes); the Portuguese names and in-game lines are the game's own, from the wiki's copy of its pt-BR files
 * (Module:GameText/db-pt.json). Classic numbers only.
 */

const WIKI = "https://terraria.wiki.gg/wiki/"
const wiki = (page: string, label = page): Source => ({ label: `Terraria Wiki: ${label}`, href: WIKI + page })

const S = {
  corruption: wiki("The_Corruption", "The Corruption"),
  crimson: wiki("The_Crimson", "The Crimson"),
  orb: wiki("Shadow_Orb", "Shadow Orb"),
  heart: wiki("Crimson_Heart", "Crimson Heart"),
  eater: wiki("Eater_of_Worlds", "Eater of Worlds"),
  eaterGuide: wiki("Guide:Eater_of_Worlds_strategies", "Guide:Eater of Worlds strategies"),
  brain: wiki("Brain_of_Cthulhu", "Brain of Cthulhu"),
  brainGuide: wiki("Guide:Brain_of_Cthulhu_strategies", "Guide:Brain of Cthulhu strategies"),
  creeper: wiki("Creeper"),
  wormFood: wiki("Worm_Food", "Worm Food"),
  spine: wiki("Bloody_Spine", "Bloody Spine"),
  demonite: wiki("Demonite_Ore", "Demonite Ore"),
  crimtane: wiki("Crimtane_Ore", "Crimtane Ore"),
  shadowArmor: wiki("Shadow_armor", "Shadow armor"),
  crimsonArmor: wiki("Crimson_armor", "Crimson armor"),
  nightmare: wiki("Nightmare_Pickaxe", "Nightmare Pickaxe"),
  deathbringer: wiki("Deathbringer_Pickaxe", "Deathbringer Pickaxe"),
  lightsBane: wiki("Light's_Bane", "Light's Bane"),
  butcherer: wiki("Blood_Butcherer", "Blood Butcherer"),
  demonBow: wiki("Demon_Bow", "Demon Bow"),
  tendonBow: wiki("Tendon_Bow", "Tendon Bow"),
  musket: wiki("Musket"),
  undertaker: wiki("The_Undertaker", "The Undertaker"),
  vilethorn: wiki("Vilethorn"),
  crimsonRod: wiki("Crimson_Rod", "Crimson Rod"),
  starpower: wiki("Band_of_Starpower", "Band of Starpower"),
  panic: wiki("Panic_Necklace", "Panic Necklace"),
  soulscourge: wiki("Soulscourge"),
  vasculash: wiki("Vasculash"),
  classes: wiki("Guide:Class_setups", "Guide:Class setups"),
  meteorite: wiki("Meteorite"),
  hellstone: wiki("Hellstone"),
  nurse: wiki("Nurse"),
  goblins: wiki("Goblin_Army", "Goblin Army"),
  goblinsGuide: wiki("Guide:Goblin_Army_strategies", "Guide:Goblin Army strategies"),
  standard: wiki("Goblin_Battle_Standard", "Goblin Battle Standard"),
  tinkerer: wiki("Goblin_Tinkerer", "Goblin Tinkerer"),
  multiplayer: wiki("Multiplayer"),
  patch: wiki("1.4.5"),
  names: { label: "Texto do jogo em português (Module:GameText/db-pt.json)", href: `${WIKI}Module:GameText/db-pt.json` },
} satisfies Record<string, Source>

export function malDoMundo(): Guide {
  return {
    lede: "A Corrupção ou o Carmim: quebrar o que mora no fundo dos abismos, o chefe que isso acorda e o minério que só ele solta.",
    meta: [
      { label: "Devorador de Mundos", value: "10.050 de vida" },
      { label: "Cérebro de Cthulhu", value: "1.250 de vida e 20 Creepers" },
    ],
    summary: [
      {
        title: "Abismos",
        items: [
          { en: "Shadow Orb", label: "Esferas das Sombras", note: "no fundo dos abismos da Corrupção" },
          { en: "Crimson Heart", label: "Corações de Carmim", note: "na ponta dos dedos do Carmim" },
          { en: "Bomb", label: "Bomba ou Dinamite", note: "a pedra em volta não sai com picareta" },
          { en: "Purification Powder", label: "Pó Purificador", note: "da Dríade, vira pedra comum" },
        ],
      },
      {
        title: "Arena",
        items: [
          { en: "Wood Platform", label: "Fileiras de plataforma", note: "alta e estreita pro Devorador" },
          { en: "Bed", label: "Cama", note: "perto da arena" },
          { en: "Magic Mirror", label: "Espelho Mágico", note: "pra voltar dos abismos" },
          { en: "Ironskin Potion", label: "Pele de Ferro", note: "as mesmas poções do Olho" },
          { en: "Regeneration Potion", label: "Regeneração" },
          { en: "Swiftness Potion", label: "Velocidade" },
        ],
      },
      {
        title: "Invocar",
        items: [
          { label: "A terceira quebrada", note: "o chefe aparece ali mesmo" },
          { en: "Worm Food", label: "Comida de Verme", note: "30 de Pó Infame e 15 Pedaços Podres" },
          { en: "Bloody Spine", label: "Espinha Sangrenta", note: "30 de Pó Terrível e 15 Vértebras" },
        ],
      },
      {
        title: "Lutar",
        items: [
          { label: "Sem sair do bioma", note: "senão ele foge pro fundo e some" },
          { en: "Eater of Worlds", label: "Devorador de Mundos", note: "mira na cabeça ou na cauda" },
          { en: "Creeper", label: "20 Creepers", note: "primeiro, com arma que atravessa" },
          { en: "Brain of Cthulhu", label: "Cérebro de Cthulhu", note: "empurrão segura ele longe" },
        ],
      },
      {
        title: "Ganhar",
        items: [
          { en: "Demonite Ore", label: "Demonita ou Carminita", note: "o minério que só o chefe solta" },
          { en: "Shadow Scale", label: "Placa das Sombras", note: "ou Amostra de Tecido, no Carmim" },
          { en: "Nightmare Pickaxe", label: "Picareta de Pesadelos", note: "ou da Morte: quebra a Pedra Infernal" },
          { en: "Shadow Helmet", label: "Armadura do mal", note: "60 barras e 45 placas ou amostras" },
          { en: "Meteorite", label: "Meteorito", note: "cai depois da primeira vitória" },
        ],
      },
    ],
    sections: [
      {
        id: "o-que-fazer",
        title: "O que fazer",
        body: (
          <div className="space-y-8">
            <Text>
              <p>
                Todo mundo tem um bioma do mal, e só um: a <Name en="The Corruption">Corrupção</Name>, roxa e podre, ou o <Name en="The Crimson">Carmim</Name>, vermelho e de carne. Cada um tem o seu chefe e o seu minério, e o caminho é o mesmo nos dois.
              </p>
            </Text>
            <Steps
              items={[
                {
                  title: "Acha os abismos",
                  children: (
                    <>
                      <p>
                        Na Corrupção, os <Termo en="Chasm">abismos</Termo> descem retos e terminam nas <Name en="Shadow Orb">Esferas das Sombras</Name>. No Carmim, a entrada leva a uma caverna redonda, que se divide em “dedos”, e cada dedo termina num <Name en="Crimson Heart">Coração de Carmim</Name>. Os dois brilham, roxo ou vermelho.
                      </p>
                      <p>Cair num abismo machuca. Cobre a boca com plataforma e leva gancho ou corda pra sair.</p>
                    </>
                  ),
                },
                {
                  title: "Abre caminho até elas",
                  children: (
                    <p>
                      A <Name en="Ebonstone Block">Pedra de Ébano</Name> e a <Name en="Crimstone Block">Pedra Carmim</Name> em volta não saem com picareta de minério. Usa <Name en="Bomb">Bomba</Name> ou <Name en="Dynamite">Dinamite</Name>, ou o <Name en="Purification Powder">Pó Purificador</Name> da Dríade, que transforma esses blocos em pedra comum.
                    </p>
                  ),
                },
                {
                  title: "Quebra as duas primeiras",
                  children: (
                    <>
                      <p>
                        Com martelo ou explosivo. A primeira de cada mundo sempre solta uma arma de fogo e 100 balas: o <Name en="Musket">Mosquete</Name> na Corrupção, <Name en="The Undertaker">O Coveiro</Name> no Carmim. Com ela no inventário, o <Name en="Arms Dealer">Comerciante de Armas</Name> pode chegar. As outras soltam um de cinco itens, cada um com 20% de chance.
                      </p>
                      <p>Quebrar a primeira também libera o Exército Goblin, que pode chegar em qualquer manhã se alguém tiver 200 de vida (desvios, abaixo).</p>
                    </>
                  ),
                },
                {
                  title: "A terceira acorda o chefe",
                  children: (
                    <>
                      <p>
                        A cada três quebradas, o chefe aparece na hora, ali mesmo. Arruma a arena antes. No Carmim, a wiki sugere deixar pra depois o coração mais perto da caverna principal: as duas primeiras são as mais incômodas, a terceira é a do lado da arena.
                      </p>
                      <p>
                        Dá pra chamar sem quebrar nada. Na Corrupção, a <Name en="Worm Food">Comida de Verme</Name> (30 de <Name en="Vile Powder">Pó Infame</Name> e 15 <Name en="Rotten Chunk">Pedaços Podres</Name>). No Carmim, a <Name en="Bloody Spine">Espinha Sangrenta</Name> (30 de <Name en="Vicious Powder">Pó Terrível</Name> e 15 <Name en="Vertebra">Vértebras</Name>). As duas saem num <Termo en="Demon Altar">altar</Termo> e só funcionam dentro do bioma.
                      </p>
                    </>
                  ),
                },
                {
                  title: "Luta sem sair do bioma",
                  children: <p>Se ninguém estiver na Corrupção ou no Carmim, o chefe foge pro fundo e some. Voltando antes de ele sumir, a luta continua.</p>,
                },
                {
                  title: "Faz o equipamento novo",
                  children: (
                    <>
                      <p>
                        O chefe solta o minério e o segundo material: <Name en="Shadow Scale">Placa das Sombras</Name> na Corrupção, <Name en="Tissue Sample">Amostra de Tecido</Name> no Carmim. Com os dois saem a picareta e a armadura do mal do mundo.
                      </p>
                      <p>
                        A <Name en="Nightmare Pickaxe">Picareta de Pesadelos</Name> (12 barras e 6 placas, 65% de força) ou a <Name en="Deathbringer Pickaxe">Picareta da Morte</Name> (12 barras e 6 amostras, 70%) é o que quebra a <Name en="Hellstone">Pedra Infernal</Name> do <Termo en="The Underworld">Submundo</Termo>, lá na frente.
                      </p>
                    </>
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
        description: "Contra o Devorador, arma que atravessa pega vários pedaços de uma vez. Contra o Cérebro, o empurrão segura ele longe. O que sai do mal do mundo depende de qual é o seu.",
        body: (
          <Classes
            id="mal-do-mundo"
            sets={{
              guerreiro: {
                armor: (
                  <p>
                    Platina, até ter o material do chefe. Depois, a armadura das sombras (<Name en="Shadow Helmet">Elmo das Sombras</Name>, armadura de placas e grevas: 19 de defesa, 15% de crítico e mais velocidade) ou a de carmim (<Name en="Crimson Helmet">Elmo de Carmim</Name> e o resto: 19 de defesa, 9% de dano e muito mais regeneração). Cada uma pede 60 barras e 45 placas ou amostras.
                  </p>
                ),
                weapons: (
                  <p>
                    O <Name en="Light's Bane">Destruidor da Luz</Name> (10 barras de demonita) ou o <Name en="Blood Butcherer">Açougueiro Sangrento</Name> (10 de carminita, que faz o inimigo sangrar). A <Name en="Ball O' Hurt">Bola de Dor</Name> das esferas, ou <Name en="The Rotted Fork">O Garfo Podre</Name> dos corações, uma lança que empurra bem: contra o Cérebro, isso conta muito.
                  </p>
                ),
                accessories: <p>Botas de Hermes e Nuvem na Garrafa. Se o Exército Goblin já foi, o Inventor Goblin junta acessórios.</p>,
              },
              atirador: {
                armor: <p>A das sombras ou a de carmim, como o guerreiro, ou a de fóssil.</p>,
                weapons: (
                  <>
                    <p>
                      O Mosquete ou O Coveiro. O <Name en="Demon Bow">Arco Demoníaco</Name> ou o <Name en="Tendon Bow">Arco do Tendão</Name>, 8 barras. O <Name en="Minishark">Mini-tubarão</Name> segura o Cérebro longe na segunda fase.
                    </p>
                    <p>
                      Munição: <Name en="Jester's Arrow">Flecha do Bobo</Name>, que atravessa os pedaços do Devorador e os Creepers em fila, e <Name en="Unholy Arrow">Flecha Profana</Name>. No Clássico, <Name en="Grenade">Granada</Name> funciona bem contra o Devorador: a redução de dano de explosivo dele é só do Perito.
                    </p>
                  </>
                ),
                accessories: (
                  <p>
                    <Name en="Shark Tooth Necklace">Colar do Dente de Tubarão</Name> e Botas de Hermes.
                  </p>
                ),
              },
              mago: {
                armor: (
                  <p>
                    <Name en="Wizard Hat">Chapéu de Mago</Name> com roupão, ou a armadura da selva.
                  </p>
                ),
                weapons: (
                  <p>
                    O <Name en="Vilethorn">Espinho Infame</Name> das esferas: um espinho que atravessa bloco e quantos inimigos tiver na frente. A <Name en="Crimson Rod">Varinha de Carmim</Name> dos corações: uma nuvem que chove sangue em quem estiver embaixo, boa pra limpar os Creepers. E os cajados de gema de antes.
                  </p>
                ),
                accessories: (
                  <p>
                    A <Name en="Band of Starpower">Pulseira do Poder das Estrelas</Name> (mais 40 de mana) cai das esferas. No Carmim, quem cai é o <Name en="Panic Necklace">Colar do Pânico</Name>.
                  </p>
                ),
              },
              invocador: {
                armor: (
                  <p>
                    O <Name en="Flinx Fur Coat">Casaco de Pele de Flinx</Name>, e a cabeça e as pernas que tiverem mais defesa.
                  </p>
                ),
                weapons: (
                  <>
                    <p>
                      Os chicotes novos da 1.4.5: o <Name en="Soulscourge">Soulscourge</Name> (17 de dano, 12 barras de demonita) ou o <Name en="Vasculash">Vasculash</Name> (19, de carminita). O jogo em português deixou os dois com o nome em inglês.
                    </p>
                    <p>
                      Lacaios: o <Name en="Flinx Staff">Cajado de Flinx</Name> e, se apareceu, o <Name en="Vampire Frog Staff">Cajado do Sapo Vampiro</Name>. Chicote acerta através de bloco, e o Devorador passa a luta entrando e saindo do chão.
                    </p>
                  </>
                ),
                accessories: <p>Botas de Hermes e Nuvem na Garrafa.</p>,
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
                  title: "Pro Devorador, na superfície da Corrupção",
                  children: (
                    <>
                      <p>
                        No Clássico, a wiki indica uma arena alta e estreita, com muitas fileiras de plataforma: ele sobe em linha reta atrás de você e deixa o corpo exposto. Não faz num vale, que os morros dão a ele um chão mais alto.
                      </p>
                      <p>Também não sobe demais: se o fundo da Corrupção sumir da tela no alto da arena, ele começa a ir embora. Pula do topo e vê se o fundo continua lá.</p>
                    </>
                  ),
                },
                {
                  title: "Pro Cérebro, na caverna do Carmim",
                  children: (
                    <p>
                      Ele aparece onde o terceiro coração quebrou, então a arena é a caverna redonda do abismo: fileiras de plataforma de um lado ao outro, tudo iluminado. Com o Pó Purificador da Dríade dá pra limpar a pedra carmim da caverna, e aí os inimigos do Carmim param de nascer ali durante a luta. Chamando com a Espinha Sangrenta, dá pra lutar na superfície, numa arena baixa.
                    </p>
                  ),
                },
                {
                  title: "Uma saída rápida",
                  children: (
                    <p>
                      Uma <Name en="Bed">Cama</Name> perto da arena e um <Name en="Magic Mirror">Espelho Mágico</Name>, pra voltar dos abismos de uma vez. O caminho da arena tem que continuar dentro do bioma.
                    </p>
                  ),
                },
                {
                  title: "As mesmas poções do Olho",
                  children: (
                    <p>
                      <Name en="Ironskin Potion">Pele de Ferro</Name>, <Name en="Regeneration Potion">Regeneração</Name>, <Name en="Swiftness Potion">Velocidade</Name>, Poções de Cura Simples, uma Fogueira e uma Lanterna do Coração na arena.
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
        description: "Um ou outro, conforme o mal do seu mundo.",
        body: (
          <div className="space-y-10">
            <div className="space-y-8">
              <Boss
                name="Devorador de Mundos"
                en="Eater of Worlds"
                rows={[
                  { label: "Vida", value: "10.050 no total: 67 pedaços de 150 cada" },
                  { label: "Defesa", value: "Cabeça 2, corpo 4, cauda 8" },
                  { label: "Dano", value: "Cabeça 22, corpo 13, cauda 11, no contato" },
                  { label: "Como invocar", value: "Comida de Verme, dentro da Corrupção, a qualquer hora" },
                  { label: "Quando aparece sozinho", value: "A cada três Esferas das Sombras quebradas" },
                  {
                    label: "O que solta",
                    value: (
                      <>
                        Cada pedaço que morre tem 50% de chance de soltar 2 a 5 de <Name en="Demonite Ore">Minério de Demonita</Name> e 50% de soltar 1 a 2 Placas das Sombras, e mais um tanto no fim: a luta toda rende de 20 a 395 minérios e até 134 placas. Mais 5 a 15 Poções de Cura Simples, o <Name en="Eater's Bone">Osso do Devorador</Name> (5%) e 8 prata.
                      </>
                    ),
                  },
                ]}
              />
              <Clip scene="devorador-luta">Na arena alta e estreita da Corrupção: ele sobe em linha reta por entre as plataformas, com o corpo exposto às flechas.</Clip>
              <Steps
                items={[
                  {
                    title: "Ele nasce enrolado",
                    children: <p>No começo, os pedaços aparecem enrolados no lugar e invisíveis, mas já tomam dano. Arma que atravessa nessa hora acerta muitos de uma vez.</p>,
                  },
                  {
                    title: "Ataca saindo do chão",
                    children: <p>Ele pula pra cima de você, a gravidade puxa ele de volta e ele precisa entrar num bloco (plataforma conta) pra pular de novo. Saindo do chão em velocidade máxima, chega a uns 31 blocos de altura.</p>,
                  },
                  {
                    title: "Quebra em vários",
                    children: (
                      <p>
                        Cada pedaço tem a sua vida. Matar um do meio parte ele em dois vermes, cada um com cabeça e cauda. Pra não ficar cercado, mira na cabeça (menos defesa, mais dano) ou na cauda (o contrário): matar as pontas não divide. Pedaço que sobra sozinho morre na hora.
                      </p>
                    ),
                  },
                  {
                    title: "Não precisa matar tudo",
                    children: <p>Como cada pedaço solta placa e minério, dá pra sair com material suficiente sem terminar a luta. Mas só a vitória completa traz o meteorito e o Taberneiro.</p>,
                  },
                ]}
              />
            </div>
            <div className="space-y-8">
              <Boss
                name="Cérebro de Cthulhu"
                en="Brain of Cthulhu"
                rows={[
                  { label: "Vida", value: "1.250, mais 20 Creepers de 100 cada: 3.250 no total" },
                  { label: "Defesa", value: "14. Os Creepers, 10." },
                  { label: "Dano", value: "30. Os Creepers, 20." },
                  { label: "Como invocar", value: "Espinha Sangrenta, dentro do Carmim, a qualquer hora" },
                  { label: "Quando aparece sozinho", value: "A cada três Corações de Carmim quebrados" },
                  {
                    label: "O que solta",
                    value: (
                      <>
                        40 a 90 de <Name en="Crimtane Ore">Minério de Carminita</Name>, 5 a 15 Poções de Cura Simples, o <Name en="Bone Rattle">Chocalho de Osso</Name> (5%) e 5 ouro. Cada <Name en="Creeper">Creeper</Name> tem 66,67% de chance de soltar 2 a 5 Amostras de Tecido e outra igual de soltar 5 a 12 minérios, e 50% de soltar um coração.
                      </>
                    ),
                  },
                ]}
              />
              <Clip scene="cerebro-luta">Na caverna redonda do Carmim, com plataformas de um lado ao outro: os Creepers giram em volta dele e se jogam.</Clip>
              <Steps
                items={[
                  {
                    title: "Primeira fase: os Creepers",
                    children: (
                      <p>
                        O Cérebro fica transparente e não toma dano. Ele se teletransporta perto de você e vem chegando devagar, e os 20 Creepers giram em volta dele e se jogam em você. Pula pra sair da frente pelas plataformas e bate nos Creepers quando eles se juntarem: arma que atravessa pega vários.
                      </p>
                    ),
                  },
                  {
                    title: "Segunda fase: o coração aparece",
                    children: (
                      <p>
                        Morto o último Creeper, a parte da frente do Cérebro se abre e mostra um coração. Agora ele toma dano, corre atrás de você e se teletransporta o tempo todo, e some do minimapa. Ele é o único chefe que sente empurrão: arma de muito empurrão segura ele longe.
                      </p>
                    ),
                  },
                ]}
              />
            </div>
            <Callout title="No servidor">
              No Clássico, mais gente não aumenta a vida de nenhum dos dois, e o que eles soltam cai uma vez só, pra dividir. O <Name en="Worm Scarf">Cachecol de Verme</Name> do Devorador e o <Name en="Brain of Confusion">Cérebro da Confusão</Name> vêm na Bolsa do Tesouro, que é do modo Perito.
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
                title: "Um meteorito cai",
                children: (
                  <p>
                    A primeira vitória garante um meteorito: na hora, se o chefe morreu entre meia-noite e 4h30, ou na meia-noite seguinte. O <Name en="Meteorite">Meteorito</Name> sai com picareta de tungstênio pra cima e queima quem encosta, a não ser com a <Name en="Obsidian Skull">Caveira de Obsidiana</Name>.
                  </p>
                ),
              },
              {
                title: "O Taberneiro",
                children: (
                  <p>
                    O <Name en="Tavernkeep">Taberneiro</Name> pode aparecer desmaiado pelo mundo, como <Name en="Unconscious Man">Homem Inconsciente</Name>. Acorda ele, e ele muda pra cidade.
                  </p>
                ),
              },
              {
                title: "A Dríade, se ainda não veio",
                children: <p>Ela chega depois de qualquer um dos primeiros chefes. Se o Olho ainda não caiu, vem agora.</p>,
              },
              {
                title: "Flechas Profanas à venda",
                children: <p>O Comerciante de Armas passa a vender Flecha Profana à noite.</p>,
              },
              {
                title: "A cura fica bem mais cara",
                children: <p>O preço da Enfermeira vai a 10 vezes o do começo: 10 prata por 100 de vida, antes da felicidade dela.</p>,
              },
              {
                title: "O caminho pro Submundo",
                children: <p>Com a picareta nova, a Pedra Infernal do Submundo fica ao alcance. Antes disso, a trilha passa pelo Esqueletron.</p>,
              },
            ]}
          />
        ),
      },
      {
        id: "desvios",
        title: "No caminho, se der",
        description: "O Exército Goblin não segura a trilha, mas é o que traz o Inventor Goblin, e ele muda o resto do jogo.",
        body: (
          <div className="space-y-8">
            <Boss
              name="Exército Goblin"
              en="Goblin Army"
              rows={[
                {
                  label: "Quantos abates",
                  value: "80, mais 40 por jogador com 200 de vida ou mais quando ele começa. Sozinho, 120. Com 5 jogadores assim, 280.",
                },
                {
                  label: "Como invocar",
                  value: (
                    <>
                      <Name en="Goblin Battle Standard">Estandarte de Batalha de Goblins</Name>: 10 de <Name en="Tattered Cloth">Pano Esfarrapado</Name> e 5 de madeira, no <Name en="Loom">Tear</Name>. O pano cai do <Name en="Goblin Scout">Batedor Goblin</Name>, que aparece de dia nas pontas do mapa. Só funciona com alguém de 200 de vida no mundo.
                    </>
                  ),
                },
                {
                  label: "Quando aparece sozinho",
                  value: "Ao amanhecer (4h30), 1 vez em 3, depois que alguém quebrou uma Esfera das Sombras ou um Coração de Carmim e com alguém de 200 de vida. Depois da primeira vitória, 1 em 30.",
                },
                {
                  label: "Inimigos",
                  value: (
                    <>
                      <Name en="Goblin Peon">Peão Goblin</Name>, <Name en="Goblin Thief">Ladrão Goblin</Name>, <Name en="Goblin Warrior">Guerreiro Goblin</Name>, <Name en="Goblin Archer">Arqueiro Goblin</Name> e <Name en="Goblin Sorcerer">Feiticeiro Goblin</Name>.
                    </>
                  ),
                },
                {
                  label: "O que solta",
                  value: (
                    <>
                      <Name en="Spiky Ball">Bola com Espinhos</Name> e <Name en="Harpoon">Arpão</Name>. E, vencido, libera o <Name en="Goblin Tinkerer">Inventor Goblin</Name>.
                    </>
                  ),
                },
              ]}
            />
            <Steps
              items={[
                {
                  title: "Ele vem pra cidade",
                  children: (
                    <p>
                      O exército entra por um lado do mapa (“Um exército de goblins está se aproximando do oeste!”) e anda até o ponto de nascimento do mundo, onde fica a cidade. Os goblins só aparecem perto dele ou dos moradores. Morrer ou sair do mundo não acaba a invasão, e morador morto não volta enquanto ela durar.
                    </p>
                  ),
                },
                {
                  title: "Protege as portas",
                  children: (
                    <p>
                      O Peão Goblin quebra porta fechada em vez de abrir, e o morador daquela casa vai embora. Porta aberta ele não quebra: abre as portas da cidade antes de eles chegarem.
                    </p>
                  ),
                },
                {
                  title: "Fica por cima",
                  children: (
                    <p>
                      Goblin não voa, e quase todos caem das plataformas pra chegar na sua altura. Uma fileira de plataforma acima deles deixa a luta bem mais fácil. A exceção é o Feiticeiro, que se teletransporta pro chão perto de você e atira três bolas lentas que atravessam bloco: dá pra destruir as bolas batendo nelas. As Bolas com Espinhos que eles soltam funcionam bem contra eles.
                    </p>
                  ),
                },
                {
                  title: "O Inventor Goblin",
                  children: (
                    <>
                      <p>
                        Depois da vitória, o <Name en="Bound Goblin">Goblin Amarrado</Name> aparece de vez em quando perto de quem anda pelas cavernas. Fala com ele pra soltar, e ele muda pra uma casa vazia.
                      </p>
                      <p>
                        Ele refaz o modificador de arma e acessório por um terço do valor do item, e vende as <Name en="Rocket Boots">Botas Foguete</Name> (5 ouro), o <Name en="Grappling Hook">Gancho com Corrente</Name> (2 ouro) e a <Name en="Tinkerer's Workshop">Oficina do Inventor</Name> (10 ouro), onde dois acessórios viram um só.
                      </p>
                    </>
                  ),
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
            <Quote by="Bestiário do Terraria, na tradução do jogo" href={S.names.href} original="A piece of Cthulhu torn asunder, this vile mastermind pulses with agony and aids the Crimson in an attempt to avenge its master.">
              Um pedaço arrancado de Cthulhu, este ser inteligente repleto de agonia ajuda o Carmim para tentar vingar seu mestre.
            </Quote>
            <Facts
              items={[
                {
                  title: "A Cor que Caiu do Espaço",
                  children: (
                    <p>
                      A Corrupção e as Esferas das Sombras lembram “A Cor que Caiu do Espaço”, conto do Lovecraft de 1927: um meteorito cai perto de uma cidade e apodrece a terra, as plantas e os bichos. Até a versão 1.4.0.2, quebrar uma esfera é que fazia um meteorito cair.
                    </p>
                  ),
                  source: [S.corruption, S.orb],
                },
                {
                  title: "O nome dele é Edward",
                  children: <p>O Redigit, criador do jogo, disse uma vez que o Devorador de Mundos se chama Edward. A wiki trata como piada, não como história oficial.</p>,
                  source: S.eater,
                },
                {
                  title: "331 olhos",
                  children: <p>Cinco olhos em cada pedaço do corpo e três na cabeça e na cauda: 331 olhos ao todo. Ele mede uns 195 blocos, o que daria uns 142 metros de verme. E, apesar do nome, não come bloco nenhum.</p>,
                  source: S.eater,
                },
                {
                  title: "O literal Devorador de Mundos",
                  children: (
                    <p>
                      A 1.4.5 deu a ele uma música só dele e um som novo de cavar, e corrigiu um erro em que o jogo não considerava ele um perigo, apesar de ser, nas palavras da nota, “the literal Eater of Worlds!”.
                    </p>
                  ),
                  source: [S.eater, S.patch],
                },
                {
                  title: "Por que o Cérebro não tem versão mecânica",
                  children: (
                    <p>
                      O Devorador ganhou uma versão de metal no <Termo en="Hardmode">hardmode</Termo>, o Destruidor. O Cérebro não. Os chefes mecânicos chegaram na 1.1, e o Cérebro só veio na 1.2. As páginas de história do jogo explicam de outro jeito: a <Name en="Mechanic">Mecânica</Name> nunca terminou o cérebro mecânico de Cthulhu.
                    </p>
                  ),
                  source: S.brain,
                },
                {
                  title: "A música emprestada",
                  children: <p>O Cérebro é o único chefe sem música própria: a dele é a mesma da <Name en="Frost Legion">Legião Congelada</Name>. Na 1.4.5, o Devorador e a Geleia Rei ganharam faixas novas, e o Cérebro continuou com a dele.</p>,
                  source: [S.brain, S.patch],
                },
                {
                  title: "Mão, neurônio ou boca",
                  children: <p>O abismo do Carmim, uma caverna redonda com dedos saindo dela, tem várias leituras: uma mão aberta, um coração com veias, um neurônio (combinando com o Cérebro) ou a boca de um bicho, com dentes na entrada. Os da Corrupção parecem túneis de verme.</p>,
                  source: [S.crimson, S.corruption],
                },
                {
                  title: "“Detonou, Boneco!”",
                  children: <p>A conquista de quebrar a primeira esfera ou coração, “Smashing, Poppet!” em inglês, virou “Detonou, Boneco!” na tradução brasileira.</p>,
                  source: S.names,
                },
              ]}
            />
          </div>
        ),
      },
    ],
    sources: [
      S.corruption,
      S.crimson,
      S.orb,
      S.heart,
      S.eater,
      S.eaterGuide,
      S.brain,
      S.brainGuide,
      S.creeper,
      S.wormFood,
      S.spine,
      S.demonite,
      S.crimtane,
      S.shadowArmor,
      S.crimsonArmor,
      S.nightmare,
      S.deathbringer,
      S.lightsBane,
      S.butcherer,
      S.demonBow,
      S.tendonBow,
      S.musket,
      S.undertaker,
      S.vilethorn,
      S.crimsonRod,
      S.starpower,
      S.panic,
      S.soulscourge,
      S.vasculash,
      S.classes,
      S.meteorite,
      S.hellstone,
      S.nurse,
      S.goblins,
      S.goblinsGuide,
      S.standard,
      S.tinkerer,
      S.multiplayer,
      S.patch,
      S.names,
    ],
  }
}
