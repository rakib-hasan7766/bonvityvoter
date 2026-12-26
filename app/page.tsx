import { supabase } from "@/lib/supabase";

export const dynamic = "force-dynamic";

export default async function Home() {
  const [{ data: contents }, { data: settings }] = await Promise.all([
    supabase.from("site_content").select("key,value"),
    supabase.from("site_settings").select("*").eq("id", 1).single(),
  ]);

  const c: Record<string, string> = {};
  (contents || []).forEach((x: any) => (c[x.key] = x.value));

  const connected = !!settings;

  const plans = [
    { title: "রাস্তা ও ড্রেনেজ", desc: "প্রতিটি পাড়ায় ভালো রাস্তা ও বর্ষায় জলাবদ্ধতা মুক্ত ড্রেনেজ ব্যবস্থা।", icon: "🛣️" },
    { title: "স্বাস্থ্যসেবা", desc: "কমিউনিটি ক্লিনিক চালু ও নিয়মিত ডাক্তারের উপস্থিতি নিশ্চিত করা।", icon: "🏥" },
    { title: "শিক্ষা", desc: "প্রাথমিক বিদ্যালয়ে মানসম্মত শিক্ষা ও মেধাবী শিক্ষার্থীদের সহায়তা।", icon: "📚" },
    { title: "বিশুদ্ধ পানি", desc: "বিশুদ্ধ পানির নিশ্চয়তা ও নলকূপের রক্ষণাবেক্ষণ।", icon: "💧" },
    { title: "নারী নিরাপত্তা", desc: "নারীদের জন্য নিরাপদ পরিবেশ ও সচেতনতা কার্যক্রম।", icon: "🛡️" },
    { title: "খেলাধুলা", desc: "যুবকদের জন্য খেলার মাঠ ও ক্রীড়া সামগ্রীর ব্যবস্থা।", icon: "⚽" },
  ];

  return (
    <main>
      {/* HERO */}
      <section className="relative min-h-[90vh] flex items-center bg-[#0B1220] overflow-hidden text-white">
        <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-emerald-500/20 rounded-full blur-[120px]" />
        <div className="max-w-6xl mx-auto px-6 py-20 grid md:grid-cols-2 gap-10 items-center relative w-full">
          <div>
            <span className="inline-flex items-center gap-2 bg-white/5 border border-white/10 px-4 py-1.5 rounded-full text-xs text-emerald-300">
              <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full" />
              {c.hero_badge || "ইউনিয়ন পরিষদ নির্বাচন ২০২৫ • বনভেটি"}
            </span>
            <h1 className="text-4xl md:text-6xl font-black mt-5 leading-[1.1]">
              {c.hero_title || "বনভেটির মানুষের পাশে, সদা সর্বদা"}
            </h1>
            <p className="text-slate-300 mt-5 text-lg max-w-lg">
              {c.hero_subtitle || "স্বচ্ছতা, জবাবদিহিতা ও উন্নয়নের প্রতিশ্রুতি নিয়ে আপনার সেবায়।"}
            </p>
            <div className="flex gap-3 mt-8 flex-wrap">
              <button className="bg-emerald-600 hover:bg-emerald-500 px-7 py-3.5 rounded-xl font-bold shadow-lg shadow-emerald-600/30">
                {c.hero_cta || "পরিকল্পনা দেখুন"}
              </button>
              <button className="bg-white/5 border border-white/15 px-7 py-3.5 rounded-xl font-semibold">
                পরিচয় জানুন
              </button>
            </div>
            <div className="mt-6 text-xs text-slate-400">
              {connected ? "✅ ডাটাবেজ কানেক্টেড" : "⚠️ ডাটাবেজ কানেক্ট হয়নি"}
            </div>
          </div>

          <div className="flex justify-center">
            <div className="relative w-[280px] md:w-[360px]">
              <div className="absolute -inset-4 bg-emerald-500/20 rounded-[32px] blur-2xl" />
              <div className="relative bg-white/5 border border-white/10 rounded-[24px] p-3">
                <img
                  src={c.hero_image || "https://images.unsplash.com/photo-1560250097-0b93528c311a?w=800&q=80"}
                  alt="প্রার্থী"
                  className="w-full aspect-[4/5] object-cover rounded-[16px]"
                />
                <div className="absolute -bottom-4 left-1/2 -translate-x-1/2 bg-amber-500 text-slate-900 px-5 py-2 rounded-xl font-extrabold text-sm whitespace-nowrap">
                  মেম্বার প্রার্থী • বনভেটি
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* PLAN */}
      <section className="max-w-6xl mx-auto px-6 py-20">
        <div className="text-center mb-10">
          <p className="text-emerald-600 font-bold text-sm">আমার পরিকল্পনা</p>
          <h2 className="text-3xl md:text-4xl font-black mt-2">
            ৬টি মূল <span className="grad-text">অগ্রাধিকার</span>
          </h2>
        </div>
        <div className="grid md:grid-cols-3 gap-5">
          {plans.map((p, i) => (
            <div key={i} className="bg-white border border-slate-100 rounded-2xl p-6 hover:shadow-xl hover:-translate-y-1 transition-all">
              <div className="w-12 h-12 bg-emerald-50 rounded-xl flex items-center justify-center text-2xl mb-4">
                {p.icon}
              </div>
              <h3 className="font-bold text-lg">{p.title}</h3>
              <p className="text-sm text-slate-500 mt-2 leading-relaxed">{p.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* FOOTER */}
      <footer className="bg-[#070B14] text-slate-400 py-10 text-center text-sm">
        © ২০২৫ মোঃ আব্দুল করিম — সর্বস্বত্ব সংরক্ষিত
      </footer>
    </main>
  );
}
