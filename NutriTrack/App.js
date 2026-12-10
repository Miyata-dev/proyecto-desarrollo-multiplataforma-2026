import React, { useCallback, useEffect, useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import {
  ActivityIndicator,
  Alert,
  Platform,
  SafeAreaView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import LoginScreen from './src/screens/LoginScreen';
import HomeScreen from './src/screens/Homescreen';
import ScannerScreen from './src/screens/ScannerScreen';
import PanelClinicoScreen from './src/screens/PanelClinicoScreen';
import NutricionistaScreen from './src/screens/NutricionistaScreen';
import CrearPlanScreen from './src/screens/CrearPlanScreen';
import MiPlanScreen from './src/screens/MiPlanScreen';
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
import { avisar } from './src/utils/avisar';

const STATS_VACIAS = { calorias: 0, proteinas: 0, carbos: 0, grasas: 0, historial: [] };
const ES_WEB = Platform.OS === 'web';

export default function App() {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [restaurando, setRestaurando] = useState(true);
  const [currentScreen, setCurrentScreen] = useState('login'); // 'login' | 'home' | 'scanner' | 'panel' | 'clinico' | 'mi-plan'
  const [clinicoTab, setClinicoTab] = useState('seguimiento'); // 'seguimiento' | 'crear-plan'
  const [dailyStats, setDailyStats] = useState(STATS_VACIAS);

  const sync = useSincronizacion({
    token,
    usuarioId: user?.id,
    activo: Boolean(user) && user.rol !== 'nutricionista',
  });

  useEffect(() => {
    if (ES_WEB) return;
    getDb().catch(() => Alert.alert('Error', 'No se pudo abrir la base de datos local.'));
  }, []);

  const refrescarDesdeDb = useCallback(async (usuarioId) => {
    setDailyStats(await obtenerResumenHoy(usuarioId));
  }, []);

  const handleLoginSuccess = async (userData, jwt) => {
    setUser(userData);
    setToken(jwt);

    if (userData.rol === 'nutricionista') {
      setClinicoTab('seguimiento');
      setCurrentScreen('clinico');
      return;
    }
    setCurrentScreen('home');

    guardarSesion({ token: jwt, user: userData })
      .then(() => registrarSyncSegundoPlano())
      .catch(() => { });

    sincronizarCatalogo(jwt).catch(() => { });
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

  useEffect(() => {
    let vigente = true;
    (async () => {
      try {
        const sesion = await leerSesion();
        if (!vigente || !sesion) return;
        await handleLoginSuccess(sesion.user, sesion.token);
      } catch {
        // muestra login normal
      } finally {
        if (vigente) setRestaurando(false);
      }
    })();
    return () => {
      vigente = false;
    };
  }, []);

  const handleAgregarAlimento = async (alimento, cantidad = 1) => {
    await registrarConsumo({ usuarioId: user.id, alimento, cantidad });
    await refrescarDesdeDb(user.id);
    sync.notificarCambioLocal().catch(() => { });
  };

  // Registra de una vez todos los alimentos de un tiempo de comida del plan nutricional
  const handleRegistrarComidaDelPlan = async (items) => {
    for (const det of items) {
      await registrarConsumo({
        usuarioId: user.id,
        alimento: det.alimento,
        cantidad: det.cantidad,
      });
    }
    await refrescarDesdeDb(user.id);
    sync.notificarCambioLocal().catch(() => { });
    avisar('Comida registrada', 'Se agregaron los alimentos del plan a tu resumen de hoy.');
    setCurrentScreen('home');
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

        {currentScreen === 'login' && <LoginScreen onLoginSuccess={handleLoginSuccess} />}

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
            onAbrirMiPlan={() => setCurrentScreen('mi-plan')}
            onAbrirPanel={() => setCurrentScreen('panel')}
            onLogout={handleLogout}
          />
        )}

        {currentScreen === 'mi-plan' && (
          <MiPlanScreen
            usuarioId={user?.id}
            onVolver={() => setCurrentScreen('home')}
            onRegistrarComidaEnDia={handleRegistrarComidaDelPlan}
          />
        )}

        {currentScreen === 'clinico' && (
          <View style={{ flex: 1 }}>
            <View style={styles.nutriNavBar}>
              <TouchableOpacity
                style={[
                  styles.nutriTab,
                  clinicoTab === 'seguimiento' && styles.nutriTabActive,
                ]}
                onPress={() => setClinicoTab('seguimiento')}
              >
                <Text
                  style={[
                    styles.nutriTabText,
                    clinicoTab === 'seguimiento' && styles.nutriTabTextActive,
                  ]}
                >
                  📊 Seguimiento de Pacientes
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.nutriTab,
                  clinicoTab === 'crear-plan' && styles.nutriTabActive,
                ]}
                onPress={() => setClinicoTab('crear-plan')}
              >
                <Text
                  style={[
                    styles.nutriTabText,
                    clinicoTab === 'crear-plan' && styles.nutriTabTextActive,
                  ]}
                >
                  📝 Enviar Plan Nutricional
                </Text>
              </TouchableOpacity>
            </View>

            {clinicoTab === 'seguimiento' ? (
              <NutricionistaScreen user={user} token={token} onLogout={handleLogout} />
            ) : (
              <CrearPlanScreen onPlanEnviado={() => setClinicoTab('seguimiento')} />
            )}
          </View>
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
  nutriNavBar: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    paddingHorizontal: 16,
    paddingVertical: 10,
    gap: 10,
  },
  nutriTab: {
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 8,
    backgroundColor: '#F1F5F9',
  },
  nutriTabActive: {
    backgroundColor: '#2E7D32',
  },
  nutriTabText: {
    fontWeight: '600',
    color: '#334155',
    fontSize: 14,
  },
  nutriTabTextActive: {
    color: '#FFFFFF',
  },
});