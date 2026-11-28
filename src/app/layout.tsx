import type { Metadata, Viewport } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import Navbar from "@/components/Navbar";
import ServiceWorkerRegistrar from "@/components/ServiceWorkerRegistrar";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Emergency Medical Vault",
    template: "%s · Emergency Medical Vault",
  },
  description:
    "Zero-knowledge, offline-first emergency medical records. Encrypted on your device, unlockable only by an authorized responder key.",
  applicationName: "Emergency Medical Vault",
  manifest: "/manifest.json",
  themeColor: "#dc2626",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "MedVault",
  },
  icons: {
    icon: "/icons/icon-192.png",
    apple: "/icons/icon-192.png",
  },
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`dark ${inter.variable} ${jetbrainsMono.variable}`}
      suppressHydrationWarning
    >
      <body className="min-h-dvh bg-ink-950 text-ink-100 antialiased font-sans">
        {/* Ambient background layers */}
        <div className="pointer-events-none fixed inset-0 -z-10">
          <div className="absolute inset-0 bg-grid-pattern bg-grid opacity-[0.4]" />
          <div className="absolute inset-x-0 top-0 h-[60vh] bg-emergency-gradient" />
        </div>

        <Navbar />
        <main className="mx-auto w-full max-w-3xl px-4 pb-24 pt-4 sm:px-6">
          {children}
        </main>

        <ServiceWorkerRegistrar />
      </body>
    </html>
  );
}