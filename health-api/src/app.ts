import Fastify, { FastifyInstance } from 'fastify'
import { envPlugin } from './plugins/env'
import { prismaPlugin } from './plugins/prisma'
import { helmetPlugin } from './plugins/helmet'
import { corsPlugin } from './plugins/cors'
import { jwtPlugin } from './plugins/auth'
import { healthRoutes } from './modules/health/health.routes'

export async function buildApp(): Promise<FastifyInstance> {
  const app = Fastify({
    logger:
      process.env.NODE_ENV === 'development'
        ? { transport: { target: 'pino-pretty' } }
        : true,
  })

  // Plugins de infraestructura | el orden importa:
  // env primero (los demás dependen de app.config)
  await app.register(envPlugin)
  await app.register(prismaPlugin)
  await app.register(helmetPlugin)
  await app.register(corsPlugin)
  await app.register(jwtPlugin)

  // Rutas, van todos los módulos de la API, el orden no importa
  await app.register(healthRoutes, { prefix: '/api/v1' })

  return app
}