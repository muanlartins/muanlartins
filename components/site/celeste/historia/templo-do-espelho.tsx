import { commentary, inMusic, lena } from "@/components/site/celeste/historia/fontes"
import { Dialogue, Facts, Reading } from "@/components/site/celeste/historia/parts"
import type { Story } from "@/components/site/celeste/historia/story"
import { Figures, Picture, Quote, Text } from "@/components/site/celeste/tecnicas/parts"
import { storyPicture } from "@/lib/celeste-demos"

/**
 * Chapter 5, Mirror Temple, from the research of 2026-12-05
 * (~/.local/share/muanlartins/celeste-lore/capitulo-5/capitulo-5.md): the lines are the game's (CH5_*), the rooms,
 * entities and counts 5-MirrorTemple.bin's, the mirror, the playable Seeker, the eyes, the crystal, the name Theo gets
 * wrong and the ending's music Celeste.dll's IL (CS04_MirrorPortal, PlayerSeeker, TempleEye, TempleBigEyeball,
 * TheoCrystal, SaveData, MiniTextboxTrigger, TempleEndingMusicHandler), the stems the FMOD banks', the making-of the
 * developers' commentary stream, the music Lena Raine's (Original Sound Version 2018). Who Alex is waits for chapter 6;
 * the heart's and the cassette's sections wait for his save.
 */

const still = (name: string) => storyPicture("templo-do-espelho", name)
const code = { label: "No próprio jogo: o código e o mapa do capítulo" }
const album = { label: "Celeste Original Soundtrack, no Bandcamp (2018)", href: "https://radicaldreamland.bandcamp.com/album/celeste-original-soundtrack" }

export function temploDoEspelho(): Story {
  return {
    lede: "Um templo cheio de olhos, o Theo preso do outro lado do espelho e a Madeline carregando ele pra fora.",
    sections: [
      {
        id: "historia",
        title: "A história",
        body: (
          <div className="space-y-8">
            <Dialogue lines={[{ who: "O cartão-postal", pt: "Você sabia? A maioria dos acidentes de escalada ocorre devido à exaustão. Lembre-se de fazer intervalos regulares!", en: "Did You Know? Most climbing mishaps occur due to exhaustion. Remember to take regular breaks!", n: "POSTCARD_AREA_5" }]} />
            <Text>
              <p>Do outro lado do teleférico, o Theo acha um templo antigo e fica empolgadíssimo. A Madeline não quer entrar.</p>
            </Text>
            <Picture src={still("entrada.webp")} alt="A Madeline e o Theo na ponte em frente ao templo, e a caixa de diálogo: Mano do céu, olha esse lugar!" width={1280} height={720} pixel />
            <Dialogue
              lines={[
                { who: "Theo", pt: "Mano do céu, olha esse lugar! E aí, bora numa aventura?", en: "Oh man, look at this place! Feeling adventurous?", n: "CH5_ENTRANCE" },
                { who: "Madeline", pt: "Tá mais pra pesadelo do que aventura.", en: "More like a nightmare than an adventure." },
                { who: "Theo", pt: "Meus seguidores do InstaPix vão ficar doidos.", en: "My InstaPix followers are gonna eat this up." },
                { who: "Madeline", pt: "Isso não vai acabar bem.", en: "There's no way this ends well." },
              ]}
            />
            <Text>
              <p>
                Lá dentro, ela só acha o celular dele, caído na frente de um espelho. Mais fundo, nas Profundezas, o Theo aparece. Dentro de outro espelho.
              </p>
            </Text>
            <Picture src={still("espelho.webp")} alt="A Madeline na frente de um espelho; dentro dele, o reflexo dela e o Theo. A caixa de diálogo: Theo! Aí está você!" width={1280} height={720} pixel />
            <Dialogue
              lines={[
                { who: "Theo", pt: "...hãã, por que você está dentro de um espelho?", en: "...uh, why are you inside a mirror?", n: "CH5_THEO_MIRROR" },
                { who: "Madeline", pt: "Tenho quase certeza que é você que está no espelho.", en: "I'm pretty sure you're the one in the mirror." },
                { who: "Theo", pt: "Bem, eu estava tirando uma selfie bem de boas no espelho... #gratidão", en: "Well, I was taking a nonchalant mirror selfie... #blessed" },
                { who: "Theo", pt: "Espera, tem alguma coisa vindo. Estou sentindo uma forte vontade de fugir.", en: "Wait, something's coming. I'm feeling a strong inclination to run away." },
              ]}
            />
            <Text>
              <p>
                No fundo do templo tem um espelho enorme. A Madeline anda de um lado pro outro na frente dele, olha pra cima, e o espelho puxa ela pra dentro. Do outro lado, ela dorme, e o jogo te dá o controle de outra coisa: um monstro que sai de uma estátua e vai atrás dela. Quando ele alcança a Madeline, ela acorda, e a Parte de Mim está esperando.
              </p>
            </Text>
            <Dialogue
              lines={[
                { who: "Madeline", pt: "O que você fez com o Theo?", en: "What did you do to Theo?", n: "CH5_SHADOW_MADDY_0" },
                { who: "Parte de Mim", pt: "Você acha que eu estou fazendo isso? Que bonitinha.", en: "You think I'm doing this? That's cute." },
                { who: "Parte de Mim", pt: "A Montanha deu esse corpo pra mim. Mas eu não sou a única coisa sinistra morando nesse caos que é a sua cabeça.", en: "The Mountain gave me this body. But I'm not the only creepy thing living in that messed up head of yours.", n: "CH5_SHADOW_MADDY_1" },
                { who: "Parte de Mim", pt: "Olhe no espelho, tudo isso é seu. Este templo só amplia o poder da Montanha. Você que está no controle aqui, não eu.", en: "Look into the mirror, all of this is yours. This temple only magnifies the Mountain's power. You're in control here, not me." },
                { who: "Parte de Mim", pt: "Porque você merece isso.", en: "Because you deserve this.", n: "CH5_SHADOW_MADDY_3" },
                { who: "Madeline", pt: "Não preciso da sua ajuda. Vou fazer isso sozinha.", en: "I don't need your help. I'll do this alone." },
              ]}
            />
            <Text>
              <p>Daí pra frente o templo tem monstros. Os Seekers patrulham as salas e vão pra cima da Madeline quando veem ela.</p>
            </Text>
            <Picture src={still("seeker.webp")} alt="Uma sala do templo, a Madeline no alto à esquerda e um Seeker roxo no meio" width={1280} height={720} pixel />
            <Text>
              <p>Na frente de mais um espelho, ela cai de joelhos. Quem levanta ela é a própria Madeline, refletida.</p>
            </Text>
            <Dialogue
              lines={[
                { who: "Madeline", pt: "Se tudo isso está na minha cabeça, por que é tão hostil?", en: "If this is all in my head, why is it so hostile?", n: "CH5_REFLECTION" },
                { who: "Madeline", pt: "Sou uma invasora no meu próprio mundo.", en: "I'm a trespasser in my own world." },
                { who: "A Madeline do espelho", pt: "... Respira.", en: "... Breathe." },
                { who: "A Madeline do espelho", pt: "Pensa na pena. Você consegue salvar o Theo.", en: "Think of the feather. You can save Theo." },
              ]}
            />
            <Text>
              <p>Ela acha o Theo preso num cristal, num lugar onde ainda não consegue chegar.</p>
            </Text>
            <Picture src={still("cristal.webp")} alt="A Madeline numa plataforma, e o Theo preso num cristal em cima de um pedestal. A caixa de diálogo: Theo! Não acredito que te achei." width={1280} height={720} pixel />
            <Dialogue
              lines={[
                { who: "Theo", pt: "Você também tem a sensação de que esse lugar te conhece melhor do que você mesma?", en: "Do you get the feeling that this place knows you better than you know yourself?", n: "CH5_SEE_THEO" },
                { who: "Madeline", pt: "E agora esse templo está mostrando a você como eu sou de verdade. Eu sou horrível...", en: "And now this temple is showing you what I'm really like. I'm horrible..." },
                { who: "Theo", pt: "Ei, a gente está nessa junto.", en: "Hey, we're in this together." },
                { who: "Theo", pt: "Tudo bem, esses monstros estão vindo de você, mas o templo também está se baseando em mim pra se formar.", en: "Sure, those monsters are coming from you, but the temple is shaping itself around me too." },
                { who: "Theo", pt: "E esse cristal vem de mim, eu tenho certeza.", en: "And this crystal is coming from me, I know it." },
              ]}
            />
            <Text>
              <p>Ela dá a volta pelo templo até chegar nele. Tenta quebrar o cristal, e ele só cai do pedestal.</p>
            </Text>
            <Dialogue
              lines={[
                { who: "Theo", pt: "Odeio dizer isso, mas talvez você tenha que...", en: "I hate to say it, but you might have to-", n: "CH5_FOUND_THEO" },
                { who: "Madeline", pt: "Theo, nem pense nisso! Eu não vou deixar você pra trás!", en: "Theo, don't even think about that! I am not leaving you behind!" },
                { who: "Theo", pt: "Eu ia dizer que talvez você tenha que me carregar.", en: "I was gonna say you might have to carry me." },
              ]}
            />
            <Text>
              <p>E ela carrega. Sala por sala, com o Theo e o cristal nos braços, até um olho gigante que fecha a saída. O cristal estoura o olho, e o capítulo acaba.</p>
            </Text>
            <Picture src={still("olho.webp")} alt="A última sala: a Madeline, olhos espalhados por toda parte e um olho gigante na saída" width={1280} height={720} pixel />
          </div>
        ),
      },
      {
        id: "o-que-quer-dizer",
        title: "O que quer dizer",
        body: (
          <div className="space-y-8">
            <Reading seal="jogo" title="Tudo isso é seu">
              <p>A Parte de Mim diz que não é ela: o templo amplia o poder da Montanha, e quem está no controle ali é a Madeline. A vovó já tinha dito no capítulo 4 que a Montanha mostra quem você é de verdade.</p>
            </Reading>
            <Reading seal="jogo" title="Sozinha ou junto">
              <p>
                A Madeline sai da conversa com a Parte de Mim dizendo que vai fazer tudo sozinha. O Theo responde o contrário: “a gente está nessa junto”. E divide a culpa: os monstros vêm dela, mas o templo também se forma em volta dele, e o cristal é dele.
              </p>
            </Reading>
            <Reading seal="jogo" title="Ninguém merece isso">
              <p>
                “Porque você merece isso”, diz a Parte de Mim. Depois, com o Theo, a própria Madeline repete: “Se o templo está me mostrando quem eu sou de verdade... então eu mereço isso, né?”. O Theo corta: “Ninguém merece isso, muito menos você.”
              </p>
            </Reading>
            <Reading seal="jogo" title="Pensa na pena">
              <p>O exercício de respiração do teleférico volta. Dessa vez ninguém está do lado dela: quem diz “Respira” é a Madeline do espelho, a mesma Madeline, mais calma.</p>
            </Reading>
            <Reading seal="minha" title="Você vira o monstro">
              <p>
                Logo depois de atravessar o espelho, o jogo te põe no controle de um monstro caçando a Madeline. Logo depois, a Parte de Mim diz que ela está no controle ali. Eu leio as duas coisas juntas: os monstros são dela, e por um minuto quem segura o controle deles é você.
              </p>
            </Reading>
            <Reading seal="devs" title="Depois de pronto, não é mais deles">
              <p>
                Jogando o capítulo 5 na live de comentário, perguntam o que eles acham de gente lendo no jogo coisas que eles não quiseram dizer. A resposta: depois que você solta, “não é mais seu, em muitos sentidos”, e ver as pessoas reinterpretarem “é meio lisonjeiro, pra ser sincero”.
              </p>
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
                { label: "Salas", value: "85", note: "o capítulo 4 tem 49" },
                { label: "Olhos", value: "468", note: "a pupila segue a Madeline" },
                { label: "Tochas", value: "585", note: "38 salas são escuras" },
                { label: "Seekers", value: "25", note: "só existem no Templo do Espelho" },
              ]}
            />
            <Facts
              items={[
                {
                  title: "Os Seekers eram torretas",
                  children: <p>Os devs contam que, no lugar dos Seekers, havia torretas que atiravam em você, no estilo do Super Meat Boy. Não combinou com o jogo.</p>,
                  source: commentary("1:40:05"),
                },
                {
                  title: "E desviavam de quem pulava neles",
                  children: <p>Nas versões antigas, o Seeker tinha um código que fazia ele sair da frente quando a Madeline estava em cima, e pular na cabeça dele ficava muito difícil. No jogo final, pular na cabeça dele deixa ele tonto por um tempo.</p>,
                  source: [commentary("1:40:27"), code],
                },
                {
                  title: "Duas horas perdido no próprio labirinto",
                  children: (
                    <p>
                      A sala grande da Procura era muito mais complicada. Ninguém sabia pra onde ir: um dos devs passou umas duas horas andando em círculos nela. A versão final leva você pra porta da esquerda, que tem um corredor comprido mostrando o objetivo, com a luz no fim. “Eu queria que fosse complicado e fizesse você se sentir perdido, mas exagerei feio.”
                    </p>
                  ),
                  source: commentary("1:42:37"),
                },
                {
                  title: "A luz que só segura o monstro",
                  children: <p>As barreiras de luz do templo não seguram a Madeline: ela passa direto. O Seeker que bate nelas é jogado de volta.</p>,
                  source: code,
                },
                {
                  title: "Se o Theo cai, a Madeline morre junto",
                  children: <p>Na fuga, se o cristal do Theo cai pelo fundo da tela, a Madeline morre junto.</p>,
                  source: code,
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
                title: "Do outro lado do espelho, você é o monstro",
                children: (
                  <p>
                    O Seeker que vai atrás da Madeline dormindo é seu: você mexe e dá dash com ele. A 200 pixels ela acorda, a 100 sai correndo, a 50 o Seeker dá o dash sozinho. Conforme ele chega perto, o jogo vai entrando em câmera lenta, até a metade da velocidade. Nessa sala nem dá pra reiniciar.
                  </p>
                ),
                source: code,
              },
              {
                title: "A música do orelhão",
                children: <p>Enquanto você é o Seeker, toca a música do orelhão do capítulo 2, o do pesadelo.</p>,
                source: inMusic,
              },
              {
                title: "Alex ou Maddy",
                children: (
                  <p>
                    O Theo chama a Madeline de Alex sem querer. As falas usam o nome do seu arquivo pra Madeline, então o jogo se protege: se o arquivo tem “Alex” no nome, o Theo erra com outro, e chama você de Maddy.
                  </p>
                ),
                source: code,
              },
              {
                title: "Os olhos estão de olho",
                children: <p>Cada um dos 468 olhos espalhados pelo templo vira a pupila pra Madeline o tempo todo, e pisca quando quer. O olho gigante do fim manda a distância dela pra música e só estoura com o cristal do Theo. Encostar nele só joga a Madeline longe.</p>,
                source: code,
              },
              {
                title: "O Theo repara quando você morre",
                children: <p>Numa das últimas salas da fuga, o Theo diz “Acho que a gente está perto” se você entra sem ter morrido nela. Se você morre ali duas vezes, ele troca: “Só mais um pouquinho. Você consegue, Madeline.”</p>,
                source: code,
              },
              {
                title: "O teleférico ficou na porta",
                children: <p>À esquerda da primeira sala, fora do caminho, está a estação do teleférico do capítulo 4.</p>,
                source: code,
              },
              {
                title: "A tradução",
                children: (
                  <>
                    <p>
                      “#blessed” virou “#gratidão”, “Dang girl, you can lift” virou “Miga, ‘cê é forte, hein?” e “It’s your boy Theo” virou “Fala, galera, aqui é o Theo”. O checkpoint “Unravelling”, se desfazendo, virou “Revelações”, e a fala da Parte de Mim que ecoa ele, “You’re unravelling”, virou “A verdade está vindo à tona”.
                    </p>
                    <p>E escapou um erro: “Como é esse lugar em você está?”, sem o “que”.</p>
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
        description: "No álbum, o capítulo são duas faixas: “Quiet and Falling” e, depois do espelho, “In the Mirror”.",
        body: (
          <div className="space-y-8">
            <Quote by="Lena Raine, ao Original Sound Version (2018)" href={lena.href} original="As the track transitions to the main BGM, however, you might notice that the music is literally reversed from the previous track, “Quiet and Falling”.">
              Quando a faixa passa pra música principal, dá pra notar que a música é literalmente a da faixa anterior, “Quiet and Falling”, tocada ao contrário.
            </Quote>
            <Facts
              items={[
                {
                  title: "Tudo ao contrário",
                  children: <p>Nos arquivos do jogo, cada pedaço da música de antes do espelho tem um gêmeo com “reverse” no nome, e são os gêmeos que tocam do outro lado. A Lena diz que fez “os eus do espelho” das faixas, com um pouco de eco pra soarem ainda mais distantes.</p>,
                  source: [lena, inMusic],
                },
                {
                  title: "Os sussurros são da Lena",
                  children: <p>Por cima, ela entrou num armário com um gravador e improvisou o que a Madeline poderia estar pensando. Depois inverteu, “já que tudo o que ela ouve está dentro do espelho”. No mapa, 17 salas depois do espelho levam a marca “whisper”, sussurro.</p>,
                  source: [lena, inMusic],
                },
                {
                  title: "A saída desvira a música",
                  children: (
                    <p>
                      Conforme a Madeline chega perto da saída, a Lena toca partes pra frente por cima da versão ao contrário e traz de volta os sintetizadores grandes, até a música ficar “tocando pra frente, triunfante”. No jogo isso é a posição da Madeline: nas salas da fuga, quanto mais à direita ela está, mais uma camada da música entra e a outra sai.
                    </p>
                  ),
                  source: [lena, code],
                },
                {
                  title: "Sala clara, sala escura",
                  children: <p>A música da primeira metade tem uma versão “light” e uma “dark”, e o mapa pede uma camada nas salas claras e outra nas escuras.</p>,
                  source: inMusic,
                },
                {
                  title: "Duas faixas, 17 minutos",
                  children: <p>“Quiet and Falling” tem 7:27 e “In the Mirror”, 9:37, as faixas 11 e 12 do álbum.</p>,
                  source: album,
                },
              ]}
            />
          </div>
        ),
      },
      {
        id: "coracao",
        title: "O coração",
        needs: "5/heart",
        description: "Nas Profundezas, perto do espelho grande, atrás de uma fechadura.",
        body: (
          <div className="space-y-6">
            <Text>
              <p>O poema do coração tem o mesmo nome da primeira faixa do capítulo no álbum.</p>
            </Text>
            <Dialogue lines={[{ who: "O poema do coração", pt: "Quieta e caindo", en: "Quiet and falling", n: "POEM_T" }]} />
          </div>
        ),
      },
      {
        id: "fita",
        title: "A fita",
        needs: "5/cassette",
        description: "Numa das duas únicas salas claras no meio das Profundezas.",
        body: (
          <Text>
            <p>A fita fica numa sala clara no meio do trecho escuro, com blocos que alternam no ritmo da música e um binóculo. Ela abre o lado B do capítulo.</p>
          </Text>
        ),
      },
    ],
  }
}
