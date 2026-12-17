# Validación integral de Ionic

## Entorno

- Ejecución del 17 de diciembre de 2026 sobre la revisión `58e7be6` con los cambios de la iteración 21 en el árbol de trabajo.
- Arch Linux, Node.js 26.14.0, Playwright 1.65.1 y Chromium 159.0.8154.6 sin interfaz gráfica. Ionic se probó con el perfil Pixel 7 y layouts de 320 × 640 y 900 × 430. El frontend Vue anterior se probó con el perfil Desktop Chrome.
- La suite contra Express levantó un backend aislado en `127.0.0.1:4400` con la base en memoria del proyecto, Ionic en el puerto 8210 y Vue en el 5273. Las cuentas y obras de prueba se crearon mediante la API. Tras cada caso se retiraron sus obras y al cerrar el proceso se descartó la base en memoria.
- La comprobación de red se hizo desde Chromium en el propio equipo, accediendo a Ionic y Express por la IPv4 de su interfaz de red. Se detuvo y reinició el servidor Express de prueba durante el recorrido.

## Casos ejecutados

| Caso | Resultado esperado | Resultado observado | Estado |
|---|---|---|---|
| Estado del servidor, catálogo y ficha públicos | `/health` responde y el visitante puede consultar una obra, incluso tras recargar su URL. | Respuesta `200`, indicador de backend conectado, tarjeta localizable por búsqueda y ficha visible después de recargar. | Superada |
| Visitante y rutas protegidas | Crear, editar y abrir la sesión privada redirige a iniciar sesión. La ficha pública oculta las acciones autenticadas. | Las tres rutas redirigieron a `/login` y la ficha pública no mostró el menú. | Superada |
| Escrituras sin JWT | `POST`, `PUT` y `DELETE` devuelven `401` sin modificar el catálogo. | Las tres peticiones devolvieron `401`. Una consulta posterior devolvió la obra original sin cambios. | Superada |
| Inicio de sesión, persistencia y cierre | Las credenciales incorrectas muestran un error, las válidas abren la zona privada y la sesión sobrevive a una recarga. El cierre vuelve a bloquear el acceso. | La API devolvió `401` y después `200`. Tras recargar, `/api/auth/me` devolvió `200`. Tras cerrar sesión, la ruta privada volvió a redirigir. | Superada |
| JWT caducado al eliminar | El backend responde `401`, se limpia la sesión y la obra permanece visible. | Express rechazó un JWT firmado de prueba con fecha de expiración pasada. Ionic quitó el menú y las credenciales guardadas, mostró el aviso y la ficha siguió respondiendo `200`. | Superada |
| Filtros, paginación, refresco y navegación | La búsqueda, el tipo, el género y el año se combinan. Al volver se conservan los criterios y, al refrescar, se obtienen los datos actuales. | La búsqueda real cargó seis tarjetas y luego la séptima sin duplicados. Conservó los resultados y filtros tras cambiar de pestaña y volver del detalle. El refresco consultó los mismos criterios y el servidor devolvió un total de ocho obras tras insertar otra coincidente. | Superada |
| Validación y CRUD en Ionic | Los datos incompletos muestran errores y se bloquea el envío. El recorrido válido guarda y modifica la obra. Cancelar mantiene la ficha y confirmar elimina la obra. | Se vieron los errores de título y año sin que saliera un `POST`. Tras el alta (`201`) se consultó la ficha y tras la edición (`200`) la API devolvió el título actualizado. Cancelar dejó la ficha accesible. Después del borrado (`200`), la ficha y la API mostraron el estado `404`. | Superada |
| Sin conexión y reintento | La ficha muestra un error de carga al perder la conexión y se recupera al reintentar. | Con el contexto de navegador sin conexión se mostró el aviso. Al restablecer la conexión, el reintento obtuvo `200` de Express y mostró la ficha. | Superada |
| Express detenido y recuperado sin localhost | Inicio refleja la caída real del servidor y recupera la conexión al reiniciar Express. | Por la IPv4 del equipo se observó «Backend conectado», «Backend desconectado» tras detener Express y «Backend conectado» al reiniciarlo y pulsar Reintentar. | Superada |
| Tamaño, orientación y controles | Catálogo, ficha y formulario caben en un ancho estrecho y en horizontal. Las acciones principales se pueden enfocar y pulsar. | En 320 × 640 claro y 900 × 430 oscuro, se comprobó el ancho de contenido, las etiquetas de los campos, el foco del título y el tamaño del botón de envío. | Superada |
| Contraste del mensaje de validación y la confirmación de borrado | El texto del error y el aviso de borrado alcanzan al menos 4,5:1 sobre sus fondos. | Se midió 4,83:1 para el error en claro y 6,77:1 en oscuro tras corregir el color. Playwright verificó el umbral en ambos temas y en el aviso de borrado. | Superada |
| Vue anterior contra Express | El login y el CRUD de obras del frontend anterior siguen funcionando. | Inicio de sesión y creación, consulta, edición y borrado en Chromium de escritorio. La API devolvió el título actualizado y `404` tras eliminar. | Superada |
| Recorrido manual en dispositivo real o emulador de sistema | Abrir Ionic por la red y revisar el CRUD, el teclado, los gestos de navegación y los controles en claro y oscuro. | Este entorno no dispone de un móvil conectado ni de un emulador de sistema. Las pruebas anteriores se ejecutaron con Chromium en el anfitrión. | Pendiente |

## Regresión ejecutada

| Proyecto | Comprobación | Resultado |
|---|---|---|
| Backend | `npm test` | 95 pruebas superadas. |
| Ionic | `npm run test:unit` | 77 pruebas superadas. |
| Ionic | `npm run test:e2e` | 14 recorridos con peticiones interceptadas superados. |
| Ionic y Vue | `npm run test:e2e:real` | 9 recorridos contra Express superados, 8 en Ionic y 1 en Vue. |
| Ionic | `npm run lint` y `npm run build` | Superados ESLint, Prettier, tipado y compilación. |
| Vue | `npm test` y `npm run build` | 62 pruebas superadas y compilación correcta. |

## Incidencias y correcciones

- **Contraste en oscuro.** El mensaje de error del formulario daba 3,88:1 con el rojo original sobre el fondo oscuro. Se ajustó el color semántico de peligro para ese tema y se repitió la medición. La suite real comprueba el contraste en los dos temas.
- **Contraste de avisos.** El texto blanco sobre los fondos de éxito y advertencia tenía un contraste aproximado de 3,3:1 y 3,2:1, respectivamente. Ambos usan ahora texto oscuro y la prueba de borrado comprueba el contraste del aviso de éxito.
- **Vitest de Vue en Node.js 26.** La primera ejecución tuvo 33 fallos porque el `localStorage` nativo de Node desplazaba al de jsdom. Se configuró el almacenamiento de jsdom en las pruebas y al repetir se superaron las 62. El cambio está en la configuración de pruebas.
- **Playwright y caché de Ionic.** La suite real se separó en su propio directorio de resultados y su propia caché de Vite para evitar que ambas ejecuciones compartan trazas o módulos optimizados. Los selectores se ajustaron al refrescador del catálogo y al campo habilitado, porque Ionic conserva vistas y añade un input auxiliar al enfocar. La configuración de Vite ahora resuelve el alias a partir de `import.meta.url`.

## Cómo repetir las comprobaciones

- En `backend`, ejecutar `npm test`.
- En `frontend-ionic`, ejecutar `npm run lint`, `npm run build`, `npm run test:unit`, `npm run test:e2e` y `npm run test:e2e:real`.
- En `frontend-vue`, ejecutar `npm test` y `npm run build`.
- Para repetir la caída real, abrir Inicio por la IP local y comprobar «Backend conectado». Detener solo la instancia de Express de prueba y pulsar «Reintentar conexión» hasta ver «Backend desconectado». Arrancar Express en el mismo puerto y pulsar de nuevo para comprobar la recuperación.
- Para la revisión manual pendiente, arrancar Express con datos de prueba y seguir [la configuración de red de Ionic](../README.md#43-arrancar-el-frontend-móvil-ionic-vue). Abrir Inicio y verificar la conexión. Recorrer catálogo, ficha y formularios, iniciar sesión y completar el CRUD. Repetir en vertical y horizontal y en ambos temas, comprobando teclado, iconos, botones, confirmación y navegación atrás.

## Iteración 22 · Debates

Validación del 17 de diciembre de 2026 sobre `8088a0d` con los cambios de la iteración 22 en el árbol de trabajo. Se usaron Chromium con el perfil Pixel 7 y la instancia aislada de Express de `playwright.real.config.ts`.

| Caso | Resultado esperado | Resultado observado | Estado |
|---|---|---|---|
| Navegación Obras ↔ Debates | «Ver debates» abre el filtro para la obra. Tras alternar pestañas y volver del detalle se conservan la ficha de Obras y el listado de Debates. | Playwright con peticiones interceptadas comprobó las URLs, las pilas de ambas pestañas y las siete tarjetas tras paginar y volver. | Superada |
| Lectura pública, fallo de conexión y reintento | El visitante puede consultar Debates. Un error muestra reintento y el listado vacío tiene su propio aviso. | El listado y el detalle se abrieron como visitante. En modo oscuro, la petición fallida mostró «Reintentar» y el siguiente intento mostró el estado vacío. | Superada |
| Sesión caducada durante el borrado | El `401` limpia la sesión y la ficha sigue disponible en modo público. | Playwright verificó la retirada del token, el aviso de sesión caducada y que deja de aparecer la acción de borrado. | Superada |
| Publicación desde la ficha de obra | La obra queda preseleccionada. Se rechazan textos demasiado cortos y una publicación válida se guarda en Express. | Los campos cortos mostraron errores. Con tres caracteres de título y cinco de descripción se recibió `201`, se abrió el debate y se mostraron el autor y la obra. | Superada |
| Autoría, cancelación y borrado | El visitante no puede borrar. La cuenta autenticada que no es autora tampoco puede. Cancelar mantiene el debate y confirmar lo elimina. | Express devolvió `401` al visitante y `403` a la segunda cuenta. El autor conservó el debate al cancelar, volvió al listado filtrado al confirmar y la ficha eliminada pasó a devolver `404`. | Superada |
| Publicación desde Debates | El selector permite elegir una obra fuera de su primera página y publicar en ella. | Se cargó una segunda página de obras, se eligió la obra objetivo y Express devolvió `201` para esa obra. | Superada |

Regresión de la iteración 22. Pasaron 95 pruebas del backend, 62 de Vue y 86 de Ionic. En Playwright se verificaron 17 casos con peticiones interceptadas y 11 contra Express, entre las ejecuciones de regresión y los reintentos de los casos nuevos. También pasaron el lint, el tipado y la compilación de Ionic y el build de Vue.
