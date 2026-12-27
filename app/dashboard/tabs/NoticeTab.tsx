"use client";

import React from "react";
import { toBn } from "@/lib/voter-utils";

export function NoticeTab({
  noticeEnabled,
  setNoticeEnabled,
  noticeTitle,
  setNoticeTitle,
  noticeBody,
  setNoticeBody,
  savingNotice,
  onSaveNotice,
  heroImageUrl,
  setHeroImageUrl,
  aboutImageUrl,
  setAboutImageUrl,
  galleryUrls,
  setGalleryUrls,
  savingImages,
  onSaveImages,
}: {
  noticeEnabled: boolean;
  setNoticeEnabled: (v: boolean) => void;
  noticeTitle: string;
  setNoticeTitle: (v: string) => void;
  noticeBody: string;
  setNoticeBody: (v: string) => void;
  savingNotice: boolean;
  onSaveNotice: (e: React.FormEvent) => void;
  heroImageUrl: string;
  setHeroImageUrl: (v: string) => void;
  aboutImageUrl: string;
  setAboutImageUrl: (v: string) => void;
  galleryUrls: string[];
  setGalleryUrls: React.Dispatch<React.SetStateAction<string[]>>;
  savingImages: boolean;
  onSaveImages: (e: React.FormEvent) => void;
}) {
  return (
    <div className="grid lg:grid-cols-2 gap-4">
      <form
        onSubmit={onSaveNotice}
        className="bg-white border rounded-xl p-4 space-y-3"
      >
        <label className="flex items-center justify-between bg-slate-50 border rounded-xl px-3 py-2.5">
          <span className="text-xs font-bold">নোটিশ চালু রাখুন</span>
          <input
            type="checkbox"
            checked={noticeEnabled}
            onChange={(e) => setNoticeEnabled(e.target.checked)}
          />
        </label>
        <input
          value={noticeTitle}
          onChange={(e) => setNoticeTitle(e.target.value)}
          placeholder="নোটিশের শিরোনাম"
          className="w-full bg-slate-50 border rounded-lg px-3 py-2 text-sm select-text"
        />
        <textarea
          rows={4}
          value={noticeBody}
          onChange={(e) => setNoticeBody(e.target.value)}
          placeholder="বিস্তারিত..."
          className="w-full bg-slate-50 border rounded-lg px-3 py-2 text-sm select-text"
        />
        <button
          type="submit"
          disabled={savingNotice}
          className="w-full bg-emerald-600 text-white py-2.5 rounded-xl text-xs font-bold cursor-pointer"
        >
          {savingNotice ? "সেভ হচ্ছে..." : "নোটিশ সেভ করুন"}
        </button>
      </form>
      <form
        onSubmit={onSaveImages}
        className="bg-white border rounded-xl p-4 space-y-3"
      >
        <input
          value={heroImageUrl}
          onChange={(e) => setHeroImageUrl(e.target.value)}
          placeholder="হিরো ছবির লিংক"
          className="w-full bg-slate-50 border rounded-lg px-3 py-2 text-xs select-text"
        />
        <input
          value={aboutImageUrl}
          onChange={(e) => setAboutImageUrl(e.target.value)}
          placeholder="প্রার্থীর ছবির লিংক"
          className="w-full bg-slate-50 border rounded-lg px-3 py-2 text-xs select-text"
        />
        <div className="grid sm:grid-cols-2 gap-3">
          {[0, 1, 2, 3].map((idx) => (
            <input
              key={idx}
              value={galleryUrls[idx] || ""}
              onChange={(e) =>
                setGalleryUrls((prev) =>
                  prev.map((x, i) => (i === idx ? e.target.value : x))
                )
              }
              placeholder={`গ্যালারি ছবি ${toBn(idx + 1)}`}
              className="bg-slate-50 border rounded-lg px-3 py-2 text-xs select-text"
            />
          ))}
        </div>
        <button
          type="submit"
          disabled={savingImages}
          className="w-full bg-slate-900 text-white py-2.5 rounded-xl text-xs font-bold cursor-pointer"
        >
          {savingImages ? "সেভ হচ্ছে..." : "ছবির লিংক সেভ করুন"}
        </button>
      </form>
    </div>
  );
}
