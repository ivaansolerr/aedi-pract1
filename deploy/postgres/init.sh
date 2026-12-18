#!/bin/sh
set -eu

# The URL passed to Express uses this value without URI escaping.
case "$POSTGRES_APP_PASSWORD" in
  ''|*[!0-9a-fA-F]*) echo "POSTGRES_APP_PASSWORD debe ser hexadecimal." >&2; exit 1 ;;
esac
if [ "${#POSTGRES_APP_PASSWORD}" -lt 32 ] || [ "$POSTGRES_APP_PASSWORD" = "$POSTGRES_PASSWORD" ]; then
  echo "Usa contraseñas independientes para PostgreSQL y la aplicación." >&2
  exit 1
fi

psql --no-password --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" \
  --set ON_ERROR_STOP=1 --single-transaction \
  --file /opt/aedi/schema.sql --file /opt/aedi/app-role.sql
