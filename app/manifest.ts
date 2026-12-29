import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "বনভেটি ২০২৭ — মোঃ আব্দুর রউফ (বিমান)",
    short_name: "বনভেটি ২০২৭",
    description: "৩ নং ওয়ার্ড বনভেটি, ৫ নং খরনা ইউনিয়ন, শাজাহানপুর, বগুড়া — ভোটার তালিকা, ভোটকেন্দ্র ও নাগরিক সেবা",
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
