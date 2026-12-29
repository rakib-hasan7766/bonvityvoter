"use client";

import { useMemo } from "react";
import {
  ManagerAreaRow,
  OpinionRow,
  UserProfile,
  Voter,
} from "@/lib/dashboard-types";
import { toBn } from "@/lib/voter-utils";
import { printHtmlDocument } from "@/lib/print-slip";
import { getTodayStr } from "../utils";

export interface StatsData {
  total: number;
  male: number;
  female: number;
  given: number;
  remaining: number;
  areaStats: {
    id: string;
    name: string;
    total: number;
    given: number;
    remaining: number;
  }[];
  userGivenMap: Record<string, number>;
}

export function StatsTab({
  stats,
  allUsers,
  allVoters,
  managerAreas,
  areaMap,
  opinions,
  isAdmin,
  onSelectSlipLogUser,
}: {
  stats: StatsData;
  allUsers: UserProfile[];
  allVoters: Voter[];
  managerAreas: ManagerAreaRow[];
  areaMap: Record<string, string>;
  opinions: OpinionRow[];
  isAdmin: boolean;
  onSelectSlipLogUser: (userId: string) => void;
}) {
  const wardProgress = useMemo(() => {
    const map = new Map<string, { total: number; given: number }>();
    for (const v of allVoters) {
      if (v.voter_status === "duplicate" || v.voter_status === "deceased")
        continue;
      const w = v.ward_name || "সাধারণ";
      const cur = map.get(w) || { total: 0, given: 0 };
      cur.total += 1;
      if (v.slip_given) cur.given += 1;
      map.set(w, cur);
    }
    return Array.from(map.entries())
      .map(([ward, s]) => ({
        ward,
        total: s.total,
        given: s.given,
        remaining: s.total - s.given,
        pct: s.total ? Math.round((s.given / s.total) * 100) : 0,
      }))
      .sort((a, b) => b.pct - a.pct);
  }, [allVoters]);

  const daily7Days = useMemo(() => {
    const fmt = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dhaka" });
    const labelFmt = new Intl.DateTimeFormat("bn-BD", {
      timeZone: "Asia/Dhaka",
      day: "numeric",
      month: "short",
    });
    const days: { key: string; label: string; count: number }[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(Date.now() - i * 24 * 60 * 60 * 1000);
      days.push({
        key: fmt.format(d),
        label: labelFmt.format(d),
        count: 0,
      });
    }
    const dayMap = new Map(days.map((d) => [d.key, d]));
    for (const v of allVoters) {
      if (!v.slip_given || !v.slip_given_at) continue;
      try {
        const key = fmt.format(new Date(v.slip_given_at));
        const item = dayMap.get(key);
        if (item) item.count += 1;
      } catch {}
    }
    return days;
  }, [allVoters]);

  const maxDailyCount = Math.max(1, ...daily7Days.map((d) => d.count));

  const managerProgress = useMemo(() => {
    if (!isAdmin) return [];
    const managers = allUsers.filter((u) => u.role === "manager");
    const todayStr = getTodayStr();
    const weekAgoMs = Date.now() - 7 * 24 * 60 * 60 * 1000;
    const fmt = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dhaka" });

    return managers.map((m) => {
      const assignedAreaIds = managerAreas
        .filter((ma) => ma.manager_id === m.id)
        .map((ma) => ma.area_id);
      const areaNames = assignedAreaIds
        .map((id) => areaMap[id])
        .filter(Boolean);
      const areaVoters = allVoters.filter((v) =>
        assignedAreaIds.includes(v.area_id)
      );
      const total = areaVoters.length;
      const given = areaVoters.filter((v) => v.slip_given).length;
      const remaining = total - given;

      let todayGiven = 0;
      let weekGiven = 0;
      for (const v of allVoters) {
        if (!v.slip_given || v.slip_given_by !== m.id || !v.slip_given_at)
          continue;
        try {
          const dt = new Date(v.slip_given_at);
          if (fmt.format(dt) === todayStr) todayGiven += 1;
          if (dt.getTime() >= weekAgoMs) weekGiven += 1;
        } catch {}
      }

      const resolvedOpinions = opinions.filter(
        (o) => o.assigned_to === m.id && o.status === "সমাধান"
      ).length;

      return {
        id: m.id,
        name: m.name || m.email || "ম্যানেজার",
        areaNames,
        total,
        given,
        remaining,
        todayGiven,
        weekGiven,
        resolvedOpinions,
      };
    });
  }, [isAdmin, allUsers, managerAreas, areaMap, allVoters, opinions]);

  function handlePrintReport() {
    const areaRows = stats.areaStats
      .map(
        (a) =>
          `<tr><td>${a.name}</td><td>${toBn(a.total)}</td><td>${toBn(
            a.given
          )}</td><td>${toBn(a.remaining)}</td><td>${
            a.total ? Math.round((a.given / a.total) * 100) : 0
          }%</td></tr>`
      )
      .join("");
    const wardRows = wardProgress
      .map(
        (wp) =>
          `<tr><td>${wp.ward} পাড়া</td><td>${toBn(wp.total)}</td><td>${toBn(
            wp.given
          )}</td><td>${toBn(wp.remaining)}</td><td>${wp.pct}%</td></tr>`
      )
      .join("");
    const dailyRows = daily7Days
      .map((d) => `<tr><td>${d.label}</td><td>${toBn(d.count)} জন</td></tr>`)
      .join("");

    const html = `<!DOCTYPE html><html lang="bn"><head><meta charset="UTF-8" /><title>অগ্রগতি রিপোর্ট</title>
<style>
body{font-family:sans-serif;padding:24px;color:#0f172a}
h1{font-size:20px;margin-bottom:4px}
p.sub{font-size:12px;color:#475569;margin-bottom:16px}
h2{font-size:15px;margin:18px 0 8px}
table{width:100%;border-collapse:collapse;font-size:12px;margin-bottom:14px}
th,td{border:1px solid #cbd5e1;padding:6px 8px;text-align:left}
th{background:#f1f5f9}
</style></head><body>
<h1>৩ নং ওয়ার্ড বনভেটি, ৫ নং খরনা ইউনিয়ন — অগ্রগতি রিপোর্ট</h1>
<p class="sub">প্রার্থী: মোঃ আব্দুর রউফ (বিমান) • শাজাহানপুর, বগুড়া • তারিখ: ${new Date().toLocaleString("bn-BD")} • মোট: ${toBn(
      stats.total
    )} • দেওয়া: ${toBn(stats.given)} • বাকি: ${toBn(stats.remaining)}</p>
<h2>এলাকা ভিত্তিক অগ্রগতি</h2>
<table><thead><tr><th>এলাকা</th><th>মোট</th><th>দেওয়া</th><th>বাকি</th><th>হার</th></tr></thead><tbody>${areaRows}</tbody></table>
<h2>পাড়া ভিত্তিক অগ্রগতি</h2>
<table><thead><tr><th>পাড়া</th><th>মোট</th><th>দেওয়া</th><th>বাকি</th><th>হার</th></tr></thead><tbody>${wardRows}</tbody></table>
<h2>গত ৭ দিনের স্লিপ বিতরণ</h2>
<table><thead><tr><th>তারিখ</th><th>স্লিপ</th></tr></thead><tbody>${dailyRows}</tbody></table>
</body></html>`;
    printHtmlDocument(html);
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <h1 className="text-base font-bold text-slate-900">
          পরিসংখ্যান ও অগ্রগতি রিপোর্ট
        </h1>
        <button
          type="button"
          onClick={handlePrintReport}
          className="bg-blue-700 hover:bg-slate-800 text-white px-3.5 py-2 rounded-lg text-xs font-bold cursor-pointer"
        >
          রিপোর্ট প্রিন্ট করুন
        </button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        <StatCard
          label="মোট ভোটার"
          value={toBn(stats.total)}
          color="emerald"
          iconType="total"
        />
        <StatCard
          label="পুরুষ / মহিলা"
          value={`${toBn(stats.male)} / ${toBn(stats.female)}`}
          color="sky"
          iconType="gender"
        />
        <StatCard
          label="স্লিপ দেওয়া হয়েছে"
          value={`${toBn(stats.given)} (${
            stats.total ? Math.round((stats.given / stats.total) * 100) : 0
          }%)`}
          color="amber"
          iconType="given"
        />
        <StatCard
          label="স্লিপ বাকি"
          value={toBn(stats.remaining)}
          color="violet"
          iconType="remaining"
        />
      </div>

      <div className="grid lg:grid-cols-2 gap-4">
        <div className="bg-white border border-blue-100 rounded-xl p-4 shadow-sm flex items-center gap-5 flex-wrap">
          <Donut given={stats.given} remaining={stats.remaining} />
          <div className="space-y-1.5 text-xs flex-1 min-w-[160px]">
            <div className="flex justify-between">
              <span>দেওয়া হয়েছে</span>
              <strong className="text-blue-700">{toBn(stats.given)}</strong>
            </div>
            <div className="flex justify-between">
              <span>বাকি আছে</span>
              <strong className="text-amber-700">{toBn(stats.remaining)}</strong>
            </div>
            <div className="flex justify-between">
              <span>মোট</span>
              <strong>{toBn(stats.total)}</strong>
            </div>
          </div>
        </div>

        {/* গত ৭ দিনের দৈনিক চার্ট */}
        <div className="bg-white border border-blue-100 rounded-xl p-4 shadow-sm space-y-3">
          <h2 className="text-sm font-bold text-slate-900">
            গত ৭ দিনের দৈনিক স্লিপ বিতরণ
          </h2>
          <div className="grid grid-cols-7 gap-2 items-end h-28 pt-2">
            {daily7Days.map((d) => {
              const heightPct = Math.max(
                8,
                Math.round((d.count / maxDailyCount) * 100)
              );
              return (
                <div
                  key={d.key}
                  className="flex flex-col items-center justify-end h-full gap-1"
                >
                  <span className="text-[10px] font-bold text-blue-700">
                    {toBn(d.count)}
                  </span>
                  <div className="w-full bg-slate-100 rounded-t-md h-16 flex items-end overflow-hidden">
                    <div
                      className="w-full bg-blue-600 rounded-t-md transition-all"
                      style={{ height: `${heightPct}%` }}
                    />
                  </div>
                  <span className="text-[9px] text-slate-500 truncate max-w-full">
                    {d.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-4">
        <div className="bg-white border border-blue-100 rounded-xl p-4 shadow-sm space-y-3">
          <h2 className="text-sm font-bold text-slate-900">
            এলাকা ভিত্তিক ভোটার ও স্লিপ
          </h2>
          {stats.areaStats.map((a) => {
            const pct = a.total ? Math.round((a.given / a.total) * 100) : 0;
            return (
              <div key={a.id}>
                <div className="flex justify-between text-xs mb-1">
                  <span className="font-medium">{a.name}</span>
                  <span>
                    {toBn(a.given)}/{toBn(a.total)} ({pct}%)
                  </span>
                </div>
                <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-blue-600"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>

        <div className="bg-white border border-blue-100 rounded-xl p-4 shadow-sm space-y-3">
          <h2 className="text-sm font-bold text-slate-900">
            পাড়াভিত্তিক অগ্রগতি চার্ট
          </h2>
          {wardProgress.map((w) => (
            <div key={w.ward}>
              <div className="flex justify-between text-xs mb-1">
                <span className="font-medium">{w.ward} পাড়া</span>
                <span>
                  {toBn(w.given)}/{toBn(w.total)} ({w.pct}%)
                </span>
              </div>
              <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-sky-600"
                  style={{ width: `${w.pct}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {isAdmin && managerProgress.length > 0 && (
        <div className="bg-white border border-blue-100 rounded-xl p-4 shadow-sm space-y-3">
          <div>
            <h2 className="text-sm font-bold text-slate-900">
              ম্যানেজারভিত্তিক অগ্রগতি
            </h2>
            <p className="text-[11px] text-slate-500">
              দায়িত্বের এলাকা, স্লিপ অগ্রগতি, আজ/সপ্তাহের কাজ ও সমাধান করা
              অভিযোগ।
            </p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {managerProgress.map((mp) => (
              <div
                key={mp.id}
                className="bg-slate-50 border border-blue-100 rounded-xl p-3 space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-900 truncate">
                      {mp.name}
                    </p>
                    <p className="text-[10px] text-slate-500 truncate">
                      এলাকা:{" "}
                      {mp.areaNames.length > 0
                        ? mp.areaNames.join(", ")
                        : "নির্ধারিত নেই"}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onSelectSlipLogUser(mp.id)}
                    className="text-[10px] text-blue-700 font-bold shrink-0 cursor-pointer"
                  >
                    লগ →
                  </button>
                </div>
                <div className="grid grid-cols-3 gap-1.5 text-center text-[10px]">
                  <div className="bg-white border rounded-lg p-1.5">
                    <p className="text-slate-400">মোট</p>
                    <p className="font-bold text-slate-800">{toBn(mp.total)}</p>
                  </div>
                  <div className="bg-white border rounded-lg p-1.5">
                    <p className="text-slate-400">দেওয়া</p>
                    <p className="font-bold text-blue-700">
                      {toBn(mp.given)}
                    </p>
                  </div>
                  <div className="bg-white border rounded-lg p-1.5">
                    <p className="text-slate-400">বাকি</p>
                    <p className="font-bold text-amber-700">
                      {toBn(mp.remaining)}
                    </p>
                  </div>
                </div>
                <div className="flex items-center justify-between text-[11px] text-slate-600 pt-1 border-t border-blue-100">
                  <span>
                    আজ: <strong>{toBn(mp.todayGiven)}</strong> • সপ্তাহ:{" "}
                    <strong>{toBn(mp.weekGiven)}</strong>
                  </span>
                  <span>
                    সমাধান:{" "}
                    <strong className="text-blue-700">
                      {toBn(mp.resolvedOpinions)}
                    </strong>
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="bg-white border border-blue-100 rounded-xl p-4 shadow-sm">
        <h2 className="text-sm font-bold text-slate-900 mb-1">
          কার কতজন স্লিপ দিয়েছে
        </h2>
        <p className="text-[11px] text-slate-500 mb-3">
          কার্ডে ট্যাপ করলে কোন সময়ে কাকে স্লিপ দিয়েছে তার লগ দেখাবে।
        </p>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2 text-xs">
          {Object.entries(stats.userGivenMap)
            .sort((a, b) => b[1] - a[1])
            .map(([uid, cnt]) => {
              const u = allUsers.find((x) => x.id === uid);
              return (
                <button
                  key={uid}
                  type="button"
                  onClick={() => onSelectSlipLogUser(uid)}
                  className="flex items-center justify-between bg-slate-50 hover:bg-blue-50 border border-blue-100 rounded-xl px-3.5 py-3 text-left cursor-pointer"
                >
                  <div className="min-w-0">
                    <p className="font-bold text-slate-800 truncate">
                      {u?.name || u?.email || "ইউজার"}
                    </p>
                    <p className="text-[10px] text-blue-700">লগ দেখুন →</p>
                  </div>
                  <span className="font-extrabold text-blue-700 bg-blue-100 px-2.5 py-1 rounded-lg">
                    {toBn(cnt)} জন
                  </span>
                </button>
              );
            })}
        </div>
      </div>
    </div>
  );
}

function StatCard({
  label,
  value,
  color,
  iconType,
}: {
  label: string;
  value: string;
  color: string;
  iconType: "total" | "gender" | "given" | "remaining";
}) {
  const colors: Record<string, string> = {
    emerald: "from-blue-500 to-blue-700",
    sky: "from-sky-500 to-sky-700",
    amber: "from-amber-500 to-amber-600",
    violet: "from-violet-500 to-violet-700",
  };
  return (
    <div className="bg-white border border-blue-100 rounded-xl p-4 shadow-sm">
      <div
        className={`w-10 h-10 rounded-xl bg-gradient-to-br ${
          colors[color] || colors.emerald
        } flex items-center justify-center text-white shadow-xs mb-2.5`}
      >
        {iconType === "total" && (
          <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
            <circle cx="9" cy="7" r="4" />
            <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
            <path d="M16 3.13a4 4 0 0 1 0 7.75" />
          </svg>
        )}
        {iconType === "gender" && (
          <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="8" cy="7" r="3" />
            <path d="M3 20v-1.5a4 4 0 0 1 4-4h2a4 4 0 0 1 4 4V20" />
            <circle cx="17" cy="8" r="2.5" />
            <path d="M13.5 20l1.5-5a2.5 2.5 0 0 1 4.5 0l1.5 5h-7.5Z" />
          </svg>
        )}
        {iconType === "given" && (
          <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M9 12l2 2 4-4" />
            <rect x="4" y="4" width="16" height="16" rx="3" />
          </svg>
        )}
        {iconType === "remaining" && (
          <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="9" />
            <path d="M12 7v5l3 2" />
          </svg>
        )}
      </div>
      <p className="text-xs sm:text-[13px] text-slate-500 font-medium">{label}</p>
      <p className="text-lg sm:text-xl font-bold text-slate-900 mt-0.5">{value}</p>
    </div>
  );
}

function Donut({ given, remaining }: { given: number; remaining: number }) {
  const total = given + remaining || 1,
    pct = given / total,
    r = 34,
    c = 2 * Math.PI * r,
    dash = c * pct;
  return (
    <svg viewBox="0 0 90 90" className="w-24 h-24 shrink-0">
      <circle
        cx="45"
        cy="45"
        r={r}
        fill="none"
        stroke="#E2E8F0"
        strokeWidth="10"
      />
      <circle
        cx="45"
        cy="45"
        r={r}
        fill="none"
        stroke="#059669"
        strokeWidth="10"
        strokeDasharray={`${dash} ${c - dash}`}
        strokeLinecap="round"
        transform="rotate(-90 45 45)"
      />
      <text
        x="45"
        y="48"
        textAnchor="middle"
        className="fill-slate-800"
        style={{ fontSize: "14px", fontWeight: 700 }}
      >
        {Math.round(pct * 100)}%
      </text>
    </svg>
  );
}
