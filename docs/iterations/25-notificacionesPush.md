# Iteración 25 - Notificaciones push y suscripciones a debates

## SPEC

### Objetivo

Implementar un sistema de notificaciones Web Push integrado con la PWA de Debates de Ficción, permitiendo a los usuarios suscribirse a debates y recibir notificaciones cuando otros usuarios publiquen nuevos comentarios, reutilizando el sistema de notificaciones existente en el backend.

### Requisitos

- Cualquier visitante o usuario autenticado debe poder consultar los comentarios de un debate desde su ficha de detalle.
- Un usuario autenticado debe poder publicar comentarios mediante POST /api/debates/:id/comments.
- El formulario de comentarios debe validar que el contenido no esté vacío y evitar envíos duplicados.
- Los usuarios autenticados deben poder suscribirse y desuscribirse de debates.
- La interfaz debe mostrar el estado real de la suscripción del usuario a cada debate.
- Debe reutilizarse el sistema de suscripciones y notificaciones desarrollado en la iteración 06.
- Debe incorporarse una opción para activar y desactivar las notificaciones push desde la pestaña Cuenta.
- El permiso de notificaciones debe solicitarse únicamente como consecuencia de una acción explícita del usuario.
- La aplicación debe informar al usuario cuando las notificaciones no estén disponibles o los permisos hayan sido denegados.
- Debe utilizarse Web Push mediante Push API, Notifications API y el Service Worker desarrollado en la iteración 23.
- Debe configurarse un sistema de claves VAPID para identificar al servidor de notificaciones.
- La clave privada VAPID debe mantenerse exclusivamente en el backend mediante variables de entorno.
- Debe ampliarse el backend para registrar y eliminar las suscripciones push asociadas a usuarios autenticados.
- Las suscripciones push deben almacenarse de forma persistente en PostgreSQL.
- Un usuario debe poder recibir notificaciones en varios dispositivos sin generar suscripciones duplicadas.
- Al publicarse un comentario, el backend debe enviar una notificación push a los usuarios suscritos al debate que tengan las notificaciones activadas.
- El autor del comentario no debe recibir una notificación de su propia publicación.
- Los usuarios no suscritos al debate no deben recibir notificaciones relacionadas con él.
- El fallo en el envío de una notificación push no debe provocar que falle la publicación del comentario.
- Deben detectarse y eliminarse las suscripciones push que hayan dejado de ser válidas.
- El Service Worker debe gestionar los eventos push y mostrar notificaciones incluso cuando la aplicación no esté en primer plano.
- Al pulsar una notificación debe abrirse la ficha del debate correspondiente.
- Al cerrar sesión debe desvincularse la suscripción push del dispositivo respecto a la cuenta actual, evitando afectar a otros dispositivos del usuario.
- Debe mantenerse el funcionamiento de la aplicación cuando el usuario no conceda permisos de notificaciones.
- Debe mantenerse la compatibilidad con el frontend web anterior y la aplicación nativa Android.
- Deben implementarse pruebas unitarias, de integración y E2E para los comentarios, las suscripciones, los permisos, el envío y la recepción de notificaciones.
- Debe realizarse una prueba real utilizando dos usuarios distintos y comprobando la recepción de una notificación push en un navegador compatible.
- Tras el despliegue público debe verificarse la recepción de notificaciones en la PWA instalada en un dispositivo móvil físico.
- Deben mantenerse las comprobaciones de lint, tipado, compilación y pruebas de las iteraciones anteriores.
- Debe crearse el documento docs/PUSH_NOTIFICATIONS.md con la arquitectura, configuración, funcionamiento y procedimiento de validación.
- Deben actualizarse README.md, ARCHITECTURE.md y AI_SUMMARY.md.
- Deben registrarse los resultados reales de las pruebas, dejando expresamente pendientes las que requieran el despliegue público.

### Fuera de alcance

- Notificaciones mediante correo electrónico o SMS.
- Notificaciones push nativas mediante Firebase Cloud Messaging o APNs.
- Mensajería privada entre usuarios.
- Notificaciones programadas.
- Notificaciones por menciones.
- Edición y eliminación de comentarios.
- Publicación en Google Play o App Store.

---

## PLAN

1. **Mostrar comentarios y gestionar el seguimiento de cada debate**
   - Usar los comentarios incluidos en `GET /api/debates/:id` para mostrar el listado público, su estado vacío y los errores de carga. Añadir a la ficha el formulario para usuarios autenticados y publicar mediante `POST /api/debates/:id/comments`. Recortar espacios, bloquear envíos simultáneos y actualizar el listado tras la confirmación de Express. Conservar el borrador ante un fallo y volver a consultar el debate antes de repetir un envío de resultado incierto.
   - Reutilizar `debate_subscriptions` y la lógica de la iteración 06. Añadir una consulta autenticada del estado para el usuario actual y operaciones que establezcan de forma idempotente el estado deseado. Mantener el contrato del `POST /api/debates/:id/subscribe` existente. Mostrar en la ficha el estado confirmado y volver a consultarlo al cambiar de debate o de cuenta.

2. **Registrar y desvincular dispositivos para Web Push**
   - Añadir a PostgreSQL una tabla de suscripciones push con propietario, endpoint y claves de la suscripción. Aplicar una migración a las bases existentes e incluirla en la inicialización de bases nuevas. Usar una restricción única por endpoint y un alta atómica para admitir varios dispositivos por cuenta y resolver cambios de cuenta en un navegador compartido. Exponer operaciones autenticadas de alta, consulta del estado del endpoint actual y baja limitada al propietario.
   - Configurar VAPID mediante variables del backend y publicar solo la clave pública necesaria para que el navegador se suscriba. Mantener la clave privada fuera del frontend y de los registros. Validar formato, tamaño y destino de las suscripciones antes de entregarlas al transporte. Si Web Push queda sin configurar, los comentarios, el seguimiento y las notificaciones internas siguen disponibles.
   - Añadir el control **Notificaciones push** en Cuenta. Comprobar el entorno web, el contexto seguro, el Service Worker activo y la disponibilidad de Push API y Notifications API. Pedir permiso solo al pulsar **Activar** y confirmar el alta con Express antes de mostrar el estado activo. Comunicar permisos denegados, plataformas incompatibles y errores de registro. [PushManager.subscribe en MDN](https://developer.mozilla.org/en-US/docs/Web/API/PushManager/subscribe)
   - Al desactivar o cerrar sesión, desvincular el endpoint de ese navegador mientras la cuenta pueda autenticarse y cancelar la suscripción local. Si falla la red o la sesión ya caducó, intentar la cancelación local e impedir que una sesión posterior active o herede el registro por su cuenta. Cubrir la depuración del registro obsoleto y el cambio de cuenta, preservando los demás dispositivos.

3. **Enviar y recibir notificaciones**
   - Ampliar el flujo que crea las notificaciones internas tras guardar un comentario. Seleccionar seguidores del debate, excluir al autor y enviar una vez a cada endpoint activo de los destinatarios. Mantener el resultado de publicación aunque falle el transporte push. Aislar el fallo por dispositivo, acotar la espera del transporte, eliminar el endpoint si el proveedor devuelve `404` o `410` y conservarlo ante fallos transitorios.
   - Migrar el Service Worker de la iteración 23 a `injectManifest` para integrar `push` y `notificationclick` en el mismo worker. Conservar el precache estático, el arranque offline, las exclusiones de API y salud y la actualización por confirmación. Mostrar una notificación mediante `showNotification()` con un aviso breve y el identificador del debate. Al pulsarla, reutilizar una ventana de la PWA o abrir la ruta interna de la ficha. Validar el identificador y construir la URL a partir del origen de la aplicación. Mantener el build nativo Android sin Service Worker. [Service Worker personalizado en Vite PWA](https://github.com/vite-pwa/vite-plugin-pwa/blob/main/docs/guide/inject-manifest.md)

4. **Validar los recorridos y documentar el resultado**
   - Ejecutar pruebas unitarias, de integración y E2E con un transporte de prueba y eventos reproducibles de navegador. Después, usar dos usuarios distintos en un navegador compatible y un origen seguro, con el proveedor push real. Activar push y seguir el debate como un usuario, poner la PWA en segundo plano, comentar como el otro y comprobar la notificación y la apertura de la ficha. Registrar navegador, origen de prueba y resultado de la entrega.
   - Tras el despliegue público, repetir el recorrido desde una PWA instalada en un móvil físico y registrar sistema, navegador y evidencia de recepción. En iOS, comprobar el flujo desde la app añadida a la pantalla de inicio. Dejar constancia de las comprobaciones que sigan pendientes del despliegue. [Web Push para apps instaladas en iOS y iPadOS](https://webkit.org/blog/13878/web-push-for-web-apps-on-ios-and-ipados/)
   - Crear `docs/PUSH_NOTIFICATIONS.md` con arquitectura, configuración VAPID, migración, funcionamiento, procedimiento de validación y resultados reales. Actualizar `README.md`, `docs/ARCHITECTURE.md` y `docs/AI_SUMMARY.md`. Ejecutar la regresión del backend, Ionic, la PWA, Vue y la compilación Android.

### Decisiones relevantes

- Seguir un debate es una preferencia de cuenta. Activar Web Push vincula la cuenta con el navegador actual. La entrega requiere ambas condiciones.
- La notificación visible llevará un aviso breve del nuevo comentario y un enlace interno al debate. El texto del comentario se consulta al abrir la ficha.
- El frontend Vue anterior conserva sus contratos. Los comentarios y el seguimiento funcionan en Android, y el control Web Push se limita al entorno web compatible.

### Riesgos y dudas

- Una suscripción puede caducar, quedar en un dispositivo compartido o asociarse a otra cuenta durante una operación concurrente. Comprobar propiedad y estado actual al registrar, desvincular y eliminar endpoints.
- Una prueba con eventos simulados verifica la lógica del Service Worker y la navegación. La entrega real depende del navegador, de la red, del proveedor push y de los permisos del sistema.

---

## TEST_PLAN

### Pruebas automáticas previstas

| Origen / Archivo | Caso | Resultado esperado |
|---|---|---|
| Nueva · Vitest de la ficha de debate | Lectura, borrador y envío de comentarios | El listado público muestra sus estados. El formulario solo aparece con sesión, rechaza espacios en blanco, bloquea el doble envío y conserva el borrador ante un fallo. El comentario confirmado aparece una sola vez. |
| Existente ampliada · Integración de debates y notificaciones | Contrato de comentarios y seguimiento | La lectura pública y la publicación autenticada siguen funcionando. La consulta de seguimiento devuelve el estado del usuario actual. Repetir un alta o una baja produce el mismo estado y se conserva el comportamiento del endpoint anterior. |
| Nueva · Integración de suscripciones push | Propiedad, validación, registro y persistencia | Las operaciones requieren sesión y validan datos y destino. Dos endpoints de una cuenta se conservan, registrar dos veces el mismo no lo duplica y la baja de un endpoint preserva los restantes. PostgreSQL conserva los registros tras reiniciar Express. |
| Nueva · Integración del envío Web Push | Selección de destinatarios y fallos del transporte | Cada endpoint activo de un seguidor que no sea el autor recibe un envío. Se excluyen autor, no seguidores y endpoints desactivados. Un fallo preserva la publicación y las notificaciones internas. Solo se eliminan registros que el proveedor identifica como caducados. |
| Nueva · Vitest de Cuenta y del servicio Web Push | Permiso, disponibilidad y sincronización | Al montar la vista no se pide permiso. Activar solicita permiso cuando procede, maneja la denegación y confirma el estado con Express. Con una API ausente o un error de red se muestra el aviso correspondiente. |
| Nueva · Vitest y Playwright para cierre de sesión | Desvinculación por navegador y cambio de cuenta | El cierre de sesión intenta retirar el endpoint actual antes de descartar la sesión y mantiene los otros dispositivos. Si falla la red, se intenta cancelar localmente. Una cuenta nueva no hereda ni reactiva el estado anterior. |
| Nueva · Pruebas del Service Worker y Playwright PWA | Evento push y clic en segundo plano | Un evento de prueba muestra la notificación con el contenido previsto. El clic abre o enfoca la ruta interna del debate. Un identificador inválido o una URL externa se descartan. |
| Existentes ampliadas · Backend, Ionic, PWA, Vue y Android | Regresión de contratos, builds y caché | Pasan lint, tipado, compilaciones y suites existentes. La PWA conserva precache, arranque offline, exclusión de la API y actualización por confirmación. El build Android sigue funcionando y no empaqueta el Service Worker. |

### Tests automáticos previstos

- **Vitest**. Cubrir el formulario de comentarios, el seguimiento, la interacción explícita con permisos, los estados de Cuenta y la desvinculación del navegador.
- **Integración de Express**. Probar los contratos autenticados y los casos de concurrencia con un transporte Web Push controlado. Verificar la migración y la persistencia también sobre PostgreSQL.
- **Playwright**. Usar dos cuentas contra Express para comprobar comentarios, seguimiento, activación y baja. Inyectar un evento push en el build PWA para comprobar la recepción y el clic. Ejecutar `npm run test:e2e`, `npm run test:e2e:real` y `npm run test:e2e:pwa`.
- **Regresión y registro**. Ejecutar lint, tipado, tests y builds de los proyectos afectados, incluida la compilación Android. Registrar en `docs/PUSH_NOTIFICATIONS.md` los resultados automáticos y el recorrido real descrito en el `PLAN`.

---

## AI_LOG

### Herramienta usada

- Codex, asistente de desarrollo.

### Uso realizado

- Redactar el plan y el plan de pruebas a partir de la especificación e implementar comentarios, seguimiento, registro de dispositivos y transporte Web Push.
- Conservar el Service Worker de la PWA mediante un build personalizado y comprobar sus eventos de notificación, la caché y la actualización.
- Validar un envío real en Chrome con dos cuentas y documentar el proceso y los resultados.

### Prompts importantes

- «ya están las specs de la iteración 25, haz el plan y el test_plan».
- «implementa».

### Resultado

- Ionic permite consultar y publicar comentarios, seguir debates y gestionar las notificaciones del navegador desde Cuenta.
- Chrome recibió una notificación Web Push real tras comentar con otra cuenta. La validación en una PWA instalada en un móvil físico queda pendiente del despliegue público. [Guía y resultados](../PUSH_NOTIFICATIONS.md)

### Decisión del estudiante

- El estudiante autorizó la implementación y mantuvo la estructura de dos apartados para el plan de pruebas.

### Correcciones manuales

- Se preservó el endpoint de seguimiento de la iteración 06 y se añadieron operaciones idempotentes para Ionic.
- Se aisló el envío push tras guardar el comentario y se distinguieron los fallos transitorios de las bajas definitivas que devuelve el proveedor.

---

## COMMITS RELACIONADOS

- "575d6520b5d06d136a228c916b68066270e65df9"

## Revisión posterior al desarrollo

El cierre desde Obras reutiliza la baja de Web Push del store de autenticación. La prueba PWA conserva la comprobación del evento push y de la apertura del debate desde la notificación. El vídeo del iPhone físico muestra la recepción en segundo plano y la apertura del debate en la versión pública anterior a la revisión final. [Evidencia en iPhone](../PUSH_NOTIFICATIONS.md#evidencia-posterior-en-iphone)
