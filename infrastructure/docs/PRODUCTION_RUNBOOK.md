# 📘 Do.mate — Production Operations, Deployment & Disaster Recovery Runbook

---

## 1. VPS Baseline & System Sizing

### Minimum Sizing (Up to 500 Active Users)
| Resource | Requirement | Description |
| :--- | :--- | :--- |
| **CPU** | 2 vCPUs (x86_64 or ARM64) | Handles API execution, NLP parsing & Next.js rendering |
| **RAM** | 4 GB | 1 GB PostgreSQL + 512 MB Redis + 1 GB NestJS + 1 GB Next.js |
| **Storage** | 40 GB NVMe / SSD | Operating system, Docker images, database & WAL logs |
| **Network** | 100 Mbps | Standard cloud bandwidth |

### Recommended Sizing (Production Standard: 500–5,000 Active Users)
| Resource | Requirement | Description |
| :--- | :--- | :--- |
| **CPU** | 4 vCPUs | Dedicated compute for concurrent WebSockets & batch jobs |
| **RAM** | 8 GB | Enhanced database buffer cache & worker headroom |
| **Storage** | 80 GB NVMe | High IOPS with daily compressed snapshot retention |
| **Network** | 1 Gbps | Low latency multi-region edge proxy |

---

## 2. Production Deployment Steps

### Step 1: Clone and Configure Environment
```bash
git clone https://github.com/divyanshubochiwal04/Do.mate.git /opt/domate
cd /opt/domate

# Create production environment configuration
cp .env.example .env.production
chmod 600 .env.production
```

### Step 2: Configure Production Secrets in `.env.production`
Ensure all secrets are generated with cryptographic randomness:
```bash
# Generate 64-character hex secrets:
openssl rand -hex 32 # For JWT_ACCESS_SECRET
openssl rand -hex 32 # For JWT_REFRESH_SECRET
openssl rand -hex 16 # For POSTGRES_PASSWORD
```

### Step 3: Run Database Migrations
```bash
# Using Docker or host Node runner:
pnpm --filter @domate/api prisma migrate deploy
```

### Step 4: Launch Services via Docker Compose
```bash
cd infrastructure/docker
docker compose -f docker-compose.prod.yml --env-file ../../.env.production up -d --build
```

---

## 3. SSL / HTTPS Setup via Let's Encrypt & Certbot

### Step 1: Install Certbot on Host
```bash
sudo apt update
sudo apt install -y certbot python3-certbot-nginx
```

### Step 2: Obtain Certificate
```bash
sudo certbot --nginx -d your-domain.com -d www.your-domain.com
```

### Step 3: Automated Renewal Verification
```bash
sudo certbot renew --dry-run
```

---

## 4. Database Backup & Disaster Recovery

### Automated Cron Backup
Add the backup job to system crontab (`sudo crontab -e`):
```cron
# Run daily database backup at 02:00 UTC
0 2 * * * /opt/domate/infrastructure/scripts/backup.sh >> /var/log/domate_backup.log 2>&1
```

### Manual Database Backup
```bash
/opt/domate/infrastructure/scripts/backup.sh
```

### Restoring Database from Backup
```bash
/opt/domate/infrastructure/scripts/restore.sh /var/backups/domate/domate_backup_YYYYMMDD_HHMMSS.sql.gz
```

---

## 5. Application Rollback Protocol

If a release encounters an unexpected issue in production:

### 1. Rollback Container Release
```bash
cd /opt/domate/infrastructure/docker

# Revert to previous Git tag / commit
git checkout tags/v1.0.0-stable

# Re-launch containers
docker compose -f docker-compose.prod.yml --env-file ../../.env.production up -d --build
```

### 2. Verify Health
```bash
curl -f http://localhost:4000/api/v1/health/ready
curl -f http://localhost:3000/
```

---

## 6. Secrets Rotation Protocol

### Rotating JWT Secrets
1. Generate new secrets: `NEW_ACCESS_SECRET=$(openssl rand -hex 32)`
2. Update `.env.production`
3. Restart API service: `docker compose restart api`
4. *Note: Existing sessions will be invalidated and users will securely re-authenticate.*

### Rotating Database Passwords
1. Update password in PostgreSQL: `ALTER USER domate WITH PASSWORD 'new_password';`
2. Update `POSTGRES_PASSWORD` and `DATABASE_URL` in `.env.production`
3. Restart services: `docker compose restart api postgres`
