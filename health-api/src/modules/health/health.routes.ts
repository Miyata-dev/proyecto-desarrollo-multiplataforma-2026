import { FastifyInstance } from 'fastify'
import { ROUTES } from '../../shared/constants/routes/routes'

export async function healthRoutes(app: FastifyInstance) {
  app.get(ROUTES.HEALTH.path, async () => {
    return { message: 'Health API funcionando!' }
  })
}