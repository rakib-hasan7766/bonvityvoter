import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "বনভেটি ২০২৭ — মোঃ আব্দুল করিম",
  description: "ইউনিয়ন পরিষদ নির্বাচন ২০২৭",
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
      <body>{children}</body>
    </html>
  );
}
