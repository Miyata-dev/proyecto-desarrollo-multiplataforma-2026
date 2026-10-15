import React, { useState } from 'react';
import { StyleSheet, Text, View, TouchableOpacity, ScrollView, FlatList } from 'react-native';

// MOCK: Simulamos la base de datos de pacientes sincronizados desde PostgreSQL
const PACIENTES_MOCK = [
  {
    id: '1',
    nombre: 'Isidora Martínez',
    email: 'isidora@email.com',
    ultimaSincronizacion: 'Hoy, 09:30 AM',
    stats: { calorias: 1450, meta: 2000, proteinas: 85, carbos: 150, grasas: 45 },
    historial: [
      { nombre: 'Avena Instantánea (100g)', calorias: 389 },
      { nombre: 'Manzana (1 unidad)', calorias: 95 }
    ]
  },
  {
    id: '2',
    nombre: 'Carlos Hormazabal',
    email: 'carlos@email.com',
    ultimaSincronizacion: 'Hoy, 08:15 AM',
    stats: { calorias: 2100, meta: 2500, proteinas: 150, carbos: 200, grasas: 70 },
    historial: [
      { nombre: 'Arroz Blanco cocido (200g)', calorias: 260 },
      { nombre: 'Pechuga de Pollo cocida (150g)', calorias: 247 }
    ]
  },
  {
    id: '3',
    nombre: 'Matías Rojas',
    email: 'matias@email.com',
    ultimaSincronizacion: 'Ayer, 21:00 PM',
    stats: { calorias: 1800, meta: 2200, proteinas: 110, carbos: 180, grasas: 55 },
    historial: [
      { nombre: 'Yogur Griego Natural (150g)', calorias: 145 },
      { nombre: 'Almendras (30g)', calorias: 170 }
    ]
  }
];

export default function PanelClinicoScreen({ onVolverApp }) {
  const [pacienteSeleccionado, setPacienteSeleccionado] = useState(null);

  // Vista de la lista de pacientes
  if (!pacienteSeleccionado) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>NutriTrack - Portal Clínico (HU-07)</Text>
          <TouchableOpacity style={styles.logoutBtn} onPress={onVolverApp}>
            <Text style={styles.logoutText}>Volver a la App</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.content}>
          <Text style={styles.sectionTitle}>Pacientes Asignados</Text>
          <FlatList
            data={PACIENTES_MOCK}
            keyExtractor={(item) => item.id}
            renderItem={({ item }) => (
              <TouchableOpacity style={styles.patientCard} onPress={() => setPacienteSeleccionado(item)}>
                <View>
                  <Text style={styles.patientName}>{item.nombre}</Text>
                  <Text style={styles.patientEmail}>{item.email}</Text>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={styles.syncStatus}>Última sync: {item.ultimaSincronizacion}</Text>
                  <Text style={styles.viewDetailsText}>Ver Ficha ➔</Text>
                </View>
              </TouchableOpacity>
            )}
          />
        </View>
      </View>
    );
  }

  // Vista del detalle del paciente (Ficha)
  const p = pacienteSeleccionado;
  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => setPacienteSeleccionado(null)}>
          <Text style={styles.backBtnText}>← Volver a Pacientes</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Ficha Clínica</Text>
      </View>

      <View style={styles.content}>
        <View style={styles.profileCard}>
          <Text style={styles.patientName}>{p.nombre}</Text>
          <Text style={styles.patientEmail}>{p.email}</Text>
          <Text style={styles.syncStatus}>Datos sincronizados: {p.ultimaSincronizacion}</Text>
        </View>

        <View style={styles.statsCard}>
          <Text style={styles.sectionTitle}>Progreso Calórico</Text>
          <Text style={styles.caloriesNumber}>{p.stats.calorias} / {p.stats.meta} kcal</Text>
          
          <View style={styles.macrosRow}>
            <View style={styles.macroBox}>
              <Text style={{color: '#4CAF50', fontWeight: 'bold'}}>Proteínas</Text>
              <Text>{p.stats.proteinas}g</Text>
            </View>
            <View style={styles.macroBox}>
              <Text style={{color: '#FF9800', fontWeight: 'bold'}}>Carbos</Text>
              <Text>{p.stats.carbos}g</Text>
            </View>
            <View style={styles.macroBox}>
              <Text style={{color: '#F44336', fontWeight: 'bold'}}>Grasas</Text>
              <Text>{p.stats.grasas}g</Text>
            </View>
          </View>
        </View>

        <Text style={styles.sectionTitle}>Historial de Consumo</Text>
        {p.historial.map((alimento, index) => (
          <View key={index} style={styles.historyItem}>
            <Text style={styles.historyName}>{alimento.nombre}</Text>
            <Text style={styles.historyCalories}>{alimento.calorias} kcal</Text>
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F0F2F5' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#FFFFFF', padding: 20, borderBottomWidth: 1, borderColor: '#E9ECEF' },
  headerTitle: { fontSize: 20, fontWeight: 'bold', color: '#1A365D' },
  logoutBtn: { backgroundColor: '#E2E8F0', paddingVertical: 8, paddingHorizontal: 16, borderRadius: 8 },
  logoutText: { color: '#4A5568', fontWeight: 'bold' },
  backBtn: { padding: 8 },
  backBtnText: { color: '#3182CE', fontWeight: 'bold', fontSize: 16 },
  content: { padding: 20, maxWidth: 800, width: '100%', alignSelf: 'center' },
  sectionTitle: { fontSize: 18, fontWeight: 'bold', color: '#2D3748', marginBottom: 15, marginTop: 10 },
  
  patientCard: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#FFFFFF', padding: 20, borderRadius: 12, marginBottom: 12, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 5, elevation: 2 },
  patientName: { fontSize: 18, fontWeight: 'bold', color: '#2D3748' },
  patientEmail: { fontSize: 14, color: '#718096', marginTop: 4 },
  syncStatus: { fontSize: 12, color: '#48BB78', fontWeight: '600' },
  viewDetailsText: { color: '#3182CE', fontWeight: 'bold', marginTop: 8 },

  profileCard: { backgroundColor: '#FFFFFF', padding: 20, borderRadius: 12, marginBottom: 20 },
  statsCard: { backgroundColor: '#FFFFFF', padding: 20, borderRadius: 12, marginBottom: 20 },
  caloriesNumber: { fontSize: 32, fontWeight: 'bold', color: '#2D3748', marginVertical: 10 },
  
  macrosRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 15 },
  macroBox: { alignItems: 'center', backgroundColor: '#F7FAFC', padding: 15, borderRadius: 8, flex: 1, marginHorizontal: 5 },
  
  historyItem: { flexDirection: 'row', justifyContent: 'space-between', backgroundColor: '#FFFFFF', padding: 15, borderRadius: 8, marginBottom: 8, borderWidth: 1, borderColor: '#E2E8F0' },
  historyName: { color: '#2D3748', fontSize: 15 },
  historyCalories: { color: '#48BB78', fontWeight: 'bold' }
});