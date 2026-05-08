# Aurex AI — Deployment Guide

AI-powered forex trading SaaS platform. Next.js 14 + Supabase + Python bot orchestrator.

---

## Prerequisites

- Node.js 18+
- Python 3.11+
- A Supabase project
- A VPS (Ubuntu 22.04 recommended) or Vercel account
- Domain: aurexai.co.za

---

## 1. Local Development

### Clone and install

```bash
git clone <repo>
cd aurex-saas
npm install
```

### Configure environment

```bash
cp .env.example .env.local
# Fill in all values — see .env.example for descriptions
```

Generate a secure encryption key:

```bash
node -e "const c = require('crypto'); console.log(c.randomBytes(32).toString('hex'))"
# Paste output as ENCRYPTION_KEY in .env.local
```

### Start Next.js dev server

```bash
npm run dev
# App runs on http://localhost:3000
```

### Start bot orchestrator (separate terminal)

```bash
cd bot-orchestrator
python -m venv venv
source venv/bin/activate        # Windows: venv\Scripts\activate
pip install -r requirements.txt
cp ../.env.example .env
# Fill in Supabase keys in bot-orchestrator/.env
uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```

---

## 2. Supabase Setup

### Create project

1. Go to [app.supabase.com](https://app.supabase.com) → New project
2. Note your Project URL and anon key

### Run migrations

In the Supabase SQL Editor (or `supabase db push`):

```sql
-- Step 1: Schema
\i supabase/schema.sql

-- Step 2: RLS policies
\i supabase/rls.sql

-- Step 3: Seed (optional)
\i supabase/seed.sql
```

### Create admin user

1. In Supabase Auth, create a user with your admin email
2. Run in SQL Editor:

```sql
UPDATE profiles SET role = 'admin' WHERE email = 'your-admin@email.com';
```

### Enable Realtime

In Supabase Dashboard → Database → Replication, enable realtime for:
- `trades`
- `signals`
- `open_positions`
- `bot_instances`
- `bot_logs`
- `alerts`

---

## 3. VPS Deployment (Ubuntu 22.04)

### Install dependencies

```bash
# Node.js 18
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt-get install -y nodejs

# Python
sudo apt-get install -y python3.11 python3.11-venv python3-pip

# PM2
npm install -g pm2

# Nginx
sudo apt-get install -y nginx

# Certbot (SSL)
sudo apt-get install -y certbot python3-certbot-nginx
```

### Deploy Next.js

```bash
# On VPS, clone repo
git clone <repo> /var/www/aurex-saas
cd /var/www/aurex-saas

# Install dependencies and build
npm install
cp .env.example .env.local
# Fill in production values
npm run build

# Start with PM2
pm2 start npm --name "aurex-web" -- start
pm2 save
pm2 startup
```

### Deploy bot orchestrator

```bash
cd /var/www/aurex-saas/bot-orchestrator
python3.11 -m venv venv
source venv/bin/activate
pip install -r requirements.txt

# Create .env for orchestrator
cat > .env << 'EOF'
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
BOT_ORCHESTRATOR_SECRET=your-strong-secret
BOT_SCRIPT_PATH=/var/www/aurex-bot/main.py
PYTHON_EXECUTABLE=/var/www/aurex-saas/bot-orchestrator/venv/bin/python
PORT=8000
NODE_ENV=production
EOF

# Start with PM2
pm2 start "uvicorn main:app --host 127.0.0.1 --port 8000" \
  --name "aurex-orchestrator" \
  --interpreter /var/www/aurex-saas/bot-orchestrator/venv/bin/python
pm2 save
```

### Nginx configuration

Create `/etc/nginx/sites-available/aurexai.co.za`:

```nginx
# Redirect HTTP → HTTPS
server {
    listen 80;
    server_name aurexai.co.za www.aurexai.co.za;
    return 301 https://aurexai.co.za$request_uri;
}

# Redirect www → non-www
server {
    listen 443 ssl;
    server_name www.aurexai.co.za;
    ssl_certificate /etc/letsencrypt/live/aurexai.co.za/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/aurexai.co.za/privkey.pem;
    return 301 https://aurexai.co.za$request_uri;
}

# Main HTTPS server
server {
    listen 443 ssl http2;
    server_name aurexai.co.za;

    ssl_certificate /etc/letsencrypt/live/aurexai.co.za/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/aurexai.co.za/privkey.pem;

    # SSL hardening
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_prefer_server_ciphers off;
    ssl_session_cache shared:SSL:10m;
    ssl_session_timeout 1d;

    # Security headers
    add_header X-Frame-Options DENY;
    add_header X-Content-Type-Options nosniff;
    add_header Referrer-Policy strict-origin-when-cross-origin;
    add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;

    # Gzip
    gzip on;
    gzip_vary on;
    gzip_types text/plain text/css application/json application/javascript text/xml application/xml;

    # Next.js app
    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
        proxy_read_timeout 60s;
    }

    # Bot orchestrator (internal only — not exposed publicly)
    # Access via internal network only
    # location /orchestrator/ {
    #     deny all;
    # }

    # Next.js static files
    location /_next/static {
        proxy_pass http://127.0.0.1:3000;
        expires 1y;
        add_header Cache-Control "public, immutable";
    }

    # Logging
    access_log /var/log/nginx/aurexai_access.log;
    error_log /var/log/nginx/aurexai_error.log;
}
```

Enable the site:

```bash
sudo ln -s /etc/nginx/sites-available/aurexai.co.za /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx
```

### SSL Certificate (Let's Encrypt)

```bash
sudo certbot --nginx -d aurexai.co.za -d www.aurexai.co.za
# Certbot auto-renews; verify with:
sudo certbot renew --dry-run
```

---

## 4. PM2 Process Management

```bash
# View all processes
pm2 list

# View logs
pm2 logs aurex-web
pm2 logs aurex-orchestrator

# Monitor
pm2 monit

# Restart
pm2 restart aurex-web
pm2 restart aurex-orchestrator

# Save process list for boot
pm2 save

# Install startup hook
pm2 startup
```

---

## 5. Environment Variables (Production)

Set these in `/var/www/aurex-saas/.env.local`:

```bash
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key

# 64-char hex string (32 bytes)
ENCRYPTION_KEY=<generated-key>

BOT_ORCHESTRATOR_URL=http://127.0.0.1:8000
BOT_ORCHESTRATOR_SECRET=<strong-random-secret>

NEXT_PUBLIC_APP_URL=https://aurexai.co.za
NODE_ENV=production
```

---

## 6. Database Backups

Supabase provides automated daily backups on Pro plan. For self-hosted:

```bash
# Manual backup
pg_dump $DATABASE_URL > backup_$(date +%Y%m%d).sql

# Schedule with cron (daily at 2am)
0 2 * * * pg_dump $DATABASE_URL > /backups/aurex_$(date +\%Y\%m\%d).sql
```

---

## 7. Updating the Application

```bash
cd /var/www/aurex-saas

# Pull latest
git pull origin main

# Install new deps
npm install

# Build
npm run build

# Restart
pm2 restart aurex-web
```

---

## 8. Monitoring & Health Checks

```bash
# Check bot orchestrator health
curl http://127.0.0.1:8000/health \
  -H "X-Internal-Secret: $BOT_ORCHESTRATOR_SECRET"

# Check Next.js
curl https://aurexai.co.za/api/health

# PM2 monitoring
pm2 monit
```

---

## Architecture

```
aurexai.co.za (nginx HTTPS)
    │
    ├── Next.js 14 (port 3000, PM2)
    │       ├── App Router pages
    │       ├── API routes (/api/*)
    │       └── Supabase SSR client
    │
    └── Bot Orchestrator (port 8000, PM2)
            ├── FastAPI + uvicorn
            ├── Per-user subprocess management
            └── Supabase service role client
                    │
                    └── Supabase (PostgreSQL + Realtime + Auth)
```

---

## Support

Email: support@aurexai.co.za
