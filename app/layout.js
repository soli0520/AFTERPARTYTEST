import './globals.css';

export const metadata = {
  title: 'After Party',
  description: '결혼식 애프터파티 — 프로필, QR 미니게임, 랭킹',
};
export const viewport = { width: 'device-width', initialScale: 1, themeColor: '#1f3d2e' };

export default function RootLayout({ children }) {
  return (
    <html lang="ko">
      <head>
        <link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/static/pretendard.min.css" />
      </head>
      <body>{children}</body>
    </html>
  );
}
