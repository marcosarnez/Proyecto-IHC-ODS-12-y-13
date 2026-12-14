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

Desde el mapa, elige **Ingresar** y luego **Crear cuenta**. Escribe tu nombre y un correo con dominio exacto `@ucb.edu.bo`. Crea una contraseña propia de EcoReport de al menos 15 caracteres. La siguiente vez, ingresa con ese correo y esa contraseña. El alta valida el formato y el dominio, y se completa en la aplicación.

Para mostrar la administración, abre el panel en una ventana privada. El acceso de prueba del panel usa `admin.demo@ucb.edu.bo` y el código de la bandeja. Desde el mapa también puedes abrir **Acceso de prueba** para recuperar el recorrido con `estudiante.demo@ucb.edu.bo`.

Al iniciar se crea `data/ecoreport.sqlite` con seis puntos iniciales. Los cambios se conservan al recargar la página y reiniciar el servidor. La demostración funciona sin servicio de correo. El mapa usa mosaicos de OpenStreetMap y permite consultar la lista y los puntos si los mosaicos no cargan. [Documentación de SQLite en Node.js](https://nodejs.org/download/release/latest-v24.x/docs/api/sqlite.html) · [OpenStreetMap](https://www.openstreetmap.org/copyright).

## Ver los registros y repetir la prueba

```bash
npm run db:inspeccionar
npm run db:inspeccionar -- --cuentas "usuario@ucb.edu.bo"
npm run db:inspeccionar -- "Punto Defensa PET"
npm test
```

El inspector abre SQLite local en modo lectura. Puedes consultar el ID de una cuenta y cuántos reportes tiene. La consulta de puntos muestra `autor_id`, versión, materiales y bitácora. En [el guion de defensa](docs/DEFENSA.md) están el recorrido, el modelo relacional y las preguntas para el jurado.

La carpeta [diseno/figma](diseno/figma/README.md) contiene los vectores de ambas versiones y los pasos para crear otra copia editable.

## Organización del código

| Ubicación | Responsabilidad |
| --- | --- |
| `src/views/` y `src/components/` | Vistas, formularios, navegación y feedback |
| `admin/index.html` y `src/admin.js` | Panel web, búsqueda, verificación y bitácora |
| `src/services/` y `src/utils/storage.js` | Cliente HTTP, sesión y estado disponible para las vistas |
| `shared/validacion.js` | Reglas de acceso estudiantil y del formulario de reportes |
| `api/ecoreport.js` y `server/db.js` | Entrada de Vercel y conexión a SQLite local o Turso |
| `server/api.js` | Contrato HTTP y autorización |
| `server/cuentas.js` y `server/autenticacion.js` | Registro estudiantil, contraseñas, sesiones y acceso por código |
| `server/puntos.js` | Repositorio CRUD y transacciones |
| `server/schema.sql`, `server/depositos.sql` y `server/credenciales.sql` | Esquema relacional y migraciones |

El perfil permite importar los reportes y favoritos antiguos guardados en ese mismo navegador. La importación requiere una sesión y una acción expresa desde **Mi perfil**. La versión anterior no almacenaba autoría por reporte.

## Despliegue en Vercel

Vercel compila Vite y sirve `/api/` con una función Node.js. La integración de Turso proporciona `TURSO_DATABASE_URL` y `TURSO_AUTH_TOKEN` como variables del servidor. La función aplica las migraciones de SQLite y carga el catálogo inicial al abrir una base nueva. Las operaciones de la demo en línea se guardan en Turso. El inspector de la terminal consulta el SQLite local.

Las cuentas estudiantiles se crean desde el mapa y pueden publicar con el rol **estudiante**. La escritura registra el ID de la cuenta en `puntos.autor_id`. La base conserva la huella de la contraseña con scrypt y una sal por cuenta. [OWASP, almacenamiento de contraseñas](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html).

Para habilitar las cuentas ficticias guarda `ECOREPORT_DEMO_ACCESS` como variable sensible de al menos 16 caracteres. En ese acceso, elige **Usar cuenta de prueba**, escribe la clave del equipo y copia el código de seis dígitos de la bandeja. La demostración en el panel usa esa cuenta administrativa. Los adjuntos en Vercel admiten hasta 2 MiB. [Funciones en Node.js de Vercel](https://vercel.com/docs/functions/runtimes/node-js) · [Integración de Turso en Vercel](https://vercel.com/marketplace/tursocloud).

## Configurar el acceso por código enviado al correo

Copia `.env.example` a `.env`. Configura `ECOREPORT_RESEND_KEY`, `ECOREPORT_MAIL_FROM` con un remitente habilitado, `ECOREPORT_ORIGIN` con el origen HTTPS del servidor y `ECOREPORT_ADMIN_EMAILS` con las direcciones UCB autorizadas, separadas por comas. Define `ECOREPORT_DB_PATH` si la base necesita vivir en un volumen persistente. Las claves se leen en Node.js y la bandeja local se desactiva al configurar el proveedor. [API de envío de Resend](https://resend.com/docs/api-reference/emails/send-email).

```bash
npm run build
npm start
```

`npm start` sirve la interfaz y la API desde el mismo origen. Para enviar códigos en Vercel, configura el mismo remitente verificado y las variables de correo en el proyecto, con `ECOREPORT_ORIGIN` igual al dominio público HTTPS. La identidad administrativa se comprueba con una cuenta autorizada y el acceso por código.
