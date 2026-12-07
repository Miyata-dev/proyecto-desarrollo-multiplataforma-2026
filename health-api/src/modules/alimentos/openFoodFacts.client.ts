import type { Alimento } from '../../shared/schemas/Alimento'

const OFF_BASE_URL = 'https://world.openfoodfacts.org/api/v2/product'
const OFF_FIELDS = [
  'code',
  'product_name',
  'product_name_es',
  'generic_name',
  'generic_name_es',
  'brands',
  'serving_size',
  'quantity',
  'nutrition_data_per',
  'nutriments',
].join(',')

const OFF_TIMEOUT_MS = 6000
const USER_AGENT = 'NutriTrack/1.0 (https://github.com/nutritrack)'
const CODIGO_BARRAS_VALIDO = /^\d{8,14}$/

type Nutriments = Record<string, unknown>

interface OffProduct {
  code?: string
  product_name?: string
  product_name_es?: string
  generic_name?: string
  generic_name_es?: string
  brands?: string
  serving_size?: string
  quantity?: string
  nutrition_data_per?: string
  nutriments?: Nutriments
}

interface OffResponse {
  status?: number
  product?: OffProduct
}

function leerNumero(nutriments: Nutriments, ...claves: string[]): number | null {
  for (const clave of claves) {
    const raw = nutriments[clave]
    if (raw === undefined || raw === null || raw === '') continue
    const num = typeof raw === 'number' ? raw : Number(raw)
    if (Number.isFinite(num) && num >= 0) return num
  }
  return null
}

function redondear1(n: number): number {
  return Math.round(n * 10) / 10
}

function construirNombre(product: OffProduct, etiquetaPorcion: string): string | null {
  const base = (
    product.product_name_es ||
    product.product_name ||
    product.generic_name_es ||
    product.generic_name ||
    ''
  ).trim()

  if (!base) return null

  const primeraMarca = (product.brands || '').split(',')[0]?.trim() || ''
  const incluyeMarca =
    primeraMarca && base.toLowerCase().includes(primeraMarca.toLowerCase())

  const conMarca = primeraMarca && !incluyeMarca ? `${base} - ${primeraMarca}` : base
  const completo = `${conMarca} (${etiquetaPorcion})`
  return completo.length > 255 ? completo.slice(0, 255) : completo
}

function mapearProducto(codigoBarras: string, product: OffProduct): Alimento | null {
  const nutriments = product.nutriments
  if (!nutriments || typeof nutriments !== 'object') return null

  const servingSize = (product.serving_size || '').trim()
  const tieneDatosPorcion =
    Boolean(servingSize) &&
    (leerNumero(nutriments, 'energy-kcal_serving', 'energy-kj_serving', 'energy_serving') !== null ||
      leerNumero(nutriments, 'proteins_serving', 'carbohydrates_serving', 'fat_serving') !== null)

  const sufijo = tieneDatosPorcion ? 'serving' : '100g'
  const etiquetaPorcion = tieneDatosPorcion
    ? servingSize
    : (product.nutrition_data_per || '100g').trim() || '100g'

  const nombre = construirNombre(product, etiquetaPorcion)
  if (!nombre) return null

  const proteinasRaw = leerNumero(nutriments, `proteins_${sufijo}`, 'proteins_100g', 'proteins')
  const carbosRaw = leerNumero(
    nutriments,
    `carbohydrates_${sufijo}`,
    'carbohydrates_100g',
    'carbohydrates',
  )
  const grasasRaw = leerNumero(nutriments, `fat_${sufijo}`, 'fat_100g', 'fat')

  let kcalRaw = leerNumero(nutriments, `energy-kcal_${sufijo}`, 'energy-kcal_100g', 'energy-kcal')
  if (kcalRaw === null) {
    const kjRaw = leerNumero(nutriments, `energy-kj_${sufijo}`, 'energy-kj_100g', 'energy-kj')
    if (kjRaw !== null) {
      kcalRaw = kjRaw / 4.184
    } else {
      const energyRaw = leerNumero(nutriments, `energy_${sufijo}`, 'energy_100g', 'energy')
      if (energyRaw !== null) {
        const unit = String(nutriments.energy_unit || '').toLowerCase()
        kcalRaw = unit === 'kcal' ? energyRaw : energyRaw / 4.184
      }
    }
  }

  // Descarta fichas sin ningún dato nutricional cargado.
  const tieneAlgunaMetrica =
    kcalRaw !== null || proteinasRaw !== null || carbosRaw !== null || grasasRaw !== null
  if (!tieneAlgunaMetrica) return null

  const proteinas = redondear1(proteinasRaw ?? 0)
  const carbohidratos = redondear1(carbosRaw ?? 0)
  const grasas = redondear1(grasasRaw ?? 0)
  const calorias = Math.round(
    kcalRaw ?? proteinas * 4 + carbohidratos * 4 + grasas * 9,
  )

  return {
    codigoBarras,
    nombre,
    calorias: Math.max(0, calorias),
    proteinas: Math.max(0, proteinas),
    carbohidratos: Math.max(0, carbohidratos),
    grasas: Math.max(0, grasas),
  }
}

async function pedirOpenFoodFacts(codigo: string): Promise<OffProduct | null> {
  const controlador = new AbortController()
  const temporizador = setTimeout(() => controlador.abort(), OFF_TIMEOUT_MS)

  try {
    const url = `${OFF_BASE_URL}/${encodeURIComponent(codigo)}.json?fields=${OFF_FIELDS}`
    const respuesta = await fetch(url, {
      method: 'GET',
      headers: {
        'User-Agent': USER_AGENT,
        Accept: 'application/json',
      },
      signal: controlador.signal,
    })

    if (!respuesta.ok) return null
    const data = (await respuesta.json()) as OffResponse
    if (data.status !== 1 || !data.product) return null
    return data.product
  } catch {
    return null
  } finally {
    clearTimeout(temporizador)
  }
}

/**
 * Consulta Open Food Facts API v2 por código de barras (EAN-8/13, UPC-A/E).
 * Devuelve el producto normalizado al esquema `Alimento` o `null` si no existe / no tiene tabla nutricional.
 */
export async function buscarEnOpenFoodFacts(codigoBarras: string): Promise<Alimento | null> {
  const limpio = codigoBarras.trim()
  if (!CODIGO_BARRAS_VALIDO.test(limpio)) return null

  const candidatos = [limpio]
  if (limpio.length === 13 && limpio.startsWith('0')) candidatos.push(limpio.slice(1))
  if (limpio.length === 12) candidatos.push(`0${limpio}`)

  for (const candidato of candidatos) {
    const producto = await pedirOpenFoodFacts(candidato)
    if (producto) {
      const normalizado = mapearProducto(limpio, producto)
      if (normalizado) return normalizado
    }
  }

  return null
}
