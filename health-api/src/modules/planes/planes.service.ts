import { PrismaClient } from '../../generated/prisma'
import { PrismaPg } from '@prisma/adapter-pg'
import { CrearPlanInput } from './planes.schema'

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! })
const prisma = new PrismaClient({ adapter })

function calcularResumenNutricional(
  detalles: Array<{
    cantidad: number
    alimento: {
      calorias: number
      proteinas: number
      carbohidratos: number
      grasas: number
    }
  }>
) {
  return detalles.reduce(
    (acc, item) => {
      acc.calorias += item.alimento.calorias * item.cantidad
      acc.proteinas += item.alimento.proteinas * item.cantidad
      acc.carbohidratos += item.alimento.carbohidratos * item.cantidad
      acc.grasas += item.alimento.grasas * item.cantidad
      return acc
    },
    { calorias: 0, proteinas: 0, carbohidratos: 0, grasas: 0 }
  )
}

export async function listarPacientesDelNutricionista(nutricionistaId: string) {
  return prisma.usuario.findMany({
    where: { nutricionistaId },
    select: {
      id: true,
      nombre: true,
      email: true,
      planes: {
        where: { activo: true },
        select: { id: true, titulo: true, fechaInicio: true },
        take: 1,
      },
    },
    orderBy: { nombre: 'asc' },
  })
}

export async function crearYEnviarPlan(nutricionistaId: string, data: CrearPlanInput) {
  // Verificar que el paciente exista y esté asignado a este nutricionista
  const paciente = await prisma.usuario.findFirst({
    where: {
      id: data.usuarioId,
      nutricionistaId,
    },
  })

  if (!paciente) {
    const error = new Error('El paciente no existe o no está asignado a tu cuenta') as Error & {
      statusCode?: number
    }
    error.statusCode = 403
    throw error
  }

  // Verificar que todos los alimentos existan en la BD
  const codigos = [...new Set(data.detalles.map((d) => d.alimentoId))]
  const alimentosEncontrados = await prisma.alimento.findMany({
    where: { codigoBarras: { in: codigos } },
    select: { codigoBarras: true },
  })

  if (alimentosEncontrados.length !== codigos.length) {
    const error = new Error('Uno o más códigos de barras de alimentos no existen') as Error & {
      statusCode?: number
    }
    error.statusCode = 400
    throw error
  }

  // Transacción: desactivar planes activos anteriores y crear el nuevo plan activo
  const planCreado = await prisma.$transaction(async (tx) => {
    await tx.planNutricional.updateMany({
      where: {
        usuarioId: data.usuarioId,
        activo: true,
      },
      data: { activo: false },
    })

    return tx.planNutricional.create({
      data: {
        titulo: data.titulo,
        descripcion: data.descripcion,
        fechaFin: data.fechaFin ? new Date(data.fechaFin) : null,
        activo: true,
        nutricionistaId,
        usuarioId: data.usuarioId,
        detalles: {
          create: data.detalles.map((item) => ({
            alimentoId: item.alimentoId,
            tiempoComida: item.tiempoComida,
            cantidad: item.cantidad,
            notas: item.notas,
          })),
        },
      },
      include: {
        usuario: { select: { id: true, nombre: true, email: true } },
        nutricionista: { select: { id: true, email: true, especialidad: true } },
        detalles: {
          include: { alimento: true },
          orderBy: { tiempoComida: 'asc' },
        },
      },
    })
  })

  return {
    ...planCreado,
    resumenNutricional: calcularResumenNutricional(planCreado.detalles),
  }
}

export async function obtenerPlanesPorPaciente(nutricionistaId: string, usuarioId: string) {
  const planes = await prisma.planNutricional.findMany({
    where: {
      nutricionistaId,
      usuarioId,
    },
    include: {
      detalles: {
        include: { alimento: true },
      },
    },
    orderBy: [{ activo: 'desc' }, { createdAt: 'desc' }],
  })

  return planes.map((plan) => ({
    ...plan,
    resumenNutricional: calcularResumenNutricional(plan.detalles),
  }))
}

export async function obtenerMiPlanActivo(usuarioId: string) {
  const plan = await prisma.planNutricional.findFirst({
    where: {
      usuarioId,
      activo: true,
    },
    include: {
      nutricionista: {
        select: { id: true, email: true, especialidad: true },
      },
      detalles: {
        include: { alimento: true },
      },
    },
    orderBy: { createdAt: 'desc' },
  })

  if (!plan) return null

  return {
    ...plan,
    resumenNutricional: calcularResumenNutricional(plan.detalles),
  }
}

export async function obtenerHistorialMisPlanes(usuarioId: string) {
  const planes = await prisma.planNutricional.findMany({
    where: { usuarioId },
    include: {
      nutricionista: {
        select: { id: true, email: true, especialidad: true },
      },
      detalles: {
        include: { alimento: true },
      },
    },
    orderBy: [{ activo: 'desc' }, { createdAt: 'desc' }],
  })

  return planes.map((plan) => ({
    ...plan,
    resumenNutricional: calcularResumenNutricional(plan.detalles),
  }))
}

export async function actualizarEstadoPlan(
  nutricionistaId: string,
  planId: string,
  activo: boolean
) {
  const plan = await prisma.planNutricional.findFirst({
    where: { id: planId, nutricionistaId },
  })

  if (!plan) {
    const error = new Error('Plan nutricional no encontrado') as Error & { statusCode?: number }
    error.statusCode = 404
    throw error
  }

  return prisma.$transaction(async (tx) => {
    if (activo) {
      await tx.planNutricional.updateMany({
        where: { usuarioId: plan.usuarioId, activo: true },
        data: { activo: false },
      })
    }

    return tx.planNutricional.update({
      where: { id: planId },
      data: { activo },
    })
  })
}