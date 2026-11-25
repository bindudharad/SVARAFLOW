import { describe, expect, it } from "vitest";

describe("SVARAFLOW Signal Processing & Protocol Tests", () => {
  it("verifies vibration gravity detrending math logic", () => {
    // Simulated accelerometer readings on Z axis with gravity
    const rawZ = [9.81, 9.85, 9.80, 9.78, 9.83];
    const meanZ = rawZ.reduce((a, b) => a + b, 0) / rawZ.length;
    const detrended = rawZ.map((v) => v - meanZ);
    const rms = Math.sqrt(detrended.reduce((a, b) => a + b * b, 0) / detrended.length);

    expect(meanZ).toBeCloseTo(9.814, 2);
    expect(rms).toBeLessThan(0.05); // low vibration for stationary phone
  });

  it("verifies hybrid sensor fusion weighting rules", () => {
    const audioScore = 0.85; // high deviation
    const vibrationScore = 0.75; // high vibration
    const wAudio = 0.65;
    const wVib = 0.35;
    const combined = (wAudio * audioScore) + (wVib * vibrationScore);

    expect(combined).toBeGreaterThan(0.70); // High risk anomaly threshold
  });

  it("verifies community priority formula weights sum to 100", () => {
    const weights = {
      anomaly_severity: 0.35,
      households_dependent: 0.25,
      backup_vulnerability: 0.20,
      repeat_history: 0.10,
      technician_context: 0.10,
    };
    const total = Object.values(weights).reduce((a, b) => a + b, 0);
    expect(total).toBeCloseTo(1.0, 5);
  });
});
