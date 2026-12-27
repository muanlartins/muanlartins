import type { Guide } from "@/components/site/terraria/guia/guide"
import { Facts, Figures, Milestones, Name, Quote, SourceLine, Text, type Source } from "@/components/site/terraria/guia/parts"

/**
 * How Terraria was made, from the research of 2026-12-06: Re-Logic's own posts on the official forums, the official
 * wiki (terraria.wiki.gg: its pages on Re-Logic, each version, the seeds, the ports) and PC Gamer. Items, bosses and
 * seeds are named as the game's Brazilian translation has them (the wiki's copy of Terraria.Localization.Content,
 * Module:GameText/db-pt.json); a seed's code stays as it's typed.
 */

const WIKI = "https://terraria.wiki.gg/wiki/"
const FORUM = "https://forums.terraria.org/index.php?threads/"

const wiki = (page: string, label: string): Source => ({ label: `Wiki oficial: ${label}`, href: `${WIKI}${page}` })

const RELOGIC = wiki("Re-Logic", "Re-Logic")
const TERRARIA = wiki("Terraria", "Terraria")
const V10 = wiki("1.0", "1.0")
const V12 = wiki("1.2", "1.2")
const V13 = wiki("1.3", "1.3")
const V14 = wiki("1.4.0.1", "1.4.0.1 (Journey’s End)")
const V144 = wiki("1.4.4", "1.4.4 (Labor of Love)")
const V145 = wiki("1.4.5.0", "1.4.5.0 (Bigger and Boulder)")
const V146 = wiki("1.4.6", "1.4.6 (Crossplay: Phase One)")
const OTHERWORLD = wiki("Terraria:_Otherworld", "Terraria: Otherworld")
const TML = wiki("TModLoader", "tModLoader")
const CONSOLE = wiki("Console_version", "versão de console")
const MOBILE = wiki("Mobile_version", "versão mobile")
const CONSOLE_HISTORY = wiki("Console_version_history", "histórico da versão de console")
const MOBILE_HISTORY = wiki("Mobile_version_history", "histórico da versão mobile")
const OLD_GEN = wiki("Legacy:Old-gen_console_version", "consoles antigos")
const TERRARIA_2 = wiki("Terraria_2", "Terraria 2")
const UPCOMING = wiki("Crossplay", "o que vem por aí")
const SECRET_SEEDS = wiki("Secret_world_seeds", "seeds secretas")
const SPECIAL_SEEDS = wiki("Special_world_seeds", "seeds especiais")
const DRUNK = wiki("Drunk_world", "Drunk")
const ZENITH_SEED = wiki("Zenith_(seed)", "Zenith (seed)")
const FTW = wiki("For_the_Worthy", "For the Worthy")
const CONSTANT = wiki("The_Constant", "The Constant")
const CELEBRATION = wiki("Celebrationmk10", "Celebration Mk 10")
const CROSSOVER = wiki("Crossover_content", "conteúdo de crossover")
const DEV_ITEMS = wiki("Developer_items", "itens dos desenvolvedores")
const NAMES = { label: "Os textos do jogo em português, na wiki oficial", href: "https://terraria.wiki.gg/wiki/Module:GameText/db-pt.json" }

const LAUNCH_145: Source = { label: "Re-Logic, “Terraria 1.4.5: Bigger & Boulder - Available Now!” (2026)", href: `${FORUM}terraria-1-4-5-bigger-boulder-available-now.145773/` }
const LAUNCH_146: Source = { label: "Re-Logic, “Terraria 1.4.6 - Available Now!” (2026)", href: `${FORUM}terraria-1-4-6-available-now.152563/` }
const FIFTEEN: Source = { label: "Re-Logic, “Celebrating 15 Years of Terraria!” (2026)", href: `${FORUM}celebrating-15-years-of-terraria.149950/` }
const SOTG_FEB_26: Source = { label: "Re-Logic, State of the Game de fevereiro de 2026", href: `${FORUM}terraria-state-of-the-game-february-2026.148264/` }
const E3: Source = { label: "Re-Logic, “Re-Logic Announces Terraria: Journey's End at E3!” (2019)", href: `${FORUM}re-logic-announces-terraria-journeys-end-at-e3.80018/` }
const TML_STEAM: Source = { label: "Re-Logic, “Full Steam Ahead! tModLoader to Launch as Free DLC” (2020)", href: `${FORUM}full-steam-ahead-tmodloader-to-launch-as-free-dlc-for-terraria-with-journeys-end.88057/` }
const OW_PIPEWORKS: Source = { label: "Re-Logic, “Changing of the Guard: An Update from Otherworld” (2017)", href: `${FORUM}changing-of-the-guard-an-update-from-otherworld.56207/` }
const OW_END: Source = { label: "Re-Logic, “This is the End: Otherworld Development Cancelled” (2018)", href: `${FORUM}this-is-the-end-otherworld-development-cancelled.68594/` }
const DEAD_CELLS: Source = { label: "Re-Logic, “Terraria 1.4.5 is Coming in 2023 - including Terraria x Dead Cells!” (2022)", href: `${FORUM}terraria-1-4-5-is-coming-in-2023-including-terraria-x-dead-cells.116264/` }
const PCG_UNITY: Source = {
  label: "PC Gamer, Tyler Wilde (2023)",
  href: "https://www.pcgamer.com/terraria-developer-sticks-it-to-unity-with-dollar200k-donation-to-open-source-competitors-doesnt-even-use-unity-itself/",
}
const PCG_FINAL: Source = {
  label: "PC Gamer, Andy Chalk (2025)",
  href: "https://www.pcgamer.com/games/survival-crafting/terraria-creator-jokes-that-the-1-4-5-update-may-not-be-the-last-one-after-all-terraria-will-never-die-as-long-as-there-is-one-last-final-update/",
}

export function oJogo(): Guide {
  return {
    lede: "Quem fez Terraria, como ele chegou até aqui e por que a última atualização nunca é a última.",
    meta: [
      { label: "Lançado", value: "16/05/2011" },
      { label: "Estúdio", value: "Re-Logic" },
      { label: "Atualizações", value: "Todas de graça" },
    ],
    sections: [
      {
        id: "de-onde-veio",
        title: "De onde veio",
        body: (
          <div className="space-y-8">
            <Text>
              <p>
                Terraria é do Andrew Spinks, o Redigit, de Indiana, nos Estados Unidos. Antes dele, o Redigit era o desenvolvedor principal do Super Mario Bros. X, um jogo de fã do Mario. Parte de quem fez o SMBX com ele veio junto: o primeiro assistente de produção, um dos primeiros artistas e vários dos testadores.
              </p>
              <p>
                O jogo saiu no PC em 16 de maio de 2011. Até lá não tinha nem lista de mudanças: segundo o Blue, que acompanhou a produção, entravam itens novos a cada hora. Na véspera do lançamento, a versão 0.9.3 ainda dava às personagens femininas um som de dano próprio.
              </p>
              <p>
                Em 2020, perguntaram ao Redigit no Discord oficial quais jogos inspiraram Terraria. Ele respondeu em uma linha: Minecraft, Zelda, Castlevania, Liero e Worms. A própria Re-Logic chama o jogo de “metroidvania num sandbox”.
              </p>
            </Text>
            <SourceLine source={[RELOGIC, V10, TERRARIA, FIFTEEN]} />
            <Figures
              items={[
                { label: "Lançado", value: "2011", note: "16 de maio, no PC" },
                { label: "Inspirações", value: "5 jogos", note: "Minecraft, Zelda, Castlevania, Liero e Worms" },
                { label: "Vendidos", value: "70 milhões", note: "de cópias até maio de 2026" },
                { label: "No ar", value: "15 anos", note: "e ainda recebendo atualização" },
              ]}
            />
            <Quote by="Re-Logic, nos 15 anos do jogo (2026)" href={FIFTEEN.href} original="Simply put, you all are the engine that makes this all work.">
              Resumindo: vocês são o motor que faz tudo isso funcionar.
            </Quote>
          </div>
        ),
      },
      {
        id: "quem-faz",
        title: "Quem faz",
        description: "Um estúdio pequeno, quase todo de gente que veio da própria comunidade.",
        body: (
          <Facts
            items={[
              {
                title: "Andrew “Redigit” Spinks",
                children: (
                  <p>
                    Criador do jogo e presidente da Re-Logic. Nos créditos, aparece como designer, programador e artista. O apelido vem dos Simpsons: o Bart diz que o nome dele é Rudiger, e o Redigit entendeu “redigit”. No jogo, ele virou item: as <Name en="Red's Wings">Asas de Redigit</Name>.
                  </p>
                ),
                source: [RELOGIC, NAMES],
              },
              {
                title: "Ted “Loki” Murphy",
                children: <p>Cuida da estratégia de negócio e do marketing. Entrou como gerente de comunidade durante a 1.3, e antes disso era moderador do fórum antigo do jogo.</p>,
                source: RELOGIC,
              },
              {
                title: "Yorai “Yoraiz0r” Omer",
                children: <p>Programador e um dos desenvolvedores principais desde a 1.3, contratado em janeiro de 2014. Mora em Israel e antes era modder: ajudou a fazer o tConfig e o tAPI, ferramentas de mod que vieram antes do tModLoader.</p>,
                source: RELOGIC,
              },
              {
                title: "Um brasileiro na arte",
                children: <p>Victor Moura, o Crowno, de Mogi Mirim, em São Paulo, é o artista principal da Re-Logic. Desenha os sprites do jogo, os desenhos em pixel de cada coisa que aparece na tela.</p>,
                source: RELOGIC,
              },
              {
                title: "O resto do time",
                children: (
                  <p>
                    Jim Kjexrud, o Jaxrud, de Oslo, é artista desde a 1.2. Charles Hanrahan, o Grox, programa e começou como testador. David Jakes, o Chicken Bones, programador de sistemas, e Javid Pack, o jopojelly, são da equipe do tModLoader e entraram em 2022 e 2024. Kaz Tollenaar, o Kazzymodus, cuida dos testes desde 2024. Houston Lawson, o FoodBarbarian, melhor amigo do Redigit, trabalha na produção e fez um dos pios da <Name en="Owl">Coruja</Name>.
                  </p>
                ),
                source: [RELOGIC, NAMES],
              },
              {
                title: "Quem já passou por lá",
                children: (
                  <p>
                    Whitney Spinks, a Cenx, foi vice-presidente da Re-Logic e designer do jogo, e não está mais na empresa. Finn Brice, o Tiyuri, foi o principal artista de sprites até por volta de janeiro de 2012 e depois fundou o estúdio Chucklefish.
                  </p>
                ),
                source: RELOGIC,
              },
              {
                title: "Cada um tem a sua roupa no jogo",
                children: (
                  <p>
                    Os itens dos desenvolvedores são conjuntos de roupa, asas e até armas feitos pra cada pessoa da equipe. No modo <Name en="Expert">Perito</Name>, as bolsas de tesouro dos chefes do <Name en="Hardmode">Modo Difícil</Name>, menos a da Geleia Rainha, têm 1 chance em 16 de soltar um conjunto desses. A 1.4.5 somou os do Chicken Bones e do Kazzymodus.
                  </p>
                ),
                source: [DEV_ITEMS, V145, NAMES],
              },
            ]}
          />
        ),
      },
      {
        id: "ultima-atualizacao",
        title: "A última atualização, de novo",
        description: "Terraria já acabou várias vezes. Todas as atualizações saíram de graça pra quem tem o jogo.",
        body: (
          <div className="space-y-8">
            <Milestones
              items={[
                { when: "2012", title: "O Redigit sai", children: "Em fevereiro, ele anuncia que vai parar de desenvolver Terraria." },
                { when: "2013", title: "1.2", children: "Em janeiro, o Redigit dá a entender que volta e, dois dias depois, confirma que começou uma atualização. A 1.2 sai em 30 de setembro com 1.010 itens novos. Em março, o jogo já tinha chegado aos consoles." },
                { when: "2015", title: "1.3", children: "30 de junho. Mais de 800 itens novos e o modo Perito. A ideia era um jogo “melhor”, não só maior. Em agosto, saem as versões oficiais de Mac e Linux." },
                { when: "2019", title: "A 1.3.6 vira Journey’s End", children: "Na E3, a Re-Logic conta que a 1.3.6 cresceu tanto que merecia ser a quarta grande atualização, e que o plano era ela ser a última." },
                { when: "2020", title: "1.4: Journey’s End", children: "16 de maio, no aniversário de 9 anos do jogo. O Modo Jornada, o modo Mestre, a Geleia Rainha, a Imperatriz da Luz, o golfe e o bestiário. São 1.113 itens novos, o recorde de uma atualização só." },
                { when: "2022", title: "1.4.4: Labor of Love", children: "28 de setembro. O nome vem do prêmio “Labor of Love” do Steam, que o jogo ganhou em janeiro. Trouxe a seed Zênite e as Geleias da Cidade, e no fim do ano a Re-Logic já anunciava a 1.4.5." },
                { when: "2026", title: "1.4.5: Bigger and Boulder", children: "27 de janeiro, no PC, nos consoles e nos celulares no mesmo dia, menos a versão mobile chinesa. Anunciada como pequena, pra sair em 2023, levou 3 anos, 2 meses e 10 dias: a mais longa da história do jogo. Mais de 650 itens novos." },
                { when: "2026", title: "1.4.6: Crossplay, fase um", children: "24 de novembro. PC, Mac, Xbox, PlayStation, Switch, Android e Apple jogam juntos na mesma rede, sem assinatura online." },
              ]}
            />
            <SourceLine source={[RELOGIC, V12, CONSOLE_HISTORY, V13, TERRARIA, E3, V14, V144, DEAD_CELLS, V145, LAUNCH_145, V146, LAUNCH_146]} />
            <Quote by="Re-Logic, ao anunciar o Journey’s End (2019)" href={E3.href} original="Our current plan is for this to be the crowning update to Terraria.">
              O nosso plano atual é que essa seja a atualização que coroa o Terraria.
            </Quote>
            <Quote by="Redigit, no Bluesky, via PC Gamer (2025)" href={PCG_FINAL.href} original="Terraria will never die as long as there is one last final update">
              Terraria nunca vai morrer enquanto existir uma última atualização final
            </Quote>
            <Facts
              items={[
                {
                  title: "O porquê do nome Bigger and Boulder",
                  children: <p>Segundo a Re-Logic, muito do trabalho da 1.4.5 foi aumentar o que já existia: inventário, fabricação, seeds secretas, atmosfera. E tem as pedras. O anúncio só avisa que você vai encontrar pedras novas, ou as antigas de jeitos novos.</p>,
                  source: LAUNCH_145,
                },
                {
                  title: "Nem o changelog conta tudo",
                  children: <p>A Re-Logic nunca lista tudo o que entra numa atualização, nem no changelog “completo”. Parte da graça é descobrir jogando.</p>,
                  source: LAUNCH_145,
                },
                {
                  title: "Um dos maiores picos",
                  children: <p>No lançamento, a 1.4.5 chegou a quase 230 mil pessoas jogando ao mesmo tempo, quase o dobro do pico da Labor of Love e um dos maiores da história do jogo.</p>,
                  source: SOTG_FEB_26,
                },
                {
                  title: "O português melhorou na 1.4.5",
                  children: <p>A 1.4.5 aplicou um monte de sugestões da comunidade na tradução brasileira, junto com a alemã, a espanhola, a francesa, a polonesa e a chinesa simplificada.</p>,
                  source: V145,
                },
              ]}
            />
          </div>
        ),
      },
      {
        id: "consoles-e-celulares",
        title: "Consoles, celulares e parceiros",
        description: "A Re-Logic faz o jogo do PC. As outras versões são feitas por estúdios parceiros.",
        body: (
          <Facts
            items={[
              {
                title: "Quem publica",
                children: <p>As versões de console e de celular são publicadas pela 505 Games. Hoje quem desenvolve as duas é o DR Studios, a partir do código do PC.</p>,
                source: [CONSOLE, MOBILE],
              },
              {
                title: "Quem já portou",
                children: (
                  <p>
                    O primeiro Terraria de console saiu em 26 de março de 2013, feito pela Engine Software. Depois veio a Pipeworks, até a 1.4, quando o DR Studios assumiu. No celular, o jogo estreou no iOS em 29 de agosto de 2013, feito pela Codeglue até a 1.3.
                  </p>
                ),
                source: [CONSOLE_HISTORY, MOBILE_HISTORY],
              },
              {
                title: "O Terraria japonês",
                children: <p>No Japão, a Spike Chunsoft traduziu as versões de PS3, PS Vita e Wii U e ainda colocou conteúdo exclusivo, com participações de anime. Esse conteúdo não existe nos consoles de hoje.</p>,
                source: [TERRARIA, OLD_GEN],
              },
              {
                title: "Consoles que pararam no tempo",
                children: <p>Xbox 360, PS3, PS Vita e Wii U não passaram do equivalente à 1.2.4.1 do PC, por falta de memória. O 3DS parou ainda antes. Nenhum deles recebe atualização desde 2016.</p>,
                source: CONSOLE,
              },
              {
                title: "O crossplay estava pronto há anos",
                children: (
                  <p>
                    Como as versões de celular e de console usam o mesmo código do PC, o crossplay funcionava por dentro fazia tempo. O que faltava era passar pelas regras de segurança e privacidade da Microsoft, da Sony e da Nintendo. A fase dois quer que dê pra entrar no jogo de alguém com um código, de qualquer plataforma e qualquer rede.
                  </p>
                ),
                source: [SOTG_FEB_26, LAUNCH_146],
              },
            ]}
          />
        ),
      },
      {
        id: "otherworld",
        title: "Terraria: Otherworld, o jogo que não saiu",
        body: (
          <div className="space-y-8">
            <Facts
              items={[
                {
                  title: "O que era",
                  children: <p>Um derivado de Terraria anunciado em 2015 com a Engine Software: sandbox com RPG e defesa de torres, num mundo paralelo corrompido que você e um grupo de sobreviventes tentam salvar. A proposta era explorar “o que poderia ter sido”.</p>,
                  source: OTHERWORLD,
                },
                {
                  title: "Troca de estúdio",
                  children: <p>Em abril de 2017, a Re-Logic tirou a Engine Software do projeto e passou o jogo pra Pipeworks, que vinha refazendo o Terraria de console e celular.</p>,
                  source: OW_PIPEWORKS,
                },
                {
                  title: "Cancelado",
                  children: (
                    <p>
                      Em abril de 2018, a Re-Logic cancelou o jogo: ele estava longe da ideia original e muito atrasado. No mesmo texto, admitiu que errou ao anunciar cedo demais e ao terceirizar o desenvolvimento, e prometeu fazer os próximos jogos com a própria equipe.
                    </p>
                  ),
                  source: OW_END,
                },
                {
                  title: "A trilha sonora ficou",
                  children: (
                    <p>
                      A música de Otherworld, que nunca tinha saído, entrou no Terraria na 1.4 como trilha alternativa. Ela fica disponível pela <Name en="Party Girl">Garota da Festa</Name> depois de você visitar um mundo <Name en="Drunk">Bêbado</Name>.
                    </p>
                  ),
                  source: [OTHERWORLD, NAMES],
                },
              ]}
            />
            <Quote by="Re-Logic, ao cancelar Otherworld (2018)" href={OW_END.href} original="Come whatever may, quality is simply not something we are willing to compromise on to make a quick buck.">
              Aconteça o que acontecer, qualidade não é uma coisa que a gente aceita sacrificar pra ganhar dinheiro rápido.
            </Quote>
          </div>
        ),
      },
      {
        id: "mods",
        title: "Os mods e o tModLoader",
        body: (
          <div className="space-y-8">
            <Facts
              items={[
                {
                  title: "Feito pelos fãs, publicado pela Re-Logic",
                  children: (
                    <p>
                      O tModLoader é um programa feito pela comunidade pra jogar Terraria com mods. Em abril de 2020, a Re-Logic anunciou que ele ia chegar ao Steam como DLC gratuito junto com o Journey’s End, e hoje ela aparece como publicadora dele lá. Os mods em si não são oficiais.
                    </p>
                  ),
                  source: [TML_STEAM, TML],
                },
                {
                  title: "Por que não tem mod oficial",
                  children: <p>Segundo a Re-Logic, um suporte a mods integrado não dava pra fazer no código do Terraria. O tModLoader é a ponte entre o jogo e os mods.</p>,
                  source: TML_STEAM,
                },
                {
                  title: "Separado do jogo",
                  children: <p>O tModLoader traz o jogo dentro dele e é atualizado à parte. Em fevereiro de 2026, a equipe dele avisou que adaptar tudo à 1.4.5 ainda ia levar muitos meses, e que personagens e mundos da 1.4.5 não funcionam no tModLoader atual.</p>,
                  source: [TML, SOTG_FEB_26],
                },
                {
                  title: "Do mod pra equipe",
                  children: <p>Muita gente da Re-Logic começou fazendo mod. O Chicken Bones e o jopojelly, do tModLoader, foram contratados em 2022 e 2024.</p>,
                  source: RELOGIC,
                },
              ]}
            />
            <Quote
              by="Re-Logic, ao anunciar o tModLoader no Steam (2020)"
              href={TML_STEAM.href}
              original="The Re-Logic team felt strongly that with Journey's End being the final major content update to Terraria, there was no better way to tie things off than to hand the keys over to the fans."
            >
              A equipe da Re-Logic tinha certeza de que, com o Journey’s End sendo a última grande atualização de conteúdo do Terraria, não tinha jeito melhor de fechar as coisas do que entregar as chaves pros fãs.
            </Quote>
          </div>
        ),
      },
      {
        id: "numeros",
        title: "Os números",
        description: "Como a Re-Logic contou nos 15 anos do jogo, em maio de 2026.",
        body: (
          <div className="space-y-8">
            <Figures
              items={[
                { label: "No PC", value: "39,6 milhões", note: "de cópias vendidas" },
                { label: "No celular", value: "19,7 milhões", note: "de cópias vendidas" },
                { label: "No console", value: "10,7 milhões", note: "de cópias vendidas" },
                { label: "tModLoader", value: "12,3 milhões", note: "de downloads no Steam" },
              ]}
            />
            <Figures
              items={[
                { label: "Por dia", value: "461 mil", note: "pessoas jogando no PC, em média, no último ano" },
                { label: "Por pessoa", value: "101 h 18 min", note: "a média de horas jogadas no PC" },
                { label: "No tModLoader", value: "237 mil", note: "pessoas por dia, em média" },
              ]}
            />
            <SourceLine source={FIFTEEN} />
            <Facts
              items={[
                {
                  title: "Um dos jogos mais vendidos do mundo",
                  children: <p>Com 70 milhões de cópias, contando os downloads pagos no celular, Terraria está entre os jogos mais vendidos do mundo.</p>,
                  source: TERRARIA,
                },
                {
                  title: "Sem microtransação e sem aumento de preço",
                  children: <p>A Re-Logic agradece aos jogadores justamente por poder continuar atualizando o jogo sem aumentar o preço e sem microtransações.</p>,
                  source: FIFTEEN,
                },
                {
                  title: "Mais de 1,3 milhão de análises",
                  children: <p>Em janeiro de 2025, o jogo tinha mais de 1,3 milhão de análises no Steam, “extremamente positivas”.</p>,
                  source: PCG_FINAL,
                },
              ]}
            />
          </div>
        ),
      },
      {
        id: "o-que-a-re-logic-defende",
        title: "O que a Re-Logic defende",
        body: (
          <div className="space-y-8">
            <Facts
              items={[
                {
                  title: "Contra a taxa da Unity",
                  children: (
                    <p>
                      Em setembro de 2023, quando a Unity anunciou uma taxa por instalação dos jogos feitos com ela, a Re-Logic anunciou doações de 100 mil dólares pra Godot e 100 mil pro FNA, dois motores de jogo de código aberto, e mais mil dólares por mês pra cada um. A única condição: que continuem bons pra quem desenvolve. Terraria nem usa a Unity, só em umas partes das versões de console e celular.
                    </p>
                  ),
                  source: PCG_UNITY,
                },
                {
                  title: "Pronto quando estiver pronto",
                  children: <p>Ao adiar a 1.4.5 de 2024 pra 2025, o Loki escreveu que a Re-Logic preferia levar o tempo que fosse preciso a correr pra lançar.</p>,
                  source: PCG_FINAL,
                },
              ]}
            />
            <Quote
              by="Re-Logic, sobre a Unity (2023), via PC Gamer"
              href={PCG_UNITY.href}
              original="While we do not personally use Unity (outside of a few elements on our console/mobile platforms), we feel like we cannot sit idly by as these predatory moves are made against studios everywhere."
            >
              Mesmo sem usar a Unity (fora umas partes das nossas versões de console e celular), a gente sente que não pode ficar parado enquanto essas jogadas predatórias são feitas contra estúdios do mundo todo.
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
                title: "Bêbado: a seed que é uma data",
                children: (
                  <p>
                    O código do mundo <Name en="Drunk">Bêbado</Name> é 5162020, o 16/05/2020 do Journey’s End. Os fãs acharam numa imagem que o Redigit postou anunciando a data, com o número digitado no campo da seed. O apelido “Drunk” veio do código do jogo, que chama esse mundo de <code>drunkWorldGen</code>, e virou nome oficial na 1.4.5.
                  </p>
                ),
                source: [DRUNK, NAMES],
              },
              {
                title: "Para os Dignos",
                children: (
                  <p>
                    O mundo <Name en="For the Worthy">Para os Dignos</Name> (código “for the worthy”) vem da descrição da <Name en="Red Potion">Poção Vermelha</Name>: “Só para os que são dignos o suficiente”. Ele sobe a dificuldade em um nível e traz de volta coisas das primeiras versões do jogo.
                  </p>
                ),
                source: [FTW, NAMES],
              },
              {
                title: "“get fixed boi”",
                children: (
                  <p>
                    O código do mundo <Name en="Zenith">Zênite</Name>, que junta quase tudo das outras seeds especiais, veio de um e-mail bravo que um jogador mandou pra Re-Logic. Durante o desenvolvimento, ela tinha outro nome tirado de outro e-mail da mesma pessoa, com um palavrão, e o Redigit trocou pra não incentivar criança a digitar aquilo.
                  </p>
                ),
                source: [ZENITH_SEED, NAMES],
              },
              {
                title: "Seeds que ninguém conseguia achar",
                children: (
                  <p>
                    A 1.4.5 trouxe 35 seeds secretas, e o jogo guarda os códigos embaralhados, então nem lendo o código-fonte dá pra descobrir. Os jogadores acharam no chute. A última, “we don’t even test for that”, que espalha armas de portal pelos baús, só apareceu dez dias depois do lançamento. Hoje são 38.
                  </p>
                ),
                source: SECRET_SEEDS,
              },
              {
                title: "A equipe no mundo de aniversário",
                children: (
                  <p>
                    No <Name en="Celebration Mk 10">Celebração Mk 10</Name>, feito pros 10 anos do jogo, os quatro primeiros moradores têm os nomes de gente da Re-Logic: Andrew, Whitney, Yorai e Amanda. Um dos códigos dele é 5162011, o dia do lançamento.
                  </p>
                ),
                source: [CELEBRATION, SPECIAL_SEEDS, NAMES],
              },
              {
                title: "Don’t Starve dentro do Terraria",
                children: (
                  <p>
                    O mundo <Name en="The Constant">A Constante</Name> é um crossover com o Don’t Starve Together, da Klei: tem fome, escuridão que machuca e cacto que espeta, como no jogo deles.
                  </p>
                ),
                source: [CONSTANT, NAMES],
              },
              {
                title: "Os crossovers",
                children: (
                  <p>
                    Terraria trocou conteúdo com Edge of Space, Pixel Piracy (que a Re-Logic publicou), Worms 3, Dungeon Defenders 2, Minecraft, One Drop, Don’t Starve Together, Core Keeper, Stardew Valley, Project Zomboid, Dead Cells e Palworld. No Dead Cells, o <Name en="Guide">Guia</Name> aparece segurando a <Name en="Starfury">Fúria das Estrelas</Name>; a resposta veio na 1.4.5, com armas, o <Name en="Alchemy Flask">Frasco de Alquimia</Name> e uma roupa do Dead Cells.
                  </p>
                ),
                source: [CROSSOVER, DEAD_CELLS, V145, NAMES],
              },
              {
                title: "O jogo fala português",
                children: <p>Português do Brasil é um dos 11 idiomas do jogo além do inglês. A 1.4.5 somou japonês, coreano e chinês tradicional.</p>,
                source: [TERRARIA, V145],
              },
            ]}
          />
        ),
      },
      {
        id: "daqui-pra-frente",
        title: "Daqui pra frente",
        body: (
          <div className="space-y-8">
            <Facts
              items={[
                {
                  title: "Mais atualizações",
                  children: <p>Nos 15 anos, a Re-Logic confirmou que as atualizações do Terraria continuam depois da 1.4.6 e do crossplay.</p>,
                  source: FIFTEEN,
                },
                {
                  title: "Crossplay, fase dois",
                  children: <p>Entrar no jogo de alguém pela internet com um código, de qualquer plataforma e qualquer rede. A wiki registra a previsão de começo de 2027.</p>,
                  source: [LAUNCH_146, UPCOMING],
                },
                {
                  title: "Terraria 2",
                  children: (
                    <p>
                      O Redigit contou em 2013 que existe um Terraria 2, com mundos infinitos e “bem diferente”. Desde então, quase nada saiu. Em 2022, ele postou um rascunho de mapa do mundo, e a Cenx disse que o “jogo dois” começava de verdade depois da 1.4.4. A situação hoje é desconhecida.
                    </p>
                  ),
                  source: TERRARIA_2,
                },
                {
                  title: "Um livro sobre como o jogo foi feito",
                  children: <p>Pros 15 anos, a Re-Logic e a Lost In Cult anunciaram o Terraria: Design Works, um livro com histórias da produção e arte nunca mostrada.</p>,
                  source: FIFTEEN,
                },
              ]}
            />
          </div>
        ),
      },
    ],
    sources: [
      RELOGIC,
      TERRARIA,
      V10,
      V12,
      V13,
      V14,
      V144,
      V145,
      V146,
      CONSOLE,
      MOBILE,
      CONSOLE_HISTORY,
      MOBILE_HISTORY,
      OLD_GEN,
      OTHERWORLD,
      TML,
      TERRARIA_2,
      UPCOMING,
      SPECIAL_SEEDS,
      SECRET_SEEDS,
      DRUNK,
      ZENITH_SEED,
      FTW,
      CONSTANT,
      CELEBRATION,
      CROSSOVER,
      DEV_ITEMS,
      NAMES,
      LAUNCH_145,
      LAUNCH_146,
      FIFTEEN,
      SOTG_FEB_26,
      E3,
      TML_STEAM,
      OW_PIPEWORKS,
      OW_END,
      DEAD_CELLS,
      PCG_UNITY,
      PCG_FINAL,
    ],
  }
}
