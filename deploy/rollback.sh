#!/usr/bin/env bash
# Kembali ke image sebelumnya (serasa:previous). Dipanggil manual atau oleh deploy.sh saat gagal.
set -euo pipefail
cd "$(dirname "$0")/.."

IMAGE=serasa
if docker compose version >/dev/null 2>&1; then DC="docker compose"; else DC="docker-compose"; fi

docker image inspect "$IMAGE:previous" >/dev/null 2>&1 || { echo "ERROR: tidak ada image $IMAGE:previous"; exit 1; }

# Compose butuh variabel build terdefinisi walau --no-build; nilai dummy aman.
export NEXT_PUBLIC_SITE_URL="${NEXT_PUBLIC_SITE_URL:-unused}"
export NEXT_PUBLIC_SUPABASE_URL="${NEXT_PUBLIC_SUPABASE_URL:-unused}"
export NEXT_PUBLIC_SUPABASE_ANON_KEY="${NEXT_PUBLIC_SUPABASE_ANON_KEY:-unused}"

docker tag "$IMAGE:previous" "$IMAGE:latest"
$DC up -d --no-build --force-recreate

for ((i = 0; i < 40; i++)); do
  status=$(docker inspect --format '{{if .State.Health}}{{.State.Health.Status}}{{else}}none{{end}}' serasa 2>/dev/null || echo missing)
  [ "$status" = healthy ] && { echo "Rollback OK: serasa healthy dengan image sebelumnya."; exit 0; }
  sleep 3
done
echo "ERROR: setelah rollback container belum healthy; cek: docker logs serasa"
exit 1
