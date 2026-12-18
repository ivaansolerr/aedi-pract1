# Despliegue e instalación de Debates de Ficción

## Configuración de producción

El despliegue de referencia usa [Docker Compose](../deploy/compose.yml). Caddy sirve el build de Ionic por HTTPS y reenvía `/api` y `/health` a Express. Express usa PostgreSQL en un volumen persistente. El navegador accede al frontend y a la API por el mismo origen.

1. Preparar un servidor con Docker Compose, un nombre DNS apuntando a él y entrada por los puertos 80 y 443. Caddy gestiona el certificado público. Para un entorno de prueba local puede usarse una CA interna.
2. Copiar `deploy/production.env.example` a `deploy/production.env`. Ajustar las variables siguientes. Usar `openssl rand -hex 32` para generar un secreto JWT y un valor distinto para la contraseña de PostgreSQL.
3. Ejecutar el despliegue desde la raíz del repositorio.

| Variable | Valor que se debe configurar |
|---|---|
| `PWA_DOMAIN` | Nombre DNS público, sin esquema. |
| `PWA_ORIGIN` | Origen público HTTPS, sin barra final. Compose añade `/api` al pasar `VITE_API_BASE_URL` al build. |
| `POSTGRES_DB`, `POSTGRES_USER` y `POSTGRES_PASSWORD` | Base de datos, usuario y contraseña del servicio PostgreSQL. |
| `DATABASE_URL` | URL privada de PostgreSQL, con host `postgres` en la configuración de referencia. Codificar la contraseña para URL si contiene caracteres reservados. |
| `JWT_SECRET` | Secreto propio del backend. Los datos de autenticación y de PostgreSQL se configuran en el servidor. |

```bash
docker compose --env-file deploy/production.env -f deploy/compose.yml up -d --build
docker compose --env-file deploy/production.env -f deploy/compose.yml ps
```

El volumen de PostgreSQL se inicializa con `backend/schema.sql` cuando se crea por primera vez. Para una base existente, aplicar el esquema o las migraciones antes de arrancar la API y conservar el volumen al actualizar. La cuenta demo solo se siembra en desarrollo. Para las comprobaciones públicas, crear una cuenta de prueba mediante el registro de la API y eliminar los datos de las pruebas al terminar.

Si se utiliza otro alojamiento, compilar Ionic con `VITE_API_BASE_URL=https://dominio-de-la-api/api npm run build` y publicar `frontend-ionic/dist`. Configurar el fallback de Vue Router a `index.html` para rutas de la app. Servir el manifiesto y el Service Worker como archivos y revalidar el HTML y el Service Worker. Si frontend y API están en orígenes distintos, configurar `FRONTEND_ORIGIN` en Express con el origen exacto del frontend. La consulta de salud usa el mismo host de la API y la ruta `/health`.

Para incluir enlaces a fichas al compartir, establecer `VITE_PUBLIC_APP_ORIGIN` con el origen HTTPS público del frontend en el build. Docker Compose lo toma de `PWA_ORIGIN`. Con la variable vacía se comparte texto.

## Instalación

- **Android con Chrome**. Abrir la URL HTTPS, dejar que termine la primera carga y elegir **Instalar aplicación** en el menú, o seguir el aviso del navegador si aparece. Abrir **Debates** desde el icono de inicio. [Instalación en Chrome para Android](https://support.google.com/chrome/answer/9658361?co=GENIE.Platform%3DAndroid)
- **iOS con Safari**. Abrir la URL HTTPS, usar el menú de compartir y elegir **Añadir a pantalla de inicio**. Activar **Abrir como app web** si Safari ofrece esa opción. Abrir la app desde su icono. [Instalación en Safari para iPhone](https://support.apple.com/en-az/guide/iphone/iphea86e5236/26/ios/26)

Después de la primera carga completa, apagar la conexión y abrir la app desde el icono. La interfaz puede arrancar con los archivos del precache. Los datos de la API y las escrituras requieren conexión. Al recuperarla, usar **Reintentar** en la pantalla afectada. Si una escritura perdió su respuesta, comprobar el recurso antes de volver a enviarla.

## Publicación de una actualización

Publicar el build completo y comprobar una ruta interna desde una sesión nueva. Tras detectar un Service Worker nuevo, la app informa de la versión disponible. Guardar o descartar los cambios de los formularios y pulsar **Actualizar** para activar la versión y recargar. **Más tarde** conserva la versión abierta durante esa visita. Comprobar el arranque en línea y sin conexión tras la actualización.

## Validación reproducible

```bash
cd frontend-ionic
npm run lint
VITE_API_BASE_URL=https://debates.example.org/api npm run build
npm run test:unit
npm run test:e2e
npm run test:e2e:real
npm run test:e2e:pwa
```

`test:e2e:pwa` arranca un Express aislado con la base en memoria y prueba dos builds consecutivos en Chromium. Usa el puerto 8223 para la PWA y el 4403 para Express. Para la regresión general, ejecutar también `npm test` en `backend`, y `npm test` y `npm run build` en `frontend-vue`.

## Resultados del 18 de diciembre de 2026

| Comprobación | Resultado |
|---|---|
| Build de producción Ionic y arranque de los tres servicios | Correctos. Caddy sirvió el build de Ionic y el backend inició contra PostgreSQL. |
| HTTPS local con CA de Caddy | La ruta directa `/tabs/debates` devolvió el HTML de la SPA. `/manifest.webmanifest` y `/sw.js` se sirvieron con sus tipos de contenido. Una ruta API inexistente y un archivo estático inexistente devolvieron 404. |
| Chromium sobre el despliegue local | Chromium detectó el manifiesto sin errores de instalabilidad. Con el Service Worker activo y la red deshabilitada en el navegador, volvió a abrir la ruta de Debates. |
| Autenticación y persistencia sobre HTTPS local | Se registró una cuenta de prueba, se inició sesión y se creó una obra. Tras reiniciar Express, la consulta devolvió la misma obra. Se editó y eliminó, y una consulta posterior devolvió 404. |
| Configuración de producción | Ionic rechazó una URL de API vacía, HTTP y localhost. El bundle publicado localmente contenía la URL HTTPS configurada y excluía el correo demo, el secreto predeterminado y la URL de localhost. Las pruebas del backend verificaron el rechazo de la base ausente y del secreto JWT predeterminado. |
| Backend | 97 pruebas correctas. |
| Ionic | 87 pruebas unitarias, 17 E2E con peticiones interceptadas y comprobaciones de lint y tipado correctas. |
| Playwright sobre el build PWA | Tres recorridos correctos en Chromium. Se verificaron el manifiesto, los iconos, la reapertura offline de dos rutas, el reintento, la caché estática sin respuestas de la API, el guardado explícito tras recuperar la red y el aplazamiento y la activación de una actualización. |
| Playwright contra Express | Diez recorridos correctos en la suite completa. El recorrido restante, de publicación y permisos de borrado de debates, pasó al repetirlo de forma aislada tras un error de red de Chromium al cargar un módulo de Vite. |
| Vue anterior | 62 pruebas correctas y build completado. |
| URL pública y certificado público | Pendientes de un servidor y un dominio. La prueba HTTPS se hizo en el equipo de desarrollo usando una CA local. |
| Instalación en Android o iOS físico | Pendiente de acceso a un dispositivo. |
