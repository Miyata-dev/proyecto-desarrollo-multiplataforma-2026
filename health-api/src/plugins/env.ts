import fp from 'fastify-plugin'
import fastifyEnv from '@fastify/env'

const schema = {
  type: 'object',
  required: ['DATABASE_URL', 'JWT_SECRET'],
  properties: {
    NODE_ENV:     { type: 'string',  default: 'development' },
    PORT:         { type: 'integer', default: 3000 },
    HOST:         { type: 'string',  default: '0.0.0.0' },
    DATABASE_URL: { type: 'string' },
    JWT_SECRET:   { type: 'string' },
    // Duración del token en segundos (por defecto 1 hora). Subirla (p. ej. 604800 = 7 días) permite que la app
    // sincronice en segundo plano sin pedir iniciar sesión de nuevo.
    JWT_EXPIRES_IN: { type: 'integer', default: 3600 },
  },
}

export const envPlugin = fp(async (app) => {
  await app.register(fastifyEnv, { schema, dotenv: true })
})

declare module 'fastify' {
  interface FastifyInstance {
    config: {
      NODE_ENV: string
      PORT: number
      HOST: string
      DATABASE_URL: string
      JWT_SECRET: string
      JWT_EXPIRES_IN: number
    }
  }
}