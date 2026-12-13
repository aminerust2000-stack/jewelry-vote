import "@fontsource-variable/figtree";
import "@fontsource/barlow-condensed/800-italic.css";
import "@fontsource/barlow-condensed/900-italic.css";
import "./globals.css";

import "./game.css";

export const metadata = {
  title: "Mainpunkt | Jewel Battle",
  description:
    "Choose your favorite jewelry from Mainpunkt’s women’s collection.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
