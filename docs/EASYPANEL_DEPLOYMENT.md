# Producción en EasyPanel

El dominio es **debatesficcion.duckdns.org**. EasyPanel gestiona el dominio, el certificado y la redirección de HTTP a HTTPS con el Traefik existente. El destino en el panel es el servicio `frontend`, puerto `80` por HTTP. Traefik llega al frontend mediante el alias `debatesficcion_app_frontend` en la red externa `easypanel`. Caddy sirve el build de Ionic y reenvía `/api` y `/health` a Express por la red `default`. PostgreSQL conserva los datos en el volumen nombrado `postgres_data`, en una red privada que comparte con Express.

La entrada de este despliegue es [compose.easypanel.yml](../compose.easypanel.yml). La configuración del servidor HTTP se incorpora a la imagen bajo el target `easypanel`. Las reglas de rutas, caché y archivos estáticos son comunes al [despliegue autónomo](PWA_DEPLOYMENT.md).

## 1. Preparar la versión y los secretos

1. Una vez autorizado el despliegue, tener disponible en Git una etiqueta o rama de release que incluya el Compose, los Dockerfiles y los archivos de inicialización. Registrar el commit para poder volver a esa versión.
2. Comprobar que el registro A de `debatesficcion.duckdns.org` apunta a la IPv4 pública del VPS en DuckDNS. Si hay un registro AAAA, debe apuntar a una IPv6 realmente accesible. Los puertos públicos 80 y 443 TCP pertenecen al Traefik existente. [DuckDNS](https://www.duckdns.org/spec.jsp) · [Firewall de Hostinger](https://www.hostinger.com/support/4805502-how-to-set-up-a-firewall-at-vps/)
3. Generar en un entorno de confianza tres valores distintos con `openssl rand -hex 32`. Usarlos para `POSTGRES_PASSWORD`, `POSTGRES_APP_PASSWORD` y `JWT_SECRET`. La contraseña de aplicación se genera en hexadecimal porque Compose la inserta en la URI de PostgreSQL. Mantener los valores fuera de Git y de los registros.
4. Si se activará Web Push, generar un par VAPID desde `backend` con `npx --no-install web-push generate-vapid-keys` tras instalar las dependencias. Usar un contacto real `mailto:` para `VAPID_SUBJECT`. Conservar el mismo par y el mismo JWT entre versiones. [Configuración de Web Push](PUSH_NOTIFICATIONS.md)
5. Comprobar que la red overlay `easypanel` existe en el VPS y admite conexiones de contenedores (`Attachable=true`). Compose reutiliza esa red administrada por EasyPanel, y solo conecta a ella el frontend. [Redes externas en Docker Compose](https://docs.docker.com/reference/compose-file/networks/#external)

## 2. Crear el servicio Compose en EasyPanel

1. Abrir el proyecto correspondiente o crear uno. Entrar en **New Service → Compose** y elegir un nombre estable, por ejemplo `debatesficcion`. Mantener el proyecto y el servicio al actualizar para que Docker vuelva a utilizar el volumen.
2. En **Source**, elegir **Git**. Introducir la URL del repositorio y la rama o ref de release. Completar **Build Path** con `/` y **Docker Compose File** con `compose.easypanel.yml`. Si el repositorio es privado, utilizar la clave de despliegue de solo lectura que muestra EasyPanel. [Fuente Git de un servicio Compose](https://easypanel.io/docs/services/compose#git)
3. En **Environment**, copiar los nombres de [easypanel.env.example](../deploy/easypanel.env.example), rellenar sus valores y habilitar **Create .env file**. El panel genera el archivo en la raíz de la copia de despliegue. Los únicos argumentos del build Ionic son las URL públicas. El secreto JWT, las credenciales de PostgreSQL y VAPID llegan al contenedor que los usa en ejecución. [Variables de un servicio Compose](https://easypanel.io/docs/services/compose#environment)

| Variable | Valor |
|---|---|
| `PWA_DOMAIN` | `debatesficcion.duckdns.org`, sin esquema ni ruta. El origen HTTPS se deriva de este valor. |
| `APP_RELEASE` | Una etiqueta Docker distinta por release, por ejemplo el nombre de la etiqueta Git. |
| `POSTGRES_DB`, `POSTGRES_USER` | `aedi_fiction_db` y `aedi_admin` para un volumen nuevo. Express usa el rol `aedi_app`, creado por la inicialización. |
| `POSTGRES_PASSWORD`, `POSTGRES_APP_PASSWORD`, `JWT_SECRET` | Los tres valores privados independientes. |
| `VAPID_SUBJECT`, `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` | Contacto y claves Web Push. Para empezar sin push, dejar vacías las tres. |

4. Guardar y pulsar **Deploy**. Revisar **Deployments** y **Logs**. En el primer arranque, PostgreSQL crea el esquema y el rol de aplicación en una transacción, con SCRAM para conexiones TCP. Express arranca con ese rol y comprueba el esquema. Los healthchecks verifican PostgreSQL, Express y la ruta inversa del frontend. La base nueva empieza vacía. Para probar en producción, registrar una cuenta propia mediante `POST /api/auth/register`.
5. En **Domains → Add Domain**, introducir `debatesficcion.duckdns.org`, ruta `/`, servicio interno `frontend`, puerto `80` y protocolo de destino **HTTP**. Activar **HTTPS** con el resolver público de certificados existente y la redirección de HTTP a HTTPS del panel. Guardar y comprobar la emisión del certificado. Este dominio cubre tanto la PWA como la API. [Dominios de un servicio Compose](https://easypanel.io/docs/services/compose#domains)
6. Desde fuera del VPS, comprobar el certificado, el healthcheck, una ruta directa y el Service Worker. Para Web Push, ejecutar además el recorrido con dos cuentas de la guía de Web Push.

```bash
origin=https://debatesficcion.duckdns.org
curl -fsS "$origin/health"
curl -fsS -o /dev/null -w '%{http_code}\n' "$origin/api/works"
curl -fsS -o /dev/null -w '%{http_code}\n' "$origin/tabs/debates"
curl -fsSI "$origin/sw.js"
curl -fsSI "$origin/manifest.webmanifest"
```

### Incidencia resuelta de HTTP 502

Traefik y el frontend estaban en redes distintas. En el VPS se conectó manualmente el contenedor existente a la red overlay `easypanel`.

```bash
docker network connect --alias debatesficcion_app_frontend \
  easypanel debatesficcion_app-frontend-1
```

Tras esa intervención, el endpoint público `/health` devolvió HTTP 200. La conexión y el alias quedan declarados en Compose para que se apliquen también al recrear el frontend en un despliegue. El frontend conserva `default` para alcanzar a Express.

## 3. Copia de seguridad, actualización y rollback

Antes de actualizar, hacer una copia de la base. Desde una sesión autorizada en el VPS, identificar el proyecto Compose del servicio de EasyPanel y seleccionar su contenedor PostgreSQL.

```bash
docker ps --filter label=com.docker.compose.service=postgres \
  --format '{{.Names}} {{.Label "com.docker.compose.project"}}'
read -r -p 'Proyecto Compose de Debates de Ficción: ' project
db_container=$(docker ps \
  --filter "label=com.docker.compose.project=$project" \
  --filter label=com.docker.compose.service=postgres --format '{{.ID}}')
test -n "$db_container" && docker inspect "$db_container" --format '{{.Name}}'
```

Tras comprobar que el contenedor corresponde al proyecto, crear y verificar el archivo. Guardar una copia fuera del VPS.

```bash
umask 077
backup="$HOME/debates-$(date -u +%Y%m%dT%H%M%SZ).dump"
docker exec "$db_container" sh -ec 'pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" -Fc' > "$backup"
test -s "$backup"
docker exec -i "$db_container" pg_restore --list < "$backup" > /dev/null
```

- **Actualizar.** Mantener el mismo servicio, volumen y secretos. Guardar el ref Git y `APP_RELEASE` que están en producción. Si hay una migración, aplicarla después de la copia de seguridad con el propietario del esquema. Por ejemplo, aplicar la migración 025 solamente si se actualiza una base anterior a Web Push. Los scripts de inicialización se ejecutan al crear el volumen. En **Source**, cambiar la ref a la nueva release, actualizar `APP_RELEASE` en **Environment**, pulsar **Deploy** y repetir las comprobaciones del punto 2. Confirmar también el aviso de actualización del Service Worker. [Inicialización de la imagen PostgreSQL](https://hub.docker.com/_/postgres)
- **Rollback de código.** En el mismo servicio, volver a la ref Git y a `APP_RELEASE` anotados, pulsar **Deploy** y repetir las comprobaciones. El volumen conserva las escrituras y las migraciones ya aplicadas. Este rollback requiere que el esquema siga siendo compatible con la release anterior.
- **Recuperación de datos.** Si una migración incompatible obliga a usar una copia anterior, detener las escrituras y restaurar el archivo en una base de recuperación con el rol de aplicación aprovisionado. Verificar los datos allí antes de cambiar la conexión. La copia contiene los datos al momento de `pg_dump`. Preservar el volumen original hasta verificar la recuperación.

Para aplicar la migración 025 en un volumen anterior, con `db_container` seleccionado y desde un checkout de la release:

```bash
docker exec -i "$db_container" sh -ec \
  'exec psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -v ON_ERROR_STOP=1 --single-transaction -f -' \
  < backend/migrations/025_web_push.sql
```

Si se importa una base de desarrollo, revisar sus cuentas de prueba y sus contenidos antes de admitir tráfico. La imagen de Express omite la siembra demo y la compilación web descarta su formulario de credenciales de desarrollo. [Variables y cuenta de desarrollo](../README.md#6-usuario-de-prueba-y-credenciales-demo)

## Validación local

Para reproducir la conectividad fuera del VPS, usar un proyecto aislado, secretos temporales y una red bridge que haga el papel de la red externa de EasyPanel. El archivo temporal solo cambia el nombre de la red externa en la prueba.

```bash
umask 077
cp deploy/easypanel.env.example deploy/easypanel.env
# Rellenar los tres secretos locales con valores independientes y usar una etiqueta de prueba.
${EDITOR:-vi} deploy/easypanel.env
docker network create debates-local-proxy
override=$(mktemp)
cat > "$override" <<'EOF'
networks:
  easypanel:
    name: debates-local-proxy
EOF
compose_local() {
  docker compose --env-file deploy/easypanel.env -f compose.easypanel.yml -f "$override" -p debates-local "$@"
}
compose_local config --quiet
compose_local up --build -d --wait
docker run --rm --network debates-local-proxy alpine +  wget -qO- http://debatesficcion_app_frontend/health
compose_local down
docker network rm debates-local-proxy
rm "$override"
```

`deploy/easypanel.env` es un archivo local ignorado por Git. La prueba local verifica la resolución del alias y la ruta hasta Express. EasyPanel gestiona el dominio y TLS en el VPS.

### Resultados

| Comprobación | Resultado local |
|---|---|
| Servicios y red | Las tres imágenes arrancaron y los tres healthchecks quedaron sanos. Se comprobó que ningún contenedor tenía puertos publicados y que PostgreSQL solo compartía su red interna con Express. |
| Red externa y recreación | Solo el frontend se unió a la red externa de prueba. Un contenedor en esa red accedió a `/health` con HTTP 200 mediante el alias `debatesficcion_app_frontend`, antes y después de recrear el frontend. |
| Proxy y PWA | `/health` y `/api` llegaron a Express. Una ruta directa de Vue Router devolvió la SPA. El manifiesto y el Service Worker se sirvieron como archivos, con revalidación para el Service Worker y caché larga para los assets versionados. Un recurso inexistente devolvió 404. |
| Cuenta y credenciales | Se confirmó que la base nueva carecía de la cuenta demo y su inicio de sesión devolvió 401. Una cuenta temporal se registró e inició sesión con JWT. Express devolvió la clave pública VAPID configurada. El frontend compilado apuntó a `https://debatesficcion.duckdns.org/api` y excluyó las credenciales demo. |
| PostgreSQL | Express usó `aedi_app`, sin privilegios de superusuario ni de creación de tablas, bases o roles. Una obra de prueba siguió disponible al recrear PostgreSQL y reiniciar Express. |
| Caída de la base | Al detener PostgreSQL, `/health` devolvió 503 a través del frontend. Volvió a devolver 200 al recuperar la base, sin reiniciar Express. |
| Regresión de Express | 99 pruebas correctas. |
| Dominio en EasyPanel | El endpoint público `/health` devolvió HTTP 200 tras la conexión manual, según la comprobación en el VPS. |
