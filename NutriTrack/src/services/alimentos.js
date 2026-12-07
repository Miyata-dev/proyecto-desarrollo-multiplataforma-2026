import { API_URL } from '../config.js';
import { normalizar } from './catalogoService';

const TIMEOUT_MS = 8000;

async function fetchConTimeout(url, options = {}) {
  const controlador = new AbortController();
  const temporizador = setTimeout(() => controlador.abort(), TIMEOUT_MS);
  try {
    return await fetch(url, { ...options, signal: controlador.signal });
  } finally {
    clearTimeout(temporizador);
  }
}

export const AlimentoService = {
  /**
   * Lista o busca alimentos en el catálogo del backend.
   * @param {string} token
   * @param {string} [q]
   */
  async getAlimentos(token, q = '') {
    const params = new URLSearchParams({ limit: '100' });
    if (q && q.trim()) params.set('q', q.trim());

    const response = await fetchConTimeout(`${API_URL}/alimentos?${params.toString()}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    });
    if (!response.ok) throw new Error(`GET /alimentos respondió ${response.status}`);
    return response.json();
  },

  /**
   * Busca un producto por código de barras en el backend (PostgreSQL + Open Food Facts).
   */
  async buscarPorCodigo(codigo, token) {
    if (!token) return { ok: false, alimento: null, errorRed: false };
    try {
      const response = await fetchConTimeout(
        `${API_URL}/alimentos/${encodeURIComponent(String(codigo).trim())}`,
        {
          method: 'GET',
          headers: {
            Accept: 'application/json',
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (response.status === 404) return { ok: true, alimento: null, errorRed: false };
      if (!response.ok) return { ok: false, alimento: null, errorRed: true };

      const data = await response.json();
      return { ok: true, alimento: normalizar(data), errorRed: false };
    } catch {
      return { ok: false, alimento: null, errorRed: true };
    }
  },

  /**
   * Guarda un alimento en el catálogo del servidor (para que la sincronización reconozca el código).
   */
  async guardarAlimento(alimento, token) {
    if (!token || !alimento) return null;
    try {
      const response = await fetchConTimeout(`${API_URL}/alimentos`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(alimento),
      });
      if (!response.ok) return null;
      return normalizar(await response.json());
    } catch {
      return null;
    }
  },
};
