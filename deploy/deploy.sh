#!/usr/bin/env bash
# Dijalankan DI SERVER oleh workflow deploy (setelah git pull), atau manual.
# Butuh env: NEXT_PUBLIC_SITE_URL, NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY
# dan file .env.production di root repo (secret runtime, dibuat manual sekali).
set -euo pipefail
cd "$(dirname "$0")/.."

IMAGE=serasa
HEALTH_TIMEOUT=120

if docker compose version >/dev/null 2>&1; then DC="docker compose"; else DC="docker-compose"; fi

[ -f .env.production ] || { echo "ERROR: .env.production tidak ada di $(pwd)"; exit 1; }
for v in NEXT_PUBLIC_SITE_URL NEXT_PUBLIC_SUPABASE_URL NEXT_PUBLIC_SUPABASE_ANON_KEY; do
  [ -n "${!v:-}" ] || { echo "ERROR: $v kosong (atur di GitHub Variables)"; exit 1; }
done
export NEXT_PUBLIC_SITE_URL NEXT_PUBLIC_SUPABASE_URL NEXT_PUBLIC_SUPABASE_ANON_KEY

wait_healthy() {
  local i status
  for ((i = 0; i < HEALTH_TIMEOUT / 3; i++)); do
    status=$(docker inspect --format '{{if .State.Health}}{{.State.Health.Status}}{{else}}none{{end}}' serasa 2>/dev/null || echo missing)
    [ "$status" = healthy ] && return 0
    sleep 3
  done
  return 1
}

# ID image yang sedang jalan; jadi titik rollback hanya kalau build menghasilkan image berbeda.
OLD_ID=$(docker image inspect -f '{{.Id}}' "$IMAGE:latest" 2>/dev/null || true)

$DC build

NEW_ID=$(docker image inspect -f '{{.Id}}' "$IMAGE:latest")
if [ -n "$OLD_ID" ] && [ "$OLD_ID" != "$NEW_ID" ]; then
  docker tag "$OLD_ID" "$IMAGE:previous"
fi

$DC up -d

if wait_healthy; then
  echo "Deploy OK: container serasa healthy."
  docker image prune -f >/dev/null
else
  # Log container sengaja tidak dicetak: log Actions bisa publik. Lihat di server.
  echo "ERROR: container serasa tidak healthy dalam ${HEALTH_TIMEOUT}s. Cek di server: docker logs --tail 100 serasa"
  if docker image inspect "$IMAGE:previous" >/dev/null 2>&1; then
    echo "Rollback otomatis ke $IMAGE:previous ..."
    bash deploy/rollback.sh || true
  fi
  exit 1
fi
