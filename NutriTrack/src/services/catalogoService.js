import { API_URL } from '../config';
import { reemplazarCatalogo } from '../repositories/nutricionRepository';

const TAMANO_PAGINA = 100; // máximo permitido por la API (por defecto entrega solo 20)

// Acepta los nombres del backend (codigoBarras, carbohidratos) y los del mock antiguo (codigo, carbos).
export function normalizar(a) {
  const codigoBarras = String(a?.codigoBarras ?? a?.codigo ?? '').trim();
  const alimento = {
    codigoBarras,
    nombre: String(a?.nombre ?? '').trim(),
    calorias: Number(a?.calorias),
    proteinas: Number(a?.proteinas),
    carbohidratos: Number(a?.carbohidratos ?? a?.carbos),
    grasas: Number(a?.grasas),
  };
  const valido =
    codigoBarras && alimento.nombre &&
    [alimento.calorias, alimento.proteinas, alimento.carbohidratos, alimento.grasas].every(Number.isFinite);
  return valido ? alimento : null;
}

async function pedirPagina(token, offset) {
  const respuesta = await fetch(`${API_URL}/alimentos?limit=${TAMANO_PAGINA}&offset=${offset}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!respuesta.ok) throw new Error(`GET /alimentos respondió ${respuesta.status}`);
  return respuesta.json();
}

/**
 * Descarga el catálogo completo desde la API (GET /alimentos -> { items, total }) y deja SQLite igual a él.
 * El escáner siempre lee de SQLite. Si no hay red o la API falla, lanza error y se sigue usando el catálogo local.
 * Devuelve cuántos alimentos válidos se guardaron.
 */
export async function sincronizarCatalogo(token) {
  const todos = [];
  let offset = 0;
  for (;;) {
    const data = await pedirPagina(token, offset);
    const lista = Array.isArray(data) ? data : data?.items ?? [];
    todos.push(...lista.map(normalizar).filter(Boolean));
    const total = Array.isArray(data) ? lista.length : data?.total ?? lista.length;
    offset += TAMANO_PAGINA;
    if (lista.length < TAMANO_PAGINA || offset >= total) break;
  }
  await reemplazarCatalogo(todos); // el catálogo local queda igual al del servidor
  return todos.length;
}
