import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import {
  getSupabaseAdmin,
  getSupabaseAdminFallback,
  verifyCallerUserId,
} from "@/lib/web-push-server";

export async function POST(req: NextRequest) {
  try {
    const authHeader = req.headers.get("authorization") || "";
    const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : "";
    const callerId = token ? await verifyCallerUserId(token) : null;

    if (!callerId) {
      return NextResponse.json(
        { ok: false, error: "লগইন সেশন পাওয়া যায়নি।" },
        { status: 401 }
      );
    }

    let admin = getSupabaseAdmin();
    let callerRole: string | null = null;

    if (admin) {
      const res1 = await admin
        .from("users")
        .select("role")
        .eq("id", callerId)
        .maybeSingle();
      if (res1.error) {
        const fb = getSupabaseAdminFallback();
        if (fb) {
          const res2 = await fb
            .from("users")
            .select("role")
            .eq("id", callerId)
            .maybeSingle();
          if (!res2.error) {
            admin = fb;
            callerRole = res2.data?.role || null;
          }
        }
      } else {
        callerRole = res1.data?.role || null;
      }
    }

    // Fallback: read caller's own role via their own JWT if service key failed
    if (!callerRole) {
      const supaUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
      const anonKey = process.env.NEXT_PUBLIC_SUPABASE_KEY?.trim();
      if (supaUrl && anonKey && token) {
        const userClient = createClient(supaUrl, anonKey, {
          auth: { persistSession: false, autoRefreshToken: false },
          global: { headers: { Authorization: `Bearer ${token}` } },
        });
        const ownRes = await userClient
          .from("users")
          .select("role")
          .eq("id", callerId)
          .maybeSingle();
        callerRole = ownRes.data?.role || null;
      }
    }

    if (!callerRole || !["admin", "super_admin"].includes(callerRole)) {
      return NextResponse.json(
        { ok: false, error: `অনুমতি নেই (role: ${callerRole || "unknown"})।` },
        { status: 403 }
      );
    }

    if (!admin) {
      return NextResponse.json(
        { ok: false, error: "সার্ভার সার্ভিস কী কনফিগার করা নেই।" },
        { status: 500 }
      );
    }

    const body = await req.json();
    const managerId = String(body?.managerId || "").trim();
    const areaId = String(body?.areaId || "").trim();

    if (!managerId || !areaId) {
      return NextResponse.json(
        { ok: false, error: "managerId এবং areaId প্রয়োজন।" },
        { status: 400 }
      );
    }

    const { data: existing, error: selErr } = await admin
      .from("manager_areas")
      .select("manager_id, area_id")
      .eq("manager_id", managerId)
      .eq("area_id", areaId)
      .limit(1);

    if (selErr) {
      const supaUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
      const anonKey = process.env.NEXT_PUBLIC_SUPABASE_KEY?.trim();
      if (supaUrl && anonKey && token) {
        const userClient = createClient(supaUrl, anonKey, {
          auth: { persistSession: false, autoRefreshToken: false },
          global: { headers: { Authorization: `Bearer ${token}` } },
        });
        const rpcRes = await userClient.rpc("toggle_manager_area", {
          p_manager_id: managerId,
          p_area_id: areaId,
        });
        if (!rpcRes.error) {
          return NextResponse.json({
            ok: true,
            assigned: Boolean((rpcRes.data as any)?.assigned),
          });
        }
      }
      return NextResponse.json(
        {
          ok: false,
          error:
            "সার্ভারে SUPABASE_SERVICE_ROLE_KEY সঠিক নয় অথবা Supabase SQL Editor-এ 012_toggle_manager_area_rpc.sql রান করা হয়নি। (" +
            selErr.message +
            ")",
        },
        { status: 500 }
      );
    }

    if (existing && existing.length > 0) {
      const { error: delErr } = await admin
        .from("manager_areas")
        .delete()
        .eq("manager_id", managerId)
        .eq("area_id", areaId);
      if (delErr) {
        return NextResponse.json(
          { ok: false, error: delErr.message },
          { status: 500 }
        );
      }
      return NextResponse.json({ ok: true, assigned: false });
    }

    const { error: insErr } = await admin
      .from("manager_areas")
      .insert({ manager_id: managerId, area_id: areaId });

    if (insErr) {
      return NextResponse.json(
        { ok: false, error: insErr.message },
        { status: 500 }
      );
    }

    return NextResponse.json({ ok: true, assigned: true });
  } catch (err: any) {
    return NextResponse.json(
      { ok: false, error: err?.message || "Server error" },
      { status: 500 }
    );
  }
}
