import Fastify from 'fastify'
import { PORT, HOST } from './constants/variables/env_vars'
import { ROUTES } from './constants/routes/routes'

const fastify = Fastify({
  logger: true
})

fastify.get(ROUTES.HOME.path, async (request, reply) => {
  return { message: 'Health API funcionando!' }
})

const start = async () => {
  try {
    await fastify.listen({ port: PORT, host: HOST })
  } catch (err) {
    fastify.log.error(err)
    process.exit(1)
  }
}

start()