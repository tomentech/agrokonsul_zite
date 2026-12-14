import React, { useMemo, useState } from 'react';
import { MessageCircle, Plus, Printer, Search } from 'lucide-react';
import { t } from '../../i18n/translations';
import {
  ClientItem,
  Language,
  ProgressLogItem,
  ServiceItem,
  ServiceType,
  SystemSettings,
  TemplateReportItem,
} from '../../types/agro';
import {
  buildWhatsAppUrl,
  formatDateDDMMYYYY,
  formatKg,
  getTodayIsoGMT7,
  interpolateTemplate,
} from '../../utils/formatters';
import { CardMenuDropdown, ModalPopup, SafeImage, SearchableFilterDropdown } from '../ui/Controls';

interface ProgressViewProps {
  progressLogs: ProgressLogItem[];
  services: ServiceItem[];
  clients: ClientItem[];
  templates: TemplateReportItem[];
  systemSettings: SystemSettings;
  language: Language;
  onSaveProgress: (item: ProgressLogItem, isNew: boolean) => void;
  onDeleteProgress: (progressId: string) => void;
}

export const ProgressView: React.FC<ProgressViewProps> = ({
  progressLogs,
  services,
  clients,
  templates,
  systemSettings,
  language,
  onSaveProgress,
  onDeleteProgress,
}) => {
  const [filterType, setFilterType] = useState<'all' | ServiceType>('all');
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState<{ item: ProgressLogItem; isNew: boolean } | null>(null);
  const [dosisText, setDosisText] = useState('');
  const [printing, setPrinting] = useState<ProgressLogItem | null>(null);
  const [formError, setFormError] = useState('');

  const typeOptions = [
    { value: 'all', label: `${t(language, 'all')} Progress` },
    { value: 'Pendampingan', label: t(language, 'pendampingan') },
    { value: 'Pemulihan', label: t(language, 'pemulihan') },
  ];

  const q = search.trim().toLowerCase();

  const filteredLogs = useMemo(() => {
    return progressLogs.filter((log) => {
      if (filterType !== 'all' && log.jenisLayanan !== filterType) return false;
      const client = clients.find((c) => c.clientId === log.clientId);
      const service = services.find((s) => s.layananId === log.layananId);
      return (
        !q ||
        log.progressId.toLowerCase().includes(q) ||
        log.tahapAtauKondisi.toLowerCase().includes(q) ||
        log.halYangHarusDilakukan.toLowerCase().includes(q) ||
        (log.nutrisi ?? '').toLowerCase().includes(q) ||
        (service?.labelLahan ?? '').toLowerCase().includes(q) ||
        (client?.namaClient ?? '').toLowerCase().includes(q)
      );
    });
  }, [progressLogs, filterType, q, clients, services]);

  const openEditor = (item: ProgressLogItem, isNew: boolean) => {
    setFormError('');
    setDosisText(item.dosisKg ? formatKg(item.dosisKg) : '');
    setEditing({ item, isNew });
  };

  const openNew = () => {
    const defaultSrv = services[0];
    openEditor(
      {
        progressId: `PRG-${String(progressLogs.length + 1).padStart(3, '0')}`,
        jenisLayanan: defaultSrv?.jenisLayanan ?? 'Pendampingan',
        layananId: defaultSrv?.layananId ?? '',
        clientId: defaultSrv?.clientId ?? clients[0]?.clientId ?? '',
        tanggal: getTodayIsoGMT7(),
        tahapAtauKondisi: '',
        halYangHarusDilakukan: '',
        persentase: 50,
        catatan: '',
        nutrisi: '',
        dosisKg: 0,
        dokumentasi: '',
      },
      true
    );
  };

  const handleDosisChange = (raw: string) => {
    // Allow digits, dot thousands separator, and comma decimal separator
    const cleaned = raw.replace(/[^0-9.,]/g, '');
    setDosisText(cleaned);
    const normalized = cleaned.replace(/\./g, '').replace(',', '.');
    const numeric = parseFloat(normalized);
    if (editing) {
      setEditing({
        ...editing,
        item: {
          ...editing.item,
          dosisKg: Number.isFinite(numeric) ? numeric : 0,
        },
      });
    }
  };

  const handleDocUpload = (file: File | undefined) => {
    if (!file || !editing) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setEditing({
          ...editing,
          item: { ...editing.item, dokumentasi: reader.result },
        });
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    const { item, isNew } = editing;
    if (!item.tahapAtauKondisi.trim() || !item.halYangHarusDilakukan.trim()) {
      setFormError(t(language, 'requiredError'));
      return;
    }
    onSaveProgress(item, isNew);
    setEditing(null);
  };

  const getWhatsAppHref = (log: ProgressLogItem) => {
    const client = clients.find((c) => c.clientId === log.clientId);
    const service = services.find((s) => s.layananId === log.layananId);
    const tpl =
      templates.find((tp) => tp.menuTerkait === 'Progress' && tp.tipeItem === 'Pesan WhatsApp') ??
      templates[0];
    const message = tpl
      ? interpolateTemplate(tpl.isiTemplateTeks, {
          nama_client: client?.namaClient ?? log.clientId,
          hal_yang_harus_dilakukan: log.halYangHarusDilakukan,
          status_pembayaran: service?.statusPembayaran ?? 'Aktif',
        })
      : `${client?.namaClient ?? ''}: ${log.halYangHarusDilakukan}`;
    return buildWhatsAppUrl(client?.noWa ?? '', message);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <h1 className="font-display text-xl sm:text-2xl font-bold text-[#0F2418]">
          Progress Lapangan
        </h1>
        <button
          type="button"
          onClick={openNew}
          className="min-h-[44px] px-4 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-sm font-semibold flex items-center justify-center gap-1.5 transition-colors"
        >
          <Plus className="w-4 h-4" />
          <span>Update Progress</span>
        </button>
      </div>

      <div className="flex flex-col sm:flex-row gap-2.5">
        <SearchableFilterDropdown
          options={typeOptions}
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

      {filteredLogs.length === 0 ? (
        <div className="bg-white border border-[#DCE6DF] rounded-2xl p-8 text-center text-sm text-[#5D7567]">
          {t(language, 'noData')}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {filteredLogs.map((log) => {
            const client = clients.find((c) => c.clientId === log.clientId);
            const service = services.find((s) => s.layananId === log.layananId);
            const needsAction = log.persentase < 50;

            return (
              <div
                key={log.progressId}
                className="bg-white border border-[#DCE6DF] rounded-2xl p-4 flex flex-col justify-between gap-3"
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-mono-num text-[#5D7567]">
                        {log.progressId} · {log.jenisLayanan} · {service?.labelLahan || '-'} · {formatDateDDMMYYYY(log.tanggal)}
                      </p>
                      <h3 className="font-display text-base font-bold text-[#0F2418] truncate">
                        {client?.namaClient ?? log.clientId}
                      </h3>
                      <p className="text-xs text-[#4A6355] truncate">
                        {service?.namaPaket ?? log.layananId} · {log.tahapAtauKondisi}
                      </p>
                    </div>

                    <CardMenuDropdown
                      actions={[
                        {
                          label: t(language, 'edit'),
                          onClick: () => openEditor({ ...log }, false),
                        },
                        {
                          label: t(language, 'printDoc'),
                          onClick: () => setPrinting(log),
                        },
                        {
                          label: t(language, 'delete'),
                          danger: true,
                          onClick: () => onDeleteProgress(log.progressId),
                        },
                      ]}
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className={needsAction ? 'font-semibold text-[#B45309]' : 'font-semibold text-[#15803D]'}>
                        {needsAction ? 'Perlu Tindakan' : 'On Track'}
                      </span>
                      <span className="font-mono-num font-bold text-[#0F2418]">{log.persentase}%</span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-[#EAF5EE] overflow-hidden">
                      <div
                        className={`h-full rounded-full ${needsAction ? 'bg-[#D97706]' : 'bg-[#15803D]'}`}
                        style={{ width: `${Math.min(100, Math.max(0, log.persentase))}%` }}
                      />
                    </div>
                  </div>

                  {(log.nutrisi || (log.dosisKg ?? 0) > 0) && (
                    <div className="rounded-xl bg-[#F7FAF8] border border-[#EBF2ED] px-3 py-2 flex items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-[#0F2418] truncate">
                        {log.nutrisi || '-'}
                      </span>
                      <span className="font-mono-num font-bold text-[#15803D] shrink-0">
                        {formatKg(log.dosisKg)} kg
                      </span>
                    </div>
                  )}

                  <p className="text-xs font-medium text-[#0F2418]">
                    {log.halYangHarusDilakukan}
                  </p>
                  {log.catatan && (
                    <p className="text-xs text-[#5D7567] line-clamp-2">{log.catatan}</p>
                  )}

                  {log.dokumentasi && (
                    <SafeImage
                      src={log.dokumentasi}
                      alt={log.tahapAtauKondisi}
                      className="w-full h-32 object-cover rounded-xl border border-[#DCE6DF]"
                    />
                  )}
                </div>

                <div className="pt-2.5 border-t border-[#EBF2ED] flex gap-2">
                  <button
                    type="button"
                    onClick={() => setPrinting(log)}
                    className="flex-1 min-h-[40px] px-3 rounded-xl bg-[#F0F5F1] hover:bg-[#DCE6DF] text-[#0F2418] text-xs font-semibold flex items-center justify-center gap-1.5"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>{t(language, 'printDoc')}</span>
                  </button>
                  <a
                    href={getWhatsAppHref(log)}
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
        title={editing?.isNew ? 'Update Progress / Tahapan Proses' : 'Edit Progress / Tahapan Proses'}
        maxWidthClass="max-w-xl"
      >
        {editing && (
          <form onSubmit={handleSave} className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#4A6355] mb-1">Jenis</label>
                <select
                  value={editing.item.jenisLayanan}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      item: { ...editing.item, jenisLayanan: e.target.value as ServiceType },
                    })
                  }
                  className="w-full h-11 px-3 rounded-xl border border-[#DCE6DF] text-sm bg-white"
                >
                  <option value="Pendampingan">Pendampingan</option>
                  <option value="Pemulihan">Pemulihan</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#4A6355] mb-1">Tanggal (GMT+7)</label>
                <input
                  type="date"
                  value={editing.item.tanggal}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      item: { ...editing.item, tanggal: e.target.value },
                    })
                  }
                  className="w-full h-11 px-3 rounded-xl border border-[#DCE6DF] text-sm font-mono-num"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#4A6355] mb-1">Layanan, Lahan & Client</label>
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
                      jenisLayanan: srv?.jenisLayanan ?? editing.item.jenisLayanan,
                    },
                  });
                }}
                className="w-full h-11 px-3 rounded-xl border border-[#DCE6DF] text-sm bg-white"
              >
                {services.map((s) => {
                  const cl = clients.find((c) => c.clientId === s.clientId);
                  return (
                    <option key={s.layananId} value={s.layananId}>
                      {s.layananId} · {s.labelLahan || '-'} · {cl?.namaClient ?? s.clientId} · {s.namaPaket}
                    </option>
                  );
                })}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#4A6355] mb-1">
                {editing.item.jenisLayanan === 'Pendampingan' ? 'Tahap Pendampingan *' : 'Kondisi Tanaman *'}
              </label>
              <input
                type="text"
                value={editing.item.tahapAtauKondisi}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    item: { ...editing.item, tahapAtauKondisi: e.target.value },
                  })
                }
                placeholder="Pemupukan Vegetatif (18 HST)"
                className="w-full h-11 px-3 rounded-xl border border-[#DCE6DF] text-sm"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[#4A6355] mb-1">
                  {t(language, 'nutrientLabel')}
                </label>
                <input
                  type="text"
                  value={editing.item.nutrisi ?? ''}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      item: { ...editing.item, nutrisi: e.target.value },
                    })
                  }
                  placeholder="BioNutri Akar & Daun / Kalsium Silika"
                  className="w-full h-11 px-3 rounded-xl border border-[#DCE6DF] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#4A6355] mb-1">
                  {t(language, 'dosageKgLabel')}
                </label>
                <input
                  type="text"
                  inputMode="decimal"
                  value={dosisText}
                  onChange={(e) => handleDosisChange(e.target.value)}
                  onBlur={() => {
                    if (editing.item.dosisKg) {
                      setDosisText(formatKg(editing.item.dosisKg));
                    }
                  }}
                  placeholder="2,5"
                  className="w-full h-11 px-3 rounded-xl border border-[#DCE6DF] text-sm font-mono-num"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#4A6355] mb-1">
                {t(language, 'notesLabel')} / Instruksi *
              </label>
              <textarea
                rows={2}
                value={editing.item.halYangHarusDilakukan}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    item: { ...editing.item, halYangHarusDilakukan: e.target.value },
                  })
                }
                className="w-full p-3 rounded-xl border border-[#DCE6DF] text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#4A6355] mb-1">
                {t(language, 'progressResultLabel')} ({editing.item.persentase}%)
              </label>
              <input
                type="range"
                min={0}
                max={100}
                value={editing.item.persentase}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    item: { ...editing.item, persentase: Number(e.target.value) },
                  })
                }
                className="w-full accent-[#15803D]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#4A6355] mb-1">Catatan Hasil</label>
              <input
                type="text"
                value={editing.item.catatan}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    item: { ...editing.item, catatan: e.target.value },
                  })
                }
                className="w-full h-11 px-3 rounded-xl border border-[#DCE6DF] text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#4A6355] mb-1">
                {t(language, 'documentationLabel')} (URL / Upload Foto)
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={editing.item.dokumentasi ?? ''}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      item: { ...editing.item, dokumentasi: e.target.value },
                    })
                  }
                  placeholder="/src/assets/images/..."
                  className="flex-1 h-11 px-3 rounded-xl border border-[#DCE6DF] text-xs"
                />
                <label className="min-h-[44px] px-3 rounded-xl border border-[#DCE6DF] bg-[#F7FAF8] text-xs font-semibold flex items-center cursor-pointer">
                  Upload
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => handleDocUpload(e.target.files?.[0])}
                  />
                </label>
              </div>
              {editing.item.dokumentasi && (
                <SafeImage
                  src={editing.item.dokumentasi}
                  alt="Dokumentasi"
                  className="mt-2 w-full h-32 object-cover rounded-xl border border-[#DCE6DF]"
                />
              )}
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

      {/* Printable Report Preview Modal */}
      <ModalPopup
        isOpen={Boolean(printing)}
        onClose={() => setPrinting(null)}
        title="Laporan Progress"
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
                  {systemSettings.whatsapp} · {systemSettings.email}
                </div>
              </div>
            </div>

            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-[#5D7567]">ID Laporan</span>
                <span className="font-mono-num font-semibold">{printing.progressId}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#5D7567]">Client</span>
                <span className="font-semibold">
                  {clients.find((c) => c.clientId === printing.clientId)?.namaClient ?? printing.clientId}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#5D7567]">{t(language, 'fieldLabelText')}</span>
                <span className="font-semibold">
                  {services.find((s) => s.layananId === printing.layananId)?.labelLahan || '-'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#5D7567]">Tanggal</span>
                <span className="font-mono-num">{formatDateDDMMYYYY(printing.tanggal)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#5D7567]">{t(language, 'nutrientLabel')}</span>
                <span className="font-medium">{printing.nutrisi || '-'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#5D7567]">{t(language, 'dosageKgLabel')}</span>
                <span className="font-mono-num font-semibold">{formatKg(printing.dosisKg)} kg</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#5D7567]">{t(language, 'progressResultLabel')}</span>
                <span className="font-mono-num font-bold text-[#15803D]">{printing.persentase}%</span>
              </div>
              <div className="pt-2 border-t border-[#EBF2ED]">
                <div className="text-xs text-[#5D7567]">Tahap / Kondisi</div>
                <div className="font-medium">{printing.tahapAtauKondisi}</div>
              </div>
              <div>
                <div className="text-xs text-[#5D7567]">{t(language, 'notesLabel')}</div>
                <div className="font-medium">{printing.halYangHarusDilakukan}</div>
              </div>
              <div>
                <div className="text-xs text-[#5D7567]">Catatan</div>
                <div>{printing.catatan || '-'}</div>
              </div>
              {printing.dokumentasi && (
                <div>
                  <div className="text-xs text-[#5D7567] mb-1">{t(language, 'documentationLabel')}</div>
                  <SafeImage
                    src={printing.dokumentasi}
                    alt={printing.tahapAtauKondisi}
                    className="w-full h-40 object-cover rounded-xl border border-[#DCE6DF]"
                  />
                </div>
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
