"use client";

import React, { useEffect, useRef, useState } from "react";
import { Play, Pause } from "lucide-react";
import WaveSurfer from "wavesurfer.js";
import { getAuthToken } from "@/services/api";

interface WaveformProps {
  audioUrl?: string;
  waveformPoints?: number[];
  title?: string;
  color?: string;
}

export function WaveformViewer({
  audioUrl,
  waveformPoints,
  title = "Acoustic Waveform",
  color = "#5278ed",
}: WaveformProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const wsRef = useRef<WaveSurfer | null>(null);
  const [playing, setPlaying] = useState(false);
  const [wsReady, setWsReady] = useState(false);

  useEffect(() => {
    if (!audioUrl || !containerRef.current) return;

    let cancelled = false;
    const token = getAuthToken();

    const ws = WaveSurfer.create({
      container: containerRef.current,
      waveColor: "#9aa5b4",
      progressColor: color,
      cursorColor: "#1d2b40",
      barWidth: 2,
      barGap: 1,
      height: 76,
      fetchParams: token ? { headers: { Authorization: `Bearer ${token}` } } : undefined,
    });

    ws.on("ready", () => {
      if (!cancelled) setWsReady(true);
    });
    ws.on("play", () => setPlaying(true));
    ws.on("pause", () => setPlaying(false));
    ws.on("finish", () => setPlaying(false));
    ws.on("error", () => {
      if (!cancelled) setWsReady(false);
    });

    ws.load(audioUrl).catch(() => {});
    wsRef.current = ws;

    return () => {
      cancelled = true;
      ws.destroy();
      wsRef.current = null;
    };
  }, [audioUrl, color]);

  useEffect(() => {
    if (!waveformPoints || waveformPoints.length === 0 || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = "#e9eef5";
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = "#cfd7e3";
    ctx.beginPath();
    ctx.moveTo(0, h / 2);
    ctx.lineTo(w, h / 2);
    ctx.stroke();

    const step = w / waveformPoints.length;
    ctx.fillStyle = color;
    waveformPoints.forEach((val, idx) => {
      const amp = Math.min(1, Math.abs(val)) * (h * 0.44);
      const x = idx * step;
      ctx.fillRect(x, h / 2 - amp, Math.max(1.5, step * 0.7), Math.max(2, amp * 2));
    });
  }, [waveformPoints, color]);

  return (
    <div className="neu-card p-5">
      <div className="flex items-center justify-between mb-2">
        <span className="text-[11px] font-extrabold text-[#506078] uppercase tracking-wider">{title}</span>
        {wsReady && (
          <button
            type="button"
            onClick={() => wsRef.current?.playPause()}
            className="neu-btn-secondary !py-1.5 !px-3 !text-xs"
          >
            {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            {playing ? "Pause" : "Play"}
          </button>
        )}
      </div>
      {audioUrl && <div ref={containerRef} className={wsReady ? "block" : "hidden"} />}
      {!wsReady && waveformPoints && waveformPoints.length > 0 && (
        <canvas ref={canvasRef} width={600} height={84} className="w-full h-20 rounded-xl" />
      )}
      {!wsReady && (!waveformPoints || waveformPoints.length === 0) && (
        <div className="h-20 flex items-center justify-center text-xs text-[#9aa5b4] neu-inset rounded-xl">
          Waveform data unavailable
        </div>
      )}
    </div>
  );
}

interface SpectrogramProps {
  spectrogram?: {
    bands: number[][];
    n_mels: number;
    time_frames: number;
    min_db: number;
    max_db: number;
  } | null;
  title?: string;
}

export function SpectrogramViewer({ spectrogram, title = "Log-Mel Spectrogram" }: SpectrogramProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!spectrogram || !spectrogram.bands.length || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const rows = spectrogram.bands.length;
    const cols = spectrogram.bands[0].length;
    const w = canvas.width;
    const h = canvas.height;
    const cellW = w / cols;
    const cellH = h / rows;

    const minDb = spectrogram.min_db ?? -80;
    const maxDb = spectrogram.max_db ?? 0;
    const span = Math.max(maxDb - minDb, 1);

    for (let r = 0; r < rows; r++) {
      const bandRow = spectrogram.bands[rows - 1 - r];
      for (let c = 0; c < cols; c++) {
        const norm = Math.max(0, Math.min(1, (bandRow[c] - minDb) / span));
        const red = Math.round(norm < 0.5 ? norm * 60 : (norm - 0.5) * 480);
        const green = Math.round(norm < 0.6 ? norm * 220 : (1 - norm) * 320);
        const blue = Math.round(norm < 0.5 ? 110 + norm * 240 : Math.max(20, (1 - norm) * 380));
        ctx.fillStyle = `rgb(${Math.min(255, red)}, ${Math.min(255, green)}, ${Math.min(255, blue)})`;
        ctx.fillRect(c * cellW, r * cellH, Math.ceil(cellW), Math.ceil(cellH));
      }
    }
  }, [spectrogram]);

  return (
    <div className="neu-card p-5">
      <div className="flex items-center justify-between mb-2">
        <span className="text-[11px] font-extrabold text-[#506078] uppercase tracking-wider">{title}</span>
        {spectrogram && (
          <span className="text-[11px] text-[#77859a]">
            {spectrogram.n_mels} Mel bands · {spectrogram.min_db} to {spectrogram.max_db} dB
          </span>
        )}
      </div>
      {spectrogram && spectrogram.bands.length > 0 ? (
        <canvas ref={canvasRef} width={600} height={150} className="w-full h-36 rounded-xl" />
      ) : (
        <div className="h-36 flex items-center justify-center text-xs text-[#9aa5b4] neu-inset rounded-xl">
          Spectrogram data unavailable
        </div>
      )}
    </div>
  );
}

interface VibrationWaveformProps {
  data?: {
    timestamps: number[];
    x: number[];
    y: number[];
    z: number[];
    magnitude: number[];
  } | null;
  title?: string;
}

export function VibrationWaveformViewer({
  data,
  title = "3-Axis Accelerometer Vibration Traces",
}: VibrationWaveformProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [activeAxis, setActiveAxis] = useState<"all" | "mag" | "x" | "y" | "z">("all");

  useEffect(() => {
    if (!data || !data.timestamps || data.timestamps.length === 0 || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = "#e9eef5";
    ctx.fillRect(0, 0, w, h);

    // Grid center line
    ctx.strokeStyle = "#cfd7e3";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, h / 2);
    ctx.lineTo(w, h / 2);
    ctx.stroke();

    const n = data.timestamps.length;
    const step = w / Math.max(n - 1, 1);

    // Compute max dynamic range across selected traces
    let maxVal = 0.5;
    const checkSeries = (arr: number[]) => {
      arr.forEach((v) => {
        if (Math.abs(v) > maxVal) maxVal = Math.abs(v);
      });
    };
    if (activeAxis === "all" || activeAxis === "x") checkSeries(data.x);
    if (activeAxis === "all" || activeAxis === "y") checkSeries(data.y);
    if (activeAxis === "all" || activeAxis === "z") checkSeries(data.z);
    if (activeAxis === "mag") checkSeries(data.magnitude);

    const plotTrace = (series: number[], strokeStyle: string, lineWidth: number = 1.5) => {
      ctx.strokeStyle = strokeStyle;
      ctx.lineWidth = lineWidth;
      ctx.beginPath();
      series.forEach((val, i) => {
        const xPos = i * step;
        const norm = (val / (maxVal * 1.15)) * (h * 0.42);
        const yPos = h / 2 - norm;
        if (i === 0) ctx.moveTo(xPos, yPos);
        else ctx.lineTo(xPos, yPos);
      });
      ctx.stroke();
    };

    if (activeAxis === "all" || activeAxis === "x") plotTrace(data.x, "#ef4444"); // Red: X
    if (activeAxis === "all" || activeAxis === "y") plotTrace(data.y, "#10b981"); // Mint: Y
    if (activeAxis === "all" || activeAxis === "z") plotTrace(data.z, "#3b82f6"); // Blue: Z
    if (activeAxis === "mag") plotTrace(data.magnitude, "#8b5cf6", 2); // Purple: Resultant Magnitude
  }, [data, activeAxis]);

  return (
    <div className="neu-card p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <span className="text-[11px] font-extrabold text-[#506078] uppercase tracking-wider">{title}</span>
        <div className="flex items-center gap-1.5 text-xs">
          <button
            type="button"
            onClick={() => setActiveAxis("all")}
            className={`px-2 py-0.5 rounded text-[11px] font-bold ${
              activeAxis === "all" ? "bg-[#1d2b40] text-white" : "bg-[#dfe6ef] text-[#506078]"
            }`}
          >
            All (X/Y/Z)
          </button>
          <button
            type="button"
            onClick={() => setActiveAxis("mag")}
            className={`px-2 py-0.5 rounded text-[11px] font-bold ${
              activeAxis === "mag" ? "bg-[#8b5cf6] text-white" : "bg-[#dfe6ef] text-[#506078]"
            }`}
          >
            Magnitude
          </button>
          <button
            type="button"
            onClick={() => setActiveAxis("x")}
            className={`px-2 py-0.5 rounded text-[11px] font-bold ${
              activeAxis === "x" ? "bg-[#ef4444] text-white" : "bg-[#dfe6ef] text-[#506078]"
            }`}
          >
            X-Axis
          </button>
          <button
            type="button"
            onClick={() => setActiveAxis("y")}
            className={`px-2 py-0.5 rounded text-[11px] font-bold ${
              activeAxis === "y" ? "bg-[#10b981] text-white" : "bg-[#dfe6ef] text-[#506078]"
            }`}
          >
            Y-Axis
          </button>
          <button
            type="button"
            onClick={() => setActiveAxis("z")}
            className={`px-2 py-0.5 rounded text-[11px] font-bold ${
              activeAxis === "z" ? "bg-[#3b82f6] text-white" : "bg-[#dfe6ef] text-[#506078]"
            }`}
          >
            Z-Axis
          </button>
        </div>
      </div>
      {data && data.timestamps && data.timestamps.length > 0 ? (
        <div>
          <canvas ref={canvasRef} width={600} height={120} className="w-full h-28 rounded-xl" />
          <div className="flex justify-between items-center text-[10px] text-[#77859a] mt-1.5 px-1">
            <span>0.0s (Casing placement)</span>
            <span className="flex items-center gap-3">
              <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-[#ef4444]" /> X</span>
              <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-[#10b981]" /> Y</span>
              <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-[#3b82f6]" /> Z</span>
            </span>
            <span>{data.timestamps[data.timestamps.length - 1]?.toFixed(1)}s</span>
          </div>
        </div>
      ) : (
        <div className="h-28 flex items-center justify-center text-xs text-[#9aa5b4] neu-inset rounded-xl">
          Vibration accelerometer data unavailable
        </div>
      )}
    </div>
  );
}

interface VibrationFFTProps {
  data?: {
    frequencies: number[];
    magnitude: number[];
  } | null;
  dominantFreq?: number | null;
  title?: string;
}

export function VibrationFFTViewer({
  data,
  dominantFreq,
  title = "Vibration FFT Spectrum (Harmonics & Peaks)",
}: VibrationFFTProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!data || !data.frequencies || data.frequencies.length === 0 || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = "#e9eef5";
    ctx.fillRect(0, 0, w, h);

    const n = data.frequencies.length;
    const maxMag = Math.max(...data.magnitude, 0.01);
    const barWidth = Math.max(2, (w / n) * 0.85);

    data.frequencies.forEach((freq, i) => {
      const mag = data.magnitude[i];
      const norm = Math.min(1, mag / maxMag);
      const barHeight = norm * (h * 0.85);
      const xPos = (i / n) * w;
      const yPos = h - barHeight - 4;

      // Color gradient by frequency
      const isPeak = dominantFreq && Math.abs(freq - dominantFreq) < 1.0;
      ctx.fillStyle = isPeak ? "#ef4444" : norm > 0.5 ? "#5278ed" : "#9aa5b4";
      ctx.fillRect(xPos, yPos, barWidth, barHeight);
    });
  }, [data, dominantFreq]);

  return (
    <div className="neu-card p-5">
      <div className="flex items-center justify-between mb-2">
        <span className="text-[11px] font-extrabold text-[#506078] uppercase tracking-wider">{title}</span>
        {dominantFreq ? (
          <span className="text-[11px] font-bold text-[#ef4444] bg-[#fee2e2] px-2 py-0.5 rounded-full">
            Dominant Peak: {dominantFreq.toFixed(1)} Hz
          </span>
        ) : null}
      </div>
      {data && data.frequencies && data.frequencies.length > 0 ? (
        <div>
          <canvas ref={canvasRef} width={600} height={120} className="w-full h-28 rounded-xl" />
          <div className="flex justify-between items-center text-[10px] text-[#77859a] mt-1.5 px-1">
            <span>0 Hz</span>
            <span>Mechanical vibration spectrum</span>
            <span>{data.frequencies[data.frequencies.length - 1]?.toFixed(0)} Hz</span>
          </div>
        </div>
      ) : (
        <div className="h-28 flex items-center justify-center text-xs text-[#9aa5b4] neu-inset rounded-xl">
          Vibration frequency spectrum unavailable
        </div>
      )}
    </div>
  );
}
