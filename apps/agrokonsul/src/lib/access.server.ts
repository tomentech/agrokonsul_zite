import { ZiteError } from 'zitejs/start';
import { hashPassword, startSession, verifyPassword, verifySuperAdminPassword, type SessionCookie } from './auth.server';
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

const SECRET_FIELDS = ['password', 'pin', 'passwordPin', 'passwordHash'];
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

const isSuperEmail = (email: string) => SUPER_ADMIN_EMAILS.some(e => same(e, email));

export async function resolveSession(cookie: SessionCookie | null): Promise<Session> {
  if (!cookie) return { kind: 'guest' };
  const { email, mode } = cookie;
  if (isSuperEmail(email)) {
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
  if (mode === 'admin') {
  const admin = users.find(u => same(u.email, email) && u.statusAktif !== false && u.statusAktif !== 'FALSE');
  if (admin) {
    return {
      kind: 'admin',
      email,
      isSuperAdmin: false,
      user: { ...strip(admin), izinMenu: Array.isArray(admin.izinMenu) ? admin.izinMenu : [], password: '', pin: '' },
    };
  }
  }
  const client = mode === 'client' && clients.find(c => same(c.email, email) && (c.statusAkun ?? 'Aktif') === 'Aktif');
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
    const stored = (await readDomain(reg, 'users')) as Rec[];
    const incoming = await applyPasswords((value as Rec[]).filter(u => u.id !== 'SUPER-ADMIN'), stored, 'id', 'password');
    if (hasAny(session, ['pengaturan_akses'])) {
      await writeDomain(reg, 'users', incoming);
      return;
    }
    if (!hasAny(session, ['pengaturan_akun']) || session.isSuperAdmin) {
      throw new ZiteError('FORBIDDEN', 'Anda tidak memiliki izin mengubah data admin.');
    }
    // Own account only: profile fields change, access fields stay as stored.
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
  if (domain === 'clients') {
    const stored = (await readDomain(reg, 'clients')) as Rec[];
    await writeDomain(reg, 'clients', await applyPasswords(value as Rec[], stored, 'clientId', 'passwordPin'));
    return;
  }
  await writeDomain(reg, domain, isObject ? value : (value as Rec[]).map(strip));
}

const isActive = (v: unknown) => v !== false && v !== 'FALSE';

/** Checks email/username + password against the spreadsheet (or the super admin secret) and starts a session. */
export async function login(mode: 'admin' | 'client', identifier: string, password: string) {
  const id = identifier.trim();
  if (isSuperEmail(id)) {
    if (!verifySuperAdminPassword(password)) return false;
    await startSession(SUPER_ADMIN_EMAILS[0], mode);
    return true;
  }
  const reg = await readRegistry();
  const rows = (await readDomain(reg, mode === 'admin' ? 'users' : 'clients')) as Rec[];
  const row = rows.find(r => same(r.email, id) || (r.username && same(r.username, id)));
  if (!row || !row.email) return false;
  const active = mode === 'admin' ? isActive(row.statusAktif) : (row.statusAkun ?? 'Aktif') === 'Aktif';
  if (!active || !(await verifyPassword(password, row.passwordHash))) return false;
  await startSession(String(row.email), mode);
  return true;
}

/** New plaintext passwords become hashes; an empty one keeps the stored hash. */
async function applyPasswords(incoming: Rec[], stored: Rec[], idKey: string, plainKey: string): Promise<Rec[]> {
  return Promise.all(
    incoming.map(async r => {
      const plain = String(r[plainKey] ?? '').trim();
      const old = stored.find(o => String(o[idKey]) === String(r[idKey]));
      const passwordHash = plain ? await hashPassword(plain) : old?.passwordHash;
      return { ...strip(r), ...(passwordHash ? { passwordHash } : {}) };
    }),
  );
}
