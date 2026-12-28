import { NextRequest, NextResponse } from "next/server";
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
  | "test";

interface PushRequestBody {
  eventType: PushEventType;
  targetUserId?: string;
  title: string;
  body: string;
  url?: string;
  tag?: string;
}

export async function POST(req: NextRequest) {
  try {
    const wp = await getWebPush();
    let admin = getSupabaseAdmin();
    if (!wp || !admin) {
      return NextResponse.json(
        { ok: false, skipped: true, reason: "Push env vars not configured" },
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

    const authHeader = req.headers.get("authorization") || "";
    const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : null;

    let callerId: string | null = null;
    let callerRole: string | null = null;
    if (token) {
      callerId = await verifyCallerUserId(token);
      if (callerId) {
        let { data: profileRow, error: roleErr } = await admin
          .from("users")
          .select("role")
          .eq("id", callerId)
          .maybeSingle();
        if (roleErr) {
          const fb = getSupabaseAdminFallback();
          if (fb) {
            admin = fb;
            const retry = await admin
              .from("users")
              .select("role")
              .eq("id", callerId)
              .maybeSingle();
            profileRow = retry.data;
          }
        }
        callerRole = profileRow?.role || "user";
      }
    }

    if (eventType === "notice" || eventType === "volunteer_task") {
      if (!callerRole || !["admin", "super_admin"].includes(callerRole)) {
        return NextResponse.json({ ok: false, error: "Forbidden" }, { status: 403 });
      }
    }

    if (eventType === "test" && !callerId) {
      return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
    }

    const buildQuery = (client: typeof admin) => {
      let q = client!
        .from("push_subscriptions")
        .select("id, endpoint, p256dh, auth");
      if (eventType === "notice") {
        // Broadcast to all subscribed devices
      } else if (eventType === "opinion") {
        q = q.in("role", ["admin", "super_admin", "manager"]);
      } else if (
        eventType === "request" ||
        eventType === "volunteer_application"
      ) {
        q = q.in("role", ["admin", "super_admin"]);
      } else if (eventType === "volunteer_task") {
        q = q.eq("user_id", targetUserId!);
      } else if (eventType === "test") {
        q = q.eq("user_id", callerId!);
      }
      return q;
    };

    if (eventType === "volunteer_task" && !targetUserId) {
      return NextResponse.json(
        { ok: false, error: "targetUserId required" },
        { status: 400 }
      );
    }

    let { data: subs, error } = await buildQuery(admin);
    if (error) {
      const fb = getSupabaseAdminFallback();
      if (fb) {
        admin = fb;
        const retry = await buildQuery(admin);
        subs = retry.data;
        error = retry.error;
      }
    }
    if (error) {
      return NextResponse.json(
        { ok: false, error: error.message },
        { status: 500 }
      );
    }

    if (!subs || subs.length === 0) {
      return NextResponse.json({ ok: true, sent: 0 });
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
            errors.push(`${statusCode || "ERR"}: ${err?.body || err?.message || "Send failed"}`);
          }
        }
      })
    );

    if (expiredIds.length > 0) {
      await admin.from("push_subscriptions").delete().in("id", expiredIds);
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
