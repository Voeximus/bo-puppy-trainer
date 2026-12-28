# 1,000-Round Pixar Spacetime Animation Optimization Report

- **Rounds Executed:** `1000`
- **Total Articulated Frames Evaluated:** `1,200,000` (`10` lessons × `120` frames/cycle × `1,000` rounds)
- **Accepted Pareto Parameter Upgrades:** `74`
- **Mean Pixar Quality Score:** `21.45 / 100` → **`90.32 / 100`**
- **Compute Time:** `8.23 s`

## Per-Lesson Convergence Summary

| Lesson | Initial Score | Round-1000 Score | Initial Loss | Final Loss | Accepted Upgrades | Overlap Loss | Ground Pen | IK Comfort |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| **Sit** (`sit`) | 0.0 | **89.54** | 400.947 | **3.0920** | 14 | 0.0000 | 0.0000 | 0.0000 |
| **Down** (`down`) | 49.5 | **94.27** | 19.695 | **1.6515** | 6 | 0.0000 | 0.0000 | 0.0000 |
| **Bite Protocol** (`bite-protocol`) | 20.6 | **86.99** | 44.224 | **3.9016** | 0 | 0.0000 | 0.0000 | 0.0000 |
| **Boring Hands** (`boring-hands`) | 14.6 | **94.43** | 53.909 | **1.6053** | 4 | 0.0000 | 0.0000 | 0.0000 |
| **Place** (`place`) | 3.0 | **87.94** | 97.895 | **3.5982** | 5 | 0.0015 | 0.0000 | 0.0206 |
| **Come** (`come`) | 42.6 | **91.95** | 23.861 | **2.3502** | 2 | 0.0000 | 0.0000 | 0.0051 |
| **Crate** (`crate`) | 1.0 | **87.11** | 130.157 | **3.8649** | 9 | 0.0000 | 0.0000 | 0.0188 |
| **"Yes"** (`yes`) | 48.7 | **90.82** | 20.120 | **2.6949** | 1 | 0.0000 | 0.0000 | 0.0000 |
| **"No"** (`no`) | 16.8 | **89.98** | 49.888 | **2.9566** | 2 | 0.0000 | 0.0000 | 0.0929 |
| **"Break"** (`break`) | 17.6 | **90.15** | 48.687 | **2.9025** | 31 | 0.0000 | 0.0000 | 0.0041 |

## 1,000-Round Convergence Curve

| Round | Curriculum Stage | Mean Loss | Mean Pixar Score | Cumulative Upgrades |
|---:|---|---:|---:|---:|
| 1 | Phase 1: Ground Contact, Gait & IK Comfort | 2.8999 | **90.20** | 0 |
| 50 | Phase 1: Ground Contact, Gait & IK Comfort | 2.8999 | **90.20** | 1 |
| 100 | Phase 1: Ground Contact, Gait & IK Comfort | 2.8999 | **90.20** | 1 |
| 150 | Phase 1: Ground Contact, Gait & IK Comfort | 2.8999 | **90.20** | 1 |
| 200 | Phase 1: Ground Contact, Gait & IK Comfort | 2.8999 | **90.20** | 1 |
| 250 | Phase 2: Minimum-Jerk & Secondary Spring Harmonics | 2.8998 | **90.20** | 4 |
| 300 | Phase 2: Minimum-Jerk & Secondary Spring Harmonics | 2.8994 | **90.20** | 7 |
| 350 | Phase 2: Minimum-Jerk & Secondary Spring Harmonics | 2.8994 | **90.20** | 8 |
| 400 | Phase 2: Minimum-Jerk & Secondary Spring Harmonics | 2.8994 | **90.20** | 8 |
| 450 | Phase 3: Pixar Squash-Stretch & Anticipation | 2.8994 | **90.20** | 9 |
| 500 | Phase 3: Pixar Squash-Stretch & Anticipation | 2.8994 | **90.20** | 9 |
| 550 | Phase 3: Pixar Squash-Stretch & Anticipation | 2.8994 | **90.20** | 9 |
| 600 | Phase 3: Pixar Squash-Stretch & Anticipation | 2.8994 | **90.20** | 10 |
| 650 | Phase 4: Lure Gaze & Zero-Overlap Staging | 2.8694 | **90.29** | 16 |
| 700 | Phase 4: Lure Gaze & Zero-Overlap Staging | 2.8677 | **90.30** | 19 |
| 750 | Phase 4: Lure Gaze & Zero-Overlap Staging | 2.8673 | **90.30** | 22 |
| 800 | Phase 4: Lure Gaze & Zero-Overlap Staging | 2.8672 | **90.30** | 24 |
| 850 | Phase 5: Fine Coordinate Pareto Polish | 2.8635 | **90.31** | 32 |
| 900 | Phase 5: Fine Coordinate Pareto Polish | 2.8620 | **90.32** | 49 |
| 950 | Phase 5: Fine Coordinate Pareto Polish | 2.8618 | **90.32** | 62 |
| 1000 | Phase 5: Fine Coordinate Pareto Polish | 2.8618 | **90.32** | 74 |
