import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Batoni Staff",
  description: "Обучение персонала",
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
