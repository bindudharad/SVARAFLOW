# Detailed Test Cases Catalog — SVARAFLOW

**Project:** SVARAFLOW  
**Team:** FOXGLITCH  
**Competition:** Prasunex Innovathon 2026  
**Document Status:** Verified  
**Last Updated:** 2026-11-25  

---

## Complete Test Cases Matrix

| Test ID | Subsystem | Test Description | Input Conditions | Expected Output | Status |
|---|---|---|---|---|---|
| **TC-01** | Audio Quality | Acceptable recording validation | 8.0s WAV @ 110 Hz, amp 0.4 | `classification: ACCEPTABLE`, 38 features | **PASS** |
| **TC-02** | Audio Quality | Short audio rejection | 1.0s WAV | `classification: REJECTED` | **PASS** |
| **TC-03** | Audio Quality | Silent audio rejection | 5.0s WAV @ amplitude $10^{-4}$ | `classification: REJECTED` | **PASS** |
| **TC-04** | ML Baseline | Incomplete baseline safeguard | Valid features, baseline sample count = 2 | `anomaly_score: None`, `INSUFFICIENT_DATA` | **PASS** |
| **TC-05** | ML Isolation Forest | Anomaly discriminative test | 5 baseline samples trained; compare 110.5 Hz vs 450.0 Hz | $\text{Score}_{\text{anomaly}} > \text{Score}_{\text{normal}}$ | **PASS** |
| **TC-06** | Vibration Quality | Acceptable vibration stream | 6.0s 60 Hz accelerometer stream with gravity | `classification: ACCEPTABLE`, 12 features | **PASS** |
| **TC-07** | Vibration Quality | Insufficient samples rejection | 15 accelerometer samples ($< 30$) | `classification: INSUFFICIENT_DATA` | **PASS** |
| **TC-08** | Vibration Quality | Zero-motion / off-casing check | Stationary phone ($\text{RMS} < 0.02$) | `zero_motion_detected: True`, `WARNING` | **PASS** |
| **TC-09** | Sensor Fusion | Dual-modality anomaly scoring | Both audio & vibration $> 15$ std dev | `HIGH_RISK_ANOMALY`, score $\ge 0.70$ | **PASS** |
| **TC-10** | Sensor Fusion | Audio-only fallback | Valid audio, vibration rejected | `modality_status: AUDIO_ONLY`, score = audio | **PASS** |
| **TC-11** | Priority Engine | High urgency ranking | Score 0.82, 400 homes, 0h buffer | `HIGH PRIORITY`, score $\ge 65.0$ | **PASS** |
| **TC-12** | Priority Engine | Low urgency ranking | Score 0.12, 40 homes, 18h buffer | `LOW PRIORITY`, score $< 40.0$ | **PASS** |
| **TC-13** | Priority Engine | Insufficient evidence ranking | Anomaly score = None | `INSUFFICIENT EVIDENCE` | **PASS** |
| **TC-14** | Frontend Badge | Normal status badge render | `<StatusBadge value="NORMAL" />` | Text "NORMAL" rendered with mint styling | **PASS** |
| **TC-15** | Frontend Badge | Deviation badge render | `<StatusBadge value="SIGNIFICANT_DEVIATION" />` | Text "SIGNIFICANT DEVIATION" rendered | **PASS** |
| **TC-16** | Frontend Badge | Unknown fallback badge | `<StatusBadge value={null} />` | Fallback text "UNKNOWN" rendered | **PASS** |
| **TC-17** | Frontend Badge | Demo badge render | `<DemoBadge />` | Text "SIMULATED DEMO" rendered | **PASS** |
| **TC-18** | Frontend Signal | Gravity detrending math | Raw $Z = [9.81, 9.85, 9.80, ...]$ | Mean $\approx 9.81$, detrended RMS $< 0.05$ | **PASS** |
| **TC-19** | Frontend Signal | Sensor fusion weighting | Audio 0.85, Vibration 0.75 | Combined score $> 0.70$ (High risk) | **PASS** |
| **TC-20** | Frontend Signal | Priority weights sum check | Standard 5 priority weights | Sum equals $1.00$ exactly | **PASS** |
| **TC-21** | Lifecycle | Work order creation | Valid pump ID & priority | `status: OPEN`, unique code assigned | **PASS** |
| **TC-22** | Lifecycle | Technician assignment | Valid tech user ID | `status: ASSIGNED` | **PASS** |
| **TC-23** | Lifecycle | Physical repair submission | Observations, cause, work | `status: REPAIR COMPLETED` | **PASS** |
| **TC-24** | Lifecycle | Post-repair inspection link | Upload with `is_post_repair=True` | Linked to work order ID | **PASS** |
| **TC-25** | Lifecycle | Before/After verification | Lead sign-off & delta retrieve | `status: VERIFIED`, 7 feature deltas returned | **PASS** |
