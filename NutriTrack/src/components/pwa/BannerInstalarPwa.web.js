import React, { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { usePwaInstall } from '../../hooks/usePwaInstall';

const CLAVE_OCULTO = 'nutritrack_pwa_banner_oculto';

function fueCerradoEnSesion() {
  try {
    return typeof sessionStorage !== 'undefined' && sessionStorage.getItem(CLAVE_OCULTO) === '1';
  } catch {
    return false;
  }
}

export default function BannerInstalarPwa() {
  const { puedeInstalar, esIosSafari, esSafariMacos, instalada, instalando, instalar } = usePwaInstall();
  const [oculto, setOculto] = useState(() => fueCerradoEnSesion());

  if (instalada || oculto || (!puedeInstalar && !esIosSafari && !esSafariMacos)) {
    return null;
  }

  const cerrar = () => {
    setOculto(true);
    try {
      if (typeof sessionStorage !== 'undefined') {
        sessionStorage.setItem(CLAVE_OCULTO, '1');
      }
    } catch {
      // Ignora restricciones de almacenamiento privado.
    }
  };

  return (
    <View style={styles.barra}>
      <View style={styles.contenido}>
        <View style={styles.textos}>
          <Text style={styles.titulo}>Instala NutriTrack</Text>
          <Text style={styles.subtitulo}>
            {puedeInstalar
              ? 'Ábrela como aplicación en tu dispositivo con acceso rápido.'
              : esIosSafari
                ? 'En Safari toca Compartir y selecciona «Añadir a pantalla de inicio».'
                : 'En Safari abre Archivo → «Añadir al Dock…» (o toca Compartir → Añadir al Dock).'}
          </Text>
        </View>

        <View style={styles.acciones}>
          {puedeInstalar && (
            <TouchableOpacity
              style={[styles.btnInstalar, instalando && styles.btnDeshabilitado]}
              onPress={instalar}
              disabled={instalando}
            >
              <Text style={styles.btnInstalarTxt}>
                {instalando ? 'Instalando…' : 'Instalar'}
              </Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity
            style={styles.btnCerrar}
            onPress={cerrar}
            accessibilityLabel="Cerrar aviso de instalación"
          >
            <Text style={styles.btnCerrarTxt}>✕</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  barra: {
    width: '100%',
    backgroundColor: '#E8F5E9',
    borderBottomWidth: 1,
    borderBottomColor: '#C8E6C9',
    paddingVertical: 10,
    paddingHorizontal: 16,
  },
  contenido: {
    width: '100%',
    maxWidth: 960,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  textos: {
    flex: 1,
    minWidth: 0,
  },
  titulo: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#1B5E20',
  },
  subtitulo: {
    fontSize: 12,
    color: '#2E7D32',
    marginTop: 2,
  },
  acciones: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  btnInstalar: {
    backgroundColor: '#2E7D32',
    paddingVertical: 7,
    paddingHorizontal: 14,
    borderRadius: 8,
  },
  btnDeshabilitado: {
    opacity: 0.7,
  },
  btnInstalarTxt: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: 'bold',
  },
  btnCerrar: {
    paddingVertical: 6,
    paddingHorizontal: 8,
    borderRadius: 6,
  },
  btnCerrarTxt: {
    color: '#1B5E20',
    fontSize: 15,
    fontWeight: 'bold',
  },
});
