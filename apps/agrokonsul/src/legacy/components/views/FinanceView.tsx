import React, { useMemo, useState } from 'react';
import { ArrowDownLeft, ArrowUpRight, Plus } from 'lucide-react';
import { t } from '../../i18n/translations';
import {
  BalanceAdjustments,
  ClientItem,
  Language,
  ServiceItem,
  SupplierItem,
  TransactionInItem,
  TransactionOutItem,
} from '../../types/agro';
import { formatCurrency, formatDateDDMMYYYY, getTodayIsoGMT7 } from '../../utils/formatters';
import { FormattedNumberInput, ModalPopup, SearchableFilterDropdown } from '../ui/Controls';

interface FinanceViewProps {
  transactionsIn: TransactionInItem[];
  transactionsOut: TransactionOutItem[];
  services: ServiceItem[];
  clients: ClientItem[];
  suppliers: SupplierItem[];
  balanceAdjustments: BalanceAdjustments;
  language: Language;
  onAddTxIn: (tx: TransactionInItem) => void;
  onDeleteTxIn: (id: string) => void;
  onAddTxOut: (tx: TransactionOutItem) => void;
  onDeleteTxOut: (id: string) => void;
  onUpdateAdjustments: (adj: BalanceAdjustments) => void;
}

export const FinanceView: React.FC<FinanceViewProps> = ({
  transactionsIn,
  transactionsOut,
  services,
  clients,
  suppliers,
  balanceAdjustments,
  language,
  onAddTxIn,
  onDeleteTxIn,
  onAddTxOut,
  onDeleteTxOut,
  onUpdateAdjustments,
}) => {
  const [section, setSection] = useState<'masuk' | 'keluar' | 'neraca' | 'labarugi'>('masuk');
  const [addingIn, setAddingIn] = useState<TransactionInItem | null>(null);
  const [addingOut, setAddingOut] = useState<TransactionOutItem | null>(null);
  const [formError, setFormError] = useState('');

  const sectionOptions = [
    { value: 'masuk', label: t(language, 'transaksiMasuk') },
    { value: 'keluar', label: t(language, 'transaksiKeluar') },
    { value: 'neraca', label: t(language, 'neraca') },
    { value: 'labarugi', label: t(language, 'labaRugi') },
  ];

  const calculations = useMemo(() => {
    const totalMasuk = transactionsIn.reduce((acc, i) => acc + i.nominalMasuk, 0);
    const totalKeluar = transactionsOut.reduce((acc, o) => acc + o.nominalKeluar, 0);
    const kas = totalMasuk - totalKeluar;
    const piutang = services.reduce((acc, s) => acc + s.sisaPiutang, 0);
    const asetLancar = kas + piutang;
    const totalAset = asetLancar + balanceAdjustments.asetTetap;
    const labaRugiBersih = totalMasuk - totalKeluar;
    const totalEkuitas = balanceAdjustments.modalAwal + labaRugiBersih;
    return {
      totalMasuk,
      totalKeluar,
      kas,
      piutang,
      asetLancar,
      totalAset,
      labaRugiBersih,
      totalEkuitas,
    };
  }, [transactionsIn, transactionsOut, services, balanceAdjustments]);

  const openAddIn = () => {
    setFormError('');
    setAddingIn({
      masukId: `MSK-${String(transactionsIn.length + 1).padStart(3, '0')}`,
      tanggal: getTodayIsoGMT7(),
      sumberDana: '',
      clientId: clients[0]?.clientId ?? '',
      layananId: services[0]?.layananId ?? '',
      metodeBayar: 'Transfer Bank',
      nominalMasuk: 0,
      keterangan: '',
    });
  };

  const openAddOut = () => {
    setFormError('');
    setAddingOut({
      keluarId: `KLR-${String(transactionsOut.length + 1).padStart(3, '0')}`,
      tanggal: getTodayIsoGMT7(),
      kategoriBiaya: '',
      supplierId: suppliers[0]?.supplierId ?? '',
      metodeBayar: 'Transfer Bank',
      nominalKeluar: 0,
      keterangan: '',
    });
  };

  const submitIn = (e: React.FormEvent) => {
    e.preventDefault();
    if (!addingIn) return;
    if (!addingIn.sumberDana.trim() || addingIn.nominalMasuk <= 0) {
      setFormError(t(language, 'invalidNumberError'));
      return;
    }
    onAddTxIn(addingIn);
    setAddingIn(null);
  };

  const submitOut = (e: React.FormEvent) => {
    e.preventDefault();
    if (!addingOut) return;
    if (!addingOut.kategoriBiaya.trim() || addingOut.nominalKeluar <= 0) {
      setFormError(t(language, 'invalidNumberError'));
      return;
    }
    onAddTxOut(addingOut);
    setAddingOut(null);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <h1 className="font-display text-xl sm:text-2xl font-bold text-[#0F2418]">
          Keuangan
        </h1>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={openAddIn}
            className="min-h-[44px] px-3.5 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-xs sm:text-sm font-semibold flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            <span>Masuk</span>
          </button>
          <button
            type="button"
            onClick={openAddOut}
            className="min-h-[44px] px-3.5 rounded-xl border border-[#DC2626] bg-white hover:bg-red-50 text-[#DC2626] text-xs sm:text-sm font-semibold flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            <span>Keluar</span>
          </button>
        </div>
      </div>

      {/* Single-Row Searchable Dropdown */}
      <SearchableFilterDropdown
        options={sectionOptions}
        value={section}
        onChange={(v) => setSection(v as typeof section)}
        searchPlaceholder={t(language, 'searchFilterPlaceholder')}
        className="w-full sm:w-64"
      />

      {/* Transaksi Masuk */}
      {section === 'masuk' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {transactionsIn.length === 0 ? (
            <div className="col-span-full bg-white border border-[#DCE6DF] rounded-2xl p-8 text-center text-sm text-[#5D7567]">
              {t(language, 'noData')}
            </div>
          ) : (
            transactionsIn.map((tx) => {
              const client = clients.find((c) => c.clientId === tx.clientId);
              return (
                <div
                  key={tx.masukId}
                  className="bg-white border border-[#DCE6DF] rounded-2xl p-4 space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-mono-num text-[#5D7567]">
                        {tx.masukId} · {formatDateDDMMYYYY(tx.tanggal)} · {tx.metodeBayar}
                      </p>
                      <h3 className="font-display text-sm font-bold text-[#0F2418] truncate mt-0.5">
                        {tx.sumberDana}
                      </h3>
                      <p className="text-xs text-[#4A6355] truncate">
                        {client?.namaClient ?? tx.clientId}
                      </p>
                    </div>
                    <ArrowDownLeft className="w-4 h-4 text-[#15803D] shrink-0" />
                  </div>
                  <p className="text-xs text-[#5D7567] line-clamp-1">{tx.keterangan}</p>
                  <div className="pt-2 border-t border-[#EBF2ED] flex items-center justify-between">
                    <span className="font-mono-num text-base font-bold text-[#15803D]">
                      +{formatCurrency(tx.nominalMasuk)}
                    </span>
                    <button
                      type="button"
                      onClick={() => onDeleteTxIn(tx.masukId)}
                      className="text-xs font-semibold text-[#DC2626] min-h-[36px] px-2"
                    >
                      {t(language, 'delete')}
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Transaksi Keluar */}
      {section === 'keluar' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {transactionsOut.length === 0 ? (
            <div className="col-span-full bg-white border border-[#DCE6DF] rounded-2xl p-8 text-center text-sm text-[#5D7567]">
              {t(language, 'noData')}
            </div>
          ) : (
            transactionsOut.map((tx) => {
              const sup = suppliers.find((s) => s.supplierId === tx.supplierId);
              return (
                <div
                  key={tx.keluarId}
                  className="bg-white border border-[#DCE6DF] rounded-2xl p-4 space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-mono-num text-[#5D7567]">
                        {tx.keluarId} · {formatDateDDMMYYYY(tx.tanggal)} · {tx.metodeBayar}
                      </p>
                      <h3 className="font-display text-sm font-bold text-[#0F2418] truncate mt-0.5">
                        {tx.kategoriBiaya}
                      </h3>
                      <p className="text-xs text-[#4A6355] truncate">
                        {sup?.namaSupplier ?? tx.supplierId}
                      </p>
                    </div>
                    <ArrowUpRight className="w-4 h-4 text-[#DC2626] shrink-0" />
                  </div>
                  <p className="text-xs text-[#5D7567] line-clamp-1">{tx.keterangan}</p>
                  <div className="pt-2 border-t border-[#EBF2ED] flex items-center justify-between">
                    <span className="font-mono-num text-base font-bold text-[#DC2626]">
                      -{formatCurrency(tx.nominalKeluar)}
                    </span>
                    <button
                      type="button"
                      onClick={() => onDeleteTxOut(tx.keluarId)}
                      className="text-xs font-semibold text-[#DC2626] min-h-[36px] px-2"
                    >
                      {t(language, 'delete')}
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Neraca Keuangan */}
      {section === 'neraca' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="bg-white border border-[#DCE6DF] rounded-2xl p-5 space-y-3">
            <h2 className="font-display text-base font-bold text-[#0F2418]">
              Aktiva (Aset)
            </h2>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-[#4A6355]">Kas & Bank</span>
                <span className="font-mono-num font-semibold">{formatCurrency(calculations.kas)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#4A6355]">Piutang Usaha Aktif</span>
                <span className="font-mono-num font-semibold">{formatCurrency(calculations.piutang)}</span>
              </div>
              <div className="flex justify-between pt-2 border-t border-[#EBF2ED]">
                <span className="font-semibold">Aset Lancar</span>
                <span className="font-mono-num font-bold text-[#15803D]">{formatCurrency(calculations.asetLancar)}</span>
              </div>
              <div className="pt-2">
                <label className="block text-xs text-[#5D7567] mb-1">Aset Tetap (Edit)</label>
                <FormattedNumberInput
                  prefix="Rp"
                  value={balanceAdjustments.asetTetap}
                  onChangeValue={(v) => onUpdateAdjustments({ ...balanceAdjustments, asetTetap: v })}
                />
              </div>
              <div className="flex justify-between pt-2 border-t border-[#DCE6DF] text-base">
                <span className="font-bold">Total Aset</span>
                <span className="font-mono-num font-bold text-[#0F2418]">{formatCurrency(calculations.totalAset)}</span>
              </div>
            </div>
          </div>

          <div className="bg-white border border-[#DCE6DF] rounded-2xl p-5 space-y-3">
            <h2 className="font-display text-base font-bold text-[#0F2418]">
              Passiva (Kewajiban & Modal)
            </h2>
            <div className="space-y-3 text-sm">
              <div>
                <label className="block text-xs text-[#5D7567] mb-1">Kewajiban / Utang Usaha</label>
                <FormattedNumberInput
                  prefix="Rp"
                  value={balanceAdjustments.kewajiban}
                  onChangeValue={(v) => onUpdateAdjustments({ ...balanceAdjustments, kewajiban: v })}
                />
              </div>
              <div>
                <label className="block text-xs text-[#5D7567] mb-1">Modal Awal</label>
                <FormattedNumberInput
                  prefix="Rp"
                  value={balanceAdjustments.modalAwal}
                  onChangeValue={(v) => onUpdateAdjustments({ ...balanceAdjustments, modalAwal: v })}
                />
              </div>
              <div className="flex justify-between">
                <span className="text-[#4A6355]">Laba / Rugi Berjalan</span>
                <span
                  className={`font-mono-num font-semibold ${
                    calculations.labaRugiBersih >= 0 ? 'text-[#15803D]' : 'text-[#DC2626]'
                  }`}
                >
                  {formatCurrency(calculations.labaRugiBersih)}
                </span>
              </div>
              <div className="flex justify-between pt-2 border-t border-[#DCE6DF] text-base">
                <span className="font-bold">Total Kewajiban & Ekuitas</span>
                <span className="font-mono-num font-bold text-[#0F2418]">
                  {formatCurrency(balanceAdjustments.kewajiban + calculations.totalEkuitas)}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Laba Rugi */}
      {section === 'labarugi' && (
        <div className="bg-white border border-[#DCE6DF] rounded-2xl p-5 w-full space-y-3">
          <h2 className="font-display text-base font-bold text-[#0F2418]">
            Laporan Laba Rugi
          </h2>
          <div className="space-y-2.5 text-sm">
            <div className="flex justify-between">
              <span className="text-[#4A6355]">Pendapatan Usaha (Transaksi Masuk)</span>
              <span className="font-mono-num font-semibold text-[#15803D]">
                {formatCurrency(calculations.totalMasuk)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#4A6355]">Beban Operasional (Transaksi Keluar)</span>
              <span className="font-mono-num font-semibold text-[#DC2626]">
                -{formatCurrency(calculations.totalKeluar)}
              </span>
            </div>
            <div className="flex justify-between pt-3 border-t border-[#DCE6DF] text-base">
              <span className="font-bold">Laba / Rugi Bersih</span>
              <span
                className={`font-mono-num font-bold ${
                  calculations.labaRugiBersih >= 0 ? 'text-[#15803D]' : 'text-[#DC2626]'
                }`}
              >
                {formatCurrency(calculations.labaRugiBersih)}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Add Transaksi Masuk Modal */}
      <ModalPopup
        isOpen={Boolean(addingIn)}
        onClose={() => setAddingIn(null)}
        title="Tambah Transaksi Masuk"
      >
        {addingIn && (
          <form onSubmit={submitIn} className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#4A6355] mb-1">Tanggal (GMT+7)</label>
                <input
                  type="date"
                  value={addingIn.tanggal}
                  onChange={(e) => setAddingIn({ ...addingIn, tanggal: e.target.value })}
                  className="w-full h-11 px-3 rounded-xl border border-[#DCE6DF] text-sm font-mono-num"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#4A6355] mb-1">Metode</label>
                <select
                  value={addingIn.metodeBayar}
                  onChange={(e) => setAddingIn({ ...addingIn, metodeBayar: e.target.value })}
                  className="w-full h-11 px-3 rounded-xl border border-[#DCE6DF] text-sm bg-white"
                >
                  <option value="Transfer Bank">Transfer Bank</option>
                  <option value="Tunai">Tunai</option>
                  <option value="QRIS">QRIS</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#4A6355] mb-1">Sumber Dana *</label>
              <input
                type="text"
                value={addingIn.sumberDana}
                onChange={(e) => setAddingIn({ ...addingIn, sumberDana: e.target.value })}
                placeholder="Pembayaran DP / Pelunasan"
                className="w-full h-11 px-3 rounded-xl border border-[#DCE6DF] text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#4A6355] mb-1">Client</label>
              <select
                value={addingIn.clientId}
                onChange={(e) => setAddingIn({ ...addingIn, clientId: e.target.value })}
                className="w-full h-11 px-3 rounded-xl border border-[#DCE6DF] text-sm bg-white"
              >
                {clients.map((c) => (
                  <option key={c.clientId} value={c.clientId}>
                    {c.namaClient}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#4A6355] mb-1">Nominal Masuk (Rp) *</label>
              <FormattedNumberInput
                prefix="Rp"
                value={addingIn.nominalMasuk}
                onChangeValue={(v) => setAddingIn({ ...addingIn, nominalMasuk: v })}
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#4A6355] mb-1">Keterangan</label>
              <input
                type="text"
                value={addingIn.keterangan}
                onChange={(e) => setAddingIn({ ...addingIn, keterangan: e.target.value })}
                className="w-full h-11 px-3 rounded-xl border border-[#DCE6DF] text-sm"
              />
            </div>

            {formError && <p className="text-xs text-[#DC2626]">{formError}</p>}

            <button
              type="submit"
              className="w-full h-11 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-sm font-semibold"
            >
              {t(language, 'save')}
            </button>
          </form>
        )}
      </ModalPopup>

      {/* Add Transaksi Keluar Modal */}
      <ModalPopup
        isOpen={Boolean(addingOut)}
        onClose={() => setAddingOut(null)}
        title="Tambah Transaksi Keluar"
      >
        {addingOut && (
          <form onSubmit={submitOut} className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#4A6355] mb-1">Tanggal (GMT+7)</label>
                <input
                  type="date"
                  value={addingOut.tanggal}
                  onChange={(e) => setAddingOut({ ...addingOut, tanggal: e.target.value })}
                  className="w-full h-11 px-3 rounded-xl border border-[#DCE6DF] text-sm font-mono-num"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#4A6355] mb-1">Metode</label>
                <select
                  value={addingOut.metodeBayar}
                  onChange={(e) => setAddingOut({ ...addingOut, metodeBayar: e.target.value })}
                  className="w-full h-11 px-3 rounded-xl border border-[#DCE6DF] text-sm bg-white"
                >
                  <option value="Transfer Bank">Transfer Bank</option>
                  <option value="Tunai">Tunai</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#4A6355] mb-1">Kategori Biaya *</label>
              <input
                type="text"
                value={addingOut.kategoriBiaya}
                onChange={(e) => setAddingOut({ ...addingOut, kategoriBiaya: e.target.value })}
                placeholder="Pembelian Nutrisi / Operasional"
                className="w-full h-11 px-3 rounded-xl border border-[#DCE6DF] text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#4A6355] mb-1">Supplier</label>
              <select
                value={addingOut.supplierId}
                onChange={(e) => setAddingOut({ ...addingOut, supplierId: e.target.value })}
                className="w-full h-11 px-3 rounded-xl border border-[#DCE6DF] text-sm bg-white"
              >
                {suppliers.map((s) => (
                  <option key={s.supplierId} value={s.supplierId}>
                    {s.namaSupplier}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#4A6355] mb-1">Nominal Keluar (Rp) *</label>
              <FormattedNumberInput
                prefix="Rp"
                value={addingOut.nominalKeluar}
                onChangeValue={(v) => setAddingOut({ ...addingOut, nominalKeluar: v })}
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#4A6355] mb-1">Keterangan</label>
              <input
                type="text"
                value={addingOut.keterangan}
                onChange={(e) => setAddingOut({ ...addingOut, keterangan: e.target.value })}
                className="w-full h-11 px-3 rounded-xl border border-[#DCE6DF] text-sm"
              />
            </div>

            {formError && <p className="text-xs text-[#DC2626]">{formError}</p>}

            <button
              type="submit"
              className="w-full h-11 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-sm font-semibold"
            >
              {t(language, 'save')}
            </button>
          </form>
        )}
      </ModalPopup>
    </div>
  );
};
