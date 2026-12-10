import Fastify, { FastifyInstance } from 'fastify'
import { envPlugin } from './plugins/env'
import { prismaPlugin } from './plugins/prisma'
import { helmetPlugin } from './plugins/helmet'
import { corsPlugin } from './plugins/cors'
import { jwtPlugin } from './plugins/auth'
import { healthRoutes } from './modules/health/health.routes'
import { authRoutes } from './modules/auth/auth.routes'
import { alimentoRoutes } from './modules/alimentos/alimento.routes'
import { nutricionistaRoutes } from './modules/nutricionistas/nutricionista.routes'
import { syncRoutes } from './modules/sync/sync.routes'
import { planesRoutes } from './modules/planes/planes.routes'
import {
  serializerCompiler,
  validatorCompiler,
  ZodTypeProvider,
} from 'fastify-type-provider-zod'

export async function buildApp(): Promise<FastifyInstance> {
  const app = Fastify({
    logger:
      process.env.NODE_ENV === 'development'
        ? { transport: { target: 'pino-pretty' } }
        : true,
  }).withTypeProvider<ZodTypeProvider>()

  // agregar esto para que no muera.
  app.setValidatorCompiler(validatorCompiler)
  app.setSerializerCompiler(serializerCompiler)

  // Plugins de infraestructura | el orden importa:
  // env primero (los demás dependen de app.config)
  await app.register(envPlugin)
  await app.register(prismaPlugin)
  await app.register(helmetPlugin)
  await app.register(corsPlugin)
  await app.register(jwtPlugin)

  // Rutas, van todos los módulos de la API, el orden no importa
  await app.register(healthRoutes, { prefix: '/api/v1' })
  await app.register(authRoutes, { prefix: '/api/v1' })
  await app.register(alimentoRoutes, { prefix: '/api/v1' })
  await app.register(nutricionistaRoutes, { prefix: '/api/v1' })
  await app.register(syncRoutes, { prefix: '/api/v1' })
  await app.register(planesRoutes, { prefix: '/api/v1/planes' })

  return app
}