import type { FastifyReply, FastifyRequest } from 'fastify'
import { roleSchema, type Role } from '../../shared/types/role'

export async function authenticate(request: FastifyRequest, reply: FastifyReply) {
  try {
    await request.jwtVerify()
  } catch {
    return reply.status(401).send({
      message: 'No autenticado',
      code: 'UNAUTHENTICATED',
    })
  }
}

export function requireRole(...allowed: Role[]) {
  return async (request: FastifyRequest, reply: FastifyReply) => {
    const parsed = roleSchema.safeParse(request.user.role)
    if (!parsed.success || !allowed.includes(parsed.data)) {
      return reply.status(403).send({
        message: 'Acceso denegado',
        code: 'FORBIDDEN',
      })
    }
  }
}