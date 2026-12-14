import React, { useMemo, useState } from 'react';
import { CheckCircle2, ExternalLink, FilePlus2, ListChecks, Mountain, Plus, Search } from 'lucide-react';
import { t } from '../../i18n/translations';
import {
  ClientItem,
  Language,
  MaterialProductItem,
  PaymentStatus,
  ProgressLogItem,
  ServiceItem,
  ServiceType,
  SupplierItem,
} from '../../types/agro';
import { buildLandMapHref } from '../../utils/elevationDetector';
import {
  buildMaterialId,
  formatCurrency,
  formatDateDDMMYYYY,
  formatKg,
  formatNumber,
  getTodayIsoGMT7,
} from '../../utils/formatters';
import {
  CardMenuDropdown,
  FormattedNumberInput,
  ModalPopup,
  SafeImage,
  SearchableFilterDropdown,
} from '../ui/Controls';
import { LandLocationElevationField, LandLocationMapPreview } from '../ui/LandLocationElevationField';

interface LayananViewProps {
  services: ServiceItem[];
  progressLogs: ProgressLogItem[];
  materials: MaterialProductItem[];
  clients: ClientItem[];
  suppliers: SupplierItem[];
  language: Language;
  onSaveMaterial: (item: MaterialProductItem, isNew: boolean) => void;
  onDeleteMaterial: (id: string) => void;
  onSaveService: (item: ServiceItem, isNew: boolean) => void;
  onApproveService: (layananId: string) => void;
  onDeleteService: (layananId: string) => void;
  onCreateInvoiceFromService: (service: ServiceItem) => void;
  onNavigateToProgress: () => void;
}

export const LayananView: React.FC<LayananViewProps> = ({
  services,
  progressLogs,
  materials,
  clients,
  suppliers,
  language,
  onSaveMaterial,
  onDeleteMaterial,
  onSaveService,
  onApproveService,
  onDeleteService,
  onCreateInvoiceFromService,
  onNavigateToProgress,
}) => {
  const [filterType, setFilterType] = useState<'produk' | 'pendampingan' | 'pemulihan' | 'all_services'>('produk');
  const [search, setSearch] = useState('');

  const [editingMaterial, setEditingMaterial] = useState<{ item: MaterialProductItem; isNew: boolean } | null>(null);
  const [previewMaterial, setPreviewMaterial] = useState<MaterialProductItem | null>(null);
  const [editingService, setEditingService] = useState<{ item: ServiceItem; isNew: boolean } | null>(null);
  const [previewService, setPreviewService] = useState<ServiceItem | null>(null);
  const [formError, setFormError] = useState('');

  const filterOptions = [
    { value: 'produk', label: t(language, 'produkMaterial') },
    { value: 'all_services', label: `${t(language, 'pendampingan')} & ${t(language, 'pemulihan')}` },
    { value: 'pendampingan', label: t(language, 'pendampingan') },
    { value: 'pemulihan', label: t(language, 'pemulihan') },
  ];

  const q = search.trim().toLowerCase();

  const filteredMaterials = useMemo(() => {
    if (filterType !== 'produk') return [];
    return materials.filter(
      (m) =>
        !q ||
        m.id.toLowerCase().includes(q) ||
        m.material.toLowerCase().includes(q) ||
        m.brand.toLowerCase().includes(q) ||
        m.kategori.toLowerCase().includes(q) ||
        m.tipe.toLowerCase().includes(q)
    );
  }, [materials, filterType, q]);

  const filteredServices = useMemo(() => {
    if (filterType === 'produk') return [];
    return services.filter((s) => {
      if (filterType === 'pendampingan' && s.jenisLayanan !== 'Pendampingan') return false;
      if (filterType === 'pemulihan' && s.jenisLayanan !== 'Pemulihan') return false;
      const clientName = clients.find((c) => c.clientId === s.clientId)?.namaClient ?? '';
      return (
        !q ||
        s.layananId.toLowerCase().includes(q) ||
        s.namaPaket.toLowerCase().includes(q) ||
        clientName.toLowerCase().includes(q)
      );
    });
  }, [services, clients, filterType, q]);

  const openNewMaterial = () => {
    setFormError('');
    const cat = '01';
    const brd = '01';
    const mat = String(materials.length + 1).padStart(3, '0');
    const typ = '0001';
    setEditingMaterial({
      isNew: true,
      item: {
        id: buildMaterialId(cat, brd, mat, typ),
        urutanKategori: cat,
        urutanBrand: brd,
        urutanMaterial: mat,
        urutanTipe: typ,
        tanggalUpdate: getTodayIsoGMT7(),
        kategori: 'Nutrisi',
        brand: '',
        material: '',
        tipe: '',
        komposisiNutrisi: '',
        formulaAplikasi: '',
        hargaSatuan: 0,
        stok: 0,
        lokasiRuang: 'Gudang Utama',
        lokasiRak: 'Rak A-01',
        previewGambar: '',
      },
    });
  };

  const handleDuplicateMaterial = (item: MaterialProductItem) => {
    const nextTypeNum = String(materials.length + 1).padStart(4, '0');
    const copy: MaterialProductItem = {
      ...item,
      urutanTipe: nextTypeNum,
      id: buildMaterialId(item.urutanKategori, item.urutanBrand, item.urutanMaterial, nextTypeNum),
      material: `${item.material} (Salinan)`,
      tanggalUpdate: getTodayIsoGMT7(),
    };
    onSaveMaterial(copy, true);
  };

  const handleMaterialImageUpload = (file: File | undefined) => {
    if (!file || !editingMaterial) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setEditingMaterial({
          ...editingMaterial,
          item: { ...editingMaterial.item, previewGambar: reader.result },
        });
      }
    };
    reader.readAsDataURL(file);
  };

  const submitMaterial = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingMaterial) return;
    const { item, isNew } = editingMaterial;
    if (!item.kategori.trim() || !item.brand.trim() || !item.material.trim()) {
      setFormError(t(language, 'requiredError'));
      return;
    }
    const computedId = buildMaterialId(
      item.urutanKategori,
      item.urutanBrand,
      item.urutanMaterial,
      item.urutanTipe
    );
    onSaveMaterial(
      {
        ...item,
        id: computedId,
        tanggalUpdate: getTodayIsoGMT7(),
      },
      isNew
    );
    setEditingMaterial(null);
  };

  const openNewService = (jenis: ServiceType) => {
    setFormError('');
    const nextId = `LYN-${String(services.length + 1).padStart(3, '0')}`;
    const today = getTodayIsoGMT7();
    setEditingService({
      isNew: true,
      item: {
        layananId: nextId,
        jenisLayanan: jenis,
        clientId: clients[0]?.clientId ?? '',
        supplierId: suppliers[0]?.supplierId ?? '',
        namaPaket: '',
        rencanaTindakan: '',
        statusApproval: 'Entry',
        statusPembayaran: 'DP',
        totalBiaya: 0,
        nominalDp: 0,
        sisaPiutang: 0,
        tanggalDibuat: today,
        labelLahan: 'Sawah 1',
        kendala: '',
        komoditas: 'Bawang Merah',
        varietas: '',
        totalBenihKg: 0,
        pengalamanTanam: '',
        lokasiLahanLink: '',
        ketinggianMdpl: 0,
        tanggalTanam: today,
        estimasiPanen: '',
        mulaiLayanan: today,
        akhirLayanan: '',
      },
    });
  };

  const submitService = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingService) return;
    const { item, isNew } = editingService;
    if (!item.namaPaket.trim() || !item.clientId) {
      setFormError(t(language, 'requiredError'));
      return;
    }
    if (item.totalBiaya <= 0) {
      setFormError(t(language, 'invalidNumberError'));
      return;
    }
    if (!item.statusPembayaran) {
      setFormError(t(language, 'paymentStatusError'));
      return;
    }
    const paid = item.statusPembayaran === 'Lunas' ? item.totalBiaya : Math.min(item.nominalDp, item.totalBiaya);
    const remaining = Math.max(0, item.totalBiaya - paid);
    onSaveService(
      {
        ...item,
        nominalDp: paid,
        sisaPiutang: remaining,
      },
      isNew
    );
    setEditingService(null);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <h1 className="font-display text-xl sm:text-2xl font-bold text-[#0F2418]">
          Layanan & Material
        </h1>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={openNewMaterial}
            className="min-h-[44px] px-4 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-sm font-semibold flex items-center gap-1.5 transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Material</span>
          </button>
          <button
            type="button"
            onClick={() => openNewService(filterType === 'pendampingan' ? 'Pendampingan' : 'Pemulihan')}
            className="min-h-[44px] px-4 rounded-xl border border-[#15803D] bg-white hover:bg-[#EAF5EE] text-[#15803D] text-sm font-semibold flex items-center gap-1.5 transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Layanan</span>
          </button>
        </div>
      </div>

      {/* Single-Row Searchable Filter + Search */}
      <div className="flex flex-col sm:flex-row gap-2.5">
        <SearchableFilterDropdown
          options={filterOptions}
          value={filterType}
          onChange={(v) => setFilterType(v as typeof filterType)}
          searchPlaceholder={t(language, 'searchFilterPlaceholder')}
          className="w-full sm:w-64 shrink-0"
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

      {/* Material & Product Card Grid */}
      {filterType === 'produk' && (
        filteredMaterials.length === 0 ? (
          <div className="bg-white border border-[#DCE6DF] rounded-2xl p-8 text-center text-sm text-[#5D7567]">
            {t(language, 'noData')}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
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
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 space-y-1">
                      <p className="text-xs font-mono-num font-semibold text-[#15803D]">
                        {mat.id} · {formatDateDDMMYYYY(mat.tanggalUpdate)}
                      </p>
                      <h3 className="font-display text-base font-bold text-[#0F2418] truncate">
                        {mat.material}
                      </h3>
                      <p className="text-xs text-[#4A6355] truncate">
                        {mat.kategori} · {mat.brand} · {mat.tipe}
                      </p>
                      {mat.komposisiNutrisi && (
                        <p className="text-xs text-[#5D7567] line-clamp-1">
                          {mat.komposisiNutrisi} · {mat.formulaAplikasi}
                        </p>
                      )}
                    </div>

                    <CardMenuDropdown
                      actions={[
                        {
                          label: t(language, 'edit'),
                          onClick: () => {
                            setFormError('');
                            setEditingMaterial({ item: { ...mat }, isNew: false });
                          },
                        },
                        {
                          label: t(language, 'preview'),
                          onClick: () => setPreviewMaterial(mat),
                        },
                        {
                          label: t(language, 'duplicate'),
                          onClick: () => handleDuplicateMaterial(mat),
                        },
                        {
                          label: t(language, 'delete'),
                          danger: true,
                          onClick: () => onDeleteMaterial(mat.id),
                        },
                      ]}
                    />
                  </div>

                  <div className="pt-2.5 border-t border-[#EBF2ED] flex items-center justify-between text-xs gap-2">
                    <div className="text-[#4A6355] truncate">
                      {mat.lokasiRuang} · {mat.lokasiRak}
                    </div>
                    <div className="font-mono-num font-bold text-[#0F2418] shrink-0">
                      {formatCurrency(mat.hargaSatuan)} · Stok {formatNumber(mat.stok)}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )
      )}

      {/* Services Cards (Pendampingan & Pemulihan) */}
      {filterType !== 'produk' && (
        filteredServices.length === 0 ? (
          <div className="bg-white border border-[#DCE6DF] rounded-2xl p-8 text-center text-sm text-[#5D7567]">
            {t(language, 'noData')}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {filteredServices.map((srv) => {
              const client = clients.find((c) => c.clientId === srv.clientId);
              const srvLogs = progressLogs.filter((p) => p.layananId === srv.layananId);
              const avgPct =
                srvLogs.length > 0
                  ? Math.round(srvLogs.reduce((acc, p) => acc + p.persentase, 0) / srvLogs.length)
                  : 0;
              return (
                <div
                  key={srv.layananId}
                  className="bg-white border border-[#DCE6DF] rounded-2xl p-4 flex flex-col justify-between gap-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 space-y-1">
                      <p className="text-xs font-mono-num text-[#5D7567]">
                        {srv.layananId} · {srv.jenisLayanan} · {srv.labelLahan || '-'}
                      </p>
                      <h3 className="font-display text-base font-bold text-[#0F2418] truncate">
                        {srv.namaPaket}
                      </h3>
                      <p className="text-xs font-medium text-[#2D4537] truncate">
                        {client?.namaClient ?? srv.clientId} · {srv.komoditas || 'Bawang Merah'}
                        {srv.varietas ? ` (${srv.varietas})` : ''}
                      </p>
                      <p className="text-xs text-[#5D7567] line-clamp-2">
                        {srv.kendala || srv.rencanaTindakan}
                      </p>
                    </div>

                    <CardMenuDropdown
                      actions={[
                        {
                          label: t(language, 'preview'),
                          onClick: () => setPreviewService(srv),
                        },
                        {
                          label: t(language, 'edit'),
                          onClick: () => {
                            setFormError('');
                            setEditingService({ item: { ...srv }, isNew: false });
                          },
                        },
                        {
                          label: 'Buat Dokumen Office',
                          onClick: () => onCreateInvoiceFromService(srv),
                        },
                        {
                          label: t(language, 'delete'),
                          danger: true,
                          onClick: () => onDeleteService(srv.layananId),
                        },
                      ]}
                    />
                  </div>

                  <div className="pt-2.5 border-t border-[#EBF2ED] space-y-2">
                    <div className="flex items-center justify-between text-xs font-mono-num">
                      <span className="text-[#5D7567]">
                        {srv.ketinggianMdpl ? `${formatNumber(srv.ketinggianMdpl)} mdpl · ` : ''}
                        {srvLogs.length} tahap ({avgPct}%)
                      </span>
                      <span
                        className={`font-semibold ${
                          srv.statusPembayaran === 'Lunas' ? 'text-[#15803D]' : 'text-[#B45309]'
                        }`}
                      >
                        {srv.statusPembayaran} · {formatCurrency(srv.sisaPiutang)}
                      </span>
                    </div>

                    <div className="flex gap-2">
                      {srv.statusApproval === 'Entry' && (
                        <button
                          type="button"
                          onClick={() => onApproveService(srv.layananId)}
                          className="flex-1 min-h-[40px] px-3 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-xs font-semibold flex items-center justify-center gap-1.5"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>{t(language, 'approve')}</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setPreviewService(srv)}
                        className="flex-1 min-h-[40px] px-3 rounded-xl bg-[#F0F5F1] hover:bg-[#DCE6DF] text-[#0F2418] text-xs font-semibold flex items-center justify-center gap-1.5"
                      >
                        <ListChecks className="w-3.5 h-3.5" />
                        <span>{t(language, 'preview')}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onCreateInvoiceFromService(srv)}
                        className="flex-1 min-h-[40px] px-3 rounded-xl bg-[#EAF5EE] hover:bg-[#DCF0E3] text-[#15803D] text-xs font-semibold flex items-center justify-center gap-1.5"
                      >
                        <FilePlus2 className="w-3.5 h-3.5" />
                        <span>Invoice</span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )
      )}

      {/* Material Add/Edit Modal (click-outside to close) */}
      <ModalPopup
        isOpen={Boolean(editingMaterial)}
        onClose={() => setEditingMaterial(null)}
        title={editingMaterial?.isNew ? `${t(language, 'add')} Produk & Material` : `${t(language, 'edit')} Produk & Material`}
      >
        {editingMaterial && (
          <form onSubmit={submitMaterial} className="space-y-3">
            <div className="bg-[#F7FAF8] border border-[#DCE6DF] rounded-xl p-3">
              <div className="text-xs text-[#5D7567] mb-1.5">
                ID Format (Kat ## · Brand ## · Mat ### · Tipe ####)
              </div>
              <div className="grid grid-cols-4 gap-2">
                <input
                  type="text"
                  maxLength={2}
                  value={editingMaterial.item.urutanKategori}
                  onChange={(e) =>
                    setEditingMaterial({
                      ...editingMaterial,
                      item: { ...editingMaterial.item, urutanKategori: e.target.value },
                    })
                  }
                  placeholder="01"
                  className="h-10 px-2.5 rounded-lg border border-[#DCE6DF] bg-white text-sm font-mono-num text-center"
                />
                <input
                  type="text"
                  maxLength={2}
                  value={editingMaterial.item.urutanBrand}
                  onChange={(e) =>
                    setEditingMaterial({
                      ...editingMaterial,
                      item: { ...editingMaterial.item, urutanBrand: e.target.value },
                    })
                  }
                  placeholder="01"
                  className="h-10 px-2.5 rounded-lg border border-[#DCE6DF] bg-white text-sm font-mono-num text-center"
                />
                <input
                  type="text"
                  maxLength={3}
                  value={editingMaterial.item.urutanMaterial}
                  onChange={(e) =>
                    setEditingMaterial({
                      ...editingMaterial,
                      item: { ...editingMaterial.item, urutanMaterial: e.target.value },
                    })
                  }
                  placeholder="001"
                  className="h-10 px-2.5 rounded-lg border border-[#DCE6DF] bg-white text-sm font-mono-num text-center"
                />
                <input
                  type="text"
                  maxLength={4}
                  value={editingMaterial.item.urutanTipe}
                  onChange={(e) =>
                    setEditingMaterial({
                      ...editingMaterial,
                      item: { ...editingMaterial.item, urutanTipe: e.target.value },
                    })
                  }
                  placeholder="0001"
                  className="h-10 px-2.5 rounded-lg border border-[#DCE6DF] bg-white text-sm font-mono-num text-center"
                />
              </div>
              <p className="text-xs font-mono-num font-bold text-[#15803D] mt-2">
                ID: {buildMaterialId(
                  editingMaterial.item.urutanKategori,
                  editingMaterial.item.urutanBrand,
                  editingMaterial.item.urutanMaterial,
                  editingMaterial.item.urutanTipe
                )}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#4A6355] mb-1">Kategori *</label>
                <input
                  type="text"
                  value={editingMaterial.item.kategori}
                  onChange={(e) =>
                    setEditingMaterial({
                      ...editingMaterial,
                      item: { ...editingMaterial.item, kategori: e.target.value },
                    })
                  }
                  placeholder="Nutrisi Cair"
                  className="w-full h-11 px-3 rounded-xl border border-[#DCE6DF] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#4A6355] mb-1">Brand *</label>
                <input
                  type="text"
                  value={editingMaterial.item.brand}
                  onChange={(e) =>
                    setEditingMaterial({
                      ...editingMaterial,
                      item: { ...editingMaterial.item, brand: e.target.value },
                    })
                  }
                  placeholder="BioNutri"
                  className="w-full h-11 px-3 rounded-xl border border-[#DCE6DF] text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#4A6355] mb-1">Material / Produk *</label>
                <input
                  type="text"
                  value={editingMaterial.item.material}
                  onChange={(e) =>
                    setEditingMaterial({
                      ...editingMaterial,
                      item: { ...editingMaterial.item, material: e.target.value },
                    })
                  }
                  className="w-full h-11 px-3 rounded-xl border border-[#DCE6DF] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#4A6355] mb-1">Tipe / Varian</label>
                <input
                  type="text"
                  value={editingMaterial.item.tipe}
                  onChange={(e) =>
                    setEditingMaterial({
                      ...editingMaterial,
                      item: { ...editingMaterial.item, tipe: e.target.value },
                    })
                  }
                  placeholder="Botol 1L / Merah"
                  className="w-full h-11 px-3 rounded-xl border border-[#DCE6DF] text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#4A6355] mb-1">Komposisi Nutrisi</label>
                <input
                  type="text"
                  value={editingMaterial.item.komposisiNutrisi}
                  onChange={(e) =>
                    setEditingMaterial({
                      ...editingMaterial,
                      item: { ...editingMaterial.item, komposisiNutrisi: e.target.value },
                    })
                  }
                  className="w-full h-11 px-3 rounded-xl border border-[#DCE6DF] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#4A6355] mb-1">Formula Aplikasi</label>
                <input
                  type="text"
                  value={editingMaterial.item.formulaAplikasi}
                  onChange={(e) =>
                    setEditingMaterial({
                      ...editingMaterial,
                      item: { ...editingMaterial.item, formulaAplikasi: e.target.value },
                    })
                  }
                  className="w-full h-11 px-3 rounded-xl border border-[#DCE6DF] text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#4A6355] mb-1">Harga Satuan (Rp)</label>
                <FormattedNumberInput
                  prefix="Rp"
                  value={editingMaterial.item.hargaSatuan}
                  onChangeValue={(val) =>
                    setEditingMaterial({
                      ...editingMaterial,
                      item: { ...editingMaterial.item, hargaSatuan: val },
                    })
                  }
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#4A6355] mb-1">Stok Tersedia</label>
                <FormattedNumberInput
                  value={editingMaterial.item.stok}
                  onChangeValue={(val) =>
                    setEditingMaterial({
                      ...editingMaterial,
                      item: { ...editingMaterial.item, stok: val },
                    })
                  }
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#4A6355] mb-1">Nama Ruang</label>
                <input
                  type="text"
                  value={editingMaterial.item.lokasiRuang}
                  onChange={(e) =>
                    setEditingMaterial({
                      ...editingMaterial,
                      item: { ...editingMaterial.item, lokasiRuang: e.target.value },
                    })
                  }
                  className="w-full h-11 px-3 rounded-xl border border-[#DCE6DF] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#4A6355] mb-1">Nomor Rak</label>
                <input
                  type="text"
                  value={editingMaterial.item.lokasiRak}
                  onChange={(e) =>
                    setEditingMaterial({
                      ...editingMaterial,
                      item: { ...editingMaterial.item, lokasiRak: e.target.value },
                    })
                  }
                  className="w-full h-11 px-3 rounded-xl border border-[#DCE6DF] text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#4A6355] mb-1">Preview Gambar (URL / Upload)</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={editingMaterial.item.previewGambar}
                  onChange={(e) =>
                    setEditingMaterial({
                      ...editingMaterial,
                      item: { ...editingMaterial.item, previewGambar: e.target.value },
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
                    onChange={(e) => handleMaterialImageUpload(e.target.files?.[0])}
                  />
                </label>
              </div>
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

      {/* Material Preview Modal */}
      <ModalPopup
        isOpen={Boolean(previewMaterial)}
        onClose={() => setPreviewMaterial(null)}
        title={previewMaterial?.material}
      >
        {previewMaterial && (
          <div className="space-y-3">
            <SafeImage
              src={previewMaterial.previewGambar}
              alt={previewMaterial.material}
              className="w-full aspect-[4/3] object-cover rounded-xl border border-[#DCE6DF]"
            />
            <div className="space-y-1.5 text-sm">
              {[
                ['ID', previewMaterial.id],
                ['Tanggal Update', formatDateDDMMYYYY(previewMaterial.tanggalUpdate)],
                ['Kategori / Brand', `${previewMaterial.kategori} · ${previewMaterial.brand}`],
                ['Tipe', previewMaterial.tipe],
                ['Komposisi Nutrisi', previewMaterial.komposisiNutrisi],
                ['Formula Aplikasi', previewMaterial.formulaAplikasi],
                ['Harga Satuan', formatCurrency(previewMaterial.hargaSatuan)],
                ['Stok', formatNumber(previewMaterial.stok)],
                ['Lokasi', `${previewMaterial.lokasiRuang} · ${previewMaterial.lokasiRak}`],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between gap-4 py-1.5 border-b border-[#EBF2ED] last:border-b-0">
                  <span className="text-xs text-[#5D7567]">{k}</span>
                  <span className="text-xs font-medium text-[#0F2418] text-right">{v || '-'}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </ModalPopup>

      {/* Service Add/Edit Modal */}
      <ModalPopup
        isOpen={Boolean(editingService)}
        onClose={() => setEditingService(null)}
        title={editingService?.isNew ? `${t(language, 'add')} Layanan` : `${t(language, 'edit')} Layanan`}
        maxWidthClass="max-w-2xl"
      >
        {editingService && (
          <form onSubmit={submitService} className="space-y-3.5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#4A6355] mb-1">Jenis Layanan</label>
                <select
                  value={editingService.item.jenisLayanan}
                  onChange={(e) =>
                    setEditingService({
                      ...editingService,
                      item: { ...editingService.item, jenisLayanan: e.target.value as ServiceType },
                    })
                  }
                  className="w-full h-11 px-3 rounded-xl border border-[#DCE6DF] text-sm bg-white"
                >
                  <option value="Pendampingan">Pendampingan</option>
                  <option value="Pemulihan">Pemulihan</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#4A6355] mb-1">Status Pembayaran</label>
                <select
                  value={editingService.item.statusPembayaran}
                  onChange={(e) =>
                    setEditingService({
                      ...editingService,
                      item: { ...editingService.item, statusPembayaran: e.target.value as PaymentStatus },
                    })
                  }
                  className="w-full h-11 px-3 rounded-xl border border-[#DCE6DF] text-sm bg-white"
                >
                  <option value="DP">DP</option>
                  <option value="Lunas">Lunas</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#4A6355] mb-1">Client *</label>
                <select
                  value={editingService.item.clientId}
                  onChange={(e) =>
                    setEditingService({
                      ...editingService,
                      item: { ...editingService.item, clientId: e.target.value },
                    })
                  }
                  className="w-full h-11 px-3 rounded-xl border border-[#DCE6DF] text-sm bg-white"
                >
                  {clients.map((c) => (
                    <option key={c.clientId} value={c.clientId}>
                      {c.clientId} - {c.namaClient}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#4A6355] mb-1">Supplier</label>
                <select
                  value={editingService.item.supplierId}
                  onChange={(e) =>
                    setEditingService({
                      ...editingService,
                      item: { ...editingService.item, supplierId: e.target.value },
                    })
                  }
                  className="w-full h-11 px-3 rounded-xl border border-[#DCE6DF] text-sm bg-white"
                >
                  {suppliers.map((s) => (
                    <option key={s.supplierId} value={s.supplierId}>
                      {s.supplierId} - {s.namaSupplier}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[#4A6355] mb-1">
                  {t(language, 'serviceNameLabel')} / Paket *
                </label>
                <input
                  type="text"
                  value={editingService.item.namaPaket}
                  onChange={(e) =>
                    setEditingService({
                      ...editingService,
                      item: { ...editingService.item, namaPaket: e.target.value },
                    })
                  }
                  placeholder="Plant Recovery Program / Pendampingan Tanam-Panen"
                  className="w-full h-11 px-3 rounded-xl border border-[#DCE6DF] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#4A6355] mb-1">
                  {t(language, 'fieldLabelText')}
                </label>
                <input
                  type="text"
                  value={editingService.item.labelLahan ?? ''}
                  onChange={(e) =>
                    setEditingService({
                      ...editingService,
                      item: { ...editingService.item, labelLahan: e.target.value },
                    })
                  }
                  placeholder="Sawah 1 / Kebun 1"
                  className="w-full h-11 px-3 rounded-xl border border-[#DCE6DF] text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#4A6355] mb-1">
                  {t(language, 'commodityLabel')}
                </label>
                <input
                  type="text"
                  value={editingService.item.komoditas ?? ''}
                  onChange={(e) =>
                    setEditingService({
                      ...editingService,
                      item: { ...editingService.item, komoditas: e.target.value },
                    })
                  }
                  placeholder="Bawang Merah"
                  className="w-full h-11 px-3 rounded-xl border border-[#DCE6DF] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#4A6355] mb-1">
                  {t(language, 'varietyLabel')}
                </label>
                <input
                  type="text"
                  value={editingService.item.varietas ?? ''}
                  onChange={(e) =>
                    setEditingService({
                      ...editingService,
                      item: { ...editingService.item, varietas: e.target.value },
                    })
                  }
                  placeholder="Bima / Bauji"
                  className="w-full h-11 px-3 rounded-xl border border-[#DCE6DF] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#4A6355] mb-1">
                  {t(language, 'totalSeedLabel')}
                </label>
                <FormattedNumberInput
                  value={editingService.item.totalBenihKg ?? 0}
                  onChangeValue={(val) =>
                    setEditingService({
                      ...editingService,
                      item: { ...editingService.item, totalBenihKg: val },
                    })
                  }
                  placeholder="1.000"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#4A6355] mb-1">
                  {t(language, 'plantingExpLabel')}
                </label>
                <input
                  type="text"
                  value={editingService.item.pengalamanTanam ?? ''}
                  onChange={(e) =>
                    setEditingService({
                      ...editingService,
                      item: { ...editingService.item, pengalamanTanam: e.target.value },
                    })
                  }
                  placeholder="1x tanam"
                  className="w-full h-11 px-3 rounded-xl border border-[#DCE6DF] text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#4A6355] mb-1">
                {t(language, 'issueLabel')}
              </label>
              <textarea
                rows={2}
                value={editingService.item.kendala ?? ''}
                onChange={(e) =>
                  setEditingService({
                    ...editingService,
                    item: { ...editingService.item, kendala: e.target.value },
                  })
                }
                placeholder="Daun keriting, daun rusak, pertumbuhan macet / kerdil"
                className="w-full p-3 rounded-xl border border-[#DCE6DF] text-sm"
              />
            </div>

            <LandLocationElevationField
              locationLink={editingService.item.lokasiLahanLink ?? ''}
              elevationMdpl={editingService.item.ketinggianMdpl ?? 0}
              language={language}
              onChangeLocationLink={(val) =>
                setEditingService((prev) =>
                  prev ? { ...prev, item: { ...prev.item, lokasiLahanLink: val } } : null
                )
              }
              onChangeElevationMdpl={(val) =>
                setEditingService((prev) =>
                  prev ? { ...prev, item: { ...prev.item, ketinggianMdpl: val } } : null
                )
              }
            />

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#4A6355] mb-1">
                  {t(language, 'plantingDateLabel')}
                </label>
                <input
                  type="date"
                  value={editingService.item.tanggalTanam ?? ''}
                  onChange={(e) =>
                    setEditingService({
                      ...editingService,
                      item: { ...editingService.item, tanggalTanam: e.target.value },
                    })
                  }
                  className="w-full h-11 px-2.5 rounded-xl border border-[#DCE6DF] text-xs font-mono-num"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#4A6355] mb-1">
                  {t(language, 'harvestEstimateLabel')}
                </label>
                <input
                  type="date"
                  value={editingService.item.estimasiPanen ?? ''}
                  onChange={(e) =>
                    setEditingService({
                      ...editingService,
                      item: { ...editingService.item, estimasiPanen: e.target.value },
                    })
                  }
                  className="w-full h-11 px-2.5 rounded-xl border border-[#DCE6DF] text-xs font-mono-num"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#4A6355] mb-1">
                  {t(language, 'serviceStartLabel')}
                </label>
                <input
                  type="date"
                  value={editingService.item.mulaiLayanan ?? ''}
                  onChange={(e) =>
                    setEditingService({
                      ...editingService,
                      item: { ...editingService.item, mulaiLayanan: e.target.value },
                    })
                  }
                  className="w-full h-11 px-2.5 rounded-xl border border-[#DCE6DF] text-xs font-mono-num"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#4A6355] mb-1">
                  {t(language, 'serviceEndLabel')}
                </label>
                <input
                  type="date"
                  value={editingService.item.akhirLayanan ?? ''}
                  onChange={(e) =>
                    setEditingService({
                      ...editingService,
                      item: { ...editingService.item, akhirLayanan: e.target.value },
                    })
                  }
                  className="w-full h-11 px-2.5 rounded-xl border border-[#DCE6DF] text-xs font-mono-num"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#4A6355] mb-1">Rencana Tindakan</label>
              <textarea
                rows={2}
                value={editingService.item.rencanaTindakan}
                onChange={(e) =>
                  setEditingService({
                    ...editingService,
                    item: { ...editingService.item, rencanaTindakan: e.target.value },
                  })
                }
                className="w-full p-3 rounded-xl border border-[#DCE6DF] text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#4A6355] mb-1">Total Biaya (Rp) *</label>
                <FormattedNumberInput
                  prefix="Rp"
                  value={editingService.item.totalBiaya}
                  onChangeValue={(val) =>
                    setEditingService({
                      ...editingService,
                      item: { ...editingService.item, totalBiaya: val },
                    })
                  }
                />
              </div>
              {editingService.item.statusPembayaran === 'DP' && (
                <div>
                  <label className="block text-xs font-medium text-[#4A6355] mb-1">Nominal DP (Rp)</label>
                  <FormattedNumberInput
                    prefix="Rp"
                    value={editingService.item.nominalDp}
                    onChangeValue={(val) =>
                      setEditingService({
                        ...editingService,
                        item: { ...editingService.item, nominalDp: val },
                      })
                    }
                  />
                </div>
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

      {/* Admin Service Full Preview + Stages Modal */}
      <ModalPopup
        isOpen={Boolean(previewService)}
        onClose={() => setPreviewService(null)}
        title={previewService ? `${previewService.jenisLayanan} · ${previewService.labelLahan || previewService.layananId}` : undefined}
        maxWidthClass="max-w-2xl"
      >
        {previewService && (() => {
          const srvLogs = progressLogs
            .filter((p) => p.layananId === previewService.layananId)
            .sort((a, b) => a.tanggal.localeCompare(b.tanggal));
          const cl = clients.find((c) => c.clientId === previewService.clientId);
          return (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 bg-[#F7FAF8] border border-[#DCE6DF] rounded-xl p-3.5 text-xs">
                <div><span className="text-[#5D7567]">Client:</span> <strong>{cl?.namaClient ?? previewService.clientId}</strong></div>
                <div><span className="text-[#5D7567]">{t(language, 'fieldLabelText')}:</span> <strong>{previewService.labelLahan || '-'}</strong></div>
                <div><span className="text-[#5D7567]">{t(language, 'commodityLabel')}:</span> <strong>{previewService.komoditas || '-'} ({previewService.varietas || '-'})</strong></div>
                <div><span className="text-[#5D7567]">{t(language, 'totalSeedLabel')}:</span> <strong className="font-mono-num">{formatNumber(previewService.totalBenihKg ?? 0)} kg</strong></div>
                <div><span className="text-[#5D7567]">{t(language, 'plantingExpLabel')}:</span> <strong>{previewService.pengalamanTanam || '-'}</strong></div>
                <div className="flex items-center gap-1">
                  <Mountain className="w-3.5 h-3.5 text-[#15803D]" />
                  <span className="text-[#5D7567]">{t(language, 'elevationLabel')}:</span>
                  <strong className="font-mono-num">{formatNumber(previewService.ketinggianMdpl ?? 0)} mdpl</strong>
                </div>
                <div><span className="text-[#5D7567]">{t(language, 'plantingDateLabel')}:</span> <strong className="font-mono-num">{previewService.tanggalTanam ? formatDateDDMMYYYY(previewService.tanggalTanam) : '-'}</strong></div>
                <div><span className="text-[#5D7567]">{t(language, 'harvestEstimateLabel')}:</span> <strong className="font-mono-num">{previewService.estimasiPanen ? formatDateDDMMYYYY(previewService.estimasiPanen) : '-'}</strong></div>
                <div><span className="text-[#5D7567]">{t(language, 'serviceStartLabel')}:</span> <strong className="font-mono-num">{previewService.mulaiLayanan ? formatDateDDMMYYYY(previewService.mulaiLayanan) : '-'}</strong></div>
                <div><span className="text-[#5D7567]">{t(language, 'serviceEndLabel')}:</span> <strong className="font-mono-num">{previewService.akhirLayanan ? formatDateDDMMYYYY(previewService.akhirLayanan) : '-'}</strong></div>
                {previewService.kendala && (
                  <div className="sm:col-span-2 pt-1.5 border-t border-[#EBF2ED]">
                    <span className="text-[#B45309] font-semibold">{t(language, 'issueLabel')}: </span>
                    <span className="text-[#0F2418]">{previewService.kendala}</span>
                  </div>
                )}
              </div>

              {previewService.lokasiLahanLink && (
                <div className="space-y-1.5">
                  <LandLocationMapPreview locationLink={previewService.lokasiLahanLink} />
                  <a
                    href={buildLandMapHref(previewService.lokasiLahanLink)}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#15803D] hover:underline"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>{t(language, 'landLocationLinkLabel')}</span>
                  </a>
                </div>
              )}

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <h4 className="font-display text-sm font-bold text-[#0F2418]">
                    {t(language, 'processStagesTitle')} ({srvLogs.length})
                  </h4>
                  <button
                    type="button"
                    onClick={() => {
                      setPreviewService(null);
                      onNavigateToProgress();
                    }}
                    className="text-xs font-semibold text-[#15803D] hover:underline"
                  >
                    Kelola di Progress Lapangan
                  </button>
                </div>

                {srvLogs.length === 0 ? (
                  <p className="text-xs text-[#5D7567] bg-[#F7FAF8] border border-[#DCE6DF] rounded-xl p-3">
                    {t(language, 'noData')}
                  </p>
                ) : (
                  <div className="space-y-2">
                    {srvLogs.map((st) => (
                      <div key={st.progressId} className="bg-[#F7FAF8] border border-[#DCE6DF] rounded-xl p-3 flex items-start gap-3">
                        {st.dokumentasi && (
                          <SafeImage
                            src={st.dokumentasi}
                            alt={st.nutrisi || st.tahapAtauKondisi}
                            className="w-14 h-14 rounded-lg object-cover border border-[#DCE6DF] shrink-0"
                          />
                        )}
                        <div className="flex-1 min-w-0 space-y-1 text-xs">
                          <div className="flex items-center justify-between gap-2 font-mono-num">
                            <span className="text-[#5D7567]">{formatDateDDMMYYYY(st.tanggal)}</span>
                            <span className="font-bold text-[#15803D]">{st.persentase}%</span>
                          </div>
                          <p className="font-bold text-[#0F2418]">
                            {st.nutrisi || st.tahapAtauKondisi} · {formatKg(st.dosisKg)} kg
                          </p>
                          <p className="text-[#4A6355]">{st.halYangHarusDilakukan}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          );
        })()}
      </ModalPopup>
    </div>
  );
};
