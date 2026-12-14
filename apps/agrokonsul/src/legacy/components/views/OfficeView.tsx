import React, { useMemo, useState } from 'react';
import { MessageCircle, Plus, Printer, Search } from 'lucide-react';
import { t } from '../../i18n/translations';
import {
  ClientItem,
  DocumentType,
  Language,
  OfficeDocumentItem,
  PaymentStatus,
  ServiceItem,
  SystemSettings,
  TemplateReportItem,
} from '../../types/agro';
import {
  buildWhatsAppUrl,
  formatCurrency,
  formatDateDDMMYYYY,
  formatNumber,
  getTodayIsoGMT7,
  interpolateTemplate,
} from '../../utils/formatters';
import {
  CardMenuDropdown,
  FormattedNumberInput,
  ModalPopup,
  SafeImage,
  SearchableFilterDropdown,
} from '../ui/Controls';

interface OfficeViewProps {
  officeDocs: OfficeDocumentItem[];
  services: ServiceItem[];
  clients: ClientItem[];
  templates: TemplateReportItem[];
  systemSettings: SystemSettings;
  language: Language;
  onSaveDoc: (doc: OfficeDocumentItem, isNew: boolean) => void;
  onDeleteDoc: (dokumenId: string) => void;
}

export const OfficeView: React.FC<OfficeViewProps> = ({
  officeDocs,
  services,
  clients,
  templates,
  systemSettings,
  language,
  onSaveDoc,
  onDeleteDoc,
}) => {
  const [filterType, setFilterType] = useState<'all' | DocumentType>('all');
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState<{ item: OfficeDocumentItem; isNew: boolean } | null>(null);
  const [printing, setPrinting] = useState<OfficeDocumentItem | null>(null);
  const [formError, setFormError] = useState('');

  const filterOptions = [
    { value: 'all', label: `${t(language, 'all')} Dokumen` },
    { value: 'Invoice', label: t(language, 'invoice') },
    { value: 'Kwitansi', label: t(language, 'kwitansi') },
    { value: 'Laporan Progress', label: t(language, 'laporanProgress') },
  ];

  const q = search.trim().toLowerCase();

  const filteredDocs = useMemo(() => {
    return officeDocs.filter((d) => {
      if (filterType !== 'all' && d.tipeDokumen !== filterType) return false;
      const clientName = clients.find((c) => c.clientId === d.clientId)?.namaClient ?? '';
      return (
        !q ||
        d.dokumenId.toLowerCase().includes(q) ||
        d.tipeDokumen.toLowerCase().includes(q) ||
        clientName.toLowerCase().includes(q)
      );
    });
  }, [officeDocs, filterType, q, clients]);

  const openNew = () => {
    setFormError('');
    const srv = services[0];
    setEditing({
      isNew: true,
      item: {
        dokumenId: `INV-2026-${String(officeDocs.length + 1).padStart(3, '0')}`,
        tipeDokumen: 'Invoice',
        layananId: srv?.layananId ?? '',
        clientId: srv?.clientId ?? clients[0]?.clientId ?? '',
        tanggalTerbit: getTodayIsoGMT7(),
        nominal: srv?.totalBiaya ?? 0,
        statusBayar: srv?.statusPembayaran ?? 'DP',
        linkTemplate: 'TMP-DOC-01',
        catatan: '',
      },
    });
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    const { item, isNew } = editing;
    if (!item.dokumenId.trim() || !item.clientId) {
      setFormError(t(language, 'requiredError'));
      return;
    }
    if (item.nominal < 0) {
      setFormError(t(language, 'invalidNumberError'));
      return;
    }
    onSaveDoc(item, isNew);
    setEditing(null);
  };

  const getWhatsAppHref = (doc: OfficeDocumentItem) => {
    const client = clients.find((c) => c.clientId === doc.clientId);
    const tpl = templates.find((tp) => tp.templateId === 'TMP-WA-02');
    const msg = tpl
      ? interpolateTemplate(tpl.isiTemplateTeks, {
          nama_client: client?.namaClient ?? doc.clientId,
          tipe_dokumen: doc.tipeDokumen,
          dokumen_id: doc.dokumenId,
          nominal: formatNumber(doc.nominal),
          status_pembayaran: doc.statusBayar,
        })
      : `${doc.tipeDokumen} ${doc.dokumenId}: ${formatCurrency(doc.nominal)} (${doc.statusBayar})`;
    return buildWhatsAppUrl(client?.noWa ?? '', msg);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <h1 className="font-display text-xl sm:text-2xl font-bold text-[#0F2418]">
          Dokumen Office
        </h1>
        <button
          type="button"
          onClick={openNew}
          className="min-h-[44px] px-4 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-sm font-semibold flex items-center justify-center gap-1.5 transition-colors"
        >
          <Plus className="w-4 h-4" />
          <span>Buat Dokumen</span>
        </button>
      </div>

      <div className="flex flex-col sm:flex-row gap-2.5">
        <SearchableFilterDropdown
          options={filterOptions}
          value={filterType}
          onChange={(v) => setFilterType(v as typeof filterType)}
          searchPlaceholder={t(language, 'searchFilterPlaceholder')}
          className="w-full sm:w-56 shrink-0"
        />
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#5D7567] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t(language, 'searchPlaceholder')}
            className="w-full h-11 pl-10 pr-4 rounded-xl border border-[#DCE6DF] bg-white text-sm text-[#0F2418] focus:outline-none focus:border-[#15803D]"
          />
        </div>
      </div>

      {filteredDocs.length === 0 ? (
        <div className="bg-white border border-[#DCE6DF] rounded-2xl p-8 text-center text-sm text-[#5D7567]">
          {t(language, 'noData')}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {filteredDocs.map((doc) => {
            const client = clients.find((c) => c.clientId === doc.clientId);
            const service = services.find((s) => s.layananId === doc.layananId);
            return (
              <div
                key={doc.dokumenId}
                className="bg-white border border-[#DCE6DF] rounded-2xl p-4 flex flex-col justify-between gap-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 space-y-1">
                    <p className="text-xs font-mono-num text-[#5D7567]">
                      {doc.tipeDokumen} · {doc.dokumenId} · {formatDateDDMMYYYY(doc.tanggalTerbit)}
                    </p>
                    <h3 className="font-display text-base font-bold text-[#0F2418] truncate">
                      {client?.namaClient ?? doc.clientId}
                    </h3>
                    <p className="text-xs text-[#4A6355] truncate">
                      {service?.namaPaket ?? doc.layananId}
                    </p>
                    <div className="flex items-center gap-2 pt-1">
                      <span className="font-mono-num text-sm font-bold text-[#0F2418]">
                        {formatCurrency(doc.nominal)}
                      </span>
                      <span
                        className={`text-xs font-semibold ${
                          doc.statusBayar === 'Lunas' ? 'text-[#15803D]' : 'text-[#B45309]'
                        }`}
                      >
                        · {doc.statusBayar}
                      </span>
                    </div>
                  </div>

                  <CardMenuDropdown
                    actions={[
                      {
                        label: t(language, 'preview'),
                        onClick: () => setPrinting(doc),
                      },
                      {
                        label: t(language, 'edit'),
                        onClick: () => {
                          setFormError('');
                          setEditing({ item: { ...doc }, isNew: false });
                        },
                      },
                      {
                        label: t(language, 'delete'),
                        danger: true,
                        onClick: () => onDeleteDoc(doc.dokumenId),
                      },
                    ]}
                  />
                </div>

                <div className="pt-2.5 border-t border-[#EBF2ED] flex gap-2">
                  <button
                    type="button"
                    onClick={() => setPrinting(doc)}
                    className="flex-1 min-h-[40px] px-3 rounded-xl bg-[#F0F5F1] hover:bg-[#DCE6DF] text-[#0F2418] text-xs font-semibold flex items-center justify-center gap-1.5"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>{t(language, 'printDoc')}</span>
                  </button>
                  <a
                    href={getWhatsAppHref(doc)}
                    target="_blank"
                    rel="noreferrer"
                    className="flex-1 min-h-[40px] px-3 rounded-xl bg-[#EAF5EE] hover:bg-[#DCF0E3] text-[#15803D] text-xs font-semibold flex items-center justify-center gap-1.5"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>{t(language, 'sendWa')}</span>
                  </a>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add/Edit Modal */}
      <ModalPopup
        isOpen={Boolean(editing)}
        onClose={() => setEditing(null)}
        title={editing?.isNew ? 'Buat Dokumen Office' : 'Edit Dokumen Office'}
      >
        {editing && (
          <form onSubmit={handleSave} className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#4A6355] mb-1">Tipe Dokumen</label>
                <select
                  value={editing.item.tipeDokumen}
                  onChange={(e) => {
                    const tp = e.target.value as DocumentType;
                    const prefix = tp === 'Invoice' ? 'INV' : tp === 'Kwitansi' ? 'KWT' : 'LPR';
                    setEditing({
                      ...editing,
                      item: {
                        ...editing.item,
                        tipeDokumen: tp,
                        dokumenId: editing.isNew
                          ? `${prefix}-2026-${String(officeDocs.length + 1).padStart(3, '0')}`
                          : editing.item.dokumenId,
                      },
                    });
                  }}
                  className="w-full h-11 px-3 rounded-xl border border-[#DCE6DF] text-sm bg-white"
                >
                  <option value="Invoice">Invoice</option>
                  <option value="Kwitansi">Kwitansi</option>
                  <option value="Laporan Progress">Laporan Progress</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#4A6355] mb-1">No. Dokumen *</label>
                <input
                  type="text"
                  value={editing.item.dokumenId}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      item: { ...editing.item, dokumenId: e.target.value },
                    })
                  }
                  className="w-full h-11 px-3 rounded-xl border border-[#DCE6DF] text-sm font-mono-num"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#4A6355] mb-1">Layanan Terkait</label>
              <select
                value={editing.item.layananId}
                onChange={(e) => {
                  const srv = services.find((s) => s.layananId === e.target.value);
                  setEditing({
                    ...editing,
                    item: {
                      ...editing.item,
                      layananId: e.target.value,
                      clientId: srv?.clientId ?? editing.item.clientId,
                      nominal: srv?.totalBiaya ?? editing.item.nominal,
                      statusBayar: srv?.statusPembayaran ?? editing.item.statusBayar,
                    },
                  });
                }}
                className="w-full h-11 px-3 rounded-xl border border-[#DCE6DF] text-sm bg-white"
              >
                {services.map((s) => {
                  const cl = clients.find((c) => c.clientId === s.clientId);
                  return (
                    <option key={s.layananId} value={s.layananId}>
                      {s.layananId} · {cl?.namaClient ?? s.clientId} · {s.namaPaket}
                    </option>
                  );
                })}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#4A6355] mb-1">Tanggal Terbit</label>
                <input
                  type="date"
                  value={editing.item.tanggalTerbit}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      item: { ...editing.item, tanggalTerbit: e.target.value },
                    })
                  }
                  className="w-full h-11 px-3 rounded-xl border border-[#DCE6DF] text-sm font-mono-num"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#4A6355] mb-1">Status Bayar</label>
                <select
                  value={editing.item.statusBayar}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      item: { ...editing.item, statusBayar: e.target.value as PaymentStatus },
                    })
                  }
                  className="w-full h-11 px-3 rounded-xl border border-[#DCE6DF] text-sm bg-white"
                >
                  <option value="DP">DP</option>
                  <option value="Lunas">Lunas</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#4A6355] mb-1">Nominal (Rp)</label>
              <FormattedNumberInput
                prefix="Rp"
                value={editing.item.nominal}
                onChangeValue={(val) =>
                  setEditing({
                    ...editing,
                    item: { ...editing.item, nominal: val },
                  })
                }
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#4A6355] mb-1">Catatan Singkat</label>
              <input
                type="text"
                value={editing.item.catatan ?? ''}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    item: { ...editing.item, catatan: e.target.value },
                  })
                }
                className="w-full h-11 px-3 rounded-xl border border-[#DCE6DF] text-sm"
              />
            </div>

            {formError && <p className="text-xs text-[#DC2626]">{formError}</p>}

            <button
              type="submit"
              className="w-full h-11 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-sm font-semibold transition-colors"
            >
              {t(language, 'save')}
            </button>
          </form>
        )}
      </ModalPopup>

      {/* Print Preview Modal */}
      <ModalPopup
        isOpen={Boolean(printing)}
        onClose={() => setPrinting(null)}
        title={printing ? `${printing.tipeDokumen} · ${printing.dokumenId}` : undefined}
      >
        {printing && (
          <div className="space-y-4">
            <div className="flex items-center gap-3 pb-3 border-b border-[#DCE6DF]">
              <SafeImage
                src={systemSettings.logoPerusahaan}
                alt={systemSettings.namaPerusahaan}
                className="w-10 h-10 rounded-lg object-cover border border-[#DCE6DF]"
              />
              <div>
                <div className="font-display font-bold text-[#0F2418]">
                  {systemSettings.namaPerusahaan}
                </div>
                <div className="text-xs text-[#5D7567]">
                  {systemSettings.alamat} · {systemSettings.whatsapp}
                </div>
              </div>
            </div>

            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-[#5D7567]">Client</span>
                <span className="font-semibold">
                  {clients.find((c) => c.clientId === printing.clientId)?.namaClient ?? printing.clientId}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#5D7567]">Layanan</span>
                <span>
                  {services.find((s) => s.layananId === printing.layananId)?.namaPaket ?? printing.layananId}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#5D7567]">Tanggal Terbit</span>
                <span className="font-mono-num">{formatDateDDMMYYYY(printing.tanggalTerbit)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#5D7567]">Status</span>
                <span className="font-semibold">{printing.statusBayar}</span>
              </div>
              <div className="flex justify-between pt-2 border-t border-[#EBF2ED] text-base">
                <span className="font-bold">Total Nominal</span>
                <span className="font-mono-num font-bold text-[#15803D]">
                  {formatCurrency(printing.nominal)}
                </span>
              </div>
              {printing.catatan && (
                <p className="text-xs text-[#5D7567] pt-1">{printing.catatan}</p>
              )}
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
