import type { FastifyInstance } from 'fastify'
import type { SyncRequest } from '../../shared/schemas/Api'

type RegistroSync = SyncRequest['registros'][number]

export interface ResultadoSync {
  /** Registros que quedan guardados en el servidor (incluye los resueltos por Last-Write-Wins). */
  sincronizados: string[]
  /** Registros donde el servidor ya tenía una versión más nueva (gana el servidor). */
  conflictos: { id: string; resolucion: 'last-write-wins'; updatedAt: string }[]
  /** Registros que NO se pudieron guardar; el cliente los mantiene como pendientes. */
  rechazados: { id: string; motivo: string }[]
}

type Estado = 'creado' | 'actualizado' | 'duplicado' | { conflicto: Date } | 'ajeno'

/**
 * Sincronización offline-first (HU-05 / RF-04).
 * Política de conflictos: Last-Write-Wins por `updatedAt` (UTC).
 *   - registro nuevo en el servidor               -> se crea
 *   - updatedAt entrante  >  updatedAt guardado   -> se actualiza (reemplaza los detalles)
 *   - updatedAt entrante  == updatedAt guardado   -> reintento idempotente (no hace nada, es correcto)
 *   - updatedAt entrante  <  updatedAt guardado   -> conflicto: gana el servidor, se informa al cliente
 */
export class SyncService {
  constructor(private readonly app: FastifyInstance) {}

  async sincronizar(usuarioId: string, req: SyncRequest): Promise<ResultadoSync> {
    const resultado: ResultadoSync = { sincronizados: [], conflictos: [], rechazados: [] }

    // Un registro con un alimento que no existe en el catálogo violaría la clave foránea:
    // se rechaza ese registro, sin tirar abajo al resto del lote.
    const codigos = [...new Set(req.registros.flatMap((r) => r.detalles.map((d) => d.alimentoId)))]
    const existentes = await this.app.prisma.alimento.findMany({
      where: { codigoBarras: { in: codigos } },
      select: { codigoBarras: true },
    })
    const conocidos = new Set(existentes.map((a) => a.codigoBarras))

    for (const registro of req.registros) {
      if (registro.usuarioId !== usuarioId) {
        resultado.rechazados.push({ id: registro.id, motivo: 'USUARIO_NO_COINCIDE' })
        continue
      }

      const desconocidos = [...new Set(registro.detalles.map((d) => d.alimentoId).filter((c) => !conocidos.has(c)))]
      if (desconocidos.length > 0) {
        resultado.rechazados.push({ id: registro.id, motivo: `ALIMENTO_DESCONOCIDO: ${desconocidos.join(', ')}` })
        continue
      }

      try {
        const estado = await this.guardarConLWW(usuarioId, registro)
        if (estado === 'ajeno') {
          resultado.rechazados.push({ id: registro.id, motivo: 'REGISTRO_DE_OTRO_USUARIO' })
          continue
        }
        resultado.sincronizados.push(registro.id)
        if (typeof estado === 'object') {
          resultado.conflictos.push({
            id: registro.id,
            resolucion: 'last-write-wins',
            updatedAt: estado.conflicto.toISOString(),
          })
        }
      } catch (error) {
        this.app.log.error({ err: error, registroId: registro.id }, 'Error al sincronizar registro')
        resultado.rechazados.push({ id: registro.id, motivo: 'ERROR_INTERNO' })
      }
    }

    return resultado
  }

  /** Cada registro se guarda en su propia transacción: si uno falla, los demás siguen. */
  private guardarConLWW(usuarioId: string, r: RegistroSync): Promise<Estado> {
    const entrante = new Date(r.updatedAt)
    const detalles = r.detalles.map((d) => ({ id: d.id, cantidad: d.cantidad, alimentoId: d.alimentoId }))

    return this.app.prisma.$transaction(async (tx): Promise<Estado> => {
      const guardado = await tx.registroDiario.findUnique({
        where: { id: r.id },
        select: { usuarioId: true, updatedAt: true },
      })

      if (!guardado) {
        await tx.registroDiario.create({
          data: {
            id: r.id,
            usuarioId,
            fecha: new Date(r.fecha),
            totalCalorias: r.totalCalorias,
            sincronizado: true,
            updatedAt: entrante, // se conserva la marca de tiempo del cliente (base de LWW)
            detalles: { create: detalles },
          },
        })
        return 'creado'
      }

      if (guardado.usuarioId !== usuarioId) return 'ajeno'

      const diferencia = entrante.getTime() - guardado.updatedAt.getTime()
      if (diferencia === 0) return 'duplicado'
      if (diferencia < 0) return { conflicto: guardado.updatedAt }

      await tx.detalleRegistro.deleteMany({ where: { registroDiarioId: r.id } })
      await tx.registroDiario.update({
        where: { id: r.id },
        data: {
          fecha: new Date(r.fecha),
          totalCalorias: r.totalCalorias,
          sincronizado: true,
          updatedAt: entrante,
          detalles: { create: detalles },
        },
      })
      return 'actualizado'
    })
  }
}
