import {
  APP_STORAGE_KEYS,
  DEFAULT_AVATARS,
  SEED_DATABASE_STATE,
} from '../data/seedData';
import { AppDatabaseState, PortalRoute, SpreadsheetConfigItem } from '../types/agro';

export const STORAGE_KEY = APP_STORAGE_KEYS.database;
const LEGACY_STORAGE_KEY = APP_STORAGE_KEYS.legacyDatabase;
export const SESSION_KEY = APP_STORAGE_KEYS.adminSession;
export const CLIENT_SESSION_KEY = APP_STORAGE_KEYS.clientSession;
const ROUTE_KEY = APP_STORAGE_KEYS.portalRoute;
const DEFAULT_CLIENT_AVATAR = DEFAULT_AVATARS.client;
const DEFAULT_ADMIN_AVATAR = DEFAULT_AVATARS.admin;

export function loadDatabase(): AppDatabaseState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(SEED_DATABASE_STATE));
      return SEED_DATABASE_STATE;
    }
    const parsed = JSON.parse(raw) as Partial<AppDatabaseState>;
    const mergedPages =
      parsed.systemSettings?.websitePages && parsed.systemSettings.websitePages.length > 0
        ? parsed.systemSettings.websitePages
        : SEED_DATABASE_STATE.systemSettings.websitePages;
    const normalizedClients = (parsed.clients ?? SEED_DATABASE_STATE.clients).map((c) => {
      const seedMatch = SEED_DATABASE_STATE.clients.find((sc) => sc.clientId === c.clientId);
      const primaryAddr = c.daftarAlamat?.[0];
      return {
        ...c,
        kategori: c.kategori || seedMatch?.kategori || 'Mandiri',
        entitas: c.entitas || seedMatch?.entitas || 'Bapak',
        email: c.email || seedMatch?.email || '',
        username: c.username || seedMatch?.username || c.clientId.toLowerCase(),
        alamat: c.alamat || primaryAddr?.alamat || seedMatch?.alamat || '',
        kecamatan: c.kecamatan || primaryAddr?.kecamatan || seedMatch?.kecamatan || '',
        kabupatenKota:
          c.kabupatenKota || primaryAddr?.kabupatenKota || seedMatch?.kabupatenKota || '',
        provinsi: c.provinsi || primaryAddr?.provinsi || seedMatch?.provinsi || '',
        kodePos: c.kodePos || primaryAddr?.kodePos || seedMatch?.kodePos || '',
        fotoProfil:
          !c.fotoProfil || c.fotoProfil === DEFAULT_ADMIN_AVATAR
            ? DEFAULT_CLIENT_AVATAR
            : c.fotoProfil,
      };
    });
    const normalizedServices = (parsed.services ?? SEED_DATABASE_STATE.services).map((s) => {
      const seedMatch = SEED_DATABASE_STATE.services.find((ss) => ss.layananId === s.layananId);
      return {
        ...seedMatch,
        ...s,
        labelLahan: s.labelLahan ?? seedMatch?.labelLahan ?? 'Sawah 1',
        komoditas: s.komoditas ?? seedMatch?.komoditas ?? 'Bawang Merah',
        varietas: s.varietas ?? seedMatch?.varietas ?? '',
        kendala: s.kendala ?? seedMatch?.kendala ?? '',
        totalBenihKg: s.totalBenihKg ?? seedMatch?.totalBenihKg ?? 0,
        pengalamanTanam: s.pengalamanTanam ?? seedMatch?.pengalamanTanam ?? '',
        lokasiLahanLink: s.lokasiLahanLink ?? seedMatch?.lokasiLahanLink ?? '',
        ketinggianMdpl: s.ketinggianMdpl ?? seedMatch?.ketinggianMdpl ?? 0,
        tanggalTanam: s.tanggalTanam ?? seedMatch?.tanggalTanam ?? '',
        estimasiPanen: s.estimasiPanen ?? seedMatch?.estimasiPanen ?? '',
        mulaiLayanan: s.mulaiLayanan ?? seedMatch?.mulaiLayanan ?? s.tanggalDibuat,
        akhirLayanan: s.akhirLayanan ?? seedMatch?.akhirLayanan ?? '',
      };
    });
    const normalizedProgressLogs = (parsed.progressLogs ?? SEED_DATABASE_STATE.progressLogs).map((p) => {
      const seedMatch = SEED_DATABASE_STATE.progressLogs.find((sp) => sp.progressId === p.progressId);
      return {
        ...seedMatch,
        ...p,
        nutrisi: p.nutrisi ?? seedMatch?.nutrisi ?? p.tahapAtauKondisi,
        dosisKg: p.dosisKg ?? seedMatch?.dosisKg ?? 0,
        dokumentasi: p.dokumentasi ?? seedMatch?.dokumentasi ?? '',
      };
    });
    const normalizedUsers = (parsed.users ?? SEED_DATABASE_STATE.users).map((u) => {
      let izinMenu = [...u.izinMenu] as string[];
      if (izinMenu.includes('mitra')) {
        izinMenu = izinMenu.flatMap((k) =>
          k === 'mitra' ? ['mitra_client', 'mitra_supplier', 'mitra_affiliate'] : [k]
        );
      }
      if (
        (u.role === 'manager' || u.role === 'owner') &&
        !izinMenu.includes('pengaturan_bisnis')
      ) {
        izinMenu.push('pengaturan_bisnis');
      }
      return {
        ...u,
        izinMenu: Array.from(new Set(izinMenu)) as typeof u.izinMenu,
      };
    });
    return {
      ...SEED_DATABASE_STATE,
      ...parsed,
      users: normalizedUsers,
      clients: normalizedClients,
      services: normalizedServices,
      progressLogs: normalizedProgressLogs,
      systemSettings: {
        ...SEED_DATABASE_STATE.systemSettings,
        ...(parsed.systemSettings || {}),
        websitePages: mergedPages,
      },
      balanceAdjustments: { ...SEED_DATABASE_STATE.balanceAdjustments, ...(parsed.balanceAdjustments || {}) },
      completedClientTasks: parsed.completedClientTasks ?? [],
      clientCart: parsed.clientCart ?? {},
    };
  } catch {
    return SEED_DATABASE_STATE;
  }
}

export function saveDatabase(state: AppDatabaseState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (err) {
    console.error('Failed to persist state:', err);
  }
}

export function resetDatabaseToSeed(): AppDatabaseState {
  saveDatabase(SEED_DATABASE_STATE);
  return SEED_DATABASE_STATE;
}

export function loadActiveUserId(): string | null {
  try {
    return localStorage.getItem(SESSION_KEY);
  } catch {
    return null;
  }
}

export function saveActiveUserId(userId: string | null): void {
  try {
    if (userId) {
      localStorage.setItem(SESSION_KEY, userId);
    } else {
      localStorage.removeItem(SESSION_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

export function loadActiveClientId(): string | null {
  try {
    return localStorage.getItem(CLIENT_SESSION_KEY);
  } catch {
    return null;
  }
}

export function saveActiveClientId(clientId: string | null): void {
  try {
    if (clientId) {
      localStorage.setItem(CLIENT_SESSION_KEY, clientId);
    } else {
      localStorage.removeItem(CLIENT_SESSION_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

export function loadPortalRoute(): PortalRoute {
  try {
    const raw = localStorage.getItem(ROUTE_KEY);
    if (
      raw === 'website' ||
      raw === 'client_signup' ||
      raw === 'client_dashboard' ||
      raw === 'admin_backoffice'
    ) {
      return raw;
    }
    return 'website';
  } catch {
    return 'website';
  }
}

export function savePortalRoute(route: PortalRoute): void {
  try {
    localStorage.setItem(ROUTE_KEY, route);
  } catch {
    // ignore storage errors
  }
}

/**
 * Deterministic Google Apps Script (GAS) Web App REST Connector
 * Pings or pushes domain payloads when user configures a real GAS URL.
 */
export async function checkSpreadsheetHealth(
  config: SpreadsheetConfigItem
): Promise<{ status: 'Terhubung' | 'Lokal' | 'Gagal'; message: string }> {
  if (!config.gasWebAppUrl.trim()) {
    return { status: 'Lokal', message: 'Endpoint GAS belum diisi (mode penyimpanan lokal aktif).' };
  }
  try {
    const url = new URL(config.gasWebAppUrl.trim());
    url.searchParams.set('action', 'health');
    url.searchParams.set('domain', config.domain);
    const res = await fetch(url.toString(), { method: 'GET' });
    if (!res.ok) {
      return { status: 'Gagal', message: `HTTP ${res.status}` };
    }
    return { status: 'Terhubung', message: 'OK' };
  } catch {
    return { status: 'Gagal', message: 'Gagal terhubung ke URL Apps Script.' };
  }
}

export async function syncDomainToGas(
  config: SpreadsheetConfigItem,
  payload: unknown
): Promise<{ ok: boolean; message: string }> {
  if (!config.gasWebAppUrl.trim()) {
    return { ok: true, message: 'Tersimpan lokal.' };
  }
  try {
    const res = await fetch(config.gasWebAppUrl.trim(), {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({
        domain: config.domain,
        spreadsheetId: config.spreadsheetId,
        records: payload,
      }),
    });
    if (!res.ok) {
      return { ok: false, message: `Sync error HTTP ${res.status}` };
    }
    return { ok: true, message: 'Sinkronisasi spreadsheet berhasil.' };
  } catch {
    return { ok: false, message: 'Gagal mengirim data ke endpoint Apps Script.' };
  }
}
