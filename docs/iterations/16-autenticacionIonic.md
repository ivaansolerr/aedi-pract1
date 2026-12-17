# Iteración 16 - Autenticación y gestión de sesión en Ionic

## SPEC

### Objetivo

Implementar el sistema de autenticación del frontend móvil Ionic Vue, reutilizando la lógica del frontend anterior y el sistema JWT del backend existente, permitiendo iniciar sesión, mantenerla activa, cerrar sesión y controlar el acceso a funcionalidades privadas.

### Requisitos

- La pestaña Cuenta debe mostrar una interfaz diferente dependiendo de si el usuario está autenticado o es visitante.
- Un visitante debe poder acceder a un formulario de inicio de sesión adaptado a dispositivos móviles mediante componentes de Ionic.
- El formulario debe validar los campos obligatorios y el formato del correo electrónico antes de realizar la petición al backend.
- Si las credenciales son incorrectas o se produce un error de conexión, la aplicación debe mostrar un mensaje comprensible y permitir reintentar la operación.
- Debe reutilizarse el servicio de autenticación del frontend Vue, adaptándolo a TypeScript y al cliente HTTP configurado en la iteración anterior.
- Debe existir un store de autenticación en Pinia que gestione el usuario, el token JWT, el estado de sesión y los estados de carga y error.
- La sesión debe persistir al recargar o volver a abrir la aplicación.
- La aplicación debe comprobar la validez de la sesión almacenada mediante el endpoint `GET /api/auth/me`.
- Un usuario autenticado debe poder consultar su nombre de usuario y cerrar sesión desde la pestaña Cuenta.
- Al cerrar sesión o detectar un token inválido o caducado, deben eliminarse las credenciales almacenadas y actualizarse el estado reactivo de la aplicación.
- Las rutas que requieran autenticación deben estar protegidas mediante guardias de navegación. El catálogo y la pantalla de inicio deben seguir siendo accesibles para los visitantes.
- La navegación hacia atrás, incluyendo los gestos habituales de dispositivos móviles, no debe permitir acceder a contenido privado tras cerrar sesión.
- La interfaz debe proporcionar indicadores de carga y evitar múltiples envíos simultáneos del formulario.
- Deben implementarse pruebas unitarias y de integración para los servicios, el store, la interfaz de autenticación y las guardias de navegación.
- Deben mantenerse las comprobaciones de lint, tipado, compilación y pruebas establecidas en la iteración anterior.

### Fuera de alcance

- Registro de nuevos usuarios.
- Recuperación o modificación de contraseña.
- Autenticación mediante redes sociales o servicios externos.
- Edición del perfil de usuario.
- Autenticación biométrica.
- Implementación del catálogo y CRUD de obras.
- Gestión de debates y comentarios.
- Generación de aplicaciones nativas.
- Notificaciones push.

---

## PLAN

1. **Extensión de tipos TypeScript (`src/types/models.ts`)**:
   - Añadir las interfaces de autenticación alineadas con `backend/src/controllers/authController.js`:
     * `LoginCredentials`: `{ email: string; password: string }`.
     * `LoginResponse`: `{ token: string; user: User; message?: string }`.
     * `ProfileResponse`: `{ user: User }`.

2. **Servicio de autenticación en TypeScript (`src/services/authService.ts`)**:
   - Reutilizar el contrato de `frontend-vue/src/services/authService.js` adaptándolo a TypeScript y al cliente `api` de `src/services/api.ts`:
     * `login(credentials: LoginCredentials): Promise<LoginResponse>` invocando `POST /auth/login`.
     * `getProfile(): Promise<ProfileResponse>` invocando `GET /auth/me`.
   - Mantener fuera del servicio de UI el método `register` al quedar el registro fuera de alcance en esta iteración.

3. **Store de autenticación en Pinia (`src/stores/auth.ts`)**:
   - Reutilizar y tipar la lógica de `frontend-vue/src/stores/auth.js` mediante `defineStore('auth', () => { ... })`:
     * Estado reactivo: `token`, `user`, `isLoading`, `errorMessage`, `isInitialized` y getter `isAuthenticated`.
     * `initializeAuth()`: lee `auth_token` y `auth_user` desde `localStorage`; si existe token guardado, valida la sesión invocando `fetchCurrentUser()` (`GET /api/auth/me`).
     * `login(credentials)`: evita envíos concurrentes comprobando `isLoading.value`, llama a `authService.login()`, persiste `auth_token` y `auth_user` en `localStorage`, limpia errores previos y captura mensajes claros ante credenciales inválidas (`401`) o errores de red.
     * `fetchCurrentUser()`: invoca `authService.getProfile()`, sincroniza `user` en estado y `localStorage`, y si el backend devuelve error (`401` / token inválido o caducado) ejecuta `logout()`.
     * `logout()`: limpia `token`, `user`, `errorMessage` y elimina `auth_token` y `auth_user` de `localStorage`.
   - **Sincronización con interceptor `401` (`src/services/api.ts`)**:
     * Registrar un manejador desacoplado (`setUnauthorizedHandler`) para que, cuando cualquier petición distinta a `/auth/login` reciba HTTP `401`, además de limpiar `localStorage` se ejecute la limpieza reactiva de `useAuthStore` de forma inmediata.

4. **Restauración y verificación de sesión al arrancar (`src/main.ts`)**:
   - Tras registrar `Pinia`, `IonicVue` y `router`, conectar `setUnauthorizedHandler` con `useAuthStore(pinia).logout()` y lanzar `authStore.initializeAuth()` tras `router.isReady()` para validar la sesión persistida contra `GET /api/auth/me` sin bloquear el primer renderizado si el servidor no responde.

5. **Guardias de navegación y protección del historial móvil (`src/router/index.ts`)**:
   - Mantener públicas las rutas de bienvenida y catálogo (`/tabs/home`, `/tabs/works`) y la pestaña `/tabs/account` (con vista condicional).
   - Declarar las rutas de autenticación y contenido privado:
     * `/login` (`LoginPage.vue`, `meta: { guestOnly: true }`): si ya hay sesión activa, redirige con `replace: true` a `/tabs/account`.
     * `/tabs/account` (`AccountPage.vue`, sustituyendo a `AccountPlaceholderPage.vue`).
     * `/tabs/account/session` (`PrivateSessionPage.vue`, `meta: { requiresAuth: true }`): vista privada protegida para validar el control de acceso y la navegación atrás tras cerrar sesión.
   - Configurar guardia global `router.beforeEach`:
     * Rutas con `meta.requiresAuth`: si `!authStore.isAuthenticated`, redirige con `replace: true` a `/login?redirect=...`.
     * Rutas con `meta.guestOnly`: si `authStore.isAuthenticated`, redirige con `replace: true` a `/tabs/account`.
   - **Protección frente a navegación hacia atrás / gestos móviles tras `logout()`**:
     * Al cerrar sesión en `AccountPage.vue` o `PrivateSessionPage.vue`, navegar mediante reemplazo de historial (`router.replace('/tabs/account')`) para no dejar rutas privadas apiladas en el historial.
     * En `PrivateSessionPage.vue`, añadir comprobación en `onIonViewWillEnter` y `watch(() => authStore.isAuthenticated)` para redirigir inmediatamente si el usuario vuelve atrás tras haber cerrado sesión.

6. **Interfaz móvil de Login, Cuenta y vista privada (`src/views/`)**:
   - **`src/views/LoginPage.vue`**:
     * Diseño móvil con `IonPage`, `IonHeader`, `IonToolbar`, `IonButtons`, `IonBackButton`, `IonContent`, `IonCard`, `IonList`, `IonItem`, `IonInput`, `IonButton`, `IonSpinner` e `IonText`, más `toastController`.
     * Validación en cliente previa al envío: email obligatorio, formato de correo electrónico válido y contraseña obligatoria, con mensajes de error bajo cada campo.
     * Deshabilitación del formulario y botón de envío mientras `authStore.isLoading` sea `true`, mostrando `IonSpinner` para evitar dobles envíos.
     * Bloque de error comprensible cuando fallen las credenciales o la conexión, permitiendo reintentar sin perder los datos introducidos.
     * Tarjeta de ayuda con credenciales de prueba (`ana@test.com` / `12345678`) y botón para autorrellenar.
     * Redirección con `replace: true` a `route.query.redirect` o `/tabs/account` tras autenticar con éxito.
   - **`src/views/AccountPage.vue`** (sustituye a `AccountPlaceholderPage.vue`):
     * **Modo visitante**: muestra estado de visitante y botón "Iniciar sesión" hacia `/login`.
     * **Modo autenticado**: muestra `username`, correo electrónico, badge de sesión verificada, enlace a `/tabs/account/session` y botón "Cerrar sesión" que limpia credenciales y muestra notificación `IonToast`.
   - **`src/views/PrivateSessionPage.vue`**:
     * Vista protegida (`meta: { requiresAuth: true }`) que muestra los detalles de la sesión activa verificada (`id`, `username`, `email`) y permite cerrar sesión reemplazando el historial.
   - **`src/views/HomePage.vue`**:
     * Mostrar un resumen compacto del estado de sesión (visitante o nombre del usuario autenticado) manteniendo las acciones rápidas y el comprobador `GET /health`.

7. **Pruebas automáticas y verificación integral**:
   - Crear pruebas unitarias y de integración con Vitest (`authService.spec.ts`, `auth.spec.ts`, `LoginPage.spec.ts`, `AccountPage.spec.ts`, `routerAuthGuards.spec.ts`).
   - Actualizar `TabsLayout.spec.ts`, `HomePage.spec.ts` y la suite E2E `tests/e2e/app.spec.ts` (Playwright sobre puerto `8100`).
   - Ejecutar `npm run lint`, `npm run test:unit`, `npm run build` y `npm run test:e2e`.

### Decisiones relevantes

- **Ruta dedicada `/login` + vista condicional en `/tabs/account`**: Se mantiene `/tabs/account` siempre accesible en la barra de pestañas mostrando contenido adaptado al estado de sesión (acceso a login para visitantes; perfil básico y cierre de sesión para autenticados), evitando bloquear una pestaña principal con una redirección forzada al pulsar sobre ella.
- **Doble defensa frente a la navegación atrás móvil**: Combinar `router.beforeEach` + `replace: true` en `logout()` con comprobación en `onIonViewWillEnter` y `watch` reactivo neutraliza tanto el botón Atrás del navegador como la caché de páginas de `ion-router-outlet` en gestos nativos.
- **Validación de token almacenado al arrancar con `GET /api/auth/me`**: Evita falsos positivos de sesión activa cuando el token persistido en `localStorage` haya caducado o haya sido revocado en el backend.

### Riesgos y dudas

- **Caché de vistas en `ion-router-outlet` tras `logout()`**: Ionic conserva instancias de páginas visitadas en el DOM; queda verificado explícitamente en tests de integración y E2E que el usuario no puede regresar a una vista privada tras cerrar sesión.
- **Pruebas E2E con Playwright sin backend real activo**: En `tests/e2e/app.spec.ts`, los flujos de login y `GET /api/auth/me` se interceptan con `page.route()` de Playwright para garantizar determinismo cuando el backend no está arrancado.

---

## TEST_PLAN

### Pruebas automáticas previstas

Se emplearán pruebas unitarias y de integración con `vitest` y `@vue/test-utils` (`jsdom`), pruebas E2E con `@playwright/test` (`Mobile Chrome` / `Pixel 7`, puerto `8100`) y comprobaciones de calidad estática y compilación (`npm run lint` y `npm run build`).

| Origen / Archivo | Caso | Resultado esperado | Resultado obtenido |
|---|---|---|---|
| **Nueva** (`authService.spec.ts`) | `authService.login()` con credenciales | Envía `POST /auth/login` con email y contraseña y retorna `{ token, user }` | OK (`POST /auth/login` enviado y respuesta retornada) |
| **Nueva** (`authService.spec.ts`) | `authService.getProfile()` con sesión activa | Envía `GET /auth/me` y retorna `{ user }` | OK (`GET /auth/me` enviado y perfil retornado) |
| **Nueva** (`auth.spec.ts`) | Estado inicial de `useAuthStore` sin datos en `localStorage` | `token=null`, `user=null`, `isAuthenticated=false` | OK (Estado inicial limpio sin sesión) |
| **Nueva** (`auth.spec.ts`) | `initializeAuth()` con token válido en `localStorage` | Restaura token y valida sesión llamando a `GET /api/auth/me` actualizando `user` | OK (Sesión restaurada y perfil validado con `GET /auth/me`) |
| **Nueva** (`auth.spec.ts`) | `initializeAuth()` con token inválido o caducado en `GET /api/auth/me` | Ejecuta `logout()`, elimina credenciales de `localStorage` y deja `isAuthenticated=false` | OK (Credenciales limpiadas e `isAuthenticated=false`) |
| **Nueva** (`auth.spec.ts`) | `login()` exitoso en `useAuthStore` | Persiste `auth_token` y `auth_user` en `localStorage`, activa `isAuthenticated` y gestiona `isLoading` | OK (Token y usuario persistidos en `localStorage` y estado) |
| **Nueva** (`auth.spec.ts`) | `login()` con credenciales incorrectas o fallo de red | Captura error, mantiene sesión inactiva y expone mensaje comprensible en `errorMessage` | OK (Error capturado en `errorMessage` y sesión inactiva) |
| **Nueva** (`auth.spec.ts`) | Prevención de envíos concurrentes en `login()` | Ignora o bloquea un segundo envío mientras `isLoading` es `true` | OK (`authService.login` invocado una sola vez) |
| **Nueva** (`auth.spec.ts`) | `logout()` e interceptor `401` sincronizado | Limpia `token`, `user` y `localStorage` al cerrar sesión o recibir `401` en ruta protegida | OK (Limpieza reactiva y de `localStorage` tras `401`) |
| **Nueva** (`LoginPage.spec.ts`) | Validación de campos vacíos y formato de email inválido | Muestra mensajes de error en cliente y no llama a `authStore.login()` | OK (Errores de validación mostrados sin llamada HTTP) |
| **Nueva** (`LoginPage.spec.ts`) | Envío en curso (`isLoading=true`) y error con reintento | Deshabilita botón, muestra `IonSpinner`, muestra error ante fallo y permite reintentar | OK (`disabled` activo, `IonSpinner` visible y reintento exitoso) |
| **Nueva** (`LoginPage.spec.ts`) | Login exitoso y credenciales demo | Autorellena demo (`ana@test.com`), autentica y redirige con `replace` | OK (Credenciales demo rellenadas y `router.replace` ejecutado) |
| **Nueva** (`AccountPage.spec.ts`) | Pestaña Cuenta en modo visitante vs modo autenticado | Muestra botón "Iniciar sesión" a visitantes y nombre de usuario + "Cerrar sesión" a autenticados | OK (Renderizado condicional visitante/autenticado verificado) |
| **Nueva** (`AccountPage.spec.ts`) | Cierre de sesión desde la pestaña Cuenta | Ejecuta `logout()`, limpia estado/almacenamiento y vuelve al estado de visitante | OK (Sesión cerrada y vista cambiada a modo visitante) |
| **Nueva** (`routerAuthGuards.spec.ts`) | Acceso público vs rutas protegidas y navegación atrás tras logout | Visitantes acceden a `/tabs/home` y `/tabs/works`, son redirigidos a `/login` desde `/tabs/account/session`, y tras `logout()` no pueden volver atrás a la ruta privada | OK (Guardias y bloqueo atrás verificados) |
| **Existente actualizada** (`TabsLayout.spec.ts`, `HomePage.spec.ts`) | Integración con `Pinia` y estado de sesión en portada/pestañas | Renderizan correctamente con `createPinia` sin romper pruebas previas | OK (Suites `TabsLayout.spec.ts` y `HomePage.spec.ts` pasando) |
| **Existente actualizada** (`app.spec.ts`) | Flujo E2E Playwright (`Mobile Chrome`, puerto `8100`) | Visitante navega a Cuenta -> Login (mock API) -> accede a ruta privada -> cierra sesión y comprueba bloqueo al volver atrás | OK (2/2 specs E2E pasando en 6.3 s sobre `http://localhost:8100`) |
| **Existente** (`npm run lint`, `npm run build`) | ESLint (`--max-warnings 0`), Prettier, `vue-tsc` y `vite build` | Finalizan con código `0`, sin errores ni advertencias | OK (0 errores, 0 advertencias y build limpio) |

### Tests automáticos previstos

- **Pruebas unitarias nuevas (Vitest)**:
  - `frontend-ionic/tests/unit/authService.spec.ts` (2 tests)
  - `frontend-ionic/tests/unit/auth.spec.ts` (7 tests)
  - `frontend-ionic/tests/unit/LoginPage.spec.ts` (4 tests)
  - `frontend-ionic/tests/unit/AccountPage.spec.ts` (3 tests)
  - `frontend-ionic/tests/unit/routerAuthGuards.spec.ts` (4 tests)
- **Pruebas existentes actualizadas**:
  - `frontend-ionic/tests/unit/TabsLayout.spec.ts` (2 tests) y `frontend-ionic/tests/unit/HomePage.spec.ts` (2 tests)
  - `frontend-ionic/tests/e2e/app.spec.ts` (2 specs E2E en `http://localhost:8100`)

Total ejecutado en `frontend-ionic`: **9 suites unitarias (31/31 tests pasando, 100%)**, **2 specs E2E Playwright pasando (100%)**, `npm run lint` y `npm run build` superados sin errores.

---

## AI_LOG

### Herramienta usada

- Herramienta: Antigravity
- Modelo: Gemini 4 Hydrogen
- Tipo: asistente de desarrollo

### Uso realizado

Se usó la IA para:
- Adaptar el formato de la `SPEC` de la iteración 16 en `docs/iterations/16-autenticacionIonic.md` y redactar el `PLAN` y `TEST_PLAN`.
- Extender `src/types/models.ts` con `LoginCredentials`, `LoginResponse` y `ProfileResponse`, y añadir `setUnauthorizedHandler` en `src/services/api.ts` para sincronizar respuestas `401` con el estado reactivo.
- Crear `src/services/authService.ts` (`login`, `getProfile`) y `src/stores/auth.ts` (`useAuthStore` con `initializeAuth`, `login`, `logout`, `fetchCurrentUser` y bloqueo de envíos concurrentes).
- Configurar guardias de navegación en `src/router/index.ts` (`meta.requiresAuth`, `meta.guestOnly`), inicializar la sesión en `src/main.ts` e implementar `LoginPage.vue`, `AccountPage.vue`, `PrivateSessionPage.vue` y el resumen de sesión en `HomePage.vue`.
- Desarrollar 20 nuevas pruebas unitarias y de integración en Vitest (alcanzando 31 tests en 9 suites), ampliar `tests/e2e/app.spec.ts` con el flujo E2E móvil de autenticación y cierre de sesión, y validar `npm run lint` y `npm run build`.

### Prompts importantes

- "te he dejado ya las specs de la iteración 16, adaptalas para que el formato concuerde con el resto de iteraciones y completa el documento"
- "en src/main.ts ejecuta initializeAuth() después de montar la app para no bloquear el arranque si el backend no responde, y protege PrivateSessionPage con watch y onIonViewWillEnter"
- "en LoginPage.spec.ts comprueba la prop disabled mediante findAllComponents(IonButton) y verifica que el submit no invoca authService.login mientras isLoading sea true"
- "en el test E2E de Playwright ajusta la expresión regular de redirect a /\\/login\\?redirect=\\/tabs\\/account\\/session$/ porque Vue Router mantiene las barras sin codificar en la query"
- "comienza con la implementación"

### Resultado

Implementación completa y validada del flujo de autenticación JWT, persistencia de sesión con validación mediante `GET /api/auth/me`, pestaña Cuenta condicional, formulario móvil de login con validación y guardias de navegación con bloqueo atrás tras cerrar sesión. El frontend Ionic alcanza 31 pruebas unitarias en 9 suites (100%), 2 specs E2E en Playwright (100%), lint limpio y build de producción correcto.

### Decisión del estudiante

- Reutilizar el servicio y store de autenticación de `frontend-vue` adaptados a TypeScript estricto e Ionic Vue 9.
- Mantener accesibles las pestañas públicas (`Inicio`, `Obras`, `Cuenta` condicional) y proteger las rutas privadas con `meta.requiresAuth` más reemplazo de historial al cerrar sesión.
- Excluir registro, recuperación de contraseña, edición de perfil, catálogo/CRUD de obras y debates de esta iteración.

### Correcciones manuales

- Ejecución no bloqueante de `authStore.initializeAuth()` tras `app.mount('#app')` en `src/main.ts`, combinada con `watch` y `onIonViewWillEnter` en `src/views/PrivateSessionPage.vue`.
- Ajuste en `tests/unit/LoginPage.spec.ts` usando `findAllComponents(IonButton)` para verificar `props('disabled')` y el bloqueo del envío en entorno `jsdom`.
- Ajuste de la aserción de URL en `tests/e2e/app.spec.ts` para el parámetro `redirect=/tabs/account/session` sin codificación porcentual de `/`.

---

## COMMITS RELACIONADOS

- Pendiente de commit en la rama `practica-ionic`.
