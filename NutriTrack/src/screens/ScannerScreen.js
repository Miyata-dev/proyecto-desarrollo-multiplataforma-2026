import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TextInput,
  TouchableOpacity,
  FlatList,
  ActivityIndicator,
  Platform,
} from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { listarAlimentos } from '../repositories/nutricionRepository';
import { buscarProductoPorCodigo } from '../services/escanerService';

// Tipos de código de barras de productos de consumo (EAN/UPC).
const TIPOS_CODIGO = ['ean13', 'ean8', 'upc_a', 'upc_e'];
const OBJETIVO_ESCANEO_MS = 1800; // RNF-01
const OBJETIVO_SQLITE_MS = 100;   // RNF-01
const ES_WEB = Platform.OS === 'web';

const ahora = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());

export default function ScannerScreen({ token, onAgregarAlimento, onVolver }) {
  const [permiso, solicitarPermiso] = useCameraPermissions();
  const [modo, setModo] = useState('camara'); // 'camara' | 'manual'
  const [linterna, setLinterna] = useState(false);
  const [alimento, setAlimento] = useState(null); // alimento detectado (vista previa)
  const [fuenteAlimento, setFuenteAlimento] = useState(null);
  const [cantidad, setCantidad] = useState(1);
  const [aviso, setAviso] = useState(null);
  const [metricas, setMetricas] = useState(null);
  const [buscando, setBuscando] = useState(false);
  const [codigoBuscando, setCodigoBuscando] = useState('');
  const [guardando, setGuardando] = useState(false);

  const [codigoInput, setCodigoInput] = useState('');
  const [busqueda, setBusqueda] = useState('');
  const [catalogo, setCatalogo] = useState([]);
  const [catalogoVersion, setCatalogoVersion] = useState(0);

  const bloqueado = useRef(false); // evita procesar el mismo código varias veces
  const inicioCamara = useRef(null);

  // Catálogo local (SQLite en móvil, IndexedDB en PWA web) para la lista de búsqueda manual
  useEffect(() => {
    listarAlimentos(busqueda).then(setCatalogo).catch(() => setCatalogo([]));
  }, [busqueda, catalogoVersion]);

  // ---- núcleo: buscar en repositorio local -> Backend (Postgres + Open Food Facts) -> Open Food Facts ----
  const procesarCodigo = useCallback(async (codigo, origen, tEscaneo = null) => {
    const limpio = String(codigo || '').trim();
    if (!limpio) return;

    setAviso(null);
    setBuscando(true);
    setCodigoBuscando(limpio);

    try {
      const resultado = await buscarProductoPorCodigo(limpio, { token });
      setMetricas({
        origen,
        tEscaneo,
        tSqlite: resultado.tSqlite,
        tApi: resultado.tApi,
        fuente: resultado.fuente,
      });

      if (resultado.alimento) {
        setAviso(null);
        setCantidad(1);
        setAlimento(resultado.alimento);
        setFuenteAlimento(resultado.fuente);
        if (resultado.fuente !== 'Catálogo local') {
          setCatalogoVersion((v) => v + 1);
        }
      } else {
        setAviso(
          resultado.sinRed
            ? `No encontramos el código ${limpio} en el catálogo local y no hay conexión para consultar Open Food Facts.`
            : `No encontramos información nutricional para el código ${limpio} en el catálogo ni en Open Food Facts. Puedes buscar otro producto.`
        );
        setTimeout(() => { bloqueado.current = false; }, 1500);
      }
    } catch {
      setAviso('Ocurrió un error al consultar la información nutricional del producto.');
      bloqueado.current = false;
    } finally {
      setBuscando(false);
      setCodigoBuscando('');
    }
  }, [token]);

  const alDetectarCodigo = useCallback(({ data }) => {
    if (bloqueado.current || buscando) return;
    bloqueado.current = true;
    const tEscaneo = inicioCamara.current ? Math.round(ahora() - inicioCamara.current) : null;
    procesarCodigo(data, 'Cámara', tEscaneo);
  }, [procesarCodigo, buscando]);

  const buscarManual = () => {
    const codigo = codigoInput.trim();
    if (!codigo) {
      setAviso('Ingresa un código de barras para buscar.');
      return;
    }
    if (buscando) return;
    procesarCodigo(codigo, 'Manual');
  };

  const cancelarVistaPrevia = () => {
    setAlimento(null);
    setFuenteAlimento(null);
    setMetricas(null);
    bloqueado.current = false;
  };

  const confirmar = async () => {
    try {
      setGuardando(true);
      await onAgregarAlimento(alimento, cantidad);
      onVolver();
    } catch {
      setAviso('No se pudo guardar el registro. Inténtalo de nuevo.');
    } finally {
      setGuardando(false);
    }
  };

  const cambiarAManual = (mensaje) => {
    if (mensaje) setAviso(mensaje);
    setModo('manual');
  };

  // ---------- vista previa con macronutrientes ----------
  const renderVistaPrevia = () => (
    <View style={styles.preview}>
      <View style={styles.previewHeader}>
        <Text style={styles.previewTitulo}>Alimento detectado</Text>
        {!!fuenteAlimento && (
          <View style={styles.fuenteBadge}>
            <Text style={styles.fuenteBadgeTxt}>{fuenteAlimento}</Text>
          </View>
        )}
      </View>

      <Text style={styles.previewNombre}>{alimento.nombre}</Text>
      <Text style={styles.previewCodigo}>Código: {alimento.codigoBarras}</Text>
      <Text style={styles.previewKcal}>{Math.round(alimento.calorias * cantidad)} kcal</Text>

      <View style={styles.macrosRow}>
        <Macro label="Proteínas" valor={alimento.proteinas * cantidad} color="#4CAF50" />
        <Macro label="Carbos" valor={alimento.carbohidratos * cantidad} color="#FF9800" />
        <Macro label="Grasas" valor={alimento.grasas * cantidad} color="#F44336" />
      </View>

      <View style={styles.cantidadRow}>
        <Text style={styles.cantidadLabel}>Porciones</Text>
        <View style={styles.stepper}>
          <TouchableOpacity style={styles.stepBtn} onPress={() => setCantidad((c) => Math.max(1, c - 1))}>
            <Text style={styles.stepTxt}>−</Text>
          </TouchableOpacity>
          <Text style={styles.cantidadValor}>{cantidad}</Text>
          <TouchableOpacity style={styles.stepBtn} onPress={() => setCantidad((c) => c + 1)}>
            <Text style={styles.stepTxt}>+</Text>
          </TouchableOpacity>
        </View>
      </View>

      {__DEV__ && metricas && <Metricas m={metricas} />}

      <View style={styles.previewBtns}>
        <TouchableOpacity style={[styles.btn, styles.btnSecundario]} onPress={cancelarVistaPrevia} disabled={guardando}>
          <Text style={styles.btnSecundarioTxt}>Cancelar</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.btn, guardando && { opacity: 0.7 }]} onPress={confirmar} disabled={guardando}>
          {guardando ? <ActivityIndicator color="#FFF" /> : <Text style={styles.btnTxt}>Confirmar registro</Text>}
        </TouchableOpacity>
      </View>
    </View>
  );

  // ---------- modo cámara ----------
  const renderCamara = () => {
    if (!permiso) {
      return <View style={styles.camaraBox}><ActivityIndicator color="#FFF" /></View>;
    }
    if (!permiso.granted) {
      return (
        <View style={styles.camaraBox}>
          <Text style={styles.camaraMsg}>Necesitamos acceso a la cámara para escanear códigos de barras.</Text>
          {permiso.canAskAgain ? (
            <TouchableOpacity style={styles.btn} onPress={solicitarPermiso}>
              <Text style={styles.btnTxt}>Permitir cámara</Text>
            </TouchableOpacity>
          ) : (
            <Text style={styles.camaraMsg}>Habilita el permiso en los ajustes del dispositivo o usa la entrada manual.</Text>
          )}
        </View>
      );
    }
    return (
      <View style={styles.camaraBox}>
        <CameraView
          style={StyleSheet.absoluteFill}
          facing="back"
          enableTorch={linterna}
          barcodeScannerSettings={{ barcodeTypes: TIPOS_CODIGO }}
          onCameraReady={() => { inicioCamara.current = ahora(); }}
          onBarcodeScanned={alDetectarCodigo}
          onMountError={() => cambiarAManual('No se pudo iniciar la cámara. Usa la entrada manual.')}
        />
        <View style={styles.marco} pointerEvents="none" />
        {!ES_WEB && (
          <TouchableOpacity style={styles.linternaBtn} onPress={() => setLinterna((v) => !v)}>
            <Text style={styles.linternaTxt}>{linterna ? '🔦 Apagar luz' : '🔦 Encender luz'}</Text>
          </TouchableOpacity>
        )}
      </View>
    );
  };

  // ---------- modo manual (contingencia R-02 + búsqueda en Open Food Facts) ----------
  const renderManual = () => (
    <View style={{ flex: 1 }}>
      <Text style={styles.seccion}>Código de barras (catálogo u Open Food Facts)</Text>
      <View style={styles.manualRow}>
        <TextInput
          style={styles.input}
          placeholder="Ej: 7801610001622 o 3017620422003"
          keyboardType="numeric"
          value={codigoInput}
          onChangeText={setCodigoInput}
          onSubmitEditing={buscarManual}
          editable={!buscando}
        />
        <TouchableOpacity
          style={[styles.btn, { paddingHorizontal: 18 }, buscando && { opacity: 0.7 }]}
          onPress={buscarManual}
          disabled={buscando}
        >
          {buscando ? <ActivityIndicator color="#FFF" size="small" /> : <Text style={styles.btnTxt}>Buscar</Text>}
        </TouchableOpacity>
      </View>

      <Text style={styles.seccion}>O buscar por nombre</Text>
      <TextInput
        style={[styles.input, { marginBottom: 10 }]}
        placeholder="Ej: avena, coca-cola, nutella..."
        value={busqueda}
        onChangeText={setBusqueda}
      />
      <FlatList
        data={catalogo}
        keyExtractor={(item) => item.codigoBarras}
        renderItem={({ item }) => (
          <TouchableOpacity style={styles.foodCard} onPress={() => procesarCodigo(item.codigoBarras, 'Catálogo')}>
            <View style={{ flex: 1, paddingRight: 8 }}>
              <Text style={styles.foodName}>{item.nombre}</Text>
              <Text style={styles.foodDetails}>
                P: {item.proteinas}g | C: {item.carbohidratos}g | G: {item.grasas}g
              </Text>
            </View>
            <Text style={styles.foodKcal}>{item.calorias} kcal</Text>
          </TouchableOpacity>
        )}
        ListEmptyComponent={<Text style={styles.vacio}>Sin resultados en el catálogo.</Text>}
      />
    </View>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={onVolver}>
          <Text style={styles.backTxt}>← Volver</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitulo}>Registrar alimento</Text>
      </View>

      <View style={styles.content}>
        {alimento ? (
          renderVistaPrevia()
        ) : (
          <>
            <View style={styles.tabs}>
              <TouchableOpacity
                style={[styles.tab, modo === 'camara' && styles.tabActiva]}
                onPress={() => { setAviso(null); setModo('camara'); }}
              >
                <Text style={[styles.tabTxt, modo === 'camara' && styles.tabTxtActiva]}>📷 Escanear</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.tab, modo === 'manual' && styles.tabActiva]}
                onPress={() => setModo('manual')}
              >
                <Text style={[styles.tabTxt, modo === 'manual' && styles.tabTxtActiva]}>⌨️ Manual</Text>
              </TouchableOpacity>
            </View>

            {buscando && (
              <View style={styles.buscandoBox}>
                <ActivityIndicator color="#2E7D32" size="small" />
                <Text style={styles.buscandoTxt}>
                  Buscando información nutricional ({codigoBuscando})…
                </Text>
              </View>
            )}

            {aviso && <Text style={styles.aviso}>{aviso}</Text>}

            {modo === 'camara' ? (
              <>
                {renderCamara()}
                <TouchableOpacity onPress={() => cambiarAManual('¿Poca luz o prefieres escribirlo? Ingresa cualquier código de barras.')}>
                  <Text style={styles.link}>¿No logras escanear? Ingresar código manualmente</Text>
                </TouchableOpacity>
              </>
            ) : (
              renderManual()
            )}
          </>
        )}
      </View>
    </View>
  );
}

function Macro({ label, valor, color }) {
  return (
    <View style={[styles.macroCard, { borderLeftColor: color }]}>
      <Text style={styles.macroValor}>{valor.toFixed(1)}g</Text>
      <Text style={styles.macroLabel}>{label}</Text>
    </View>
  );
}

// Solo en desarrollo: evidencia para validar los RNF de rendimiento.
function Metricas({ m }) {
  const escOk = m.tEscaneo == null || m.tEscaneo <= OBJETIVO_ESCANEO_MS;
  const dbOk = m.tSqlite == null || m.tSqlite <= OBJETIVO_SQLITE_MS;
  return (
    <Text style={styles.metricas}>
      {m.origen}
      {m.tEscaneo != null ? ` · escaneo ${m.tEscaneo} ms ${escOk ? '✓' : '✗'}` : ''}
      {m.tSqlite != null ? ` · SQLite ${m.tSqlite} ms ${dbOk ? '✓' : '✗'}` : ''}
      {m.tApi != null ? ` · API ${m.tApi} ms` : ''}
    </Text>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8F9FA' },
  header: { flexDirection: 'row', alignItems: 'center', padding: 16, backgroundColor: '#FFF', borderBottomWidth: 1, borderBottomColor: '#E9ECEF' },
  backBtn: { padding: 8, marginRight: 12 },
  backTxt: { color: '#2E7D32', fontWeight: 'bold', fontSize: 16 },
  headerTitulo: { fontSize: 20, fontWeight: 'bold', color: '#212529' },
  content: { flex: 1, padding: 16, maxWidth: 600, width: '100%', alignSelf: 'center' },

  tabs: { flexDirection: 'row', backgroundColor: '#E9ECEF', borderRadius: 10, padding: 4, marginBottom: 12 },
  tab: { flex: 1, paddingVertical: 10, borderRadius: 8, alignItems: 'center' },
  tabActiva: { backgroundColor: '#FFF' },
  tabTxt: { color: '#6C757D', fontWeight: '600' },
  tabTxtActiva: { color: '#2E7D32' },

  buscandoBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#E8F5E9',
    borderWidth: 1,
    borderColor: '#C8E6C9',
    padding: 10,
    borderRadius: 8,
    marginBottom: 12,
  },
  buscandoTxt: { color: '#1B5E20', fontSize: 13, fontWeight: '600', flex: 1 },

  aviso: { backgroundColor: '#FFF3CD', color: '#664D03', padding: 10, borderRadius: 8, marginBottom: 12, fontSize: 13 },

  camaraBox: { height: 340, backgroundColor: '#212529', borderRadius: 14, overflow: 'hidden', justifyContent: 'center', alignItems: 'center', padding: 16, marginBottom: 12 },
  camaraMsg: { color: '#CED4DA', textAlign: 'center', marginBottom: 12 },
  marco: { width: '75%', height: 120, borderWidth: 3, borderColor: '#66BB6A', borderRadius: 12 },
  linternaBtn: { position: 'absolute', bottom: 12, alignSelf: 'center', backgroundColor: 'rgba(0,0,0,0.6)', paddingVertical: 8, paddingHorizontal: 14, borderRadius: 20 },
  linternaTxt: { color: '#FFF', fontWeight: '600' },
  link: { color: '#2E7D32', fontWeight: '600', textAlign: 'center', padding: 8 },

  seccion: { fontSize: 15, fontWeight: 'bold', color: '#495057', marginBottom: 8 },
  manualRow: { flexDirection: 'row', gap: 8, marginBottom: 18 },
  input: { flex: 1, backgroundColor: '#FFF', borderWidth: 1, borderColor: '#CED4DA', borderRadius: 8, paddingHorizontal: 12, paddingVertical: 10, fontSize: 15 },
  foodCard: { backgroundColor: '#FFF', padding: 14, borderRadius: 10, marginBottom: 8, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderWidth: 1, borderColor: '#E9ECEF' },
  foodName: { fontSize: 15, fontWeight: 'bold', color: '#212529' },
  foodDetails: { fontSize: 12, color: '#6C757D', marginTop: 4 },
  foodKcal: { fontSize: 16, fontWeight: 'bold', color: '#2E7D32' },
  vacio: { textAlign: 'center', color: '#6C757D', marginTop: 20 },

  btn: { backgroundColor: '#2E7D32', paddingVertical: 12, paddingHorizontal: 16, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  btnTxt: { color: '#FFF', fontWeight: 'bold', fontSize: 15 },
  btnSecundario: { backgroundColor: '#E9ECEF' },
  btnSecundarioTxt: { color: '#495057', fontWeight: 'bold', fontSize: 15 },

  preview: { backgroundColor: '#FFF', borderRadius: 16, padding: 20, elevation: 3, shadowColor: '#000', shadowOpacity: 0.08, shadowRadius: 8 },
  previewHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  previewTitulo: { fontSize: 13, color: '#6C757D', fontWeight: '600' },
  fuenteBadge: { backgroundColor: '#E8F5E9', paddingVertical: 3, paddingHorizontal: 8, borderRadius: 12 },
  fuenteBadgeTxt: { color: '#2E7D32', fontSize: 11, fontWeight: '700' },
  previewNombre: { fontSize: 20, fontWeight: 'bold', color: '#212529', marginTop: 6 },
  previewCodigo: { fontSize: 12, color: '#6C757D', marginTop: 2 },
  previewKcal: { fontSize: 34, fontWeight: 'bold', color: '#2E7D32', marginVertical: 10 },
  macrosRow: { flexDirection: 'row', gap: 8, marginBottom: 16 },
  macroCard: { flex: 1, backgroundColor: '#F8F9FA', padding: 10, borderRadius: 10, borderLeftWidth: 4, alignItems: 'center' },
  macroValor: { fontSize: 16, fontWeight: 'bold', color: '#212529' },
  macroLabel: { fontSize: 12, color: '#6C757D', marginTop: 2 },
  cantidadRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 },
  cantidadLabel: { fontSize: 15, fontWeight: '600', color: '#343A40' },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  stepBtn: { width: 36, height: 36, borderRadius: 18, backgroundColor: '#E9ECEF', alignItems: 'center', justifyContent: 'center' },
  stepTxt: { fontSize: 20, fontWeight: 'bold', color: '#495057' },
  cantidadValor: { fontSize: 18, fontWeight: 'bold', minWidth: 24, textAlign: 'center' },
  previewBtns: { flexDirection: 'row', gap: 10 },
  metricas: { fontSize: 11, color: '#6C757D', marginBottom: 12, textAlign: 'center' },
});
