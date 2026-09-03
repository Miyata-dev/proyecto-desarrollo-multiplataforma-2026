import Fastify from 'fastify'
import { PORT, HOST } from './constants/env_vars'

const fastify = Fastify({
  logger: true
})

fastify.get('/', async (request, reply) => {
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