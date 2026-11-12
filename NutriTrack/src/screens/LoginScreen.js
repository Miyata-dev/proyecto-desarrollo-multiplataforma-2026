import React, { useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TextInput,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { authService } from '../services/authService';
import { KEYS } from "../constants/localStorage/keys"
import { avisar } from '../utils/avisar';

export default function LoginScreen({ onLoginSuccess }) {
  const [isRegistering, setIsRegistering] = useState(false);
  const [nombre, setNombre] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  // Validación estricta de correo electrónico
  const validarEmail = (correo) => {
    const regexEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return regexEmail.test(correo.trim());
  };

  const handleSubmit = async () => {
    const emailLimpio = email.trim();

    // 1. Validaciones básicas
    if (!emailLimpio || !password) {
      avisar('Campos incompletos', 'Por favor llena todos los campos.');
      return;
    }

    if (!validarEmail(emailLimpio)) {
      avisar('Correo inválido', 'Por favor ingresa un correo electrónico válido (ejemplo: usuario@correo.com).');
      return;
    }

    if (password.length < 8) {
      avisar('Contraseña débil', 'La contraseña debe tener al menos 8 caracteres.');
      return;
    }

    if (isRegistering && !nombre.trim()) {
      avisar('Nombre requerido', 'Por favor ingresa tu nombre completo.');
      return;
    }

    // 2. Ejecutar petición al servicio
    try {
      setLoading(true);
      let response;

      if (isRegistering) {
        response = await authService.register(nombre, emailLimpio, password);
        avisar('Registro exitoso', `¡Cuenta creada para ${response.user.nombre}!`);
      } else {
        response = await authService.login(emailLimpio, password);
      }

      if (Platform.OS === 'web' && typeof localStorage !== 'undefined') {
        localStorage.setItem(KEYS.TOKEN, response.token);
      }

      if (onLoginSuccess) {
        onLoginSuccess(response.user, response.token);
      }
    } catch (error) {
      avisar('Error de autenticación', error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
    >
      <View style={styles.card}>
        <Text style={styles.title}>NutriTrack</Text>
        <Text style={styles.subtitle}>
          {isRegistering ? 'Crea tu cuenta de salud' : 'Inicia sesión con tu cuenta'}
        </Text>

        {isRegistering && (
          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Nombre completo</Text>
            <TextInput
              style={styles.input}
              placeholder="Ej: Juan Pérez"
              value={nombre}
              onChangeText={setNombre}
            />
          </View>
        )}

        <View style={styles.fieldGroup}>
          <Text style={styles.label}>Correo electrónico</Text>
          <TextInput
            style={styles.input}
            placeholder="ejemplo@correo.com"
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            value={email}
            onChangeText={setEmail}
          />
        </View>

        <View style={styles.fieldGroup}>
          <Text style={styles.label}>Contraseña</Text>
          <TextInput
            style={styles.input}
            placeholder="Mínimo 8 caracteres"
            secureTextEntry
            value={password}
            onChangeText={setPassword}
          />
        </View>

        <TouchableOpacity
          style={[styles.button, loading && { opacity: 0.7 }]}
          onPress={handleSubmit}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.buttonText}>
              {isRegistering ? 'Crear Cuenta' : 'Entrar'}
            </Text>
          )}
        </TouchableOpacity>

        {/* Botón para alternar entre Login y Registro */}
        <TouchableOpacity
          style={styles.switchModeBtn}
          onPress={() => {
            setIsRegistering(!isRegistering);
            setPassword('');
          }}
        >
          <Text style={styles.switchModeText}>
            {isRegistering
              ? '¿Ya tienes cuenta? Inicia sesión aquí'
              : '¿No tienes cuenta? Regístrate aquí'}
          </Text>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F9FA',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  card: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: '#FFFFFF',
    padding: 28,
    borderRadius: 16,
    elevation: 4,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 10,
  },
  title: {
    fontSize: 30,
    fontWeight: 'bold',
    color: '#2E7D32',
    textAlign: 'center',
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 15,
    color: '#6C757D',
    textAlign: 'center',
    marginBottom: 24,
  },
  fieldGroup: {
    marginBottom: 16,
  },
  label: {
    fontSize: 14,
    color: '#343A40',
    fontWeight: '600',
    marginBottom: 6,
  },
  input: {
    borderWidth: 1,
    borderColor: '#CED4DA',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    backgroundColor: '#FAFAFA',
  },
  button: {
    backgroundColor: '#2E7D32',
    padding: 14,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 8,
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
  switchModeBtn: {
    marginTop: 18,
    alignItems: 'center',
  },
  switchModeText: {
    color: '#2E7D32',
    fontSize: 14,
    fontWeight: '600',
  },
});