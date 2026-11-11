import 'dotenv/config'
import { PrismaClient } from '../src/generated/prisma'
import { PrismaPg } from '@prisma/adapter-pg'
import bcrypt from 'bcrypt'

const connectionString = process.env.DATABASE_URL
if (!connectionString) {
  throw new Error('DATABASE_URL no está definida en .env')
}

const adapter = new PrismaPg({ connectionString })
const prisma = new PrismaClient({ adapter })

async function main() {
  const passwordHash = await bcrypt.hash('PasswordSeguro123!', 10)

  await prisma.alimento.createMany({
    data: [
      { codigoBarras: '7801234567890', nombre: 'Avena Instantánea (100g)', calorias: 389, proteinas: 16.9, carbohidratos: 66.3, grasas: 6.9 },
      { codigoBarras: '7809876543210', nombre: 'Pechuga de Pollo cocida (150g)', calorias: 247, proteinas: 46.5, carbohidratos: 0.0, grasas: 5.4 },
      { codigoBarras: '7801112223334', nombre: 'Manzana (1 unidad)', calorias: 95, proteinas: 0.5, carbohidratos: 25.0, grasas: 0.3 },
      { codigoBarras: '7804445556667', nombre: 'Arroz Blanco cocido (200g)', calorias: 260, proteinas: 5.4, carbohidratos: 56.4, grasas: 0.6 },
      { codigoBarras: '7800001112223', nombre: 'Yogur Griego Natural (150g)', calorias: 145, proteinas: 15.0, carbohidratos: 6.0, grasas: 6.0 },
    ],
    skipDuplicates: true,
  })

  const nutri = await prisma.nutricionista.upsert({
    where: { email: 'admin@nutritrack.com' },
    update: {},
    create: { email: 'admin@nutritrack.com', passwordHash, especialidad: 'Nutrición Deportiva' },
  })

  const pacientes = await Promise.all([
    prisma.usuario.upsert({
      where: { email: 'isidora@email.com' },
      update: {},
      create: { nombre: 'Isidora Martínez', email: 'isidora@email.com', passwordHash, nutricionistaId: nutri.id },
    }),
    prisma.usuario.upsert({
      where: { email: 'carlos@email.com' },
      update: {},
      create: { nombre: 'Carlos Hormazabal', email: 'carlos@email.com', passwordHash, nutricionistaId: nutri.id },
    }),
    prisma.usuario.upsert({
      where: { email: 'matias@email.com' },
      update: {},
      create: { nombre: 'Matías Rojas', email: 'matias@email.com', passwordHash, nutricionistaId: nutri.id },
    })
  ])

  const hoy = new Date()
  const ayer = new Date(hoy)
  ayer.setDate(ayer.getDate() - 1)

  const fechaHoy = new Date(Date.UTC(hoy.getUTCFullYear(), hoy.getUTCMonth(), hoy.getUTCDate()))
  const fechaAyer = new Date(Date.UTC(ayer.getUTCFullYear(), ayer.getUTCMonth(), ayer.getUTCDate()))

  await prisma.registroDiario.create({
    data: {
      usuarioId: pacientes[0].id,
      fecha: fechaHoy,
      totalCalorias: 484, 
      sincronizado: true,
      detalles: {
        create: [
          { alimentoId: '7801234567890', cantidad: 1 },
          { alimentoId: '7801112223334', cantidad: 1 },
        ],
      },
    },
  })

  await prisma.registroDiario.create({
    data: {
      usuarioId: pacientes[1].id,
      fecha: fechaHoy,
      totalCalorias: 507, // Arroz + Pollo
      sincronizado: true,
      detalles: {
        create: [
          { alimentoId: '7804445556667', cantidad: 1 },
          { alimentoId: '7809876543210', cantidad: 1 },
        ],
      },
    },
  })

  await prisma.registroDiario.create({
    data: {
      usuarioId: pacientes[1].id,
      fecha: fechaAyer,
      totalCalorias: 389, 
      sincronizado: true,
      detalles: {
        create: [
          { alimentoId: '7801234567890', cantidad: 1 },
        ],
      },
    },
  })

  console.log('✅ Seed finalizado con éxito. Pacientes y registros generados.')
}

main()
  .catch((e) => { console.error(e); process.exit(1) })
  .finally(() => prisma.$disconnect())