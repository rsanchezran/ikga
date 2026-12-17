#!/usr/bin/env bash
# Despliega una imagen de Django ya construida en ECR (lo llama GitHub Actions vía SSM,
# documento "ikga-desplegar"). Instalado como /usr/local/sbin/desplegar-ikga.sh, corre como root.
# Uso: desplegar-ikga.sh <cuenta>.dkr.ecr.us-east-2.amazonaws.com/ikga-django:<sha de 40>
set -euo pipefail

IMAGEN="${1:-}"
REGION="us-east-2"
PROYECTO="/home/ubuntu/ikga"
LOCAL="ikga_production_django"
AWS_IMAGE="amazon/aws-cli:2.43.4"
URL_SALUD="https://gojukaigto.urlife.fit/"
COMPOSE=(docker compose -f "$PROYECTO/docker-compose.production.yml" --project-directory "$PROYECTO")

log() { echo "[$(date -u +%FT%TZ)] $*"; }

if [[ ! "$IMAGEN" =~ ^[0-9]{12}\.dkr\.ecr\.us-east-2\.amazonaws\.com/ikga-django:[0-9a-f]{40}$ ]]; then
  echo "Imagen no válida: '$IMAGEN'" >&2
  exit 2
fi
REGISTRO="${IMAGEN%%/*}"

# Un despliegue a la vez.
exec 9>/run/desplegar-ikga.lock
flock -n 9 || { echo "Ya hay un despliegue en curso" >&2; exit 3; }

log "descargando $IMAGEN"
docker run --rm --network host "$AWS_IMAGE" ecr get-login-password --region "$REGION" \
  | docker login --username AWS --password-stdin "$REGISTRO" >/dev/null
trap 'docker logout "$REGISTRO" >/dev/null 2>&1 || true' EXIT
docker pull -q "$IMAGEN"

HAY_ANTERIOR=0
if docker image inspect "$LOCAL:latest" >/dev/null 2>&1; then
  docker tag "$LOCAL:latest" "$LOCAL:anterior"
  HAY_ANTERIOR=1
fi

volver() {
  log "ERROR: $1"
  if [ "$HAY_ANTERIOR" = 1 ]; then
    log "regresando a la imagen anterior"
    docker tag "$LOCAL:anterior" "$LOCAL:latest"
    "${COMPOSE[@]}" up -d --no-build --no-deps django
  fi
  exit 1
}

docker tag "$IMAGEN" "$LOCAL:latest"

log "migraciones (la versión anterior sigue atendiendo)"
"${COMPOSE[@]}" run --rm --no-deps django python manage.py migrate --noinput || volver "migrate falló"

log "reiniciando django con la versión nueva"
"${COMPOSE[@]}" up -d --no-build --no-deps django

for _ in $(seq 1 30); do
  if curl -fsS -o /dev/null -m 5 "$URL_SALUD"; then
    log "OK: $URL_SALUD responde"
    # Limpieza de disco: conserva las 3 imágenes de ECR más recientes (la nueva incluida) y quita
    # las demás etiquetas. Siguen en ECR, así que se puede volver a cualquier versión descargándola.
    # rmi de una etiqueta cuya imagen también es :latest/:anterior solo la desetiqueta.
    docker images --format '{{.Repository}}:{{.Tag}}' "$REGISTRO/ikga-django" \
      | tail -n +4 | xargs -r docker rmi >/dev/null 2>&1 || true
    docker image prune -f >/dev/null
    docker builder prune -f >/dev/null 2>&1 || true
    log "disco: $(df -h / | awk 'NR==2 {print $5 " usado, " $4 " libres"}')"
    exit 0
  fi
  sleep 3
done
volver "$URL_SALUD no responde después de 90 s"
