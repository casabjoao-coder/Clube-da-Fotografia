# Regras de Negócio do Clube da Fotografia

## 1. Conceito principal

O Clube da Fotografia trabalha com dois eixos:

1. franquia mensal de fotos
2. duração do contrato em meses

Exemplo:

- 30 fotos por mês durante 3 meses

Isso significa:

- ciclo 1: 30 fotos
- ciclo 2: 30 fotos
- ciclo 3: 30 fotos

O sistema **não** deve tratar o plano como um pacote único liberado de uma só vez, salvo quando o administrador ativar a configuração `releaseAllCreditsUpfront`.

## 2. Franquia mensal

Por padrão:

- a cada novo ciclo mensal, a assinatura recebe a franquia daquele mês
- a franquia vale apenas para o ciclo mensal correspondente
- o sistema deve registrar quanto foi liberado, usado, expirado e estornado
- o sistema nunca pode permitir saldo negativo

## 3. Duração do contrato

A duração define quantos ciclos existirão:

- 1 mês = 1 ciclo
- 3 meses = 3 ciclos
- 6 meses = 6 ciclos

O campo `totalCycles` da assinatura deve ser igual à duração do plano.

## 4. Como calcular início e fim de cada ciclo

Se a assinatura começar em 10/04:

- ciclo 1: 10/04 a 09/05
- ciclo 2: 10/05 a 09/06
- ciclo 3: 10/06 a 09/07

Regra operacional:

- `cycle.startsAt` = data de início da assinatura somada ao deslocamento de meses
- `cycle.endsAt` = véspera do próximo ciclo

O contrato termina no último dia do último ciclo.

## 5. Liberação da franquia mensal

Ao virar um novo ciclo:

1. localizar o ciclo anterior
2. verificar se ele já foi encerrado
3. se já estiver encerrado, bloquear o processamento para evitar liberação duplicada
4. calcular saldo remanescente do ciclo anterior
5. expirar ou acumular esse saldo conforme a configuração do plano
6. liberar a nova franquia do ciclo atual
7. registrar todas as movimentações no extrato
8. atualizar `currentCycleNumber`, `currentAvailablePhotos` e `currentUsedPhotos`

## 6. Expiração do saldo

Por padrão, o saldo não utilizado expira no encerramento do ciclo.

Exemplo:

- cliente tem 30 fotos no ciclo
- usa 12
- restam 18
- se o plano não acumular, as 18 expiram ao final do ciclo

As fotos expiradas:

- devem ser registradas em extrato
- não podem ser reutilizadas
- não podem ser estornadas automaticamente em ciclo já encerrado

## 7. Acúmulo de saldo

Se `allowRollover = true`:

- o saldo remanescente do ciclo anterior entra no ciclo seguinte como `rolloverReceived`
- o extrato deve registrar que houve transporte de saldo
- o sistema deve manter rastreabilidade entre saldo original e saldo acumulado

## 8. Pedidos de revelação

Cada pedido precisa registrar:

- número do pedido
- data
- quantidade de fotos
- ciclo mensal utilizado
- quantidade abatida
- status
- observações

Validações obrigatórias:

- assinatura precisa estar ativa
- ciclo precisa estar aberto
- quantidade do pedido precisa ser maior que zero
- quantidade do pedido não pode ultrapassar o saldo disponível

## 8.1 Quando a franquia do ciclo acaba

Se o cliente usar todas as fotos disponíveis do ciclo atual:

- o saldo do ciclo fica em `0`
- o sistema bloqueia novos pedidos usando a franquia mensal
- o cliente pode aguardar o próximo ciclo mensal
- ou pode comprar créditos extras

## 8.2 Créditos extras

Créditos extras:

- podem ser comprados quando o cliente quiser aumentar o saldo do ciclo atual
- ficam válidos somente até o fim do ciclo aberto
- não carregam para o ciclo seguinte
- se sobrarem, expiram junto com o encerramento do ciclo atual
- devem aparecer no extrato como movimentação separada da franquia mensal do plano

## 9. Cancelamento e estorno

### Cancelamento antes da produção

Se o pedido ainda estiver em:

- aguardando envio das fotos
- aguardando confirmação

Então:

- o saldo volta para o mesmo ciclo
- o extrato registra `ESTORNO`
- `usedPhotos` é reduzido
- `remainingPhotos` é aumentado

### Cancelamento após produção

Se o pedido estiver em:

- em produção
- pronto
- entregue

Então:

- não há devolução automática de saldo

### Ciclo encerrado

Se o ciclo original já estiver encerrado:

- não devolver saldo automaticamente
- só permitir compensação por ajuste manual administrativo

## 10. Renovação do contrato

Renovação deve gerar uma nova assinatura ou um novo período contratual claramente identificado.

Recomendação:

- não reaproveitar silenciosamente a assinatura anterior
- registrar a renovação no extrato
- gerar novos ciclos de forma explícita

## 10.1 Assinatura recorrente do plano

Para o plano principal:

- o cliente escolhe o plano no site
- o sistema cria um checkout de assinatura recorrente
- a assinatura no Clube da Fotografia não deve ficar ativa antes da confirmação do pagamento
- a ativação correta acontece somente após confirmação do gateway de pagamento

Fase atual da implementação:

- a base interna do pagamento recorrente já está preparada
- o checkout ainda está em modo de simulação controlada
- Pix e pagamentos avulsos ficam para a fase seguinte

## 11. Como evitar falhas críticas

### Evitar liberação duplicada

- usar chave única `@@unique([subscriptionId, cycleNumber])`
- registrar `processedAt` no ciclo
- bloquear processamento se o ciclo anterior já estiver encerrado
- executar a virada de ciclo em transação

### Evitar saldo negativo

- validar sempre antes de criar pedido
- usar transação no abatimento
- recalcular saldo após cada movimentação

### Evitar uso de saldo expirado

- pedido só pode ser vinculado ao ciclo atual e aberto
- saldo expirado precisa zerar o ciclo encerrado

### Evitar erro em contratos de 3 e 6 meses

- gerar todos os ciclos desde a contratação
- usar `totalCycles` igual à duração
- não inferir duração a partir de saldo restante
- encerrar assinatura ao fim do último ciclo, mesmo se houver saldo acumulável

## 12. Painel do cliente

Mostrar em linguagem simples:

- seu plano
- fotos por mês
- duração
- ciclo atual
- início e fim do ciclo
- fotos disponíveis neste mês
- fotos usadas neste mês
- meses restantes
- histórico de pedidos
- extrato de movimentações

## 13. Painel administrativo

Permitir:

- cadastrar franquias mensais
- cadastrar durações
- criar combinações de planos
- editar preços e regras
- listar assinaturas
- ajustar saldo
- aplicar bônus
- controlar pedidos
- ver relatórios básicos

## 14. Auditoria e logs

Eventos mínimos de auditoria:

- criação de assinatura
- ativação
- pausa
- cancelamento
- virada de ciclo
- liberação de franquia
- expiração
- pedido criado
- pedido cancelado
- estorno
- ajuste manual
- bônus manual

Cada log deve registrar:

- quem executou
- quando executou
- assinatura afetada
- dados relevantes do evento
