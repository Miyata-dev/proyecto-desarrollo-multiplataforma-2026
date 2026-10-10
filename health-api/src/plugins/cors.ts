import fp from 'fastify-plugin'
import cors from '@fastify/cors'

export const corsPlugin = fp(async (app) => {
  await app.register(cors, {
    origin: app.config.NODE_ENV === 'development'
      ? true
      : ['https://app.nutritrack.com'],
    credentials: true,
  })
})