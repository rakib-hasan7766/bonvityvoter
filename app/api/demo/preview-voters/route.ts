import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { DEMO_AREAS, DEMO_VOTERS } from "@/lib/demo-mode";

export const dynamic = "force-dynamic";

export async function GET() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey =
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_KEY;

  if (!url || !serviceKey) {
    return NextResponse.json({
      areas: DEMO_AREAS,
      voters: DEMO_VOTERS,
      source: "fallback",
    });
  }

  try {
    const client = createClient(url, serviceKey, {
      auth: { persistSession: false },
    });

    const [{ data: areasData }, rpcRes] = await Promise.all([
      client.from("areas").select("*").order("area_number"),
      client.rpc("get_demo_preview_voters"),
    ]);

    if (!rpcRes.error && Array.isArray(rpcRes.data) && rpcRes.data.length > 0) {
      return NextResponse.json({
        areas: areasData && areasData.length > 0 ? areasData : DEMO_AREAS,
        voters: rpcRes.data.map((v: Record<string, unknown>) => ({
          ...v,
          serial_no: "***",
          birth_date: "**/**/****",
        })),
        source: "live_masked",
      });
    }

    // If service role key is configured, query voters directly with strict masking
    if (process.env.SUPABASE_SERVICE_ROLE_KEY) {
      const { data: liveVoters } = await client
        .from("voters")
        .select(
          "id,area_id,name,voter_no,father_name,mother_name,profession,address,status,voter_tag,slip_given,is_starred,gender"
        )
        .order("id", { ascending: true })
        .limit(500);

      if (liveVoters && liveVoters.length > 0) {
        return NextResponse.json({
          areas: areasData && areasData.length > 0 ? areasData : DEMO_AREAS,
          voters: liveVoters.map((v) => ({
            ...v,
            serial_no: "***",
            birth_date: "**/**/****",
            note: "",
            phone: "",
          })),
          source: "live_masked",
        });
      }
    }

    return NextResponse.json({
      areas: areasData && areasData.length > 0 ? areasData : DEMO_AREAS,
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
