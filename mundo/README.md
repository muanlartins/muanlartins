# Mundo muanlartins

O site vira a entrada de um mundo que existe 24 horas, onde moram os personagens da torcida e onde a live é mais uma
câmera. Este é o ponto de partida de quem for mexer nele. Decisões do Luan, 2026-12-31.

- [Estilo](estilo.md): como o mundo se parece, com as regras de cor, forma e luz.
- [Segurança e custo](seguranca-e-custo.md): o que nunca pode acontecer e o que impede.
- [Inventário](inventario.md): cada página e cena de hoje e o lugar dela no mundo.
- [Ilhas por rank](ilhas.md): as ilhas de moradia e de como os ranks de Σ crescem.
- [Menu](menu.md): o menu rápido, o que já faz e o que falta.

## O que está decidido

- **É surpresa.** Tudo fica local até ficar pronto: nada de push, PR, roadmap ou menção em público.
- Um bairro pequeno e denso que cresce, em ilhas no céu ligadas por um trem. Viajar não tem tela de carregamento.
- Várias ilhas de moradia, as mais privilegiadas conforme o rank de Σ. Os ranks crescem junto com a torcida.
- Servidor de preço fixo, na região mais barata (`us-east-1`). Nunca pagar por mensagem.
- Σ é a moeda e nunca é gasta: o rank abre o catálogo e o total de Σ é quanto cabe montado. O do Pix conta igual.
- Mora no mundo, mesmo fora do ar, quem segue o canal e fez um personagem. Quem não fez aparece só quando entra. Sem
  Twitch, a pessoa é um fantasminha que observa.
- Na primeira versão, só mensagens prontas. Voz, texto livre, móveis e bichos ganham sessões próprias.
- Cenário colorido e pintado. O azul Klein é só do que é mágico.
- Canal, conteúdo, pessoal e profissional deixam de ser divisões. Tudo tem um lugar no mundo e um atalho no menu.
- O Pix também abre ilha. Depois de Lenda, cada degrau é um andar de uma torre no céu, que ganha a própria sessão.
- Por enquanto o Luan é um morador como os outros. RPG, guildas e segredos ficam pra depois.

## Etapa 0: direção e viabilidade

| Parte | Estado |
|---|---|
| Desempenho dos personagens | provado (abaixo) |
| Primeira imagem da praça | vista e aprovada na direção |
| Segunda imagem: praça sem rostos, vizinhança, luz, textura e bloom | aprovada |
| Segurança e custo | desenhado, nada contratado |
| Inventário | primeira versão |
| Prova do menu, com som e mapa | aprovada, com os losangos |
| Ilhas por rank | aprovadas, parte do plano |
| Medir em celular e notebook fraco | falta |

## Desempenho

Medido em 2026-12-31 num Chromium sem janela, 1920×1080, RTX 4070 pelo WSL, o melhor de cinco (a máquina estava em uso;
as medidas de cada linha variaram até 1,7×). **Falta medir em celular e em notebook sem placa de vídeo**, que é onde
o projeto pode falhar.

| Personagens | Como é hoje | Malha única | Malha única, 3 níveis |
|---|---|---|---|
| 20 | | | 7,5 ms · 41 desenhos |
| 60 | 56,5 ms · 1.725 desenhos | 20,3 ms · 121 | 16,3 ms · 89 |
| 100 | | | 25,3 ms · 129 |

**Segunda imagem** (praça e bairro, 1920×1080, 43 mil tufos de grama, bloom): 11 ms com 34 personagens, 16,8 ms com 60;
48 desenhos, 1,7 milhão de triângulos. Pra baixar: 7,7 MB as duas ilhas, a grama e a textura, comprimidas. Os triângulos
subiram pela grama (`?grama=0.3` desenha menos), o primeiro corte num aparelho fraco.

A primeira imagem:

A praça inteira com 26 personagens, em 1600×900: 8 a 14 ms, 52 desenhos, 1,15 milhão de triângulos. O arquivo dela tem
33 MB e cai pra 5,3 MB comprimido (2,7 MB com gzip).

**Com o menu** (34 personagens, 1920×1080, mesma hora): 18,4 ms, contra 18,9 sem ele. Num navegador rodando de verdade,
1600×900, 47 a 60 quadros por segundo. "Imagem leve" corta grama e pixels e não acelerou nada aqui (22,2 ms): nesta máquina
quem segura é o processador, animando os ossos.

O que ainda pesa: metade do tempo é animar os ossos no processador (longe, dá pra animar menos vezes por segundo); o
rosto da malha única não muda de expressão (perto, entra o personagem completo); juntar cada um leva de 70 a 90 ms e
trava a página, então tem que ir pra um worker ou vir pronto.

**Armadilha, duas vezes:** atributo de vértice que não ocupa um múltiplo de 4 bytes é convertido pelo driver a cada desenho.
Os personagens foram de 156 pra 25 ms ao alinhar; a ilha comprimida, de 100 pra 13 ms (`alinhar`, em `ilha.html`). Visto
no WSL; no Windows e no celular ainda não medi.

`public/stream/torcedor3d/leve.js` é a malha única. Nenhuma página do site ou da live usa ainda.

## Rodar

```sh
M=~/.local/share/muanlartins/mundo/modelos
uv run --no-project --with numpy --with pillow python3 -I scripts/mundo/texturas/pintar.py $M/pintura.png
for i in praca bairro; do
  blender -b --factory-startup --python scripts/mundo/blender/$i.py -- $M/$i.glb
  npx -y @gltf-transform/cli@4 meshopt $M/$i.glb $M/$i-leve.glb --level high
done
node scripts/mundo/bancada/servidor.mjs   # http://localhost:8190/bancada/ilha.html (?menu, ?hora=tarde, ?hora=noite)
```

`--rapido` assa a luz com menos qualidade. `scripts/mundo/bancada/medir.mjs` mede e fotografa; `personagens.html` compara
os personagens. Os modelos ficam fora do git.
