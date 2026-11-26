// Esquema SQLite local. Refleja el modelo de PostgreSQL/Prisma (Alimento, RegistroDiario, DetalleRegistro)
// y agrega lo necesario para offline-first: sincronizado + updated_at (para Last-Write-Wins).
export const SCHEMA_V1 = `
CREATE TABLE IF NOT EXISTS alimento (
  codigo_barras  TEXT PRIMARY KEY NOT NULL,
  nombre         TEXT NOT NULL,
  calorias       REAL NOT NULL,
  proteinas      REAL NOT NULL,
  carbohidratos  REAL NOT NULL,
  grasas         REAL NOT NULL
);

CREATE TABLE IF NOT EXISTS registro_diario (
  id              TEXT PRIMARY KEY NOT NULL,           -- UUID generado en el dispositivo
  usuario_id      TEXT NOT NULL,
  fecha           TEXT NOT NULL,                       -- YYYY-MM-DD (fecha local)
  total_calorias  REAL NOT NULL DEFAULT 0,
  sincronizado    INTEGER NOT NULL DEFAULT 0,          -- 0 = pendiente, 1 = sincronizado
  created_at      TEXT NOT NULL,                       -- ISO 8601 UTC
  updated_at      TEXT NOT NULL,                       -- ISO 8601 UTC (base de Last-Write-Wins)
  UNIQUE (usuario_id, fecha)
);

CREATE TABLE IF NOT EXISTS detalle_registro (
  id                  TEXT PRIMARY KEY NOT NULL,
  registro_diario_id  TEXT NOT NULL REFERENCES registro_diario(id) ON DELETE CASCADE,
  alimento_id         TEXT NOT NULL REFERENCES alimento(codigo_barras),
  cantidad            REAL NOT NULL DEFAULT 1,
  updated_at          TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_registro_sincronizado ON registro_diario (usuario_id, sincronizado);
CREATE INDEX IF NOT EXISTS idx_detalle_registro ON detalle_registro (registro_diario_id);
`;

// v2: metadatos locales (id del dispositivo, última sincronización por usuario).
export const SCHEMA_V2 = `
CREATE TABLE IF NOT EXISTS meta (
  clave  TEXT PRIMARY KEY NOT NULL,
  valor  TEXT NOT NULL
);
`;
