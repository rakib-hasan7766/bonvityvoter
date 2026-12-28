import { supabase } from "./supabase";

export interface ViewActivityEvent {
  action: "search" | "card_open";
  entity: "voters";
  entity_id?: string;
  details: Record<string, any>;
  created_at: string;
}

const FLUSH_INTERVAL_MS = 5000;
const MAX_BATCH_SIZE = 10;

let queue: ViewActivityEvent[] = [];
let flushTimer: ReturnType<typeof setTimeout> | null = null;
let listenersAttached = false;

export async function flushViewActivities(): Promise<void> {
  if (flushTimer) {
    clearTimeout(flushTimer);
    flushTimer = null;
  }
  if (queue.length === 0) return;

  const batch = queue.splice(0, queue.length);
  try {
    const { error } = await supabase.rpc("log_view_activities", {
      p_events: batch,
    });
    if (error) {
      // Re-queue on failure (cap at 50 to avoid unbounded growth)
      queue = [...batch, ...queue].slice(0, 50);
    }
  } catch {
    queue = [...batch, ...queue].slice(0, 50);
  }
}

function ensureLifecycleListeners() {
  if (listenersAttached || typeof window === "undefined") return;
  listenersAttached = true;

  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") {
      flushViewActivities();
    }
  });
  window.addEventListener("pagehide", () => {
    flushViewActivities();
  });
}

export function queueViewActivity(
  action: "search" | "card_open",
  details: Record<string, any>,
  entityId?: string
) {
  ensureLifecycleListeners();
  queue.push({
    action,
    entity: "voters",
    entity_id: entityId,
    details,
    created_at: new Date().toISOString(),
  });

  if (queue.length >= MAX_BATCH_SIZE) {
    flushViewActivities();
    return;
  }

  if (!flushTimer) {
    flushTimer = setTimeout(() => {
      flushViewActivities();
    }, FLUSH_INTERVAL_MS);
  }
}
