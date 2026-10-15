import React, { useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaView, StyleSheet } from 'react-native';
import LoginScreen from './src/screens/LoginScreen';
import HomeScreen from './src/screens/Homescreen';
import ScannerScreen from './src/screens/ScannerScreen';

export default function App() {
  const [user, setUser] = useState({ nombre: 'Isidora' });
  const [currentScreen, setCurrentScreen] = useState('home'); // 'login' | 'home' | 'scanner'

  // Estado diario de nutrición
  const [dailyStats, setDailyStats] = useState({
    calorias: 0,
    proteinas: 0,
    carbos: 0,
    grasas: 0,
    historial: [],
  });

  const handleLoginSuccess = (userData) => {
    setUser(userData);
    setCurrentScreen('home');
  };

  const handleLogout = () => {
    setUser(null);
    setCurrentScreen('login');
    // Reiniciar estadísticas al salir
    setDailyStats({
      calorias: 0,
      proteinas: 0,
      carbos: 0,
      grasas: 0,
      historial: [],
    });
  };

  const handleAgregarAlimento = (alimento) => {
    setDailyStats((prev) => ({
      calorias: prev.calorias + alimento.calorias,
      proteinas: prev.proteinas + alimento.proteinas,
      carbos: prev.carbos + alimento.carbos,
      grasas: prev.grasas + alimento.grasas,
      historial: [alimento, ...prev.historial],
    }));
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="auto" />

      {currentScreen === 'login' && (
        <LoginScreen onLoginSuccess={handleLoginSuccess} />
      )}

      {currentScreen === 'home' && (
        <HomeScreen
          user={user}
          stats={dailyStats}
          onAbrirEscaner={() => setCurrentScreen('scanner')}
          onLogout={handleLogout}
        />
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
  container: {
    flex: 1,
    backgroundColor: '#F8F9FA',
  },
});