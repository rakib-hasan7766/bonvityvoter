import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import {
  normalizeBdPhone,
  phoneToSyntheticEmail,
} from "@/lib/auth-identifier";
import {
  getSupabaseAdmin,
  getSupabaseAdminFallback,
} from "@/lib/web-push-server";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const rawIdentifier = String(body?.identifier || "").trim();

    if (!rawIdentifier) {
      return NextResponse.json(
        { ok: false, error: "ইমেইল বা মোবাইল নম্বর লিখুন।" },
        { status: 400 }
      );
    }

    if (rawIdentifier.includes("@")) {
      return NextResponse.json({ ok: true, email: rawIdentifier });
    }

    const phone11 = normalizeBdPhone(rawIdentifier);
    if (!phone11) {
      return NextResponse.json(
        { ok: false, error: "সঠিক ১১ ডিজিটের মোবাইল নম্বর বা ইমেইল দিন।" },
        { status: 400 }
      );
    }

    const phoneVariants = [phone11, `+88${phone11}`, `88${phone11}`];

    // 1. Try service-role admin query if configured
    let admin = getSupabaseAdmin();
    if (!admin) admin = getSupabaseAdminFallback();
    if (admin) {
      const res = await admin
        .from("users")
        .select("email")
        .in("phone", phoneVariants)
        .limit(1)
        .maybeSingle();

      if (!res.error && res.data?.email) {
        return NextResponse.json({ ok: true, email: res.data.email });
      }
    }

    // 2. Fallback to SECURITY DEFINER RPC via anon key
    const supaUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
    const anonKey = process.env.NEXT_PUBLIC_SUPABASE_KEY?.trim();
    if (supaUrl && anonKey) {
      const anonClient = createClient(supaUrl, anonKey, {
        auth: { persistSession: false, autoRefreshToken: false },
      });
      const rpcRes = await anonClient.rpc("resolve_login_email_by_phone", {
        p_phone: phone11,
      });
      if (!rpcRes.error && typeof rpcRes.data === "string" && rpcRes.data.trim()) {
        return NextResponse.json({ ok: true, email: rpcRes.data.trim() });
      }
    }

    // 3. Fallback to synthetic phone email (for phone-only registrations)
    return NextResponse.json({
      ok: true,
      email: phoneToSyntheticEmail(phone11),
      synthetic: true,
    });
  } catch (err: any) {
    return NextResponse.json(
      { ok: false, error: err?.message || "লগইন তথ্য যাচাই করা যায়নি।" },
      { status: 500 }
    );
  }
}
