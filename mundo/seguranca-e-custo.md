# Segurança e custo

Nada daqui foi contratado nem criado. Qualquer coisa paga ou na nuvem só com o OK do Luan. Este repositório é público:
endereço do servidor, chaves e segredos nunca entram nele.

## Custo

| Peça | Preço | Se passar |
|---|---|---|
| Servidor do mundo: Lightsail em `us-east-1` | US$ 5 por mês, 1 TB | US$ 0,09 por GB que sair |
| Site: CloudFront, plano fixo grátis | US$ 0, 100 GB e 1 milhão de pedidos | não cobra; pode ficar lento |
| Site: CloudFront, plano fixo Pro | US$ 15 por mês, 50 TB | não cobra; pode ficar lento |

Entrada e saída contam na franquia; só a saída excedente é cobrada. Medido em 2027-01-01, todo mundo andando sem parar e
amontoado, com IP, TCP e TLS estimados:

| Pessoas | Antes | Agora | Agora, o mês inteiro sem parar |
|---|---|---|---|
| 60 | 1,35 GB por hora | 0,51 GB por hora | 0,37 TB |
| 100 (a lotação) | não medido | 0,85 GB por hora | 0,61 TB |

**A lotação de hoje cabe na franquia mesmo cheia dia e noite.** O que fez cair:

- Posições vão 5 vezes por segundo, não 10, e a página desenha o caminho. Sozinho, 2 vezes. Parado, nenhuma.
- **No máximo 24 pessoas por envio** (`TETO`, em `mundo.mjs`), as mais perto antes. Sem isso o custo cresce ao quadrado com a
  multidão; com isso, cada pessoa custa igual com 60 ou com 100 em volta, uns 8,5 MB por hora.
- Quem está longe vai tudo no mesmo envio: o envelope de um pacote pesa como nove pessoas.

**Pra crescer:** o plano de US$ 7 tem 2 TB, e o de US$ 12 tem 3 TB. Nessa conta, 3 TB são umas 490 pessoas andando sem
parar o mês todo. O plano só com IPv6, mais barato, não serve: ele não alcança endereço IPv4. Os modelos 3D saem do site, não deste servidor.

### O teto é nosso

- O Lightsail não tem trava: o alarme só avisa, e olha no máximo 24 horas. **O próprio servidor conta os bytes do mês e
  guarda a conta.** Em 70% ele manda menos atualizações, em 90% o mundo vira só visita, sem multijogador.
- Os orçamentos da AWS atualizam cerca de uma vez por dia, tarde demais. O disjuntor olha a contagem de pedidos no
  CloudWatch, que chega em minutos, e desliga as APIs. É um freio, não um teto exato.
- A AWS não diz se pedido recusado por excesso (429) é cobrado. **Contamos que é.**

### Antes de ligar o plano fixo do CloudFront

- Separar a `UrlFunction`: hoje os dois domínios usam a mesma, e o plano não aceita função compartilhada.
- Criar um WAF por domínio, obrigatório no plano. O grátis aceita 5 comportamentos de cache e nenhuma política própria.
- Confirmar com um teste a origem do `/rlr/`, no GitHub Pages. A documentação não proíbe, mas também não cita.

## Ameaças

| O que pode acontecer | O que impede |
|---|---|
| Ataque pra inflar a conta | plano fixo no site, contagem no servidor, disjuntor nas APIs |
| Achar o servidor e atacar direto | só o CloudFront entra: faixas de IP dele e um cabeçalho secreto. O IP nunca aparece |
| Chamar as APIs por fora do site | desligar o endereço padrão e exigir um segredo que o CloudFront põe |
| Se passar por outra pessoa | o servidor confere a Twitch; o navegador nunca diz quem é |
| Trapacear em Σ, posição ou item | o servidor decide tudo; o navegador só pede |
| Encher o mundo de robôs | limite por IP e por conta, fantasmas com vaga separada |
| Ofensa, assédio | na primeira versão não há texto livre; bloquear e denunciar existem desde o primeiro dia |
| Expor quem visita | nenhum IP, e-mail ou horário aparece pra outra pessoa |
| Expor o Luan | conferir o registro dos domínios (WHOIS); nada pessoal no código nem nas respostas |
| Roubo da conta da AWS | duas etapas na raiz (ligadas, conferido em 2027-01-01). O Luan decidiu usar a conta principal; **nenhuma chave dela vai pro servidor do mundo** |
| Perder as contas | cópia do dia, conferida, 14 dias guardados; falta mandar pra fora da máquina, no deploy |

O segredo do CloudFront conferido por uma Lambda também custa: segredo errado, sempre diferente, chama a Lambda toda vez.
Por isso o limite por IP fica no WAF, antes dela.

## Revisão de 2027-01-01

Uma revisão independente do servidor achou 10 problemas, nenhum crítico, todos provados rodando ou lendo o código. Todos foram
corrigidos, e os do servidor têm teste em `contas.test.mjs`: bloquear o dono pra ficar imune; gastar a cota da Twitch pra um banido entrar; bloquear pra não
ser denunciado; encher as denúncias; móvel que sai do catálogo prender o dono da casa; o menu agir na pessoa errada; gastar a
franquia com mensagens pesadas; expulsão perdida numa falha de disco; queda ao mudar o modo do mês; giro sem limite.

- **Um ataque ainda gasta franquia:** o de teste somou 3,6 MB por segundo na conta do mês, o que acabaria com 1 TB em uns 3 dias.
  Não vira cobrança: com 90% o mundo passa pra modo visita. Segurar isso é papel do CloudFront, do WAF e do firewall.
- Quem foi expulso ou banido ainda pode olhar como fantasminha, sem conta. O Luan ainda não decidiu se quer isso.
- `ir` leva a qualquer ponto das ilhas. Nenhum prêmio pode depender só de onde a pessoa está.

## No dia do deploy

1. Lightsail de US$ 5 em `us-east-1` e o alerta da AWS de US$ 10 pra US$ 15 (os dois com o OK do Luan, 2027-01-01).
2. TLS na frente do servidor; só o CloudFront entra, com o cabeçalho secreto. Limite por IP no WAF.
3. A conta do canal autoriza uma vez (`autorizar.mjs`): ler quem segue e quem está banido. O mundo aberto não liga sem isso.
4. Canal privado no Discord e o webhook dele em `MUNDO_DISCORD_WEBHOOK`.
5. Cópia diária num S3, com uma chave que só grava lá, e uma restauração de teste.
6. Ligar, encher com `inundar.mjs` de fora, e só então o teste fechado.

## Lei

O ECA Digital (Lei 15.211/2025) proíbe caixa de recompensa paga em jogo que menores acessam. Σ do Pix dá coisa escolhida,
nunca sorteada. Chat entre pessoas exige proteção pra menores, mais um motivo pra ele ter a própria sessão.

## Fontes

[Planos fixos do CloudFront](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/flat-rate-pricing-plan.html) ·
[franquia do Lightsail](https://docs.aws.amazon.com/lightsail/latest/userguide/amazon-lightsail-faq-data-transfer-allowance.html) ·
[alarmes do Lightsail](https://docs.aws.amazon.com/lightsail/latest/userguide/amazon-lightsail-alarms.html) ·
[limites da API](https://docs.aws.amazon.com/apigateway/latest/developerguide/http-api-throttling.html) ·
[API só pelo CloudFront](https://aws.amazon.com/blogs/networking-and-content-delivery/restricting-access-http-api-gateway-lambda-authorizer/)
