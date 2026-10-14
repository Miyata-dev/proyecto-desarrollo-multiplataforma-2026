import type { FastifyInstance } from 'fastify'
import type { ZodTypeProvider } from 'fastify-type-provider-zod'
import { z } from 'zod'
import { loginRequestSchema, loginResponseSchema, registerRequestSchema } from '../../shared/schemas/Api'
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

  server.post(
    ROUTES.REGISTER.path,
    {
      schema: {
        tags: ['Auth'],
        summary: 'Registra un nuevo usuario',
        body: registerRequestSchema,
        response: { 201: loginResponseSchema, 409: errorSchema },
      },
    },
    async (request, reply) => {
      const result = await service.register(request.body)
      if (!result) {
        return reply.status(409).send({
          message: 'El email ya está registrado',
          code: 'EMAIL_TAKEN',
        })
      }
      return reply.status(201).send(result)
    },
  )
}