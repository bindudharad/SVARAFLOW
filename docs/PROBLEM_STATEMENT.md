# Problem Statement & Field Realities — SVARAFLOW

**Project:** SVARAFLOW  
**Team:** FOXGLITCH  
**Competition:** Prasunex Innovathon 2026  
**Document Status:** Verified  
**Last Updated:** 2026-11-25  
**Source of Information:** Field Research, Municipal Case Studies, Hydraulic Engineering Literature  

---

## 1. The Real-World Crisis

In developing economies, semi-urban municipal wards, and rural community water supply schemes (such as Jal Jeevan Mission installations in India), hundreds of thousands of decentralized electric water pumps provide potable water to millions of citizens.

Despite their critical importance, community water pump maintenance is plagued by three systemic failures:

```mermaid
flowchart TD
    subgraph Failures [The Triple Maintenance Failure]
        F1[Blind Spot: Zero Telemetry]
        F2[Triage Vacuum: No Impact Prioritization]
        F3[Verification Void: No Repair Accountability]
    end

    F1 --> R1[Pumps run to catastrophic motor burnout]
    F2 --> R2[Low-impact pumps repaired ahead of critical village lifelines]
    F3 --> R3[Improper repairs lead to repeat breakdown in 48-72h]

    R1 & R2 & R3 --> Outage[Multi-Day Water Blackouts for Vulnerable Communities]
```

### Problem 1: The Monitoring Blind Spot (Zero Sensor Coverage)
- **High Telemetry Cost:** Industrial SCADA and dedicated IoT vibration monitoring systems cost \$1,500–\$3,000 per pump, excluding cabling, enclosure security, and recurring GSM cellular SIM cards.
- **Vulnerability to Theft and Vandalism:** Permanent external sensors mounted in unstaffed remote borewell pump sheds are frequently stolen, chewed by rodents, or damaged by lightning surges.
- **Result:** Over 90% of community water pumps operate completely unmonitored.

### Problem 2: The Triage Vacuum (Lack of Community-Impact Prioritization)
- When municipal maintenance teams receive a batch of service complaints, dispatch decisions are usually made haphazardly or based on political pressure rather than objective human impact.
- A pump serving a single private agricultural borehole with a 24-hour backup tank is often prioritized over a high-density hamlet pump with **zero backup storage** where 400 households immediately lose access to drinking water.

### Problem 3: The Verification Void (Unvalidated Repairs)
- After a technician visits a site, the work order is marked "Completed" on paper or via a simple mobile form.
- Common substandard repairs—such as misaligned shaft couplings, unlubricated bearings, overtightened packing glands, or debris left in the suction inlet—are invisible to the naked eye.
- The pump fails again within 48 to 72 hours, frustrating communities and escalating municipal repair costs.

---

## 2. Why Existing Solutions Fail

| Existing Approach | Limitations in Community Settings | Why SVARAFLOW Succeeds |
|---|---|---|
| **Industrial SCADA / Telemetry** | Prohibitive CAPEX (\$2,000+/unit), requires grid reliability, high maintenance overhead. | **Zero hardware retrofit**: Uses technicians' existing smartphones during routine inspection visits. |
| **Periodic Manual Audits (Clipboards)** | Purely qualitative ("pump sounds noisy"), highly subjective, depends on technician hearing acuity. | **Quantitative signal processing**: 38 Librosa acoustic features + 12 FFT vibration metrics computed in seconds. |
| **Universal Acoustic ML Classifiers** | Models trained on factory bench test rigs fail in field environments due to room echo, background traffic, and varying motor ratings. | **Asset-Specific Baselines**: Each pump is compared solely to its *own* approved healthy operating state. |
| **Purely Technical Priority Scores** | Alarms fire purely on vibration amplitude, ignoring human dependency, buffer hours, and vulnerable populations. | **Socially-Aware Community Impact Engine**: Combines anomaly severity with household counts and backup buffer vulnerability. |

---

## 3. The Human & Economic Impact

- **Average Outage Duration:** Unplanned motor burnout averages **4 to 7 days** to rewound or replace, forcing women and children to walk miles to alternate contaminated water sources.
- **Municipal Maintenance Costs:** Reactive motor rewinding and replacement costs \$350–\$800 per incident; early bearing lubrication or clearing suction cavitation costs less than \$15.
- **Carbon & Power Waste:** A pump running with cavitation or unbalance consumes 18–30% more electrical energy per cubic meter of water delivered.
