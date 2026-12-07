import type { FastifyInstance } from 'fastify'
import type { Alimento, AlimentoQuery } from '../../shared/schemas/Alimento'
import { buscarEnOpenFoodFacts } from './openFoodFacts.client'

const ALIMENTO_SELECT = {
  codigoBarras: true,
  nombre: true,
  calorias: true,
  proteinas: true,
  carbohidratos: true,
  grasas: true,
} as const

function variantesCodigo(codigoBarras: string): string[] {
  const limpio = codigoBarras.trim()
  const variantes = [limpio]
  if (limpio.length === 13 && limpio.startsWith('0')) variantes.push(limpio.slice(1))
  if (limpio.length === 12) variantes.push(`0${limpio}`)
  return variantes
}

export class AlimentoService {
  constructor(private readonly app: FastifyInstance) {}

  /**
   * Busca por código de barras en PostgreSQL; si no existe aún, consulta Open Food Facts
   * y lo guarda automáticamente en PostgreSQL para acelerar futuras consultas y permitir
   * la sincronización de registros sin violar la clave foránea.
   */
  async findByCodigoBarras(codigoBarras: string): Promise<Alimento | null> {
    const candidatos = variantesCodigo(codigoBarras)
    const local = await this.app.prisma.alimento.findFirst({
      where: { codigoBarras: { in: candidatos } },
      select: ALIMENTO_SELECT,
    })
    if (local) return local

    const externo = await buscarEnOpenFoodFacts(codigoBarras)
    if (!externo) return null

    try {
      return await this.upsert(externo)
    } catch (error) {
      this.app.log.warn({ err: error, codigoBarras }, 'No se pudo cachear alimento de Open Food Facts')
      return externo
    }
  }

  async upsert(alimento: Alimento): Promise<Alimento> {
    return this.app.prisma.alimento.upsert({
      where: { codigoBarras: alimento.codigoBarras },
      create: alimento,
      update: {
        nombre: alimento.nombre,
        calorias: alimento.calorias,
        proteinas: alimento.proteinas,
        carbohidratos: alimento.carbohidratos,
        grasas: alimento.grasas,
      },
      select: ALIMENTO_SELECT,
    })
  }

  async list(query: AlimentoQuery): Promise<{ items: Alimento[]; total: number }> {
    const where = query.q
      ? {
          OR: [
            { nombre: { contains: query.q, mode: 'insensitive' as const } },
            { codigoBarras: { contains: query.q } },
          ],
        }
      : {}

    const [items, total] = await this.app.prisma.$transaction([
      this.app.prisma.alimento.findMany({
        where,
        take: query.limit,
        skip: query.offset,
        orderBy: { nombre: 'asc' },
        select: ALIMENTO_SELECT,
      }),
      this.app.prisma.alimento.count({ where }),
    ])

    return { items, total }
  }
}
