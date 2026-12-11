# Plano: encaixes e adereços do Klein Toon Chibi (rascunho v2, 2026-12-10)

Pedido do Luan (2026-12-10): melhorar o encaixe e os próprios adereços, com calma. A referência é um sistema de
customização famoso. O plano lista todas as opções que queremos dar e mantém a opção livre para a criatividade do
Codex. Depois a mudança vale para todo lugar onde um personagem aparece, incluindo os 4 prontos. Hoje eles ainda são
os modelos antigos.

v2: já incorpora a revisão do Codex. Ele vai modelar no contrato, então revisou como executor.

## Estado em 2026-12-10

- **10 adereços**, recortados dos 4 personagens antigos (`aderecos.py`): `chapeu-cozinheiro`, `bandana-pirata`,
  `bone`, `oculos-redondos`, `argolas`, `fone-microfone`, `lenco-pescoco`, `espatula`, `vara-de-pesca` e `skate`.
- **3 encaixes:** `cabeca`, `rosto` e `osso`. Cada adereço ainda pede um número à mão (`escala`, `dz`, `centrar`,
  `afunda`).
- **O que a mão segura vai na mão esquerda do personagem** (`J_Bip_L_Hand`). Então o slot `mao` é a esquerda.
- **Defeitos conhecidos:**
  - o que a mão segura fica pequeno, e os dedos quase não fecham;
  - o domo do boné fica alto, e cabelo espetado fura o boné;
  - os braços ficam assimétricos.
- **Bug já corrigido.** A maior receita aceita dava um código de 4.611 caracteres, e a API recusava acima de 4.000.
  O limite agora é 6.000 em todos os lugares, com teste.

## 1. A referência: Roblox (acessórios rígidos)

O Roblox resolve o mesmo problema que o nosso: um corpo base e milhares de acessórios feitos por terceiros, que
servem em qualquer avatar. O corpo traz pontos de encaixe nomeados e orientados:

| Grupo | Pontos |
|---|---|
| Cabeça | `HatAttachment`, `HairAttachment`, `FaceFrontAttachment`, `FaceCenterAttachment` |
| Tronco | `NeckAttachment`, `BodyFrontAttachment`, `BodyBackAttachment`, `WaistFront/Center/BackAttachment` |
| Lados | `Left/RightShoulderAttachment` (segue o braço), `Left/RightCollarAttachment` (segue o tronco) |
| Mãos | `Left/RightGripAttachment` |

O acessório traz um ponto com o mesmo nome, e o tipo do acessório decide qual. Há também um manequim de prova e
limites de tamanho por categoria.

Fontes: [especificação dos acessórios rígidos](https://create.roblox.com/docs/avatar/rigid-accessories/specifications)
e a [lista de pontos do rig](https://devforum.roblox.com/t/all-attachment-names-for-accessories/1342213).

O que copiamos:
- ponto nomeado e orientado;
- manequim de prova;
- limite por categoria.

O que não copiamos: as roupas em camadas ("cages"). Peça que atravessa várias articulações, como capa longa ou alça
transversal, continua sendo **roupa deformável** (`pecas.py`, cortada da pele). Um único osso não aguenta isso quando
o personagem senta.

São três sistemas, cada um no seu papel:
- **encaixe rígido** para objetos;
- **pose de mão** para o que se segura;
- **roupa deformável** para o resto.

## 2. Os pontos de encaixe

Os pontos ficam numa **especificação versionada** (`encaixes.json`), lida pelo Blender e pelo JS e conferida por teste
no mesmo manequim. Cada ponto define:
- **osso:** o osso real que o carrega;
- **origem:** como achar o ponto na superfície desta receita (topo do cabelo, meio das íris, frente do peito sobre a
  roupa…);
- **orientação:** os três eixos;
- **medidas:** um vetor por eixo, não um número só. A cabeça é `(meia largura, topo→olhos, meia profundidade)`, o
  rosto é `(meia distância dos olhos, meia íris, meia distância dos olhos)`.

| Ponto | Osso | Para quê |
|---|---|---|
| `topo` | cabeça | chapéu, boné, gorro, coroa, cartola |
| `testa` | cabeça | faixa, bandana, tiara, chifres |
| `rosto` | cabeça | óculos, tapa-olho, máscara |
| `orelhaE` / `orelhaD` | cabeça | brinco, fone |
| `pescoco` | peito alto | colar, lenço, gravata, medalha |
| `peito` | peito | broche, crachá |
| `costas` | peito | mochila curta, asas, espada nas costas |
| `cintura` | quadril | pochete, rabo |
| `golaE` / `golaD` | peito (segue o tronco) | bichinho pousado no ombro |
| `ombroE` / `ombroD` | braço (segue o braço) | ombreira |
| `maoE` / `maoD` | mão | o que segura |

### Regras de medida (o que o Codex apontou como crítico)

- **Por família, o que estica e o que conserva a forma.** Cada adereço declara isso por eixo.
  - **Acompanha a superfície:** a aba do boné acompanha a seção da cabeça, inclusive no black. A distância entre as
    lentes dos óculos acompanha os olhos.
  - **Conserva a forma:** o aro da lente e a seção da argola não ovalizam. Escala uniforme pela menor medida.
- **Ordem da montagem.** Os marcos são medidos no manequim em pose A, **com os morfos da receita aplicados** e antes
  da animação e da escala global. Cada escala entra uma vez. Teste: arrastar um slider, soltar e reabrir a receita.
  A peça termina no mesmo lugar nas três situações.
- **Lados.** E/D são lados **do personagem** (+X à esquerda dele). Uma peça de par declara uma de três montagens:
  - **lateral:** um lado só;
  - **par:** a mesma peça repetida e espelhada, como a argola;
  - **inteira:** atravessa os dois lados e não se espelha, como o fone com microfone (arco, duas conchas, um
    microfone).

### Modos (o que o adereço faz com o que está em volta)

- **Geometria de referência dentro do GLB, não números.**
  - Um **anel de apoio**, um empty, diz onde a peça encosta: a coroa vazada encosta pelas laterais, não pela coluna do
    meio.
  - Peça que cobre traz um **volume interno** ou um **plano de corte orientado**, que funciona até em boné inclinado.
- **O catálogo escolhe a ação sobre o cabelo:** `pousa`, `aperta` (o `cobre` de hoje) ou `corta` (some o cabelo dentro
  do volume, para espetado não furar).
- **Afastamento intencional** é permitido quando declarado, como na auréola.
- **A prova confere:** franja preservada, sem buracos, contorno certo também de costas.

### Mãos (pegadas)

- **Cabo de referência.** Um empty no GLB marca centro, eixo e diâmetro aceitável do cabo. A peça tem que ser legível
  pelo tamanho do tronco **e** ter cabo que caiba na palma.
- **Pegadas:**
  - `punho`, com o polegar fechado: espátula, bandeira, espada;
  - `pinca`: copo, cartas;
  - `aberta`: bandeja, bola.
- **Depois:**
  - `abraco` (skate sob o braço) mexe ombro e cotovelo;
  - `duas` (violão, vara com as duas mãos) precisa de IK no outro braço e de regra para `aceno` e `palmas`.
- **Primeiro:** consertar a assimetria dos braços com as duas mãos vazias. O clipe `parado` já mexe nos braços na
  geração (`acoes.py`).

### Conflitos

- **Vocabulário.** `ocupa` usa só **ids de slot**, nunca nomes de ponto.
- **No editor,** vence a última escolha explícita, e o editor diz qual peça saiu.
- **Ao abrir uma K1, aplicar um estilo ou sortear,** a precedência é fixa e igual no forno. Abrir uma K1 antiga nunca
  regrava nem apaga nada.
- **Caso de teste que já existe:** a Skatista usa boné + fone + skate juntos. Nenhuma regra pode quebrar isso.

## 3. O contrato do adereço (o que o Codex entrega)

```jsonc
{ "id": "bone", "slot": "chapeu", "nome": "Boné", "arquivo": "pecas/bone.glb",
  "cores": ["#1d3b8a", "#f2f2ee"],                 // T1–T3, a ordem de cada id nunca muda
  "encaixe": { "ponto": "topo", "cabelo": "aperta", "montagem": null, "ocupa": [] },
  "pegada": null,
  "tags": ["esporte", "rua"],
  "padrao": false }
```

- **Molde por script** (`encaixes.py` → `molde.blend`): o manequim com os guias visíveis de cada ponto.
  - **Cabeça:** crânio, cabelo, linha da aba, folga interna.
  - **Rosto:** ponte do nariz, plano das lentes, passagem das hastes.
  - **Mão:** palma, polegar, eixo do cabo, mão fechada.
- **Modelagem e exportação.** O Codex modela **sobre o corpo, em metros**. O exportador `adereco.py <id>`:
  - leva a malha para o espaço do ponto e converte os eixos uma vez (Blender −Y/Z-cima → GLB +Z/Y-cima);
  - tira o manequim e os guias;
  - exporta os empties (apoio, volume, cabo);
  - confere o orçamento (até 3 mil triângulos, sem textura, só T1–T3) e os limites de tamanho da família.
- **Teste de eixos.** Uma peça assimétrica com três marcas coloridas cai no mesmo lugar no Blender e no three.js.
  Isso acaba com o `dz` por tentativa.
- **Folha de prova no renderizador de produção** (o kit real, via `miniaturas.py`):
  - **Cabeça:** sem cabelo, curto, espetado e black.
  - **Peito e cintura:** `cheinho` no mínimo e no máximo, e roupa larga.
  - **Mãos:** os dois lados, mais aceno e palmas.
  - **Em toda folha:** frente, 3/4 e costas; 130 e 260 px; uma fileira de 36; fundo magenta para ver furos.
  - **Critério:** a peça passa quando o apoio está certo **e** alguém reconhece o objeto na arquibancada. Sem folha
    aprovada, a peça não entra.
- **Regra de ouro:** se uma peça só funciona com um número no catálogo, o contrato ainda está errado.

**A opção livre fica.** Hoje são até 12 primitivas por receita, presas a um osso, em metros.
- Ganha uma segunda forma, presa a um **ponto** e medida em unidades do ponto, com faixas próprias. Assim a orelha da
  Neila acompanha o cabelo.
- As primitivas de hoje continuam lendo igual, e Leila e Neila viram teste de regressão.
- **Adereço exclusivo por pessoa** (`so: [login]`, um GLB do Codex só para alguém) **fica para depois.**
  - Antes é preciso decidir de quem é o login: do dono do personagem, ou de quem copiou a K1?
  - A decisão tem que chegar à API, à montagem pública e ao cache. Filtrar só no editor deixaria perfil, link e OBS
    divergindo.

## 4. O que a pessoa escolhe (slots)

Os ids nunca mudam, então toda K1 salva continua valendo:

| Slot (id) | Pontos | Quando |
|---|---|---|
| Na cabeça (`chapeu`) | `topo` ou `testa` | já existe |
| No rosto (`oculos`) | `rosto` | já existe |
| Nas orelhas (`orelhas`) | `orelhaE/D`, lateral, par ou inteira. Orelha de gato prende no `topo` e fica nesta categoria. | já existe |
| No pescoço (`pescoco`) | `pescoco` | já existe |
| Nas costas (`costas`) | `costas` | já existe (vazio) |
| Mão esquerda (`mao`) | `maoE` | já existe (os 3 de hoje) |
| Mão direita (`mao2`) | `maoD` | quando a montagem dos dois lados estiver testada |
| No peito (`peito`) | `peito` | quando tiver uma peça aprovada |
| Na cintura (`cintura`) | `cintura` | quando tiver uma peça aprovada |
| No ombro (`ombro`) | `golaE` | quando tiver uma peça aprovada |

- **A mesma malha em dois encaixes.** O skate é um caso: na mão e nas costas.
  - Vira dois ids, `skate` e `skate-costas`, com o mesmo GLB e encaixes diferentes.
  - Hoje o catálogo indexa um registro por id, e `normalizar` descarta peça no slot errado.
- **A pintura de torcida vai para `rosto.marcas`.** Já existem traços nas bochechas, e assim ela convive com óculos.

## 5. Catálogo (TODO(Luan): cortar e acrescentar)

Começamos pequeno e crescemos em lotes, cada lote com folha de prova:

- **Lote 1, a prova do contrato:**
  - `bone` (topo, aperta);
  - `oculos-redondos` (rosto, conserva o aro);
  - `espatula` (mão, punho).
- **Lote 2, os outros 7 de hoje refeitos uma vez:**
  - chapéu de cozinheiro;
  - bandana;
  - argolas (par);
  - fone (inteira);
  - lenço;
  - vara;
  - skate e skate nas costas.
- **Lote 3, o que prova os pontos novos:**
  - mochila curta (costas);
  - bandeira de torcida (mão, reaproveita a pegada da espátula);
  - cachecol curto (pescoço por cima da roupa).
- **Depois, por slot, já com a lista boa de miniatura.** Cada opção tem que ser distinguível a 64 px:
  - **Na cabeça:** gorro de lã, gorro de Natal, coroa, cartola, chapéu de palha, chapéu de mago, tricórnio, faixa de
    suor, tiara, chifres, auréola, orelhas de gato e de coelho.
  - **No rosto:** óculos de sol, óculos quadrados, tapa-olho.
  - **No pescoço:** colar, medalha, gravata, gravata-borboleta, apito.
  - **Nas costas:** asas pequenas, espada.
  - **Na cintura:** pochete, rabo de gato.
  - **No ombro:** passarinho; gatinha, se o Luan quiser as mascotes.
  - **Nas mãos:** bola, taça, controle, microfone, xícara, varinha, espada de madeira, picareta, celular.
- **Fica para depois:** capa longa e alça transversal (são roupa, não adereço), violão (pegada `duas`) e pulso.

Os temas são o canal, sempre genéricos: nada recria item de jogo específico.

## 6. Estilos e os 4 prontos

- **Estilos.** Continuam sendo roupa, cores e adereços. Com o catálogo maior entram mais 6 a 8 (TODO(Luan): a
  lista). O Sortear passa a usar estilo e tags.
- **Os ids `kt…` dos 4 prontos ficam públicos.** Cada um vira um **apelido de uma K1 fixa**.
  - O apelido se resolve em `exibido` **e** na entrada da renderização (`palco` e `personagem-painel` abrem o id
    direto; só `exibido` deixaria o GLB velho no painel).
  - Links `P1:kt…` continuam valendo.
- **No /perfil são duas ações:**
  - **"Usar este pronto"** guarda o id, como hoje;
  - **"Editar uma cópia"** copia a K1 para "O meu".

  Copiar só com um clique apagaria a receita que a pessoa já tinha guardada.
- **Comparar com os antigos antes de trocar,** lado a lado:
  - com a cor do time: o pronto recebe a cor; a K1 fixa precisa receber também;
  - em dezembro: o gorro some se a receita tem `chapeu`;
  - no cartão;
  - na fileira de 36;
  - o primeiro desenho com o cache frio, porque o forno é mais lento que as folhas prontas.

## 7. Onde mais muda

Tudo que desenha passa por `exibido` ou pela entrada da renderização: arquibancada e forno, teclado, filtro Torcedor,
cartão, `/t/`, página do torcedor, bastidores. Cada um ganha render de conferência.

Em código:
- **`kit.js`:** encaixes por especificação, modos, pegadas, conflitos.
- **`receita.js` e a API:** slots novos e `livre` com ponto.
- **`elenco.js` e `personagem.js`:** apelidos dos prontos.
- **Perfil:** `escolha-personagem.tsx` e `criador.tsx`.
- **Blender:** `encaixes.py` e `adereco.py` novos; `miniaturas.py` faz a folha; `aderecos.py` sai depois do lote 2.
- **Personagens:** `migrar_personagens.py` e `publicar_personagens.py`.
- **Docs:** README do criador, `brand/klein-toon-chibi.md`, `AGENTS.md` e o `MANUAL.md` do Codex, com um capítulo
  "Como fazer um adereço".

Publicação:
- **Kit em caminho versionado** (`personagens/kit/v2/`), publicado **antes** do site que o referencia.
- **Kit e GLBs anteriores** ficam no ar durante a transição: o kit é memorizado por página, os arquivos têm cache de
  um dia e um OBS aberto não recarrega sozinho.
- **Depois do merge:** reiniciar o servidor dos filtros.

## 8. Ordem e quem faz

1. **Claude: registrar o estado atual.** Uma folha de referência dos 10 adereços, dos 4 prontos, de Leila e Neila,
   da Skatista completa e do `parado` com as mãos vazias. Depois, consertar a assimetria dos braços.
2. **Claude: o contrato mínimo.** Especificação de `topo`, `rosto` e uma mão, o molde, o exportador e a folha de
   prova. O leitor dos encaixes antigos continua durante a transição.
3. **Codex: o lote 1** (boné, óculos, espátula) de ponta a ponta. Luan aprova as folhas. Se algum precisar de número
   no catálogo, volta para o passo 2.
4. **Codex: o lote 2** (os outros 7, refeitos uma vez). Com ele entram o resto dos pontos, `assenta`, espelho,
   montagem inteira e conflitos.
5. **Claude: K1, API, editor, links e forno validados.** Depois a comparação dos prontos, os apelidos, os slots novos
   e mais estilos.
6. **Codex: lote 3 em diante,** por slot.
7. **Release quando o Luan disser.** Kit versionado primeiro, depois o PR do site.

### Andamento (2026-12-10)

- Passos 1 a 4 feitos: o contrato, o molde, a folha de prova e os lotes 1 e 2 (as folhas esperam o Luan).
- Passo 5 feito:
  - **K1, API, editor, links e forno** conferidos de ponta a ponta. Um pronto escolhido, copiado, salvo e reaberto
    volta igual. A arquibancada assa os prontos com a cor do time.
  - **Os 4 prontos viraram receitas** (`prontos/<id>.json`, `elenco.js`'s `PRONTOS`), resolvidas em `exibido` e no
    `carregar` do `personagem.js`. No /perfil: escolher o card é "usar"; "Editar uma cópia" leva para "O meu".
  - **Só a cor de um time** pinta a camisa (`corDoTime`). Antes, a cor velha do torcedor 2D pintava todo mundo.
  - **Slots novos:** `mao2` (a mão direita com as peças da mão, no `maoD`), `peito`, `cintura` e `ombro`. Os pontos
    `peito`, `cintura` e `golaE/D` estão no molde. Esses três slots aparecem quando tiverem uma peça.
  - **Mais 3 estilos** de rascunho: Arquibancada, Gamer e Praia.
  - **`receitas.py`** desenha qualquer receita.
- Lote 3 feito pelo Codex:
  - **Bandeira, cachecol de torcida e taça** prontos. A taça foi a escolha livre dele.
  - **Mochila:** Luan escolheu alças curtas, que só passam por cima do ombro. O Codex refez e o braço não atravessa
    mais.
  - **Biotipos com contraste** (Luan: "eles precisam ter contraste"): `base.py` refeito. Forte em V, cheinho
    redondo. `pescoco`, `costas`, `peito` e `cintura` alargam com o corpo (`alargar` em kit.js).

### Perguntas para o Luan

- O lote "depois": o que corta, o que falta.
- As gatas no ombro: pode?
- O adereço exclusivo por pessoa: vale a pena decidir agora ou fica para depois?
