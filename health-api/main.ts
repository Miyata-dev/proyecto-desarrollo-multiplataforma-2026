import Fastify from 'fastify'

const fastify = Fastify({
  logger: true
})

fastify.get('/', async (request, reply) => {
  return { message: 'Health API funcionando!' }
})

const start = async () => {
  try {
    const PORT = parseInt(process.env.PORT || '3000', 10)

    await fastify.listen({ port: PORT, host: '0.0.0.0' })
  } catch (err) {
    fastify.log.error(err)
    process.exit(1)
  }
}

start()