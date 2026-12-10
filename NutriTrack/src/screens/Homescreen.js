import React from 'react';
import { StyleSheet, Text, View, TouchableOpacity, ScrollView } from 'react-native';
import { generarReportePDF } from '../utils/reportePDF';

// Recibimos la nueva función onAbrirPanel
export default function HomeScreen({ user, stats, syncTexto, onSincronizar, onProbarSegundoPlano, onAbrirEscaner, onAbrirMiPlan, onAbrirPanel, onLogout }) {
  const metaCalorias = 2000;
  const caloriasConsumidas = stats.calorias;
  const caloriasRestantes = Math.max(0, metaCalorias - caloriasConsumidas);
  const porcentaje = Math.min(100, (caloriasConsumidas / metaCalorias) * 100);

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>Hola, {user?.nombre || 'Usuario'} </Text>
          <Text style={styles.date}>Resumen de hoy</Text>
          {!!syncTexto && (
            <TouchableOpacity onPress={onSincronizar} disabled={!onSincronizar}>
              <Text style={styles.date}>{syncTexto}</Text>
            </TouchableOpacity>
          )}
          {__DEV__ && !!onProbarSegundoPlano && (
            <TouchableOpacity onPress={onProbarSegundoPlano}>
              <Text style={styles.date}>🧪 Probar sync en segundo plano (solo desarrollo)</Text>
            </TouchableOpacity>
          )}
        </View>
        <TouchableOpacity style={styles.logoutBtn} onPress={onLogout}>
          <Text style={styles.logoutText}>Salir</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.cardMain}>
        <Text style={styles.cardTitle}>Calorías Restantes</Text>
        <Text style={styles.caloriesNumber}>{caloriasRestantes} kcal</Text>
        <View style={styles.progressBarBg}>
          <View style={[styles.progressBarFill, { width: `${porcentaje}%` }]} />
        </View>
        <View style={styles.rowBetween}>
          <Text style={styles.cardSub}>Consumidas: {caloriasConsumidas} kcal</Text>
          <Text style={styles.cardSub}>Meta: {metaCalorias} kcal</Text>
        </View>
      </View>

      <Text style={styles.sectionTitle}>Macronutrientes acumulados</Text>
      <View style={styles.macrosRow}>
        <View style={[styles.macroCard, { borderLeftColor: '#4CAF50' }]}>
          <Text style={styles.macroValue}>{stats.proteinas.toFixed(1)}g</Text>
          <Text style={styles.macroLabel}>Proteínas</Text>
        </View>
        <View style={[styles.macroCard, { borderLeftColor: '#FF9800' }]}>
          <Text style={styles.macroValue}>{stats.carbos.toFixed(1)}g</Text>
          <Text style={styles.macroLabel}>Carbohidratos</Text>
        </View>
        <View style={[styles.macroCard, { borderLeftColor: '#F44336' }]}>
          <Text style={styles.macroValue}>{stats.grasas.toFixed(1)}g</Text>
          <Text style={styles.macroLabel}>Grasas</Text>
        </View>
      </View>

      {stats.historial.length > 0 && (
        <View style={styles.historyContainer}>
          <Text style={styles.sectionTitle}>Alimentos registrados hoy ({stats.historial.length})</Text>
          {stats.historial.map((item, index) => (
            <View key={index} style={styles.historyItem}>
              <Text style={styles.historyName}>{item.nombre}</Text>
              <Text style={styles.historyCalories}>+{item.calorias} kcal</Text>
            </View>
          ))}
        </View>
      )}

      <TouchableOpacity style={styles.actionButton} onPress={onAbrirEscaner}>
        <Text style={styles.actionButtonText}>+ Escanear o Buscar Alimento</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.planButton} onPress={onAbrirMiPlan}>
        <Text style={styles.planButtonText}>📋 Ver Mi Plan Nutricional</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.pdfButton} onPress={() => generarReportePDF(user, stats)}>
        <Text style={styles.pdfButtonText}>📄 Exportar Reporte (PDF)</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 20, backgroundColor: '#F8F9FA', flexGrow: 1, alignItems: 'center' },
  header: {
    width: '100%',
    maxWidth: 500,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
    marginTop: 10,
  },
  greeting: { fontSize: 24, fontWeight: 'bold', color: '#212529' },
  date: { fontSize: 14, color: '#6C757D' },
  logoutBtn: { paddingVertical: 6, paddingHorizontal: 12, backgroundColor: '#E9ECEF', borderRadius: 8 },
  logoutText: { color: '#495057', fontWeight: '600' },
  cardMain: {
    width: '100%',
    maxWidth: 500,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
    elevation: 3,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 8,
  },
  cardTitle: { fontSize: 15, color: '#6C757D', fontWeight: '600' },
  caloriesNumber: { fontSize: 36, fontWeight: 'bold', color: '#2E7D32', marginVertical: 8 },
  progressBarBg: { height: 10, backgroundColor: '#E0E0E0', borderRadius: 5, overflow: 'hidden', marginVertical: 10 },
  progressBarFill: { height: '100%', backgroundColor: '#2E7D32' },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between' },
  cardSub: { fontSize: 13, color: '#6C757D' },
  sectionTitle: { width: '100%', maxWidth: 500, fontSize: 17, fontWeight: 'bold', color: '#212529', marginBottom: 10 },
  macrosRow: { width: '100%', maxWidth: 500, flexDirection: 'row', justifyContent: 'space-between', marginBottom: 20, gap: 8 },
  macroCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    padding: 12,
    borderRadius: 10,
    borderLeftWidth: 4,
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 4,
    alignItems: 'center',
  },
  macroValue: { fontSize: 17, fontWeight: 'bold', color: '#212529' },
  macroLabel: { fontSize: 12, color: '#6C757D', marginTop: 4 },
  historyContainer: { width: '100%', maxWidth: 500, marginBottom: 16 },
  historyItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    padding: 12,
    borderRadius: 8,
    marginBottom: 6,
    borderWidth: 1,
    borderColor: '#E9ECEF',
  },
  historyName: { fontSize: 14, color: '#212529' },
  historyCalories: { fontSize: 14, fontWeight: 'bold', color: '#2E7D32' },
  actionButton: {
    width: '100%',
    maxWidth: 500,
    backgroundColor: '#2E7D32',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    elevation: 2,
    marginTop: 6,
    marginBottom: 10,
  },
  actionButtonText: { color: '#FFFFFF', fontSize: 16, fontWeight: 'bold' },
  planButton: {
    width: '100%',
    maxWidth: 500,
    backgroundColor: '#15803D',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    elevation: 2,
    marginBottom: 10,
  },
  planButtonText: { color: '#FFFFFF', fontSize: 16, fontWeight: 'bold' },
  pdfButton: {
    width: '100%',
    maxWidth: 500,
    backgroundColor: '#495057',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    elevation: 2,
    marginBottom: 10,
  },
  pdfButtonText: { color: '#FFFFFF', fontSize: 16, fontWeight: 'bold' },
  clinicButton: {
    width: '100%',
    maxWidth: 500,
    backgroundColor: '#3182CE',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    elevation: 2,
    marginBottom: 30,
  },
  clinicButtonText: { color: '#FFFFFF', fontSize: 16, fontWeight: 'bold' },
});