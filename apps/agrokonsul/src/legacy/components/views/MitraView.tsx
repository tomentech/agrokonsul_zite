import React, { useMemo, useState } from 'react';
import { MessageCircle, Plus, Search } from 'lucide-react';
import { t } from '../../i18n/translations';
import {
  CLIENT_ENTITAS_OPTIONS,
  ClientItem,
  ClientKategori,
  Language,
  SupplierItem,
} from '../../types/agro';
import {
  buildWhatsAppUrl,
  formatDateDDMMYYYY,
  getTodayIsoGMT7,
  normalizeWhatsAppDigits,
} from '../../utils/formatters';
import { CardMenuDropdown, ModalPopup, SearchableFilterDropdown } from '../ui/Controls';

export type MitraPageMode = 'client' | 'supplier' | 'affiliate';

interface MitraViewProps {
  mode: MitraPageMode;
  clients: ClientItem[];
  suppliers: SupplierItem[];
  language: Language;
  onSaveClient: (item: ClientItem, isNew: boolean) => void;
  onDeleteClient: (clientId: string) => void;
  onSaveSupplier: (item: SupplierItem, isNew: boolean) => void;
  onDeleteSupplier: (supplierId: string) => void;
}

export const MitraView: React.FC<MitraViewProps> = ({
  mode,
  clients,
  suppliers,
  language,
  onSaveClient,
  onDeleteClient,
  onSaveSupplier,
  onDeleteSupplier,
}) => {
  const [statusFilter, setStatusFilter] = useState<'all' | 'Aktif' | 'Nonaktif'>('all');
  const [search, setSearch] = useState('');

  // Modal states (click-outside to close, zero close buttons)
  const [editingClient, setEditingClient] = useState<{ item: ClientItem; isNew: boolean } | null>(null);
  const [clientConfirmPass, setClientConfirmPass] = useState('');
  const [editingSupplier, setEditingSupplier] = useState<{ item: SupplierItem; isNew: boolean } | null>(null);
  const [previewItem, setPreviewItem] = useState<{ title: string; rows: [string, string][] } | null>(null);
  const [formError, setFormError] = useState('');

  const formatClientAddress = (c: ClientItem) => {
    const firstAddr = c.daftarAlamat?.[0];
    const parts = [
      c.alamat || firstAddr?.alamat,
      c.kecamatan || firstAddr?.kecamatan,
      c.kabupatenKota || firstAddr?.kabupatenKota,
      c.provinsi || firstAddr?.provinsi,
      c.kodePos || firstAddr?.kodePos,
    ]
      .map((p) => (p ?? '').trim())
      .filter(Boolean);
    return parts.length > 0 ? parts.join(', ') : c.lokasiLahan || '-';
  };

  const statusOptions = [
    { value: 'all', label: language === 'id' ? 'Semua Status' : 'All Statuses' },
    { value: 'Aktif', label: t(language, 'active') },
    { value: 'Nonaktif', label: t(language, 'inactive') },
  ];

  const q = search.trim().toLowerCase();

  const filteredClients = useMemo(() => {
    if (mode !== 'client') return [];
    return clients.filter((c) => {
      if (statusFilter !== 'all' && c.statusAkun !== statusFilter) return false;
      return (
        !q ||
        c.namaClient.toLowerCase().includes(q) ||
        c.clientId.toLowerCase().includes(q) ||
        (c.kategori ?? '').toLowerCase().includes(q) ||
        (c.entitas ?? '').toLowerCase().includes(q) ||
        (c.username ?? '').toLowerCase().includes(q) ||
        (c.email ?? '').toLowerCase().includes(q) ||
        c.noWa.toLowerCase().includes(q) ||
        (c.alamat ?? '').toLowerCase().includes(q) ||
        (c.kecamatan ?? '').toLowerCase().includes(q) ||
        (c.kabupatenKota ?? '').toLowerCase().includes(q) ||
        (c.provinsi ?? '').toLowerCase().includes(q) ||
        (c.kodePos ?? '').toLowerCase().includes(q) ||
        c.lokasiLahan.toLowerCase().includes(q) ||
        c.jenisKomoditas.toLowerCase().includes(q)
      );
    });
  }, [clients, mode, statusFilter, q]);

  const filteredSuppliers = useMemo(() => {
    if (mode === 'client') return [];
    return suppliers.filter((s) => {
      if (mode === 'affiliate' && !s.isAffiliate) return false;
      if (statusFilter !== 'all' && s.statusMitra !== statusFilter) return false;
      return (
        !q ||
        s.namaSupplier.toLowerCase().includes(q) ||
        s.supplierId.toLowerCase().includes(q) ||
        s.namaAgen.toLowerCase().includes(q) ||
        s.kodeAffiliate.toLowerCase().includes(q)
      );
    });
  }, [suppliers, mode, statusFilter, q]);

  const openNewClient = () => {
    const nextNum = String(clients.length + 1).padStart(3, '0');
    setFormError('');
    setClientConfirmPass('');
    setEditingClient({
      isNew: true,
      item: {
        clientId: `CL-${nextNum}`,
        kategori: 'Mandiri',
        entitas: CLIENT_ENTITAS_OPTIONS.Mandiri[0],
        namaClient: '',
        noWa: '',
        email: '',
        alamat: '',
        kecamatan: '',
        kabupatenKota: '',
        provinsi: '',
        kodePos: '',
        username: '',
        lokasiLahan: '',
        jenisKomoditas: 'Bawang Merah',
        statusAkun: 'Aktif',
        passwordPin: '',
        tanggalDaftar: getTodayIsoGMT7(),
      },
    });
  };

  const openNewSupplier = (asAffiliate = false) => {
    const nextNum = String(suppliers.length + 1).padStart(3, '0');
    setFormError('');
    setEditingSupplier({
      isNew: true,
      item: {
        supplierId: `SUP-${nextNum}`,
        namaSupplier: '',
        alamatCabang: '',
        namaAgen: '',
        noWa: '',
        isAffiliate: asAffiliate,
        kodeAffiliate: asAffiliate ? `AFF-${nextNum}` : '',
        komisiPersen: 5,
        statusMitra: 'Aktif',
      },
    });
  };

  const handleSaveClient = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingClient) return;
    const { item, isNew } = editingClient;
    if (
      !item.namaClient.trim() ||
      !item.noWa.trim() ||
      !(item.alamat ?? '').trim() ||
      !(item.kecamatan ?? '').trim() ||
      !(item.kabupatenKota ?? '').trim() ||
      !(item.provinsi ?? '').trim() ||
      !(item.kodePos ?? '').trim() ||
      !item.passwordPin.trim()
    ) {
      setFormError(t(language, 'requiredError'));
      return;
    }

    if (item.passwordPin !== clientConfirmPass) {
      setFormError(
        language === 'id'
          ? 'Konfirmasi password tidak cocok.'
          : 'Password confirmation does not match.'
      );
      return;
    }

    const waDigits = normalizeWhatsAppDigits(item.noWa);
    if (!waDigits || waDigits.length < 8) {
      setFormError(
        language === 'id' ? 'Nomor WhatsApp tidak valid.' : 'Invalid WhatsApp number.'
      );
      return;
    }

    const duplicateWa = clients.some(
      (c) =>
        c.clientId !== item.clientId &&
        normalizeWhatsAppDigits(c.noWa) === waDigits
    );
    if (duplicateWa) {
      setFormError(
        language === 'id'
          ? 'Nomor WhatsApp sudah digunakan client lain.'
          : 'WhatsApp number is already used by another client.'
      );
      return;
    }

    const derivedLokasi =
      [item.kabupatenKota?.trim(), item.provinsi?.trim()].filter(Boolean).join(', ') ||
      item.alamat?.trim() ||
      item.lokasiLahan;

    const existingAddrs = item.daftarAlamat ?? [];
    const primaryAddr = existingAddrs[0];
    const updatedAddrs = [
      {
        id: primaryAddr?.id ?? `ADDR-${Date.now().toString(36)}`,
        labelAlamat: primaryAddr?.labelAlamat ?? ('Rumah' as const),
        alamat: (item.alamat ?? '').trim(),
        kecamatan: (item.kecamatan ?? '').trim(),
        kabupatenKota: (item.kabupatenKota ?? '').trim(),
        provinsi: (item.provinsi ?? '').trim(),
        kodePos: (item.kodePos ?? '').trim(),
        titikGoogleMap: primaryAddr?.titikGoogleMap ?? '',
      },
      ...existingAddrs.slice(1),
    ];

    onSaveClient(
      {
        ...item,
        namaClient: item.namaClient.trim(),
        noWa: item.noWa.trim(),
        alamat: (item.alamat ?? '').trim(),
        kecamatan: (item.kecamatan ?? '').trim(),
        kabupatenKota: (item.kabupatenKota ?? '').trim(),
        provinsi: (item.provinsi ?? '').trim(),
        kodePos: (item.kodePos ?? '').trim(),
        lokasiLahan: item.lokasiLahan.trim() || derivedLokasi,
        daftarAlamat: updatedAddrs,
      },
      isNew
    );
    setEditingClient(null);
  };

  const handleSaveSupplier = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSupplier) return;
    const { item, isNew } = editingSupplier;
    if (!item.namaSupplier.trim() || !item.noWa.trim()) {
      setFormError(t(language, 'requiredError'));
      return;
    }
    onSaveSupplier(item, isNew);
    setEditingSupplier(null);
  };

  const pageTitle =
    mode === 'client'
      ? `${t(language, 'mitra')} · ${t(language, 'client')}`
      : mode === 'supplier'
      ? `${t(language, 'mitra')} · ${t(language, 'supplier')}`
      : `${t(language, 'mitra')} · ${t(language, 'affiliate')}`;

  return (
    <div className="space-y-4">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <h1 className="font-display text-xl sm:text-2xl font-bold text-[#0F2418]">
          {pageTitle}
        </h1>

        <div className="flex flex-wrap gap-2">
          {mode === 'client' && (
            <button
              type="button"
              onClick={openNewClient}
              className="min-h-[44px] px-4 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-sm font-semibold flex items-center gap-1.5 transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>{t(language, 'client')}</span>
            </button>
          )}
          {mode === 'supplier' && (
            <button
              type="button"
              onClick={() => openNewSupplier(false)}
              className="min-h-[44px] px-4 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-sm font-semibold flex items-center gap-1.5 transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>{t(language, 'supplier')}</span>
            </button>
          )}
          {mode === 'affiliate' && (
            <button
              type="button"
              onClick={() => openNewSupplier(true)}
              className="min-h-[44px] px-4 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-sm font-semibold flex items-center gap-1.5 transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>{t(language, 'affiliate')}</span>
            </button>
          )}
        </div>
      </div>

      {/* Single-Row Status Filter + Search */}
      <div className="flex flex-col sm:flex-row gap-2.5">
        <SearchableFilterDropdown
          options={statusOptions}
          value={statusFilter}
          onChange={(v) => setStatusFilter(v as typeof statusFilter)}
          searchPlaceholder={t(language, 'searchFilterPlaceholder')}
          className="w-full sm:w-52 shrink-0"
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

      {/* Card Grid */}
      {filteredClients.length === 0 && filteredSuppliers.length === 0 ? (
        <div className="bg-white border border-[#DCE6DF] rounded-2xl p-8 text-center text-sm text-[#5D7567]">
          {t(language, 'noData')}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {filteredClients.map((client) => {
            const firstAddr = client.daftarAlamat?.[0];
            const fullAddr = formatClientAddress(client);
            return (
              <div
                key={client.clientId}
                className="bg-white border border-[#DCE6DF] rounded-2xl p-4 flex flex-col justify-between gap-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 space-y-1.5 flex-1">
                    <p className="text-xs font-mono-num text-[#5D7567]">
                      {client.clientId} · {formatDateDDMMYYYY(client.tanggalDaftar)}
                    </p>
                    <h3 className="font-display text-base font-bold text-[#0F2418] truncate">
                      {client.namaClient}
                    </h3>
                    <div className="space-y-0.5 text-xs text-[#4A6355]">
                      <p className="truncate">
                        <span className="font-medium text-[#5D7567]">
                          {language === 'id' ? 'Kategori / Entitas:' : 'Category / Entity:'}
                        </span>{' '}
                        <span className="text-[#0F2418]">
                          {client.kategori || 'Mandiri'} · {client.entitas || 'Bapak'}
                        </span>
                      </p>
                      <p className="truncate">
                        <span className="font-medium text-[#5D7567]">WhatsApp:</span>{' '}
                        <span className="font-mono-num text-[#0F2418]">{client.noWa}</span>
                      </p>
                      <p className="line-clamp-2 leading-relaxed">
                        <span className="font-medium text-[#5D7567]">
                          {language === 'id' ? 'Alamat:' : 'Address:'}
                        </span>{' '}
                        <span className="text-[#0F2418]">{fullAddr}</span>
                      </p>
                    </div>
                  </div>

                  <CardMenuDropdown
                    actions={[
                      {
                        label: t(language, 'preview'),
                        onClick: () =>
                          setPreviewItem({
                            title: client.namaClient,
                            rows: [
                              ['ID Client', client.clientId],
                              [language === 'id' ? 'Kategori' : 'Category', client.kategori || 'Mandiri'],
                              [language === 'id' ? 'Entitas' : 'Entity', client.entitas || 'Bapak'],
                              [language === 'id' ? 'Nama' : 'Name', client.namaClient],
                              ['WhatsApp', client.noWa],
                              [
                                language === 'id' ? 'Alamat' : 'Address',
                                client.alamat || firstAddr?.alamat || '-',
                              ],
                              [
                                language === 'id' ? 'Kecamatan / Distrik' : 'District',
                                client.kecamatan || firstAddr?.kecamatan || '-',
                              ],
                              [
                                language === 'id' ? 'Kabupaten / Kota' : 'City / Regency',
                                client.kabupatenKota || firstAddr?.kabupatenKota || '-',
                              ],
                              [
                                language === 'id' ? 'Provinsi' : 'Province',
                                client.provinsi || firstAddr?.provinsi || '-',
                              ],
                              [
                                language === 'id' ? 'Kode Pos' : 'Postal Code',
                                client.kodePos || firstAddr?.kodePos || '-',
                              ],
                              ['Status', client.statusAkun],
                              [
                                language === 'id' ? 'Terdaftar' : 'Registered',
                                formatDateDDMMYYYY(client.tanggalDaftar),
                              ],
                            ],
                          }),
                      },
                      {
                        label: t(language, 'edit'),
                        onClick: () => {
                          setFormError('');
                          setClientConfirmPass(client.passwordPin || '');
                          const kat: ClientKategori = client.kategori ?? 'Mandiri';
                          setEditingClient({
                            item: {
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
                            },
                            isNew: false,
                          });
                        },
                      },
                      {
                        label: t(language, 'delete'),
                        danger: true,
                        onClick: () => onDeleteClient(client.clientId),
                      },
                    ]}
                  />
                </div>

                <div className="flex items-center justify-between pt-2.5 border-t border-[#EBF2ED]">
                  <span
                    className={`text-xs font-semibold ${
                      client.statusAkun === 'Aktif' ? 'text-[#15803D]' : 'text-[#DC2626]'
                    }`}
                  >
                    {client.statusAkun}
                  </span>
                  <a
                    href={buildWhatsAppUrl(client.noWa, `Halo ${client.namaClient},`)}
                    target="_blank"
                    rel="noreferrer"
                    className="min-h-[40px] px-3 rounded-xl bg-[#EAF5EE] hover:bg-[#DCF0E3] text-[#15803D] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>{t(language, 'sendWa')}</span>
                  </a>
                </div>
              </div>
            );
          })}

          {filteredSuppliers.map((sup) => (
            <div
              key={sup.supplierId}
              className="bg-white border border-[#DCE6DF] rounded-2xl p-4 flex flex-col justify-between gap-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 space-y-1">
                  <p className="text-xs font-mono-num text-[#5D7567]">
                    {sup.isAffiliate ? 'Supplier & Affiliate' : 'Supplier'} · {sup.supplierId}
                  </p>
                  <h3 className="font-display text-base font-bold text-[#0F2418] truncate">
                    {sup.namaSupplier}
                  </h3>
                  <p className="text-xs text-[#4A6355] truncate">
                    {sup.namaAgen} · {sup.alamatCabang}
                  </p>
                  {sup.isAffiliate && (
                    <p className="text-xs font-mono-num font-medium text-[#15803D]">
                      {sup.kodeAffiliate} · Komisi {sup.komisiPersen}%
                    </p>
                  )}
                </div>

                <CardMenuDropdown
                  actions={[
                    {
                      label: t(language, 'preview'),
                      onClick: () =>
                        setPreviewItem({
                          title: sup.namaSupplier,
                          rows: [
                            ['ID', sup.supplierId],
                            ['Agen', sup.namaAgen],
                            ['Cabang', sup.alamatCabang],
                            ['WhatsApp', sup.noWa],
                            ['Affiliate', sup.isAffiliate ? `${sup.kodeAffiliate} (${sup.komisiPersen}%)` : '-'],
                            ['Status', sup.statusMitra],
                          ],
                        }),
                    },
                    {
                      label: t(language, 'edit'),
                      onClick: () => {
                        setFormError('');
                        setEditingSupplier({ item: { ...sup }, isNew: false });
                      },
                    },
                    {
                      label: t(language, 'delete'),
                      danger: true,
                      onClick: () => onDeleteSupplier(sup.supplierId),
                    },
                  ]}
                />
              </div>

              <div className="flex items-center justify-between pt-2.5 border-t border-[#EBF2ED]">
                <span
                  className={`text-xs font-semibold ${
                    sup.statusMitra === 'Aktif' ? 'text-[#15803D]' : 'text-[#DC2626]'
                  }`}
                >
                  {sup.statusMitra}
                </span>
                <a
                  href={buildWhatsAppUrl(sup.noWa, `Halo ${sup.namaAgen} (${sup.namaSupplier}),`)}
                  target="_blank"
                  rel="noreferrer"
                  className="min-h-[40px] px-3 rounded-xl bg-[#EAF5EE] hover:bg-[#DCF0E3] text-[#15803D] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  <span>{t(language, 'sendWa')}</span>
                </a>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Client Add/Edit Popup (click-outside to close) */}
      <ModalPopup
        isOpen={Boolean(editingClient)}
        onClose={() => setEditingClient(null)}
        title={editingClient?.isNew ? `${t(language, 'add')} Client` : `${t(language, 'edit')} Client`}
        maxWidthClass="max-w-lg"
      >
        {editingClient && (
          <form onSubmit={handleSaveClient} className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#4A6355] mb-1">Client ID</label>
                <input
                  type="text"
                  value={editingClient.item.clientId}
                  onChange={(e) =>
                    setEditingClient({
                      ...editingClient,
                      item: { ...editingClient.item, clientId: e.target.value },
                    })
                  }
                  className="w-full h-11 px-3 rounded-xl border border-[#DCE6DF] text-sm font-mono-num"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#4A6355] mb-1">Status</label>
                <select
                  value={editingClient.item.statusAkun}
                  onChange={(e) =>
                    setEditingClient({
                      ...editingClient,
                      item: { ...editingClient.item, statusAkun: e.target.value as 'Aktif' | 'Nonaktif' },
                    })
                  }
                  className="w-full h-11 px-3 rounded-xl border border-[#DCE6DF] text-sm bg-white"
                >
                  <option value="Aktif">Aktif</option>
                  <option value="Nonaktif">Nonaktif</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#4A6355] mb-1">
                  {language === 'id' ? 'Kategori *' : 'Category *'}
                </label>
                <select
                  value={editingClient.item.kategori ?? 'Mandiri'}
                  onChange={(e) => {
                    const nextKat = e.target.value as ClientKategori;
                    setEditingClient({
                      ...editingClient,
                      item: {
                        ...editingClient.item,
                        kategori: nextKat,
                        entitas: CLIENT_ENTITAS_OPTIONS[nextKat][0],
                      },
                    });
                  }}
                  className="w-full h-11 px-3 rounded-xl border border-[#DCE6DF] text-sm bg-white"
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
                    editingClient.item.entitas ??
                    CLIENT_ENTITAS_OPTIONS[editingClient.item.kategori ?? 'Mandiri'][0]
                  }
                  onChange={(e) =>
                    setEditingClient({
                      ...editingClient,
                      item: { ...editingClient.item, entitas: e.target.value },
                    })
                  }
                  className="w-full h-11 px-3 rounded-xl border border-[#DCE6DF] text-sm bg-white"
                >
                  {CLIENT_ENTITAS_OPTIONS[editingClient.item.kategori ?? 'Mandiri'].map((ent) => (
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
                  value={editingClient.item.namaClient}
                  onChange={(e) =>
                    setEditingClient({
                      ...editingClient,
                      item: { ...editingClient.item, namaClient: e.target.value },
                    })
                  }
                  className="w-full h-11 px-3 rounded-xl border border-[#DCE6DF] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#4A6355] mb-1">WhatsApp *</label>
                <input
                  type="text"
                  value={editingClient.item.noWa}
                  onChange={(e) =>
                    setEditingClient({
                      ...editingClient,
                      item: { ...editingClient.item, noWa: e.target.value },
                    })
                  }
                  className="w-full h-11 px-3 rounded-xl border border-[#DCE6DF] text-sm font-mono-num"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#4A6355] mb-1">
                {language === 'id' ? 'Alamat *' : 'Address *'}
              </label>
              <input
                type="text"
                value={editingClient.item.alamat ?? ''}
                onChange={(e) =>
                  setEditingClient({
                    ...editingClient,
                    item: { ...editingClient.item, alamat: e.target.value },
                  })
                }
                placeholder={language === 'id' ? 'Jalan / Dusun / RT-RW' : 'Street / Village'}
                className="w-full h-11 px-3 rounded-xl border border-[#DCE6DF] text-sm"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#4A6355] mb-1">
                  {language === 'id' ? 'Kecamatan / Distrik *' : 'District *'}
                </label>
                <input
                  type="text"
                  value={editingClient.item.kecamatan ?? ''}
                  onChange={(e) =>
                    setEditingClient({
                      ...editingClient,
                      item: { ...editingClient.item, kecamatan: e.target.value },
                    })
                  }
                  className="w-full h-11 px-3 rounded-xl border border-[#DCE6DF] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#4A6355] mb-1">
                  {language === 'id' ? 'Kabupaten / Kota *' : 'Regency / City *'}
                </label>
                <input
                  type="text"
                  value={editingClient.item.kabupatenKota ?? ''}
                  onChange={(e) =>
                    setEditingClient({
                      ...editingClient,
                      item: { ...editingClient.item, kabupatenKota: e.target.value },
                    })
                  }
                  className="w-full h-11 px-3 rounded-xl border border-[#DCE6DF] text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#4A6355] mb-1">
                  {language === 'id' ? 'Provinsi *' : 'Province *'}
                </label>
                <input
                  type="text"
                  value={editingClient.item.provinsi ?? ''}
                  onChange={(e) =>
                    setEditingClient({
                      ...editingClient,
                      item: { ...editingClient.item, provinsi: e.target.value },
                    })
                  }
                  className="w-full h-11 px-3 rounded-xl border border-[#DCE6DF] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#4A6355] mb-1">
                  {language === 'id' ? 'Kode Pos *' : 'Postal Code *'}
                </label>
                <input
                  type="text"
                  value={editingClient.item.kodePos ?? ''}
                  onChange={(e) =>
                    setEditingClient({
                      ...editingClient,
                      item: { ...editingClient.item, kodePos: e.target.value },
                    })
                  }
                  className="w-full h-11 px-3 rounded-xl border border-[#DCE6DF] text-sm font-mono-num"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#4A6355] mb-1">Password *</label>
                <input
                  type="password"
                  value={editingClient.item.passwordPin}
                  onChange={(e) =>
                    setEditingClient({
                      ...editingClient,
                      item: { ...editingClient.item, passwordPin: e.target.value },
                    })
                  }
                  className="w-full h-11 px-3 rounded-xl border border-[#DCE6DF] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#4A6355] mb-1">
                  {language === 'id' ? 'Konfirmasi Password *' : 'Confirm Password *'}
                </label>
                <input
                  type="password"
                  value={clientConfirmPass}
                  onChange={(e) => setClientConfirmPass(e.target.value)}
                  className="w-full h-11 px-3 rounded-xl border border-[#DCE6DF] text-sm"
                />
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

      {/* Supplier Add/Edit Popup (click-outside to close) */}
      <ModalPopup
        isOpen={Boolean(editingSupplier)}
        onClose={() => setEditingSupplier(null)}
        title={editingSupplier?.isNew ? `${t(language, 'add')} Supplier` : `${t(language, 'edit')} Supplier`}
      >
        {editingSupplier && (
          <form onSubmit={handleSaveSupplier} className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#4A6355] mb-1">Supplier ID</label>
                <input
                  type="text"
                  value={editingSupplier.item.supplierId}
                  onChange={(e) =>
                    setEditingSupplier({
                      ...editingSupplier,
                      item: { ...editingSupplier.item, supplierId: e.target.value },
                    })
                  }
                  className="w-full h-11 px-3 rounded-xl border border-[#DCE6DF] text-sm font-mono-num"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#4A6355] mb-1">Status</label>
                <select
                  value={editingSupplier.item.statusMitra}
                  onChange={(e) =>
                    setEditingSupplier({
                      ...editingSupplier,
                      item: { ...editingSupplier.item, statusMitra: e.target.value as 'Aktif' | 'Nonaktif' },
                    })
                  }
                  className="w-full h-11 px-3 rounded-xl border border-[#DCE6DF] text-sm bg-white"
                >
                  <option value="Aktif">Aktif</option>
                  <option value="Nonaktif">Nonaktif</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#4A6355] mb-1">Nama Supplier *</label>
              <input
                type="text"
                value={editingSupplier.item.namaSupplier}
                onChange={(e) =>
                  setEditingSupplier({
                    ...editingSupplier,
                    item: { ...editingSupplier.item, namaSupplier: e.target.value },
                  })
                }
                className="w-full h-11 px-3 rounded-xl border border-[#DCE6DF] text-sm"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#4A6355] mb-1">Nama Agen</label>
                <input
                  type="text"
                  value={editingSupplier.item.namaAgen}
                  onChange={(e) =>
                    setEditingSupplier({
                      ...editingSupplier,
                      item: { ...editingSupplier.item, namaAgen: e.target.value },
                    })
                  }
                  className="w-full h-11 px-3 rounded-xl border border-[#DCE6DF] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#4A6355] mb-1">No. WhatsApp *</label>
                <input
                  type="text"
                  value={editingSupplier.item.noWa}
                  onChange={(e) =>
                    setEditingSupplier({
                      ...editingSupplier,
                      item: { ...editingSupplier.item, noWa: e.target.value },
                    })
                  }
                  className="w-full h-11 px-3 rounded-xl border border-[#DCE6DF] text-sm font-mono-num"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#4A6355] mb-1">Alamat Cabang</label>
              <input
                type="text"
                value={editingSupplier.item.alamatCabang}
                onChange={(e) =>
                  setEditingSupplier({
                    ...editingSupplier,
                    item: { ...editingSupplier.item, alamatCabang: e.target.value },
                  })
                }
                className="w-full h-11 px-3 rounded-xl border border-[#DCE6DF] text-sm"
              />
            </div>

            <label className="flex items-center gap-2.5 pt-1 cursor-pointer min-h-[40px]">
              <input
                type="checkbox"
                checked={editingSupplier.item.isAffiliate}
                onChange={(e) =>
                  setEditingSupplier({
                    ...editingSupplier,
                    item: { ...editingSupplier.item, isAffiliate: e.target.checked },
                  })
                }
                className="w-4 h-4 accent-[#15803D]"
              />
              <span className="text-sm font-medium text-[#0F2418]">Aktifkan sebagai Mitra Affiliate</span>
            </label>

            {editingSupplier.item.isAffiliate && (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#4A6355] mb-1">Kode Affiliate</label>
                  <input
                    type="text"
                    value={editingSupplier.item.kodeAffiliate}
                    onChange={(e) =>
                      setEditingSupplier({
                        ...editingSupplier,
                        item: { ...editingSupplier.item, kodeAffiliate: e.target.value },
                      })
                    }
                    className="w-full h-11 px-3 rounded-xl border border-[#DCE6DF] text-sm font-mono-num"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#4A6355] mb-1">Komisi (%)</label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={editingSupplier.item.komisiPersen}
                    onChange={(e) =>
                      setEditingSupplier({
                        ...editingSupplier,
                        item: { ...editingSupplier.item, komisiPersen: Number(e.target.value) || 0 },
                      })
                    }
                    className="w-full h-11 px-3 rounded-xl border border-[#DCE6DF] text-sm font-mono-num"
                  />
                </div>
              </div>
            )}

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

      {/* Preview Modal (Click-outside closes, no close button) */}
      <ModalPopup
        isOpen={Boolean(previewItem)}
        onClose={() => setPreviewItem(null)}
        title={previewItem?.title}
      >
        {previewItem && (
          <div className="space-y-2.5">
            {previewItem.rows.map(([label, val]) => (
              <div
                key={label}
                className="flex items-start justify-between gap-4 py-2 border-b border-[#EBF2ED] last:border-b-0"
              >
                <span className="text-xs text-[#5D7567] shrink-0">{label}</span>
                <span className="text-sm font-medium text-[#0F2418] text-right">{val || '-'}</span>
              </div>
            ))}
          </div>
        )}
      </ModalPopup>
    </div>
  );
};
