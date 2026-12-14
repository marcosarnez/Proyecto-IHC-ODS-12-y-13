CREATE TABLE credenciales_usuario (
  usuario_id INTEGER PRIMARY KEY REFERENCES usuarios(id) ON DELETE CASCADE,
  sal TEXT NOT NULL CHECK (length(sal) = 32),
  huella TEXT NOT NULL CHECK (length(huella) = 64),
  creado_en TEXT NOT NULL
) STRICT;

ALTER TABLE sesiones ADD COLUMN metodo TEXT NOT NULL DEFAULT 'codigo'
  CHECK (metodo IN ('codigo', 'contrasena'));

CREATE TABLE intentos_contrasena (
  sujeto TEXT PRIMARY KEY,
  cantidad INTEGER NOT NULL CHECK (cantidad > 0),
  expira_en INTEGER NOT NULL
) STRICT;

CREATE INDEX intentos_contrasena_expira_idx ON intentos_contrasena(expira_en);
