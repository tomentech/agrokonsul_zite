import { integrations } from 'zitejs/integrations';

export const MASTER_SPREADSHEET_ID = '16va_fCSH8ZQaBcdK_P_ibGpXppirfvm9l7HZRg5G0LQ';
export const REGISTRY_TAB = 'Database';
/** Super admin: not stored in any spreadsheet, always has every menu. */
export const SUPER_ADMIN_EMAILS = ['tomentech@gmail.com'];

export type DomainKey =
  | 'users'
  | 'clients'
  | 'suppliers'
  | 'materials'
  | 'services'
  | 'progressLogs'
  | 'officeDocs'
  | 'transactionsIn'
  | 'transactionsOut'
  | 'balanceAdjustments'
  | 'templates'
  | 'systemSettings'
  | 'teraboxFolders';

/** Object domains are stored as Kunci/Nilai rows; the rest as one row per record. */
export const OBJECT_DOMAINS: DomainKey[] = ['balanceAdjustments', 'systemSettings'];

export const DOMAIN_KEYS: DomainKey[] = [
  'users', 'clients', 'suppliers', 'materials', 'services', 'progressLogs', 'officeDocs',
  'transactionsIn', 'transactionsOut', 'balanceAdjustments', 'templates', 'systemSettings', 'teraboxFolders',
];

/** Spreadsheet groups: one spreadsheet each, one tab per domain. */
export const SPREADSHEET_GROUPS: { kode: string; nama: string; tabs: { domain: DomainKey; tab: string }[] }[] = [
  { kode: '2', nama: 'Admin & Hak Akses', tabs: [{ domain: 'users', tab: 'Admin' }] },
  { kode: '3', nama: 'Klien', tabs: [{ domain: 'clients', tab: 'Klien' }] },
  { kode: '4', nama: 'Mitra Supplier & Affiliate', tabs: [{ domain: 'suppliers', tab: 'Mitra' }] },
  { kode: '5', nama: 'Material & Produk', tabs: [{ domain: 'materials', tab: 'Material' }] },
  { kode: '6', nama: 'Layanan', tabs: [{ domain: 'services', tab: 'Layanan' }] },
  { kode: '7', nama: 'Progres', tabs: [{ domain: 'progressLogs', tab: 'Progres' }] },
  { kode: '8', nama: 'Office & Dokumen', tabs: [{ domain: 'officeDocs', tab: 'Dokumen' }] },
  {
    kode: '9',
    nama: 'Keuangan',
    tabs: [
      { domain: 'transactionsIn', tab: 'Kas Masuk' },
      { domain: 'transactionsOut', tab: 'Kas Keluar' },
      { domain: 'balanceAdjustments', tab: 'Neraca' },
    ],
  },
  { kode: '10', nama: 'Template & Laporan', tabs: [{ domain: 'templates', tab: 'Template' }] },
  {
    kode: '11',
    nama: 'Pengaturan & Arsip',
    tabs: [
      { domain: 'systemSettings', tab: 'Sistem' },
      { domain: 'teraboxFolders', tab: 'Terabox' },
    ],
  },
];

export interface RegistryEntry {
  idDatabase: string;
  nama: string;
  spreadsheetId: string;
  domain: DomainKey;
  tab: string;
}

async function api(path: string, init?: RequestInit) {
  const { accessToken } = await integrations.get('googlesheets');
  const res = await fetch(`https://sheets.googleapis.com/v4/spreadsheets${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
  });
  if (!res.ok) {
    console.error('Sheets API error', res.status, await res.text());
    throw new Error('Gagal mengakses Google Sheets.');
  }
  return res.json();
}

const q = (tab: string) => encodeURIComponent(`'${tab.replace(/'/g, "''")}'`);

export async function readTab(spreadsheetId: string, tab: string): Promise<unknown[][]> {
  const data = await api(`/${spreadsheetId}/values/${q(tab)}?valueRenderOption=UNFORMATTED_VALUE`);
  return (data.values ?? []) as unknown[][];
}

export async function writeTab(spreadsheetId: string, tab: string, rows: unknown[][]) {
  await api(`/${spreadsheetId}/values/${q(tab)}:clear`, { method: 'POST', body: '{}' });
  if (rows.length === 0) return;
  await api(`/${spreadsheetId}/values/${q(tab)}!A1?valueInputOption=RAW`, {
    method: 'PUT',
    body: JSON.stringify({ values: rows }),
  });
}

export async function appendRows(spreadsheetId: string, tab: string, rows: unknown[][]) {
  await api(`/${spreadsheetId}/values/${q(tab)}!A1:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS`, {
    method: 'POST',
    body: JSON.stringify({ values: rows }),
  });
}

export async function createSpreadsheet(title: string, tabs: string[]): Promise<string> {
  const data = await api('', {
    method: 'POST',
    body: JSON.stringify({
      properties: { title, locale: 'id_ID', timeZone: 'Asia/Jakarta' },
      sheets: tabs.map(t => ({ properties: { title: t } })),
    }),
  });
  return data.spreadsheetId as string;
}

function decodeCell(v: unknown): unknown {
  if (typeof v !== 'string') return v;
  const s = v.trim();
  if ((s.startsWith('[') && s.endsWith(']')) || (s.startsWith('{') && s.endsWith('}'))) {
    try {
      return JSON.parse(s);
    } catch {
      return v;
    }
  }
  return v;
}

function encodeCell(v: unknown): unknown {
  if (v === null || v === undefined) return '';
  if (typeof v === 'object') return JSON.stringify(v);
  return v;
}

export function rowsToRecords(rows: unknown[][]): Record<string, unknown>[] {
  const [header, ...body] = rows;
  if (!header) return [];
  return body
    .filter(r => r.some(c => c !== '' && c !== null && c !== undefined))
    .map(r => {
      const rec: Record<string, unknown> = {};
      header.forEach((h, i) => {
        const key = String(h ?? '').trim();
        if (!key) return;
        const v = r[i];
        if (v === undefined || v === '') return;
        rec[key] = decodeCell(v);
      });
      return rec;
    });
}

export function recordsToRows(records: Record<string, unknown>[]): unknown[][] {
  const header: string[] = [];
  for (const r of records) for (const k of Object.keys(r)) if (!header.includes(k)) header.push(k);
  return [header, ...records.map(r => header.map(h => encodeCell(r[h])))];
}

export function rowsToObject(rows: unknown[][]): Record<string, unknown> {
  const obj: Record<string, unknown> = {};
  for (const [k, v] of rows.slice(1)) if (k) obj[String(k)] = decodeCell(v);
  return obj;
}

export function objectToRows(obj: Record<string, unknown>): unknown[][] {
  return [['Kunci', 'Nilai'], ...Object.entries(obj).map(([k, v]) => [k, encodeCell(v)])];
}

export function spreadsheetIdFromLink(link: string): string {
  return link.match(/\/d\/([a-zA-Z0-9_-]+)/)?.[1] ?? link.trim();
}

/** Registry rows in the master "Database" tab whose Keterangan reads `domain:<key>|tab:<name>`. */
export async function readRegistry(): Promise<RegistryEntry[]> {
  const rows = await readTab(MASTER_SPREADSHEET_ID, REGISTRY_TAB);
  const out: RegistryEntry[] = [];
  for (const r of rows.slice(1)) {
    const ket = String(r[4] ?? '');
    const domain = ket.match(/domain:([A-Za-z]+)/)?.[1] as DomainKey | undefined;
    const tab = ket.match(/tab:([^|]+)/)?.[1]?.trim();
    if (!domain || !tab || !DOMAIN_KEYS.includes(domain)) continue;
    out.push({
      idDatabase: String(r[0] ?? ''),
      nama: String(r[2] ?? '').trim(),
      spreadsheetId: spreadsheetIdFromLink(String(r[3] ?? '')),
      domain,
      tab,
    });
  }
  return out;
}

export async function readDomain(reg: RegistryEntry[], domain: DomainKey): Promise<unknown> {
  const entry = reg.find(e => e.domain === domain);
  const isObject = OBJECT_DOMAINS.includes(domain);
  if (!entry) return isObject ? {} : [];
  const rows = await readTab(entry.spreadsheetId, entry.tab);
  return isObject ? rowsToObject(rows) : rowsToRecords(rows);
}

export async function writeDomain(reg: RegistryEntry[], domain: DomainKey, value: unknown) {
  const entry = reg.find(e => e.domain === domain);
  if (!entry) throw new Error(`Spreadsheet untuk data "${domain}" belum terdaftar di sheet Database.`);
  const rows = OBJECT_DOMAINS.includes(domain)
    ? objectToRows(value as Record<string, unknown>)
    : recordsToRows(value as Record<string, unknown>[]);
  await writeTab(entry.spreadsheetId, entry.tab, rows);
}
