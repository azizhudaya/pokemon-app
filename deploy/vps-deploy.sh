#!/bin/sh
# vgc-web deploy entrypoint, run ONLY by the CI pipeline.
#
# Installed once at /srv/vgc/vps-deploy.sh and pinned to the CI deploy key in
# ~/.ssh/authorized_keys:
#
#   command="/srv/vgc/vps-deploy.sh",restrict ssh-ed25519 AAAA… vgc-ci
#
# `restrict` disables shells, forwarding and PTYs, so the key can do nothing
# but run this script. Input:
#   SSH_ORIGINAL_COMMAND  the image tag: a full 40-char git SHA
#   stdin line 1          a short-lived GHCR token (the CI job's GITHUB_TOKEN)
#   stdin rest            docker-compose.yml from the commit being deployed
set -eu

# Overridable for local tests only; sshd does not pass client env to a forced command.
DIR="${VGC_DIR:-/srv/vgc}"
TAG="${SSH_ORIGINAL_COMMAND:-}"

case "$TAG" in
  *[!0-9a-f]* | "") echo "deploy: tag must be a lowercase hex git SHA" >&2; exit 2 ;;
esac
[ "${#TAG}" -eq 40 ] || { echo "deploy: tag must be 40 characters" >&2; exit 2; }

cd "$DIR"

IFS= read -r GHCR_TOKEN
NEW_COMPOSE=$(mktemp "$DIR/.compose.XXXXXX")
trap 'rm -f "$NEW_COMPOSE"; docker logout ghcr.io >/dev/null 2>&1 || true' EXIT
cat > "$NEW_COMPOSE"

# Refuse a compose file that does not parse before touching anything live.
GIT_SHA="$TAG" docker compose -f "$NEW_COMPOSE" config -q

PREV_ENV=$(cat .env 2>/dev/null || true)
PREV_COMPOSE=$(mktemp "$DIR/.compose-prev.XXXXXX")
cp docker-compose.yml "$PREV_COMPOSE" 2>/dev/null || :

printf '%s' "$GHCR_TOKEN" | docker login ghcr.io -u ci --password-stdin >/dev/null
mv "$NEW_COMPOSE" docker-compose.yml
printf 'GIT_SHA=%s\n' "$TAG" > .env
chmod 600 .env

if docker compose pull -q && docker compose up -d --wait --wait-timeout 60; then
  rm -f "$PREV_COMPOSE"
  echo "deploy: vgc-web now on $TAG"
  # Keep the host tidy: drop vgc-web images no container uses any more.
  docker image ls ghcr.io/azizhudaya/vgc-web --format '{{.Repository}}:{{.Tag}}' \
    | grep -v ":$TAG\$" | xargs -r docker image rm >/dev/null 2>&1 || true
  exit 0
fi

echo "deploy: rollout failed, restoring previous release" >&2
[ -s "$PREV_COMPOSE" ] && mv "$PREV_COMPOSE" docker-compose.yml
printf '%s\n' "$PREV_ENV" > .env
docker compose up -d >&2 || true
exit 1
