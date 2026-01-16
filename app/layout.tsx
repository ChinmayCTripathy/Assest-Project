import type { Metadata } from "next";
import "./globals.css";
import { Manrope } from "next/font/google";

import Link from "next/link";
import assetLogo from "./components/asset_logo.jpeg";

const manrope = Manrope({ subsets: ["latin"], display: "swap", weight: ["400", "500", "600", "700"] });

export const metadata: Metadata = {
  title: "AI-Enabled Asset Management System",
  description: "AI and RAG powered asset management demo for OSMCL",
  icons: {
    icon: assetLogo.src,
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={manrope.className}>{children}</body>
    </html>
  );
}
