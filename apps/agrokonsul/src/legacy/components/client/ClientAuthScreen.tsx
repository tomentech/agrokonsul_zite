import React, { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Globe, Sprout } from 'lucide-react';
import { t } from '../../i18n/translations';
import { ClientItem, Language, SystemSettings } from '../../types/agro';
import { normalizeWhatsAppDigits } from '../../utils/formatters';
import { ModalPopup, SafeImage } from '../ui/Controls';

interface ClientAuthScreenProps {
  isOpen: boolean;
  onClose: () => void;
  clients: ClientItem[];
  systemSettings: SystemSettings;
  language: Language;
  onChangeLanguage: (lang: Language) => void;
  onLoginClient: (client: ClientItem) => void;
  onOpenClientSignup: () => void;
}

export const ClientAuthScreen: React.FC<ClientAuthScreenProps> = ({
  isOpen,
  onClose,
  clients,
  systemSettings,
  language,
  onChangeLanguage,
  onLoginClient,
  onOpenClientSignup,
}) => {
  const [whatsapp, setWhatsapp] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submittedShortUnregistered, setSubmittedShortUnregistered] = useState(false);

  useEffect(() => {
    setError('');
    setSubmittedShortUnregistered(false);
  }, [isOpen]);

  const waDigits = useMemo(() => normalizeWhatsAppDigits(whatsapp), [whatsapp]);

  const matchedClientAnyStatus = useMemo(() => {
    if (!waDigits) return null;
    return clients.find((c) => normalizeWhatsAppDigits(c.noWa) === waDigits) ?? null;
  }, [clients, waDigits]);

  const isPhoneUnregistered =
    (waDigits.length >= 8 && !matchedClientAnyStatus) ||
    (submittedShortUnregistered && !matchedClientAnyStatus);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!waDigits) {
      setError(t(language, 'requiredError'));
      return;
    }

    if (!matchedClientAnyStatus) {
      setSubmittedShortUnregistered(true);
      return;
    }

    if (matchedClientAnyStatus.statusAkun !== 'Aktif') {
      setError(
        language === 'id'
          ? 'Akun client sedang nonaktif.'
          : 'Client account is currently inactive.'
      );
      return;
    }

    const passTrim = password.trim();
    if (!passTrim || matchedClientAnyStatus.passwordPin !== passTrim) {
      setError(
        language === 'id'
          ? 'Nomor dan password tidak cocok.'
          : 'Number and password do not match.'
      );
      return;
    }

    onLoginClient(matchedClientAnyStatus);
  };

  return (
    <ModalPopup isOpen={isOpen} onClose={onClose} maxWidthClass="max-w-md">
      <div className="space-y-5">
        {/* Popup Header: Company Info & Language Toggle (Click outside to close) */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <SafeImage
              src={systemSettings.logoPerusahaan}
              alt={systemSettings.namaPerusahaan}
              className="w-11 h-11 rounded-xl object-cover border border-[#DCE6DF] shrink-0"
            />
            <div className="min-w-0">
              <h2 className="font-display text-base sm:text-lg font-bold text-[#0F2418] truncate">
                {t(language, 'clientLoginTitle')}
              </h2>
              <p className="text-xs text-[#4A6355] truncate">{systemSettings.namaPerusahaan}</p>
            </div>
          </div>

          <div className="inline-flex items-center gap-0.5 bg-[#F7FAF8] border border-[#DCE6DF] rounded-xl p-1 shrink-0">
            <Globe className="w-3.5 h-3.5 text-[#5D7567] ml-1" />
            <button
              type="button"
              onClick={() => onChangeLanguage('id')}
              className={`px-2 py-1 text-xs font-semibold rounded-lg ${
                language === 'id' ? 'bg-[#15803D] text-white' : 'text-[#4A6355]'
              }`}
            >
              ID
            </button>
            <button
              type="button"
              onClick={() => onChangeLanguage('en')}
              className={`px-2 py-1 text-xs font-semibold rounded-lg ${
                language === 'en' ? 'bg-[#15803D] text-white' : 'text-[#4A6355]'
              }`}
            >
              EN
            </button>
          </div>
        </div>

        <form onSubmit={handleLogin} className="space-y-3.5">
          <div>
            <label className="block text-xs font-medium text-[#4A6355] mb-1">
              WhatsApp
            </label>
            <input
              type="tel"
              value={whatsapp}
              onChange={(e) => {
                setWhatsapp(e.target.value);
                setError('');
                setSubmittedShortUnregistered(false);
              }}
              placeholder="081234567890"
              className="w-full h-11 px-3.5 rounded-xl border border-[#DCE6DF] text-sm font-mono-num focus:outline-none focus:border-[#15803D]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#4A6355] mb-1">
              Password
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                setError('');
              }}
              placeholder="••••••"
              className="w-full h-11 px-3.5 rounded-xl border border-[#DCE6DF] text-sm font-mono-num focus:outline-none focus:border-[#15803D]"
            />
          </div>

          {error && (
            <p className="text-xs font-medium text-[#DC2626] bg-red-50 border border-red-200 rounded-xl px-3 py-2">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={isPhoneUnregistered}
            className={`w-full h-11 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 transition-colors ${
              isPhoneUnregistered
                ? 'bg-[#DCE6DF] text-[#5D7567] cursor-not-allowed'
                : 'bg-[#15803D] hover:bg-[#166534] text-white'
            }`}
          >
            <span>Login</span>
            <ArrowRight className="w-4 h-4" />
          </button>

          {isPhoneUnregistered && (
            <p className="text-xs font-medium text-[#DC2626] bg-red-50 border border-red-200 rounded-xl px-3 py-2.5 leading-relaxed">
              {language === 'id'
                ? 'Nomor belum terdaftar, lakukan pendaftaran sekarang. '
                : 'Number is not registered, please register now. '}
              <button
                type="button"
                onClick={onOpenClientSignup}
                className="font-bold text-[#15803D] underline underline-offset-2 hover:text-[#166534]"
              >
                {language === 'id' ? 'Daftar sekarang' : 'Register now'}
              </button>
            </p>
          )}

          {/* Quick Demo Client Access */}
          <div className="pt-3 border-t border-[#EBF2ED]">
            <div className="flex items-center gap-1.5 text-xs font-medium text-[#4A6355] mb-2">
              <Sprout className="w-4 h-4 text-[#15803D]" />
              <span>{language === 'id' ? 'Akses Cepat Client' : 'Quick Client Access'}</span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {clients
                .filter((c) => c.statusAkun === 'Aktif')
                .slice(0, 2)
                .map((c) => (
                  <button
                    key={c.clientId}
                    type="button"
                    onClick={() => onLoginClient(c)}
                    className="min-h-[44px] px-3 py-2 rounded-xl border border-[#DCE6DF] bg-[#F7FAF8] hover:border-[#15803D] hover:bg-[#EAF5EE] text-left transition-colors"
                  >
                    <div className="text-xs font-bold text-[#0F2418] truncate">{c.namaClient}</div>
                    <div className="text-[11px] font-mono-num text-[#5D7567] truncate">
                      {c.noWa}
                    </div>
                  </button>
                ))}
            </div>
          </div>
        </form>
      </div>
    </ModalPopup>
  );
};
