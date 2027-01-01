# A torre: andares e combate

Proposta pra sessão dedicada. Nada aqui está decidido. Dá pra jogar o primeiro andar hoje, no computador:

```
node scripts/mundo/bancada/servidor.mjs 8193
http://127.0.0.1:8193/aincrad/index.html
```

Da obra que inspira a ideia fica só a ideia: uma torre, um guardião por andar, subir junto. Nomes, criaturas e lugares são nossos.

**Feedback do Luan, 2027-01-01:** o combate em turnos com ritmo está aprovado ("essencialmente genial"), falta polir. Bloqueio perfeito já não
tira todo o dano e o golpe perfeito rende menos. Ele quer oponentes na estética do jogo, menos Σ espalhado e a torre com cara de castelo de andares
(feito em `aincrad/blender/castelo.py`: o castelo no céu e o teto do andar). O resto fica pra sessão dedicada.

## A ideia em cinco linhas

- Quem passa de Lenda Supersônica (20.000 Σ) ganha a torre. Cada andar abre com uma pontuação de Σ.
- Andar aberto é lugar novo: um cenário, criaturas e um guardião.
- O guardião é vencido em grupo de 1 a 3. Perder não custa nada.
- Σ nunca é gasto. O Pix conta como Σ pra abrir andar, e só pra isso: não dá força na luta.
- O combate é por turnos, com um toque de ritmo.

## Os andares

Os degraus seguem a conta de hoje, 28% a mais cada (`ilhas.md`):

| Andar | Σ | Quando o primeiro torcedor chega, no ritmo de hoje |
|---|---|---|
| 1 | 25.600 | fim de março de 2027 |
| 2 | 32.800 | maio |
| 3 | 41.900 | fim de junho |
| 4 | 53.700 | começo de setembro |
| 5 | 68.700 | fim de novembro |
| 6 | 88.000 | 2028 |

Cinco andares por ano pra quem está na frente. É um ritmo que dá pra produzir com capricho: um andar a cada dois meses.

**O problema:** em março só uma pessoa teria torre, e luta em grupo precisa de grupo. Duas saídas, que podem andar juntas:

1. **Convite.** Quem abriu o andar leva até dois amigos de qualquer rank. O amigo luta e ganha a lembrança, mas não abre o andar.
2. **Pé da torre.** Uma arena de treino, aberta a todos desde o primeiro dia, com os guardas do andar 1.

## O que se ganha

- O andar: um lugar novo pra passear e receber gente.
- O número do andar na placa do nome.
- Uma lembrança do guardião pra casa (do Sineiro, um sino que toca de verdade) e uma roupa.
- O nome na parede do andar: quem venceu, em que dia, com quem.

Nada disso deixa ninguém mais forte. Um novato convidado luta igual a um veterano.

## Três combates comparados

| | Ação em tempo real | Turnos com ritmo | Cartas |
|---|---|---|---|
| Como é | anda, esquiva e bate ao vivo | escolhe o golpe e acerta o tempo | monta um baralho e joga a mão |
| Trapaça | difícil de segurar: velocidade, mira e posição vêm do jogador | o servidor refaz a luta inteira e confere | o servidor confere tudo |
| Peso no servidor | alto e constante, várias mensagens por segundo por pessoa | quase nada, uma mensagem por jogada | quase nada |
| Internet ruim | estraga a luta | não atrapalha: o tempo é medido no aparelho | não atrapalha |
| Celular | ruim, dois polegares e tela pequena | bom, um toque | bom, mas muito texto |
| Dá pra ver na live | confuso com muita gente | claro, dá pra narrar | lento pra quem assiste |
| Trabalho | o maior, e cada criatura custa caro | médio | médio na arte, grande no equilíbrio |
| Diversão | a maior, quando sai boa | tensão e plano, com a mão ocupada | plano puro |

**Recomendo turnos com ritmo.** É o único que fica bonito, cabe no celular, não pesa no servidor e ainda tem habilidade de mão.
As cartas podem voltar depois como um minijogo de mesa.

Duas referências mostram que funciona. Clair Obscur: Expedition 33 juntou turnos com aparar no tempo certo, e a equipe contou
que aparar só ficou justo quando o som passou a avisar o golpe [1][2]. Slay the Spire mostra o que o inimigo vai fazer antes da
sua vez, e foi equilibrado olhando os números de muitas partidas [3]. O protótipo usa as três lições.

## Como é o do protótipo

- **Você sempre vê o que vem.** Cada inimigo mostra o próximo golpe, o dano e em quem.
- **Losango fechando.** Aperte quando os dois se encontram. No ataque, perfeito dá 15% a mais. Na defesa, bom corta metade e
  perfeito deixa passar só um quinto: bloquear bem ajuda muito, mas a luta continua cobrando (Luan, 2027-01-01).
- **Impulso.** Uma barra do grupo todo, como o boost: golpes simples enchem, os especiais gastam.
- **Postura.** Golpes perfeitos quebram a postura. Quebrou, o inimigo perde a vez e toma mais dano.
- **O guardião avisa.** O Sineiro puxa o sino um turno antes da Grande badalada. Quebrar a postura dele cancela.
- **Sem reflexo.** Um botão faz todo golpe contar como bom. Serve pra quem não consegue ou não quer jogar no tempo.
- **Três jeitos de lutar:** Punho (de perto), Arremesso (de longe, com a bola), Torcida (cura e protege).

### Medido

- 3.000 andares simulados por combinação. Trio que acerta pouco vence 57%. Trio mediano, 99%. Trio sem reflexo, 100%.
- Sozinho também dá: com Punho, iniciante vence 47% e mediano 99%.
- Uma luta com o guardião dura de 5 a 9 turnos em trio.
- Uma luta inteira cabe em cerca de 1,2 KB, e o servidor leva 0,2 milésimo de segundo pra refazer.

## Segurança

- A página manda só a jogada e como foi cada tempo. Vida, dano e sorte são calculados no servidor com as mesmas regras.
- Um programa pode fingir tempos perfeitos. Isso não tem como impedir. O ganho tem teto, e andar se abre com Σ, não com luta.
- O sorteio fica guardado no servidor e a resposta vem jogada a jogada. Assim ninguém ensaia a luta antes.
- Nada é cobrado por mensagem: roda no mesmo servidor de preço fixo do mundo. Um limite de jogadas por segundo barra abuso.
- Entre os jogadores do grupo só circulam frases prontas e o personagem. Nenhum endereço aparece.

## Um guardião ao vivo, com o chat

Um evento marcado, na live. O guardião é grande e a torcida inteira luta.

- Três na arena: o Luan e dois sorteados, ou três torcedores.
- O chat é o quarto lutador. A live chega com alguns segundos de atraso, então o chat **escolhe**, não acerta o tempo.
- A cada turno abre uma votação curta: `!luz`, `!escudo` ou `!canta`. A mais pedida acontece.
- A força vem da parcela do chat que participou, não do número de pessoas. Vinte pessoas ou duzentas dão uma luta justa.
- Repetir o comando não conta duas vezes. Ter mais Σ não pesa mais.
- Venceu: todo mundo que participou ganha a lembrança e entra na parede.
- Quem está no mundo pelo site vê a mesma luta do pé da torre.

## O que falta no protótipo

- O grupo é controlado por uma pessoa só. Cada um no seu aparelho depende do servidor do mundo.
- Um andar só. Um andar novo pede um cenário, dois inimigos e um guardião.
- Torcida sozinha leva o dobro do tempo contra o guardião. Arremesso sozinho e sem reflexo quase sempre perde.
- As janelas de tempo ainda não passaram por mão de gente, só por simulação.

## Perguntas pro Luan

1. Turnos com ritmo é o caminho? Jogue o andar 1 antes de responder.
2. Cada andar abre só com Σ, ou com Σ e vencendo o guardião do andar de baixo?
3. Quem abriu pode levar amigos de rank menor?
4. Quantos andares a torre tem? Um número fechado, ou ela cresce?
5. Como se chamam os andares no rank? Preciso disso antes do fim de fevereiro, mesmo sem torre pronta.
6. O chat luta junto na live? De quanto em quanto tempo?
7. Você entra como um personagem normal ou tem golpes seus?
8. Os três jeitos de lutar ficam livres, ou cada torcedor escolhe um e mantém?
9. Jardim dos Sinos, Sineiro, Pedrusco e Lampiro: os nomes ficam?

## Fontes

- [1] Aparar e o som em Expedition 33: [GamesRadar](https://www.gamesradar.com/games/rpg/parrying-was-not-easy-clair-obscur-expedition-33-devs-had-to-turn-to-sound-to-fix-an-integral-part-of-the-jrpgs-combat/)
- [2] Como o combate foi feito: [Unreal Engine](https://www.unrealengine.com/en-US/developer-interviews/inside-the-development-journey-of-clair-obscur-expedition-33), [MobileSyrup](https://mobilesyrup.com/2025/11/27/clair-obscur-expedition-33-devs-combat-hard-juicy/)
- [3] Equilíbrio por números em Slay the Spire: [Game Developer](https://gamedeveloper.com/design/how-i-slay-the-spire-i-s-devs-use-data-to-balance-their-roguelike-deck-builder)
- A torre que inspira a ideia (andares por tema, um chefe por andar, o próximo só abre depois): [wiki de fãs](https://swordartonline.fandom.com/wiki/Boss)
