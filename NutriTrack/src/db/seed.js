// Catálogo inicial embebido (los mismos productos del prototipo).
// Más adelante este catálogo debe descargarse desde la API (tabla Alimento en PostgreSQL).
// Los campos siguen el contrato del backend: codigoBarras, nombre, calorias, proteinas, carbohidratos, grasas.
export const ALIMENTOS_SEED = [
  { codigoBarras: '7801234567890', nombre: 'Avena Instantánea (100g)', calorias: 389, proteinas: 16.9, carbohidratos: 66.3, grasas: 6.9 },
  { codigoBarras: '7809876543210', nombre: 'Pechuga de Pollo cocida (150g)', calorias: 247, proteinas: 46.5, carbohidratos: 0.0, grasas: 5.4 },
  { codigoBarras: '7801112223334', nombre: 'Manzana (1 unidad)', calorias: 95, proteinas: 0.5, carbohidratos: 25.0, grasas: 0.3 },
  { codigoBarras: '7804445556667', nombre: 'Arroz Blanco cocido (200g)', calorias: 260, proteinas: 5.4, carbohidratos: 56.4, grasas: 0.6 },
  { codigoBarras: '7807778889991', nombre: 'Huevo duro (2 unidades)', calorias: 155, proteinas: 12.6, carbohidratos: 1.1, grasas: 10.6 },
  { codigoBarras: '7800001112223', nombre: 'Yogur Griego Natural (150g)', calorias: 145, proteinas: 15.0, carbohidratos: 6.0, grasas: 6.0 },
];
