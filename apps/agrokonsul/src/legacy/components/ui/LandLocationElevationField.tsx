import React, { useMemo, useState } from 'react';
import {
  AdvancedMarker,
  Map as GoogleMapView,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import { ExternalLink, Mountain, Sparkles } from 'lucide-react';
import { t } from '../../i18n/translations';
import { Language } from '../../types/agro';
import { buildLandMapHref, parseLocationFromMapsUrl } from '../../utils/elevationDetector';
import { formatNumber } from '../../utils/formatters';
import { FormattedNumberInput } from './Controls';

const HAS_MAPS_KEY = Boolean(import.meta.env.VITE_GOOGLE_MAPS_API_KEY);

interface LandLocationElevationFieldProps {
  locationLink: string;
  elevationMdpl: number;
  language: Language;
  onChangeLocationLink: (val: string) => void;
  onChangeElevationMdpl: (val: number) => void;
}

const ElevationDetectorWithMaps: React.FC<LandLocationElevationFieldProps> = ({
  locationLink,
  elevationMdpl,
  language,
  onChangeLocationLink,
  onChangeElevationMdpl,
}) => {
  const elevationLib = useMapsLibrary('elevation');
  const [detecting, setDetecting] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ type: 'ok' | 'error'; text: string } | null>(null);

  const parsed = useMemo(() => parseLocationFromMapsUrl(locationLink), [locationLink]);

  const queryElevationAt = async (lat: number, lng: number, earthAlt?: number) => {
    setDetecting(true);
    setStatusMsg(null);
    try {
      if (elevationLib) {
        const elevator = new elevationLib.ElevationService();
        const res = await elevator.getElevationForLocations({
          locations: [{ lat, lng }],
        });
        const first = res.results?.[0];
        if (first && typeof first.elevation === 'number') {
          const rounded = Math.round(first.elevation);
          onChangeElevationMdpl(rounded);
          setStatusMsg({
            type: 'ok',
            text:
              language === 'id'
                ? `Terdeteksi ${formatNumber(rounded)} mdpl (${lat.toFixed(4)}, ${lng.toFixed(4)})`
                : `Detected ${formatNumber(rounded)} masl (${lat.toFixed(4)}, ${lng.toFixed(4)})`,
          });
          setDetecting(false);
          return;
        }
      }
      if (earthAlt !== undefined) {
        onChangeElevationMdpl(earthAlt);
        setStatusMsg({
          type: 'ok',
          text:
            language === 'id'
              ? `Terdeteksi dari tautan Earth: ${formatNumber(earthAlt)} mdpl`
              : `Detected from Earth link: ${formatNumber(earthAlt)} masl`,
        });
        setDetecting(false);
        return;
      }
      setStatusMsg({
        type: 'error',
        text:
          language === 'id'
            ? 'Layanan ketinggian belum siap. Coba lagi sebentar atau isi mdpl manual.'
            : 'Elevation service not ready yet. Retry shortly or enter masl manually.',
      });
    } catch (err: unknown) {
      const msg = String(err);
      if (
        msg.includes('OVER_QUERY_LIMIT') ||
        msg.includes('RESOURCE_EXHAUSTED') ||
        msg.includes('QuotaExceededError')
      ) {
        window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
      }
      if (earthAlt !== undefined) {
        onChangeElevationMdpl(earthAlt);
        setStatusMsg({
          type: 'ok',
          text:
            language === 'id'
              ? `Terdeteksi dari tautan Earth: ${formatNumber(earthAlt)} mdpl`
              : `Detected from Earth link: ${formatNumber(earthAlt)} masl`,
        });
      } else {
        setStatusMsg({
          type: 'error',
          text:
            language === 'id'
              ? 'Gagal mengambil data ketinggian dari koordinat. Silakan cek link atau isi mdpl manual.'
              : 'Unable to detect elevation for these coordinates. Please verify the link or enter manually.',
        });
      }
    } finally {
      setDetecting(false);
    }
  };

  const handleDetectClick = async () => {
    const info = parseLocationFromMapsUrl(locationLink);
    if (!info) {
      setStatusMsg({
        type: 'error',
        text:
          language === 'id'
            ? 'Tempel link Google Map / Earth lengkap atau koordinat (cth: -7.6012, 111.9485).'
            : 'Paste a full Google Map / Earth link or coordinates (e.g. -7.6012, 111.9485).',
      });
      return;
    }
    if (info.isShortLink) {
      setStatusMsg({
        type: 'error',
        text:
          language === 'id'
            ? 'Link pendek maps.app.goo.gl perlu dibuka di browser dulu, lalu salin URL lengkap yang memuat @lat,lng.'
            : 'Open short maps.app.goo.gl link first and paste the full URL containing @lat,lng.',
      });
      return;
    }
    await queryElevationAt(info.lat, info.lng, info.earthAltitudeMeters);
  };

  const validCoords = parsed && !parsed.isShortLink ? parsed : null;

  return (
    <div className="space-y-2.5 rounded-xl bg-[#F7FAF8] border border-[#DCE6DF] p-3">
      <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
        <div className="sm:col-span-8">
          <label className="block text-xs font-medium text-[#4A6355] mb-1">
            {t(language, 'landLocationLinkLabel')}
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              value={locationLink}
              onChange={(e) => onChangeLocationLink(e.target.value)}
              placeholder="https://www.google.com/maps/@-7.6012,111.9485,17z"
              className="flex-1 h-11 px-3 rounded-xl border border-[#DCE6DF] bg-white text-xs font-mono-num text-[#0F2418]"
            />
            <button
              type="button"
              onClick={handleDetectClick}
              disabled={detecting}
              className="min-h-[44px] px-3 rounded-xl bg-[#15803D] hover:bg-[#166534] disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{detecting ? '...' : t(language, 'detectElevation')}</span>
            </button>
          </div>
        </div>

        <div className="sm:col-span-4">
          <label className="block text-xs font-medium text-[#4A6355] mb-1">
            {t(language, 'elevationLabel')}
          </label>
          <div className="relative">
            <FormattedNumberInput
              value={elevationMdpl}
              onChangeValue={onChangeElevationMdpl}
              placeholder="62"
            />
            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[11px] font-medium text-[#5D7567] pointer-events-none">
              mdpl
            </span>
          </div>
        </div>
      </div>

      {statusMsg && (
        <p
          className={`text-xs font-medium ${
            statusMsg.type === 'ok' ? 'text-[#15803D]' : 'text-[#B45309]'
          }`}
        >
          {statusMsg.text}
        </p>
      )}

      {validCoords && (
        <div className="space-y-2">
          <div className="h-44 w-full rounded-xl overflow-hidden border border-[#DCE6DF]">
            <GoogleMapView
              defaultCenter={{ lat: validCoords.lat, lng: validCoords.lng }}
              center={{ lat: validCoords.lat, lng: validCoords.lng }}
              defaultZoom={15}
              mapId="DEMO_MAP_ID"
              gestureHandling="cooperative"
              internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
              onClick={(ev) => {
                const ll = ev.detail.latLng;
                if (ll) {
                  const newLink = `https://www.google.com/maps/@${ll.lat.toFixed(6)},${ll.lng.toFixed(6)},17z`;
                  onChangeLocationLink(newLink);
                  void queryElevationAt(ll.lat, ll.lng);
                }
              }}
              style={{ width: '100%', height: '100%' }}
            >
              <AdvancedMarker position={{ lat: validCoords.lat, lng: validCoords.lng }} />
            </GoogleMapView>
          </div>
          <div className="flex items-center justify-between text-[11px] text-[#5D7567]">
            <span className="font-mono-num">
              {validCoords.lat.toFixed(5)}, {validCoords.lng.toFixed(5)}
            </span>
            <a
              href={buildLandMapHref(locationLink)}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 font-semibold text-[#15803D] hover:underline"
            >
              <ExternalLink className="w-3 h-3" />
              <span>Google Maps</span>
            </a>
          </div>
        </div>
      )}
    </div>
  );
};

const ElevationDetectorFallback: React.FC<LandLocationElevationFieldProps> = ({
  locationLink,
  elevationMdpl,
  language,
  onChangeLocationLink,
  onChangeElevationMdpl,
}) => {
  const [statusMsg, setStatusMsg] = useState<{ type: 'ok' | 'error'; text: string } | null>(null);

  const handleDetectClick = () => {
    const info = parseLocationFromMapsUrl(locationLink);
    if (!info || info.isShortLink) {
      setStatusMsg({
        type: 'error',
        text:
          language === 'id'
            ? 'Masukkan URL lengkap Google Map/Earth (@lat,lng) atau isi nilai mdpl secara manual.'
            : 'Enter a full Google Map/Earth URL (@lat,lng) or enter masl manually.',
      });
      return;
    }
    if (info.earthAltitudeMeters !== undefined) {
      onChangeElevationMdpl(info.earthAltitudeMeters);
      setStatusMsg({
        type: 'ok',
        text:
          language === 'id'
            ? `Terdeteksi dari tautan Earth: ${formatNumber(info.earthAltitudeMeters)} mdpl`
            : `Detected from Earth link: ${formatNumber(info.earthAltitudeMeters)} masl`,
      });
    } else {
      setStatusMsg({
        type: 'ok',
        text:
          language === 'id'
            ? `Koordinat ditemukan (${info.lat.toFixed(4)}, ${info.lng.toFixed(4)}). Silakan konfirmasi angka mdpl.`
            : `Coordinates parsed (${info.lat.toFixed(4)}, ${info.lng.toFixed(4)}). Confirm masl value.`,
      });
    }
  };

  return (
    <div className="space-y-2.5 rounded-xl bg-[#F7FAF8] border border-[#DCE6DF] p-3">
      <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
        <div className="sm:col-span-8">
          <label className="block text-xs font-medium text-[#4A6355] mb-1">
            {t(language, 'landLocationLinkLabel')}
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              value={locationLink}
              onChange={(e) => onChangeLocationLink(e.target.value)}
              placeholder="https://www.google.com/maps/@-7.6012,111.9485,17z"
              className="flex-1 h-11 px-3 rounded-xl border border-[#DCE6DF] bg-white text-xs font-mono-num text-[#0F2418]"
            />
            <button
              type="button"
              onClick={handleDetectClick}
              className="min-h-[44px] px-3 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <Mountain className="w-3.5 h-3.5" />
              <span>{t(language, 'detectElevation')}</span>
            </button>
          </div>
        </div>

        <div className="sm:col-span-4">
          <label className="block text-xs font-medium text-[#4A6355] mb-1">
            {t(language, 'elevationLabel')}
          </label>
          <div className="relative">
            <FormattedNumberInput
              value={elevationMdpl}
              onChangeValue={onChangeElevationMdpl}
              placeholder="62"
            />
            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[11px] font-medium text-[#5D7567] pointer-events-none">
              mdpl
            </span>
          </div>
        </div>
      </div>

      {statusMsg && (
        <p
          className={`text-xs font-medium ${
            statusMsg.type === 'ok' ? 'text-[#15803D]' : 'text-[#B45309]'
          }`}
        >
          {statusMsg.text}
        </p>
      )}
    </div>
  );
};

export const LandLocationElevationField: React.FC<LandLocationElevationFieldProps> = (props) => {
  if (HAS_MAPS_KEY) {
    return <ElevationDetectorWithMaps {...props} />;
  }
  return <ElevationDetectorFallback {...props} />;
};

export const LandLocationMapPreview: React.FC<{
  locationLink?: string;
  heightClass?: string;
}> = ({ locationLink, heightClass = 'h-44' }) => {
  const parsed = useMemo(() => parseLocationFromMapsUrl(locationLink ?? ''), [locationLink]);
  if (!HAS_MAPS_KEY || !parsed || parsed.isShortLink) return null;

  return (
    <div className={`${heightClass} w-full rounded-xl overflow-hidden border border-[#DCE6DF]`}>
      <GoogleMapView
        defaultCenter={{ lat: parsed.lat, lng: parsed.lng }}
        center={{ lat: parsed.lat, lng: parsed.lng }}
        defaultZoom={15}
        mapId="DEMO_MAP_ID"
        gestureHandling="cooperative"
        internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
        style={{ width: '100%', height: '100%' }}
      >
        <AdvancedMarker position={{ lat: parsed.lat, lng: parsed.lng }} />
      </GoogleMapView>
    </div>
  );
};
