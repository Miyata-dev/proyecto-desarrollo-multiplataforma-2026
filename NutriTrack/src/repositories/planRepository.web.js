const STORAGE_KEY_PREFIX = 'nutritrack_plan_activo_'

export async function inicializarTablasPlan() {
  return true
}

export async function guardarPlanActivoLocal(usuarioId, plan) {
  if (typeof localStorage === 'undefined') return
  const key = `${STORAGE_KEY_PREFIX}${usuarioId}`
  if (!plan) {
    localStorage.removeItem(key)
    return
  }
  localStorage.setItem(key, JSON.stringify(plan))
}

export async function obtenerPlanActivoLocal(usuarioId) {
  if (typeof localStorage === 'undefined') return null
  const raw = localStorage.getItem(`${STORAGE_KEY_PREFIX}${usuarioId}`)
  if (!raw) return null
  try {
    const plan = JSON.parse(raw)
    return { ...plan, desdeCacheOffline: true }
  } catch {
    return null
  }
}