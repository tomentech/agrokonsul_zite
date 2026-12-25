import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { getPortalData, logoutPortal, saveDomain } from '../lib/agro.functions';
import type { Session } from '../lib/session';
import { AuthNotice } from './components/auth/AuthNotice';
import { APIProvider } from '@vis.gl/react-google-maps';
import { ClientDashboardView, ClientTabKey } from './components/client/ClientDashboardView';
import { AppShell } from './components/layout/AppShell';
import { DashboardView } from './components/views/DashboardView';
import { DatabaseView } from './components/views/DatabaseView';
import { FinanceView } from './components/views/FinanceView';
import { LaporanView } from './components/views/LaporanView';
import { LayananView } from './components/views/LayananView';
import { MitraView } from './components/views/MitraView';
import { OfficeView } from './components/views/OfficeView';
import { PengaturanView } from './components/views/PengaturanView';
import { ProgressView } from './components/views/ProgressView';
import { WebsitePage } from './components/website/WebsitePage';
import { ADMIN_MENU_PATHS, CLIENT_TAB_PATHS, SEED_DATABASE_STATE } from './data/seedData';
import { MENU_LABELS, t } from './i18n/translations';
import { loadPortalRoute, savePortalRoute } from './services/storageService';
import {
  AppDatabaseState,
  ClientItem,
  Language,
  MaterialProductItem,
  MenuKey,
  OfficeDocumentItem,
  PortalRoute,
  ProgressLogItem,
  ServiceItem,
  SupplierItem,
  TemplateReportItem,
  TeraboxFolderItem,
  UserAccount,
} from './types/agro';
import { getTodayIsoGMT7 } from './utils/formatters';


function cleanPathname(raw: string): string {
  const lowered = raw.trim().toLowerCase();
  if (!lowered || lowered === '/') return '/';
  return `/${lowered.replace(/^\/+|\/+$/g, '')}`;
}

function isSignInPath(pathname: string): boolean {
  return cleanPathname(pathname) === '/signin';
}

function isClientPath(pathname: string): boolean {
  const norm = cleanPathname(pathname);
  return norm === '/client' || norm.startsWith('/client/');
}

function isAdminPath(pathname: string): boolean {
  const norm = cleanPathname(pathname);
  return (
    norm === '/back-office' ||
    norm.startsWith('/back-office/') ||
    norm === '/admin' ||
    norm.startsWith('/admin/')
  );
}

function resolveClientTabFromPath(pathname: string): ClientTabKey {
  const norm = cleanPathname(pathname);
  if (
    norm === '/client/layanan-aktif' ||
    norm === '/client/tahapan' ||
    norm === '/client/tugas'
  ) {
    return 'tasks';
  }
  if (norm === '/client/keranjang' || norm === '/client/produk') return 'cart';
  if (norm === '/client/tagihan') return 'billing';
  if (norm === '/client/pengaturan') return 'settings';
  return 'all';
}

function resolveAdminMenuFromPath(pathname: string): MenuKey {
  const norm = cleanPathname(pathname);
  const entry = (Object.entries(ADMIN_MENU_PATHS) as [MenuKey, string][]).find(
    ([, p]) => p === norm
  );
  if (entry) return entry[0];
  if (norm === '/back-office/dashboard' || norm === '/admin' || norm === '/admin/dashboard') {
    return 'dashboard';
  }
  if (norm === '/back-office/mitra' || norm === '/admin/mitra') {
    return 'mitra_client';
  }
  const suffix = norm.replace(/^\/(back-office|admin)\//, '');
  const altEntry = (Object.entries(ADMIN_MENU_PATHS) as [MenuKey, string][]).find(
    ([, p]) => p.replace('/back-office/', '') === suffix
  );
  return altEntry ? altEntry[0] : 'dashboard';
}


const EMPTY_DB: AppDatabaseState = {
  ...SEED_DATABASE_STATE,
  users: [],
  clients: [],
  suppliers: [],
  materials: [],
  services: [],
  progressLogs: [],
  officeDocs: [],
  transactionsIn: [],
  transactionsOut: [],
  templates: [],
  spreadsheets: [],
  teraboxFolders: [],
  completedClientTasks: [],
  clientCart: {},
};

const PERSISTED_DOMAINS = [
  'users', 'clients', 'suppliers', 'materials', 'services', 'progressLogs', 'officeDocs',
  'transactionsIn', 'transactionsOut', 'balanceAdjustments', 'templates', 'systemSettings', 'teraboxFolders',
] as const satisfies readonly (keyof AppDatabaseState)[];

export default function App() {
  const [db, setDb] = useState<AppDatabaseState>(EMPTY_DB);
  const dbRef = useRef(db);
  const [session, setSession] = useState<Session | null>(null);
  const [loadError, setLoadError] = useState('');

  const reload = useCallback(async () => {
    try {
      const res = JSON.parse((await getPortalData()).json) as { session: Session; data: unknown };
      const data = res.data as Partial<AppDatabaseState>;
      const next: AppDatabaseState = {
        ...EMPTY_DB,
        ...data,
        systemSettings: { ...SEED_DATABASE_STATE.systemSettings, ...(data.systemSettings ?? {}) },
        balanceAdjustments: { ...SEED_DATABASE_STATE.balanceAdjustments, ...(data.balanceAdjustments ?? {}) },
        clientCart: dbRef.current.clientCart ?? {},
      };
      if (!next.systemSettings.websitePages?.length) {
        next.systemSettings.websitePages = SEED_DATABASE_STATE.systemSettings.websitePages;
      }
      dbRef.current = next;
      setDb(next);
      setSession(res.session as Session);
      setLoadError('');
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Gagal memuat data.');
    }
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  const initialPath = cleanPathname(window.location.pathname);
  const resolvedInitialRoute: PortalRoute = isClientPath(initialPath)
    ? 'client_dashboard'
    : isAdminPath(initialPath)
    ? 'admin_backoffice'
    : isSignInPath(initialPath)
    ? 'client_signup'
    : loadPortalRoute();

  const activeClientId = session?.kind === 'client' ? session.clientId : null;
  const [route, setRoute] = useState<PortalRoute>(resolvedInitialRoute);

  const [clientTab, setClientTab] = useState<ClientTabKey>(() =>
    resolveClientTabFromPath(initialPath)
  );
  const [activeMenu, setActiveMenu] = useState<MenuKey>(() =>
    resolveAdminMenuFromPath(initialPath)
  );
  const [authPopup, setAuthPopup] = useState<'client' | 'admin' | null>(null);
  const [toast, setToast] = useState<string>('');
  const [gmpQuotaExceeded, setGmpQuotaExceeded] = useState(false);

  const language: Language = db.systemSettings.bahasa;
  const googleMapsApiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '';

  useEffect(() => {
    const onQuotaExceeded = () => setGmpQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', onQuotaExceeded);
    return () => window.removeEventListener('gmp-quota-exceeded', onQuotaExceeded);
  }, []);

  const notify = (msg: string) => {
    setToast(msg);
  };

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(''), 2200);
    return () => clearTimeout(timer);
  }, [toast]);

  const updateDb = (updater: (prev: AppDatabaseState) => AppDatabaseState) => {
    const prev = dbRef.current;
    const next = updater(prev);
    dbRef.current = next;
    setDb(next);
    if (session?.kind !== 'admin') return;
    for (const key of PERSISTED_DOMAINS) {
      if (next[key] === prev[key]) continue;
      saveDomain({ data: { domain: key, json: JSON.stringify(next[key]) } }).catch((err: unknown) => {
        setToast(err instanceof Error ? err.message : 'Gagal menyimpan ke spreadsheet.');
        void reload();
      });
    }
  };

  const currentUser = useMemo<UserAccount | null>(() => {
    if (session?.kind !== 'admin') return null;
    const base = session.user as unknown as UserAccount;
    return db.users.find((u) => u.id === base.id) ?? base;
  }, [db.users, session]);

  const isSuperAdmin = session?.kind === 'admin' && session.isSuperAdmin;
  const [simClientId, setSimClientId] = useState<string>('');

  const currentClient = useMemo(() => {
    // Super admin may open the client portal as any client, for simulation.
    if (isSuperAdmin) {
      return db.clients.find((c) => c.clientId === simClientId) ?? db.clients[0] ?? null;
    }
    if (!activeClientId) return null;
    return db.clients.find((c) => c.clientId === activeClientId && c.statusAkun === 'Aktif') ?? null;
  }, [db.clients, activeClientId, isSuperAdmin, simClientId]);

  // Guard protected routes & sync URL paths when authenticated or blocked
  useEffect(() => {
    const path = cleanPathname(window.location.pathname);

    if (isClientPath(path) || route === 'client_dashboard') {
      if (!currentClient) {
        setAuthPopup('client');
        return;
      }
      const targetPath = CLIENT_TAB_PATHS[clientTab];
      if (path !== targetPath && !isClientPath(path)) {
        window.history.replaceState({}, '', targetPath);
      }
    } else if (isAdminPath(path) || route === 'admin_backoffice') {
      if (!currentUser) {
        setAuthPopup('admin');
        return;
      }
      const targetPath = ADMIN_MENU_PATHS[activeMenu];
      if (path !== targetPath && !isAdminPath(path)) {
        window.history.replaceState({}, '', targetPath);
      }
    } else if (route === 'client_signup' && path !== '/signin') {
      window.history.replaceState({}, '', '/signin');
    }
  }, [route, currentClient, currentUser, clientTab, activeMenu]);

  // Listen to browser Back / Forward across Website, Sign In, Client Portal, and Back-Office
  useEffect(() => {
    const onPopState = () => {
      const path = cleanPathname(window.location.pathname);
      if (isClientPath(path)) {
        if (currentClient) {
          setClientTab(resolveClientTabFromPath(path));
          savePortalRoute('client_dashboard');
          setRoute('client_dashboard');
          setAuthPopup(null);
        } else {
          savePortalRoute('website');
          setRoute('website');
          setAuthPopup('client');
        }
        return;
      }

      if (isAdminPath(path)) {
        if (currentUser) {
          const requestedMenu = resolveAdminMenuFromPath(path);
          const isManagerOrOwner = currentUser.role === 'manager' || currentUser.role === 'owner';
          const allowedMenu =
            (requestedMenu === 'pengaturan_bisnis' ||
              requestedMenu === 'pengaturan_sistem' ||
              requestedMenu === 'pengaturan_akses') &&
            !isManagerOrOwner
              ? 'dashboard'
              : requestedMenu;
          setActiveMenu(allowedMenu);
          savePortalRoute('admin_backoffice');
          setRoute('admin_backoffice');
          setAuthPopup(null);
        } else {
          savePortalRoute('website');
          setRoute('website');
          setAuthPopup('admin');
        }
        return;
      }

      if (isSignInPath(path)) {
        savePortalRoute('client_signup');
        setRoute('client_signup');
        setAuthPopup(null);
        return;
      }

      savePortalRoute('website');
      setRoute('website');
      setAuthPopup(null);
    };

    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [currentClient, currentUser]);


  // Sync browser document title for Client Registration, Client Portal & Back-Office
  useEffect(() => {
    if (route === 'client_signup') {
      document.title = `${t(language, 'clientSignupTitle')} · ${db.systemSettings.namaPerusahaan}`;
    } else if (route === 'client_dashboard' && currentClient) {
      document.title = `${t(language, 'navClientPortal')} · ${db.systemSettings.namaPerusahaan}`;
    } else if (route === 'admin_backoffice' && currentUser) {
      document.title = `${MENU_LABELS[activeMenu][language]} · ${db.systemSettings.namaPerusahaan}`;
    }
  }, [route, currentClient, currentUser, activeMenu, language, db.systemSettings.namaPerusahaan]);

  const navigateRoute = (nextRoute: PortalRoute) => {
    if (nextRoute === 'website') {
      if (cleanPathname(window.location.pathname) !== '/') {
        window.history.pushState({}, '', '/');
      }
      savePortalRoute('website');
      setRoute('website');
      return;
    }

    if (nextRoute === 'client_signup') {
      if (cleanPathname(window.location.pathname) !== '/signin') {
        window.history.pushState({}, '', '/signin');
      }
      savePortalRoute('client_signup');
      setRoute('client_signup');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    if (nextRoute === 'client_dashboard') {
      if (!currentClient) {
        setAuthPopup('client');
        return;
      }
      const targetPath = CLIENT_TAB_PATHS[clientTab];
      if (cleanPathname(window.location.pathname) !== targetPath) {
        window.history.pushState({}, '', targetPath);
      }
      savePortalRoute('client_dashboard');
      setRoute('client_dashboard');
      return;
    }

    if (nextRoute === 'admin_backoffice') {
      if (!currentUser) {
        setAuthPopup('admin');
        return;
      }
      const targetPath = ADMIN_MENU_PATHS[activeMenu];
      if (cleanPathname(window.location.pathname) !== targetPath) {
        window.history.pushState({}, '', targetPath);
      }
      savePortalRoute('admin_backoffice');
      setRoute('admin_backoffice');
    }
  };

  const handleSelectClientTab = (tab: ClientTabKey) => {
    setClientTab(tab);
    const targetPath = CLIENT_TAB_PATHS[tab];
    if (cleanPathname(window.location.pathname) !== targetPath) {
      window.history.pushState({}, '', targetPath);
    }
  };

  const handleOpenClientAuth = () => {
    if (currentClient) {
      navigateRoute('client_dashboard');
      return;
    }
    setAuthPopup('client');
  };

  // No self sign-up: new clients are registered by admins, so visitors are sent to WhatsApp.
  const handleOpenClientSignup = () => {
    const wa = String(db.systemSettings.whatsapp ?? '').replace(/\D/g, '').replace(/^0/, '62');
    if (wa) window.open(`https://wa.me/${wa}`, '_blank', 'noopener');
  };

  const handleOpenAdminAuth = () => {
    if (currentUser) {
      navigateRoute('admin_backoffice');
      return;
    }
    setAuthPopup('admin');
  };

  const handleCloseAuthPopup = () => {
    setAuthPopup(null);
    const path = cleanPathname(window.location.pathname);
    if (isSignInPath(path)) {
      savePortalRoute('client_signup');
      setRoute('client_signup');
      return;
    }
    if (isClientPath(path) || isAdminPath(path)) {
      window.history.pushState({}, '', '/');
    }
    savePortalRoute('website');
    setRoute('website');
  };

  const signOut = async () => {
    await logoutPortal();
    setAuthPopup(null);
    navigateRoute('website');
    await reload();
  };
  const handleSignOutAdmin = () => void signOut();
  const handleSignOutClient = () => void signOut();

  const handleSignedIn = async (kind: 'admin' | 'client') => {
    await reload();
    setAuthPopup(null);
    const targetPath = kind === 'admin' ? ADMIN_MENU_PATHS[activeMenu] : CLIENT_TAB_PATHS[clientTab];
    if (cleanPathname(window.location.pathname) !== targetPath) window.history.pushState({}, '', targetPath);
    const nextRoute: PortalRoute = kind === 'admin' ? 'admin_backoffice' : 'client_dashboard';
    savePortalRoute(nextRoute);
    setRoute(nextRoute);
  };

  const handleChangeLanguage = (lang: Language) => {
    setDb((prev) => ({
      ...prev,
      systemSettings: { ...prev.systemSettings, bahasa: lang },
    }));
  };

  const handleSelectMenu = (menu: MenuKey) => {
    if (!currentUser) return;
    const isManagerOrOwner = currentUser.role === 'manager' || currentUser.role === 'owner';
    if (
      (menu === 'pengaturan_bisnis' ||
        menu === 'pengaturan_sistem' ||
        menu === 'pengaturan_akses') &&
      !isManagerOrOwner
    ) {
      notify(t(language, 'restrictedNotice'));
      return;
    }
    setActiveMenu(menu);
    const targetPath = ADMIN_MENU_PATHS[menu];
    if (cleanPathname(window.location.pathname) !== targetPath) {
      window.history.pushState({}, '', targetPath);
    }
  };

  const gmpQuotaBanner = gmpQuotaExceeded ? (
    <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
      <span>
        Google Maps Platform quota reached. If you are the app owner, visit{' '}
        <a
          href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
          target="_blank"
          rel="noopener noreferrer"
          className="underline font-semibold text-amber-950 hover:text-amber-800"
        >
          maps developer site
        </a>{' '}
        for instructions to update your account.
      </span>
    </div>
  ) : null;

  const withMapsProvider = (content: React.ReactNode) => {
    if (!googleMapsApiKey) {
      return (
        <>
          {gmpQuotaBanner}
          {content}
        </>
      );
    }
    return (
      <APIProvider
        apiKey={googleMapsApiKey}
        language={language}
        region="ID"
      >
        {gmpQuotaBanner}
        {content}
      </APIProvider>
    );
  };

  if (!session) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 text-center">
        {loadError ? (
          <div>
            <p className="text-sm text-red-700">{loadError}</p>
            <button onClick={() => void reload()} className="mt-3 rounded-xl bg-[#15803D] px-4 py-2 text-sm font-semibold text-white">
              Coba lagi
            </button>
          </div>
        ) : (
          <p className="text-sm text-[#0F2418]/60">Memuat data…</p>
        )}
      </div>
    );
  }

  // 1. Client Dashboard (when authenticated)
  if (route === 'client_dashboard' && currentClient) {
    const clientCartItems = db.clientCart?.[currentClient.clientId] ?? [];

    return withMapsProvider(
      <>
      {isSuperAdmin && (
        <div className="sticky top-0 z-50 flex flex-wrap items-center gap-2 bg-[#163620] px-4 py-2 text-xs text-white">
          <span className="font-semibold">Mode simulasi super admin — melihat portal sebagai:</span>
          <select
            value={currentClient.clientId}
            onChange={(e) => setSimClientId(e.target.value)}
            className="rounded-lg bg-white px-2 py-1 text-[#0F2418] max-w-full"
          >
            {db.clients.map((c) => (
              <option key={c.clientId} value={c.clientId}>
                {c.namaClient} ({c.clientId})
              </option>
            ))}
          </select>
          <button onClick={() => navigateRoute('admin_backoffice')} className="ml-auto rounded-lg border border-white/40 px-3 py-1 font-semibold">
            Kembali ke back office
          </button>
        </div>
      )}
      <ClientDashboardView
        client={currentClient}
        db={db}
        language={language}
        activeTab={clientTab}
        cartItems={clientCartItems}
        onSelectTab={handleSelectClientTab}
        onChangeLanguage={handleChangeLanguage}
        onAddToCart={(materialId) => {
          updateDb((prev) => {
            const currentMap = prev.clientCart ?? {};
            const list = currentMap[currentClient.clientId] ?? [];
            const existing = list.find((c) => c.materialId === materialId);
            const mat = prev.materials.find((m) => m.id === materialId);
            const maxStock = mat?.stok ?? 9999;
            const nextList = existing
              ? list.map((c) =>
                  c.materialId === materialId
                    ? { ...c, qty: Math.min(maxStock, c.qty + 1) }
                    : c
                )
              : [...list, { materialId, qty: 1 }];
            return {
              ...prev,
              clientCart: { ...currentMap, [currentClient.clientId]: nextList },
            };
          });
        }}
        onUpdateCartQty={(materialId, qty) => {
          updateDb((prev) => {
            const currentMap = prev.clientCart ?? {};
            const list = currentMap[currentClient.clientId] ?? [];
            const nextList =
              qty <= 0
                ? list.filter((c) => c.materialId !== materialId)
                : list.map((c) => (c.materialId === materialId ? { ...c, qty } : c));
            return {
              ...prev,
              clientCart: { ...currentMap, [currentClient.clientId]: nextList },
            };
          });
        }}
        onRemoveFromCart={(materialId) => {
          updateDb((prev) => {
            const currentMap = prev.clientCart ?? {};
            const list = currentMap[currentClient.clientId] ?? [];
            return {
              ...prev,
              clientCart: {
                ...currentMap,
                [currentClient.clientId]: list.filter((c) => c.materialId !== materialId),
              },
            };
          });
        }}
        onCheckoutCart={() => null}
        onUpdateClientProfile={() => {
          /* Petani hanya dapat membaca data; perubahan profil dilakukan oleh admin. */
        }}
        onSignOut={handleSignOutClient}
        onNavigateRoute={navigateRoute}
      />
      </>
    );
  }

  // 2. Admin Back-Office (when authenticated)
  if (route === 'admin_backoffice' && currentUser) {
    // Renders AppShell below
  } else {
    // 3. Dedicated /signin Registration Page OR Public Website Page + Login Popups (Client & Admin)
    return withMapsProvider(
      <>
        {route === 'client_signup' ? (
          <AuthNotice
            open
            kind="client"
            onSignedIn={() => handleSignedIn('client')}
            session={session}
            onClose={() => navigateRoute('website')}
          />
        ) : (
          <WebsitePage
            db={db}
            language={language}
            currentClient={currentClient}
            currentUser={currentUser}
            onChangeLanguage={handleChangeLanguage}
            onOpenClientAuth={handleOpenClientAuth}
            onOpenClientSignup={handleOpenClientSignup}
            onOpenAdminAuth={handleOpenAdminAuth}
            onSignOutClient={handleSignOutClient}
            onSignOutAdmin={handleSignOutAdmin}
          />
        )}

        <AuthNotice
          open={authPopup === 'client'}
          kind="client"
            onSignedIn={() => handleSignedIn('client')}
          session={session}
          onClose={handleCloseAuthPopup}
        />

        <AuthNotice
          open={authPopup === 'admin'}
          kind="admin"
          onSignedIn={() => handleSignedIn('admin')}
          session={session}
          onClose={handleCloseAuthPopup}
        />
      </>
    );
  }

  // 3b. Admin Back-Office
  return withMapsProvider(
    <AppShell
      activeMenu={activeMenu}
      onSelectMenu={handleSelectMenu}
      currentUser={currentUser}
      systemSettings={db.systemSettings}
      language={language}
      onChangeLanguage={handleChangeLanguage}
      onSignOut={handleSignOutAdmin}
      onOpenWebsite={() => navigateRoute('website')}
    >
      {toast && (
        <div className="mb-4 px-4 py-2.5 rounded-xl bg-[#EAF5EE] border border-[#15803D]/30 text-xs font-semibold text-[#15803D]">
          {toast}
        </div>
      )}

      {activeMenu === 'dashboard' && (
        <DashboardView db={db} language={language} onNavigate={handleSelectMenu} />
      )}

      {(activeMenu === 'mitra_client' ||
        activeMenu === 'mitra_supplier' ||
        activeMenu === 'mitra_affiliate') && (
        <MitraView
          key={activeMenu}
          mode={
            activeMenu === 'mitra_client'
              ? 'client'
              : activeMenu === 'mitra_supplier'
              ? 'supplier'
              : 'affiliate'
          }
          clients={db.clients}
          suppliers={db.suppliers}
          language={language}
          onSaveClient={(item: ClientItem, isNew: boolean) => {
            updateDb((prev) => ({
              ...prev,
              clients: isNew
                ? [item, ...prev.clients]
                : prev.clients.map((c) => (c.clientId === item.clientId ? item : c)),
            }));
            notify(t(language, 'savedSuccess'));
          }}
          onDeleteClient={(id: string) => {
            updateDb((prev) => ({
              ...prev,
              clients: prev.clients.filter((c) => c.clientId !== id),
            }));
            notify(t(language, 'deletedSuccess'));
          }}
          onSaveSupplier={(item: SupplierItem, isNew: boolean) => {
            updateDb((prev) => ({
              ...prev,
              suppliers: isNew
                ? [item, ...prev.suppliers]
                : prev.suppliers.map((s) => (s.supplierId === item.supplierId ? item : s)),
            }));
            notify(t(language, 'savedSuccess'));
          }}
          onDeleteSupplier={(id: string) => {
            updateDb((prev) => ({
              ...prev,
              suppliers: prev.suppliers.filter((s) => s.supplierId !== id),
            }));
            notify(t(language, 'deletedSuccess'));
          }}
        />
      )}

      {activeMenu === 'layanan' && (
        <LayananView
          services={db.services}
          progressLogs={db.progressLogs}
          materials={db.materials}
          clients={db.clients}
          suppliers={db.suppliers}
          language={language}
          onSaveMaterial={(item: MaterialProductItem, isNew: boolean) => {
            updateDb((prev) => ({
              ...prev,
              materials: isNew
                ? [item, ...prev.materials]
                : prev.materials.map((m) => (m.id === item.id ? item : m)),
            }));
            notify(t(language, 'savedSuccess'));
          }}
          onDeleteMaterial={(id: string) => {
            updateDb((prev) => ({
              ...prev,
              materials: prev.materials.filter((m) => m.id !== id),
            }));
            notify(t(language, 'deletedSuccess'));
          }}
          onSaveService={(item: ServiceItem, isNew: boolean) => {
            updateDb((prev) => ({
              ...prev,
              services: isNew
                ? [item, ...prev.services]
                : prev.services.map((s) => (s.layananId === item.layananId ? item : s)),
            }));
            notify(t(language, 'savedSuccess'));
          }}
          onApproveService={(layananId: string) => {
            updateDb((prev) => ({
              ...prev,
              services: prev.services.map((s) =>
                s.layananId === layananId ? { ...s, statusApproval: 'Approved' } : s
              ),
            }));
            notify(t(language, 'approved'));
          }}
          onDeleteService={(layananId: string) => {
            updateDb((prev) => ({
              ...prev,
              services: prev.services.filter((s) => s.layananId !== layananId),
            }));
            notify(t(language, 'deletedSuccess'));
          }}
          onCreateInvoiceFromService={(service: ServiceItem) => {
            const newDoc: OfficeDocumentItem = {
              dokumenId: `INV-2026-${String(db.officeDocs.length + 1).padStart(3, '0')}`,
              tipeDokumen: 'Invoice',
              layananId: service.layananId,
              clientId: service.clientId,
              tanggalTerbit: getTodayIsoGMT7(),
              nominal: service.totalBiaya,
              statusBayar: service.statusPembayaran,
              linkTemplate: 'TMP-DOC-01',
              catatan: service.namaPaket,
            };
            updateDb((prev) => ({
              ...prev,
              officeDocs: [newDoc, ...prev.officeDocs],
            }));
            notify(`Invoice ${newDoc.dokumenId} dibuat.`);
            handleSelectMenu('office');
          }}
          onNavigateToProgress={() => handleSelectMenu('progress')}
        />
      )}

      {activeMenu === 'progress' && (
        <ProgressView
          progressLogs={db.progressLogs}
          services={db.services}
          clients={db.clients}
          templates={db.templates}
          systemSettings={db.systemSettings}
          language={language}
          onSaveProgress={(item: ProgressLogItem, isNew: boolean) => {
            updateDb((prev) => ({
              ...prev,
              progressLogs: isNew
                ? [item, ...prev.progressLogs]
                : prev.progressLogs.map((p) => (p.progressId === item.progressId ? item : p)),
            }));
            notify(t(language, 'savedSuccess'));
          }}
          onDeleteProgress={(id: string) => {
            updateDb((prev) => ({
              ...prev,
              progressLogs: prev.progressLogs.filter((p) => p.progressId !== id),
            }));
            notify(t(language, 'deletedSuccess'));
          }}
        />
      )}

      {activeMenu === 'office' && (
        <OfficeView
          officeDocs={db.officeDocs}
          services={db.services}
          clients={db.clients}
          templates={db.templates}
          systemSettings={db.systemSettings}
          language={language}
          onSaveDoc={(doc: OfficeDocumentItem, isNew: boolean) => {
            updateDb((prev) => ({
              ...prev,
              officeDocs: isNew
                ? [doc, ...prev.officeDocs]
                : prev.officeDocs.map((d) => (d.dokumenId === doc.dokumenId ? doc : d)),
            }));
            notify(t(language, 'savedSuccess'));
          }}
          onDeleteDoc={(id: string) => {
            updateDb((prev) => ({
              ...prev,
              officeDocs: prev.officeDocs.filter((d) => d.dokumenId !== id),
            }));
            notify(t(language, 'deletedSuccess'));
          }}
        />
      )}

      {activeMenu === 'finance' && (
        <FinanceView
          transactionsIn={db.transactionsIn}
          transactionsOut={db.transactionsOut}
          services={db.services}
          clients={db.clients}
          suppliers={db.suppliers}
          balanceAdjustments={db.balanceAdjustments}
          language={language}
          onAddTxIn={(tx) => {
            updateDb((prev) => ({ ...prev, transactionsIn: [tx, ...prev.transactionsIn] }));
            notify(t(language, 'savedSuccess'));
          }}
          onDeleteTxIn={(id) => {
            updateDb((prev) => ({
              ...prev,
              transactionsIn: prev.transactionsIn.filter((tx) => tx.masukId !== id),
            }));
            notify(t(language, 'deletedSuccess'));
          }}
          onAddTxOut={(tx) => {
            updateDb((prev) => ({ ...prev, transactionsOut: [tx, ...prev.transactionsOut] }));
            notify(t(language, 'savedSuccess'));
          }}
          onDeleteTxOut={(id) => {
            updateDb((prev) => ({
              ...prev,
              transactionsOut: prev.transactionsOut.filter((tx) => tx.keluarId !== id),
            }));
            notify(t(language, 'deletedSuccess'));
          }}
          onUpdateAdjustments={(adj) => {
            updateDb((prev) => ({ ...prev, balanceAdjustments: adj }));
          }}
        />
      )}

      {activeMenu === 'laporan' && (
        <LaporanView
          services={db.services}
          progressLogs={db.progressLogs}
          clients={db.clients}
          templates={db.templates}
          systemSettings={db.systemSettings}
          language={language}
          onSaveTemplate={(tpl: TemplateReportItem, isNew: boolean) => {
            updateDb((prev) => ({
              ...prev,
              templates: isNew
                ? [tpl, ...prev.templates]
                : prev.templates.map((tItem) =>
                    tItem.templateId === tpl.templateId ? tpl : tItem
                  ),
            }));
            notify(t(language, 'savedSuccess'));
          }}
          onDeleteTemplate={(id) => {
            updateDb((prev) => ({
              ...prev,
              templates: prev.templates.filter((tItem) => tItem.templateId !== id),
            }));
            notify(t(language, 'deletedSuccess'));
          }}
        />
      )}

      {activeMenu === 'database' && (
        <DatabaseView
          db={db}
          language={language}
          onUpdateSpreadsheet={(sheet) => {
            updateDb((prev) => ({
              ...prev,
              spreadsheets: prev.spreadsheets.map((s) => (s.id === sheet.id ? sheet : s)),
            }));
          }}
          onSaveTerabox={(tbx: TeraboxFolderItem, isNew: boolean) => {
            updateDb((prev) => ({
              ...prev,
              teraboxFolders: isNew
                ? [tbx, ...prev.teraboxFolders]
                : prev.teraboxFolders.map((f) => (f.id === tbx.id ? tbx : f)),
            }));
            notify(t(language, 'savedSuccess'));
          }}
          onDeleteTerabox={(id) => {
            updateDb((prev) => ({
              ...prev,
              teraboxFolders: prev.teraboxFolders.filter((f) => f.id !== id),
            }));
            notify(t(language, 'deletedSuccess'));
          }}
          onResetDummy={() => {
            void reload();
          }}
        />
      )}

      {(activeMenu === 'pengaturan_akun' ||
        activeMenu === 'pengaturan_bisnis' ||
        activeMenu === 'pengaturan_sistem' ||
        activeMenu === 'pengaturan_akses') && (
        <PengaturanView
          mode={activeMenu}
          currentUser={currentUser}
          users={db.users}
          systemSettings={db.systemSettings}
          language={language}
          onUpdateAccount={(updated) => {
            updateDb((prev) => ({
              ...prev,
              users: prev.users.map((u) => (u.id === updated.id ? updated : u)),
            }));
          }}
          onUpdateSystem={(settings) => {
            updateDb((prev) => ({ ...prev, systemSettings: settings }));
          }}
          onSaveUser={(user, isNew) => {
            updateDb((prev) => ({
              ...prev,
              users: isNew
                ? [...prev.users, user]
                : prev.users.map((u) => (u.id === user.id ? user : u)),
            }));
            notify(t(language, 'savedSuccess'));
          }}
          onDeleteUser={(id) => {
            updateDb((prev) => ({
              ...prev,
              users: prev.users.filter((u) => u.id !== id),
            }));
            notify(t(language, 'deletedSuccess'));
          }}
        />
      )}
    </AppShell>
  );
}
