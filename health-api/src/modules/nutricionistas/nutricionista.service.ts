import type { FastifyInstance } from 'fastify'

export class NutricionistaService {
  constructor(private readonly app: FastifyInstance) {}

  async getPacientes(nutricionistaId: string) {
    const pacientes = await this.app.prisma.usuario.findMany({
      where: { nutricionistaId },
      select: {
        id: true,
        nombre: true,
        email: true,
        registros: {
          orderBy: { fecha: 'desc' },
          take: 1, 
          include: {
            detalles: {
              include: { alimento: true },
            },
          },
        },
      },
    })

    return pacientes.map((p) => {
      const ultimoRegistro = p.registros[0]
      let macros = { proteinas: 0, carbos: 0, grasas: 0 }
      
      if (ultimoRegistro) {
        ultimoRegistro.detalles.forEach((d) => {
          macros.proteinas += d.alimento.proteinas * d.cantidad
          macros.carbos += d.alimento.carbohidratos * d.cantidad
          macros.grasas += d.alimento.grasas * d.cantidad
        })
      }

      return {
        id: p.id,
        nombre: p.nombre,
        email: p.email,
        ultimaSincronizacion: ultimoRegistro ? ultimoRegistro.updatedAt : null,
        stats: {
          calorias: ultimoRegistro ? ultimoRegistro.totalCalorias : 0,
          meta: 2000,
          proteinas: Number(macros.proteinas.toFixed(1)),
          carbos: Number(macros.carbos.toFixed(1)),
          grasas: Number(macros.grasas.toFixed(1)),
        },
      }
    })
  }

  async getPacienteHistorial(nutricionistaId: string, pacienteId: string) {
    const paciente = await this.app.prisma.usuario.findFirst({
      where: { id: pacienteId, nutricionistaId },
      select: { id: true, nombre: true, email: true }
    })

    if (!paciente) return null

    const historial = await this.app.prisma.registroDiario.findMany({
      where: { usuarioId: pacienteId },
      orderBy: { fecha: 'desc' },
      include: {
        detalles: {
          include: { alimento: true },
        },
      },
    })

    return {
      paciente,
      historial: historial.map(registro => ({
        id: registro.id,
        fecha: registro.fecha,
        totalCalorias: registro.totalCalorias,
        sincronizado: registro.sincronizado,
        consumos: registro.detalles.map(d => ({
          nombre: d.alimento.nombre,
          calorias: d.alimento.calorias * d.cantidad,
          proteinas: d.alimento.proteinas * d.cantidad,
          carbohidratos: d.alimento.carbohidratos * d.cantidad,
          grasas: d.alimento.grasas * d.cantidad,
          cantidad: d.cantidad
        }))
      }))
    }
  }
}