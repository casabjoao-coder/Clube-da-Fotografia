# Deploy na Hostinger Business

## Decisão de infraestrutura

Este projeto foi ajustado para o plano Business da Hostinger com suporte a apps Node.js.

Como a hospedagem Business trabalha naturalmente com MySQL/MariaDB, o Prisma foi configurado com:

- `provider = "mysql"`

## Variáveis de ambiente

Configure no painel da Hostinger:

- `DATABASE_URL`
- `NEXT_PUBLIC_APP_NAME`
- `NEXT_PUBLIC_WHATSAPP_NUMBER`

Exemplo:

`DATABASE_URL="mysql://usuario:senha@host:3306/clube_da_fotografia"`

## Passos de publicação

1. Criar o banco MySQL/MariaDB no painel da Hostinger
2. Preencher a `DATABASE_URL` com host, porta, usuário, senha e nome do banco
3. Fazer upload do projeto ou conectar repositório Git
4. Instalar dependências
5. Rodar `npm run prisma:generate`
6. Rodar `npm run prisma:deploy`
7. Publicar com `npm run build` e `npm run start`

## Observações

- Se a Hostinger pedir comando de build, use `npm run build`
- Se pedir comando de start, use `npm run start`
- Se pedir comando pós-deploy para banco, use `npm run prisma:deploy`
- Em ambiente local, você também pode usar MySQL/MariaDB para manter paridade com produção
