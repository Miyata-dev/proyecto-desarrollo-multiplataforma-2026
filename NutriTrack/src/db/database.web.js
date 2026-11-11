// En web (panel clínico) no se usa SQLite local: los datos vienen de la API.
// Este archivo reemplaza a database.js solo en web y evita cargar expo-sqlite (que necesita configuración wasm).
export function getDb() {
  return Promise.reject(new Error('SQLite local no está disponible en web.'));
}
