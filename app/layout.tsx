import type { Metadata } from "next";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import "./globals.css";
import { restoreThemeScript } from "./theme";

export const metadata: Metadata = {
  title: "Dotform — QR Design Studio",
  description: "Design QR codes that are as unique as what they connect. Beautifully crafted, effortlessly scanned, and entirely yours.",
  icons: { icon: "/dotform.svg" },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${GeistSans.variable} ${GeistMono.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: restoreThemeScript }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
