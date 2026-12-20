#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

SIN_PULL=0

uso() {
  cat <<'EOF'
Uso: ./scripts/actualizar.sh [--sin-pull] [-h|--help]

Actualiza y levanta el entorno de producción definido en docker-compose.prod.yml.

Opciones:
  --sin-pull   Omite 'git pull --ff-only' (útil para pruebas locales o cambios solo en .env).
  -h, --help   Muestra esta ayuda.

Variables de entorno opcionales:
  ESPERA_SALUD_SEGUNDOS   Segundos máximos de espera por /actuator/health (por defecto: 120).
  PUERTO                  Sobrescribe el puerto leído desde .env (por defecto: 8082).
EOF
}

while [[ $# -gt 0 ]]; do
  case "$1" in
    --sin-pull)
      SIN_PULL=1
      shift
      ;;
    -h|--help)
      uso
      exit 0
      ;;
    *)
      echo "Error: opción desconocida: $1" >&2
      uso >&2
      exit 1
      ;;
  esac
done

if [[ ! -f ".env" ]]; then
  echo "Error: no existe el archivo .env en $ROOT_DIR." >&2
  echo "Copiá .env.example a .env y completá las variables obligatorias (DB_PASSWORD y JWT_SECRET)." >&2
  exit 1
fi

for cmd in docker curl; do
  if ! command -v "$cmd" >/dev/null 2>&1; then
    echo "Error: falta el comando requerido '$cmd'." >&2
    exit 1
  fi
done

if ! docker compose version >/dev/null 2>&1; then
  echo "Error: 'docker compose' (v2) no está disponible." >&2
  exit 1
fi

if [[ "$SIN_PULL" -eq 0 ]] && ! command -v git >/dev/null 2>&1; then
  echo "Error: falta el comando requerido 'git' (o usá --sin-pull)." >&2
  exit 1
fi

compose() {
  docker compose --env-file .env -f docker-compose.prod.yml "$@"
}

if ! compose config -q; then
  echo "Error: docker-compose.prod.yml no es válido o faltan variables obligatorias en .env (DB_PASSWORD, JWT_SECRET)." >&2
  exit 1
fi

if [[ "$SIN_PULL" -eq 0 ]]; then
  echo "Trayendo últimos cambios (git pull --ff-only)..."
  git pull --ff-only
  if ! compose config -q; then
    echo "Error: después de actualizar el repo, docker-compose.prod.yml no es válido o faltan variables obligatorias en .env." >&2
    exit 1
  fi
fi

if [[ -n "${PUERTO:-}" ]]; then
  PUERTO_APP="$PUERTO"
else
  PUERTO_APP="$(tr -d '\r' < .env | awk -F= '/^[[:space:]]*PUERTO[[:space:]]*=/{val=$2} END{gsub(/^[[:space:]"'\'']+|[[:space:]"'\'']+$/, "", val); print val}')"
  PUERTO_APP="${PUERTO_APP:-8082}"
fi

echo "Reconstruyendo y levantando el stack..."
compose up -d --build

ESPERA_SALUD_SEGUNDOS="${ESPERA_SALUD_SEGUNDOS:-120}"
URL_SALUD="http://127.0.0.1:${PUERTO_APP}/actuator/health"
INICIO="$(date +%s)"
LIMITE=$((INICIO + ESPERA_SALUD_SEGUNDOS))

echo "Esperando a que $URL_SALUD responda UP (máximo ${ESPERA_SALUD_SEGUNDOS}s)..."
while true; do
  if RESPUESTA="$(curl -fsS --max-time 3 "$URL_SALUD" 2>/dev/null)" && \
     printf '%s' "$RESPUESTA" | grep -q '"status"[[:space:]]*:[[:space:]]*"UP"'; then
    echo "OK: la app respondió UP en $URL_SALUD."
    exit 0
  fi

  AHORA="$(date +%s)"
  if [[ "$AHORA" -ge "$LIMITE" ]]; then
    echo "Error: la app no respondió UP en $URL_SALUD dentro de ${ESPERA_SALUD_SEGUNDOS}s." >&2
    echo "--- Estado de los contenedores ---" >&2
    compose ps >&2 || true
    echo "--- Últimos logs de app ---" >&2
    compose logs --tail=80 app >&2 || true
    exit 1
  fi

  sleep 2
done
