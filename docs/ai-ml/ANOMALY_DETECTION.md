# Isolation Forest Anomaly Detection Engine — SVARAFLOW

**Project:** SVARAFLOW  
**Team:** FOXGLITCH  
**Competition:** Prasunex Innovathon 2026  
**Document Status:** Verified against Implementation  
**Last Updated:** 2026-11-25  
**Source of Information:** `apps/api/app/ml/anomaly.py`  

---

## 1. Algorithmic Principle: Isolation Forest

SVARAFLOW uses the **Isolation Forest** algorithm (Liu, Ting & Zhou) implemented via Scikit-learn.

### Why Isolation Forest for Water Pump Acoustics?
- **Few Anomalies Needed:** It explicitly isolates anomalies rather than profiling normal points with complex multi-dimensional convex hulls.
- **Sub-Sampling Efficiency:** Anomalies are few and topologically sparse in high-dimensional feature space; they are isolated near the root of the tree with fewer random splits.
- **Linear Computational Complexity:** $O(n)$ inference time ensures sub-second response on standard web servers without GPU requirements.

```mermaid
graph TD
    subgraph TreeEnsemble [100 Isolation Trees]
        T1[Tree 1]
        T2[Tree 2]
        T3[...]
        T100[Tree 100]
    end

    InputVector[Z-Score Normalized Feature Vector] --> TreeEnsemble
    TreeEnsemble --> PathLength[Average Path Length h_x]
    PathLength --> AnomalyScore[Compute Anomaly Score s_x]
    AnomalyScore --> ContinuousScale[Sigmoid Mapping 0.00 to 1.00]
    ContinuousScale --> Categorize{Threshold Checks}
    Categorize -->|< 0.40| Normal[NORMAL]
    Categorize -->|0.40 - 0.69| Mild[MILD DEVIATION]
    Categorize -->|>= 0.70| Significant[SIGNIFICANT DEVIATION]
```

---

## 2. Mathematical Scoring Formulation

### 2.1 Path Length & Anomaly Score
For an observed normalized feature vector $\mathbf{x} \in \mathbb{R}^{38}$:
$$s(\mathbf{x}, n) = 2^{-\frac{\mathbb{E}(h(\mathbf{x}))}{c(n)}}$$
where $\mathbb{E}(h(\mathbf{x}))$ is the average path length across all 100 isolation trees, and $c(n)$ is the average path length of unsuccessful searches in a Binary Search Tree of $n$ instances:
$$c(n) = 2 \left(\ln(n - 1) + 0.5772156649\right) - \frac{2(n - 1)}{n}$$

### 2.2 Continuous Score Sigmoid Transformation (`apps/api/app/ml/anomaly.py`)
To provide a smooth, intuitive score for operators between $0.00$ and $1.00$:
```python
# Raw decision function output from scikit-learn (centered near 0.0)
raw_score = float(model.decision_function([scaled_vector])[0])

# Calibrated sigmoid transformation:
# Negative raw score -> anomaly (few splits) -> high score (approaching 1.00)
# Positive raw score -> normal inlier (many splits) -> low score (approaching 0.00)
anomaly_score = float(1.0 / (1.0 + np.exp(4.0 * (raw_score - 0.05))))
anomaly_score = min(0.99, max(0.01, anomaly_score))
```

---

## 3. Explainability & Contributing Feature Isolation

To ensure technical transparency, SVARAFLOW ranks the top feature deviations contributing to an anomaly alert:

$$z_j = \left| \frac{f_j - \mu_j}{\sigma_j} \right| \quad \text{for } j = 1, \dots, 38$$
$$\Delta\%_j = \left( \frac{f_j - \mu_j}{|\mu_j| + 10^{-5}} \right) \times 100\%$$

The top 3 features with highest absolute z-scores are returned in `feature_deviations` (e.g., `spectral_centroid_mean: z=4.82, +85.4% shift`), allowing engineers to immediately understand what acoustic characteristic triggered the alert.

---

## 4. Repeated Deviation Escalation Rule

If the latest anomaly score exceeds $0.60$ and at least 2 of the previous 3 consecutive inspections on that pump also scored $> 0.60$:
$$\implies \mathbf{is\_repeated\_deviation = True}$$
This sets the asset's operational status to `INSPECTION_REQUIRED` and boosts its community priority score by $+15\%$, catching progressive mechanical wear before complete pump seizure.
