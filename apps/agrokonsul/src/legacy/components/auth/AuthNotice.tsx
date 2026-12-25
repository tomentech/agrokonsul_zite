import { useState, type FormEvent } from 'react';
import { Loader2, Lock, Mail, X } from 'lucide-react';
import { loginPortal, logoutPortal } from '../../../lib/agro.functions';
import type { Session } from '../../../lib/session';

interface Props {
  open: boolean;
  kind: 'client' | 'admin';
  session: Session;
  onClose: () => void;
  onSignedIn: () => Promise<void> | void;
}

/** Login pop-up checked against the spreadsheet (Admin sheet for back office, Klien sheet for the client portal). */
export function AuthNotice({ open, kind, session, onClose, onSignedIn }: Props) {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  if (!open) return null;

  const wrongAccount = session.kind !== 'guest';
  const title = kind === 'admin' ? 'Masuk Back Office' : 'Masuk Portal Client';

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!identifier.trim() || !password) {
      setError('Isi email/username dan password.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      await loginPortal({ data: { mode: kind, identifier, password } });
      setPassword('');
      await onSignedIn();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal masuk.');
    } finally {
      setBusy(false);
    }
  };

  const switchAccount = async () => {
    setBusy(true);
    await logoutPortal();
    await onSignedIn();
    setBusy(false);
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-[#0F2418]/55 p-4 backdrop-blur-sm">
      <div className="relative w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl">
        <button onClick={onClose} aria-label="Tutup" className="absolute right-4 top-4 text-[#0F2418]/50 hover:text-[#0F2418]">
          <X className="h-5 w-5" />
        </button>
        <div className="mb-1 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#EAF5EE] text-[#15803D]">
          <Lock className="h-5 w-5" />
        </div>
        <h2 className="mt-2 text-lg font-bold text-[#0F2418]">{title}</h2>

        {wrongAccount ? (
          <>
            <p className="mt-2 text-sm text-[#0F2418]/70">
              Anda sedang masuk sebagai {session.email}, yang tidak memiliki akses ke{' '}
              {kind === 'admin' ? 'back office' : 'portal client'}.
            </p>
            <button
              onClick={switchAccount}
              disabled={busy}
              className="mt-5 w-full rounded-xl bg-[#15803D] px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60"
            >
              Keluar & ganti akun
            </button>
          </>
        ) : (
          <form onSubmit={submit} className="mt-4 space-y-3">
            <label className="block">
              <span className="text-xs font-semibold text-[#0F2418]/70">Email atau username</span>
              <div className="mt-1 flex items-center gap-2 rounded-xl border border-[#DCE6DF] px-3 focus-within:border-[#15803D]">
                <Mail className="h-4 w-4 text-[#0F2418]/40" />
                <input
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  autoComplete="username"
                  autoFocus
                  className="min-w-0 flex-1 bg-transparent py-2.5 text-sm outline-none"
                />
              </div>
            </label>
            <label className="block">
              <span className="text-xs font-semibold text-[#0F2418]/70">Password</span>
              <div className="mt-1 flex items-center gap-2 rounded-xl border border-[#DCE6DF] px-3 focus-within:border-[#15803D]">
                <Lock className="h-4 w-4 text-[#0F2418]/40" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                  className="min-w-0 flex-1 bg-transparent py-2.5 text-sm outline-none"
                />
              </div>
            </label>
            {error && <p className="text-xs font-medium text-red-700">{error}</p>}
            <button
              type="submit"
              disabled={busy}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#15803D] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#166534] disabled:opacity-60"
            >
              {busy && <Loader2 className="h-4 w-4 animate-spin" />}
              Masuk
            </button>
            <p className="text-center text-[11px] text-[#0F2418]/50">
              Akun dibuat oleh {kind === 'admin' ? 'owner' : 'admin'} AgroKonsul. Lupa password? Hubungi admin.
            </p>
          </form>
        )}
      </div>
    </div>
  );
}
