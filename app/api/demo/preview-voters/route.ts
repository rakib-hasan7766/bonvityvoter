import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { DEMO_AREAS, DEMO_VOTERS } from "@/lib/demo-mode";
import {
  getSupabaseAdmin,
  getSupabaseAdminFallback,
} from "@/lib/web-push-server";

export const dynamic = "force-dynamic";

const VOTER_SELECT =
  "id,area_id,name,gender,father_husband_name,mother_name,occupation,age,address_full,ward_name,family_id,slip_given,is_starred,campaign_tag,voter_status,is_deleted";

function maskVoterRow(v: Record<string, unknown>) {
  return {
    id: v.id,
    area_id: v.area_id,
    serial_no: "***",
    name: v.name || "",
    gender: v.gender === "female" ? "female" : "male",
    father_husband_name: v.father_husband_name || "",
    mother_name: v.mother_name || "",
    occupation: v.occupation || "",
    birth_date: "**/**/****",
    age: v.age ?? null,
    address_full: v.address_full || "",
    ward_name: v.ward_name || "",
    family_id: v.family_id || "",
    slip_given: Boolean(v.slip_given),
    is_starred: Boolean(v.is_starred),
    campaign_tag: v.campaign_tag || null,
    voter_status: v.voter_status || "active",
    follow_up_note: "",
  };
}

export async function GET() {
  let debugError = "";
  try {
    let admin = getSupabaseAdmin() || getSupabaseAdminFallback();

    if (admin) {
      let areasRes = await admin
        .from("areas")
        .select("id,name,gender")
        .is("deleted_at", null)
        .order("name");

      if (areasRes.error) {
        const fb = getSupabaseAdminFallback();
        if (fb && fb !== admin) {
          admin = fb;
          areasRes = await admin
            .from("areas")
            .select("id,name,gender")
            .is("deleted_at", null)
            .order("name");
        }
      }

      const allVoters: Record<string, unknown>[] = [];
      let page = 0;
      const pageSize = 1000;
      let voterQueryOk = true;
      let useStarFallback = false;

      while (page < 15) {
        const from = page * pageSize;
        const to = from + pageSize - 1;
        const res = await admin
          .from("voters")
          .select(useStarFallback ? "*" : VOTER_SELECT)
          .or("is_deleted.eq.false,is_deleted.is.null")
          .order("id", { ascending: true })
          .range(from, to);

        if (res.error) {
          if (!useStarFallback) {
            useStarFallback = true;
            continue;
          }
          voterQueryOk = false;
          debugError = res.error.message || "voter_query_error";
          break;
        }
        const data = (res.data || []) as unknown as Record<string, unknown>[];
        if (data.length === 0) break;
        allVoters.push(...data.filter((r) => r.is_deleted !== true));
        if (data.length < pageSize) break;
        page += 1;
      }

      if (!areasRes.error && voterQueryOk) {
        return NextResponse.json({
          areas: areasRes.data || [],
          voters: allVoters.map(maskVoterRow),
          source: "live_masked",
        });
      }
      if (areasRes.error) {
        debugError = areasRes.error.message || debugError;
      }
    }

    // Fallback to anon client + SECURITY DEFINER RPCs
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
    const anonKey = process.env.NEXT_PUBLIC_SUPABASE_KEY?.trim();
    if (url && anonKey) {
      const anonClient = createClient(url, anonKey, {
        auth: { persistSession: false, autoRefreshToken: false },
      });

      const [areasRpcRes, areasTableRes, votersRpcRes] = await Promise.all([
        anonClient.rpc("get_demo_preview_areas"),
        anonClient
          .from("areas")
          .select("id,name,gender")
          .is("deleted_at", null)
          .order("name"),
        anonClient.rpc("get_demo_preview_voters"),
      ]);

      const realAreas =
        !areasRpcRes.error &&
        Array.isArray(areasRpcRes.data) &&
        areasRpcRes.data.length > 0
          ? areasRpcRes.data
          : !areasTableRes.error &&
            Array.isArray(areasTableRes.data) &&
            areasTableRes.data.length > 0
          ? areasTableRes.data
          : null;

      const realVoters =
        !votersRpcRes.error && Array.isArray(votersRpcRes.data)
          ? votersRpcRes.data.map(maskVoterRow)
          : null;

      if (votersRpcRes.error) {
        debugError = votersRpcRes.error.message || debugError;
      }

      if (realAreas || realVoters) {
        return NextResponse.json({
          areas: realAreas || DEMO_AREAS,
          voters: realVoters || [],
          source: realVoters ? "live_rpc_masked" : "live_areas_only",
          debugError,
        });
      }
    }

    return NextResponse.json({
      areas: DEMO_AREAS,
      voters: DEMO_VOTERS,
      source: "fallback",
      debugError: debugError || "missing_service_role_or_rpc",
    });
  } catch (err: any) {
    return NextResponse.json({
      areas: DEMO_AREAS,
      voters: DEMO_VOTERS,
      source: "fallback",
      debugError: err?.message || "unknown_error",
    });
  }
}
