import { Platform } from 'react-native'

const LAN_IP = '192.168.1.4'

export const API_URL = Platform.select({
  // Emulador Android: 10.0.2.2 apunta al localhost de tu PC
  android: 'http://10.0.2.2:3000/api/v1',
  // iOS simulator y web: localhost funciona
  ios: 'http://localhost:3000/api/v1',
  web: 'http://localhost:3000/api/v1',
  default: `http://${LAN_IP}:3000/api/v1`,
})

export const USE_MOCK = false