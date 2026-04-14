export interface ParkingEntry {
  id: string;
  plate: string;
  entryTime: string; // ISO string
  exitTime?: string; // ISO string, undefined if still parked
  imageUri?: string;
}

// --- Pricing ---

export interface PricingBand {
  id: string;
  label: string;           // e.g. "1ª hora", "Hora adicional"
  upToMinutes: number | null; // null = unlimited (last band)
  ratePerFraction: number; // R$ per fraction
  fractionMinutes: number; // e.g. 60 = per hour, 30 = per 30 min, 15 = per 15 min
}

export interface PricingConfig {
  bands: PricingBand[];
  dailyMaxPrice: number | null; // diária máxima cap (null = no cap)
  minimumMinutes: number;       // tempo mínimo cobrado (tolerance)
}

// --- Navigation ---

export type RootStackParamList = {
  Home: undefined;
  Camera: undefined;
  Ticket: { entryId: string };
  Pricing: undefined;
};
