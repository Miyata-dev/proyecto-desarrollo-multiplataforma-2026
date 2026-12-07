import { randomUUID } from 'expo-crypto';
import { getDb } from '../db/database';

// ---------- utilidades ----------
const ahoraISO = () => new Date().toISOString();

/** Fecha local del dispositivo en formato YYYY-MM-DD (el backend usa @db.Date). */
export function hoyLocal() {
  const d = new Date();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${mm}-${dd}`;
}

const mapAlimento = (r) => ({
  codigoBarras: r.codigo_barras,
  nombre: r.nombre,
  calorias: r.calorias,
  proteinas: r.proteinas,
  carbohidratos: r.carbohidratos,
  grasas: r.grasas,
});

// ---------- catálogo ----------
/**
 * Busca por código de barras en SQLite (objetivo < 100 ms, RNF-01).
 * Algunos lectores entregan un UPC-A como EAN-13 con un '0' adelante; se prueban ambas formas.
 */
export async function buscarAlimentoPorCodigo(codigo) {
  const db = await getDb();
  const limpio = String(codigo).trim();
  const candidatos = [limpio];
  if (limpio.length === 13 && limpio.startsWith('0')) candidatos.push(limpio.slice(1));
  if (limpio.length === 12) candidatos.push(`0${limpio}`);

  for (const c of candidatos) {
    const fila = await db.getFirstAsync('SELECT * FROM alimento WHERE codigo_barras = ?', c);
    if (fila) return mapAlimento(fila);
  }
  return null;
}

export async function listarAlimentos(texto = '') {
  const db = await getDb();
  const filas = await db.getAllAsync(
    'SELECT * FROM alimento WHERE nombre LIKE ? ORDER BY nombre',
    `%${texto.trim()}%`
  );
  return filas.map(mapAlimento);
}

/** Inserta o actualiza alimentos del catálogo (p. ej. los que llegan desde GET /alimentos). */
export async function guardarCatalogo(alimentos) {
  if (!alimentos.length) return;
  const db = await getDb();
  await db.withTransactionAsync(async () => {
    for (const a of alimentos) {
      await db.runAsync(
        `INSERT INTO alimento (codigo_barras, nombre, calorias, proteinas, carbohidratos, grasas)
         VALUES (?, ?, ?, ?, ?, ?)
         ON CONFLICT(codigo_barras) DO UPDATE SET
           nombre = excluded.nombre, calorias = excluded.calorias, proteinas = excluded.proteinas,
           carbohidratos = excluded.carbohidratos, grasas = excluded.grasas`,
        a.codigoBarras, a.nombre, a.calorias, a.proteinas, a.carbohidratos, a.grasas
      );
    }
  });
}

/**
 * Deja el catálogo local igual al del servidor: inserta/actualiza lo que llega de la API y elimina los
 * alimentos que solo existen en el celular. Motivo: el servidor rechaza (clave foránea) cualquier registro
 * que use un alimento que no está en su catálogo. Los alimentos ya usados en registros locales NO se borran.
 * Solo debe llamarse con el catálogo COMPLETO descargado con éxito. Devuelve cuántos alimentos locales eliminó.
 */
export async function reemplazarCatalogo(alimentos) {
  if (!alimentos.length) return 0;
  await guardarCatalogo(alimentos);

  const db = await getDb();
  const remotos = new Set(alimentos.map((a) => a.codigoBarras));
  const locales = await db.getAllAsync(
    'SELECT codigo_barras FROM alimento WHERE codigo_barras NOT IN (SELECT alimento_id FROM detalle_registro)'
  );
  const sobran = locales.map((l) => l.codigo_barras).filter((c) => !remotos.has(c));
  if (sobran.length > 0) {
    await db.withTransactionAsync(async () => {
      for (const c of sobran) await db.runAsync('DELETE FROM alimento WHERE codigo_barras = ?', c);
    });
  }
  return sobran.length;
}

// ---------- consumos (offline-first) ----------
/**
 * Registra un consumo SIEMPRE en SQLite, sin necesitar red (HU-04).
 * Deja el registro del día marcado como no sincronizado (sincronizado = 0).
 */
export async function registrarConsumo({ usuarioId, alimento, cantidad = 1 }) {
  const db = await getDb();
  const fecha = hoyLocal();
  const ahora = ahoraISO();

  await db.withTransactionAsync(async () => {
    // Asegura que el alimento exista en SQLite (p. ej. recién escaneado desde Open Food Facts).
    await db.runAsync(
      `INSERT OR IGNORE INTO alimento (codigo_barras, nombre, calorias, proteinas, carbohidratos, grasas)
       VALUES (?, ?, ?, ?, ?, ?)`,
      alimento.codigoBarras,
      alimento.nombre,
      alimento.calorias,
      alimento.proteinas,
      alimento.carbohidratos,
      alimento.grasas
    );

    let registro = await db.getFirstAsync(
      'SELECT id FROM registro_diario WHERE usuario_id = ? AND fecha = ?',
      usuarioId, fecha
    );

    if (!registro) {
      const id = randomUUID();
      await db.runAsync(
        'INSERT INTO registro_diario (id, usuario_id, fecha, total_calorias, sincronizado, created_at, updated_at) VALUES (?, ?, ?, 0, 0, ?, ?)',
        id, usuarioId, fecha, ahora, ahora
      );
      registro = { id };
    }

    await db.runAsync(
      'INSERT INTO detalle_registro (id, registro_diario_id, alimento_id, cantidad, updated_at) VALUES (?, ?, ?, ?, ?)',
      randomUUID(), registro.id, alimento.codigoBarras, cantidad, ahora
    );

    await db.runAsync(
      'UPDATE registro_diario SET total_calorias = total_calorias + ?, sincronizado = 0, updated_at = ? WHERE id = ?',
      alimento.calorias * cantidad, ahora, registro.id
    );
  });
}

/** Resumen del día con la misma forma que usa HomeScreen (calorias, proteinas, carbos, grasas, historial). */
export async function obtenerResumenHoy(usuarioId) {
  const db = await getDb();
  const filas = await db.getAllAsync(
    `SELECT d.id, d.cantidad, a.nombre, a.calorias, a.proteinas, a.carbohidratos, a.grasas
       FROM detalle_registro d
       JOIN registro_diario r ON r.id = d.registro_diario_id
       JOIN alimento a ON a.codigo_barras = d.alimento_id
      WHERE r.usuario_id = ? AND r.fecha = ?
      ORDER BY d.updated_at DESC`,
    usuarioId, hoyLocal()
  );

  const resumen = { calorias: 0, proteinas: 0, carbos: 0, grasas: 0, historial: [] };
  for (const f of filas) {
    const kcal = f.calorias * f.cantidad;
    resumen.calorias += kcal;
    resumen.proteinas += f.proteinas * f.cantidad;
    resumen.carbos += f.carbohidratos * f.cantidad;
    resumen.grasas += f.grasas * f.cantidad;
    resumen.historial.push({
      id: f.id,
      nombre: f.cantidad > 1 ? `${f.nombre} x${f.cantidad}` : f.nombre,
      calorias: Math.round(kcal),
    });
  }
  resumen.calorias = Math.round(resumen.calorias);
  return resumen;
}

// ---------- cola de sincronización ----------
export async function contarPendientes(usuarioId) {
  const db = await getDb();
  const fila = await db.getFirstAsync(
    'SELECT COUNT(*) AS n FROM registro_diario WHERE usuario_id = ? AND sincronizado = 0',
    usuarioId
  );
  return fila?.n ?? 0;
}

/**
 * Registros pendientes con la forma de `syncRecordSchema` del backend (health-api/src/shared/schemas/Api.ts),
 * listos para enviarse en `registros` de POST /api/v1/sync/registros.
 */
export async function obtenerRegistrosPendientes(usuarioId) {
  const db = await getDb();
  const registros = await db.getAllAsync(
    'SELECT * FROM registro_diario WHERE usuario_id = ? AND sincronizado = 0 ORDER BY updated_at',
    usuarioId
  );

  const resultado = [];
  for (const r of registros) {
    const detalles = await db.getAllAsync(
      'SELECT id, alimento_id, cantidad, updated_at FROM detalle_registro WHERE registro_diario_id = ?',
      r.id
    );
    if (detalles.length === 0) continue; // el backend exige detalles.min(1)
    resultado.push({
      id: r.id,
      usuarioId: r.usuario_id,
      fecha: r.fecha,
      totalCalorias: r.total_calorias,
      sincronizado: false,
      updatedAt: r.updated_at,
      detalles: detalles.map((d) => ({
        id: d.id,
        alimentoId: d.alimento_id,
        cantidad: d.cantidad,
        updatedAt: d.updated_at,
      })),
    });
  }
  return resultado;
}

/**
 * Marca como sincronizados los registros que la API confirmó. `items` = [{ id, updatedAt }] con el
 * `updatedAt` que se ENVIÓ. Solo se marca si el registro no cambió mientras se enviaba: si el usuario
 * agregó otro alimento durante la sincronización, el registro sigue pendiente y viaja en el próximo ciclo.
 */
export async function marcarSincronizados(items) {
  if (!items.length) return;
  const db = await getDb();
  await db.withTransactionAsync(async () => {
    for (const { id, updatedAt } of items) {
      await db.runAsync(
        'UPDATE registro_diario SET sincronizado = 1 WHERE id = ? AND updated_at = ?',
        id, updatedAt
      );
    }
  });
}

// ---------- metadatos (id del dispositivo, última sincronización) ----------
export async function obtenerMeta(clave) {
  const db = await getDb();
  const fila = await db.getFirstAsync('SELECT valor FROM meta WHERE clave = ?', clave);
  return fila?.valor ?? null;
}

export async function guardarMeta(clave, valor) {
  const db = await getDb();
  await db.runAsync(
    'INSERT INTO meta (clave, valor) VALUES (?, ?) ON CONFLICT(clave) DO UPDATE SET valor = excluded.valor',
    clave, valor
  );
}

/** Identificador estable de este celular; el servidor lo recibe en cada sincronización. */
export async function obtenerDeviceId() {
  let id = await obtenerMeta('deviceId');
  if (!id) {
    id = `DEV-${randomUUID()}`;
    await guardarMeta('deviceId', id);
  }
  return id;
}
