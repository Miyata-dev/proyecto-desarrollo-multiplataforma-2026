import React, { useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TextInput,
  TouchableOpacity,
  FlatList,
  Alert,
  Platform
} from 'react-native';

// Simula la API de productos
const ALIMENTOS_MOCK = [
  { id: '1', codigo: '7801234567890', nombre: 'Avena Instantánea (100g)', calorias: 389, proteinas: 16.9, carbos: 66.3, grasas: 6.9 },
  { id: '2', codigo: '7809876543210', nombre: 'Pechuga de Pollo cocida (150g)', calorias: 247, proteinas: 46.5, carbos: 0.0, grasas: 5.4 },
  { id: '3', codigo: '7801112223334', nombre: 'Manzana (1 unidad)', calorias: 95, proteinas: 0.5, carbos: 25.0, grasas: 0.3 },
  { id: '4', codigo: '7804445556667', nombre: 'Arroz Blanco cocido (200g)', calorias: 260, proteinas: 5.4, carbos: 56.4, grasas: 0.6 },
  { id: '5', codigo: '7807778889991', nombre: 'Huevo duro (2 unidades)', calorias: 155, proteinas: 12.6, carbos: 1.1, grasas: 10.6 },
  { id: '6', codigo: '7800001112223', nombre: 'Yogur Griego Natural (150g)', calorias: 145, proteinas: 15.0, carbos: 6.0, grasas: 6.0 },
];

export default function ScannerScreen({ onAgregarAlimento, onVolver }) {
  const [codigoInput, setCodigoInput] = useState('');
  const [busqueda, setBusqueda] = useState('');

  // Simulación de escaneo por cámara: selecciona un código al azar
  const simularEscaneoCamara = () => {
    const itemAleatorio = ALIMENTOS_MOCK[Math.floor(Math.random() * ALIMENTOS_MOCK.length)];
    confirmarRegistro(itemAleatorio, 'Escáner de Cámara');
  };

  // Buscar por código de barras ingresado manualmente (Mitigación R-02)
  const buscarPorCodigoManual = () => {
    if (!codigoInput.trim()) {
      Alert.alert('Código vacío', 'Ingresa un código de barras para buscar.');
      return;
    }
    const encontrado = ALIMENTOS_MOCK.find((a) => a.codigo === codigoInput.trim());
    if (encontrado) {
      confirmarRegistro(encontrado, 'Código de Barras');
      setCodigoInput('');
    } else {
      Alert.alert('No encontrado', 'No se encontró un alimento con ese código de barras en el catálogo.');
    }
  };

  const confirmarRegistro = (alimento, origen) => {
    if (Platform.OS === 'web') {
      // Alerta compatible con navegadores web (Safari/Chrome)
      const confirmar = window.confirm(`¿Deseas registrar "${alimento.nombre}" (${alimento.calorias} kcal)?\nOrigen: ${origen}`);
      if (confirmar) {
        onAgregarAlimento(alimento);
        onVolver();
      }
    } else {
      // Alerta nativa para dispositivos móviles (iOS/Android)
      Alert.alert(
        'Alimento detectado',
        `¿Deseas registrar "${alimento.nombre}" (${alimento.calorias} kcal)?\nOrigen: ${origen}`,
        [
          { text: 'Cancelar', style: 'cancel' },
          {
            text: 'Agregar',
            onPress: () => {
              onAgregarAlimento(alimento);
              onVolver();
            },
          },
        ]
      );
    }
  };
  

  // Filtrado de lista por nombre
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
        {/* Simulación del visor de la cámara */}
        <View style={styles.cameraBox}>
          <Text style={styles.cameraIcon}>📷</Text>
          <Text style={styles.cameraLabel}>Visor de Código de Barras (RF-02)</Text>
          <TouchableOpacity style={styles.scanBtn} onPress={simularEscaneoCamara}>
            <Text style={styles.scanBtnText}>Simular Detección de Código</Text>
          </TouchableOpacity>
        </View>

        {/* Ingreso manual (Mitigación de fallo de lectura R-02) */}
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

        {/* Catálogo de búsqueda directa */}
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
            <TouchableOpacity
              style={styles.foodCard}
              onPress={() => confirmarRegistro(item, 'Catálogo Manual')}
            >
              <View>
                <Text style={styles.foodName}>{item.nombre}</Text>
                <Text style={styles.foodDetails}>
                  P: {item.proteinas}g | C: {item.carbos}g | G: {item.grasas}g
                </Text>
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
  container: {
    flex: 1,
    backgroundColor: '#F8F9FA',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E9ECEF',
  },
  backBtn: {
    padding: 8,
    marginRight: 12,
  },
  backBtnText: {
    color: '#2E7D32',
    fontWeight: 'bold',
    fontSize: 16,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#212529',
  },
  content: {
    flex: 1,
    padding: 16,
    maxWidth: 600,
    width: '100%',
    alignSelf: 'center',
  },
  cameraBox: {
    backgroundColor: '#212529',
    borderRadius: 12,
    padding: 20,
    alignItems: 'center',
    marginBottom: 20,
  },
  cameraIcon: {
    fontSize: 40,
    marginBottom: 6,
  },
  cameraLabel: {
    color: '#CED4DA',
    fontSize: 14,
    marginBottom: 12,
  },
  scanBtn: {
    backgroundColor: '#2E7D32',
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 8,
  },
  scanBtnText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    fontSize: 14,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#495057',
    marginBottom: 8,
  },
  manualRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 20,
  },
  manualInput: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CED4DA',
    borderRadius: 8,
    paddingHorizontal: 12,
    fontSize: 15,
  },
  searchCodeBtn: {
    backgroundColor: '#495057',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    justifyContent: 'center',
  },
  searchCodeBtnText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
  },
  searchInput: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CED4DA',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
    marginBottom: 12,
  },
  list: {
    flex: 1,
  },
  foodCard: {
    backgroundColor: '#FFFFFF',
    padding: 14,
    borderRadius: 10,
    marginBottom: 8,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E9ECEF',
  },
  foodName: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#212529',
  },
  foodDetails: {
    fontSize: 12,
    color: '#6C757D',
    marginTop: 4,
  },
  foodCalories: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#2E7D32',
  },
});