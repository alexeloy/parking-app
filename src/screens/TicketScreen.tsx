import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { ParkingEntry, PricingConfig, RootStackParamList } from '../types';
import { getEntryById, updateEntry } from '../services/storage';
import { calcPrice, formatCurrency, fractionLabel, getPricingConfig, PriceBreakdown } from '../services/pricing';
import { getPixConfig } from '../services/pixConfig';
import { PixConfig, generatePixPayload } from '../utils/pix';
import { calcDuration, calcDurationMs, formatDateTime } from '../utils/time';

type Nav = StackNavigationProp<RootStackParamList>;
type Route = RouteProp<RootStackParamList, 'Ticket'>;

export default function TicketScreen() {
  const navigation = useNavigation<Nav>();
  const route = useRoute<Route>();
  const { entryId } = route.params;

  const [entry, setEntry] = useState<ParkingEntry | null>(null);
  const [pricing, setPricing] = useState<PricingConfig | null>(null);
  const [pixConfig, setPixConfig] = useState<PixConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [showPixModal, setShowPixModal] = useState(false);

  const loadData = useCallback(async () => {
    const [e, p, pix] = await Promise.all([getEntryById(entryId), getPricingConfig(), getPixConfig()]);
    setEntry(e ?? null);
    setPricing(p);
    setPixConfig(pix);
    setLoading(false);
  }, [entryId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleExit = async () => {
    if (!entry) return;
    const updated: ParkingEntry = { ...entry, exitTime: new Date().toISOString() };
    await updateEntry(updated);
    setEntry(updated);
  };

  const generateHtml = (e: ParkingEntry, p: PricingConfig): string => {
    const duration = calcDuration(e.entryTime, e.exitTime);
    const totalMs = calcDurationMs(e.entryTime, e.exitTime);
    const totalMinutes = totalMs / 60000;
    const { total, breakdown } = calcPrice(totalMinutes, p);

    const breakdownRows = breakdown
      .map(
        (b) => `
      <div class="row">
        <span class="label">${b.bandLabel} (${b.fractions}x ${fractionLabel(b.fractionMinutes)})</span>
        <span class="value">R$ ${b.cost.toFixed(2)}</span>
      </div>`
      )
      .join('');

    return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8"/>
  <style>
    body { font-family: 'Courier New', monospace; max-width: 400px; margin: 0 auto; padding: 20px; background: #fff; }
    .header { text-align: center; border-bottom: 2px dashed #333; padding-bottom: 16px; margin-bottom: 16px; }
    .title { font-size: 24px; font-weight: bold; letter-spacing: 2px; }
    .subtitle { font-size: 14px; color: #555; margin-top: 4px; }
    .plate-box { text-align: center; margin: 16px 0; }
    .plate { display: inline-block; background: #1A1A2E; color: #FFC300; border: 3px solid #FFC300; padding: 8px 20px; font-size: 28px; font-weight: 900; letter-spacing: 4px; border-radius: 6px; }
    .row { display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px dotted #ccc; }
    .label { color: #555; font-size: 13px; }
    .value { font-weight: bold; font-size: 13px; }
    .duration-box { text-align: center; background: #F8F9FA; border: 1px solid #ddd; border-radius: 8px; padding: 16px; margin: 16px 0; }
    .duration-value { font-size: 32px; font-weight: 900; color: #1A73E8; }
    .breakdown-box { margin: 12px 0; }
    .breakdown-title { font-size: 12px; color: #888; font-weight: bold; letter-spacing: 1px; margin-bottom: 4px; }
    .price-box { text-align: center; background: #E8F5E9; border: 2px solid #34A853; border-radius: 8px; padding: 16px; margin: 16px 0; }
    .price-label { font-size: 13px; color: #2E7D32; }
    .price-value { font-size: 36px; font-weight: 900; color: #2E7D32; }
    .footer { text-align: center; border-top: 2px dashed #333; padding-top: 16px; margin-top: 16px; color: #888; font-size: 12px; }
    .ticket-id { font-size: 11px; color: #aaa; margin-top: 8px; }
  </style>
</head>
<body>
  <div class="header">
    <div class="title">🅿 ESTACIONAMENTO</div>
    <div class="subtitle">Comprovante de Estacionamento</div>
  </div>
  <div class="plate-box"><div class="plate">${e.plate}</div></div>
  <div class="row"><span class="label">Entrada</span><span class="value">${formatDateTime(e.entryTime)}</span></div>
  ${e.exitTime ? `<div class="row"><span class="label">Saída</span><span class="value">${formatDateTime(e.exitTime)}</span></div>` : ''}
  <div class="duration-box">
    <div class="label">TEMPO ESTACIONADO</div>
    <div class="duration-value">${duration}</div>
  </div>
  ${
    e.exitTime
      ? `<div class="breakdown-box">
          <div class="breakdown-title">DETALHAMENTO</div>
          ${breakdownRows}
        </div>
        <div class="price-box">
          <div class="price-label">TOTAL A PAGAR</div>
          <div class="price-value">R$ ${total.toFixed(2)}</div>
          ${p.dailyMaxPrice && total >= p.dailyMaxPrice ? `<div class="price-label" style="margin-top:4px">Diária máxima aplicada</div>` : ''}
        </div>`
      : ''
  }
  <div class="footer">
    <div>Obrigado pela preferência!</div>
    <div class="ticket-id">Ticket Nº ${e.id}</div>
    <div class="ticket-id">Gerado em ${new Date().toLocaleString('pt-BR')}</div>
  </div>
</body>
</html>`;
  };

  const handleShare = async () => {
    if (!entry || !pricing) return;
    setExporting(true);
    try {
      const html = generateHtml(entry, pricing);
      const { uri } = await Print.printToFileAsync({ html, base64: false });
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(uri, { mimeType: 'application/pdf', dialogTitle: `Ticket ${entry.plate}` });
      } else {
        Alert.alert('Compartilhamento não disponível neste dispositivo.');
      }
    } catch {
      Alert.alert('Erro ao exportar ticket.');
    } finally {
      setExporting(false);
    }
  };

  const handlePrint = async () => {
    if (!entry || !pricing) return;
    setExporting(true);
    try {
      await Print.printAsync({ html: generateHtml(entry, pricing) });
    } catch {
      Alert.alert('Erro ao imprimir ticket.');
    } finally {
      setExporting(false);
    }
  };

  if (loading) {
    return <View style={styles.centered}><ActivityIndicator size="large" color={PRIMARY} /></View>;
  }

  if (!entry || !pricing) {
    return (
      <View style={styles.centered}>
        <Text style={styles.notFound}>Ticket não encontrado.</Text>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.backLink}>Voltar</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const isActive = !entry.exitTime;
  const duration = calcDuration(entry.entryTime, entry.exitTime);
  const totalMs = calcDurationMs(entry.entryTime, entry.exitTime);
  const totalMinutes = totalMs / 60000;
  const { total, breakdown } = calcPrice(totalMinutes, pricing);
  const dailyMaxApplied = pricing.dailyMaxPrice !== null && total >= pricing.dailyMaxPrice;

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.navigate('Home')} style={styles.backBtn}>
          <Text style={styles.backBtnText}>← Início</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Ticket</Text>
        <View style={styles.headerRight} />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.ticket}>
          <View style={styles.ticketHeader}>
            <Text style={styles.ticketTitle}>ESTACIONAMENTO</Text>
            <Text style={styles.ticketSubtitle}>Comprovante de Estacionamento</Text>
          </View>

          <View style={styles.dashedBorder} />

          <View style={styles.plateContainer}>
            <View style={styles.plateBadge}>
              <Text style={styles.plateText}>{entry.plate}</Text>
            </View>
            {isActive ? (
              <View style={styles.activeBadge}>
                <View style={styles.activeDot} />
                <Text style={styles.activeText}>Em andamento</Text>
              </View>
            ) : (
              <View style={styles.exitedBadge}>
                <Text style={styles.exitedText}>Finalizado</Text>
              </View>
            )}
          </View>

          <View style={styles.infoSection}>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Entrada</Text>
              <Text style={styles.infoValue}>{formatDateTime(entry.entryTime)}</Text>
            </View>
            {entry.exitTime && (
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Saída</Text>
                <Text style={styles.infoValue}>{formatDateTime(entry.exitTime)}</Text>
              </View>
            )}
          </View>

          <View style={styles.durationBox}>
            <Text style={styles.durationLabel}>
              {isActive ? 'TEMPO ESTACIONADO (até agora)' : 'TEMPO TOTAL ESTACIONADO'}
            </Text>
            <Text style={styles.durationValue}>{duration}</Text>
          </View>

          {!isActive && (
            <>
              {/* Price breakdown by band */}
              {breakdown.length > 0 && (
                <View style={styles.breakdownSection}>
                  <Text style={styles.breakdownTitle}>DETALHAMENTO</Text>
                  {breakdown.map((b: PriceBreakdown, i: number) => (
                    <BreakdownRow key={i} item={b} />
                  ))}
                </View>
              )}

              <View style={[styles.priceBox, dailyMaxApplied && styles.priceBoxDaily]}>
                <Text style={styles.priceLabel}>TOTAL A PAGAR</Text>
                <Text style={styles.priceValue}>{formatCurrency(total)}</Text>
                {dailyMaxApplied && (
                  <View style={styles.dailyMaxBadge}>
                    <Text style={styles.dailyMaxText}>Diária máxima aplicada</Text>
                  </View>
                )}
              </View>
            </>
          )}

          <View style={styles.dashedBorder} />
          <View style={styles.ticketFooter}>
            <Text style={styles.ticketId}>Ticket Nº {entry.id}</Text>
          </View>
        </View>

        <View style={styles.actions}>
          {isActive && (
            <TouchableOpacity style={styles.btnExit} onPress={handleExit}>
              <Text style={styles.btnExitText}>Registrar Saída Agora</Text>
            </TouchableOpacity>
          )}
          {!isActive && pixConfig && (
            <TouchableOpacity style={styles.btnPix} onPress={() => setShowPixModal(true)}>
              <View style={styles.btnPixInner}>
                <Text style={styles.btnPixLabel}>PIX</Text>
                <Text style={styles.btnPixText}>Gerar QR Code para pagamento</Text>
              </View>
            </TouchableOpacity>
          )}
          <TouchableOpacity style={styles.btnShare} onPress={handleShare} disabled={exporting}>
            {exporting ? <ActivityIndicator color="#fff" /> : <Text style={styles.btnShareText}>Compartilhar PDF</Text>}
          </TouchableOpacity>
          <TouchableOpacity style={styles.btnPrint} onPress={handlePrint} disabled={exporting}>
            <Text style={styles.btnPrintText}>Imprimir Ticket</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* PIX QR Code Modal */}
      {pixConfig && (
        <PixModal
          visible={showPixModal}
          onClose={() => setShowPixModal(false)}
          amount={total}
          plate={entry.plate}
          pixConfig={pixConfig}
          ticketId={entry.id}
        />
      )}
    </View>
  );
}

function PixModal({
  visible, onClose, amount, plate, pixConfig, ticketId,
}: {
  visible: boolean;
  onClose: () => void;
  amount: number;
  plate: string;
  pixConfig: PixConfig;
  ticketId: string;
}) {
  const payload = generatePixPayload(pixConfig, amount, `PARK${ticketId.slice(-10)}`);

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.modalOverlay}>
        <View style={styles.modalSheet}>
          <View style={styles.modalHandle} />

          <View style={styles.modalHeader}>
            <View style={styles.pixBadgeLarge}>
              <Text style={styles.pixBadgeLargeText}>PIX</Text>
            </View>
            <Text style={styles.modalTitle}>QR Code para Pagamento</Text>
            <TouchableOpacity onPress={onClose} style={styles.modalCloseBtn}>
              <Text style={styles.modalCloseBtnText}>✕</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.qrWrapper}>
            <QRCode
              value={payload}
              size={220}
              color="#1A1A2E"
              backgroundColor="#FFFFFF"
              ecl="M"
            />
          </View>

          <View style={styles.modalAmountBox}>
            <Text style={styles.modalAmountLabel}>TOTAL A PAGAR</Text>
            <Text style={styles.modalAmountValue}>{formatCurrency(amount)}</Text>
            <Text style={styles.modalPlate}>{plate}</Text>
          </View>

          <View style={styles.modalInfoBox}>
            <Text style={styles.modalInfoText}>
              Aponte a câmera do celular ou abra o app do banco e escaneie o QR Code acima.
            </Text>
          </View>

          <View style={styles.modalMerchantRow}>
            <Text style={styles.modalMerchantLabel}>Recebedor</Text>
            <Text style={styles.modalMerchantValue}>{pixConfig.merchantName}</Text>
          </View>
          <View style={styles.modalMerchantRow}>
            <Text style={styles.modalMerchantLabel}>Chave PIX</Text>
            <Text style={styles.modalMerchantValue} numberOfLines={1}>{pixConfig.key}</Text>
          </View>

          <TouchableOpacity style={styles.modalCloseFullBtn} onPress={onClose}>
            <Text style={styles.modalCloseFullBtnText}>Fechar</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

function BreakdownRow({ item }: { item: PriceBreakdown }) {
  return (
    <View style={styles.breakdownRow}>
      <View style={{ flex: 1 }}>
        <Text style={styles.breakdownBandName}>{item.bandLabel}</Text>
        <Text style={styles.breakdownDetail}>
          {item.fractions}× {fractionLabel(item.fractionMinutes)} ({formatCurrency(item.ratePerFraction)} cada)
        </Text>
      </View>
      <Text style={styles.breakdownCost}>{formatCurrency(item.cost)}</Text>
    </View>
  );
}

const PRIMARY = '#1A73E8';
const SUCCESS = '#34A853';
const PIX_COLOR = '#32BCAD';

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8F9FA' },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  notFound: { fontSize: 16, color: '#5F6368', marginBottom: 16 },
  backLink: { color: PRIMARY, fontSize: 16 },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: PRIMARY, paddingHorizontal: 20, paddingTop: 56, paddingBottom: 16,
  },
  headerTitle: { fontSize: 20, fontWeight: '700', color: '#fff' },
  backBtn: { paddingVertical: 4 },
  backBtnText: { color: '#fff', fontSize: 16 },
  headerRight: { width: 60 },
  content: { padding: 20, gap: 16 },
  ticket: {
    backgroundColor: '#fff', borderRadius: 16, overflow: 'hidden',
    borderWidth: 1, borderColor: '#E8EAED',
    shadowColor: '#000', shadowOpacity: 0.08, shadowRadius: 8, shadowOffset: { width: 0, height: 4 }, elevation: 4,
  },
  ticketHeader: { backgroundColor: PRIMARY, alignItems: 'center', paddingVertical: 20, paddingHorizontal: 16 },
  ticketTitle: { color: '#fff', fontSize: 22, fontWeight: '900', letterSpacing: 4 },
  ticketSubtitle: { color: 'rgba(255,255,255,0.8)', fontSize: 13, marginTop: 4 },
  dashedBorder: { borderBottomWidth: 1, borderBottomColor: '#ccc', borderStyle: 'dashed', marginHorizontal: 16 },
  plateContainer: { alignItems: 'center', paddingVertical: 20, gap: 12 },
  plateBadge: {
    backgroundColor: '#1A1A2E', paddingHorizontal: 24, paddingVertical: 12,
    borderRadius: 8, borderWidth: 3, borderColor: '#FFC300',
  },
  plateText: { color: '#fff', fontWeight: '900', fontSize: 28, letterSpacing: 4, fontFamily: 'monospace' },
  activeBadge: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#E8F5E9', paddingHorizontal: 12, paddingVertical: 4, borderRadius: 12 },
  activeDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: SUCCESS },
  activeText: { color: SUCCESS, fontWeight: '600', fontSize: 13 },
  exitedBadge: { backgroundColor: '#F3E5F5', paddingHorizontal: 12, paddingVertical: 4, borderRadius: 12 },
  exitedText: { color: '#7B1FA2', fontWeight: '600', fontSize: 13 },
  infoSection: { paddingHorizontal: 16, paddingBottom: 8 },
  infoRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#F1F3F4' },
  infoLabel: { fontSize: 13, color: '#5F6368' },
  infoValue: { fontSize: 13, fontWeight: '600', color: '#202124' },
  durationBox: { alignItems: 'center', marginHorizontal: 16, marginVertical: 16, backgroundColor: '#EEF2FF', borderRadius: 12, paddingVertical: 16 },
  durationLabel: { fontSize: 11, color: '#3730A3', fontWeight: '600', letterSpacing: 1, marginBottom: 4 },
  durationValue: { fontSize: 36, fontWeight: '900', color: PRIMARY },
  breakdownSection: { marginHorizontal: 16, marginBottom: 8, borderWidth: 1, borderColor: '#E8EAED', borderRadius: 10, overflow: 'hidden' },
  breakdownTitle: { fontSize: 11, fontWeight: '700', color: '#5F6368', letterSpacing: 1, backgroundColor: '#F8F9FA', padding: 8, paddingHorizontal: 12 },
  breakdownRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 10, borderTopWidth: 1, borderTopColor: '#F1F3F4' },
  breakdownBandName: { fontSize: 13, fontWeight: '600', color: '#202124' },
  breakdownDetail: { fontSize: 11, color: '#5F6368', marginTop: 2 },
  breakdownCost: { fontSize: 14, fontWeight: '700', color: PRIMARY },
  priceBox: {
    alignItems: 'center', marginHorizontal: 16, marginBottom: 16,
    backgroundColor: '#E8F5E9', borderRadius: 12, paddingVertical: 16,
    borderWidth: 2, borderColor: SUCCESS,
  },
  priceBoxDaily: { borderColor: '#FF8F00', backgroundColor: '#FFF8E1' },
  priceLabel: { fontSize: 12, color: '#2E7D32', fontWeight: '700', letterSpacing: 1 },
  priceValue: { fontSize: 40, fontWeight: '900', color: '#2E7D32' },
  dailyMaxBadge: { backgroundColor: '#FF8F00', paddingHorizontal: 10, paddingVertical: 3, borderRadius: 8, marginTop: 6 },
  dailyMaxText: { color: '#fff', fontSize: 11, fontWeight: '700' },
  ticketFooter: { alignItems: 'center', paddingVertical: 12 },
  ticketId: { fontSize: 11, color: '#9AA0A6', fontFamily: 'monospace' },
  actions: { gap: 10 },
  btnExit: { backgroundColor: SUCCESS, paddingVertical: 16, borderRadius: 12, alignItems: 'center' },
  btnExitText: { color: '#fff', fontWeight: '700', fontSize: 16 },
  btnShare: { backgroundColor: PRIMARY, paddingVertical: 14, borderRadius: 12, alignItems: 'center' },
  btnShareText: { color: '#fff', fontWeight: '700', fontSize: 15 },
  btnPrint: { backgroundColor: '#fff', paddingVertical: 14, borderRadius: 12, alignItems: 'center', borderWidth: 1, borderColor: '#E8EAED' },
  btnPrintText: { color: PRIMARY, fontWeight: '700', fontSize: 15 },

  // PIX button
  btnPix: {
    borderRadius: 12, paddingVertical: 14, paddingHorizontal: 16,
    backgroundColor: '#E0F7F5', borderWidth: 2, borderColor: PIX_COLOR,
    alignItems: 'center',
  },
  btnPixInner: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  btnPixLabel: {
    backgroundColor: PIX_COLOR, color: '#fff', fontWeight: '900',
    fontSize: 11, paddingHorizontal: 8, paddingVertical: 3,
    borderRadius: 5, letterSpacing: 1,
  },
  btnPixText: { color: '#00695C', fontWeight: '700', fontSize: 15 },

  // PIX Modal
  modalOverlay: {
    flex: 1, backgroundColor: 'rgba(0,0,0,0.55)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: '#fff', borderTopLeftRadius: 24, borderTopRightRadius: 24,
    paddingHorizontal: 24, paddingBottom: 40, paddingTop: 12,
    shadowColor: '#000', shadowOpacity: 0.2, shadowRadius: 20, elevation: 12,
  },
  modalHandle: {
    width: 40, height: 4, borderRadius: 2,
    backgroundColor: '#E0E0E0', alignSelf: 'center', marginBottom: 20,
  },
  modalHeader: {
    flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 24,
  },
  pixBadgeLarge: {
    backgroundColor: PIX_COLOR, paddingHorizontal: 10, paddingVertical: 4,
    borderRadius: 8,
  },
  pixBadgeLargeText: { color: '#fff', fontWeight: '900', fontSize: 14, letterSpacing: 1 },
  modalTitle: { flex: 1, fontSize: 18, fontWeight: '700', color: '#202124' },
  modalCloseBtn: { padding: 6 },
  modalCloseBtnText: { fontSize: 18, color: '#5F6368' },

  qrWrapper: {
    alignSelf: 'center', padding: 20,
    backgroundColor: '#fff', borderRadius: 16,
    borderWidth: 1, borderColor: '#E8EAED',
    marginBottom: 20,
    shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 8, elevation: 2,
  },

  modalAmountBox: { alignItems: 'center', marginBottom: 16 },
  modalAmountLabel: { fontSize: 11, fontWeight: '700', color: '#5F6368', letterSpacing: 1 },
  modalAmountValue: { fontSize: 36, fontWeight: '900', color: PIX_COLOR, marginTop: 2 },
  modalPlate: { fontSize: 13, color: '#5F6368', fontFamily: 'monospace', marginTop: 4 },

  modalInfoBox: {
    backgroundColor: '#E0F7F5', borderRadius: 10, padding: 12, marginBottom: 16,
  },
  modalInfoText: { fontSize: 13, color: '#00695C', textAlign: 'center', lineHeight: 18 },

  modalMerchantRow: {
    flexDirection: 'row', justifyContent: 'space-between',
    paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#F1F3F4',
  },
  modalMerchantLabel: { fontSize: 13, color: '#5F6368' },
  modalMerchantValue: { fontSize: 13, fontWeight: '600', color: '#202124', maxWidth: '60%' },

  modalCloseFullBtn: {
    marginTop: 20, backgroundColor: PIX_COLOR,
    borderRadius: 12, paddingVertical: 14, alignItems: 'center',
  },
  modalCloseFullBtnText: { color: '#fff', fontWeight: '700', fontSize: 16 },
});
