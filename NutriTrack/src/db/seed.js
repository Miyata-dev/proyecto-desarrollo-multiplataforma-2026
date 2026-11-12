// Catálogo inicial embebido (mismos 12 productos que usaba main). Sirve para que la app funcione offline
// desde el primer uso; luego se actualiza desde la API (GET /alimentos) con sincronizarCatalogo().
export const ALIMENTOS_SEED = [
  { codigoBarras: '7801234567890', nombre: 'Avena Instantánea (100g)', calorias: 389, proteinas: 16.9, carbohidratos: 66.3, grasas: 6.9 },
  { codigoBarras: '7809876543210', nombre: 'Pechuga de Pollo cocida (150g)', calorias: 247, proteinas: 46.5, carbohidratos: 0.0, grasas: 5.4 },
  { codigoBarras: '7801112223334', nombre: 'Manzana (1 unidad)', calorias: 95, proteinas: 0.5, carbohidratos: 25.0, grasas: 0.3 },
  { codigoBarras: '7804445556667', nombre: 'Arroz Blanco cocido (200g)', calorias: 260, proteinas: 5.4, carbohidratos: 56.4, grasas: 0.6 },
  { codigoBarras: '7807778889991', nombre: 'Huevo duro (2 unidades)', calorias: 155, proteinas: 12.6, carbohidratos: 1.1, grasas: 10.6 },
  { codigoBarras: '7800001112223', nombre: 'Yogur Griego Natural (150g)', calorias: 145, proteinas: 15.0, carbohidratos: 6.0, grasas: 6.0 },
  { codigoBarras: '7801231231231', nombre: 'Plátano (1 unidad)', calorias: 105, proteinas: 1.3, carbohidratos: 27.0, grasas: 0.3 },
  { codigoBarras: '7804564564564', nombre: 'Pan Integral (2 rebanadas)', calorias: 140, proteinas: 6.0, carbohidratos: 24.0, grasas: 2.0 },
  { codigoBarras: '7807897897897', nombre: 'Leche Descremada (200ml)', calorias: 70, proteinas: 6.8, carbohidratos: 10.0, grasas: 0.2 },
  { codigoBarras: '7803213213213', nombre: 'Almendras (30g)', calorias: 170, proteinas: 6.0, carbohidratos: 6.0, grasas: 15.0 },
  { codigoBarras: '7806546546546', nombre: 'Atún en Agua (1 lata)', calorias: 110, proteinas: 24.0, carbohidratos: 0.0, grasas: 1.0 },
  { codigoBarras: '7809871236540', nombre: 'Palta Hass (1/2 unidad)', calorias: 160, proteinas: 2.0, carbohidratos: 8.5, grasas: 14.7 },
];
