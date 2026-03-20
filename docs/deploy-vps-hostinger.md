# Deploy em VPS da Hostinger

## Arquitetura recomendada

- Ubuntu 24.04 LTS
- Node.js LTS
- PostgreSQL
- PM2
- Nginx
- SSL com Let's Encrypt
- cron para o processamento de ciclos

## Variáveis de ambiente

Crie um arquivo `.env.production` com base em `.env.example`.

Exemplo:

```env
DATABASE_URL="postgresql://postgres:senha-forte@127.0.0.1:5432/clube_da_fotografia"
NEXT_PUBLIC_APP_NAME="Clube da Fotografia"
NEXT_PUBLIC_WHATSAPP_NUMBER="5585000000000"
APP_URL="https://seudominio.com.br"
CRON_SECRET="troque-por-uma-chave-segura"
NODE_ENV="production"
```

## Pacotes do servidor

```bash
sudo apt update
sudo apt install -y nginx postgresql postgresql-contrib
curl -fsSL https://deb.nodesource.com/setup_lts.x | sudo -E bash -
sudo apt install -y nodejs
sudo npm install -g pm2
```

## Banco de dados

```bash
sudo -u postgres psql
CREATE DATABASE clube_da_fotografia;
CREATE USER clube_user WITH ENCRYPTED PASSWORD 'senha-forte';
GRANT ALL PRIVILEGES ON DATABASE clube_da_fotografia TO clube_user;
\q
```

Depois ajuste a `DATABASE_URL`.

## Deploy da aplicação

```bash
cd /var/www
sudo mkdir -p clube-da-fotografia
sudo chown -R $USER:$USER clube-da-fotografia
cd clube-da-fotografia
git clone SEU_REPOSITORIO current
cd current
cp .env.example .env.production
npm install
npm run prisma:deploy
npm run build
pm2 start ecosystem.config.cjs
pm2 save
pm2 startup
```

## Nginx

Arquivo sugerido:

```nginx
server {
  server_name seudominio.com.br www.seudominio.com.br;

  location / {
    proxy_pass http://127.0.0.1:3000;
    proxy_http_version 1.1;
    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection 'upgrade';
    proxy_set_header Host $host;
    proxy_cache_bypass $http_upgrade;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
  }
}
```

Ative:

```bash
sudo ln -s /etc/nginx/sites-available/clube-da-fotografia /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx
```

## SSL

```bash
sudo apt install -y certbot python3-certbot-nginx
sudo certbot --nginx -d seudominio.com.br -d www.seudominio.com.br
```

## Job de ciclos

O projeto já inclui:

- script CLI `npm run cycles:process`
- endpoint protegido `POST /api/internal/process-cycles`

Em VPS, prefira `cron` chamando o script local:

```bash
crontab -e
```

Exemplo para rodar a cada hora:

```cron
0 * * * * cd /var/www/clube-da-fotografia/current && /usr/bin/npm run cycles:process >> /var/www/clube-da-fotografia/current/logs/cycles.log 2>&1
```

## Ordem segura de atualização

```bash
cd /var/www/clube-da-fotografia/current
git pull origin main
npm install
npm run prisma:deploy
npm run build
pm2 restart clube-da-fotografia
```

## Observações importantes

- use PostgreSQL para produção
- não rode `prisma migrate dev` em produção
- use sempre `prisma migrate deploy`
- mantenha backup do banco e do `.env.production`
- o processamento de ciclos foi preparado para rodar repetidamente sem liberar o mesmo ciclo duas vezes
