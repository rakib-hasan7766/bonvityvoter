import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin, verifyCallerUserId } from "@/lib/web-push-server";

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

    const admin = getSupabaseAdmin();
    if (!admin) {
      return NextResponse.json(
        { ok: false, error: "সার্ভার কনফিগারেশন অনুপস্থিত।" },
        { status: 500 }
      );
    }

    const { data: callerProfile } = await admin
      .from("users")
      .select("role")
      .eq("id", callerId)
      .single();

    if (!callerProfile || !["admin", "super_admin"].includes(callerProfile.role)) {
      return NextResponse.json(
        { ok: false, error: "অনুমতি নেই।" },
        { status: 403 }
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
      return NextResponse.json(
        { ok: false, error: selErr.message },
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
