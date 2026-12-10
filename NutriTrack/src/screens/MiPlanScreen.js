import React, { useCallback, useEffect, useMemo, useState } from 'react'
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native'
import { obtenerMiPlanActivo } from '../services/planesService'

const ORDEN_TIEMPOS = ['DESAYUNO', 'ALMUERZO', 'MERIENDA', 'CENA', 'COLACION']

export default function MiPlanScreen({ usuarioId, onVolver, onRegistrarComidaEnDia }) {
  const [plan, setPlan] = useState(null)
  const [cargando, setCargando] = useState(true)
  const [refrescando, setRefrescando] = useState(false)

  const cargarPlan = useCallback(async () => {
    try {
      const data = await obtenerMiPlanActivo(usuarioId)
      setPlan(data)
    } finally {
      setCargando(false)
      setRefrescando(false)
    }
  }, [usuarioId])

  useEffect(() => {
    cargarPlan()
  }, [cargarPlan])

  const comidasAgrupadas = useMemo(() => {
    if (!plan?.detalles) return []
    return ORDEN_TIEMPOS.map((tiempo) => ({
      tiempo,
      items: plan.detalles.filter((d) => d.tiempoComida === tiempo),
    })).filter((grupo) => grupo.items.length > 0)
  }, [plan])

  if (cargando) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#16a34a" />
        <Text style={styles.muted}>Cargando tu plan nutricional...</Text>
      </View>
    )
  }

  // Cuando el paciente todavía NO tiene ningún plan activo
  if (!plan) {
    return (
      <ScrollView
        contentContainerStyle={styles.center}
        refreshControl={
          <RefreshControl
            refreshing={refrescando}
            onRefresh={() => {
              setRefrescando(true)
              cargarPlan()
            }}
          />
        }
      >
        {onVolver ? (
          <TouchableOpacity onPress={onVolver} style={styles.backBtnTopLeft}>
            <Text style={styles.backBtnText}>← Volver al inicio</Text>
          </TouchableOpacity>
        ) : null}

        <Text style={styles.emptyTitle}>Sin plan nutricional activo</Text>
        <Text style={styles.muted}>
          Cuando tu nutricionista te envíe una pauta, aparecerá aquí automáticamente.
        </Text>
      </ScrollView>
    )
  }

  // Cuando el paciente SÍ tiene un plan activo
  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl
          refreshing={refrescando}
          onRefresh={() => {
            setRefrescando(true)
            cargarPlan()
          }}
        />
      }
    >
      {onVolver ? (
        <TouchableOpacity onPress={onVolver} style={styles.backBtn}>
          <Text style={styles.backBtnText}>← Volver al inicio</Text>
        </TouchableOpacity>
      ) : null}

      {plan.desdeCacheOffline ? (
        <View style={styles.offlineBanner}>
          <Text style={styles.offlineText}>Modo sin conexión — Mostrando última copia guardada</Text>
        </View>
      ) : null}

      <View style={styles.headerCard}>
        <Text style={styles.planTitle}>{plan.titulo}</Text>
        {plan.nutricionista?.especialidad ? (
          <Text style={styles.nutriTag}>Especialidad: {plan.nutricionista.especialidad}</Text>
        ) : null}
        {plan.descripcion ? <Text style={styles.description}>{plan.descripcion}</Text> : null}

        {plan.resumenNutricional ? (
          <View style={styles.macrosRow}>
            <View style={styles.macroPill}>
              <Text style={styles.macroVal}>{Math.round(plan.resumenNutricional.calorias)}</Text>
              <Text style={styles.macroLbl}>kcal</Text>
            </View>
            <View style={styles.macroPill}>
              <Text style={styles.macroVal}>{plan.resumenNutricional.proteinas.toFixed(0)}g</Text>
              <Text style={styles.macroLbl}>Proteína</Text>
            </View>
            <View style={styles.macroPill}>
              <Text style={styles.macroVal}>{plan.resumenNutricional.carbohidratos.toFixed(0)}g</Text>
              <Text style={styles.macroLbl}>Carbos</Text>
            </View>
            <View style={styles.macroPill}>
              <Text style={styles.macroVal}>{plan.resumenNutricional.grasas.toFixed(0)}g</Text>
              <Text style={styles.macroLbl}>Grasas</Text>
            </View>
          </View>
        ) : null}
      </View>

      {comidasAgrupadas.map((grupo) => (
        <View key={grupo.tiempo} style={styles.mealCard}>
          <View style={styles.mealHeader}>
            <Text style={styles.mealTitle}>{grupo.tiempo}</Text>
            {onRegistrarComidaEnDia ? (
              <TouchableOpacity onPress={() => onRegistrarComidaEnDia(grupo.items)}>
                <Text style={styles.logLink}>+ Registrar hoy</Text>
              </TouchableOpacity>
            ) : null}
          </View>

          {grupo.items.map((det) => (
            <View key={det.id} style={styles.foodRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.foodName}>
                  {det.alimento.nombre} <Text style={styles.qty}>× {det.cantidad}</Text>
                </Text>
                {det.notas ? <Text style={styles.foodNotes}>📝 {det.notas}</Text> : null}
              </View>
              <Text style={styles.foodKcal}>
                {Math.round(det.alimento.calorias * det.cantidad)} kcal
              </Text>
            </View>
          ))}
        </View>
      ))}
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc' },
  content: { padding: 16, paddingBottom: 40 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 },
  backBtn: {
    alignSelf: 'flex-start',
    paddingVertical: 8,
    paddingHorizontal: 4,
    marginBottom: 8,
  },
  backBtnTopLeft: {
    position: 'absolute',
    top: 16,
    left: 16,
    paddingVertical: 8,
    paddingHorizontal: 4,
  },
  backBtnText: {
    color: '#16a34a',
    fontWeight: '700',
    fontSize: 15,
  },
  emptyTitle: { fontSize: 18, fontWeight: '700', color: '#0f172a', marginBottom: 6 },
  muted: { color: '#64748b', textAlign: 'center', marginTop: 6 },
  offlineBanner: {
    backgroundColor: '#fef3c7',
    padding: 8,
    borderRadius: 8,
    marginBottom: 12,
  },
  offlineText: { color: '#92400e', fontSize: 12, fontWeight: '600', textAlign: 'center' },
  headerCard: {
    backgroundColor: '#16a34a',
    borderRadius: 14,
    padding: 16,
    marginBottom: 16,
  },
  planTitle: { fontSize: 20, fontWeight: '800', color: '#ffffff' },
  nutriTag: { fontSize: 12, color: '#dcfce7', marginTop: 2 },
  description: { fontSize: 14, color: '#f0fdf4', marginTop: 8, lineHeight: 20 },
  macrosRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 14,
    backgroundColor: 'rgba(255,255,255,0.15)',
    borderRadius: 10,
    padding: 10,
  },
  macroPill: { alignItems: 'center', flex: 1 },
  macroVal: { color: '#ffffff', fontWeight: '800', fontSize: 16 },
  macroLbl: { color: '#dcfce7', fontSize: 11 },
  mealCard: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  mealHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
    paddingBottom: 6,
  },
  mealTitle: { fontSize: 14, fontWeight: '800', color: '#15803d' },
  logLink: { fontSize: 12, fontWeight: '700', color: '#0284c7' },
  foodRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 6,
  },
  foodName: { fontSize: 14, fontWeight: '600', color: '#1e293b' },
  qty: { color: '#16a34a', fontWeight: '700' },
  foodNotes: { fontSize: 12, color: '#64748b', marginTop: 2 },
  foodKcal: { fontSize: 13, fontWeight: '700', color: '#475569', marginLeft: 8 },
})