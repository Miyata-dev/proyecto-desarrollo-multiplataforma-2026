/*
 * Repositorio local SIN SQLite (para la versión web / PWA). Expone las mismas funciones que
 * nutricionRepository.js (la versión nativa con SQLite), de modo que el resto de la app no nota la diferencia.
 *
 * Guarda todo el estado (catálogo, registros, detalles, metadatos) en un único documento a través de un
 * "almacén" (en el navegador es IndexedDB; en las pruebas, memoria). Cada escritura:
 *   - se hace en fila (una a la vez), para no perder cambios si llegan varias juntas;
 *   - trabaja sobre una copia y solo reemplaza el estado si se pudo guardar (como una transacción).
 *
 * El almacén debe tener:  async cargar() -> estado | null   y   async guardar(estado)
 */

/** Fecha local en formato YYYY-MM-DD (el backend usa @db.Date). */
export function hoyLocal() {
  const d = new Date();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${mm}-${dd}`;
}

const copiar = (o) => JSON.parse(JSON.stringify(o));
const alimentoPublico = (a) => ({
  codigoBarras: a.codigoBarras,
  nombre: a.nombre,
  calorias: a.calorias,
  proteinas: a.proteinas,
  carbohidratos: a.carbohidratos,
  grasas: a.grasas,
});

export function crearRepositorio(almacen, { semilla = [], uuid, ahora = () => new Date().toISOString() } = {}) {
  let estado = null;
  let carga = null;
  let cola = Promise.resolve();

  const vacio = () => ({
    alimentos: Object.fromEntries(semilla.map((a) => [a.codigoBarras, alimentoPublico(a)])),
    registros: [],
    detalles: [],
    meta: {},
  });

  async function iniciar() {
    const guardado = await almacen.cargar();
    if (guardado) {
      estado = { ...vacio(), ...guardado };
    } else {
      estado = vacio();
      await almacen.guardar(estado); // primera vez: deja sembrado el catálogo inicial
    }
  }

  async function cargar() {
    if (!carga) carga = iniciar().catch((e) => { carga = null; throw e; });
    await carga;
    return estado;
  }

  async function leer(fn) {
    await cola;
    return fn(await cargar());
  }

  function mutar(fn) {
    const p = cola.then(async () => {
      const copia = copiar(await cargar());
      const resultado = fn(copia);
      await almacen.guardar(copia); // si falla, el estado anterior queda intacto
      estado = copia;
      return resultado;
    });
    cola = p.catch(() => {});
    return p;
  }

  // ---------- catálogo ----------
  async function buscarAlimentoPorCodigo(codigo) {
    const limpio = String(codigo).trim();
    const candidatos = [limpio];
    if (limpio.length === 13 && limpio.startsWith('0')) candidatos.push(limpio.slice(1));
    if (limpio.length === 12) candidatos.push(`0${limpio}`);
    return leer((e) => {
      for (const c of candidatos) if (e.alimentos[c]) return alimentoPublico(e.alimentos[c]);
      return null;
    });
  }

  async function listarAlimentos(texto = '') {
    const filtro = texto.trim().toLowerCase();
    return leer((e) =>
      Object.values(e.alimentos)
        .filter((a) => a.nombre.toLowerCase().includes(filtro))
        .sort((a, b) => a.nombre.localeCompare(b.nombre))
        .map(alimentoPublico)
    );
  }

  async function guardarCatalogo(alimentos) {
    if (!alimentos.length) return;
    await mutar((e) => {
      for (const a of alimentos) e.alimentos[a.codigoBarras] = alimentoPublico(a);
    });
  }

  async function reemplazarCatalogo(alimentos) {
    if (!alimentos.length) return 0;
    return mutar((e) => {
      for (const a of alimentos) e.alimentos[a.codigoBarras] = alimentoPublico(a);
      const remotos = new Set(alimentos.map((a) => a.codigoBarras));
      const usados = new Set(e.detalles.map((d) => d.alimentoId));
      let eliminados = 0;
      for (const codigo of Object.keys(e.alimentos)) {
        if (!remotos.has(codigo) && !usados.has(codigo)) {
          delete e.alimentos[codigo];
          eliminados += 1;
        }
      }
      return eliminados;
    });
  }

  // ---------- consumos (offline-first) ----------
  async function registrarConsumo({ usuarioId, alimento, cantidad = 1 }) {
    const fecha = hoyLocal();
    const t = ahora();
    await mutar((e) => {
      if (!e.alimentos[alimento.codigoBarras]) {
        throw new Error(`El alimento ${alimento.codigoBarras} no existe en el catálogo local`);
      }
      let registro = e.registros.find((r) => r.usuarioId === usuarioId && r.fecha === fecha);
      if (!registro) {
        registro = { id: uuid(), usuarioId, fecha, totalCalorias: 0, sincronizado: false, createdAt: t, updatedAt: t };
        e.registros.push(registro);
      }
      e.detalles.push({ id: uuid(), registroId: registro.id, alimentoId: alimento.codigoBarras, cantidad, updatedAt: t });
      registro.totalCalorias += alimento.calorias * cantidad;
      registro.sincronizado = false;
      registro.updatedAt = t;
    });
  }

  async function obtenerResumenHoy(usuarioId) {
    const fecha = hoyLocal();
    return leer((e) => {
      const ids = new Set(e.registros.filter((r) => r.usuarioId === usuarioId && r.fecha === fecha).map((r) => r.id));
      const filas = e.detalles
        .map((d, i) => ({ d, i }))
        .filter(({ d }) => ids.has(d.registroId) && e.alimentos[d.alimentoId])
        .sort((x, y) => y.d.updatedAt.localeCompare(x.d.updatedAt) || y.i - x.i) // más reciente primero
        .map(({ d }) => ({ ...e.alimentos[d.alimentoId], id: d.id, cantidad: d.cantidad }));

      const resumen = { calorias: 0, proteinas: 0, carbos: 0, grasas: 0, historial: [] };
      for (const f of filas) {
        const kcal = f.calorias * f.cantidad;
        resumen.calorias += kcal;
        resumen.proteinas += f.proteinas * f.cantidad;
        resumen.carbos += f.carbohidratos * f.cantidad;
        resumen.grasas += f.grasas * f.cantidad;
        resumen.historial.push({
          id: f.id,
          nombre: f.cantidad > 1 ? `${f.nombre} x${f.cantidad}` : f.nombre,
          calorias: Math.round(kcal),
        });
      }
      resumen.calorias = Math.round(resumen.calorias);
      return resumen;
    });
  }

  // ---------- cola de sincronización ----------
  async function contarPendientes(usuarioId) {
    return leer((e) => e.registros.filter((r) => r.usuarioId === usuarioId && !r.sincronizado).length);
  }

  async function obtenerRegistrosPendientes(usuarioId) {
    return leer((e) =>
      e.registros
        .filter((r) => r.usuarioId === usuarioId && !r.sincronizado)
        .sort((a, b) => a.updatedAt.localeCompare(b.updatedAt))
        .map((r) => ({ r, dets: e.detalles.filter((d) => d.registroId === r.id) }))
        .filter(({ dets }) => dets.length > 0) // el backend exige detalles.min(1)
        .map(({ r, dets }) => ({
          id: r.id,
          usuarioId: r.usuarioId,
          fecha: r.fecha,
          totalCalorias: r.totalCalorias,
          sincronizado: false,
          updatedAt: r.updatedAt,
          detalles: dets.map((d) => ({ id: d.id, alimentoId: d.alimentoId, cantidad: d.cantidad, updatedAt: d.updatedAt })),
        }))
    );
  }

  /** Solo marca los registros que NO cambiaron mientras se enviaban (mismo updatedAt). */
  async function marcarSincronizados(items) {
    if (!items.length) return;
    await mutar((e) => {
      for (const { id, updatedAt } of items) {
        const r = e.registros.find((x) => x.id === id && x.updatedAt === updatedAt);
        if (r) r.sincronizado = true;
      }
    });
  }

  // ---------- metadatos ----------
  async function obtenerMeta(clave) {
    return leer((e) => e.meta[clave] ?? null);
  }

  async function guardarMeta(clave, valor) {
    await mutar((e) => { e.meta[clave] = valor; });
  }

  async function obtenerDeviceId() {
    const existente = await obtenerMeta('deviceId');
    if (existente) return existente;
    const id = `DEV-${uuid()}`;
    await guardarMeta('deviceId', id);
    return id;
  }

  return {
    buscarAlimentoPorCodigo, listarAlimentos, guardarCatalogo, reemplazarCatalogo, registrarConsumo,
    obtenerResumenHoy, contarPendientes, obtenerRegistrosPendientes, marcarSincronizados,
    obtenerMeta, guardarMeta, obtenerDeviceId,
  };
}
