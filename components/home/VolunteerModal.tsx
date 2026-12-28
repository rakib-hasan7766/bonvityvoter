"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabase";
import { CustomSelect } from "@/components/ui/CustomSelect";
import { SAVED_CREDENTIALS_KEY } from "@/components/AdminLoginModal";
import { triggerWebPush } from "@/lib/push-client";

export function VolunteerModal({
  open,
  areas,
  onClose,
  onOpenLogin,
}: {
  open: boolean;
  areas: { id: string; name: string }[];
  onClose: () => void;
  onOpenLogin: () => void;
}) {
  const [volName, setVolName] = useState("");
  const [volPhone, setVolPhone] = useState("");
  const [volAreaId, setVolAreaId] = useState("");
  const [volWard, setVolWard] = useState("");
  const [volMsg, setVolMsg] = useState("");
  const [sending, setSending] = useState(false);
  const [doneMsg, setDoneMsg] = useState("");
  const [credentials, setCredentials] = useState<{
    email: string;
    password: string;
  } | null>(null);
  const [copied, setCopied] = useState(false);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[110] bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md max-h-[90vh] overflow-y-auto rounded-3xl bg-white border border-slate-200 p-5 sm:p-6 space-y-4 shadow-2xl text-slate-900"
      >
        <div className="flex items-start justify-between gap-2">
          <div>
            <span className="text-amber-700 font-bold text-[11px] tracking-widest uppercase">
              টিমে যোগ দিন
            </span>
            <h3 className="text-lg font-black text-slate-900 mt-0.5">
              স্বেচ্ছাসেবক আবেদন
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              আবেদন করলেই আপনার লগইন ইমেইল ও পাসওয়ার্ড স্বয়ংক্রিয়ভাবে তৈরি ও সেভ হবে।
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 text-xs font-bold cursor-pointer"
          >
            ✕
          </button>
        </div>

        {!credentials ? (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!volName.trim() || !volPhone.trim()) return;
              setSending(true);
              setDoneMsg("");
              try {
                const digits = volPhone.replace(/\D/g, "").slice(-6) || "1001";
                const rand2 = Math.floor(10 + Math.random() * 90);
                const genEmail = `vol.${digits}.${rand2}@bonvity.local`;
                const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ";
                const randChars =
                  chars[Math.floor(Math.random() * chars.length)] +
                  chars[Math.floor(Math.random() * chars.length)];
                const genPass = `BV@${Math.floor(1000 + Math.random() * 9000)}${randChars}`;

                let createdUserId: string | null = null;
                const { data: signUpData, error: signUpErr } =
                  await supabase.auth.signUp({
                    email: genEmail,
                    password: genPass,
                    options: { data: { name: volName.trim() } },
                  });
                if (!signUpErr && signUpData?.user?.id) {
                  createdUserId = signUpData.user.id;
                }

                const { error } = await supabase.rpc(
                  "submit_volunteer_application",
                  {
                    p_name: volName.trim(),
                    p_phone: volPhone.trim(),
                    p_area_id: volAreaId || null,
                    p_ward_name: volWard.trim() || null,
                    p_message: volMsg.trim() || null,
                    p_user_id: createdUserId,
                    p_generated_email: genEmail,
                  }
                );
                if (error) throw error;

                triggerWebPush({
                  eventType: "volunteer_application",
                  title: "নতুন স্বেচ্ছাসেবক আবেদন",
                  body: `${volName.trim()} (${volPhone.trim()}) স্বেচ্ছাসেবক হতে আবেদন করেছেন।`,
                  url: "/dashboard",
                });

                try {
                  window.localStorage.setItem(
                    SAVED_CREDENTIALS_KEY,
                    JSON.stringify({ email: genEmail, password: genPass })
                  );
                } catch {}

                setCredentials({ email: genEmail, password: genPass });
                setCopied(false);
                setVolName("");
                setVolPhone("");
                setVolWard("");
                setVolMsg("");
                setDoneMsg(
                  "ধন্যবাদ! আপনার স্বেচ্ছাসেবক আবেদন ও অ্যাকাউন্ট তৈরি হয়েছে।"
                );
              } catch (err: any) {
                setDoneMsg(err?.message || "আবেদন পাঠানো যায়নি।");
              } finally {
                setSending(false);
              }
            }}
            className="space-y-2.5"
          >
            <input
              required
              value={volName}
              onChange={(e) => setVolName(e.target.value)}
              placeholder="আপনার নাম"
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-slate-900 placeholder-slate-400 text-xs sm:text-sm focus:outline-none focus:border-emerald-600"
            />
            <input
              required
              value={volPhone}
              onChange={(e) => setVolPhone(e.target.value)}
              placeholder="মোবাইল নম্বর"
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-slate-900 placeholder-slate-400 text-xs sm:text-sm focus:outline-none focus:border-emerald-600"
            />
            <CustomSelect
              title="এলাকা নির্বাচন করুন"
              value={volAreaId}
              onChange={setVolAreaId}
              className="!py-2.5 !rounded-xl"
              options={[
                { value: "", label: "এলাকা নির্বাচন করুন (ঐচ্ছিক)" },
                ...areas.map((a) => ({ value: a.id, label: a.name })),
              ]}
            />
            <input
              value={volWard}
              onChange={(e) => setVolWard(e.target.value)}
              placeholder="পাড়া (ঐচ্ছিক)"
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-slate-900 placeholder-slate-400 text-xs sm:text-sm focus:outline-none focus:border-emerald-600"
            />
            <input
              value={volMsg}
              onChange={(e) => setVolMsg(e.target.value)}
              placeholder="কীভাবে সাহায্য করতে চান (ঐচ্ছিক)"
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-slate-900 placeholder-slate-400 text-xs sm:text-sm focus:outline-none focus:border-emerald-600"
            />
            <button
              type="submit"
              disabled={sending}
              className="w-full bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white py-2.5 rounded-xl font-bold text-xs sm:text-sm cursor-pointer transition"
            >
              {sending ? "তৈরি হচ্ছে..." : "আবেদন ও অ্যাকাউন্ট তৈরি করুন"}
            </button>
          </form>
        ) : (
          <div className="space-y-3">
            <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 space-y-2">
              <p className="text-xs font-bold text-emerald-800">
                ✓ পাসওয়ার্ড অটো-সেভ করা হয়েছে!
              </p>
              <div className="text-xs space-y-1 text-slate-700">
                <p>
                  <span className="text-slate-500">ইমেইল:</span>{" "}
                  <strong className="text-slate-900 select-all">
                    {credentials.email}
                  </strong>
                </p>
                <p>
                  <span className="text-slate-500">পাসওয়ার্ড:</span>{" "}
                  <strong className="text-amber-700 select-all">
                    {credentials.password}
                  </strong>
                </p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(
                      `Email: ${credentials.email}\nPassword: ${credentials.password}`
                    );
                    setCopied(true);
                  } catch {}
                }}
                className="py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-800 text-xs font-bold cursor-pointer"
              >
                {copied ? "কপি হয়েছে ✓" : "তথ্য কপি করুন"}
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenLogin();
                }}
                className="py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold cursor-pointer"
              >
                এখনই লগইন করুন →
              </button>
            </div>
          </div>
        )}

        {doneMsg && (
          <p className="text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-xl p-2.5">
            {doneMsg}
          </p>
        )}
      </div>
    </div>
  );
}
