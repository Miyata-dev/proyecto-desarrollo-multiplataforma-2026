import { Platform } from 'react-native';

// URL de la API. Se toma de .env (EXPO_PUBLIC_API_URL); si no existe, se usa el servidor local.
// En el emulador Android "localhost" es el propio emulador, por eso se usa 10.0.2.2.
const FALLBACK = Platform.select({
  android: 'http://10.0.2.2:3000/api/v1',
  default: 'http://localhost:3000/api/v1',
});
export const API_URL = process.env.EXPO_PUBLIC_API_URL ?? FALLBACK;

export const USE_MOCK = false;

// El panel del nutricionista usa la API real. Para trabajar sin backend, usa datos de prueba con:
//   EXPO_PUBLIC_USE_MOCK_CLINICO=true   (en .env)
export const USE_MOCK_CLINICO = process.env.EXPO_PUBLIC_USE_MOCK_CLINICO === 'true';
