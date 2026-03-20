# Arquitetura proposta

## Visão geral

Arquitetura simples e estável, dividida em quatro camadas:

1. interface web com Next.js
2. regras de domínio em `lib/domain`
3. persistência com Prisma + PostgreSQL
4. rotinas agendadas para virada de ciclo e expiração
5. integração de pagamentos recorrentes

## Entidades principais

### User

- cliente ou administrador
- dados de acesso e contato

### MonthlyAllowance

- catálogo de franquias mensais
- exemplo: 30, 50, 100 fotos

### PlanDuration

- catálogo de durações
- exemplo: 1, 3, 6 meses

### Plan

- combinação comercial entre franquia e duração
- preço total
- preço mensal equivalente
- política de expiração
- acúmulo habilitado ou não

### Subscription

- contrato do cliente
- guarda status, início, fim e estado resumido do ciclo atual

### SubscriptionCycle

- representa cada mês contratual
- guarda fotos liberadas, usadas, expiradas, estornadas e saldo

### Order

- pedido de revelação do cliente
- sempre vinculado a uma assinatura e a um ciclo

### LedgerEntry

- extrato auditável de todas as movimentações do saldo

### ManualAdjustment

- bônus e correções administrativas

### AuditLog

- trilha de auditoria para eventos críticos

### Payment

- intenção e rastreamento do pagamento do plano
- guarda provider, status, valor, checkout e dados da recorrência

### PaymentWebhookEvent

- armazena eventos recebidos do gateway
- ajuda na auditoria e idempotência do webhook

## Fluxos operacionais

### Contratação

1. cliente escolhe o plano
2. sistema cria uma intenção de checkout recorrente
3. gateway confirma o pagamento por webhook
4. sistema ativa a assinatura e gera os ciclos
5. ciclo 1 é liberado na ativação

### Virada mensal

1. job identifica ciclos cujo próximo período começou
2. encerra ciclo anterior
3. expira ou acumula saldo
4. libera franquia do novo ciclo
5. grava extrato
6. atualiza assinatura

### Criação de pedido

1. validar assinatura ativa
2. validar ciclo aberto
3. validar saldo
4. debitar saldo
5. gravar pedido
6. gravar extrato

### Cancelamento de pedido

1. verificar status do pedido
2. verificar se o ciclo ainda está aberto
3. se permitido, devolver saldo ao mesmo ciclo
4. gravar extrato e auditoria

## Recomendações de implementação

- autenticação com NextAuth ou solução equivalente
- páginas protegidas por perfil
- serviços do domínio executados sempre em transação
- jobs de ciclo rodando com idempotência
- uso de índices e chaves únicas para travas de integridade
- webhooks de pagamento com armazenamento do payload bruto
- ativação de assinatura somente após confirmação do gateway

## Integração futura com WhatsApp

Nesta base:

- botão com `wa.me`
- mensagem pré-preenchida com nome, pedido e quantidade

Depois:

- adaptar camada de mensageria para usar API oficial do WhatsApp Business
- manter a regra de composição de mensagem desacoplada em serviço próprio
