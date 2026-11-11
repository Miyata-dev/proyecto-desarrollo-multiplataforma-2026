// Configuración compartida. Se define en .env:
//   EXPO_PUBLIC_API_URL=http://localhost:3000/api/v1
//   EXPO_PUBLIC_USE_MOCK=false   (por defecto: mock, sin backend)
export const API_URL = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:3000/api/v1';
export const USE_MOCK = process.env.EXPO_PUBLIC_USE_MOCK !== 'false';
