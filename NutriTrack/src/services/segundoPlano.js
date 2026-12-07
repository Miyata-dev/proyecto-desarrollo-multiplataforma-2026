import * as BackgroundTask from 'expo-background-task';
import * as TaskManager from 'expo-task-manager';
import { sincronizarPendientes } from './syncService';
import { leerSesion } from './sesionSegura';
import { tokenVigente } from '../utils/jwt';

/*
 * Sincronización en segundo plano (HU-05 / RF-04), aunque la app no esté abierta.
 * Usa WorkManager (Android) y BGTaskScheduler (iOS) a través de expo-background-task.
 *
 * Límites reales (los impone el sistema operativo, no la app):
 *   - Android: mínimo cada 15 min; se ejecuta "en algún momento" después, con batería suficiente y red.
 *   - iOS: el sistema decide cuándo (a menudo de noche); no funciona en el simulador.
 *   - Si el usuario cierra la app a la fuerza, la tarea se detiene hasta que vuelva a abrirla.
 *   - Si el token venció no se puede enviar: hay que iniciar sesión de nuevo (ver JWT_EXPIRES_IN en la API).
 */

export const TAREA_SYNC = 'nutritrack-sync-segundo-plano';
const INTERVALO_MINUTOS = 15; // el mínimo permitido (por defecto sería cada 12 horas)

// IMPORTANTE: se define en el ámbito global y se importa desde index.js, para que exista
// también cuando el sistema despierta la app sin abrir ninguna pantalla.
TaskManager.defineTask(TAREA_SYNC, async () => {
  try {
    const sesion = await leerSesion();
    if (!sesion) {
      console.log('[segundo-plano] sin sesión guardada, nada que hacer');
      return BackgroundTask.BackgroundTaskResult.Success;
    }
    if (!tokenVigente(sesion.token)) {
      console.log('[segundo-plano] el token venció; se enviará cuando el usuario inicie sesión');
      return BackgroundTask.BackgroundTaskResult.Success;
    }

    const r = await sincronizarPendientes({ token: sesion.token, usuarioId: sesion.user.id });
    console.log(`[segundo-plano] ok=${r.ok} enviados=${r.enviados ?? 0} error=${r.tipoError ?? '-'}`);
    return r.ok ? BackgroundTask.BackgroundTaskResult.Success : BackgroundTask.BackgroundTaskResult.Failed;
  } catch (e) {
    console.log('[segundo-plano] error inesperado', e?.message);
    return BackgroundTask.BackgroundTaskResult.Failed;
  }
});

/** Programa la tarea. Devuelve false si el dispositivo no permite tareas en segundo plano. */
export async function registrarSyncSegundoPlano() {
  try {
    const estado = await BackgroundTask.getStatusAsync();
    if (estado === BackgroundTask.BackgroundTaskStatus.Restricted) return false;
    await BackgroundTask.registerTaskAsync(TAREA_SYNC, { minimumInterval: INTERVALO_MINUTOS });
    return true;
  } catch {
    return false;
  }
}

export async function cancelarSyncSegundoPlano() {
  try {
    if (await TaskManager.isTaskRegisteredAsync(TAREA_SYNC)) {
      await BackgroundTask.unregisterTaskAsync(TAREA_SYNC);
    }
  } catch {
    // ya no estaba registrada
  }
}

/** Solo desarrollo: ejecuta la tarea ahora mismo, sin esperar al sistema. */
export async function probarSegundoPlano() {
  try {
    return await BackgroundTask.triggerTaskWorkerForTestingAsync();
  } catch {
    return false;
  }
}
