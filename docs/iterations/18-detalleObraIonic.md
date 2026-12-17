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
