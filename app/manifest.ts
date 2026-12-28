import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "বনভেটি ২০২৭ — ভোটার সেবা ও ক্যাম্পেইন",
    short_name: "বনভেটি ২০২৭",
    description: "ইউনিয়ন পরিষদ নির্বাচন ২০২৭ — ভোটার তালিকা, ভোট কেন্দ্র, স্বেচ্ছাসেবক ও জরুরি সেবা",
    start_url: "/",
    display: "standalone",
    background_color: "#020617",
    theme_color: "#064e3b",
    lang: "bn",
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
      {
        src: "/icon-maskable.svg",
        sizes: "512x512",
        type: "image/svg+xml",
        purpose: "maskable",
      },
    ],
  };
}
