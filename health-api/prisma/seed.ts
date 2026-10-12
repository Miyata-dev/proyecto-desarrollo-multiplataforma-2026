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
      { codigoBarras: '7801234567890', nombre: 'Yogur natural',   calorias: 120.5, proteinas: 5.2,  carbohidratos: 12.0, grasas: 4.1 },
      { codigoBarras: '7809876543210', nombre: 'Barra de cereal', calorias: 210.0, proteinas: 6.0,  carbohidratos: 35.0, grasas: 7.5 },
      { codigoBarras: '7801112223334', nombre: 'Atún en agua',    calorias: 90.0,  proteinas: 20.0, carbohidratos: 0.0,  grasas: 1.0 },
    ],
    skipDuplicates: true,
  })

  const nutri = await prisma.nutricionista.upsert({
    where: { email: 'nutri@nutritrack.com' },
    update: {},
    create: { email: 'nutri@nutritrack.com', passwordHash, especialidad: 'Nutrición clínica' },
  })

  const paciente = await prisma.usuario.upsert({
    where: { email: 'ana@nutritrack.com' },
    update: {},
    create: { nombre: 'Ana Pérez', email: 'ana@nutritrack.com', passwordHash, nutricionistaId: nutri.id },
  })

  const hoy = new Date()
  const fecha = new Date(Date.UTC(hoy.getUTCFullYear(), hoy.getUTCMonth(), hoy.getUTCDate()))

  await prisma.registroDiario.create({
    data: {
      usuarioId: paciente.id,
      fecha,
      totalCalorias: 120.5,
      detalles: {
        create: { alimentoId: '7801234567890', cantidad: 1 },
      },
    },
  })

  console.log('Seed listo')
}

main()
  .catch((e) => { console.error(e); process.exit(1) })
  .finally(() => prisma.$disconnect())