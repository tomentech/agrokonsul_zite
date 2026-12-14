import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BarChart3,
  BookOpen,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  Droplets,
  Globe,
  HelpCircle,
  LayoutDashboard,
  Leaf,
  LogOut,
  Mail,
  MapPin,
  Menu,
  MessageCircle,
  Newspaper,
  Package,
  ShieldCheck,
  Sprout,
  Target,
  User,
  Users,
} from 'lucide-react';
import websiteContentJson from '../../data/json/websiteContent.json';
import { DEFAULT_WEBSITE_PAGES } from '../../data/seedData';
import { t } from '../../i18n/translations';
import {
  AppDatabaseState,
  ClientItem,
  Language,
  UserAccount,
  WebsitePageConfig,
  WebsitePageKey,
} from '../../types/agro';
import {
  buildWhatsAppUrl,
  formatCurrency,
  formatDateDDMMYYYY,
  formatNumber,
  getTodayIsoGMT7,
} from '../../utils/formatters';
import {
  SafeImage,
  SearchableFilterDropdown,
  useClickOutside,
} from '../ui/Controls';

interface WebsitePageProps {
  db: AppDatabaseState;
  language: Language;
  currentClient: ClientItem | null;
  currentUser: UserAccount | null;
  onChangeLanguage: (lang: Language) => void;
  onOpenClientAuth: () => void;
  onOpenClientSignup: () => void;
  onOpenAdminAuth: () => void;
  onSignOutClient: () => void;
  onSignOutAdmin: () => void;
}

interface ArticleItem {
  id: string;
  slug: string;
  kategori: 'Studi Kasus' | 'Jurnal' | 'Teknologi Pertanian';
  kategoriEn: string;
  tanggal: string;
  lokasi: string;
  waktuBacaId: string;
  waktuBacaEn: string;
  judulId: string;
  judulEn: string;
  ringkasId: string;
  ringkasEn: string;
  paragrafId: string[];
  paragrafEn: string[];
  kutipanId: string;
  kutipanEn: string;
  poinUtamaId: string[];
  poinUtamaEn: string[];
  gambar: string;
  captionGambarId: string;
  captionGambarEn: string;
  penulis: string;
  jabatanPenulisId: string;
  jabatanPenulisEn: string;
}

interface FaqItem {
  qId: string;
  qEn: string;
  aId: string;
  aEn: string;
}

interface WhyChooseUsItem {
  titleId: string;
  titleEn: string;
  valueId: string;
  valueEn: string;
}

interface BilingualTextItem {
  id: string;
  en: string;
}

interface PortfolioContentItem {
  mitra: string;
  lokasi: string;
  programKey: WebsitePageKey;
  capaianId: string;
  capaianEn: string;
  luas: string;
  gambar: string;
}

const ARTICLES_DATA: ArticleItem[] = websiteContentJson.articles as ArticleItem[];
const HOME_FAQ_ITEMS: FaqItem[] = websiteContentJson.homeFaqItems as FaqItem[];
const WHY_CHOOSE_US_ITEMS: WhyChooseUsItem[] =
  websiteContentJson.whyChooseUsItems as WhyChooseUsItem[];
const CLIENT_TARGET_SEGMENTS: BilingualTextItem[] =
  websiteContentJson.clientTargetSegments as BilingualTextItem[];
const MISSION_ITEMS: BilingualTextItem[] =
  websiteContentJson.missionItems as BilingualTextItem[];
const PORTFOLIO_CONTENT_ITEMS: PortfolioContentItem[] =
  websiteContentJson.portfolioItems as PortfolioContentItem[];

function normalizePath(raw: string): string {
  const cleaned = raw.trim().toLowerCase().replace(/\s+/g, '-');
  if (!cleaned || cleaned === '/') return '/';
  const noSlashes = cleaned.replace(/^\/+|\/+$/g, '');
  return noSlashes ? `/${noSlashes}` : '/';
}

function getArtikelBasePath(pages: WebsitePageConfig[]): string {
  const cfg = pages.find((p) => p.key === 'artikel');
  const norm = cfg ? normalizePath(cfg.path) : '/artikel';
  return norm === '/' ? '/artikel' : norm;
}

function resolveRouteStateFromPathname(
  pathname: string,
  pages: WebsitePageConfig[]
): { page: WebsitePageKey; articleSlug: string | null } {
  const norm = normalizePath(pathname);
  const artikelBase = getArtikelBasePath(pages);

  if (norm.startsWith(`${artikelBase}/`)) {
    const slug = norm.slice(artikelBase.length + 1);
    if (ARTICLES_DATA.some((a) => a.slug === slug)) {
      return { page: 'artikel', articleSlug: slug };
    }
  }
  if (norm.startsWith('/artikel/') || norm.startsWith('/articles/')) {
    const slug = norm.replace(/^\/(artikel|articles)\//, '');
    if (ARTICLES_DATA.some((a) => a.slug === slug)) {
      return { page: 'artikel', articleSlug: slug };
    }
  }

  const direct = pages.find((p) => normalizePath(p.path) === norm);
  if (direct) return { page: direct.key, articleSlug: null };

  // Friendly fallback aliases
  if (norm === '/beranda' || norm === '/home') return { page: 'beranda', articleSlug: null };
  if (norm === '/layanan' || norm === '/layanan/pendampingan') {
    return { page: 'pendampingan', articleSlug: null };
  }
  if (norm === '/layanan/pemulihan') return { page: 'pemulihan', articleSlug: null };
  if (norm === '/katalog' || norm === '/products') return { page: 'produk', articleSlug: null };
  if (norm === '/articles' || norm === '/artikel') return { page: 'artikel', articleSlug: null };
  if (norm === '/about' || norm === '/tentang') return { page: 'tentang_kami', articleSlug: null };
  return { page: 'beranda', articleSlug: null };
}

export const WebsitePage: React.FC<WebsitePageProps> = ({
  db,
  language,
  currentClient,
  currentUser,
  onChangeLanguage,
  onOpenClientAuth,
  onOpenClientSignup,
  onOpenAdminAuth,
  onSignOutClient,
  onSignOutAdmin,
}) => {
  const loggedClient = currentClient;
  const loggedAdmin = currentClient ? null : currentUser;
  const isLoggedIn = Boolean(loggedClient || loggedAdmin);
  const { systemSettings } = db;
  const websitePages = useMemo<WebsitePageConfig[]>(
    () =>
      systemSettings.websitePages && systemSettings.websitePages.length > 0
        ? systemSettings.websitePages
        : DEFAULT_WEBSITE_PAGES,
    [systemSettings.websitePages]
  );

  const initialResolved = resolveRouteStateFromPathname(window.location.pathname, websitePages);
  const [activePage, setActivePage] = useState<WebsitePageKey>(initialResolved.page);
  const [selectedArticleSlug, setSelectedArticleSlug] = useState<string | null>(
    initialResolved.articleSlug
  );

  const [navOpen, setNavOpen] = useState(false);
  const [layananDropdownOpen, setLayananDropdownOpen] = useState(false);
  const [userOpen, setUserOpen] = useState(false);

  const [productCategoryFilter, setProductCategoryFilter] = useState('ALL');
  const [articleFilter, setArticleFilter] = useState('ALL');
  const [articleSearch, setArticleSearch] = useState('');
  const [homeArticleOffset, setHomeArticleOffset] = useState(0);
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

  const navRef = useRef<HTMLDivElement>(null);
  const layananRef = useRef<HTMLDivElement>(null);
  const userRef = useRef<HTMLDivElement>(null);

  useClickOutside(navRef, navOpen, () => setNavOpen(false));
  useClickOutside(layananRef, layananDropdownOpen, () => setLayananDropdownOpen(false));
  useClickOutside(userRef, userOpen, () => setUserOpen(false));

  const getPageConfig = (key: WebsitePageKey): WebsitePageConfig =>
    websitePages.find((p) => p.key === key) ??
    DEFAULT_WEBSITE_PAGES.find((p) => p.key === key)!;

  const getPageLabel = (key: WebsitePageKey): string => {
    const cfg = getPageConfig(key);
    return language === 'id' ? cfg.labelId : cfg.labelEn;
  };

  const activeArticle = useMemo(
    () => ARTICLES_DATA.find((a) => a.slug === selectedArticleSlug) ?? null,
    [selectedArticleSlug]
  );

  useEffect(() => {
    const handlePopState = () => {
      const resolved = resolveRouteStateFromPathname(window.location.pathname, websitePages);
      setActivePage(resolved.page);
      setSelectedArticleSlug(resolved.articleSlug);
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [websitePages]);

  useEffect(() => {
    if (activePage === 'artikel' && activeArticle) {
      const title = language === 'id' ? activeArticle.judulId : activeArticle.judulEn;
      document.title = `${title} · ${systemSettings.namaPerusahaan}`;
      return;
    }
    const cfg = websitePages.find((p) => p.key === activePage);
    if (cfg) {
      const pageLabel = language === 'id' ? cfg.labelId : cfg.labelEn;
      document.title = `${pageLabel} · ${systemSettings.namaPerusahaan}`;
    }
  }, [activePage, activeArticle, language, systemSettings.namaPerusahaan, websitePages]);

  const navigateToPage = (key: WebsitePageKey) => {
    const cfg = getPageConfig(key);
    const targetPath = normalizePath(cfg.path);
    if (normalizePath(window.location.pathname) !== targetPath) {
      window.history.pushState({ websitePage: key, articleSlug: null }, '', targetPath);
    }
    setActivePage(key);
    setSelectedArticleSlug(null);
    setNavOpen(false);
    setLayananDropdownOpen(false);
    setUserOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const navigateToArticleDetail = (art: ArticleItem) => {
    const basePath = getArtikelBasePath(websitePages);
    const targetPath = `${basePath}/${art.slug}`;
    if (normalizePath(window.location.pathname) !== targetPath) {
      window.history.pushState({ websitePage: 'artikel', articleSlug: art.slug }, '', targetPath);
    }
    setActivePage('artikel');
    setSelectedArticleSlug(art.slug);
    setNavOpen(false);
    setLayananDropdownOpen(false);
    setUserOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const scrollToContactOnCurrentPage = () => {
    const el = document.getElementById('contact-section');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    } else {
      navigateToPage('beranda');
      setTimeout(() => {
        document.getElementById('contact-section')?.scrollIntoView({ behavior: 'smooth' });
      }, 100);
    }
  };

  const avgProgress = useMemo(() => {
    if (db.progressLogs.length === 0) return 78;
    const sum = db.progressLogs.reduce((acc, p) => acc + p.persentase, 0);
    return Math.round(sum / db.progressLogs.length);
  }, [db.progressLogs]);

  const productCategories = useMemo(() => {
    const unique = Array.from(new Set(db.materials.map((m) => m.kategori)));
    return [
      { value: 'ALL', label: language === 'id' ? 'Semua Kategori' : 'All Categories' },
      ...unique.map((cat) => ({ value: cat, label: cat })),
    ];
  }, [db.materials, language]);

  const filteredMaterials = useMemo(() => {
    if (productCategoryFilter === 'ALL') return db.materials;
    return db.materials.filter((m) => m.kategori === productCategoryFilter);
  }, [db.materials, productCategoryFilter]);

  const articleCategories = useMemo(
    () => [
      { value: 'ALL', label: language === 'id' ? 'Semua Topik' : 'All Topics' },
      { value: 'Studi Kasus', label: language === 'id' ? 'Studi Kasus' : 'Case Study' },
      { value: 'Jurnal', label: language === 'id' ? 'Jurnal' : 'Journal' },
      { value: 'Teknologi Pertanian', label: language === 'id' ? 'Teknologi Pertanian' : 'Agri-Tech' },
    ],
    [language]
  );

  const filteredArticles = useMemo(() => {
    const q = articleSearch.trim().toLowerCase();
    return ARTICLES_DATA.filter((a) => {
      if (articleFilter !== 'ALL' && a.kategori !== articleFilter) return false;
      if (!q) return true;
      const title = (language === 'id' ? a.judulId : a.judulEn).toLowerCase();
      const summary = (language === 'id' ? a.ringkasId : a.ringkasEn).toLowerCase();
      return title.includes(q) || summary.includes(q) || a.lokasi.toLowerCase().includes(q);
    });
  }, [articleFilter, articleSearch, language]);

  // Rotate homepage articles every 15 seconds when there are more than 5 articles
  useEffect(() => {
    if (activePage !== 'beranda' || ARTICLES_DATA.length <= 5) return;
    const timer = window.setInterval(() => {
      setHomeArticleOffset((prev) => (prev + 5) % ARTICLES_DATA.length);
    }, 15000);
    return () => window.clearInterval(timer);
  }, [activePage]);

  const visibleHomeArticles = useMemo(() => {
    if (ARTICLES_DATA.length <= 5) return ARTICLES_DATA;
    return Array.from({ length: 5 }, (_, idx) => {
      return ARTICLES_DATA[(homeArticleOffset + idx) % ARTICLES_DATA.length];
    });
  }, [homeArticleOffset]);

  const pendampinganServices = useMemo(
    () => db.services.filter((s) => s.statusApproval === 'Approved' && s.jenisLayanan === 'Pendampingan'),
    [db.services]
  );

  const pemulihanServices = useMemo(
    () => db.services.filter((s) => s.statusApproval === 'Approved' && s.jenisLayanan === 'Pemulihan'),
    [db.services]
  );

  const portfolioItems = PORTFOLIO_CONTENT_ITEMS.map((item) => ({
    mitra: item.mitra,
    lokasi: item.lokasi,
    program: getPageLabel(item.programKey),
    capaian: language === 'id' ? item.capaianId : item.capaianEn,
    luas: item.luas,
    gambar: item.gambar,
  }));

  const renderConsultationSection = () => (
    <section id="contact-section" className="scroll-mt-14 w-full px-4 sm:px-8 lg:px-12 xl:px-16 pb-12 sm:pb-16">
      <div className="bg-[#EEF4EF] border border-[#DCE6DF] rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12">
        {/* Left Column: Image */}
        <div className="lg:col-span-5 relative min-h-[220px] lg:min-h-full border-b lg:border-b-0 lg:border-r border-[#DCE6DF]">
          <SafeImage
            src="/src/assets/images/hero_agrokonsul_field_1796988119709.jpg"
            alt={language === 'id' ? 'Konsultasi Pertanian Farm with Firman' : 'Farm with Firman Consultation'}
            className="w-full h-full object-cover object-center"
          />
        </div>

        {/* Right Column: Keterangan & CTA */}
        <div className="lg:col-span-7 p-6 sm:p-8 lg:p-10 space-y-6 flex flex-col justify-between">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div className="flex items-start gap-3.5 max-w-2xl">
              <div className="w-11 h-11 rounded-xl bg-white border border-[#DCE6DF] flex items-center justify-center shrink-0 mt-0.5">
                <Leaf className="w-5 h-5 text-[#15803D]" />
              </div>
              <div className="space-y-1">
                <h2 className="font-display text-lg sm:text-xl font-bold text-[#0F2418]">
                  {language === 'id'
                    ? 'Anda fokus mengelola usaha tani, kami mengawal budidayanya.'
                    : 'Focus on managing your farm while we guard the cultivation.'}
                </h2>
                <p className="text-xs sm:text-sm text-[#4A6355] leading-relaxed">
                  {language === 'id'
                    ? 'Konsultasi online via WhatsApp maupun kunjungan lapangan dari persiapan lahan, SOP pemupukan, pemulihan tanaman kerdil hingga panen.'
                    : 'Online WhatsApp consultation and field visits covering land prep, fertilization SOPs, stunted-crop recovery, and harvest.'}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onOpenClientSignup}
              className="min-h-[46px] px-6 rounded-xl bg-[#163620] hover:bg-[#15803D] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors shrink-0 whitespace-nowrap"
            >
              <span>{language === 'id' ? 'Konsultasi Sekarang' : 'Consult Now'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4 border-t border-[#DCE6DF]">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-sm font-bold text-[#0F2418]">
                <Sprout className="w-4 h-4 text-[#15803D] shrink-0" />
                <span>{language === 'id' ? 'Analisis Kondisi Aktual' : 'Actual Field Analysis'}</span>
              </div>
              <p className="text-xs text-[#4A6355] leading-relaxed">
                {language === 'id'
                  ? 'Rekomendasi tindakan dan dosis pupuk disusun berdasarkan kondisi aktual tanaman, bukan sekadar kebiasaan.'
                  : 'Actions and nutrient dosing are tailored to real crop conditions rather than guesswork.'}
              </p>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-sm font-bold text-[#0F2418]">
                <BarChart3 className="w-4 h-4 text-[#15803D] shrink-0" />
                <span>{language === 'id' ? 'Monitoring & Evaluasi' : 'Monitoring & Evaluation'}</span>
              </div>
              <p className="text-xs text-[#4A6355] leading-relaxed">
                {language === 'id'
                  ? 'Konsultasi tidak terbatas lewat chat, telepon, foto/video tanaman, dan form monitoring mingguan.'
                  : 'Unlimited mentoring via WhatsApp chat, calls, crop photos/videos, and weekly monitoring forms.'}
              </p>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-sm font-bold text-[#0F2418]">
                <ShieldCheck className="w-4 h-4 text-[#15803D] shrink-0" />
                <span>{language === 'id' ? 'Bayar Setelah Panen/Pulih' : 'Settle After Harvest'}</span>
              </div>
              <p className="text-xs text-[#4A6355] leading-relaxed">
                {language === 'id'
                  ? 'Skema pembayaran penuh setelah panen atau tanaman pulih untuk meringankan cash flow awal petani.'
                  : 'Full settlement option after harvest or recovery eases early-season cash flow for growers.'}
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );

  const isLayananActive = activePage === 'pendampingan' || activePage === 'pemulihan';
  const showConsultationAndFooter =
    activePage === 'beranda' ||
    activePage === 'pendampingan' ||
    activePage === 'pemulihan' ||
    activePage === 'tentang_kami';

  return (
    <div className="min-h-screen bg-[#F7FAF8] text-[#0F2418] flex flex-col pt-14">
      {/* Fixed Header: Mobile 3-Zone | PC/Laptop Left Brand + Centered 1-Row Nav + Right Circled User */}
      <header className="fixed top-0 left-0 right-0 z-40 h-14 bg-white/95 backdrop-blur-md border-b border-[#DCE6DF]">
        <div className="w-full h-full px-4 sm:px-8 lg:px-12 xl:px-16 flex items-center justify-between gap-3">
          {/* Mobile/Tablet: Hamburger Navigation Dropdown (Hidden on PC/Laptop lg+) */}
          <div ref={navRef} className="relative shrink-0 lg:hidden">
            <button
              type="button"
              onClick={() => {
                setNavOpen((p) => !p);
                setUserOpen(false);
              }}
              className="min-h-[44px] min-w-[44px] px-2.5 rounded-xl hover:bg-[#F0F5F1] flex items-center gap-2 text-sm font-medium text-[#0F2418] transition-colors"
            >
              <Menu className="w-5 h-5 text-[#15803D]" />
              <span className="hidden sm:inline whitespace-nowrap">{getPageLabel(activePage)}</span>
              <ChevronDown
                className={`hidden sm:inline w-4 h-4 text-[#5D7567] transition-transform ${
                  navOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {navOpen && (
              <nav className="absolute left-0 mt-2 w-60 rounded-2xl bg-white border border-[#DCE6DF] shadow-xl p-2 z-50 space-y-0.5">
                <button
                  type="button"
                  onClick={() => navigateToPage('beranda')}
                  className={`w-full min-h-[42px] px-3 rounded-xl text-left text-sm font-medium ${
                    activePage === 'beranda' ? 'bg-[#EAF5EE] text-[#15803D] font-bold' : 'hover:bg-[#F0F5F1]'
                  }`}
                >
                  {getPageLabel('beranda')}
                </button>

                <div className="px-3 pt-1.5 pb-0.5 text-xs font-semibold text-[#5D7567]">
                  {language === 'id' ? 'Layanan' : 'Services'}
                </div>
                <button
                  type="button"
                  onClick={() => navigateToPage('pendampingan')}
                  className={`w-full min-h-[40px] pl-6 pr-3 rounded-xl text-left text-sm font-medium ${
                    activePage === 'pendampingan'
                      ? 'bg-[#EAF5EE] text-[#15803D] font-bold'
                      : 'hover:bg-[#EAF5EE] hover:text-[#15803D]'
                  }`}
                >
                  {getPageLabel('pendampingan')}
                </button>
                <button
                  type="button"
                  onClick={() => navigateToPage('pemulihan')}
                  className={`w-full min-h-[40px] pl-6 pr-3 rounded-xl text-left text-sm font-medium ${
                    activePage === 'pemulihan'
                      ? 'bg-[#EAF5EE] text-[#15803D] font-bold'
                      : 'hover:bg-[#EAF5EE] hover:text-[#15803D]'
                  }`}
                >
                  {getPageLabel('pemulihan')}
                </button>

                <button
                  type="button"
                  onClick={() => navigateToPage('produk')}
                  className={`w-full min-h-[42px] px-3 rounded-xl text-left text-sm font-medium ${
                    activePage === 'produk' ? 'bg-[#EAF5EE] text-[#15803D] font-bold' : 'hover:bg-[#F0F5F1]'
                  }`}
                >
                  {getPageLabel('produk')}
                </button>
                <button
                  type="button"
                  onClick={() => navigateToPage('artikel')}
                  className={`w-full min-h-[42px] px-3 rounded-xl text-left text-sm font-medium ${
                    activePage === 'artikel' ? 'bg-[#EAF5EE] text-[#15803D] font-bold' : 'hover:bg-[#F0F5F1]'
                  }`}
                >
                  {getPageLabel('artikel')}
                </button>
                <button
                  type="button"
                  onClick={() => navigateToPage('tentang_kami')}
                  className={`w-full min-h-[42px] px-3 rounded-xl text-left text-sm font-medium ${
                    activePage === 'tentang_kami'
                      ? 'bg-[#EAF5EE] text-[#15803D] font-bold'
                      : 'hover:bg-[#F0F5F1]'
                  }`}
                >
                  {getPageLabel('tentang_kami')}
                </button>
              </nav>
            )}
          </div>

          {/* Company Logo & Name (Left on PC/Laptop, Centered on Mobile) */}
          <button
            type="button"
            onClick={() => navigateToPage('beranda')}
            className="flex items-center gap-2.5 min-w-0 max-w-[55%] sm:max-w-xs lg:max-w-sm shrink-0"
          >
            <SafeImage
              src={systemSettings.logoPerusahaan}
              alt={systemSettings.namaPerusahaan}
              className="w-8 h-8 rounded-lg object-cover border border-[#DCE6DF] shrink-0"
            />
            <span className="font-display font-bold text-base sm:text-lg tracking-tight text-[#0F2418] truncate whitespace-nowrap">
              {systemSettings.namaPerusahaan}
            </span>
          </button>

          {/* PC/Laptop: Single-Row Centered Navigation Menu */}
          <nav className="hidden lg:flex items-center justify-center gap-6 xl:gap-8 flex-1 min-w-0">
            <button
              type="button"
              onClick={() => navigateToPage('beranda')}
              className={`min-h-[40px] px-1.5 text-sm transition-colors whitespace-nowrap ${
                activePage === 'beranda'
                  ? 'font-bold text-[#15803D]'
                  : 'font-medium text-[#2D4537] hover:text-[#15803D]'
              }`}
            >
              {getPageLabel('beranda')}
            </button>

            {/* Layanan with Dropdown Submenu (Pendampingan & Pemulihan) */}
            <div ref={layananRef} className="relative">
              <button
                type="button"
                onClick={() => {
                  setLayananDropdownOpen((p) => !p);
                  setUserOpen(false);
                }}
                className={`min-h-[40px] px-1.5 text-sm flex items-center gap-1 transition-colors whitespace-nowrap ${
                  isLayananActive
                    ? 'font-bold text-[#15803D]'
                    : 'font-medium text-[#2D4537] hover:text-[#15803D]'
                }`}
              >
                <span>{language === 'id' ? 'Layanan' : 'Services'}</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform ${layananDropdownOpen ? 'rotate-180' : ''}`}
                />
              </button>

              {layananDropdownOpen && (
                <div className="absolute left-0 mt-2 w-48 rounded-2xl bg-white border border-[#DCE6DF] shadow-xl p-1.5 z-50 space-y-0.5">
                  <button
                    type="button"
                    onClick={() => navigateToPage('pendampingan')}
                    className={`w-full min-h-[42px] px-3 rounded-xl text-left text-sm font-medium flex items-center gap-2 ${
                      activePage === 'pendampingan'
                        ? 'bg-[#EAF5EE] text-[#15803D] font-bold'
                        : 'text-[#0F2418] hover:bg-[#EAF5EE] hover:text-[#15803D]'
                    }`}
                  >
                    <Sprout className="w-4 h-4 text-[#15803D]" />
                    <span>{getPageLabel('pendampingan')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => navigateToPage('pemulihan')}
                    className={`w-full min-h-[42px] px-3 rounded-xl text-left text-sm font-medium flex items-center gap-2 ${
                      activePage === 'pemulihan'
                        ? 'bg-[#EAF5EE] text-[#15803D] font-bold'
                        : 'text-[#0F2418] hover:bg-[#EAF5EE] hover:text-[#15803D]'
                    }`}
                  >
                    <Droplets className="w-4 h-4 text-[#15803D]" />
                    <span>{getPageLabel('pemulihan')}</span>
                  </button>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => navigateToPage('produk')}
              className={`min-h-[40px] px-1.5 text-sm transition-colors whitespace-nowrap ${
                activePage === 'produk'
                  ? 'font-bold text-[#15803D]'
                  : 'font-medium text-[#2D4537] hover:text-[#15803D]'
              }`}
            >
              {getPageLabel('produk')}
            </button>

            <button
              type="button"
              onClick={() => navigateToPage('artikel')}
              className={`min-h-[40px] px-1.5 text-sm transition-colors whitespace-nowrap ${
                activePage === 'artikel'
                  ? 'font-bold text-[#15803D]'
                  : 'font-medium text-[#2D4537] hover:text-[#15803D]'
              }`}
            >
              {getPageLabel('artikel')}
            </button>

            <button
              type="button"
              onClick={() => navigateToPage('tentang_kami')}
              className={`min-h-[40px] px-1.5 text-sm transition-colors whitespace-nowrap ${
                activePage === 'tentang_kami'
                  ? 'font-bold text-[#15803D]'
                  : 'font-medium text-[#2D4537] hover:text-[#15803D]'
              }`}
            >
              {getPageLabel('tentang_kami')}
            </button>
          </nav>

          {/* Zone 3: User Navigation (Shows logged-in user/admin photo in header, details + actions in dropdown) */}
          <div ref={userRef} className="relative shrink-0">
            {isLoggedIn ? (
              <button
                type="button"
                aria-label={loggedClient ? loggedClient.namaClient : loggedAdmin?.nama}
                onClick={() => {
                  setUserOpen((p) => !p);
                  setNavOpen(false);
                  setLayananDropdownOpen(false);
                }}
                className="min-h-[44px] px-1.5 rounded-full bg-transparent text-[#0F2418] hover:text-[#15803D] flex items-center gap-1 transition-colors"
              >
                <SafeImage
                  src={
                    loggedClient
                      ? loggedClient.fotoProfil ||
                        '/src/assets/images/avatar_client_farmer_1797003479754.jpg'
                      : loggedAdmin?.fotoProfil ||
                        '/src/assets/images/avatar_consultant_1796910868696.jpg'
                  }
                  alt={(loggedClient ? loggedClient.namaClient : loggedAdmin?.nama) || 'User'}
                  className="w-9 h-9 rounded-full object-cover border border-[#15803D] shrink-0"
                />
                <ChevronDown
                  className={`w-3.5 h-3.5 text-[#5D7567] transition-transform ${userOpen ? 'rotate-180' : ''}`}
                />
              </button>
            ) : (
              <button
                type="button"
                aria-label="Login"
                onClick={() => {
                  setUserOpen((p) => !p);
                  setNavOpen(false);
                  setLayananDropdownOpen(false);
                }}
                className="min-h-[44px] px-1.5 rounded-full bg-transparent text-[#0F2418] hover:text-[#15803D] flex items-center gap-1 transition-colors"
              >
                <span className="w-9 h-9 rounded-full border border-[#15803D] flex items-center justify-center">
                  <User className="w-4 h-4 text-[#15803D]" />
                </span>
                <ChevronDown
                  className={`w-3.5 h-3.5 text-[#5D7567] transition-transform ${userOpen ? 'rotate-180' : ''}`}
                />
              </button>
            )}

            {userOpen && (
              <div
                className={`absolute right-0 mt-2 ${
                  isLoggedIn ? 'w-60' : 'w-52'
                } rounded-2xl bg-white border border-[#DCE6DF] shadow-xl p-2 z-50 space-y-1`}
              >
                {isLoggedIn ? (
                  <>
                    {loggedClient && (
                      <div className="px-3 py-2 border-b border-[#EBF2ED] mb-1">
                        <p className="text-sm font-bold text-[#0F2418] truncate">
                          {loggedClient.namaClient}
                        </p>
                        <p className="text-xs font-mono-num text-[#5D7567] truncate">
                          {loggedClient.clientId} · {loggedClient.lokasiLahan}
                        </p>
                      </div>
                    )}
                    {loggedAdmin && (
                      <div className="px-3 py-2 border-b border-[#EBF2ED] mb-1">
                        <p className="text-sm font-semibold text-[#0F2418] truncate">
                          {loggedAdmin.nama}
                        </p>
                        <p className="text-xs text-[#5D7567] capitalize truncate">
                          {loggedAdmin.id} · {loggedAdmin.role}
                        </p>
                      </div>
                    )}

                    {loggedClient && (
                      <button
                        type="button"
                        onClick={() => {
                          setUserOpen(false);
                          onOpenClientAuth();
                        }}
                        className="w-full min-h-[42px] px-3 py-2 rounded-xl text-sm font-medium text-[#0F2418] hover:bg-[#F0F5F1] flex items-center gap-2.5"
                      >
                        <LayoutDashboard className="w-4 h-4 text-[#15803D]" />
                        <span>{t(language, 'navClientPortal')}</span>
                      </button>
                    )}

                    {loggedAdmin && (
                      <button
                        type="button"
                        onClick={() => {
                          setUserOpen(false);
                          onOpenAdminAuth();
                        }}
                        className="w-full min-h-[42px] px-3 py-2 rounded-xl text-sm font-medium text-[#0F2418] hover:bg-[#F0F5F1] flex items-center gap-2.5"
                      >
                        <LayoutDashboard className="w-4 h-4 text-[#15803D]" />
                        <span>{t(language, 'navBackOffice')}</span>
                      </button>
                    )}

                    <div className="px-3 py-2 flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-[#4A6355] flex items-center gap-1.5">
                        <Globe className="w-3.5 h-3.5" />
                        {t(language, 'language')}
                      </span>
                      <div className="flex items-center p-0.5 rounded-lg bg-[#F0F5F1] border border-[#DCE6DF]">
                        <button
                          type="button"
                          onClick={() => onChangeLanguage('id')}
                          className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors ${
                            language === 'id' ? 'bg-[#15803D] text-white' : 'text-[#4A6355]'
                          }`}
                        >
                          ID
                        </button>
                        <button
                          type="button"
                          onClick={() => onChangeLanguage('en')}
                          className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors ${
                            language === 'en' ? 'bg-[#15803D] text-white' : 'text-[#4A6355]'
                          }`}
                        >
                          EN
                        </button>
                      </div>
                    </div>

                    <div className="my-1 border-t border-[#EBF2ED]" />

                    <button
                      type="button"
                      onClick={() => {
                        setUserOpen(false);
                        if (loggedClient) onSignOutClient();
                        if (loggedAdmin) onSignOutAdmin();
                      }}
                      className="w-full min-h-[42px] px-3 py-2 rounded-xl text-sm font-medium text-[#DC2626] hover:bg-red-50 flex items-center gap-2.5"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>{t(language, 'signOut')}</span>
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setUserOpen(false);
                        onOpenClientAuth();
                      }}
                      className="w-full min-h-[44px] px-3 rounded-xl text-left hover:bg-[#EAF5EE] flex items-center gap-2.5"
                    >
                      <User className="w-4 h-4 text-[#15803D] shrink-0" />
                      <span className="text-sm font-bold text-[#0F2418] whitespace-nowrap">
                        Login
                      </span>
                    </button>

                    <div className="my-1 border-t border-[#EBF2ED]" />

                    <div className="px-3 py-1.5 flex items-center justify-between">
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
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      </header>

      {/* PAGE CONTENT ROUTED BY ACTIVE PAGE */}
      <main className="flex-1 w-full">
        {/* ==================== PAGE 1: BERANDA ==================== */}
        {activePage === 'beranda' && (
          <>
            <section className="relative w-full overflow-hidden border-b border-[#DCE6DF]">
              <div className="absolute inset-0">
                <SafeImage
                  src="/src/assets/images/hero_agrokonsul_field_1796988119709.jpg"
                  alt={`${systemSettings.namaPerusahaan} Field Agronomist`}
                  className="w-full h-full object-cover object-center"
                />
                <div className="absolute inset-0 bg-gradient-to-r from-[#F7FAF8] via-[#F7FAF8]/90 to-[#F7FAF8]/20 lg:to-transparent" />
              </div>

              <div className="relative w-full px-4 sm:px-8 lg:px-12 xl:px-16 py-12 sm:py-16 lg:py-24">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
                  <div className="lg:col-span-7 space-y-5 max-w-2xl">
                    <p className="text-xs font-semibold text-[#15803D] flex items-center gap-1.5">
                      <Sprout className="w-4 h-4 shrink-0" />
                      <span>
                        {language === 'id'
                          ? 'Dari Tanam, Kami Dampingi. Sampai Panen, Kami Kawal'
                          : 'From Planting We Mentor. Until Harvest We Guard'}
                      </span>
                    </p>

                    <h1
                      className="font-display font-extrabold tracking-tight text-[#0F2418] leading-[1.08]"
                      style={{ fontSize: 'clamp(2.2rem, 4.2vw, 3.75rem)', textWrap: 'balance' }}
                    >
                      {language === 'id' ? (
                        <>
                          Pendampingan Solutif.
                          <br />
                          <span className="text-[#15803D]">Dari Tanam Hingga Panen.</span>
                        </>
                      ) : (
                        <>
                          Solution-Driven Mentoring.
                          <br />
                          <span className="text-[#15803D]">From Planting to Harvest.</span>
                        </>
                      )}
                    </h1>

                    <p className="text-sm sm:text-base text-[#2D4537] max-w-xl leading-relaxed">
                      {language === 'id'
                        ? `${systemSettings.namaPerusahaan} menyediakan konsultasi budidaya bawang merah, SOP pemupukan, dan pemulihan tanaman kerdil secara online maupun lapangan.`
                        : `${systemSettings.namaPerusahaan} provides shallot cultivation mentoring, fertilization SOPs, and stunted-crop recovery online and in the field.`}
                    </p>

                    <div className="flex flex-wrap gap-3 pt-1">
                      <button
                        type="button"
                        onClick={scrollToContactOnCurrentPage}
                        className="min-h-[48px] px-6 rounded-xl bg-[#163620] hover:bg-[#15803D] text-white text-sm font-semibold flex items-center gap-2 transition-colors whitespace-nowrap"
                      >
                        <span>{language === 'id' ? 'Ajukan Konsultasi' : 'Get Started'}</span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => navigateToPage('pendampingan')}
                        className="min-h-[48px] px-6 rounded-xl border border-[#DCE6DF] bg-white/95 hover:bg-white text-[#0F2418] text-sm font-semibold transition-colors whitespace-nowrap"
                      >
                        {language === 'id' ? 'Jelajahi Layanan' : 'Explore Services'}
                      </button>
                    </div>

                    <div className="pt-3 grid grid-cols-2 sm:grid-cols-4 gap-x-6 gap-y-4">
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-1.5 font-mono-num text-xl sm:text-2xl font-bold text-[#0F2418]">
                          <Users className="w-4 h-4 text-[#15803D] shrink-0" />
                          <span>{formatNumber(db.clients.length)}</span>
                        </div>
                        <div className="text-xs font-medium text-[#2D4537] leading-snug">
                          {language === 'id' ? 'Mitra Client Aktif' : 'Active Farm Clients'}
                        </div>
                      </div>
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-1.5 font-mono-num text-xl sm:text-2xl font-bold text-[#0F2418]">
                          <Sprout className="w-4 h-4 text-[#15803D] shrink-0" />
                          <span>{formatNumber(db.services.length)}</span>
                        </div>
                        <div className="text-xs font-medium text-[#2D4537] leading-snug">
                          {language === 'id' ? 'Program Lahan Berjalan' : 'Active Field Programs'}
                        </div>
                      </div>
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-1.5 font-mono-num text-xl sm:text-2xl font-bold text-[#0F2418]">
                          <BarChart3 className="w-4 h-4 text-[#15803D] shrink-0" />
                          <span>{avgProgress}%</span>
                        </div>
                        <div className="text-xs font-medium text-[#2D4537] leading-snug">
                          {language === 'id' ? 'Rata-Rata Capaian Lahan' : 'Average Field Progress'}
                        </div>
                      </div>
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-1.5 font-mono-num text-xl sm:text-2xl font-bold text-[#0F2418]">
                          <Leaf className="w-4 h-4 text-[#15803D] shrink-0" />
                          <span>{formatNumber(db.materials.length)}</span>
                        </div>
                        <div className="text-xs font-medium text-[#2D4537] leading-snug">
                          {language === 'id' ? 'Produk & Formula Nutrisi' : 'Nutrient Products'}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Translucent Metric Overlay */}
                  <div className="lg:col-span-5 flex lg:justify-end">
                    <div className="w-full max-w-sm rounded-2xl bg-[#163620]/85 backdrop-blur-md border border-white/20 text-white p-5 flex items-center justify-between gap-4">
                      <div className="space-y-3">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-full bg-white/15 flex items-center justify-center shrink-0">
                            <Leaf className="w-4 h-4 text-[#86EFAC]" />
                          </div>
                          <div className="leading-tight">
                            <div className="text-[11px] text-white/75">
                              {language === 'id' ? 'Kondisi Lahan' : 'Soil Health'}
                            </div>
                            <div className="text-xs font-semibold">
                              {language === 'id' ? 'Terpantau Baik' : 'Good'}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-full bg-white/15 flex items-center justify-center shrink-0">
                            <Droplets className="w-4 h-4 text-[#86EFAC]" />
                          </div>
                          <div className="leading-tight">
                            <div className="text-[11px] text-white/75">
                              {language === 'id' ? 'Fase Nutrisi' : 'Nutrient Phase'}
                            </div>
                            <div className="text-xs font-semibold">Optimal</div>
                          </div>
                        </div>
                      </div>

                      <div className="relative w-24 h-24 shrink-0 flex items-center justify-center">
                        <svg className="w-24 h-24 -rotate-90" viewBox="0 0 96 96">
                          <circle
                            cx="48"
                            cy="48"
                            r="38"
                            stroke="rgba(255,255,255,0.2)"
                            strokeWidth="7"
                            fill="none"
                          />
                          <circle
                            cx="48"
                            cy="48"
                            r="38"
                            stroke="#86EFAC"
                            strokeWidth="7"
                            strokeLinecap="round"
                            fill="none"
                            strokeDasharray={2 * Math.PI * 38}
                            strokeDashoffset={2 * Math.PI * 38 * (1 - avgProgress / 100)}
                          />
                        </svg>
                        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                          <span className="font-mono-num text-xl font-bold leading-none">
                            {avgProgress}%
                          </span>
                          <span className="text-[10px] text-white/80 mt-0.5">
                            {language === 'id' ? 'Capaian' : 'Progress'}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* Quick Navigation Cards to Dedicated Pages */}
            <section className="w-full px-4 sm:px-8 lg:px-12 xl:px-16 py-12 sm:py-16 space-y-8">
              <div className="text-center max-w-2xl mx-auto space-y-2">
                <p className="text-xs font-semibold text-[#15803D] inline-flex items-center gap-1.5">
                  <Sprout className="w-3.5 h-3.5" />
                  <span>{language === 'id' ? 'SOLUSI TERUKUR' : 'WHAT WE OFFER'}</span>
                </p>
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0F2418]">
                  {language === 'id'
                    ? 'Solusi Lengkap untuk Lahan Anda'
                    : 'Complete Solutions for Modern Farming'}
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                {[
                  {
                    page: 'pendampingan' as WebsitePageKey,
                    icon: <Sprout className="w-5 h-5 text-[#15803D]" />,
                    title: getPageLabel('pendampingan'),
                    desc:
                      language === 'id'
                        ? 'Satu siklus budidaya: persiapan lahan, tanam, SOP pemupukan, monitoring hingga panen.'
                        : 'Full cycle mentoring: land prep, planting, fertilization SOP, and harvest.',
                  },
                  {
                    page: 'pemulihan' as WebsitePageKey,
                    icon: <Droplets className="w-5 h-5 text-[#15803D]" />,
                    title: getPageLabel('pemulihan'),
                    desc:
                      language === 'id'
                        ? 'Plant Recovery Program untuk tanaman kerdil atau pertumbuhan macet.'
                        : 'Plant Recovery Program for stunted or stalled crop growth.',
                  },
                  {
                    page: 'produk' as WebsitePageKey,
                    icon: <Package className="w-5 h-5 text-[#15803D]" />,
                    title: getPageLabel('produk'),
                    desc:
                      language === 'id'
                        ? 'Rekomendasi nutrisi dan dosis pupuk terukur sesuai kondisi tanaman.'
                        : 'Measured nutrient formulas matched to actual crop conditions.',
                  },
                  {
                    page: 'artikel' as WebsitePageKey,
                    icon: <BookOpen className="w-5 h-5 text-[#15803D]" />,
                    title: getPageLabel('artikel'),
                    desc:
                      language === 'id'
                        ? 'Studi kasus lapangan, riset SOP pemupukan, dan basis data budidaya.'
                        : 'Field case studies, fertilization SOP research, and agronomy insights.',
                  },
                ].map((item) => (
                  <button
                    key={item.page}
                    type="button"
                    onClick={() => navigateToPage(item.page)}
                    className="bg-white border border-[#DCE6DF] hover:border-[#15803D] rounded-2xl p-6 text-left space-y-3 transition-colors flex flex-col justify-between"
                  >
                    <div className="space-y-3">
                      <div className="w-11 h-11 rounded-full bg-[#EAF5EE] flex items-center justify-center">
                        {item.icon}
                      </div>
                      <h3 className="font-display text-base font-bold text-[#0F2418]">{item.title}</h3>
                      <p className="text-sm text-[#4A6355] leading-relaxed">{item.desc}</p>
                    </div>
                    <span className="text-xs font-semibold text-[#15803D] inline-flex items-center gap-1 pt-2">
                      {language === 'id' ? 'Buka Halaman' : 'Open Page'}
                      <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </button>
                ))}
              </div>
            </section>

            {renderConsultationSection()}

            {/* Article Cards Section on Beranda */}
            <section className="w-full px-4 sm:px-8 lg:px-12 xl:px-16 pb-12 sm:pb-16 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
                <div className="space-y-1">
                  <p className="text-xs font-semibold text-[#15803D] flex items-center gap-1.5">
                    <Newspaper className="w-3.5 h-3.5" />
                    <span>{language === 'id' ? 'BERITA & ARTIKEL' : 'NEWS & ARTICLES'}</span>
                  </p>
                  <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0F2418]">
                    {language === 'id'
                      ? 'Studi Kasus & Wawasan Agronomi'
                      : 'Case Studies & Agronomy Insights'}
                  </h2>
                </div>

                <button
                  type="button"
                  onClick={() => navigateToPage('artikel')}
                  className="text-xs sm:text-sm font-semibold text-[#15803D] hover:underline inline-flex items-center gap-1.5 self-start sm:self-auto whitespace-nowrap"
                >
                  <span>{language === 'id' ? 'Lihat Semua Artikel' : 'View All Articles'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
                {visibleHomeArticles.map((art) => (
                  <article
                    key={art.id}
                    onClick={() => navigateToArticleDetail(art)}
                    className="group bg-white border border-[#DCE6DF] hover:border-[#15803D] rounded-2xl overflow-hidden flex flex-col cursor-pointer transition-colors"
                  >
                    <div className="overflow-hidden border-b border-[#EBF2ED]">
                      <SafeImage
                        src={art.gambar}
                        alt={language === 'id' ? art.judulId : art.judulEn}
                        className="w-full aspect-[16/10] object-cover group-hover:scale-[1.02] transition-transform duration-300"
                      />
                    </div>
                    <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-1 text-[11px] text-[#5D7567]">
                          <span className="font-semibold text-[#15803D]">
                            {language === 'id' ? art.kategori : art.kategoriEn}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono-num">{formatDateDDMMYYYY(art.tanggal)}</span>
                        </div>
                        <h3 className="font-display text-sm sm:text-base font-bold text-[#0F2418] leading-snug line-clamp-2 group-hover:text-[#15803D] transition-colors">
                          {language === 'id' ? art.judulId : art.judulEn}
                        </h3>
                        <p className="text-xs text-[#4A6355] leading-relaxed line-clamp-3">
                          {language === 'id' ? art.ringkasId : art.ringkasEn}
                        </p>
                      </div>
                      <div className="pt-2.5 border-t border-[#EBF2ED] flex items-center justify-between text-[11px]">
                        <span className="text-[#5D7567] truncate max-w-[68%]">
                          {art.lokasi}
                        </span>
                        <span className="font-semibold text-[#15803D] inline-flex items-center gap-1 shrink-0">
                          {language === 'id' ? 'Baca' : 'Read'}
                          <ArrowRight className="w-3 h-3" />
                        </span>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </section>

            {/* FAQ Section on Beranda */}
            <section className="w-full px-4 sm:px-8 lg:px-12 xl:px-16 pb-12 sm:pb-16">
              <div className="bg-white border border-[#DCE6DF] rounded-2xl p-6 sm:p-8 lg:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                <div className="lg:col-span-4 space-y-3">
                  <p className="text-xs font-semibold text-[#15803D] flex items-center gap-1.5">
                    <HelpCircle className="w-3.5 h-3.5" />
                    <span>{language === 'id' ? 'TANYA JAWAB (FAQ)' : 'FREQUENTLY ASKED QUESTIONS'}</span>
                  </p>
                  <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0F2418] leading-snug">
                    {language === 'id'
                      ? 'Pertanyaan yang Sering Ditanyakan'
                      : 'Frequently Asked Questions'}
                  </h2>
                  <p className="text-xs sm:text-sm text-[#4A6355] leading-relaxed">
                    {language === 'id'
                      ? `Ringkasan informasi layanan pendampingan, Plant Recovery Program, konsultasi online, dan skema kerja sama ${systemSettings.namaPerusahaan}.`
                      : `Quick answers on crop mentoring, the Plant Recovery Program, online WhatsApp support, and ${systemSettings.namaPerusahaan} service terms.`}
                  </p>
                  <div className="pt-2 flex flex-wrap gap-2.5">
                    <button
                      type="button"
                      onClick={() => navigateToPage('tentang_kami')}
                      className="min-h-[40px] px-4 rounded-xl border border-[#DCE6DF] bg-[#F7FAF8] hover:bg-[#EAF5EE] text-xs font-semibold text-[#0F2418] inline-flex items-center gap-1.5 transition-colors"
                    >
                      <span>{language === 'id' ? 'Profil & Keunggulan Kami' : 'About & Why Choose Us'}</span>
                      <ArrowRight className="w-3.5 h-3.5 text-[#15803D]" />
                    </button>
                  </div>
                </div>

                <div className="lg:col-span-8 divide-y divide-[#EBF2ED] border border-[#DCE6DF] rounded-2xl bg-[#F7FAF8]/60">
                  {HOME_FAQ_ITEMS.map((faq, idx) => {
                    const isOpen = openFaqIndex === idx;
                    return (
                      <div key={idx} className="px-5 py-4">
                        <button
                          type="button"
                          onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                          aria-expanded={isOpen}
                          className="w-full flex items-center justify-between gap-4 text-left"
                        >
                          <span className="font-display text-sm sm:text-base font-bold text-[#0F2418]">
                            {language === 'id' ? faq.qId : faq.qEn}
                          </span>
                          <ChevronDown
                            className={`w-4 h-4 text-[#15803D] shrink-0 transition-transform ${
                              isOpen ? 'rotate-180' : ''
                            }`}
                          />
                        </button>
                        {isOpen && (
                          <p className="mt-2.5 text-xs sm:text-sm text-[#4A6355] leading-relaxed pr-6">
                            {language === 'id' ? faq.aId : faq.aEn}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </section>
          </>
        )}

        {/* ==================== PAGE 2: LAYANAN - PENDAMPINGAN ==================== */}
        {activePage === 'pendampingan' && (
          <>
            <section className="w-full px-4 sm:px-8 lg:px-12 xl:px-16 py-10 sm:py-14 space-y-8">
              <div className="bg-white border border-[#DCE6DF] rounded-2xl p-6 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
                <div className="lg:col-span-7 space-y-3">
                  <p className="text-xs font-semibold text-[#15803D] flex items-center gap-1.5">
                    <Sprout className="w-4 h-4" />
                    <span>{language === 'id' ? 'LAYANAN · PENDAMPINGAN' : 'SERVICE · MENTORING'}</span>
                  </p>
                  <h1 className="font-display text-2xl sm:text-4xl font-bold text-[#0F2418]">
                    {language === 'id'
                      ? 'Pendampingan dari Tanam sampai Panen'
                      : 'Planting-to-Harvest Crop Mentoring'}
                  </h1>
                  <p className="text-sm sm:text-base text-[#4A6355] leading-relaxed">
                    {language === 'id'
                      ? 'Satu siklus budidaya penuh dengan SOP pemupukan terstruktur, dosis sesuai kondisi aktual tanaman, serta efisiensi biaya produksi.'
                      : 'Full-cycle mentoring featuring structured fertilization SOPs, crop-matched dosing, and controlled production costs.'}
                  </p>
                  <div className="flex flex-wrap gap-3 pt-2">
                    <button
                      type="button"
                      onClick={scrollToContactOnCurrentPage}
                      className="min-h-[44px] px-5 rounded-xl bg-[#163620] hover:bg-[#15803D] text-white text-sm font-semibold inline-flex items-center gap-2"
                    >
                      <span>{language === 'id' ? 'Daftar Pendampingan' : 'Request Mentoring'}</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => navigateToPage('pemulihan')}
                      className="min-h-[44px] px-5 rounded-xl border border-[#DCE6DF] bg-[#F7FAF8] hover:bg-[#EAF5EE] text-[#0F2418] text-sm font-semibold"
                    >
                      {getPageLabel('pemulihan')}
                    </button>
                  </div>
                </div>
                <div className="lg:col-span-5">
                  <SafeImage
                    src="/src/assets/images/hero_agrokonsul_field_1796988119709.jpg"
                    alt="Pendampingan Lahan"
                    className="w-full h-56 sm:h-64 object-cover rounded-2xl border border-[#DCE6DF]"
                  />
                </div>
              </div>

              <div className="bg-white border border-[#DCE6DF] rounded-2xl p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-display text-base sm:text-lg font-bold text-[#0F2418]">
                    {language === 'id'
                      ? '9 Tahapan Siklus Pendampingan'
                      : '9-Stage Mentoring Cycle'}
                  </h2>
                  <span className="text-xs font-semibold text-[#15803D]">
                    {language === 'id' ? 'Konsultasi - Eksekusi - Panen' : 'Consult - Execute - Harvest'}
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-9 gap-2.5">
                  {(language === 'id'
                    ? [
                        'Persiapan Lahan',
                        'Tanam',
                        'Pemupukan',
                        'Perawatan',
                        'Monitoring',
                        'Koreksi',
                        'Persiapan Panen',
                        'Panen',
                        'Evaluasi',
                      ]
                    : [
                        'Land Prep',
                        'Planting',
                        'Fertilization',
                        'Crop Care',
                        'Monitoring',
                        'Correction',
                        'Pre-Harvest',
                        'Harvest',
                        'Evaluation',
                      ]
                  ).map((stage, i) => (
                    <div
                      key={stage}
                      className="rounded-xl bg-[#F7FAF8] border border-[#DCE6DF] px-3 py-2.5 space-y-0.5"
                    >
                      <div className="font-mono-num text-[11px] font-bold text-[#15803D]">
                        0{i + 1}
                      </div>
                      <div className="text-xs font-semibold text-[#0F2418] leading-snug">
                        {stage}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {[
                  {
                    step: '01',
                    title: language === 'id' ? 'Analisis Kondisi & SOP Pemupukan' : 'Condition Audit & SOP',
                    desc:
                      language === 'id'
                        ? 'Rekomendasi dosis pupuk disusun berdasarkan kondisi aktual tanaman dan lahan, bukan sekadar kebiasaan.'
                        : 'Fertilizer schedules tailored to real crop and soil conditions rather than habit.',
                  },
                  {
                    step: '02',
                    title: language === 'id' ? 'Monitoring & Koreksi Rutin' : 'Routine Monitoring & Correction',
                    desc:
                      language === 'id'
                        ? 'Pemantauan online via WhatsApp maupun kunjungan lapangan agar masalah pertumbuhan segera dikoreksi.'
                        : 'WhatsApp tracking and field visits ensure growth issues are corrected early.',
                  },
                  {
                    step: '03',
                    title: language === 'id' ? 'Evaluasi Panen & Efisiensi Biaya' : 'Harvest & Cost Evaluation',
                    desc:
                      language === 'id'
                        ? 'Produktivitas panen meningkat dengan biaya produksi terkendali serta pencatatan basis data budidaya.'
                        : 'Higher harvest productivity with controlled input costs and structured field records.',
                  },
                ].map((s) => (
                  <div key={s.step} className="bg-white border border-[#DCE6DF] rounded-2xl p-6 space-y-2">
                    <span className="font-mono-num text-xs font-bold text-[#15803D]">{s.step}</span>
                    <h2 className="font-display text-base font-bold text-[#0F2418]">{s.title}</h2>
                    <p className="text-sm text-[#4A6355] leading-relaxed">{s.desc}</p>
                  </div>
                ))}
              </div>

              {pendampinganServices.length > 0 && (
                <div className="space-y-3">
                  <h2 className="font-display text-lg font-bold text-[#0F2418]">
                    {language === 'id' ? 'Paket Pendampingan Aktif' : 'Active Mentoring Packages'}
                  </h2>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {pendampinganServices.map((srv) => (
                      <div
                        key={srv.layananId}
                        className="bg-white border border-[#DCE6DF] rounded-2xl p-5 flex flex-col justify-between gap-3"
                      >
                        <div className="space-y-1">
                          <p className="text-xs font-mono-num font-semibold text-[#15803D]">
                            {srv.layananId} · {srv.jenisLayanan}
                          </p>
                          <h3 className="font-display text-base font-bold text-[#0F2418]">{srv.namaPaket}</h3>
                          <p className="text-xs text-[#4A6355]">{srv.rencanaTindakan}</p>
                        </div>
                        <div className="pt-2 border-t border-[#EBF2ED] flex items-center justify-between text-xs">
                          <span className="font-mono-num font-bold text-[#0F2418]">
                            {formatCurrency(srv.totalBiaya)}
                          </span>
                          <button
                            type="button"
                            onClick={scrollToContactOnCurrentPage}
                            className="font-semibold text-[#15803D] hover:underline"
                          >
                            {language === 'id' ? 'Ajukan Paket' : 'Select Package'}
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </section>
            {renderConsultationSection()}
          </>
        )}

        {/* ==================== PAGE 3: LAYANAN - PEMULIHAN ==================== */}
        {activePage === 'pemulihan' && (
          <>
            <section className="w-full px-4 sm:px-8 lg:px-12 xl:px-16 py-10 sm:py-14 space-y-8">
              <div className="bg-white border border-[#DCE6DF] rounded-2xl p-6 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
                <div className="lg:col-span-7 space-y-3">
                  <p className="text-xs font-semibold text-[#15803D] flex items-center gap-1.5">
                    <Droplets className="w-4 h-4" />
                    <span>{language === 'id' ? 'LAYANAN · PLANT RECOVERY PROGRAM' : 'SERVICE · PLANT RECOVERY PROGRAM'}</span>
                  </p>
                  <h1 className="font-display text-2xl sm:text-4xl font-bold text-[#0F2418]">
                    {language === 'id'
                      ? 'Program Perbaikan Tanaman Kerdil & Macet'
                      : 'Stunted & Stalled Crop Recovery Program'}
                  </h1>
                  <p className="text-sm sm:text-base text-[#4A6355] leading-relaxed">
                    {language === 'id'
                      ? 'Penanganan terukur untuk tanaman kerdil atau pertumbuhan macet melalui pemeriksaan kondisi, rekomendasi tindakan, monitoring, dan evaluasi via WhatsApp maupun lapangan.'
                      : 'Targeted recovery for stunted or stalled crops covering condition audits, action plans, monitoring, and evaluation via WhatsApp or on-site.'}
                  </p>
                  <div className="flex flex-wrap gap-3 pt-2">
                    <button
                      type="button"
                      onClick={scrollToContactOnCurrentPage}
                      className="min-h-[44px] px-5 rounded-xl bg-[#163620] hover:bg-[#15803D] text-white text-sm font-semibold inline-flex items-center gap-2"
                    >
                      <span>{language === 'id' ? 'Konsultasi Tanaman Kerdil' : 'Start Crop Recovery'}</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => navigateToPage('pendampingan')}
                      className="min-h-[44px] px-5 rounded-xl border border-[#DCE6DF] bg-[#F7FAF8] hover:bg-[#EAF5EE] text-[#0F2418] text-sm font-semibold"
                    >
                      {getPageLabel('pendampingan')}
                    </button>
                  </div>
                </div>
                <div className="lg:col-span-5">
                  <SafeImage
                    src="/src/assets/images/material_recovery_pack_1796910869550.jpg"
                    alt="Plant Recovery Program"
                    className="w-full h-56 sm:h-64 object-cover rounded-2xl border border-[#DCE6DF]"
                  />
                </div>
              </div>

              <div className="bg-[#EEF4EF] border border-[#DCE6DF] rounded-2xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="text-xs font-bold text-[#15803D]">
                    {language === 'id'
                      ? 'KONSULTASI ONLINE VIA WHATSAPP · DISKUSI - EKSEKUSI - PULIH'
                      : 'ONLINE WHATSAPP CONSULTATION · DISCUSS - EXECUTE - RECOVER'}
                  </div>
                  <p className="text-xs sm:text-sm text-[#2D4537]">
                    {language === 'id'
                      ? 'Melayani klien lintas wilayah tanpa harus bertemu langsung:'
                      : 'Remote support across regions without requiring an on-site visit:'}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2 text-xs font-semibold text-[#0F2418]">
                  {(language === 'id'
                    ? ['Chat', 'Telepon', 'Foto/Video Tanaman', 'Form Monitoring', 'Laporan Perkembangan']
                    : ['Chat', 'Phone Call', 'Crop Photos/Videos', 'Monitoring Form', 'Progress Report']
                  ).map((item) => (
                    <span
                      key={item}
                      className="px-3 py-1.5 rounded-lg bg-white border border-[#DCE6DF]"
                    >
                      {item}
                    </span>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                {[
                  {
                    step: '01',
                    title: language === 'id' ? 'Pemeriksaan Kondisi' : 'Condition Audit',
                    desc:
                      language === 'id'
                        ? 'Cek visual daun, batang, akar, pH tanah, serta riwayat pemupukan.'
                        : 'Review foliage, root health, soil pH, and prior fertilization history.',
                  },
                  {
                    step: '02',
                    title: language === 'id' ? 'Rekomendasi Tindakan' : 'Corrective Plan',
                    desc:
                      language === 'id'
                        ? 'Langkah koreksi cepat dan dosis pemulihan sesuai kondisi aktual.'
                        : 'Fast corrective steps and recovery dosing matched to actual conditions.',
                  },
                  {
                    step: '03',
                    title: language === 'id' ? 'Monitoring Berkala' : 'Scheduled Monitoring',
                    desc:
                      language === 'id'
                        ? 'Pantau respons tanaman lewat foto/video, form monitoring, atau kunjungan.'
                        : 'Track plant response via WhatsApp media, monitoring forms, or visits.',
                  },
                  {
                    step: '04',
                    title: language === 'id' ? 'Evaluasi Perkembangan' : 'Recovery Evaluation',
                    desc:
                      language === 'id'
                        ? 'Ukur persentase pulih hingga pertumbuhan kembali seragam dan optimal.'
                        : 'Track recovery progress until growth resumes uniformly.',
                  },
                ].map((s) => (
                  <div key={s.step} className="bg-white border border-[#DCE6DF] rounded-2xl p-5 space-y-2">
                    <span className="font-mono-num text-xs font-bold text-[#15803D]">{s.step}</span>
                    <h2 className="font-display text-base font-bold text-[#0F2418]">{s.title}</h2>
                    <p className="text-xs sm:text-sm text-[#4A6355] leading-relaxed">{s.desc}</p>
                  </div>
                ))}
              </div>

              {pemulihanServices.length > 0 && (
                <div className="space-y-3">
                  <h2 className="font-display text-lg font-bold text-[#0F2418]">
                    {language === 'id' ? 'Paket Pemulihan Aktif' : 'Active Recovery Packages'}
                  </h2>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {pemulihanServices.map((srv) => (
                      <div
                        key={srv.layananId}
                        className="bg-white border border-[#DCE6DF] rounded-2xl p-5 flex flex-col justify-between gap-3"
                      >
                        <div className="space-y-1">
                          <p className="text-xs font-mono-num font-semibold text-[#15803D]">
                            {srv.layananId} · {srv.jenisLayanan}
                          </p>
                          <h3 className="font-display text-base font-bold text-[#0F2418]">{srv.namaPaket}</h3>
                          <p className="text-xs text-[#4A6355]">{srv.rencanaTindakan}</p>
                        </div>
                        <div className="pt-2 border-t border-[#EBF2ED] flex items-center justify-between text-xs">
                          <span className="font-mono-num font-bold text-[#0F2418]">
                            {formatCurrency(srv.totalBiaya)}
                          </span>
                          <button
                            type="button"
                            onClick={scrollToContactOnCurrentPage}
                            className="font-semibold text-[#15803D] hover:underline"
                          >
                            {language === 'id' ? 'Ajukan Paket' : 'Select Package'}
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </section>
            {renderConsultationSection()}
          </>
        )}

        {/* ==================== PAGE 4: PRODUK ==================== */}
        {activePage === 'produk' && (
          <section className="w-full px-4 sm:px-8 lg:px-12 xl:px-16 py-10 sm:py-14 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-[#15803D] flex items-center gap-1.5">
                  <Package className="w-3.5 h-3.5" />
                  <span>{language === 'id' ? 'KATALOG PRODUK' : 'PRODUCT CATALOG'}</span>
                </p>
                <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0F2418]">
                  {language === 'id' ? 'Daftar Produk & Formula Nutrisi' : 'Nutrient Products & Formulas'}
                </h1>
              </div>

              <div className="w-full sm:w-64">
                <SearchableFilterDropdown
                  options={productCategories}
                  value={productCategoryFilter}
                  onChange={setProductCategoryFilter}
                  placeholder={language === 'id' ? 'Filter Kategori' : 'Filter Category'}
                  searchPlaceholder={language === 'id' ? 'Cari kategori...' : 'Search category...'}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
              {filteredMaterials.map((mat) => (
                <div
                  key={mat.id}
                  className="bg-white border border-[#DCE6DF] rounded-2xl overflow-hidden flex flex-col"
                >
                  <SafeImage
                    src={mat.previewGambar}
                    alt={mat.material}
                    fallbackLabel={mat.material}
                    className="w-full aspect-[4/3] object-cover border-b border-[#EBF2ED]"
                  />
                  <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2 text-[11px] font-mono-num text-[#5D7567]">
                        <span className="font-semibold text-[#15803D]">{mat.id}</span>
                        <span>{formatDateDDMMYYYY(mat.tanggalUpdate)}</span>
                      </div>
                      <div className="text-xs font-medium text-[#4A6355]">
                        {mat.kategori} · {mat.brand}
                      </div>
                      <h2 className="font-display text-base font-bold text-[#0F2418] truncate">
                        {mat.material}
                      </h2>
                      <div className="text-xs text-[#2D4537] font-medium">
                        {language === 'id' ? 'Tipe' : 'Type'}: {mat.tipe}
                      </div>
                      <p className="text-xs text-[#4A6355] line-clamp-2">
                        {mat.komposisiNutrisi} · {mat.formulaAplikasi}
                      </p>
                    </div>

                    <div className="pt-2.5 border-t border-[#EBF2ED] space-y-1">
                      <div className="flex items-center justify-between text-xs text-[#5D7567]">
                        <span>
                          {language === 'id' ? 'Stok' : 'Stock'}:{' '}
                          <strong className="font-mono-num text-[#0F2418]">
                            {formatNumber(mat.stok)}
                          </strong>
                        </span>
                        <span className="truncate max-w-[55%]">
                          {mat.lokasiRuang} · {mat.lokasiRak}
                        </span>
                      </div>
                      <div className="font-mono-num text-sm font-bold text-[#15803D]">
                        {formatCurrency(mat.hargaSatuan)}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* ==================== PAGE 5: ARTIKEL & SUB HALAMAN BERITA ==================== */}
        {activePage === 'artikel' && !activeArticle && (
          <section className="w-full px-4 sm:px-8 lg:px-12 xl:px-16 py-8 sm:py-12 space-y-8">
            {/* Editorial News Masthead */}
            <div className="border-b-2 border-[#0F2418] pb-5 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#15803D]">
                  <Newspaper className="w-3.5 h-3.5" />
                  <span>{language === 'id' ? 'Kabar Agronomi · Bawang Merah' : 'Agronomy News · Shallots'}</span>
                  <span aria-hidden="true" className="text-[#5D7567]">·</span>
                  <span className="font-mono-num text-[#5D7567]">{formatDateDDMMYYYY(getTodayIsoGMT7())}</span>
                </div>
                <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-[#0F2418]">
                  {language === 'id'
                    ? 'Berita, Studi Kasus & Riset Pertanian'
                    : 'News, Case Studies & Field Research'}
                </h1>
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 w-full lg:w-auto">
                <input
                  type="text"
                  value={articleSearch}
                  onChange={(e) => setArticleSearch(e.target.value)}
                  placeholder={language === 'id' ? 'Cari berita bawang merah...' : 'Search news...'}
                  className="h-11 px-3.5 rounded-xl border border-[#DCE6DF] bg-white text-sm w-full sm:w-56"
                />
                <div className="w-full sm:w-56">
                  <SearchableFilterDropdown
                    options={articleCategories}
                    value={articleFilter}
                    onChange={setArticleFilter}
                    placeholder={language === 'id' ? 'Filter Topik' : 'Filter Topic'}
                    searchPlaceholder={language === 'id' ? 'Cari topik...' : 'Search topic...'}
                  />
                </div>
              </div>
            </div>

            {/* Category Quick Tabs */}
            <div className="flex flex-wrap items-center gap-2 border-b border-[#DCE6DF] pb-3">
              {articleCategories.map((cat) => (
                <button
                  key={cat.value}
                  type="button"
                  onClick={() => setArticleFilter(cat.value)}
                  className={`min-h-[38px] px-3.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                    articleFilter === cat.value
                      ? 'bg-[#163620] text-white'
                      : 'bg-white border border-[#DCE6DF] text-[#2D4537] hover:border-[#15803D]'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>

            {filteredArticles.length === 0 ? (
              <div className="bg-white border border-[#DCE6DF] rounded-2xl p-10 text-center space-y-2">
                <p className="font-display text-base font-bold text-[#0F2418]">
                  {language === 'id' ? 'Berita tidak ditemukan' : 'No articles found'}
                </p>
                <p className="text-xs text-[#5D7567]">
                  {language === 'id'
                    ? 'Coba ubah kata kunci pencarian atau pilih kategori topik lain.'
                    : 'Try another search keyword or topic filter.'}
                </p>
              </div>
            ) : (
              <div className="space-y-8">
                {/* Tier 1: Lead / Headline News Feature */}
                {(() => {
                  const lead = filteredArticles[0];
                  return (
                    <article
                      onClick={() => navigateToArticleDetail(lead)}
                      className="group bg-white border border-[#DCE6DF] hover:border-[#15803D] rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 cursor-pointer transition-colors"
                    >
                      <div className="lg:col-span-7 relative overflow-hidden bg-[#EEF4EF]">
                        <SafeImage
                          src={lead.gambar}
                          alt={language === 'id' ? lead.judulId : lead.judulEn}
                          className="w-full h-64 sm:h-80 lg:h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                        />
                      </div>
                      <div className="lg:col-span-5 p-6 sm:p-8 flex flex-col justify-between gap-5">
                        <div className="space-y-3">
                          <div className="flex flex-wrap items-center gap-2 text-xs text-[#5D7567]">
                            <span className="font-semibold text-[#15803D]">
                              {language === 'id' ? lead.kategori : lead.kategoriEn}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono-num">{formatDateDDMMYYYY(lead.tanggal)}</span>
                            <span aria-hidden="true">·</span>
                            <span>{lead.lokasi}</span>
                          </div>
                          <h2 className="font-display text-2xl sm:text-[1.7rem] font-extrabold text-[#0F2418] leading-snug group-hover:text-[#15803D] transition-colors">
                            {language === 'id' ? lead.judulId : lead.judulEn}
                          </h2>
                          <p className="text-sm text-[#4A6355] leading-relaxed">
                            {language === 'id' ? lead.ringkasId : lead.ringkasEn}
                          </p>
                        </div>
                        <div className="pt-4 border-t border-[#EBF2ED] flex items-center justify-between text-xs">
                          <div className="text-[#4A6355]">
                            <span className="font-semibold text-[#0F2418]">{lead.penulis}</span>
                            <span className="mx-1.5 text-[#5D7567]">·</span>
                            <span>{language === 'id' ? lead.waktuBacaId : lead.waktuBacaEn}</span>
                          </div>
                          <span className="font-semibold text-[#15803D] inline-flex items-center gap-1 whitespace-nowrap">
                            {language === 'id' ? 'Baca Berita' : 'Read Story'}
                            <ArrowRight className="w-3.5 h-3.5" />
                          </span>
                        </div>
                      </div>
                    </article>
                  );
                })()}

                {/* Tier 2: Latest News Grid (Sub-page links on click) */}
                {filteredArticles.length > 1 && (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between border-b border-[#DCE6DF] pb-2">
                      <h2 className="font-display text-lg font-bold text-[#0F2418]">
                        {language === 'id' ? 'Berita & Laporan Lapangan Lainnya' : 'More Field Reports & News'}
                      </h2>
                      <span className="text-xs font-mono-num text-[#5D7567]">
                        {filteredArticles.length - 1} {language === 'id' ? 'artikel' : 'articles'}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                      {filteredArticles.slice(1).map((art) => (
                        <article
                          key={art.id}
                          onClick={() => navigateToArticleDetail(art)}
                          className="group bg-white border border-[#DCE6DF] hover:border-[#15803D] rounded-2xl overflow-hidden flex flex-col cursor-pointer transition-colors"
                        >
                          <div className="overflow-hidden border-b border-[#EBF2ED]">
                            <SafeImage
                              src={art.gambar}
                              alt={language === 'id' ? art.judulId : art.judulEn}
                              className="w-full aspect-[16/10] object-cover group-hover:scale-[1.02] transition-transform duration-300"
                            />
                          </div>
                          <div className="p-5 flex-1 flex flex-col justify-between gap-3">
                            <div className="space-y-2">
                              <div className="flex flex-wrap items-center gap-1.5 text-xs text-[#5D7567]">
                                <span className="font-semibold text-[#15803D]">
                                  {language === 'id' ? art.kategori : art.kategoriEn}
                                </span>
                                <span aria-hidden="true">·</span>
                                <span className="font-mono-num">{formatDateDDMMYYYY(art.tanggal)}</span>
                                <span aria-hidden="true">·</span>
                                <span>{art.lokasi}</span>
                              </div>
                              <h3 className="font-display text-base sm:text-lg font-bold text-[#0F2418] leading-snug group-hover:text-[#15803D] transition-colors">
                                {language === 'id' ? art.judulId : art.judulEn}
                              </h3>
                              <p className="text-xs sm:text-sm text-[#4A6355] leading-relaxed line-clamp-3">
                                {language === 'id' ? art.ringkasId : art.ringkasEn}
                              </p>
                            </div>
                            <div className="pt-3 border-t border-[#EBF2ED] flex items-center justify-between text-xs">
                              <span className="text-[#5D7567] truncate max-w-[65%]">
                                {art.penulis} · {language === 'id' ? art.waktuBacaId : art.waktuBacaEn}
                              </span>
                              <span className="font-semibold text-[#15803D] inline-flex items-center gap-1 shrink-0">
                                {language === 'id' ? 'Baca' : 'Read'}
                                <ArrowRight className="w-3.5 h-3.5" />
                              </span>
                            </div>
                          </div>
                        </article>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </section>
        )}

        {/* ==================== SUB HALAMAN ARTIKEL (NEWS ARTICLE READER) ==================== */}
        {activePage === 'artikel' && activeArticle && (
          <article className="w-full px-4 sm:px-8 lg:px-12 xl:px-16 py-8 sm:py-12 space-y-8">
              {/* News Breadcrumb & Back Navigation */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#DCE6DF] pb-4">
                <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-xs text-[#5D7567]">
                  <button
                    type="button"
                    onClick={() => navigateToPage('beranda')}
                    className="hover:text-[#15803D] font-medium"
                  >
                    {getPageLabel('beranda')}
                  </button>
                  <ChevronRight className="w-3.5 h-3.5" />
                  <button
                    type="button"
                    onClick={() => navigateToPage('artikel')}
                    className="hover:text-[#15803D] font-medium"
                  >
                    {getPageLabel('artikel')}
                  </button>
                  <ChevronRight className="w-3.5 h-3.5" />
                  <span className="font-semibold text-[#15803D]">
                    {language === 'id' ? activeArticle.kategori : activeArticle.kategoriEn}
                  </span>
                </nav>

                <button
                  type="button"
                  onClick={() => navigateToPage('artikel')}
                  className="min-h-[38px] px-3.5 rounded-xl border border-[#DCE6DF] bg-white hover:bg-[#EAF5EE] text-xs font-semibold text-[#0F2418] inline-flex items-center gap-1.5 transition-colors"
                >
                  <ArrowLeft className="w-3.5 h-3.5 text-[#15803D]" />
                  <span>{language === 'id' ? 'Semua Berita' : 'All Articles'}</span>
                </button>
              </div>

              {/* Article Headline & Editorial Byline */}
              <header className="max-w-4xl space-y-4">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#5D7567]">
                  <span className="font-bold text-[#15803D]">
                    {language === 'id' ? activeArticle.kategori : activeArticle.kategoriEn}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1 font-mono-num">
                    <Calendar className="w-3.5 h-3.5 text-[#15803D]" />
                    {formatDateDDMMYYYY(activeArticle.tanggal)}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-[#15803D]" />
                    {activeArticle.lokasi}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-[#15803D]" />
                    {language === 'id' ? activeArticle.waktuBacaId : activeArticle.waktuBacaEn}
                  </span>
                </div>

                <h1
                  className="font-display font-extrabold tracking-tight text-[#0F2418] leading-[1.15]"
                  style={{ fontSize: 'clamp(1.85rem, 3.2vw, 2.75rem)', textWrap: 'balance' }}
                >
                  {language === 'id' ? activeArticle.judulId : activeArticle.judulEn}
                </h1>

                <p className="text-base sm:text-lg text-[#2D4537] leading-relaxed">
                  {language === 'id' ? activeArticle.ringkasId : activeArticle.ringkasEn}
                </p>

                <div className="py-3 border-y border-[#DCE6DF] flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-full bg-[#EAF5EE] border border-[#DCE6DF] flex items-center justify-center">
                      <User className="w-4 h-4 text-[#15803D]" />
                    </div>
                    <div>
                      <div className="font-bold text-[#0F2418]">{activeArticle.penulis}</div>
                      <div className="text-[#5D7567]">
                        {language === 'id' ? activeArticle.jabatanPenulisId : activeArticle.jabatanPenulisEn} ·{' '}
                        {systemSettings.namaPerusahaan}
                      </div>
                    </div>
                  </div>
                  <div className="font-mono-num text-[#5D7567]">ID: {activeArticle.id}</div>
                </div>
              </header>

              {/* Featured Editorial Photo + Caption */}
              <figure className="space-y-2">
                <SafeImage
                  src={activeArticle.gambar}
                  alt={language === 'id' ? activeArticle.judulId : activeArticle.judulEn}
                  className="w-full max-h-[460px] object-cover rounded-2xl border border-[#DCE6DF]"
                />
                <figcaption className="text-xs italic text-[#5D7567]">
                  {language === 'id' ? activeArticle.captionGambarId : activeArticle.captionGambarEn}
                </figcaption>
              </figure>

              {/* Two-Column News Reading Body (8/12) + Sidebar Takeaways & Related News (4/12) */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start pt-2">
                <div className="lg:col-span-8 space-y-6 max-w-prose">
                  {(language === 'id' ? activeArticle.paragrafId : activeArticle.paragrafEn).map(
                    (para, idx) => (
                      <p
                        key={idx}
                        className={`text-[15.5px] sm:text-base text-[#1B3124] leading-[1.8] ${
                          idx === 0
                            ? 'first-letter:text-4xl first-letter:font-display first-letter:font-extrabold first-letter:text-[#15803D] first-letter:float-left first-letter:mr-2.5 first-letter:mt-1 first-letter:leading-none'
                            : ''
                        }`}
                      >
                        {para}
                      </p>
                    )
                  )}

                  {/* Editorial Pull Quote (Hairline top/bottom rules, no thick left bar) */}
                  <blockquote className="my-6 py-5 border-y border-[#DCE6DF] text-lg sm:text-xl font-display font-semibold italic text-[#0F2418] leading-relaxed">
                    “{language === 'id' ? activeArticle.kutipanId : activeArticle.kutipanEn}”
                  </blockquote>

                  {/* Bottom Article Navigation Actions */}
                  <div className="pt-4 border-t border-[#DCE6DF] flex flex-wrap items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => navigateToPage('artikel')}
                      className="min-h-[44px] px-4 rounded-xl border border-[#DCE6DF] bg-white hover:bg-[#EAF5EE] text-xs font-semibold text-[#0F2418] inline-flex items-center gap-2 transition-colors"
                    >
                      <ArrowLeft className="w-4 h-4 text-[#15803D]" />
                      <span>{language === 'id' ? 'Kembali ke Halaman Artikel' : 'Back to Articles'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={scrollToContactOnCurrentPage}
                      className="min-h-[44px] px-5 rounded-xl bg-[#163620] hover:bg-[#15803D] text-white text-xs font-semibold inline-flex items-center gap-2 transition-colors"
                    >
                      <span>{language === 'id' ? 'Konsultasi Topik Ini' : 'Consult on This Topic'}</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* News Margin Sidebar: Poin Lapangan + Berita Terkait */}
                <aside className="lg:col-span-4 space-y-6">
                  <div className="bg-white border border-[#DCE6DF] rounded-2xl p-5 space-y-3">
                    <h2 className="font-display text-sm font-bold text-[#0F2418] border-b border-[#EBF2ED] pb-2">
                      {language === 'id' ? 'Ringkasan Poin Lapangan' : 'Key Field Takeaways'}
                    </h2>
                    <ul className="space-y-2.5 text-xs sm:text-sm text-[#2D4537] leading-relaxed">
                      {(language === 'id' ? activeArticle.poinUtamaId : activeArticle.poinUtamaEn).map(
                        (point, i) => (
                          <li key={i} className="flex items-start gap-2">
                            <span className="font-mono-num font-bold text-[#15803D] shrink-0">
                              0{i + 1}.
                            </span>
                            <span>{point}</span>
                          </li>
                        )
                      )}
                    </ul>
                  </div>

                  <div className="bg-white border border-[#DCE6DF] rounded-2xl p-5 space-y-4">
                    <h2 className="font-display text-sm font-bold text-[#0F2418] border-b border-[#EBF2ED] pb-2">
                      {language === 'id' ? 'Berita Agronomi Lainnya' : 'More Agronomy News'}
                    </h2>
                    <div className="divide-y divide-[#EBF2ED]">
                      {ARTICLES_DATA.filter((item) => item.slug !== activeArticle.slug).map((related) => (
                        <button
                          key={related.id}
                          type="button"
                          onClick={() => navigateToArticleDetail(related)}
                          className="w-full py-3 first:pt-0 last:pb-0 text-left flex items-start gap-3 group"
                        >
                          <SafeImage
                            src={related.gambar}
                            alt={language === 'id' ? related.judulId : related.judulEn}
                            className="w-16 h-14 rounded-lg object-cover border border-[#DCE6DF] shrink-0"
                          />
                          <div className="min-w-0 space-y-1">
                            <div className="text-[11px] text-[#5D7567] font-mono-num">
                              <span className="font-semibold text-[#15803D]">
                                {language === 'id' ? related.kategori : related.kategoriEn}
                              </span>{' '}
                              · {formatDateDDMMYYYY(related.tanggal)}
                            </div>
                            <div className="text-xs font-bold text-[#0F2418] group-hover:text-[#15803D] leading-snug line-clamp-2 transition-colors">
                              {language === 'id' ? related.judulId : related.judulEn}
                            </div>
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                </aside>
              </div>
            </article>
        )}

        {/* ==================== PAGE 6: TENTANG KAMI ==================== */}
        {activePage === 'tentang_kami' && (
          <>
            <section className="w-full px-4 sm:px-8 lg:px-12 xl:px-16 py-10 sm:py-14 space-y-10">
              {/* Company Profile Header */}
              <div className="bg-white border border-[#DCE6DF] rounded-2xl p-6 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                <div className="lg:col-span-7 space-y-4">
                  <p className="text-xs font-semibold text-[#15803D] flex items-center gap-1.5">
                    <Award className="w-3.5 h-3.5" />
                    <span>{language === 'id' ? 'PROFIL PERUSAHAAN' : 'COMPANY PROFILE'}</span>
                  </p>
                  <h1 className="font-display text-2xl sm:text-4xl font-bold text-[#0F2418]">
                    {systemSettings.namaPerusahaan}
                  </h1>
                  <p className="text-sm sm:text-base text-[#4A6355] leading-relaxed">
                    {language === 'id'
                      ? `${systemSettings.namaPerusahaan} adalah jasa konsultasi dan pendampingan pertanian yang berfokus pada komoditas bawang merah. Nama kami diambil dari pendiri kami, Firman Abadi; secara harfiah "firman" berarti petunjuk—harapan kami petani selalu memperoleh petunjuk dan solusi nyata dalam bertani.`
                      : `${systemSettings.namaPerusahaan} is an agricultural mentoring consultancy specializing in shallots. Named after founder Firman Abadi—where "firman" literally means guidance—we aim to give growers clear, practical guidance from planting through harvest.`}
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                    <div className="rounded-xl bg-[#F7FAF8] border border-[#DCE6DF] px-4 py-3">
                      <div className="text-[11px] text-[#5D7567]">
                        {language === 'id' ? 'Pendiri' : 'Founder'}
                      </div>
                      <div className="text-sm font-bold text-[#0F2418]">Firman Abadi</div>
                    </div>
                    <div className="rounded-xl bg-[#F7FAF8] border border-[#DCE6DF] px-4 py-3">
                      <div className="text-[11px] text-[#5D7567]">
                        {language === 'id' ? 'Tahun Berdiri' : 'Established'}
                      </div>
                      <div className="font-mono-num text-sm font-bold text-[#0F2418]">2024</div>
                    </div>
                    <div className="rounded-xl bg-[#F7FAF8] border border-[#DCE6DF] px-4 py-3">
                      <div className="text-[11px] text-[#5D7567]">
                        {language === 'id' ? 'Fokus Komoditas' : 'Core Crop'}
                      </div>
                      <div className="text-sm font-bold text-[#15803D]">
                        {language === 'id' ? 'Bawang Merah' : 'Shallots'}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-4 pt-1 text-xs text-[#2D4537]">
                    <span className="flex items-center gap-1.5">
                      <MapPin className="w-4 h-4 text-[#15803D]" />
                      {systemSettings.alamat}
                    </span>
                    <span className="flex items-center gap-1.5 font-mono-num">
                      <MessageCircle className="w-4 h-4 text-[#15803D]" />
                      {systemSettings.whatsapp}
                    </span>
                  </div>
                </div>

                <div className="lg:col-span-5 space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="rounded-xl bg-[#F7FAF8] border border-[#DCE6DF] p-5">
                      <div className="font-mono-num text-3xl font-bold text-[#15803D]">
                        {formatNumber(db.clients.length)}
                      </div>
                      <div className="text-xs text-[#4A6355] mt-1">
                        {language === 'id' ? 'Mitra Lahan Didampingi' : 'Partner Farms Mentored'}
                      </div>
                    </div>
                    <div className="rounded-xl bg-[#F7FAF8] border border-[#DCE6DF] p-5">
                      <div className="font-mono-num text-3xl font-bold text-[#15803D]">
                        {formatNumber(db.suppliers.length)}
                      </div>
                      <div className="text-xs text-[#4A6355] mt-1">
                        {language === 'id' ? 'Jaringan Supplier & Agen' : 'Supplier & Agent Network'}
                      </div>
                    </div>
                  </div>
                  <div className="rounded-xl bg-[#163620] text-white p-5 space-y-1.5">
                    <div className="text-[11px] font-semibold text-[#86EFAC]">
                      {language === 'id' ? 'SLOGAN KAMI' : 'OUR PROMISE'}
                    </div>
                    <div className="font-display text-sm sm:text-base font-bold">
                      {language === 'id'
                        ? '“Dari Tanam, Kami Dampingi. Sampai Panen, Kami Kawal.”'
                        : '“From Planting We Mentor. Until Harvest We Guard.”'}
                    </div>
                    <div className="text-xs text-white/80">
                      {language === 'id'
                        ? 'Konsultasi - Eksekusi - Panen · Diskusi - Eksekusi - Pulih'
                        : 'Consult - Execute - Harvest · Discuss - Execute - Recover'}
                    </div>
                  </div>
                </div>
              </div>

              {/* Mengapa Harus Memakai Jasa Kami? */}
              <div className="bg-white border border-[#DCE6DF] rounded-2xl p-6 sm:p-10 space-y-6">
                <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-[#EBF2ED] pb-5">
                  <div className="space-y-1.5 max-w-2xl">
                    <p className="text-xs font-semibold text-[#15803D] flex items-center gap-1.5">
                      <ShieldCheck className="w-4 h-4" />
                      <span>{language === 'id' ? 'KEUNGGULAN LAYANAN' : 'OUR ADVANTAGES'}</span>
                    </p>
                    <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0F2418]">
                      {language === 'id'
                        ? 'Mengapa Harus Memakai Jasa Kami?'
                        : 'Why Choose Our Services?'}
                    </h2>
                    <p className="text-xs sm:text-sm text-[#4A6355]">
                      {language === 'id'
                        ? 'Anda fokus mengelola usaha tani, kami membantu mengawal proses budidayanya secara terukur.'
                        : 'Focus on running your farm business while we guide the cultivation cycle end-to-end.'}
                    </p>
                  </div>

                  <div className="text-xs font-semibold text-[#15803D] bg-[#EAF5EE] border border-[#DCE6DF] rounded-xl px-4 py-2.5 shrink-0">
                    {language === 'id'
                      ? 'Analisis → Rekomendasi → Pendampingan → Monitoring → Evaluasi → Panen'
                      : 'Analysis → Recommendation → Mentoring → Monitoring → Evaluation → Harvest'}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  {WHY_CHOOSE_US_ITEMS.map((item, idx) => (
                    <div
                      key={idx}
                      className="rounded-xl bg-[#F7FAF8] border border-[#DCE6DF] p-5 space-y-2"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono-num text-xs font-bold text-[#15803D]">
                          0{idx + 1}
                        </span>
                        <CheckCircle2 className="w-4 h-4 text-[#15803D]" />
                      </div>
                      <h3 className="font-display text-sm sm:text-base font-bold text-[#0F2418]">
                        {language === 'id' ? item.titleId : item.titleEn}
                      </h3>
                      <p className="text-xs text-[#4A6355] leading-relaxed">
                        {language === 'id' ? item.valueId : item.valueEn}
                      </p>
                    </div>
                  ))}
                  <div className="rounded-xl bg-[#EEF4EF] border border-[#DCE6DF] p-5 flex flex-col justify-between gap-3">
                    <div className="space-y-1.5">
                      <span className="font-mono-num text-xs font-bold text-[#15803D]">
                        {language === 'id' ? 'MULAI SEKARANG' : 'GET STARTED'}
                      </span>
                      <h3 className="font-display text-sm sm:text-base font-bold text-[#0F2418]">
                        {language === 'id'
                          ? 'Konsultasi - Eksekusi - Panen'
                          : 'Consult - Execute - Harvest'}
                      </h3>
                      <p className="text-xs text-[#4A6355] leading-relaxed">
                        {language === 'id'
                          ? 'Siap mulai pendampingan atau pemulihan tanaman kerdil?'
                          : 'Ready to start mentoring or crop recovery?'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={onOpenClientSignup}
                      className="min-h-[40px] px-4 rounded-xl bg-[#163620] hover:bg-[#15803D] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <span>{language === 'id' ? 'Konsultasi Sekarang' : 'Consult Now'}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Visi, Misi & Target Klien */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-7 bg-white border border-[#DCE6DF] rounded-2xl p-6 sm:p-8 space-y-5">
                  <div className="space-y-2">
                    <p className="text-xs font-semibold text-[#15803D] flex items-center gap-1.5">
                      <Target className="w-4 h-4" />
                      <span>{language === 'id' ? 'VISI & MISI' : 'VISION & MISSION'}</span>
                    </p>
                    <h2 className="font-display text-xl font-bold text-[#0F2418]">
                      {language === 'id' ? 'Visi Perusahaan' : 'Our Vision'}
                    </h2>
                    <p className="text-sm text-[#2D4537] leading-relaxed bg-[#F7FAF8] border border-[#DCE6DF] rounded-xl p-4">
                      {language === 'id'
                        ? 'Menjadi partner terpercaya bagi petani dalam meningkatkan produktivitas dan efisiensi usaha pertanian melalui pendampingan berbasis analisis dan solusi yang praktis.'
                        : 'To be the trusted partner for farmers in lifting agricultural productivity and efficiency through analysis-driven mentoring and practical solutions.'}
                    </p>
                  </div>

                  <div className="space-y-2.5">
                    <h3 className="font-display text-base font-bold text-[#0F2418]">
                      {language === 'id' ? 'Misi Kami' : 'Our Mission'}
                    </h3>
                    <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs text-[#4A6355]">
                      {MISSION_ITEMS.map((m, idx) => (
                        <li
                          key={idx}
                          className="flex items-start gap-2 rounded-xl bg-[#F7FAF8] border border-[#EBF2ED] p-3"
                        >
                          <span className="font-mono-num font-bold text-[#15803D] shrink-0">
                            0{idx + 1}.
                          </span>
                          <span>{language === 'id' ? m.id : m.en}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="lg:col-span-5 bg-white border border-[#DCE6DF] rounded-2xl p-6 sm:p-8 space-y-5 flex flex-col justify-between">
                  <div className="space-y-3">
                    <p className="text-xs font-semibold text-[#15803D] flex items-center gap-1.5">
                      <Users className="w-4 h-4" />
                      <span>{language === 'id' ? 'SEGMEN MITRA' : 'TARGET CLIENTS'}</span>
                    </p>
                    <h2 className="font-display text-xl font-bold text-[#0F2418]">
                      {language === 'id' ? 'Target Klien Layanan' : 'Who We Serve'}
                    </h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2">
                      {CLIENT_TARGET_SEGMENTS.map((seg, i) => (
                        <div
                          key={i}
                          className="flex items-center gap-2.5 rounded-xl bg-[#F7FAF8] border border-[#DCE6DF] px-3.5 py-2.5 text-xs sm:text-sm font-medium text-[#0F2418]"
                        >
                          <CheckCircle2 className="w-4 h-4 text-[#15803D] shrink-0" />
                          <span>{language === 'id' ? seg.id : seg.en}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={onOpenClientSignup}
                    className="w-full min-h-[44px] px-5 rounded-xl bg-[#163620] hover:bg-[#15803D] text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
                  >
                    <span>{language === 'id' ? 'Daftar Sebagai Mitra Client' : 'Register as Client Partner'}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="space-y-4">
                <h2 className="font-display text-xl font-bold text-[#0F2418]">
                  {language === 'id' ? 'Portofolio Hasil Kerja Sama' : 'Partnership Portfolio'}
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                  {portfolioItems.map((pf) => (
                    <div
                      key={pf.mitra}
                      className="bg-white border border-[#DCE6DF] rounded-2xl overflow-hidden flex flex-col"
                    >
                      <SafeImage
                        src={pf.gambar}
                        alt={pf.mitra}
                        className="w-full h-44 object-cover border-b border-[#EBF2ED]"
                      />
                      <div className="p-5 space-y-1.5">
                        <div className="flex items-center justify-between text-xs text-[#15803D] font-semibold">
                          <span>{pf.program}</span>
                          <span className="font-mono-num text-[#5D7567]">{pf.luas}</span>
                        </div>
                        <h3 className="font-display text-base font-bold text-[#0F2418]">{pf.mitra}</h3>
                        <p className="text-xs text-[#5D7567]">{pf.lokasi}</p>
                        <p className="text-xs font-semibold text-[#0F2418] pt-1">{pf.capaian}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </section>
            {renderConsultationSection()}
          </>
        )}
      </main>

      {/* Company Details Footer (Beranda, Layanan, Tentang Kami only) */}
      {showConsultationAndFooter && (
        <footer className="border-t border-[#DCE6DF] bg-white py-8 px-4 sm:px-8 lg:px-12 xl:px-16">
          <div className="w-full space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
              <div className="md:col-span-5 space-y-2.5">
                <div className="flex items-center gap-2.5">
                  <SafeImage
                    src={systemSettings.logoPerusahaan}
                    alt={systemSettings.namaPerusahaan}
                    className="w-8 h-8 rounded-lg object-cover border border-[#DCE6DF] shrink-0"
                  />
                  <span className="font-display font-bold text-base text-[#0F2418]">
                    {systemSettings.namaPerusahaan}
                  </span>
                </div>
                <p className="text-xs text-[#4A6355] leading-relaxed max-w-md">
                  {language === 'id'
                    ? 'Konsultan agronomi & pendampingan budidaya terukur dari pembenahan lahan hingga panen.'
                    : 'Agronomic consultancy & measured crop mentoring from soil recovery to harvest.'}
                </p>
              </div>

              <div className="md:col-span-3 space-y-2 text-xs text-[#4A6355]">
                <p className="font-bold text-[#0F2418]">
                  {language === 'id' ? 'Halaman' : 'Pages'}
                </p>
                <div className="grid grid-cols-2 gap-x-4 gap-y-1.5">
                  {(
                    [
                      'beranda',
                      'pendampingan',
                      'pemulihan',
                      'produk',
                      'artikel',
                      'tentang_kami',
                    ] as WebsitePageKey[]
                  ).map((key) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => navigateToPage(key)}
                      className="text-left hover:text-[#15803D] hover:underline"
                    >
                      {getPageLabel(key)}
                    </button>
                  ))}
                </div>
              </div>

              <div className="md:col-span-4 space-y-2 text-xs text-[#4A6355]">
                <p className="font-bold text-[#0F2418]">
                  {language === 'id' ? 'Kontak & Kantor' : 'Contact & Office'}
                </p>
                <div className="flex items-start gap-2">
                  <MapPin className="w-3.5 h-3.5 text-[#15803D] shrink-0 mt-0.5" />
                  <span>{systemSettings.alamat}</span>
                </div>
                <div className="flex items-center gap-2 font-mono-num">
                  <MessageCircle className="w-3.5 h-3.5 text-[#15803D] shrink-0" />
                  <a
                    href={buildWhatsAppUrl(
                      systemSettings.whatsapp,
                      `Halo ${systemSettings.namaPerusahaan}, saya ingin konsultasi lahan.`
                    )}
                    target="_blank"
                    rel="noreferrer"
                    className="hover:text-[#15803D] hover:underline"
                  >
                    WhatsApp: {systemSettings.whatsapp}
                  </a>
                </div>
                <div className="flex items-center gap-2">
                  <Mail className="w-3.5 h-3.5 text-[#15803D] shrink-0" />
                  <span>{systemSettings.email}</span>
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-[#EBF2ED] flex flex-wrap items-center gap-1.5 text-xs text-[#5D7567]">
              <span>© 2026 {systemSettings.namaPerusahaan}</span>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={onOpenAdminAuth}
                className="font-normal text-[#5D7567] underline underline-offset-2 hover:text-[#15803D] transition-colors"
              >
                Admin
              </button>
            </div>
          </div>
        </footer>
      )}
    </div>
  );
};
