import React, { useState, useEffect } from 'react';
import {
  StyleSheet, Text, View, TextInput, TouchableOpacity, FlatList, Alert, Platform
} from 'react-native';
// CU-01 Precondiciones: Importamos la cámara y los permisos
import { CameraView, useCameraPermissions } from 'expo-camera';
import { AlimentoService } from '../services/alimentos';

const ALIMENTOS_MOCK = [
  // Productos originales
  { id: '1', codigo: '7801234567890', nombre: 'Avena Instantánea (100g)', calorias: 389, proteinas: 16.9, carbos: 66.3, grasas: 6.9 },
  { id: '2', codigo: '7809876543210', nombre: 'Pechuga de Pollo cocida (150g)', calorias: 247, proteinas: 46.5, carbos: 0.0, grasas: 5.4 },
  { id: '3', codigo: '7801112223334', nombre: 'Manzana (1 unidad)', calorias: 95, proteinas: 0.5, carbos: 25.0, grasas: 0.3 },
  { id: '4', codigo: '7804445556667', nombre: 'Arroz Blanco cocido (200g)', calorias: 260, proteinas: 5.4, carbos: 56.4, grasas: 0.6 },
  { id: '5', codigo: '7807778889991', nombre: 'Huevo duro (2 unidades)', calorias: 155, proteinas: 12.6, carbos: 1.1, grasas: 10.6 },
  { id: '6', codigo: '7800001112223', nombre: 'Yogur Griego Natural (150g)', calorias: 145, proteinas: 15.0, carbos: 6.0, grasas: 6.0 },
  // Productos nuevos agregados
  { id: '7', codigo: '7801231231231', nombre: 'Plátano (1 unidad)', calorias: 105, proteinas: 1.3, carbos: 27.0, grasas: 0.3 },
  { id: '8', codigo: '7804564564564', nombre: 'Pan Integral (2 rebanadas)', calorias: 140, proteinas: 6.0, carbos: 24.0, grasas: 2.0 },
  { id: '9', codigo: '7807897897897', nombre: 'Leche Descremada (200ml)', calorias: 70, proteinas: 6.8, carbos: 10.0, grasas: 0.2 },
  { id: '10', codigo: '7803213213213', nombre: 'Almendras (30g)', calorias: 170, proteinas: 6.0, carbos: 6.0, grasas: 15.0 },
  { id: '11', codigo: '7806546546546', nombre: 'Atún en Agua (1 lata)', calorias: 110, proteinas: 24.0, carbos: 0.0, grasas: 1.0 },
  { id: '12', codigo: '7809871236540', nombre: 'Palta Hass (1/2 unidad)', calorias: 160, proteinas: 2.0, carbos: 8.5, grasas: 14.7 }
];

export default function ScannerScreen({ onAgregarAlimento, onVolver }) {
  const [codigoInput, setCodigoInput] = useState('');
  const [busqueda, setBusqueda] = useState('');
  // Estados para la cámara
  const [permisoCamara, pedirPermiso] = useCameraPermissions();
  const [escaneando, setEscaneando] = useState(false);
  const [bloquearEscaneo, setBloquearEscaneo] = useState(false);

  useEffect(() => {
    const getAlimentos = async () => {
      const token = typeof localStorage !== 'undefined' ? localStorage.getItem('token') : null;
      const alimentos = await AlimentoService.getAlimentos(token);
    }

    getAlimentos();
  }, []);

  // CU-01 (Pasos 1 y 2): Activar cámara y pedir permisos
  const iniciarCamara = async () => {
    if (!permisoCamara?.granted) {
      const { granted } = await pedirPermiso();
      if (!granted) {
        Alert.alert('Permiso denegado', 'Necesitamos acceso a la cámara para escanear códigos de barras.');
        return;
      }
    }
    setEscaneando(true);
    setBloquearEscaneo(false);
  };

  // CU-01 (Pasos 3 y 4): El módulo óptico detecta el código
  const manejarCodigoEscaneado = ({ type, data }) => {
    setBloquearEscaneo(true); // Evita que lea 100 veces el mismo código en 1 segundo
    setEscaneando(false);     // Apaga la cámara

    // CU-01 (Pasos 5 y 6): Consulta a BD Local (simulado con el array)
    const encontrado = ALIMENTOS_MOCK.find((a) => a.codigo === data);

    if (encontrado) {
      // CU-01 (Paso 7): Despliega vista previa
      confirmarRegistro(encontrado, 'Escáner Óptico');
    } else {
      // CU-01 Flujo Alternativo A2: Producto no encontrado localmente
      if (Platform.OS === 'web') {
        window.confirm(`El código ${data} no está en la BD. Ingresa los datos manualmente.`);
        setCodigoInput(data);
      } else {
        Alert.alert(
          'Alimento no encontrado',
          `El código ${data} no está en la base de datos local. ¿Deseas ingresarlo manualmente?`,
          [
            { text: 'Cancelar', style: 'cancel', onPress: () => setBloquearEscaneo(false) },
            { text: 'Ingreso Manual', onPress: () => setCodigoInput(data) } // Redirige a HU-03
          ]
        );
      }
    }
  };

  // Buscar por código manual (Flujo Alternativo A1 / HU-03)
  const buscarPorCodigoManual = () => {
    if (!codigoInput.trim()) return;
    const encontrado = ALIMENTOS_MOCK.find((a) => a.codigo === codigoInput.trim());
    if (encontrado) {
      confirmarRegistro(encontrado, 'Ingreso Manual');
      setCodigoInput('');
    } else {
      Alert.alert('No encontrado', 'No se encontró un alimento con ese código.');
    }
  };

  // CU-01 (Pasos 8 y 9): Confirmar y guardar el registro (enviándolo a App.js)
  const confirmarRegistro = (alimento, origen) => {
    if (Platform.OS === 'web') {
      const confirmar = window.confirm(`¿Registrar "${alimento.nombre}" (${alimento.calorias} kcal)?\nOrigen: ${origen}`);
      if (confirmar) {
        onAgregarAlimento(alimento);
        onVolver();
      } else {
        setBloquearEscaneo(false);
      }
    } else {
      Alert.alert(
        'Alimento detectado',
        `¿Deseas registrar "${alimento.nombre}" (${alimento.calorias} kcal)?\nOrigen: ${origen}`,
        [
          { text: 'Cancelar', style: 'cancel', onPress: () => setBloquearEscaneo(false) },
          { text: 'Agregar', onPress: () => { onAgregarAlimento(alimento); onVolver(); } },
        ]
      );
    }
  };

  const alimentosFiltrados = ALIMENTOS_MOCK.filter((a) =>
    a.nombre.toLowerCase().includes(busqueda.toLowerCase())
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={onVolver}>
          <Text style={styles.backBtnText}>← Volver</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Registrar Alimento</Text>
      </View>

      <View style={styles.content}>
        {/* Renderizado Condicional de la Cámara */}
        {escaneando ? (
          <View style={styles.cameraContainer}>
            <CameraView
              style={StyleSheet.absoluteFillObject}
              onBarcodeScanned={bloquearEscaneo ? undefined : manejarCodigoEscaneado}
              barcodeScannerSettings={{ barcodeTypes: ["ean13", "ean8", "upc_a", "upc_e", "qr"] }}
            />
            <TouchableOpacity style={styles.cancelScanBtn} onPress={() => setEscaneando(false)}>
              <Text style={styles.cancelScanText}>Cancelar Escáner</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.cameraBox}>
            <Text style={styles.cameraIcon}>📷</Text>
            <Text style={styles.cameraLabel}>Visor de Código de Barras (RF-02)</Text>
            <TouchableOpacity style={styles.scanBtn} onPress={iniciarCamara}>
              <Text style={styles.scanBtnText}>Activar Cámara</Text>
            </TouchableOpacity>
          </View>
        )}

        <Text style={styles.sectionTitle}>Entrada manual de código (Plan de contingencia)</Text>
        <View style={styles.manualRow}>
          <TextInput
            style={styles.manualInput}
            placeholder="Ej: 7801234567890"
            keyboardType="numeric"
            value={codigoInput}
            onChangeText={setCodigoInput}
          />
          <TouchableOpacity style={styles.searchCodeBtn} onPress={buscarPorCodigoManual}>
            <Text style={styles.searchCodeBtnText}>Buscar</Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.sectionTitle}>O seleccionar de lista frecuente</Text>
        <TextInput
          style={styles.searchInput}
          placeholder="Buscar por nombre (ej: avena, huevo...)"
          value={busqueda}
          onChangeText={setBusqueda}
        />

        <FlatList
          data={alimentosFiltrados}
          keyExtractor={(item) => item.id}
          style={styles.list}
          renderItem={({ item }) => (
            <TouchableOpacity style={styles.foodCard} onPress={() => confirmarRegistro(item, 'Catálogo Manual')}>
              <View>
                <Text style={styles.foodName}>{item.nombre}</Text>
                <Text style={styles.foodDetails}>P: {item.proteinas}g | C: {item.carbos}g | G: {item.grasas}g</Text>
              </View>
              <Text style={styles.foodCalories}>{item.calorias} kcal</Text>
            </TouchableOpacity>
          )}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8F9FA' },
  header: { flexDirection: 'row', alignItems: 'center', padding: 16, backgroundColor: '#FFFFFF', borderBottomWidth: 1, borderBottomColor: '#E9ECEF' },
  backBtn: { padding: 8, marginRight: 12 },
  backBtnText: { color: '#2E7D32', fontWeight: 'bold', fontSize: 16 },
  headerTitle: { fontSize: 20, fontWeight: 'bold', color: '#212529' },
  content: { flex: 1, padding: 16, maxWidth: 600, width: '100%', alignSelf: 'center' },

  cameraContainer: { height: 220, borderRadius: 12, overflow: 'hidden', marginBottom: 20, position: 'relative', backgroundColor: '#000' },
  cancelScanBtn: { position: 'absolute', bottom: 15, alignSelf: 'center', backgroundColor: 'rgba(255,59,48,0.8)', paddingVertical: 8, paddingHorizontal: 16, borderRadius: 8 },
  cancelScanText: { color: '#FFF', fontWeight: 'bold' },

  cameraBox: { backgroundColor: '#212529', borderRadius: 12, padding: 20, alignItems: 'center', marginBottom: 20 },
  cameraIcon: { fontSize: 40, marginBottom: 6 },
  cameraLabel: { color: '#CED4DA', fontSize: 14, marginBottom: 12 },
  scanBtn: { backgroundColor: '#2E7D32', paddingVertical: 10, paddingHorizontal: 20, borderRadius: 8 },
  scanBtnText: { color: '#FFFFFF', fontWeight: 'bold', fontSize: 14 },
  sectionTitle: { fontSize: 15, fontWeight: 'bold', color: '#495057', marginBottom: 8 },
  manualRow: { flexDirection: 'row', gap: 8, marginBottom: 20 },
  manualInput: { flex: 1, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#CED4DA', borderRadius: 8, paddingHorizontal: 12, fontSize: 15 },
  searchCodeBtn: { backgroundColor: '#495057', paddingVertical: 12, paddingHorizontal: 16, borderRadius: 8, justifyContent: 'center' },
  searchCodeBtnText: { color: '#FFFFFF', fontWeight: 'bold' },
  searchInput: { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#CED4DA', borderRadius: 8, paddingHorizontal: 12, paddingVertical: 10, fontSize: 15, marginBottom: 12 },
  list: { flex: 1 },
  foodCard: { backgroundColor: '#FFFFFF', padding: 14, borderRadius: 10, marginBottom: 8, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderWidth: 1, borderColor: '#E9ECEF' },
  foodName: { fontSize: 15, fontWeight: 'bold', color: '#212529' },
  foodDetails: { fontSize: 12, color: '#6C757D', marginTop: 4 },
  foodCalories: { fontSize: 16, fontWeight: 'bold', color: '#2E7D32' },
});