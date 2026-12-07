import * as SecureStore from 'expo-secure-store';

/*
 * Guarda la sesión (token + usuario) cifrada con el Keystore de Android / Keychain de iOS (RNF-02).
 * La necesita la tarea en segundo plano, que corre sin pantalla y no tiene acceso al estado de React.
 */
const CLAVE = 'nutritrack.sesion';

export async function guardarSesion({ token, user }) {
  await SecureStore.setItemAsync(CLAVE, JSON.stringify({ token, user }));
}

/** Devuelve { token, user } o null si no hay sesión guardada (o está dañada). */
export async function leerSesion() {
  try {
    const crudo = await SecureStore.getItemAsync(CLAVE);
    if (!crudo) return null;
    const sesion = JSON.parse(crudo);
    return sesion?.token && sesion?.user ? sesion : null;
  } catch {
    return null;
  }
}

export async function borrarSesion() {
  try {
    await SecureStore.deleteItemAsync(CLAVE);
  } catch {
    // nada que borrar
  }
}
