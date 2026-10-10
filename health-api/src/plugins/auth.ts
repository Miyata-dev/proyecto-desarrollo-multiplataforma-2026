import fp from 'fastify-plugin'
import fastifyJwt from '@fastify/jwt'

export const jwtPlugin = fp(async (app) => {
  await app.register(fastifyJwt, {
    secret: app.config.JWT_SECRET,
  })
})