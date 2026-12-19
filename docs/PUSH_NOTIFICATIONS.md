# Notificaciones Web Push

## Funcionamiento

La ficha de un debate muestra sus comentarios públicos y permite publicar y seguir el debate con una sesión iniciada. El seguimiento se guarda en `debate_subscriptions`. El control **Notificaciones push** de Cuenta vincula únicamente el navegador actual y requiere una pulsación para pedir permiso.

Al publicar un comentario, Express conserva las notificaciones internas de la iteración 06. El transporte Web Push envía a los dispositivos habilitados de los seguidores, excluido el autor. Cada entrega puede fallar de forma independiente. Las respuestas `404` y `410` del proveedor eliminan el registro caducado. Las bajas usan el usuario autenticado y el endpoint actual, dejando activos sus otros dispositivos. Si se cierra sesión sin red, la aplicación cancela localmente la suscripción cuando el navegador lo permite.

El mismo Service Worker de la PWA conserva el precache y la actualización por confirmación. También recibe los eventos push y muestra una notificación con el nombre de la app y un aviso de comentario nuevo. Al pulsarla, abre o enfoca la ficha. Las notificaciones llevan el identificador público del debate. El texto del comentario se obtiene desde Express al abrirlo. El APK Android conserva los comentarios y el seguimiento.

## Configuración

1. Desde `backend`, instalar dependencias y generar las claves con `npx web-push generate-vapid-keys`. Guardar la clave privada en el entorno de Express.
2. Configurar las variables. Para Docker Compose, añadirlas al archivo privado `deploy/production.env`.

| Variable | Contenido |
|---|---|
| `VAPID_SUBJECT` | Contacto del servidor en formato `mailto:` o HTTPS. |
| `VAPID_PUBLIC_KEY` | Clave pública VAPID. Express la entrega al navegador autenticado. |
| `VAPID_PRIVATE_KEY` | Clave privada VAPID, de uso exclusivo del backend. |

3. En una base nueva, `backend/schema.sql` crea las tablas. Para una base ya provisionada, aplicar la migración desde la raíz con `psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f backend/migrations/025_web_push.sql`. La migración puede volver a ejecutarse.
4. Publicar el build PWA y asegurarse de que el Service Worker se sirve desde el origen HTTPS de la app. Para ensayos locales se puede usar un build servido en loopback. Web Push depende del soporte y los permisos del navegador. La configuración admite los endpoints de Google, Mozilla, Apple y Microsoft. Con VAPID sin configurar sigue disponible el flujo de comentarios y seguimiento.

El registro push se guarda por endpoint en PostgreSQL. Volver a registrar el mismo navegador actualiza su vínculo. Una rotación VAPID requiere volver a activar los navegadores con la nueva clave.

Para reproducir el ensayo local, arrancar Express con VAPID configurado en el puerto 4000 y ejecutar desde `frontend-ionic`.

```bash
VITE_API_BASE_URL=http://127.0.0.1:4000/api npm run build -- --mode pwa-test
npm run preview -- --host 127.0.0.1
```

Abrir `http://127.0.0.1:4173` y usar dos cuentas de prueba creadas mediante `POST /api/auth/register`. El modo `pwa-test` sirve el Service Worker en loopback. El build público usa `npm run build` con la URL HTTPS de la API configurada.

## Rutas usadas

| Operación | Ruta |
|---|---|
| Leer el debate y sus comentarios | `GET /api/debates/:id` |
| Publicar un comentario autenticado | `POST /api/debates/:id/comments` |
| Consultar, seguir o dejar de seguir | `GET`, `PUT` o `DELETE /api/debates/:id/subscription` |
| Consultar la clave pública | `GET /api/push/config` |
| Registrar, comprobar o desvincular el endpoint actual | `PUT /api/push/subscription`, `POST /api/push/subscription/status` o `DELETE /api/push/subscription` |

## Validación reproducible

1. Abrir la PWA en un navegador compatible e iniciar sesión con una cuenta de prueba. En Cuenta, pulsar **Activar notificaciones push** y conceder el permiso.
2. Seguir un debate desde su ficha. Dejar la PWA en segundo plano y publicar un comentario como una segunda cuenta.
3. Verificar que la primera cuenta recibe la notificación. Pulsarla y comprobar que abre la ficha correspondiente. Cerrar sesión y comprobar la baja del navegador actual.
4. En un móvil físico, repetir el recorrido tras instalar la PWA desde su origen público HTTPS. En iOS, abrir la PWA desde la pantalla de inicio antes de solicitar el permiso. [Web Push según WebKit](https://webkit.org/blog/13878/web-push-for-web-apps-on-ios-and-ipados/)

## Resultados del 18 de diciembre de 2026

| Comprobación | Resultado |
|---|---|
| Chrome con proveedor Web Push real | Chrome 158 en Linux, en un perfil temporal y un origen de loopback. Una cuenta activó las notificaciones desde Cuenta y siguió un debate. Con otra pestaña en primer plano, una segunda cuenta publicó un comentario y Chrome recibió la notificación, verificada con `getNotifications()` del Service Worker. El cierre de sesión retiró la suscripción del navegador. |
| Express | 99 pruebas correctas. Incluyen registro y baja por navegador, propiedad, exclusión del autor y de otros usuarios y limpieza de endpoints caducados. |
| PostgreSQL 16 | La migración se aplicó dos veces sobre el esquema anterior y pasaron las dos pruebas de Web Push contra PostgreSQL. En un ensayo aparte, una suscripción siguió activa tras reiniciar Express y se pudo eliminar después. |
| Ionic y Vue contra Express | 12 recorridos correctos. El recorrido añadido usó dos cuentas, verificó la lectura pública, el seguimiento persistente, el comentario y la notificación interna. |
| Ionic y PWA | 107 pruebas unitarias, 18 E2E con peticiones controladas y 4 E2E en la PWA. La suite PWA validó el evento push, el clic, el arranque offline, las exclusiones de caché y la actualización. Pasaron lint, tipado y la compilación web de producción. |
| Vue y Android | 62 pruebas y build de Vue correctos. El build de Ionic para Android se sincronizó con Capacitor y Gradle generó el APK de depuración sin Service Worker. |
| PWA instalada en un móvil físico | Pendiente del despliegue público HTTPS. |

## Evidencia posterior en iPhone

En el [vídeo de Web Push](evidence/iphone/notifiaciones-push.mp4), la PWA pública instalada en un iPhone físico muestra las notificaciones activadas y un debate seguido. Con la app en segundo plano, aparece el aviso en la pantalla de inicio. Al tocarlo se abre la ficha, donde se ve el nuevo comentario de otra cuenta. El vídeo corresponde a la versión pública anterior a la revisión final y registra el lado receptor. La denegación del permiso y la desvinculación tras cerrar sesión quedan fuera de ese recorrido grabado. [Informe de la revisión](E2E_TEST_RUN_IONIC.md#revisión-final-de-la-entrega-móvil)
