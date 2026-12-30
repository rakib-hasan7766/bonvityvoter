import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import {
  getSupabaseAdmin,
  getSupabaseAdminFallback,
  getWebPush,
  verifyCallerUserId,
} from "@/lib/web-push-server";

export type PushEventType =
  | "notice"
  | "opinion"
  | "request"
  | "volunteer_application"
  | "volunteer_task"
  | "inbox_message"
  | "inbox_reply"
  | "test";

interface PushRequestBody {
  eventType: PushEventType;
  targetUserId?: string;
  title: string;
  body: string;
  url?: string;
  tag?: string;
}

interface SubRow {
  id: string;
  endpoint: string;
  p256dh: string;
  auth: string;
}

export async function POST(req: NextRequest) {
  try {
    const wp = await getWebPush();
    if (!wp) {
      return NextResponse.json(
        { ok: false, skipped: true, reason: "VAPID keys not configured" },
        { status: 200 }
      );
    }

    const payload = (await req.json()) as PushRequestBody;
    const { eventType, targetUserId, title, body, url, tag } = payload;

    if (!eventType || !title || !body) {
      return NextResponse.json(
        { ok: false, error: "Missing required fields" },
        { status: 400 }
      );
    }

    if (
      (eventType === "volunteer_task" || eventType === "inbox_reply") &&
      !targetUserId
    ) {
      return NextResponse.json(
        { ok: false, error: "targetUserId required" },
        { status: 400 }
      );
    }

    const authHeader = req.headers.get("authorization") || "";
    const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : null;

    const supaUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
    const anonKey = process.env.NEXT_PUBLIC_SUPABASE_KEY?.trim();
    const rpcClient =
      supaUrl && anonKey
        ? createClient(supaUrl, anonKey, {
            auth: { persistSession: false, autoRefreshToken: false },
            ...(token
              ? { global: { headers: { Authorization: `Bearer ${token}` } } }
              : {}),
          })
        : null;

    let subs: SubRow[] | null = null;
    let lastError: string | null = null;
    let usedAdminClient = getSupabaseAdmin();

    // Try admin client first if available
    if (usedAdminClient) {
      let callerId: string | null = null;
      let callerRole: string | null = null;
      let roleErrMsg: string | null = null;

      if (token) {
        callerId = await verifyCallerUserId(token);
        if (callerId) {
          let { data: profileRow, error: roleErr } = await usedAdminClient
            .from("users")
            .select("role")
            .eq("id", callerId)
            .maybeSingle();
          if (roleErr) {
            const fb = getSupabaseAdminFallback();
            if (fb) {
              usedAdminClient = fb;
              const retry = await usedAdminClient
                .from("users")
                .select("role")
                .eq("id", callerId)
                .maybeSingle();
              profileRow = retry.data;
              roleErr = retry.error;
            }
          }
          if (roleErr) roleErrMsg = roleErr.message;
          callerRole = profileRow?.role || "user";
        }
      }

      if (!roleErrMsg) {
        if (
          (eventType === "notice" ||
            eventType === "volunteer_task" ||
            eventType === "inbox_reply") &&
          (!callerRole || !["admin", "super_admin"].includes(callerRole))
        ) {
          return NextResponse.json({ ok: false, error: "Forbidden" }, { status: 403 });
        }
        if (eventType === "test" && !callerId) {
          return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
        }

        const buildQuery = (client: NonNullable<typeof usedAdminClient>) => {
          let q = client
            .from("push_subscriptions")
            .select("id, endpoint, p256dh, auth");
          if (
            eventType === "opinion" ||
            eventType === "request" ||
            eventType === "volunteer_application" ||
            eventType === "inbox_message"
          ) {
            q = q.in("role", ["admin", "super_admin"]);
          } else if (
            eventType === "volunteer_task" ||
            eventType === "inbox_reply"
          ) {
            q = q.eq("user_id", targetUserId!);
          } else if (eventType === "test") {
            q = q.eq("user_id", callerId!);
          }
          return q;
        };

        let { data, error } = await buildQuery(usedAdminClient);
        if (error) {
          const fb = getSupabaseAdminFallback();
          if (fb) {
            usedAdminClient = fb;
            const retry = await buildQuery(usedAdminClient);
            data = retry.data;
            error = retry.error;
          }
        }
        if (!error && data) {
          subs = data as SubRow[];
        } else if (error) {
          lastError = error.message;
        }
      } else {
        lastError = roleErrMsg;
      }
    }

    // Fallback to SECURITY DEFINER RPC using NEXT_PUBLIC_SUPABASE_URL + NEXT_PUBLIC_SUPABASE_KEY
    if (subs === null && rpcClient) {
      const rpcEventType =
        eventType === "inbox_reply"
          ? "volunteer_task"
          : eventType === "inbox_message"
          ? "request"
          : eventType;
      const { data: rpcData, error: rpcErr } = await rpcClient.rpc(
        "get_push_targets",
        {
          p_event_type: rpcEventType,
          p_target_user_id: targetUserId || null,
        }
      );
      if (!rpcErr && Array.isArray(rpcData)) {
        subs = rpcData as SubRow[];
        lastError = null;
      } else if (rpcErr) {
        lastError = rpcErr.message;
      }
    }

    if (subs === null) {
      return NextResponse.json(
        { ok: false, error: lastError || "Push configuration error" },
        { status: 500 }
      );
    }

    if (subs.length === 0) {
      return NextResponse.json({ ok: true, sent: 0, total: 0 });
    }

    const notificationJson = JSON.stringify({
      title,
      body,
      url: url || "/",
      tag: tag || `bonvity-${eventType}`,
      icon: "/icon.svg",
    });

    const expiredIds: string[] = [];
    const errors: string[] = [];
    let sent = 0;

    await Promise.all(
      subs.map(async (sub) => {
        try {
          await wp.sendNotification(
            {
              endpoint: sub.endpoint,
              keys: { p256dh: sub.p256dh, auth: sub.auth },
            },
            notificationJson
          );
          sent += 1;
        } catch (err: any) {
          const statusCode = err?.statusCode;
          if (statusCode === 404 || statusCode === 410) {
            expiredIds.push(sub.id);
          } else {
            errors.push(
              `${statusCode || "ERR"}: ${err?.body || err?.message || "Send failed"}`
            );
          }
        }
      })
    );

    if (expiredIds.length > 0) {
      if (usedAdminClient && !lastError) {
        await usedAdminClient
          .from("push_subscriptions")
          .delete()
          .in("id", expiredIds);
      } else if (rpcClient) {
        await rpcClient.rpc("cleanup_push_subscriptions", {
          p_ids: expiredIds,
        });
      }
    }

    return NextResponse.json({
      ok: true,
      sent,
      total: subs.length,
      cleaned: expiredIds.length,
      errors: errors.slice(0, 3),
    });
  } catch (err: any) {
    return NextResponse.json(
      { ok: false, error: err?.message || "Push send failed" },
      { status: 500 }
    );
  }
}
