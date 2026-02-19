import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "欣荣 - 租车企业智能安全运营系统",
  description: "欣荣车队管理平台 1.0",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <body className="antialiased">
        {children}
      </body>
    </html>
  );
}
