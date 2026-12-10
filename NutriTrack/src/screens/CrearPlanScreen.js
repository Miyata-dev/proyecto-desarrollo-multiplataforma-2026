import React, { useEffect, useMemo, useState } from 'react'
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native'
import {
  enviarPlanNutricional,
  obtenerCatalogoAlimentos,
  obtenerMisPacientes,
} from '../services/planesService'
import { avisar } from '../utils/avisar'

const TIEMPOS = ['DESAYUNO', 'ALMUERZO', 'MERIENDA', 'CENA', 'COLACION']

export default function CrearPlanScreen({ pacientePreseleccionado = null, onPlanEnviado }) {
  const [pacientes, setPacientes] = useState([])
  const [alimentos, setAlimentos] = useState([])
  const [cargandoDatos, setCargandoDatos] = useState(true)
  const [enviando, setEnviando] = useState(false)

  const [usuarioId, setUsuarioId] = useState(pacientePreseleccionado?.id ?? '')
  const [titulo, setTitulo] = useState('')
  const [descripcion, setDescripcion] = useState('')
  const [detalles, setDetalles] = useState([])

  const [tiempoSeleccionado, setTiempoSeleccionado] = useState('DESAYUNO')
  const [alimentoSeleccionado, setAlimentoSeleccionado] = useState(null)
  const [cantidad, setCantidad] = useState('1')
  const [notasItem, setNotasItem] = useState('')

  useEffect(() => {
    async function cargarInicial() {
      const [resPacientes, resAlimentos] = await Promise.allSettled([
        obtenerMisPacientes(),
        obtenerCatalogoAlimentos(),
      ])

      if (resPacientes.status === 'fulfilled') {
        const lista = resPacientes.value
        setPacientes(lista)
        if (!usuarioId && lista.length > 0) {
          setUsuarioId(lista[0].id)
        }
      } else {
        avisar('Error cargando pacientes', resPacientes.reason?.message || 'Error de red')
      }

      if (resAlimentos.status === 'fulfilled') {
        const lista = resAlimentos.value
        setAlimentos(lista)
        if (lista.length > 0) {
          setAlimentoSeleccionado(lista[0])
        }
      } else {
        avisar('Error cargando alimentos', resAlimentos.reason?.message || 'Error de red')
      }

      setCargandoDatos(false)
    }
    cargarInicial()
  }, [])

  const resumenMacros = useMemo(() => {
    return detalles.reduce(
      (acc, d) => {
        acc.calorias += d.alimento.calorias * d.cantidad
        acc.proteinas += d.alimento.proteinas * d.cantidad
        acc.carbohidratos += d.alimento.carbohidratos * d.cantidad
        acc.grasas += d.alimento.grasas * d.cantidad
        return acc
      },
      { calorias: 0, proteinas: 0, carbohidratos: 0, grasas: 0 }
    )
  }, [detalles])

  const agregarAlimentoAlPlan = () => {
    if (!alimentoSeleccionado) {
      avisar('Atención', 'Selecciona un alimento de la lista primero.')
      return
    }
    const cantNum = parseFloat(cantidad.replace(',', '.'))
    if (Number.isNaN(cantNum) || cantNum <= 0) {
      avisar('Atención', 'Ingresa una cantidad válida mayor a 0.')
      return
    }

    setDetalles((prev) => [
      ...prev,
      {
        localId: `${Date.now()}-${Math.random()}`,
        alimentoId: alimentoSeleccionado.codigoBarras,
        alimento: alimentoSeleccionado,
        tiempoComida: tiempoSeleccionado,
        cantidad: cantNum,
        notas: notasItem.trim() || undefined,
      },
    ])
    setCantidad('1')
    setNotasItem('')
  }

  const quitarItem = (localId) => {
    setDetalles((prev) => prev.filter((item) => item.localId !== localId))
  }

  const handleEnviarPlan = async () => {
    if (!usuarioId) {
      avisar('Falta paciente', 'Selecciona un paciente para enviar el plan.')
      return
    }
    if (titulo.trim().length < 3) {
      avisar('Título corto', 'Ingresa un título de al menos 3 caracteres.')
      return
    }
    if (detalles.length === 0) {
      avisar('Plan vacío', 'Pulsa "+ Añadir al Plan" para agregar al menos un alimento.')
      return
    }

    setEnviando(true)
    try {
      const payload = {
        usuarioId,
        titulo: titulo.trim(),
        descripcion: descripcion.trim() || undefined,
        detalles: detalles.map(({ alimentoId, tiempoComida, cantidad: cant, notas }) => ({
          alimentoId,
          tiempoComida,
          cantidad: cant,
          notas,
        })),
      }

      const planCreado = await enviarPlanNutricional(payload)
      avisar('¡Plan enviado!', 'El paciente ya puede visualizar su nuevo plan nutricional.')
      setTitulo('')
      setDescripcion('')
      setDetalles([])
      if (onPlanEnviado) onPlanEnviado(planCreado)
    } catch (error) {
      avisar('Error al enviar', error.message)
    } finally {
      setEnviando(false)
    }
  }

  if (cargandoDatos) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#16a34a" />
        <Text style={styles.muted}>Cargando pacientes y alimentos...</Text>
      </View>
    )
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.header}>Enviar Plan Nutricional</Text>

      <Text style={styles.label}>1. Selecciona el Paciente</Text>
      {pacientes.length === 0 ? (
        <Text style={styles.muted}>No se encontraron pacientes asignados.</Text>
      ) : (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipRow}>
          {pacientes.map((p) => {
            const activo = p.id === usuarioId
            return (
              <TouchableOpacity
                key={p.id}
                style={[styles.chip, activo && styles.chipActive]}
                onPress={() => setUsuarioId(p.id)}
              >
                <Text style={[styles.chipText, activo && styles.chipTextActive]}>{p.nombre}</Text>
              </TouchableOpacity>
            )
          })}
        </ScrollView>
      )}

      <Text style={styles.label}>2. Datos Generales del Plan</Text>
      <TextInput
        style={styles.input}
        placeholder="Título (ej: Déficit Calórico - Fase 1)"
        value={titulo}
        onChangeText={setTitulo}
      />
      <TextInput
        style={[styles.input, styles.textArea]}
        placeholder="Indicaciones generales, hidratación, suplementación..."
        value={descripcion}
        onChangeText={setDescripcion}
        multiline
      />

      <View style={styles.card}>
        <Text style={styles.cardTitle}>3. Agregar Comida al Plan</Text>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipRow}>
          {TIEMPOS.map((t) => {
            const activo = t === tiempoSeleccionado
            return (
              <TouchableOpacity
                key={t}
                style={[styles.chipSmall, activo && styles.chipActive]}
                onPress={() => setTiempoSeleccionado(t)}
              >
                <Text style={[styles.chipText, activo && styles.chipTextActive]}>{t}</Text>
              </TouchableOpacity>
            )
          })}
        </ScrollView>

        <Text style={styles.subLabel}>Alimento:</Text>
        {alimentos.length === 0 ? (
          <Text style={styles.muted}>No hay alimentos disponibles en el catálogo.</Text>
        ) : (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipRow}>
            {alimentos.map((a) => {
              const activo = alimentoSeleccionado?.codigoBarras === a.codigoBarras
              return (
                <TouchableOpacity
                  key={a.codigoBarras}
                  style={[styles.chipSmall, activo && styles.chipActive]}
                  onPress={() => setAlimentoSeleccionado(a)}
                >
                  <Text style={[styles.chipText, activo && styles.chipTextActive]}>
                    {a.nombre} ({a.calorias} kcal)
                  </Text>
                </TouchableOpacity>
              )
            })}
          </ScrollView>
        )}

        <View style={styles.row}>
          <TextInput
            style={[styles.input, { flex: 1, marginRight: 8 }]}
            placeholder="Porciones (ej: 1.5)"
            keyboardType="decimal-pad"
            value={cantidad}
            onChangeText={setCantidad}
          />
          <TextInput
            style={[styles.input, { flex: 2 }]}
            placeholder="Nota (ej: sin sal)"
            value={notasItem}
            onChangeText={setNotasItem}
          />
        </View>

        <TouchableOpacity style={styles.secondaryBtn} onPress={agregarAlimentoAlPlan}>
          <Text style={styles.secondaryBtnText}>+ Añadir al Plan</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.summaryBox}>
        <Text style={styles.summaryTitle}>Totales Diarios del Plan ({detalles.length} ítems)</Text>
        <Text style={styles.summaryMacros}>
          {Math.round(resumenMacros.calorias)} kcal | {resumenMacros.proteinas.toFixed(1)}g P |
          {resumenMacros.carbohidratos.toFixed(1)}g C | {resumenMacros.grasas.toFixed(1)}g G
        </Text>
      </View>

      {detalles.map((item) => (
        <View key={item.localId} style={styles.itemRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.badge}>{item.tiempoComida}</Text>
            <Text style={styles.itemName}>
              {item.alimento.nombre} × {item.cantidad}
            </Text>
            {item.notas ? <Text style={styles.itemNotes}>📝 {item.notas}</Text> : null}
          </View>
          <TouchableOpacity onPress={() => quitarItem(item.localId)}>
            <Text style={styles.deleteText}>Quitar</Text>
          </TouchableOpacity>
        </View>
      ))}

      <TouchableOpacity
        style={[styles.primaryBtn, enviando && { opacity: 0.6 }]}
        onPress={handleEnviarPlan}
        disabled={enviando}
      >
        <Text style={styles.primaryBtnText}>
          {enviando ? 'Enviando plan...' : 'Enviar Plan Nutricional'}
        </Text>
      </TouchableOpacity>
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc' },
  content: { padding: 16, paddingBottom: 40 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  header: { fontSize: 22, fontWeight: '700', color: '#0f172a', marginBottom: 16 },
  label: { fontSize: 15, fontWeight: '600', color: '#334155', marginTop: 12, marginBottom: 8 },
  subLabel: { fontSize: 13, fontWeight: '600', color: '#475569', marginTop: 8, marginBottom: 4 },
  muted: { color: '#64748b', marginTop: 4, marginBottom: 8 },
  chipRow: { flexDirection: 'row', marginBottom: 8 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#e2e8f0',
    marginRight: 8,
  },
  chipSmall: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: '#e2e8f0',
    marginRight: 8,
  },
  chipActive: { backgroundColor: '#16a34a' },
  chipText: { color: '#1e293b', fontWeight: '500', fontSize: 13 },
  chipTextActive: { color: '#ffffff', fontWeight: '700' },
  input: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 10,
    padding: 12,
    marginBottom: 10,
    fontSize: 14,
  },
  textArea: { minHeight: 70, textAlignVertical: 'top' },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    marginVertical: 8,
  },
  cardTitle: { fontSize: 16, fontWeight: '700', color: '#0f172a', marginBottom: 8 },
  row: { flexDirection: 'row', alignItems: 'center' },
  secondaryBtn: {
    backgroundColor: '#dcfce7',
    padding: 12,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 4,
  },
  secondaryBtnText: { color: '#15803d', fontWeight: '700' },
  summaryBox: {
    backgroundColor: '#ecfdf5',
    padding: 12,
    borderRadius: 10,
    marginVertical: 10,
    borderWidth: 1,
    borderColor: '#a7f3d0',
  },
  summaryTitle: { fontWeight: '700', color: '#065f46', marginBottom: 4 },
  summaryMacros: { color: '#047857', fontSize: 13, fontWeight: '600' },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    padding: 12,
    borderRadius: 10,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  badge: { fontSize: 11, fontWeight: '700', color: '#16a34a' },
  itemName: { fontSize: 14, fontWeight: '600', color: '#0f172a' },
  itemNotes: { fontSize: 12, color: '#64748b', marginTop: 2 },
  deleteText: { color: '#dc2626', fontWeight: '600', paddingLeft: 12 },
  primaryBtn: {
    backgroundColor: '#16a34a',
    padding: 15,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 16,
  },
  primaryBtnText: { color: '#ffffff', fontSize: 16, fontWeight: '700' },
})