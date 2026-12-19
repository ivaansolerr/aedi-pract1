# Datos de ejemplo para la entrega

La carga publica 21 obras ficticias, con siete películas, siete series y siete libros de distintos géneros y años. Incluye nueve debates y dieciocho comentarios repartidos entre dos cuentas de prueba. Los títulos de las obras y debates empiezan por `[Ejemplo]` para identificarlos en el catálogo.

## Preparar las cuentas de prueba

Usa dos cuentas dedicadas a esta carga y conserva las mismas en ejecuciones sucesivas. Si ya existen en el entorno de destino, introduce sus credenciales. Si aún no existen, `--crear-usuarios` permite registrarlas mediante la API con los nombres **Alba (ejemplo)** y **Bruno (ejemplo)**. Esa opción solo intenta el registro cuando el inicio de sesión falla. Si el correo ya está registrado, la carga exige la contraseña existente.

Desde la raíz del repositorio, introduce las credenciales en Bash. Usa contraseñas distintas para cada entorno.

```bash
read -rp 'Correo de Alba: ' EJEMPLO_ALBA_EMAIL
read -rsp 'Contraseña de Alba: ' EJEMPLO_ALBA_PASSWORD; printf '\n'
read -rp 'Correo de Bruno: ' EJEMPLO_BRUNO_EMAIL
read -rsp 'Contraseña de Bruno: ' EJEMPLO_BRUNO_PASSWORD; printf '\n'
export EJEMPLO_ALBA_EMAIL EJEMPLO_ALBA_PASSWORD EJEMPLO_BRUNO_EMAIL EJEMPLO_BRUNO_PASSWORD
```

## Ejecutar en local

En un entorno de desarrollo local, iniciar Express en una terminal. El puerto predeterminado es el 4000.

```bash
cd backend
npm ci
npm start
```

En la terminal donde configuraste las cuentas, desde la raíz del repositorio, ejecutar la carga con Node.js 20.19 o posterior. Si Express usa la base en memoria, mantenerlo en ejecución entre la carga y las pruebas.

```bash
node scripts/cargar-datos-ejemplo.mjs --crear-usuarios
node scripts/cargar-datos-ejemplo.mjs
```

La primera ejecución agrega los registros que falten. La segunda debe mostrar cero altas. Si Express usa otro puerto local, indicar la URL correspondiente con `--api`.

## Ejecutar contra la API pública

Una vez autorizada la carga, configurar las credenciales de las cuentas de prueba de producción en la terminal y ejecutar desde la raíz del repositorio.

```bash
node scripts/cargar-datos-ejemplo.mjs \
  --api https://debatesficcion.duckdns.org/api \
  --permitir-remoto
```

Si está autorizado crear las cuentas de prueba y aún no existen, añadir `--crear-usuarios`. La carga se ejecuta desde el equipo local por HTTPS. Publicar un comentario sigue el flujo normal de Express y puede notificar a quienes estén suscritos a su debate.

Al terminar, limpiar las variables de la terminal.

```bash
unset EJEMPLO_ALBA_EMAIL EJEMPLO_ALBA_PASSWORD EJEMPLO_BRUNO_EMAIL EJEMPLO_BRUNO_PASSWORD
```

## Repetir y verificar la carga

El script identifica las obras por título, tipo y año. Identifica los debates por obra, cuenta autora y título, y los comentarios por debate, cuenta autora y texto. Conserva los registros existentes y añade los que falten mediante la API. Si se interrumpe, repetir el mismo comando con las mismas cuentas. Ejecutar una sola carga a la vez por entorno, ya que las altas de la API asignan un identificador nuevo a cada solicitud. Si se modifica un campo que identifica un registro de ejemplo, una ejecución posterior puede volver a publicar el original.

En **Obras**, buscar `[Ejemplo]` para recorrer las 21 fichas en cuatro páginas de seis. Aplicar el tipo **Película** para obtener siete resultados. Buscar `Órbita` y combinar los filtros **Película**, **Ciencia ficción** y **2019** para encontrar **Órbita de sal**. En **Debates**, recorrer el listado general y abrir **El faro de Niebla** desde el catálogo para ver dos debates asociados. Cada debate de ejemplo contiene dos comentarios.

La validación con Express y la base en memoria comprobó los filtros y la paginación, la conservación de una obra, un debate y un comentario previos, y la reanudación tras un HTTP 502 devuelto después de guardar un comentario. La ejecución siguiente recuperó lo que faltaba y una repetición completa terminó con cero altas.

## Resultados en la API pública del 19 de diciembre de 2026

La búsqueda inicial por `[Ejemplo]` devolvió cero obras. Se ejecutó la carga autorizada dos veces contra `https://debatesficcion.duckdns.org/api` con las dos cuentas de prueba existentes.

| Recurso | Altas en la primera ejecución | Altas en la segunda ejecución | Registros reutilizados en la segunda ejecución |
|---|---:|---:|---:|
| Cuentas de prueba | 0 | 0 | 2 |
| Obras | 21 | 0 | 21 |
| Debates | 9 | 0 | 9 |
| Comentarios | 18 | 0 | 18 |

- Consultas públicas sin autenticación confirmaron las 21 obras, con siete de cada tipo y cuatro páginas al solicitar seis resultados por página. La combinación de `Órbita`, película, ciencia ficción y 2019 devolvió **Órbita de sal**.
- El listado público de debates devolvió nueve entradas en dos páginas de hasta seis. Se comprobó que cada debate aparecía en su obra y que los dos comentarios previstos figuraban en el detalle del debate.
- Las dos ejecuciones usaron las cuentas existentes y las rutas de alta de contenido. Se conservaron los datos existentes y la infraestructura del VPS.

[Detalle público de El faro de Niebla](https://debatesficcion.duckdns.org/api/works/ab20817e-d9f7-4133-b379-87ac248cb4bd) · [Detalle público de su primer debate y sus comentarios](https://debatesficcion.duckdns.org/api/debates/04975fba-5588-47b9-9a4a-77585de67e4e)
