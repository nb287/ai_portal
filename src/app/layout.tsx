import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'AI Portal — Служба поддержки',
  description: 'Портал IT-поддержки с AI-агентом',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ru">
      <body>{children}</body>
    </html>
  );
}
