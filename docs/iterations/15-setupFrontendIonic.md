# Iteración 15 - Configuración base del frontend Ionic

## SPEC

### Objetivo

Configurar la arquitectura base del nuevo frontend móvil/híbrido en `/frontend-ionic` con Ionic Vue, TypeScript, Pinia, Axios y Capacitor, estableciendo la identidad del proyecto, el cliente HTTP conectado al backend REST, la navegación móvil por pestañas (`IonTabs`) y las comprobaciones iniciales de calidad y pruebas.

### Requisitos

- La aplicación debe configurarse con identidad propia de la plataforma ("Debates de Ficción") en `index.html`, `capacitor.config.ts` y las variables de tema en `src/theme/variables.css`, manteniendo soporte de modo claro/oscuro.
- Debe disponerse de configuración mediante variables de entorno (`.env` y `.env.example`) apuntando al backend existente (`VITE_API_BASE_URL=http://localhost:4000/api`).
- Debe existir una capa centralizada de cliente HTTP con Axios (`src/services/api.ts`) que inyecte automáticamente la cabecera `Authorization: Bearer <token>` cuando exista token en `localStorage` y gestione respuestas `401`.
- Debe configurarse Pinia como gestor de estado global de la aplicación y definirse los tipos TypeScript base del dominio (`User`, `Work`, `Debate`, `Pagination`) alineados con las respuestas del backend.
- La navegación principal debe utilizar el patrón móvil de Ionic por pestañas inferiores (`IonTabs` / `IonTabBar`) con rutas limpias en `@ionic/vue-router` para acceder a las secciones base: Inicio, Obras y Cuenta.
- La vista de inicio (`HomePage.vue`) debe reemplazar la plantilla inicial de Ionic por una pantalla de bienvenida de "Debates de Ficción" con accesos rápidos y comprobación del estado de conexión con el backend (`GET /health`).
- El proyecto debe superar sin errores la validación de estilos y tipado (`npm run lint` y `vue-tsc`), la compilación (`npm run build`), las pruebas unitarias con Vitest (`npm run test:unit`) y el test E2E base con Playwright (`npm run test:e2e`).

### Fuera de alcance

- Flujo completo de autenticación (formulario de login, logout, store de sesión y guardias de ruta), que se implementará en la siguiente iteración.
- Catálogo interactivo de obras, búsqueda, filtrado y paginación.
- Ficha de detalle, CRUD de obras y gestión de debates.
- Generación y compilación de binarios nativos en Android Studio o Xcode con Capacitor.

---

## PLAN

1. **Dependencias y compatibilidad con Node.js `26.14.0` (`/frontend-ionic`)**:
   - Instalar `axios` y `pinia` en `frontend-ionic/package.json` manteniendo las dependencias existentes de `@ionic/vue` (`^9.0.0`), `vue` (`^3.5.0`), `vue-router` (`^5.0.0`), `typescript` (`~5.9.0`), `vite` (`^8.0.0`), `vitest` (`^5.1.0`), `jsdom` (`^30.1.3`), `@playwright/test` (`^1.64.1`) y `@capacitor/*` (`8.x`), todas compatibles con Node.js `26.14.0` y ESM.
   - Validar tras `npm install` la ausencia de conflictos de *peerDependencies* entre `pinia` y `vue-router@^5.0.0`, así como la disponibilidad de Chromium para Playwright (`npx playwright install chromium` si fuese necesario).

2. **Variables de entorno y aislamiento de puertos entre frontends**:
   - Crear `.env` y `.env.example` en `/frontend-ionic` con `VITE_API_BASE_URL=http://localhost:4000/api`.
   - Verificar `.gitignore` en `/frontend-ionic` para ignorar `.env` manteniendo `.env.example` versionado.
   - Configurar `server: { port: 8100, strictPort: true }` en `vite.config.ts` para evitar colisiones con el puerto `5173` utilizado por `/frontend-vue`.
   - Actualizar `playwright.config.ts` para apuntar `baseURL` y `webServer.command` a `http://localhost:8100` (`npm run dev -- --port 8100 --strictPort`).

3. **Identidad visual y configuración de Capacitor**:
   - Actualizar `index.html`: cambiar `lang="es"`, `<title>Debates de Ficción</title>` y `apple-mobile-web-app-title`.
   - Actualizar `capacitor.config.ts`: definir `appId: 'com.aedi.debatesficcion'`, `appName: 'Debates de Ficción'` y `webDir: 'dist'`.
   - Configurar la paleta de colores de la plataforma en `src/theme/variables.css` (`--ion-color-primary`, `--ion-color-secondary`, `--ion-color-tertiary` y colores semánticos), manteniendo compatibilidad con `@ionic/vue/css/palettes/dark.system.css`.

4. **Estrategia de reutilización y tipos TypeScript del dominio (`src/types/models.ts`)**:
   - Reutilizar la arquitectura por capas de `frontend-vue` (`services/` -> `stores/` -> `views/` + `router/`), las claves de sesión en `localStorage` (`auth_token` y `auth_user`) y los contratos del backend sin importar ni modificar código de `frontend-vue` ni del `backend`.
   - Crear `src/types/models.ts` con interfaces estrictas (`strict: true`): `WorkType` (`'movie' | 'series' | 'book'`), `User`, `Work`, `Debate`, `Pagination`, `HealthStatus` y `ApiErrorResponse`.

5. **Capa de servicios HTTP y comprobación de salud (`src/services/`)**:
   - Crear `src/services/api.ts`: instancia centralizada de Axios con `baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:4000/api'`, `timeout: 10000` y cabecera `Content-Type: application/json`:
     * Interceptor de petición: adjunta `Authorization: Bearer <token>` cuando exista `auth_token` en `localStorage`.
     * Interceptor de respuesta: ante un `401` fuera de `/auth/login`, elimina `auth_token` y `auth_user` de `localStorage` si había sesión previa y propaga el error.
   - Crear `src/services/healthService.ts`:
     * Dado que `GET /health` está montado en la raíz del servidor Express (`http://localhost:4000/health`) y fuera de `/api`, derivar la URL raíz eliminando el sufijo `/api` de `VITE_API_BASE_URL`.
     * Exponer `checkHealth(): Promise<HealthStatus>` devolviendo estado conectado (`available: true`, `status: 'ok'`) o desconectado (`available: false`, `status: 'down'`) sin propagar excepciones no controladas a la UI.

6. **Registro de Pinia (`src/main.ts`)**:
   - Registrar `createPinia()` junto con `IonicVue` y `router` en `src/main.ts`, dejando preparado el gestor de estado global sin implementar todavía stores de negocio ni de autenticación.

7. **Navegación móvil con Ionic Tabs y vistas base (`src/router/index.ts`, `src/views/`)**:
   - Crear `src/views/TabsLayout.vue` con `IonPage`, `IonTabs`, `IonRouterOutlet`, `IonTabBar` e `IonTabButton` para las tres pestañas principales:
     * `Inicio` (`/tabs/home`) con icono `homeOutline` -> `HomePage.vue`.
     * `Obras` (`/tabs/works`) con icono `libraryOutline` -> `WorksPlaceholderPage.vue`.
     * `Cuenta` (`/tabs/account`) con icono `personCircleOutline` -> `AccountPlaceholderPage.vue`.
   - Configurar `src/router/index.ts` con redirección `/` -> `/tabs/home`, rutas hijas bajo `/tabs` y ruta comodín `/:pathMatch(.*)*` -> `/tabs/home`.
   - Renovar `src/views/HomePage.vue` sustituyendo la plantilla por defecto por la portada de "Debates de Ficción" con tarjetas Ionic (`IonCard`, `IonButton`, `IonChip`, `IonSpinner`, `IonIcon`), accesos rápidos a las pestañas e indicador en vivo del estado del backend mediante `healthService.checkHealth()` con botón de reintento.
   - Crear `src/views/WorksPlaceholderPage.vue` y `src/views/AccountPlaceholderPage.vue` como vistas base preparadas para las próximas iteraciones.

8. **Pruebas automáticas y verificación integral**:
   - Sustituir el test starter `tests/unit/example.spec.ts` por `tests/unit/HomePage.spec.ts` y crear las nuevas suites unitarias (`api.spec.ts`, `healthService.spec.ts`, `TabsLayout.spec.ts`).
   - Actualizar el test E2E existente `tests/e2e/app.spec.ts` para verificar la carga de `/tabs/home` y la navegación por pestañas en `Mobile Chrome` (`Pixel 7`, puerto `8100`).
   - Ejecutar `npm run lint`, `npm run test:unit`, `npm run build` y `npm run test:e2e`.

### Decisiones relevantes

- **Navegación móvil mediante `IonTabs`**: Se adopta el patrón nativo por pestañas inferiores (`Inicio`, `Obras`, `Cuenta`) frente a un menú lateral o barra superior de escritorio, dejando la estructura de rutas lista para integrar autenticación y catálogo en las siguientes iteraciones.
- **Puerto exclusivo `8100` para `/frontend-ionic`**: Se separa del puerto `5173` de `/frontend-vue` para permitir la ejecución simultánea de ambos frontends y evitar que Playwright reutilice por error el servidor de Vue.
- **Derivación de `GET /health` desde `VITE_API_BASE_URL`**: Al encontrarse `/health` fuera del prefijo `/api` en el backend, se normaliza la URL raíz eliminando `/api` al final para evitar duplicar variables de entorno de URL.
- **Reutilización conceptual sin acoplamiento físico**: Se mantienen las convenciones de almacenamiento (`auth_token`, `auth_user`) y contratos de API de `/frontend-vue`, pero migrando íntegramente a TypeScript estricto y componentes `@ionic/vue`.

### Riesgos y dudas

- **Compatibilidad de `pinia` con `vue-router@^5.0.0`**: Al instalar dependencias con Node.js `26.14.0`, deberá confirmarse la versión de `pinia` compatible sin forzar flags de *peerDependencies*.
- **Web components de Ionic en `jsdom` (Vitest)**: Las vistas con componentes `ion-*` pueden requerir registrar `IonicVue` o usar stubs ligeros y mockear `healthService.checkHealth()` en `onMounted` para evitar peticiones reales en entorno de test.
- **Decisiones pendientes de confirmación**: Confirmar el `appId` propuesto para Capacitor (`com.aedi.debatesficcion`) y el uso del puerto `8100` para el servidor de desarrollo y E2E.

---

## TEST_PLAN

### Pruebas automáticas previstas

Se utilizarán pruebas unitarias y de componentes con `vitest` y `@vue/test-utils` (`jsdom`), pruebas E2E con `@playwright/test` (`Mobile Chrome` / `Pixel 7`) y comprobaciones de calidad estática y compilación (`eslint`, `prettier`, `vue-tsc` y `vite build`).

| Origen / Archivo | Caso | Resultado esperado | Resultado obtenido |
|---|---|---|---|
| **Nueva** (`api.spec.ts`) | Cliente HTTP `api.ts` con `baseURL` y cabeceras por defecto | Apunta a `VITE_API_BASE_URL` (o `http://localhost:4000/api`) con `Content-Type: application/json` | OK (`baseURL` y cabecera JSON verificados) |
| **Nueva** (`api.spec.ts`) | Interceptor de petición con `auth_token` en `localStorage` | Añade cabecera `Authorization: Bearer <token>` a la configuración | OK (Cabecera `Authorization: Bearer ...` inyectada) |
| **Nueva** (`api.spec.ts`) | Interceptor de petición sin `auth_token` en `localStorage` | No incluye cabecera `Authorization` en la configuración | OK (Cabecera `Authorization` omitida) |
| **Nueva** (`api.spec.ts`) | Interceptor de respuesta ante `401` con sesión previa (ruta distinta a `/auth/login`) | Limpia `auth_token` y `auth_user` de `localStorage` y rechaza la promesa | OK (`auth_token` y `auth_user` eliminados y error propagado) |
| **Nueva** (`api.spec.ts`) | Interceptor de respuesta ante `401` en `/auth/login` | Mantiene `localStorage` intacto y propaga el error `401` | OK (`localStorage` preservado y error propagado) |
| **Nueva** (`healthService.spec.ts`) | Conexión exitosa con el backend en `healthService.checkHealth()` | Consulta `GET /health` en la raíz del servidor (fuera de `/api`) y retorna `{ available: true, status: 'ok' }` | OK (`GET /health` con `baseURL: http://localhost:4000` y retorno `available: true`) |
| **Nueva** (`healthService.spec.ts`) | Desconexión o caída del backend en `healthService.checkHealth()` | Captura fallo de red o HTTP `5xx` y retorna `{ available: false, status: 'down' }` sin lanzar error | OK (Fallo capturado con `available: false` y `status: 'down'`) |
| **Nueva** (`TabsLayout.spec.ts`) | Renderizado de navegación por pestañas (`IonTabs`) | Muestra las 3 pestañas (`Inicio`, `Obras`, `Cuenta`) apuntando a `/tabs/home`, `/tabs/works` y `/tabs/account` | OK (3 `IonTabButton` renderizados con sus `href` y etiquetas) |
| **Nueva** (`TabsLayout.spec.ts`) | Resolución y redirecciones del router | Redirige `/` y rutas desconocidas a `/tabs/home` y resuelve las rutas de las 3 pestañas | OK (Redirecciones y rutas `/tabs/*` resueltas) |
| **Reemplaza a `example.spec.ts`** (`HomePage.spec.ts`) | Renderizado de `HomePage.vue` con backend conectado | Muestra el título `"Debates de Ficción"`, accesos rápidos e indicador de backend conectado | OK (Portada y estado `"Backend conectado"` verificados) |
| **Nueva** (`HomePage.spec.ts`) | Renderizado de `HomePage.vue` con backend desconectado y reintento | Muestra estado desconectado de forma amigable y vuelve a llamar a `checkHealth()` al pulsar reintentar | OK (Estado `"Backend desconectado"` y reintento verificados) |
| **Existente actualizada** (`app.spec.ts`) | Prueba E2E en Playwright (`Mobile Chrome`, puerto `8100`) | Carga `/tabs/home`, verifica título `"Debates de Ficción"`, estado de backend y navegación entre pestañas | OK (1/1 spec E2E superado en 1.4 s sobre `http://localhost:8100`) |
| **Existente** (`npm run lint`) | ESLint (`--max-warnings 0`), `typecheck:e2e` y Prettier | Finaliza con código `0`, sin errores ni advertencias de estilo o tipos E2E | OK (0 errores, 0 advertencias y formato Prettier validado) |
| **Existente** (`npm run build`) | Comprobación `vue-tsc` y empaquetado `vite build` | Genera `dist/` correctamente sin errores de TypeScript ni de compilación | OK (`vue-tsc` y `vite build` completados sin errores) |

### Tests automáticos previstos

- **Pruebas unitarias nuevas (Vitest)**:
  - `frontend-ionic/tests/unit/api.spec.ts` (5 tests)
  - `frontend-ionic/tests/unit/healthService.spec.ts` (2 tests)
  - `frontend-ionic/tests/unit/TabsLayout.spec.ts` (2 tests)
  - `frontend-ionic/tests/unit/HomePage.spec.ts` (2 tests; sustituye al starter `example.spec.ts`)
- **Pruebas E2E actualizadas (Playwright)**:
  - `frontend-ionic/tests/e2e/app.spec.ts` (1 spec en viewport móvil `Pixel 7` sobre `http://localhost:8100`)

Total ejecutado en `frontend-ionic`: **4 suites unitarias (11/11 tests pasando, 100%)**, **1 spec E2E Playwright pasando (100%)**, `npm run lint` y `npm run build` superados sin errores.

---

## AI_LOG

### Herramienta usada

- Herramienta: Antigravity
- Modelo: Gemini 4 Hydrogen
- Tipo: asistente de desarrollo

### Uso realizado

Se usó la IA para:
- Redactar el `PLAN` y `TEST_PLAN` de la iteración 15 en `docs/iterations/15-setupFrontendIonic.md` respetando la `SPEC` definida por el estudiante.
- Instalar `axios` (`^1.22.0`) y `pinia` (`^4.1.1`) en `frontend-ionic/` y verificar compatibilidad con Node.js `26.14.0`.
- Configurar variables de entorno (`.env`, `.env.example`), puerto exclusivo `8100` en `vite.config.ts` y `playwright.config.ts`, identidad en `index.html`, `capacitor.config.ts` y paleta de tema en `src/theme/variables.css`.
- Definir los tipos TypeScript base en `src/types/models.ts` y crear el cliente HTTP `src/services/api.ts` (interceptores de token Bearer y limpieza ante `401`) junto con `src/services/healthService.ts` (`GET /health` en la raíz del backend).
- Registrar `createPinia()` en `src/main.ts`, implementar la navegación por pestañas (`src/views/TabsLayout.vue` y `src/router/index.ts`), renovar `src/views/HomePage.vue` y añadir las vistas base `WorksPlaceholderPage.vue` y `AccountPlaceholderPage.vue`.
- Implementar 4 suites unitarias con Vitest (`api.spec.ts`, `healthService.spec.ts`, `TabsLayout.spec.ts`, `HomePage.spec.ts`), actualizar el test E2E `tests/e2e/app.spec.ts` y validar `npm run lint`, `npm run test:unit`, `npm run test:e2e` y `npm run build`.

### Prompts importantes

- "te he creado el archivo de la iteración 15 con el spec; genera el plan y el test plan respetando la estructura anterior"
- "ten en cuenta que GET /health está fuera de /api y evita conflictos entre los puertos de frontend-vue (5173) y frontend-ionic (8100)"
- "corrige el orden de importaciones en healthService.ts para que eslint con --max-warnings 0 pase sin errores"
- "en TabsLayout.spec.ts monta App.vue con IonicVue y router y comprueba el prop href con findAllComponents(IonTabButton) para evitar el doble montaje de IonTabs en jsdom"

### Resultado

Configuración base completa y validada del frontend móvil en `/frontend-ionic` con Ionic Vue 9, TypeScript estricto, Pinia, Axios y Capacitor 8, manteniendo intactos `backend/` y `frontend-vue/`. Superadas 11 pruebas unitarias en 4 suites, 1 prueba E2E de Playwright en perfil `Pixel 7` sobre el puerto `8100`, `npm run lint` y `npm run build`.

### Decisión del estudiante

- Mantener la `SPEC` como fuente de verdad sin implementar autenticación, catálogo ni CRUD de obras/debates en esta iteración.
- Separar `frontend-ionic` en el puerto `8100` para evitar colisiones con `frontend-vue` (`5173`) y resolver `GET /health` en la raíz del servidor fuera del prefijo `/api`.
- Adoptar navegación móvil mediante `IonTabs` con tres pestañas iniciales (`Inicio`, `Obras`, `Cuenta`).

### Correcciones manuales

- Ajuste de orden de importaciones (`import-x/order`) en `src/services/healthService.ts` para cumplir las reglas de ESLint (`--max-warnings 0`).
- Ajuste en `tests/unit/TabsLayout.spec.ts` montando `App.vue` con `[IonicVue, router]` y consultando `findAllComponents(IonTabButton)` para evitar el doble montaje de `IonTabs` y validar el prop `href` en entorno `jsdom`.

---

## COMMITS RELACIONADOS

- Pendiente de commit en la rama `practica-ionic`.

