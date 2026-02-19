# Deploy udhar-backend on a VPS

This guide covers deploying the **udhar-backend** (Node.js + Express + MongoDB) on a VPS.

---

## 1. What you need

- **VPS** (Ubuntu 22.04 LTS or similar; 1 GB RAM minimum, 2 GB recommended)
- **SSH** access to the VPS
- **Domain** (optional; needed for HTTPS)
- **MongoDB** – you’re using Atlas; ensure the VPS IP is allowed in Atlas Network Access

---

## 2. Option A: Deploy with Docker (recommended)

Your project already has a `Dockerfile` and `docker-compose.yml`.

### On the VPS

```bash
# Install Docker and Docker Compose (Ubuntu)
sudo apt update && sudo apt install -y docker.io docker-compose
sudo systemctl enable docker && sudo systemctl start docker
sudo usermod -aG docker $USER
# Log out and back in (or: newgrp docker)
```

### Deploy the app

```bash
# Clone the repo (or upload files)
git clone <your-repo-url> udhar-backend
cd udhar-backend

# Create .env from your local copy (do not commit real .env)
nano .env
# Paste your production values: PORT, MONGODB_URL, JWT secrets, EMAIL_*, etc.

# Build and run (app only, no Prometheus/Grafana)
docker compose build
docker compose up -d node-app

# Or run everything (app + node-exporter + prometheus + grafana)
docker compose up -d
```

- App: **http://YOUR_VPS_IP:5002**
- With full stack: Prometheus `:9090`, Grafana `:3001`, node-exporter `:9100`

### Useful Docker commands

```bash
docker compose logs -f node-app   # View logs
docker compose restart node-app   # Restart app
docker compose down && docker compose up -d --build   # Rebuild and restart
```

---

## 3. Option B: Deploy with Node.js + PM2 (no Docker)

### On the VPS

```bash
# Install Node.js 18
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt install -y nodejs

# Install PM2 (process manager)
sudo npm install -g pm2
```

### Deploy the app

```bash
git clone <your-repo-url> udhar-backend
cd udhar-backend

# Create .env (see below)
nano .env

# Install dependencies and start
npm install --production
pm2 start index.js --name udhar-backend

# Auto-start on reboot
pm2 startup
pm2 save
```

### PM2 commands

```bash
pm2 status
pm2 logs udhar-backend
pm2 restart udhar-backend
pm2 stop udhar-backend
```

---

## 4. Environment variables (.env) on the VPS

Create a `.env` file on the VPS (never commit real secrets to git). Use your **production** values:

| Variable | Description |
|----------|-------------|
| `PORT` | Server port (e.g. `5002`) |
| `MONGODB_URL` | MongoDB Atlas connection string (production DB) |
| `JWT_TOKEN_SECRET` | Strong random secret (different from dev) |
| `REFRESH_JWT_TOKEN_SECRET` | Strong random secret (different from dev) |
| `EMAIL_HOST`, `EMAIL_PORT`, `EMAIL_USER`, `EMAIL_PASS`, `EMAIL_FROM` | SMTP for emails |
| `FRONTEND_HOST` | Production frontend URL |
| `FRONTEND_HOST_ADMIN` | Production admin URL |
| `WHATSAPP_TOKEN`, `PHONE_NUMBER_ID` | WhatsApp Business API (if used) |
| `MSG91_AUTHKEY` | MSG91 (if used) |
| `SALT` | bcrypt salt (e.g. `10`) |

**Security:**

- Use strong, unique values for `JWT_TOKEN_SECRET` and `REFRESH_JWT_TOKEN_SECRET` in production.
- In MongoDB Atlas: **Database Access** → user with correct role; **Network Access** → add your VPS IP (or `0.0.0.0/0` only for testing).

---

## 5. Firewall

Allow the app port (and SSH so you don’t lock yourself out):

```bash
sudo ufw allow 22
sudo ufw allow 5002
sudo ufw enable
sudo ufw status
```

If you use Nginx as reverse proxy, allow 80/443 and optionally close 5002 from the internet and bind the app to `127.0.0.1`.

---

## 6. Reverse proxy and HTTPS (optional but recommended)

Install Nginx and point a domain to your VPS IP. Then:

```bash
sudo apt install -y nginx certbot python3-certbot-nginx
sudo certbot --nginx -d yourdomain.com
```

Example Nginx site config (`/etc/nginx/sites-available/udhar-api`):

```nginx
server {
    listen 80;
    server_name api.yourdomain.com;
    location / {
        proxy_pass http://127.0.0.1:5002;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

Enable and reload:

```bash
sudo ln -s /etc/nginx/sites-available/udhar-api /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx
```

Then set `FRONTEND_HOST` and `FRONTEND_HOST_ADMIN` to your real frontend URLs and use `https://api.yourdomain.com` as the backend base URL.

---

## 7. Checklist before going live

- [ ] `.env` on VPS has production values (different JWT secrets, production MongoDB).
- [ ] MongoDB Atlas: VPS IP allowed in Network Access; DB user has correct permissions.
- [ ] Firewall: only needed ports open (e.g. 22, 80, 443, and 5002 if not behind Nginx).
- [ ] Frontend env: `API_URL` (or equivalent) set to `https://api.yourdomain.com` (or `http://VPS_IP:5002`).
- [ ] CORS: if you use strict origins, add your production frontend and admin URLs in the backend CORS config (see `index.js`).
- [ ] Backups: MongoDB Atlas backups enabled; optionally backup VPS or important configs.

---

## 8. Quick reference

| Item | Value |
|------|--------|
| App port | 5002 |
| Start (Docker) | `docker compose up -d node-app` |
| Start (PM2) | `pm2 start index.js --name udhar-backend` |
| Logs (Docker) | `docker compose logs -f node-app` |
| Logs (PM2) | `pm2 logs udhar-backend` |

If you want, we can add an `ecosystem.config.js` for PM2 or adjust `docker-compose` (e.g. env_file for `.env`) next.
