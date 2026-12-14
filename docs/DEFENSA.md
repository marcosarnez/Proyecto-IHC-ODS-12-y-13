# Guion definitivo de defensa · EcoReport

**Interacción Humano-Computador · UCB Santa Cruz · Marcos Arnez Pocomani y Emanuel Justiniano**

**Duración propuesta, 11 a 12 minutos con demo.** Los bloques en cita contienen el texto que puedes decir. Las indicaciones de pantalla te dicen qué abrir y en qué momento.

## Antes de entrar

1. Usa Node.js 22.18 o superior. Desde la carpeta del proyecto ejecuta `npm ci` si necesitas instalar las dependencias. Inicia `npm run dev` en una terminal y déjala abierta. Abre una segunda terminal en la misma carpeta para mostrar las consultas.
2. Abre las [diapositivas](http://127.0.0.1:5173/diapositivas_presentacion.html), el [mapa local](http://127.0.0.1:5173/#mapa) en una ventana normal y el [panel local](http://127.0.0.1:5173/admin/) en una ventana privada. En el panel deja iniciada la sesión con `admin.demo@ucb.edu.bo`. En el mapa empieza como invitado para demostrar el registro con tu correo institucional.
3. Deja una pestaña con el [sitio público en Vercel](https://proyecto-ihc-ods-12-y-13.vercel.app/) y los prototipos de [computadora](https://www.figma.com/proto/qg2UK9hoL5fRxozU6JLpLY/EcoMapa-%E2%80%94-Segunda-entrega?node-id=91-553&scaling=contain&content-scaling=fixed&page-id=91%3A2&starting-point-node-id=91%3A553) y [celular y administración](https://www.figma.com/proto/qg2UK9hoL5fRxozU6JLpLY/EcoMapa-%E2%80%94-Segunda-entrega?node-id=84-546&scaling=min-zoom&content-scaling=fixed&page-id=83%3A2&starting-point-node-id=84%3A546&show-proto-sidebar=1). Ten lista la vista móvil del navegador a unos 390 px o el sitio abierto en un teléfono.
4. En la segunda terminal verifica la base con `npm run db:inspeccionar`. Para el CRUD usa un nombre fácil de buscar, por ejemplo **Punto Defensa PET 01**. Si ya lo usaste en un ensayo, cambia el número.

| Dato para el reporte | Valor de la demo |
| --- | --- |
| Nombre | Punto Defensa PET 01 |
| Dirección | Patio central, Campus UCB Norte |
| Ubicación | Pulsa **Usar ubicación del campus** |
| Condición | Operativo |
| Materiales | Plástico y Papel |
| Edición desde el panel | Agrega **– verificado** al nombre y marca **Ubicación verificada** |

El CRUD principal se hace en local para poder abrir directamente `data/ecoreport.sqlite`. En Vercel el mapa y el panel comparten la base Turso del despliegue. Si haces la defensa en Vercel, registra tu cuenta allí y muestra la bitácora del [panel público](https://proyecto-ihc-ods-12-y-13.vercel.app/admin/). La clave de la demo y el código de la bandeja se usan para la cuenta administrativa de prueba. Si faltan mosaicos en el mapa, abre los puntos desde la lista.

## 1. Portada y problema · 0:00 a 0:50

**Pantalla.** Diapositiva EcoReport. Levanta la vista al plantear la pregunta inicial.

> Buenos días, docentes. Soy Marcos Arnez Pocomani y junto con Emanuel Justiniano presentamos EcoReport, un proyecto de Interacción Humano-Computador de la UCB, sede Santa Cruz. En el informe de investigación aparece con el nombre EcoMapa.
>
> Imaginen que tienen una botella de plástico para reciclar. ¿Dónde la pueden llevar cerca del campus y cómo saben que ahí reciben ese material? EcoReport reúne esa información en un mapa. También permite reportar nuevos puntos y da a un administrador una forma de mantener actualizado el catálogo.

## 2. Investigación, usuarios y ODS · 0:50 a 1:45

**Pantalla.** Diapositiva **Dónde reciclar y qué llevar**. Abre la ficha de un punto si quieres señalar sus materiales y horario.

> El informe documenta cinco entrevistas semiestructuradas con estudiantes. Algunas personas ya habían hecho un viaje para descubrir que el punto había cerrado o que recibía otro material. Por eso priorizamos la ubicación, los materiales aceptados y el horario en cada ficha. El mapa y los filtros ayudan a encontrar el lugar, y el panel administrativo permite corregir los datos cuando cambian.
>
> El ODS 12 se relaciona con la reducción de residuos y el reciclaje. El ODS 13 lo abordamos desde la educación ambiental. La guía explica cómo separar materiales y muestra una estimación didáctica del aporte de un depósito.

Si proyectas **Guía**, cambia el material o la cantidad una sola vez y señala el cambio del resultado. Las metas de referencia son 12.5 y 13.3. [ONU, ODS 12](https://sdgs.un.org/goals/goal12) · [ONU, ODS 13](https://sdgs.un.org/goals/goal13).

## 3. Prototipos y observaciones de la ingeniera · 1:45 a 3:15

**Pantalla.** Muestra el mapa en computadora y en celular. En Figma abre el inicio de cada prototipo. Después señala la navegación lateral en la aplicación.

> Primero organizamos las tareas en bocetos de baja fidelidad. Luego ajustamos la distribución y la jerarquía de textos. En alta fidelidad enlazamos las pantallas en Figma para recorrer el ingreso, el reporte y su confirmación.
>
> En la revisión nos señalaron que en computadora la interfaz parecía una pantalla de celular ampliada. Ahora, en escritorio, mapa y lista comparten el espacio y la navegación queda al lado. En celular el contenido se apila y la navegación pasa abajo.
>
> Añadimos el panel web para administración, dejamos una marca por vista y unificamos títulos, botones y estados. El corazón identifica los favoritos y la estrella muestra EcoPuntos. La interfaz avisa cuándo está guardando, qué campo corregir y cuándo se completó una operación. Al cerrar sesión volvemos al mapa.

Si preguntan por la paleta, señala tres usos en pantalla. El **azul marino** organiza navegación y cabeceras, el **verde petróleo** identifica acciones principales y el **dorado** destaca EcoPuntos y el trayecto. El fondo arena y las tarjetas azul claro ayudan a distinguir secciones. Son colores de la sección 17.1 del informe. La etiqueta y el indicador de la pestaña activa también comunican su estado. [W3C, uso del color](https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html).

## 4. Arquitectura y modelo de datos · 3:15 a 4:10

**Pantalla.** Diapositiva **La misma base para el mapa y el panel**. Señala los nombres `puntos`, `materiales` y `punto_material`.

> El mapa y el panel llaman a una API en Node.js. La API verifica permisos y encarga las operaciones al repositorio de puntos. En esta computadora usamos SQLite. La versión publicada usa una función Node.js en Vercel conectada a Turso.
>
> Cada punto tiene un ID, una ubicación y, cuando lo publica una persona, un autor. Un punto puede admitir varios materiales y cada material puede aparecer en varios puntos. Por eso tenemos una tabla intermedia llamada punto_material. La bitácora guarda qué pasó con cada reporte y conserva el historial incluso después de eliminarlo.

## 5. Demo del CRUD · 4:10 a 8:40

### Ingreso como estudiante

1. En el mapa local abre **Reportar**, pulsa **Ingresar con correo UCB** y elige **Crear cuenta**.
2. Escribe un nombre, `persona@example.com` y una contraseña de EcoReport de al menos 15 caracteres. Pulsa **Crear cuenta** y señala el error de dominio. Cambia el correo por tu dirección `@ucb.edu.bo` y pulsa **Crear cuenta**. Si ya te registraste durante el ensayo, usa **Ya tengo cuenta** e ingresa con tu contraseña.
3. En la segunda terminal, consulta la fila recién creada. Sustituye el correo del ejemplo por el que usaste en el formulario.

```powershell
npm run db:inspeccionar -- --cuentas "usuario@ucb.edu.bo"
```

> El mapa se puede consultar como invitado. Para publicar se requiere una cuenta. El formulario rechaza un dominio distinto y vuelve a aceptar el ingreso cuando uso una dirección institucional y mi contraseña de EcoReport. En la terminal puedo mostrar el ID que se guardó para esta cuenta.

### Crear · INSERT

En **Reportar punto**, pulsa **Publicar reporte** con el formulario vacío una vez. Llena los datos de la tabla de preparación y vuelve a publicar. Señala **Punto publicado** y el premio de **50 EcoPuntos**.

> Este es el alta del CRUD. El formulario comprueba los campos antes de enviar. Cuando la API confirma el guardado, aparece el mensaje «Punto publicado». Ahora voy a mostrar la fila que acaba de insertarse.

### Leer · SELECT

Ejecuta en la segunda terminal y muestra el resultado al jurado.

```powershell
npm run db:inspeccionar -- "Punto Defensa PET 01"
```

Copia el `id` completo que te devuelve. Señala `version = 1`, `verificado = 0` y los dos materiales. Compara `autor_id` con el ID de la cuenta que acabas de consultar. Abre **Ver punto** desde la confirmación para mostrar el mismo nombre en la aplicación.

> El inspector está leyendo el archivo SQLite. Aquí están el ID del reporte, su autor, la versión inicial y los materiales. La bitácora muestra el INSERT. Cuando vuelva a consultar este ID después de editar, podremos comparar exactamente el mismo registro.

### Actualizar · UPDATE

En la ventana privada abre **Puntos de acopio**. Si el panel estaba abierto desde antes del alta, pulsa **Actualizar**. Busca el nombre, pulsa **Editar**, agrega **– verificado**, marca **Ubicación verificada** y pulsa **Guardar cambios**. Ejecuta el inspector con el ID completo.

```powershell
$id = 'pega-aqui-el-id-completo'
npm run db:inspeccionar -- $id
```

> Esta edición la hace el administrador. El ID sigue igual, la versión pasó de uno a dos y la ubicación aparece verificada. En la bitácora tenemos un UPDATE. Si volvemos al mapa y actualizamos los puntos, el cambio aparece allí también.

### Eliminar · DELETE y cerrar sesión

En el panel pulsa **Eliminar** en el reporte de prueba. Pulsa **Cancelar** una vez para mostrar el control del usuario y repite confirmando **Eliminar punto**. Ejecuta de nuevo `npm run db:inspeccionar -- $id`. Abre **Bitácora** y muestra los tres eventos, con el más reciente arriba. Después pulsa **Cerrar sesión**.

> Antes de borrar, el panel pide confirmación. Al aceptar, la fila desaparece del catálogo y se retiran sus relaciones con materiales, favoritos y foto si existían. La bitácora conserva el alta, la edición y el borrado con el mismo ID. Al cerrar sesión, el servidor revoca la sesión y la aplicación vuelve al mapa como invitado.

**Si te piden demostrar persistencia después de reiniciar.** Hazlo entre **Leer** y **Actualizar**. Detén únicamente el servidor local con `Ctrl+C`, vuelve a ejecutar `npm run dev` y consulta de nuevo el ID. La fila seguirá en el archivo SQLite. Para mostrar la prueba automatizada de este caso también puedes ejecutar `npm test`.

## 6. Validación de correo · 8:40 a 9:25

**Pantalla.** Diapositiva **Acceso por correo UCB**.

> La interfaz y la API normalizan el correo y comprueban el dominio exacto arroba ucb punto edu punto bo. Al crear la cuenta, guardamos el correo y el nombre en usuarios. La huella de la contraseña se almacena en credenciales_usuario. Cuando vuelvo a ingresar, la API comprueba la contraseña de EcoReport y abre la sesión.
>
> La cuenta nueva tiene rol de estudiante. Cuando publica, el reporte queda ligado a su ID en autor_id. El panel usa su propio acceso de administración y la API comprueba ese permiso antes de permitir cambios.

**Si preguntan qué se verifica.** El registro comprueba el formato y el dominio institucional. La contraseña autentica la cuenta de EcoReport. Confirmar titularidad del buzón requeriría una prueba adicional de acceso a ese correo.

## 7. Patrones y principios SOLID · 9:25 a 10:20

**Pantalla.** Diapositiva **Patrones y SOLID en el código**. Si alguien pide ver código, abre los archivos indicados en la tabla de repaso.

> Usamos el patrón Repositorio para reunir el SQL de los puntos en un solo módulo. La API puede pedir «crea este punto» y el repositorio se ocupa de la fila, sus materiales y la bitácora. Usamos también Observador. Cuando cambia la ruta, el enrutador avisa a la aplicación para que muestre la vista correspondiente. En autenticación aplicamos Adaptador, de modo que la misma lógica de códigos delega el envío al proveedor configurado.
>
> Un ejemplo de SOLID es responsabilidad única. Validar datos, atender una petición HTTP y guardar un punto son tareas de módulos distintos. Otro es inversión de dependencias. La API recibe la base y el adaptador de correo y así podemos usar una base temporal y un remitente de prueba al verificarla.

## 8. Evidencia de IHC y cierre · 10:20 a 11:40

**Pantalla.** Diapositiva **Evidencia de IHC**. Vuelve al mapa para terminar.

> Les muestro tres heurísticas de Nielsen en el recorrido que acabamos de hacer. La visibilidad del estado aparece en «Guardando» y en la confirmación. La prevención de errores aparece cuando se valida el dominio o se pide confirmar un borrado. El reconocimiento aparece cuando los materiales y las secciones están a la vista.
>
> También aplicamos la ley de Fitts al dar un área amplia a botones que se usan mucho en celular. La ley de Hick-Hyman orientó la agrupación de la navegación. Las cuatro secciones principales tienen etiquetas distintas y las acciones de edición están junto al punto correspondiente.
>
> EcoReport conecta dos tareas que se necesitan mutuamente. La comunidad consulta y reporta puntos, y la administración mantiene esa información actualizada. Hoy se vio el recorrido en computadora y celular, y quedó comprobado desde la base de datos qué pasó con el mismo reporte. Gracias. Quedamos atentos a sus preguntas.

**Si exponen entre dos.** Marcos presenta las secciones 1 a 3. Emanuel toma la base de datos y la demo en las secciones 4 y 5. Marcos retoma el correo, el diseño y el cierre en las secciones 6 a 8. Una transición natural es «Ahora Emanuel va a mostrar qué pasa con esos datos cuando publicamos un punto».

**Si les dan cinco minutos.** Usa 30 segundos para el problema y los ODS, 45 segundos para la corrección de escritorio y celular, tres minutos para el CRUD con la sesión administrativa lista y 45 segundos para cerrar con una heurística y un patrón. Explica la validación de correo durante el ingreso.

## Preguntas del jurado · base de datos y correo

| Si preguntan | Respuesta corta |
| --- | --- |
| ¿Qué significa CRUD y dónde está? | Crear, leer, actualizar y eliminar. En EcoReport son `POST /api/puntos`, `GET /api/puntos/{id}`, `PATCH /api/puntos/{id}` y `DELETE /api/puntos/{id}`. En SQL corresponden a `INSERT`, `SELECT`, `UPDATE` y `DELETE`. |
| ¿Dónde se guardan los datos? | La demo local escribe en `data/ecoreport.sqlite`. El despliegue escribe en Turso. En cada entorno, el mapa y el panel consultan el mismo catálogo. |
| ¿Cuál es la clave primaria y por qué una tabla intermedia? | `puntos.id` identifica el registro. `puntos.autor_id` referencia a `usuarios.id` y puede estar vacío en puntos de catálogo. `punto_material` une cada punto con cada material por una clave compuesta `(punto_id, material_id)`, que impide repetir la misma asociación. |
| ¿Qué hace una transacción en este caso? | Agrupa el punto, materiales, foto si la hay, el ajuste de EcoPuntos y la bitácora. El conjunto se confirma como unidad. Si falla un paso, se revierte la operación. |
| ¿Qué pasa si dos personas editan a la vez? | La petición lleva la versión que se abrió. Si ya se guardó un cambio, la versión antigua causa un HTTP 409 y la aplicación pide volver a abrir el punto. |
| ¿Qué pasa al eliminar? | Las claves foráneas en cascada retiran materiales asociados, favoritos y foto. La bitácora conserva su propio registro con el ID, el nombre del punto al momento del evento y la fecha. |
| ¿Quién puede publicar, editar o eliminar? | Un estudiante con sesión puede publicar y gestionar sus reportes. El administrador puede gestionar y verificar cualquier punto. La API comprueba sesión, rol y autoría según la operación. |
| ¿Por qué SQLite y Turso? | SQLite ofrece un archivo relacional fácil de inspeccionar en clase. Turso da persistencia remota a la misma aplicación desplegada. Ambos caminos usan adaptadores con operaciones de consulta y transacción. |
| ¿Dónde se guarda la cuenta? | El nombre y correo quedan en `usuarios`. `credenciales_usuario` guarda la huella derivada con scrypt y una sal que es distinta para cada cuenta. `puntos.autor_id` permite localizar los reportes de ese usuario. |
| ¿Qué hace el cierre de sesión? | El servidor elimina la sesión y vence la cookie del navegador. Al volver a ingresar, el ID de usuario sigue siendo el mismo. |
| ¿Qué pruebas hicieron? | Las pruebas verifican el dominio, el registro, la contraseña, el rol, la autoría y el CRUD tras reiniciar. También ejercitan el acceso administrativo por código y el adaptador de Turso. |

### Consultas si el jurado pide ver SQL

Usa el ID real que salió en la terminal. El inspector ejecuta consultas de lectura sobre el archivo SQLite. Estos son ejemplos equivalentes para un cliente SQLite. La consulta de relaciones devuelve una fila por cada material y la consulta de bitácora devuelve un registro por operación.

```sql
SELECT id, nombre, autor_id, version, verificado
FROM puntos
WHERE id = 'id-del-punto';

SELECT p.id, m.nombre AS material
FROM puntos AS p
JOIN punto_material AS pm ON pm.punto_id = p.id
JOIN materiales AS m ON m.id = pm.material_id
WHERE p.id = 'id-del-punto'
ORDER BY m.nombre;

SELECT operacion, nombre_punto, fecha
FROM bitacora
WHERE punto_id = 'id-del-punto'
ORDER BY id;

PRAGMA foreign_key_check;
```

Después del borrado, las dos primeras consultas devuelven cero filas y la tercera conserva los eventos. `PRAGMA foreign_key_check` devuelve las infracciones que encuentre. Una respuesta vacía indica que esa comprobación pasó.

### Modelo relacional para señalar

```mermaid
erDiagram
    USUARIOS ||--o{ SESIONES : inicia
    USUARIOS ||--o| CREDENCIALES_USUARIO : autentica
    USUARIOS o|--o{ PUNTOS : autor
    USUARIOS ||--o{ FAVORITOS : guarda
    USUARIOS ||--o{ DEPOSITOS : registra
    USUARIOS o|--o{ BITACORA : actua
    PUNTOS ||--o{ FAVORITOS : referencia
    PUNTOS ||--o{ PUNTO_MATERIAL : recibe
    MATERIALES ||--o{ PUNTO_MATERIAL : clasifica
    MATERIALES ||--o{ DEPOSITOS : describe
    PUNTOS ||--o| FOTOS_PUNTO : adjunta
```

Las cuentas estudiantiles usan `credenciales_usuario`. Los accesos por código usan `codigos_acceso` y también abren una sesión.

## Preguntas del jurado · diseño e IHC

| Observación | Qué puedes señalar |
| --- | --- |
| Administrador en web | **Gestión de puntos** y **Bitácora** en `/admin/`. |
| Se veía como aplicación de celular | Mapa y lista lado a lado en computadora. Mapa y lista apilados en celular. |
| Demasiados logos | La marca está en la navegación lateral de escritorio o en la cabecera móvil, y en el panel administrativo cumple la misma función de identificación. |
| Jerarquía de textos | **Mapa de reciclaje** es el título de página, **Puntos de acopio** encabeza una sección y cada tarjeta tiene su propio título. |
| Coherencia de estilos | Repite la escala de texto, la paleta y el aspecto de botones en mapa, formulario y panel. |
| Corazón y estrella | El corazón representa favoritos. La estrella indica EcoPuntos. |
| Redirección al salir | **Cerrar sesión** devuelve al mapa como invitado. |
| Feedback | Error junto al campo, estado **Guardando…**, confirmación **Punto publicado** y diálogo con **Cancelar** antes de borrar. |

### Las diez heurísticas con un ejemplo de EcoReport

Conviene recordar la numeración de la referencia de Nielsen. **H5 es prevención de errores y H6 es reconocimiento.** [Nielsen Norman Group, lista original](https://www.nngroup.com/articles/ten-usability-heuristics/).

| Heurística | Ejemplo que puedes mostrar |
| --- | --- |
| H1 · Visibilidad del estado | **Guardando…**, **Punto publicado** y contador de resultados en el mapa. |
| H2 · Correspondencia con el mundo real | Términos como **Punto de acopio**, **Papel** y **Vidrio**. |
| H3 · Control y libertad | Volver al mapa y cancelar un borrado. |
| H4 · Consistencia y estándares | El corazón representa favoritos en el mapa, la ficha y el perfil. |
| H5 · Prevención de errores | Campos obligatorios, dominio de correo y confirmación antes del borrado. |
| H6 · Reconocimiento antes que recuerdo | Materiales y opciones de navegación visibles. |
| H7 · Flexibilidad y eficiencia | Buscar por nombre, filtrar por material o abrir un punto desde la lista o su marca en el mapa. |
| H8 · Diseño estético y minimalista | La ficha prioriza los materiales, el horario y las acciones. |
| H9 · Reconocer y recuperarse de errores | El formulario indica qué campo corregir y mantiene lo ya escrito. |
| H10 · Ayuda y documentación | La guía de separación y las instrucciones de ubicación y foto del reporte. |

- **¿Qué diferencia hay entre inspección heurística y prueba con usuarios?** En una inspección se revisa la interfaz con principios como los de Nielsen. En una prueba con usuarios se observa a personas realizando tareas y se mide si las completan, el tiempo y los errores. Para EcoReport, una tarea concreta sería encontrar un lugar que reciba vidrio y explicar cómo llegar. [NN/g, evaluación heurística](https://www.nngroup.com/articles/how-to-conduct-a-heuristic-evaluation/).
- **¿Qué dice Fitts?** El tiempo para alcanzar un control depende de su tamaño y de la distancia. Por ejemplo, el control de favoritos tiene una superficie de 44 × 44 px como mínimo, aunque el icono ocupa menos espacio. [NN/g, ley de Fitts](https://www.nngroup.com/articles/fitts-law/).
- **¿Qué dice Hick-Hyman?** La elección puede tardar más al aumentar la cantidad de alternativas y la incertidumbre. Agrupamos las tareas en Mapa, Reportar, Guía y Perfil para que cada decisión tenga pocas opciones claras. [Proctor y Schneider, revisión de la ley de Hick](https://pubmed.ncbi.nlm.nih.gov/28434379/).
- **¿Cómo calculan la ruta y el impacto?** El trayecto usa Haversine para estimar distancia en línea recta desde el campus. El tiempo de caminata es orientativo. La calculadora ambiental usa factores promedio asignados y presenta sus resultados como estimaciones didácticas.

## Preguntas del jurado · abre estos archivos si piden código

| Pregunta | Archivo y explicación |
| --- | --- |
| Repositorio | [server/puntos.js](../server/puntos.js), `crearRepositorioPuntos`. Reúne SQL y transacciones de los puntos. |
| Observador | [src/router.js](../src/router.js), `suscribir`. El enrutador notifica a quien escucha cuando cambia la ruta. |
| Adaptador | [server/autenticacion.js](../server/autenticacion.js), `configurarCorreo` y `entregar`. [server/db.js](../server/db.js) también adapta las consultas y transacciones para SQLite y Turso. |
| **S · Responsabilidad única** | [shared/validacion.js](../shared/validacion.js) valida, [server/cuentas.js](../server/cuentas.js) gestiona las credenciales y [server/api.js](../server/api.js) atiende HTTP. |
| **O · Abierto a extensión** | `crearApi({ correo })` acepta otro adaptador que respete la función `entregar`. El flujo de autenticación puede seguir usando el mismo contrato. |
| **L · Sustitución** | Los adaptadores de base de datos pueden cumplir el mismo contrato `una`, `todas`, `cambiar` y `transaccion`. La API usa esos métodos para trabajar con cualquiera de las dos implementaciones. |
| **I · Interfaces específicas** | [src/views/ReportView.js](../src/views/ReportView.js) recibe los callbacks `onGuardar` y `onVolver`. La vista necesita esas dos acciones para el formulario. |
| **D · Inversión de dependencias** | `crearApi({ db, correo })` admite las dependencias desde afuera. [test/ecoreport.test.js](../test/ecoreport.test.js) las sustituye para probar el flujo. |

Si te piden localizar una operación, sigue el orden que vieron en la demo. [ReportView.js](../src/views/ReportView.js) recoge y valida los datos, [server/api.js](../server/api.js) recibe la petición, [server/puntos.js](../server/puntos.js) ejecuta la operación y [server/schema.sql](../server/schema.sql) define las tablas y sus restricciones.
