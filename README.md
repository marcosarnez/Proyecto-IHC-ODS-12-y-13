# EcoReport · Mapa colaborativo de reciclaje

Proyecto de Interacción Humano-Computador de la Universidad Católica Boliviana «San Pablo», sede Santa Cruz. Marcos Arnez Pocomani y Emanuel Justiniano · 2-2026 · ODS 12 y 13.

EcoReport, llamado EcoMapa en el informe de investigación, permite encontrar puntos de acopio cerca del Campus UCB Norte, filtrar por material, consultar el detalle y registrar nuevos puntos. El panel web administra el mismo catálogo que usa el mapa.

| Enlaces de la entrega | Acceso |
| --- | --- |
| Aplicación para computadora y celular | [EcoReport en Vercel](https://proyecto-ihc-ods-12-y-13.vercel.app/) |
| Administración | [Panel de EcoReport](https://proyecto-ihc-ods-12-y-13.vercel.app/admin/) |
| Prototipo interactivo | [Computadora](https://www.figma.com/proto/qg2UK9hoL5fRxozU6JLpLY/EcoMapa-%E2%80%94-Segunda-entrega?node-id=91-553&scaling=contain&content-scaling=fixed&page-id=91%3A2&starting-point-node-id=91%3A553) · [Celular y administración web](https://www.figma.com/proto/qg2UK9hoL5fRxozU6JLpLY/EcoMapa-%E2%80%94-Segunda-entrega?node-id=84-546&scaling=min-zoom&content-scaling=fixed&page-id=83%3A2&starting-point-node-id=84%3A546&show-proto-sidebar=1) |

En computadora, el mapa y la lista comparten el ancho disponible al lado de una barra de navegación fija. En celular se apilan y la navegación queda abajo.

## Ejecutar la demo

Requiere Node.js 22.18 o superior. El proyecto se verificó con Node.js 24.

```bash
npm ci
npm run dev
```

| Pantalla | Dirección local |
| --- | --- |
| Mapa y flujo del estudiante | [http://127.0.0.1:5173](http://127.0.0.1:5173/) |
| Panel de administración | [http://127.0.0.1:5173/admin/](http://127.0.0.1:5173/admin/) |
| Diapositivas de defensa | [http://127.0.0.1:5173/diapositivas_presentacion.html](http://127.0.0.1:5173/diapositivas_presentacion.html) |

En **Ingresar**, elige **Usar cuenta de prueba**, solicita el código y escríbelo tal como aparece en la bandeja local. Desde el mapa se propone `estudiante.demo@ucb.edu.bo` y desde el panel se propone `admin.demo@ucb.edu.bo`. Usar el mismo navegador comparte la sesión entre ambos. Para mostrar los dos roles a la vez, usa una segunda ventana privada.

Al iniciar se crea `data/ecoreport.sqlite` con seis puntos iniciales. Los cambios se conservan al recargar la página y reiniciar el servidor. La demostración funciona sin servicio de correo. El mapa usa mosaicos de OpenStreetMap y permite consultar la lista y los puntos si los mosaicos no cargan. [Documentación de SQLite en Node.js](https://nodejs.org/download/release/latest-v24.x/docs/api/sqlite.html) · [OpenStreetMap](https://www.openstreetmap.org/copyright).

## Ver los registros y repetir la prueba

```bash
npm run db:inspeccionar
npm run db:inspeccionar -- "Punto Defensa PET"
npm test
```

El inspector abre la base en modo lectura y muestra los puntos con su versión, sus materiales y la bitácora. En [el guion de defensa](docs/DEFENSA.md) están los pasos de la demo, el modelo relacional, consultas de lectura y preguntas sobre CRUD, correo, patrones, SOLID e IHC.

La carpeta [diseno/figma](diseno/figma/README.md) contiene los vectores de ambas versiones y los pasos para crear otra copia editable.

## Organización del código

| Ubicación | Responsabilidad |
| --- | --- |
| `src/views/` y `src/components/` | Vistas, formularios, navegación y feedback |
| `admin/index.html` y `src/admin.js` | Panel web, búsqueda, verificación y bitácora |
| `src/services/` y `src/utils/storage.js` | Cliente HTTP, sesión y estado disponible para las vistas |
| `shared/validacion.js` | Reglas de correo y del formulario compartidas con el servidor |
| `api/ecoreport.js` y `server/db.js` | Entrada de Vercel y conexión a SQLite local o Turso |
| `server/api.js` | Contrato HTTP y autorización |
| `server/autenticacion.js` | Códigos de acceso, sesiones y envío de correo |
| `server/puntos.js` | Repositorio CRUD y transacciones |
| `server/schema.sql` y `server/depositos.sql` | Esquema relacional y migraciones iniciales |

El perfil permite importar los reportes y favoritos antiguos guardados en ese mismo navegador. La importación requiere una sesión y una acción expresa desde **Mi perfil**. La versión anterior no almacenaba autoría por reporte.

## Despliegue en Vercel

Vercel compila Vite y sirve `/api/` con una función Node.js. La integración de Turso proporciona `TURSO_DATABASE_URL` y `TURSO_AUTH_TOKEN` como variables del servidor. La función aplica las migraciones de SQLite y carga el catálogo inicial al abrir una base nueva. Las operaciones de la demo en línea se guardan en Turso. El inspector de la terminal consulta el SQLite local.

Para habilitar las cuentas ficticias en un despliegue, guarda `ECOREPORT_DEMO_ACCESS` como variable sensible de al menos 16 caracteres. Consulta el mapa sin iniciar sesión. Para reportar o usar el panel de la demo, elige **Usar cuenta de prueba**, escribe la clave compartida por el equipo y copia el código de seis dígitos mostrado en pantalla. Mantén la clave fuera del repositorio público. Los adjuntos en Vercel admiten hasta 2 MiB. [Funciones en Node.js de Vercel](https://vercel.com/docs/functions/runtimes/node-js) · [Integración de Turso en Vercel](https://vercel.com/marketplace/tursocloud).

## Ejecutar con correo real

Copia `.env.example` a `.env`. Configura `ECOREPORT_RESEND_KEY`, `ECOREPORT_MAIL_FROM` con un remitente habilitado, `ECOREPORT_ORIGIN` con el origen HTTPS del servidor y `ECOREPORT_ADMIN_EMAILS` con las direcciones UCB autorizadas, separadas por comas. Define `ECOREPORT_DB_PATH` si la base necesita vivir en un volumen persistente. Las claves se leen en Node.js y la bandeja local se desactiva al configurar el proveedor. [API de envío de Resend](https://resend.com/docs/api-reference/emails/send-email).

```bash
npm run build
npm start
```

`npm start` sirve la interfaz y la API desde el mismo origen. Para enviar códigos en Vercel, configura el mismo remitente verificado y las variables de correo en el proyecto, con `ECOREPORT_ORIGIN` igual al dominio público HTTPS. La demo pública usa cuentas ficticias y muestra el código en pantalla.
