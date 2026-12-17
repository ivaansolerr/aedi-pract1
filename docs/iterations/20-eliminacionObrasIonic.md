# Iteración 20 - Eliminación de obras y coherencia de la interfaz

## SPEC

### Objetivo

Completar el ciclo CRUD de obras en el frontend móvil Ionic Vue mediante la implementación de la funcionalidad de eliminación, garantizando la autenticación, la confirmación de acciones destructivas y la sincronización del catálogo con el backend.

### Requisitos

- Un usuario autenticado debe poder eliminar una obra desde su ficha de detalle.
- Los visitantes no deben visualizar la acción de eliminación.
- Debe mantenerse la protección mediante JWT del endpoint DELETE /api/works/:id.
- Las acciones de edición y eliminación deben organizarse mediante un menú de acciones IonActionSheet.
- Antes de eliminar una obra debe mostrarse un diálogo de confirmación mediante IonAlert.
- El diálogo debe identificar la obra seleccionada y advertir de que la eliminación es irreversible y afecta a sus debates y demás recursos asociados.
- El usuario debe poder cancelar la operación sin modificar ningún dato.
- La eliminación debe realizarse mediante DELETE /api/works/:id, reutilizando el servicio y el store de obras.
- Durante la eliminación debe mostrarse un estado de carga e impedirse el envío duplicado de peticiones.
- Si la eliminación se realiza correctamente, debe mostrarse un mensaje de confirmación mediante IonToast.
- Tras eliminar una obra, la aplicación debe regresar automáticamente al catálogo.
- El catálogo debe actualizarse para eliminar la obra borrada y mantener la coherencia de los resultados y los metadatos de paginación.
- Deben conservarse los filtros y criterios de búsqueda activos siempre que sea posible.
- La navegación hacia atrás no debe permitir visualizar una ficha obsoleta de la obra eliminada.
- Si la obra ya no existe, la aplicación debe informar al usuario y actualizar el catálogo.
- Si se produce un error durante la eliminación, debe mostrarse un mensaje comprensible y permitir reintentar la operación.
- Si la sesión ha caducado, debe aplicarse el comportamiento de autenticación establecido en la iteración 16.
- La interfaz debe mantener la coherencia visual con las iteraciones anteriores y el soporte de modo claro/oscuro.
- Deben implementarse pruebas unitarias y de integración para la eliminación, la confirmación, la cancelación, los permisos, los errores y la actualización del catálogo.
- Deben mantenerse las comprobaciones de lint, tipado, compilación y pruebas de las iteraciones anteriores.

### Fuera de alcance

- Eliminación múltiple de obras.
- Recuperación de obras eliminadas.
- Papelera de reciclaje o borrado lógico.
- Nuevos roles de administración.
- Gestión independiente de debates y comentarios.
- Almacenamiento sin conexión.
- Notificaciones push.
- Integración de APIs nativas mediante Capacitor.

---

## PLAN

1. **Contrato del backend y servicio Ionic**
   - Mantener `authMiddleware` en `DELETE /api/works/:id`. El endpoint devuelve `200` con `{ message }` si borra la obra, `404` si la obra ya no existe y `401` si el JWT falta, es inválido o ha caducado.
   - Añadir `deleteWork(id)` a `frontend-ionic/src/services/workService.ts` mediante el cliente Axios compartido. Tipar la respuesta como `{ message: string }` y conservar el código HTTP en los errores para que el store trate cada caso.
   - Usar la eliminación en cascada que ya define el esquema para los debates, comentarios, suscripciones y notificaciones asociados. Verificarla con una prueba de integración del backend.

2. **Eliminación y sincronización en `useWorksStore`**
   - Añadir el estado `deleting`, un mensaje de error recuperable y la acción `deleteWork(id)`. Bloquear una segunda petición mientras la primera está pendiente y devolver a la vista un resultado que distinga eliminación correcta, obra inexistente, sesión caducada y fallo recuperable.
   - Ante un `200` o un `404`, retirar la obra de los resultados locales e invalidar la ficha y las consultas de detalle pendientes que puedan restaurarla. Reutilizar la carga `sync` de la iteración 19 para consultar al servidor con los filtros activos y recuperar hasta la última página que seguía cargada. Si desaparece la última página, ajustar la página actual al nuevo límite. Tomar `total`, `totalPages` y los resultados de la API.
   - Si falla la actualización del catálogo después de un borrado confirmado, mantener retirada la obra y ofrecer el reintento de catálogo existente. Si falla el propio `DELETE` por red o servidor, conservar la ficha y permitir reintentar la eliminación tras confirmar de nuevo.

3. **Menú, confirmación y mensajes en `WorkDetailPage.vue`**
   - Sustituir el botón de edición de la barra superior por un botón accesible «Acciones de la obra» que abra un `IonActionSheet` para usuarios autenticados y con una ficha cargada. Incluir «Editar», «Eliminar obra» con estilo destructivo y «Cancelar». «Editar» seguirá abriendo `WorkEdit`.
   - Al elegir «Eliminar obra», abrir un `IonAlert` con el título de la obra y la advertencia de que el borrado es irreversible y elimina sus debates y demás recursos asociados. Solo el botón de confirmación iniciará el `DELETE`. Cancelar o cerrar el diálogo mantendrá la ficha y sus datos.
   - Mientras se procesa el borrado, mostrar un indicador de carga con un mensaje accesible y deshabilitar el menú. Usar los componentes y colores semánticos de Ionic para conservar el tema claro y oscuro.
   - Ante un `200`, mostrar un `IonToast` de confirmación. Ante un `404`, avisar de que la obra ya no existe. En ambos casos regresar al catálogo. Usar un toast de Ionic que permanezca visible al cambiar de pantalla.
   - Ante un `401`, dejar que el interceptor de la iteración 16 limpie `localStorage` y el estado de autenticación. La ficha, que es pública, quedará en modo visitante con un aviso para volver a iniciar sesión. No se reenviará automáticamente la petición.

4. **Regreso al catálogo e historial**
   - Volver en la pila de Ionic si la entrada anterior es el catálogo, para recuperar su vista y su posición de desplazamiento cuando siga disponible. Si se llegó desde un enlace directo u otra entrada, reemplazar la ruta actual por `Works`.
   - Conservar los filtros del store tanto si Ionic reutiliza la vista del catálogo como si la vuelve a montar. Si se abre una URL antigua de la obra borrada, consultar su estado y mostrar «Obra no encontrada», con el enlace al catálogo de la iteración 18.

### Decisiones relevantes

- El store gestiona las peticiones y la coherencia de los datos. La ficha gestiona el menú, el diálogo, los avisos y la navegación.
- Un `404` en el borrado tiene el mismo efecto sobre el catálogo que un `200`, con un mensaje distinto. La desaparición de la obra se refleja aunque otra sesión la haya eliminado antes.
- La paginación se reconstruye a partir del servidor. Borrar localmente una tarjeta desplaza los resultados entre páginas y puede dejar huecos o entradas duplicadas al seguir cargando.

### Riesgos y dudas

- Una consulta iniciada antes del borrado puede responder después con información antigua. Reutilizar los contadores de petición del store y comprobar que las respuestas anteriores no vuelvan a insertar la obra en la ficha ni en el catálogo.
- Puede completarse el borrado y fallar la consulta de sincronización. En ese caso el usuario verá la confirmación del borrado y podrá reintentar exclusivamente la carga del catálogo.
- Ionic conserva vistas en su pila y el historial web puede contener visitas anteriores a la misma obra. Probar tanto la apertura desde el catálogo como el acceso directo, además de volver atrás tras el borrado.

---

## TEST_PLAN

### Pruebas automáticas previstas

Las pruebas unitarias se harán con Vitest y Vue Test Utils, las de navegación con Playwright en Mobile Chrome y las del backend con `node:test` y Supertest.

| Origen / Archivo | Caso | Resultado esperado |
|---|---|---|
| Nueva · `frontend-ionic/tests/unit/workService.spec.ts` | `deleteWork(id)` con respuesta `200` | Envía una petición `DELETE /works/:id` y devuelve el mensaje del backend. |
| Nueva · `workService.spec.ts` | Respuestas `404`, `401` y error de red | Conserva los errores para que el store distinga cada caso. |
| Nueva · `frontend-ionic/tests/unit/works.spec.ts` | Confirmaciones repetidas mientras el `DELETE` está pendiente | Se envía una sola petición y el indicador de carga vuelve a su estado inicial al finalizar. |
| Nueva · `works.spec.ts` | Borrar con filtros activos y varias páginas cargadas | Retira la obra, invalida el detalle y sincroniza los resultados y metadatos con los mismos filtros. Si desaparece la última página, ajusta la página activa y el scroll infinito. |
| Nueva · `works.spec.ts` | Respuestas antiguas de catálogo o detalle durante el borrado | La obra eliminada no reaparece al resolverse las peticiones pendientes. |
| Nueva · `works.spec.ts` | `DELETE` devuelve `404` | Invalida la ficha, retira la obra del catálogo y sincroniza la paginación. |
| Nueva · `works.spec.ts` | Falla el `DELETE` o falla la carga del catálogo tras un `200` | Si falla el borrado, conserva los datos y permite reintentar. Si falla la sincronización, la obra sigue retirada y el reintento solo vuelve a consultar el catálogo. |
| Existente actualizada · `frontend-ionic/tests/unit/WorkDetailPage.spec.ts` | Permisos, menú y confirmación | El visitante no ve el menú. El usuario autenticado puede editar y abrir una confirmación que identifica la obra y explica el borrado en cascada. Cancelar no llama al store. |
| Nueva · `frontend-ionic/tests/e2e/app.spec.ts` | Abrir una ficha desde un catálogo filtrado, cancelar y después confirmar la eliminación | Cancelar conserva los datos. Confirmar envía un único `DELETE` con JWT, muestra carga y toast, vuelve al catálogo y conserva la búsqueda. Atrás no muestra datos obsoletos. |
| Nueva · `app.spec.ts` | Abrir una ficha directamente y recibir `404` al confirmar | Informa de que ya no existe, reemplaza la ruta por el catálogo actualizado y la URL anterior muestra el estado 404 si se visita de nuevo. |
| Nueva · `app.spec.ts` | El servidor devuelve `401` al eliminar | Se borran las credenciales, desaparece el menú, la ficha pública continúa visible y no se reenvía el borrado. |
| Nueva · `app.spec.ts` | Error de red o del servidor seguido de un reintento | La ficha permanece visible con un aviso. El siguiente intento requiere confirmación y, si tiene éxito, regresa al catálogo. |
| Existente actualizada · `app.spec.ts` | Permisos del visitante y flujo de edición de la iteración 19 | El visitante no puede abrir el menú. El usuario autenticado sigue pudiendo editar desde el menú y volver al detalle actualizado. |
| Existente · `backend/tests/works.test.js` | `DELETE` autenticado y sin token | El borrado válido responde `200` y la ficha pasa a `404`. Sin token, el endpoint devuelve `401`. |
| Nueva · `backend/tests/works.test.js` | `DELETE` con token inválido o caducado, obra inexistente y borrado en cascada | JWT inválido o caducado devuelve `401` y conserva la obra. El ID inexistente devuelve `404`. El borrado válido elimina los recursos asociados y conserva los de otras obras. |
| Existentes · Backend e Ionic | Regresión completa | Pasan las pruebas del backend, las unitarias y las E2E de Ionic, además de lint, tipado y compilación. |

### Tests automáticos previstos

- **Pruebas unitarias nuevas (Vitest)**. Ampliar `workService.spec.ts` con el contrato de `DELETE` y sus errores, y `works.spec.ts` con el bloqueo de peticiones duplicadas, la sincronización del catálogo, el descarte de respuestas antiguas y los reintentos.
- **Pruebas existentes actualizadas**. Adaptar `WorkDetailPage.spec.ts` y los casos de visitante y edición de `app.spec.ts` al menú de acciones y al diálogo de confirmación.
- **Pruebas E2E nuevas (Playwright)**. Ampliar `app.spec.ts` con cancelación y borrado desde un catálogo filtrado, acceso directo y respuesta `404`, sesión caducada y reintento tras un fallo de red o del servidor.
- **Pruebas del backend (node:test)**. Mantener los casos de borrado autenticado y sin token en `backend/tests/works.test.js` y añadir los casos de token inválido o caducado, obra inexistente y borrado en cascada.
- **Regresión**. Ejecutar `npm test` en `backend` y `npm run lint`, `npm run build`, `npm run test:unit` y `npm run test:e2e` en `frontend-ionic`.

---

## AI_LOG

### Herramienta usada

- Codex, asistente de desarrollo.

### Uso realizado

- Revisar la especificación, el endpoint de borrado y la sincronización del catálogo de la iteración 19 para redactar el `PLAN` y el `TEST_PLAN`.
- Implementar el menú de acciones, la confirmación del borrado y los avisos en la ficha de Ionic. Integrar la petición con el servicio de obras y el interceptor de autenticación existente.
- Sincronizar la ficha, los resultados y la paginación del catálogo tras el borrado, manteniendo la búsqueda y los filtros activos.
- Añadir y ejecutar pruebas de servicio, store, vista, navegación y backend para verificar cancelación, permisos, sesión caducada, reintento, borrados simultáneos y eliminación en cascada.

### Prompts importantes

- Completar el documento de la iteración 20 a partir de la especificación del estudiante.
- Organizar el `TEST_PLAN` en «Pruebas automáticas previstas» y «Tests automáticos previstos», siguiendo el formato de las iteraciones anteriores.
- «vale, comienza con la implementación».
- Completar el resto de la documentación siguiendo la estructura de las iteraciones anteriores.

### Resultado

- En la ficha autenticada, `IonActionSheet` reúne las acciones de edición y eliminación. `IonAlert` identifica la obra y advierte del borrado irreversible de sus recursos asociados. La operación muestra un indicador de carga y bloquea peticiones duplicadas.
- Tras un borrado correcto o un `404`, Ionic avisa al usuario, invalida la ficha y vuelve al catálogo actualizado. Un error recuperable permite volver a confirmar el borrado. Un `401` limpia la sesión mediante el interceptor de la iteración 16 y mantiene visible la ficha pública.
- El backend mantiene la protección JWT y usa el resultado del borrado para devolver `404` cuando otra petición se adelanta. Las pruebas verifican la eliminación en cascada de debates, comentarios, suscripciones y notificaciones, y la conservación de los recursos de otras obras.
- Verificación final con 95 pruebas del backend, 77 pruebas unitarias de Ionic y 14 pruebas E2E superadas. Playwright se ejecutó en Chrome móvil emulado e incluyó un flujo en modo oscuro. Lint, tipado y compilación también se completaron correctamente.

### Decisión del estudiante

- El estudiante fijó los dos apartados del `TEST_PLAN` y autorizó empezar la implementación tras revisar el documento.

### Correcciones manuales

- Durante la implementación, Codex ajustó el servicio del backend para determinar si la obra existía en la misma operación de borrado. La prueba concurrente verifica que una petición recibe `200` y la otra `404`.
- La primera ejecución de la prueba de borrado en cascada falló al insertar datos de prueba con identificadores duplicados en pg-mem. Se pasó a generar UUID explícitos en esos datos y la suite completa pasó al repetirla.

---

## COMMITS RELACIONADOS

- "58e7be6030e647ae58a38e4889458fd451d94f28"
