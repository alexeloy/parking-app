/**
 * PIX Static QR Code payload generator
 * Following BCB (Banco Central do Brasil) EMV QR Code specification:
 * https://www.bcb.gov.br/estabilidadefinanceira/pix
 */

export interface PixConfig {
  key: string;         // Chave PIX: CPF, CNPJ, telefone, e-mail ou chave aleatória
  keyType: PixKeyType;
  merchantName: string; // Nome do recebedor (max 25 chars)
  merchantCity: string; // Cidade do recebedor (max 15 chars)
}

export type PixKeyType = 'cpf' | 'cnpj' | 'phone' | 'email' | 'random';

const GUI = 'BR.GOV.BCB.PIX';

function emvField(id: string, value: string): string {
  const len = String(value.length).padStart(2, '0');
  return `${id}${len}${value}`;
}

function buildMerchantAccount(pixKey: string): string {
  const gui = emvField('00', GUI);
  const key = emvField('01', pixKey);
  return emvField('26', gui + key);
}

function buildAdditionalData(txid: string): string {
  const ref = emvField('05', txid);
  return emvField('62', ref);
}

/**
 * CRC-16/CCITT-FALSE
 * Polynomial: 0x1021, Initial value: 0xFFFF
 */
function crc16(payload: string): string {
  let crc = 0xffff;
  for (let i = 0; i < payload.length; i++) {
    crc ^= payload.charCodeAt(i) << 8;
    for (let j = 0; j < 8; j++) {
      crc = crc & 0x8000 ? (crc << 1) ^ 0x1021 : crc << 1;
    }
  }
  return (crc & 0xffff).toString(16).toUpperCase().padStart(4, '0');
}

/**
 * Generates a PIX static payload string (for QR code).
 * amount: optional — if not provided, the payer enters manually.
 * txid: reference label (max 25 chars, alphanumeric, no spaces).
 */
export function generatePixPayload(
  config: PixConfig,
  amount?: number,
  txid: string = '***'
): string {
  const name = config.merchantName.slice(0, 25).normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const city = config.merchantCity.slice(0, 15).normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const safeTxid = txid.replace(/[^A-Za-z0-9]/g, '').slice(0, 25) || '***';

  const parts = [
    emvField('00', '01'),                    // Payload Format Indicator
    emvField('01', '12'),                    // Static QR (12) / Dynamic (11)
    buildMerchantAccount(config.key),        // Merchant Account Info (PIX key)
    emvField('52', '0000'),                  // Merchant Category Code
    emvField('53', '986'),                   // Currency BRL
    ...(amount !== undefined ? [emvField('54', amount.toFixed(2))] : []),
    emvField('58', 'BR'),                    // Country Code
    emvField('59', name),                    // Merchant Name
    emvField('60', city),                    // Merchant City
    buildAdditionalData(safeTxid),           // Additional Data (txid)
    '6304',                                  // CRC placeholder (value appended after)
  ];

  const payloadWithoutCrc = parts.join('');
  const checksum = crc16(payloadWithoutCrc);
  return payloadWithoutCrc + checksum;
}

export function formatPixKey(key: string, type: PixKeyType): string {
  switch (type) {
    case 'cpf':
      return key.replace(/\D/g, '').replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4');
    case 'cnpj':
      return key.replace(/\D/g, '').replace(/(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})/, '$1.$2.$3/$4-$5');
    case 'phone':
      return key.startsWith('+') ? key : `+55${key.replace(/\D/g, '')}`;
    default:
      return key;
  }
}

export function pixKeyTypeLabel(type: PixKeyType): string {
  const labels: Record<PixKeyType, string> = {
    cpf: 'CPF',
    cnpj: 'CNPJ',
    phone: 'Telefone',
    email: 'E-mail',
    random: 'Chave Aleatória',
  };
  return labels[type];
}

export const PIX_KEY_TYPES: { label: string; value: PixKeyType }[] = [
  { label: 'CPF', value: 'cpf' },
  { label: 'CNPJ', value: 'cnpj' },
  { label: 'Telefone', value: 'phone' },
  { label: 'E-mail', value: 'email' },
  { label: 'Chave Aleatória', value: 'random' },
];
