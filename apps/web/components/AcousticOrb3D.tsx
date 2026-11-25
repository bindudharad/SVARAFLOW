"use client";

import React, { useEffect, useRef } from "react";

export function AcousticOrb3D() {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const wrap = wrapRef.current;
    const scene = sceneRef.current;
    if (!wrap || !scene) return;

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduceMotion) return;

    let tx = 0;
    let ty = 0;
    let cx = 0;
    let cy = 0;
    let rafId = 0;

    const onMove = (e: PointerEvent) => {
      const r = wrap.getBoundingClientRect();
      tx = -((e.clientY - r.top) / r.height - 0.5) * 15;
      ty = ((e.clientX - r.left) / r.width - 0.5) * 18;
    };
    const onLeave = () => {
      tx = 0;
      ty = 0;
    };

    const animate = () => {
      cx += (tx - cx) * 0.08;
      cy += (ty - cy) * 0.08;
      scene.style.transform = `rotateX(${cx}deg) rotateY(${cy}deg)`;
      rafId = requestAnimationFrame(animate);
    };

    wrap.addEventListener("pointermove", onMove);
    wrap.addEventListener("pointerleave", onLeave);
    rafId = requestAnimationFrame(animate);

    return () => {
      wrap.removeEventListener("pointermove", onMove);
      wrap.removeEventListener("pointerleave", onLeave);
      cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <div
      ref={wrapRef}
      className="hero-art-wrap"
      aria-label="Decorative 3D acoustic signal illustration"
    >
      <div className="art-platform" />
      <div ref={sceneRef} className="orbital-scene">
        <div className="ring" />
        <div className="ring r2" />
        <div className="ring r3" />
        <div className="orb-core">
          <svg viewBox="0 0 64 64" fill="none" aria-hidden="true" className="w-16 h-16 opacity-95">
            <path
              d="M6 33h9l5-13 9 27 8-34 8 26 5-10h8"
              stroke="white"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <circle cx="32" cy="32" r="29" stroke="white" strokeOpacity="0.35" strokeWidth="1.3" />
          </svg>
        </div>
        <div className="signal-wave" aria-hidden="true">
          <i style={{ height: 10 }} />
          <i style={{ height: 17 }} />
          <i style={{ height: 26 }} />
          <i style={{ height: 15 }} />
          <i style={{ height: 29 }} />
          <i style={{ height: 19 }} />
          <i style={{ height: 12 }} />
          <i style={{ height: 24 }} />
          <i style={{ height: 15 }} />
          <i style={{ height: 27 }} />
          <i style={{ height: 11 }} />
          <i style={{ height: 19 }} />
          <i style={{ height: 9 }} />
        </div>
        <div className="satellite sat1">⌁</div>
        <div className="satellite sat2">◉</div>
        <div className="satellite sat3">✧</div>
      </div>
      <div className="float-label" style={{ right: -5, top: 41 }}>
        ACOUSTIC SIGNAL
        <strong>
          Baseline comparison <span style={{ color: "#54bba9" }}>●</span>
        </strong>
      </div>
      <div className="float-label" style={{ left: -4, bottom: 43 }}>
        FIELD WORKFLOW
        <strong>Capture · Review · Verify</strong>
      </div>
    </div>
  );
}
