import { supabase } from "./supabase";

export interface OfflineSlipEvent {
  client_event_id: string;
  voter_id: string;
  slip_given: boolean;
  acted_at: string;
}

export interface OfflineDashboardSnapshot {
  key: string;
  userId: string;
  savedAt: string;
  profile: any;
  areas: any[];
  myAreaIds: string[];
  voters: any[];
  printLayout?: any;
  siteSettings?: any;
  publicInfo?: any;
}

const DB_NAME = "bonbheti_offline_db";
const DB_VERSION = 2;
const STORE_NAME = "pending_slip_events";
const SNAPSHOT_STORE = "offline_snapshot";

function openDb(): Promise<IDBDatabase | null> {
  if (typeof window === "undefined" || !("indexedDB" in window)) {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    try {
      const req = window.indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, { keyPath: "client_event_id" });
        }
        if (!db.objectStoreNames.contains(SNAPSHOT_STORE)) {
          db.createObjectStore(SNAPSHOT_STORE, { keyPath: "key" });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function getPendingSlipEvents(): Promise<OfflineSlipEvent[]> {
  const db = await openDb();
  if (!db) return [];
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, "readonly");
      const store = tx.objectStore(STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () => {
        const list = ((req.result as OfflineSlipEvent[]) || []).sort((a, b) =>
          a.acted_at.localeCompare(b.acted_at)
        );
        resolve(list);
      };
      req.onerror = () => resolve([]);
    } catch {
      resolve([]);
    }
  });
}

export async function enqueueSlipEvents(
  events: OfflineSlipEvent[]
): Promise<number> {
  if (events.length === 0) return 0;
  const db = await openDb();
  if (!db) return 0;
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, "readwrite");
      const store = tx.objectStore(STORE_NAME);
      for (const ev of events) {
        store.put(ev);
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
  const all = await getPendingSlipEvents();
  return all.length;
}

export async function removeSyncedSlipEvents(
  clientEventIds: string[]
): Promise<number> {
  if (clientEventIds.length === 0) {
    const all = await getPendingSlipEvents();
    return all.length;
  }
  const db = await openDb();
  if (!db) return 0;
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, "readwrite");
      const store = tx.objectStore(STORE_NAME);
      for (const id of clientEventIds) {
        store.delete(id);
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
  const remaining = await getPendingSlipEvents();
  return remaining.length;
}

export async function flushOfflineSlipQueue(): Promise<{
  syncedCount: number;
  remainingCount: number;
}> {
  if (typeof navigator !== "undefined" && !navigator.onLine) {
    const pending = await getPendingSlipEvents();
    return { syncedCount: 0, remainingCount: pending.length };
  }
  const pending = await getPendingSlipEvents();
  if (pending.length === 0) {
    return { syncedCount: 0, remainingCount: 0 };
  }

  const { data, error } = await supabase.rpc("sync_slip_events", {
    p_events: pending,
  });
  if (error) {
    throw new Error(error.message);
  }

  const syncedIds: string[] = Array.isArray(data?.synced_ids)
    ? data.synced_ids
    : pending.map((p) => p.client_event_id);
  const remainingCount = await removeSyncedSlipEvents(syncedIds);
  return { syncedCount: syncedIds.length, remainingCount };
}

export async function saveOfflineSnapshot(
  snapshot: Omit<OfflineDashboardSnapshot, "key">
): Promise<void> {
  const db = await openDb();
  if (!db) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(SNAPSHOT_STORE, "readwrite");
      const store = tx.objectStore(SNAPSHOT_STORE);
      store.put({ ...snapshot, key: snapshot.userId });
      store.put({ ...snapshot, key: "latest" });
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

export async function loadOfflineSnapshot(
  userId?: string
): Promise<OfflineDashboardSnapshot | null> {
  const db = await openDb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(SNAPSHOT_STORE, "readonly");
      const store = tx.objectStore(SNAPSHOT_STORE);
      const req = store.get(userId || "latest");
      req.onsuccess = () => {
        if (req.result) {
          resolve(req.result as OfflineDashboardSnapshot);
        } else if (userId) {
          const fallbackReq = store.get("latest");
          fallbackReq.onsuccess = () =>
            resolve((fallbackReq.result as OfflineDashboardSnapshot) || null);
          fallbackReq.onerror = () => resolve(null);
        } else {
          resolve(null);
        }
      };
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function clearOfflineSnapshot(): Promise<void> {
  const db = await openDb();
  if (!db) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(SNAPSHOT_STORE, "readwrite");
      tx.objectStore(SNAPSHOT_STORE).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}
