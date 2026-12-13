CREATE TABLE depositos (
  usuario_id INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  solicitud TEXT NOT NULL,
  material_id TEXT NOT NULL REFERENCES materiales(id),
  unidades INTEGER NOT NULL CHECK (unidades BETWEEN 1 AND 500),
  kg_estimados REAL NOT NULL CHECK (kg_estimados > 0),
  co2_estimado REAL NOT NULL CHECK (co2_estimado > 0),
  fecha TEXT NOT NULL,
  PRIMARY KEY (usuario_id, solicitud)
) STRICT;
