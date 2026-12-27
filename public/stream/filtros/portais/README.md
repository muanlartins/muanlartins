# Portais

Ideia do nerixis. No painel Filtros, em Efeitos, escolhe **Portais**. O gesto só vale enquanto o filtro estiver ligado.

1. Na cena Conversa, estende o indicador e o médio, dobra o anelar e o mindinho. Desenha um círculo em um segundo, do alto pra **sua direita**. As faíscas acompanham os dedos. Solta a mão por meio segundo e repete do outro lado do rosto. Deixa um espaço entre os dois círculos.
2. Abre a mão. Passa as pontas dos dedos de lado pelo centro de um dos portais e volta devagar. O portal maior amplia a mão que entra pelo menor. Funciona nos dois sentidos, uma mão de cada vez. Começa com o fundo azul atrás da mão. Se o braço passar por cima do rosto, a câmera não tem como ver o que ficou escondido.
3. Um círculo do alto pra **sua esquerda** engole a cena. Se o efeito sair trocado, muda **Webcam espelhada** no painel. O que conta é a imagem que chega da câmera, antes da transformação do OBS.
4. Quando só restar a galáxia, gira no sentido horário. A janela abre sozinha. Afasta as duas mãos pra acelerar. O microfone continua aberto se já estava aberto. O filtro não muda o áudio do jogo ou da chamada.
5. **Fechar tudo** interrompe qualquer etapa. Desligar o filtro ou trocar de cena também limpa o efeito.

## Ensaio

Com o servidor local de filtros, abre [a câmera](http://localhost:8126/stream/filtros.html?modo=portais) fora da live. No navegador, P abre o par, B engole a câmera, V volta do vazio e Esc fecha tudo. No OBS, usa os botões do painel.

A fonte **Portais** fica logo abaixo da Cortina nas cenas Conversa e Jogo. O painel, a câmera e a fonte precisam usar a mesma origem local. O painel pede um quadro da cena ao OBS no início do colapso. A camada de tela inteira distorce esse quadro, em memória, e a abertura deixa a cena ao vivo aparecer por baixo. Se a camada ou o quadro faltar, o efeito fica na câmera. A camada se apaga se a câmera parar de enviar sinais por 1,4 s.

Na pasta do projeto, confere a coleção com `python3 brand/twitch/obs.py --apply --dry-run`. Com OBS fechado, `python3 brand/twitch/obs.py --apply` atualiza a coleção. Ao reabrir, mantém o painel Filtros conectado. Testa nas duas cenas antes da live.

Testes sem câmera com `node --test scripts/portais.test.mjs`.
