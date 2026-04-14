import TextRecognition from '@react-native-ml-kit/text-recognition';
import { CameraView, useCameraPermissions } from 'expo-camera';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Animated,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  Vibration,
  View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { RootStackParamList } from '../types';
import { saveEntry } from '../services/storage';
import { extractPlateFromText, formatPlate, isValidPlate } from '../utils/plate';

type Nav = StackNavigationProp<RootStackParamList>;
type Step = 'camera' | 'confirm';

const SCAN_INTERVAL_MS = 1500;

export default function CameraScreen() {
  const navigation = useNavigation<Nav>();
  const [permission, requestPermission] = useCameraPermissions();
  const cameraRef = useRef<CameraView>(null);

  const [step, setStep] = useState<Step>('camera');
  const [plate, setPlate] = useState('');
  const [capturedUri, setCapturedUri] = useState<string | undefined>();
  const [ocrSuggestion, setOcrSuggestion] = useState<string | null>(null);

  // Live detection state
  const [isScanning, setIsScanning] = useState(false);
  const [liveDetected, setLiveDetected] = useState<string | null>(null);
  const scanningRef = useRef(false);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const pulseAnim = useRef(new Animated.Value(1)).current;

  // Pulse animation for the scan frame
  useEffect(() => {
    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1.04, duration: 700, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1, duration: 700, useNativeDriver: true }),
      ])
    );
    pulse.start();
    return () => pulse.stop();
  }, [pulseAnim]);

  const stopAutoScan = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    scanningRef.current = false;
    setIsScanning(false);
    setLiveDetected(null);
  }, []);

  const doScan = useCallback(async () => {
    if (scanningRef.current || !cameraRef.current) return;
    scanningRef.current = true;
    try {
      const photo = await cameraRef.current.takePictureAsync({ quality: 0.7, skipProcessing: true });
      if (!photo?.uri) return;
      const result = await TextRecognition.recognize(photo.uri);
      const allText = result.blocks.map((b) => b.text).join('\n');
      const detected = extractPlateFromText(allText);
      if (detected) {
        stopAutoScan();
        Vibration.vibrate(120);
        setCapturedUri(photo.uri);
        setOcrSuggestion(detected);
        setPlate(detected);
        setLiveDetected(detected);
        // Brief pause to show detection, then go to confirm
        setTimeout(() => setStep('confirm'), 600);
      }
    } catch {
      // silently ignore scan errors — will retry on next interval
    } finally {
      scanningRef.current = false;
    }
  }, [stopAutoScan]);

  const startAutoScan = useCallback(() => {
    setIsScanning(true);
    setLiveDetected(null);
    intervalRef.current = setInterval(doScan, SCAN_INTERVAL_MS);
  }, [doScan]);

  // Start auto scan when camera step is shown
  useEffect(() => {
    if (step === 'camera') {
      const timer = setTimeout(startAutoScan, 500);
      return () => {
        clearTimeout(timer);
        stopAutoScan();
      };
    }
  }, [step, startAutoScan, stopAutoScan]);

  const handleManualCapture = async () => {
    stopAutoScan();
    setIsScanning(true);
    try {
      const photo = await cameraRef.current?.takePictureAsync({ quality: 0.9 });
      if (!photo?.uri) throw new Error('Foto não capturada');
      setCapturedUri(photo.uri);
      const result = await TextRecognition.recognize(photo.uri);
      const allText = result.blocks.map((b) => b.text).join('\n');
      const detected = extractPlateFromText(allText);
      setOcrSuggestion(detected);
      setPlate(detected ?? '');
      setStep('confirm');
    } catch {
      Alert.alert('Erro', 'Não foi possível processar a imagem. Insira a placa manualmente.');
      setStep('confirm');
    } finally {
      setIsScanning(false);
    }
  };

  const handleSave = async () => {
    const cleaned = plate.trim().toUpperCase();
    if (!isValidPlate(cleaned)) {
      Alert.alert('Placa inválida', 'Insira uma placa válida (ex: ABC-1234 ou ABC1D23).');
      return;
    }
    const formatted = formatPlate(cleaned);
    const entry = {
      id: Date.now().toString(),
      plate: formatted,
      entryTime: new Date().toISOString(),
      imageUri: capturedUri,
    };
    await saveEntry(entry);
    navigation.navigate('Ticket', { entryId: entry.id });
  };

  if (!permission) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={PRIMARY} />
      </View>
    );
  }

  if (!permission.granted) {
    return (
      <View style={styles.centered}>
        <Text style={styles.permissionTitle}>Permissão de câmera necessária</Text>
        <Text style={styles.permissionText}>
          Para ler as placas dos veículos, precisamos de acesso à câmera.
        </Text>
        <TouchableOpacity style={styles.permissionBtn} onPress={requestPermission}>
          <Text style={styles.permissionBtnText}>Permitir Câmera</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.manualBtn} onPress={() => { stopAutoScan(); setStep('confirm'); }}>
          <Text style={styles.manualBtnText}>Digitar placa manualmente</Text>
        </TouchableOpacity>
      </View>
    );
  }

  // ── Confirm step ──────────────────────────────────────────────────────────
  if (step === 'confirm') {
    return (
      <View style={styles.container}>
        <View style={styles.confirmHeader}>
          <TouchableOpacity onPress={() => { setPlate(''); setOcrSuggestion(null); setLiveDetected(null); setStep('camera'); }} style={styles.backBtn}>
            <Text style={styles.backBtnText}>← Voltar</Text>
          </TouchableOpacity>
          <Text style={styles.confirmTitle}>Confirmar Placa</Text>
        </View>

        <View style={styles.confirmBody}>
          {ocrSuggestion ? (
            <View style={styles.ocrInfo}>
              <Text style={styles.ocrLabel}>
                {liveDetected ? '✓ Placa detectada automaticamente:' : 'Placa detectada na foto:'}
              </Text>
              <View style={styles.ocrPlate}>
                <Text style={styles.ocrPlateText}>{ocrSuggestion}</Text>
              </View>
            </View>
          ) : (
            <View style={styles.ocrInfo}>
              <Text style={styles.ocrLabelWarn}>
                Nenhuma placa detectada. Por favor, insira manualmente.
              </Text>
            </View>
          )}

          <Text style={styles.inputLabel}>Placa do veículo</Text>
          <TextInput
            style={styles.plateInput}
            value={plate}
            onChangeText={(t) => setPlate(t.toUpperCase())}
            placeholder="ABC-1234 ou ABC1D23"
            placeholderTextColor="#aaa"
            autoCapitalize="characters"
            maxLength={8}
            autoCorrect={false}
          />
          <Text style={styles.inputHint}>Formatos aceitos: ABC-1234 (antigo) ou ABC1D23 (Mercosul)</Text>

          <TouchableOpacity style={styles.saveBtn} onPress={handleSave}>
            <Text style={styles.saveBtnText}>Registrar Entrada</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.retakeBtn} onPress={() => {
            setPlate(''); setOcrSuggestion(null); setLiveDetected(null); setStep('camera');
          }}>
            <Text style={styles.retakeBtnText}>Tirar nova foto</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  // ── Camera step ───────────────────────────────────────────────────────────
  return (
    <View style={styles.container}>
      <CameraView ref={cameraRef} style={styles.camera} facing="back">
        <View style={styles.overlay}>
          {/* Top bar */}
          <View style={styles.topBar}>
            <TouchableOpacity onPress={() => { stopAutoScan(); navigation.goBack(); }} style={styles.backBtn}>
              <Text style={styles.backBtnText}>← Voltar</Text>
            </TouchableOpacity>
            <Text style={styles.cameraTitle}>Escanear Placa</Text>
          </View>

          {/* Scan area */}
          <View style={styles.scanArea}>
            <Animated.View style={[styles.scanFrame, { transform: [{ scale: pulseAnim }] }]}>
              <View style={[styles.corner, styles.cornerTL]} />
              <View style={[styles.corner, styles.cornerTR]} />
              <View style={[styles.corner, styles.cornerBL]} />
              <View style={[styles.corner, styles.cornerBR]} />
            </Animated.View>

            {isScanning ? (
              <View style={styles.scanStatusBox}>
                <ActivityIndicator size="small" color="#FFC300" style={{ marginRight: 8 }} />
                <Text style={styles.scanStatusText}>Buscando placa...</Text>
              </View>
            ) : (
              <View style={styles.scanStatusBox}>
                <Text style={styles.scanHint}>Posicione a placa dentro do quadro</Text>
              </View>
            )}
          </View>

          {/* Bottom bar */}
          <View style={styles.bottomBar}>
            {isScanning ? (
              <TouchableOpacity style={styles.captureBtn} onPress={handleManualCapture}>
                <View style={styles.captureBtnInner} />
              </TouchableOpacity>
            ) : (
              <TouchableOpacity style={styles.captureBtn} onPress={handleManualCapture}>
                <View style={styles.captureBtnInner} />
              </TouchableOpacity>
            )}
            <TouchableOpacity
              style={styles.manualEntryBtn}
              onPress={() => { stopAutoScan(); setStep('confirm'); setOcrSuggestion(null); }}
            >
              <Text style={styles.manualEntryText}>Digitar manualmente</Text>
            </TouchableOpacity>
          </View>
        </View>
      </CameraView>
    </View>
  );
}

const PRIMARY = '#1A73E8';

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 32, backgroundColor: '#fff' },
  camera: { flex: 1 },
  overlay: { flex: 1, backgroundColor: 'transparent', justifyContent: 'space-between' },

  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 56,
    paddingHorizontal: 20,
    paddingBottom: 12,
    backgroundColor: 'rgba(0,0,0,0.55)',
    gap: 12,
  },
  cameraTitle: { color: '#fff', fontSize: 18, fontWeight: '700' },

  scanArea: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 20 },
  scanFrame: { width: 300, height: 100, position: 'relative' },
  corner: { position: 'absolute', width: 26, height: 26, borderColor: '#FFC300', borderWidth: 3 },
  cornerTL: { top: 0, left: 0, borderRightWidth: 0, borderBottomWidth: 0 },
  cornerTR: { top: 0, right: 0, borderLeftWidth: 0, borderBottomWidth: 0 },
  cornerBL: { bottom: 0, left: 0, borderRightWidth: 0, borderTopWidth: 0 },
  cornerBR: { bottom: 0, right: 0, borderLeftWidth: 0, borderTopWidth: 0 },

  scanStatusBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.65)',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  scanStatusText: { color: '#FFC300', fontSize: 14, fontWeight: '600' },
  scanHint: { color: '#fff', fontSize: 14 },

  bottomBar: {
    alignItems: 'center',
    paddingBottom: 48,
    paddingTop: 24,
    backgroundColor: 'rgba(0,0,0,0.55)',
    gap: 16,
  },
  captureBtn: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: 'rgba(255,255,255,0.25)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: '#fff',
  },
  captureBtnInner: { width: 56, height: 56, borderRadius: 28, backgroundColor: '#fff' },
  manualEntryBtn: { paddingVertical: 8, paddingHorizontal: 24 },
  manualEntryText: { color: '#fff', fontSize: 14, textDecorationLine: 'underline' },

  backBtn: { paddingVertical: 6, paddingHorizontal: 4 },
  backBtnText: { color: '#fff', fontSize: 16 },

  // Confirm step
  confirmHeader: {
    backgroundColor: PRIMARY,
    paddingTop: 56,
    paddingBottom: 16,
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  confirmTitle: { color: '#fff', fontSize: 20, fontWeight: '700' },
  confirmBody: { flex: 1, backgroundColor: '#F8F9FA', padding: 24 },
  ocrInfo: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: '#E8EAED',
  },
  ocrLabel: { fontSize: 13, color: '#34A853', fontWeight: '600', marginBottom: 8 },
  ocrLabelWarn: { fontSize: 14, color: '#F57C00', lineHeight: 20 },
  ocrPlate: {
    backgroundColor: '#1A1A2E',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: '#FFC300',
    alignSelf: 'flex-start',
  },
  ocrPlateText: { color: '#fff', fontWeight: '900', fontSize: 22, letterSpacing: 3, fontFamily: 'monospace' },
  inputLabel: { fontSize: 14, fontWeight: '600', color: '#202124', marginBottom: 8 },
  plateInput: {
    backgroundColor: '#fff',
    borderWidth: 2,
    borderColor: PRIMARY,
    borderRadius: 10,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 22,
    fontWeight: '700',
    letterSpacing: 3,
    color: '#202124',
    fontFamily: 'monospace',
    textAlign: 'center',
  },
  inputHint: { fontSize: 12, color: '#9AA0A6', marginTop: 6, marginBottom: 32 },
  saveBtn: {
    backgroundColor: '#34A853',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 12,
  },
  saveBtnText: { color: '#fff', fontWeight: '700', fontSize: 16 },
  retakeBtn: { paddingVertical: 12, alignItems: 'center' },
  retakeBtnText: { color: PRIMARY, fontSize: 14, fontWeight: '600' },

  // Permission
  permissionTitle: { fontSize: 22, fontWeight: '700', color: '#202124', marginBottom: 12 },
  permissionText: { fontSize: 15, color: '#5F6368', textAlign: 'center', marginBottom: 32, lineHeight: 22 },
  permissionBtn: {
    backgroundColor: PRIMARY, paddingHorizontal: 28, paddingVertical: 14, borderRadius: 28, marginBottom: 12,
  },
  permissionBtnText: { color: '#fff', fontWeight: '700', fontSize: 16 },
  manualBtn: { paddingVertical: 8 },
  manualBtnText: { color: PRIMARY, fontSize: 14, fontWeight: '600', textDecorationLine: 'underline' },
});
