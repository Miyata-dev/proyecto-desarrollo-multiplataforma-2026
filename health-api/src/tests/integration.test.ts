import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import type { FastifyInstance } from 'fastify'
import bcrypt from 'bcrypt'
import { buildApp } from '../app'
import { ROUTES } from "../shared/constants/routes/routes"

describe('NutriTrack API Integration Tests', () => {
  let app: FastifyInstance
  let validToken: string

  beforeAll(async () => {
    app = await buildApp()
    
    // 1. Clean Database
    await app.prisma.detalleRegistro.deleteMany()
    await app.prisma.registroDiario.deleteMany()
    await app.prisma.alimento.deleteMany()
    await app.prisma.usuario.deleteMany()
    
    // 2. Seed Test User
    const passwordHash = await bcrypt.hash('P@ssw0rd123!', 10)
    await app.prisma.usuario.create({
      data: {
        id: 'test-user-uuid',
        nombre: 'Carlos QA',
        email: 'carlos.qa@nutritrack.com',
        passwordHash,
      },
    })

    // 3. Seed Test Alimento
    await app.prisma.alimento.create({
      data: {
        codigoBarras: '7801234567890',
        nombre: 'Avena Integral Mock',
        calorias: 389,
        proteinas: 16.9,
        carbohidratos: 66.3,
        grasas: 6.9,
      },
    })

    await app.ready()
  })

  afterAll(async () => {
    await app.close()
  })

  describe('POST /auth/login', () => {
    it('Debe retornar 200 y un token JWT con credenciales válidas', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/auth/login',
        payload: {
          email: 'carlos.qa@nutritrack.com',
          password: 'P@ssw0rd123!',
        },
      })

      expect(response.statusCode).toBe(200)
      const data = response.json()
      expect(data).toHaveProperty('token')
      expect(data.user).toMatchObject({
        email: 'carlos.qa@nutritrack.com',
        nombre: 'Carlos QA',
      })
      
      // Save token for protected route tests
      validToken = data.token 
    })

    it('Debe retornar 401 INVALID_CREDENTIALS con contraseña incorrecta', async () => {
      const response = await app.inject({
        method: 'POST',
        url: ROUTES.LOGIN.path, //'/auth/login'
        payload: {
          email: 'carlos.qa@nutritrack.com',
          password: 'wrongpassword',
        },
      })

      expect(response.statusCode).toBe(401)
      expect(response.json()).toEqual({
        message: 'Credenciales invalidas',
        code: 'INVALID_CREDENTIALS',
      })
    })
  })

  describe('GET /alimentos/:codigoBarras', () => {
    it('Debe rechazar la petición con 401 si no se envía un token Bearer', async () => {
      const response = await app.inject({
        method: 'GET',
        url: ROUTES.ALIMENTOS.path.replace(':codigoBarras', '7801234567890'),
      })

      expect(response.statusCode).toBe(401)
    })

    it('Debe retornar 200 y los macros del alimento si el código existe', async () => {
      const response = await app.inject({
        method: 'GET',
        url: ROUTES.ALIMENTOS.path.replace(':codigoBarras', '7801234567890'),
        headers: {
          authorization: `Bearer ${validToken}`,
        },
      })

      expect(response.statusCode).toBe(200)
      expect(response.json()).toMatchObject({
        codigoBarras: '7801234567890',
        nombre: 'Avena Integral Mock',
        calorias: 389,
      })
    })

    it('Debe retornar 404 ALIMENTO_NOT_FOUND si el código no existe en base de datos', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/alimentos/0000000000000',
        headers: {
          authorization: `Bearer ${validToken}`,
        },
      })

      expect(response.statusCode).toBe(404)
      expect(response.json()).toEqual({
        message: 'Alimento no encontrado',
        code: 'ALIMENTO_NOT_FOUND',
      })
    })
  })
})