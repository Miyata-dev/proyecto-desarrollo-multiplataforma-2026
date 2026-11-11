import type { FastifyInstance } from 'fastify'
import type { ZodTypeProvider } from 'fastify-type-provider-zod'
import { z } from 'zod'
import { authenticate } from '../auth/auth.middleware'
import { NutricionistaService } from './nutricionista.service'
import { ROUTES } from '../../shared/constants/routes/routes'

const errorSchema = z.object({
  message: z.string(),
  code: z.string(),
})

const historialResponseSchema = z.object({
  paciente: z.object({
    id: z.string(),
    nombre: z.string(),
    email: z.string(),
  }),
  historial: z.array(
    z.object({
      id: z.string(),
      fecha: z.any(), // Prisma devuelve un Date, pero Fastify lo serializa a string. z.any() evita conflictos aquí por ahora.
      totalCalorias: z.number(),
      sincronizado: z.boolean(),
      consumos: z.array(
        z.object({
          nombre: z.string(),
          calorias: z.number(),
          proteinas: z.number(),
          carbohidratos: z.number(),
          grasas: z.number(),
          cantidad: z.number(),
        })
      ),
    })
  ),
})

export async function nutricionistaRoutes(app: FastifyInstance) {
  const server = app.withTypeProvider<ZodTypeProvider>()
  const service = new NutricionistaService(app)

  const verifyNutricionistaRole = async (request: any, reply: any) => {
    if (request.user.role !== 'nutricionista') {
      return reply.status(403).send({
        message: 'Acceso denegado. Se requiere rol de nutricionista.',
        code: 'FORBIDDEN',
      })
    }
  }

  server.get(
    ROUTES.PACIENTES.path,
    {
      preHandler: [authenticate, verifyNutricionistaRole],
      schema: {
        tags: ['Nutricionistas'],
        summary: 'Lista los pacientes asignados al nutricionista (Dashboard)',
      },
    },
    async (request, reply) => {
      // @ts-ignore
      const nutricionistaId = request.user.sub 
      const pacientes = await service.getPacientes(nutricionistaId)
      return reply.status(200).send(pacientes)
    },
  )

  server.get(
    ROUTES.PACIENTE_HISTORIAL.path,
    {
      preHandler: [authenticate, verifyNutricionistaRole],
      schema: {
        tags: ['Nutricionistas'],
        summary: 'Obtiene el historial completo de un paciente específico',
        params: z.object({
          id: z.string().uuid(),
        }),
        response: {
          200: historialResponseSchema,
          404: errorSchema
        }
      },
    },
    async (request, reply) => {
      const nutricionistaId = request.user.sub
      const { id: pacienteId } = request.params

      const historial = await service.getPacienteHistorial(nutricionistaId, pacienteId)
      
      if (!historial) {
        return reply.status(404).send({
          message: 'Paciente no encontrado o no asignado a este nutricionista',
          code: 'PACIENTE_NOT_FOUND',
        })
      }

      // 3. Ahora TypeScript sabe que enviar un 200 con la estructura de "historial" es válido
      return reply.status(200).send(historial)
    },
  )
}