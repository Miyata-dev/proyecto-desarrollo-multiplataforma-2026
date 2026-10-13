import fp from 'fastify-plugin'
import fastifyJwt from '@fastify/jwt'
import type { Role } from '../shared/types/role'

export const jwtPlugin = fp(async (app) => {
  await app.register(fastifyJwt, {
    secret: app.config.JWT_SECRET,
  })
})

declare module '@fastify/jwt' {
  interface FastifyJWT {
    payload: { sub: string; email: string; role: Role }
    user:    { sub: string; email: string; role: Role }
  }
}