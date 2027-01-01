# Estilo do mundo

Aprovado na direção pelo Luan (2026-12-31), com uma correção: **fofo, não infantil**. Klein Toon Chibi é a base (`brand/klein-toon-chibi.md`); de Genshin Impact vem o lugar que dá
vontade de explorar, de SAO vem o menu e a sensação de ter entrado em outro mundo, e o kawaii dá rosto às coisas.

## Regras

- **Tudo é gordinho.** Cantos arredondados, portas baixas, telhados grandes. Nenhuma quina viva.
- **Fofo, não infantil.** Prédio não tem rosto (Luan, sobre o cinema, o fliperama e a torre). A graça vem da forma, da
  proporção, do material e da luz.
- **Klein é magia.** Só o Σ da fonte, o trilho e o que der poder. Parede, telhado e céu nunca são Klein.
- **A sombra tem cor.** Lilás de dia, violeta no fim da tarde, azul à noite. Nunca cinza nem preto.
- **Um degrau de luz** no que é duro; macio em copa, nuvem e pedra. Sem brilho de plástico.
- **Traço só em gente.** O contorno separa os personagens do cenário.
- **A praça fica aberta pra quem chega.** Árvore só dos lados; o caminho leva ao Σ.
- **Silhueta antes de detalhe.** De longe dá pra saber qual prédio é qual sem ler nada.

## Paleta

A lista completa é `CORES`, em `scripts/mundo/blender/pecas.py`.

| Uso | Cores |
|---|---|
| Paredes | creme `#fff0d4`, rosa `#ffb6cf`, céu `#a3dcff`, menta `#97e4c6` |
| Telhados e destaque | coral `#ff806c`, dourado `#ffc845`, lilás `#a893e0` |
| Natureza | grama `#95de7c`, copa `#8fdc7e`, cerejeira `#ffb9d2`, rocha `#b49ac0` |
| Magia | `#3f74ff` e `#9cc0ff` |
| Escuro | `#26356e`, no lugar do preto |

## Zosia e Lumi

Moram na praça. Lumi (nariz rosa) sentada na fonte, curiosa; Zosia (nariz preto) deitada num banco.

## O sentimento

Um mundo fantástico, verde e cheio de esperança lá fora (Luan). Do SAO, o que mais interessa é Aincrad: um grande objetivo
em comum, os 100 andares. Isso é pra depois.

## Como a imagem é feita

Tudo em `scripts/mundo/bancada/visual.js`, e cada coisa tem um motivo:

- **Textura pintada** (`scripts/mundo/texturas/pintar.py`): reboco, tábua, tijolo, pedra, telha, grama. Só clareia e escurece
  a cor da peça, com relevo leve. Forte demais vira sujeira: o reboco fica em um terço.
- **Telha é peça**, uma por uma, não desenho.
- **Poste ilumina** chão, parede e gente. A luz de todos vira um mapa visto de cima, calculado uma vez; mais poste não custa mais.
- **Bloom só no que dá luz.** Parede branca não brilha. A luz estoura guardando a cor: lâmpada é quente, nunca branca.
- **Grama em pé**, com rajada de vento; no pé tem a cor do chão.
- **Vivo:** sombra de nuvem passando, pétala de dia, vaga-lume à noite, fumaça na chaminé, estrelas e lua.

## O que o Luan pediu na primeira imagem (2026-12-31)

- Casinhas, árvores, grama e estética geral ficam.
- Σ refeito: traço reto, canto vivo, lapidado como pedra.
- Nenhum rosto em prédio. Trem, correio e placa também perderam o deles (decisão minha; ele ainda não viu).
- Casas numa rua, como vizinhança americana: gramado, cerca branca, caixa de correio, varanda, garagem. Personalizar vem depois.
- Luz, textura e bloom: acima.

## O que ainda falta na imagem

- Luz de poste atravessa parede: não faz sombra.
- As casas são quatro modelos com cores trocadas; faltam mais silhuetas e o quintal de trás.
- As ilhas do fundo são provisórias, e uma se repete.
- Os personagens ainda têm luz e traço da live; de perto destoam um pouco do cenário pintado.
- As nuvens de perto mostram a pincelada.
