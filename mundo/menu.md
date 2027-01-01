# Menu rápido

A prova está em `scripts/mundo/bancada/`: `menu.js` e `menu.css` (o menu e o que fica na tela), `mundo.js` (o que ele faz
na ilha), `som.js` (os sons). Abre com `ilha.html?menu`.

**Do SAO fica a coreografia:** os ícones caem do alto um a um, com um sino, e o painel abre a partir de uma linha. **O
desenho é nosso:** losangos, cortes de 45°, papel claro e azul Klein só no que está escolhido. `&forma=circulo` mostra os
ícones redondos, como no anime, pra comparar.

O menu não tira ninguém do mundo. A câmera dá a volta, você fica de um lado e o painel do outro, com uma luz no rosto.

| Ícone | O que tem |
|---|---|
| Eu | rank, Σ, números e os atalhos da casa |
| Mapa | as ilhas vistas de cima, fotografadas do próprio mundo, e todos os lugares |
| Torcida | quem está no mundo, com "Acenar" e "Ir até" |
| Falar | 16 mensagens prontas e 4 gestos |
| Live | a próxima live e cada página do canal como um lugar |
| Ajustes | som, hora do dia, imagem, nomes, movimento, sair |

- Teclado: M abre, T fala, setas andam, Enter escolhe, Esc volta. No toque, arrastar o dedo pra baixo também abre.
- Ir a um lugar é um voo de até 2,6 s, sem tela de carregamento, com um feixe de luz na saída e na chegada.
- Mensagem pronta viaja como número, nunca como texto, então ninguém consegue mandar outra coisa.
- Com "Movimento reduzido", ou se o sistema pedir, nada voa nem cai.

## Falta

- As pessoas, os números e a próxima live são inventados.
- O personagem não muda de expressão e ninguém anda ainda.
- Os atalhos levam até a porta: nenhum lugar abre por dentro.
- "Sair" leva até a estação. A despedida ainda não existe.
- Só testado em Chromium nesta máquina, com o tamanho de tela de um celular, não num celular.
- Os sons foram conferidos pelo nível, não de ouvido.
