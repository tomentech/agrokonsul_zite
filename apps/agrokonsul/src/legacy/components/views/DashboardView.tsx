import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Calendar,
  ClipboardCheck,
  Droplets,
  Package,
  Sprout,
  Store,
  Users,
  Wallet,
} from 'lucide-react';
import { t } from '../../i18n/translations';
import { AppDatabaseState, Language, MenuKey } from '../../types/agro';
import {
  formatCurrency,
  formatDateDDMMYYYY,
  formatNumber,
  getTodayIsoGMT7,
} from '../../utils/formatters';
import { SafeImage, SearchableFilterDropdown } from '../ui/Controls';

interface DashboardViewProps {
  db: AppDatabaseState;
  language: Language;
  onNavigate: (menu: MenuKey) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  db,
  language,
  onNavigate,
}) => {
  const [period, setPeriod] = useState<'all' | 'month' | '30d' | 'year'>('all');

  const todayIso = getTodayIsoGMT7();
  const [curYear, curMonth] = todayIso.split('-');

  const matchesPeriod = (dateStr?: string) => {
    if (period === 'all' || !dateStr) return true;
    if (period === 'year') return dateStr.startsWith(curYear);
    if (period === 'month') return dateStr.startsWith(`${curYear}-${curMonth}`);
    if (period === '30d') {
      const target = new Date(dateStr).getTime();
      const now = new Date(todayIso).getTime();
      const diffDays = (now - target) / (1000 * 60 * 60 * 24);
      return diffDays >= 0 && diffDays <= 30;
    }
    return true;
  };

  const metrics = useMemo(() => {
    const activeClients = db.clients.filter((c) => matchesPeriod(c.tanggalDaftar));
    const filteredIn = db.transactionsIn.filter((tx) => matchesPeriod(tx.tanggal));
    const filteredOut = db.transactionsOut.filter((tx) => matchesPeriod(tx.tanggal));
    const filteredServices = db.services.filter((s) => matchesPeriod(s.tanggalDibuat));

    const totalIn = filteredIn.reduce((sum, tx) => sum + tx.nominalMasuk, 0);
    const totalOut = filteredOut.reduce((sum, tx) => sum + tx.nominalKeluar, 0);
    const saldoKas = totalIn - totalOut;
    const totalPiutang = filteredServices.reduce((sum, s) => sum + s.sisaPiutang, 0);
    const totalBiaya = filteredServices.reduce((sum, s) => sum + s.totalBiaya, 0);
    const totalDp = filteredServices.reduce((sum, s) => sum + s.nominalDp, 0);

    const avgProgress =
      db.progressLogs.length > 0
        ? Math.round(
            db.progressLogs.reduce((acc, l) => acc + l.persentase, 0) / db.progressLogs.length
          )
        : 0;

    const paidRatio = totalBiaya > 0 ? Math.round((totalDp / totalBiaya) * 100) : 100;

    return {
      totalClients: activeClients.length,
      saldoKas,
      totalIn,
      totalOut,
      totalPiutang,
      totalMaterials: db.materials.length,
      avgProgress,
      paidRatio,
      pendampinganCount: filteredServices.filter((s) => s.jenisLayanan === 'Pendampingan').length,
      pemulihanCount: filteredServices.filter((s) => s.jenisLayanan === 'Pemulihan').length,
      lunasCount: filteredServices.filter((s) => s.statusPembayaran === 'Lunas').length,
      dpCount: filteredServices.filter((s) => s.statusPembayaran === 'DP').length,
    };
  }, [db, period]);

  const derivedAffiliates = useMemo(
    () => db.suppliers.filter((s) => s.isAffiliate),
    [db.suppliers]
  );

  const periodOptions = [
    { value: 'all', label: t(language, 'periodAll') },
    { value: 'month', label: t(language, 'periodThisMonth') },
    { value: '30d', label: t(language, 'period30Days') },
    { value: 'year', label: t(language, 'periodThisYear') },
  ];

  return (
    <div className="space-y-5">
      {/* Header Row with Date Badge & Single-Line Filter */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-xl sm:text-2xl font-bold text-[#0F2418]">
            Dashboard
          </h1>
          <p className="text-xs text-[#4A6355]">
            {language === 'id'
              ? 'Ringkasan mitra, layanan, progress, dan keuangan'
              : 'Live summary of clients, services, progress, and finance'}
          </p>
        </div>

        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5">
          <div className="hidden lg:flex items-center gap-2 h-11 px-3.5 rounded-xl bg-white border border-[#DCE6DF] text-xs font-mono-num text-[#0F2418] shrink-0">
            <Calendar className="w-4 h-4 text-[#15803D]" />
            <span>{formatDateDDMMYYYY(todayIso)} · GMT+7</span>
          </div>
          <SearchableFilterDropdown
            options={periodOptions}
            value={period}
            onChange={(v) => setPeriod(v as typeof period)}
            searchPlaceholder={t(language, 'searchFilterPlaceholder')}
            className="w-full sm:w-52"
          />
        </div>
      </div>

      {/* Row 1: 4 Tinted-Icon KPI Cards (Matches Laptop Mockup) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <button
          type="button"
          onClick={() => onNavigate('mitra_client')}
          className="text-left bg-white border border-[#DCE6DF] hover:border-[#15803D]/50 rounded-2xl p-4 flex items-center gap-3.5 transition-colors"
        >
          <div className="w-11 h-11 rounded-xl bg-[#EAF5EE] text-[#15803D] flex items-center justify-center shrink-0">
            <Users className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-medium text-[#5D7567] truncate">
              {t(language, 'totalClient')}
            </div>
            <div className="font-mono-num text-xl font-bold text-[#0F2418]">
              {formatNumber(metrics.totalClients)}
            </div>
            <p className="text-[11px] text-[#15803D] font-medium truncate">
              {db.clients.filter((c) => c.statusAkun === 'Aktif').length} {t(language, 'active')}
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('finance')}
          className="text-left bg-white border border-[#DCE6DF] hover:border-[#15803D]/50 rounded-2xl p-4 flex items-center gap-3.5 transition-colors"
        >
          <div className="w-11 h-11 rounded-xl bg-[#E0F2FE] text-[#0369A1] flex items-center justify-center shrink-0">
            <Wallet className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-medium text-[#5D7567] truncate">
              {t(language, 'cashBalance')}
            </div>
            <div className="font-mono-num text-xl font-bold text-[#0F2418] truncate">
              {formatCurrency(metrics.saldoKas)}
            </div>
            <p className="text-[11px] text-[#5D7567] font-mono-num truncate">
              +{formatNumber(metrics.totalIn)}
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('layanan')}
          className="text-left bg-white border border-[#DCE6DF] hover:border-[#15803D]/50 rounded-2xl p-4 flex items-center gap-3.5 transition-colors"
        >
          <div className="w-11 h-11 rounded-xl bg-[#FEF3C7] text-[#B45309] flex items-center justify-center shrink-0">
            <ArrowUpRight className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-medium text-[#5D7567] truncate">
              {t(language, 'activeReceivables')}
            </div>
            <div className="font-mono-num text-xl font-bold text-[#B45309] truncate">
              {formatCurrency(metrics.totalPiutang)}
            </div>
            <p className="text-[11px] text-[#5D7567] truncate">
              {db.services.filter((s) => s.sisaPiutang > 0).length} {t(language, 'dp')}
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('layanan')}
          className="text-left bg-white border border-[#DCE6DF] hover:border-[#15803D]/50 rounded-2xl p-4 flex items-center gap-3.5 transition-colors"
        >
          <div className="w-11 h-11 rounded-xl bg-[#FCE7F3] text-[#BE185D] flex items-center justify-center shrink-0">
            <Package className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-medium text-[#5D7567] truncate">
              {t(language, 'totalMaterials')}
            </div>
            <div className="font-mono-num text-xl font-bold text-[#0F2418]">
              {formatNumber(metrics.totalMaterials)}
            </div>
            <p className="text-[11px] text-[#5D7567] font-mono-num truncate">
              {formatNumber(db.materials.reduce((acc, m) => acc + m.stok, 0))} unit
            </p>
          </div>
        </button>
      </div>

      {/* Row 2: Asymmetric Bento Grid on PC/Laptop (Left 8 cols Overview + Conditions | Right 4 cols Summary + Alerts) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* LEFT 8 COLS */}
        <div className="lg:col-span-8 space-y-5">
          {/* Card 1: Field & Client Progress Overview */}
          <section className="bg-white border border-[#DCE6DF] rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-base font-bold text-[#0F2418] flex items-center gap-2">
                <ClipboardCheck className="w-4 h-4 text-[#15803D]" />
                <span>{t(language, 'clientProgress')}</span>
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('progress')}
                className="text-xs font-semibold text-[#15803D] hover:underline inline-flex items-center gap-1"
              >
                <span>{t(language, 'preview')}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* PC/Laptop Visual Field Banner + Legend */}
            <div className="hidden lg:grid lg:grid-cols-12 gap-4 items-center bg-[#F7FAF8] border border-[#EBF2ED] rounded-xl p-3">
              <SafeImage
                src="/src/assets/images/hero_agrokonsul_field_1796988119709.jpg"
                alt="Field Overview"
                className="lg:col-span-5 w-full h-36 object-cover rounded-xl border border-[#DCE6DF]"
              />
              <div className="lg:col-span-7 space-y-2.5 px-1">
                <div className="flex flex-wrap gap-2">
                  {db.clients.slice(0, 3).map((c) => (
                    <div
                      key={c.clientId}
                      className="px-3 py-1.5 rounded-xl bg-white border border-[#DCE6DF] text-xs"
                    >
                      <span className="font-bold text-[#0F2418]">{c.namaClient}</span>
                      <span className="text-[#5D7567] ml-1.5">· {c.jenisKomoditas}</span>
                    </div>
                  ))}
                </div>
                <div className="flex flex-wrap items-center gap-4 text-[11px] text-[#4A6355] pt-1">
                  <span className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#15803D]" />
                    On Track ({metrics.avgProgress}%)
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#B45309]" />
                    DP ({metrics.dpCount})
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#0369A1]" />
                    Lunas ({metrics.lunasCount})
                  </span>
                </div>
              </div>
            </div>

            {/* Progress Items Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {db.progressLogs.slice(0, 4).map((log) => {
                const client = db.clients.find((c) => c.clientId === log.clientId);
                const service = db.services.find((s) => s.layananId === log.layananId);
                return (
                  <div
                    key={log.progressId}
                    className="bg-[#F7FAF8] border border-[#DCE6DF] rounded-xl p-3.5 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h3 className="text-sm font-bold text-[#0F2418] truncate">
                          {client?.namaClient ?? log.clientId}
                        </h3>
                        <p className="text-[11px] text-[#5D7567] truncate">
                          {log.jenisLayanan} · {service?.namaPaket ?? log.layananId} ·{' '}
                          <span className="font-mono-num">{formatDateDDMMYYYY(log.tanggal)}</span>
                        </p>
                      </div>
                      <span className="font-mono-num text-sm font-bold text-[#15803D] shrink-0">
                        {log.persentase}%
                      </span>
                    </div>

                    <div className="w-full h-2 rounded-full bg-white overflow-hidden border border-[#DCE6DF]">
                      <div
                        className="h-full bg-[#15803D] rounded-full"
                        style={{ width: `${Math.min(100, Math.max(0, log.persentase))}%` }}
                      />
                    </div>

                    <p className="text-xs text-[#2D4537] line-clamp-1">
                      {log.halYangHarusDilakukan}
                    </p>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Card 2: 2x2 Operational & Finance Conditions (Matches Soil Conditions 2x2 grid) */}
          <section className="bg-white border border-[#DCE6DF] rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-display text-base font-bold text-[#0F2418]">
                  {language === 'id' ? 'Kondisi Operasional & Kas' : 'Operations & Cash Health'}
                </h2>
                <p className="text-[11px] text-[#5D7567]">
                  {formatDateDDMMYYYY(todayIso)} · GMT+7
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('finance')}
                className="text-xs font-semibold text-[#15803D] hover:underline inline-flex items-center gap-1"
              >
                <span>{language === 'id' ? 'Detail' : 'View Details'}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="rounded-xl bg-[#F7FAF8] border border-[#EBF2ED] p-3.5 space-y-2">
                <div className="flex items-center justify-between text-xs text-[#5D7567]">
                  <span>{language === 'id' ? 'Capaian Progress Lahan' : 'Average Progress'}</span>
                  <span className="font-mono-num font-bold text-[#15803D]">
                    {metrics.avgProgress}%
                  </span>
                </div>
                <div className="h-1.5 rounded-full bg-white overflow-hidden">
                  <div
                    className="h-full bg-[#15803D] rounded-full"
                    style={{ width: `${metrics.avgProgress}%` }}
                  />
                </div>
              </div>

              <div className="rounded-xl bg-[#F7FAF8] border border-[#EBF2ED] p-3.5 space-y-2">
                <div className="flex items-center justify-between text-xs text-[#5D7567]">
                  <span>{language === 'id' ? 'Rasio Pembayaran Masuk' : 'Payment Collection'}</span>
                  <span className="font-mono-num font-bold text-[#0369A1]">
                    {metrics.paidRatio}%
                  </span>
                </div>
                <div className="h-1.5 rounded-full bg-white overflow-hidden">
                  <div
                    className="h-full bg-[#0369A1] rounded-full"
                    style={{ width: `${metrics.paidRatio}%` }}
                  />
                </div>
              </div>

              <div className="rounded-xl bg-[#F7FAF8] border border-[#EBF2ED] p-3.5 flex items-center justify-between">
                <span className="text-xs text-[#5D7567]">
                  {language === 'id' ? 'Total Pemasukan' : 'Total Income'}
                </span>
                <span className="font-mono-num text-sm font-bold text-[#15803D]">
                  {formatCurrency(metrics.totalIn)}
                </span>
              </div>

              <div className="rounded-xl bg-[#F7FAF8] border border-[#EBF2ED] p-3.5 flex items-center justify-between">
                <span className="text-xs text-[#5D7567]">
                  {language === 'id' ? 'Total Pengeluaran' : 'Total Expense'}
                </span>
                <span className="font-mono-num text-sm font-bold text-[#B45309]">
                  {formatCurrency(metrics.totalOut)}
                </span>
              </div>
            </div>
          </section>
        </div>

        {/* RIGHT 4 COLS */}
        <div className="lg:col-span-4 space-y-5">
          {/* Top Right Card: Service Breakdown (Matches Top-Right Card) */}
          <section className="bg-white border border-[#DCE6DF] rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-bold text-[#0F2418]">
                {language === 'id' ? 'Program Layanan' : 'Service Programs'}
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('layanan')}
                className="text-xs font-semibold text-[#15803D] hover:underline"
              >
                {language === 'id' ? 'Kelola' : 'Manage'}
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div className="rounded-xl bg-[#EAF5EE] p-3.5 space-y-1">
                <Sprout className="w-4 h-4 text-[#15803D]" />
                <div className="font-mono-num text-xl font-bold text-[#0F2418]">
                  {formatNumber(metrics.pendampinganCount)}
                </div>
                <div className="text-[11px] font-medium text-[#2D4537]">Pendampingan</div>
              </div>
              <div className="rounded-xl bg-[#FEF3C7]/70 p-3.5 space-y-1">
                <Droplets className="w-4 h-4 text-[#B45309]" />
                <div className="font-mono-num text-xl font-bold text-[#0F2418]">
                  {formatNumber(metrics.pemulihanCount)}
                </div>
                <div className="text-[11px] font-medium text-[#78350F]">Pemulihan</div>
              </div>
            </div>
          </section>

          {/* Bottom Right Card: Supplier & Derived Affiliate List (Matches Recent Alerts Card) */}
          <section className="bg-white border border-[#DCE6DF] rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-bold text-[#0F2418] flex items-center gap-2">
                <Store className="w-4 h-4 text-[#15803D]" />
                <span>{t(language, 'supplierAffiliate')}</span>
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('mitra_supplier')}
                className="text-xs font-semibold text-[#15803D] hover:underline"
              >
                {t(language, 'preview')}
              </button>
            </div>

            <div className="space-y-2.5">
              {db.suppliers.slice(0, 4).map((sup) => (
                <div
                  key={sup.supplierId}
                  className="bg-[#F7FAF8] border border-[#DCE6DF] rounded-xl p-3.5 space-y-1"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="text-sm font-bold text-[#0F2418] truncate">
                        {sup.namaSupplier}
                      </h3>
                      <p className="text-xs text-[#5D7567] truncate">
                        {sup.namaAgen} · {sup.alamatCabang}
                      </p>
                    </div>
                    <span className="text-xs font-semibold text-[#15803D] shrink-0">
                      {sup.statusMitra}
                    </span>
                  </div>

                  {sup.isAffiliate && (
                    <p className="text-xs text-[#2D4537] font-mono-num">
                      Affiliate: {sup.kodeAffiliate} · {sup.komisiPersen}%
                    </p>
                  )}
                </div>
              ))}

              {derivedAffiliates.length > 0 && (
                <p className="text-xs text-[#5D7567] px-1">
                  {formatNumber(derivedAffiliates.length)} Affiliate aktif diturunkan dari Mitra Supplier.
                </p>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
