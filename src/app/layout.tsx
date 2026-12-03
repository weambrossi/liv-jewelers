import type { Metadata, Viewport } from "next";
import { Bodoni_Moda, Cormorant_Garamond, Hanken_Grotesk, Inter, Josefin_Sans, Playfair_Display } from "next/font/google";
import { CartProvider } from "@/components/CartContext";
import { CartDrawer } from "@/components/CartDrawer";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import "./globals.css";

const serif = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["500"],
  style: ["normal", "italic"],
  variable: "--font-serif",
  display: "swap",
});

// Wordmark and hero display type. High-contrast at large optical sizes.
const display = Bodoni_Moda({
  subsets: ["latin"],
  weight: "variable",
  style: ["normal", "italic"],
  axes: ["opsz"],
  variable: "--font-display",
  display: "swap",
});

const sans = Hanken_Grotesk({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-sans",
  display: "swap",
});

// Homepage campaign wordmark and italics: a free stand-in for PP Editorial New.
const editorial = Playfair_Display({
  subsets: ["latin"],
  weight: ["400"],
  style: ["italic"],
  variable: "--font-editorial",
  display: "swap",
});

// Functional text on the homepage campaign hero.
const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-inter",
  display: "swap",
});

// Header navigation: geometric, Art Deco caps.
const deco = Josefin_Sans({
  subsets: ["latin"],
  weight: ["500"],
  variable: "--font-deco",
  display: "swap",
});

export const metadata: Metadata = {
  title: { default: "House of Livvy", template: "%s — House of Livvy" },
  description: "Twelve pieces of fine jewelry.",
};

export const viewport: Viewport = {
  themeColor: "#092c21",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${serif.variable} ${display.variable} ${sans.variable} ${inter.variable} ${editorial.variable} ${deco.variable}`}>
      <body>
        <noscript>
          <style>{`.reveal{opacity:1;transform:none}`}</style>
        </noscript>
        <CartProvider>
          <Header />
          <main>{children}</main>
          <Footer />
          <CartDrawer />
        </CartProvider>
      </body>
    </html>
  );
}
