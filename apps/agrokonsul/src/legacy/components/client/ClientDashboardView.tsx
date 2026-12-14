import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ClipboardCheck,
  ExternalLink,
  FileText,
  Globe,
  Layers,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  MessageCircle,
  Minus,
  Plus,
  Printer,
  Search,
  ShoppingCart,
  Trash2,
  UserCog,
  Wallet,
} from 'lucide-react';
import { t } from '../../i18n/translations';
import {
  AppDatabaseState,
  CLIENT_ENTITAS_OPTIONS,
  ClientCartItem,
  ClientItem,
  ClientKategori,
  Language,
  OfficeDocumentItem,
  PortalRoute,
  ServiceItem,
} from '../../types/agro';
import { buildLandMapHref } from '../../utils/elevationDetector';
import {
  buildWhatsAppUrl,
  formatCurrency,
  formatDateDDMMYYYY,
  formatKg,
  formatNumber,
  getTodayIsoGMT7,
  normalizeWhatsAppDigits,
} from '../../utils/formatters';
import {
  AddressListEditor,
  buildGoogleMapsHref,
  formatFullAddress,
} from '../ui/AddressListEditor';
import { ModalPopup, SafeImage, useClickOutside } from '../ui/Controls';
import { LandLocationMapPreview } from '../ui/LandLocationElevationField';

export type ClientTabKey = 'all' | 'tasks' | 'cart' | 'billing' | 'settings';

interface ClientDashboardViewProps {
  client: ClientItem;
  db: AppDatabaseState;
  language: Language;
  activeTab: ClientTabKey;
  cartItems: ClientCartItem[];
  onSelectTab: (tab: ClientTabKey) => void;
  onChangeLanguage: (lang: Language) => void;
  onAddToCart: (materialId: string) => void;
  onUpdateCartQty: (materialId: string, qty: number) => void;
  onRemoveFromCart: (materialId: string) => void;
  onCheckoutCart: (note: string) => OfficeDocumentItem | null;
  onUpdateClientProfile: (updated: ClientItem) => void;
  onSignOut: () => void;
  onNavigateRoute: (route: PortalRoute) => void;
}

export const ClientDashboardView: React.FC<ClientDashboardViewProps> = ({
  client,
  db,
  language,
  activeTab,
  cartItems,
  onSelectTab,
  onChangeLanguage,
  onAddToCart,
  onUpdateCartQty,
  onRemoveFromCart,
  onCheckoutCart,
  onUpdateClientProfile,
  onSignOut,
  onNavigateRoute,
}) => {
  const [navOpen, setNavOpen] = useState(false);
  const [userOpen, setUserOpen] = useState(false);
  const [previewDoc, setPreviewDoc] = useState<OfficeDocumentItem | null>(null);
  const [previewService, setPreviewService] = useState<ServiceItem | null>(null);
  const [cartSearch, setCartSearch] = useState('');
  const [orderNote, setOrderNote] = useState('');
  const [selectedAddressId, setSelectedAddressId] = useState<string>(
    client.daftarAlamat?.[0]?.id ?? ''
  );
  const [lastOrderDoc, setLastOrderDoc] = useState<OfficeDocumentItem | null>(null);

  const [profileDraft, setProfileDraft] = useState<ClientItem>({
    ...client,
    kategori: client.kategori ?? 'Mandiri',
    entitas: client.entitas ?? CLIENT_ENTITAS_OPTIONS[client.kategori ?? 'Mandiri'][0],
    email: client.email ?? '',
    username: client.username ?? '',
    alamat: client.alamat ?? client.daftarAlamat?.[0]?.alamat ?? '',
    kecamatan: client.kecamatan ?? client.daftarAlamat?.[0]?.kecamatan ?? '',
    kabupatenKota: client.kabupatenKota ?? client.daftarAlamat?.[0]?.kabupatenKota ?? '',
    provinsi: client.provinsi ?? client.daftarAlamat?.[0]?.provinsi ?? '',
    kodePos: client.kodePos ?? client.daftarAlamat?.[0]?.kodePos ?? '',
    daftarAlamat: client.daftarAlamat ?? [],
  });
  const [confirmPass, setConfirmPass] = useState(client.passwordPin ?? '');
  const [profileError, setProfileError] = useState('');
  const [profileSaved, setProfileSaved] = useState('');

  useEffect(() => {
    const firstAddr = client.daftarAlamat?.[0];
    const kat: ClientKategori = client.kategori ?? 'Mandiri';
    setProfileDraft({
      ...client,
      kategori: kat,
      entitas: client.entitas ?? CLIENT_ENTITAS_OPTIONS[kat][0],
      email: client.email ?? '',
      username: client.username ?? '',
      alamat: client.alamat ?? firstAddr?.alamat ?? '',
      kecamatan: client.kecamatan ?? firstAddr?.kecamatan ?? '',
      kabupatenKota: client.kabupatenKota ?? firstAddr?.kabupatenKota ?? '',
      provinsi: client.provinsi ?? firstAddr?.provinsi ?? '',
      kodePos: client.kodePos ?? firstAddr?.kodePos ?? '',
      daftarAlamat: client.daftarAlamat ?? [],
    });
    setConfirmPass(client.passwordPin ?? '');
    if (client.daftarAlamat && client.daftarAlamat.length > 0) {
      const exists = client.daftarAlamat.some((a) => a.id === selectedAddressId);
      if (!exists) setSelectedAddressId(client.daftarAlamat[0].id);
    } else {
      setSelectedAddressId('');
    }
  }, [client]);

  const navRef = useRef<HTMLDivElement>(null);
  const userRef = useRef<HTMLDivElement>(null);
  useClickOutside(navRef, navOpen, () => setNavOpen(false));
  useClickOutside(userRef, userOpen, () => setUserOpen(false));

  const clientServices = useMemo(
    () => db.services.filter((s) => s.clientId === client.clientId),
    [db.services, client.clientId]
  );

  const clientTasks = useMemo(
    () => db.progressLogs.filter((p) => p.clientId === client.clientId),
    [db.progressLogs, client.clientId]
  );

  const clientDocs = useMemo(
    () => db.officeDocs.filter((d) => d.clientId === client.clientId),
    [db.officeDocs, client.clientId]
  );

  const standaloneOrderDocs = useMemo(
    () =>
      clientDocs.filter(
        (d) => !clientServices.some((srv) => srv.layananId === d.layananId)
      ),
    [clientDocs, clientServices]
  );

  const primaryService = clientServices[0];
  const todayIso = getTodayIsoGMT7();

  const getServiceStages = (layananId: string) =>
    clientTasks
      .filter((tk) => tk.layananId === layananId)
      .sort((a, b) => a.tanggal.localeCompare(b.tanggal));

  const getServiceProgress = (layananId: string) => {
    const stages = clientTasks.filter((tk) => tk.layananId === layananId);
    if (stages.length === 0) return 0;
    return Math.round(
      stages.reduce((sum, tk) => sum + tk.persentase, 0) / stages.length
    );
  };

  const resolvedCart = useMemo(() => {
    return cartItems
      .map((item) => {
        const material = db.materials.find((m) => m.id === item.materialId);
        if (!material) return null;
        return {
          ...item,
          material,
          lineTotal: material.hargaSatuan * item.qty,
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);
  }, [cartItems, db.materials]);

  const cartTotalQty = useMemo(
    () => resolvedCart.reduce((sum, item) => sum + item.qty, 0),
    [resolvedCart]
  );

  const cartSubtotal = useMemo(
    () => resolvedCart.reduce((sum, item) => sum + item.lineTotal, 0),
    [resolvedCart]
  );

  const filteredMaterials = useMemo(() => {
    const q = cartSearch.trim().toLowerCase();
    if (!q) return db.materials;
    return db.materials.filter(
      (m) =>
        m.material.toLowerCase().includes(q) ||
        m.brand.toLowerCase().includes(q) ||
        m.kategori.toLowerCase().includes(q) ||
        m.id.toLowerCase().includes(q)
    );
  }, [db.materials, cartSearch]);

  const clientMetrics = useMemo(() => {
    const avgProgress =
      clientServices.length > 0
        ? Math.round(
            clientServices.reduce((sum, srv) => {
              const stages = clientTasks.filter((tk) => tk.layananId === srv.layananId);
              if (stages.length === 0) return sum;
              return (
                sum +
                stages.reduce((acc, tk) => acc + tk.persentase, 0) / stages.length
              );
            }, 0) / clientServices.length
          )
        : 0;
    const totalBiaya = clientServices.reduce((sum, s) => sum + s.totalBiaya, 0);
    const totalPiutang = clientServices.reduce((sum, s) => sum + s.sisaPiutang, 0);
    return { avgProgress, totalBiaya, totalPiutang };
  }, [clientTasks, clientServices]);

  // Menu order: Dashboard, Layanan Aktif, Keranjang Belanja, Tagihan (+ Pengaturan below divider)
  const mainNavItems: {
    key: ClientTabKey;
    label: string;
    icon: React.ReactNode;
    badge?: number;
  }[] = [
    {
      key: 'all',
      label: t(language, 'clientDashboard'),
      icon: <LayoutDashboard className="w-4 h-4 shrink-0" />,
    },
    {
      key: 'tasks',
      label: t(language, 'dailyTasks'),
      icon: <Layers className="w-4 h-4 shrink-0" />,
    },
    {
      key: 'cart',
      label: t(language, 'shoppingCart'),
      icon: <ShoppingCart className="w-4 h-4 shrink-0" />,
      badge: cartTotalQty > 0 ? cartTotalQty : undefined,
    },
    {
      key: 'billing',
      label: t(language, 'billingSummary'),
      icon: <Wallet className="w-4 h-4 shrink-0" />,
    },
  ];

  const settingsNavItem = {
    key: 'settings' as ClientTabKey,
    label: t(language, 'userSettings'),
    icon: <UserCog className="w-4 h-4 shrink-0" />,
  };

  const allNavItems = [...mainNavItems, settingsNavItem];

  const activeNavLabel =
    allNavItems.find((n) => n.key === activeTab)?.label ?? t(language, 'navClientPortal');

  const clientAddresses = client.daftarAlamat ?? [];
  const activeDeliveryAddress =
    clientAddresses.find((a) => a.id === selectedAddressId) ?? clientAddresses[0];

  const deliverySummaryText = activeDeliveryAddress
    ? `[${activeDeliveryAddress.labelAlamat}] ${formatFullAddress(activeDeliveryAddress)}${
        activeDeliveryAddress.titikGoogleMap
          ? ` (Pin: ${activeDeliveryAddress.titikGoogleMap})`
          : ''
      }`
    : client.lokasiLahan;

  const cartWaMessage = useMemo(() => {
    if (resolvedCart.length === 0) {
      return `Halo konsultan ${db.systemSettings.namaPerusahaan}, saya ${client.namaClient} (${client.clientId}) ingin konsultasi pemesanan produk nutrisi.`;
    }
    const lines = resolvedCart
      .map(
        (item) =>
          `- ${item.material.material} (${formatNumber(item.qty)} x ${formatCurrency(item.material.hargaSatuan)}) = ${formatCurrency(item.lineTotal)}`
      )
      .join('\n');
    return `Halo ${db.systemSettings.namaPerusahaan}, saya ${client.namaClient} (${client.clientId}) ingin memesan:\n${lines}\nTotal: ${formatCurrency(cartSubtotal)}\nAlamat: ${deliverySummaryText}${orderNote.trim() ? `\nCatatan: ${orderNote.trim()}` : ''}`;
  }, [
    resolvedCart,
    db.systemSettings.namaPerusahaan,
    client,
    cartSubtotal,
    deliverySummaryText,
    orderNote,
  ]);

  const handleCheckout = () => {
    if (resolvedCart.length === 0) return;
    const combinedNote = [deliverySummaryText, orderNote.trim()].filter(Boolean).join(' · ');
    const created = onCheckoutCart(combinedNote);
    if (created) {
      setLastOrderDoc(created);
      setOrderNote('');
    }
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (
      !profileDraft.namaClient.trim() ||
      !profileDraft.noWa.trim() ||
      !profileDraft.passwordPin.trim()
    ) {
      setProfileError(t(language, 'requiredError'));
      return;
    }
    if (profileDraft.passwordPin !== confirmPass) {
      setProfileError(
        language === 'id'
          ? 'Konfirmasi password tidak cocok.'
          : 'Password confirmation does not match.'
      );
      return;
    }
    const waDigits = normalizeWhatsAppDigits(profileDraft.noWa);
    if (!waDigits || waDigits.length < 8) {
      setProfileError(
        language === 'id' ? 'Nomor WhatsApp tidak valid.' : 'Invalid WhatsApp number.'
      );
      return;
    }
    const duplicateWa = db.clients.some(
      (c) =>
        c.clientId !== profileDraft.clientId &&
        normalizeWhatsAppDigits(c.noWa) === waDigits
    );
    if (duplicateWa) {
      setProfileError(
        language === 'id'
          ? 'Nomor WhatsApp sudah digunakan.'
          : 'WhatsApp number is already registered.'
      );
      return;
    }
    const derivedLokasi =
      [profileDraft.kabupatenKota?.trim(), profileDraft.provinsi?.trim()].filter(Boolean).join(', ') ||
      profileDraft.alamat?.trim() ||
      profileDraft.lokasiLahan;

    setProfileError('');
    onUpdateClientProfile({
      ...profileDraft,
      namaClient: profileDraft.namaClient.trim(),
      noWa: profileDraft.noWa.trim(),
      alamat: (profileDraft.alamat ?? '').trim(),
      kecamatan: (profileDraft.kecamatan ?? '').trim(),
      kabupatenKota: (profileDraft.kabupatenKota ?? '').trim(),
      provinsi: (profileDraft.provinsi ?? '').trim(),
      kodePos: (profileDraft.kodePos ?? '').trim(),
      lokasiLahan: derivedLokasi,
    });
    setProfileSaved(t(language, 'savedSuccess'));
    setTimeout(() => setProfileSaved(''), 2200);
  };

  return (
    <div className="min-h-screen bg-[#F7FAF8] text-[#0F2418] flex flex-col lg:pl-64 pt-14 print:pl-0 print:pt-0">
      {/* PC / Laptop Left Dark Forest Green Sidebar (lg+ only) */}
      <aside className="hidden lg:flex lg:flex-col lg:fixed lg:inset-y-0 lg:left-0 lg:w-64 bg-[#122D1C] text-white z-40 no-print border-r border-[#0E2416]">
        <button
          type="button"
          onClick={() => onSelectTab('all')}
          className="h-14 px-5 flex items-center gap-2.5 border-b border-white/10 text-left shrink-0"
        >
          <SafeImage
            src={db.systemSettings.logoPerusahaan}
            alt={db.systemSettings.namaPerusahaan}
            className="w-8 h-8 rounded-lg object-cover border border-white/20 shrink-0"
          />
          <span className="font-display font-bold text-base tracking-tight text-white truncate">
            {db.systemSettings.namaPerusahaan}
          </span>
        </button>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {mainNavItems.map((item) => {
            const active = activeTab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => onSelectTab(item.key)}
                className={`w-full min-h-[42px] px-3.5 rounded-xl text-sm font-medium flex items-center justify-between gap-2 transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#1B7A43] text-white font-semibold'
                    : 'text-white/75 hover:bg-white/10 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-3 min-w-0">
                  {item.icon}
                  <span className="truncate">{item.label}</span>
                </span>
                {item.badge !== undefined && (
                  <span className="font-mono-num text-xs font-bold text-white/95 shrink-0">
                    {formatNumber(item.badge)}
                  </span>
                )}
              </button>
            );
          })}

          <div className="my-3 border-t border-white/10" />

          <button
            type="button"
            onClick={() => onSelectTab(settingsNavItem.key)}
            className={`w-full min-h-[42px] px-3.5 rounded-xl text-sm font-medium flex items-center gap-3 transition-colors whitespace-nowrap ${
              activeTab === settingsNavItem.key
                ? 'bg-[#1B7A43] text-white font-semibold'
                : 'text-white/75 hover:bg-white/10 hover:text-white'
            }`}
          >
            {settingsNavItem.icon}
            <span className="truncate">{settingsNavItem.label}</span>
          </button>
        </nav>

        <div className="p-3 shrink-0">
          <button
            type="button"
            onClick={() => onNavigateRoute('website')}
            className="w-full relative rounded-2xl overflow-hidden border border-white/15 text-left group"
          >
            <SafeImage
              src="/src/assets/images/hero_agrokonsul_field_1796988119709.jpg"
              alt={db.systemSettings.namaPerusahaan}
              className="w-full h-28 object-cover opacity-65 group-hover:scale-105 transition-transform"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0D2115] via-[#0D2115]/70 to-transparent p-3.5 flex flex-col justify-end">
              <p className="text-xs font-semibold text-white leading-snug">
                {language === 'id' ? 'Halaman Website Publik' : 'Public Website View'}
              </p>
              <div className="flex items-center justify-between mt-1.5">
                <span className="text-[11px] text-[#86EFAC] font-medium">
                  {t(language, 'navWebsite')}
                </span>
                <span className="w-6 h-6 rounded-full bg-white text-[#122D1C] flex items-center justify-center">
                  <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </div>
            </div>
          </button>
        </div>
      </aside>

      {/* Fixed Top Header */}
      <header className="fixed top-0 left-0 lg:left-64 right-0 z-40 h-14 bg-white/95 backdrop-blur-md border-b border-[#DCE6DF] no-print">
        <div className="w-full h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-3">
          {/* Mobile Zone 1: Nav Dropdown */}
          <div ref={navRef} className="relative shrink-0 lg:hidden">
            <button
              type="button"
              onClick={() => {
                setNavOpen((p) => !p);
                setUserOpen(false);
              }}
              className="min-h-[44px] min-w-[44px] px-2.5 rounded-xl hover:bg-[#F0F5F1] flex items-center gap-2 text-sm font-medium text-[#0F2418]"
            >
              <Menu className="w-5 h-5 text-[#15803D]" />
              <span className="hidden sm:inline whitespace-nowrap">{activeNavLabel}</span>
              <ChevronDown
                className={`hidden sm:inline w-4 h-4 text-[#5D7567] transition-transform ${
                  navOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {navOpen && (
              <nav className="absolute left-0 mt-2 w-60 rounded-2xl bg-white border border-[#DCE6DF] shadow-xl p-2 z-50 space-y-0.5">
                {mainNavItems.map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => {
                      onSelectTab(item.key);
                      setNavOpen(false);
                    }}
                    className={`w-full min-h-[42px] px-3 rounded-xl text-left text-sm font-medium flex items-center justify-between gap-2 ${
                      activeTab === item.key
                        ? 'bg-[#15803D] text-white'
                        : 'text-[#0F2418] hover:bg-[#F0F5F1]'
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      {item.icon}
                      <span>{item.label}</span>
                    </span>
                    {item.badge !== undefined && (
                      <span className="font-mono-num text-xs font-bold">
                        {formatNumber(item.badge)}
                      </span>
                    )}
                  </button>
                ))}
                <div className="my-1.5 border-t border-[#EBF2ED]" />
                <button
                  type="button"
                  onClick={() => {
                    onSelectTab(settingsNavItem.key);
                    setNavOpen(false);
                  }}
                  className={`w-full min-h-[42px] px-3 rounded-xl text-left text-sm font-medium flex items-center gap-2.5 ${
                    activeTab === settingsNavItem.key
                      ? 'bg-[#15803D] text-white'
                      : 'text-[#0F2418] hover:bg-[#F0F5F1]'
                  }`}
                >
                  {settingsNavItem.icon}
                  <span>{settingsNavItem.label}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setNavOpen(false);
                    onNavigateRoute('website');
                  }}
                  className="w-full min-h-[42px] px-3 rounded-xl text-left text-sm font-medium text-[#4A6355] hover:bg-[#F0F5F1] flex items-center gap-2.5"
                >
                  <Globe className="w-4 h-4" />
                  <span>{t(language, 'navWebsite')}</span>
                </button>
              </nav>
            )}
          </div>

          {/* Mobile Zone 2: Company Logo & Name */}
          <button
            type="button"
            onClick={() => onSelectTab('all')}
            className="flex lg:hidden items-center gap-2.5 min-w-0 max-w-[55%] sm:max-w-xs"
          >
            <SafeImage
              src={db.systemSettings.logoPerusahaan}
              alt={db.systemSettings.namaPerusahaan}
              className="w-8 h-8 rounded-lg object-cover border border-[#DCE6DF] shrink-0"
            />
            <span className="font-display font-bold text-base sm:text-lg tracking-tight text-[#0F2418] truncate whitespace-nowrap">
              {db.systemSettings.namaPerusahaan}
            </span>
          </button>

          {/* PC/Laptop Left: Active Section Title */}
          <div className="hidden lg:flex items-center gap-2 min-w-0">
            <span className="font-display text-base font-bold text-[#0F2418] truncate">
              {activeNavLabel}
            </span>
          </div>

          {/* Zone 3: Client User Navigation */}
          <div ref={userRef} className="relative shrink-0">
            <button
              type="button"
              onClick={() => {
                setUserOpen((p) => !p);
                setNavOpen(false);
              }}
              className="min-h-[44px] px-2.5 rounded-xl hover:bg-[#F0F5F1] flex items-center gap-2"
            >
              <SafeImage
                src={
                  client.fotoProfil ||
                  '/src/assets/images/avatar_client_farmer_1797003479754.jpg'
                }
                alt={client.namaClient}
                className="w-8 h-8 rounded-full object-cover border border-[#15803D] shrink-0"
              />
              <div className="hidden md:flex flex-col items-start leading-tight">
                <span className="text-xs font-semibold text-[#0F2418] max-w-[130px] truncate">
                  {client.namaClient}
                </span>
                <span className="text-[11px] font-mono-num text-[#5D7567]">{client.clientId}</span>
              </div>
              <ChevronDown
                className={`w-4 h-4 text-[#5D7567] transition-transform ${
                  userOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {userOpen && (
              <div className="absolute right-0 mt-2 w-60 rounded-2xl bg-white border border-[#DCE6DF] shadow-xl p-2 z-50">
                <div className="px-3 py-2 border-b border-[#EBF2ED] mb-1">
                  <p className="text-sm font-bold text-[#0F2418] truncate">{client.namaClient}</p>
                  <p className="text-xs font-mono-num text-[#5D7567]">
                    {client.clientId} · {client.lokasiLahan}
                  </p>
                </div>

                <div className="px-3 py-2 flex items-center justify-between">
                  <span className="text-xs font-medium text-[#4A6355] flex items-center gap-1.5">
                    <Globe className="w-3.5 h-3.5" />
                    {t(language, 'language')}
                  </span>
                  <div className="flex p-0.5 rounded-lg bg-[#F0F5F1] border border-[#DCE6DF]">
                    <button
                      type="button"
                      onClick={() => onChangeLanguage('id')}
                      className={`px-2 py-0.5 text-xs font-semibold rounded-md ${
                        language === 'id' ? 'bg-[#15803D] text-white' : 'text-[#4A6355]'
                      }`}
                    >
                      ID
                    </button>
                    <button
                      type="button"
                      onClick={() => onChangeLanguage('en')}
                      className={`px-2 py-0.5 text-xs font-semibold rounded-md ${
                        language === 'en' ? 'bg-[#15803D] text-white' : 'text-[#4A6355]'
                      }`}
                    >
                      EN
                    </button>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setUserOpen(false);
                    onSelectTab('settings');
                  }}
                  className="w-full min-h-[42px] px-3 rounded-xl text-sm font-medium text-[#0F2418] hover:bg-[#F0F5F1] flex items-center gap-2.5"
                >
                  <UserCog className="w-4 h-4 text-[#15803D]" />
                  <span>{t(language, 'userSettings')}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setUserOpen(false);
                    onSignOut();
                  }}
                  className="w-full min-h-[42px] px-3 rounded-xl text-sm font-medium text-[#DC2626] hover:bg-red-50 flex items-center gap-2.5"
                >
                  <LogOut className="w-4 h-4" />
                  <span>{t(language, 'signOut')}</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full px-4 sm:px-6 lg:px-8 py-5 sm:py-6 space-y-5">
        {/* Top Greeting + GMT+7 Date + Consultant CTA */}
        <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="text-xs font-mono-num text-[#5D7567]">
              {client.clientId} · {client.jenisKomoditas} · {client.lokasiLahan}
            </p>
            <h1 className="font-display text-xl sm:text-2xl font-bold text-[#0F2418] mt-0.5">
              Halo, {client.namaClient}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="hidden lg:flex items-center gap-2 h-11 px-3.5 rounded-xl bg-white border border-[#DCE6DF] text-xs font-mono-num text-[#0F2418]">
              <Calendar className="w-4 h-4 text-[#15803D]" />
              <span>{formatDateDDMMYYYY(todayIso)} · GMT+7</span>
            </div>
            <a
              href={buildWhatsAppUrl(
                db.systemSettings.whatsapp,
                `Halo konsultan ${db.systemSettings.namaPerusahaan}, saya ${client.namaClient} (${client.clientId}).`
              )}
              target="_blank"
              rel="noreferrer"
              className="min-h-[44px] px-4 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 shrink-0 whitespace-nowrap"
            >
              <MessageCircle className="w-4 h-4" />
              <span>{t(language, 'contactConsultant')}</span>
            </a>
          </div>
        </section>

        {/* PC/Laptop 4-Card KPI Strip (shown on Dashboard, matching menu order: Tahapan, Progress, Keranjang Belanja, Tagihan) */}
        {activeTab === 'all' && (
          <section className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            <button
              type="button"
              onClick={() => onSelectTab('tasks')}
              className="text-left bg-white border border-[#DCE6DF] hover:border-[#15803D]/50 rounded-2xl p-4 flex items-center gap-3.5 transition-colors"
            >
              <div className="w-11 h-11 rounded-xl bg-[#EAF5EE] text-[#15803D] flex items-center justify-center shrink-0">
                <Layers className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-medium text-[#5D7567] truncate">
                  {t(language, 'dailyTasks')}
                </div>
                <div className="font-mono-num text-xl font-bold text-[#0F2418]">
                  {formatNumber(clientServices.length)}
                </div>
                <p className="text-[11px] text-[#15803D] font-medium truncate">
                  {formatNumber(clientTasks.length)}{' '}
                  {language === 'id' ? 'tahapan proses' : 'process stages'}
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onSelectTab('tasks')}
              className="text-left bg-white border border-[#DCE6DF] hover:border-[#15803D]/50 rounded-2xl p-4 flex items-center gap-3.5 transition-colors"
            >
              <div className="w-11 h-11 rounded-xl bg-[#E0F2FE] text-[#0369A1] flex items-center justify-center shrink-0">
                <ClipboardCheck className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-medium text-[#5D7567] truncate">
                  {language === 'id' ? 'Capaian Lahan' : 'Field Progress'}
                </div>
                <div className="font-mono-num text-xl font-bold text-[#0F2418]">
                  {clientMetrics.avgProgress}%
                </div>
                <p className="text-[11px] text-[#5D7567] truncate">
                  {primaryService?.jenisLayanan ?? client.statusAkun}
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onSelectTab('cart')}
              className="text-left bg-white border border-[#DCE6DF] hover:border-[#15803D]/50 rounded-2xl p-4 flex items-center gap-3.5 transition-colors"
            >
              <div className="w-11 h-11 rounded-xl bg-[#FCE7F3] text-[#BE185D] flex items-center justify-center shrink-0">
                <ShoppingCart className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-medium text-[#5D7567] truncate">
                  {t(language, 'shoppingCart')}
                </div>
                <div className="font-mono-num text-xl font-bold text-[#0F2418]">
                  {formatNumber(cartTotalQty)}
                </div>
                <p className="text-[11px] text-[#5D7567] font-mono-num truncate">
                  {formatCurrency(cartSubtotal)}
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onSelectTab('billing')}
              className="text-left bg-white border border-[#DCE6DF] hover:border-[#15803D]/50 rounded-2xl p-4 flex items-center gap-3.5 transition-colors"
            >
              <div className="w-11 h-11 rounded-xl bg-[#FEF3C7] text-[#B45309] flex items-center justify-center shrink-0">
                <Wallet className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-medium text-[#5D7567] truncate">
                  {t(language, 'billingSummary')}
                </div>
                <div className="font-mono-num text-lg sm:text-xl font-bold text-[#B45309] truncate">
                  {formatCurrency(clientMetrics.totalPiutang)}
                </div>
                <p className="text-[11px] text-[#5D7567] truncate">
                  {primaryService?.statusPembayaran ?? '-'}
                </p>
              </div>
            </button>
          </section>
        )}

        {/* DASHBOARD ('all') — Desktop Asymmetric Bento Grid (8 cols Left | 4 cols Right) */}
        {activeTab === 'all' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* LEFT 8 COLS: Field Visual Summary + Tahapan */}
            <div className="lg:col-span-8 space-y-5">
              <section className="hidden lg:block bg-white border border-[#DCE6DF] rounded-2xl p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-base font-bold text-[#0F2418]">
                    {language === 'id' ? 'Ringkasan Lahan & Program' : 'Farm & Program Overview'}
                  </h2>
                  <span className="text-xs font-semibold text-[#15803D]">
                    {primaryService?.namaPaket ?? client.jenisKomoditas}
                  </span>
                </div>
                <div className="grid grid-cols-12 gap-4 items-center bg-[#F7FAF8] border border-[#EBF2ED] rounded-xl p-3">
                  <SafeImage
                    src="/src/assets/images/hero_agrokonsul_field_1796988119709.jpg"
                    alt={client.lokasiLahan}
                    className="col-span-5 w-full h-36 object-cover rounded-xl border border-[#DCE6DF]"
                  />
                  <div className="col-span-7 space-y-3 px-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-[#0F2418]">{client.lokasiLahan}</span>
                      <span className="font-mono-num font-bold text-[#15803D]">
                        {clientMetrics.avgProgress}%
                      </span>
                    </div>
                    <div className="h-2.5 rounded-full bg-white border border-[#DCE6DF] overflow-hidden">
                      <div
                        className="h-full bg-[#15803D] rounded-full"
                        style={{ width: `${clientMetrics.avgProgress}%` }}
                      />
                    </div>
                    <p className="text-xs text-[#4A6355]">
                      {primaryService?.rencanaTindakan ?? client.jenisKomoditas}
                    </p>
                  </div>
                </div>
              </section>

              {/* Layanan Aktif */}
              <section className="bg-white border border-[#DCE6DF] rounded-2xl p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-base font-bold text-[#0F2418] flex items-center gap-2">
                    <Layers className="w-4 h-4 text-[#15803D]" />
                    <span>{t(language, 'dailyTasks')}</span>
                  </h2>
                  <button
                    type="button"
                    onClick={() => onSelectTab('tasks')}
                    className="text-xs font-semibold text-[#15803D] hover:underline whitespace-nowrap"
                  >
                    {language === 'id' ? 'Lihat Semua' : 'View All'}
                  </button>
                </div>

                {clientServices.length === 0 ? (
                  <p className="text-sm text-[#5D7567]">{t(language, 'noData')}</p>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {clientServices.map((srv) => {
                      const progressPct = getServiceProgress(srv.layananId);
                      return (
                        <button
                          key={srv.layananId}
                          type="button"
                          onClick={() => setPreviewService(srv)}
                          className="text-left bg-[#F7FAF8] hover:bg-[#EAF5EE]/70 border border-[#DCE6DF] hover:border-[#15803D]/50 rounded-xl p-4 space-y-3 transition-colors"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <h3 className="font-display text-sm font-bold text-[#0F2418] truncate">
                                {srv.jenisLayanan} · {srv.namaPaket}
                              </h3>
                              <p className="text-xs text-[#4A6355] mt-1 truncate">
                                {srv.labelLahan || '-'}
                              </p>
                            </div>
                            <span className="font-mono-num text-sm font-bold text-[#15803D] shrink-0">
                              {progressPct}%
                            </span>
                          </div>
                          <div className="space-y-1">
                            <div className="flex items-center justify-between text-[11px] text-[#5D7567]">
                              <span>{t(language, 'progressResultLabel')}</span>
                              <span className="font-mono-num font-semibold text-[#15803D]">
                                {progressPct}%
                              </span>
                            </div>
                            <div className="h-2 rounded-full bg-white border border-[#DCE6DF] overflow-hidden">
                              <div
                                className="h-full bg-[#15803D] rounded-full transition-all"
                                style={{ width: `${progressPct}%` }}
                              />
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </section>
            </div>

            {/* RIGHT 4 COLS: Keranjang Belanja (top) + Tagihan (bottom) */}
            <div className="lg:col-span-4 space-y-5">
              <section className="bg-white border border-[#DCE6DF] rounded-2xl p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-base font-bold text-[#0F2418] flex items-center gap-2">
                    <ShoppingCart className="w-4 h-4 text-[#15803D]" />
                    <span>{t(language, 'shoppingCart')}</span>
                  </h2>
                  <button
                    type="button"
                    onClick={() => onSelectTab('cart')}
                    className="text-xs font-semibold text-[#15803D] hover:underline whitespace-nowrap"
                  >
                    {language === 'id' ? 'Buka' : 'Open'}
                  </button>
                </div>

                {resolvedCart.length === 0 ? (
                  <div className="space-y-2.5">
                    <p className="text-xs text-[#5D7567]">{t(language, 'emptyCart')}</p>
                    {db.materials.slice(0, 2).map((mat) => (
                      <div
                        key={mat.id}
                        className="flex items-center gap-3 bg-[#F7FAF8] border border-[#DCE6DF] rounded-xl p-2.5"
                      >
                        <SafeImage
                          src={mat.previewGambar}
                          alt={mat.material}
                          fallbackLabel={mat.material}
                          className="w-11 h-11 rounded-lg object-cover border border-[#DCE6DF] shrink-0"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-bold text-[#0F2418] truncate">
                            {mat.material}
                          </div>
                          <div className="text-xs font-mono-num font-bold text-[#15803D]">
                            {formatCurrency(mat.hargaSatuan)}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => onAddToCart(mat.id)}
                          aria-label={t(language, 'addToCart')}
                          className="w-9 h-9 rounded-lg bg-[#15803D] hover:bg-[#166534] text-white flex items-center justify-center shrink-0"
                        >
                          <Plus className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {resolvedCart.slice(0, 3).map((item) => (
                      <div
                        key={item.materialId}
                        className="flex items-center justify-between gap-2.5 bg-[#F7FAF8] border border-[#DCE6DF] rounded-xl p-2.5"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-[#0F2418] truncate">
                            {item.material.material}
                          </div>
                          <div className="text-[11px] font-mono-num text-[#5D7567]">
                            {formatNumber(item.qty)} x {formatCurrency(item.material.hargaSatuan)}
                          </div>
                        </div>
                        <span className="font-mono-num text-xs font-bold text-[#15803D] shrink-0">
                          {formatCurrency(item.lineTotal)}
                        </span>
                      </div>
                    ))}
                    <div className="pt-2 border-t border-[#EBF2ED] flex items-center justify-between text-xs">
                      <span className="text-[#5D7567]">{t(language, 'orderSummary')}</span>
                      <span className="font-mono-num font-bold text-[#0F2418]">
                        {formatCurrency(cartSubtotal)}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onSelectTab('cart')}
                      className="w-full min-h-[40px] rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-xs font-semibold"
                    >
                      {t(language, 'shoppingCart')}
                    </button>
                  </div>
                )}
              </section>

              <section className="bg-white border border-[#DCE6DF] rounded-2xl p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-base font-bold text-[#0F2418] flex items-center gap-2">
                    <FileText className="w-4 h-4 text-[#15803D]" />
                    <span>{t(language, 'billingSummary')}</span>
                  </h2>
                  <button
                    type="button"
                    onClick={() => onSelectTab('billing')}
                    className="text-xs font-semibold text-[#15803D] hover:underline whitespace-nowrap"
                  >
                    {language === 'id' ? 'Detail' : 'Details'}
                  </button>
                </div>

                {clientServices.length === 0 && standaloneOrderDocs.length === 0 ? (
                  <p className="text-sm text-[#5D7567]">{t(language, 'noData')}</p>
                ) : (
                  <div className="space-y-3">
                    {clientServices.map((srv) => {
                      const doc = clientDocs.find((d) => d.layananId === srv.layananId);
                      return (
                        <div
                          key={srv.layananId}
                          className="bg-[#F7FAF8] border border-[#DCE6DF] rounded-xl p-3.5 space-y-2"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <p className="text-[11px] font-mono-num text-[#5D7567]">
                                {srv.layananId} · {srv.jenisLayanan}
                              </p>
                              <h3 className="font-display text-sm font-bold text-[#0F2418]">
                                {srv.namaPaket}
                              </h3>
                            </div>
                            <span
                              className={`text-xs font-bold ${
                                srv.statusPembayaran === 'Lunas' ? 'text-[#15803D]' : 'text-[#B45309]'
                              }`}
                            >
                              {srv.statusPembayaran}
                            </span>
                          </div>

                          <div className="space-y-1 text-xs font-mono-num">
                            <div className="flex justify-between">
                              <span className="text-[#5D7567]">Total</span>
                              <span className="font-semibold">{formatCurrency(srv.totalBiaya)}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-[#5D7567]">DP</span>
                              <span className="font-semibold text-[#15803D]">
                                {formatCurrency(srv.nominalDp)}
                              </span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-[#5D7567]">Piutang</span>
                              <span className="font-bold text-[#B45309]">
                                {formatCurrency(srv.sisaPiutang)}
                              </span>
                            </div>
                          </div>

                          {doc && (
                            <button
                              type="button"
                              onClick={() => setPreviewDoc(doc)}
                              className="w-full min-h-[38px] rounded-xl bg-[#EAF5EE] hover:bg-[#DCF0E3] text-[#15803D] text-xs font-semibold"
                            >
                              {t(language, 'viewDoc')} ({doc.dokumenId})
                            </button>
                          )}
                        </div>
                      );
                    })}

                    {standaloneOrderDocs.slice(0, 2).map((doc) => (
                      <div
                        key={doc.dokumenId}
                        className="bg-[#F7FAF8] border border-[#DCE6DF] rounded-xl p-3.5 space-y-2"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-[11px] font-mono-num text-[#5D7567]">
                              {doc.dokumenId} · {formatDateDDMMYYYY(doc.tanggalTerbit)}
                            </p>
                            <h3 className="font-display text-sm font-bold text-[#0F2418] truncate">
                              {doc.catatan || doc.tipeDokumen}
                            </h3>
                          </div>
                          <span
                            className={`text-xs font-bold shrink-0 ${
                              doc.statusBayar === 'Lunas' ? 'text-[#15803D]' : 'text-[#B45309]'
                            }`}
                          >
                            {doc.statusBayar}
                          </span>
                        </div>
                        <div className="flex justify-between text-xs font-mono-num">
                          <span className="text-[#5D7567]">Total</span>
                          <span className="font-bold text-[#0F2418]">
                            {formatCurrency(doc.nominal)}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setPreviewDoc(doc)}
                          className="w-full min-h-[38px] rounded-xl bg-[#EAF5EE] hover:bg-[#DCF0E3] text-[#15803D] text-xs font-semibold"
                        >
                          {t(language, 'viewDoc')} ({doc.dokumenId})
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>
          </div>
        )}

        {/* FOCUSED TAB: Layanan Aktif */}
        {activeTab === 'tasks' && (
          <section className="space-y-3">
            <h2 className="font-display text-base font-bold text-[#0F2418] flex items-center gap-2">
              <Layers className="w-4 h-4 text-[#15803D]" />
              <span>{t(language, 'dailyTasks')}</span>
            </h2>

            {clientServices.length === 0 ? (
              <div className="bg-white border border-[#DCE6DF] rounded-2xl p-6 text-sm text-[#5D7567]">
                {t(language, 'noData')}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {clientServices.map((srv) => {
                  const progressPct = getServiceProgress(srv.layananId);
                  return (
                    <button
                      key={srv.layananId}
                      type="button"
                      onClick={() => setPreviewService(srv)}
                      className="text-left bg-white hover:bg-[#F7FAF8] border border-[#DCE6DF] hover:border-[#15803D]/50 rounded-2xl p-5 flex flex-col justify-between gap-4 transition-colors"
                    >
                      <div className="space-y-1.5">
                        <h3 className="font-display text-base font-bold text-[#0F2418]">
                          {srv.jenisLayanan} · {srv.namaPaket}
                        </h3>
                        <p className="text-sm font-medium text-[#4A6355]">
                          {srv.labelLahan || '-'}
                        </p>
                      </div>

                      <div className="space-y-1.5 w-full">
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-[#5D7567]">
                            {t(language, 'progressResultLabel')}
                          </span>
                          <span className="font-mono-num font-bold text-[#15803D]">
                            {progressPct}%
                          </span>
                        </div>
                        <div className="h-2.5 rounded-full bg-[#F0F5F1] border border-[#DCE6DF] overflow-hidden">
                          <div
                            className="h-full bg-[#15803D] rounded-full transition-all"
                            style={{ width: `${progressPct}%` }}
                          />
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* FOCUSED TAB: Halaman Keranjang Belanja */}
        {activeTab === 'cart' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* Left 8 cols: Cart Items + Product Catalog Selector */}
            <div className="lg:col-span-8 space-y-5">
              {lastOrderDoc && (
                <div className="bg-[#EAF5EE] border border-[#15803D]/30 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <CheckCircle2 className="w-5 h-5 text-[#15803D] shrink-0" />
                    <div>
                      <p className="text-sm font-bold text-[#0F2418]">
                        {t(language, 'orderConfirmed')} · {lastOrderDoc.dokumenId}
                      </p>
                      <p className="text-xs font-mono-num text-[#2D4537]">
                        {formatCurrency(lastOrderDoc.nominal)} ·{' '}
                        {formatDateDDMMYYYY(lastOrderDoc.tanggalTerbit)}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setPreviewDoc(lastOrderDoc)}
                      className="min-h-[40px] px-3.5 rounded-xl bg-[#15803D] text-white text-xs font-semibold whitespace-nowrap"
                    >
                      {t(language, 'viewDoc')}
                    </button>
                    <button
                      type="button"
                      onClick={() => onSelectTab('billing')}
                      className="min-h-[40px] px-3.5 rounded-xl bg-white border border-[#DCE6DF] text-[#0F2418] text-xs font-semibold whitespace-nowrap"
                    >
                      {t(language, 'billingSummary')}
                    </button>
                  </div>
                </div>
              )}

              {/* Active Cart List */}
              <section className="bg-white border border-[#DCE6DF] rounded-2xl p-5 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-display text-base font-bold text-[#0F2418] flex items-center gap-2">
                    <ShoppingCart className="w-4 h-4 text-[#15803D]" />
                    <span>{t(language, 'shoppingCart')}</span>
                  </h2>
                  <span className="text-xs font-mono-num text-[#5D7567]">
                    {formatNumber(cartTotalQty)} unit
                  </span>
                </div>

                {resolvedCart.length === 0 ? (
                  <div className="rounded-xl bg-[#F7FAF8] border border-[#EBF2ED] p-6 text-center space-y-1">
                    <p className="text-sm font-semibold text-[#0F2418]">
                      {t(language, 'emptyCart')}
                    </p>
                    <p className="text-xs text-[#5D7567]">
                      {language === 'id'
                        ? 'Pilih produk nutrisi dari katalog di bawah untuk ditambahkan.'
                        : 'Select nutrient products from the catalog below to add.'}
                    </p>
                  </div>
                ) : (
                  <div className="divide-y divide-[#EBF2ED]">
                    {resolvedCart.map((item) => (
                      <div
                        key={item.materialId}
                        className="py-3.5 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <SafeImage
                            src={item.material.previewGambar}
                            alt={item.material.material}
                            fallbackLabel={item.material.material}
                            className="w-16 h-16 rounded-xl object-cover border border-[#DCE6DF] shrink-0"
                          />
                          <div className="min-w-0 space-y-0.5">
                            <p className="text-xs font-mono-num text-[#5D7567]">
                              {item.material.id} · {item.material.brand}
                            </p>
                            <h3 className="font-display text-sm font-bold text-[#0F2418] truncate">
                              {item.material.material}
                            </h3>
                            <p className="text-xs font-mono-num font-semibold text-[#15803D]">
                              {formatCurrency(item.material.hargaSatuan)} / {item.material.tipe}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                          <div className="flex items-center border border-[#DCE6DF] rounded-xl bg-[#F7FAF8] overflow-hidden">
                            <button
                              type="button"
                              onClick={() => onUpdateCartQty(item.materialId, item.qty - 1)}
                              aria-label="Kurangi jumlah"
                              className="w-10 h-10 flex items-center justify-center text-[#0F2418] hover:bg-[#EAF5EE]"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <span className="w-10 text-center font-mono-num text-sm font-bold text-[#0F2418]">
                              {formatNumber(item.qty)}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                onUpdateCartQty(
                                  item.materialId,
                                  Math.min(item.material.stok, item.qty + 1)
                                )
                              }
                              aria-label="Tambah jumlah"
                              className="w-10 h-10 flex items-center justify-center text-[#0F2418] hover:bg-[#EAF5EE]"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          <div className="text-right min-w-[96px]">
                            <div className="font-mono-num text-sm font-bold text-[#0F2418]">
                              {formatCurrency(item.lineTotal)}
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => onRemoveFromCart(item.materialId)}
                            aria-label={t(language, 'delete')}
                            className="w-10 h-10 rounded-xl text-[#DC2626] hover:bg-red-50 flex items-center justify-center shrink-0"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              {/* Product Catalog Selector */}
              <section className="space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                  <h2 className="font-display text-base font-bold text-[#0F2418]">
                    {language === 'id' ? 'Katalog Produk & Nutrisi' : 'Product & Nutrition Catalog'}
                  </h2>
                  <div className="relative w-full sm:w-64">
                    <Search className="w-4 h-4 text-[#5D7567] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={cartSearch}
                      onChange={(e) => setCartSearch(e.target.value)}
                      placeholder={t(language, 'searchPlaceholder')}
                      className="w-full h-10 pl-9 pr-3 rounded-xl bg-white border border-[#DCE6DF] text-xs text-[#0F2418] focus:outline-none focus:border-[#15803D]"
                    />
                  </div>
                </div>

                {filteredMaterials.length === 0 ? (
                  <div className="bg-white border border-[#DCE6DF] rounded-2xl p-6 text-sm text-[#5D7567]">
                    {t(language, 'noData')}
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {filteredMaterials.map((mat) => {
                      const existing = resolvedCart.find((c) => c.materialId === mat.id);
                      return (
                        <div
                          key={mat.id}
                          className="bg-white border border-[#DCE6DF] rounded-2xl overflow-hidden flex flex-col justify-between"
                        >
                          <div>
                            <SafeImage
                              src={mat.previewGambar}
                              alt={mat.material}
                              fallbackLabel={mat.material}
                              className="w-full aspect-[4/3] object-cover border-b border-[#EBF2ED]"
                            />
                            <div className="p-4 space-y-1.5">
                              <p className="text-xs font-mono-num text-[#5D7567]">
                                {mat.id} · {mat.brand} · Stok {formatNumber(mat.stok)}
                              </p>
                              <h3 className="font-display text-sm font-bold text-[#0F2418] truncate">
                                {mat.material}
                              </h3>
                              <p className="text-xs text-[#4A6355]">{mat.komposisiNutrisi}</p>
                              <p className="text-xs text-[#5D7567]">{mat.formulaAplikasi}</p>
                            </div>
                          </div>

                          <div className="px-4 pb-4 pt-2 flex items-center justify-between gap-2 border-t border-[#EBF2ED]">
                            <span className="font-mono-num text-sm font-bold text-[#0F2418]">
                              {formatCurrency(mat.hargaSatuan)}
                            </span>
                            <button
                              type="button"
                              onClick={() => onAddToCart(mat.id)}
                              disabled={mat.stok <= 0}
                              className="min-h-[40px] px-3.5 rounded-xl bg-[#15803D] hover:bg-[#166534] disabled:opacity-50 text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
                            >
                              <Plus className="w-3.5 h-3.5" />
                              <span>
                                {existing
                                  ? `${t(language, 'inCart')} (${formatNumber(existing.qty)})`
                                  : t(language, 'addToCart')}
                              </span>
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            </div>

            {/* Right 4 cols: Order Summary with Delivery Address Selector */}
            <aside className="lg:col-span-4 lg:sticky lg:top-20 bg-white border border-[#DCE6DF] rounded-2xl p-5 space-y-4">
              <h2 className="font-display text-base font-bold text-[#0F2418]">
                {t(language, 'orderSummary')}
              </h2>

              <div className="space-y-2 text-xs">
                <div className="flex justify-between gap-2">
                  <span className="text-[#5D7567]">Client</span>
                  <span className="font-mono-num font-semibold text-[#0F2418]">
                    {client.namaClient} ({client.clientId})
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-[#5D7567]">WhatsApp</span>
                  <span className="font-mono-num font-semibold text-[#0F2418]">
                    {client.noWa}
                  </span>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label className="block text-xs font-medium text-[#4A6355]">
                    {t(language, 'deliveryAddress')}
                  </label>
                  <button
                    type="button"
                    onClick={() => onSelectTab('settings')}
                    className="text-[11px] font-semibold text-[#15803D] hover:underline whitespace-nowrap"
                  >
                    {language === 'id' ? 'Atur Alamat' : 'Manage'}
                  </button>
                </div>
                {clientAddresses.length > 0 ? (
                  <div className="space-y-1.5">
                    <select
                      value={selectedAddressId}
                      onChange={(e) => setSelectedAddressId(e.target.value)}
                      className="w-full h-10 px-2.5 rounded-xl border border-[#DCE6DF] bg-[#F7FAF8] text-xs font-semibold text-[#0F2418]"
                    >
                      {clientAddresses.map((addr) => (
                        <option key={addr.id} value={addr.id}>
                          {addr.labelAlamat} — {addr.kabupatenKota || addr.alamat}
                        </option>
                      ))}
                    </select>
                    {activeDeliveryAddress && (
                      <div className="rounded-xl bg-[#F7FAF8] border border-[#EBF2ED] p-2.5 text-[11px] text-[#4A6355] space-y-1">
                        <p>{formatFullAddress(activeDeliveryAddress)}</p>
                        {activeDeliveryAddress.titikGoogleMap && (
                          <a
                            href={buildGoogleMapsHref(activeDeliveryAddress.titikGoogleMap)}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-block font-mono-num font-semibold text-[#15803D] hover:underline"
                          >
                            Maps: {activeDeliveryAddress.titikGoogleMap}
                          </a>
                        )}
                      </div>
                    )}
                  </div>
                ) : (
                  <p className="text-xs text-[#0F2418] bg-[#F7FAF8] border border-[#EBF2ED] rounded-xl p-2.5">
                    {client.lokasiLahan}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[#4A6355]">
                  {t(language, 'orderNotes')}
                </label>
                <textarea
                  rows={2}
                  value={orderNote}
                  onChange={(e) => setOrderNote(e.target.value)}
                  placeholder={
                    language === 'id'
                      ? 'Contoh: Kirim bersama jadwal kunjungan minggu ini'
                      : 'Example: Deliver with this week consultation visit'
                  }
                  className="w-full px-3 py-2 rounded-xl bg-[#F7FAF8] border border-[#DCE6DF] text-xs text-[#0F2418] focus:outline-none focus:border-[#15803D]"
                />
              </div>

              <div className="pt-3 border-t border-[#EBF2ED] space-y-2 text-xs font-mono-num">
                <div className="flex justify-between">
                  <span className="text-[#5D7567]">Total Item</span>
                  <span className="font-semibold">{formatNumber(cartTotalQty)} unit</span>
                </div>
                <div className="flex justify-between text-sm pt-1">
                  <span className="font-display font-bold text-[#0F2418]">Total</span>
                  <span className="font-bold text-[#15803D]">{formatCurrency(cartSubtotal)}</span>
                </div>
              </div>

              <div className="space-y-2.5 pt-1">
                <button
                  type="button"
                  onClick={handleCheckout}
                  disabled={resolvedCart.length === 0}
                  className="w-full min-h-[44px] px-4 rounded-xl bg-[#15803D] hover:bg-[#166534] disabled:opacity-45 text-white text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
                >
                  <FileText className="w-4 h-4" />
                  <span>{t(language, 'checkoutOrder')}</span>
                </button>

                <a
                  href={buildWhatsAppUrl(db.systemSettings.whatsapp, cartWaMessage)}
                  target="_blank"
                  rel="noreferrer"
                  className="w-full min-h-[44px] px-4 rounded-xl bg-[#F7FAF8] hover:bg-[#EAF5EE] border border-[#DCE6DF] text-[#15803D] text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>{t(language, 'orderViaWa')}</span>
                </a>
              </div>
            </aside>
          </div>
        )}

        {/* FOCUSED TAB: Tagihan */}
        {activeTab === 'billing' && (
          <section className="space-y-4">
            <h2 className="font-display text-base font-bold text-[#0F2418] flex items-center gap-2">
              <FileText className="w-4 h-4 text-[#15803D]" />
              <span>{t(language, 'billingSummary')}</span>
            </h2>

            {clientServices.length === 0 && standaloneOrderDocs.length === 0 ? (
              <div className="bg-white border border-[#DCE6DF] rounded-2xl p-6 text-sm text-[#5D7567]">
                {t(language, 'noData')}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {clientServices.map((srv) => {
                  const doc = clientDocs.find((d) => d.layananId === srv.layananId);
                  return (
                    <div
                      key={srv.layananId}
                      className="bg-white border border-[#DCE6DF] rounded-2xl p-4 space-y-2.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-xs font-mono-num text-[#5D7567]">
                            {srv.layananId} · {srv.jenisLayanan}
                          </p>
                          <h3 className="font-display text-base font-bold text-[#0F2418]">
                            {srv.namaPaket}
                          </h3>
                        </div>
                        <span
                          className={`text-xs font-bold ${
                            srv.statusPembayaran === 'Lunas' ? 'text-[#15803D]' : 'text-[#B45309]'
                          }`}
                        >
                          {srv.statusPembayaran}
                        </span>
                      </div>

                      <div className="space-y-1 text-xs font-mono-num">
                        <div className="flex justify-between">
                          <span className="text-[#5D7567]">Total Biaya</span>
                          <span className="font-semibold">{formatCurrency(srv.totalBiaya)}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-[#5D7567]">Terbayar (DP)</span>
                          <span className="font-semibold text-[#15803D]">
                            {formatCurrency(srv.nominalDp)}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-[#5D7567]">Sisa Piutang</span>
                          <span className="font-bold text-[#B45309]">
                            {formatCurrency(srv.sisaPiutang)}
                          </span>
                        </div>
                      </div>

                      {doc && (
                        <button
                          type="button"
                          onClick={() => setPreviewDoc(doc)}
                          className="w-full min-h-[40px] rounded-xl bg-[#EAF5EE] hover:bg-[#DCF0E3] text-[#15803D] text-xs font-semibold"
                        >
                          {t(language, 'viewDoc')} ({doc.dokumenId})
                        </button>
                      )}
                    </div>
                  );
                })}

                {standaloneOrderDocs.map((doc) => (
                  <div
                    key={doc.dokumenId}
                    className="bg-white border border-[#DCE6DF] rounded-2xl p-4 space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-xs font-mono-num text-[#5D7567]">
                          {doc.dokumenId} · {formatDateDDMMYYYY(doc.tanggalTerbit)}
                        </p>
                        <h3 className="font-display text-base font-bold text-[#0F2418] truncate">
                          {doc.catatan || doc.tipeDokumen}
                        </h3>
                      </div>
                      <span
                        className={`text-xs font-bold shrink-0 ${
                          doc.statusBayar === 'Lunas' ? 'text-[#15803D]' : 'text-[#B45309]'
                        }`}
                      >
                        {doc.statusBayar}
                      </span>
                    </div>

                    <div className="space-y-1 text-xs font-mono-num">
                      <div className="flex justify-between">
                        <span className="text-[#5D7567]">Total</span>
                        <span className="font-bold text-[#0F2418]">
                          {formatCurrency(doc.nominal)}
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setPreviewDoc(doc)}
                      className="w-full min-h-[40px] rounded-xl bg-[#EAF5EE] hover:bg-[#DCF0E3] text-[#15803D] text-xs font-semibold"
                    >
                      {t(language, 'viewDoc')} ({doc.dokumenId})
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {/* FOCUSED TAB: Pengaturan User & Daftar Alamat */}
        {activeTab === 'settings' && (
          <section className="w-full space-y-4">
            <h2 className="font-display text-base sm:text-lg font-bold text-[#0F2418] flex items-center gap-2">
              <UserCog className="w-4 h-4 text-[#15803D]" />
              <span>{t(language, 'userSettings')}</span>
            </h2>

            <form
              onSubmit={handleSaveProfile}
              className="bg-white border border-[#DCE6DF] rounded-2xl p-5 space-y-4"
            >
              <div className="flex items-center gap-4">
                <SafeImage
                  src={
                    profileDraft.fotoProfil ||
                    '/src/assets/images/avatar_client_farmer_1797003479754.jpg'
                  }
                  alt={profileDraft.namaClient}
                  className="w-16 h-16 rounded-full object-cover border border-[#DCE6DF] shrink-0"
                />
                <div className="flex-1 min-w-0 space-y-1">
                  <label className="inline-flex min-h-[40px] px-3.5 rounded-xl bg-[#EAF5EE] text-[#15803D] text-xs font-semibold items-center cursor-pointer">
                    {language === 'id' ? 'Ganti Foto Profil' : 'Change Profile Photo'}
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        const reader = new FileReader();
                        reader.onload = () => {
                          if (typeof reader.result === 'string') {
                            setProfileDraft((prev) => ({ ...prev, fotoProfil: reader.result as string }));
                          }
                        };
                        reader.readAsDataURL(file);
                      }}
                    />
                  </label>
                  <p className="text-xs font-mono-num text-[#5D7567]">{profileDraft.clientId}</p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#4A6355] mb-1">
                    {language === 'id' ? 'Kategori *' : 'Category *'}
                  </label>
                  <select
                    value={profileDraft.kategori ?? 'Mandiri'}
                    onChange={(e) => {
                      const nextKat = e.target.value as ClientKategori;
                      setProfileDraft({
                        ...profileDraft,
                        kategori: nextKat,
                        entitas: CLIENT_ENTITAS_OPTIONS[nextKat][0],
                      });
                    }}
                    className="w-full h-11 px-3 rounded-xl border border-[#DCE6DF] text-sm bg-white text-[#0F2418]"
                  >
                    {(['Mandiri', 'Organisasi', 'Instansi'] as ClientKategori[]).map((kat) => (
                      <option key={kat} value={kat}>
                        {kat}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#4A6355] mb-1">
                    {language === 'id' ? 'Entitas *' : 'Entity *'}
                  </label>
                  <select
                    value={
                      profileDraft.entitas ??
                      CLIENT_ENTITAS_OPTIONS[profileDraft.kategori ?? 'Mandiri'][0]
                    }
                    onChange={(e) =>
                      setProfileDraft({ ...profileDraft, entitas: e.target.value })
                    }
                    className="w-full h-11 px-3 rounded-xl border border-[#DCE6DF] text-sm bg-white text-[#0F2418]"
                  >
                    {CLIENT_ENTITAS_OPTIONS[profileDraft.kategori ?? 'Mandiri'].map((ent) => (
                      <option key={ent} value={ent}>
                        {ent}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#4A6355] mb-1">
                    {language === 'id' ? 'Nama *' : 'Name *'}
                  </label>
                  <input
                    type="text"
                    value={profileDraft.namaClient}
                    onChange={(e) =>
                      setProfileDraft({ ...profileDraft, namaClient: e.target.value })
                    }
                    className="w-full h-11 px-3 rounded-xl border border-[#DCE6DF] text-sm text-[#0F2418]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#4A6355] mb-1">
                    WhatsApp *
                  </label>
                  <input
                    type="text"
                    value={profileDraft.noWa}
                    onChange={(e) => setProfileDraft({ ...profileDraft, noWa: e.target.value })}
                    className="w-full h-11 px-3 rounded-xl border border-[#DCE6DF] text-sm font-mono-num text-[#0F2418]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#4A6355] mb-1">
                  {language === 'id' ? 'Alamat' : 'Address'}
                </label>
                <input
                  type="text"
                  value={profileDraft.alamat ?? ''}
                  onChange={(e) =>
                    setProfileDraft({ ...profileDraft, alamat: e.target.value })
                  }
                  placeholder={language === 'id' ? 'Jalan / Dusun / RT-RW' : 'Street / Village'}
                  className="w-full h-11 px-3 rounded-xl border border-[#DCE6DF] text-sm text-[#0F2418]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#4A6355] mb-1">
                    {language === 'id' ? 'Kecamatan / Distrik' : 'District'}
                  </label>
                  <input
                    type="text"
                    value={profileDraft.kecamatan ?? ''}
                    onChange={(e) =>
                      setProfileDraft({ ...profileDraft, kecamatan: e.target.value })
                    }
                    className="w-full h-11 px-3 rounded-xl border border-[#DCE6DF] text-sm text-[#0F2418]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#4A6355] mb-1">
                    {language === 'id' ? 'Kabupaten / Kota' : 'Regency / City'}
                  </label>
                  <input
                    type="text"
                    value={profileDraft.kabupatenKota ?? ''}
                    onChange={(e) =>
                      setProfileDraft({ ...profileDraft, kabupatenKota: e.target.value })
                    }
                    className="w-full h-11 px-3 rounded-xl border border-[#DCE6DF] text-sm text-[#0F2418]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#4A6355] mb-1">
                    {language === 'id' ? 'Provinsi' : 'Province'}
                  </label>
                  <input
                    type="text"
                    value={profileDraft.provinsi ?? ''}
                    onChange={(e) =>
                      setProfileDraft({ ...profileDraft, provinsi: e.target.value })
                    }
                    className="w-full h-11 px-3 rounded-xl border border-[#DCE6DF] text-sm text-[#0F2418]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#4A6355] mb-1">
                    {language === 'id' ? 'Kode Pos' : 'Postal Code'}
                  </label>
                  <input
                    type="text"
                    value={profileDraft.kodePos ?? ''}
                    onChange={(e) =>
                      setProfileDraft({ ...profileDraft, kodePos: e.target.value })
                    }
                    className="w-full h-11 px-3 rounded-xl border border-[#DCE6DF] text-sm font-mono-num text-[#0F2418]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#4A6355] mb-1">
                    Password *
                  </label>
                  <input
                    type="password"
                    value={profileDraft.passwordPin}
                    onChange={(e) =>
                      setProfileDraft({ ...profileDraft, passwordPin: e.target.value })
                    }
                    className="w-full h-11 px-3 rounded-xl border border-[#DCE6DF] text-sm text-[#0F2418]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#4A6355] mb-1">
                    {language === 'id' ? 'Konfirmasi Password *' : 'Confirm Password *'}
                  </label>
                  <input
                    type="password"
                    value={confirmPass}
                    onChange={(e) => setConfirmPass(e.target.value)}
                    className="w-full h-11 px-3 rounded-xl border border-[#DCE6DF] text-sm text-[#0F2418]"
                  />
                </div>
              </div>

              <AddressListEditor
                addresses={profileDraft.daftarAlamat ?? []}
                onChange={(nextAddresses) =>
                  setProfileDraft({ ...profileDraft, daftarAlamat: nextAddresses })
                }
                language={language}
              />

              {profileError && <p className="text-xs font-medium text-[#DC2626]">{profileError}</p>}
              {profileSaved && <p className="text-xs font-semibold text-[#15803D]">{profileSaved}</p>}

              <button
                type="submit"
                className="w-full h-11 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-sm font-semibold"
              >
                {t(language, 'save')}
              </button>
            </form>
          </section>
        )}
      </main>

      {/* Read-Only Full Active Service & Process Stages Preview Modal (Click-outside closes, no close button) */}
      <ModalPopup
        isOpen={Boolean(previewService)}
        onClose={() => setPreviewService(null)}
        maxWidthClass="max-w-2xl"
        title={
          previewService
            ? `${previewService.jenisLayanan} · ${previewService.labelLahan || previewService.namaPaket}`
            : undefined
        }
      >
        {previewService && (
          <div className="space-y-4 text-sm">
            {/* Service Header & Overall Progress */}
            <div className="bg-[#F7FAF8] border border-[#DCE6DF] rounded-xl p-4 space-y-2.5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-mono-num text-[#5D7567]">
                    {previewService.layananId} · {previewService.jenisLayanan}
                  </p>
                  <h3 className="font-display text-base font-bold text-[#0F2418]">
                    {previewService.namaPaket}
                  </h3>
                  <p className="text-xs font-semibold text-[#15803D] mt-0.5">
                    {t(language, 'fieldLabelText')}: {previewService.labelLahan || '-'}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <div className="text-[11px] text-[#5D7567]">
                    {t(language, 'progressResultLabel')}
                  </div>
                  <div className="font-mono-num text-xl font-bold text-[#15803D]">
                    {getServiceProgress(previewService.layananId)}%
                  </div>
                </div>
              </div>
              <div className="h-2.5 rounded-full bg-white border border-[#DCE6DF] overflow-hidden">
                <div
                  className="h-full bg-[#15803D] rounded-full"
                  style={{ width: `${getServiceProgress(previewService.layananId)}%` }}
                />
              </div>
            </div>

            {/* Kendala (especially relevant for Pemulihan) */}
            {previewService.kendala && (
              <div className="bg-amber-50/70 border border-amber-200 rounded-xl p-3.5 space-y-1">
                <p className="text-xs font-bold text-amber-900">
                  {t(language, 'issueLabel')}
                </p>
                <p className="text-xs text-amber-950 leading-relaxed">
                  {previewService.kendala}
                </p>
              </div>
            )}

            {/* Agronomic & Schedule Specifications Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="bg-[#F7FAF8] border border-[#EBF2ED] rounded-xl p-3 flex justify-between gap-2">
                <span className="text-[#5D7567]">{t(language, 'commodityLabel')}</span>
                <span className="font-semibold text-[#0F2418] text-right">
                  {previewService.komoditas || '-'}
                </span>
              </div>
              <div className="bg-[#F7FAF8] border border-[#EBF2ED] rounded-xl p-3 flex justify-between gap-2">
                <span className="text-[#5D7567]">{t(language, 'varietyLabel')}</span>
                <span className="font-semibold text-[#0F2418] text-right">
                  {previewService.varietas || '-'}
                </span>
              </div>
              <div className="bg-[#F7FAF8] border border-[#EBF2ED] rounded-xl p-3 flex justify-between gap-2">
                <span className="text-[#5D7567]">{t(language, 'totalSeedLabel')}</span>
                <span className="font-mono-num font-semibold text-[#0F2418] text-right">
                  {previewService.totalBenihKg !== undefined
                    ? `${formatKg(previewService.totalBenihKg)} kg`
                    : '-'}
                </span>
              </div>
              <div className="bg-[#F7FAF8] border border-[#EBF2ED] rounded-xl p-3 flex justify-between gap-2">
                <span className="text-[#5D7567]">{t(language, 'plantingExpLabel')}</span>
                <span className="font-semibold text-[#0F2418] text-right">
                  {previewService.pengalamanTanam || '-'}
                </span>
              </div>
              <div className="bg-[#F7FAF8] border border-[#EBF2ED] rounded-xl p-3 flex justify-between gap-2">
                <span className="text-[#5D7567]">{t(language, 'elevationLabel')}</span>
                <span className="font-mono-num font-bold text-[#15803D] text-right">
                  {previewService.ketinggianMdpl !== undefined
                    ? `${formatNumber(previewService.ketinggianMdpl)} mdpl`
                    : '-'}
                </span>
              </div>
              <div className="bg-[#F7FAF8] border border-[#EBF2ED] rounded-xl p-3 flex justify-between gap-2">
                <span className="text-[#5D7567]">{t(language, 'plantingDateLabel')}</span>
                <span className="font-mono-num font-semibold text-[#0F2418] text-right">
                  {previewService.tanggalTanam
                    ? formatDateDDMMYYYY(previewService.tanggalTanam)
                    : '-'}
                </span>
              </div>
              <div className="bg-[#F7FAF8] border border-[#EBF2ED] rounded-xl p-3 flex justify-between gap-2">
                <span className="text-[#5D7567]">{t(language, 'harvestEstimateLabel')}</span>
                <span className="font-mono-num font-semibold text-[#0F2418] text-right">
                  {previewService.estimasiPanen
                    ? formatDateDDMMYYYY(previewService.estimasiPanen)
                    : '-'}
                </span>
              </div>
              <div className="bg-[#F7FAF8] border border-[#EBF2ED] rounded-xl p-3 flex justify-between gap-2">
                <span className="text-[#5D7567]">
                  {t(language, 'serviceStartLabel')} – {t(language, 'serviceEndLabel')}
                </span>
                <span className="font-mono-num font-semibold text-[#0F2418] text-right">
                  {previewService.mulaiLayanan
                    ? formatDateDDMMYYYY(previewService.mulaiLayanan)
                    : '-'}{' '}
                  / {previewService.akhirLayanan ? formatDateDDMMYYYY(previewService.akhirLayanan) : '-'}
                </span>
              </div>
            </div>

            {/* Land Location Link & Google Map Preview */}
            {previewService.lokasiLahanLink && (
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#4A6355] flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-[#15803D]" />
                    <span>{t(language, 'landLocationLinkLabel')}</span>
                  </span>
                  <a
                    href={buildLandMapHref(previewService.lokasiLahanLink)}
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs font-semibold text-[#15803D] hover:underline inline-flex items-center gap-1"
                  >
                    <span>Google Maps / Earth</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
                <LandLocationMapPreview
                  locationLink={previewService.lokasiLahanLink}
                  heightClass="h-44"
                />
              </div>
            )}

            {/* Daftar Tahapan Proses (Read-only chronological schedule) */}
            <div className="space-y-2.5 pt-2 border-t border-[#DCE6DF]">
              <h4 className="font-display text-sm font-bold text-[#0F2418]">
                {t(language, 'processStagesTitle')} (
                {formatNumber(getServiceStages(previewService.layananId).length)})
              </h4>

              {getServiceStages(previewService.layananId).length === 0 ? (
                <p className="text-xs text-[#5D7567]">{t(language, 'noData')}</p>
              ) : (
                <div className="space-y-2.5">
                  {getServiceStages(previewService.layananId).map((stage) => (
                    <div
                      key={stage.progressId}
                      className="bg-[#F7FAF8] border border-[#DCE6DF] rounded-xl p-3.5 grid grid-cols-5 gap-3 items-start"
                    >
                      {/* Kolom Kiri (80%): Keterangan */}
                      <div className="col-span-4 min-w-0 space-y-2">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="font-mono-num font-semibold text-[#5D7567] truncate">
                            {formatDateDDMMYYYY(stage.tanggal)} · {stage.tahapAtauKondisi}
                          </span>
                          <span className="font-mono-num font-bold text-[#15803D] shrink-0">
                            {stage.persentase}%
                          </span>
                        </div>

                        <div className="font-display text-xs sm:text-sm font-bold text-[#0F2418]">
                          {stage.halYangHarusDilakukan}
                        </div>

                        <div className="grid grid-cols-2 gap-2 text-xs">
                          <div className="bg-white border border-[#EBF2ED] rounded-lg px-2.5 py-1.5 min-w-0">
                            <span className="text-[11px] text-[#5D7567] block truncate">
                              {t(language, 'nutrientLabel')}
                            </span>
                            <span className="font-semibold text-[#0F2418] block truncate">
                              {stage.nutrisi || '-'}
                            </span>
                          </div>
                          <div className="bg-white border border-[#EBF2ED] rounded-lg px-2.5 py-1.5 min-w-0">
                            <span className="text-[11px] text-[#5D7567] block truncate">
                              {t(language, 'dosageKgLabel')}
                            </span>
                            <span className="font-mono-num font-semibold text-[#0F2418] block truncate">
                              {stage.dosisKg !== undefined ? `${formatKg(stage.dosisKg)} kg` : '-'}
                            </span>
                          </div>
                        </div>

                        {stage.catatan && (
                          <p className="text-xs text-[#4A6355] leading-relaxed">
                            <span className="font-semibold text-[#0F2418]">
                              {t(language, 'notesLabel')}:{' '}
                            </span>
                            {stage.catatan}
                          </p>
                        )}
                      </div>

                      {/* Kolom Kanan (20%): Dokumentasi */}
                      <div className="col-span-1 min-w-0 flex flex-col gap-1.5">
                        <span className="text-[11px] font-medium text-[#5D7567] truncate">
                          {t(language, 'documentationLabel')}
                        </span>
                        {stage.dokumentasi ? (
                          <>
                            <SafeImage
                              src={stage.dokumentasi}
                              alt={stage.halYangHarusDilakukan}
                              className="w-full aspect-square rounded-lg object-cover border border-[#DCE6DF]"
                            />
                            {stage.dokumentasi.startsWith('http') && (
                              <a
                                href={stage.dokumentasi}
                                target="_blank"
                                rel="noreferrer"
                                className="text-[11px] font-semibold text-[#15803D] hover:underline inline-flex items-center justify-center gap-1"
                              >
                                <span className="truncate">
                                  {language === 'id' ? 'Buka' : 'Open'}
                                </span>
                                <ExternalLink className="w-3 h-3 shrink-0" />
                              </a>
                            )}
                          </>
                        ) : (
                          <div className="w-full aspect-square rounded-lg border border-dashed border-[#DCE6DF] bg-white/70 flex items-center justify-center text-[11px] text-[#5D7567]">
                            -
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </ModalPopup>

      {/* Printable Invoice / Kwitansi Modal (Click-outside closes, no close button) */}
      <ModalPopup
        isOpen={Boolean(previewDoc)}
        onClose={() => setPreviewDoc(null)}
        title={previewDoc ? `${previewDoc.tipeDokumen} · ${previewDoc.dokumenId}` : undefined}
      >
        {previewDoc && (
          <div className="space-y-4">
            <div className="flex items-center gap-3 pb-3 border-b border-[#DCE6DF]">
              <SafeImage
                src={db.systemSettings.logoPerusahaan}
                alt={db.systemSettings.namaPerusahaan}
                className="w-10 h-10 rounded-lg object-cover border border-[#DCE6DF]"
              />
              <div>
                <div className="font-display font-bold text-[#0F2418]">
                  {db.systemSettings.namaPerusahaan}
                </div>
                <div className="text-xs text-[#5D7567]">{db.systemSettings.whatsapp}</div>
              </div>
            </div>

            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-[#5D7567]">Client</span>
                <span className="font-semibold">{client.namaClient}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#5D7567]">Tanggal</span>
                <span className="font-mono-num">{formatDateDDMMYYYY(previewDoc.tanggalTerbit)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#5D7567]">Status</span>
                <span className="font-semibold">{previewDoc.statusBayar}</span>
              </div>
              {previewDoc.catatan && (
                <div className="flex justify-between gap-4">
                  <span className="text-[#5D7567] shrink-0">Keterangan</span>
                  <span className="text-right text-xs text-[#2D4537]">{previewDoc.catatan}</span>
                </div>
              )}
              <div className="flex justify-between pt-2 border-t border-[#EBF2ED] text-base">
                <span className="font-bold">Total</span>
                <span className="font-mono-num font-bold text-[#15803D]">
                  {formatCurrency(previewDoc.nominal)}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => window.print()}
              className="w-full h-11 rounded-xl bg-[#15803D] text-white text-sm font-semibold flex items-center justify-center gap-2 no-print"
            >
              <Printer className="w-4 h-4" />
              <span>{t(language, 'printDoc')}</span>
            </button>
          </div>
        )}
      </ModalPopup>
    </div>
  );
};
