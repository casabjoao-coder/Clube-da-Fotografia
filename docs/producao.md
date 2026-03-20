# Produção

## O que foi preparado

- `DATABASE_URL` em PostgreSQL
- script `npm run prisma:deploy`
- script `npm run cycles:process`
- endpoint interno protegido para processar ciclos
- arquivo `ecosystem.config.cjs` para PM2
- documentação de deploy em VPS da Hostinger

## Comandos principais

```bash
npm run typecheck
npm run build
npm run prisma:deploy
npm run cycles:process
npm run start:prod
```

## Recomendação operacional

Para este projeto, execute o processamento dos ciclos pelo `cron` da VPS e mantenha o app web separado do job agendado.
