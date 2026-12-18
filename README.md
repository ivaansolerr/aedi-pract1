# Aplicación Web de Obras y Debates de Ficción

> **Asignatura**: Aplicaciones Distribuidas en Internet (AEDI)  
> **Práctica 4**: Desarrollo del frontend con un framework JavaScript  
> **Metodología**: Spec-Driven Development (SDD) con asistencia de IA  

---

## 1. Descripción del Proyecto

Esta plataforma web permite a los usuarios explorar, buscar, crear, editar y eliminar obras de ficción (películas, series, libros, etc.) así como gestionar debates comunitarios asociados a cada obra. 

El sistema consta de:
1. **Backend REST API**: Desarrollado en Node.js con Express, PostgreSQL / memoria y autenticación JWT.
2. **Frontend Principal (`/frontend-vue`)**: Desarrollado con **Vue 3** (Composition API `<script setup>`), **Vite**, **Vue Router 4**, **Pinia**, y la biblioteca de componentes **PrimeVue 4**.
3. **Frontend Móvil (`/frontend-ionic`)**: Desarrollado con **Ionic Vue**, **TypeScript**, **Pinia** y **Axios**. El catálogo y la ficha son públicos y el inicio de sesión habilita la creación, edición y eliminación de obras.

---

## 2. Enlaces Rápidos a la Documentación SDD

Toda la documentación metodológica del proyecto se encuentra en el directorio [`docs/`](file:///c:/Users/ivans/Desktop/aedi-pract1/docs):
- [**`docs/ARCHITECTURE.md`**](file:///c:/Users/ivans/Desktop/aedi-pract1/docs/ARCHITECTURE.md): Arquitectura detallada del backend, base de datos y frontend (componentes, Pinia, router, servicios y flujo de datos).
- [**`docs/E2E_TEST_RUN.md`**](file:///c:/Users/ivans/Desktop/aedi-pract1/docs/E2E_TEST_RUN.md): Recorrido manual completo paso a paso con el backend real (matriz de comprobaciones, entradas y resultados obtenidos).
- [**`docs/AI_SUMMARY.md`**](file:///c:/Users/ivans/Desktop/aedi-pract1/docs/AI_SUMMARY.md): Registro acumulativo del uso, análisis crítico y validación de las propuestas de IA.
- [**`docs/iterations/`**](file:///c:/Users/ivans/Desktop/aedi-pract1/docs/iterations):
  - [Iteración 11: Setup Frontend, Axios y Autenticación con Pinia](file:///c:/Users/ivans/Desktop/aedi-pract1/docs/iterations/11-setupFrontendYAuth.md)
  - [Iteración 12: Catálogo de Obras, Búsqueda y Paginación Server-Side](file:///c:/Users/ivans/Desktop/aedi-pract1/docs/iterations/12-catalogoObrasYPaging.md)
  - [Iteración 13: Detalle de Obra, Creación, Edición y Confirmación de Borrado](file:///c:/Users/ivans/Desktop/aedi-pract1/docs/iterations/13-detalleYCrud.md)
  - [Iteración 14: Gestión del Recurso Secundario (Debates y Autoría)](file:///c:/Users/ivans/Desktop/aedi-pract1/docs/iterations/14-debatesFront.md)
  - [Iteración 15: Setup Frontend Ionic, TypeScript, Pinia, Axios y Capacitor](file:///c:/Users/ivans/Desktop/aedi-pract1/docs/iterations/15-setupFrontendIonic.md)
  - [Iteración 16: Autenticación Móvil Ionic con Guards y Persistencia](file:///c:/Users/ivans/Desktop/aedi-pract1/docs/iterations/16-autenticacionIonic.md)
  - [Iteración 17: Catálogo de Obras Móvil con Búsqueda, Filtros y Paginación Infinita](file:///c:/Users/ivans/Desktop/aedi-pract1/docs/iterations/17-catalogoObrasIonic.md)
  - [Iteración 18: Detalle de obra en Ionic](docs/iterations/18-detalleObraIonic.md)
  - [Iteración 19: Creación y edición de obras en Ionic](docs/iterations/19-creacionEdicionObrasIonic.md)
  - [Iteración 20: Eliminación de obras en Ionic](docs/iterations/20-eliminacionObrasIonic.md)
  - [Iteración 21: Validación integral de Ionic](docs/iterations/21-validacionIntegralIonic.md)
  - [Iteración 23: PWA instalable y despliegue](docs/iterations/23-pwaDespliegueIonic.md)
  - [Iteración 24: Aplicación nativa con Capacitor](docs/iterations/24-capacitorAppNativa.md)
  - [Iteración 25: Web Push y seguimiento de debates](docs/iterations/25-notificacionesPush.md)
- [Guía de configuración y pruebas de Web Push](docs/PUSH_NOTIFICATIONS.md)
- [Guía de despliegue e instalación de la PWA](docs/PWA_DEPLOYMENT.md)
- [Despliegue de producción en EasyPanel](docs/EASYPANEL_DEPLOYMENT.md)
- [Guía de compilación, ejecución e instalación en Android](docs/CAPACITOR_ANDROID.md)

---

## 3. Prerrequisitos

- **Node.js**: 20.19.x o posterior dentro de la rama 20, o 22.12.0 o posterior, según el requisito de Vite en Ionic (`node -v`).
- **npm**: Versión 9.x o superior (`npm -v`).

---

## 4. Instalación y Ejecución

### 4.1. Arrancar el Backend (API REST)
El backend corre por defecto en el puerto **4000**.
```bash
# Entrar a la carpeta del backend
cd backend

# Instalar dependencias
npm install

# Iniciar el servidor
npm start
```
*El backend quedará escuchando en `http://localhost:4000/api`.*

### 4.2. Arrancar el Frontend Principal (Vue 3)
```bash
# En una nueva terminal, entrar al frontend de Vue
cd frontend-vue

# Instalar dependencias
npm install

# Iniciar servidor de desarrollo Vite
npm run dev
```
*La aplicación web estará accesible en **`http://localhost:5173`**.*

### 4.3. Arrancar el Frontend Móvil (Ionic Vue)
```bash
# En una nueva terminal, entrar al frontend Ionic
cd frontend-ionic

# Instalar dependencias
npm install

# Iniciar servidor de desarrollo Vite
npm run dev
```
*La aplicación móvil estará accesible en **`http://localhost:8100`**.*

Para abrir Ionic desde un móvil de la misma red, deja Express en ejecución y usa la IP local del equipo que lo ejecuta. Abre otra terminal en `frontend-ionic` con esa misma IP en la URL de la API. Sustituye `IP_DEL_EQUIPO` por la dirección real.

```bash
VITE_API_BASE_URL=http://IP_DEL_EQUIPO:4000/api npm run dev -- --host 0.0.0.0
```

En el navegador del dispositivo, abre `http://IP_DEL_EQUIPO:8100`. La tarjeta **Estado del servidor** debe mostrar **Backend conectado**. En un emulador Android estándar puedes usar `10.0.2.2` en ambas URLs para acceder al anfitrión.

---

## 5. Variables de Configuración

### Backend (`backend/.env`)
Existe una plantilla en `backend/.env.example`:
```env
PORT=4000
JWT_SECRET=dev-secret-change-me
DATABASE_URL=postgresql://postgres:postgrespassword@localhost:5432/aedi_fiction_db
SUPABASE_URL=https://tu-proyecto.supabase.co
SUPABASE_KEY=tu-clave-anon-o-service-role
```

### Frontend Vue (`frontend-vue/.env`)
Existe una plantilla en `frontend-vue/.env.example`:
```env
VITE_API_BASE_URL=http://localhost:4000/api
```

### Frontend Ionic (`frontend-ionic/.env`)
Existe una plantilla en `frontend-ionic/.env.example`:
```env
VITE_API_BASE_URL=http://localhost:4000/api
```

El build de producción de Ionic requiere `VITE_API_BASE_URL` con una URL HTTPS terminada en `/api`. La [guía de despliegue](docs/PWA_DEPLOYMENT.md) describe la configuración de Caddy, Express y PostgreSQL. La URL pública queda pendiente de un servidor y un dominio.

---

## 6. Usuario de Prueba y Credenciales Demo

El backend de desarrollo crea una cuenta demo para las pruebas locales.

| Campo | Valor |
| :--- | :--- |
| **Email** | `ana@test.com` |
| **Contraseña** | `12345678` |
| **Nombre de usuario** | `ana` |

> Al iniciar sesión con este usuario, se habilitan las opciones para crear nuevas obras, editar obras existentes, eliminar obras (con diálogo modal destructivo de confirmación) y publicar o borrar debates propios.

---

## 7. Ejecución de Pruebas

### 7.1. Pruebas Automatizadas del Frontend (Vitest)
El proyecto cuenta con **62 pruebas unitarias y de integración** distribuidas en 14 suites que cubren componentes, vistas, stores de Pinia y servicios API:
```bash
cd frontend-vue
npm test
npm run build
```
*Resultado: **14/14 test suites superadas, 62/62 tests pasando (100%)**.*

### 7.2. Pruebas Automatizadas del Backend
```bash
cd backend
npm test
```

### 7.3. Pruebas Manuales End-to-End con Backend Real
El recorrido completo del flujo funcional (Login -> Crear Obra -> Localizar en catálogo con búsqueda y paginación -> Consultar detalle -> Crear debate -> Eliminar debate -> Editar obra -> Eliminar obra con confirmación -> Logout) está documentado paso a paso con tabla de resultados en [**`docs/E2E_TEST_RUN.md`**](file:///c:/Users/ivans/Desktop/aedi-pract1/docs/E2E_TEST_RUN.md).

### 7.4. Pruebas de Ionic

Instala las dependencias de `backend`, `frontend-ionic` y `frontend-vue` para ejecutar la regresión completa. Los comandos de Ionic se ejecutan desde `frontend-ionic`.

```bash
npx playwright install chromium
npm run lint
VITE_API_BASE_URL=https://debates.example.org/api npm run build
npm run test:unit
npm run test:e2e
npm run test:e2e:real
npm run test:e2e:pwa
```

`test:e2e` ejecuta la suite con peticiones interceptadas. `test:e2e:real` levanta un Express aislado con base en memoria y ambos frontends en la interfaz local. Usa los puertos 4400, 8210 y 5273, configurables con `E2E_BACKEND_PORT`, `E2E_IONIC_PORT` y `E2E_VUE_PORT`. Los recorridos y resultados están en [E2E_TEST_RUN_IONIC.md](docs/E2E_TEST_RUN_IONIC.md).

`test:e2e:pwa` ejecuta dos builds de Ionic en Chromium y comprueba el arranque offline, la caché, la recuperación de red y la actualización del Service Worker. [Validación de la PWA](docs/PWA_DEPLOYMENT.md#validación-reproducible)

---

## 8. Relación de Apartados Adicionales Implementados (+2,0 Puntos)

La aplicación cubre los cuatro apartados adicionales principales propuestos en la rúbrica oficial de la práctica (hasta 2 puntos):

| Apartado Adicional | Puntuación | Detalle de Implementación |
| :--- | :---: | :--- |
| **Búsqueda integrada con la paginación** | **+0,5 pt** | Implementado en `WorksFilterBar.vue` y `works.js`. La búsqueda envía los criterios al backend (`GET /api/works?search=...&page=...&limit=...`) con debounce de 300 ms, sincroniza la paginación a la página 1 ante cada búsqueda, muestra estados de sin resultados y botón para restablecer filtros. |
| **Navegación mediante un router** | **+0,5 pt** | Implementado en `src/router/index.js` con **Vue Router 4** en modo HTML5 History (`/`, `/works`, `/works/new`, `/works/:id`, `/works/:id/edit`, `/login`). Soporta navegación atrás/adelante coherente, URLs amigables y guardia global de navegación (`router.beforeEach`) con redirección segura `?redirect=...`. |
| **Biblioteca de componentes UI** | **+0,5 pt** | Integración transversal de **PrimeVue 4** con preset **Aura** y **PrimeIcons**. Uso de `DataTable`, `Card`, `Tag`, `Button`, `InputText`, `Select`, `Paginator`, `ProgressBar`, `Toast` (con `ToastService`) y `ConfirmDialog` (con `ConfirmationService`). |
| **Gestión de un recurso secundario** | **+0,5 pt** | Implementado en `WorkDebatesSection.vue`, `DebateCard.vue` y `debates.js`. Permite listar debates asociados a una obra, crear debates con validación y eliminarlos con confirmación. Incorpora **regla estricta de autoría**: únicamente el creador del debate visualiza el botón de borrado (`authStore.user.id === debate.user_id`). |

---

## 9. Limitaciones Conocidas

1. **Registro de usuarios y edición de perfil en frontend**: El backend dispone de los endpoints correspondientes (`POST /api/auth/register`, etc.), pero la interfaz del frontend se ha centrado en el flujo de inicio de sesión con usuarios existentes, como permite explícitamente el enunciado.
2. **Mensajería privada en tiempo real**: Los mensajes directos y notificaciones en tiempo real vía Supabase Realtime forman parte de la arquitectura base del backend desarrollada en la práctica 1 y se reservan para etapas posteriores de integración completa.

