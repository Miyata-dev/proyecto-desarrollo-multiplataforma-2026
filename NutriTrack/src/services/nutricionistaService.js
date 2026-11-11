import { API_URL, USE_MOCK } from '../config';
import { ALIMENTOS_SEED } from '../db/seed';

/*
 * Servicio del panel clínico (HU-07).
 *
 * CONTRATO PROPUESTO PARA LA API (aún no existe en health-api; coordinar con Carlos).
 * Ambos endpoints exigen JWT con rol 'nutricionista' y devuelven SOLO datos de sus pacientes
 * (Usuario.nutricionistaId = sub del token) y SOLO registros con sincronizado = true:
 *
 *   GET /api/v1/nutricionista/pacientes
 *     -> [{ id, nombre, email, ultimaSincronizacion }]
 *
 *   GET /api/v1/nutricionista/pacientes/:id/registros?dias=14
 *     -> [{ id, fecha, totalCalorias, sincronizado,
 *           detalles: [{ id, cantidad, alimento: { codigoBarras, nombre, calorias, proteinas, carbohidratos, grasas } }] }]
 */

// ---------------- API real ----------------
async function pedir(ruta, token) {
  let respuesta;
  try {
    respuesta = await fetch(`${API_URL}${ruta}`, { headers: { Authorization: `Bearer ${token}` } });
  } catch {
    throw new Error('No se pudo conectar con el servidor.');
  }
  const datos = await respuesta.json().catch(() => ({}));
  if (!respuesta.ok) {
    if (respuesta.status === 401 || respuesta.status === 403) throw new Error('Tu sesión expiró o no tienes permisos.');
    throw new Error(datos.message || 'Error al consultar el servidor.');
  }
  return datos;
}

// ---------------- Mock (solo desarrollo) ----------------
const aFecha = (d) => {
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${mm}-${dd}`;
};

// Generador pseudoaleatorio determinista: los datos de prueba no cambian entre recargas.
const crearRng = (semilla) => {
  let s = semilla;
  return () => (s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296;
};

const PACIENTES_MOCK = [
  { id: 'pac_001', nombre: 'Camila Soto', email: 'camila.soto@correo.cl', semilla: 11, adherencia: 0.95 },
  { id: 'pac_002', nombre: 'Diego Fuentes', email: 'diego.fuentes@correo.cl', semilla: 23, adherencia: 0.8 },
  { id: 'pac_003', nombre: 'Valentina Rojas', email: 'valentina.rojas@correo.cl', semilla: 37, adherencia: 0.6 },
  { id: 'pac_004', nombre: 'Tomás Araya', email: 'tomas.araya@correo.cl', semilla: 51, adherencia: 0.9 },
  { id: 'pac_005', nombre: 'Javiera Muñoz', email: 'javiera.munoz@correo.cl', semilla: 64, adherencia: 0.7 },
];

const cacheMock = {};

function generarRegistrosMock(paciente, dias = 30) {
  if (cacheMock[paciente.id]) return cacheMock[paciente.id];
  const rng = crearRng(paciente.semilla);
  const registros = [];
  for (let i = 0; i < dias; i++) {
    const dia = new Date();
    dia.setDate(dia.getDate() - i);
    if (rng() > paciente.adherencia) continue; // día sin registros
    const cantidadItems = 3 + Math.floor(rng() * 4);
    const detalles = [];
    for (let k = 0; k < cantidadItems; k++) {
      const alimento = ALIMENTOS_SEED[Math.floor(rng() * ALIMENTOS_SEED.length)];
      detalles.push({ id: `${paciente.id}-${i}-${k}`, cantidad: rng() > 0.75 ? 2 : 1, alimento });
    }
    registros.push({
      id: `${paciente.id}-reg-${i}`,
      fecha: aFecha(dia),
      totalCalorias: detalles.reduce((t, d) => t + d.alimento.calorias * d.cantidad, 0),
      sincronizado: true,
      detalles,
    });
  }
  cacheMock[paciente.id] = registros; // ya vienen del más reciente al más antiguo
  return registros;
}

const esperar = (ms) => new Promise((r) => setTimeout(r, ms));

// ---------------- Funciones públicas ----------------
export const nutricionistaService = {
  listarPacientes: async (token) => {
    if (USE_MOCK) {
      await esperar(400);
      return PACIENTES_MOCK.map((p) => {
        const regs = generarRegistrosMock(p);
        return { id: p.id, nombre: p.nombre, email: p.email, ultimaSincronizacion: regs[0]?.fecha ?? null };
      });
    }
    return pedir('/nutricionista/pacientes', token);
  },

  obtenerRegistros: async (token, pacienteId, dias = 14) => {
    if (USE_MOCK) {
      await esperar(300);
      const p = PACIENTES_MOCK.find((x) => x.id === pacienteId);
      if (!p) throw new Error('Paciente no encontrado.');
      // Filtra por ventana de FECHAS (últimos N días), no por cantidad de registros.
      const desde = new Date();
      desde.setDate(desde.getDate() - (dias - 1));
      const desdeISO = aFecha(desde);
      return generarRegistrosMock(p).filter((r) => r.fecha >= desdeISO);
    }
    return pedir(`/nutricionista/pacientes/${pacienteId}/registros?dias=${dias}`, token);
  },
};

// ---------------- Cálculos (los usa la UI) ----------------
/** Macros (g) de un registro diario. */
export function macrosDeRegistro(registro) {
  const m = { proteinas: 0, carbohidratos: 0, grasas: 0 };
  for (const d of registro.detalles) {
    m.proteinas += d.alimento.proteinas * d.cantidad;
    m.carbohidratos += d.alimento.carbohidratos * d.cantidad;
    m.grasas += d.alimento.grasas * d.cantidad;
  }
  return m;
}

/** Promedios sobre los días CON registro (los días sin registro no cuentan como 0 kcal). */
export function resumirPeriodo(registros) {
  const n = registros.length;
  if (n === 0) return { diasConRegistro: 0, calorias: 0, proteinas: 0, carbohidratos: 0, grasas: 0 };
  const tot = { calorias: 0, proteinas: 0, carbohidratos: 0, grasas: 0 };
  for (const r of registros) {
    const m = macrosDeRegistro(r);
    tot.calorias += r.totalCalorias;
    tot.proteinas += m.proteinas;
    tot.carbohidratos += m.carbohidratos;
    tot.grasas += m.grasas;
  }
  return {
    diasConRegistro: n,
    calorias: tot.calorias / n,
    proteinas: tot.proteinas / n,
    carbohidratos: tot.carbohidratos / n,
    grasas: tot.grasas / n,
  };
}

/** Distribución calórica de macros en % (4 kcal/g proteína y carbos, 9 kcal/g grasas). */
export function distribucionMacros({ proteinas, carbohidratos, grasas }) {
  const p = proteinas * 4, c = carbohidratos * 4, g = grasas * 9;
  const total = p + c + g;
  if (total === 0) return { proteinas: 0, carbohidratos: 0, grasas: 0 };
  return { proteinas: (p / total) * 100, carbohidratos: (c / total) * 100, grasas: (g / total) * 100 };
}
