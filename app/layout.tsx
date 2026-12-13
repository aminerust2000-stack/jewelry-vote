import "@fontsource-variable/dm-sans";
import "@fontsource/cormorant-garamond/600.css";
import "@fontsource/cormorant-garamond/500-italic.css";
import "./globals.css";
import "./poll.css";
import "./game.css";

export const metadata = {
  title: "Mainpunkt | Jewelry Vote",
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
