import { createFileRoute } from '@tanstack/react-router';
import { useEffect } from 'react';
import App from '../legacy/App';

export const Route = createFileRoute('/')({
  ssr: false,
  head: () => ({
    meta: [
      { title: 'Farm with Firman — Konsultasi & Pendampingan Pertanian' },
      {
        name: 'description',
        content:
          'Pendampingan pertanian berbasis solusi dan praktik dari awal tanam hingga panen serta konsultasi pemulihan tanaman.',
      },
    ],
  }),
  component: Home,
});

function Home() {
  useEffect(() => {
    (window as unknown as { gm_authFailure?: () => void }).gm_authFailure = () => {
      window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
    };
  }, []);
  return <App />;
}
