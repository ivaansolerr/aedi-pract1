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
