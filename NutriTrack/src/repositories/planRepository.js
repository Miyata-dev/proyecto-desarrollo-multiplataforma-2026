import * as SQLite from 'expo-sqlite'

let dbInstance = null

async function getDb() {
  if (!dbInstance) {
    dbInstance = await SQLite.openDatabaseAsync('nutritrack.db')
  }
  return dbInstance
}

export async function inicializarTablasPlan() {
  const db = await getDb()
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS plan_nutricional_local (
      id TEXT PRIMARY KEY NOT NULL,
      usuario_id TEXT NOT NULL,
      titulo TEXT NOT NULL,
      descripcion TEXT,
      fecha_inicio TEXT,
      fecha_fin TEXT,
      nutricionista_email TEXT,
      nutricionista_especialidad TEXT,
      resumen_json TEXT,
      updated_at TEXT
    );

    CREATE TABLE IF NOT EXISTS detalle_plan_local (
      id TEXT PRIMARY KEY NOT NULL,
      plan_id TEXT NOT NULL,
      tiempo_comida TEXT NOT NULL,
      cantidad REAL NOT NULL,
      notas TEXT,
      alimento_codigo TEXT NOT NULL,
      alimento_nombre TEXT NOT NULL,
      calorias REAL NOT NULL,
      proteinas REAL NOT NULL,
      carbohidratos REAL NOT NULL,
      grasas REAL NOT NULL
    );
  `)
}

export async function guardarPlanActivoLocal(usuarioId, plan) {
  await inicializarTablasPlan()
  const db = await getDb()

  await db.withTransactionAsync(async () => {
    await db.runAsync('DELETE FROM detalle_plan_local')
    await db.runAsync('DELETE FROM plan_nutricional_local WHERE usuario_id = ?', [usuarioId])

    if (!plan) return

    await db.runAsync(
      `INSERT INTO plan_nutricional_local (
        id, usuario_id, titulo, descripcion, fecha_inicio, fecha_fin,
        nutricionista_email, nutricionista_especialidad, resumen_json, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        plan.id,
        usuarioId,
        plan.titulo,
        plan.descripcion ?? '',
        plan.fechaInicio ?? new Date().toISOString(),
        plan.fechaFin ?? null,
        plan.nutricionista?.email ?? '',
        plan.nutricionista?.especialidad ?? '',
        JSON.stringify(plan.resumenNutricional ?? {}),
        new Date().toISOString(),
      ]
    )

    for (const det of plan.detalles ?? []) {
      await db.runAsync(
        `INSERT INTO detalle_plan_local (
          id, plan_id, tiempo_comida, cantidad, notas,
          alimento_codigo, alimento_nombre, calorias, proteinas, carbohidratos, grasas
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          det.id,
          plan.id,
          det.tiempoComida,
          det.cantidad,
          det.notas ?? '',
          det.alimento.codigoBarras,
          det.alimento.nombre,
          det.alimento.calorias,
          det.alimento.proteinas,
          det.alimento.carbohidratos,
          det.alimento.grasas,
        ]
      )
    }
  })
}

export async function obtenerPlanActivoLocal(usuarioId) {
  await inicializarTablasPlan()
  const db = await getDb()

  const planRow = await db.getFirstAsync(
    'SELECT * FROM plan_nutricional_local WHERE usuario_id = ? LIMIT 1',
    [usuarioId]
  )

  if (!planRow) return null

  const detallesRows = await db.getAllAsync(
    'SELECT * FROM detalle_plan_local WHERE plan_id = ?',
    [planRow.id]
  )

  return {
    id: planRow.id,
    titulo: planRow.titulo,
    descripcion: planRow.descripcion,
    fechaInicio: planRow.fecha_inicio,
    fechaFin: planRow.fecha_fin,
    nutricionista: {
      email: planRow.nutricionista_email,
      especialidad: planRow.nutricionista_especialidad,
    },
    resumenNutricional: planRow.resumen_json ? JSON.parse(planRow.resumen_json) : null,
    detalles: detallesRows.map((d) => ({
      id: d.id,
      tiempoComida: d.tiempo_comida,
      cantidad: d.cantidad,
      notas: d.notas,
      alimento: {
        codigoBarras: d.alimento_codigo,
        nombre: d.alimento_nombre,
        calorias: d.calorias,
        proteinas: d.proteinas,
        carbohidratos: d.carbohidratos,
        grasas: d.grasas,
      },
    })),
    desdeCacheOffline: true,
  }
}