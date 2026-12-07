import type { Metadata } from 'next';
import './globals.css';
import { ToastProvider } from '@/components/ToastProvider';

export const metadata: Metadata = {
  title: 'LMR Property Developers — Real Estate Telecalling & Lead CRM',
  description:
    'Full-stack Real Estate CRM with Admin Control, CSV Lead Import, Telecaller Workspace, Follow-ups, and MySQL Prisma persistence.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen flex flex-col antialiased selection:bg-indigo-100 selection:text-indigo-900">
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
