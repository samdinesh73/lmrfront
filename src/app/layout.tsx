import type { Metadata } from 'next';
import './globals.css';
import { ToastProvider } from '@/components/ToastProvider';

export const metadata: Metadata = {
  title: 'LMR Property Developers — Lead & Telecalling Operations',
  description:
    'Lead management, CSV ingestion, telecaller follow-ups, and call recording operations for LMR Property Developers.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen flex flex-col antialiased bg-[#f6f7f9] text-[#111827] selection:bg-[#08306e]/10 selection:text-[#08306e]">
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
