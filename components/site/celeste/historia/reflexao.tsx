import { commentary, inMusic, kotaku, lena } from "@/components/site/celeste/historia/fontes"
import { Dialogue, Facts, Reading } from "@/components/site/celeste/historia/parts"
import type { Story } from "@/components/site/celeste/historia/story"
import { Figures, Text } from "@/components/site/celeste/tecnicas/parts"

/**
 * Chapter 6, Reflection, from the research of 2026-12-07
 * (~/.local/share/muanlartins/celeste-lore/capitulo-6/capitulo-6.md): the lines are the game's (CH6_*), the rooms,
 * branches and counts 6-Reflection.bin's, the campfire's questions, the dream's feather, the fall, the tentacles, the
 * fight's hug, the two dashes and the heart's code Celeste.dll's IL (CS06_Campfire, CS06_StarJumpEnd,
 * BreathingMinigame, OverworldReflectionsFall, ReflectionTentacles, NPC06_Granny, FinalBoss, CS06_BossEnd,
 * ReflectionHeartStatue), the music the FMOD banks', the making-of the developers' commentary stream, the fall Maddy
 * Thorson's (Kotaku 2018). No pictures yet: none filmed. The heart's and the cassette's sections wait for his save.
 */

const code = { label: "No próprio jogo: o código e o mapa do capítulo" }
const album = { label: "Celeste Original Soundtrack, no Bandcamp (2018)", href: "https://radicaldreamland.bandcamp.com/album/celeste-original-soundtrack" }

export function reflexao(): Story {
  return {
    lede: "Uma noite na fogueira com o Theo, uma queda montanha abaixo e a Madeline indo atrás da Parte de Mim lá no fundo.",
    sections: [
      {
        id: "historia",
        title: "A história",
        body: (
          <div className="space-y-8">
            <Dialogue lines={[{ who: "O cartão-postal", pt: "Você sabia? É impossível fugir do seu próprio reflexo.", en: "Did You Know? It is impossible to outrun your own reflection.", n: "POSTCARD_AREA_6" }]} />
            <Text>
              <p>A Madeline sai do templo carregando o Theo até um platô e desaba do lado dele. Quando ele acorda, os dois acendem uma fogueira e conversam.</p>
            </Text>
            <Dialogue
              lines={[
                { who: "Theo", pt: "Valeu por nos tirar de lá.", en: "Thanks for getting us out of there.", n: "CH6_THEO_INTRO" },
                { who: "Madeline", pt: "Que bom que nós estávamos juntos.", en: "I'm glad we were in it together." },
                { who: "Madeline", pt: "Não sei se eu teria conseguido sozinha.", en: "I don't know if I could've done that alone." },
              ]}
            />
            <Text>
              <p>É o jogador que escolhe as perguntas. A Madeline conta da Parte de Mim, e o Theo finalmente explica quem é a Alex: a irmã dele.</p>
            </Text>
            <Dialogue
              lines={[
                { who: "Theo", pt: "Sinceramente? Você parece com a minha irmã.", en: "Honestly? You remind me of my sister.", n: "CH6_THEO_SAY_TRUST" },
                { who: "Theo", pt: "A Alex é só... incrível em tudo. Ela está estudando pra ser advogada de direito civil.", en: "Alex is just... amazing at everything. She's studying to be a civil rights lawyer." },
                { who: "Theo", pt: "Vocês duas vivem bem dentro das suas cabeças.", en: "You both live so deep inside your own heads." },
              ]}
            />
            <Text>
              <p>Perguntando mais, a Madeline fala do que nunca falou com ninguém.</p>
            </Text>
            <Dialogue
              lines={[
                { who: "Madeline", pt: "Sou boa em manter as aparências, mas a verdade é que eu não estou aguentando mais.", en: "I'm good at keeping up appearances, but the truth is I'm barely holding it together.", n: "CH6_THEO_SAY_WHY" },
                { who: "Madeline", pt: "Minha mãe sabe que eu fico deprimida e tenho ataques de pânico.", en: "My mom knows I get depressed, and have panic attacks." },
                { who: "Theo", pt: "Se importaria em contar como é ter depressão?", en: "Would you mind talking about what depression is like?", n: "CH6_THEO_SAY_DEPRESSION" },
                { who: "Madeline", pt: "Como se eu estivesse no fundo do mar. Não consigo ver nada em nenhuma direção.", en: "I'm at the bottom of the ocean. I can't see anything in any direction." },
                { who: "Madeline", pt: "Estou literalmente lutando comigo mesma o caminho todo.", en: "I'm literally fighting myself the entire way." },
                { who: "Theo", pt: "Madeline, você acabou de salvar a minha vida. Isso não é em vão.", en: "Madeline, you just saved my life. That's not pointless." },
                { who: "Theo", pt: "Essa Parte de Você que te assombra, talvez ela seja só o outro lado da mesma moeda.", en: "This Part of You that's haunting you, maybe she comes with the territory." },
              ]}
            />
            <Text>
              <p>Eles tiram uma selfie e vão dormir. No sonho, a Madeline sobe a montanha por blocos de estrela até as auroras boreais, e a Parte de Mim sai de dentro dela.</p>
            </Text>
            <Dialogue
              lines={[
                { who: "Madeline", pt: "Finalmente entendi quem você é. Você não é meu reflexo verdadeiro.", en: "I finally understand who you are. You're not my true reflection.", n: "CH6_DREAMING" },
                { who: "Madeline", pt: "Você é tudo que eu preciso deixar pra trás. Você é cruel, paranoica, controladora...", en: "You're everything I need to leave behind. You're cruel, paranoid, controlling..." },
                { who: "Madeline", pt: "Estou te libertando.", en: "I'm setting you free." },
                { who: "Parte de Mim", pt: "Você acha que pode simplesmente me deixar pra trás?", en: "You think you can just leave me behind?" },
                { who: "Madeline", pt: "Respire, Madeline. Use a pena.", en: "Breathe, Madeline. Use the feather." },
                { who: "Parte de Mim", pt: "Você vai pensar numa pena pra me deter?", en: "You're going to think about a feather to stop me?" },
                { who: "Parte de Mim", pt: "E você não consegue escalar essa Montanha. É hora de aceitar isso.", en: "And you can't climb this Mountain. It's time to accept that." },
              ]}
            />
            <Text>
              <p>Ela é puxada montanha abaixo e cai num lago, lá embaixo. A subida de volta é por cavernas, cachoeiras e caminhos que se dividem. Numa sala com um cristal que reflete, ela para.</p>
            </Text>
            <Dialogue
              lines={[
                { who: "Madeline", pt: "Eu estava tão perto.", en: "I was so close.", n: "CH6_REFLECT_AFTER" },
                { who: "Madeline", pt: "Mas ela é Parte de Mim. Eu nunca vou conseguir me livrar dela.", en: "But she's Part of Me. I'll never be able to get rid of her." },
                { who: "Madeline", pt: "E ela estava certa. Eu não consegui escalar a Montanha.", en: "And she was right. I couldn't climb the Mountain." },
              ]}
            />
            <Text>
              <p>No fim das cavernas, quem está esperando é a vovó.</p>
            </Text>
            <Dialogue
              lines={[
                { who: "Vovó", pt: "Desistiu, né?", en: "Callin' it quits I see.", n: "CH6_OLDLADY" },
                { who: "Vovó", pt: "Nunca conheci alguém tão brava consigo mesma.", en: "I've never met someone so angry at themself." },
                { who: "Vovó", pt: "Sinceramente, eu achei que você ia chegar no topo só pra esfregar na sua própria cara.", en: "Honestly, I thought you'd reach the summit just to spite yourself." },
                { who: "Vovó", pt: "Essa garota de que você fala, parece que ela está te segurando. Converse com ela. Descubra por que ela está com tanto medo.", en: "This girl you're talking about, it sounds like she's holding you back. Talk to her. Figure out why she's so scared." },
              ]}
            />
            <Text>
              <p>A Madeline desce de novo, agora atrás da Parte de Mim, e acha ela no fundo.</p>
            </Text>
            <Dialogue
              lines={[
                { who: "Parte de Mim", pt: "Me procurando? Achei que não queria mais saber de mim.", en: "Looking for me? I thought you were done with me.", n: "CH6_BOSS_START" },
                { who: "Madeline", pt: "Isso foi um erro. Desculpa.", en: "That was a mistake. I'm sorry." },
                { who: "Madeline", pt: "Mas eu sei que você está com medo.", en: "But I know you're scared." },
                { who: "Madeline", pt: "Olha, a gente está no fundo do poço. Não tem motivo pra brigar.", en: "Look, we're at rock bottom. There's no point in fighting." },
                { who: "Parte de Mim", pt: "Eu posso continuar cavando.", en: "I can keep digging." },
                { who: "Madeline", pt: "Vamos sair daqui juntas.", en: "Let's climb out of here together." },
                { who: "Parte de Mim", pt: "Se você chegar perto de mim, vai se arrepender.", en: "Come close to me and I'll make you regret it." },
              ]}
            />
            <Text>
              <p>Ela foge atirando, e a Madeline vai atrás, sala por sala. Na última, a Parte de Mim está sentada no chão.</p>
            </Text>
            <Dialogue
              lines={[
                { who: "Parte de Mim", pt: "Está bem. Você venceu.", en: "Fine. You win.", n: "CH6_BOSS_ENDING" },
                { who: "Parte de Mim", pt: "Se você quer que eu vá embora, eu vou tentar.", en: "If you want me to go away, I'll try." },
                { who: "Madeline", pt: "Não é isso que eu quero. Eu preciso da sua ajuda agora mais do que nunca.", en: "That's not what I want. I need your help now more than ever." },
                { who: "Madeline", pt: "Não tem problema ter medo.", en: "It's okay to be scared." },
              ]}
            />
            <Text>
              <p>As duas se abraçam, e a Madeline sobe de volta de um jeito que nunca tinha subido. Lá em cima estão a vovó e o Theo, que desceu correndo pra ajudar.</p>
            </Text>
            <Dialogue
              lines={[
                { who: "Madeline", pt: "Como a gente fez isso?", en: "How did we do that?", n: "CH6_ENDING" },
                { who: "Theo", pt: "Ela parece uma Madeline gótica suave!", en: "She's like an adorable goth Madeline!" },
                { who: "Parte de Mim", pt: "Oi.", en: "Hi." },
                { who: "Parte de Mim", pt: "A Montanha nos destruiu.", en: "The Mountain tore us apart." },
                { who: "Vovó", pt: "Creio que vocês vão conseguir se cooperarem.", en: "I reckon you can make it if you cooperate." },
                { who: "Parte de Mim", pt: "Tá. Vou tentar.", en: "Okay. I'll try." },
                { who: "Theo", pt: "Deixa pelo menos eu segurar sua mochila.", en: "Let me hold your bag at least." },
                { who: "Madeline", pt: "Isso não vai demorar.", en: "This won't take long." },
              ]}
            />
          </div>
        ),
      },
      {
        id: "o-que-quer-dizer",
        title: "O que quer dizer",
        body: (
          <div className="space-y-8">
            <Reading seal="jogo" title="Sozinha, de novo não">
              <p>No capítulo 5 a Madeline diz pra Parte de Mim que vai fazer tudo sozinha. O 6 abre com ela dizendo ao Theo que não teria conseguido sozinha, e o fundo do poço termina em “Vamos sair daqui juntas”.</p>
            </Reading>
            <Reading seal="jogo" title="Ela achou que tinha entendido">
              <p>No sonho, a Madeline tem certeza: a Parte de Mim não é o reflexo verdadeiro dela, é tudo o que ela precisa deixar pra trás. É justo isso que dá errado. A vovó muda a pergunta: em vez de como se livrar dela, por que ela está com tanto medo.</p>
            </Reading>
            <Reading seal="jogo" title="O Theo já tinha dito">
              <p>
                Na fogueira, o Theo chama a Parte de Mim de “mecanismo de defesa meio torto” e diz que, se a Madeline está presa a ela, ela também está presa à Madeline. Na luta, a Parte de Mim grita a mesma coisa do outro lado: “Só estou tentando ajudar você!”.
              </p>
            </Reading>
            <Reading seal="jogo" title="A pena não basta">
              <p>O exercício da pena volta no sonho e, dessa vez, não funciona. O que acalma a Parte de Mim no fim não é respirar, é ouvir “Não tem problema ter medo”.</p>
            </Reading>
            <Reading seal="minha" title="Cada golpe é um abraço">
              <p>No código da luta, o som de quando a Madeline encosta na Parte de Mim se chama “boss_hug”, abraço no chefe. Eu leio a luta toda assim: ela não está batendo, está tentando chegar perto, e a última vez que encosta é o abraço de verdade.</p>
            </Reading>
          </div>
        ),
      },
      {
        id: "como-foi-feito",
        title: "Como foi feito",
        body: (
          <div className="space-y-8">
            <Figures
              items={[
                { label: "Salas", value: "64", note: "21 só da luta" },
                { label: "Morangos", value: "0", note: "nenhum no capítulo" },
                { label: "Bifurcações", value: "6", note: "os caminhos não se reencontram" },
                { label: "Penas", value: "53", note: "estreiam aqui" },
              ]}
            />
            <Facts
              items={[
                {
                  title: "Ela tinha que cair",
                  children: <p>Maddy Thorson conta que soube cedo que a Madeline teria que cair montanha abaixo. Os detalhes de como isso acontece vieram conforme ela entendeu melhor a própria ansiedade.</p>,
                  source: kotaku,
                },
                {
                  title: "Os caminhos se dividem porque não tem nada pra pegar",
                  children: (
                    <p>
                      O capítulo se divide seis vezes em dois caminhos que só se juntam lá na frente. Os devs contam que nenhum outro capítulo tinha essa estrutura, e que ela só funciona aqui porque não há morangos nem nada pra coletar: escolher um caminho não te faz perder coisa nenhuma, então eles não precisam se reencontrar.
                    </p>
                  ),
                  source: [commentary("1:55:35"), code],
                },
                {
                  title: "Era pra ser um capítulo de água",
                  children: <p>A primeira versão do capítulo 6 era uma fase de água, “e era uma fase de água bem ruim”, contam os devs. Ficaram as cachoeiras: as grandes só existem neste capítulo.</p>,
                  source: [commentary("1:58:06"), code],
                },
                {
                  title: "Os Kevins eram vermelhos",
                  children: <p>Os blocos que avançam quando você dá dash neles estreiam aqui, e os devs chamam eles de Kevin. Eram vermelhos, da cor dos espinhos, e mudaram porque confundia. O som deles, com aquelas vozes roncando, ficou por conta do Kevin que cuidou do som do jogo.</p>,
                  source: [commentary("1:53:30"), commentary("1:59:40")],
                },
                {
                  title: "A luta era rápida demais",
                  children: (
                    <p>
                      Por muito tempo, o tempo entre os ataques da Parte de Mim e a velocidade deles eram rápidos demais. O dev passou a luta por vários testadores, deixando os números um pouco mais lentos a cada um, e agradece quem jogou a versão difícil.
                    </p>
                  ),
                  source: commentary("2:01:26"),
                },
                {
                  title: "Depois da luta, nada de espinhos",
                  children: <p>Numa versão antiga havia espinhos depois da luta. Saíram, como no capítulo 2 depois da perseguição: não fazia sentido vencer uma luta difícil e cair em espinhos de novo, e o lugar tinha que parecer em paz.</p>,
                  source: commentary("2:08:48"),
                },
                {
                  title: "O cabelo era verde",
                  children: <p>Depois do abraço a Madeline ganha um segundo dash, e o cabelo dela fica rosa. Era verde, pra combinar com o Celeste do PICO-8. Eles testaram pelo menos três ou quatro cores, e o rosa ganhou.</p>,
                  source: [commentary("2:10:47"), code],
                },
              ]}
            />
          </div>
        ),
      },
      {
        id: "segredos",
        title: "Segredos",
        body: (
          <Facts
            items={[
              {
                title: "Dá pra ir dormir antes",
                children: (
                  <p>
                    A conversa na fogueira tem 13 perguntas, fora a de ir dormir, e cada uma abre as próximas. Pra ir dormir, basta perguntar o que está acontecendo, por que o Theo confia nela e por que ela parece com a irmã dele. A conversa sobre depressão, a do avô e a da família só acontecem se você perguntar. O Theo ainda tenta segurar: “Tem certeza de que não quer continuar conversando?”.
                  </p>
                ),
                source: code,
              },
              {
                title: "No sonho, a pena não pode ganhar",
                children: <p>O exercício de respiração do sonho é o mesmo do teleférico, com uma diferença no código: esse foi feito pra não poder ser vencido. Por mais que você segure a pena no lugar, a Parte de Mim corta ela.</p>,
                source: code,
              },
              {
                title: "A queda aparece na montanha de verdade",
                children: <p>Quando a Parte de Mim puxa a Madeline, o jogo sai da fase e mostra a queda no modelo 3D da montanha, o mesmo do mapa dos capítulos, antes de ela cair no lago.</p>,
                source: code,
              },
              {
                title: "A pena de voar é uma estrela",
                children: <p>A pena que faz a Madeline voar estreia neste capítulo. No código, o voo dela se chama StarFly, voo de estrela, e a música do sonho se chama starjump.</p>,
                source: [code, inMusic],
              },
              {
                title: "Os tentáculos têm medo dela",
                children: <p>Na descida, os tentáculos que fecham o caminho recuam quando a Madeline chega perto, cada um a uma distância (16, 40 ou 80 pixels). O som deles se chama “scaryhair”, cabelo assustador.</p>,
                source: [code, inMusic],
              },
              {
                title: "A vovó tem mais pra falar",
                children: (
                  <p>
                    A primeira conversa com a vovó acontece sozinha. As outras duas só se você voltar e falar com ela. É numa delas que ela diz: “A Montanha Celeste é um lugar de cura, bem. O primeiro passo da cura é confrontar o problema.”
                  </p>
                ),
                source: code,
              },
              {
                title: "A música do orelhão de novo",
                children: <p>Quando a Madeline chega no fundo do poço e acha a Parte de Mim, antes da conversa, toca a música do orelhão do capítulo 2, a mesma de quando você é o monstro no capítulo 5.</p>,
                source: [code, inMusic],
              },
              {
                title: "Um cristal que é espelho",
                children: <p>Na sala em que a Madeline diz “Eu estava tão perto”, um dos cristais do cenário é o único do capítulo que o jogo transforma num espelho de verdade.</p>,
                source: code,
              },
              {
                title: "A tradução",
                children: (
                  <>
                    <p>
                      “Hollows”, as cavidades, virou Ravina. “Rock Bottom” virou Fundo do Poço, e a fala da Madeline acompanha: “a gente está no fundo do poço”. “Maybe she comes with the territory” (talvez ela venha no pacote) virou “talvez ela seja só o outro lado da mesma moeda”, “just to spite yourself” virou “só pra esfregar na sua própria cara”, e “adorable goth Madeline” virou “Madeline gótica suave”.
                    </p>
                    <p>E escaparam dois deslizes: a Alex estuda pra ser “civil rights lawyer”, advogada de direitos civis, e virou “advogada de direito civil”, que é outra coisa. E no fim: “talvez a queda era o que eu precisava”, em vez de “fosse”.</p>
                  </>
                ),
              },
            ]}
          />
        ),
      },
      {
        id: "musica",
        title: "A música",
        description: "Nos arquivos do jogo, o capítulo tem uma música pra fogueira, uma pro sonho, uma pras cavernas, uma pra luta e uma pro fim.",
        body: (
          <Facts
            items={[
              {
                title: "O violão do Theo na fogueira",
                children: <p>A música da fogueira traz dentro dela o mesmo pedaço da música do Theo das fogueiras dos capítulos 1 e 2. Na trilha, cada personagem tem um instrumento, e o do Theo é o violão.</p>,
                source: [inMusic, lena],
              },
              {
                title: "As cavernas crescem conforme você desce",
                children: <p>Nas cavernas até a primeira bifurcação, o mapa pede uma camada da música; nos caminhos divididos, outra; e na descida depois da vovó, uma terceira.</p>,
                source: inMusic,
              },
              {
                title: "A luta desafina",
                children: <p>A música da luta tem um controle chamado “boss_pitch”, e a sala mais longa da luta troca pra uma versão com glitch. Depois do abraço entra uma versão acústica, e uma camada a mais entra no momento em que a Madeline ganha o segundo dash.</p>,
                source: [inMusic, code],
              },
              {
                title: "As faixas",
                children: <p>No álbum, “Madeline and Theo” (3:08), “Starjump” (2:12), “Reflection” (5:54) e “Confronting Myself” (4:09) são as faixas 13 a 16. A Lena cita o “starjump” entre os momentos que ganham o sintetizador grande, os mais estranhos da subida.</p>,
                source: [album, lena],
              },
            ]}
          />
        ),
      },
      {
        id: "coracao",
        title: "O coração",
        needs: "6/heart",
        description: "Numa sala escondida nas cavernas, com uma estátua, quatro tochas e uma música só dela.",
        body: (
          <div className="space-y-6">
            <Text>
              <p>
                A estátua guarda um código de seis dashes: cima, esquerda, baixo e direita, cima e direita, esquerda, cima e esquerda. Cada tocha acende com uma versão dele: o código, ele espelhado de lado, de cabeça pra baixo e dos dois jeitos. Cada dash na sala toca uma nota, e as quatro tochas acesas trazem o coração. No capítulo Reflexão, o coração pede o código e os reflexos dele.
              </p>
              <p>As joias da estátua usam as mesmas cores do código do coração do capítulo 1.</p>
            </Text>
            <Dialogue lines={[{ who: "O poema do coração", pt: "Pesada e frágil", en: "Heavy and frail", n: "POEM_TF" }]} />
          </div>
        ),
      },
      {
        id: "fita",
        title: "A fita",
        needs: "6/cassette",
        description: "Numa sala comprida e escondida nas cavernas, perto do lago.",
        body: (
          <Text>
            <p>A fita fica numa sala com blocos que alternam no ritmo da música, cristais e um binóculo. Ela abre o lado B, cujo remix se chama “Center of the Earth Mix”, centro da Terra: o mesmo lugar pra onde a Parte de Mim ameaça levar as duas no fundo do poço.</p>
          </Text>
        ),
      },
    ],
  }
}
