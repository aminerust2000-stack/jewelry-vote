import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Atelier",
  robots: { index: false, follow: false },
};

export default function AtelierLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
