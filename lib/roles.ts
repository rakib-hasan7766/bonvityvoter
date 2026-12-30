export type UserRole = "user" | "volunteer" | "manager" | "admin" | "super_admin";

export type DashboardTabKey =
  | "search"
  | "volunteer_hub"
  | "stats"
  | "opinions"
  | "inbox"
  | "requests"
  | "notice"
  | "upload"
  | "print"
  | "settings"
  | "ai_settings"
  | "users"
  | "recycle"
  | "my_opinions"
  | "activity_log"
  | "my_info"
  | "public_info"
  | "volunteers"
  | "profile";

export const ROLE_LABELS: Record<UserRole, string> = {
  user: "ইউজার",
  volunteer: "স্বেচ্ছাসেবক",
  manager: "ম্যানেজার",
  admin: "অ্যাডমিন",
  super_admin: "সুপার অ্যাডমিন",
};

export function normalizeRole(role?: string | null): UserRole {
  if (
    role === "super_admin" ||
    role === "admin" ||
    role === "manager" ||
    role === "volunteer" ||
    role === "user"
  ) {
    return role;
  }
  return "user";
}

export function isSuperAdminRole(role?: string | null): boolean {
  return normalizeRole(role) === "super_admin";
}

export function isAdminRole(role?: string | null): boolean {
  const r = normalizeRole(role);
  return r === "admin" || r === "super_admin";
}

export function isManagerRole(role?: string | null): boolean {
  return normalizeRole(role) === "manager";
}

export function isVolunteerRole(role?: string | null): boolean {
  return normalizeRole(role) === "volunteer";
}

export function isUserRole(role?: string | null): boolean {
  return normalizeRole(role) === "user";
}

export function canMarkSlip(role?: string | null): boolean {
  return !isUserRole(role);
}

export function canViewVolunteerHub(role?: string | null): boolean {
  return isVolunteerRole(role);
}

export function canViewStats(role?: string | null): boolean {
  return isAdminRole(role) || isManagerRole(role);
}

export function canViewOpinions(role?: string | null): boolean {
  return isAdminRole(role);
}

export function canViewInbox(_role?: string | null): boolean {
  return true;
}

export function canDeleteOpinions(role?: string | null): boolean {
  return isAdminRole(role);
}

export function canManageRequests(role?: string | null): boolean {
  return isAdminRole(role);
}

export function canManageNotice(role?: string | null): boolean {
  return isAdminRole(role);
}

export function canUploadVoters(role?: string | null): boolean {
  return isAdminRole(role);
}

export function canManagePrintLayout(role?: string | null): boolean {
  return isAdminRole(role);
}

export function canDeleteVoterDirectly(role?: string | null): boolean {
  return isAdminRole(role);
}

export function canRequestVoterDelete(role?: string | null): boolean {
  return isManagerRole(role);
}

export function canManageSettings(role?: string | null): boolean {
  return isSuperAdminRole(role);
}

export function canManageAiSettings(role?: string | null): boolean {
  return isSuperAdminRole(role);
}

export function canManageUsers(role?: string | null): boolean {
  return isAdminRole(role);
}

export function canManageAreas(role?: string | null): boolean {
  return isAdminRole(role);
}

export function canWipeAllData(role?: string | null): boolean {
  return isSuperAdminRole(role);
}

export function getAssignableRoles(actorRole?: string | null): UserRole[] {
  const actor = normalizeRole(actorRole);
  if (actor === "super_admin") {
    return ["user", "volunteer", "manager", "admin", "super_admin"];
  }
  if (actor === "admin") {
    return ["user", "volunteer", "manager"];
  }
  return [];
}

export function canEditTargetUserRole(
  actorRole?: string | null,
  targetCurrentRole?: string | null
): boolean {
  const actor = normalizeRole(actorRole);
  const target = normalizeRole(targetCurrentRole);
  if (actor === "super_admin") return true;
  if (actor === "admin")
    return target === "user" || target === "volunteer" || target === "manager";
  return false;
}

export function canChangeUserRole(
  actorRole?: string | null,
  targetCurrentRole?: string | null,
  targetNewRole?: string | null
): boolean {
  if (!canEditTargetUserRole(actorRole, targetCurrentRole)) return false;
  const next = normalizeRole(targetNewRole);
  return getAssignableRoles(actorRole).includes(next);
}

export function canViewRecycleBin(role?: string | null): boolean {
  return isAdminRole(role);
}

export function canExportBackup(role?: string | null): boolean {
  return isAdminRole(role);
}

export function canViewMyOpinions(role?: string | null): boolean {
  return isUserRole(role) || isVolunteerRole(role);
}

export function canViewActivityLog(role?: string | null): boolean {
  return isAdminRole(role);
}

export function canViewMyInfo(role?: string | null): boolean {
  return isUserRole(role) || isVolunteerRole(role);
}

export function canManagePublicInfo(role?: string | null): boolean {
  return isAdminRole(role);
}

export function canViewVolunteers(role?: string | null): boolean {
  return isAdminRole(role) || isManagerRole(role);
}

export function canManageVolunteers(role?: string | null): boolean {
  return isAdminRole(role);
}

export function getAllowedDashboardTabs(role?: string | null): DashboardTabKey[] {
  const r = normalizeRole(role);
  if (r === "user") return ["search", "inbox", "my_info", "my_opinions", "profile"];
  if (r === "volunteer") return ["volunteer_hub", "search", "inbox", "my_info", "my_opinions", "profile"];
  if (r === "manager") return ["search", "stats", "inbox", "volunteers", "profile"];
  const adminTabs: DashboardTabKey[] = [
    "search",
    "stats",
    "inbox",
    "opinions",
    "requests",
    "volunteers",
    "notice",
    "public_info",
    "upload",
    "print",
    "users",
    "recycle",
    "activity_log",
    "profile",
  ];
  if (r === "super_admin") {
    adminTabs.push("ai_settings");
  }
  return adminTabs;
}
