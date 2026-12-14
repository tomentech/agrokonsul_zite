import React, { useState } from 'react';
import { ExternalLink, LocateFixed, MapPin, Plus, Trash2 } from 'lucide-react';
import { ADDRESS_LABEL_LIST } from '../../data/seedData';
import { t } from '../../i18n/translations';
import { AddressLabelType, Language, UserAddressItem } from '../../types/agro';

const ADDRESS_LABELS: AddressLabelType[] = ADDRESS_LABEL_LIST;

interface AddressListEditorProps {
  addresses: UserAddressItem[];
  onChange: (next: UserAddressItem[]) => void;
  language: Language;
}

export function formatFullAddress(addr: UserAddressItem): string {
  return [
    addr.alamat,
    addr.kecamatan ? `Kec. ${addr.kecamatan}` : '',
    addr.kabupatenKota,
    addr.provinsi,
    addr.kodePos,
  ]
    .filter((s) => s && s.trim())
    .join(', ');
}

export function buildGoogleMapsHref(point: string): string {
  const trimmed = point.trim();
  if (!trimmed) return 'https://www.google.com/maps';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(trimmed)}`;
}

export const AddressListEditor: React.FC<AddressListEditorProps> = ({
  addresses,
  onChange,
  language,
}) => {
  const [locatingId, setLocatingId] = useState<string | null>(null);
  const [geoMessage, setGeoMessage] = useState<string>('');

  const addAddress = () => {
    const newItem: UserAddressItem = {
      id: `ADR-${Date.now().toString().slice(-6)}`,
      labelAlamat: 'Rumah',
      alamat: '',
      kecamatan: '',
      kabupatenKota: '',
      provinsi: '',
      kodePos: '',
      titikGoogleMap: '',
    };
    onChange([...addresses, newItem]);
  };

  const updateField = <K extends keyof UserAddressItem>(
    id: string,
    field: K,
    value: UserAddressItem[K]
  ) => {
    onChange(addresses.map((item) => (item.id === id ? { ...item, [field]: value } : item)));
  };

  const removeAddress = (id: string) => {
    onChange(addresses.filter((item) => item.id !== id));
  };

  const captureCurrentLocation = (id: string) => {
    if (!navigator.geolocation) {
      setGeoMessage(
        language === 'id'
          ? 'Browser tidak mendukung deteksi lokasi GPS.'
          : 'Browser does not support GPS geolocation.'
      );
      return;
    }
    setLocatingId(id);
    setGeoMessage('');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = `${pos.coords.latitude.toFixed(6)}, ${pos.coords.longitude.toFixed(6)}`;
        updateField(id, 'titikGoogleMap', coords);
        setLocatingId(null);
      },
      () => {
        setGeoMessage(
          language === 'id'
            ? 'Gagal mengambil lokasi otomatis. Silakan tempel koordinat atau link Google Maps.'
            : 'Unable to fetch GPS location. Please paste coordinates or Google Maps link.'
        );
        setLocatingId(null);
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  return (
    <div className="space-y-3 pt-2 border-t border-[#EBF2ED]">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <MapPin className="w-4 h-4 text-[#15803D]" />
          <h3 className="font-display text-sm font-bold text-[#0F2418]">
            {t(language, 'addressList')}
          </h3>
        </div>
        <button
          type="button"
          onClick={addAddress}
          className="min-h-[38px] px-3 rounded-xl bg-[#EAF5EE] hover:bg-[#DCF0E3] text-[#15803D] text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>{t(language, 'addAddress')}</span>
        </button>
      </div>

      {geoMessage && <p className="text-xs text-[#B45309]">{geoMessage}</p>}

      {addresses.length === 0 ? (
        <div className="rounded-xl bg-[#F7FAF8] border border-[#DCE6DF] p-4 text-xs text-[#5D7567] text-center">
          {language === 'id'
            ? 'Belum ada alamat tersimpan. Klik Tambah Alamat untuk menambahkan.'
            : 'No saved addresses yet. Click Add Address to create one.'}
        </div>
      ) : (
        <div className="space-y-3">
          {addresses.map((addr, idx) => (
            <div
              key={addr.id}
              className="rounded-xl bg-[#F7FAF8] border border-[#DCE6DF] p-3.5 space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 flex-1 min-w-0">
                  <span className="text-xs font-mono-num font-bold text-[#5D7567] shrink-0">
                    #{idx + 1}
                  </span>
                  <div className="flex-1 max-w-[200px]">
                    <select
                      aria-label={t(language, 'addressLabel')}
                      value={addr.labelAlamat}
                      onChange={(e) =>
                        updateField(addr.id, 'labelAlamat', e.target.value as AddressLabelType)
                      }
                      className="w-full h-10 px-2.5 rounded-lg border border-[#DCE6DF] bg-white text-xs font-semibold text-[#0F2418]"
                    >
                      {ADDRESS_LABELS.map((lbl) => (
                        <option key={lbl} value={lbl}>
                          {lbl}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => removeAddress(addr.id)}
                  aria-label={t(language, 'delete')}
                  className="min-h-[36px] px-2.5 rounded-lg text-xs font-semibold text-[#DC2626] hover:bg-red-50 inline-flex items-center gap-1 shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>{t(language, 'delete')}</span>
                </button>
              </div>

              <div>
                <label className="block text-[11px] font-medium text-[#4A6355] mb-1">
                  {t(language, 'addressStreet')}
                </label>
                <input
                  type="text"
                  value={addr.alamat}
                  onChange={(e) => updateField(addr.id, 'alamat', e.target.value)}
                  placeholder={
                    language === 'id'
                      ? 'Jalan, Nomor, Dusun / RT / RW'
                      : 'Street, House/Unit No.'
                  }
                  className="w-full h-10 px-3 rounded-lg border border-[#DCE6DF] bg-white text-xs text-[#0F2418]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-medium text-[#4A6355] mb-1">
                    {t(language, 'district')}
                  </label>
                  <input
                    type="text"
                    value={addr.kecamatan}
                    onChange={(e) => updateField(addr.id, 'kecamatan', e.target.value)}
                    className="w-full h-10 px-3 rounded-lg border border-[#DCE6DF] bg-white text-xs text-[#0F2418]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-[#4A6355] mb-1">
                    {t(language, 'cityRegency')}
                  </label>
                  <input
                    type="text"
                    value={addr.kabupatenKota}
                    onChange={(e) => updateField(addr.id, 'kabupatenKota', e.target.value)}
                    className="w-full h-10 px-3 rounded-lg border border-[#DCE6DF] bg-white text-xs text-[#0F2418]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-medium text-[#4A6355] mb-1">
                    {t(language, 'province')}
                  </label>
                  <input
                    type="text"
                    value={addr.provinsi}
                    onChange={(e) => updateField(addr.id, 'provinsi', e.target.value)}
                    className="w-full h-10 px-3 rounded-lg border border-[#DCE6DF] bg-white text-xs text-[#0F2418]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-[#4A6355] mb-1">
                    {t(language, 'postalCode')}
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={addr.kodePos}
                    onChange={(e) => updateField(addr.id, 'kodePos', e.target.value)}
                    className="w-full h-10 px-3 rounded-lg border border-[#DCE6DF] bg-white text-xs font-mono-num text-[#0F2418]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-medium text-[#4A6355] mb-1">
                  {t(language, 'googleMapPoint')}
                </label>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={addr.titikGoogleMap}
                    onChange={(e) => updateField(addr.id, 'titikGoogleMap', e.target.value)}
                    placeholder="-7.946600, 112.615600 / Link Google Maps"
                    className="flex-1 h-10 px-3 rounded-lg border border-[#DCE6DF] bg-white text-xs font-mono-num text-[#0F2418]"
                  />
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => captureCurrentLocation(addr.id)}
                      disabled={locatingId === addr.id}
                      className="h-10 px-3 rounded-lg bg-white border border-[#DCE6DF] hover:bg-[#EAF5EE] text-xs font-semibold text-[#15803D] inline-flex items-center gap-1.5 whitespace-nowrap"
                    >
                      <LocateFixed className="w-3.5 h-3.5" />
                      <span>
                        {locatingId === addr.id
                          ? '...'
                          : language === 'id'
                          ? 'Ambil GPS'
                          : 'Use GPS'}
                      </span>
                    </button>
                    {addr.titikGoogleMap.trim() && (
                      <a
                        href={buildGoogleMapsHref(addr.titikGoogleMap)}
                        target="_blank"
                        rel="noreferrer"
                        className="h-10 px-3 rounded-lg bg-[#EAF5EE] hover:bg-[#DCF0E3] text-xs font-semibold text-[#15803D] inline-flex items-center gap-1.5 whitespace-nowrap"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>Maps</span>
                      </a>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
