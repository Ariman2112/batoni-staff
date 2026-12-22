import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Batoni Staff",
  description: "База знаний для сотрудников",
  manifest: "/manifest.json",
  themeColor: "#1E2A44",
  appleWebApp: {
    capable: true,
    title: "Batoni",
    statusBarStyle: "black-translucent",
  },
  icons: {
    icon: "/icons/icon-192.png",
    apple: "/icons/icon-192.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ru">
      <body>{children}</body>
    </html>
  );
}
