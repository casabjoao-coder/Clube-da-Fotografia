# Clube da Fotografia

Base web para a Fotografe Mais vender e operar planos de assinatura de fotos por mês, com controle de ciclos mensais, saldo, expiração, pedidos e auditoria.

## Stack proposta

- Next.js 15 com App Router
- TypeScript
- Prisma
- MySQL / MariaDB

## Estrutura do projeto

- `app/`: interface principal em português do Brasil
- `components/`: componentes reutilizáveis
- `lib/domain/`: regras de negócio críticas
- `lib/services/`: serviços de assinatura, pedidos e processamento de ciclos
- `lib/mock-data.ts`: dados de exemplo para demonstrar a interface
- `prisma/schema.prisma`: modelagem do banco de dados
- `docs/regras-de-negocio.md`: documentação detalhada das regras comerciais e operacionais
- `docs/arquitetura.md`: visão técnica da solução
- `docs/deploy-vps-hostinger.md`: passo a passo de produção na VPS

## Como rodar

1. Instale as dependências com `npm install`
2. Copie `.env.example` para `.env`
3. Ajuste `DATABASE_URL`
4. Gere o Prisma Client com `npm run prisma:generate`
5. Suba o ambiente com `npm run dev`

## Produção

Comandos principais:

- `npm run typecheck`
- `npm run build`
- `npm run prisma:deploy`
- `npm run cycles:process`
- `npm run start:prod`

Veja o guia completo em `docs/deploy-vps-hostinger.md`.

## Deploy na Hostinger Business

Para usar o plano Business com Node.js:

1. Use banco MySQL/MariaDB da própria Hostinger ou compatível
2. Configure `DATABASE_URL` no formato MySQL
3. Rode as migrations com `npm run prisma:deploy`
4. Gere o client com `npm run prisma:generate`
5. Faça o deploy do app Node.js no painel da Hostinger

Exemplo de `DATABASE_URL`:

`mysql://usuario:senha@host:3306/clube_da_fotografia`

## Observação importante

Esta entrega prioriza:

- estrutura confiável
- domínio bem definido
- documentação de negócio clara
- telas iniciais de cliente e administrador
- autenticação base com cadastro, login, sessão e recuperação de senha
- serviços iniciais para criação de assinatura, virada de ciclo, pedidos e cancelamento

Autenticação real, persistência completa, rotas protegidas e jobs agendados podem ser implementados sobre esta base sem reescrever o núcleo das regras.
