import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Alert,
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { ParkingEntry, RootStackParamList } from '../types';
import { deleteEntry, getActiveEntries, getHistoryEntries, updateEntry } from '../services/storage';
import { calcDuration, formatDateTime, formatTime } from '../utils/time';

type Nav = StackNavigationProp<RootStackParamList>;

export default function HomeScreen() {
  const navigation = useNavigation<Nav>();
  const [active, setActive] = useState<ParkingEntry[]>([]);
  const [history, setHistory] = useState<ParkingEntry[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [tab, setTab] = useState<'active' | 'history'>('active');
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const load = useCallback(async () => {
    const [a, h] = await Promise.all([getActiveEntries(), getHistoryEntries()]);
    setActive(a);
    setHistory(h);
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
      timerRef.current = setInterval(load, 30000);
      return () => {
        if (timerRef.current) clearInterval(timerRef.current);
      };
    }, [load])
  );

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }, [load]);

  const handleExit = (entry: ParkingEntry) => {
    Alert.alert(
      'Registrar Saída',
      `Deseja registrar a saída do veículo ${entry.plate}?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Confirmar Saída',
          style: 'default',
          onPress: async () => {
            const updated: ParkingEntry = { ...entry, exitTime: new Date().toISOString() };
            await updateEntry(updated);
            await load();
            navigation.navigate('Ticket', { entryId: entry.id });
          },
        },
      ]
    );
  };

  const handleDelete = (entry: ParkingEntry) => {
    Alert.alert(
      'Excluir Registro',
      `Deseja excluir o registro do veículo ${entry.plate}?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Excluir',
          style: 'destructive',
          onPress: async () => {
            await deleteEntry(entry.id);
            await load();
          },
        },
      ]
    );
  };

  const renderActive = ({ item }: { item: ParkingEntry }) => (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <View style={styles.plateBadge}>
          <Text style={styles.plateText}>{item.plate}</Text>
        </View>
        <View style={styles.statusBadge}>
          <View style={styles.statusDot} />
          <Text style={styles.statusText}>Estacionado</Text>
        </View>
      </View>
      <View style={styles.cardInfo}>
        <Text style={styles.infoLabel}>Entrada</Text>
        <Text style={styles.infoValue}>{formatDateTime(item.entryTime)}</Text>
      </View>
      <View style={styles.cardInfo}>
        <Text style={styles.infoLabel}>Permanência</Text>
        <Text style={styles.infoValueHighlight}>{calcDuration(item.entryTime)}</Text>
      </View>
      <View style={styles.cardActions}>
        <TouchableOpacity
          style={styles.btnExit}
          onPress={() => handleExit(item)}
        >
          <Text style={styles.btnExitText}>Registrar Saída</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.btnTicket}
          onPress={() => navigation.navigate('Ticket', { entryId: item.id })}
        >
          <Text style={styles.btnTicketText}>Ver Ticket</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  const renderHistory = ({ item }: { item: ParkingEntry }) => (
    <View style={[styles.card, styles.cardHistory]}>
      <View style={styles.cardHeader}>
        <View style={[styles.plateBadge, styles.plateBadgeGrey]}>
          <Text style={styles.plateText}>{item.plate}</Text>
        </View>
        <Text style={styles.historyDate}>{formatTime(item.exitTime!)}</Text>
      </View>
      <View style={styles.cardInfo}>
        <Text style={styles.infoLabel}>Entrada</Text>
        <Text style={styles.infoValue}>{formatDateTime(item.entryTime)}</Text>
      </View>
      <View style={styles.cardInfo}>
        <Text style={styles.infoLabel}>Saída</Text>
        <Text style={styles.infoValue}>{formatDateTime(item.exitTime!)}</Text>
      </View>
      <View style={styles.cardInfo}>
        <Text style={styles.infoLabel}>Permanência total</Text>
        <Text style={styles.infoValue}>{calcDuration(item.entryTime, item.exitTime)}</Text>
      </View>
      <View style={styles.cardActions}>
        <TouchableOpacity
          style={styles.btnTicket}
          onPress={() => navigation.navigate('Ticket', { entryId: item.id })}
        >
          <Text style={styles.btnTicketText}>Ver Ticket</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.btnDelete}
          onPress={() => handleDelete(item)}
        >
          <Text style={styles.btnDeleteText}>Excluir</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  const data = tab === 'active' ? active : history;

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Estacionamento</Text>
        <View style={styles.headerActions}>
          <TouchableOpacity style={styles.settingsBtn} onPress={() => navigation.navigate('Pricing')}>
            <Text style={styles.settingsBtnText}>⚙</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.addBtn} onPress={() => navigation.navigate('Camera')}>
            <Text style={styles.addBtnText}>+ Entrada</Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.tabs}>
        <TouchableOpacity
          style={[styles.tab, tab === 'active' && styles.tabActive]}
          onPress={() => setTab('active')}
        >
          <Text style={[styles.tabText, tab === 'active' && styles.tabTextActive]}>
            Ativos ({active.length})
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, tab === 'history' && styles.tabActive]}
          onPress={() => setTab('history')}
        >
          <Text style={[styles.tabText, tab === 'history' && styles.tabTextActive]}>
            Histórico ({history.length})
          </Text>
        </TouchableOpacity>
      </View>

      <FlatList
        data={data}
        keyExtractor={(item) => item.id}
        renderItem={tab === 'active' ? renderActive : renderHistory}
        contentContainerStyle={data.length === 0 ? styles.emptyContainer : styles.listContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyIcon}>{tab === 'active' ? '🅿️' : '📋'}</Text>
            <Text style={styles.emptyTitle}>
              {tab === 'active' ? 'Nenhum veículo estacionado' : 'Sem histórico'}
            </Text>
            {tab === 'active' && (
              <TouchableOpacity
                style={styles.emptyBtn}
                onPress={() => navigation.navigate('Camera')}
              >
                <Text style={styles.emptyBtnText}>Registrar Entrada</Text>
              </TouchableOpacity>
            )}
          </View>
        }
      />
    </View>
  );
}

const PRIMARY = '#1A73E8';
const SUCCESS = '#34A853';
const DANGER = '#EA4335';
const GREY = '#5F6368';
const LIGHT = '#F8F9FA';
const CARD_BG = '#FFFFFF';
const BORDER = '#E8EAED';

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: LIGHT },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: PRIMARY,
    paddingHorizontal: 20,
    paddingTop: 56,
    paddingBottom: 16,
  },
  headerTitle: { fontSize: 22, fontWeight: '700', color: '#fff' },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  settingsBtn: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  settingsBtnText: { color: '#fff', fontSize: 18 },
  addBtn: {
    backgroundColor: '#fff',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  addBtnText: { color: PRIMARY, fontWeight: '700', fontSize: 14 },
  tabs: {
    flexDirection: 'row',
    backgroundColor: CARD_BG,
    borderBottomWidth: 1,
    borderBottomColor: BORDER,
  },
  tab: {
    flex: 1,
    paddingVertical: 14,
    alignItems: 'center',
    borderBottomWidth: 3,
    borderBottomColor: 'transparent',
  },
  tabActive: { borderBottomColor: PRIMARY },
  tabText: { fontSize: 14, color: GREY, fontWeight: '500' },
  tabTextActive: { color: PRIMARY, fontWeight: '700' },
  listContent: { padding: 16, gap: 12 },
  emptyContainer: { flex: 1 },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingTop: 80 },
  emptyIcon: { fontSize: 64, marginBottom: 16 },
  emptyTitle: { fontSize: 18, color: GREY, marginBottom: 24, fontWeight: '500' },
  emptyBtn: {
    backgroundColor: PRIMARY,
    paddingHorizontal: 28,
    paddingVertical: 14,
    borderRadius: 28,
  },
  emptyBtnText: { color: '#fff', fontWeight: '700', fontSize: 16 },
  card: {
    backgroundColor: CARD_BG,
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: BORDER,
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  cardHistory: { opacity: 0.85 },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  plateBadge: {
    backgroundColor: '#1A1A2E',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: '#FFC300',
  },
  plateBadgeGrey: { backgroundColor: '#444', borderColor: '#888' },
  plateText: {
    color: '#fff',
    fontWeight: '900',
    fontSize: 18,
    letterSpacing: 2,
    fontFamily: 'monospace',
  },
  statusBadge: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: SUCCESS,
  },
  statusText: { fontSize: 12, color: SUCCESS, fontWeight: '600' },
  historyDate: { fontSize: 13, color: GREY },
  cardInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 4,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F3F4',
  },
  infoLabel: { fontSize: 13, color: GREY },
  infoValue: { fontSize: 13, fontWeight: '600', color: '#202124' },
  infoValueHighlight: { fontSize: 15, fontWeight: '700', color: PRIMARY },
  cardActions: { flexDirection: 'row', gap: 8, marginTop: 12 },
  btnExit: {
    flex: 1,
    backgroundColor: SUCCESS,
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
  },
  btnExitText: { color: '#fff', fontWeight: '700', fontSize: 14 },
  btnTicket: {
    flex: 1,
    backgroundColor: LIGHT,
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: BORDER,
  },
  btnTicketText: { color: PRIMARY, fontWeight: '700', fontSize: 14 },
  btnDelete: {
    flex: 1,
    backgroundColor: '#FFF0EF',
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#FFCDD2',
  },
  btnDeleteText: { color: DANGER, fontWeight: '700', fontSize: 14 },
});
