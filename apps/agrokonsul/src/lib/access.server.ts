import { ZiteError } from 'zitejs/start';
import {
  DOMAIN_KEYS,
  OBJECT_DOMAINS,
  SUPER_ADMIN_EMAILS,
  readDomain,
  readRegistry,
  writeDomain,
  type DomainKey,
  type RegistryEntry,
} from './sheets.server';

type Rec = Record<string, unknown>;

const ALL_MENUS = [
  'dashboard', 'mitra_client', 'mitra_supplier', 'mitra_affiliate', 'layanan', 'progress', 'office',
  'finance', 'laporan', 'database', 'pengaturan_akun', 'pengaturan_bisnis', 'pengaturan_sistem', 'pengaturan_akses',
];

import type { Session } from './session';
export type { Session };

const SECRET_FIELDS = ['password', 'pin', 'passwordPin'];
const strip = (r: Rec) => Object.fromEntries(Object.entries(r).filter(([k]) => !SECRET_FIELDS.includes(k)));
const same = (a: unknown, b: string) => String(a ?? '').trim().toLowerCase() === b.toLowerCase();

/** Menus that allow writing each data type. */
const WRITE_MENUS: Record<DomainKey, string[]> = {
  users: ['pengaturan_akses'],
  clients: ['mitra_client'],
  suppliers: ['mitra_supplier', 'mitra_affiliate'],
  materials: ['layanan'],
  services: ['layanan'],
  progressLogs: ['progress', 'layanan'],
  officeDocs: ['office', 'layanan'],
  transactionsIn: ['finance'],
  transactionsOut: ['finance'],
  balanceAdjustments: ['finance'],
  templates: ['laporan'],
  systemSettings: ['pengaturan_sistem', 'pengaturan_bisnis'],
  teraboxFolders: ['database'],
};
const FINANCE_READ = ['finance', 'dashboard', 'laporan'];
const FINANCE_DOMAINS: DomainKey[] = ['transactionsIn', 'transactionsOut', 'balanceAdjustments'];

const menusOf = (s: Extract<Session, { kind: 'admin' }>) =>
  s.isSuperAdmin ? ALL_MENUS : ((s.user.izinMenu as string[] | undefined) ?? []);
const hasAny = (s: Extract<Session, { kind: 'admin' }>, menus: string[]) =>
  menusOf(s).some(m => menus.includes(m));

export async function resolveSession(email: string | null): Promise<Session> {
  if (!email) return { kind: 'guest' };
  if (SUPER_ADMIN_EMAILS.some(e => same(e, email))) {
    return {
      kind: 'admin',
      email,
      isSuperAdmin: true,
      user: {
        id: 'SUPER-ADMIN',
        nama: 'Super Admin',
        email,
        username: 'superadmin',
        whatsapp: '',
        fotoProfil: '/src/assets/images/avatar_consultant_1796910868696.jpg',
        role: 'owner',
        izinMenu: ALL_MENUS,
        statusAktif: true,
        password: '',
        pin: '',
      },
    };
  }
  const reg = await readRegistry();
  const [users, clients] = (await Promise.all([readDomain(reg, 'users'), readDomain(reg, 'clients')])) as [Rec[], Rec[]];
  const admin = users.find(u => same(u.email, email) && u.statusAktif !== false && u.statusAktif !== 'FALSE');
  if (admin) {
    return {
      kind: 'admin',
      email,
      isSuperAdmin: false,
      user: { ...strip(admin), izinMenu: Array.isArray(admin.izinMenu) ? admin.izinMenu : [], password: '', pin: '' },
    };
  }
  const client = clients.find(c => same(c.email, email) && (c.statusAkun ?? 'Aktif') === 'Aktif');
  if (client) return { kind: 'client', email, clientId: String(client.clientId) };
  return { kind: 'unregistered', email };
}

function spreadsheetList(reg: RegistryEntry[]) {
  return reg.map(e => ({
    id: e.idDatabase,
    kode: e.idDatabase,
    namaFile: `${e.nama} · ${e.tab}`,
    domain: e.domain,
    spreadsheetId: e.spreadsheetId,
    gasWebAppUrl: '',
    statusKoneksi: 'Terhubung',
  }));
}

export async function loadForSession(session: Session): Promise<Rec> {
  const reg = await readRegistry();
  const get = (d: DomainKey) => readDomain(reg, d);

  if (session.kind === 'admin') {
    const domains = DOMAIN_KEYS.filter(d => !FINANCE_DOMAINS.includes(d) || hasAny(session, FINANCE_READ));
    const values = await Promise.all(domains.map(get));
    const data: Rec = Object.fromEntries(domains.map((d, i) => [d, values[i]]));
    const users = ((data.users as Rec[]) ?? []).map(strip);
    data.users = hasAny(session, ['pengaturan_akses'])
      ? users
      : users.filter(u => same(u.email, session.email));
    if (session.isSuperAdmin) data.users = [session.user, ...(data.users as Rec[])];
    data.clients = ((data.clients as Rec[]) ?? []).map(strip);
    data.spreadsheets = hasAny(session, ['database']) ? spreadsheetList(reg) : [];
    return data;
  }

  const [systemSettings, materials] = await Promise.all([get('systemSettings'), get('materials')]);
  if (session.kind !== 'client') return { systemSettings, materials };

  const [clients, services, progressLogs, officeDocs, transactionsIn] = (await Promise.all(
    (['clients', 'services', 'progressLogs', 'officeDocs', 'transactionsIn'] as DomainKey[]).map(get),
  )) as Rec[][];
  const mine = (rows: Rec[]) => rows.filter(r => String(r.clientId) === session.clientId);
  return {
    systemSettings,
    materials,
    clients: mine(clients).map(strip),
    services: mine(services),
    progressLogs: mine(progressLogs),
    officeDocs: mine(officeDocs),
    transactionsIn: mine(transactionsIn),
  };
}

export async function saveDomainFor(
  session: Extract<Session, { kind: 'admin' }>,
  domainName: string,
  value: Rec | Rec[],
) {
  const domain = domainName as DomainKey;
  if (!DOMAIN_KEYS.includes(domain)) throw new ZiteError('BAD_REQUEST', 'Jenis data tidak dikenal.');
  const isObject = OBJECT_DOMAINS.includes(domain);
  if (isObject === Array.isArray(value)) throw new ZiteError('BAD_REQUEST', 'Format data tidak sesuai.');
  const reg = await readRegistry();

  if (domain === 'users') {
    const incoming = (value as Rec[]).filter(u => u.id !== 'SUPER-ADMIN').map(strip);
    if (hasAny(session, ['pengaturan_akses'])) {
      await writeDomain(reg, 'users', incoming);
      return;
    }
    if (!hasAny(session, ['pengaturan_akun']) || session.isSuperAdmin) {
      throw new ZiteError('FORBIDDEN', 'Anda tidak memiliki izin mengubah data admin.');
    }
    // Own account only: profile fields change, access fields stay as stored.
    const stored = (await readDomain(reg, 'users')) as Rec[];
    const mineIn = incoming.find(u => u.id === session.user.id);
    if (!mineIn) return;
    const next = stored.map(u =>
      u.id === session.user.id
        ? { ...u, ...mineIn, email: u.email, role: u.role, izinMenu: u.izinMenu, statusAktif: u.statusAktif }
        : u,
    );
    await writeDomain(reg, 'users', next);
    return;
  }

  if (!hasAny(session, WRITE_MENUS[domain])) {
    throw new ZiteError('FORBIDDEN', 'Anda tidak memiliki izin mengubah data ini.');
  }
  await writeDomain(reg, domain, isObject ? value : (value as Rec[]).map(strip));
}
