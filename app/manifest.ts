import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Voter Finder — বনভেটি ২০২৭",
    short_name: "Voter Finder",
    description: "৩ নং ওয়ার্ড বনভেটি, ৫ নং খরনা ইউনিয়ন, শাজাহানপুর, বগুড়া — ভোটার তালিকা, ভোটকেন্দ্র ও নাগরিক সেবা",
    start_url: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#2563eb",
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
