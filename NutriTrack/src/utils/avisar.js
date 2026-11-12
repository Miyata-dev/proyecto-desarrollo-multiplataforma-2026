import { Alert, Platform } from 'react-native';

// Alert.alert no hace nada en web (react-native-web), por eso los errores quedaban invisibles en el navegador.
// En web usa el aviso nativo del navegador; en el celular, la alerta normal.
export function avisar(titulo, mensaje) {
  if (Platform.OS === 'web') {
    window.alert(mensaje ? `${titulo}\n\n${mensaje}` : titulo);
  } else {
    Alert.alert(titulo, mensaje);
  }
}
