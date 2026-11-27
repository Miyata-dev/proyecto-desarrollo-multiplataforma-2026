import { API_URL } from '../config';
import {
  obtenerRegistrosPendientes,
  marcarSincronizados,
  obtenerDeviceId,
  obtenerMeta,
  guardarMeta,
} from '../repositories/nutricionRepository';

/*
 * Motor de sincronización offline-first (HU-05 / RF-04).
 * Envía por lotes los registros marcados como "no sincronizado" a POST /api/v1/sync/registros.
 * La API resuelve los conflictos con Last-Write-Wins y responde { sincronizados, conflictos, rechazados }.
 *
 * Nunca lanza excepciones: devuelve un resultado con `tipoError` para que quien lo llama decida
 * cuándo reintentar:
 *   'red'            sin conexión / tiempo agotado      -> reintentar al volver la red
 *   'sesion'         401, el token expiró               -> hay que volver a iniciar sesión
 *   'no-disponible'  404, el servidor aún no tiene el endpoint
 *   'servidor'       5xx
 *   'rechazado'      400/422 o registros rechazados por la API
 */

const TAMANO_LOTE = 50;
const TIMEOUT_MS = 20000;
const EPOCH = '1970-01-01T00:00:00.000Z';

let enCurso = null; // evita dos sincronizaciones simultáneas (el segundo llamado comparte el resultado)

export function sincronizarPendientes(args) {
  if (!enCurso) {
    enCurso = ejecutar(args).finally(() => {
      enCurso = null;
    });
  }
  return enCurso;
}

async function postConTimeout(url, token, cuerpo) {
  const controlador = new AbortController();
  const temporizador = setTimeout(() => controlador.abort(), TIMEOUT_MS);
  try {
    return await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify(cuerpo),
      signal: controlador.signal,
    });
  } finally {
    clearTimeout(temporizador);
  }
}

const fallo = (tipoError, mensaje, parcial) => ({ ok: false, tipoError, mensaje, ...parcial });

async function ejecutar({ token, usuarioId }) {
  const inicio = new Date().toISOString();
  const resumen = { enviados: 0, conflictos: 0, rechazados: 0 };

  const pendientes = await obtenerRegistrosPendientes(usuarioId);
  if (pendientes.length === 0) return { ok: true, ...resumen };

  const deviceId = await obtenerDeviceId();
  const claveUltima = `lastSync:${usuarioId}`;
  const lastSyncTimestamp = (await obtenerMeta(claveUltima)) ?? EPOCH;
  let ultimoMotivoRechazo = null;

  for (let i = 0; i < pendientes.length; i += TAMANO_LOTE) {
    const lote = pendientes.slice(i, i + TAMANO_LOTE);

    let respuesta;
    try {
      respuesta = await postConTimeout(`${API_URL}/sync/registros`, token, {
        deviceId,
        lastSyncTimestamp,
        registros: lote,
      });
    } catch {
      return fallo('red', 'Sin conexión con el servidor.', resumen);
    }

    if (respuesta.status === 401) return fallo('sesion', 'Tu sesión expiró. Vuelve a iniciar sesión.', resumen);
    if (respuesta.status === 404) return fallo('no-disponible', 'El servidor aún no tiene la sincronización disponible.', resumen);
    if (respuesta.status >= 500) return fallo('servidor', 'El servidor tuvo un problema. Reintentando…', resumen);
    if (!respuesta.ok) {
      const datos = await respuesta.json().catch(() => ({}));
      return fallo('rechazado', datos.message || `El servidor rechazó el envío (${respuesta.status}).`, resumen);
    }

    const datos = await respuesta.json().catch(() => ({}));
    const aceptados = new Set(datos.sincronizados ?? []);
    const confirmados = lote.filter((r) => aceptados.has(r.id)).map((r) => ({ id: r.id, updatedAt: r.updatedAt }));

    await marcarSincronizados(confirmados);
    resumen.enviados += confirmados.length;
    resumen.conflictos += (datos.conflictos ?? []).length;
    for (const r of datos.rechazados ?? []) {
      resumen.rechazados += 1;
      ultimoMotivoRechazo = r.motivo;
    }
  }

  if (resumen.rechazados > 0) {
    return fallo('rechazado', `${resumen.rechazados} registro(s) rechazado(s) por el servidor (${ultimoMotivoRechazo}).`, resumen);
  }

  await guardarMeta(claveUltima, inicio);
  return { ok: true, ...resumen };
}
