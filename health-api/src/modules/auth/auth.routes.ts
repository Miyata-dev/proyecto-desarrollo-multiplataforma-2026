import type { FastifyInstance } from 'fastify'
import type { ZodTypeProvider } from 'fastify-type-provider-zod'
import { z } from 'zod'
import { loginRequestSchema, loginResponseSchema } from '../../shared/schemas/Api'
import { AuthService } from './auth.service'
import { ROUTES } from '../../shared/constants/routes/routes'

const errorSchema = z.object({
  message: z.string(),
  code: z.string(),
})

export async function authRoutes(app: FastifyInstance) {
  const server = app.withTypeProvider<ZodTypeProvider>()
  const service = new AuthService(app)

  server.post(
    ROUTES.LOGIN.path,
    {
      schema: {
        tags: ['Auth'],
        summary: 'Inicia sesión y retorna un JWT',
        body: loginRequestSchema,
        response: {
          200: loginResponseSchema,
          401: errorSchema,
        },
      },
    },
    async (request, reply) => {
      const result = await service.login(request.body)
      if (!result) {
        return reply.status(401).send({ message: 'Credenciales invalidas', code: 'INVALID_CREDENTIALS' })
      }
      return reply.status(200).send(result)
    },
  )
}