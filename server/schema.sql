CREATE TABLE usuarios (
  id INTEGER PRIMARY KEY,
  email TEXT NOT NULL COLLATE NOCASE UNIQUE
    CHECK (email = lower(email) AND substr(email, -11) = '@ucb.edu.bo'),
  nombre TEXT NOT NULL CHECK (length(nombre) BETWEEN 1 AND 80),
  correo_verificado_en TEXT NOT NULL,
  eco_puntos INTEGER NOT NULL DEFAULT 0 CHECK (eco_puntos >= 0)
) STRICT;

CREATE TABLE codigos_acceso (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  nombre TEXT NOT NULL,
  huella TEXT NOT NULL,
  emitido_en INTEGER NOT NULL,
  expira_en INTEGER NOT NULL,
  intentos INTEGER NOT NULL DEFAULT 0 CHECK (intentos BETWEEN 0 AND 5)
) STRICT;

CREATE TABLE sesiones (
  huella TEXT PRIMARY KEY,
  usuario_id INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  expira_en INTEGER NOT NULL
) STRICT;

CREATE TABLE materiales (
  id TEXT PRIMARY KEY,
  nombre TEXT NOT NULL UNIQUE
) STRICT;

CREATE TABLE puntos (
  id TEXT PRIMARY KEY,
  autor_id INTEGER REFERENCES usuarios(id) ON DELETE SET NULL,
  origen TEXT NOT NULL CHECK (origen IN ('catalogo', 'comunidad', 'gestion')),
  nombre TEXT NOT NULL CHECK (length(trim(nombre)) BETWEEN 3 AND 100),
  direccion TEXT NOT NULL CHECK (length(trim(direccion)) BETWEEN 4 AND 180),
  lat REAL NOT NULL CHECK (lat BETWEEN -17.95 AND -17.65),
  lng REAL NOT NULL CHECK (lng BETWEEN -63.35 AND -63.05),
  estado TEXT NOT NULL CHECK (estado IN ('operativo', 'medio', 'lleno', 'danado', 'mantenimiento')),
  capacidad INTEGER NOT NULL DEFAULT 0 CHECK (capacidad BETWEEN 0 AND 100),
  horario TEXT NOT NULL DEFAULT '' CHECK (length(horario) <= 120),
  detalles TEXT NOT NULL DEFAULT '' CHECK (length(detalles) <= 500),
  abierto INTEGER NOT NULL DEFAULT 1 CHECK (abierto IN (0, 1)),
  verificado INTEGER NOT NULL DEFAULT 0 CHECK (verificado IN (0, 1)),
  version INTEGER NOT NULL DEFAULT 1 CHECK (version >= 1),
  creado_en TEXT NOT NULL,
  actualizado_en TEXT NOT NULL
) STRICT;

CREATE INDEX puntos_autor_idx ON puntos(autor_id);

CREATE TABLE punto_material (
  punto_id TEXT NOT NULL REFERENCES puntos(id) ON DELETE CASCADE,
  material_id TEXT NOT NULL REFERENCES materiales(id),
  PRIMARY KEY (punto_id, material_id)
) STRICT;

CREATE TABLE fotos_punto (
  punto_id TEXT PRIMARY KEY REFERENCES puntos(id) ON DELETE CASCADE,
  tipo TEXT NOT NULL CHECK (tipo IN ('image/jpeg', 'image/png', 'image/webp')),
  datos BLOB NOT NULL CHECK (length(datos) BETWEEN 1 AND 5242880)
) STRICT;

CREATE TABLE favoritos (
  usuario_id INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  punto_id TEXT NOT NULL REFERENCES puntos(id) ON DELETE CASCADE,
  PRIMARY KEY (usuario_id, punto_id)
) STRICT;

CREATE TABLE bitacora (
  id INTEGER PRIMARY KEY,
  usuario_id INTEGER REFERENCES usuarios(id) ON DELETE SET NULL,
  punto_id TEXT NOT NULL,
  operacion TEXT NOT NULL CHECK (operacion IN ('INSERT', 'UPDATE', 'DELETE', 'LLEGADA')),
  nombre_punto TEXT NOT NULL,
  solicitud TEXT,
  fecha TEXT NOT NULL,
  UNIQUE (usuario_id, solicitud)
) STRICT;

CREATE INDEX bitacora_punto_idx ON bitacora(punto_id);
