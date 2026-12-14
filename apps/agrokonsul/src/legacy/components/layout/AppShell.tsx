import React, { useRef, useState } from 'react';
import {
  ArrowRight,
  BarChart3,
  Briefcase,
  ChevronDown,
  ClipboardCheck,
  Database,
  FileText,
  Globe,
  LayoutDashboard,
  Lock,
  LogOut,
  Menu,
  Settings,
  Sprout,
  UserCog,
  Users,
  Wallet,
} from 'lucide-react';
import { MENU_LABELS, t } from '../../i18n/translations';
import { Language, MenuKey, SystemSettings, UserAccount } from '../../types/agro';
import { SafeImage, useClickOutside } from '../ui/Controls';

interface AppShellProps {
  activeMenu: MenuKey;
  onSelectMenu: (menu: MenuKey) => void;
  currentUser: UserAccount;
  systemSettings: SystemSettings;
  language: Language;
  onChangeLanguage: (lang: Language) => void;
  onSignOut: () => void;
  onOpenWebsite: () => void;
  children: React.ReactNode;
}

export const AppShell: React.FC<AppShellProps> = ({
  activeMenu,
  onSelectMenu,
  currentUser,
  systemSettings,
  language,
  onChangeLanguage,
  onSignOut,
  onOpenWebsite,
  children,
}) => {
  const [navOpen, setNavOpen] = useState(false);
  const [userOpen, setUserOpen] = useState(false);
  const [mitraOpen, setMitraOpen] = useState(true);

  const navRef = useRef<HTMLDivElement>(null);
  const userRef = useRef<HTMLDivElement>(null);

  useClickOutside(navRef, navOpen, () => setNavOpen(false));
  useClickOutside(userRef, userOpen, () => setUserOpen(false));

  const isManagerOrOwner = currentUser.role === 'manager' || currentUser.role === 'owner';

  const canAccess = (key: MenuKey): boolean => {
    if (
      (key === 'pengaturan_bisnis' ||
        key === 'pengaturan_sistem' ||
        key === 'pengaturan_akses') &&
      !isManagerOrOwner
    ) {
      return false;
    }
    if (currentUser.role === 'owner') return true;
    return currentUser.izinMenu.includes(key);
  };

  const mitraSubNavItems: { key: MenuKey }[] = [
    { key: 'mitra_client' },
    { key: 'mitra_supplier' },
    { key: 'mitra_affiliate' },
  ];

  const visibleMitraSubItems = mitraSubNavItems.filter((item) => canAccess(item.key));
  const isMitraActive =
    activeMenu === 'mitra_client' ||
    activeMenu === 'mitra_supplier' ||
    activeMenu === 'mitra_affiliate';

  const mainNavItems: { key: MenuKey; icon: React.ReactNode }[] = [
    { key: 'layanan', icon: <Sprout className="w-4 h-4" /> },
    { key: 'progress', icon: <ClipboardCheck className="w-4 h-4" /> },
    { key: 'office', icon: <FileText className="w-4 h-4" /> },
    { key: 'finance', icon: <Wallet className="w-4 h-4" /> },
    { key: 'laporan', icon: <BarChart3 className="w-4 h-4" /> },
    { key: 'database', icon: <Database className="w-4 h-4" /> },
  ];

  const settingsNavItems: { key: MenuKey; icon: React.ReactNode }[] = [
    { key: 'pengaturan_akun', icon: <UserCog className="w-4 h-4" /> },
    { key: 'pengaturan_bisnis', icon: <Briefcase className="w-4 h-4" /> },
    { key: 'pengaturan_sistem', icon: <Settings className="w-4 h-4" /> },
    { key: 'pengaturan_akses', icon: <Lock className="w-4 h-4" /> },
  ];

  const navigate = (key: MenuKey) => {
    onSelectMenu(key);
    setNavOpen(false);
    setUserOpen(false);
  };

  return (
    <div className="min-h-screen bg-[#F7FAF8] text-[#0F2418] flex flex-col lg:pl-64 pt-14 print:pl-0 print:pt-0">
      {/* PC / Laptop Left Dark Forest Green Sidebar (lg+ only) */}
      <aside className="hidden lg:flex lg:flex-col lg:fixed lg:inset-y-0 lg:left-0 lg:w-64 bg-[#122D1C] text-white z-40 no-print border-r border-[#0E2416]">
        {/* Brand Header */}
        <button
          type="button"
          onClick={() => navigate('dashboard')}
          className="h-14 px-5 flex items-center gap-2.5 border-b border-white/10 text-left shrink-0"
        >
          <SafeImage
            src={systemSettings.logoPerusahaan}
            alt={systemSettings.namaPerusahaan}
            className="w-8 h-8 rounded-lg object-cover border border-white/20 shrink-0"
          />
          <span className="font-display font-bold text-base tracking-tight text-white truncate">
            {systemSettings.namaPerusahaan || 'Farm with Firman'}
          </span>
        </button>

        {/* Sidebar Navigation List */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {canAccess('dashboard') && (
            <button
              type="button"
              onClick={() => navigate('dashboard')}
              className={`w-full min-h-[42px] px-3.5 rounded-xl text-sm font-medium flex items-center gap-3 transition-colors ${
                activeMenu === 'dashboard'
                  ? 'bg-[#1B7A43] text-white font-semibold'
                  : 'text-white/75 hover:bg-white/10 hover:text-white'
              }`}
            >
              <LayoutDashboard className="w-4 h-4" />
              <span className="truncate">{MENU_LABELS.dashboard[language]}</span>
            </button>
          )}

          {visibleMitraSubItems.length > 0 && (
            <div className="space-y-0.5">
              <button
                type="button"
                onClick={() => setMitraOpen((prev) => !prev)}
                className={`w-full min-h-[42px] px-3.5 rounded-xl text-sm font-medium flex items-center justify-between gap-2 transition-colors ${
                  isMitraActive
                    ? 'bg-white/10 text-white font-semibold'
                    : 'text-white/75 hover:bg-white/10 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-3 min-w-0">
                  <Users className="w-4 h-4 shrink-0" />
                  <span className="truncate">{t(language, 'mitra')}</span>
                </span>
                <ChevronDown
                  className={`w-4 h-4 shrink-0 text-white/60 transition-transform ${
                    mitraOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {mitraOpen && (
                <div className="space-y-0.5 pt-0.5">
                  {visibleMitraSubItems.map((sub) => {
                    const subActive = activeMenu === sub.key;
                    return (
                      <button
                        key={sub.key}
                        type="button"
                        onClick={() => navigate(sub.key)}
                        className={`w-full min-h-[38px] pl-10 pr-3.5 rounded-xl text-sm font-medium flex items-center transition-colors ${
                          subActive
                            ? 'bg-[#1B7A43] text-white font-semibold'
                            : 'text-white/70 hover:bg-white/10 hover:text-white'
                        }`}
                      >
                        <span className="truncate">{MENU_LABELS[sub.key][language]}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {mainNavItems
            .filter((item) => canAccess(item.key))
            .map((item) => {
              const active = activeMenu === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => navigate(item.key)}
                  className={`w-full min-h-[42px] px-3.5 rounded-xl text-sm font-medium flex items-center gap-3 transition-colors ${
                    active
                      ? 'bg-[#1B7A43] text-white font-semibold'
                      : 'text-white/75 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  {item.icon}
                  <span className="truncate">{MENU_LABELS[item.key][language]}</span>
                </button>
              );
            })}

          <div className="my-3 border-t border-white/10" />

          {settingsNavItems
            .filter((item) => canAccess(item.key))
            .map((item) => {
              const active = activeMenu === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => navigate(item.key)}
                  className={`w-full min-h-[42px] px-3.5 rounded-xl text-sm font-medium flex items-center gap-3 transition-colors ${
                    active
                      ? 'bg-[#1B7A43] text-white font-semibold'
                      : 'text-white/75 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  {item.icon}
                  <span className="truncate">{MENU_LABELS[item.key][language]}</span>
                </button>
              );
            })}
        </nav>

        {/* Bottom Atmospheric Feature Card (Matches Attachment) */}
        <div className="p-3 shrink-0">
          <button
            type="button"
            onClick={onOpenWebsite}
            className="w-full relative rounded-2xl overflow-hidden border border-white/15 text-left group"
          >
            <SafeImage
              src="/src/assets/images/hero_agrokonsul_field_1796988119709.jpg"
              alt={systemSettings.namaPerusahaan}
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

      {/* Fixed Top Header: Mobile 3-Zone | PC/Laptop Clean Section Context & User Profile */}
      <header className="fixed top-0 left-0 lg:left-64 right-0 z-40 h-14 bg-white/95 backdrop-blur-md border-b border-[#DCE6DF] no-print">
        <div className="w-full h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-3">
          {/* Mobile Zone 1: Navigation Dropdown (Hidden on lg+) */}
          <div ref={navRef} className="relative shrink-0 lg:hidden">
            <button
              type="button"
              onClick={() => {
                setNavOpen((p) => !p);
                setUserOpen(false);
              }}
              aria-label="Navigation Menu"
              className="min-h-[44px] min-w-[44px] px-2.5 rounded-xl hover:bg-[#F0F5F1] flex items-center gap-2 text-[#0F2418] transition-colors"
            >
              <Menu className="w-5 h-5 text-[#15803D]" />
              <span className="hidden sm:inline text-sm font-medium whitespace-nowrap">
                {MENU_LABELS[activeMenu][language]}
              </span>
              <ChevronDown className={`hidden sm:inline w-4 h-4 text-[#5D7567] transition-transform ${navOpen ? 'rotate-180' : ''}`} />
            </button>

            {navOpen && (
              <nav className="absolute left-0 mt-2 w-64 max-h-[80vh] overflow-y-auto rounded-2xl bg-white border border-[#DCE6DF] shadow-xl p-2 z-50">
                <div className="space-y-0.5">
                  {canAccess('dashboard') && (
                    <button
                      type="button"
                      onClick={() => navigate('dashboard')}
                      className={`w-full min-h-[44px] px-3 py-2 rounded-xl text-sm font-medium flex items-center gap-3 transition-colors ${
                        activeMenu === 'dashboard'
                          ? 'bg-[#15803D] text-white'
                          : 'text-[#0F2418] hover:bg-[#F0F5F1]'
                      }`}
                    >
                      <LayoutDashboard className="w-4 h-4" />
                      <span className="truncate">{MENU_LABELS.dashboard[language]}</span>
                    </button>
                  )}

                  {visibleMitraSubItems.length > 0 && (
                    <div className="pt-1 pb-0.5 space-y-0.5">
                      <div className="px-3 py-1 text-xs font-semibold text-[#5D7567] flex items-center gap-2">
                        <Users className="w-3.5 h-3.5 text-[#15803D]" />
                        <span>{t(language, 'mitra')}</span>
                      </div>
                      {visibleMitraSubItems.map((sub) => {
                        const subActive = activeMenu === sub.key;
                        return (
                          <button
                            key={sub.key}
                            type="button"
                            onClick={() => navigate(sub.key)}
                            className={`w-full min-h-[40px] pl-8 pr-3 py-1.5 rounded-xl text-sm font-medium flex items-center transition-colors ${
                              subActive
                                ? 'bg-[#15803D] text-white'
                                : 'text-[#0F2418] hover:bg-[#F0F5F1]'
                            }`}
                          >
                            <span className="truncate">{MENU_LABELS[sub.key][language]}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {mainNavItems
                    .filter((item) => canAccess(item.key))
                    .map((item) => {
                      const active = activeMenu === item.key;
                      return (
                        <button
                          key={item.key}
                          type="button"
                          onClick={() => navigate(item.key)}
                          className={`w-full min-h-[44px] px-3 py-2 rounded-xl text-sm font-medium flex items-center gap-3 transition-colors ${
                            active
                              ? 'bg-[#15803D] text-white'
                              : 'text-[#0F2418] hover:bg-[#F0F5F1]'
                          }`}
                        >
                          {item.icon}
                          <span className="truncate">{MENU_LABELS[item.key][language]}</span>
                        </button>
                      );
                    })}
                </div>

                <div className="my-2 border-t border-[#EBF2ED]" />

                <div className="space-y-0.5">
                  {settingsNavItems
                    .filter((item) => canAccess(item.key))
                    .map((item) => {
                      const active = activeMenu === item.key;
                      return (
                        <button
                          key={item.key}
                          type="button"
                          onClick={() => navigate(item.key)}
                          className={`w-full min-h-[44px] px-3 py-2 rounded-xl text-sm font-medium flex items-center gap-3 transition-colors ${
                            active
                              ? 'bg-[#15803D] text-white'
                              : 'text-[#0F2418] hover:bg-[#F0F5F1]'
                          }`}
                        >
                          {item.icon}
                          <span className="truncate">{MENU_LABELS[item.key][language]}</span>
                        </button>
                      );
                    })}
                </div>

                <div className="my-2 border-t border-[#EBF2ED]" />
                <button
                  type="button"
                  onClick={() => {
                    setNavOpen(false);
                    onOpenWebsite();
                  }}
                  className="w-full min-h-[44px] px-3 py-2 rounded-xl text-sm font-medium text-[#4A6355] hover:bg-[#F0F5F1] flex items-center gap-3"
                >
                  <Globe className="w-4 h-4" />
                  <span className="truncate">{t(language, 'navWebsite')}</span>
                </button>
              </nav>
            )}
          </div>

          {/* Mobile Zone 2: Company Logo & Name (Hidden on lg+ since sidebar holds brand) */}
          <button
            type="button"
            onClick={() => navigate('dashboard')}
            className="flex lg:hidden items-center gap-2.5 min-w-0 max-w-[55%] sm:max-w-xs"
          >
            <SafeImage
              src={systemSettings.logoPerusahaan}
              alt={systemSettings.namaPerusahaan}
              className="w-8 h-8 rounded-lg object-cover border border-[#DCE6DF] shrink-0"
            />
            <span className="font-display font-bold text-base sm:text-lg tracking-tight text-[#0F2418] truncate whitespace-nowrap">
              {systemSettings.namaPerusahaan || 'Farm with Firman'}
            </span>
          </button>

          {/* PC/Laptop Left: Active Menu Label */}
          <div className="hidden lg:flex items-center gap-2 min-w-0">
            <span className="font-display text-base font-bold text-[#0F2418] truncate">
              {isMitraActive
                ? `${t(language, 'mitra')} · ${MENU_LABELS[activeMenu][language]}`
                : MENU_LABELS[activeMenu][language]}
            </span>
          </div>

          {/* Zone 3: User Navigation */}
          <div ref={userRef} className="relative shrink-0">
            <button
              type="button"
              onClick={() => {
                setUserOpen((p) => !p);
                setNavOpen(false);
              }}
              className="min-h-[44px] px-2 rounded-xl hover:bg-[#F0F5F1] flex items-center gap-2 transition-colors"
            >
              <SafeImage
                src={currentUser.fotoProfil}
                alt={currentUser.nama}
                className="w-8 h-8 rounded-full object-cover border border-[#DCE6DF] shrink-0"
              />
              <div className="hidden md:flex flex-col items-start leading-tight">
                <span className="text-xs font-semibold text-[#0F2418] whitespace-nowrap max-w-[130px] truncate">
                  {currentUser.nama}
                </span>
                <span className="text-[11px] text-[#5D7567] capitalize">
                  {currentUser.role}
                </span>
              </div>
              <ChevronDown className={`w-4 h-4 text-[#5D7567] transition-transform ${userOpen ? 'rotate-180' : ''}`} />
            </button>

            {userOpen && (
              <div className="absolute right-0 mt-2 w-60 rounded-2xl bg-white border border-[#DCE6DF] shadow-xl p-2 z-50">
                <div className="px-3 py-2 border-b border-[#EBF2ED] mb-1">
                  <p className="text-sm font-semibold text-[#0F2418] truncate">{currentUser.nama}</p>
                  <p className="text-xs text-[#5D7567] capitalize">
                    {currentUser.role} · {currentUser.username}
                  </p>
                </div>

                {/* Language Toggle ID / EN */}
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

                <button
                  type="button"
                  onClick={() => navigate('pengaturan_akun')}
                  className="w-full min-h-[42px] px-3 py-2 rounded-xl text-sm font-medium text-[#0F2418] hover:bg-[#F0F5F1] flex items-center gap-2.5"
                >
                  <UserCog className="w-4 h-4 text-[#15803D]" />
                  <span>{MENU_LABELS.pengaturan_akun[language]}</span>
                </button>

                {isManagerOrOwner && (
                  <>
                    <button
                      type="button"
                      onClick={() => navigate('pengaturan_bisnis')}
                      className="w-full min-h-[42px] px-3 py-2 rounded-xl text-sm font-medium text-[#0F2418] hover:bg-[#F0F5F1] flex items-center gap-2.5"
                    >
                      <Briefcase className="w-4 h-4 text-[#15803D]" />
                      <span>{MENU_LABELS.pengaturan_bisnis[language]}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => navigate('pengaturan_sistem')}
                      className="w-full min-h-[42px] px-3 py-2 rounded-xl text-sm font-medium text-[#0F2418] hover:bg-[#F0F5F1] flex items-center gap-2.5"
                    >
                      <Settings className="w-4 h-4 text-[#15803D]" />
                      <span>{MENU_LABELS.pengaturan_sistem[language]}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => navigate('pengaturan_akses')}
                      className="w-full min-h-[42px] px-3 py-2 rounded-xl text-sm font-medium text-[#0F2418] hover:bg-[#F0F5F1] flex items-center gap-2.5"
                    >
                      <Lock className="w-4 h-4 text-[#15803D]" />
                      <span>{MENU_LABELS.pengaturan_akses[language]}</span>
                    </button>
                  </>
                )}

                <div className="my-1 border-t border-[#EBF2ED]" />

                <button
                  type="button"
                  onClick={() => {
                    setUserOpen(false);
                    onSignOut();
                  }}
                  className="w-full min-h-[42px] px-3 py-2 rounded-xl text-sm font-medium text-[#DC2626] hover:bg-red-50 flex items-center gap-2.5"
                >
                  <LogOut className="w-4 h-4" />
                  <span>{t(language, 'signOut')}</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="flex-1 w-full px-4 sm:px-6 lg:px-8 py-5 sm:py-6">
        {children}
      </main>
    </div>
  );
};
