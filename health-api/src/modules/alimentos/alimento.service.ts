import type { FastifyInstance } from 'fastify'
import type { Alimento, AlimentoQuery } from '../../shared/schemas/Alimento'

export class AlimentoService {
  constructor(private readonly app: FastifyInstance) {}

  async findByCodigoBarras(codigoBarras: string): Promise<Alimento | null> {
    return this.app.prisma.alimento.findUnique({
      where: { codigoBarras },
      select: {
        codigoBarras: true,
        nombre: true,
        calorias: true,
        proteinas: true,
        carbohidratos: true,
        grasas: true,
      },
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
        select: {
          codigoBarras: true,
          nombre: true,
          calorias: true,
          proteinas: true,
          carbohidratos: true,
          grasas: true,
        },
      }),
      this.app.prisma.alimento.count({ where }),
    ])

    return { items, total }
  }
}