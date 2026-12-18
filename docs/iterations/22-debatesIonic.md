# Iteración 22 - Gestión de debates y navegación por pestañas

## SPEC

### Objetivo

Incorporar la gestión del recurso secundario de debates al frontend móvil Ionic Vue mediante una pestaña independiente, permitiendo consultar, crear y eliminar debates asociados a obras de ficción, reutilizando la lógica del frontend anterior y garantizando las restricciones de autenticación y autoría.

### Requisitos

- Debe incorporarse una nueva pestaña Debates a la navegación principal mediante IonTabs e IonTabBar.
- Cualquier visitante o usuario autenticado debe poder consultar el listado general de debates.
- Los debates deben obtenerse mediante el endpoint GET /api/debates del backend existente.
- Debe reutilizarse el servicio de debates del frontend Vue, adaptándolo a TypeScript y al cliente Axios existente.
- Debe existir un store de debates en Pinia que gestione el listado, la paginación, los filtros, los estados de carga y los errores.
- Cada debate debe mostrar su título, descripción, autor, obra asociada y fecha de publicación.
- El listado debe permitir filtrar los debates por obra mediante el parámetro work_id de la API.
- Debe implementarse paginación incremental mediante IonInfiniteScroll y actualización mediante IonRefresher.
- Desde la ficha de detalle de una obra debe ser posible acceder a sus debates asociados.
- Cada debate debe disponer de una pantalla de detalle accesible mediante una ruta dinámica.
- La información individual del debate debe obtenerse mediante GET /api/debates/:id.
- Un usuario autenticado debe poder crear un debate seleccionando la obra asociada e introduciendo un título y una descripción.
- Desde la ficha de una obra debe ser posible iniciar la creación de un debate con dicha obra preseleccionada.
- El formulario debe validar los campos obligatorios, exigiendo al menos tres caracteres en el título y cinco en la descripción.
- La creación debe realizarse mediante POST /api/works/:workId/debates.
- Un usuario autenticado únicamente debe poder eliminar los debates de los que sea autor.
- La eliminación debe realizarse mediante DELETE /api/debates/:id, respetando las restricciones de autoría del backend.
- Los visitantes no deben visualizar las acciones de creación ni eliminación.
- Antes de eliminar un debate debe solicitarse confirmación mediante IonAlert, advirtiendo de la eliminación de sus recursos asociados.
- Las operaciones de creación y eliminación deben actualizar inmediatamente los datos afectados sin recargar la aplicación.
- Deben mostrarse indicadores de carga, estados vacíos, mensajes de error y notificaciones mediante IonToast cuando corresponda.
- La navegación debe conservar la coherencia entre las pestañas Obras y Debates y respetar sus respectivas pilas de navegación.
- La interfaz debe mantener el diseño móvil y el soporte de modo claro/oscuro establecidos anteriormente.
- Deben implementarse pruebas unitarias, de integración y E2E para el listado, la creación, la eliminación, la navegación y las restricciones de autoría.
- Deben mantenerse las comprobaciones de lint, tipado, compilación y pruebas de las iteraciones anteriores.
- Debe actualizarse la documentación de arquitectura y validación del frontend móvil.

### Fuera de alcance

- Edición de debates.
- Publicación y eliminación de comentarios.
- Suscripciones a debates y notificaciones push, que se abordarán en la iteración 25.
- Mensajería privada entre usuarios.
- Gestión de amistades y bloqueos.
- Implementación y despliegue de la PWA.
- Integración de APIs nativas mediante Capacitor.

---

## PLAN

1. **Adaptar el contrato de debates a Ionic**
   - Crear `frontend-ionic/src/services/debateService.ts` a partir del servicio del frontend Vue. Usar el cliente Axios de Ionic para listar con `GET /api/debates` (`work_id` opcional, `page` y `limit`), cargar el detalle con `GET /api/debates/:id`, crear con `POST /api/works/:workId/debates` y eliminar con `DELETE /api/debates/:id`.
   - Ajustar los tipos de Ionic a las respuestas reales `{ debates, pagination }`, `{ debate }`, `{ message, debate }` y `{ message }`. Usar `author_name` y `work_title` como etiquetas de presentación y `user_id` para comprobar la autoría. El alta puede devolver las etiquetas como `null`, por lo que la ficha debe cargar el detalle enriquecido.
   - Mantener la autenticación y la comprobación de autoría del backend existente. Aplicar los mínimos de longitud exigidos por la especificación en el formulario Ionic.

2. **Implementar el listado y el store de debates**
   - Crear un store Pinia que gestione filtro, debates, paginación, carga inicial, refresco, scroll incremental y errores reintentables. Reutilizar el patrón del catálogo de obras para deduplicar por ID, descartar respuestas de filtros anteriores y evitar cargas simultáneas de la misma página. Completar los eventos de `IonRefresher` e `IonInfiniteScroll` aunque falle la petición.
   - Añadir `DebatesPage.vue` con acceso público y tarjetas que muestren título, descripción, autor, obra y fecha. El filtro por obra enviará `work_id` y reiniciará la paginación. El selector de obras usará el servicio del catálogo y permitirá buscar y cargar más resultados sin alterar los filtros de la pestaña Obras.
   - Sincronizar el listado con el servidor después de crear o eliminar. Mantener el filtro activo y recuperar el tramo de páginas cargadas hasta el nuevo límite. Retirar inmediatamente un debate eliminado del listado local e invalidar su ficha. Si falla la sincronización tras una escritura confirmada, permitir reintentar la consulta del listado.

3. **Añadir la pestaña Debates y conectar las fichas**
   - Añadir Debates a `TabsLayout.vue` con `IonTabButton` y registrar bajo `/tabs/debates` el listado, la ruta dinámica `/:id` y la ruta protegida `/new`. Reutilizar la guardia `requiresAuth` y el retorno a la URL solicitada tras iniciar sesión.
   - Desde `WorkDetailPage.vue`, ofrecer «Ver debates» con la URL del listado y `work_id` de la obra. Mostrar «Crear debate» a usuarios autenticados y pasar el ID para preseleccionar la obra. Mantener navegables las dos pilas de Ionic, con fallback al listado de Debates al abrir una ficha directamente. Verificar que cambiar de pestaña conserva el contexto de la otra y que volver desde un detalle conserva el filtro de debates.
   - Implementar `DebateDetailPage.vue` con los datos del debate y enlace a la ficha de su obra. Recargar al entrar o cambiar de ID cuando corresponda. Mostrar carga, un estado de recurso inexistente con regreso al listado y un error de conexión con reintento.

4. **Implementar creación y eliminación**
   - Crear `DebateFormPage.vue` con selector de obra, título y descripción. En el acceso desde una ficha, cargar la obra preseleccionada por ID, aunque quede fuera de la primera página del selector. Exigir obra, título de al menos tres caracteres y descripción de al menos cinco, contando el texto tras recortar espacios. Mostrar errores junto a los campos, impedir envíos duplicados y conservar los valores cuando falle el alta. Tras crear, mostrar un `IonToast` y abrir la ficha del nuevo debate.
   - En el detalle, mostrar «Eliminar» solo si el ID del usuario autenticado coincide con `debate.user_id`. Antes del `DELETE`, mostrar un `IonAlert` con el título y advertir del borrado de recursos asociados. Cancelar conservará el debate. Tras confirmar y recibir éxito, mostrar un aviso, actualizar el listado y evitar que el historial vuelva a mostrar una ficha obsoleta. Gestionar `401` con el interceptor existente, `403` con un aviso de permisos y `404` actualizando el listado y ofreciendo volver a él.
   - Usar componentes, colores semánticos y etiquetas accesibles de Ionic para mantener el diseño móvil y el soporte de modo claro y oscuro.

5. **Verificar y documentar**
   - Ejecutar las suites de backend, Ionic y Vue anterior, incluidas las pruebas Playwright con peticiones interceptadas y contra Express. Ejecutar lint, tipado y compilación de Ionic y la compilación del frontend Vue.
   - Actualizar `docs/ARCHITECTURE.md` con las rutas, el servicio, el store y la comprobación de autoría de debates. Añadir a `docs/E2E_TEST_RUN_IONIC.md` los casos de validación y sus resultados una vez ejecutados.

### Decisiones relevantes

- El filtro enlazado desde Obras se transmite como `work_id` en la URL de Debates para que funcione también al recargar o abrir el enlace directamente.
- El backend determina si el usuario puede borrar un debate. La comprobación de `user_id` en Ionic decide cuándo se ofrece la acción.
- El listado y el detalle se consultan con sus endpoints propios. El acceso desde una obra conserva el contexto mediante su ID y permite paginar el listado filtrado.

### Riesgos y dudas

- Si se cambia de filtro o de debate mientras hay una petición pendiente, una respuesta antigua puede reemplazar la vista actual. Comprobar el ID o el filtro de la petición antes de aplicar sus datos.
- Una obra preseleccionada puede haber desaparecido entre la apertura del formulario y el envío. Informar del `404`, conservar el título y la descripción y permitir elegir otra obra.
- Las vistas en caché de `IonTabs` pueden conservar un filtro o una ficha anterior. Verificar el acceso directo, el regreso tras el borrado y el salto en ambos sentidos entre Obras y Debates.

---

## TEST_PLAN

### Pruebas automáticas previstas

| Origen / Archivo | Caso | Resultado esperado |
|---|---|---|
| Nueva · `frontend-ionic/tests/unit/debateService.spec.ts` | Listado general y filtrado, detalle, alta y borrado | Envía los métodos, rutas y parámetros esperados, interpreta las respuestas del backend y conserva el código HTTP en los errores. |
| Nueva · `frontend-ionic/tests/unit/debates.spec.ts` | Carga inicial, cambio de obra, paginación, refresco y reintento | Aplica el filtro al servidor, carga páginas sin duplicados, descarta respuestas obsoletas, recupera el estado al reintentar y termina el scroll en la última página. |
| Nueva · `frontend-ionic/tests/unit/debates.spec.ts` | Alta y borrado con filtros activos y varias páginas cargadas | Actualiza listado y metadatos. Un alta de otra obra queda fuera del filtro y un debate eliminado deja de aparecer en listado y detalle. El fallo posterior de sincronización permite reintentar la consulta sin repetir la escritura. |
| Nueva · Pruebas de vistas Ionic | Listado y detalle públicos, carga, vacío, fallo de red y `404` | Se muestran los datos de autor y obra. Los indicadores y mensajes corresponden al estado, se ofrece reintento ante fallo de conexión y un regreso al listado para un debate inexistente. |
| Nueva · Pruebas de vistas Ionic | Formulario, selector paginado y obra preseleccionada | Se puede seleccionar una obra fuera de la primera página. Los datos vacíos o por debajo de los mínimos tras recortar espacios bloquean el guardado. Los valores con tres y cinco caracteres se aceptan. Un error conserva los campos. |
| Nueva · Pruebas de vistas Ionic | Visibilidad y confirmación de borrado | Solo el autor ve la acción. El diálogo identifica el debate y avisa sobre los recursos asociados. Cancelar no envía peticiones y confirmar una vez envía un único `DELETE`. |
| Existente actualizada · `frontend-ionic/tests/unit/TabsLayout.spec.ts` y `routerAuthGuards.spec.ts` | Pestaña Debates, rutas públicas y guardia de creación | Debates aparece en la barra principal. Listado y detalle son públicos. La creación redirige al visitante a iniciar sesión conservando el destino. |
| Nueva · Playwright con peticiones interceptadas | Entrar desde Obras, filtrar, paginar y volver entre pestañas | El enlace abre Debates con el `work_id` correcto. Al volver del detalle se conservan el filtro y el listado y la pestaña Obras recupera su propia vista. |
| Nueva · Playwright contra Express | Crear desde Debates y desde una obra, confirmar o cancelar el borrado | La ficha y el listado reflejan el debate persistido. La obra se preselecciona desde su ficha. Cancelar mantiene el debate, el autor puede borrarlo y la URL anterior devuelve `404`. |
| Nueva · Playwright contra Express y existente · `backend/tests/debates.test.js` | Visitante, segundo usuario y autor | El visitante navega en modo lectura y la API devuelve `401` a las escrituras sin token. El usuario autenticado que no es autor no ve «Eliminar» y su `DELETE` devuelve `403`. El autor elimina con éxito. |
| Nueva · Playwright con peticiones interceptadas | Sesión caducada, errores recuperables y temas claro y oscuro | Un `401` limpia la sesión. Los fallos de red ofrecen recuperación sin perder el contexto. Listado, formulario y diálogo se pueden utilizar en ambos temas en un viewport móvil. |
| Existentes · Backend, Ionic y Vue | Regresión de suites, lint, tipado y compilación | Pasan las suites existentes, incluida la regresión contra Express, y las comprobaciones estáticas y de compilación aplicables. |

### Tests automáticos previstos

- **Vitest**. Añadir pruebas del servicio, el store y las vistas de debates. Ampliar las pruebas existentes de pestañas y guardias de navegación.
- **Playwright con peticiones interceptadas**. Añadir recorridos del listado filtrado, navegación Obras ↔ Debates, validación, confirmación y cancelación, errores y temas.
- **Playwright contra Express**. Reutilizar el entorno aislado de la iteración 21 y crear obras y debates de prueba con dos cuentas para verificar creación, persistencia, borrado y autoría. Mantener el caso de regresión del frontend Vue.
- **Regresión**. Ejecutar `npm test` en `backend`, `npm test` y `npm run build` en `frontend-vue`, y `npm run lint`, `npm run build`, `npm run test:unit`, `npm run test:e2e` y `npm run test:e2e:real` en `frontend-ionic`.

---

## AI_LOG

### Herramienta usada

- Codex, asistente de desarrollo.

### Uso realizado

- Revisar los contratos de debate de Express y Vue, y redactar el `PLAN` y el `TEST_PLAN`.
- Incorporar la pestaña Debates, el servicio TypeScript, el store Pinia, el selector paginado de obras y las pantallas de listado, detalle y creación.
- Integrar la confirmación de borrado y la comprobación de autoría con el backend existente. Añadir pruebas unitarias, de navegación y contra Express.
- Actualizar la arquitectura y el [registro de validación de Ionic](../E2E_TEST_RUN_IONIC.md#iteración-22--debates).

### Prompts importantes

- Completar el `PLAN` y el `TEST_PLAN` de la iteración 22 a partir de la especificación.
- «vale, implementa la iteración».

### Resultado

- Debates es una pestaña independiente con lectura pública, filtro por obra, refresco y paginación incremental. Desde la ficha de una obra se abre el listado filtrado o el formulario con la obra preseleccionada.
- La creación valida obra, título y descripción. El borrado está disponible para el autor, pide confirmación y mantiene sincronizados el listado y el detalle. El backend sigue comprobando la autorización en cada petición.
- Los resultados de la regresión y las comprobaciones de autoría se recogen en el informe de validación.

### Decisión del estudiante

- El estudiante autorizó implementar la iteración después de completar los dos planes.

### Correcciones manuales

- Codex ajustó las pruebas de navegación a los enlaces accesibles de Ionic y acotó selectores al formulario activo cuando el outlet conservaba vistas de otras pestañas.
- El lint excluye las trazas de la suite real. También se ajustó la prueba de historial de Obras para esperar a que finalice la transición antes de avanzar de nuevo.

---

## COMMITS RELACIONADOS

- "891c0ed6a1f89e7a58358169b63726d1af137ae3"
