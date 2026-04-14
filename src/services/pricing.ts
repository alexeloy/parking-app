import AsyncStorage from '@react-native-async-storage/async-storage';
import { PricingBand, PricingConfig } from '../types';

const PRICING_KEY = '@pricing_config';

export const DEFAULT_PRICING: PricingConfig = {
  minimumMinutes: 15,
  dailyMaxPrice: 40.0,
  bands: [
    {
      id: '1',
      label: '1ª hora',
      upToMinutes: 60,
      ratePerFraction: 8.0,
      fractionMinutes: 60,
    },
    {
      id: '2',
      label: 'De 1h até 3h',
      upToMinutes: 180,
      ratePerFraction: 5.0,
      fractionMinutes: 60,
    },
    {
      id: '3',
      label: 'Acima de 3h',
      upToMinutes: null,
      ratePerFraction: 3.0,
      fractionMinutes: 30,
    },
  ],
};

export async function getPricingConfig(): Promise<PricingConfig> {
  const json = await AsyncStorage.getItem(PRICING_KEY);
  if (!json) return DEFAULT_PRICING;
  try {
    return JSON.parse(json) as PricingConfig;
  } catch {
    return DEFAULT_PRICING;
  }
}

export async function savePricingConfig(config: PricingConfig): Promise<void> {
  await AsyncStorage.setItem(PRICING_KEY, JSON.stringify(config));
}

export async function resetPricingConfig(): Promise<void> {
  await AsyncStorage.removeItem(PRICING_KEY);
}

/**
 * Calculates the total parking price given total minutes and the pricing config.
 *
 * Algorithm (progressive bands):
 *  - Apply minimum charge if totalMinutes < minimumMinutes
 *  - Walk through bands in order, accumulating cost for time spent in each band
 *  - Cap at dailyMaxPrice if set
 *
 * Returns { total, breakdown } where breakdown has one entry per band used.
 */
export function calcPrice(
  totalMinutes: number,
  config: PricingConfig
): { total: number; breakdown: PriceBreakdown[] } {
  if (totalMinutes <= 0) return { total: 0, breakdown: [] };

  // Apply minimum
  const billableMinutes = Math.max(totalMinutes, config.minimumMinutes);

  const breakdown: PriceBreakdown[] = [];
  let remainingMinutes = billableMinutes;
  let previousBandMax = 0;
  let total = 0;

  for (const band of config.bands) {
    if (remainingMinutes <= 0) break;

    const bandMax = band.upToMinutes ?? Infinity;
    const bandCapacity = bandMax - previousBandMax;
    const minutesInBand = Math.min(remainingMinutes, bandCapacity);

    if (minutesInBand <= 0) {
      previousBandMax = band.upToMinutes ?? previousBandMax;
      continue;
    }

    const fractions = Math.ceil(minutesInBand / band.fractionMinutes);
    const bandCost = fractions * band.ratePerFraction;

    breakdown.push({
      bandLabel: band.label,
      minutes: minutesInBand,
      fractions,
      ratePerFraction: band.ratePerFraction,
      fractionMinutes: band.fractionMinutes,
      cost: bandCost,
    });

    total += bandCost;
    remainingMinutes -= minutesInBand;
    previousBandMax = band.upToMinutes ?? previousBandMax;
  }

  // Cap at daily max
  if (config.dailyMaxPrice !== null && total > config.dailyMaxPrice) {
    total = config.dailyMaxPrice;
  }

  return { total, breakdown };
}

export interface PriceBreakdown {
  bandLabel: string;
  minutes: number;
  fractions: number;
  ratePerFraction: number;
  fractionMinutes: number;
  cost: number;
}

export function formatCurrency(value: number): string {
  return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

export function fractionLabel(minutes: number): string {
  if (minutes === 60) return 'por hora';
  if (minutes === 30) return 'por 30 min';
  if (minutes === 15) return 'por 15 min';
  return `por ${minutes} min`;
}
