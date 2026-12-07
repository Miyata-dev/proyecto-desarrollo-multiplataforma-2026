/*
 * Sesión en el navegador (PWA). Se guarda en localStorage para poder abrir la app sin internet.
 * OJO: localStorage no está cifrado como el Keystore/Keychain del celular; es aceptable para este proyecto,
 * pero en producción convendría una cookie httpOnly emitida por la API.
 */
const CLAVE = 'nutritrack.sesion';

export async function guardarSesion({ token, user }) {
  try {
    localStorage.setItem(CLAVE, JSON.stringify({ token, user }));
  } catch {
    // almacenamiento no disponible: la sesión solo vivirá en memoria
  }
}

export async function leerSesion() {
  try {
    const crudo = localStorage.getItem(CLAVE);
    if (!crudo) return null;
    const sesion = JSON.parse(crudo);
    return sesion?.token && sesion?.user ? sesion : null;
  } catch {
    return null;
  }
}

export async function borrarSesion() {
  try {
    localStorage.removeItem(CLAVE);
  } catch {
    // nada que borrar
  }
}
