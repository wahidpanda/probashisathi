#!/usr/bin/env bash
set -euo pipefail
TS=$(date +%Y%m%d_%H%M%S)
OUT="/backups/probashisathi_${TS}.sql.gz"
pg_dump "${DATABASE_URL}" | gzip > "${OUT}"
echo "Backup written to ${OUT}"