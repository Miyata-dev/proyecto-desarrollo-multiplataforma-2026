import React, { useCallback, useEffect, useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import { ActivityIndicator, Alert, Platform, SafeAreaView, StyleSheet } from 'react-native';

import LoginScreen from './src/screens/LoginScreen';
import HomeScreen from './src/screens/Homescreen';
import ScannerScreen from './src/screens/ScannerScreen';
import PanelClinicoScreen from './src/screens/PanelClinicoScreen';
import NutricionistaScreen from './src/screens/NutricionistaScreen';
import { AlimentosProvider } from './src/context/AlimentosContext';
import { getDb } from './src/db/database';
import { registrarConsumo, obtenerResumenHoy } from './src/repositories/nutricionRepository';
import { sincronizarCatalogo } from './src/services/catalogoService';
import { useSincronizacion } from './src/hooks/useSincronizacion';
import { guardarSesion, leerSesion, borrarSesion } from './src/services/sesionSegura';
import {
  registrarSyncSegundoPlano,
  cancelarSyncSegundoPlano,
  probarSegundoPlano,
} from './src/services/segundoPlano';
import BannerInstalarPwa from './src/components/pwa/BannerInstalarPwa';

const STATS_VACIAS = { calorias: 0, proteinas: 0, carbos: 0, grasas: 0, historial: [] };
const ES_WEB = Platform.OS === 'web'; // en web el almacenamiento local es IndexedDB (ver nutricionRepository.web.js)

export default function App() {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null); // también se guarda cifrado (Keystore/Keychain) para el segundo plano
  const [restaurando, setRestaurando] = useState(true); // buscando una sesión guardada al abrir la app
  const [currentScreen, setCurrentScreen] = useState('login'); // 'login' | 'home' | 'scanner' | 'panel' | 'clinico'
  const [dailyStats, setDailyStats] = useState(STATS_VACIAS);

  // Sincronización automática de los registros offline con la API (solo app móvil, rol usuario).
  const sync = useSincronizacion({
    token,
    usuarioId: user?.id,
    activo: Boolean(user) && user.rol !== 'nutricionista',
  });

  // Abre/migra SQLite al arrancar para que el primer escaneo no pague ese costo.
  useEffect(() => {
    if (ES_WEB) return; // en web se abre IndexedDB al primer uso
    getDb().catch(() => Alert.alert('Error', 'No se pudo abrir la base de datos local.'));
  }, []);

  // Lee desde SQLite (fuente de verdad en modo offline-first).
  const refrescarDesdeDb = useCallback(async (usuarioId) => {
    setDailyStats(await obtenerResumenHoy(usuarioId));
  }, []);

  const handleLoginSuccess = async (userData, jwt) => {
    setUser(userData);
    setToken(jwt);

    // El rol viene de la API: los nutricionistas van al panel clínico, los usuarios a la app de registro.
    if (userData.rol === 'nutricionista') {
      setCurrentScreen('clinico');
      return;
    }
    setCurrentScreen('home');

    // Guarda la sesión (cifrada en el celular) y programa la sincronización en segundo plano (solo app móvil).
    guardarSesion({ token: jwt, user: userData })
      .then(() => registrarSyncSegundoPlano())
      .catch(() => {});

    // Actualiza el catálogo local desde la API en segundo plano; si falla (sin red) se usa el catálogo guardado.
    sincronizarCatalogo(jwt).catch(() => {});
    try {
      await refrescarDesdeDb(userData.id);
    } catch {
      Alert.alert('Error', 'No se pudo cargar tu historial local.');
    }
  };

  const handleLogout = () => {
    borrarSesion();
    cancelarSyncSegundoPlano();
    setUser(null);
    setToken(null);
    setCurrentScreen('login');
    setDailyStats(STATS_VACIAS);
  };

  // Al abrir la app: si hay una sesión guardada, entra directo, aunque no haya internet.
  // Offline-first: NO se exige token vigente para usar la app (sin red no se podría iniciar sesión).
  // Si el token venció, todo se guarda en el equipo y se envía cuando el usuario vuelva a iniciar sesión.
  useEffect(() => {
    let vigente = true;
    (async () => {
      try {
        const sesion = await leerSesion();
        if (!vigente || !sesion) return;
        await handleLoginSuccess(sesion.user, sesion.token);
      } catch {
        // si algo falla se muestra el login normal
      } finally {
        if (vigente) setRestaurando(false);
      }
    })();
    return () => { vigente = false; };
  }, []);

  // Se guarda SIEMPRE localmente (SQLite en móvil, IndexedDB en PWA web) y luego se sincroniza (HU-04).
  const handleAgregarAlimento = async (alimento, cantidad = 1) => {
    await registrarConsumo({ usuarioId: user.id, alimento, cantidad });
    await refrescarDesdeDb(user.id);
    sync.notificarCambioLocal().catch(() => {}); // intenta enviarlo ya, sin hacer esperar al usuario
  };

  if (restaurando) {
    return (
      <SafeAreaView style={[styles.container, styles.centrado]}>
        <ActivityIndicator size="large" color="#2E7D32" />
      </SafeAreaView>
    );
  }

  return (
    <AlimentosProvider>
      <SafeAreaView style={styles.container}>
        <StatusBar style="auto" />
        <BannerInstalarPwa />

        {currentScreen === 'login' && (
          <LoginScreen onLoginSuccess={handleLoginSuccess} />
        )}

        {currentScreen === 'home' && (
          <HomeScreen
            user={user}
            stats={dailyStats}
            syncTexto={sync.texto}
            onSincronizar={sync.sincronizarAhora}
            onProbarSegundoPlano={
              __DEV__ && !ES_WEB
                ? async () => {
                    await probarSegundoPlano();
                    await sync.refrescar();
                  }
                : undefined
            }
            onAbrirEscaner={() => setCurrentScreen('scanner')}
            onAbrirPanel={() => setCurrentScreen('panel')}
            onLogout={handleLogout}
          />
        )}

        {currentScreen === 'clinico' && (
          <NutricionistaScreen user={user} token={token} onLogout={handleLogout} />
        )}

        {currentScreen === 'scanner' && (
          <ScannerScreen
            token={token}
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
  centrado: {
    justifyContent: 'center',
    alignItems: 'center',
  },
});
