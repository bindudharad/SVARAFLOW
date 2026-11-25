# Troubleshooting & Developer Diagnostics — SVARAFLOW

**Project:** SVARAFLOW  
**Team:** FOXGLITCH  
**Competition:** Prasunex Innovathon 2026  
**Document Status:** Verified  
**Last Updated:** 2026-11-25  

---

## Common Developer Issues & Verified Resolutions

| Category | Observed Symptom | Root Cause | Verified Solution |
|---|---|---|---|
| **Python Audio** | `OSError: sndfile library not found` | Missing `libsndfile` binary on Linux host. | Run `sudo apt-get install libsndfile1 ffmpeg`. In Windows, `soundfile` bundles pre-built DLLs automatically. |
| **PostgreSQL** | `psycopg2.OperationalError: connection to server failed: FATAL password authentication failed` | Local Postgres password does not match `.env`. | Set `DATABASE_URL=sqlite:///./svaraflow.db` in `.env` for zero-dependency development, or start Postgres via Docker Compose. |
| **Next.js / TS** | `npx tsc --noEmit` fails: *"tsc command not found"* | `node_modules` not installed yet. | Run `cd apps/web; npm install` before running TypeScript compiler. |
| **Vitest** | `Cannot find dependency 'jsdom'` | Missing DOM emulation library in test devDependencies. | Run `cd apps/web; npm install -D jsdom`. |
| **FastAPI** | `400 Bad Request: Unsupported audio format '.aac'` | Uploading a container format outside allowed extensions. | Convert audio to `.wav`, `.mp3`, `.m4a`, or `.webm`. Allowed extensions: `.wav, .mp3, .m4a, .webm, .ogg, .flac`. |
| **Quality Gate** | Pure sine wave flagged as `WARNING` for low SNR | Constant amplitude tone lacks dynamic contrast between signal peak and noise floor. | Pipeline now calculates SNR against the baseline ambient threshold ($0.002$) for continuous machinery audio. |
| **Vibration Sensor** | `vibration_data` is empty on desktop browser | Desktop laptops lack physical 3-axis accelerometer hardware. | Expected behavior. System automatically falls back to `modality_status: AUDIO_ONLY` without errors. Test vibration using a physical mobile phone or DevTools device sensor emulation. |
| **IndexedDB** | Queued recordings not syncing automatically | Browser tab was kept offline or backend server was unreachable. | Click the manual "Sync All Pending" button in the offline queue table on `/record`. |
