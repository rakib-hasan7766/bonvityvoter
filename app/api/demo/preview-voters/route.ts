import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { DEMO_AREAS, DEMO_VOTERS } from "@/lib/demo-mode";
import {
  getSupabaseAdmin,
  getSupabaseAdminFallback,
} from "@/lib/web-push-server";

export const dynamic = "force-dynamic";

const VOTER_SELECT =
  "id,area_id,name,voter_no,father_husband_name,mother_name,occupation,address_full,ward_name,gender,age,family_id,is_starred,slip_given,campaign_tag,voter_status";

function maskVoterRow(v: Record<string, unknown>) {
  return {
    ...v,
    serial_no: "***",
    birth_date: "**/**/****",
    follow_up_note: "",
  };
}

export async function GET() {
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

      while (page < 10) {
        const from = page * pageSize;
        const to = from + pageSize - 1;
        const { data, error } = await admin
          .from("voters")
          .select(VOTER_SELECT)
          .eq("is_deleted", false)
          .is("deleted_at", null)
          .order("id", { ascending: true })
          .range(from, to);

        if (error) {
          voterQueryOk = false;
          break;
        }
        if (!data || data.length === 0) break;
        allVoters.push(...data);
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
    }

    // Fallback to anon client + SECURITY DEFINER RPC
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
    const anonKey = process.env.NEXT_PUBLIC_SUPABASE_KEY?.trim();
    if (url && anonKey) {
      const anonClient = createClient(url, anonKey, {
        auth: { persistSession: false, autoRefreshToken: false },
      });

      const [{ data: areasData, error: areasErr }, rpcRes] = await Promise.all([
        anonClient
          .from("areas")
          .select("id,name,gender")
          .is("deleted_at", null)
          .order("name"),
        anonClient.rpc("get_demo_preview_voters"),
      ]);

      if (!areasErr && Array.isArray(areasData) && areasData.length > 0) {
        const votersList =
          !rpcRes.error && Array.isArray(rpcRes.data)
            ? rpcRes.data.map(maskVoterRow)
            : [];
        if (votersList.length > 0) {
          return NextResponse.json({
            areas: areasData,
            voters: votersList,
            source: "live_rpc_masked",
          });
        }
      }
    }

    return NextResponse.json({
      areas: DEMO_AREAS,
      voters: DEMO_VOTERS,
      source: "fallback",
    });
  } catch {
    return NextResponse.json({
      areas: DEMO_AREAS,
      voters: DEMO_VOTERS,
      source: "fallback",
    });
  }
}
