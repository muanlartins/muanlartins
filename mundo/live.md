# A live dentro do mundo

**A ideia, do Luan (2027-01-02):** a live inteira e o site inteiro viram este mundo. Cada cena do OBS passa a mostrar um lugar dele, e o que
acontece na live acontece lá dentro, pra quem assiste pela Twitch e pra quem está andando por ali. "Um passinho de cada vez."

## As regras

1. **Nada de hoje muda até a virada.** As cenas, os painéis e o site continuam como estão. A virada é uma só, quando o mundo estiver completo.
2. **Um lugar só fica pronto quando faz tudo que a cena dele faz hoje.** O que falta fica escrito aqui.
3. **O mesmo controle.** O painel de hoje manda no lugar do mundo, com os mesmos botões e recados. Redesenhar os painéis vem depois, com tudo já no mundo.
4. **Visitar o mundo na live** é jogo como outro qualquer: o navegador do Luan na tela e a câmera dele ligada. Não precisa de cena nova.
5. **O chat da Twitch aparece no mundo**, mas o mundo tem chat próprio, de texto e de voz, com canal global e canal de perto. Ninguém é
   teleportado porque falou.
   **Cada pessoa é um personagem só** (Luan, 2027-01-02). Quem está na Twitch aparece sozinho no lugar que a live mostra e obedece ao chat. Quem entra no mundo
   toma conta dele, e pode soltar de volta ("Seguir a live", tecla L): aí ele vai aonde a live for e faz o que o chat mandar, até a pessoa andar ou levantar.
6. **O som é do lugar**, com imersão de jogo, e sai também na live.

## Como um lugar vira cena

`ilha.html?menu&cena=<lugar>` é a página que o OBS abre (`bancada/televisao.js`): só aquele lugar, com o enquadramento da cena de hoje, sem interface,
sem baixar o resto do mundo. Ela lê os recados do painel no mesmo armazenamento da cena que substitui e responde como ela. No dia da virada muda o
endereço da fonte no OBS, e mais nada. O que passa no lugar é contado ao servidor do mundo, que avisa quem está andando (`/admin/<lugar>`, com a chave do
servidor depois do `#`). Se a live cala, o servidor encerra a sessão sozinho em um minuto.

O passo a passo, igual pra cada um:

1. Listar o que a cena faz: botões do painel, comandos do chat, sons, telas, e o que ela guarda.
2. Separar as regras do desenho, se ainda estiverem juntas, sem mudar a cena de hoje.
3. Enquadrar o lugar do mundo nos mesmos retângulos do OBS.
4. Ligar o painel de hoje.
5. Decidir o que quem anda no mundo vê e pode fazer ali.
6. Comparar lado a lado com a cena de hoje e medir com o jogo aberto.
7. O Luan aprova no vídeo e depois no OBS, fora da live.

## Cinema, o primeiro

| O que a cena de hoje faz | No mundo |
|---|---|
| Sessão, Antes, Fita, Conteúdo, Intervalo | pronto, pelo painel de hoje |
| Twitch, YouTube, arquivo, página e a janela do navegador | pronto; a janela passa por baixo da página, no mesmo retângulo |
| A fita, com ritmo, pausa e volta ao conteúdo no fim | pronto |
| Cortina, letreiro, luz que apaga, câmera do Luan, cartaz da sessão | pronto |
| Agito da plateia | pronto; levanta todo mundo, sem separar por time |
| Sons de cortina, projetor, intervalo e torcida | pronto, feitos no mundo; ninguém ouviu ainda |
| Quem fala no chat se vira, com balão e refletor | pronto: levanta, vira pra câmera e fala, com emotes; linha apagada por moderador some. Falta o refletor |
| `!pula`, `!danca`, `!comemora`, `!ola`, `!grito`, lanches (`!pipoca @fulano`) | pronto, sem o lanche na mão. Faltam `!banheiro`, `!soneca`, `!brinde`, `!bola`, os do camarote e a comemoração escolhida no perfil |
| `!torco`, as duas torcidas e o cabo de guerra | falta; só a sessão da RLCS usa |
| Painel da RLCS no cartaz | falta, junto com o `!torco` |
| A plateia ser a torcida de verdade | pronto, com o personagem do perfil de cada um. São 24 lugares: sentam os que falaram há menos tempo e os de mais Σ |
| Brilho da cor da sessão em volta da tela | falta, pequeno |

**Quem está no mundo** vê a mesma cortina, a mesma etapa e o mesmo vídeo. Canal da Twitch e vídeo do YouTube passam direto. Janela, página, arquivo e fita
só existem no PC do Luan, então pra essas pessoas a tela mostra a live do canal, e o endereço do que ele abriu nunca sai dali. Cada um assiste no próprio tempo: o YouTube não está sincronizado entre
as pessoas. As lives gravadas pra escolher só aparecem quando não há sessão.

## Todas as cenas

"Lugar" é o que já existe no mundo.

| Cena | Lugar no mundo | Lugar | O que é próprio dela e tem que ir junto |
|---|---|---|---|
| Começando | a chegada, vista do Mirante | sim | contagem, quem vai chegando, próxima live, anúncio da abertura |
| Conversa | banco da praça | falta | minijogos da vez, Destaque, balões, QR do Pix |
| Jogo | telão do Estádio, e o jogo em tela cheia no OBS | em parte | placa, números da partida, teclado com o personagem, as gatas, a torcida embaixo |
| Sorteio | Estádio | falta | lista, roleta, times frente a frente, chaveamento, tabela |
| Campeonato | Estádio | falta | placar, cartões, GOOOL, pré-jogo, pós-jogo, entre jogos, pausa, campeão, pódio, bolão, narrador |
| Árbitro | gramado do Estádio | falta | cartões, atendimento, VAR |
| Terapia | Consultório | sim | paciente e fio de falas, quem senta, música, filtro |
| Respiração | Consultório | sim | o ritmo guiado |
| Aula | Escola | sim | quadro editável, projetor com o jogo, `!pergunta`, detenção, merenda, ar |
| Oficina | Oficina | sim | bancadas, roadmap, vitrine com aprovação, aviso de espera |
| Tribunal | Tribunal | sim | caso, quatro papéis, atos, veredito, cela e fuga, Luan atrás da bancada |
| Teatro | Teatro | sim | fila, `!fofoca`, voto, risada, tomate |
| Podcast | Estúdio | sim | a call do Discord, bocas, diretor de câmeras |
| Análise | Sala de Análise | sim | RLR no telão, mesa tática, paciente do dia, desenho |
| Ringue | Ginásio | sim | quem luta, estilos, torcida por lado, cinturão |
| Festa | Casa da Festa | sim | a casa é a mesma; aniversário, presentes, foto, varal, banheiro |
| Jogos do celular | Fliperama | sim | quiz, dança, faroeste, jokenpô, desenho, bomba, STOP, Último de Pé, damas; a sala e a fila |
| Duelo e Corrida | Fliperama | sim | hoje só se assiste |
| Xadrez | uma mesa na praça | falta | o tabuleiro lido da tela, a câmera, o adversário |
| Já volto | a praça sem ele | sim | contagem, quem falou |
| Fim | plataforma do trem | sim | jogadas do dia, números, quem esteve, `!tchau`, contagem, parar o OBS |

Valorant está arquivado e fica de fora; volta com ele se ele voltar.

## O que aparece por cima de todas

| Hoje | No mundo |
|---|---|
| Torcida, com camarote, vendedores, lanches e vida própria | a arquibancada do Estádio; nas outras cenas, quem está no lugar |
| Comandos do chat (`!pula`, `!danca`, `!pipoca`, `!sigma`…) | o personagem da pessoa faz; a lista continua sendo `comandos.json` |
| Pix, meta, chuva de Pix, música, sorteio de sub | caixa de correio e árvore dos recados; a chuva cai no lugar que está no ar |
| Presença: seguiu, inscreveu, raid, bits | chegam pelo trem |
| Call do Discord | até o chat de voz existir, continua a do Discord |
| Galvão | um personagem na cabine do Estádio; só fala quando chamam |
| Destaque | o personagem da pessoa vai pro banco da praça |
| Jogadas do dia | o telão do lugar |
| Legendas, alertas, anúncios, cortina, vinhetas, portais, a câmera e todos os filtros | continuam no OBS: são sobre o vídeo do Luan, não sobre um lugar |
| Absolute Cinema, Lance ruim, trovão e outros efeitos da câmera | continuam no OBS |
| Natal e datas | o mundo inteiro se veste |
| Σ, presença por minuto, histórico das lives, sorteios, bolão | as mesmas APIs; o mundo só mostra |

## Painéis

Ficam os de hoje até a virada: Efeitos, Filtros, Anúncios, Partidas, Pareamento, Presença, Pix e "Controle das cenas", com as 15 abas. Depois, um desenho
novo, pensado como quem opera um lugar e não uma cena: onde estou, que câmera está no ar, o que acontece aqui.

## Os passos

Um por vez, cada um aprovado antes do próximo.

1. **Cinema com o painel de hoje.** Feito em 2027-01-02; o Luan viu e é essa a ideia.
2. **A torcida de verdade dentro do mundo.** O personagem de cada pessoa do chat sentado no Cinema, com balão e comando. Serve a todos os
   lugares com assento, por isso vem antes deles. Feito em 2027-01-02, pra ver; o que falta está na tabela do Cinema.
3. **Visitar o mundo na live.** Navegador e câmera, medido com o OBS e o Rocket League abertos. Precisa de um teste do Luan, fora do ar.
4. **Lugares em que o Luan não está recortado dentro do cenário:** Teatro, Ringue, Festa, Podcast, Jogos, Análise, Oficina.
5. **Lugares com o Luan dentro:** Terapia, Respiração, Aula, Tribunal. Aqui o encaixe da câmera dele é o trabalho.
6. **O Estádio:** Sorteio, Campeonato, árbitro, pódio, telão e a torcida. É a maior parte, e se divide em passos próprios.
7. **A praça:** Conversa, Xadrez, Destaque, Pix, presença, Galvão.
8. **Começo e fim:** Começando, Já volto, Fim, e a viagem de um lugar pro outro no lugar da troca de cena.
9. **Chat próprio de texto e voz**, global e de perto (sessão 8 em `sessoes.md`). Pode andar em paralelo; é obrigatório antes de abrir.
10. **Painéis novos.**
11. **Ensaio geral** fora do ar, cena por cena contra esta lista. Só então a virada.

## Falta medir ou ver

- A torcida com o chat de verdade numa live: até aqui as mensagens foram simuladas, com pessoas e personagens reais.
- A página do Cinema dentro do OBS, com o som e a Twitch de verdade tocando. Até aqui foi só um Chromium sem janela: pronta em 4 s, perto de 5 ms por
  quadro com 24 pessoas.
- Com o Rocket League aberto ao mesmo tempo.
