# Iteración 17 - Catálogo de obras, búsqueda y paginación

## SPEC

### Objetivo

Implementar el catálogo de obras en el frontend móvil Ionic Vue, permitiendo a visitantes y usuarios autenticados explorar, buscar y filtrar las obras disponibles en el backend mediante una interfaz adaptada a dispositivos móviles, reutilizando la lógica de servicios y gestión del estado del frontend anterior.

### Requisitos

- Cualquier visitante o usuario autenticado debe poder acceder al catálogo desde la pestaña Obras.
- Las obras deben obtenerse del backend existente mediante el endpoint GET /api/works.
- Debe reutilizarse el servicio de obras del frontend Vue, adaptándolo a TypeScript y al cliente Axios existente.
- Debe existir un store de obras en Pinia que gestione el listado, los filtros, la paginación, los estados de carga y los errores.
- Cada obra debe mostrar su título, tipo, género, año de lanzamiento y un resumen de su sinopsis mediante componentes de Ionic adaptados a pantallas móviles.
- El catálogo debe permitir buscar obras por título mediante IonSearchbar, aplicando un debounce de 300 ms para evitar peticiones innecesarias al backend.
- Debe ser posible filtrar las obras por tipo, género y año de lanzamiento, permitiendo combinar varios criterios.
- La búsqueda y el filtrado deben realizarse en el servidor mediante los parámetros title, type, genre, release_year, page y limit de la API existente.
- La paginación debe integrarse mediante IonInfiniteScroll, cargando progresivamente nuevas obras al alcanzar el final del listado y respetando los metadatos de paginación proporcionados por el backend.
- Al modificar la búsqueda o los filtros, debe reiniciarse la paginación y sustituirse el listado anterior, evitando resultados duplicados o desactualizados.
- El usuario debe poder actualizar el catálogo mediante el gesto de deslizar hacia abajo utilizando IonRefresher, conservando los criterios de búsqueda y filtrado activos.
- La interfaz debe mostrar indicadores de carga durante la obtención inicial de datos y la carga de nuevas páginas.
- Si no existen obras o ninguna coincide con los filtros aplicados, debe mostrarse un mensaje informativo y ofrecer la posibilidad de restablecer los filtros cuando corresponda.
- Si se produce un error de conexión con el backend, debe mostrarse un mensaje comprensible y permitir reintentar la operación.
- La interfaz debe mantener la coherencia visual con el tema, el modo claro/oscuro y la navegación establecidos en las iteraciones anteriores.
- Deben implementarse pruebas unitarias y de integración para los servicios, el store, la búsqueda, los filtros, la paginación y los estados de la interfaz.
- Deben mantenerse las comprobaciones de lint, tipado, compilación y pruebas de las iteraciones anteriores.

### Fuera de alcance

- Consulta de la ficha detallada de una obra.
- Creación, edición y eliminación de obras.
- Gestión de debates y comentarios.
- Subida de imágenes o carátulas de obras.
- Ordenación avanzada de resultados.
- Almacenamiento del catálogo para su consulta sin conexión.
- Notificaciones push.
- Integración de APIs nativas mediante Capacitor.

---

## PLAN

1. **Servicio y tipos.** Adaptar `getWorks` de `frontend-vue/src/services/workService.js` a `frontend-ionic/src/services/workService.ts` usando el cliente Axios de Ionic. Reutilizar `Work` y `Pagination` de `src/types/models.ts`, tipar los criterios y la respuesta `{ works, pagination }`, y enviar `GET /works` con los parámetros de la SPEC, omitiendo los criterios vacíos.
2. **Store de Pinia.** Adaptar la lógica de filtros y paginación del store Vue a `src/stores/works.ts`. Una consulta inicial, un cambio de criterios o un refresco pedirán la página 1. La carga incremental pedirá la página siguiente según `pagination` y añadirá obras por `id` sin duplicados. Distinguir la carga inicial, el refresco y la carga incremental. Conservar la página cargada cuando falle una ampliación, para que el reintento pida esa misma página fallida.
3. **Vista del catálogo.** Sustituir `WorksPlaceholderPage.vue` por `WorksPage.vue` en la ruta pública `/tabs/works`. Usar `IonSearchbar` con debounce de 300 ms, un selector de tipo, campos para género y año y acciones para aplicar y restablecer filtros. Presentar los datos de cada obra en tarjetas Ionic con un resumen de la sinopsis y las variables del tema existente. Mostrar estados de carga, catálogo vacío, búsqueda sin coincidencias y error con reintento.
4. **Gestos y paginación.** Conectar `IonInfiniteScroll` con la carga de la siguiente página e `IonRefresher` con la recarga de la página 1 usando los criterios activos. Completar ambos eventos al finalizar, incluso si falla la petición. Desactivar la carga incremental cuando no haya más páginas.
5. **Verificación.** Añadir las pruebas del servicio, store e interfaz descritas en el `TEST_PLAN`. Actualizar las comprobaciones existentes afectadas por la sustitución de la pantalla provisional y ejecutar lint, pruebas unitarias, compilación y E2E desde `frontend-ionic/`.

### Decisiones relevantes

- Mantener `/tabs/works` accesible con y sin sesión. Utilizar el cliente Axios existente y un tamaño de página explícito, tomando como punto de partida las 6 obras por página del frontend Vue.
- Aplicar el título automáticamente tras 300 ms. Aplicar tipo, género y año conjuntamente mediante el formulario para evitar peticiones al escribir cada carácter de un filtro. El botón de restablecer limpiará los cuatro criterios.
- Usar los tipos de obra del selector existente en Vue y campos de entrada para género y año. Esto permite filtrar por los valores del catálogo completo con la API disponible.

### Riesgos y dudas

- Una respuesta tardía puede llegar tras un cambio de criterios o un refresco. El store asociará cada petición a su consulta y descartará respuestas anteriores, incluidos errores y cambios de carga. El reinicio de filtros invalidará también cualquier búsqueda que siga pendiente del debounce.
- Ionic puede emitir eventos sucesivos al alcanzar el final de la lista. El store evitará peticiones simultáneas de la misma página y utilizará `page` y `totalPages`, incluido el caso `totalPages = 0`, para decidir si quedan resultados.
- El backend puede cambiar entre peticiones paginadas. La deduplicación por `id` evita repetir tarjetas y el gesto de refresco vuelve a cargar la primera página.
- Los E2E usarán datos paginados simulados en Playwright para controlar filtros y errores. La comprobación de los eventos de Ionic se complementará con pruebas de integración de la vista.

---

## TEST_PLAN

| Origen / Archivo | Caso | Resultado esperado |
|---|---|---|
| Nueva (`workService.spec.ts`) | Petición de catálogo con criterios combinados y criterios vacíos | Envía `GET /works` con `title`, `type`, `genre`, `release_year`, `page` y `limit` según corresponda. Omite campos vacíos y devuelve `works` y `pagination`. |
| Nueva (`works.spec.ts`) | Carga inicial y ampliación | Carga página 1, añade la siguiente sin duplicar `id` y deja de pedir páginas según los metadatos. |
| Nueva (`works.spec.ts`) | Eventos repetidos y cambio de criterios con peticiones pendientes | Evita peticiones duplicadas y aplica solo el resultado de la consulta vigente. El cambio de criterios vuelve a página 1 y sustituye los resultados. |
| Nueva (`works.spec.ts`) | Refresco, error de paginación y reintento | El refresco conserva los criterios y reemplaza la lista con la primera página. Si falla una página adicional, conserva las obras cargadas y vuelve a pedir la página fallida. |
| Nueva (`WorksPage.spec.ts`) | Presentación y estados | Muestra título, tipo, género, año y resumen por obra. Distingue carga inicial, carga incremental, catálogo vacío, búsqueda sin coincidencias y error con reintento. |
| Nueva (`WorksPage.spec.ts`) | Búsqueda, filtros combinados y restablecimiento | Una secuencia rápida de escritura genera una consulta tras 300 ms. Aplica tipo, género y año conjuntamente, y restablecer limpia los criterios sin volver a aplicar un título pendiente. |
| Nueva (`WorksPage.spec.ts`) | Eventos de `IonInfiniteScroll` e `IonRefresher` | Solicitan la operación prevista y completan el evento tanto en éxito como en error. El scroll infinito se desactiva al agotar las páginas. |
| Existente actualizada (`TabsLayout.spec.ts`, `app.spec.ts`) | Navegación móvil hacia Obras | La pestaña pública muestra el catálogo en `/tabs/works` y se mantiene la navegación entre pestañas. |
| Nueva en suite existente (`app.spec.ts`) | Recorrido móvil con API simulada | Un visitante abre el catálogo, carga otra página al desplazarse, combina título y filtros y recupera el catálogo al restablecerlos. |
| Existentes (`npm run lint`, `npm run test:unit`, `npm run build`, `npm run test:e2e`) | Regresión de Ionic | Pasan el lint, el tipado, el formato, la compilación, las pruebas Vitest y los E2E en `Mobile Chrome` sobre el puerto `8100`, incluido el flujo de autenticación de la iteración 16. |

### Tests automáticos previstos

- **Pruebas unitarias nuevas (Vitest)**:
  - `frontend-ionic/tests/unit/workService.spec.ts` (3 tests)
  - `frontend-ionic/tests/unit/works.spec.ts` (3 tests)
  - `frontend-ionic/tests/unit/WorksPage.spec.ts` (3 tests)
- **Pruebas existentes actualizadas**:
  - `frontend-ionic/tests/unit/TabsLayout.spec.ts` (2 tests)
  - `frontend-ionic/tests/e2e/app.spec.ts` (1 spec E2E en `http://localhost:8100`)

---

## AI_LOG

### Herramienta usada

- Codex.

### Uso realizado

- Revisar el contrato de `GET /api/works` en el backend y la lógica de catálogo del frontend Vue para redactar el `PLAN` y el `TEST_PLAN` a partir de la SPEC del estudiante.
- Adaptar el servicio y el store a TypeScript, integrar el catálogo en la pestaña Obras y verificar los estados de carga y error, los filtros, el refresco y la paginación.
- Durante la verificación, iniciar la primera carga antes de renderizar la vista para evitar mostrar fugazmente el estado vacío. En las pruebas de Ionic, consultar las props de los componentes en Vitest y localizar los campos de género y año por su rol y etiqueta en Playwright.

### Prompts importantes

- «Te he redactado la SPEC. Completa la documentación de la iteración respetando sus requisitos» (paráfrasis de la indicación del estudiante sobre el flujo SDD).
- «Antes de implementar código, instalar dependencias o hacer commits: escribe el `PLAN` (con `Decisiones relevantes` y `Riesgos y dudas`) y el `TEST_PLAN` (distinguiendo pruebas nuevas de existentes, con `Resultado obtenido: Pendiente`) directamente dentro del archivo de la iteración, no me los devuelvas largos por chat, y espera mi aprobación explícita.»
- «Pon debounce 300ms en el buscador y que el scroll infinito y pull-to-refresh no dupliquen peticiones; si falla una página, que reintente esa misma» (corrección manual: debounce y gestión eventos Ionic)
- «Cambia vite.config.ts a import.meta.dirname en vez de __dirname» (corrección manual: configuración Vite)

### Resultado

El catálogo público de Ionic consume `GET /api/works` con búsqueda por título, filtros combinados y paginación de servidor. Integra carga progresiva, refresco, deduplicación y reintento. Los cuatro comandos del `TEST_PLAN` terminaron con éxito tras repetir la verificación.

### Decisión del estudiante

- Autorizó iniciar la implementación tras la entrega del `PLAN` y el `TEST_PLAN`.
- **Diseño de tarjetas**: Usar `IonCard` con cabecera (título, tipo/género/año) y contenido (sinopsis cortada a 3 líneas), con márgenes y espaciado estándar de Ionic.
- **Modo claro/oscuro automático**: No forzar colores, dejar que use las variables del tema (`--ion-background-color`, `--ion-text-color`) para que se adapte solo.

### Correcciones manuales

- Ajusté el debounce del buscador a 300 ms y la lógica de `IonInfiniteScroll`/`IonRefresher` para que no lancen peticiones duplicadas y reintenten la página que falla.
- Cambié los selectores de Playwright a buscar por etiqueta/rol accesible en los campos de género y año.
- Hice que la primera carga arranque antes de renderizar la vista, evitando el parpadeo del estado vacío.
- Actualicé `vite.config.ts` para usar `import.meta.dirname` en vez de `__dirname`.

---

## COMMITS RELACIONADOS

- "47693b658d26a82bdbdb45b77127add81c24c158"

## Revisión posterior al desarrollo

- **Cambio y motivo.** Se añadió `IonList` al catálogo para cumplir el requisito del enunciado. El contenedor conserva el aspecto, las acciones y la navegación por teclado de las tarjetas. El cierre de sesión desde Obras se registra en la [iteración 16](16-autenticacionIonic.md#revisión-posterior-al-desarrollo).
- **Comprobación.** Playwright localiza una obra en la lista con Express y revisa paginación, refresco, filtros y conservación de resultados al volver. [Informe de validación](../E2E_TEST_RUN_IONIC.md#revisión-final-de-la-entrega-móvil)
