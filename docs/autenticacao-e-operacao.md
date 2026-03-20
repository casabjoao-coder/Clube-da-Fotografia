# Autenticação e operação inicial

## O que foi acrescentado

- cadastro de cliente com nome, telefone, e-mail e senha
- login com sessão via cookie seguro
- recuperação de senha por token
- modelos de banco para sessão e redefinição de senha
- serviços iniciais para contratação, avanço de ciclo, criação de pedido e cancelamento

## Arquivos principais

- `app/actions/auth.ts`
- `lib/auth/password.ts`
- `lib/auth/session.ts`
- `lib/services/subscription-service.ts`

## Observações importantes

- a recuperação de senha gera token para demonstração; em produção, esse token deve ser enviado por e-mail
- a sessão usa tabela própria para facilitar auditoria e invalidação
- os serviços de assinatura foram preparados para execução transacional com Prisma
- ainda falta conectar as páginas de cliente e administrador aos dados reais do banco

## Próximos passos recomendados

1. proteger rotas por perfil
2. trocar dados mockados por consultas reais
3. criar CRUD administrativo de franquias, durações e planos
4. criar job agendado para virada de ciclo automática
5. integrar envio real de e-mail para recuperação de senha
