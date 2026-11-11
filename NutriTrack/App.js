import React, { useCallback, useEffect, useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import { Alert, Platform, SafeAreaView, StyleSheet } from 'react-native';
import LoginScreen from './src/screens/LoginScreen';
import HomeScreen from './src/screens/Homescreen';
import ScannerScreen from './src/screens/ScannerScreen';
import NutricionistaScreen from './src/screens/NutricionistaScreen';
import { getDb } from './src/db/database';
import {
  registrarConsumo,
  obtenerResumenHoy,
  contarPendientes,
} from './src/repositories/nutricionRepository';

const STATS_VACIAS = { calorias: 0, proteinas: 0, carbos: 0, grasas: 0, historial: [] };

export default function App() {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null); // en memoria; pendiente: SecureStore/Keychain (RNF-02)
  const [currentScreen, setCurrentScreen] = useState('login'); // 'login' | 'home' | 'scanner' | 'clinico'
  const [dailyStats, setDailyStats] = useState(STATS_VACIAS);
  const [pendientes, setPendientes] = useState(0);

  // Abre/migra SQLite al arrancar para que el primer escaneo no pague ese costo.
  useEffect(() => {
    if (Platform.OS === 'web') return; // en web no hay SQLite local (el panel clínico usa la API)
    getDb().catch(() => Alert.alert('Error', 'No se pudo abrir la base de datos local.'));
  }, []);

  // Lee desde SQLite (fuente de verdad en modo offline-first).
  const refrescarDesdeDb = useCallback(async (usuarioId) => {
    const [resumen, n] = await Promise.all([obtenerResumenHoy(usuarioId), contarPendientes(usuarioId)]);
    setDailyStats(resumen);
    setPendientes(n);
  }, []);

  const handleLoginSuccess = async (userData, jwt) => {
    setUser(userData);
    setToken(jwt);
    // El rol viene del JWT: los nutricionistas van al panel clínico, los usuarios a la app de registro.
    if (userData.rol === 'nutricionista') {
      setCurrentScreen('clinico');
      return;
    }
    setCurrentScreen('home');
    try {
      await refrescarDesdeDb(userData.id);
    } catch {
      Alert.alert('Error', 'No se pudo cargar tu historial local.');
    }
  };

  const handleLogout = () => {
    setUser(null);
    setToken(null);
    setCurrentScreen('login');
    setDailyStats(STATS_VACIAS);
    setPendientes(0);
  };

  // Se guarda SIEMPRE en SQLite, haya o no red (HU-04). Queda marcado como no sincronizado.
  const handleAgregarAlimento = async (alimento, cantidad = 1) => {
    await registrarConsumo({ usuarioId: user.id, alimento, cantidad });
    await refrescarDesdeDb(user.id);
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="auto" />

      {currentScreen === 'login' && <LoginScreen onLoginSuccess={handleLoginSuccess} />}

      {currentScreen === 'home' && (
        <HomeScreen
          user={user}
          stats={dailyStats}
          pendientes={pendientes}
          onAbrirEscaner={() => setCurrentScreen('scanner')}
          onLogout={handleLogout}
        />
      )}

      {currentScreen === 'clinico' && (
        <NutricionistaScreen user={user} token={token} onLogout={handleLogout} />
      )}

      {currentScreen === 'scanner' && (
        <ScannerScreen
          onAgregarAlimento={handleAgregarAlimento}
          onVolver={() => setCurrentScreen('home')}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8F9FA' },
});
