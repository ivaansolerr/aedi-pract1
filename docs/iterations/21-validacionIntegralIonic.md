# Iteración 21 - Validación integral del frontend móvil

## SPEC

### Objetivo

Validar el funcionamiento completo del frontend Ionic Vue desarrollado en las iteraciones 15 a 20, comprobando la integración con el backend real, la autenticación, el ciclo CRUD de obras, la navegación móvil y la calidad de la interfaz.

### Requisitos

- Debe verificarse la conexión del frontend Ionic con el backend REST real.
- Debe comprobarse el acceso público al catálogo y a las fichas de detalle sin autenticación.
- Debe verificarse el inicio de sesión con credenciales correctas e incorrectas, la persistencia de sesión y el cierre de sesión.
- Debe comprobarse el comportamiento de las rutas protegidas y de las sesiones caducadas.
- Debe verificarse el funcionamiento combinado de la búsqueda, los filtros, la paginación incremental y la actualización del catálogo.
- Debe realizarse un recorrido completo de creación, consulta, edición y eliminación de una obra.
- Debe comprobarse la validación de formularios con datos correctos e incorrectos.
- Debe verificarse que los usuarios no autenticados no pueden realizar operaciones de escritura, tanto desde la interfaz como mediante la API.
- Debe comprobarse la coherencia de los datos al navegar entre el catálogo, el detalle y los formularios.
- Debe verificarse el comportamiento de la aplicación ante errores de red, indisponibilidad del backend y recursos inexistentes.
- Debe comprobarse la navegación hacia atrás y entre pestañas, teniendo en cuenta el ciclo de vida de las vistas de Ionic.
- La interfaz debe validarse en diferentes tamaños de pantalla y orientaciones, sin desbordamientos ni problemas de interacción.
- Debe comprobarse el correcto funcionamiento del modo claro y oscuro.
- Deben revisarse la accesibilidad básica, el contraste, las etiquetas de los formularios y el tamaño de los elementos táctiles.
- Debe realizarse una prueba manual en un dispositivo móvil real o emulador conectado al backend real.
- La configuración del entorno debe permitir acceder al frontend y al backend desde el dispositivo móvil sin depender de localhost.
- Deben ampliarse las pruebas E2E con Playwright para cubrir los principales recorridos de usuario.
- Deben ejecutarse todas las pruebas unitarias, de integración y E2E existentes.
- Deben ejecutarse las comprobaciones de lint, tipado y compilación del frontend Ionic.
- Deben ejecutarse las pruebas del backend y comprobar que el frontend Vue anterior no presenta regresiones.
- Los errores detectados durante la validación deben corregirse y volver a comprobarse.
- Debe crearse el documento docs/E2E_TEST_RUN_IONIC.md con el entorno de pruebas, los casos ejecutados, los resultados esperados y obtenidos y las incidencias detectadas.
- Deben registrarse únicamente resultados de pruebas realmente ejecutadas, diferenciando las pruebas pendientes, superadas y fallidas.
- Deben actualizarse README.md, ARCHITECTURE.md y AI_SUMMARY.md para reflejar el estado actual del frontend móvil.

### Fuera de alcance

- Incorporación de nuevas funcionalidades de negocio.
- Gestión del recurso secundario de debates.
- Implementación y despliegue de la PWA.
- Compilación de aplicaciones nativas mediante Capacitor.
- Integración de APIs del dispositivo.
- Notificaciones push.
- Rediseño completo de la interfaz.

---

## PLAN

1. **Preparar un entorno reproducible con el backend real**
   - Arrancar Express en una instancia de pruebas aislada, con la base en memoria del proyecto o una base dedicada. Esperar a que estén disponibles `GET /health`, la cuenta de prueba y el catálogo inicial. Preparar más de seis obras que coincidan con un mismo conjunto de filtros para comprobar la paginación filtrada.
   - Para la prueba móvil, arrancar Ionic con `npm run dev -- --host 0.0.0.0`. Configurar `VITE_API_BASE_URL` con una dirección del backend accesible desde el dispositivo, por ejemplo `http://<IP-del-equipo>:4000/api`, y abrir `http://<IP-del-equipo>:8100` desde la misma red. En un emulador, usar la dirección del anfitrión que corresponda. Comprobar que el dispositivo recibe respuestas de `/health` y `/api/works`.
   - Crear datos identificables por ejecución y eliminar al terminar solo las obras creadas por la prueba. Usar cuentas y tokens del entorno de pruebas.

2. **Ampliar Playwright y validar los recorridos principales**
   - Mantener la suite de `frontend-ionic/tests/e2e/app.spec.ts`, que intercepta peticiones para comprobar estados y fallos reproducibles. Añadir una suite diferenciada para las pruebas con Express, con URLs configurables, que deje pasar las llamadas de negocio al backend. Comprobar los códigos HTTP, el resultado visible y los datos persistidos.
   - Recorrer el catálogo y una ficha como visitante y verificar las guardias de creación, edición y sesión privada. Probar credenciales válidas e incorrectas, recarga con sesión iniciada, cierre de sesión y un JWT realmente caducado en una petición protegida. Comprobar que `POST`, `PUT` y `DELETE` de obras sin autenticación devuelven `401` y conservan los datos.
   - Combinar búsqueda de título, tipo, género y año. Cargar páginas, comprobar el indicador de fin y actualizar el catálogo conservando los criterios. Abrir una ficha y volver con el botón de Ionic y el historial del navegador. Cambiar de pestaña y comprobar la búsqueda, los filtros, el desplazamiento cuando Ionic conserva la vista y que el detalle corresponde al ID de la ruta.
   - Crear, consultar, editar y eliminar una obra de prueba. Verificar los mensajes junto a los campos inválidos y que no se envía la petición. Comprobar que el detalle y el catálogo muestran los datos persistidos, que cancelar una eliminación conserva la obra y que la ficha devuelve `404` tras confirmar el borrado.
   - Probar una pérdida de conexión controlada, una instancia de pruebas detenida y el acceso a un recurso inexistente. Comprobar los avisos, el reintento tras recuperar la conexión y la salida al catálogo desde una ficha inexistente. Ejecutar el ensayo de parada después del CRUD si se usa una base en memoria, porque reiniciar el proceso reinicia sus datos.

3. **Revisar la interfaz en móvil**
   - Ejecutar una prueba manual como mínimo en un dispositivo real o emulador conectado a Express por una dirección accesible desde ese dispositivo. Recorrer inicio, catálogo, ficha y formularios, iniciar sesión y completar el CRUD. Comprobar volver atrás, cambio de pestaña, teclado, desplazamiento y confirmación de borrado.
   - Probar tamaños estrecho y amplio, orientación vertical y horizontal y los temas claro y oscuro. Revisar desbordamiento horizontal, controles recortados, botones tapados por el teclado, etiquetas accesibles, foco, contraste y tamaño de los elementos táctiles. Usar Playwright para repetir las comprobaciones que puedan automatizarse, como el ancho del contenido y los nombres accesibles.

4. **Ejecutar la regresión y corregir incidencias**
   - Ejecutar `npm run lint`, `npm run build`, `npm run test:unit` y `npm run test:e2e` en `frontend-ionic`, además de la nueva suite contra Express. Ejecutar `npm test` en `backend`. Para `frontend-vue`, ejecutar `npm test` y `npm run build` y comprobar con el mismo backend que sigue funcionando el inicio de sesión y el CRUD básico de obras.
   - Para cada fallo, anotar cómo reproducirlo, corregirlo dentro del alcance de la iteración y repetir el caso y las suites afectadas antes de actualizar su resultado.

5. **Registrar la ejecución y actualizar la documentación**
   - Crear `docs/E2E_TEST_RUN_IONIC.md` con la fecha y revisión probadas, entorno, navegador o dispositivo, orientación, tema, tipo de backend, casos, resultados esperados y observados e incidencias. Registrar las pruebas superadas, fallidas y pendientes. Incluir resultados observados solo tras ejecutar cada prueba.
   - Actualizar `README.md` con el arranque, la configuración para móvil y los comandos de verificación. Añadir a `docs/ARCHITECTURE.md` la estructura actual de Ionic, su navegación, sus stores y su conexión con la API. Actualizar `docs/AI_SUMMARY.md` con el trabajo realizado y el estado de validación.

### Decisiones relevantes

- La suite con peticiones interceptadas comprueba el comportamiento de la interfaz bajo condiciones controladas. La suite contra Express verifica los contratos HTTP y la persistencia real. Cada ejecución quedará identificada en el informe.
- La emulación de tamaño y tema de Playwright amplía la cobertura. La prueba manual en un dispositivo real o emulador conectado al backend tiene su propio registro.
- La validación usará datos de prueba aislados. Los casos de escritura y reintento deben poder repetirse sin depender del contenido dejado por ejecuciones anteriores.

### Riesgos y dudas

- Desde un teléfono, `localhost` apunta al teléfono. Comprobar la dirección de la API y la accesibilidad de ambos puertos antes de atribuir un fallo de conexión a Ionic.
- Los datos iniciales bastan para paginar el catálogo general, pero los filtros combinados pueden devolver menos de una página. Preparar el conjunto filtrado de prueba antes del recorrido.
- Un fallo de red y una respuesta `404` requieren mensajes y acciones distintos. Registrar la causa de cada caso y verificar que la recuperación conserva los datos y la navegación esperados.

---

## TEST_PLAN

### Pruebas automáticas previstas

| Origen / Archivo | Caso | Resultado esperado |
|---|---|---|
| Nueva · Playwright contra Express | Estado del backend y acceso público al catálogo y al detalle por URL | `/health` responde correctamente. Catálogo y ficha muestran los datos reales y la ficha vuelve a cargar después de recargar la URL. |
| Nueva · Playwright contra Express | Credenciales correctas e incorrectas, persistencia, cierre de sesión y rutas protegidas | El backend acepta las credenciales válidas y rechaza las incorrectas. La sesión persiste tras recargar, se elimina al cerrar sesión y las rutas protegidas redirigen al visitante. |
| Nueva · Playwright contra Express | JWT caducado en una operación protegida | El backend devuelve `401`, Ionic limpia las credenciales y la interfaz vuelve al estado de visitante sin repetir la escritura. |
| Nueva · Playwright contra Express y suites del backend | Escritura como visitante desde la interfaz y la API | Se ocultan las acciones protegidas. `POST`, `PUT` y `DELETE` devuelven `401` sin modificar la obra ni el catálogo. |
| Nueva · Playwright contra Express | Búsqueda y filtros combinados, scroll infinito y actualización | Las peticiones conservan los criterios, las páginas contienen solo resultados coincidentes sin duplicados y la actualización refleja los cambios del servidor. |
| Nueva · Playwright contra Express | Formulario inválido y CRUD de una misma obra | Los datos inválidos muestran errores junto a los campos y no generan escrituras. El recorrido válido guarda, consulta y modifica los datos en el servidor. Cancelar mantiene la obra y confirmar la elimina de la API y del catálogo. |
| Nueva y existente actualizada · Playwright contra Express y `app.spec.ts` | Atrás, cambio de pestaña y URL antigua después del borrado | El catálogo recupera los criterios al volver y el detalle corresponde a su ruta. La ficha eliminada muestra «Obra no encontrada». |
| Nueva y existente actualizada · Playwright contra Express y `app.spec.ts` | Fallo de conexión, API indisponible y recurso inexistente | La interfaz distingue indisponibilidad de un `404`. El reintento recupera los datos cuando vuelve la conexión y la ficha inexistente ofrece regresar al catálogo. |
| Nueva · Playwright | Pantallas estrecha y amplia, orientaciones vertical y horizontal y temas claro y oscuro | Las vistas principales no desbordan horizontalmente, los controles se pueden accionar y los campos y acciones clave tienen nombres accesibles. |
| Existentes · Backend, Ionic y Vue | Regresión de suites, lint, tipado y compilación | Pasan las suites existentes en cada proyecto y las comprobaciones de compilación y calidad estática aplicables. |

### Tests automáticos previstos

- **Playwright contra el backend real**. Añadir casos de acceso público, autenticación, escritura sin permiso, catálogo paginado con filtros, CRUD, navegación y recuperación de errores. Usar la instancia y los datos de pruebas descritos en el `PLAN`.
- **Playwright con peticiones interceptadas**. Conservar los casos de `frontend-ionic/tests/e2e/app.spec.ts` y ampliar la cobertura de indisponibilidad, reintento y presentación en distintos tamaños, orientaciones y temas.
- **Pruebas unitarias y de integración existentes**. Ejecutar Vitest en Ionic y Vue y `node:test` en el backend. Añadir casos de regresión cuando una corrección introducida durante la validación los requiera.
- **Comprobaciones de regresión**. Ejecutar lint, tipado y compilación de Ionic y la compilación del frontend Vue. Volcar en `docs/E2E_TEST_RUN_IONIC.md` los resultados de las pruebas automáticas y de la revisión manual descrita en el `PLAN`.

---

## AI_LOG

### Herramienta usada

- Codex, asistente de desarrollo.

### Uso realizado

- Redactar el plan a partir de la especificación y preparar una suite de Playwright que arranca Express con una base aislada y prueba Ionic y el frontend Vue anterior.
- Verificar autenticación, permisos de escritura, catálogo paginado con filtros, CRUD, navegación, errores y recuperación con el backend real. Ejecutar también las suites existentes y las comprobaciones de compilación.
- Probar la conexión por la IPv4 del anfitrión y apagar y reiniciar la instancia de Express para verificar el aviso de caída y el reintento.
- Actualizar los documentos de arranque y arquitectura y registrar en el informe qué se ejecutó y qué queda pendiente.

### Prompts importantes

- Completar el `PLAN` y el `TEST_PLAN` a partir de la especificación de la iteración 21.
- Mantener «Pruebas automáticas previstas» y «Tests automáticos previstos» como los dos apartados del `TEST_PLAN`.
- «vale, implementa la iteración 21 y completa la documentación».

### Resultado

- Se añadió `npm run test:e2e:real`, con ocho recorridos de Ionic y un recorrido de regresión de Vue que comprueban las respuestas de Express y los datos guardados.
- El [informe de ejecución](../E2E_TEST_RUN_IONIC.md) reúne el entorno, los resultados y las incidencias. La prueba manual en un dispositivo real o emulador de sistema queda pendiente. La prueba de red desde el anfitrión y la emulación de tamaños y temas con Chromium sí se ejecutaron.
- Se actualizaron [README.md](../../README.md), [ARCHITECTURE.md](../ARCHITECTURE.md) y [AI_SUMMARY.md](../AI_SUMMARY.md).

### Decisión del estudiante

- El estudiante fijó la estructura del `TEST_PLAN` y autorizó implementar la iteración y completar la documentación.

### Correcciones manuales

- Codex ajustó el contraste de la paleta Ionic y añadió verificaciones de contraste para el formulario y el aviso de borrado.
- Codex configuró el almacenamiento de jsdom en las pruebas del frontend Vue tras detectar fallos con el `localStorage` nativo de Node 26.
- Codex aisló la salida de Playwright y la caché de Vite de la suite real para evitar interferencias entre ejecuciones.

---

## COMMITS RELACIONADOS

- "8088a0d2a88d451b779c2174c61c16749e03b712"

## Revisión posterior al desarrollo

El informe registra la regresión automatizada de la revisión final. El vídeo del iPhone físico muestra el CRUD completo usando la versión pública anterior a las correcciones. [Informe de validación](../E2E_TEST_RUN_IONIC.md#revisión-final-de-la-entrega-móvil)
