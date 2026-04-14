import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { PricingBand, PricingConfig } from '../types';
import {
  DEFAULT_PRICING,
  formatCurrency,
  fractionLabel,
  getPricingConfig,
  savePricingConfig,
} from '../services/pricing';

const FRACTION_OPTIONS = [15, 30, 60];

export default function PricingScreen() {
  const navigation = useNavigation();
  const [config, setConfig] = useState<PricingConfig>(DEFAULT_PRICING);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    getPricingConfig().then(setConfig);
  }, []);

  const handleSave = useCallback(async () => {
    // Validate: at least one band, last band must be unlimited
    if (config.bands.length === 0) {
      Alert.alert('Erro', 'Adicione pelo menos uma faixa de preço.');
      return;
    }
    const lastBand = config.bands[config.bands.length - 1];
    if (lastBand.upToMinutes !== null) {
      Alert.alert('Atenção', 'A última faixa deve ter limite de tempo "Sem limite" para cobrir qualquer permanência.');
      return;
    }
    for (const band of config.bands) {
      if (band.ratePerFraction <= 0) {
        Alert.alert('Erro', `A faixa "${band.label}" precisa de um valor maior que zero.`);
        return;
      }
    }
    await savePricingConfig(config);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  }, [config]);

  const updateBand = (id: string, changes: Partial<PricingBand>) => {
    setConfig((prev) => ({
      ...prev,
      bands: prev.bands.map((b) => (b.id === id ? { ...b, ...changes } : b)),
    }));
  };

  const addBand = () => {
    const lastBand = config.bands[config.bands.length - 1];
    // Insert a new finite band before the last unlimited one
    const newBand: PricingBand = {
      id: Date.now().toString(),
      label: 'Nova faixa',
      upToMinutes: (lastBand?.upToMinutes ?? 120) + 60,
      ratePerFraction: 3.0,
      fractionMinutes: 60,
    };
    const insertAt = config.bands.length - 1;
    const newBands = [...config.bands];
    newBands.splice(insertAt, 0, newBand);
    setConfig((prev) => ({ ...prev, bands: newBands }));
  };

  const removeBand = (id: string) => {
    if (config.bands.length <= 1) {
      Alert.alert('Erro', 'É necessário ter ao menos uma faixa.');
      return;
    }
    setConfig((prev) => ({ ...prev, bands: prev.bands.filter((b) => b.id !== id) }));
  };

  const resetToDefault = () => {
    Alert.alert('Restaurar padrão', 'Deseja restaurar a tabela de preços padrão?', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Restaurar', onPress: () => setConfig(DEFAULT_PRICING) },
    ]);
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <Text style={styles.backBtnText}>← Voltar</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Tabela de Preços</Text>
          <TouchableOpacity onPress={handleSave} style={styles.saveBtn}>
            <Text style={styles.saveBtnText}>{saved ? '✓ Salvo' : 'Salvar'}</Text>
          </TouchableOpacity>
        </View>

        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          {/* Info card */}
          <View style={styles.infoCard}>
            <Text style={styles.infoTitle}>Como funciona</Text>
            <Text style={styles.infoText}>
              O valor é calculado de forma progressiva por faixas. Cada faixa define um intervalo de tempo e o preço cobrado por fração dentro dela.
            </Text>
          </View>

          {/* Minimum */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Tempo mínimo cobrado</Text>
            <View style={styles.row}>
              <Text style={styles.rowLabel}>Mínimo (minutos)</Text>
              <TextInput
                style={styles.smallInput}
                value={String(config.minimumMinutes)}
                onChangeText={(v) => setConfig((p) => ({ ...p, minimumMinutes: parseInt(v) || 0 }))}
                keyboardType="numeric"
              />
            </View>
            <Text style={styles.hint}>Ex: 15 = cobra no mínimo 15 min mesmo que o veículo saia antes.</Text>
          </View>

          {/* Bands */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Faixas de preço</Text>
            {config.bands.map((band, index) => (
              <BandCard
                key={band.id}
                band={band}
                index={index}
                isLast={index === config.bands.length - 1}
                prevUpTo={index > 0 ? config.bands[index - 1].upToMinutes : 0}
                onUpdate={(changes) => updateBand(band.id, changes)}
                onRemove={() => removeBand(band.id)}
              />
            ))}
            <TouchableOpacity style={styles.addBandBtn} onPress={addBand}>
              <Text style={styles.addBandText}>+ Adicionar faixa</Text>
            </TouchableOpacity>
          </View>

          {/* Daily max */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Diária máxima</Text>
            <View style={styles.row}>
              <Text style={styles.rowLabel}>Cobrar diária máxima</Text>
              <Switch
                value={config.dailyMaxPrice !== null}
                onValueChange={(v) =>
                  setConfig((p) => ({ ...p, dailyMaxPrice: v ? 40.0 : null }))
                }
                trackColor={{ true: PRIMARY }}
              />
            </View>
            {config.dailyMaxPrice !== null && (
              <>
                <View style={styles.row}>
                  <Text style={styles.rowLabel}>Valor da diária (R$)</Text>
                  <TextInput
                    style={styles.smallInput}
                    value={String(config.dailyMaxPrice)}
                    onChangeText={(v) =>
                      setConfig((p) => ({ ...p, dailyMaxPrice: parseFloat(v.replace(',', '.')) || 0 }))
                    }
                    keyboardType="decimal-pad"
                  />
                </View>
                <Text style={styles.hint}>O total nunca ultrapassará este valor por período de 24h.</Text>
              </>
            )}
          </View>

          {/* Preview */}
          <PricingPreview config={config} />

          {/* Reset */}
          <TouchableOpacity style={styles.resetBtn} onPress={resetToDefault}>
            <Text style={styles.resetText}>Restaurar configuração padrão</Text>
          </TouchableOpacity>
        </ScrollView>
      </View>
    </KeyboardAvoidingView>
  );
}

function BandCard({
  band,
  index,
  isLast,
  prevUpTo,
  onUpdate,
  onRemove,
}: {
  band: PricingBand;
  index: number;
  isLast: boolean;
  prevUpTo: number | null;
  onUpdate: (c: Partial<PricingBand>) => void;
  onRemove: () => void;
}) {
  const fromMinutes = prevUpTo ?? 0;
  const fromLabel = fromMinutes === 0 ? 'Início' : minutesToLabel(fromMinutes);
  const toLabel = band.upToMinutes === null ? 'Sem limite' : minutesToLabel(band.upToMinutes);

  return (
    <View style={styles.bandCard}>
      <View style={styles.bandHeader}>
        <View style={styles.bandBadge}>
          <Text style={styles.bandBadgeText}>{index + 1}</Text>
        </View>
        <TextInput
          style={styles.bandLabelInput}
          value={band.label}
          onChangeText={(v) => onUpdate({ label: v })}
          placeholder="Nome da faixa"
          placeholderTextColor="#aaa"
        />
        <TouchableOpacity onPress={onRemove} style={styles.removeBtn}>
          <Text style={styles.removeBtnText}>✕</Text>
        </TouchableOpacity>
      </View>

      <Text style={styles.bandRange}>
        {fromLabel} → {toLabel}
      </Text>

      {/* Limit */}
      <View style={styles.bandRow}>
        <Text style={styles.bandRowLabel}>Limite desta faixa</Text>
        {isLast ? (
          <View style={styles.unlimitedBadge}>
            <Text style={styles.unlimitedText}>Sem limite</Text>
          </View>
        ) : (
          <View style={styles.inputWithUnit}>
            <TextInput
              style={styles.bandInput}
              value={band.upToMinutes === null ? '' : String(band.upToMinutes)}
              onChangeText={(v) => onUpdate({ upToMinutes: parseInt(v) || null })}
              keyboardType="numeric"
              placeholder="min"
              placeholderTextColor="#aaa"
            />
            <Text style={styles.unitLabel}>min</Text>
          </View>
        )}
      </View>

      {/* Rate */}
      <View style={styles.bandRow}>
        <Text style={styles.bandRowLabel}>Valor por fração (R$)</Text>
        <TextInput
          style={styles.bandInput}
          value={String(band.ratePerFraction)}
          onChangeText={(v) => onUpdate({ ratePerFraction: parseFloat(v.replace(',', '.')) || 0 })}
          keyboardType="decimal-pad"
        />
      </View>

      {/* Fraction selector */}
      <View style={styles.bandRow}>
        <Text style={styles.bandRowLabel}>Fração de cobrança</Text>
        <View style={styles.fractionBtns}>
          {FRACTION_OPTIONS.map((f) => (
            <TouchableOpacity
              key={f}
              style={[styles.fractionBtn, band.fractionMinutes === f && styles.fractionBtnActive]}
              onPress={() => onUpdate({ fractionMinutes: f })}
            >
              <Text style={[styles.fractionBtnText, band.fractionMinutes === f && styles.fractionBtnTextActive]}>
                {f === 60 ? '1h' : `${f}m`}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <Text style={styles.bandSummary}>
        {formatCurrency(band.ratePerFraction)} {fractionLabel(band.fractionMinutes)}
      </Text>
    </View>
  );
}

function PricingPreview({ config }: { config: PricingConfig }) {
  const examples = [30, 60, 90, 120, 180, 240, 360, 480];
  const { calcPrice, formatCurrency: fc } = require('../services/pricing');

  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>Simulação de preços</Text>
      <View style={styles.previewTable}>
        <View style={[styles.previewRow, styles.previewHeader]}>
          <Text style={[styles.previewCell, styles.previewHeaderText]}>Tempo</Text>
          <Text style={[styles.previewCell, styles.previewHeaderText, { textAlign: 'right' }]}>Total</Text>
        </View>
        {examples.map((min) => {
          const { total } = calcPrice(min, config);
          return (
            <View key={min} style={styles.previewRow}>
              <Text style={styles.previewCell}>{minutesToLabel(min)}</Text>
              <Text style={[styles.previewCell, styles.previewValue]}>{fc(total)}</Text>
            </View>
          );
        })}
        {config.dailyMaxPrice !== null && (
          <View style={[styles.previewRow, styles.previewDailyRow]}>
            <Text style={[styles.previewCell, styles.previewDailyText]}>Diária máxima</Text>
            <Text style={[styles.previewCell, styles.previewDailyText]}>{fc(config.dailyMaxPrice)}</Text>
          </View>
        )}
      </View>
    </View>
  );
}

function minutesToLabel(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h > 0 && m > 0) return `${h}h ${m}min`;
  if (h > 0) return `${h}h`;
  return `${m}min`;
}

const PRIMARY = '#1A73E8';
const BORDER = '#E8EAED';
const GREY = '#5F6368';
const LIGHT = '#F8F9FA';

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: LIGHT },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: PRIMARY,
    paddingHorizontal: 16,
    paddingTop: 56,
    paddingBottom: 16,
  },
  headerTitle: { color: '#fff', fontSize: 18, fontWeight: '700' },
  backBtn: { paddingVertical: 4, minWidth: 70 },
  backBtnText: { color: '#fff', fontSize: 15 },
  saveBtn: { backgroundColor: '#fff', paddingHorizontal: 14, paddingVertical: 7, borderRadius: 16, minWidth: 70, alignItems: 'center' },
  saveBtnText: { color: PRIMARY, fontWeight: '700', fontSize: 14 },

  content: { padding: 16, gap: 12, paddingBottom: 40 },

  infoCard: { backgroundColor: '#E8F0FE', borderRadius: 10, padding: 14, borderLeftWidth: 4, borderLeftColor: PRIMARY },
  infoTitle: { fontSize: 14, fontWeight: '700', color: PRIMARY, marginBottom: 4 },
  infoText: { fontSize: 13, color: '#3C4043', lineHeight: 18 },

  section: { backgroundColor: '#fff', borderRadius: 12, padding: 16, borderWidth: 1, borderColor: BORDER },
  sectionTitle: { fontSize: 15, fontWeight: '700', color: '#202124', marginBottom: 12 },

  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#F1F3F4' },
  rowLabel: { fontSize: 14, color: '#202124' },
  smallInput: { borderWidth: 1, borderColor: BORDER, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 6, fontSize: 15, fontWeight: '600', color: '#202124', minWidth: 64, textAlign: 'center' },
  hint: { fontSize: 12, color: GREY, marginTop: 6 },

  bandCard: { backgroundColor: LIGHT, borderRadius: 10, padding: 14, marginBottom: 10, borderWidth: 1, borderColor: BORDER },
  bandHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 6 },
  bandBadge: { width: 24, height: 24, borderRadius: 12, backgroundColor: PRIMARY, alignItems: 'center', justifyContent: 'center' },
  bandBadgeText: { color: '#fff', fontSize: 12, fontWeight: '700' },
  bandLabelInput: { flex: 1, borderBottomWidth: 1, borderBottomColor: BORDER, fontSize: 14, fontWeight: '600', color: '#202124', paddingVertical: 2 },
  removeBtn: { padding: 4 },
  removeBtnText: { color: '#EA4335', fontSize: 16, fontWeight: '700' },
  bandRange: { fontSize: 12, color: PRIMARY, fontWeight: '600', marginBottom: 10, paddingLeft: 32 },
  bandRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: '#F1F3F4' },
  bandRowLabel: { fontSize: 13, color: GREY },
  bandInput: { borderWidth: 1, borderColor: BORDER, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 5, fontSize: 14, fontWeight: '600', color: '#202124', minWidth: 64, textAlign: 'center' },
  inputWithUnit: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  unitLabel: { fontSize: 13, color: GREY },
  unlimitedBadge: { backgroundColor: '#E8F5E9', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  unlimitedText: { color: '#34A853', fontSize: 12, fontWeight: '600' },
  fractionBtns: { flexDirection: 'row', gap: 6 },
  fractionBtn: { paddingHorizontal: 12, paddingVertical: 5, borderRadius: 8, borderWidth: 1, borderColor: BORDER, backgroundColor: '#fff' },
  fractionBtnActive: { backgroundColor: PRIMARY, borderColor: PRIMARY },
  fractionBtnText: { fontSize: 13, color: GREY, fontWeight: '600' },
  fractionBtnTextActive: { color: '#fff' },
  bandSummary: { fontSize: 12, color: PRIMARY, fontWeight: '600', marginTop: 8, textAlign: 'right' },

  addBandBtn: { borderWidth: 1, borderColor: PRIMARY, borderStyle: 'dashed', borderRadius: 10, padding: 12, alignItems: 'center', marginTop: 4 },
  addBandText: { color: PRIMARY, fontWeight: '700', fontSize: 14 },

  previewTable: { borderRadius: 8, overflow: 'hidden', borderWidth: 1, borderColor: BORDER },
  previewRow: { flexDirection: 'row', paddingHorizontal: 12, paddingVertical: 9, borderBottomWidth: 1, borderBottomColor: '#F1F3F4' },
  previewHeader: { backgroundColor: '#F8F9FA' },
  previewHeaderText: { fontSize: 12, fontWeight: '700', color: GREY, flex: 1 },
  previewCell: { flex: 1, fontSize: 13, color: '#202124' },
  previewValue: { textAlign: 'right', fontWeight: '700', color: PRIMARY },
  previewDailyRow: { backgroundColor: '#E8F5E9' },
  previewDailyText: { flex: 1, fontSize: 13, fontWeight: '700', color: '#2E7D32' },

  resetBtn: { alignItems: 'center', padding: 14 },
  resetText: { color: '#EA4335', fontSize: 14, fontWeight: '600' },
});
