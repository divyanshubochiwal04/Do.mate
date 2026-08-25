#!/usr/bin/env bash
# ========================================================
# DO.MATE PRODUCTION DATABASE BACKUP SCRIPT
# ========================================================

set -euo pipefail

BACKUP_DIR="${BACKUP_DIR:-/var/backups/domate}"
POSTGRES_CONTAINER="${POSTGRES_CONTAINER:-domate_prod_postgres}"
POSTGRES_USER="${POSTGRES_USER:-domate}"
POSTGRES_DB="${POSTGRES_DB:-domate_db}"
RETENTION_DAYS="${RETENTION_DAYS:-14}"

TIMESTAMP=$(date +"%Y%m%d_%H%M%S")
BACKUP_FILE="${BACKUP_DIR}/domate_backup_${TIMESTAMP}.sql.gz"

mkdir -p "${BACKUP_DIR}"

echo "[$(date)] Starting Do.mate database backup..."

docker exec -t "${POSTGRES_CONTAINER}" pg_dump -U "${POSTGRES_USER}" -d "${POSTGRES_DB}" --clean --if-exists | gzip > "${BACKUP_FILE}"

FILESIZE=$(du -h "${BACKUP_FILE}" | cut -f1)
echo "[$(date)] Backup completed successfully: ${BACKUP_FILE} (Size: ${FILESIZE})"

# Retain backups for specified retention window
echo "[$(date)] Cleaning backups older than ${RETENTION_DAYS} days..."
find "${BACKUP_DIR}" -name "domate_backup_*.sql.gz" -type f -mtime +"${RETENTION_DAYS}" -delete

echo "[$(date)] Backup job finished."
