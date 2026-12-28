"use client";

import React from "react";
import { CustomSelect } from "@/components/ui/CustomSelect";
import { AreaRow, ManagerAreaRow, UserProfile } from "@/lib/dashboard-types";
import {
  ROLE_LABELS,
  UserRole,
  canEditTargetUserRole,
  getAssignableRoles,
  normalizeRole,
} from "@/lib/roles";
import { toBn } from "@/lib/voter-utils";

export function UsersTab({
  currentUserId,
  currentUserRole,
  canManageUsers,
  canManageAreas,
  activeAreaName,
  areas,
  draggedAreaId,
  setDraggedAreaId,
  moveAreaByIndex,
  newAreaName,
  setNewAreaName,
  addingArea,
  onAddArea,
  onRenameArea,
  onDeleteArea,
  allUsers,
  filteredUsers,
  userSearch,
  setUserSearch,
  userRoleFilter,
  setUserRoleFilter,
  userActivities,
  managerAreas,
  onUpdateUserRole,
  onUpdateUserLimit,
  onResetUserActivity,
  onToggleManagerArea,
  onApproveDob,
  onRejectDob,
  onToggleUserSuspend,
}: {
  currentUserId: string;
  currentUserRole: UserRole;
  canManageUsers: boolean;
  canManageAreas: boolean;
  activeAreaName: string;
  areas: AreaRow[];
  draggedAreaId: string | null;
  setDraggedAreaId: (id: string | null) => void;
  moveAreaByIndex: (fromIdx: number, toIdx: number) => void;
  newAreaName: string;
  setNewAreaName: (v: string) => void;
  addingArea: boolean;
  onAddArea: (e: React.FormEvent) => void;
  onRenameArea: (area: AreaRow) => void;
  onDeleteArea: (area: AreaRow) => void;
  allUsers: UserProfile[];
  filteredUsers: UserProfile[];
  userSearch: string;
  setUserSearch: (v: string) => void;
  userRoleFilter: "all" | "user" | "volunteer" | "manager" | "admin" | "super_admin";
  setUserRoleFilter: (
    v: "all" | "user" | "volunteer" | "manager" | "admin" | "super_admin"
  ) => void;
  userActivities: Record<
    string,
    { search_count: number; card_open_count: number }
  >;
  managerAreas: ManagerAreaRow[];
  onUpdateUserRole: (userId: string, newRole: string) => void;
  onUpdateUserLimit: (
    userId: string,
    field: "daily_card_limit" | "daily_search_limit",
    value: number
  ) => void;
  onResetUserActivity: (userId: string, userName: string) => void;
  onToggleManagerArea: (managerId: string, areaId: string) => void;
  onApproveDob: (userId: string) => void;
  onRejectDob: (userId: string) => void;
  onToggleUserSuspend: (user: UserProfile) => void;
}) {
  return (
    <div className="space-y-4">
      <div className="grid lg:grid-cols-12 gap-5 items-start">
        <div className={`${canManageUsers ? "lg:col-span-4 lg:sticky lg:top-28" : "lg:col-span-12"} space-y-3`}>
          {canManageAreas && (
            <form
              onSubmit={onAddArea}
              className="bg-white border border-blue-100 rounded-2xl p-3.5 shadow-xs flex gap-2"
            >
              <input
                value={newAreaName}
                onChange={(e) => setNewAreaName(e.target.value)}
                placeholder="নতুন এলাকার নাম..."
                className="flex-1 min-w-0 bg-slate-50 border border-blue-100 rounded-xl px-3 py-2 text-sm select-text focus:outline-none focus:border-blue-500"
              />
              <button
                type="submit"
                disabled={addingArea}
                className="bg-blue-600 hover:bg-blue-700 text-white px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer shrink-0 transition"
              >
                + যোগ
              </button>
            </form>
          )}
          <div className="bg-white border border-blue-100 rounded-2xl p-3.5 shadow-xs space-y-1.5">
            <p className="text-[11px] font-bold text-slate-500 mb-1.5">
              {canManageAreas
                ? "এলাকার তালিকা (Drag & Drop করে সাজান)"
                : `এলাকা — ${activeAreaName}`}
            </p>
            {areas.map((a, idx) => (
              <div
                key={a.id}
                draggable={canManageAreas}
                onDragStart={() => canManageAreas && setDraggedAreaId(a.id)}
                onDragOver={(e) => canManageAreas && e.preventDefault()}
                onDrop={() => {
                  if (!canManageAreas || !draggedAreaId || draggedAreaId === a.id)
                    return;
                  const fromIdx = areas.findIndex((x) => x.id === draggedAreaId);
                  moveAreaByIndex(fromIdx, idx);
                  setDraggedAreaId(null);
                }}
                onDragEnd={() => setDraggedAreaId(null)}
                className={`flex items-center justify-between bg-slate-50 border rounded-xl px-3 py-2 transition ${
                  draggedAreaId === a.id
                    ? "opacity-60 border-blue-500 bg-blue-50"
                    : "border-blue-100"
                }`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  {canManageAreas && (
                    <span
                      className="text-slate-400 cursor-grab active:cursor-grabbing text-sm"
                      title="Drag & Drop"
                    >
                      ⋮⋮
                    </span>
                  )}
                  <span className="text-xs font-semibold truncate">{a.name}</span>
                </div>
                {canManageAreas && (
                  <div className="flex gap-1 shrink-0">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => moveAreaByIndex(idx, idx - 1)}
                      className="text-[10px] bg-white border border-blue-100 px-1.5 py-1 rounded disabled:opacity-30 cursor-pointer"
                    >
                      ▲
                    </button>
                    <button
                      type="button"
                      disabled={idx === areas.length - 1}
                      onClick={() => moveAreaByIndex(idx, idx + 1)}
                      className="text-[10px] bg-white border border-blue-100 px-1.5 py-1 rounded disabled:opacity-30 cursor-pointer"
                    >
                      ▼
                    </button>
                    <button
                      onClick={() => onRenameArea(a)}
                      className="text-[10px] bg-sky-50 text-sky-700 border border-sky-200 px-2 py-1 rounded cursor-pointer"
                    >
                      এডিট
                    </button>
                    <button
                      onClick={() => onDeleteArea(a)}
                      className="text-[10px] bg-rose-50 text-rose-600 border border-rose-200 px-2 py-1 rounded cursor-pointer"
                    >
                      ডিলিট
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {canManageUsers && (
          <div className="lg:col-span-8 space-y-3">
            <div className="bg-white border border-blue-100 rounded-2xl p-3.5 space-y-2.5 shadow-xs">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <p className="text-xs font-bold text-slate-800">
                  ইউজার তালিকা ({toBn(filteredUsers.length)}/
                  {toBn(allUsers.length)})
                </p>
                {userSearch && (
                  <button
                    type="button"
                    onClick={() => setUserSearch("")}
                    className="text-[11px] text-blue-700 font-semibold cursor-pointer"
                  >
                    ক্লিয়ার
                  </button>
                )}
              </div>
              <div className="grid sm:grid-cols-3 gap-2">
                <div className="sm:col-span-2 relative">
                  <input
                    value={userSearch}
                    onChange={(e) => setUserSearch(e.target.value)}
                    placeholder="নাম বা ইমেইল দিয়ে ইউজার খুঁজুন..."
                    className="w-full bg-slate-50 border border-blue-100 rounded-xl pl-3 pr-8 py-2 text-xs select-text focus:outline-none focus:border-blue-600"
                  />
                  {userSearch && (
                    <button
                      type="button"
                      onClick={() => setUserSearch("")}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 text-xs cursor-pointer"
                    >
                      ✕
                    </button>
                  )}
                </div>
                <CustomSelect
                  title="রোল ফিল্টার"
                  value={userRoleFilter}
                  onChange={(v) => setUserRoleFilter(v as any)}
                  options={[
                    { value: "all", label: "সব রোল" },
                    { value: "user", label: "ইউজার" },
                    { value: "volunteer", label: "স্বেচ্ছাসেবক" },
                    { value: "manager", label: "ম্যানেজার" },
                    { value: "admin", label: "অ্যাডমিন" },
                    { value: "super_admin", label: "সুপার অ্যাডমিন" },
                  ]}
                />
              </div>
            </div>

            {filteredUsers.length === 0 ? (
              <div className="bg-white border border-blue-100 rounded-2xl p-6 text-center text-xs text-slate-500">
                এই নামে বা ইমেইলে কোনো ইউজার পাওয়া যায়নি।
              </div>
            ) : (
              <div className="grid sm:grid-cols-2 gap-3">
                {filteredUsers.map((u) => {
                const act = userActivities[u.id];
                const canSuspend =
                  u.id !== currentUserId &&
                  canEditTargetUserRole(currentUserRole, u.role);
                return (
                  <div
                    key={u.id}
                    className={`bg-white border rounded-xl p-3 space-y-2.5 ${
                      u.is_suspended
                        ? "border-rose-300 bg-rose-50/30"
                        : "border-blue-100"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <p className="text-sm font-semibold truncate">
                            {u.name || "নামহীন"}
                          </p>
                          {u.is_suspended && (
                            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-rose-100 text-rose-700 border border-rose-200">
                              সাসপেন্ডেড
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-slate-500 truncate">
                          {u.email}
                        </p>
                        {u.is_suspended && u.suspended_reason && (
                          <p className="text-[10px] text-rose-600 mt-0.5 truncate">
                            কারণ: {u.suspended_reason}
                          </p>
                        )}
                      </div>
                      <div className="w-36 shrink-0">
                        {canEditTargetUserRole(currentUserRole, u.role) ? (
                          <CustomSelect
                            title="রোল"
                            value={u.role}
                            onChange={(nr) => onUpdateUserRole(u.id, nr)}
                            options={getAssignableRoles(currentUserRole).map(
                              (r) => ({
                                value: r,
                                label: ROLE_LABELS[r],
                              })
                            )}
                          />
                        ) : (
                          <div className="w-full bg-slate-100 border border-blue-100 rounded-lg px-3 py-2 text-xs font-semibold text-slate-600 text-center">
                            {ROLE_LABELS[normalizeRole(u.role)]}
                          </div>
                        )}
                      </div>
                    </div>
                    {u.dob_request_pending && (
                      <div className="flex gap-2">
                        <button
                          onClick={() => onApproveDob(u.id)}
                          className="flex-1 bg-blue-600 text-white py-1.5 rounded-lg text-xs cursor-pointer"
                        >
                          DOB অনুমোদন
                        </button>
                        <button
                          onClick={() => onRejectDob(u.id)}
                          className="flex-1 bg-slate-200 py-1.5 rounded-lg text-xs cursor-pointer"
                        >
                          প্রত্যাখ্যান
                        </button>
                      </div>
                    )}
                    {(u.role === "user" || u.role === "volunteer") && (
                      <div className="space-y-2 border-t pt-2">
                        <div className="flex justify-between items-center text-[11px]">
                          <span>
                            আজ:{" "}
                            {u.role === "volunteer"
                              ? "সার্চ আনলিমিটেড"
                              : `${toBn(act?.search_count || 0)} সার্চ`}{" "}
                            • {toBn(act?.card_open_count || 0)} কার্ড
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              onResetUserActivity(u.id, u.name || u.email || "")
                            }
                            className="text-[10px] font-bold bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 px-2 py-0.5 rounded cursor-pointer"
                          >
                            রিসেট
                          </button>
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          {u.role === "user" ? (
                            <input
                              type="number"
                              min={0}
                              defaultValue={u.daily_search_limit ?? 5}
                              onBlur={(e) =>
                                onUpdateUserLimit(
                                  u.id,
                                  "daily_search_limit",
                                  parseInt(e.target.value, 10)
                                )
                              }
                              className="bg-slate-50 border rounded-lg px-2 py-1.5 text-xs select-text"
                            />
                          ) : (
                            <div className="bg-blue-50 border border-blue-200 rounded-lg px-2 py-1.5 text-[11px] font-semibold text-blue-800 flex items-center justify-center">
                              সার্চ আনলিমিটেড
                            </div>
                          )}
                          <input
                            type="number"
                            min={0}
                            defaultValue={
                              u.role === "volunteer"
                                ? u.daily_card_limit && u.daily_card_limit !== 20
                                  ? u.daily_card_limit
                                  : 30
                                : u.daily_card_limit ?? 20
                            }
                            onBlur={(e) =>
                              onUpdateUserLimit(
                                u.id,
                                "daily_card_limit",
                                parseInt(e.target.value, 10)
                              )
                            }
                            className="bg-slate-50 border rounded-lg px-2 py-1.5 text-xs select-text"
                          />
                        </div>
                      </div>
                    )}
                    {(u.role === "manager" || u.role === "volunteer") && (
                      <div className="border-t pt-2 space-y-1.5">
                        <p className="text-[10px] font-bold text-slate-500">
                          দায়িত্বপ্রাপ্ত এলাকা:
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {areas.map((a) => {
                            const active = managerAreas.some(
                              (m) => m.manager_id === u.id && m.area_id === a.id
                            );
                            return (
                              <button
                                key={a.id}
                                type="button"
                                onClick={() => onToggleManagerArea(u.id, a.id)}
                                className={`text-[11px] font-semibold px-2.5 py-1 rounded-lg border cursor-pointer transition ${
                                  active
                                    ? "bg-blue-600 text-white border-blue-600 shadow-xs"
                                    : "bg-slate-50 hover:bg-blue-50 text-slate-700 border-blue-100"
                                }`}
                              >
                                {active ? `✓ ${a.name}` : a.name}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                    {canSuspend && (
                      <div className="border-t pt-2">
                        <button
                          type="button"
                          onClick={() => onToggleUserSuspend(u)}
                          className={`w-full py-1.5 rounded-lg text-[11px] font-bold border cursor-pointer transition ${
                            u.is_suspended
                              ? "bg-blue-50 hover:bg-blue-100 text-blue-700 border-blue-300"
                              : "bg-rose-50 hover:bg-rose-100 text-rose-700 border-rose-200"
                          }`}
                        >
                          {u.is_suspended ? (
                            "✓ সাসপেন্ড তুলে চালু করুন"
                          ) : (
                            <span className="inline-flex items-center justify-center gap-1.5">
                              <svg viewBox="0 0 24 24" className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <circle cx="12" cy="12" r="9" />
                                <path d="m4.9 4.9 14.2 14.2" />
                              </svg>
                              ব্লক / সাসপেন্ড করুন
                            </span>
                          )}
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
          </div>
      )}
      </div>
    </div>
  );
}
