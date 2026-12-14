/**
 * Deterministic formatting utilities:
 * - Thousands separator: #.###
 * - Timezone: GMT+7 (Asia/Jakarta)
 * - Material ID: ## ##-###-#### (0101-001-0001)
 */

export function formatNumber(value: number | string | null | undefined): string {
  if (value === null || value === undefined || value === '') return '0';
  const num = typeof value === 'number' ? Math.round(value) : parseFormattedNumber(value);
  if (Number.isNaN(num)) return '0';
  const isNeg = num < 0;
  const absStr = Math.abs(num).toString();
  const formatted = absStr.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return isNeg ? `-${formatted}` : formatted;
}

export function formatCurrency(value: number | string | null | undefined): string {
  return `Rp ${formatNumber(value)}`;
}

export function parseFormattedNumber(raw: string): number {
  const digits = raw.replace(/[^0-9]/g, '');
  if (!digits) return 0;
  return parseInt(digits, 10);
}

export function formatKg(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) return '0';
  const [intPart, decPart] = String(value).split('.');
  const formattedInt = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  if (!decPart || /^0+$/.test(decPart)) return formattedInt;
  return `${formattedInt},${decPart.slice(0, 2)}`;
}

/**
 * Returns current date string YYYY-MM-DD strictly in GMT+7 (Asia/Jakarta)
 */
export function getTodayIsoGMT7(): string {
  const now = new Date();
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);
  const year = parts.find((p) => p.type === 'year')?.value ?? '2026';
  const month = parts.find((p) => p.type === 'month')?.value ?? '12';
  const day = parts.find((p) => p.type === 'day')?.value ?? '10';
  return `${year}-${month}-${day}`;
}

/**
 * Formats YYYY-MM-DD or Date into DD/MM/YYYY (##/##/####) in GMT+7
 */
export function formatDateDDMMYYYY(input?: string | Date): string {
  if (!input) {
    return formatDateDDMMYYYY(getTodayIsoGMT7());
  }
  if (typeof input === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(input)) {
    const [y, m, d] = input.split('-');
    return `${d}/${m}/${y}`;
  }
  const dateObj = typeof input === 'string' ? new Date(input) : input;
  if (Number.isNaN(dateObj.getTime())) {
    return typeof input === 'string' ? input : '';
  }
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(dateObj);
  const day = parts.find((p) => p.type === 'day')?.value ?? '01';
  const month = parts.find((p) => p.type === 'month')?.value ?? '01';
  const year = parts.find((p) => p.type === 'year')?.value ?? '2026';
  return `${day}/${month}/${year}`;
}

/**
 * Formats full timestamp in GMT+7 (WIB)
 */
export function formatDateTimeGMT7(input?: Date | string): string {
  const dateObj = input ? (typeof input === 'string' ? new Date(input) : input) : new Date();
  if (Number.isNaN(dateObj.getTime())) return '-';
  const formatted = new Intl.DateTimeFormat('id-ID', {
    timeZone: 'Asia/Jakarta',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(dateObj);
  return `${formatted.replace(/\./g, ':')} WIB (GMT+7)`;
}

/**
 * Builds Material ID format 0101-001-0001
 * Urutan Kategori (##), Urutan Brand (##), Urutan Material (###), Urutan Tipe (####)
 */
export function buildMaterialId(
  catCode: string,
  brandCode: string,
  matCode: string,
  typeCode: string
): string {
  const c = (catCode.replace(/\D/g, '') || '1').padStart(2, '0').slice(-2);
  const b = (brandCode.replace(/\D/g, '') || '1').padStart(2, '0').slice(-2);
  const m = (matCode.replace(/\D/g, '') || '1').padStart(3, '0').slice(-3);
  const t = (typeCode.replace(/\D/g, '') || '1').padStart(4, '0').slice(-4);
  return `${c}${b}-${m}-${t}`;
}

/**
 * Deterministic WhatsApp template placeholder interpolator
 */
export function interpolateTemplate(
  templateText: string,
  vars: Record<string, string | number | undefined>
): string {
  return templateText.replace(/\{\{(\w+)\}\}/g, (_, key: string) => {
    const val = vars[key];
    return val !== undefined && val !== null ? String(val) : '-';
  });
}

/**
 * Removes dashes, spaces, dots, and non-digit symbols from WhatsApp input text
 */
export function sanitizeWhatsAppInput(raw: string): string {
  return raw.replace(/[\s.\-+()]/g, '').replace(/\D/g, '');
}

/**
 * Formats Indonesian WhatsApp numbers (08..., +628..., 8..., 628...) into canonical 628... for storage and wa.me links
 */
export function formatIndonesianWhatsAppStorage(raw: string): string {
  const digits = sanitizeWhatsAppInput(raw);
  if (!digits) return '';
  if (digits.startsWith('6208')) {
    return `628${digits.slice(4)}`;
  }
  if (digits.startsWith('628')) {
    return digits;
  }
  if (digits.startsWith('08')) {
    return `628${digits.slice(2)}`;
  }
  if (digits.startsWith('8')) {
    return `62${digits}`;
  }
  if (digits.startsWith('0')) {
    return `62${digits.slice(1)}`;
  }
  if (digits.startsWith('62')) {
    return digits;
  }
  return `62${digits}`;
}

/**
 * Formats WhatsApp number to wa.me international link (62...)
 */
export function buildWhatsAppUrl(phone: string, message?: string): string {
  const cleaned = formatIndonesianWhatsAppStorage(phone);
  const base = `https://wa.me/${cleaned}`;
  return message ? `${base}?text=${encodeURIComponent(message)}` : base;
}

/**
 * Normalizes WhatsApp digits to canonical 08... form for login & uniqueness checks
 */
export function normalizeWhatsAppDigits(phone: string): string {
  const intl = formatIndonesianWhatsAppStorage(phone);
  if (!intl) return '';
  if (intl.startsWith('62')) {
    return `0${intl.slice(2)}`;
  }
  return intl;
}
