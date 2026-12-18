# Debates de Ficción en Android

## Requisitos

- Node.js y npm según los requisitos de Ionic del [README](../README.md).
- Android Studio compatible con Capacitor 8, plataforma SDK de Android 36, Build-Tools 35.0.0 y JDK 21 para el Gradle Wrapper del proyecto. En Android Studio, instalar también Android SDK Platform-Tools y configurar un dispositivo virtual con Android Emulator y una imagen de sistema. [Entorno de Capacitor 8](https://capacitorjs.com/docs/v8/getting-started/environment-setup)

## APK de entrega con la API pública

Desde `frontend-ionic`, con Node.js y el SDK ya disponibles, ejecutar:

```bash
npm ci
VITE_API_BASE_URL=https://debatesficcion.duckdns.org/api \
  VITE_PUBLIC_APP_ORIGIN=https://debatesficcion.duckdns.org \
  npm run build:android
npx --no-install cap sync android

export ANDROID_HOME=/ruta/al/sdk
export JAVA_HOME=/ruta/al/jdk-21
export PATH="$JAVA_HOME/bin:$ANDROID_HOME/platform-tools:$PATH"
cd android
./gradlew assembleRelease
```

`VITE_PUBLIC_APP_ORIGIN` establece el origen de los enlaces compartidos a las fichas. El APK de entrega usa la variante `release` y la clave de firma de pruebas de la práctica. Para reproducir la firma, indicar la ubicación del almacén existente y ejecutar desde `frontend-ionic/android`. `apksigner` solicita la contraseña si hace falta.

```bash
keystore=/ruta/al/debug.keystore
build_tools="$ANDROID_HOME/build-tools/35.0.0"
apk_dir=app/build/outputs/apk/release

"$build_tools/zipalign" -P 16 -f 4 "$apk_dir/app-release-unsigned.apk" "$apk_dir/app-release-aligned.apk"
"$build_tools/apksigner" sign --ks "$keystore" --ks-key-alias androiddebugkey \
  --out "$apk_dir/debatesficcion-android.apk" "$apk_dir/app-release-aligned.apk"
"$build_tools/apksigner" verify --verbose --print-certs "$apk_dir/debatesficcion-android.apk"
"$build_tools/zipalign" -c -P 16 4 "$apk_dir/debatesficcion-android.apk"
sha256sum "$apk_dir/debatesficcion-android.apk"
```

La salida queda en `frontend-ionic/android/app/build/outputs/apk/release/debatesficcion-android.apk`. Con un emulador iniciado o un móvil con depuración USB autorizada, ejecutar desde `frontend-ionic/android`:

```bash
adb devices
adb install -r app/build/outputs/apk/release/debatesficcion-android.apk
adb shell am start -n com.aedi.debatesficcion/.MainActivity
```

Si hay varios dispositivos, añadir `-s <serial>` después de `adb`. La actualización con `adb install -r` requiere que el APK instalado tenga la misma firma.

Para repetir las comprobaciones del frontend, ejecutar desde `frontend-ionic`.

```bash
npm run lint
npm run test:unit
npm run test:e2e -- --grep 'comparte una obra'
```

La prueba de navegador usa respuestas de ejemplo y comprueba la compartición y la copia al portapapeles. Para comprobar Capacitor Share en Android, abrir una obra o un debate que exista, pulsar **Compartir** y verificar que aparece el selector del sistema con un enlace HTTPS al detalle correspondiente. Pulsar Atrás para cerrar el selector y volver a la ficha. [Capacitor Share](https://capacitorjs.com/docs/v8/apis/share)

### Validación final

- Compilación con JDK 21 y SDK 36. APK alineado y firma verificada. Paquete `com.aedi.debatesficcion`, Android 7.0 (API 24) como mínimo y API 36 como destino. El APK contiene la URL pública y Capacitor Share 8.0.3. La configuración de red de esta variante requiere HTTPS.
- Instalación y arranque del APK firmado en Android 15 (AVD `AEDI_24_API35`). La pantalla inicial mostró **Backend conectado**. Las consultas de solo lectura a `/health`, `/api/works` y `/api/debates` devolvieron HTTP 200.
- Lint correcto, 107 pruebas unitarias aprobadas y un recorrido de compartición y portapapeles aprobado en Chromium.
- Capacitor Share abrió el selector nativo en Android 15 para enlaces HTTPS de ejemplo de una obra y de un debate. Al pulsar Atrás, Android devolvió el control a Ionic en ambos casos. Se invocó el plugin en la variante de depuración con la misma configuración web. El catálogo público estaba vacío durante la prueba, por lo que queda pendiente repetir el recorrido desde una ficha publicada en el APK de entrega.
- SHA-256 del APK de entrega `48be482fe59c44798a3c5e2ba5c24a28e98d9f5129a183c677163104d30997a6`.

## Compilar y sincronizar para desarrollo local

Para este recorrido, dejar Express en ejecución en el equipo anfitrión. La configuración de desarrollo del repositorio usa el puerto 4000.

Desde `frontend-ionic`, instalar las dependencias con `npm ci`. Crear `.env.android.local` con estas variables. Ajustar el puerto si Express escucha en otro.

```dotenv
VITE_API_BASE_URL=http://10.0.2.2:4000/api
VITE_PUBLIC_APP_ORIGIN=
```

`10.0.2.2` es la dirección reservada del emulador para llegar al anfitrión. Las peticiones de Axios del APK pasan por Capacitor HTTP. La configuración de depuración permite HTTP al anfitrión del emulador. Para otra conexión, usar una API HTTPS cuyo certificado reconozca Android. [Red del emulador](https://developer.android.com/studio/run/emulator-networking-address)

`VITE_PUBLIC_APP_ORIGIN` es opcional. Si hay una web publicada, indicar el origen HTTPS del frontend, sin ruta ni parámetros. Si se deja vacío, se comparte el contenido como texto. Docker Compose usa `PWA_ORIGIN` para configurar los enlaces de la PWA. La URL de la API local queda fuera del contenido compartido.

```bash
npm run build:android
npx cap sync android
npx cap open android
```

Repetir la compilación y la sincronización después de modificar el frontend o el entorno. El build Android copia los recursos web al proyecto nativo y prescinde del Service Worker. Para distribuir la PWA se aplica su [guía de despliegue](PWA_DEPLOYMENT.md).

## Ejecutar e instalar el APK de depuración

En Android Studio, abrir **Device Manager**, iniciar un dispositivo virtual y elegirlo en el selector de ejecución. Pulsar **Run** para abrir Debates de Ficción. La alternativa de línea de comandos es `npx cap run android` desde `frontend-ionic`. [Ejecución de Capacitor en Android](https://capacitorjs.com/docs/v8/android)

Para generar e instalar el APK de depuración, con el emulador iniciado y el SDK configurado, ejecutar desde `frontend-ionic`.

```bash
cd android
./gradlew assembleDebug
adb install -r app/build/outputs/apk/debug/app-debug.apk
```

En Windows, usar `gradlew.bat assembleDebug`. El paquete se instala con el identificador `com.aedi.debatesficcion`. La salida se escribe en `frontend-ionic/android/app/build/outputs/apk/debug/app-debug.apk`.

## Recorrido en el emulador

1. Abrir **Obras** como visitante y entrar en una ficha. Pulsar **Compartir**, revisar el selector de Android y cancelarlo para volver a la ficha.
2. Abrir un debate desde la obra. Pulsar **Compartir** y elegir un destino para revisar el título, la descripción y el nombre de la obra. Si hay un origen público configurado, comprobar que el enlace llega a la ficha correspondiente.
3. Iniciar sesión. Crear, consultar, editar y eliminar una obra de prueba. Crear un debate y verificar su eliminación como autor. Comprobar que la opción de compartir permanece visible al cerrar sesión.
4. Probar Atrás en una ficha, un diálogo, el menú de compartir y la pantalla inicial. Revisar la barra de estado y la navegación inferior en vertical y horizontal.

Anotar la versión de Android, el identificador del AVD y los resultados. Para la evidencia, usar contenido de prueba y evitar mostrar credenciales, tokens o datos de otras cuentas.

## Resultados de Android con Express local (iteración 24)

| Comprobación | Resultado |
|---|---|
| Ionic Android y Capacitor | Tipado y build Android correctos. La salida contiene la URL de API del emulador y se sincronizó con el proyecto Android. Capacitor detectó el plugin Share 8.0.3. El build Android excluye el manifiesto y el Service Worker de la PWA. |
| APK de depuración | `assembleDebug` completado con JDK 21 y el SDK 36. `apksigner` verificó la firma de depuración. `aapt` confirmó el identificador `com.aedi.debatesficcion`, el nombre Debates de Ficción y el nivel mínimo 24. Dentro del APK se verificaron el plugin Share, la URL del emulador y los recursos web sin Service Worker. |
| Instalación en Android | `adb install -r` devolvió `Success` en el AVD `AEDI_24_API35` con Android 15 (API 35), x86-64 y KVM. La actividad principal abrió el catálogo y la ficha de una obra conectadas a Express mediante Capacitor HTTP. |
| Compartición nativa | Como visitante, las dos fichas abrieron el selector de Android. Su vista previa mostró el título, género y año de la obra, y el título, descripción y obra asociada del debate. Se cerraron los selectores y Atrás devolvió desde la ficha de debate a su listado. En otra apertura, la acción **Copiar** del selector aceptó el texto del debate y devolvió el control a Ionic. [Obra](evidence/24-compartir-obra-android.png) · [Debate](evidence/24-compartir-debate-android.png) |
| Funcionalidad nativa contra Express | El APK inició y cerró sesión, creó, consultó, editó y eliminó una obra, y publicó y eliminó un debate. Las comprobaciones posteriores contra Express confirmaron los cambios y los borrados. |
| Barras del sistema | En vertical, la barra de estado quedó por encima de la ficha y los controles del sistema quedaron accesibles. En horizontal, se revisaron las pestañas de Ionic con la barra de navegación de Android en el lateral. [Pantalla horizontal](evidence/24-android-horizontal.png) |
| Prueba instrumentada de identidad | Gradle compiló el APK de pruebas con `assembleDebugAndroidTest`. En el emulador, `AndroidJUnitRunner` ejecutó correctamente la prueba que comprueba el identificador y la etiqueta de la app. |
| Ionic unitario y navegador | 104 pruebas unitarias y 18 recorridos con peticiones interceptadas correctos. La prueba de cambio de pestaña espera a que se complete la transición de Ionic antes de continuar. |
| Ionic y Vue contra Express | 11 recorridos correctos, incluidos autenticación, CRUD de obras y permisos de debates. |
| PWA | Tres recorridos correctos en Chromium, incluida la copia desde la ficha de una obra creada con Express, el arranque offline y la actualización. |
| Backend y Vue | 97 pruebas de Express y 62 de Vue correctas. El build de Vue se completó. |

El SHA-256 del APK obtenido fue `20757310b5dafab4cf9b5e9c87ad3ff72afec388123b4565b2cfc6d36602eb15`.
