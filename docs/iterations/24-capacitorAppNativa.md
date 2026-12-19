# Iteración 24 - Aplicación nativa con Capacitor

## SPEC

### Objetivo

Generar una aplicación móvil nativa para Android a partir del frontend Ionic Vue mediante Capacitor, integrando una API del dispositivo que permita compartir obras y debates y manteniendo la compatibilidad con la aplicación web y la PWA.

### Requisitos

- Debe incorporarse la plataforma Android al proyecto Capacitor existente.
- Las dependencias de Capacitor deben mantener versiones compatibles entre sí.
- La aplicación nativa debe mantener el nombre, icono e identidad visual de Debates de Ficción.
- Debe generarse y sincronizarse correctamente la compilación del frontend Ionic con el proyecto Android.
- La aplicación debe poder ejecutarse en un emulador Android mediante Android Studio.
- Debe configurarse la conexión al backend desde el emulador, evitando utilizar localhost como dirección del ordenador anfitrión.
- La aplicación nativa debe mantener las funcionalidades desarrolladas en las iteraciones anteriores.
- Debe integrarse el plugin oficial Capacitor Share para utilizar el sistema nativo de compartición del dispositivo.
- Desde la ficha de detalle de una obra debe ser posible compartir su título e información relevante.
- Desde la ficha de detalle de un debate debe ser posible compartir su título, descripción y obra asociada.
- La acción de compartir debe estar disponible tanto para visitantes como para usuarios autenticados.
- Cuando exista una URL pública válida, podrá incluirse el enlace al recurso compartido.
- No deben compartirse credenciales, tokens ni direcciones locales de desarrollo.
- Debe utilizarse el menú nativo de compartición de Android al ejecutar la aplicación mediante Capacitor.
- En la versión web y PWA debe utilizarse un mecanismo de compartición compatible o una alternativa mediante el portapapeles.
- Debe comprobarse la disponibilidad de la funcionalidad antes de utilizarla y gestionar los posibles errores.
- La aplicación debe respetar las áreas seguras de pantalla, la barra de estado y la navegación propia de Android.
- Debe mantenerse la compatibilidad con la PWA desarrollada en la iteración 23, evitando registrar innecesariamente su Service Worker en el entorno nativo.
- Debe verificarse la autenticación, el catálogo, el CRUD de obras y la gestión de debates desde el emulador Android.
- Debe generarse un archivo APK de depuración instalable.
- Deben implementarse pruebas unitarias para el servicio de compartición y su comportamiento en los distintos entornos.
- Deben mantenerse las comprobaciones de lint, tipado, compilación y pruebas de las iteraciones anteriores.
- Debe crearse el documento docs/CAPACITOR_ANDROID.md con las instrucciones de configuración, compilación, sincronización, ejecución e instalación.
- Deben registrarse las pruebas y evidencias reales de ejecución de la aplicación nativa y de utilización de la API del dispositivo.

### Fuera de alcance

- Compilación nativa para iOS mediante Xcode.
- Publicación en Google Play o App Store.
- Firma de aplicaciones para distribución comercial.
- Notificaciones push.
- Despliegue público pendiente de la iteración 23.
- Integración de otras APIs nativas como cámara o geolocalización.

---

## PLAN

1. **Añadir Android al proyecto Capacitor**
   - Revisar las dependencias de Capacitor 8 y elegir versiones compatibles de `@capacitor/android` y `@capacitor/share` con el runtime, la CLI y los plugins instalados. Actualizar el archivo de bloqueo. Generar el proyecto Android en `frontend-ionic/android` y conservar el identificador `com.aedi.debatesficcion`, el nombre Debates de Ficción y el directorio web `dist`. [Capacitor para Android](https://capacitorjs.com/docs/v8/android)
   - Adaptar los recursos gráficos de la iteración 23 al icono de inicio de Android y comprobar la etiqueta y el icono en el lanzador. Revisar la barra de estado, las áreas seguras y el botón o gesto Atrás con los componentes de navegación de Ionic. Comprobar el retorno desde una ficha y el cierre de diálogos.

2. **Compilar para el emulador y conectar con Express**
   - Preparar un comando de compilación Android con la URL de API configurada por entorno. En el emulador de Android Studio, usar `10.0.2.2` para alcanzar el backend del ordenador. Si se usa HTTP local, limitar el permiso de tráfico sin cifrar a la configuración de depuración y comprobar también la política de contenido mixto del WebView. Verificar `/health`, el inicio de sesión y, si el servidor restringe CORS, permitir el origen efectivo del WebView. [Red del emulador](https://developer.android.com/studio/run/emulator-networking-address) · [Configuración de seguridad de red](https://developer.android.com/privacy-and-security/security-config)
   - Desactivar la generación del Service Worker en el build Android y condicionar el montaje de `PwaStatus` al entorno web. Mantener el requisito de API HTTPS del build público y comprobar que la PWA conserva su manifiesto, su precache y su actualización. Compilar Ionic, ejecutar `npx cap sync android` y abrir el proyecto con `npx cap open android`. [Compilación y sincronización de Capacitor](https://capacitorjs.com/docs/v8/getting-started)

3. **Añadir la acción Compartir a ambas fichas**
   - Crear un servicio común que reciba campos públicos seleccionados. Para una obra, incluir título y datos disponibles como tipo, género o año. Para un debate, incluir título, descripción y nombre de la obra asociada. Construir un enlace a la ficha solo si se configuró el origen público HTTPS del frontend. Validar ese origen y construir la ruta a partir del identificador del recurso. Filtrar direcciones locales y datos de autenticación del contenido que se entrega a la API de compartición.
   - Mostrar **Compartir** cuando la ficha esté cargada, también para visitantes. Mantener las acciones de edición y borrado en sus flujos actuales. En Android, comprobar `Share.canShare()` antes de abrir el selector del sistema con `Share.share()`. En web y PWA, usar la compartición compatible desde la pulsación y ofrecer copia al portapapeles si esa API no está disponible. Si ninguna opción funciona, mostrar un aviso. Tratar la cancelación como cierre voluntario cuando la plataforma la comunique. Abrir el selector confirma que se ofreció la acción, y el aviso de copia solo se muestra cuando el portapapeles la confirma. [API oficial Capacitor Share](https://capacitorjs.com/docs/v8/apis/share)

4. **Validar Android y documentar la ejecución**
   - Ejecutar la app desde Android Studio con Express. Probar como visitante y con sesión el catálogo, las fichas y la compartición. Verificar inicio y cierre de sesión, creación, edición y borrado de obras, y listado, creación y borrado de debates con los permisos vigentes. Usar datos de prueba identificables y eliminar los recursos creados.
   - Abrir y cancelar el selector nativo desde ambas fichas. En un destino disponible en el emulador, revisar el texto recibido y comprobar que una configuración sin web pública comparte únicamente texto. Verificar barra de estado, controles y navegación Atrás con gestos o botones.
   - Generar el APK de depuración con el Gradle Wrapper, instalarlo en el emulador y verificar que inicia. Crear `docs/CAPACITOR_ANDROID.md` con requisitos de Android Studio, SDK y JDK, variables, compilación, sincronización, ejecución e instalación. Registrar dispositivo virtual, versión de Android, comandos, resultados y evidencias reales del selector y del APK.

### Decisiones relevantes

- La URL de la API del emulador se configura por separado del origen público que se comparte. Mientras la publicación de la iteración 23 esté pendiente, ambas fichas podrán compartir texto.
- El APK solicitado es de depuración. Las pruebas web y PWA conservan los comandos y la configuración de producción de la iteración anterior.

### Riesgos y dudas

- Una conexión fallida en el emulador puede deberse al host de la API, al tráfico HTTP, al contenido mixto o a CORS. Comprobar cada punto desde el WebView con el backend activo.
- El soporte de compartición web y de portapapeles depende del navegador, del contexto y de los permisos. Probar las alternativas y sus errores. La hoja nativa y la recepción del contenido requieren un emulador con una aplicación de destino.

---

## TEST_PLAN

### Pruebas automáticas previstas

| Origen / Archivo | Caso | Resultado esperado |
|---|---|---|
| Nueva · Vitest del servicio de compartición | Obra y debate con datos cargados | La obra incluye título y datos relevantes. El debate incluye título, descripción y nombre de la obra asociada. Los campos opcionales ausentes se omiten. |
| Nueva · Vitest del servicio de compartición | Origen público válido, ausente, local o malformado | Se genera la URL canónica de cada ficha solo para el origen público HTTPS válido. El contenido excluye credenciales, tokens y direcciones de desarrollo, tanto al compartir como al copiar. |
| Nueva · Vitest del servicio de compartición | Android con plugin disponible, no disponible o con error | Se comprueba `canShare()` y se invoca `share()` una sola vez cuando está disponible. La cancelación, la indisponibilidad y un error real producen resultados distintos, sin éxito falso. |
| Nueva · Vitest del servicio de compartición | Web Share y alternativa de portapapeles | Se usa la API compatible si está disponible. Si falta, se intenta copiar. Se diferencia la cancelación de un fallo y se informa cuando la copia se rechaza o el portapapeles no está disponible. |
| Existente ampliada · Playwright Ionic | Botón en las fichas públicas | Visitantes y usuarios con sesión pueden compartir una obra y un debate cargados. Durante la carga o si el recurso falta, la acción queda inaccesible. Los permisos de edición y borrado siguen aplicándose. |
| Nueva · Comprobación de configuración y build Android | Dependencias, bundle, sincronización y APK | El build usa la API del emulador, excluye el Service Worker y se sincroniza con Android. Gradle genera un APK de depuración con el identificador esperado. |
| Existente ampliada · Playwright PWA | Compartición web y regresión del Service Worker | El build web conserva el manifiesto, el arranque offline, el aislamiento de la API y el flujo de actualización. Compartir o copiar desde la ficha usa los mismos campos públicos que Android. |
| Existentes · Backend, Ionic y Vue | Regresión de autenticación, obras y debates | Pasan lint, tipado, compilaciones, pruebas unitarias y recorridos E2E existentes, incluidos los que arrancan Express. |

### Tests automáticos previstos

- **Vitest**. Añadir la suite del servicio de compartición con dobles del plugin, las capacidades del navegador y el portapapeles. Cubrir contenido, enlaces, cancelación, indisponibilidad y errores.
- **Playwright**. Ampliar los recorridos de Ionic y PWA para comprobar la acción en ambas fichas y la alternativa de copia. Ejecutar `npm run test:e2e`, `npm run test:e2e:real` y `npm run test:e2e:pwa`.
- **Compilación y regresión**. Ejecutar lint, tipado, build web y `npm run test:unit` en Ionic, el build Android, `npx cap sync android` y `./gradlew assembleDebug` desde el proyecto Android. Ejecutar también las suites de backend y Vue y el build de Vue.
- **Registro de ejecución**. Llevar a `docs/CAPACITOR_ANDROID.md` los resultados de las pruebas automáticas y las evidencias del recorrido en Android Studio descrito en el `PLAN`.

---

## AI_LOG

### Herramienta usada

- Codex, asistente de desarrollo.

### Uso realizado

- Completar el plan y el plan de pruebas a partir de la especificación e incorporar la plataforma Android al proyecto Capacitor.
- Implementar el servicio y el botón de compartición, generar los recursos de Android a partir de la identidad de la PWA y configurar el build, la navegación y la conexión al backend desde el emulador.
- Añadir verificaciones unitarias y de navegador y documentar los comandos y las evidencias obtenidas.

### Prompts importantes

- «ya tienes el documento de la iteración 24, haz el plan y el test plan».
- «implementa».

### Resultado

- Las fichas públicas de obras y debates incorporan **Compartir**. Android usa el plugin oficial. La web y la PWA usan Web Share o el portapapeles. La URL pública es opcional.
- El proyecto Android incorpora el icono de Debates de Ficción, compila el frontend en modo Android y lo sincroniza sin Service Worker. [Guía Android y resultados](../CAPACITOR_ANDROID.md)
- Gradle generó el APK de depuración y se verificaron su firma, identificador y recursos empaquetados.
- El APK se instaló en Android 15. El recorrido comprobó la sesión, el CRUD de obras, la publicación y eliminación de debates, Atrás y el selector nativo en ambas fichas. [Resultados y capturas](../CAPACITOR_ANDROID.md#resultados-del-18-de-diciembre-de-2026)

### Decisión del estudiante

- El estudiante autorizó implementar la iteración y mantuvo la estructura de dos apartados para el plan de pruebas.

### Correcciones manuales

- Se usó Capacitor HTTP para conectar a Express desde el WebView, con permiso de tráfico HTTP limitado a la dirección del anfitrión en la variante de depuración.
- Se comprobó la cancelación de Web Share con una excepción de navegador para evitar mostrar un error tras cerrar voluntariamente el selector.

---

## COMMITS RELACIONADOS

- "97bbe4bf14e57dbdf5fecd40bbc2534547501a63"
- `b8ea729` (instrucciones posteriores de compilación y validación del APK de release).

## Revisión posterior al desarrollo

La guía describe cómo recuperar los archivos nativos versionados desde el historial de la entrega y sincronizar el build Android. También enlaza el vídeo de Share desde fichas publicadas y las capturas reubicadas. Se generó y verificó el APK release firmado de la última revisión con el backend público. El estudiante confirmó en un emulador Pixel 2 con Android 14 la instalación, el login inicial, la carga del catálogo y la compartición nativa. [Verificación del APK release definitivo](../CAPACITOR_ANDROID.md#verificación-del-apk-release-definitivo)
