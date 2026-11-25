# SVARAFLOW — Competition Video Demonstration Script
## FOXGLITCH | Prasunex Innovathon 2026 | Round 3
### Target Duration: 4 minutes 30 seconds

---

### [00:00 – 00:30] Phase 1: The Rural & Peri-Urban Water Infrastructure Crisis
- **Visual:** Map overview of community water pump network; dashboard showing fleet status across wards.
- **Narrator Audio:**
  > "In rural and peri-urban water supply networks, community pumps are the lifeline for hundreds of families. Yet when a bearing fatigues or an impeller cavitates, there is no SCADA system or telemetry to sound the alarm. Pumps run until catastrophic failure — leaving entire villages without drinking water for days.
  > 
  > This is **SVARAFLOW** by Team FOXGLITCH: a smartphone-based hybrid acoustic and vibration intelligence platform that transforms everyday smartphones into non-invasive anomaly screening tools."

---

### [00:30 – 01:15] Phase 2: Live Smartphone Dual-Modality Capture & Quality Gate
- **Visual:** Navigate to `/record` on mobile viewport. Show the safety protocol banner, select pump `P-014 (North Hamlet Borewell Booster)`, initiate 10-second capture countdown.
- **Narrator Audio:**
  > "Every inspection begins in the field with a 10-second capture. The operator holds their smartphone against the outer cast-iron casing — strictly adhering to our mandatory electrical and coupling safety protocols.
  > 
  > SVARAFLOW captures two synchronized modalities simultaneously:
  > First, high-fidelity acoustic audio through the smartphone microphone.
  > Second, high-frequency 3-axis mechanical casing vibrations via the device accelerometer.
  > 
  > Notice our instant signal quality gate: it rejects clipped, silent, or too-short samples, and validates signal-to-noise ratio in real time. And if the field technician is offline in a low-connectivity rural valley, the capture is queued safely in IndexedDB and synchronized automatically when connectivity returns."

---

### [01:15 – 02:00] Phase 3: Signal Processing, Log-Mel Spectrograms & Casing Vibration FFT
- **Visual:** Navigate to inspection detail `/inspections/21` (or latest inspection).
- **Interactive UI Demonstration:**
  - Original waveform vs. 22.05 kHz bandpass-filtered mono waveform.
  - Interactive Log-Mel Spectrogram matrix.
  - 3-Axis vibration traces (X: Red, Y: Mint, Z: Blue, Magnitude: Purple) with axis toggling.
  - Vibration FFT harmonic spectrum with dominant mechanical frequency peak.
- **Narrator Audio:**
  > "Back in the operations center or right on the phone, SVARAFLOW processes the multi-modal evidence.
  > 
  > The acoustic engine extracts 38 features using Librosa — including spectral centroids, rolloff, bandwidth, and MFCCs.
  > Concurrently, our vibration pipeline detrends the static gravity vector and computes RMS acceleration, crest factor, kurtosis, and a full FFT power spectrum up to 100 Hz.
  > 
  > In this inspection of pump P-014, observe the distinct harmonic spiking at 24.5 Hz and elevated crest factor — signaling mechanical distress."

---

### [02:00 – 02:45] Phase 4: Asset Baseline & Hybrid Sensor Fusion
- **Visual:** Inspection hybrid screening card showing `Score: 83.9 / 100`, `Modality: DUAL_MODALITY`, `Confidence: HIGH`, and feature deviation breakdown.
- **Narrator Audio:**
  > "SVARAFLOW never compares a pump against generic industrial averages. It compares each recording against that specific pump's own approved operational baseline and phone hardware calibration.
  > 
  > Our hybrid decision engine evaluates both acoustic Isolation Forest deviations and vibration z-scores. When both sensors agree, confidence is marked HIGH.
  > 
  > Crucially, SVARAFLOW maintains strict engineering humility: our platform flags anomalies and prioritizes inspections — it never claims to automate definitive mechanical diagnosis. That remains the human technician's role."

---

### [02:45 – 03:30] Phase 5: Community-Impact Prioritization & Work Order Triage
- **Visual:** Navigate to `/priority` (Priority Queue). Show `P-014` at the top with score `88.5 / 100 (HIGH PRIORITY)`. Click "Generate Work Order".
- **Narrator Audio:**
  > "A pump failure isn't just a mechanical event — it's a social vulnerability.
  > 
  > SVARAFLOW's community priority engine weighs 5 dynamic factors:
  > Anomaly severity: 35%
  > Dependent households: 25% (P-014 serves 380 homes)
  > Backup vulnerability: 20% (Zero storage buffer hours)
  > Repeat history: 10%
  > Days since last maintenance: 10%
  > 
  > With a single click, the system operator converts this high-priority alert into a structured maintenance work order, assigned directly to technician Aarav Patel."

---

### [03:30 – 04:15] Phase 6: Physical Repair Confirmation & Before-and-After Acoustic Verification
- **Visual:** Navigate to `/work-orders/1`. Show technician physical observation entry ("Bearing cage looseness and impeller tip cavitation confirmed"), submit repair, and select post-repair recording.
- **Visual:** Before-and-After Comparison view: Pre-repair red waveform vs. Post-repair mint waveform; Before vs. After Spectrograms; feature delta grid showing spectral centroid drop and RMS stabilization.
- **Narrator Audio:**
  > "The technician physically inspects the pump, replaces the worn bearing set, and records their physical findings.
  > 
  > But the work order cannot close on paper alone. The technician captures a post-repair verification recording.
  > 
  > Look at the before-and-after comparison view: the elevated high-frequency harmonics disappear, the vibration traces flatten back to baseline, and the acoustic delta confirms the pump has returned to normal operating bands. The maintenance lead signs off — closing the loop with verified evidence."

---

### [04:15 – 04:30] Phase 7: Conclusion & Competition Summary
- **Visual:** Return to `/` (Neumorphic Dashboard) with 3D Acoustic Orb spinning smoothly.
- **Narrator Audio:**
  > "From smartphone capture to quality gates, asset baselines, hybrid sensor fusion, community impact triage, and post-repair proof: SVARAFLOW provides the closed-loop intelligence that protects community water security.
  > 
  > Built and verified 100% by Team FOXGLITCH for Prasunex Innovathon 2026."
