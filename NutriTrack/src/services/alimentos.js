import { API_URL } from '../config.js'

export const AlimentoService = {
  /**
   * 
   * @param {string} token 
   * @returns 
   */
  async getAlimentos(token) {
    const response = await fetch(`${API_URL}/alimentos`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { 'Authorization': `Bearer ${token}` } : {})
      },
    });
    return response.json();
  }
}