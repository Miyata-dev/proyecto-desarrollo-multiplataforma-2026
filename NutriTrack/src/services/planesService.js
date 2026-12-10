import { Platform } from 'react-native'
import * as Network from 'expo-network'
import { API_URL } from '../config'
import { KEYS } from '../constants/localStorage/keys'
import { leerSesion } from './sesionSegura'
import {
  guardarPlanActivoLocal,
  obtenerPlanActivoLocal,
} from '../repositories/planRepository'

const BASE_PLANES_URL = `${API_URL}/planes`

async function getAuthHeaders() {
  let token = null
  if (Platform.OS === 'web' && typeof localStorage !== 'undefined') {
    token = localStorage.getItem(KEYS.TOKEN)
  } else {
    const sesion = await leerSesion()
    token = sesion?.token ?? null
  }

  return {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
  }
}

export async function obtenerMisPacientes() {
  const headers = await getAuthHeaders()
  const response = await fetch(`${BASE_PLANES_URL}/mis-pacientes`, { headers })
  if (!response.ok) {
    const err = await response.json().catch(() => ({}))
    throw new Error(err.message || `Error ${response.status} al cargar pacientes`)
  }
  return response.json()
}

export async function obtenerCatalogoAlimentos() {
  const headers = await getAuthHeaders()
  const response = await fetch(`${API_URL}/alimentos?limit=100`, { headers })
  if (!response.ok) {
    throw new Error(`Error ${response.status} al cargar alimentos`)
  }
  const json = await response.json()
  if (Array.isArray(json)) return json
  if (Array.isArray(json.data)) return json.data
  if (Array.isArray(json.alimentos)) return json.alimentos
  if (Array.isArray(json.items)) return json.items
  return []
}

export async function enviarPlanNutricional(payload) {
  const headers = await getAuthHeaders()
  const response = await fetch(BASE_PLANES_URL, {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
  })

  const data = await response.json().catch(() => ({}))
  if (!response.ok) {
    throw new Error(data.message || `Error ${response.status} al enviar el plan`)
  }
  return data
}

export async function obtenerMiPlanActivo(usuarioId) {
  const netState = await Network.getNetworkStateAsync()
  const tieneConexion = netState.isConnected && netState.isInternetReachable !== false

  if (tieneConexion) {
    try {
      const headers = await getAuthHeaders()
      const response = await fetch(`${BASE_PLANES_URL}/mis-planes/activo`, { headers })

      if (response.status === 404) {
        await guardarPlanActivoLocal(usuarioId, null)
        return null
      }

      if (response.ok) {
        const planRemoto = await response.json()
        await guardarPlanActivoLocal(usuarioId, planRemoto)
        return { ...planRemoto, desdeCacheOffline: false }
      }
    } catch {
      // Si falla la red, usa el caché local
    }
  }

  return obtenerPlanActivoLocal(usuarioId)
}