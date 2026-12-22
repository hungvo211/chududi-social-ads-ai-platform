#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
container="chududi-core-smoke-$$"
cleanup() { docker rm -f "$container" >/dev/null 2>&1 || true; }
trap cleanup EXIT
docker run --rm -d --network none --name "$container" -e POSTGRES_HOST_AUTH_METHOD=trust postgres:16 >/dev/null
for _ in $(seq 1 60); do
  if docker exec "$container" pg_isready -h 127.0.0.1 -U postgres >/dev/null 2>&1; then
    docker exec -i "$container" psql -X -U postgres -v ON_ERROR_STOP=1 < schema.sql
    docker exec -i "$container" psql -X -U postgres -v ON_ERROR_STOP=1 < smoke.sql
    exit 0
  fi
  sleep 1
done
echo "PostgreSQL did not start" >&2
exit 1
