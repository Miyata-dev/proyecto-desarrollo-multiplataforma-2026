import { Platform } from 'react-native'

const ENV_URL = process.env.EXPO_PUBLIC_API_URL

const FALLBACK = Platform.select({
  android: 'http://10.0.2.2:3000/api/v1',
  ios: 'http://localhost:3000/api/v1',
  web: 'http://localhost:3000/api/v1',
  default: 'http://localhost:3000/api/v1',
})
// usar la api local, TODO: moverlo a la nube
export const API_URL = "http://localhost:3000/api/v1";
console.log('API_URL configurada:', process.env.EXPO_PUBLIC_API_URL);
export const USE_MOCK = false