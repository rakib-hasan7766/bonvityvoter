import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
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

    let adminErrMsg = "";

    if (admin) {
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

      if (!res.error) {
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
      }
      adminErrMsg = res.error.message || "";
    }

    // Fallback to SECURITY DEFINER RPC using NEXT_PUBLIC_SUPABASE_URL + NEXT_PUBLIC_SUPABASE_KEY
    const supaUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
    const anonKey = process.env.NEXT_PUBLIC_SUPABASE_KEY?.trim();
    if (supaUrl && anonKey) {
      const anonClient = createClient(supaUrl, anonKey, {
        auth: { persistSession: false, autoRefreshToken: false },
      });
      const rpcRes = await anonClient.rpc(
        "public_find_voter_center_by_parents",
        {
          p_name: name,
          p_father_name: fatherName,
          p_mother_name: motherName,
        }
      );
      if (!rpcRes.error) {
        const matches = (
          (rpcRes.data as {
            name: string;
            voting_center: string;
            serial_no: string;
          }[]) || []
        ).map((m) => ({
          name: String(m.name || ""),
          voting_center: String(m.voting_center || "-"),
          serial_no: String(m.serial_no || "-"),
        }));
        return NextResponse.json({ ok: true, matches });
      }
      adminErrMsg = rpcRes.error.message || adminErrMsg;
    }

    return NextResponse.json(
      {
        ok: false,
        error:
          "সার্ভার কনফিগারেশন বা ডাটাবেজ RPC পাওয়া যায়নি। Supabase SQL Editor-এ 018_public_voter_search_by_parents.sql রান করুন অথবা Vercel-এ SUPABASE_SERVICE_ROLE_KEY আপডেট করুন। (" +
          (adminErrMsg || "Missing key") +
          ")",
      },
      { status: 500 }
    );
  } catch (err: any) {
    return NextResponse.json(
      { ok: false, error: err?.message || "খোঁজা যায়নি, আবার চেষ্টা করুন।" },
      { status: 500 }
    );
  }
}
