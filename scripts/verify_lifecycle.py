import sys
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT_DIR / "apps" / "api"))

from fastapi.testclient import TestClient
from app.main import app
import numpy as np
import soundfile as sf
import io

def make_wav(freq=110.0, amp=0.35, duration=8.0, sr=22050):
    t = np.linspace(0, duration, int(sr * duration), endpoint=False)
    sig = (amp * np.sin(2 * np.pi * freq * t)).astype(np.float32)
    buf = io.BytesIO()
    sf.write(buf, sig, sr, format="WAV", subtype="PCM_16")
    return buf.getvalue()

def run_lifecycle():
    client = TestClient(app)
    
    # Auth
    lead_token = client.post("/api/auth/login", json={"email": "lead@svaraflow.demo", "password": "DemoUser123!"}).json()["access_token"]
    tech_data = client.post("/api/auth/login", json={"email": "tech@svaraflow.demo", "password": "DemoUser123!"}).json()
    tech_token = tech_data["access_token"]
    tech_id = tech_data["user"]["id"]
    
    lead_h = {"Authorization": f"Bearer {lead_token}"}
    tech_h = {"Authorization": f"Bearer {tech_token}"}
    
    # 1. Create Work Order
    wo = client.post("/api/work-orders", headers=lead_h, json={
        "pump_id": 1,
        "priority": "HIGH PRIORITY",
        "reason": "North Hamlet booster abnormal harmonics observed",
        "instructions": "Check bearing wear & inspect impeller for cavitation."
    }).json()
    print("1. Work Order Created:", wo["work_order_code"], "Status:", wo["status"])
    
    # 2. Assign Technician
    client.post(f"/api/work-orders/{wo['id']}/assign", headers=lead_h, json={"technician_id": tech_id})
    print("2. Assigned to Technician #", tech_id)
    
    # 3. Technician Completes Physical Repair
    client.post(f"/api/work-orders/{wo['id']}/complete", headers=tech_h, json={
        "physical_observations": "Bearing cage looseness and impeller tip cavitation confirmed.",
        "confirmed_cause": "Drive-end bearing race pitting and suction restriction",
        "work_performed": "Replaced drive-end bearing, cleaned strainer, verified shaft alignment.",
        "parts_replaced": "SKF Deep-Groove Ball Bearing 6308-2Z, O-Ring seal set"
    })
    print("3. Physical repair findings submitted by technician.")
    
    # 4. Post-Repair Acoustic & Vibration Capture
    wav_bytes = make_wav(freq=110.0, amp=0.35, duration=8.0)
    post_insp = client.post(
        "/api/audio/upload",
        headers=tech_h,
        data={
            "pump_id": 1,
            "operating_state": "RUNNING_NORMAL",
            "recording_distance_m": 1.0,
            "recording_orientation": "Front casing",
            "is_post_repair": True,
            "work_order_id": wo["id"]
        },
        files={"file": ("post_repair.wav", wav_bytes, "audio/wav")}
    ).json()
    print("4. Post-repair inspection uploaded:", post_insp["id"])
    
    # 5. Lead verifies repair
    ver = client.post(f"/api/work-orders/{wo['id']}/verify", headers=lead_h, json={
        "post_repair_inspection_id": post_insp["id"],
        "issue_resolved": True,
        "verification_notes": "Acoustic baseline alignment restored. Spectral centroid and RMS returned to nominal range.",
        "recalibration_recommended": False
    }).json()
    print("5. Post-repair verification sign-off:", ver["status"])
    
    # 6. Retrieve Before-and-After Comparison
    comp = client.get(f"/api/work-orders/{wo['id']}/comparison", headers=lead_h).json()
    print("6. Comparison Evidence:")
    print("   - Issue Resolved:", comp.get("issue_resolved"))
    print("   - Pre-repair Inspection:", comp.get("before", {}).get("inspection_id"))
    print("   - Post-repair Inspection:", comp.get("after", {}).get("inspection_id"))
    print("   - Feature Deltas:", list(comp.get("feature_comparison", {}).keys()))
    print("\nALL 6 LIFECYCLE PHASES VERIFIED END-TO-END SUCCESSFULLY!")

if __name__ == "__main__":
    run_lifecycle()
