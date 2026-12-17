# Iteración 18 - Detalle de obra y navegación móvil

## SPEC

### Objetivo

Implementar la pantalla de detalle de una obra en el frontend móvil Ionic Vue, permitiendo consultar toda su información mediante una navegación coherente con el catálogo y aprovechando los servicios y stores desarrollados en las iteraciones anteriores.

### Requisitos

- Cualquier visitante o usuario autenticado debe poder acceder al detalle de una obra seleccionándola desde el catálogo.
- La información de la obra debe obtenerse mediante el endpoint GET /api/works/:id del backend existente.
- Debe reutilizarse la lógica del servicio y del store de obras, adaptando la funcionalidad de consulta individual del frontend Vue.
- La pantalla debe mostrar el título, tipo, género, año de lanzamiento, duración o extensión y sinopsis completa de la obra.
- La información debe organizarse mediante componentes de Ionic adecuados para dispositivos móviles.
- La vista debe disponer de una ruta dinámica que identifique la obra mediante su identificador.
- Debe ser posible acceder directamente al detalle mediante su URL, incluso después de recargar la aplicación.
- La navegación hacia atrás debe permitir regresar al catálogo mediante IonBackButton y los mecanismos de navegación propios del dispositivo.
- Al regresar al catálogo, deben conservarse la búsqueda, los filtros, los resultados cargados y, cuando sea posible, la posición de desplazamiento anterior.
- La carga de los datos debe tener en cuenta el ciclo de vida de las vistas de Ionic, evitando mostrar información obsoleta o perteneciente a otra obra.
- La interfaz debe mostrar un indicador de carga mientras se obtiene la información.
- Si la obra no existe, debe mostrarse un mensaje informativo con una opción para regresar al catálogo.
- Si se produce un error de conexión, debe mostrarse un mensaje comprensible y permitir reintentar la consulta.
- La pantalla debe mantener la coherencia visual con el tema y el modo claro/oscuro de la aplicación.
- Deben implementarse pruebas unitarias y de integración para la consulta individual, el renderizado de la información, la navegación y los estados de carga y error.
- Deben mantenerse las comprobaciones de lint, tipado, compilación y pruebas de las iteraciones anteriores.

### Fuera de alcance

- Creación y edición de obras.
- Eliminación de obras.
- Gestión de debates asociados a la obra.
- Publicación y gestión de comentarios.
- Subida de imágenes o carátulas.
- Compartición mediante APIs nativas del dispositivo.
- Almacenamiento sin conexión.
- Notificaciones push.

---

## PLAN

1. **Servicio y tipos**. Extender `src/services/workService.ts` con `getWorkById(id: string): Promise<Work>` invocando `GET /works/:id`. Añadir tipo `WorkResponse` en `src/types/models.ts` si hace falta (o reutilizar `Work` directamente). Mantener el cliente Axios existente.

2. **Store de obras**. Añadir a `src/stores/works.ts`:
   - Estado reactivo `currentWork` (Work | null) y `loadingDetail` / `errorDetail`.
   - Acción `fetchWorkById(id: string)`: usa el servicio, gestiona ciclo de vida Ionic (`onIonViewWillEnter`, `onIonViewDidLeave`), evita carreras si se navega rápido entre detalles. Al fallar, expone mensaje y permite reintentar.
   - Getter/computed `currentWorkId` para saber qué obra se está viendo.

3. **Ruta dinámica**. En `src/router/index.ts` añadir ruta hija en `/tabs`:
   - `path: 'works/:id', name: 'WorkDetail', component: WorkDetailPage`.
   - Pública (sin `requiresAuth`).

4. **Vista de detalle** (`src/views/WorkDetailPage.vue`):
   - `IonPage` con `IonHeader` + `IonToolbar` + `IonTitle` (título de la obra) + `IonBackButton` (slot="start").
   - `IonContent` con `IonRefresher` (opcional, para recargar la ficha).
   - `IonCard` principal: cabecera con badges/iconos de tipo, género, año; contenido con sinopsis completa.
   - `IonList`/`IonItem` para metadatos: duración, fecha de creación.
   - Estados: carga (`IonSpinner` centrado), no encontrada (icono + texto + botón "Volver al catálogo"), error (icono + texto + botón "Reintentar").
   - En `onIonViewWillEnter`: leer `route.params.id`, llamar a `fetchWorkById`. Si ya hay `currentWork` con ese id, no recargar. Al irse (`onIonViewDidLeave` o `watch`), limpiar `currentWork` solo si ya no corresponde.

5. **Enlace desde catálogo**. En `WorksPage.vue`, al hacer click en una tarjeta (`IonCard`), navegar a `/tabs/works/:id` con `router.push({ name: 'WorkDetail', params: { id: work.id } })`. Ionic mantiene el historial y el `IonBackButton` funciona automáticamente.

6. **Pruebas y verificación**:
   - Tests unitarios: `workService.spec.ts` (getWorkById), `works.spec.ts` (fetchWorkById, estados, carreras, limpieza), `WorkDetailPage.spec.ts` (render, navegación, estados).
   - E2E: `app.spec.ts` añadir flujo catálogo → detalle → volver → estado conservado.
   - `npm run lint`, `npm run test:unit`, `npm run build`, `npm run test:e2e`.

### Decisiones relevantes

- Reutilizar `useWorksStore` en vez de crear store aparte: evita duplicar estado y aprovecha la caché del catálogo. `currentWork` vive en el mismo store.
- Ciclo de vida Ionic: `onIonViewWillEnter` para cargar (se ejecuta al entrar y al volver de vistas hijas), `onIonViewDidLeave` para no limpiar y conservar datos al volver al catálogo. Un `watch` sobre `route.params.id` recarga si cambia el id sin salir de la vista.
- Navegación con `router.push` (no `replace`) para que el botón atrás del dispositivo y `IonBackButton` funcionen y el historial esté correcto.
- Ruta bajo `/tabs/works/:id` para mantener la barra de pestañas visible (patrón Ionic estándar de "stack" dentro de un tab).

### Riesgos y dudas

- Cambio rápido entre detalles: el store usará un contador de petición (`latestDetailRequest`) para descartar respuestas obsoletas.
- Recarga directa de URL: `onIonViewWillEnter` garantiza la carga aunque no venga del catálogo.
- Posición de scroll al volver: Ionic/cache de `ion-router-outlet` suele conservarla; si no, se puede guardar/restaurar `scrollTop` en `onIonViewWillLeave`/`onIonViewWillEnter`.
- Error 404 vs red: el servicio propaga el status; la vista distingue "no existe" (404) de "error de red" (otros) para mensajes distintos.

---

## TEST_PLAN

### Pruebas automáticas previstas

Se emplearán pruebas unitarias y de integración con `vitest` y `@vue/test-utils` (`jsdom`), pruebas E2E con `@playwright/test` (`Mobile Chrome` / `Pixel 7`, puerto `8100`) y comprobaciones de calidad estática y compilación (`npm run lint` y `npm run build`).

| Origen / Archivo | Caso | Resultado esperado |
|---|---|---|
| **Nueva** (`workService.spec.ts`) | `getWorkById(id)` con id válido | Envía `GET /works/:id` y retorna `Work` |
| **Nueva** (`workService.spec.ts`) | `getWorkById(id)` con id inexistente (404) | Lanza error con status 404 |
| **Nueva** (`workService.spec.ts`) | `getWorkById(id)` con error de red | Lanza error de red |
| **Nueva** (`works.spec.ts`) | `fetchWorkById(id)` carga obra y expone en `currentWork` | `currentWork` contiene los datos, `loadingDetail` pasa a `null` |
| **Nueva** (`works.spec.ts`) | `fetchWorkById(id)` con 404 setea `errorDetail` y `currentWork = null` | `errorDetail` con mensaje "Obra no encontrada", `currentWork = null` |
| **Nueva** (`works.spec.ts`) | `fetchWorkById(id)` con error de red setea `errorDetail` reintentable | `errorDetail` con mensaje de conexión, permite reintentar |
| **Nueva** (`works.spec.ts`) | Navegación rápida entre dos ids: solo la última petición gana | `currentWork` corresponde al último id solicitado |
| **Nueva** (`works.spec.ts`) | Al cambiar `route.params.id` sin salir, recarga la nueva obra | `fetchWorkById` llamado con el nuevo id |
| **Nueva** (`WorkDetailPage.spec.ts`) | Renderiza título, tipo, género, año, duración, sinopsis completa | Todos los campos visibles con datos correctos |
| **Nueva** (`WorkDetailPage.spec.ts`) | Estado de carga muestra `IonSpinner` centrado | Spinner visible mientras `loadingDetail` |
| **Nueva** (`WorkDetailPage.spec.ts`) | Estado 404 muestra icono, texto y botón "Volver al catálogo" | UI de no encontrada visible, botón navega a `/tabs/works` |
| **Nueva** (`WorkDetailPage.spec.ts`) | Estado error de red muestra icono, texto y botón "Reintentar" | UI de error visible, botón llama a `fetchWorkById` de nuevo |
| **Nueva** (`WorkDetailPage.spec.ts`) | `IonBackButton` en toolbar navega a `/tabs/works` | `router.push` a catálogo, historial conservado |
| **Existente actualizada** (`WorksPage.spec.ts`) | Click en tarjeta navega a detalle con id correcto | `router.push({ name: 'WorkDetail', params: { id } })` |
| **Existente actualizada** (`TabsLayout.spec.ts`, `app.spec.ts`) | Navegación móvil hacia Detalle y vuelta | Pestaña Obras → detalle → atrás, catálogo conserva filtros y scroll |
| **Nueva en suite existente** (`app.spec.ts`) | Flujo E2E: catálogo → detalle → recarga URL → volver | Carga directa por URL funciona, vuelta conserva estado catálogo |
| **Existentes** (`npm run lint`, `npm run test:unit`, `npm run build`, `npm run test:e2e`) | Regresión de Ionic | Pasan lint, tipado, formato, compilación, tests Vitest y E2E |

### Tests automáticos previstos

- **Pruebas unitarias nuevas (Vitest)**:
  - `frontend-ionic/tests/unit/workService.spec.ts` (3 tests nuevos)
  - `frontend-ionic/tests/unit/works.spec.ts` (4 tests nuevos)
  - `frontend-ionic/tests/unit/WorkDetailPage.spec.ts` (5 tests)
- **Pruebas existentes actualizadas**:
  - `frontend-ionic/tests/unit/WorksPage.spec.ts` (1 test nuevo)
  - `frontend-ionic/tests/unit/TabsLayout.spec.ts` (sin cambios)
  - `frontend-ionic/tests/e2e/app.spec.ts` (2 specs E2E nuevos)

---

## AI_LOG

### Herramienta usada

- OpenCode (asistente de desarrollo).

### Uso realizado

- Analizar la SPEC y el estado actual del repositorio (router, store, servicio, tipos) para redactar el `PLAN` y `TEST_PLAN`.
- Implementar servicio, store, router, vista de detalle y navegación desde catálogo.
- Escribir tests unitarios (Vitest + Vue Test Utils) y E2E (Playwright).
- Resolver problemas de integración Ionic/Vitest: configurar `isCustomElement` solo para `ion-buttons`, usar router real con plugin IonicVue, Pinia compartida en tests, `wrapper.vm.store` + `$forceUpdate()` para reactividad.
- Corregir tests E2E: scoping de selectores `ion-card` con `data-testid="works-catalogue"` para aislar pestaña activa en ion-tabs.
- Ejecutar y validar: `npm run lint`, `npm run test:unit`, `npm run build`, `npm run test:e2e` (todo pasa).

### Prompts importantes

- «Te he redactado la SPEC. Completa la documentación de la iteración respetando sus requisitos» (paráfrasis de la indicación del estudiante sobre el flujo SDD).
- «Antes de implementar código, instalar dependencias o hacer commits: escribe el `PLAN` (con `Decisiones relevantes` y `Riesgos y dudas`) y el `TEST_PLAN` (distinguiendo pruebas nuevas de existentes, con `Resultado esperado`) directamente dentro del archivo de la iteración, no me los devuelvas largos por chat, y espera mi aprobación explícita.»
- «Continúa con los siguientes pasos: arregla los tests que fallen, ejecuta lint/build/tests, y completa la documentación AI_LOG/RESULTADO/DECISIÓN/CORRECCIONES.»

### Resultado

- Implementados: `workService.getWorkById()`, store `fetchWorkById`/`currentWork`/`loadingDetail`/`errorDetail`/`latestDetailRequest`, ruta `/tabs/works/:id`, `WorkDetailPage.vue` con estados carga/404/error/éxito y `IonBackButton`, navegación desde `WorksPage.vue`.
- Tests unitarios: 54 tests pasan (3 workService + 6 works + 5 WorkDetailPage + 4 WorksPage + existentes).
- Tests E2E: 5 tests pasan (3 existentes + 2 nuevos: catálogo→detalle→recarga→vuelta y pestaña Obras→detalle→volver).
- Lint, typecheck, prettier, build: OK.

### Decisión del estudiante

- Aprobado el PLAN y TEST_PLAN antes de implementar.
- Estética: Ionic cards, badges, lista de metadatos, refresher; colores/herramientas por defecto del tema de la app (sin CSS extra).
- `IonBackButton` con `default-href="/tabs/works"` en toolbar; navegación con `router.push` para historial correcto.
- `onIonViewWillEnter` para cargar, `watch(route.params.id)` para recargas sin salir; no limpiar `currentWork` al irse para conservar estado al volver.

### Correcciones manuales

- He arreglado el `vite.config.ts`: `isCustomElement` solo para `'ion-buttons'` (los demás componentes Ionic tienen wrappers Vue).
- He corregido `WorkDetailPage.vue`: `useIonViewWillLeave` → `onIonViewWillLeave` (API correcta de Ionic Vue).
- He añadido `data-testid="works-catalogue"` en `WorksPage.vue` para que los tests E2E cuenten solo las tarjetas de la pestaña activa (ion-tabs mantiene todas en DOM).
- He importado y registrado `IonSelect`, `IonInput`, `IonInfiniteScroll`, `IonInfiniteScrollContent` en `WorksPage.spec.ts` y fijado el orden de imports según ESLint.

---

## COMMITS RELACIONADOS

- "bd255d571fd437fe149dd84166bad3c5c2c619c6"

## Revisión posterior con Codex

- El servicio Ionic extrae `work` de la respuesta de `GET /api/works/:id`. Las pruebas del servicio y de navegación usan la misma estructura que el backend.
- La ficha recibe el ID como propiedad de la ruta para que cada vista de Ionic renderice su obra. El estado 404 enlaza al catálogo y el fallo de conexión permite reintentar.
- Los dos escenarios de navegación de la iteración pasan en Playwright con el contrato corregido.
