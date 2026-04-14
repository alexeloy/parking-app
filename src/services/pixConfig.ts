import AsyncStorage from '@react-native-async-storage/async-storage';
import { PixConfig } from '../utils/pix';

const PIX_CONFIG_KEY = '@pix_config';

export async function getPixConfig(): Promise<PixConfig | null> {
  const json = await AsyncStorage.getItem(PIX_CONFIG_KEY);
  if (!json) return null;
  try {
    return JSON.parse(json) as PixConfig;
  } catch {
    return null;
  }
}

export async function savePixConfig(config: PixConfig): Promise<void> {
  await AsyncStorage.setItem(PIX_CONFIG_KEY, JSON.stringify(config));
}

export async function clearPixConfig(): Promise<void> {
  await AsyncStorage.removeItem(PIX_CONFIG_KEY);
}
