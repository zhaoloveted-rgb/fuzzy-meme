import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: '商品参数抓取器 MVP',
  description: '输入商品 URL 并提取参数信息'
};

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}
