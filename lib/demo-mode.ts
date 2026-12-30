import { ROLE_LABELS, type UserRole } from "./roles";

export interface DemoAccount {
  role: UserRole;
  label: string;
  email: string;
  password: string;
  name: string;
  phone: string;
}

export interface DemoSession {
  role: UserRole;
  email: string;
  name: string;
  phone: string;
  id: string;
  startedAt: string;
}

export const DEMO_PASSWORD = "Demo@1234";
export const DEMO_SESSION_STORAGE_KEY = "bonvity_demo_session_v1";
export const DEMO_READONLY_WARNING =
  "ডেমো মোডে কোনো তথ্য বা স্ট্যাটাস পরিবর্তন করা যাবে না। এটি শুধুমাত্র দেখার জন্য।";

export const DEMO_ACCOUNTS: DemoAccount[] = [
  {
    role: "super_admin",
    label: ROLE_LABELS.super_admin,
    email: "demo.superadmin@bonvity.local",
    password: DEMO_PASSWORD,
    name: "ডেমো সুপার অ্যাডমিন",
    phone: "01700000001",
  },
  {
    role: "admin",
    label: ROLE_LABELS.admin,
    email: "demo.admin@bonvity.local",
    password: DEMO_PASSWORD,
    name: "ডেমো অ্যাডমিন",
    phone: "01700000002",
  },
  {
    role: "manager",
    label: ROLE_LABELS.manager,
    email: "demo.manager@bonvity.local",
    password: DEMO_PASSWORD,
    name: "ডেমো ম্যানেজার",
    phone: "01700000003",
  },
  {
    role: "volunteer",
    label: ROLE_LABELS.volunteer,
    email: "demo.volunteer@bonvity.local",
    password: DEMO_PASSWORD,
    name: "ডেমো স্বেচ্ছাসেবক",
    phone: "01700000004",
  },
  {
    role: "user",
    label: ROLE_LABELS.user,
    email: "demo.user@bonvity.local",
    password: DEMO_PASSWORD,
    name: "ডেমো সাধারণ ইউজার",
    phone: "01700000005",
  },
];

export function matchDemoCredentials(
  identifier: string,
  password: string
): DemoAccount | null {
  const cleanId = identifier.trim().toLowerCase();
  if (!cleanId || !password) return null;
  return (
    DEMO_ACCOUNTS.find(
      (acc) =>
        (acc.email.toLowerCase() === cleanId || acc.phone === cleanId) &&
        acc.password === password
    ) || null
  );
}

export function getDemoSession(): DemoSession | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(DEMO_SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed?.role) return null;
    return parsed as DemoSession;
  } catch {
    return null;
  }
}

export function setDemoSession(role: UserRole): DemoSession {
  const acc =
    DEMO_ACCOUNTS.find((a) => a.role === role) || DEMO_ACCOUNTS[DEMO_ACCOUNTS.length - 1];
  const session: DemoSession = {
    role: acc.role,
    email: acc.email,
    name: acc.name,
    phone: acc.phone,
    id: `demo-${acc.role}`,
    startedAt: new Date().toISOString(),
  };
  if (typeof window !== "undefined") {
    localStorage.setItem(DEMO_SESSION_STORAGE_KEY, JSON.stringify(session));
  }
  return session;
}

export function clearDemoSession(): void {
  if (typeof window !== "undefined") {
    localStorage.removeItem(DEMO_SESSION_STORAGE_KEY);
  }
}

export const DEMO_AREAS = [
  { id: 101, area_number: "01", name: "বনভেটি পূর্বপাড়া", gender: "male" },
  { id: 102, area_number: "02", name: "বনভেটি পশ্চিমপাড়া", gender: "female" },
  { id: 103, area_number: "03", name: "বনভেটি মধ্যপাড়া", gender: "male" },
];

export const DEMO_VOTERS = [
  {
    id: 9001,
    area_id: 101,
    serial_no: "***",
    name: "মোঃ রফিকুল ইসলাম",
    voter_no: "100100001",
    father_name: "মোঃ আব্দুল করিম",
    mother_name: "মোছাঃ আমেনা বেগম",
    profession: "ব্যবসা",
    birth_date: "**/**/****",
    address: "বনভেটি পূর্বপাড়া, ৩ নং ওয়ার্ড, খর্না, শাজাহানপুর, বগুড়া",
    status: "pending",
    voter_tag: "সুপারিশকৃত",
    note: "ডেমো নোট",
    slip_given: false,
    is_starred: false,
    phone: "01711-000001",
    gender: "male",
  },
  {
    id: 9002,
    area_id: 102,
    serial_no: "***",
    name: "মোছাঃ ফাতেমা খাতুন",
    voter_no: "100100002",
    father_name: "মোঃ নজরুল ইসলাম",
    mother_name: "মোছাঃ হাসিনা বেগম",
    profession: "গৃহিণী",
    birth_date: "**/**/****",
    address: "বনভেটি পশ্চিমপাড়া, ৩ নং ওয়ার্ড, খর্না, শাজাহানপুর, বগুড়া",
    status: "active",
    voter_tag: "সম্ভাব্য ভোটার",
    note: "",
    slip_given: true,
    is_starred: true,
    phone: "01711-000002",
    gender: "female",
  },
  {
    id: 9003,
    area_id: 103,
    serial_no: "***",
    name: "মোঃ সাইফুল ইসলাম",
    voter_no: "100100003",
    father_name: "মোঃ আব্দুল জব্বার",
    mother_name: "মোছাঃ রহিমা বেগম",
    profession: "কৃষি",
    birth_date: "**/**/****",
    address: "বনভেটি মধ্যপাড়া, ৩ নং ওয়ার্ড, খর্না, শাজাহানপুর, বগুড়া",
    status: "pending",
    voter_tag: "",
    note: "",
    slip_given: false,
    is_starred: false,
    phone: "",
    gender: "male",
  },
];

export const DEMO_USERS = [
  {
    id: "demo-super_admin",
    name: "ডেমো সুপার অ্যাডমিন",
    email: "demo.superadmin@bonvity.local",
    phone: "01700000001",
    role: "super_admin",
    status: "approved",
    is_active: true,
    can_view_dob: true,
    created_at: new Date().toISOString(),
  },
  {
    id: "demo-admin",
    name: "ডেমো অ্যাডমিন",
    email: "demo.admin@bonvity.local",
    phone: "01700000002",
    role: "admin",
    status: "approved",
    is_active: true,
    can_view_dob: false,
    created_at: new Date().toISOString(),
  },
  {
    id: "demo-manager",
    name: "ডেমো ম্যানেজার",
    email: "demo.manager@bonvity.local",
    phone: "01700000003",
    role: "manager",
    status: "approved",
    is_active: true,
    can_view_dob: false,
    created_at: new Date().toISOString(),
  },
  {
    id: "demo-volunteer",
    name: "ডেমো স্বেচ্ছাসেবক",
    email: "demo.volunteer@bonvity.local",
    phone: "01700000004",
    role: "volunteer",
    status: "approved",
    is_active: true,
    can_view_dob: false,
    created_at: new Date().toISOString(),
  },
];

export const DEMO_OPINIONS = [
  {
    id: 5001,
    name: "ডেমো নাগরিক",
    phone: "01711000099",
    message: "ভোট কেন্দ্রের সঠিক তথ্য জানতে চাই।",
    status: "pending",
    reply: "",
    created_at: new Date().toISOString(),
  },
];

export const DEMO_VOLUNTEER_APPS = [
  {
    id: 6001,
    name: "ডেমো স্বেচ্ছাসেবক আবেদনকারী",
    phone: "01711000088",
    area: "বনভেটি পূর্বপাড়া",
    status: "pending",
    created_at: new Date().toISOString(),
  },
];

export const DEMO_INBOX_MESSAGES = [
  {
    id: 7001,
    sender_id: "demo-admin",
    sender_name: "ডেমো অ্যাডমিন",
    sender_role: "admin",
    recipient_id: "demo-super_admin",
    recipient_name: "ডেমো সুপার অ্যাডমিন",
    recipient_role: "super_admin",
    message: "এটি একটি ডেমো ইনবক্স বার্তা (শুধুমাত্র দেখার জন্য)।",
    created_at: new Date().toISOString(),
  },
];
