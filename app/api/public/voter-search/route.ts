import { NextRequest, NextResponse } from "next/server";
import {
  getSupabaseAdmin,
  getSupabaseAdminFallback,
} from "@/lib/web-push-server";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const name = String(body?.name || "").trim();
    const fatherName = String(body?.fatherName || "").trim();
    const motherName = String(body?.motherName || "").trim();

    if (!name || !fatherName || !motherName) {
      return NextResponse.json(
        {
          ok: false,
          error: "ভোটারের নাম, পিতার নাম এবং মাতার নাম তিনটিই লিখুন।",
        },
        { status: 400 }
      );
    }

    let admin = getSupabaseAdmin();
    if (!admin) {
      admin = getSupabaseAdminFallback();
    }
    if (!admin) {
      return NextResponse.json(
        { ok: false, error: "সার্ভার কনফিগারেশন পাওয়া যায়নি।" },
        { status: 500 }
      );
    }

    const runQuery = async (client: NonNullable<typeof admin>) => {
      return client
        .from("voters")
        .select("name,serial_no,area_id")
        .eq("is_deleted", false)
        .is("deleted_at", null)
        .or("voter_status.is.null,voter_status.eq.active")
        .ilike("name", `%${name}%`)
        .ilike("father_husband_name", `%${fatherName}%`)
        .ilike("mother_name", `%${motherName}%`)
        .order("serial_no", { ascending: true })
        .limit(5);
    };

    let res = await runQuery(admin);
    if (res.error) {
      const fb = getSupabaseAdminFallback();
      if (fb && fb !== admin) {
        admin = fb;
        res = await runQuery(admin);
      }
    }

    if (res.error) {
      return NextResponse.json(
        { ok: false, error: res.error.message || "খোঁজা যায়নি।" },
        { status: 500 }
      );
    }

    const rows = res.data || [];
    const areaIds = Array.from(
      new Set(rows.map((r: any) => r.area_id).filter(Boolean))
    );

    const areaMap = new Map<string, string>();
    if (areaIds.length > 0) {
      const { data: areaRows } = await admin
        .from("areas")
        .select("id,name")
        .in("id", areaIds)
        .is("deleted_at", null);
      (areaRows || []).forEach((a: any) => {
        if (a?.id && a?.name) areaMap.set(a.id, a.name);
      });
    }

    const matches = rows.map((r: any) => ({
      name: String(r.name || ""),
      voting_center: (r.area_id && areaMap.get(r.area_id)) || "-",
      serial_no: String(r.serial_no || "-"),
    }));

    return NextResponse.json({ ok: true, matches });
  } catch (err: any) {
    return NextResponse.json(
      { ok: false, error: err?.message || "খোঁজা যায়নি, আবার চেষ্টা করুন।" },
      { status: 500 }
    );
  }
}
