import React, { useMemo, useState } from 'react';
import { Copy, MessageCircle, Plus } from 'lucide-react';
import { t } from '../../i18n/translations';
import {
  ClientItem,
  Language,
  ProgressLogItem,
  ServiceItem,
  SystemSettings,
  TemplateCategory,
  TemplateReportItem,
} from '../../types/agro';
import {
  buildWhatsAppUrl,
  formatCurrency,
  formatNumber,
  interpolateTemplate,
} from '../../utils/formatters';
import { CardMenuDropdown, ModalPopup, SearchableFilterDropdown } from '../ui/Controls';

interface LaporanViewProps {
  services: ServiceItem[];
  progressLogs: ProgressLogItem[];
  clients: ClientItem[];
  templates: TemplateReportItem[];
  systemSettings: SystemSettings;
  language: Language;
  onSaveTemplate: (tpl: TemplateReportItem, isNew: boolean) => void;
  onDeleteTemplate: (id: string) => void;
}

export const LaporanView: React.FC<LaporanViewProps> = ({
  services,
  progressLogs,
  clients,
  templates,
  systemSettings,
  language,
  onSaveTemplate,
  onDeleteTemplate,
}) => {
  const [filterSection, setFilterSection] = useState<'analisis' | 'templates'>('analisis');
  const [editing, setEditing] = useState<{ item: TemplateReportItem; isNew: boolean } | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const filterOptions = [
    { value: 'analisis', label: t(language, 'analisisLayanan') },
    { value: 'templates', label: `${t(language, 'templateDokumen')} & ${t(language, 'pesanWa')}` },
  ];

  const analysis = useMemo(() => {
    return (['Pendampingan', 'Pemulihan'] as const).map((jenis) => {
      const list = services.filter((s) => s.jenisLayanan === jenis);
      const logs = progressLogs.filter((l) => l.jenisLayanan === jenis);
      const avgProgress =
        logs.length > 0
          ? Math.round(logs.reduce((sum, l) => sum + l.persentase, 0) / logs.length)
          : 0;
      const totalContract = list.reduce((sum, s) => sum + s.totalBiaya, 0);
      const totalReceivable = list.reduce((sum, s) => sum + s.sisaPiutang, 0);
      return {
        jenis,
        totalCount: list.length,
        approvedCount: list.filter((s) => s.statusApproval === 'Approved').length,
        totalContract,
        totalPaid: totalContract - totalReceivable,
        totalReceivable,
        avgProgress,
      };
    });
  }, [services, progressLogs]);

  const sampleClient = clients[0];
  const sampleService = services[0];
  const sampleLog = progressLogs[0];

  const renderInterpolated = (tpl: TemplateReportItem) => {
    return interpolateTemplate(tpl.isiTemplateTeks, {
      nama_perusahaan: systemSettings.namaPerusahaan,
      nama_client: sampleClient?.namaClient ?? 'Budi Santoso',
      hal_yang_harus_dilakukan: sampleLog?.halYangHarusDilakukan ?? 'Aplikasi formula tahap 2',
      status_pembayaran: sampleService?.statusPembayaran ?? 'DP',
      nama_paket: sampleService?.namaPaket ?? 'Paket Pemulihan',
      total_biaya: formatNumber(sampleService?.totalBiaya ?? 3000000),
      tipe_dokumen: 'Invoice',
      dokumen_id: 'INV-2026-001',
      nominal: formatNumber(sampleService?.totalBiaya ?? 3000000),
    });
  };

  const openNewTemplate = () => {
    setEditing({
      isNew: true,
      item: {
        templateId: `TMP-${String(templates.length + 1).padStart(2, '0')}`,
        menuTerkait: 'Progress',
        tipeItem: 'Pesan WhatsApp',
        judulTemplate: '',
        isiTemplateTeks: 'Halo {{nama_client}}, ',
        variabelPlaceholder: '{{nama_client}}, {{hal_yang_harus_dilakukan}}, {{status_pembayaran}}',
      },
    });
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing || !editing.item.judulTemplate.trim()) return;
    onSaveTemplate(editing.item, editing.isNew);
    setEditing(null);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <h1 className="font-display text-xl sm:text-2xl font-bold text-[#0F2418]">
          Laporan & Template
        </h1>
        {filterSection === 'templates' && (
          <button
            type="button"
            onClick={openNewTemplate}
            className="min-h-[44px] px-4 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-sm font-semibold flex items-center justify-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            <span>Template</span>
          </button>
        )}
      </div>

      <SearchableFilterDropdown
        options={filterOptions}
        value={filterSection}
        onChange={(v) => setFilterSection(v as typeof filterSection)}
        searchPlaceholder={t(language, 'searchFilterPlaceholder')}
        className="w-full sm:w-72"
      />

      {filterSection === 'analisis' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {analysis.map((item) => (
            <div
              key={item.jenis}
              className="bg-white border border-[#DCE6DF] rounded-2xl p-5 space-y-3"
            >
              <div className="flex items-center justify-between">
                <h2 className="font-display text-base font-bold text-[#0F2418]">
                  Layanan {item.jenis}
                </h2>
                <span className="font-mono-num text-sm font-bold text-[#15803D]">
                  Avg {item.avgProgress}%
                </span>
              </div>

              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-[#5D7567]">Total Paket (Approved)</span>
                  <span className="font-mono-num font-semibold">
                    {formatNumber(item.totalCount)} ({formatNumber(item.approvedCount)})
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#5D7567]">Total Nilai Kontrak</span>
                  <span className="font-mono-num font-semibold">{formatCurrency(item.totalContract)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#5D7567]">Terbayar</span>
                  <span className="font-mono-num font-semibold text-[#15803D]">
                    {formatCurrency(item.totalPaid)}
                  </span>
                </div>
                <div className="flex justify-between pt-2 border-t border-[#EBF2ED]">
                  <span className="font-medium text-[#B45309]">Sisa Piutang</span>
                  <span className="font-mono-num font-bold text-[#B45309]">
                    {formatCurrency(item.totalReceivable)}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {templates.map((tpl) => {
            const previewMsg = renderInterpolated(tpl);
            return (
              <div
                key={tpl.templateId}
                className="bg-white border border-[#DCE6DF] rounded-2xl p-4 flex flex-col justify-between gap-3"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-mono-num text-[#5D7567]">
                        {tpl.templateId} · {tpl.menuTerkait} · {tpl.tipeItem}
                      </p>
                      <h3 className="font-display text-base font-bold text-[#0F2418] truncate">
                        {tpl.judulTemplate}
                      </h3>
                    </div>

                    <CardMenuDropdown
                      actions={[
                        {
                          label: t(language, 'edit'),
                          onClick: () => setEditing({ item: { ...tpl }, isNew: false }),
                        },
                        {
                          label: t(language, 'delete'),
                          danger: true,
                          onClick: () => onDeleteTemplate(tpl.templateId),
                        },
                      ]}
                    />
                  </div>

                  <p className="text-xs text-[#2D4537] bg-[#F7FAF8] border border-[#EBF2ED] rounded-xl p-3">
                    {previewMsg}
                  </p>
                </div>

                <div className="flex gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(previewMsg);
                      setCopiedId(tpl.templateId);
                      setTimeout(() => setCopiedId(null), 1500);
                    }}
                    className="flex-1 min-h-[40px] px-3 rounded-xl bg-[#F0F5F1] text-[#0F2418] text-xs font-semibold flex items-center justify-center gap-1.5"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>{copiedId === tpl.templateId ? 'Tersalin' : 'Salin'}</span>
                  </button>
                  {tpl.tipeItem === 'Pesan WhatsApp' && (
                    <a
                      href={buildWhatsAppUrl(sampleClient?.noWa ?? '', previewMsg)}
                      target="_blank"
                      rel="noreferrer"
                      className="flex-1 min-h-[40px] px-3 rounded-xl bg-[#EAF5EE] text-[#15803D] text-xs font-semibold flex items-center justify-center gap-1.5"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      <span>{t(language, 'sendWa')}</span>
                    </a>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Template Edit Modal */}
      <ModalPopup
        isOpen={Boolean(editing)}
        onClose={() => setEditing(null)}
        title={editing?.isNew ? 'Tambah Template' : 'Edit Template'}
      >
        {editing && (
          <form onSubmit={handleSave} className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#4A6355] mb-1">Menu Terkait</label>
                <select
                  value={editing.item.menuTerkait}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      item: { ...editing.item, menuTerkait: e.target.value },
                    })
                  }
                  className="w-full h-11 px-3 rounded-xl border border-[#DCE6DF] text-sm bg-white"
                >
                  <option value="Progress">Progress</option>
                  <option value="Office">Office</option>
                  <option value="Mitra">Mitra</option>
                  <option value="Layanan">Layanan</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#4A6355] mb-1">Tipe Item</label>
                <select
                  value={editing.item.tipeItem}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      item: { ...editing.item, tipeItem: e.target.value as TemplateCategory },
                    })
                  }
                  className="w-full h-11 px-3 rounded-xl border border-[#DCE6DF] text-sm bg-white"
                >
                  <option value="Pesan WhatsApp">Pesan WhatsApp</option>
                  <option value="Template Dokumen">Template Dokumen</option>
                  <option value="Analisis">Analisis</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#4A6355] mb-1">Judul Template *</label>
              <input
                type="text"
                value={editing.item.judulTemplate}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    item: { ...editing.item, judulTemplate: e.target.value },
                  })
                }
                className="w-full h-11 px-3 rounded-xl border border-[#DCE6DF] text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#4A6355] mb-1">Isi Template</label>
              <textarea
                rows={3}
                value={editing.item.isiTemplateTeks}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    item: { ...editing.item, isiTemplateTeks: e.target.value },
                  })
                }
                className="w-full p-3 rounded-xl border border-[#DCE6DF] text-sm"
              />
              <p className="text-[11px] text-[#5D7567] mt-1 font-mono-num">
                Placeholder: {'{{nama_client}}'}, {'{{hal_yang_harus_dilakukan}}'}, {'{{status_pembayaran}}'}
              </p>
            </div>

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
