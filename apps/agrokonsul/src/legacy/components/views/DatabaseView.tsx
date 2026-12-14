import React, { useState } from 'react';
import { ExternalLink, FolderOpen, Plus, RefreshCw, RotateCcw } from 'lucide-react';
import { t } from '../../i18n/translations';
import {
  checkSpreadsheetHealth,
  syncDomainToGas,
} from '../../services/storageService';
import {
  AppDatabaseState,
  Language,
  SpreadsheetConfigItem,
  TeraboxFolderItem,
} from '../../types/agro';
import { formatDateTimeGMT7 } from '../../utils/formatters';
import { ModalPopup, SearchableFilterDropdown } from '../ui/Controls';

interface DatabaseViewProps {
  db: AppDatabaseState;
  language: Language;
  onUpdateSpreadsheet: (item: SpreadsheetConfigItem) => void;
  onSaveTerabox: (item: TeraboxFolderItem, isNew: boolean) => void;
  onDeleteTerabox: (id: string) => void;
  onResetDummy: () => void;
}

export const DatabaseView: React.FC<DatabaseViewProps> = ({
  db,
  language,
  onUpdateSpreadsheet,
  onSaveTerabox,
  onDeleteTerabox,
  onResetDummy,
}) => {
  const [section, setSection] = useState<'spreadsheets' | 'terabox'>('spreadsheets');
  const [editingSheet, setEditingSheet] = useState<SpreadsheetConfigItem | null>(null);
  const [editingTerabox, setEditingTerabox] = useState<{ item: TeraboxFolderItem; isNew: boolean } | null>(null);
  const [statusMessage, setStatusMessage] = useState('');

  const sectionOptions = [
    { value: 'spreadsheets', label: `${t(language, 'spreadsheets')} (12)` },
    { value: 'terabox', label: t(language, 'terabox') },
  ];

  const handleTestSheet = async (sheet: SpreadsheetConfigItem) => {
    const res = await checkSpreadsheetHealth(sheet);
    onUpdateSpreadsheet({
      ...sheet,
      statusKoneksi: res.status,
      lastSync: formatDateTimeGMT7(),
    });
    setStatusMessage(`${sheet.namaFile}: ${res.message}`);
  };

  const handleSyncSheet = async (sheet: SpreadsheetConfigItem) => {
    const domainKey = sheet.domain as keyof AppDatabaseState;
    const payload = db[domainKey] ?? [];
    const res = await syncDomainToGas(sheet, payload);
    onUpdateSpreadsheet({
      ...sheet,
      statusKoneksi: res.ok ? (sheet.gasWebAppUrl ? 'Terhubung' : 'Lokal') : 'Gagal',
      lastSync: formatDateTimeGMT7(),
    });
    setStatusMessage(`${sheet.namaFile}: ${res.message}`);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <h1 className="font-display text-xl sm:text-2xl font-bold text-[#0F2418]">
          Database & Terabox
        </h1>

        <div className="flex flex-wrap gap-2">
          {section === 'terabox' && (
            <button
              type="button"
              onClick={() =>
                setEditingTerabox({
                  isNew: true,
                  item: {
                    id: `TBX-${String(db.teraboxFolders.length + 1).padStart(2, '0')}`,
                    namaFolder: '',
                    kategori: 'Lapangan',
                    linkFolder: 'https://www.terabox.com/',
                    keterangan: '',
                  },
                })
              }
              className="min-h-[44px] px-4 rounded-xl bg-[#15803D] text-white text-sm font-semibold flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              <span>Terabox</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              onResetDummy();
              setStatusMessage('Data contoh PRD berhasil dimuat ulang.');
            }}
            className="min-h-[44px] px-4 rounded-xl border border-[#DCE6DF] bg-white hover:bg-[#F0F5F1] text-[#0F2418] text-xs sm:text-sm font-semibold flex items-center gap-1.5"
          >
            <RotateCcw className="w-4 h-4 text-[#15803D]" />
            <span>{t(language, 'resetDummy')}</span>
          </button>
        </div>
      </div>

      <SearchableFilterDropdown
        options={sectionOptions}
        value={section}
        onChange={(v) => setSection(v as typeof section)}
        searchPlaceholder={t(language, 'searchFilterPlaceholder')}
        className="w-full sm:w-72"
      />

      {statusMessage && (
        <div className="bg-[#EAF5EE] border border-[#15803D]/30 text-[#15803D] text-xs font-medium rounded-xl px-4 py-2.5">
          {statusMessage}
        </div>
      )}

      {section === 'spreadsheets' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {db.spreadsheets.map((sheet) => (
            <div
              key={sheet.id}
              className="bg-white border border-[#DCE6DF] rounded-2xl p-4 flex flex-col justify-between gap-3"
            >
              <div className="space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-mono-num text-[#5D7567]">
                    File {sheet.kode.toUpperCase()} · {sheet.id}
                  </span>
                  <span
                    className={`text-xs font-semibold ${
                      sheet.statusKoneksi === 'Terhubung'
                        ? 'text-[#15803D]'
                        : sheet.statusKoneksi === 'Gagal'
                        ? 'text-[#DC2626]'
                        : 'text-[#4A6355]'
                    }`}
                  >
                    {sheet.statusKoneksi}
                  </span>
                </div>
                <h3 className="font-display text-sm font-bold text-[#0F2418]">
                  {sheet.namaFile}
                </h3>
                <p className="text-xs text-[#5D7567] truncate">
                  {sheet.gasWebAppUrl || 'Penyimpanan Lokal Aktif'}
                </p>
                {sheet.lastSync && (
                  <p className="text-[11px] font-mono-num text-[#7B9284]">{sheet.lastSync}</p>
                )}
              </div>

              <div className="pt-2.5 border-t border-[#EBF2ED] flex gap-2">
                <button
                  type="button"
                  onClick={() => setEditingSheet({ ...sheet })}
                  className="flex-1 min-h-[40px] px-3 rounded-xl bg-[#F0F5F1] hover:bg-[#DCE6DF] text-[#0F2418] text-xs font-semibold"
                >
                  Konfigurasi
                </button>
                <button
                  type="button"
                  onClick={() => handleTestSheet(sheet)}
                  className="min-h-[40px] px-3 rounded-xl bg-[#EAF5EE] hover:bg-[#DCF0E3] text-[#15803D] text-xs font-semibold"
                >
                  Cek
                </button>
                <button
                  type="button"
                  onClick={() => handleSyncSheet(sheet)}
                  className="min-h-[40px] px-3 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-xs font-semibold flex items-center gap-1"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Sync</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {db.teraboxFolders.map((tbx) => (
            <div
              key={tbx.id}
              className="bg-white border border-[#DCE6DF] rounded-2xl p-4 flex flex-col justify-between gap-3"
            >
              <div className="space-y-1">
                <p className="text-xs font-mono-num text-[#5D7567]">
                  {tbx.id} · {tbx.kategori}
                </p>
                <h3 className="font-display text-base font-bold text-[#0F2418] flex items-center gap-2">
                  <FolderOpen className="w-4 h-4 text-[#15803D] shrink-0" />
                  <span className="truncate">{tbx.namaFolder}</span>
                </h3>
                <p className="text-xs text-[#4A6355] line-clamp-2">{tbx.keterangan}</p>
              </div>

              <div className="pt-2.5 border-t border-[#EBF2ED] flex gap-2">
                <a
                  href={tbx.linkFolder}
                  target="_blank"
                  rel="noreferrer"
                  className="flex-1 min-h-[40px] px-3 rounded-xl bg-[#EAF5EE] hover:bg-[#DCF0E3] text-[#15803D] text-xs font-semibold flex items-center justify-center gap-1.5"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Buka Folder</span>
                </a>
                <button
                  type="button"
                  onClick={() => setEditingTerabox({ item: { ...tbx }, isNew: false })}
                  className="min-h-[40px] px-3 rounded-xl bg-[#F0F5F1] text-[#0F2418] text-xs font-semibold"
                >
                  {t(language, 'edit')}
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteTerabox(tbx.id)}
                  className="min-h-[40px] px-3 rounded-xl text-[#DC2626] hover:bg-red-50 text-xs font-semibold"
                >
                  {t(language, 'delete')}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Spreadsheet Config Modal */}
      <ModalPopup
        isOpen={Boolean(editingSheet)}
        onClose={() => setEditingSheet(null)}
        title={editingSheet?.namaFile}
      >
        {editingSheet && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              onUpdateSpreadsheet(editingSheet);
              setEditingSheet(null);
            }}
            className="space-y-3"
          >
            <div>
              <label className="block text-xs font-medium text-[#4A6355] mb-1">Google Spreadsheet ID</label>
              <input
                type="text"
                value={editingSheet.spreadsheetId}
                onChange={(e) =>
                  setEditingSheet({ ...editingSheet, spreadsheetId: e.target.value })
                }
                placeholder="1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms"
                className="w-full h-11 px-3 rounded-xl border border-[#DCE6DF] text-sm font-mono-num"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#4A6355] mb-1">
                Google Apps Script Web App URL
              </label>
              <input
                type="url"
                value={editingSheet.gasWebAppUrl}
                onChange={(e) =>
                  setEditingSheet({ ...editingSheet, gasWebAppUrl: e.target.value })
                }
                placeholder="https://script.google.com/macros/s/.../exec"
                className="w-full h-11 px-3 rounded-xl border border-[#DCE6DF] text-xs font-mono-num"
              />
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

      {/* Terabox Folder Modal */}
      <ModalPopup
        isOpen={Boolean(editingTerabox)}
        onClose={() => setEditingTerabox(null)}
        title={editingTerabox?.isNew ? 'Tambah Folder Terabox' : 'Edit Folder Terabox'}
      >
        {editingTerabox && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!editingTerabox.item.namaFolder.trim()) return;
              onSaveTerabox(editingTerabox.item, editingTerabox.isNew);
              setEditingTerabox(null);
            }}
            className="space-y-3"
          >
            <div>
              <label className="block text-xs font-medium text-[#4A6355] mb-1">Nama Folder *</label>
              <input
                type="text"
                value={editingTerabox.item.namaFolder}
                onChange={(e) =>
                  setEditingTerabox({
                    ...editingTerabox,
                    item: { ...editingTerabox.item, namaFolder: e.target.value },
                  })
                }
                className="w-full h-11 px-3 rounded-xl border border-[#DCE6DF] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4A6355] mb-1">Kategori</label>
              <input
                type="text"
                value={editingTerabox.item.kategori}
                onChange={(e) =>
                  setEditingTerabox({
                    ...editingTerabox,
                    item: { ...editingTerabox.item, kategori: e.target.value },
                  })
                }
                className="w-full h-11 px-3 rounded-xl border border-[#DCE6DF] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4A6355] mb-1">Link Folder Terabox *</label>
              <input
                type="url"
                value={editingTerabox.item.linkFolder}
                onChange={(e) =>
                  setEditingTerabox({
                    ...editingTerabox,
                    item: { ...editingTerabox.item, linkFolder: e.target.value },
                  })
                }
                className="w-full h-11 px-3 rounded-xl border border-[#DCE6DF] text-xs font-mono-num"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4A6355] mb-1">Keterangan</label>
              <input
                type="text"
                value={editingTerabox.item.keterangan}
                onChange={(e) =>
                  setEditingTerabox({
                    ...editingTerabox,
                    item: { ...editingTerabox.item, keterangan: e.target.value },
                  })
                }
                className="w-full h-11 px-3 rounded-xl border border-[#DCE6DF] text-sm"
              />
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
