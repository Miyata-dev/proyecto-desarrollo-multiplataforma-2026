import { FastifyReply, FastifyRequest } from 'fastify'
import {
  actualizarEstadoPlan,
  crearYEnviarPlan,
  listarPacientesDelNutricionista,
  obtenerHistorialMisPlanes,
  obtenerMiPlanActivo,
  obtenerPlanesPorPaciente,
} from './planes.service'
import { CrearPlanInput } from './planes.schema'

interface JwtPayload {
  id?: string
  sub?: string
  rol?: 'nutricionista' | 'usuario' | string
  role?: string
  tipo?: string
}

function extraerIdentidad(request: FastifyRequest) {
  const user = (request.user ?? {}) as JwtPayload
  const userId = user.id ?? user.sub
  const rol = (user.rol ?? user.role ?? user.tipo ?? '').toUpperCase()
  return { userId, rol }
}

export async function getMisPacientesHandler(request: FastifyRequest, reply: FastifyReply) {
  const { userId, rol } = extraerIdentidad(request)
  if (!userId || (rol && rol !== 'NUTRICIONISTA')) {
    return reply.status(403).send({ message: 'Acceso exclusivo para nutricionistas' })
  }

  const pacientes = await listarPacientesDelNutricionista(userId)
  return reply.status(200).send(pacientes)
}

export async function postCrearPlanHandler(
  request: FastifyRequest<{ Body: CrearPlanInput }>,
  reply: FastifyReply
) {
  const { userId, rol } = extraerIdentidad(request)
  if (!userId || (rol && rol !== 'NUTRICIONISTA')) {
    return reply.status(403).send({ message: 'Solo un nutricionista puede enviar planes' })
  }

  try {
    const plan = await crearYEnviarPlan(userId, request.body)
    return reply.status(201).send(plan)
  } catch (err: any) {
    const status = err.statusCode ?? 500
    return reply.status(status).send({ message: err.message ?? 'Error al crear el plan' })
  }
}

export async function getPlanesPacienteHandler(
  request: FastifyRequest<{ Params: { usuarioId: string } }>,
  reply: FastifyReply
) {
  const { userId, rol } = extraerIdentidad(request)
  if (!userId || (rol && rol !== 'NUTRICIONISTA')) {
    return reply.status(403).send({ message: 'Acceso exclusivo para nutricionistas' })
  }

  const planes = await obtenerPlanesPorPaciente(userId, request.params.usuarioId)
  return reply.status(200).send(planes)
}

export async function getMiPlanActivoHandler(request: FastifyRequest, reply: FastifyReply) {
  const { userId } = extraerIdentidad(request)
  if (!userId) {
    return reply.status(401).send({ message: 'No autenticado' })
  }

  const plan = await obtenerMiPlanActivo(userId)
  if (!plan) {
    return reply.status(404).send({ message: 'Aún no tienes un plan nutricional activo' })
  }

  return reply.status(200).send(plan)
}

export async function getHistorialMisPlanesHandler(request: FastifyRequest, reply: FastifyReply) {
  const { userId } = extraerIdentidad(request)
  if (!userId) {
    return reply.status(401).send({ message: 'No autenticado' })
  }

  const planes = await obtenerHistorialMisPlanes(userId)
  return reply.status(200).send(planes)
}

export async function patchEstadoPlanHandler(
  request: FastifyRequest<{ Params: { id: string }; Body: { activo: boolean } }>,
  reply: FastifyReply
) {
  const { userId, rol } = extraerIdentidad(request)
  if (!userId || (rol && rol !== 'NUTRICIONISTA')) {
    return reply.status(403).send({ message: 'Acceso exclusivo para nutricionistas' })
  }

  try {
    const actualizado = await actualizarEstadoPlan(userId, request.params.id, request.body.activo)
    return reply.status(200).send(actualizado)
  } catch (err: any) {
    const status = err.statusCode ?? 500
    return reply.status(status).send({ message: err.message ?? 'Error al actualizar el plan' })
  }
}