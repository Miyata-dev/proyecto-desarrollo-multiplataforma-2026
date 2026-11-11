import React, { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import {
  nutricionistaService,
  resumirPeriodo,
  macrosDeRegistro,
  distribucionMacros,
} from '../../services/nutricionistaService';

const PERIODOS = [7, 14, 30];
const COLORES = { proteinas: '#4CAF50', carbohidratos: '#FF9800', grasas: '#F44336' };

export default function DetallePaciente({ paciente, token, ancho }) {
  const [dias, setDias] = useState(14);
  const [registros, setRegistros] = useState(null);
  const [error, setError] = useState(null);
  const [abierto, setAbierto] = useState(null); // id del registro expandido

  useEffect(() => {
    let vigente = true; // evita que una respuesta tardía pise al paciente actual
    setRegistros(null);
    setError(null);
    setAbierto(null);
    nutricionistaService
      .obtenerRegistros(token, paciente.id, dias)
      .then((r) => vigente && setRegistros(r))
      .catch((e) => vigente && setError(e.message));
    return () => { vigente = false; };
  }, [paciente.id, dias, token]);

  const resumen = registros ? resumirPeriodo(registros) : null;
  const dist = resumen ? distribucionMacros(resumen) : null;
  const columnas = ancho >= 700 ? 4 : 2;

  return (
    <ScrollView contentContainerStyle={styles.contenedor}>
      <Text style={styles.titulo}>{paciente.nombre}</Text>
      <Text style={styles.sub}>{paciente.email}</Text>

      <View style={styles.periodos}>
        {PERIODOS.map((d) => (
          <TouchableOpacity key={d} style={[styles.chip, dias === d && styles.chipActivo]} onPress={() => setDias(d)}>
            <Text style={[styles.chipTxt, dias === d && styles.chipTxtActivo]}>{d} días</Text>
          </TouchableOpacity>
        ))}
      </View>

      {error && <Text style={styles.error}>{error}</Text>}
      {!registros && !error && <ActivityIndicator style={{ marginTop: 40 }} color="#2E7D32" />}

      {registros && registros.length === 0 && (
        <Text style={styles.vacio}>Este paciente no tiene registros sincronizados en el período.</Text>
      )}

      {registros && registros.length > 0 && (
        <>
          <Text style={styles.nota}>
            Promedios sobre {resumen.diasConRegistro} de {dias} días con registro sincronizado.
          </Text>

          <View style={styles.grilla}>
            <Tarjeta ancho={columnas} etiqueta="Calorías / día" valor={`${Math.round(resumen.calorias)} kcal`} color="#2E7D32" />
            <Tarjeta ancho={columnas} etiqueta="Proteínas / día" valor={`${resumen.proteinas.toFixed(0)} g`} color={COLORES.proteinas} />
            <Tarjeta ancho={columnas} etiqueta="Carbohidratos / día" valor={`${resumen.carbohidratos.toFixed(0)} g`} color={COLORES.carbohidratos} />
            <Tarjeta ancho={columnas} etiqueta="Grasas / día" valor={`${resumen.grasas.toFixed(0)} g`} color={COLORES.grasas} />
          </View>

          <Text style={styles.seccion}>Distribución calórica de macronutrientes</Text>
          <View style={styles.distBarra}>
            {['proteinas', 'carbohidratos', 'grasas'].map((k) => (
              <View key={k} style={{ flex: Math.max(dist[k], 0.01), backgroundColor: COLORES[k] }} />
            ))}
          </View>
          <View style={styles.leyenda}>
            {[['proteinas', 'Proteínas'], ['carbohidratos', 'Carbos'], ['grasas', 'Grasas']].map(([k, nombre]) => (
              <Text key={k} style={styles.leyendaItem}>
                <Text style={{ color: COLORES[k] }}>●</Text> {nombre} {dist[k].toFixed(0)}%
              </Text>
            ))}
          </View>

          <Text style={styles.seccion}>Calorías por día</Text>
          <GraficoCalorias registros={registros} />

          <Text style={styles.seccion}>Historial detallado</Text>
          {registros.map((r) => {
            const m = macrosDeRegistro(r);
            const expandido = abierto === r.id;
            return (
              <TouchableOpacity key={r.id} style={styles.dia} onPress={() => setAbierto(expandido ? null : r.id)}>
                <View style={styles.diaCab}>
                  <Text style={styles.diaFecha}>{r.fecha}</Text>
                  <Text style={styles.diaKcal}>{Math.round(r.totalCalorias)} kcal</Text>
                </View>
                <Text style={styles.sub}>
                  P {m.proteinas.toFixed(0)}g · C {m.carbohidratos.toFixed(0)}g · G {m.grasas.toFixed(0)}g · {r.detalles.length} alimentos
                </Text>
                {expandido &&
                  r.detalles.map((d) => (
                    <Text key={d.id} style={styles.detalle}>
                      • {d.alimento.nombre}{d.cantidad > 1 ? ` x${d.cantidad}` : ''} — {Math.round(d.alimento.calorias * d.cantidad)} kcal
                    </Text>
                  ))}
              </TouchableOpacity>
            );
          })}
        </>
      )}
    </ScrollView>
  );
}

function Tarjeta({ ancho, etiqueta, valor, color }) {
  return (
    <View style={[styles.tarjeta, { width: ancho === 4 ? '24%' : '48.5%', borderTopColor: color }]}>
      <Text style={styles.tarjetaValor}>{valor}</Text>
      <Text style={styles.tarjetaEtiqueta}>{etiqueta}</Text>
    </View>
  );
}

// Gráfico de barras sin librerías externas (funciona igual en web y móvil). Orden cronológico.
function GraficoCalorias({ registros }) {
  const datos = [...registros].reverse();
  const max = Math.max(...datos.map((r) => r.totalCalorias), 1);
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.grafico}>
      {datos.map((r) => (
        <View key={r.id} style={styles.barraCol}>
          <Text style={styles.barraValor}>{Math.round(r.totalCalorias)}</Text>
          <View style={[styles.barra, { height: Math.max(4, (r.totalCalorias / max) * 120) }]} />
          <Text style={styles.barraFecha}>{r.fecha.slice(8)}/{r.fecha.slice(5, 7)}</Text>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  contenedor: { padding: 24, paddingBottom: 40, width: '100%', maxWidth: 1100 },
  titulo: { fontSize: 24, fontWeight: 'bold', color: '#212529' },
  sub: { fontSize: 12, color: '#6C757D', marginTop: 2 },
  periodos: { flexDirection: 'row', gap: 8, marginVertical: 14 },
  chip: { paddingVertical: 6, paddingHorizontal: 14, borderRadius: 16, backgroundColor: '#E9ECEF' },
  chipActivo: { backgroundColor: '#2E7D32' },
  chipTxt: { color: '#495057', fontWeight: '600' },
  chipTxtActivo: { color: '#FFF' },
  error: { backgroundColor: '#F8D7DA', color: '#842029', padding: 10, borderRadius: 8 },
  vacio: { textAlign: 'center', color: '#6C757D', marginTop: 30 },
  nota: { fontSize: 12, color: '#6C757D', marginBottom: 10 },
  grilla: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 10 },
  tarjeta: { backgroundColor: '#FFF', borderRadius: 10, padding: 14, borderTopWidth: 4, borderWidth: 1, borderColor: '#E9ECEF' },
  tarjetaValor: { fontSize: 20, fontWeight: 'bold', color: '#212529' },
  tarjetaEtiqueta: { fontSize: 12, color: '#6C757D', marginTop: 2 },
  seccion: { fontSize: 16, fontWeight: 'bold', color: '#343A40', marginTop: 22, marginBottom: 10 },
  distBarra: { flexDirection: 'row', height: 16, borderRadius: 8, overflow: 'hidden' },
  leyenda: { flexDirection: 'row', flexWrap: 'wrap', gap: 14, marginTop: 8 },
  leyendaItem: { fontSize: 13, color: '#495057' },
  grafico: { alignItems: 'flex-end', gap: 8, paddingTop: 8, paddingBottom: 4, backgroundColor: '#FFF', borderRadius: 10, paddingHorizontal: 10, borderWidth: 1, borderColor: '#E9ECEF' },
  barraCol: { alignItems: 'center', width: 38 },
  barra: { width: 22, backgroundColor: '#66BB6A', borderRadius: 4 },
  barraValor: { fontSize: 9, color: '#6C757D', marginBottom: 2 },
  barraFecha: { fontSize: 10, color: '#6C757D', marginTop: 4 },
  dia: { backgroundColor: '#FFF', padding: 12, borderRadius: 10, marginBottom: 8, borderWidth: 1, borderColor: '#E9ECEF' },
  diaCab: { flexDirection: 'row', justifyContent: 'space-between' },
  diaFecha: { fontSize: 14, fontWeight: 'bold', color: '#212529' },
  diaKcal: { fontSize: 14, fontWeight: 'bold', color: '#2E7D32' },
  detalle: { fontSize: 13, color: '#495057', marginTop: 6 },
});
