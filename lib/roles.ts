export type UserRole = "user" | "manager" | "admin" | "super_admin";

export type DashboardTabKey =
  | "search"
  | "stats"
  | "opinions"
  | "requests"
  | "notice"
  | "upload"
  | "print"
  | "settings"
  | "users";

export function normalizeRole(role?: string | null): UserRole {
  if (
    role === "super_admin" ||
    role === "admin" ||
    role === "manager" ||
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

export function isUserRole(role?: string | null): boolean {
  return normalizeRole(role) === "user";
}

export function canMarkSlip(role?: string | null): boolean {
  return !isUserRole(role);
}

export function canViewStats(role?: string | null): boolean {
  return isAdminRole(role) || isManagerRole(role);
}

export function canViewOpinions(role?: string | null): boolean {
  return isAdminRole(role) || isManagerRole(role);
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

// Phase 0: preserves existing behavior; Phase 1 will grant super_admin full access.
export function canManageSettings(role?: string | null): boolean {
  return isAdminRole(role) && !isSuperAdminRole(role);
}

export function canManageUsers(role?: string | null): boolean {
  return isAdminRole(role) && !isSuperAdminRole(role);
}

export function canManageAreas(role?: string | null): boolean {
  return isAdminRole(role) && !isSuperAdminRole(role);
}

export function canWipeAllData(role?: string | null): boolean {
  return isAdminRole(role) && !isSuperAdminRole(role);
}

export function getAllowedDashboardTabs(role?: string | null): DashboardTabKey[] {
  const r = normalizeRole(role);
  if (r === "user") return ["search"];
  if (r === "manager") return ["search", "stats", "opinions"];
  if (r === "super_admin") {
    return [
      "search",
      "stats",
      "opinions",
      "requests",
      "notice",
      "upload",
      "print",
      "users",
    ];
  }
  return [
    "search",
    "stats",
    "opinions",
    "requests",
    "notice",
    "upload",
    "print",
    "settings",
    "users",
  ];
}
