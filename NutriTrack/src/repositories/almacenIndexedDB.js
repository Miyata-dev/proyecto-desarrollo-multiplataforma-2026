/*
 * Almacén persistente del navegador (IndexedDB): guarda un único documento con todo el estado local.
 * Si IndexedDB no está disponible (p. ej. navegación privada en algunos navegadores) usa memoria:
 * la app funciona, pero los datos se pierden al recargar.
 */
const NOMBRE_DB = 'nutritrack-web';
const STORE = 'estado';
const CLAVE = 'principal';

let conexion = null;

function abrir() {
  if (!conexion) {
    conexion = new Promise((resolver, rechazar) => {
      const pedido = indexedDB.open(NOMBRE_DB, 1);
      pedido.onupgradeneeded = () => pedido.result.createObjectStore(STORE);
      pedido.onsuccess = () => resolver(pedido.result);
      pedido.onerror = () => { conexion = null; rechazar(pedido.error); };
    });
  }
  return conexion;
}

const almacenIdb = {
  async cargar() {
    const db = await abrir();
    return new Promise((resolver, rechazar) => {
      const q = db.transaction(STORE, 'readonly').objectStore(STORE).get(CLAVE);
      q.onsuccess = () => resolver(q.result ?? null);
      q.onerror = () => rechazar(q.error);
    });
  },
  async guardar(estado) {
    const db = await abrir();
    return new Promise((resolver, rechazar) => {
      const t = db.transaction(STORE, 'readwrite');
      t.objectStore(STORE).put(estado, CLAVE);
      t.oncomplete = () => resolver();
      t.onerror = () => rechazar(t.error);
      t.onabort = () => rechazar(t.error);
    });
  },
};

let enMemoria = null;
const almacenMemoria = {
  async cargar() { return enMemoria; },
  async guardar(estado) { enMemoria = JSON.parse(JSON.stringify(estado)); },
};

export const almacenIndexedDB = typeof indexedDB !== 'undefined' ? almacenIdb : almacenMemoria;
