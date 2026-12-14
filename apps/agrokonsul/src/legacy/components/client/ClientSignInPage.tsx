import React, { useRef, useState } from 'react';
import {
  ArrowLeft,
  BarChart3,
  Droplets,
  Eye,
  EyeOff,
  Globe,
  Leaf,
  Lock,
  MapPin,
  ShieldCheck,
  Sprout,
  User,
} from 'lucide-react';
import { CLIENT_KATEGORI_LIST } from '../../data/seedData';
import { t } from '../../i18n/translations';
import {
  CLIENT_ENTITAS_OPTIONS,
  ClientItem,
  ClientKategori,
  Language,
  SystemSettings,
} from '../../types/agro';
import {
  formatIndonesianWhatsAppStorage,
  getTodayIsoGMT7,
  normalizeWhatsAppDigits,
  sanitizeWhatsAppInput,
} from '../../utils/formatters';
import { SafeImage } from '../ui/Controls';

interface ClientSignInPageProps {
  clients: ClientItem[];
  systemSettings: SystemSettings;
  language: Language;
  onChangeLanguage: (lang: Language) => void;
  onRegisterClient: (client: ClientItem) => void;
  onOpenClientLogin: () => void;
  onBackToWebsite: () => void;
}

const KATEGORI_LIST: ClientKategori[] = CLIENT_KATEGORI_LIST;

export const ClientSignInPage: React.FC<ClientSignInPageProps> = ({
  clients,
  systemSettings,
  language,
  onChangeLanguage,
  onRegisterClient,
  onOpenClientLogin,
  onBackToWebsite,
}) => {
  const [kategori, setKategori] = useState<ClientKategori>('Mandiri');
  const [entitas, setEntitas] = useState<string>(CLIENT_ENTITAS_OPTIONS.Mandiri[0]);
  const [nama, setNama] = useState('');
  const [noWa, setNoWa] = useState('');
  const [alamat, setAlamat] = useState('');
  const [kecamatan, setKecamatan] = useState('');
  const [kabupatenKota, setKabupatenKota] = useState('');
  const [provinsi, setProvinsi] = useState('');
  const [kodePos, setKodePos] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [showConfirmPass, setShowConfirmPass] = useState(false);
  const [error, setError] = useState('');
  const waInputRef = useRef<HTMLInputElement>(null);

  const entitasOptions = CLIENT_ENTITAS_OPTIONS[kategori];

  const handleKategoriChange = (nextKategori: ClientKategori) => {
    setKategori(nextKategori);
    setEntitas(CLIENT_ENTITAS_OPTIONS[nextKategori][0]);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (
      !kategori ||
      !entitas ||
      !nama.trim() ||
      !noWa.trim() ||
      !alamat.trim() ||
      !kecamatan.trim() ||
      !kabupatenKota.trim() ||
      !provinsi.trim() ||
      !kodePos.trim() ||
      !password.trim()
    ) {
      setError(t(language, 'requiredError'));
      return;
    }

    if (password !== confirmPassword) {
      setError(
        language === 'id'
          ? 'Password dan Konfirmasi Password tidak sama.'
          : 'Password and Confirm Password do not match.'
      );
      return;
    }

    const formattedWa = formatIndonesianWhatsAppStorage(noWa);
    const waDigits = normalizeWhatsAppDigits(formattedWa);
    if (!formattedWa || !formattedWa.startsWith('628') || formattedWa.length < 10) {
      setError(
        language === 'id'
          ? 'Nomor WhatsApp tidak valid (gunakan nomor Indonesia 08 / +628 / 8).'
          : 'Invalid WhatsApp number (use Indonesian format 08 / +628 / 8).'
      );
      return;
    }

    if (clients.some((c) => normalizeWhatsAppDigits(c.noWa) === waDigits)) {
      setError(
        language === 'id'
          ? 'Nomor WhatsApp sudah terdaftar. Silakan Login.'
          : 'WhatsApp number is already registered. Please Login.'
      );
      return;
    }

    const nextNum = String(clients.length + 1).padStart(3, '0');
    const summaryLoc = [kecamatan.trim(), kabupatenKota.trim(), provinsi.trim()]
      .filter(Boolean)
      .join(', ');

    const newClient: ClientItem = {
      clientId: `CL-${nextNum}`,
      fotoProfil: '/src/assets/images/avatar_client_farmer_1797003479754.jpg',
      kategori,
      entitas,
      namaClient: nama.trim(),
      noWa: formattedWa,
      alamat: alamat.trim(),
      kecamatan: kecamatan.trim(),
      kabupatenKota: kabupatenKota.trim(),
      provinsi: provinsi.trim(),
      kodePos: kodePos.trim(),
      lokasiLahan: summaryLoc,
      jenisKomoditas: 'Bawang Merah',
      statusAkun: 'Aktif',
      passwordPin: password,
      tanggalDaftar: getTodayIsoGMT7(),
      daftarAlamat: [
        {
          id: `ADR-C${nextNum}`,
          labelAlamat: 'Rumah',
          alamat: alamat.trim(),
          kecamatan: kecamatan.trim(),
          kabupatenKota: kabupatenKota.trim(),
          provinsi: provinsi.trim(),
          kodePos: kodePos.trim(),
          titikGoogleMap: '',
        },
      ],
    };

    onRegisterClient(newClient);
  };

  return (
    <div className="min-h-screen w-full bg-[#FAF9F5] text-[#0F2418] flex items-stretch">
      <div className="w-full min-h-screen bg-[#FAF9F5] grid grid-cols-1 lg:grid-cols-2">
        {/* LEFT COLUMN: Agricultural Visual Panel (50% desktop width) */}
        <div className="relative min-h-[300px] lg:min-h-screen flex flex-col justify-between p-6 sm:p-8 lg:p-12 overflow-hidden">
          <SafeImage
            src="/src/assets/images/hero_agrokonsul_field_1796988119709.jpg"
            alt={systemSettings.namaPerusahaan}
            className="absolute inset-0 w-full h-full object-cover object-center"
          />
          {/* Top warm cream editorial fade + bottom dark forest legibility gradient */}
          <div className="absolute inset-x-0 top-0 h-[58%] bg-gradient-to-b from-[#F5F2E8] via-[#F5F2E8]/85 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 h-[48%] bg-gradient-to-t from-[#0F2418]/85 via-[#0F2418]/35 to-transparent" />

          {/* Top Left Editorial Intro */}
          <div className="relative z-10 space-y-4 max-w-xs">
            <div className="w-11 h-11 rounded-full bg-[#EAF5EE] border border-[#DCE6DF] flex items-center justify-center shadow-sm">
              <Sprout className="w-5 h-5 text-[#15803D]" />
            </div>

            <h2
              className="font-display font-bold text-[#0F2418] leading-[1.12] tracking-tight"
              style={{ fontSize: 'clamp(1.75rem, 2.8vw, 2.45rem)' }}
            >
              {language === 'id' ? (
                <>
                  Membangun
                  <br />
                  pertanian
                  <br />
                  lebih baik
                </>
              ) : (
                <>
                  Growing
                  <br />
                  a better
                  <br />
                  tomorrow
                </>
              )}
            </h2>

            <div className="w-11 h-0.5 bg-[#15803D] rounded-full" />

            <p className="text-xs sm:text-sm text-[#2D4537] leading-relaxed">
              {language === 'id'
                ? 'Solusi agronomi terukur untuk pendampingan, pemulihan lahan, dan hasil panen optimal.'
                : 'Smart agronomic solutions for field mentoring, soil recovery, and better harvest yields.'}
            </p>
          </div>

          {/* Bottom Frosted 4-Pillar Strip */}
          <div className="relative z-10 mt-8 rounded-2xl bg-[#122D1C]/80 backdrop-blur-md border border-white/15 p-3.5 sm:p-4 grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-0 sm:divide-x sm:divide-white/15 text-white text-center">
            <div className="space-y-1 sm:px-2">
              <Sprout className="w-4 h-4 text-[#86EFAC] mx-auto" />
              <div className="text-[11px] sm:text-xs font-bold leading-tight">
                {language === 'id' ? 'Pendampingan' : 'Mentoring'}
              </div>
              <div className="text-[10px] text-white/75 leading-snug">
                {language === 'id' ? 'Keputusan terukur' : 'Measured decisions'}
              </div>
            </div>
            <div className="space-y-1 sm:px-2">
              <Leaf className="w-4 h-4 text-[#86EFAC] mx-auto" />
              <div className="text-[11px] sm:text-xs font-bold leading-tight">
                {language === 'id' ? 'Pemulihan' : 'Recovery'}
              </div>
              <div className="text-[10px] text-white/75 leading-snug">
                {language === 'id' ? 'Penanganan tuntas' : 'Complete treatment'}
              </div>
            </div>
            <div className="space-y-1 sm:px-2">
              <Droplets className="w-4 h-4 text-[#86EFAC] mx-auto" />
              <div className="text-[11px] sm:text-xs font-bold leading-tight">
                {language === 'id' ? 'Nutrisi' : 'Nutrition'}
              </div>
              <div className="text-[10px] text-white/75 leading-snug">
                {language === 'id' ? 'Efektif dan efisien' : 'Effective & efficient'}
              </div>
            </div>
            <div className="space-y-1 sm:px-2">
              <BarChart3 className="w-4 h-4 text-[#86EFAC] mx-auto" />
              <div className="text-[11px] sm:text-xs font-bold leading-tight">
                {language === 'id' ? 'Hasil Optimal' : 'Better Yield'}
              </div>
              <div className="text-[10px] text-white/75 leading-snug">
                {language === 'id' ? 'Panen berkelanjutan' : 'Sustainable yield'}
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Client Registration Form Panel (50% desktop width) */}
        <div className="bg-[#FAF9F5] p-5 sm:p-8 lg:px-12 xl:px-16 lg:py-8 flex flex-col justify-between">
          {/* Top Utility Row: Back link + Language Selector */}
          <div className="flex items-center justify-between gap-3 mb-5">
            <button
              type="button"
              onClick={onBackToWebsite}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#15803D] hover:underline whitespace-nowrap"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>{language === 'id' ? 'Kembali ke Beranda' : 'Back to Home'}</span>
            </button>

            <div className="inline-flex items-center gap-1 bg-white border border-[#DCE6DF] rounded-xl px-2 py-1 shadow-sm">
              <Globe className="w-3.5 h-3.5 text-[#5D7567]" />
              <button
                type="button"
                onClick={() => onChangeLanguage('id')}
                className={`px-2 py-0.5 text-xs font-semibold rounded-lg transition-colors ${
                  language === 'id' ? 'bg-[#163620] text-white' : 'text-[#4A6355]'
                }`}
              >
                ID
              </button>
              <button
                type="button"
                onClick={() => onChangeLanguage('en')}
                className={`px-2 py-0.5 text-xs font-semibold rounded-lg transition-colors ${
                  language === 'en' ? 'bg-[#163620] text-white' : 'text-[#4A6355]'
                }`}
              >
                EN
              </button>
            </div>
          </div>

          {/* Full-width Brand Header & Registration Form */}
          <div className="w-full space-y-4 my-auto">
            <div className="flex items-center gap-3.5 pb-1">
              <SafeImage
                src={systemSettings.logoPerusahaan}
                alt={systemSettings.namaPerusahaan}
                className="w-11 h-11 rounded-xl object-cover border border-[#DCE6DF] shrink-0 shadow-sm"
              />
              <div className="min-w-0">
                <h1 className="font-display text-lg sm:text-xl font-bold text-[#0F2418] leading-tight truncate">
                  {language === 'id'
                    ? `Pendaftaran Layanan ${systemSettings.namaPerusahaan}`
                    : `Service Registration ${systemSettings.namaPerusahaan}`}
                </h1>
                <p className="text-xs text-[#4A6355] mt-0.5">
                  {language === 'id'
                    ? 'Lengkapi identitas, alamat, WhatsApp, dan password akun.'
                    : 'Complete your details, address, WhatsApp, and password.'}
                </p>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3">
              {/* Row 1: Kategori & Entitas */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#4A6355] mb-1">
                    {language === 'id' ? 'Kategori *' : 'Category *'}
                  </label>
                  <select
                    value={kategori}
                    onChange={(e) => handleKategoriChange(e.target.value as ClientKategori)}
                    className="w-full h-11 px-3 rounded-xl border border-[#DCE6DF] bg-white text-sm text-[#0F2418] focus:outline-none focus:border-[#15803D]"
                  >
                    {KATEGORI_LIST.map((kat) => (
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
                    value={entitas}
                    onChange={(e) => setEntitas(e.target.value)}
                    className="w-full h-11 px-3 rounded-xl border border-[#DCE6DF] bg-white text-sm text-[#0F2418] focus:outline-none focus:border-[#15803D]"
                  >
                    {entitasOptions.map((ent) => (
                      <option key={ent} value={ent}>
                        {ent}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Row 2: Nama & WhatsApp */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#4A6355] mb-1">
                    {language === 'id' ? 'Nama *' : 'Name *'}
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-[#5D7567] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={nama}
                      onChange={(e) => setNama(e.target.value)}
                      placeholder={language === 'id' ? 'Nama lengkap / usaha' : 'Full name / entity'}
                      className="w-full h-11 pl-10 pr-3.5 rounded-xl border border-[#DCE6DF] bg-white text-sm text-[#0F2418] focus:outline-none focus:border-[#15803D]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#4A6355] mb-1">
                    WhatsApp *
                  </label>
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => {
                        const normalized = formatIndonesianWhatsAppStorage(noWa);
                        setNoWa(normalized || '628');
                        waInputRef.current?.focus();
                      }}
                      title={language === 'id' ? 'Kode Negara Indonesia (62)' : 'Indonesia Country Code (62)'}
                      className="absolute left-1.5 top-1/2 -translate-y-1/2 h-8 px-2.5 rounded-lg bg-[#EAF5EE] border border-[#DCE6DF] text-xs font-mono-num font-bold text-[#15803D] hover:bg-[#DCFCE7] transition-colors inline-flex items-center gap-1"
                    >
                      <span>ID</span>
                      <span>62</span>
                    </button>
                    <input
                      ref={waInputRef}
                      type="tel"
                      inputMode="numeric"
                      value={noWa}
                      onChange={(e) => setNoWa(sanitizeWhatsAppInput(e.target.value))}
                      onBlur={() => {
                        if (noWa.trim()) {
                          setNoWa(formatIndonesianWhatsAppStorage(noWa));
                        }
                      }}
                      placeholder="6281234567890"
                      className="w-full h-11 pl-[4.5rem] pr-3.5 rounded-xl border border-[#DCE6DF] bg-white text-sm font-mono-num text-[#0F2418] focus:outline-none focus:border-[#15803D]"
                    />
                  </div>
                </div>
              </div>

              {/* Row 3: Alamat */}
              <div>
                <label className="block text-xs font-medium text-[#4A6355] mb-1">
                  {language === 'id' ? 'Alamat *' : 'Address *'}
                </label>
                <div className="relative">
                  <MapPin className="w-4 h-4 text-[#5D7567] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={alamat}
                    onChange={(e) => setAlamat(e.target.value)}
                    placeholder={
                      language === 'id' ? 'Jalan / Dusun / RT-RW / Desa' : 'Street / Village'
                    }
                    className="w-full h-11 pl-10 pr-3.5 rounded-xl border border-[#DCE6DF] bg-white text-sm text-[#0F2418] focus:outline-none focus:border-[#15803D]"
                  />
                </div>
              </div>

              {/* Row 4: Kecamatan/Distrik & Kabupaten/Kota */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#4A6355] mb-1">
                    {language === 'id' ? 'Kecamatan / Distrik *' : 'District *'}
                  </label>
                  <input
                    type="text"
                    value={kecamatan}
                    onChange={(e) => setKecamatan(e.target.value)}
                    className="w-full h-11 px-3.5 rounded-xl border border-[#DCE6DF] bg-white text-sm text-[#0F2418] focus:outline-none focus:border-[#15803D]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#4A6355] mb-1">
                    {language === 'id' ? 'Kabupaten / Kota *' : 'City / Regency *'}
                  </label>
                  <input
                    type="text"
                    value={kabupatenKota}
                    onChange={(e) => setKabupatenKota(e.target.value)}
                    className="w-full h-11 px-3.5 rounded-xl border border-[#DCE6DF] bg-white text-sm text-[#0F2418] focus:outline-none focus:border-[#15803D]"
                  />
                </div>
              </div>

              {/* Row 5: Provinsi & Kode Pos */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#4A6355] mb-1">
                    {language === 'id' ? 'Provinsi *' : 'Province *'}
                  </label>
                  <input
                    type="text"
                    value={provinsi}
                    onChange={(e) => setProvinsi(e.target.value)}
                    className="w-full h-11 px-3.5 rounded-xl border border-[#DCE6DF] bg-white text-sm text-[#0F2418] focus:outline-none focus:border-[#15803D]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#4A6355] mb-1">
                    {language === 'id' ? 'Kode Pos *' : 'Postal Code *'}
                  </label>
                  <input
                    type="text"
                    value={kodePos}
                    onChange={(e) => setKodePos(e.target.value)}
                    className="w-full h-11 px-3.5 rounded-xl border border-[#DCE6DF] bg-white text-sm font-mono-num text-[#0F2418] focus:outline-none focus:border-[#15803D]"
                  />
                </div>
              </div>

              {/* Row 6: Password & Konfirmasi Password */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#4A6355] mb-1">
                    Password *
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-[#5D7567] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type={showPass ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••"
                      className="w-full h-11 pl-10 pr-10 rounded-xl border border-[#DCE6DF] bg-white text-sm text-[#0F2418] focus:outline-none focus:border-[#15803D]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPass((p) => !p)}
                      aria-label={showPass ? 'Hide password' : 'Show password'}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[#5D7567] hover:text-[#15803D]"
                    >
                      {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#4A6355] mb-1">
                    {language === 'id' ? 'Konfirmasi Password *' : 'Confirm Password *'}
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-[#5D7567] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type={showConfirmPass ? 'text' : 'password'}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="••••••"
                      className="w-full h-11 pl-10 pr-10 rounded-xl border border-[#DCE6DF] bg-white text-sm text-[#0F2418] focus:outline-none focus:border-[#15803D]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPass((p) => !p)}
                      aria-label={showConfirmPass ? 'Hide confirm password' : 'Show confirm password'}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[#5D7567] hover:text-[#15803D]"
                    >
                      {showConfirmPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              </div>

              {error && (
                <p className="text-xs font-medium text-[#DC2626] bg-red-50 border border-red-200 rounded-xl px-3 py-2">
                  {error}
                </p>
              )}

              <button
                type="submit"
                className="w-full h-12 rounded-xl bg-[#163620] hover:bg-[#15803D] text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors shadow-sm"
              >
                <span>{language === 'id' ? 'Daftar Sekarang' : 'Register Now'}</span>
                <Sprout className="w-4 h-4" />
              </button>

              <p className="text-center text-xs text-[#4A6355] pt-1">
                {language === 'id' ? 'Sudah punya akun?' : 'Already have an account?'}{' '}
                <button
                  type="button"
                  onClick={onOpenClientLogin}
                  className="font-bold text-[#15803D] underline underline-offset-2 hover:text-[#166534]"
                >
                  Login
                </button>
              </p>
            </form>
          </div>

          {/* Bottom Security Assurance Card */}
          <div className="w-full mt-5 rounded-2xl bg-[#F2F4EE] border border-[#DCE6DF] px-4 py-3 flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#163620] text-white flex items-center justify-center shrink-0">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-bold text-[#0F2418]">
                {language === 'id' ? 'Data Anda aman bersama kami' : 'Your data is secure with us'}
              </div>
              <div className="text-[11px] text-[#4A6355]">
                {language === 'id'
                  ? 'Informasi akun dan alamat lahan tersimpan untuk layanan pendampingan Anda.'
                  : 'Account and farm address details are protected for your mentoring services.'}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
