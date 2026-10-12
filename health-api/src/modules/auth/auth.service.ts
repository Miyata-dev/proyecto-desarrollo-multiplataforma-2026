import type { FastifyInstance } from 'fastify'
import bcrypt from 'bcrypt'
import type { LoginRequest, LoginResponse } from '../../shared/schemas/Api'
import { ROLES, type Role } from '../../shared/types/role'

export class AuthService {
  constructor(private readonly app: FastifyInstance) {}

  async login(input: LoginRequest): Promise<LoginResponse | null> {
    const { email, password } = input

    const usuario = await this.app.prisma.usuario.findUnique({ where: { email } })
    if (usuario && (await bcrypt.compare(password, usuario.passwordHash))) {
      return this.sign(usuario.id, usuario.email, ROLES.usuario)
    }

    const nutricionista = await this.app.prisma.nutricionista.findUnique({ where: { email } })
    if (nutricionista && (await bcrypt.compare(password, nutricionista.passwordHash))) {
      return this.sign(nutricionista.id, nutricionista.email, ROLES.nutricionista)
    }

    return null
  }

  private sign(sub: string, email: string, role: Role): LoginResponse {
    const expiresIn = 3600
    const token = this.app.jwt.sign(
      { sub, email, role },
      { expiresIn },
    )
    return { token, expiresIn }
  }
}