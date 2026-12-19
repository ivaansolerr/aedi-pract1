# Despliegue e instalación de Debates de Ficción

## Configuración de producción

Para el VPS con Traefik y dominio DuckDNS, seguir la [guía de EasyPanel](EASYPANEL_DEPLOYMENT.md).

El [Compose autónomo](../deploy/compose.yml) es la variante para un servidor donde Caddy puede atender directamente los puertos 80 y 443. Copiar `deploy/production.env.example` a `deploy/production.env`, establecer dominio y release, y generar valores distintos para `POSTGRES_PASSWORD`, `POSTGRES_APP_PASSWORD` y `JWT_SECRET` con `openssl rand -hex 32`. La URL PostgreSQL interna y el origen público se construyen en Compose. `PWA_ORIGIN` permite cambiar el origen explícitamente para las comprobaciones locales.

```bash
docker compose --env-file deploy/production.env -f deploy/compose.yml config --quiet
docker compose --env-file deploy/production.env -f deploy/compose.yml up -d --build --wait
```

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

## Evidencias posteriores al despliegue

El [vídeo en iPhone físico](evidence/iphone/pwa-sin-conexion.mp4) muestra la [PWA pública](https://debatesficcion.duckdns.org/) abierta desde el icono de inicio. Con la app abierta, el modo avión provoca el aviso de desconexión y el mensaje de error del catálogo. Tras restablecer la red, el catálogo vuelve a funcionar. Esta prueba manual corresponde a la versión publicada anterior. El arranque en frío sin conexión de la revisión final se comprobó en Chromium. [Informe de la revisión](E2E_TEST_RUN_IONIC.md#revisión-final-de-la-entrega-móvil)
