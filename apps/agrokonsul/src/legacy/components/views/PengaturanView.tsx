import React, { useEffect, useState } from 'react';
import { Lock, Plus, ShieldAlert } from 'lucide-react';
import { ALL_ADMIN_MENUS, ALL_MANAGER_OWNER_MENUS, DEFAULT_WEBSITE_PAGES } from '../../data/seedData';
import { MENU_LABELS, t } from '../../i18n/translations';
import { Language, MenuKey, SystemSettings, UserAccount, UserRole, WebsitePageConfig } from '../../types/agro';
import { AddressListEditor } from '../ui/AddressListEditor';
import { ModalPopup, SafeImage } from '../ui/Controls';

interface PengaturanViewProps {
  mode: 'pengaturan_akun' | 'pengaturan_bisnis' | 'pengaturan_sistem' | 'pengaturan_akses';
  currentUser: UserAccount;
  users: UserAccount[];
  systemSettings: SystemSettings;
  language: Language;
  onUpdateAccount: (user: UserAccount) => void;
  onUpdateSystem: (settings: SystemSettings) => void;
  onSaveUser: (user: UserAccount, isNew: boolean) => void;
  onDeleteUser: (userId: string) => void;
}

export const PengaturanView: React.FC<PengaturanViewProps> = ({
  mode,
  currentUser,
  users,
  systemSettings,
  language,
  onUpdateAccount,
  onUpdateSystem,
  onSaveUser,
  onDeleteUser,
}) => {
  const isManagerOrOwner = currentUser.role === 'manager' || currentUser.role === 'owner';

  const [accountDraft, setAccountDraft] = useState<UserAccount>({ ...currentUser });
  const [systemDraft, setSystemDraft] = useState<SystemSettings>({ ...systemSettings });

  useEffect(() => {
    setAccountDraft({ ...currentUser });
  }, [currentUser]);

  useEffect(() => {
    setSystemDraft({ ...systemSettings });
  }, [systemSettings]);
  const [editingUser, setEditingUser] = useState<{ item: UserAccount; isNew: boolean } | null>(null);
  const [savedNotice, setSavedNotice] = useState('');

  const showSaved = (msg: string) => {
    setSavedNotice(msg);
    setTimeout(() => setSavedNotice(''), 2000);
  };

  const handleImageFile = (file: File | undefined, cb: (dataUrl: string) => void) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') cb(reader.result);
    };
    reader.readAsDataURL(file);
  };

  if (
    (mode === 'pengaturan_bisnis' ||
      mode === 'pengaturan_sistem' ||
      mode === 'pengaturan_akses') &&
    !isManagerOrOwner
  ) {
    return (
      <div className="bg-white border border-[#DCE6DF] rounded-2xl p-6 max-w-lg mx-auto text-center space-y-2">
        <ShieldAlert className="w-8 h-8 text-[#DC2626] mx-auto" />
        <h2 className="font-display text-lg font-bold text-[#0F2418]">
          {MENU_LABELS[mode][language]}
        </h2>
        <p className="text-sm text-[#4A6355]">{t(language, 'restrictedNotice')}</p>
      </div>
    );
  }

  // Sub-menu Akun
  if (mode === 'pengaturan_akun') {
    return (
      <div className="w-full space-y-4">
        <h1 className="font-display text-xl sm:text-2xl font-bold text-[#0F2418]">
          {MENU_LABELS.pengaturan_akun[language]}
        </h1>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            onUpdateAccount(accountDraft);
            showSaved(t(language, 'savedSuccess'));
          }}
          className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start"
        >
          {/* Left Small Column: Foto Profil */}
          <div className="md:col-span-4 lg:col-span-3 bg-white border border-[#DCE6DF] rounded-2xl p-5 flex flex-col items-center text-center space-y-3">
            <SafeImage
              src={accountDraft.fotoProfil}
              alt={accountDraft.nama}
              className="w-28 h-28 rounded-full object-cover border-2 border-[#DCE6DF] shrink-0"
            />
            <div className="space-y-0.5 min-w-0 w-full">
              <p className="font-display text-sm font-bold text-[#0F2418] truncate">
                {accountDraft.nama || accountDraft.username}
              </p>
              <p className="text-xs text-[#5D7567] capitalize">
                {accountDraft.id} · {accountDraft.role}
              </p>
            </div>
            <label className="inline-flex min-h-[40px] px-4 rounded-xl bg-[#EAF5EE] hover:bg-[#DCF0E3] text-[#15803D] text-xs font-semibold items-center justify-center cursor-pointer transition-colors">
              {language === 'id' ? 'Ganti Foto Profil' : 'Change Profile Photo'}
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) =>
                  handleImageFile(e.target.files?.[0], (url) =>
                    setAccountDraft({ ...accountDraft, fotoProfil: url })
                  )
                }
              />
            </label>
          </div>

          {/* Right Large Column: Identitas, Kredensial & Alamat */}
          <div className="md:col-span-8 lg:col-span-9 bg-white border border-[#DCE6DF] rounded-2xl p-5 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#4A6355] mb-1">
                  {language === 'id' ? 'Nama' : 'Name'}
                </label>
                <input
                  type="text"
                  value={accountDraft.nama}
                  onChange={(e) => setAccountDraft({ ...accountDraft, nama: e.target.value })}
                  className="w-full h-11 px-3 rounded-xl border border-[#DCE6DF] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#4A6355] mb-1">WhatsApp</label>
                <input
                  type="text"
                  value={accountDraft.whatsapp}
                  onChange={(e) => setAccountDraft({ ...accountDraft, whatsapp: e.target.value })}
                  className="w-full h-11 px-3 rounded-xl border border-[#DCE6DF] text-sm font-mono-num"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#4A6355] mb-1">Email</label>
                <input
                  type="email"
                  value={accountDraft.email}
                  onChange={(e) => setAccountDraft({ ...accountDraft, email: e.target.value })}
                  className="w-full h-11 px-3 rounded-xl border border-[#DCE6DF] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#4A6355] mb-1">Username</label>
                <input
                  type="text"
                  value={accountDraft.username}
                  onChange={(e) => setAccountDraft({ ...accountDraft, username: e.target.value })}
                  className="w-full h-11 px-3 rounded-xl border border-[#DCE6DF] text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#4A6355] mb-1">Password</label>
                <input
                  type="password"
                  value={accountDraft.password}
                  onChange={(e) => setAccountDraft({ ...accountDraft, password: e.target.value })}
                  className="w-full h-11 px-3 rounded-xl border border-[#DCE6DF] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#4A6355] mb-1">PIN (6 Digit)</label>
                <input
                  type="password"
                  maxLength={6}
                  value={accountDraft.pin}
                  onChange={(e) => setAccountDraft({ ...accountDraft, pin: e.target.value })}
                  className="w-full h-11 px-3 rounded-xl border border-[#DCE6DF] text-sm font-mono-num"
                />
              </div>
            </div>

            <AddressListEditor
              addresses={accountDraft.daftarAlamat ?? []}
              onChange={(nextAddresses) =>
                setAccountDraft({ ...accountDraft, daftarAlamat: nextAddresses })
              }
              language={language}
            />

            {savedNotice && <p className="text-xs font-semibold text-[#15803D]">{savedNotice}</p>}

            <button
              type="submit"
              className="w-full h-11 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-sm font-semibold"
            >
              {t(language, 'save')}
            </button>
          </div>
        </form>
      </div>
    );
  }

  // Sub-menu Bisnis / Perusahaan (Manager & Owner only)
  if (mode === 'pengaturan_bisnis') {
    return (
      <div className="w-full space-y-4">
        <h1 className="font-display text-xl sm:text-2xl font-bold text-[#0F2418]">
          {MENU_LABELS.pengaturan_bisnis[language]}
        </h1>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            const updated: SystemSettings = {
              ...systemSettings,
              idPerusahaan: systemDraft.idPerusahaan.trim() || 'PRSH-001',
              logoPerusahaan: systemDraft.logoPerusahaan,
              namaPerusahaan: systemDraft.namaPerusahaan.trim() || systemSettings.namaPerusahaan,
              whatsapp: systemDraft.whatsapp.trim(),
              email: systemDraft.email.trim(),
              alamat: systemDraft.alamat.trim(),
            };
            setSystemDraft(updated);
            onUpdateSystem(updated);
            showSaved(t(language, 'savedSuccess'));
          }}
          className="bg-white border border-[#DCE6DF] rounded-2xl p-5 space-y-4"
        >
          <div className="flex items-center gap-4">
            <SafeImage
              src={systemDraft.logoPerusahaan}
              alt={systemDraft.namaPerusahaan}
              className="w-16 h-16 rounded-xl object-cover border border-[#DCE6DF] shrink-0"
            />
            <div className="space-y-1.5">
              <label className="inline-flex min-h-[40px] px-3.5 rounded-xl bg-[#EAF5EE] text-[#15803D] text-xs font-semibold items-center cursor-pointer">
                {language === 'id' ? 'Upload Logo Perusahaan' : 'Upload Company Logo'}
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) =>
                    handleImageFile(e.target.files?.[0], (url) =>
                      setSystemDraft({ ...systemDraft, logoPerusahaan: url })
                    )
                  }
                />
              </label>
              <p className="text-xs text-[#5D7567]">
                {language === 'id'
                  ? 'Tampil di header & kop dokumen.'
                  : 'Displayed in header & document letterheads.'}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
            <div className="sm:col-span-4">
              <label className="block text-xs font-medium text-[#4A6355] mb-1">
                {language === 'id' ? 'ID Perusahaan' : 'Company ID'}
              </label>
              <input
                type="text"
                value={systemDraft.idPerusahaan}
                onChange={(e) =>
                  setSystemDraft({ ...systemDraft, idPerusahaan: e.target.value })
                }
                placeholder="PRSH-001"
                className="w-full h-11 px-3 rounded-xl border border-[#DCE6DF] text-sm font-mono-num"
              />
            </div>
            <div className="sm:col-span-8">
              <label className="block text-xs font-medium text-[#4A6355] mb-1">
                {language === 'id' ? 'Nama Perusahaan' : 'Company Name'}
              </label>
              <input
                type="text"
                value={systemDraft.namaPerusahaan}
                onChange={(e) =>
                  setSystemDraft({ ...systemDraft, namaPerusahaan: e.target.value })
                }
                className="w-full h-11 px-3 rounded-xl border border-[#DCE6DF] text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#4A6355] mb-1">WhatsApp</label>
              <input
                type="text"
                value={systemDraft.whatsapp}
                onChange={(e) => setSystemDraft({ ...systemDraft, whatsapp: e.target.value })}
                className="w-full h-11 px-3 rounded-xl border border-[#DCE6DF] text-sm font-mono-num"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4A6355] mb-1">Email</label>
              <input
                type="email"
                value={systemDraft.email}
                onChange={(e) => setSystemDraft({ ...systemDraft, email: e.target.value })}
                className="w-full h-11 px-3 rounded-xl border border-[#DCE6DF] text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#4A6355] mb-1">
              {language === 'id' ? 'Alamat' : 'Address'}
            </label>
            <input
              type="text"
              value={systemDraft.alamat}
              onChange={(e) => setSystemDraft({ ...systemDraft, alamat: e.target.value })}
              className="w-full h-11 px-3 rounded-xl border border-[#DCE6DF] text-sm"
            />
          </div>

          {savedNotice && <p className="text-xs font-semibold text-[#15803D]">{savedNotice}</p>}

          <button
            type="submit"
            className="w-full h-11 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-sm font-semibold"
          >
            {t(language, 'save')}
          </button>
        </form>
      </div>
    );
  }

  // Sub-menu Sistem (Manager & Owner only)
  if (mode === 'pengaturan_sistem') {
    const pagesList: WebsitePageConfig[] =
      systemDraft.websitePages && systemDraft.websitePages.length > 0
        ? systemDraft.websitePages
        : DEFAULT_WEBSITE_PAGES;

    const updatePageField = (
      index: number,
      field: 'path' | 'labelId' | 'labelEn',
      val: string
    ) => {
      const next = pagesList.map((p, idx) => (idx === index ? { ...p, [field]: val } : p));
      setSystemDraft({ ...systemDraft, websitePages: next });
    };

    const normalizePagePath = (raw: string): string => {
      const trimmed = raw.trim().toLowerCase().replace(/\s+/g, '-');
      if (!trimmed || trimmed === '/') return '/';
      const stripped = trimmed.replace(/^\/+|\/+$/g, '');
      return stripped ? `/${stripped}` : '/';
    };

    return (
      <div className="w-full space-y-4">
        <h1 className="font-display text-xl sm:text-2xl font-bold text-[#0F2418]">
          {MENU_LABELS.pengaturan_sistem[language]}
        </h1>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            const normalized: SystemSettings = {
              ...systemSettings,
              bahasa: systemDraft.bahasa,
              websitePages: pagesList.map((p) => ({
                ...p,
                path: normalizePagePath(p.path),
                labelId: p.labelId.trim() || p.key,
                labelEn: p.labelEn.trim() || p.key,
              })),
            };
            setSystemDraft(normalized);
            onUpdateSystem(normalized);
            showSaved(t(language, 'savedSuccess'));
          }}
          className="bg-white border border-[#DCE6DF] rounded-2xl p-5 space-y-4"
        >
          <div>
            <label className="block text-xs font-medium text-[#4A6355] mb-1">
              {t(language, 'language')}
            </label>
            <select
              value={systemDraft.bahasa}
              onChange={(e) =>
                setSystemDraft({ ...systemDraft, bahasa: e.target.value as Language })
              }
              className="w-full h-11 px-3 rounded-xl border border-[#DCE6DF] text-sm bg-white"
            >
              <option value="id">{t(language, 'indonesian')}</option>
              <option value="en">{t(language, 'english')}</option>
            </select>
          </div>

          <div className="pt-3 border-t border-[#EBF2ED] space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-sm font-bold text-[#0F2418]">
                {language === 'id' ? 'Pengaturan Path Halaman Website (/)' : 'Website Page Paths (/)'}
              </h2>
              <span className="text-[11px] text-[#5D7567]">
                {language === 'id' ? 'Contoh: /produk' : 'Example: /produk'}
              </span>
            </div>

            <div className="space-y-2">
              {pagesList.map((pg, idx) => (
                <div
                  key={pg.key}
                  className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center p-2.5 rounded-xl bg-[#F7FAF8] border border-[#DCE6DF]"
                >
                  <div className="sm:col-span-4">
                    <label className="block text-[11px] font-medium text-[#5D7567] mb-0.5">
                      URL Path
                    </label>
                    <input
                      type="text"
                      value={pg.path}
                      onChange={(e) => updatePageField(idx, 'path', e.target.value)}
                      className="w-full h-10 px-2.5 rounded-lg border border-[#DCE6DF] bg-white text-xs font-mono-num"
                    />
                  </div>
                  <div className="sm:col-span-4">
                    <label className="block text-[11px] font-medium text-[#5D7567] mb-0.5">
                      Nama (ID)
                    </label>
                    <input
                      type="text"
                      value={pg.labelId}
                      onChange={(e) => updatePageField(idx, 'labelId', e.target.value)}
                      className="w-full h-10 px-2.5 rounded-lg border border-[#DCE6DF] bg-white text-xs"
                    />
                  </div>
                  <div className="sm:col-span-4">
                    <label className="block text-[11px] font-medium text-[#5D7567] mb-0.5">
                      Name (EN)
                    </label>
                    <input
                      type="text"
                      value={pg.labelEn}
                      onChange={(e) => updatePageField(idx, 'labelEn', e.target.value)}
                      className="w-full h-10 px-2.5 rounded-lg border border-[#DCE6DF] bg-white text-xs"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {savedNotice && <p className="text-xs font-semibold text-[#15803D]">{savedNotice}</p>}

          <button
            type="submit"
            className="w-full h-11 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-sm font-semibold"
          >
            {t(language, 'save')}
          </button>
        </form>
      </div>
    );
  }

  // Sub-menu Hak Akses (Manager & Owner only)
  const menuList = ALL_MANAGER_OWNER_MENUS;

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <h1 className="font-display text-xl sm:text-2xl font-bold text-[#0F2418]">
          {MENU_LABELS.pengaturan_akses[language]}
        </h1>
        <button
          type="button"
          onClick={() =>
            setEditingUser({
              isNew: true,
              item: {
                id: `USR-${String(users.length + 1).padStart(3, '0')}`,
                fotoProfil: '/src/assets/images/avatar_consultant_1796910868696.jpg',
                nama: '',
                whatsapp: '',
                email: '',
                username: '',
                password: '123',
                pin: '123456',
                role: 'admin',
                izinMenu: ALL_ADMIN_MENUS,
                statusAktif: true,
              },
            })
          }
          className="min-h-[44px] px-4 rounded-xl bg-[#15803D] text-white text-sm font-semibold flex items-center gap-1.5"
        >
          <Plus className="w-4 h-4" />
          <span>User</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
        {users.map((u) => (
          <div
            key={u.id}
            className="bg-white border border-[#DCE6DF] rounded-2xl p-4 flex flex-col justify-between gap-3"
          >
            <div className="flex items-start gap-3">
              <SafeImage
                src={u.fotoProfil}
                alt={u.nama}
                className="w-11 h-11 rounded-full object-cover border border-[#DCE6DF] shrink-0"
              />
              <div className="min-w-0">
                <p className="text-xs font-mono-num text-[#5D7567] capitalize">
                  {u.role} · {u.username}
                </p>
                <h3 className="font-display text-base font-bold text-[#0F2418] truncate">
                  {u.nama}
                </h3>
                <p className="text-xs text-[#4A6355] truncate">{u.email}</p>
                <p className="text-xs text-[#5D7567] mt-1">
                  {u.izinMenu.length} menu aktif
                </p>
              </div>
            </div>

            <div className="pt-2.5 border-t border-[#EBF2ED] flex gap-2">
              <button
                type="button"
                onClick={() => setEditingUser({ item: { ...u }, isNew: false })}
                className="flex-1 min-h-[40px] px-3 rounded-xl bg-[#EAF5EE] text-[#15803D] text-xs font-semibold flex items-center justify-center gap-1.5"
              >
                <Lock className="w-3.5 h-3.5" />
                <span>Atur Akses</span>
              </button>
              {u.id !== currentUser.id && (
                <button
                  type="button"
                  onClick={() => onDeleteUser(u.id)}
                  className="min-h-[40px] px-3 rounded-xl text-[#DC2626] hover:bg-red-50 text-xs font-semibold"
                >
                  {t(language, 'delete')}
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Edit User & Menu Permissions Modal */}
      <ModalPopup
        isOpen={Boolean(editingUser)}
        onClose={() => setEditingUser(null)}
        title={editingUser?.isNew ? 'Tambah User & Hak Akses' : 'Edit User & Hak Akses'}
      >
        {editingUser && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!editingUser.item.nama.trim() || !editingUser.item.username.trim()) return;
              onSaveUser(editingUser.item, editingUser.isNew);
              setEditingUser(null);
            }}
            className="space-y-3"
          >
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#4A6355] mb-1">Nama *</label>
                <input
                  type="text"
                  value={editingUser.item.nama}
                  onChange={(e) =>
                    setEditingUser({
                      ...editingUser,
                      item: { ...editingUser.item, nama: e.target.value },
                    })
                  }
                  className="w-full h-11 px-3 rounded-xl border border-[#DCE6DF] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#4A6355] mb-1">Role</label>
                <select
                  value={editingUser.item.role}
                  onChange={(e) => {
                    const role = e.target.value as UserRole;
                    setEditingUser({
                      ...editingUser,
                      item: {
                        ...editingUser.item,
                        role,
                        izinMenu: role === 'admin' ? ALL_ADMIN_MENUS : ALL_MANAGER_OWNER_MENUS,
                      },
                    });
                  }}
                  className="w-full h-11 px-3 rounded-xl border border-[#DCE6DF] text-sm bg-white"
                >
                  <option value="admin">Admin</option>
                  <option value="manager">Manager</option>
                  <option value="owner">Owner</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#4A6355] mb-1">Username *</label>
                <input
                  type="text"
                  value={editingUser.item.username}
                  onChange={(e) =>
                    setEditingUser({
                      ...editingUser,
                      item: { ...editingUser.item, username: e.target.value },
                    })
                  }
                  className="w-full h-11 px-3 rounded-xl border border-[#DCE6DF] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#4A6355] mb-1">Password</label>
                <input
                  type="text"
                  value={editingUser.item.password}
                  onChange={(e) =>
                    setEditingUser({
                      ...editingUser,
                      item: { ...editingUser.item, password: e.target.value },
                    })
                  }
                  className="w-full h-11 px-3 rounded-xl border border-[#DCE6DF] text-sm"
                />
              </div>
            </div>

            <div>
              <div className="text-xs font-medium text-[#4A6355] mb-1.5">Izin Menu</div>
              <div className="grid grid-cols-2 gap-1.5 max-h-48 overflow-y-auto p-2 bg-[#F7FAF8] rounded-xl border border-[#DCE6DF]">
                {menuList.map((menuKey: MenuKey) => {
                  const lockedForAdmin =
                    editingUser.item.role === 'admin' &&
                    (menuKey === 'pengaturan_bisnis' ||
                      menuKey === 'pengaturan_sistem' ||
                      menuKey === 'pengaturan_akses');
                  const checked = !lockedForAdmin && editingUser.item.izinMenu.includes(menuKey);
                  return (
                    <label
                      key={menuKey}
                      className={`flex items-center gap-2 text-xs py-1 px-1.5 rounded ${
                        lockedForAdmin ? 'opacity-45 cursor-not-allowed' : 'cursor-pointer'
                      }`}
                    >
                      <input
                        type="checkbox"
                        disabled={lockedForAdmin}
                        checked={checked}
                        onChange={(e) => {
                          const next = e.target.checked
                            ? [...editingUser.item.izinMenu, menuKey]
                            : editingUser.item.izinMenu.filter((k) => k !== menuKey);
                          setEditingUser({
                            ...editingUser,
                            item: { ...editingUser.item, izinMenu: next },
                          });
                        }}
                        className="accent-[#15803D]"
                      />
                      <span className="truncate">{MENU_LABELS[menuKey][language]}</span>
                    </label>
                  );
                })}
              </div>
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
