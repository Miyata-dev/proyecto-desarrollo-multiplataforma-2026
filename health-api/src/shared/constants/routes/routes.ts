export const ROUTES = Object.freeze({
  HOME: { path: "/" },
  HEALTH: { path: "/health" },
  LOGIN: { path: "/auth/login" },
  REGISTER: { path: "/auth/register" },
  ALIMENTOS: { path: "/alimentos" },
  ALIMENTO_BY_CODIGO_BARRAS: { path: "/alimentos/:codigoBarras" },
  PACIENTES: { path: "/nutricionistas/pacientes" },
  PACIENTE_HISTORIAL: { path: "/nutricionistas/pacientes/:id/historial" },
  SYNC_REGISTROS: { path: "/sync/registros" },
})