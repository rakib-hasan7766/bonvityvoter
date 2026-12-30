import type { Metadata, Viewport } from "next";
import dynamic from "next/dynamic";
import { PwaInstallBanner } from "@/components/PwaInstallBanner";
import { PushNotificationGate } from "@/components/PushNotificationGate";
import "./globals.css";

const PortalAiWidget = dynamic(
  () => import("@/components/PortalAiWidget").then((m) => m.PortalAiWidget),
  { ssr: false }
);

export const metadata: Metadata = {
  title: "বনভেটি ২০২৭ — মোঃ আব্দুর রউফ (বিমান)",
  description:
    "৩ নং ওয়ার্ড বনভেটি, ৫ নং খরনা ইউনিয়ন, শাজাহানপুর, বগুড়া — ইউনিয়ন পরিষদ নির্বাচন ২০২৭",
  manifest: "/manifest.webmanifest",
  icons: {
    icon: "/icon.svg",
    apple: "/icon.svg",
  },
  appleWebApp: {
    capable: true,
    title: "বনভেটি ২০২৭",
    statusBarStyle: "black-translucent",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#064e3b",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="bn">
      <head>
        <link
          href="https://fonts.googleapis.com/css2?family=Hind+Siliguri:wght@400;500;600;700&family=Inter:wght@400;500;600;700;800;900&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="overflow-x-hidden">
        {children}
        <PwaInstallBanner />
        <PushNotificationGate />
        <PortalAiWidget />
      </body>
    </html>
  );
}
