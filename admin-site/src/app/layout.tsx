import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Jewelry Vote Admin",
  description: "Private analytics for the Mainpunkt jewelry vote game.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ar" dir="rtl">
      <body>{children}</body>
    </html>
  );
}
