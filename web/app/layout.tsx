import type { Metadata } from "next";
import { DM_Sans, IBM_Plex_Mono } from "next/font/google";
import "./globals.css";

const dmSans = DM_Sans({
  subsets: ["latin"],
  variable: "--font-ff-sans",
  display: "swap",
});

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-ff-data",
  display: "swap",
});

export const metadata: Metadata = {
  title: "FieldFlow — Demo",
  description: "Pantallas mockeadas del MVP de FieldFlow",
  icons:{icon: "/icon-192.png", apple: "/icon-192.png"},
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es" className={`${dmSans.variable} ${ibmPlexMono.variable}`}>
      <body className="min-h-screen bg-ff-bg font-ff-sans text-ff-text antialiased">
        {children}
      </body>
    </html>
  );
}
