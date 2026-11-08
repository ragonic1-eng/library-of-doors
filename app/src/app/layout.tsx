import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond } from "next/font/google";
import "./globals.css";
import UiSounds from "@/components/UiSounds";
import Offline from "@/components/Offline";

// Display type for titles, cards and headings: a tall bookish serif (body and subtitles stay in Georgia, which reads
// best over moving pictures). Bundled at build time, so nothing is fetched while she plays.
const display = Cormorant_Garamond({ subsets: ["latin"], weight: ["400", "500", "600"], style: ["normal", "italic"], display: "swap", variable: "--font-display" });

export const metadata: Metadata = {
  title: "The Library of Doors",
  description: "An interactive film for Aurie.",
  manifest: "/manifest.webmanifest",
  icons: { icon: "/icon-192.png", apple: "/icon-192.png" },
  appleWebApp: { capable: true, statusBarStyle: "black-translucent", title: "Library of Doors" },
};

export const viewport: Viewport = {
  themeColor: "#050507",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  interactiveWidget: "resizes-content",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={display.variable}>
      <body><UiSounds /><Offline />{children}</body>
    </html>
  );
}
