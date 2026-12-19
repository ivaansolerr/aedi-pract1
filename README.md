# Aplicación Web de Obras y Debates de Ficción

> **Asignatura**: Aplicaciones Distribuidas en Internet (AEDI)
>
> **Práctica**: Aplicaciones web en dispositivos móviles con Ionic Vue
>
> **Metodología**: Spec-Driven Development (SDD) con asistencia de IA  

## Acceso y recorrido de corrección

- [PWA pública de Debates de Ficción](https://debatesficcion.duckdns.org/). La URL corresponde al despliegue existente. Las correcciones de esta revisión están en el código de la entrega y siguen pendientes de publicación.
- Para repetir el CRUD en local, usa la cuenta demo de la sección 6 y busca por el título de la obra que acabas de crear. Para probar filtros, paginación, debates y Web Push con dos cuentas, sigue la [guía de datos de ejemplo](docs/DATOS_EJEMPLO.md) y el [recorrido de Web Push](docs/PUSH_NOTIFICATIONS.md#validación-reproducible).
- **iPhone físico, versión pública anterior a la revisión final.** [CRUD completo](docs/evidence/iphone/crud-completo.mp4) · [PWA sin conexión](docs/evidence/iphone/pwa-sin-conexion.mp4) · [Web Push](docs/evidence/iphone/notifiaciones-push.mp4).
- **Android.** [Vídeo de Capacitor Share del APK anterior](docs/evidence/android/prueba-android.mp4) · [APK release definitivo y verificación](docs/CAPACITOR_ANDROID.md#verificación-del-apk-release-definitivo).
- [Resultados automatizados de la última revisión y resultados manuales de la versión desplegada](docs/E2E_TEST_RUN_IONIC.md#revisión-final-de-la-entrega-móvil).

## 1. Descripción del Proyecto

Esta plataforma web permite a los usuarios explorar, buscar, crear, editar y eliminar obras de ficción (películas, series, libros, etc.) así como gestionar debates comunitarios asociados a cada obra. 

El sistema consta de:
1. **Backend REST API**: Desarrollado en Node.js con Express, PostgreSQL / memoria y autenticación JWT.
2. **Frontend Principal (`/frontend-vue`)**: Desarrollado con **Vue 3** (Composition API `<script setup>`), **Vite**, **Vue Router 4**, **Pinia**, y la biblioteca de componentes **PrimeVue 4**.
3. **Frontend Móvil (`/frontend-ionic`)**: Desarrollado con **Ionic Vue**, **TypeScript**, **Pinia** y **Axios**. La entrada principal muestra el login cuando no hay sesión. Los enlaces directos a fichas de obras y debates son públicos. La sesión habilita las escrituras y se puede cerrar desde Obras o Cuenta.

---

## 2. Enlaces Rápidos a la Documentación SDD

Toda la documentación metodológica del proyecto se encuentra en el directorio [`docs/`](docs):
- [**`docs/ARCHITECTURE.md`**](docs/ARCHITECTURE.md): Arquitectura detallada del backend, base de datos y frontend (componentes, Pinia, router, servicios y flujo de datos).
- [**`docs/E2E_TEST_RUN.md`**](docs/E2E_TEST_RUN.md): Recorrido manual completo paso a paso con el backend real (matriz de comprobaciones, entradas y resultados obtenidos).
- [**`docs/AI_SUMMARY.md`**](docs/AI_SUMMARY.md): Registro acumulativo del uso, análisis crítico y validación de las propuestas de IA.
- [**`docs/iterations/`**](docs/iterations):
  - [Iteración 11: Setup Frontend, Axios y Autenticación con Pinia](docs/iterations/11-setupFrontendYAuth.md)
  - [Iteración 12: Catálogo de Obras, Búsqueda y Paginación Server-Side](docs/iterations/12-catalogoObrasYPaging.md)
  - [Iteración 13: Detalle de Obra, Creación, Edición y Confirmación de Borrado](docs/iterations/13-detalleYCrud.md)
  - [Iteración 14: Gestión del Recurso Secundario (Debates y Autoría)](docs/iterations/14-debatesFront.md)
  - [Iteración 15: Setup Frontend Ionic, TypeScript, Pinia, Axios y Capacitor](docs/iterations/15-setupFrontendIonic.md)
  - [Iteración 16: Autenticación Móvil Ionic con Guards y Persistencia](docs/iterations/16-autenticacionIonic.md)
  - [Iteración 17: Catálogo de Obras Móvil con Búsqueda, Filtros y Paginación Infinita](docs/iterations/17-catalogoObrasIonic.md)
  - [Iteración 18: Detalle de obra en Ionic](docs/iterations/18-detalleObraIonic.md)
  - [Iteración 19: Creación y edición de obras en Ionic](docs/iterations/19-creacionEdicionObrasIonic.md)
  - [Iteración 20: Eliminación de obras en Ionic](docs/iterations/20-eliminacionObrasIonic.md)
  - [Iteración 21: Validación integral de Ionic](docs/iterations/21-validacionIntegralIonic.md)
  - [Iteración 22: Debates y navegación por pestañas](docs/iterations/22-debatesIonic.md)
  - [Iteración 23: PWA instalable y despliegue](docs/iterations/23-pwaDespliegueIonic.md)
  - [Iteración 24: Aplicación nativa con Capacitor](docs/iterations/24-capacitorAppNativa.md)
  - [Iteración 25: Web Push y seguimiento de debates](docs/iterations/25-notificacionesPush.md)
- [Guía de configuración y pruebas de Web Push](docs/PUSH_NOTIFICATIONS.md)
- [Guía de despliegue e instalación de la PWA](docs/PWA_DEPLOYMENT.md)
- [Despliegue de producción en EasyPanel](docs/EASYPANEL_DEPLOYMENT.md)
- [Guía de compilación, ejecución e instalación en Android](docs/CAPACITOR_ANDROID.md)

---

## 3. Prerrequisitos

- **Node.js**: 24.15.0 o posterior dentro de la rama 24, o 26.0.0 o posterior, para ejecutar también el lint y las pruebas de Ionic y las herramientas de Capacitor (`node -v`).
- **npm**: Versión 9.x o superior (`npm -v`).

---

## 4. Instalación y Ejecución

### 4.1. Arrancar el Backend (API REST)
El backend corre por defecto en el puerto **4000**.
```bash
# Entrar a la carpeta del backend
cd backend

# Instalar dependencias
npm ci

# Iniciar el servidor
npm start
```
*El backend quedará escuchando en `http://localhost:4000/api`.*

### 4.2. Arrancar el Frontend Principal (Vue 3)
```bash
# En una nueva terminal, entrar al frontend de Vue
cd frontend-vue

# Instalar dependencias
npm ci

# Iniciar servidor de desarrollo Vite
npm run dev
```
*La aplicación web estará accesible en **`http://localhost:5173`**.*

### 4.3. Arrancar el Frontend Móvil (Ionic Vue)
```bash
# En una nueva terminal, entrar al frontend Ionic
cd frontend-ionic

# Instalar dependencias
npm ci

# Iniciar servidor de desarrollo Vite
npm run dev
```
*La aplicación móvil estará accesible en **`http://localhost:8100`**.*

Para abrir Ionic desde un móvil de la misma red, deja Express en ejecución y usa la IP local del equipo que lo ejecuta. Abre otra terminal en `frontend-ionic` con esa misma IP en la URL de la API. Sustituye `IP_DEL_EQUIPO` por la dirección real.

```bash
VITE_API_BASE_URL=http://IP_DEL_EQUIPO:4000/api npm run dev -- --host 0.0.0.0
```

En el navegador del dispositivo, abre `http://IP_DEL_EQUIPO:8100`. Verás el login si no hay sesión. Tras iniciar sesión, abre **Inicio**. La tarjeta **Estado del servidor** debe mostrar **Backend conectado**. En un emulador Android estándar puedes usar `10.0.2.2` en ambas URLs para acceder al anfitrión.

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

El build de producción de Ionic requiere `VITE_API_BASE_URL` con una URL HTTPS terminada en `/api`. La [guía de despliegue](docs/PWA_DEPLOYMENT.md) describe la configuración de Caddy, Express y PostgreSQL. El despliegue existente está disponible en el enlace público al principio de esta página.

---

## 6. Usuario de Prueba y Credenciales Demo

El backend de desarrollo crea una cuenta demo para las pruebas locales.

| Campo | Valor |
| :--- | :--- |
| **Email** | `ana@test.com` |
| **Contraseña** | `12345678` |
| **Nombre de usuario** | `ana` |

> Al iniciar sesión con este usuario, se habilitan las opciones para crear nuevas obras, editar obras existentes, eliminar obras (con diálogo modal destructivo de confirmación) y publicar o borrar debates propios.

Para preparar la validación final de búsqueda, filtros, paginación y debates, consulta la [guía de carga de datos de ejemplo](docs/DATOS_EJEMPLO.md).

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
El recorrido completo del flujo funcional (Login -> Crear Obra -> Localizar en catálogo con búsqueda y paginación -> Consultar detalle -> Crear debate -> Eliminar debate -> Editar obra -> Eliminar obra con confirmación -> Logout) está documentado paso a paso con tabla de resultados en [**`docs/E2E_TEST_RUN.md`**](docs/E2E_TEST_RUN.md).

### 7.4. Pruebas de Ionic

Instala las dependencias de `backend`, `frontend-ionic` y `frontend-vue` para ejecutar la regresión completa. Los comandos de Ionic se ejecutan desde `frontend-ionic`.

```bash
npx playwright install chromium
npm run lint
npm run typecheck:e2e
VITE_API_BASE_URL=https://debates.example.org/api npm run build
npm run test:unit
npm run test:e2e
npm run test:e2e:real
npm run test:e2e:pwa
```

`test:e2e` ejecuta la suite con peticiones interceptadas. `test:e2e:real` levanta un Express aislado con base en memoria y ambos frontends en la interfaz local. Usa los puertos 4400, 8210 y 5273, configurables con `E2E_BACKEND_PORT`, `E2E_IONIC_PORT` y `E2E_VUE_PORT`. Los recorridos y resultados están en [E2E_TEST_RUN_IONIC.md](docs/E2E_TEST_RUN_IONIC.md).

`test:e2e:pwa` ejecuta dos builds de Ionic en Chromium y comprueba el arranque offline, la caché, la recuperación de red y la actualización del Service Worker. [Validación de la PWA](docs/PWA_DEPLOYMENT.md#validación-reproducible)

---

## 8. Apartados adicionales de Ionic

| Apartado | Máximo | Implementación y evidencia |
| --- | ---: | --- |
| Recurso secundario con pestañas | 1 | La pestaña Debates tiene listado, ficha, creación y borrado. Express comprueba la autoría del borrado. [Iteración 22](docs/iterations/22-debatesIonic.md) |
| PWA instalable y desplegada | 1 | Manifiesto, iconos, Service Worker, arranque sin conexión y actualización con confirmación. [Instalación y validación](docs/PWA_DEPLOYMENT.md) |
| Notificaciones push | 1 | Express notifica a los seguidores cuando comenta otra cuenta. El permiso se solicita desde Cuenta y el cierre de sesión desvincula el dispositivo. [Configuración y evidencias](docs/PUSH_NOTIFICATIONS.md) |
| App nativa y API del dispositivo | 1 | Android con Capacitor Share desde las fichas de obras y debates. La web puede usar Web Share o el portapapeles. [Regeneración y pruebas de Android](docs/CAPACITOR_ANDROID.md) |

## 9. Limitaciones y preparación del ZIP

- En Ionic, la creación de cuentas de prueba se hace mediante la API. El registro, la edición de perfil, los contactos y los mensajes privados quedan fuera de la interfaz móvil.
- La PWA puede abrir su interfaz sin conexión después de la primera carga. Los datos del catálogo, el acceso con credenciales y las escrituras requieren conexión. Web Push se usa desde un navegador compatible con la PWA. El APK Android conserva los comentarios y el seguimiento.
- La cuenta demo local sirve para el backend con datos de desarrollo. Para el despliegue público, usa las instrucciones de la guía de datos de ejemplo para preparar cuentas de prueba. Mantén fuera del ZIP las credenciales privadas, los archivos de entorno locales y las claves de firma.
- Incluye los fuentes, los archivos de dependencias, la documentación SDD, las evidencias, los scripts de datos de ejemplo y el directorio `.git`. Excluye `node_modules`, `dist`, resultados de pruebas, artefactos de compilación y el proyecto Android regenerable. El procedimiento de Android recupera las personalizaciones desde el historial Git incluido en la entrega. [Regenerar Android](docs/CAPACITOR_ANDROID.md#regenerar-el-proyecto-android)
- Antes de empaquetar, comprueba los resultados y las evidencias aún pendientes en el [informe de validación móvil](docs/E2E_TEST_RUN_IONIC.md#revisión-final-de-la-entrega-móvil).
