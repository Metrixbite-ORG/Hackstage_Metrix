# Deployment (Hetzner Cloud / any Ubuntu VPS)

The production stack is defined in `docker-compose.yml` under the `app` profile:

| Service | Role |
|---|---|
| `db` | PostgreSQL 16, persistent volume `pgdata`, bound to `127.0.0.1` only |
| `migrate` | One-shot container: `prisma migrate deploy`. Optionally seeds demo data |
| `app` | Next.js standalone server (Node 24, non-root, FFmpeg included). Media volume `uploads` |
| `caddy` | Reverse proxy on 80/443, automatic HTTPS when `SITE_ADDRESS` is a domain |

> Status: the Docker images are built and verified locally (see `PROJECT_STATUS.md`). No VPS has been provisioned yet.

## 1. Prepare the server
```bash
# Ubuntu 24.04, as root or a sudo user
apt update && apt upgrade -y
adduser rise && usermod -aG sudo rise
# Firewall: SSH + HTTP + HTTPS only (Postgres is never exposed)
ufw allow OpenSSH && ufw allow 80 && ufw allow 443 && ufw enable
```

## 2. Install Docker
```bash
curl -fsSL https://get.docker.com | sh
usermod -aG docker rise   # log out/in afterwards
docker compose version
```

## 3. Get the code
```bash
# use a deploy key or a fine-grained token with read access to the private repo
git clone git@github.com:Metrixbite-ORG/Hackstage_Metrix.git rise && cd rise
```

## 4. Configure the environment
```bash
cp .env.example .env
nano .env
```
Required production values:
```env
APP_ENV=production
APP_URL=https://rise.example.ro          # public URL (http://<IP> for an IP-only demo)
SITE_ADDRESS=rise.example.ro              # Caddy site address; use :80 for IP-only HTTP
BETTER_AUTH_SECRET=<openssl rand -base64 32>
POSTGRES_PASSWORD=<strong random password>
DEMO_MODE=false                           # true only for a public demo
AI_PROVIDER=anthropic|openai|none
ANTHROPIC_API_KEY= / OPENAI_API_KEY=
```
`DATABASE_URL` is set by compose for containers. Keep `.env` out of git (it is ignored).

## 5. Build and start
```bash
docker compose --profile app build
docker compose --profile app up -d          # db → migrate (runs once) → app → caddy
docker compose ps
```

## 6. Optional demo data
Seeding is refused when `APP_ENV=production` unless explicitly allowed:
```bash
docker compose --profile app run --rm -e SEED_DEMO=true migrate pnpm prisma db seed
```
Demo accounts use a publicly documented password, so don't seed on a production instance with real users.

## 7. Domain and HTTPS
Point an `A` record (and `AAAA` if using IPv6) to the server IP, set `SITE_ADDRESS=your.domain` and `APP_URL=https://your.domain`, then run `docker compose --profile app up -d`. Caddy obtains and renews certificates automatically.

**IP-only temporary demo:** `SITE_ADDRESS=:80`, `APP_URL=http://<server-ip>`. Session cookies are then not marked `Secure`. Use this only for short demos and switch to a domain with HTTPS before real users sign up.

## 8. Verify
```bash
curl -fsS http://localhost/api/health      # {"status":"ok","database":"ok",...}
docker compose logs -f app
```

## 9. Update / rollback
```bash
git pull
docker compose --profile app build
docker compose --profile app up -d          # migrate runs again before app starts
# Rollback: check out the previous tag/commit and repeat the two commands above.
# Migrations are forward-only; restore a DB backup if a migration must be undone.
```

## 10. Backups
```bash
# Database
docker compose exec -T db pg_dump -U rise -d rise -Fc > backup-$(date +%F).dump
# Restore
docker compose exec -T db pg_restore -U rise -d rise --clean --if-exists < backup-YYYY-MM-DD.dump

# Uploaded media (named volume "uploads")
docker run --rm -v rise_uploads:/data -v "$PWD":/backup alpine tar czf /backup/uploads-$(date +%F).tgz -C /data .
# Restore
docker run --rm -v rise_uploads:/data -v "$PWD":/backup alpine sh -c "cd /data && tar xzf /backup/uploads-YYYY-MM-DD.tgz"
```
(The volume prefix is the compose project name, which defaults to the directory name. Check it with `docker volume ls`.)

Schedule the DB dump with cron and copy backups off-server (e.g. a Hetzner Storage Box).

## Logs
`docker compose logs -f app` (or `caddy`, `db`). The app logs errors server-side without secrets. Users get generic Romanian error messages.
