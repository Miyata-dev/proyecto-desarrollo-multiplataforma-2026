import React, { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, useWindowDimensions, View } from 'react-native';
import { nutricionistaService } from '../services/nutricionistaService';
import ListaPacientes from '../components/clinico/ListaPacientes';
import DetallePaciente from '../components/clinico/DetallePaciente';

const BREAKPOINT_ESCRITORIO = 900;
const ANCHO_LATERAL = 360; // ancho fijo de la lista de pacientes en escritorio

/**
 * Panel clínico (HU-07). Diseño adaptativo:
 *  - Escritorio (>= 900 px): lista de pacientes a la izquierda + detalle a la derecha.
 *  - Móvil / ventana angosta: una columna; se navega lista -> detalle con botón "Volver".
 */
export default function NutricionistaScreen({ user, token, onLogout }) {
  const { width } = useWindowDimensions();
  const esEscritorio = width >= BREAKPOINT_ESCRITORIO;

  const [pacientes, setPacientes] = useState(null);
  const [error, setError] = useState(null);
  const [seleccionado, setSeleccionado] = useState(null);

  useEffect(() => {
    nutricionistaService.listarPacientes(token).then(setPacientes).catch((e) => setError(e.message));
  }, [token]);

  // En escritorio se abre automáticamente el primer paciente para no dejar el panel vacío.
  useEffect(() => {
    if (esEscritorio && pacientes?.length && !seleccionado) setSeleccionado(pacientes[0]);
  }, [esEscritorio, pacientes, seleccionado]);

  const anchoDetalle = esEscritorio ? width - ANCHO_LATERAL : width;

  const renderLista = () => (
    <View style={[styles.columnaLista, esEscritorio ? styles.columnaListaEscritorio : styles.columnaListaMovil]}>
      <Text style={styles.tituloLista}>Mis pacientes ({pacientes.length})</Text>
      <ListaPacientes pacientes={pacientes} seleccionadoId={seleccionado?.id} onSeleccionar={setSeleccionado} />
    </View>
  );

  const renderContenido = () => {
    if (error) return <Text style={styles.error}>{error}</Text>;
    if (!pacientes) return <ActivityIndicator style={{ marginTop: 60 }} color="#2E7D32" size="large" />;
    if (pacientes.length === 0) return <Text style={styles.vacio}>Aún no tienes pacientes asignados.</Text>;

    if (esEscritorio) {
      return (
        <View style={styles.fila}>
          {renderLista()}
          <View style={styles.panelDetalle}>
            {seleccionado && <DetallePaciente paciente={seleccionado} token={token} ancho={anchoDetalle} />}
          </View>
        </View>
      );
    }

    if (seleccionado) {
      return (
        <View style={{ flex: 1 }}>
          <TouchableOpacity style={styles.volver} onPress={() => setSeleccionado(null)}>
            <Text style={styles.volverTxt}>← Volver a pacientes</Text>
          </TouchableOpacity>
          <DetallePaciente paciente={seleccionado} token={token} ancho={anchoDetalle} />
        </View>
      );
    }
    return renderLista();
  };

  return (
    <View style={styles.contenedor}>
      <View style={styles.header}>
        <View>
          <Text style={styles.marca}>NutriTrack · Panel clínico</Text>
          <Text style={styles.usuario}>{user?.nombre || user?.email}</Text>
        </View>
        <TouchableOpacity style={styles.salir} onPress={onLogout}>
          <Text style={styles.salirTxt}>Salir</Text>
        </TouchableOpacity>
      </View>
      <View style={styles.cuerpo}>{renderContenido()}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  contenedor: { flex: 1, backgroundColor: '#F8F9FA' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 14, backgroundColor: '#FFF', borderBottomWidth: 1, borderBottomColor: '#E9ECEF' },
  marca: { fontSize: 18, fontWeight: 'bold', color: '#2E7D32' },
  usuario: { fontSize: 12, color: '#6C757D', marginTop: 2 },
  salir: { paddingVertical: 8, paddingHorizontal: 14, borderRadius: 8, backgroundColor: '#E9ECEF' },
  salirTxt: { color: '#495057', fontWeight: 'bold' },
  cuerpo: { flex: 1 },
  fila: { flex: 1, flexDirection: 'row', alignItems: 'stretch' },
  columnaLista: { padding: 16 },
  columnaListaMovil: { flex: 1 },
  // Ancho fijo que no se encoge ni se estira (en web `flex: 0` + width no era confiable).
  columnaListaEscritorio: {
    width: ANCHO_LATERAL, minWidth: ANCHO_LATERAL, maxWidth: ANCHO_LATERAL,
    flexGrow: 0, flexShrink: 0, flexBasis: ANCHO_LATERAL,
    borderRightWidth: 1, borderRightColor: '#E9ECEF', backgroundColor: '#FDFDFD',
  },
  panelDetalle: { flex: 1, minWidth: 0 },
  tituloLista: { fontSize: 16, fontWeight: 'bold', color: '#343A40', marginBottom: 12 },
  volver: { paddingHorizontal: 16, paddingTop: 12 },
  volverTxt: { color: '#2E7D32', fontWeight: 'bold', fontSize: 15 },
  error: { margin: 20, backgroundColor: '#F8D7DA', color: '#842029', padding: 12, borderRadius: 8 },
  vacio: { textAlign: 'center', color: '#6C757D', marginTop: 60 },
});
