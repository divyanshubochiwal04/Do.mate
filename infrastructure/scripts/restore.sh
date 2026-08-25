#!/usr/bin/env bash
# ========================================================
# DO.MATE PRODUCTION DATABASE RESTORE SCRIPT
# ========================================================

set -euo pipefail

if [ -z "${1:-}" ]; then
  echo "Error: Backup file path required."
  echo "Usage: ./restore.sh /path/to/domate_backup_YYYYMMDD_HHMMSS.sql.gz"
  exit 1
fi

BACKUP_FILE="$1"
POSTGRES_CONTAINER="${POSTGRES_CONTAINER:-domate_prod_postgres}"
POSTGRES_USER="${POSTGRES_USER:-domate}"
POSTGRES_DB="${POSTGRES_DB:-domate_db}"

if [ ! -f "${BACKUP_FILE}" ]; then
  echo "Error: File not found: ${BACKUP_FILE}"
  exit 1
fi

echo "[$(date)] WARNING: Restoring will overwrite existing data in '${POSTGRES_DB}'."
read -p "Are you sure you want to proceed? (y/N): " CONFIRM
if [[ "${CONFIRM}" != "y" && "${CONFIRM}" != "Y" ]]; then
  echo "Restore cancelled."
  exit 0
fi

echo "[$(date)] Restoring database from: ${BACKUP_FILE}..."
gunzip -c "${BACKUP_FILE}" | docker exec -i "${POSTGRES_CONTAINER}" psql -U "${POSTGRES_USER}" -d "${POSTGRES_DB}"

echo "[$(date)] Database restored successfully."
echo "[$(date)] Verifying database connectivity..."
docker exec -t "${POSTGRES_CONTAINER}" psql -U "${POSTGRES_USER}" -d "${POSTGRES_DB}" -c "SELECT count(*) AS total_users FROM \"User\";"
