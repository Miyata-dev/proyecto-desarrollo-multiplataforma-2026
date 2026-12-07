// Versión web: usa los eventos online/offline del navegador.
export async function hayConexion() {
  return typeof navigator === 'undefined' || navigator.onLine !== false;
}

export function suscribirRed(callback) {
  const alConectar = () => callback(true);
  const alDesconectar = () => callback(false);
  window.addEventListener('online', alConectar);
  window.addEventListener('offline', alDesconectar);
  return {
    remove: () => {
      window.removeEventListener('online', alConectar);
      window.removeEventListener('offline', alDesconectar);
    },
  };
}
