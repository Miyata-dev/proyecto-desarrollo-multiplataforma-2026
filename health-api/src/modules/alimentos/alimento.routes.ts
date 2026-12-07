import type { FastifyInstance } from 'fastify'
import type { ZodTypeProvider } from 'fastify-type-provider-zod'
import { z } from 'zod'
import {
  alimentoSchema,
  createAlimentoSchema,
  alimentoParamsSchema,
  alimentoQuerySchema,
  alimentoListResponseSchema,
} from '../../shared/schemas/Alimento'
import { authenticate } from '../auth/auth.middleware'
import { AlimentoService } from './alimento.service'
import { ROUTES } from '../../shared/constants/routes/routes'

const errorSchema = z.object({ message: z.string(), code: z.string() })

export async function alimentoRoutes(app: FastifyInstance) {
  const server = app.withTypeProvider<ZodTypeProvider>()
  const service = new AlimentoService(app)

  server.get(
    ROUTES.ALIMENTO_BY_CODIGO_BARRAS.path,
    {
      preHandler: [authenticate],
      schema: {
        tags: ['Alimentos'],
        summary: 'Busca un alimento por código de barras (PostgreSQL + Open Food Facts)',
        params: alimentoParamsSchema,
        response: { 200: alimentoSchema, 404: errorSchema },
      },
    },
    async (request, reply) => {
      const alimento = await service.findByCodigoBarras(request.params.codigoBarras)
      if (!alimento) {
        return reply.status(404).send({
          message: 'Alimento no encontrado',
          code: 'ALIMENTO_NOT_FOUND',
        })
      }
      return reply.status(200).send(alimento)
    },
  )

  server.post(
    ROUTES.ALIMENTOS.path,
    {
      preHandler: [authenticate],
      schema: {
        tags: ['Alimentos'],
        summary: 'Registra o actualiza un alimento en el catálogo (p. ej. escaneado desde Open Food Facts)',
        body: createAlimentoSchema,
        response: { 201: alimentoSchema },
      },
    },
    async (request, reply) => {
      const guardado = await service.upsert(request.body)
      return reply.status(201).send(guardado)
    },
  )

  server.get(
    ROUTES.ALIMENTOS.path,
    {
      preHandler: [authenticate],
      schema: {
        tags: ['Alimentos'],
        summary: 'Lista/busca alimentos',
        querystring: alimentoQuerySchema,
        response: { 200: alimentoListResponseSchema },
      },
    },
    async (request, reply) => {
      const result = await service.list(request.query)
      return reply.status(200).send(result)
    },
  )
}
