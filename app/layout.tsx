import type { Metadata } from 'next';
import './globals.css';
import '@fontsource/noto-sans/400.css';
import '@fontsource/noto-sans/500.css';
import '@fontsource/noto-sans/700.css';
import { cn } from '@/lib/utils';
import { SessionProviderWrapper } from '@/components/common/SessionProviderWrapper';
import { Toaster } from 'sonner';

export const metadata: Metadata = {
  title: '밥묵자',
  description: '무스마 점심 도시락 신청',
  icons: {
    icon: '/bob2.png',
    shortcut: '/bob2.png',
    apple: '/bob2.png',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko">
      <body className={cn('antialiased', 'font-sans')}>
        <SessionProviderWrapper>{children}</SessionProviderWrapper>
        <Toaster position="bottom-right" richColors />
      </body>
    </html>
  );
}
