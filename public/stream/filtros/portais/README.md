# Portais

Ideia do nerixis. No painel Filtros, em Efeitos, só aparece **Aleatório** (Luan, 29/12/2026). O par conectado e os heróis escolhidos um a um ficam fora do painel, só pra ensaio no navegador.

## O par conectado, só no navegador

Abre `filtros.html?modo=portais`. O gesto só vale enquanto o filtro estiver ligado.

1. Na cena Conversa, estende o indicador e o médio, dobra o anelar e o mindinho. Desenha um círculo em um segundo, do alto pra **sua direita**. As faíscas acompanham os dedos. Solta a mão por meio segundo e repete do outro lado do rosto. Deixa um espaço entre os dois círculos.
2. Abre a mão. Passa as pontas dos dedos de lado pelo centro de um dos portais e volta devagar. O portal maior amplia a mão que entra pelo menor. Funciona nos dois sentidos, uma mão de cada vez. Começa com o fundo azul atrás da mão. Se o braço passar por cima do rosto, a câmera não tem como ver o que ficou escondido.
3. Um círculo do alto pra **sua esquerda** engole a cena. Se o efeito sair trocado, muda **Webcam espelhada** no painel. O que conta é a imagem que chega da câmera, antes da transformação do OBS.
4. Quando só restar a galáxia, gira no sentido horário. A janela abre sozinha. Afasta as duas mãos pra acelerar. O microfone continua aberto se já estava aberto. O filtro não muda o áudio do jogo ou da chamada.
5. **Fechar tudo** interrompe qualquer etapa. Desligar o filtro ou trocar de cena também limpa o efeito.

## Ensaio

Com o servidor local de filtros, abre [a câmera](http://localhost:8126/stream/filtros.html?modo=portais) fora da live. No navegador, P abre o par, B engole a câmera, V volta do vazio e Esc fecha tudo. No OBS, usa os botões do painel.

A fonte **Portais** fica logo abaixo da Cortina nas cenas Conversa e Jogo. O painel, a câmera e a fonte precisam usar a mesma origem local. O painel pede um quadro da cena ao OBS no início do colapso. A camada de tela inteira distorce esse quadro, em memória, e a abertura deixa a cena ao vivo aparecer por baixo. Se a camada ou o quadro faltar, o efeito fica na câmera. A camada se apaga se a câmera parar de enviar sinais por 1,4 s.

Na pasta do projeto, confere a coleção com `python3 brand/twitch/obs.py --apply --dry-run`. Com OBS fechado, `python3 brand/twitch/obs.py --apply` atualiza a coleção. Ao reabrir, mantém o painel Filtros conectado. Testa nas duas cenas antes da live.

## Desempenho

O Windows levou 38 s pra montar o shader antigo, com todas as páginas do OBS paradas. Regras pra não voltar a isso:

- Um shader por destino, montado com `compileAsync` antes de precisar. Nada é desenhado com ele até ficar pronto, e a viagem espera.
- O ruído vem de uma tabela (`ruido.js`) e a lista de raios vem do JS (`relampagos.js`). O shader só percorre a lista.
- Dentro de laço, textura só com `textureLod`.
- Parado, o filtro não desenha nada além do rastro.

Testes sem câmera com `node --test scripts/portais.test.mjs`.

## Portais dos heróis

No painel Filtros, em Efeitos, liga **Aleatório**. Cada viagem revela um dos seis poderes, sem repetir o último. O destino fica preparado em segredo antes do gesto. Um desenho interrompido ou um giro pro vazio não gasta o sorteio. Pra ensaiar um poder específico, escolhe o nome dele na demo. Trocar de filtro encerra a viagem.

| Filtro | Destino | Poder |
| --- | --- | --- |
| Trovão | Asgard | Um raio desce do céu até a mão. |
| Teia | Nova York | Estende o indicador e o mindinho, dobra o médio e o anelar. Os fios saem do pulso. |
| Escudo | Porta-aviões | O escudo bate na borda da tela e volta pra mão. |
| Reator | Estação orbital | Um feixe de plasma sai da mão. |
| Fúria | Laboratório gama | Ergue o punho fechado pra lançar uma onda de choque. |
| Arcano | Dimensão espelhada | Um selo luminoso gira e distorce o cenário. |


A armadura vem ligada. Enquadra os dois ombros pra vestir o peitoral. Pra ficar só com os poderes, desliga **Armadura**. O buraco negro usa a mesma fonte **Portais** em Conversa e Jogo. **Fechar tudo** interrompe a viagem mesmo no vazio. Trocar de cena ou de filtro também encerra o efeito.

Abre [a demo dos seis destinos](http://127.0.0.1:8126/stream/trovao.html) no navegador e permite o acesso à câmera. Pra usar a câmera sem os controles, abre [o filtro aleatório](http://127.0.0.1:8126/stream/filtros.html?modo=surpresa). O modo `portais` continua com os portais conectados. A demo roda só no navegador, sem enviar sinais ao OBS.

- Desenha com o indicador. Pode manter o médio levantado ou dobrado. O traço tolera uma perda breve da mão.
- **P** ou um círculo horário abre a passagem. Depois de dois segundos e meio, o cenário toma a tela e o cristal acende junto com os olhos. **A** alterna a armadura.
- **R** usa o poder. A palma aberta acima do meio da imagem funciona nos seis destinos, inclusive Teia e Fúria. Baixa a mão antes de chamar de novo.
- **B** ou um círculo anti-horário começa o colapso, inclusive depois da transformação. Começa no alto e vai pra sua esquerda. Quando sobrar só a galáxia, faz o círculo horário pra voltar.
- **V** volta à câmera. **Esc** interrompe tudo. **I** troca a leitura do giro se a câmera estiver espelhada. O som depende de uma interação com a página.

A prévia local usa um trecho de câmera gravado, com o traço e os poderes acionados por tempo. O botão da prévia lê `privado/trovao-previa.mp4`. O vídeo completo fica fora do repositório.
