import { createFileRoute } from '@tanstack/react-router';
import { useEffect } from 'react';
import App from '../legacy/App';

// The imported app does its own path-based routing (/client, /signin, /admin, /back-office/..., articles),
// so every path renders it.
export const Route = createFileRoute('/$')({
  ssr: false,
  head: () => ({
    meta: [{ title: 'Farm with Firman — Konsultasi & Pendampingan Pertanian' }],
  }),
  component: CatchAll,
});

function CatchAll() {
  useEffect(() => {
    (window as unknown as { gm_authFailure?: () => void }).gm_authFailure = () => {
      window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
    };
  }, []);
  return <App />;
}
