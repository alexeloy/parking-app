import AsyncStorage from '@react-native-async-storage/async-storage';
import { ParkingEntry } from '../types';

const STORAGE_KEY = '@parking_entries';

export async function getAllEntries(): Promise<ParkingEntry[]> {
  const json = await AsyncStorage.getItem(STORAGE_KEY);
  return json ? JSON.parse(json) : [];
}

export async function saveEntry(entry: ParkingEntry): Promise<void> {
  const entries = await getAllEntries();
  entries.push(entry);
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
}

export async function updateEntry(updated: ParkingEntry): Promise<void> {
  const entries = await getAllEntries();
  const index = entries.findIndex((e) => e.id === updated.id);
  if (index !== -1) {
    entries[index] = updated;
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
  }
}

export async function getEntryById(id: string): Promise<ParkingEntry | undefined> {
  const entries = await getAllEntries();
  return entries.find((e) => e.id === id);
}

export async function deleteEntry(id: string): Promise<void> {
  const entries = await getAllEntries();
  const filtered = entries.filter((e) => e.id !== id);
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(filtered));
}

export async function getActiveEntries(): Promise<ParkingEntry[]> {
  const entries = await getAllEntries();
  return entries.filter((e) => !e.exitTime);
}

export async function getHistoryEntries(): Promise<ParkingEntry[]> {
  const entries = await getAllEntries();
  return entries.filter((e) => !!e.exitTime).sort(
    (a, b) => new Date(b.exitTime!).getTime() - new Date(a.exitTime!).getTime()
  );
}
