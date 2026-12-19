# Iteración 23 - PWA instalable y despliegue

## SPEC

### Objetivo

Convertir el frontend móvil desarrollado con Ionic Vue en una Progressive Web App (PWA), permitiendo su instalación en dispositivos móviles, su acceso mediante una URL pública HTTPS y un comportamiento controlado ante la pérdida de conexión.

### Requisitos

- Debe integrarse el soporte PWA en el frontend Ionic mediante una solución compatible con Vite.
- La aplicación debe disponer de un manifiesto web que defina su nombre, nombre abreviado, descripción, colores, iconos, URL de inicio y modo de visualización standalone.
- Deben incluirse iconos en resoluciones adecuadas para la instalación en dispositivos móviles.
- La identidad visual de la PWA debe corresponder con Debates de Ficción.
- Debe registrarse un Service Worker que gestione la caché de los recursos estáticos necesarios para cargar la aplicación.
- La aplicación debe poder iniciarse sin conexión después de haber sido cargada previamente.
- Cuando no exista conexión con el backend, debe mostrarse un mensaje informativo y ofrecerse la posibilidad de reintentar las operaciones.
- No deben almacenarse en la caché del Service Worker las credenciales ni las respuestas privadas o autenticadas de la API.
- Las operaciones de escritura deben requerir conexión con el backend, evitando simular cambios que no hayan sido guardados.
- Debe gestionarse la actualización del Service Worker cuando se publique una nueva versión de la aplicación.
- Debe configurarse un entorno de producción mediante variables de entorno, evitando referencias a localhost en la aplicación desplegada.
- El frontend y el backend deben estar disponibles mediante conexiones HTTPS compatibles entre sí.
- Debe configurarse el servidor de producción para permitir el acceso directo a las rutas de la aplicación Vue Router.
- El backend desplegado debe utilizar almacenamiento persistente para evitar la pérdida de datos al reiniciarse.
- Las credenciales y secretos del backend no deben incluirse en el código fuente ni en los archivos compilados del frontend.
- Debe comprobarse la configuración de autenticación y eliminarse el uso de secretos predeterminados en producción.
- La PWA debe permitir realizar las funcionalidades desarrolladas en las iteraciones anteriores utilizando el backend real.
- Debe comprobarse la instalación y ejecución de la PWA en un dispositivo móvil real.
- Debe documentarse el procedimiento de instalación en Android y en iOS.
- Deben verificarse el manifiesto, el Service Worker, la instalación, la actualización y el comportamiento sin conexión.
- Deben mantenerse las comprobaciones de lint, tipado, compilación y pruebas de las iteraciones anteriores.
- Debe crearse el documento docs/PWA_DEPLOYMENT.md con las instrucciones de configuración, despliegue, instalación y actualización.
- Debe incorporarse la URL pública de la aplicación al README.md.
- Deben registrarse los resultados reales de las pruebas y las evidencias del despliegue y de la instalación.

### Fuera de alcance

- Generación de aplicaciones nativas mediante Capacitor.
- Integración de APIs nativas del dispositivo.
- Notificaciones push.
- Sincronización de operaciones realizadas sin conexión.
- Almacenamiento completo del catálogo para su consulta offline.
- Publicación en Google Play o App Store.

---

## PLAN

1. **Integrar la PWA en la compilación de Ionic**
   - Integrar `vite-plugin-pwa` en `frontend-ionic/vite.config.ts`, comprobando la compatibilidad con las versiones de Vite y del plugin legacy del repositorio. Registrar el Service Worker en el build distribuible y dejar el servidor de desarrollo habitual libre de ese registro.
   - Generar un manifiesto de Debates de Ficción con nombre, nombre abreviado, descripción, colores del tema y de fondo, `start_url` dentro de `scope` y `display: standalone`. Preparar iconos PNG de 192 y 512 px, una variante maskable y un icono para la pantalla de inicio de iOS, con la identidad visual de la aplicación.
   - Usar `generateSW` de Workbox para precachear el HTML de entrada, los recursos de Vite, los iconos y las fuentes locales necesarias. Verificar que se incluyen los archivos que Ionic carga bajo demanda. [Documentación de Workbox en Vite PWA](https://vite-pwa-org.netlify.app/workbox/generate-sw.html)

2. **Controlar la pérdida de conexión y las actualizaciones**
   - Configurar el fallback a `index.html` para las navegaciones de Vue Router y excluir `/api`, `/health` y los archivos estáticos de ese fallback. Reservar la caché del Service Worker a recursos estáticos. Las peticiones de API, incluidas las lecturas autenticadas y las escrituras, dependerán de la red. Evitar la caché HTTP compartida de las respuestas de autenticación y datos privados.
   - Reutilizar el cliente Axios, las guardias y los estados de carga y error de Ionic. Distinguir una caída de red o del servidor de un `401` real al recuperar la sesión. Permitir abrir la interfaz con una sesión pendiente de comprobar y revalidarla al recuperar conexión. Mantener el comportamiento vigente ante un `401`, limpiar la sesión y volver a solicitar las credenciales cuando corresponda.
   - Mostrar un aviso de desconexión o indisponibilidad y ofrecer reintentos de lectura. Para las escrituras, conservar los datos introducidos, confirmar el éxito solo tras la respuesta del backend y dejar el reintento al usuario. Si se perdió la respuesta tras enviar una escritura, comprobar el estado del recurso antes de repetirla.
   - Avisar cuando una versión nueva esté lista. Activarla y recargar tras la aceptación del usuario, evitando interrumpir formularios con cambios pendientes. Limpiar las cachés obsoletas de la PWA al activar la versión nueva. [Actualización con aviso en Vite PWA](https://vite-pwa-org.netlify.app/guide/prompt-for-update.html)

3. **Preparar producción y desplegar**
   - Configurar en el build `VITE_API_BASE_URL` con la URL pública HTTPS de la API. Mantener el fallback de localhost para desarrollo y hacer que una compilación destinada a producción falle si falta la URL pública o apunta a localhost o HTTP. Mantener las variables privadas exclusivamente en el entorno del backend.
   - Desplegar `frontend-ionic/dist` en un alojamiento HTTPS con fallback de rutas de la SPA a `index.html`. Servir el manifiesto y el Service Worker como archivos reales, y configurar revalidación para el HTML y el Service Worker. Mantener caché de larga duración para recursos con hash. Verificar que las rutas de API, salud y recursos inexistentes reciben sus propias respuestas.
   - Desplegar Express por HTTPS, directamente o mediante el proxy del alojamiento. Configurar el origen del frontend en CORS cuando se usen orígenes distintos. Conectar PostgreSQL persistente mediante `DATABASE_URL`, aplicar `backend/schema.sql` o las migraciones necesarias y comprobar la persistencia tras reiniciar Express.
   - Exigir un `JWT_SECRET` propio en producción y rechazar la configuración de desarrollo como alternativa. Impedir el arranque en memoria en producción, desactivar la siembra automática de la cuenta demo y excluir sus datos de acceso del build público. Provisionar una cuenta de prueba específica para validar el despliegue.

4. **Validar la instalación y documentar el resultado**
   - Probar la compilación con el Service Worker activo y ejecutar los recorridos con el backend real desde la URL pública. Verificar autenticación, cuenta, catálogo y CRUD de obras, y listado, creación y borrado por autoría de debates. Usar datos de prueba identificables y limpiarlos tras el recorrido.
   - Comprobar la instalación y el arranque desde el icono en un móvil real. Probar apertura en modo standalone, arranque sin conexión después de la primera carga, recuperación al volver a conectarse y actualización con dos versiones. Registrar sistema, navegador, versión, pasos, resultados y evidencias. Añadir a la guía las instrucciones para Chrome en Android y Safari en iOS. [Instalación en Chrome para Android](https://support.google.com/chrome/answer/9658361?co=GENIE.Platform%3DAndroid) · [Instalación en Safari para iPhone](https://support.apple.com/en-az/guide/iphone/iphea86e5236/26/ios/26)
   - Crear `docs/PWA_DEPLOYMENT.md` con variables, preparación de PostgreSQL, configuración HTTPS, despliegue, instalación, actualización y resultados. Incorporar al `README.md` la URL pública una vez comprobada. Registrar las pruebas realmente ejecutadas y marcar las pendientes, incluida la instalación si falta un dispositivo.

### Decisiones relevantes

- La PWA podrá abrir la interfaz sin red después de la primera carga. Los datos del catálogo, el detalle, la sesión y las escrituras se obtendrán del backend.
- Usar actualización con aviso y activación confirmada por el usuario para proteger los formularios en curso. [Guía de actualización de Vite PWA](https://vite-pwa-org.netlify.app/guide/prompt-for-update.html)
- Validar el despliegue sobre PostgreSQL persistente. Mantener la base en memoria para el entorno local y las pruebas actuales.

### Riesgos y dudas

- La sesión se limpia actualmente si falla la comprobación de perfil. Revisar ese recorrido para que una caída temporal permita arrancar y revalidar más tarde.
- Un fallback de SPA demasiado amplio puede devolver HTML para la API o para el Service Worker. Comprobar las rutas directas, el contenido devuelto y los tipos MIME en el alojamiento público.
- Si el alojamiento retiene el HTML o elimina antes de tiempo los recursos de la versión anterior, una actualización puede dejar pantallas sin cargar. Verificar el refresco del Service Worker y la navegación con dos builds consecutivos.
- Las pruebas de navegador automatizadas permiten verificar el Service Worker y el arranque offline. La instalación y el arranque desde el icono del sistema requieren evidencia en un móvil real.

---

## TEST_PLAN

### Pruebas automáticas previstas

| Origen / Archivo | Caso | Resultado esperado |
|---|---|---|
| Nueva · Comprobación del build Ionic | Manifiesto e iconos publicados | El HTML enlaza el manifiesto. El JSON contiene la identidad, los colores, el modo standalone y una URL de inicio dentro del alcance. Los iconos estándar y maskable existen y tienen las dimensiones declaradas. |
| Nueva · Pruebas de configuración de Ionic y del backend | Variables de entorno de producción ausentes o incorrectas | El build público rechaza una API ausente, HTTP o localhost. Express rechaza el secreto predeterminado y una base sin configurar cuando está en producción. La configuración de desarrollo sigue funcionando. |
| Nueva · Inspección del artefacto de producción | URL pública, configuración cliente y archivos publicados | El build utiliza la API HTTPS configurada. El manifiesto y el Service Worker son accesibles con el tipo de contenido correcto. Los secretos de prueba y de backend quedan fuera del bundle. |
| Nueva · Playwright sobre el build PWA | Primera carga, control del Service Worker y reapertura sin red | Tras instalar el Service Worker y completar el precache, la interfaz abre en el mismo contexto sin conexión desde la URL de inicio y desde una ruta interna. |
| Nueva · Playwright sobre el build PWA | API privada, credenciales y aislamiento de caché | Tras iniciar sesión y consultar la API real, Cache Storage contiene recursos estáticos. Las peticiones de autenticación y las respuestas privadas siguen dependiendo de la red, incluso tras cerrar sesión o cambiar de cuenta. |
| Nueva · Playwright sobre el build PWA | Backend inaccesible, revalidación y reintento | La interfaz explica el fallo y permite reintentar. Una caída de red no se trata como sesión caducada. Al volver la conexión se revalida el perfil, y un `401` real limpia la sesión. |
| Nueva · Playwright sobre el build PWA | Escritura con la red cortada y posterior recuperación | Se conservan los campos y no se muestra éxito ni se modifica el estado como si el servidor hubiera guardado. La vuelta de la red no reenvía la petición. El reintento explícito recibe confirmación del backend. |
| Nueva · Playwright sobre dos builds servidos bajo el mismo origen | Publicación de nueva versión, aplazamiento y activación | La aplicación avisa de la versión disponible y conserva la vista al aplazarla. Tras confirmar, recarga la versión nueva y retira el precache obsoleto. |
| Nueva · Comprobación HTTP de la URL pública | Navegación directa, TLS y conexión con Express | Una ruta interna funciona desde una sesión nueva. `/api` y `/health` devuelven las respuestas de Express. Las llamadas funcionan por HTTPS, con el origen permitido cuando corresponda. |
| Nueva · Verificación del backend desplegado | Persistencia tras reiniciar Express | Un registro creado mediante la API sigue disponible tras reiniciar el proceso con la misma base PostgreSQL. Se elimina el dato temporal al concluir la prueba. |
| Existente ampliada · Playwright contra Express | Regresión de Ionic y Vue anterior | Pasan los recorridos de autenticación, obras y debates. Ionic se verifica además contra la URL pública con el build de producción y la API real disponible. |
| Existentes · Backend, Ionic y Vue | Suites unitarias y de integración, lint, tipado y compilación | Pasan las suites existentes, las comprobaciones estáticas de Ionic y los builds de Ionic y Vue. |

### Tests automáticos previstos

- **Playwright sobre el build PWA**. Añadir una suite diferenciada de las suites de desarrollo. Comprobar manifiesto, precache, arranque offline, exclusión de la API de la caché, reintentos, escrituras y actualización con dos builds sucesivos.
- **Configuración y despliegue**. Probar fallos de configuración de producción, comprobar el contenido del build y ejecutar verificaciones HTTP y de persistencia contra el despliegue real.
- **Regresión**. Ejecutar `npm test` en `backend`, `npm test` y `npm run build` en `frontend-vue`, y `npm run lint`, `npm run build`, `npm run test:unit`, `npm run test:e2e` y `npm run test:e2e:real` en `frontend-ionic`.
- **Registro de ejecución**. Llevar a `docs/PWA_DEPLOYMENT.md` los resultados de las pruebas automáticas y de la revisión manual descrita en el `PLAN`.

---

## AI_LOG

### Herramienta usada

- Codex, asistente de desarrollo.

### Uso realizado

- Completar el plan de implementación y el plan de pruebas a partir de la especificación.
- Integrar el manifiesto, los iconos y el Service Worker de la PWA. Añadir los avisos de red y actualización y proteger los formularios con cambios pendientes.
- Preparar el despliegue de referencia con Caddy, Express y PostgreSQL. Revisar la configuración de producción y comprobar el acceso por HTTPS con CA local.
- Añadir una suite Playwright sobre el build y registrar la validación y los pasos de instalación.

### Prompts importantes

- «ya tienes el archivo de la iteración 23 con las specs, completa el plan y el test_plan».
- «vale, pues implementa».

### Resultado

- Ionic dispone de arranque sin conexión tras la primera carga. Los recursos de la API se consultan en red. La actualización requiere confirmación.
- La configuración de producción exige una API HTTPS, un secreto JWT propio y una base PostgreSQL. El despliegue local usa un único origen y conserva las obras al reiniciar Express.
- La guía recoge resultados y pendientes. La publicación y la URL del README requieren un servidor y un dominio. La instalación física requiere acceso a un dispositivo. [Guía de despliegue y validación](../PWA_DEPLOYMENT.md)

### Decisión del estudiante

- El estudiante autorizó implementar la iteración y fijó los dos apartados del `TEST_PLAN`.

### Correcciones manuales

- Codex activó la toma de control del Service Worker en la primera instalación para que esa misma visita pueda reabrirse sin conexión.
- Codex vinculó la recarga al cambio efectivo de Service Worker tras la confirmación. La prueba inicial detectó que aceptar la actualización durante la primera visita podía activar el worker sin recargar la página.
- Codex configuró una imagen de producción que excluye las credenciales demo del frontend y separó las pruebas de la PWA de las suites ejecutadas con Vite en desarrollo.

---

## COMMITS RELACIONADOS

- "93d8b6d5849d72588c3ace6876e4d0ab536703a5"
- `c59d318` y `383c9b5` (configuración posterior del despliegue existente en EasyPanel).

## Revisión posterior al desarrollo

La suite de PWA comprueba que la entrada de invitado abre Login con red o desde el precache y verifica la recuperación del listado al reconectar. El vídeo del iPhone físico muestra el arranque de la PWA instalada, el aviso al perder la red y la recuperación del catálogo en la versión pública anterior a la revisión final. [Evidencias de la PWA](../PWA_DEPLOYMENT.md#evidencias-posteriores-al-despliegue)
