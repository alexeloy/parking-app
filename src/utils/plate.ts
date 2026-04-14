// Brazilian plate formats (cars and motorcycles use the same format):
// Old:      ABC-1234
// Mercosul: ABC1D23

// More permissive regexes to handle OCR noise and spacing
const OLD_PLATE_REGEX = /[A-Z0-9]{3}[-\s]?[0-9]{4}/i;
const MERCOSUL_PLATE_REGEX = /[A-Z0-9]{3}[0-9][A-Z][0-9]{2}/i;

// Normalize a 7-char candidate: fix common OCR errors based on expected position types
function normalizeCandidate(raw: string): string {
  const clean = raw.toUpperCase().replace(/[-\s]/g, '');
  if (clean.length !== 7) return clean;

  const chars = clean.split('');

  // Positions 0-2 should be letters — fix digit-looks-like-letter
  for (let i = 0; i < 3; i++) {
    if (chars[i] === '0') chars[i] = 'O';
    if (chars[i] === '1') chars[i] = 'I';
    if (chars[i] === '8') chars[i] = 'B';
    if (chars[i] === '6') chars[i] = 'G';
    if (chars[i] === '5') chars[i] = 'S';
  }

  // Position 3 must be a digit in both formats — fix letter-looks-like-digit
  if (!/\d/.test(chars[3])) {
    if (chars[3] === 'O') chars[3] = '0';
    if (chars[3] === 'I') chars[3] = '1';
    if (chars[3] === 'B') chars[3] = '8';
    if (chars[3] === 'G') chars[3] = '6';
    if (chars[3] === 'S') chars[3] = '5';
  }

  // Position 4: Mercosul = letter, old format = digit
  // Position 5-6: always digits in both formats
  for (let i = 5; i <= 6; i++) {
    if (!/\d/.test(chars[i])) {
      if (chars[i] === 'O') chars[i] = '0';
      if (chars[i] === 'I') chars[i] = '1';
      if (chars[i] === 'B') chars[i] = '8';
      if (chars[i] === 'G') chars[i] = '6';
      if (chars[i] === 'S') chars[i] = '5';
    }
  }

  return chars.join('');
}

function findPlateInString(text: string): string | null {
  const upper = text.toUpperCase();

  // Try Mercosul first (more specific)
  const mercosulMatch = upper.match(MERCOSUL_PLATE_REGEX);
  if (mercosulMatch) {
    const candidate = normalizeCandidate(mercosulMatch[0]);
    if (/^[A-Z]{3}\d[A-Z]\d{2}$/.test(candidate)) return candidate;
  }

  // Try old format
  const oldMatch = upper.match(OLD_PLATE_REGEX);
  if (oldMatch) {
    const raw = oldMatch[0].replace(/[-\s]/g, '');
    const candidate = normalizeCandidate(raw);
    if (/^[A-Z]{3}\d{4}$/.test(candidate)) return formatPlate(candidate);
  }

  return null;
}

export function extractPlateFromText(text: string): string | null {
  // 1. Try the full concatenated text
  const fromFull = findPlateInString(text);
  if (fromFull) return formatPlate(fromFull);

  // 2. Try each line individually (OCR often splits plate into multiple lines)
  const lines = text.split(/[\n\r]+/).map((l) => l.trim()).filter(Boolean);
  for (const line of lines) {
    const found = findPlateInString(line);
    if (found) return formatPlate(found);
  }

  // 3. Try sliding window: concatenate adjacent short tokens (handles space-split plates like "ABC 1 2 3 4")
  const tokens = text.toUpperCase().replace(/[^A-Z0-9]/g, ' ').trim().split(/\s+/);
  for (let start = 0; start < tokens.length; start++) {
    for (let end = start + 1; end <= Math.min(start + 4, tokens.length); end++) {
      const candidate = tokens.slice(start, end).join('');
      if (candidate.length === 7) {
        const normalized = normalizeCandidate(candidate);
        if (/^[A-Z]{3}\d[A-Z]\d{2}$/.test(normalized)) return normalized;
        if (/^[A-Z]{3}\d{4}$/.test(normalized)) return formatPlate(normalized);
      }
    }
  }

  return null;
}

export function formatPlate(raw: string): string {
  const clean = raw.toUpperCase().replace(/[-\s]/g, '');
  if (clean.length === 7) {
    const isMercosul = /^[A-Z]{3}\d[A-Z]\d{2}$/.test(clean);
    if (isMercosul) return clean;
    if (/^[A-Z]{3}\d{4}$/.test(clean)) return `${clean.slice(0, 3)}-${clean.slice(3)}`;
  }
  return clean;
}

export function isValidPlate(plate: string): boolean {
  const clean = plate.toUpperCase().replace(/[-\s]/g, '');
  return /^[A-Z]{3}\d{4}$/.test(clean) || /^[A-Z]{3}\d[A-Z]\d{2}$/.test(clean);
}
