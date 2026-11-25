import { api } from "@/services/api";
import type { Inspection } from "@/lib/types";

export type OfflineUploadStatus =
  | "PENDING"
  | "UPLOADING"
  | "UPLOADED"
  | "FAILED"
  | "RETRY REQUIRED";

export interface OfflineRecordingItem {
  id: string; // idempotency key
  pump_id: number;
  pump_label: string;
  operating_state: string;
  recording_distance_m: number;
  recording_orientation: string;
  device_info: string;
  notes: string;
  is_post_repair: boolean;
  work_order_id?: number;
  filename: string;
  mime_type: string;
  blob: Blob;
  vibration_data?: Array<{ t: number; x: number; y: number; z: number }>;
  status: OfflineUploadStatus;
  retry_count: number;
  last_error?: string;
  created_at: string;
  server_inspection_id?: number;
}

const DB_NAME = "svaraflow_offline_db";
const STORE_NAME = "recording_queue";
const DB_VERSION = 1;

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: "id" });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function enqueueOfflineRecording(
  item: Omit<OfflineRecordingItem, "id" | "status" | "retry_count" | "created_at">
): Promise<OfflineRecordingItem> {
  const db = await openDB();
  const fullItem: OfflineRecordingItem = {
    ...item,
    id: `offline_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`,
    status: "PENDING",
    retry_count: 0,
    created_at: new Date().toISOString(),
  };

  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    tx.objectStore(STORE_NAME).put(fullItem);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  return fullItem;
}

export async function listOfflineQueue(): Promise<OfflineRecordingItem[]> {
  if (typeof indexedDB === "undefined") return [];
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readonly");
    const req = tx.objectStore(STORE_NAME).getAll();
    req.onsuccess = () => {
      const rows = (req.result as OfflineRecordingItem[]) || [];
      rows.sort((a, b) => b.created_at.localeCompare(a.created_at));
      resolve(rows);
    };
    req.onerror = () => reject(req.error);
  });
}

export async function updateOfflineItem(item: OfflineRecordingItem): Promise<void> {
  const db = await openDB();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    tx.objectStore(STORE_NAME).put(item);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function removeOfflineItem(id: string): Promise<void> {
  const db = await openDB();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    tx.objectStore(STORE_NAME).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function uploadQueuedItem(item: OfflineRecordingItem): Promise<Inspection> {
  await updateOfflineItem({ ...item, status: "UPLOADING", last_error: undefined });

  const form = new FormData();
  form.append("file", item.blob, item.filename);
  form.append("pump_id", String(item.pump_id));
  form.append("operating_state", item.operating_state);
  form.append("recording_distance_m", String(item.recording_distance_m));
  form.append("recording_orientation", item.recording_orientation);
  form.append("device_info", item.device_info);
  form.append("notes", item.notes);
  form.append("idempotency_key", item.id);
  form.append("is_post_repair", String(item.is_post_repair));
  if (item.work_order_id) {
    form.append("work_order_id", String(item.work_order_id));
  }
  if (item.vibration_data && item.vibration_data.length > 0) {
    form.append("vibration_data", JSON.stringify(item.vibration_data));
  }

  try {
    const inspection = await api.post<Inspection>("/audio/upload", form);
    await updateOfflineItem({
      ...item,
      status: "UPLOADED",
      server_inspection_id: inspection.id,
      last_error: undefined,
    });
    return inspection;
  } catch (err: any) {
    const nextRetry = item.retry_count + 1;
    await updateOfflineItem({
      ...item,
      status: nextRetry >= 3 ? "FAILED" : "RETRY REQUIRED",
      retry_count: nextRetry,
      last_error: err?.message || "Upload failed",
    });
    throw err;
  }
}

export async function syncAllPendingOffline(): Promise<{ synced: number; failed: number }> {
  const items = await listOfflineQueue();
  const pending = items.filter((i) => i.status === "PENDING" || i.status === "RETRY REQUIRED");
  let synced = 0;
  let failed = 0;
  for (const item of pending) {
    try {
      await uploadQueuedItem(item);
      synced += 1;
    } catch {
      failed += 1;
    }
  }
  return { synced, failed };
}
