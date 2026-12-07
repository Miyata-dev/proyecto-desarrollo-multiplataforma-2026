// Utilidades para leer el token JWT en el celular (no valida la firma: eso lo hace siempre el servidor).

export function decodificarJwt(token) {
  try {
    const payload = String(token).split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const json = decodeURIComponent(
      atob(payload)
        .split('')
        .map((c) => '%' + c.charCodeAt(0).toString(16).padStart(2, '0'))
        .join('')
    );
    return JSON.parse(json);
  } catch {
    return null;
  }
}

/**
 * ¿El token sigue vigente? Deja un margen (por defecto 60 s) para no usar uno que vence en el camino.
 * Si no se puede leer la fecha de vencimiento se considera vigente: el servidor responde 401 si no lo es.
 */
export function tokenVigente(token, margenSegundos = 60, ahoraMs = Date.now()) {
  const claims = decodificarJwt(token);
  if (!claims || typeof claims.exp !== 'number') return Boolean(token);
  return claims.exp * 1000 - margenSegundos * 1000 > ahoraMs;
}
