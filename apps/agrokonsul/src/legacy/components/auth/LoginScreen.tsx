import React, { useEffect, useState } from 'react';
import { ArrowRight, Globe, ShieldCheck } from 'lucide-react';
import { ALL_ADMIN_MENUS } from '../../data/seedData';
import { t } from '../../i18n/translations';
import { Language, SystemSettings, UserAccount } from '../../types/agro';
import { ModalPopup, SafeImage } from '../ui/Controls';

interface LoginScreenProps {
  isOpen: boolean;
  onClose: () => void;
  users: UserAccount[];
  systemSettings: SystemSettings;
  language: Language;
  onChangeLanguage: (lang: Language) => void;
  onLogin: (user: UserAccount) => void;
  onRegisterUser: (user: UserAccount) => void;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({
  isOpen,
  onClose,
  users,
  systemSettings,
  language,
  onChangeLanguage,
  onLogin,
  onRegisterUser,
}) => {
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [identifier, setIdentifier] = useState('');
  const [secret, setSecret] = useState('');
  const [error, setError] = useState('');

  // Sign up fields (registers new Admin account)
  const [nama, setNama] = useState('');
  const [email, setEmail] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [pin, setPin] = useState('123456');

  useEffect(() => {
    if (!isOpen) {
      setError('');
    }
  }, [isOpen]);

  const handleSubmitSignIn = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const idTrim = identifier.trim().toLowerCase();
    const secTrim = secret.trim();

    if (!idTrim || !secTrim) {
      setError(t(language, 'requiredError'));
      return;
    }

    const found = users.find(
      (u) =>
        u.statusAktif &&
        (u.username.toLowerCase() === idTrim || u.email.toLowerCase() === idTrim) &&
        (u.password === secTrim || u.pin === secTrim)
    );

    if (!found) {
      setError(
        language === 'id'
          ? 'Username/email atau password/PIN tidak cocok.'
          : 'Invalid username/email or password/PIN.'
      );
      return;
    }

    onLogin(found);
  };

  const handleSubmitSignUp = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!nama.trim() || !username.trim() || !password.trim()) {
      setError(t(language, 'requiredError'));
      return;
    }
    if (users.some((u) => u.username.toLowerCase() === username.trim().toLowerCase())) {
      setError(language === 'id' ? 'Username sudah digunakan.' : 'Username already exists.');
      return;
    }
    const newUser: UserAccount = {
      id: `USR-${String(users.length + 1).padStart(3, '0')}`,
      fotoProfil: '/src/assets/images/avatar_consultant_1796910868696.jpg',
      nama: nama.trim(),
      whatsapp: whatsapp.trim() || '-',
      email: email.trim() || `${username.trim()}@farmwithfirman.id`,
      username: username.trim(),
      password: password.trim(),
      pin: pin.trim() || '123456',
      role: 'admin',
      izinMenu: ALL_ADMIN_MENUS,
      statusAktif: true,
    };
    onRegisterUser(newUser);
  };

  return (
    <ModalPopup isOpen={isOpen} onClose={onClose} maxWidthClass="max-w-md">
      <div className="space-y-5">
        {/* Popup Header: Company Info & Language Toggle (No Close button per spec; click outside closes) */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <SafeImage
              src={systemSettings.logoPerusahaan}
              alt={systemSettings.namaPerusahaan}
              className="w-11 h-11 rounded-xl object-cover border border-[#DCE6DF] shrink-0"
            />
            <div className="min-w-0">
              <h2 className="font-display text-base sm:text-lg font-bold text-[#0F2418] truncate">
                {mode === 'signin' ? t(language, 'adminLoginTitle') : t(language, 'adminSignupTitle')}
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

        {/* Segmented Sign In / Sign Up Switch */}
        <div className="grid grid-cols-2 p-1 rounded-xl bg-[#F0F5F1] border border-[#DCE6DF]">
          <button
            type="button"
            onClick={() => {
              setMode('signin');
              setError('');
            }}
            className={`h-9 text-xs font-semibold rounded-lg transition-colors ${
              mode === 'signin' ? 'bg-white text-[#15803D] shadow-sm' : 'text-[#4A6355]'
            }`}
          >
            {t(language, 'tabSignIn')}
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('signup');
              setError('');
            }}
            className={`h-9 text-xs font-semibold rounded-lg transition-colors ${
              mode === 'signup' ? 'bg-white text-[#15803D] shadow-sm' : 'text-[#4A6355]'
            }`}
          >
            {t(language, 'tabSignUp')}
          </button>
        </div>

        {mode === 'signin' ? (
          <>
            <form onSubmit={handleSubmitSignIn} className="space-y-3.5">
              <div>
                <label className="block text-xs font-medium text-[#4A6355] mb-1">
                  {t(language, 'usernameOrEmail')}
                </label>
                <input
                  type="text"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="owner / manager / admin"
                  className="w-full h-11 px-3.5 rounded-xl border border-[#DCE6DF] bg-white text-sm text-[#0F2418] focus:outline-none focus:border-[#15803D]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#4A6355] mb-1">
                  {t(language, 'passwordLabel')} / {t(language, 'pinLabel')}
                </label>
                <input
                  type="password"
                  value={secret}
                  onChange={(e) => setSecret(e.target.value)}
                  placeholder="••••••"
                  className="w-full h-11 px-3.5 rounded-xl border border-[#DCE6DF] bg-white text-sm text-[#0F2418] focus:outline-none focus:border-[#15803D]"
                />
              </div>

              {error && (
                <p className="text-xs font-medium text-[#DC2626] bg-red-50 border border-red-200 rounded-xl px-3 py-2">
                  {error}
                </p>
              )}

              <button
                type="submit"
                className="w-full h-11 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
              >
                <span>{t(language, 'signIn')}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>

            {/* Quick Role Access */}
            <div className="pt-4 border-t border-[#EBF2ED]">
              <div className="flex items-center gap-1.5 text-xs font-medium text-[#4A6355] mb-2.5">
                <ShieldCheck className="w-4 h-4 text-[#15803D]" />
                <span>{t(language, 'quickDemoAccess')}</span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {users
                  .filter((u) => u.statusAktif)
                  .slice(0, 3)
                  .map((u) => (
                    <button
                      key={u.id}
                      type="button"
                      onClick={() => onLogin(u)}
                      className="min-h-[44px] px-2.5 py-2 rounded-xl border border-[#DCE6DF] bg-[#F7FAF8] hover:border-[#15803D] hover:bg-[#EAF5EE] text-left transition-colors"
                    >
                      <div className="text-xs font-bold text-[#0F2418] capitalize truncate">
                        {u.role}
                      </div>
                      <div className="text-[11px] text-[#5D7567] truncate">{u.nama}</div>
                    </button>
                  ))}
              </div>
            </div>
          </>
        ) : (
          <form onSubmit={handleSubmitSignUp} className="space-y-3">
            <div>
              <label className="block text-xs font-medium text-[#4A6355] mb-1">Nama *</label>
              <input
                type="text"
                value={nama}
                onChange={(e) => setNama(e.target.value)}
                className="w-full h-11 px-3 rounded-xl border border-[#DCE6DF] text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#4A6355] mb-1">Username *</label>
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full h-11 px-3 rounded-xl border border-[#DCE6DF] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#4A6355] mb-1">WhatsApp</label>
                <input
                  type="text"
                  value={whatsapp}
                  onChange={(e) => setWhatsapp(e.target.value)}
                  className="w-full h-11 px-3 rounded-xl border border-[#DCE6DF] text-sm font-mono-num"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4A6355] mb-1">Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full h-11 px-3 rounded-xl border border-[#DCE6DF] text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#4A6355] mb-1">Password *</label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full h-11 px-3 rounded-xl border border-[#DCE6DF] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#4A6355] mb-1">PIN (6 Digit)</label>
                <input
                  type="password"
                  maxLength={6}
                  value={pin}
                  onChange={(e) => setPin(e.target.value)}
                  className="w-full h-11 px-3 rounded-xl border border-[#DCE6DF] text-sm font-mono-num"
                />
              </div>
            </div>

            {error && <p className="text-xs text-[#DC2626]">{error}</p>}

            <button
              type="submit"
              className="w-full h-11 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-sm font-semibold"
            >
              {t(language, 'tabSignUp')}
            </button>
          </form>
        )}
      </div>
    </ModalPopup>
  );
};
