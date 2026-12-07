import { crearRepositorio, hoyLocal } from './repositorioLocal';
import { almacenIndexedDB } from './almacenIndexedDB';
import { ALIMENTOS_SEED } from '../db/seed';
import { generarUuid } from '../utils/uuid';

/*
 * Versión WEB del repositorio (PWA): mismas funciones que nutricionRepository.js, pero guardando en IndexedDB
 * en lugar de SQLite. Metro elige este archivo automáticamente al compilar para web.
 */
const repo = crearRepositorio(almacenIndexedDB, { semilla: ALIMENTOS_SEED, uuid: generarUuid });

export { hoyLocal };
export const buscarAlimentoPorCodigo = repo.buscarAlimentoPorCodigo;
export const listarAlimentos = repo.listarAlimentos;
export const guardarCatalogo = repo.guardarCatalogo;
export const reemplazarCatalogo = repo.reemplazarCatalogo;
export const registrarConsumo = repo.registrarConsumo;
export const obtenerResumenHoy = repo.obtenerResumenHoy;
export const contarPendientes = repo.contarPendientes;
export const obtenerRegistrosPendientes = repo.obtenerRegistrosPendientes;
export const marcarSincronizados = repo.marcarSincronizados;
export const obtenerMeta = repo.obtenerMeta;
export const guardarMeta = repo.guardarMeta;
export const obtenerDeviceId = repo.obtenerDeviceId;
