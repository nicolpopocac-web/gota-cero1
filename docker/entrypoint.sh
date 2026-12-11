#!/bin/sh
# Gota-Cero · Arranque del contenedor en Render
set -e
export APACHE_MAX_WORKERS="${APACHE_MAX_WORKERS:-12}"

# 1) Certificado CA de la base de datos (Aiven y otros lo entregan como texto ca.pem)
if [ -n "$DB_SSL_CA_PEM" ]; then
  printf '%s\n' "$DB_SSL_CA_PEM" > /etc/ssl/certs/gota-cero-db-ca.pem
  export DB_SSL_CA=/etc/ssl/certs/gota-cero-db-ca.pem
  export DB_SSL=1
fi

# 2) Disco persistente opcional (plan de pago de Render): fotos y respaldos sobreviven a reinicios
if [ -n "$DATA_DIR" ]; then
  mkdir -p "$DATA_DIR/fugas" "$DATA_DIR/respaldos"
  cp -n /var/www/html/uploads/fugas/* "$DATA_DIR/fugas/" 2>/dev/null || true
  rm -rf /var/www/html/uploads/fugas /var/www/html/respaldos
  ln -s "$DATA_DIR/fugas" /var/www/html/uploads/fugas
  ln -s "$DATA_DIR/respaldos" /var/www/html/respaldos
  chown -R www-data:www-data "$DATA_DIR"
fi

exec "$@"
