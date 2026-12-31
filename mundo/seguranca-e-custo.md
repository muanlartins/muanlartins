# Segurança e custo

Nada daqui foi contratado nem criado. Qualquer coisa paga ou na nuvem só com o OK do Luan. Este repositório é público:
endereço do servidor, chaves e segredos nunca entram nele.

## Custo

| Peça | Preço | Se passar |
|---|---|---|
| Servidor do mundo: Lightsail em `us-east-1` | US$ 5 por mês, 1 TB | US$ 0,09 por GB que sair |
| Site: CloudFront, plano fixo grátis | US$ 0, 100 GB e 1 milhão de pedidos | não cobra; pode ficar lento |
| Site: CloudFront, plano fixo Pro | US$ 15 por mês, 50 TB | não cobra; pode ficar lento |

Estimativa a medir: 60 pessoas andando sem parar gastam perto de 1,5 GB por hora, ou 660 horas por mês em 1 TB. Entrada e
saída contam na franquia; só a saída excedente é cobrada.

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
| Roubo da conta da AWS | duas etapas na raiz e um usuário só do mundo, com o mínimo de permissão |

O segredo do CloudFront conferido por uma Lambda também custa: segredo errado, sempre diferente, chama a Lambda toda vez.
Por isso o limite por IP fica no WAF, antes dela.

## Lei

O ECA Digital (Lei 15.211/2025) proíbe caixa de recompensa paga em jogo que menores acessam. Σ do Pix dá coisa escolhida,
nunca sorteada. Chat entre pessoas exige proteção pra menores, mais um motivo pra ele ter a própria sessão.

## Fontes

[Planos fixos do CloudFront](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/flat-rate-pricing-plan.html) ·
[franquia do Lightsail](https://docs.aws.amazon.com/lightsail/latest/userguide/amazon-lightsail-faq-data-transfer-allowance.html) ·
[alarmes do Lightsail](https://docs.aws.amazon.com/lightsail/latest/userguide/amazon-lightsail-alarms.html) ·
[limites da API](https://docs.aws.amazon.com/apigateway/latest/developerguide/http-api-throttling.html) ·
[API só pelo CloudFront](https://aws.amazon.com/blogs/networking-and-content-delivery/restricting-access-http-api-gateway-lambda-authorizer/)
