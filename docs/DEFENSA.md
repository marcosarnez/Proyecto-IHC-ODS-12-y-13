# Guion de defensa · EcoReport

## Apertura de 30 segundos

> EcoReport ayuda a estudiantes y vecinos del Campus UCB Norte a encontrar dónde reciclar y publicar puntos de acopio. Después de la revisión unificamos el diseño, añadimos administración web y movimos los reportes a una base relacional. Voy a registrar un punto como estudiante, editarlo como administrador y mostrar esas operaciones en SQLite.

## Demo de cinco minutos

Prepara el [mapa](http://127.0.0.1:5173/), el [panel](http://127.0.0.1:5173/admin/) y una terminal en el repositorio. La primera terminal queda con `npm run dev`. Usa una ventana privada para el panel si quieres mantener ambas sesiones abiertas.

Para mostrar la versión pública, abre el [mapa en Vercel](https://proyecto-ihc-ods-12-y-13.vercel.app/) y el [panel en Vercel](https://proyecto-ihc-ods-12-y-13.vercel.app/admin/). Lleva la clave de la demo. Crea un punto desde el mapa, recarga otra pestaña para encontrarlo y confirma `INSERT`, `UPDATE` y `DELETE` en la bitácora del panel. Usa la demo local cuando te pidan mostrar las filas y el SQL en terminal.

| Paso | Qué mostrar | Qué debe aparecer |
| --- | --- | --- |
| 1. Mapa | Filtra por vidrio, abre un punto y toca el corazón. | Filtro activo, ficha y aviso al guardar el favorito. |
| 2. Acceso | Desde Reportar, intenta con `ejemplo@gmail.com`. Después usa la cuenta de prueba y escribe el código de la bandeja local. | Rechazo del dominio, código de seis dígitos y confirmación de sesión. |
| 3. Crear | Intenta enviar vacío. Luego registra **Punto Defensa PET**, dirección **Patio central, Campus UCB Norte**, ubicación del campus y materiales **Plástico** y **Papel**. | Errores junto a cada campo y, después del envío válido, **Punto publicado** y 50 EcoPuntos. |
| 4. Leer | Ejecuta `npm run db:inspeccionar -- "Punto Defensa PET"`. Copia el `id` de la fila. | Una fila en `puntos`, dos materiales asociados y un `INSERT` en la bitácora. |
| 5. Actualizar | En el panel, busca el punto, edita el nombre y marca **Ubicación verificada**. Ejecuta el inspector con el mismo `id`. | El ID permanece, la versión pasa de 1 a 2 y aparece `UPDATE`. En el mapa usa **Actualizar puntos**. |
| 6. Eliminar | Pulsa **Eliminar**, cancela una vez y confirma al repetir. Ejecuta de nuevo el inspector con el ID. | El mapa pierde el punto y SQLite conserva `INSERT`, `UPDATE` y `DELETE` en la bitácora. Las relaciones del punto fueron retiradas. |
| 7. Cerrar sesión | En el panel pulsa **Cerrar sesión**. | Regresa al mapa como invitado con un aviso comprensible. |

## Qué compara el jurado

| Observación de la ingeniera | Cambio aplicado | Dónde mostrarlo |
| --- | --- | --- |
| Administrador en web | Panel independiente con búsqueda, filtros, CRUD y bitácora. La API comprueba el rol. | `/admin/` |
| Demasiados logos | Una marca en el encabezado del mapa y otra en el encabezado lateral del panel. Se eliminaron los logotipos decorativos de las tarjetas y formularios. | Mapa, Reportar, Perfil y panel |
| Jerarquía de textos | Un título principal por pantalla, encabezados de sección y etiquetas que sostienen la lectura. | Mapa, ficha y Reportar |
| Coherencia de estilos | La misma escala tipográfica, paleta, botones, estados y controles en la app y el panel. | `src/styles/` |
| Redirección al salir | La API revoca la sesión y el navegador vuelve al mapa. | Perfil y panel |
| Coherencia del corazón y la estrella | Corazón para favoritos y estrella para el saldo de EcoPuntos. | Mapa, ficha y perfil |
| Feedback de operaciones | Errores junto al campo, progreso mientras se guarda, confirmación tras respuesta del servidor y diálogo antes de borrar. | Formulario, inicio de sesión y panel |
| Sitio para computadora y celular | En computadora, navegación lateral y mapa con lista al lado. En celular, navegación inferior y contenido apilado. | Mapa en dos tamaños y [prototipos](../diseno/figma/README.md) |

La paleta retoma la sección 17.1 del informe de IHC. El azul marino `#1B365D` identifica la navegación y las cabeceras, el verde petróleo `#1B7A6E` las acciones principales y el dorado `#C4A35A` los EcoPuntos y la línea del trayecto. Los fondos arena y las superficies azul claro diferencian áreas de lectura. La pestaña activa también se distingue por su indicador y la confirmación lleva icono y texto. [WCAG 2.2, uso del color](https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html).

## Base de datos y CRUD

```mermaid
erDiagram
    USUARIOS ||--o{ SESIONES : inicia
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

Los códigos de acceso viven en `codigos_acceso` mientras se verifica la dirección. La cuenta se crea al comprobar el código. La bitácora conserva el ID histórico del punto incluso después de borrarlo.

| Operación | API | SQL principal |
| --- | --- | --- |
| Crear | `POST /api/puntos` | `INSERT INTO puntos` |
| Leer | `GET /api/puntos` / `GET /api/puntos/{id}` | `SELECT` con consulta a `punto_material` |
| Actualizar | `PATCH /api/puntos/{id}` | `UPDATE puntos` |
| Eliminar | `DELETE /api/puntos/{id}` | `DELETE FROM puntos` |

- **¿Por qué una tabla intermedia?** Un punto puede recibir plástico y papel, y cada material puede aparecer en muchos puntos. `punto_material` resuelve la relación muchos a muchos. Su clave compuesta impide la misma asociación dos veces.
- **¿Qué protege la integridad?** Hay claves primarias, claves foráneas, campos obligatorios, un correo único y restricciones de estado y coordenadas. Las consultas enlazan parámetros con `?`. Al borrar se aplica `ON DELETE CASCADE` a los materiales asociados, favoritos y foto.
- **¿Qué es una transacción aquí?** El punto, sus asociaciones, los EcoPuntos y el registro de la operación se guardan en una unidad. Si algo falla, se revierte. En una edición, `version` detecta si otra edición llegó primero.
- **¿Cómo demuestras la persistencia?** Después del `INSERT`, reinicia el servidor y consulta el mismo `id`. La fila sigue en `data/ecoreport.sqlite`.
- **¿Quién cambia un punto?** El estudiante autenticado administra sus reportes. Una cuenta administradora puede gestionar y verificar cualquiera. La API revisa autor y rol antes de escribir.

Si el jurado prefiere SQL, abre `data/ecoreport.sqlite` en un cliente SQLite. Sustituye el ID por el que acaba de devolver el inspector.

```sql
SELECT p.id, p.nombre, p.version, m.nombre AS material
FROM puntos AS p
JOIN punto_material AS pm ON p.id = pm.punto_id
JOIN materiales AS m ON m.id = pm.material_id
WHERE p.id = 'id-del-punto';

SELECT operacion, nombre_punto, fecha
FROM bitacora
WHERE punto_id = 'id-del-punto'
ORDER BY id;

PRAGMA foreign_key_check;
```

## Validación de correo

1. La interfaz y el servidor recortan espacios, normalizan a minúsculas y validan la sintaxis con dominio exacto `ucb.edu.bo`.
2. El servidor genera un código de seis dígitos. Caduca en diez minutos, admite cinco intentos y se consume tras un uso correcto.
3. En la defensa el código se muestra en la bandeja local para cuentas ficticias. Con el proveedor configurado se envía a la dirección indicada; eso permite comprobar el acceso al buzón. La institución todavía tendría que confirmar por un canal propio si la persona está matriculada.
4. El navegador recibe una cookie de sesión después de verificar el código. Al salir, el servidor invalida la sesión. La lista de administradores se configura en el servidor, aparte del dominio.

**Si preguntan qué prueba el dominio**, responde que comprueba la forma de la dirección y su pertenencia al dominio institucional. **Si preguntan qué prueba el código real**, responde que comprueba acceso al buzón durante el inicio de sesión. El adaptador de correo se probó con un sustituto de prueba.

## Patrones y SOLID

| Pregunta | Respuesta breve | Dónde señalar |
| --- | --- | --- |
| ¿Qué patrón desacopla la base? | **Repositorio.** La API pide listar, crear, editar o eliminar. El módulo de puntos contiene SQL y transacciones. | `crearRepositorioPuntos` en `server/puntos.js` |
| ¿Cómo cambia la pantalla? | **Observador.** La aplicación suscribe el renderizado al enrutador. Cuando cambia la ruta, el enrutador notifica a sus suscriptores. | `Router.suscribir` en `src/router.js` |
| ¿Dónde se adapta un servicio externo? | **Adaptador de correo.** La autenticación llama `entregar(email, codigo)`. En la demo y las pruebas se sustituye esa función. | `configurarCorreo` en `server/autenticacion.js` |
| **S** · Responsabilidad única | La validación aplica reglas, la API traduce HTTP y el repositorio escribe en SQLite. | `shared/validacion.js`, `server/api.js`, `server/puntos.js` |
| **O** · Abierto a extensión | Se puede incorporar otro remitente pasando un adaptador con la misma función `entregar`. | `crearApi({ correo })` |
| **L** · Sustitución | La sesión puede usar el adaptador de producción o uno de prueba si ambos respetan la entrega y señalan fallos por excepción. | `entregar` y `test/ecoreport.test.js` |
| **I** · Interfaces pequeñas | El formulario envía datos al callback `onGuardar`. El consumidor decide qué hace con ellos. | `renderReportView` en `src/views/ReportView.js` |
| **D** · Inversión de dependencias | La autenticación recibe el adaptador de correo. La API puede construirse con una base temporal en la prueba. | `crearAutenticacion`, `crearApi` |

## IHC y preguntas probables

En el informe anterior se llamó H6 a la prevención de errores. Para defenderlo usa la numeración de Nielsen. **H5 es prevenir errores antes de que ocurran. H6 es facilitar el reconocimiento de opciones.** [Jakob Nielsen, diez heurísticas de usabilidad](https://www.nngroup.com/articles/ten-usability-heuristics/).

| Heurística | Ejemplo que puedes señalar |
| --- | --- |
| H1 · Visibilidad del estado | «Guardando…» y confirmación cuando el servidor completa la acción. |
| H2 · Lenguaje del usuario | «Punto de acopio», «Papel» y «Vidrio» en la interfaz. |
| H3 · Control y libertad | Volver al mapa, cancelar un formulario o cancelar la eliminación. |
| H4 · Consistencia | Todos los favoritos se identifican con el corazón. |
| H5 · Prevención | Verificar correo y coordenadas, y pedir confirmación al borrar. |
| H6 · Reconocimiento | Mostrar los materiales seleccionables y mantener visibles Mapa, Reportar, Guía y Perfil. |
| H7 · Flexibilidad | Buscar por texto, filtrar por material y abrir el punto desde la lista o el pin. |
| H8 · Diseño minimalista | Reducir marcas y concentrar la ficha en material, horario, estado y acciones. |
| H9 · Recuperación | Explicar qué campo corregir y conservar lo escrito cuando falla el envío. |
| H10 · Ayuda y documentación | Indicaciones junto a GPS y foto, ejemplos de entrada y guía por material. |

- **Ley de Fitts.** Llegar a un objetivo suele ser más fácil cuando es grande y está cerca. Ejemplo en la defensa, botones de navegación y acciones principales de 44 px o más. En WCAG 2.2, los tamaños de objetivo de 24 px y 44 px corresponden a criterios de distinto nivel con condiciones propias. [W3C, tamaño mínimo de objetivo](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html) · [W3C, tamaño mejorado de objetivo](https://www.w3.org/WAI/WCAG22/Understanding/target-size-enhanced.html).
- **Ley de Hick-Hyman.** La decisión puede tardar más cuando crece el conjunto de alternativas. Aquí las cuatro secciones del mapa tienen etiquetas y el administrador encuentra las acciones al lado del registro que va a editar. [Revisión de Proctor y Schneider](https://pubmed.ncbi.nlm.nih.gov/28434379/).
- **¿Una heurística o una prueba con usuarios?** La inspección heurística compara tareas y pantallas con principios. Una prueba de usabilidad observa a personas intentando completar las tareas. Puedes proponer medir éxito, tiempo y errores al reportar un punto. Un test automatizado prueba el software y sirve como evidencia técnica del CRUD. [NN/g, cómo hacer una evaluación heurística](https://www.nngroup.com/articles/how-to-conduct-a-heuristic-evaluation/).
- **¿Qué calcula Haversine?** Una distancia aproximada sobre la superficie terrestre entre dos coordenadas. La vista de trayecto muestra una referencia desde el campus. El tiempo de caminata es estimado.
