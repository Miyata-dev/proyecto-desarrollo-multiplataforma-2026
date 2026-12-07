import type { FastifyInstance } from 'fastify'
import bcrypt from 'bcrypt'
import type { LoginRequest, LoginResponse, RegisterRequest } from '../../shared/schemas/Api'
import { ROLES, type Role } from '../../shared/types/role'

export class AuthService {
  constructor(private readonly app: FastifyInstance) {}

  async login(input: LoginRequest): Promise<LoginResponse | null> {
    const { email, password } = input

    const usuario = await this.app.prisma.usuario.findUnique({ where: { email } })
    if (usuario && (await bcrypt.compare(password, usuario.passwordHash))) {
      return this.sign(usuario.id, usuario.email, ROLES.usuario, usuario.nombre)
    }

    const nutricionista = await this.app.prisma.nutricionista.findUnique({ where: { email } })
    if (nutricionista && (await bcrypt.compare(password, nutricionista.passwordHash))) {
      return this.sign(
        nutricionista.id,
        nutricionista.email,
        ROLES.nutricionista,
        nutricionista.email,   // ← nombre = email
      )
    }

    return null
  }

  async register(input: RegisterRequest): Promise<LoginResponse | null> {
    console.log("registering", input)

    const { nombre, email, password } = input

    const [usuarioExistente, nutriExistente] = await Promise.all([
      this.app.prisma.usuario.findUnique({ where: { email } }),
      this.app.prisma.nutricionista.findUnique({ where: { email } }),
    ])

    if (usuarioExistente || nutriExistente) {
      return null
    }

    const passwordHash = await bcrypt.hash(password, 10)

    const usuario = await this.app.prisma.usuario.create({
      data: { nombre, email, passwordHash },
    })

    return this.sign(usuario.id, usuario.email, ROLES.usuario, usuario.nombre)
  }

  private sign(
    sub: string,
    email: string,
    role: Role,
    nombre: string,
  ): LoginResponse {
    const expiresIn = this.app.config.JWT_EXPIRES_IN
    const token = this.app.jwt.sign({ sub, email, role }, { expiresIn })
    return {
      token,
      expiresIn,
      user: { id: sub, email, nombre, role },
    }
  }
}