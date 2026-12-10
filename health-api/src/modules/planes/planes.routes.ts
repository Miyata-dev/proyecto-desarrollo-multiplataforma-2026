import { FastifyInstance } from 'fastify'
import { ZodTypeProvider } from 'fastify-type-provider-zod'
import {
  cambiarEstadoPlanSchema,
  crearPlanSchema,
  pacienteIdParamsSchema,
  planIdParamsSchema,
} from './planes.schema'
import {
  getHistorialMisPlanesHandler,
  getMiPlanActivoHandler,
  getMisPacientesHandler,
  getPlanesPacienteHandler,
  patchEstadoPlanHandler,
  postCrearPlanHandler,
} from './planes.controller'

export async function planesRoutes(app: FastifyInstance) {
  const typedApp = app.withTypeProvider<ZodTypeProvider>()
  
  typedApp.addHook('onRequest', async (request, reply) => {
    try {
      await request.jwtVerify()
    } catch {
      return reply.status(401).send({ message: 'Token inválido o ausente' })
    }
  })

  typedApp.get(
    '/mis-pacientes',
    {
      schema: {
        tags: ['Planes Nutricionales'],
        summary: 'Lista los pacientes asignados al nutricionista autenticado',
      },
    },
    getMisPacientesHandler
  )

  typedApp.post(
    '/',
    {
      schema: {
        tags: ['Planes Nutricionales'],
        summary: 'Crea y envía un plan nutricional a un paciente',
        body: crearPlanSchema,
      },
    },
    postCrearPlanHandler
  )

  typedApp.get(
    '/paciente/:usuarioId',
    {
      schema: {
        tags: ['Planes Nutricionales'],
        summary: 'Obtiene todos los planes enviados a un paciente específico',
        params: pacienteIdParamsSchema,
      },
    },
    getPlanesPacienteHandler
  )

  typedApp.patch(
    '/:id/estado',
    {
      schema: {
        tags: ['Planes Nutricionales'],
        summary: 'Activa o desactiva un plan nutricional',
        params: planIdParamsSchema,
        body: cambiarEstadoPlanSchema,
      },
    },
    patchEstadoPlanHandler
  )

  typedApp.get(
    '/mis-planes/activo',
    {
      schema: {
        tags: ['Planes Nutricionales'],
        summary: 'Obtiene el plan nutricional activo del paciente autenticado',
      },
    },
    getMiPlanActivoHandler
  )

  typedApp.get(
    '/mis-planes',
    {
      schema: {
        tags: ['Planes Nutricionales'],
        summary: 'Obtiene el historial de planes nutricionales del paciente',
      },
    },
    getHistorialMisPlanesHandler
  )
}