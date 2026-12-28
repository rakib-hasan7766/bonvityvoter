"use client";

import React, { useState } from "react";
import Link from "next/link";
import { CustomSelect } from "@/components/ui/CustomSelect";
import { PublicInfoData } from "@/lib/public-info";

function makeId(): string {
  return typeof crypto !== "undefined" && crypto.randomUUID
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function PublicInfoTab({
  publicInfo,
  setPublicInfo,
  saving,
  onSave,
}: {
  publicInfo: PublicInfoData;
  setPublicInfo: React.Dispatch<React.SetStateAction<PublicInfoData>>;
  saving: boolean;
  onSave: (nextInfo?: PublicInfoData) => Promise<void>;
}) {
  const [newsTitle, setNewsTitle] = useState("");
  const [newsBody, setNewsBody] = useState("");
  const [newsPublished, setNewsPublished] = useState(true);

  const [centerName, setCenterName] = useState("");
  const [centerAddress, setCenterAddress] = useState("");
  const [centerMapUrl, setCenterMapUrl] = useState("");

  const [contactTitle, setContactTitle] = useState("");
  const [contactCategory, setContactCategory] = useState("থানা");
  const [contactPhone, setContactPhone] = useState("");
  const [contactNote, setContactNote] = useState("");

  const [guideTitle, setGuideTitle] = useState("");
  const [guideOffice, setGuideOffice] = useState("");
  const [guideDocs, setGuideDocs] = useState("");
  const [guideSteps, setGuideSteps] = useState("");

  function addNews(e: React.FormEvent) {
    e.preventDefault();
    if (!newsTitle.trim() || !newsBody.trim()) return;
    const next: PublicInfoData = {
      ...publicInfo,
      news: [
        {
          id: makeId(),
          title: newsTitle.trim(),
          body: newsBody.trim(),
          published: newsPublished,
          created_at: new Date().toISOString(),
        },
        ...publicInfo.news,
      ],
    };
    setPublicInfo(next);
    setNewsTitle("");
    setNewsBody("");
    onSave(next);
  }

  function addCenter(e: React.FormEvent) {
    e.preventDefault();
    if (!centerName.trim() || !centerAddress.trim()) return;
    const next: PublicInfoData = {
      ...publicInfo,
      centers: [
        ...publicInfo.centers,
        {
          id: makeId(),
          name: centerName.trim(),
          address: centerAddress.trim(),
          mapUrl: centerMapUrl.trim(),
        },
      ],
    };
    setPublicInfo(next);
    setCenterName("");
    setCenterAddress("");
    setCenterMapUrl("");
    onSave(next);
  }

  function addContact(e: React.FormEvent) {
    e.preventDefault();
    if (!contactTitle.trim() || !contactPhone.trim()) return;
    const next: PublicInfoData = {
      ...publicInfo,
      localContacts: [
        ...publicInfo.localContacts,
        {
          id: makeId(),
          title: contactTitle.trim(),
          category: contactCategory,
          phone: contactPhone.trim(),
          note: contactNote.trim() || undefined,
        },
      ],
    };
    setPublicInfo(next);
    setContactTitle("");
    setContactPhone("");
    setContactNote("");
    onSave(next);
  }

  function addGuide(e: React.FormEvent) {
    e.preventDefault();
    if (!guideTitle.trim() || !guideSteps.trim()) return;
    const next: PublicInfoData = {
      ...publicInfo,
      serviceGuides: [
        ...publicInfo.serviceGuides,
        {
          id: makeId(),
          title: guideTitle.trim(),
          office: guideOffice.trim(),
          documents: guideDocs.trim(),
          steps: guideSteps.trim(),
        },
      ],
    };
    setPublicInfo(next);
    setGuideTitle("");
    setGuideOffice("");
    setGuideDocs("");
    setGuideSteps("");
    onSave(next);
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div>
          <h1 className="text-base font-bold text-slate-900">
            পাবলিক তথ্য ও নির্বাচনের খবর (`/info`)
          </h1>
          <p className="text-[11px] text-slate-500">
            খবর, ভোটকেন্দ্র, স্থানীয় জরুরি নম্বর ও সরকারি সেবা গাইড এখান থেকে
            পরিচালনা করুন।
          </p>
        </div>
        <div className="flex gap-2">
          <Link
            href="/info"
            target="_blank"
            className="px-3 py-2 rounded-lg bg-slate-900 text-white text-xs font-bold"
          >
            `/info` পেজ দেখুন →
          </Link>
          <button
            type="button"
            disabled={saving}
            onClick={() => onSave()}
            className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-bold cursor-pointer"
          >
            {saving ? "সেভ হচ্ছে..." : "সব পরিবর্তন সেভ করুন"}
          </button>
        </div>
      </div>

      {/* ১. নির্বাচনের খবর */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3 shadow-sm">
        <h2 className="text-sm font-bold text-slate-900">নির্বাচনের খবর</h2>
        <form onSubmit={addNews} className="space-y-2">
          <input
            value={newsTitle}
            onChange={(e) => setNewsTitle(e.target.value)}
            placeholder="খবরের শিরোনাম"
            className="w-full bg-slate-50 border rounded-lg px-3 py-2 text-xs sm:text-sm select-text"
          />
          <textarea
            rows={2}
            value={newsBody}
            onChange={(e) => setNewsBody(e.target.value)}
            placeholder="বিস্তারিত খবর..."
            className="w-full bg-slate-50 border rounded-lg px-3 py-2 text-xs sm:text-sm select-text"
          />
          <div className="flex items-center justify-between gap-2">
            <label className="flex items-center gap-2 text-xs font-semibold">
              <input
                type="checkbox"
                checked={newsPublished}
                onChange={(e) => setNewsPublished(e.target.checked)}
              />
              <span>সাথে সাথে প্রকাশ করুন</span>
            </label>
            <button
              type="submit"
              className="bg-emerald-600 text-white px-4 py-2 rounded-lg text-xs font-bold cursor-pointer"
            >
              + খবর যোগ করুন
            </button>
          </div>
        </form>
        {publicInfo.news.length > 0 && (
          <div className="space-y-2 pt-2 border-t">
            {publicInfo.news.map((n) => (
              <div
                key={n.id}
                className="flex items-start justify-between gap-2 bg-slate-50 border rounded-xl p-2.5"
              >
                <div className="min-w-0">
                  <p className="text-xs font-bold text-slate-900">{n.title}</p>
                  <p className="text-[11px] text-slate-600 mt-0.5 whitespace-pre-line">
                    {n.body}
                  </p>
                </div>
                <div className="flex gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      const next: PublicInfoData = {
                        ...publicInfo,
                        news: publicInfo.news.map((x) =>
                          x.id === n.id ? { ...x, published: !x.published } : x
                        ),
                      };
                      setPublicInfo(next);
                      onSave(next);
                    }}
                    className={`px-2 py-1 rounded text-[10px] font-bold cursor-pointer ${
                      n.published
                        ? "bg-emerald-100 text-emerald-800"
                        : "bg-slate-200 text-slate-700"
                    }`}
                  >
                    {n.published ? "প্রকাশিত" : "খসড়া"}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const next: PublicInfoData = {
                        ...publicInfo,
                        news: publicInfo.news.filter((x) => x.id !== n.id),
                      };
                      setPublicInfo(next);
                      onSave(next);
                    }}
                    className="px-2 py-1 rounded bg-rose-50 text-rose-600 border border-rose-200 text-[10px] font-bold cursor-pointer"
                  >
                    ডিলিট
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ২. ভোটকেন্দ্র */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3 shadow-sm">
        <h2 className="text-sm font-bold text-slate-900">ভোটকেন্দ্রের তালিকা</h2>
        <form onSubmit={addCenter} className="grid sm:grid-cols-3 gap-2">
          <input
            value={centerName}
            onChange={(e) => setCenterName(e.target.value)}
            placeholder="কেন্দ্রের নাম"
            className="bg-slate-50 border rounded-lg px-3 py-2 text-xs select-text"
          />
          <input
            value={centerAddress}
            onChange={(e) => setCenterAddress(e.target.value)}
            placeholder="ঠিকানা"
            className="bg-slate-50 border rounded-lg px-3 py-2 text-xs select-text"
          />
          <div className="flex gap-2">
            <input
              value={centerMapUrl}
              onChange={(e) => setCenterMapUrl(e.target.value)}
              placeholder="Google Map লিংক (ঐচ্ছিক)"
              className="flex-1 bg-slate-50 border rounded-lg px-3 py-2 text-xs select-text"
            />
            <button
              type="submit"
              className="bg-emerald-600 text-white px-3 py-2 rounded-lg text-xs font-bold cursor-pointer shrink-0"
            >
              + যোগ
            </button>
          </div>
        </form>
        {publicInfo.centers.length > 0 && (
          <div className="grid sm:grid-cols-2 gap-2 pt-2 border-t">
            {publicInfo.centers.map((c) => (
              <div
                key={c.id}
                className="flex items-center justify-between gap-2 bg-slate-50 border rounded-xl p-2.5"
              >
                <div className="min-w-0">
                  <p className="text-xs font-bold truncate">{c.name}</p>
                  <p className="text-[11px] text-slate-500 truncate">
                    {c.address}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const next: PublicInfoData = {
                      ...publicInfo,
                      centers: publicInfo.centers.filter((x) => x.id !== c.id),
                    };
                    setPublicInfo(next);
                    onSave(next);
                  }}
                  className="px-2 py-1 rounded bg-rose-50 text-rose-600 border border-rose-200 text-[10px] font-bold cursor-pointer shrink-0"
                >
                  ডিলিট
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ৩. স্থানীয় জরুরি নম্বর */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3 shadow-sm">
        <h2 className="text-sm font-bold text-slate-900">
          স্থানীয় জরুরি নম্বর (জাতীয় নম্বরগুলো `/info`-তে আগে থেকেই আছে)
        </h2>
        <form onSubmit={addContact} className="grid sm:grid-cols-4 gap-2">
          <CustomSelect
            title="ধরন"
            value={contactCategory}
            onChange={setContactCategory}
            options={[
              { value: "থানা", label: "থানা" },
              { value: "UNO", label: "UNO অফিস" },
              { value: "ইউনিয়ন পরিষদ", label: "ইউনিয়ন পরিষদ" },
              { value: "হাসপাতাল", label: "হাসপাতাল" },
              { value: "অন্যান্য", label: "অন্যান্য" },
            ]}
          />
          <input
            value={contactTitle}
            onChange={(e) => setContactTitle(e.target.value)}
            placeholder="নাম / পদবি"
            className="bg-slate-50 border rounded-lg px-3 py-2 text-xs select-text"
          />
          <input
            value={contactPhone}
            onChange={(e) => setContactPhone(e.target.value)}
            placeholder="মোবাইল / ফোন নম্বর"
            className="bg-slate-50 border rounded-lg px-3 py-2 text-xs select-text"
          />
          <div className="flex gap-2">
            <input
              value={contactNote}
              onChange={(e) => setContactNote(e.target.value)}
              placeholder="নোট (ঐচ্ছিক)"
              className="flex-1 bg-slate-50 border rounded-lg px-3 py-2 text-xs select-text"
            />
            <button
              type="submit"
              className="bg-emerald-600 text-white px-3 py-2 rounded-lg text-xs font-bold cursor-pointer shrink-0"
            >
              + যোগ
            </button>
          </div>
        </form>
        {publicInfo.localContacts.length > 0 && (
          <div className="grid sm:grid-cols-2 gap-2 pt-2 border-t">
            {publicInfo.localContacts.map((lc) => (
              <div
                key={lc.id}
                className="flex items-center justify-between gap-2 bg-slate-50 border rounded-xl p-2.5"
              >
                <div className="min-w-0">
                  <p className="text-xs font-bold truncate">
                    [{lc.category}] {lc.title}
                  </p>
                  <p className="text-[11px] text-emerald-700 font-semibold">
                    {lc.phone}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const next: PublicInfoData = {
                      ...publicInfo,
                      localContacts: publicInfo.localContacts.filter(
                        (x) => x.id !== lc.id
                      ),
                    };
                    setPublicInfo(next);
                    onSave(next);
                  }}
                  className="px-2 py-1 rounded bg-rose-50 text-rose-600 border border-rose-200 text-[10px] font-bold cursor-pointer shrink-0"
                >
                  ডিলিট
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ৪. সরকারি সেবা গাইড */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3 shadow-sm">
        <h2 className="text-sm font-bold text-slate-900">সরকারি সেবা গাইড</h2>
        <div className="space-y-2.5">
          {publicInfo.serviceGuides.map((g, idx) => (
            <div
              key={g.id}
              className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <input
                  value={g.title}
                  onChange={(e) =>
                    setPublicInfo((prev) => ({
                      ...prev,
                      serviceGuides: prev.serviceGuides.map((x, i) =>
                        i === idx ? { ...x, title: e.target.value } : x
                      ),
                    }))
                  }
                  className="flex-1 bg-white border rounded-lg px-2.5 py-1.5 text-xs font-bold select-text"
                />
                <button
                  type="button"
                  onClick={() => {
                    const next: PublicInfoData = {
                      ...publicInfo,
                      serviceGuides: publicInfo.serviceGuides.filter(
                        (_, i) => i !== idx
                      ),
                    };
                    setPublicInfo(next);
                    onSave(next);
                  }}
                  className="px-2.5 py-1.5 rounded bg-rose-50 text-rose-600 border border-rose-200 text-[10px] font-bold cursor-pointer"
                >
                  ডিলিট
                </button>
              </div>
              <div className="grid sm:grid-cols-2 gap-2">
                <input
                  value={g.office}
                  onChange={(e) =>
                    setPublicInfo((prev) => ({
                      ...prev,
                      serviceGuides: prev.serviceGuides.map((x, i) =>
                        i === idx ? { ...x, office: e.target.value } : x
                      ),
                    }))
                  }
                  placeholder="অফিস / ঠিকানা"
                  className="bg-white border rounded-lg px-2.5 py-1.5 text-xs select-text"
                />
                <input
                  value={g.documents}
                  onChange={(e) =>
                    setPublicInfo((prev) => ({
                      ...prev,
                      serviceGuides: prev.serviceGuides.map((x, i) =>
                        i === idx ? { ...x, documents: e.target.value } : x
                      ),
                    }))
                  }
                  placeholder="প্রয়োজনীয় কাগজপত্র"
                  className="bg-white border rounded-lg px-2.5 py-1.5 text-xs select-text"
                />
              </div>
              <textarea
                rows={3}
                value={g.steps}
                onChange={(e) =>
                  setPublicInfo((prev) => ({
                    ...prev,
                    serviceGuides: prev.serviceGuides.map((x, i) =>
                      i === idx ? { ...x, steps: e.target.value } : x
                    ),
                  }))
                }
                placeholder="ধাপগুলো..."
                className="w-full bg-white border rounded-lg px-2.5 py-1.5 text-xs select-text"
              />
            </div>
          ))}
        </div>

        <form onSubmit={addGuide} className="border-t pt-3 space-y-2">
          <p className="text-xs font-bold text-slate-700">নতুন সেবা গাইড যোগ করুন</p>
          <div className="grid sm:grid-cols-3 gap-2">
            <input
              value={guideTitle}
              onChange={(e) => setGuideTitle(e.target.value)}
              placeholder="সেবার নাম"
              className="bg-slate-50 border rounded-lg px-3 py-2 text-xs select-text"
            />
            <input
              value={guideOffice}
              onChange={(e) => setGuideOffice(e.target.value)}
              placeholder="কোথায় যাবেন"
              className="bg-slate-50 border rounded-lg px-3 py-2 text-xs select-text"
            />
            <input
              value={guideDocs}
              onChange={(e) => setGuideDocs(e.target.value)}
              placeholder="প্রয়োজনীয় কাগজপত্র"
              className="bg-slate-50 border rounded-lg px-3 py-2 text-xs select-text"
            />
          </div>
          <div className="flex gap-2">
            <textarea
              rows={2}
              value={guideSteps}
              onChange={(e) => setGuideSteps(e.target.value)}
              placeholder="ধাপগুলো লিখুন..."
              className="flex-1 bg-slate-50 border rounded-lg px-3 py-2 text-xs select-text"
            />
            <button
              type="submit"
              className="bg-emerald-600 text-white px-4 py-2 rounded-lg text-xs font-bold cursor-pointer self-end"
            >
              + গাইড যোগ
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
