import type { FastifyInstance } from 'fastify'
import type { ZodTypeProvider } from 'fastify-type-provider-zod'
import { z } from 'zod'
import { authenticate, requireRole } from '../auth/auth.middleware'
import { SyncService } from './sync.service'
import { ROUTES } from '../../shared/constants/routes/routes'
import { syncRequestSchema, syncResponseSchema } from '../../shared/schemas/Api'
import { uuidSchema } from '../../shared/schemas/helpers'

// Igual que syncResponseSchema, más la lista de registros que el servidor no pudo guardar.
const syncResponseConRechazadosSchema = syncResponseSchema.extend({
  rechazados: z.array(z.object({ id: uuidSchema, motivo: z.string() })),
})

export async function syncRoutes(app: FastifyInstance) {
  const server = app.withTypeProvider<ZodTypeProvider>()
  const service = new SyncService(app)

  server.post(
    ROUTES.SYNC_REGISTROS.path,
    {
      preHandler: [authenticate, requireRole('usuario')],
      schema: {
        tags: ['Sync'],
        summary: 'Recibe por lotes los registros guardados offline en el celular (Last-Write-Wins)',
        body: syncRequestSchema,
        response: { 200: syncResponseConRechazadosSchema },
      },
    },
    async (request, reply) => {
      const resultado = await service.sincronizar(request.user.sub, request.body)
      return reply.status(200).send(resultado)
    },
  )
}
