"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  Mic,
  RefreshCw,
  ShieldAlert,
  Smartphone,
  Square,
  Trash2,
  Upload,
  WifiOff,
} from "lucide-react";
import { api } from "@/services/api";
import {
  enqueueOfflineRecording,
  listOfflineQueue,
  removeOfflineItem,
  syncAllPendingOffline,
  uploadQueuedItem,
  type OfflineRecordingItem,
} from "@/lib/offlineQueue";
import { StatusBadge } from "@/components/StatusBadge";
import type { Inspection, PumpAsset } from "@/lib/types";

const RECOMMENDED_SECONDS = 10;

export default function RecordInspectionPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const preselectedPump = searchParams.get("pumpId");
  const preselectedWorkOrder = searchParams.get("workOrderId");
  const isPostRepairParam = searchParams.get("postRepair") === "true";

  const [pumps, setPumps] = useState<PumpAsset[]>([]);
  const [pumpId, setPumpId] = useState<number>(preselectedPump ? Number(preselectedPump) : 0);
  const [operatingState, setOperatingState] = useState("RUNNING_NORMAL");
  const [distanceM, setDistanceM] = useState(1.0);
  const [orientation, setOrientation] = useState("Front casing (1m)");
  const [notes, setNotes] = useState("");
  const [isPostRepair, setIsPostRepair] = useState(isPostRepairParam);
  const [workOrderId, setWorkOrderId] = useState<number | undefined>(
    preselectedWorkOrder ? Number(preselectedWorkOrder) : undefined
  );

  // Recording state
  const [recording, setRecording] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [filename, setFilename] = useState("capture.webm");
  const [micError, setMicError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [createdInspection, setCreatedInspection] = useState<Inspection | null>(null);

  // Offline Queue
  const [offlineQueue, setOfflineQueue] = useState<OfflineRecordingItem[]>([]);
  const [isOnline, setIsOnline] = useState(true);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // Hybrid Accelerometer Vibration Capture
  const vibrationSamplesRef = useRef<Array<{ t: number; x: number; y: number; z: number }>>([]);
  const vibStartTimeRef = useRef<number>(0);
  const [liveVib, setLiveVib] = useState<{ x: number; y: number; z: number; count: number; rate: number }>({
    x: 0,
    y: 0,
    z: 0,
    count: 0,
    rate: 0,
  });
  const [sensorStatus, setSensorStatus] = useState<string>("READY");

  const handleDeviceMotion = (event: DeviceMotionEvent) => {
    const acc = event.acceleration || event.accelerationIncludingGravity;
    if (!acc) return;
    const now = performance.now();
    const x = acc.x ?? 0;
    const y = acc.y ?? 0;
    const z = acc.z ?? 0;
    vibrationSamplesRef.current.push({
      t: Math.round(now),
      x: Number(x.toFixed(3)),
      y: Number(y.toFixed(3)),
      z: Number(z.toFixed(3)),
    });
    const count = vibrationSamplesRef.current.length;
    const durSec = Math.max(0.1, (now - vibStartTimeRef.current) / 1000);
    setLiveVib({
      x: Number(x.toFixed(2)),
      y: Number(y.toFixed(2)),
      z: Number(z.toFixed(2)),
      count,
      rate: Math.round(count / durSec),
    });
  };

  const refreshQueue = async () => {
    const q = await listOfflineQueue();
    setOfflineQueue(q);
  };

  useEffect(() => {
    api.get<PumpAsset[]>("/assets").then((data) => {
      setPumps(data);
      if (!pumpId && data.length > 0) setPumpId(data[0].id);
    });
    refreshQueue();
    setIsOnline(navigator.onLine);
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, []);

  const startRecording = async () => {
    setMicError(null);
    setSubmitError(null);
    setCreatedInspection(null);

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setMicError("Browser microphone capture is not supported in this context. Please upload an audio file instead.");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
        ? "audio/webm;codecs=opus"
        : "audio/webm";
      const recorder = new MediaRecorder(stream, { mimeType });
      chunksRef.current = [];

      // Initialize accelerometer capture
      vibrationSamplesRef.current = [];
      vibStartTimeRef.current = performance.now();
      if (typeof window !== "undefined" && "DeviceMotionEvent" in window) {
        try {
          // Check iOS 13+ permission request
          if (typeof (DeviceMotionEvent as any).requestPermission === "function") {
            (DeviceMotionEvent as any).requestPermission().then((res: string) => {
              if (res === "granted") {
                window.addEventListener("devicemotion", handleDeviceMotion);
                setSensorStatus("ACTIVE");
              }
            }).catch(() => {});
          } else {
            window.addEventListener("devicemotion", handleDeviceMotion);
            setSensorStatus("ACTIVE");
          }
        } catch {
          setSensorStatus("FALLBACK_AUDIO_ONLY");
        }
      }

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };
      recorder.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunksRef.current, { type: mimeType });
        if (blob.size === 0) {
          setMicError("Captured recording was empty. Please try again.");
          return;
        }
        setAudioBlob(blob);
        setFilename(`pump_capture_${Date.now()}.webm`);
        setAudioUrl(URL.createObjectURL(blob));
      };

      recorder.start(250);
      mediaRecorderRef.current = recorder;
      setRecording(true);
      setElapsedSec(0);

      timerRef.current = setInterval(() => {
        setElapsedSec((prev) => {
          if (prev + 1 >= RECOMMENDED_SECONDS) {
            stopRecording();
            return RECOMMENDED_SECONDS;
          }
          return prev + 1;
        });
      }, 1000);
    } catch (err: any) {
      setMicError(
        err?.name === "NotAllowedError"
          ? "Microphone permission was denied. Allow microphone access in browser settings or upload a file."
          : err?.message || "Could not access microphone."
      );
    }
  };

  const stopRecording = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (typeof window !== "undefined") {
      window.removeEventListener("devicemotion", handleDeviceMotion);
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      mediaRecorderRef.current.stop();
    }
    setRecording(false);
  };

  const clearRecording = () => {
    if (audioUrl) URL.revokeObjectURL(audioUrl);
    setAudioBlob(null);
    setAudioUrl(null);
    setElapsedSec(0);
    vibrationSamplesRef.current = [];
    setLiveVib({ x: 0, y: 0, z: 0, count: 0, rate: 0 });
  };

  const handleFileUploadSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSubmitError(null);
    setCreatedInspection(null);
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size === 0) {
      setSubmitError("Selected audio file is empty.");
      return;
    }
    if (file.size > 25 * 1024 * 1024) {
      setSubmitError("File exceeds 25 MB limit.");
      return;
    }
    setAudioBlob(file);
    setFilename(file.name);
    setAudioUrl(URL.createObjectURL(file));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!audioBlob || !pumpId) {
      setSubmitError("Select a pump and capture or upload an audio recording first.");
      return;
    }
    setSubmitError(null);
    setSubmitting(true);

    const selectedPump = pumps.find((p) => p.id === pumpId);
    const deviceInfo = typeof navigator !== "undefined" ? navigator.userAgent.slice(0, 180) : "Browser";

    const queued = await enqueueOfflineRecording({
      pump_id: pumpId,
      pump_label: selectedPump ? `${selectedPump.pump_code} — ${selectedPump.name}` : `Pump #${pumpId}`,
      operating_state: operatingState,
      recording_distance_m: distanceM,
      recording_orientation: orientation,
      device_info: deviceInfo,
      notes,
      is_post_repair: isPostRepair,
      work_order_id: workOrderId,
      filename,
      mime_type: audioBlob.type || "audio/webm",
      blob: audioBlob,
      vibration_data: vibrationSamplesRef.current.length > 0 ? vibrationSamplesRef.current : undefined,
    });

    if (!navigator.onLine) {
      await refreshQueue();
      clearRecording();
      setSubmitting(false);
      return;
    }

    try {
      const inspection = await uploadQueuedItem(queued);
      setCreatedInspection(inspection);
      clearRecording();
      await refreshQueue();
    } catch (err: any) {
      setSubmitError(
        `Upload failed (${err?.message || "network error"}). Recording is safely saved in the Offline Queue for retry.`
      );
      await refreshQueue();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <div className="text-[10px] tracking-[1.8px] uppercase font-extrabold text-[#8a97a9] mb-1">
          Acoustic Capture
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#1d2b40]">
          Record Pump Inspection
        </h1>
        <p className="text-xs sm:text-sm text-[#77859a] mt-0.5">
          Standardized ~10-second smartphone capture protocol with offline IndexedDB queueing.
        </p>
      </div>

      {!isOnline && (
        <div className="p-4 rounded-[14px] neu-inset flex items-center gap-3 text-xs text-[#b47b36] font-bold">
          <WifiOff className="w-4 h-4 shrink-0" />
          <span>
            You are currently offline. Audio will be stored locally in IndexedDB and synchronized automatically
            when connectivity returns.
          </span>
        </div>
      )}

      {/* Casing Safety Banner */}
      <div className="p-4 rounded-[14px] neu-inset flex items-start gap-3 bg-[#f0f4f9] border-l-4 border-[#5278ed]">
        <ShieldAlert className="w-5 h-5 text-[#5278ed] mt-0.5 shrink-0" />
        <div className="text-xs space-y-1">
          <div className="font-extrabold text-[#1d2b40] uppercase tracking-wider">
            Mandatory Casing Placement & Electrical Safety Protocol
          </div>
          <p className="text-[#506078] leading-relaxed">
            1. For hybrid sensing, hold phone flat and firm against the pump motor outer bearing casing.<br />
            2. <strong>DANGER:</strong> Never place device near exposed electrical contacts, high-voltage terminals, or rotating couplings.<br />
            3. Keep device stationary for the full 10-second capture cycle to ensure valid baseline alignment.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[1.6fr_1fr] gap-6">
        <form onSubmit={handleSubmit} className="neu-card p-6 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[11px] font-extrabold text-[#66758c] mb-1">Pump Asset</label>
              <select
                required
                value={pumpId}
                onChange={(e) => setPumpId(Number(e.target.value))}
                className="neu-input"
              >
                {pumps.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.pump_code} — {p.name} ({p.location})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-extrabold text-[#66758c] mb-1">Operating State</label>
              <select
                value={operatingState}
                onChange={(e) => setOperatingState(e.target.value)}
                className="neu-input"
              >
                <option value="RUNNING_NORMAL">Running (Normal Load)</option>
                <option value="RUNNING_UNDER_LOAD">Running (Heavy Load)</option>
                <option value="INTERMITTENT">Intermittent Cycling</option>
                <option value="IDLE">Idle</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-extrabold text-[#66758c] mb-1">
                Distance from casing (meters)
              </label>
              <input
                type="number"
                step="0.1"
                min="0.1"
                max="20"
                value={distanceM}
                onChange={(e) => setDistanceM(Number(e.target.value))}
                className="neu-input"
              />
            </div>
            <div>
              <label className="block text-[11px] font-extrabold text-[#66758c] mb-1">
                Smartphone Orientation
              </label>
              <input
                type="text"
                value={orientation}
                onChange={(e) => setOrientation(e.target.value)}
                className="neu-input"
              />
            </div>
          </div>

          {/* Capture Box */}
          <div className="p-5 rounded-[18px] neu-inset space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <h2 className="text-sm font-extrabold text-[#1d2b40]">Audio Capture (10s Protocol)</h2>
                <p className="text-[11px] text-[#77859a]">
                  Hold smartphone steady ~1m from pump casing, avoiding wind or background conversation.
                </p>
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                {!recording ? (
                  <button type="button" onClick={startRecording} className="neu-btn-primary !bg-[#d76c70] !shadow-none">
                    <Mic className="w-4 h-4" />
                    Start Recording
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={stopRecording}
                    className="neu-btn-primary !bg-[#1d2b40] !shadow-none animate-pulse"
                  >
                    <Square className="w-4 h-4" />
                    Stop ({elapsedSec}s / {RECOMMENDED_SECONDS}s)
                  </button>
                )}

                <label className="neu-btn-secondary cursor-pointer">
                  <Upload className="w-4 h-4" />
                  Upload Audio File
                  <input
                    type="file"
                    accept=".wav,.mp3,.m4a,.webm,.ogg,.flac,audio/*"
                    onChange={handleFileUploadSelect}
                    className="hidden"
                  />
                </label>
              </div>
            </div>

            {/* Live Dual Modality Telemetry During / After Recording */}
            {(recording || liveVib.count > 0) && (
              <div className="p-4 rounded-[14px] bg-[#f8fafc] border border-[#dce3ec] space-y-3">
                <div className="flex items-center justify-between text-xs font-extrabold text-[#1d2b40]">
                  <span className="flex items-center gap-1.5">
                    <Smartphone className="w-4 h-4 text-[#5278ed]" />
                    Real-time Accelerometer & Microphone Telemetry
                  </span>
                  <span className={`px-2 py-0.5 rounded text-[10px] font-extrabold ${
                    liveVib.count > 0 ? "bg-[#d1fae5] text-[#065f46]" : "bg-[#fef3c7] text-[#92400e]"
                  }`}>
                    {liveVib.count > 0 ? `Active (${liveVib.rate} Hz)` : "Mic Only (Sensor Idle)"}
                  </span>
                </div>

                <div className="w-full bg-[#e2e8f0] h-2 rounded-full overflow-hidden">
                  <div
                    className="bg-[#5278ed] h-full transition-all duration-300 ease-out"
                    style={{ width: `${(elapsedSec / RECOMMENDED_SECONDS) * 100}%` }}
                  />
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
                  <div className="p-2 rounded-lg bg-white shadow-xs">
                    <div className="text-[10px] text-[#77859a] font-bold">X-Axis Accel</div>
                    <div className="text-xs font-mono font-bold text-[#ef4444]">{liveVib.x} m/s²</div>
                  </div>
                  <div className="p-2 rounded-lg bg-white shadow-xs">
                    <div className="text-[10px] text-[#77859a] font-bold">Y-Axis Accel</div>
                    <div className="text-xs font-mono font-bold text-[#10b981]">{liveVib.y} m/s²</div>
                  </div>
                  <div className="p-2 rounded-lg bg-white shadow-xs">
                    <div className="text-[10px] text-[#77859a] font-bold">Z-Axis Accel</div>
                    <div className="text-xs font-mono font-bold text-[#3b82f6]">{liveVib.z} m/s²</div>
                  </div>
                  <div className="p-2 rounded-lg bg-white shadow-xs">
                    <div className="text-[10px] text-[#77859a] font-bold">Motion Samples</div>
                    <div className="text-xs font-mono font-bold text-[#1d2b40]">{liveVib.count}</div>
                  </div>
                </div>
              </div>
            )}

            {micError && (
              <div className="p-3 rounded-[12px] bg-[#f6e5e5] text-[#be6769] text-xs font-bold flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{micError}</span>
              </div>
            )}

            {audioUrl && (
              <div className="p-3.5 rounded-[14px] neu-card flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <div className="text-xs font-extrabold text-[#506078] mb-1 truncate">Preview: {filename}</div>
                  <audio controls src={audioUrl} className="w-full h-8" />
                </div>
                <button
                  type="button"
                  onClick={clearRecording}
                  className="neu-btn-secondary !text-[#d76c70] !py-1.5 !px-3 !text-xs shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Discard
                </button>
              </div>
            )}
          </div>

          <div className="flex items-center gap-4 flex-wrap">
            <label className="flex items-center gap-2 text-xs font-bold text-[#506078] cursor-pointer">
              <input
                type="checkbox"
                checked={isPostRepair}
                onChange={(e) => setIsPostRepair(e.target.checked)}
                className="rounded"
              />
              Post-repair verification recording
            </label>
            {isPostRepair && (
              <input
                type="number"
                placeholder="Work Order ID"
                value={workOrderId || ""}
                onChange={(e) => setWorkOrderId(e.target.value ? Number(e.target.value) : undefined)}
                className="neu-input w-40 !py-1 text-xs"
              />
            )}
          </div>

          <div>
            <label className="block text-[11px] font-extrabold text-[#66758c] mb-1">Field Observations</label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Optional field context (ambient sounds, suction head, weather, etc.)"
              className="neu-input resize-y"
            />
          </div>

          {submitError && (
            <div className="p-3 rounded-[12px] bg-[#f6e5e5] text-[#be6769] text-xs font-semibold">
              {submitError}
            </div>
          )}

          {createdInspection && (
            <div className="p-4 rounded-[16px] neu-inset space-y-2">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-xs font-extrabold text-[#429c8d]">
                  <CheckCircle2 className="w-4 h-4" />
                  Inspection #{createdInspection.id} Processed
                </span>
                <StatusBadge value={createdInspection.audio_recording?.quality_report?.classification} />
              </div>
              <p className="text-xs text-[#506078] leading-relaxed">
                {createdInspection.anomaly_event?.explanation || "Audio analyzed and recorded against baseline."}
              </p>
              <Link
                href={`/inspections/${createdInspection.id}`}
                className="inline-block text-xs font-extrabold text-[#5278ed] hover:underline"
              >
                View Waveform, Spectrogram & Screening Details →
              </Link>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting || !audioBlob}
            className="w-full neu-btn-primary !py-3"
          >
            {submitting ? "Processing & Analyzing Audio…" : "Submit Recording for Analysis →"}
          </button>
        </form>

        {/* Offline Sync Queue Panel */}
        <div className="neu-card p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-extrabold text-[#1d2b40]">Offline Sync Queue</h2>
            <button
              type="button"
              onClick={async () => {
                await syncAllPendingOffline();
                await refreshQueue();
              }}
              className="inline-flex items-center gap-1 text-xs font-extrabold text-[#5278ed] hover:underline"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Sync Now
            </button>
          </div>
          <p className="text-xs text-[#77859a]">
            Recordings persist in client IndexedDB until acknowledged by the backend API.
          </p>

          <div className="space-y-3 max-h-[460px] overflow-y-auto">
            {offlineQueue.length === 0 ? (
              <div className="text-xs text-[#9aa5b4] text-center py-10 neu-inset rounded-[14px]">
                Queue is empty.
              </div>
            ) : (
              offlineQueue.map((item) => (
                <div key={item.id} className="p-3.5 rounded-[14px] neu-inset text-xs space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-extrabold text-[#1d2b40] truncate">{item.pump_label}</span>
                    <StatusBadge value={item.status} />
                  </div>
                  <div className="text-[11px] text-[#77859a]">
                    {new Date(item.created_at).toLocaleString()} · {item.filename}
                  </div>
                  {item.last_error && <div className="text-[#be6769] font-semibold">{item.last_error}</div>}
                  <div className="flex items-center gap-3 pt-1">
                    {(item.status === "PENDING" || item.status === "RETRY REQUIRED" || item.status === "FAILED") && (
                      <button
                        type="button"
                        onClick={async () => {
                          await uploadQueuedItem(item).catch(() => {});
                          await refreshQueue();
                        }}
                        className="text-[#5278ed] font-extrabold hover:underline"
                      >
                        Retry Upload
                      </button>
                    )}
                    {item.server_inspection_id && (
                      <button
                        type="button"
                        onClick={() => router.push(`/inspections/${item.server_inspection_id}`)}
                        className="text-[#4a9e90] font-extrabold hover:underline"
                      >
                        Open Result
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={async () => {
                        await removeOfflineItem(item.id);
                        await refreshQueue();
                      }}
                      className="text-[#9aa5b4] hover:text-[#d76c70] ml-auto font-bold"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
