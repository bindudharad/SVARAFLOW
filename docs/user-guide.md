# SVARAFLOW User Guide

1. **Sign In**: Open `/login` and sign in with your account (or use one of the seeded demo accounts).
2. **Pump Registry**: Navigate to **Pump Assets** (`/assets`) to register pumps or inspect existing ones.
3. **Record Inspection**: Open **Record Inspection** (`/record`), select the pump and operating state, capture a 10-second smartphone recording (or upload an audio file), preview it, and submit. If offline, the recording is queued in IndexedDB and syncs automatically when connectivity returns.
4. **Baseline Calibration**: On a pump's detail page (`/assets/[id]`), open **Acoustic Baseline**, select technician-verified normal recordings, and click **Approve Selected**. Once 5 approved samples are reached, the pump's Isolation Forest baseline becomes `ACTIVE`.
5. **Priority & Work Orders**: Review **Priority Queue** (`/priority`) and click **Create Work Order** for high-impact anomalies. Technicians log physical inspection findings and confirmed causes on `/work-orders/[id]`, then submit a post-repair audio recording to verify the repair with before-and-after waveforms and spectrograms.
