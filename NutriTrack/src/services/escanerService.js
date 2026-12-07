import { buscarAlimentoPorCodigo, guardarCatalogo } from '../repositories/nutricionRepository';
import { AlimentoService } from './alimentos';
import { buscarProductoOpenFoodFacts } from './openFoodFactsService';

const ahora = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());

/**
 * Busca la información nutricional de cualquier código de barras en 3 niveles
 * (compatible con SQLite en móvil e IndexedDB en web/PWA):
 *   1. Repositorio local (`buscarAlimentoPorCodigo`, < 100 ms, funciona sin internet).
 *   2. Backend NutriTrack (`GET /api/v1/alimentos/:codigo`, que consulta PostgreSQL + Open Food Facts
 *      y cachea automáticamente en PostgreSQL).
 *   3. Open Food Facts directo como respaldo si el backend no está disponible.
 *
 * Cuando encuentra un producto nuevo en línea, lo guarda en el catálogo local (SQLite / IndexedDB)
 * y en el servidor para que futuras lecturas sean instantáneas, offline y sincronizables.
 */
export async function buscarProductoPorCodigo(codigo, { token } = {}) {
  const limpio = String(codigo || '').trim();
  if (!limpio) {
    return { alimento: null, fuente: null, sinRed: false, tSqlite: null, tApi: null };
  }

  // 1) Caché local (SQLite en móvil, IndexedDB en PWA web)
  const t0 = ahora();
  let tSqlite = null;
  try {
    const local = await buscarAlimentoPorCodigo(limpio);
    tSqlite = Math.round(ahora() - t0);
    if (local) {
      return { alimento: local, fuente: 'Catálogo local', sinRed: false, tSqlite, tApi: null };
    }
  } catch {
    tSqlite = Math.round(ahora() - t0);
  }

  // 2) Backend NutriTrack (PostgreSQL + Open Food Facts con caché automático en servidor)
  const tApiInicio = ahora();
  let errorRedApi = false;
  if (token) {
    const resApi = await AlimentoService.buscarPorCodigo(limpio, token);
    if (resApi.alimento) {
      const tApi = Math.round(ahora() - tApiInicio);
      await guardarCatalogo([resApi.alimento]).catch(() => {});
      return {
        alimento: resApi.alimento,
        fuente: 'API Nutricional',
        sinRed: false,
        tSqlite,
        tApi,
      };
    }
    errorRedApi = resApi.errorRed;
  }

  // 3) Respaldo directo a Open Food Facts API v2
  const resOff = await buscarProductoOpenFoodFacts(limpio);
  const tApi = Math.round(ahora() - tApiInicio);

  if (resOff.alimento) {
    await guardarCatalogo([resOff.alimento]).catch(() => {});
    if (token) {
      AlimentoService.guardarAlimento(resOff.alimento, token).catch(() => {});
    }
    return {
      alimento: resOff.alimento,
      fuente: 'Open Food Facts',
      sinRed: false,
      tSqlite,
      tApi,
    };
  }

  return {
    alimento: null,
    fuente: null,
    sinRed: errorRedApi && resOff.errorRed,
    tSqlite,
    tApi,
  };
}
