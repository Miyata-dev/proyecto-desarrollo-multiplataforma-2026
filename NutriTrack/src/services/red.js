import * as Network from 'expo-network';

// ¿Hay conexión? Wi-Fi o datos móviles (versión nativa, con expo-network).
const hayRed = (s) => s?.isConnected !== false && s?.isInternetReachable !== false;

export async function hayConexion() {
  try {
    return hayRed(await Network.getNetworkStateAsync());
  } catch {
    return true; // si no se puede saber, se intenta igual: el envío manejará el error
  }
}

/** Llama a `callback(true|false)` cada vez que cambia la conexión. Devuelve { remove }. */
export function suscribirRed(callback) {
  const sub = Network.addNetworkStateListener((s) => callback(hayRed(s)));
  return { remove: () => sub.remove() };
}
