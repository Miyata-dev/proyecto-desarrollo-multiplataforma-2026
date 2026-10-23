import React, { useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaView, StyleSheet } from 'react-native';

import LoginScreen from './src/screens/LoginScreen';
import HomeScreen from './src/screens/Homescreen';// Asegúrate de que el nombre del archivo coincida (HomeScreen o Homescreen)
import ScannerScreen from './src/screens/ScannerScreen';
import PanelClinicoScreen from './src/screens/PanelClinicoScreen';
import { AlimentosProvider } from "./src/context/AlimentosContext"

export default function App() {
  const [user, setUser] = useState({ nombre: 'Isidora' });
  const [currentScreen, setCurrentScreen] = useState('home'); // Arrancamos en la app móvil normal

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
    <AlimentosProvider>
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
            onAbrirPanel={() => setCurrentScreen('panel')} /* <-- NUEVA RUTA */
            onLogout={handleLogout}
          />
        )}

        {currentScreen === 'scanner' && (
          <ScannerScreen
            onAgregarAlimento={handleAgregarAlimento}
            onVolver={() => setCurrentScreen('home')}
          />
        )}

        {currentScreen === 'panel' && (
          <PanelClinicoScreen onVolverApp={() => setCurrentScreen('home')} />
        )}
      </SafeAreaView>
    </AlimentosProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F9FA',
  },
});