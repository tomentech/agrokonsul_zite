import { useEffect } from 'react';
import { loginWithRedirect, logout } from 'zitejs/auth';
import type { Session } from '../../../lib/session';

interface Props {
  open: boolean;
  kind: 'client' | 'admin';
  session: Session;
  redirectUrl: string;
  onClose: () => void;
}

/** Replaces the old local password screens: sends guests to Zite sign-in, explains when an email isn't registered. */
export function AuthNotice({ open, kind, session, redirectUrl, onClose }: Props) {
  const isGuest = session.kind === 'guest';
  useEffect(() => {
    if (open && isGuest) loginWithRedirect({ redirectUrl });
  }, [open, isGuest, redirectUrl]);

  if (!open) return null;
  const email = session.kind === 'guest' ? '' : session.email;
  const title = isGuest
    ? 'Mengalihkan ke halaman masuk…'
    : kind === 'admin'
      ? 'Akun ini belum memiliki akses back office'
      : 'Email ini belum terdaftar sebagai klien';
  const body = isGuest
    ? 'Masuk dengan kode yang dikirim ke email Anda.'
    : kind === 'admin'
      ? `Anda masuk sebagai ${email}. Minta owner menambahkan email ini di menu Pengaturan › Hak Akses.`
      : `Anda masuk sebagai ${email}. Hubungi admin AgroKonsul agar email ini dicatat di data klien.`;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-[#0F2418]/50 p-4">
      <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl">
        <h2 className="text-lg font-bold text-[#0F2418]">{title}</h2>
        <p className="mt-2 text-sm text-[#0F2418]/70">{body}</p>
        {!isGuest && (
          <div className="mt-5 flex flex-wrap gap-2">
            <button
              onClick={() => logout({ returnTo: redirectUrl })}
              className="rounded-xl bg-[#15803D] px-4 py-2 text-sm font-semibold text-white"
            >
              Ganti akun
            </button>
            <button onClick={onClose} className="rounded-xl border border-[#0F2418]/15 px-4 py-2 text-sm font-semibold">
              Tutup
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
