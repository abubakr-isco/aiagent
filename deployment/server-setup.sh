#!/usr/bin/env bash
# First setup and re-deploy on a server that already runs nginx, certbot and Docker.
# Run from the project copy on the server:  sudo bash deployment/server-setup.sh
# Safe to run again: keeps .env and the database volume. Touches only its own nginx site.
set -euo pipefail

DOMAIN="${DOMAIN:-ai.azimtravel.uz}"
cd "$(dirname "$0")/.."
SITE="/etc/nginx/sites-available/$DOMAIN"
COMPOSE=(docker compose -f docker-compose.yml -f docker-compose.prod.yml)

echo "==> .env"
if [ ! -f .env ]; then
  PORT="${WEB_PORT:-8082}"
  if ss -ltnH "sport = :$PORT" | grep -q .; then
    echo "port $PORT is busy, set WEB_PORT" >&2; exit 1
  fi
  (umask 077; cat > .env <<EOF
SITE_DOMAIN=$DOMAIN
WEB_PORT=$PORT
DJANGO_SECRET_KEY=$(openssl rand -hex 48)
DJANGO_DEBUG=false
POSTGRES_PASSWORD=$(openssl rand -hex 24)
ADMIN_USERNAME=admin
ADMIN_PASSWORD=$(openssl rand -hex 12)
ALLOW_LIVE_TRADING=false
AGENT_AUTO_RESUME=false
LOG_LEVEL=INFO
EOF
  )
  echo "created with random secrets (admin password: ADMIN_PASSWORD in .env)"
else
  echo "kept existing file"
fi
PORT="$(sed -n 's/^WEB_PORT=//p' .env)"

echo "==> Containers"
"${COMPOSE[@]}" up -d --build
healthy() {
  curl -fsS -m 5 -H "Host: $DOMAIN" -H "X-Forwarded-Proto: https" "http://127.0.0.1:$PORT/api/health/"
}
for _ in $(seq 1 30); do healthy >/dev/null 2>&1 && break; sleep 2; done
healthy && echo

echo "==> nginx + HTTPS for $DOMAIN"
mkdir -p /var/www/html
install_site() {
  sed -e "s/__DOMAIN__/$DOMAIN/g" -e "s/__PORT__/$PORT/g" "$1" > "$SITE"
  ln -sf "$SITE" "/etc/nginx/sites-enabled/$DOMAIN"
  nginx -t
  systemctl reload nginx
}
if [ ! -d "/etc/letsencrypt/live/$DOMAIN" ]; then
  install_site deployment/nginx-site.conf
  certbot certonly --webroot -w /var/www/html -d "$DOMAIN" --non-interactive --agree-tos \
    --register-unsafely-without-email --deploy-hook "systemctl reload nginx"
fi
install_site deployment/nginx-site-ssl.conf
echo "==> Done: https://$DOMAIN"
