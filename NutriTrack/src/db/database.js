import * as SQLite from 'expo-sqlite';
import { SCHEMA_V1, SCHEMA_V2 } from './schema';
import { ALIMENTOS_SEED } from './seed';

const DB_NAME = 'nutritrack.db';
const SCHEMA_VERSION = 2;

let dbPromise = null;

/** Devuelve la conexión única a SQLite (se crea y migra la primera vez). */
export function getDb() {
  if (!dbPromise) {
    dbPromise = inicializar().catch((error) => {
      dbPromise = null; // permite reintentar si falló
      throw error;
    });
  }
  return dbPromise;
}

async function inicializar() {
  const db = await SQLite.openDatabaseAsync(DB_NAME);
  await db.execAsync('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');

  const fila = await db.getFirstAsync('PRAGMA user_version');
  const versionActual = fila?.user_version ?? 0;

  if (versionActual < 1) {
    await db.withTransactionAsync(async () => {
      await db.execAsync(SCHEMA_V1);
      for (const a of ALIMENTOS_SEED) {
        await db.runAsync(
          'INSERT OR IGNORE INTO alimento (codigo_barras, nombre, calorias, proteinas, carbohidratos, grasas) VALUES (?, ?, ?, ?, ?, ?)',
          a.codigoBarras, a.nombre, a.calorias, a.proteinas, a.carbohidratos, a.grasas
        );
      }
    });
    await db.execAsync('PRAGMA user_version = 1');
  }

  // v2: tabla de metadatos para la sincronización (los celulares que ya estaban en v1 se migran aquí).
  if (versionActual < 2) {
    await db.execAsync(SCHEMA_V2);
    await db.execAsync(`PRAGMA user_version = ${SCHEMA_VERSION}`);
  }
  // if (versionActual < 3) { ...futuras migraciones... }

  return db;
}
