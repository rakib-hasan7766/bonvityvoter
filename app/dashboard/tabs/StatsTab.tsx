"use client";

import { useMemo } from "react";
import {
  ManagerAreaRow,
  OpinionRow,
  UserProfile,
  Voter,
} from "@/lib/dashboard-types";
import { toBn } from "@/lib/voter-utils";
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

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        <StatCard
          label="মোট ভোটার"
          value={toBn(stats.total)}
          color="emerald"
        />
        <StatCard
          label="পুরুষ / মহিলা"
          value={`${toBn(stats.male)} / ${toBn(stats.female)}`}
          color="sky"
        />
        <StatCard
          label="স্লিপ দেওয়া হয়েছে"
          value={`${toBn(stats.given)} (${
            stats.total ? Math.round((stats.given / stats.total) * 100) : 0
          }%)`}
          color="amber"
        />
        <StatCard
          label="স্লিপ বাকি"
          value={toBn(stats.remaining)}
          color="violet"
        />
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm flex items-center gap-5 flex-wrap">
        <Donut given={stats.given} remaining={stats.remaining} />
        <div className="space-y-1.5 text-xs flex-1 min-w-[160px]">
          <div className="flex justify-between">
            <span>দেওয়া হয়েছে</span>
            <strong className="text-emerald-700">{toBn(stats.given)}</strong>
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

      <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm space-y-3">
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
                  className="h-full bg-emerald-600"
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>

      {isAdmin && managerProgress.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm space-y-3">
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
                className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-2"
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
                    className="text-[10px] text-emerald-700 font-bold shrink-0 cursor-pointer"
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
                    <p className="font-bold text-emerald-700">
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
                <div className="flex items-center justify-between text-[11px] text-slate-600 pt-1 border-t border-slate-200">
                  <span>
                    আজ: <strong>{toBn(mp.todayGiven)}</strong> • সপ্তাহ:{" "}
                    <strong>{toBn(mp.weekGiven)}</strong>
                  </span>
                  <span>
                    সমাধান:{" "}
                    <strong className="text-emerald-700">
                      {toBn(mp.resolvedOpinions)}
                    </strong>
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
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
                  className="flex items-center justify-between bg-slate-50 hover:bg-emerald-50 border border-slate-200 rounded-xl px-3.5 py-3 text-left cursor-pointer"
                >
                  <div className="min-w-0">
                    <p className="font-bold text-slate-800 truncate">
                      {u?.name || u?.email || "ইউজার"}
                    </p>
                    <p className="text-[10px] text-emerald-700">লগ দেখুন →</p>
                  </div>
                  <span className="font-extrabold text-emerald-700 bg-emerald-100 px-2.5 py-1 rounded-lg">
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
}: {
  label: string;
  value: string;
  color: string;
}) {
  const colors: Record<string, string> = {
    emerald: "from-emerald-500 to-emerald-700",
    sky: "from-sky-500 to-sky-700",
    amber: "from-amber-500 to-amber-600",
    violet: "from-violet-500 to-violet-700",
  };
  return (
    <div className="bg-white border border-slate-200 rounded-xl p-3 shadow-sm">
      <div
        className={`w-8 h-8 rounded-lg bg-gradient-to-br ${
          colors[color] || colors.emerald
        } mb-2`}
      />
      <p className="text-[11px] text-slate-500">{label}</p>
      <p className="text-base font-bold text-slate-900 mt-0.5">{value}</p>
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
