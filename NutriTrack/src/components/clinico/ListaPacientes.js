import React, { useMemo, useState } from 'react';
import { FlatList, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';

export default function ListaPacientes({ pacientes, seleccionadoId, onSeleccionar }) {
  const [filtro, setFiltro] = useState('');

  const visibles = useMemo(() => {
    const f = filtro.trim().toLowerCase();
    return f ? pacientes.filter((p) => p.nombre.toLowerCase().includes(f) || p.email.toLowerCase().includes(f)) : pacientes;
  }, [pacientes, filtro]);

  return (
    <View style={styles.contenedor}>
      <TextInput style={styles.buscador} placeholder="Buscar paciente..." value={filtro} onChangeText={setFiltro} />
      <FlatList
        data={visibles}
        keyExtractor={(p) => p.id}
        ListEmptyComponent={<Text style={styles.vacio}>No hay pacientes que coincidan.</Text>}
        renderItem={({ item }) => {
          const activo = item.id === seleccionadoId;
          return (
            <TouchableOpacity style={[styles.item, activo && styles.itemActivo]} onPress={() => onSeleccionar(item)}>
              <View style={styles.avatar}>
                <Text style={styles.avatarTxt}>{item.nombre.charAt(0)}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.nombre}>{item.nombre}</Text>
                <Text style={styles.sub}>{item.email}</Text>
                <Text style={styles.sub}>
                  {item.ultimaSincronizacion ? `Última sincronización: ${item.ultimaSincronizacion}` : 'Sin datos sincronizados'}
                </Text>
              </View>
            </TouchableOpacity>
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  contenedor: { flex: 1 },
  buscador: { backgroundColor: '#FFF', borderWidth: 1, borderColor: '#CED4DA', borderRadius: 8, paddingHorizontal: 12, paddingVertical: 10, marginBottom: 12, fontSize: 15 },
  item: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#FFF', padding: 12, borderRadius: 10, marginBottom: 8, borderWidth: 1, borderColor: '#E9ECEF' },
  itemActivo: { borderColor: '#2E7D32', backgroundColor: '#F1F8F2' },
  avatar: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#C8E6C9', alignItems: 'center', justifyContent: 'center' },
  avatarTxt: { fontSize: 18, fontWeight: 'bold', color: '#2E7D32' },
  nombre: { fontSize: 15, fontWeight: 'bold', color: '#212529' },
  sub: { fontSize: 12, color: '#6C757D', marginTop: 2 },
  vacio: { textAlign: 'center', color: '#6C757D', marginTop: 20 },
});
