# Maintenance Lead & Quality Assurance Guide — SVARAFLOW

**Project:** SVARAFLOW  
**Team:** FOXGLITCH  
**Competition:** Prasunex Innovathon 2026  
**Document Status:** Verified  
**Last Updated:** 2026-11-25  

---

## 1. Maintenance Lead Governance Roles

The Maintenance Lead (`MAINTENANCE_LEAD`) serves as the engineering quality authority in SVARAFLOW. The role has exclusive authority over two critical quality gates:
1. **Approving Baseline Recordings:** Ensuring model baselines are not trained on contaminated, noisy, or damaged equipment audio.
2. **Post-Repair Acoustic Sign-off:** Verifying empirical Before-and-After spectral comparisons before approving work order closeout.

---

## 2. Baseline Approval Protocol

When a new pump is commissioned or recalibrated:
1. Navigate to `/assets/[id]`.
2. Inspect the **Acoustic Baseline** card.
3. Review the historical inspection samples:
   - Verify that all 5 samples were captured under healthy operating conditions (`RUNNING_NORMAL`).
   - Inspect waveforms to ensure no clipping spikes.
   - Inspect Log-Mel spectrograms to ensure no background horns, voices, or rain chatter are present.
4. Click **"Approve for Baseline"**.
5. Once 5 clean samples are approved, click **"Calibrate Baseline Version"**. The system serializes the new `IsolationForest` model artifact and activates screening.

---

## 3. Post-Repair Verification Protocol

To approve work order closeout (`/work-orders/[id]`):
1. Review the technician's physical observations and confirmed cause.
2. Inspect the **Before-and-After Comparison View**:
   - **Waveform Comparison:** Red pre-repair waveform vs. Mint post-repair waveform. Confirm amplitude stabilization.
   - **Spectrogram Comparison:** Confirm disappearance of broadband cavitation noise or sharp high-frequency harmonic bands.
   - **Vibration Traces:** Confirm reduction in resultant magnitude RMS and suppression of the dominant 24.5 Hz vibration peak.
   - **Delta Metrics Table:**
     - $\Delta \text{Spectral Centroid}$: Should drop significantly back toward the healthy baseline band.
     - $\Delta \text{RMS Energy}$: Should normalize to baseline levels.
     - $\text{After Anomaly Score}$: Must drop below $0.40$ (`NORMAL`).
3. Select post-repair inspection ID, check **"Issue Resolved"**, enter verification engineering notes, and click **"Verify & Compare"**.
4. If the pump underwent an extensive motor rewind or replacement, check **"Recommend Baseline Recalibration"** to prompt a fresh 5-sample calibration cycle.
