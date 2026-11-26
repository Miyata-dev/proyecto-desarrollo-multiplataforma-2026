import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import * as Network from 'expo-network';
import { contarPendientes } from '../repositories/nutricionRepository';
import { sincronizarPendientes } from '../services/syncService';

/*
 * Sincronización automática y transparente (RF-04). Mientras la app está abierta con sesión iniciada:
 *   - al abrir la app / iniciar sesión
 *   - cuando vuelve la conexión (Wi-Fi o datos móviles)
 *   - al volver la app a primer plano
 *   - cada 20 s si quedan pendientes (con espera creciente si el servidor falla)
 *   - justo después de registrar un alimento
 * Pendiente: ejecutarla también con la app cerrada (expo-background-task; requiere development build).
 */

const INTERVALO_MS = 20000;
const ESPERA_BASE_MS = 15000;
const ESPERA_MAX_MS = 5 * 60 * 1000;
const ESPERA_SIN_ENDPOINT_MS = 10 * 60 * 1000;
const ESPERA_SESION_MS = 30 * 60 * 1000;

const hayRed = (s) => s?.isConnected !== false && s?.isInternetReachable !== false;

export function textoSincronizacion(estado, pendientes, detalle) {
  const n = pendientes === 1 ? '1 registro' : `${pendientes} registros`;
  switch (estado) {
    case 'sincronizando': return '🔄 Sincronizando…';
    case 'sin-red': return pendientes > 0 ? `📴 Sin conexión · ${n} pendiente(s) (toca para reintentar)` : '📴 Sin conexión';
    case 'error': return `⚠️ ${detalle?.mensaje ?? 'No se pudo sincronizar.'} (toca para reintentar)`;
    case 'pendiente': return `⏳ ${n} pendiente(s) de sincronizar`;
    case 'al-dia': return '✅ Todo sincronizado';
    default: return null;
  }
}

export function useSincronizacion({ token, usuarioId, activo }) {
  const [estado, setEstado] = useState('inactivo');
  const [pendientes, setPendientes] = useState(0);
  const [detalle, setDetalle] = useState(null);
  const [ultimaSync, setUltimaSync] = useState(null);

  const enLinea = useRef(true);
  const fallos = useRef(0);
  const bloqueadoHasta = useRef(0);
  const montado = useRef(true);
  const listo = Boolean(activo && token && usuarioId);

  useEffect(() => {
    montado.current = true;
    return () => { montado.current = false; };
  }, []);

  const refrescarPendientes = useCallback(async () => {
    if (!usuarioId) return 0;
    const n = await contarPendientes(usuarioId);
    if (montado.current) setPendientes(n);
    return n;
  }, [usuarioId]);

  const sincronizar = useCallback(async ({ forzar = false } = {}) => {
    if (!listo) return;
    if (!forzar && Date.now() < bloqueadoHasta.current) return; // respeta la espera tras un fallo

    try {
      const antes = await refrescarPendientes();
      if (!enLinea.current) {
        if (montado.current) setEstado('sin-red');
        return;
      }
      if (antes === 0) {
        if (montado.current) { setEstado('al-dia'); setDetalle(null); }
        return;
      }

      if (montado.current) setEstado('sincronizando');
      const r = await sincronizarPendientes({ token, usuarioId });
      const restantes = await refrescarPendientes();
      if (!montado.current) return;

      if (r.ok) {
        fallos.current = 0;
        bloqueadoHasta.current = 0;
        setDetalle(null);
        setUltimaSync(new Date());
        setEstado(restantes > 0 ? 'pendiente' : 'al-dia');
      } else {
        fallos.current += 1;
        const espera =
          r.tipoError === 'sesion' ? ESPERA_SESION_MS
          : r.tipoError === 'no-disponible' ? ESPERA_SIN_ENDPOINT_MS
          : Math.min(ESPERA_MAX_MS, ESPERA_BASE_MS * 2 ** fallos.current);
        bloqueadoHasta.current = Date.now() + espera;
        setDetalle(r);
        setEstado(r.tipoError === 'red' ? 'sin-red' : 'error');
      }
    } catch {
      if (montado.current) { setDetalle({ mensaje: 'Error inesperado al sincronizar.' }); setEstado('error'); }
    }
  }, [listo, token, usuarioId, refrescarPendientes]);

  // El último `sincronizar` siempre disponible para los listeners (evita re-suscribirse en cada render).
  const sincronizarRef = useRef(sincronizar);
  sincronizarRef.current = sincronizar;

  useEffect(() => {
    if (!listo) {
      setEstado('inactivo');
      setPendientes(0);
      setDetalle(null);
      return undefined;
    }
    fallos.current = 0;
    bloqueadoHasta.current = 0;

    // 1) estado inicial de la red + primer intento
    Network.getNetworkStateAsync()
      .then((s) => { enLinea.current = hayRed(s); })
      .catch(() => { enLinea.current = true; })
      .finally(() => sincronizarRef.current({ forzar: true }));

    // 2) cambios de red: al volver la conexión, sincroniza de inmediato
    const subRed = Network.addNetworkStateListener((s) => {
      const antes = enLinea.current;
      enLinea.current = hayRed(s);
      if (enLinea.current && !antes) {
        fallos.current = 0;
        bloqueadoHasta.current = 0;
        sincronizarRef.current({ forzar: true });
      } else if (!enLinea.current) {
        setEstado('sin-red');
      }
    });

    // 3) app vuelve a primer plano
    const subApp = AppState.addEventListener('change', (e) => {
      if (e === 'active') sincronizarRef.current();
    });

    // 4) reintento periódico (respeta la espera creciente)
    const temporizador = setInterval(() => sincronizarRef.current(), INTERVALO_MS);

    return () => {
      subRed.remove();
      subApp.remove();
      clearInterval(temporizador);
    };
  }, [listo, usuarioId, token]);

  return {
    estado,
    pendientes,
    detalle,
    ultimaSync,
    texto: textoSincronizacion(estado, pendientes, detalle),
    sincronizarAhora: () => sincronizar({ forzar: true }),
    notificarCambioLocal: async () => {
      await refrescarPendientes();
      await sincronizar({ forzar: true });
    },
  };
}
