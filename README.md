# 🎬 Kuku PromoAI — Microdrama Promo Miner & Ranking Engine
> **Kuku FM AI Generalist Assignment — Problem 1 Solution**  
> Built by **Parv Jain**

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new)

---

## 🎯 What It Solves (Problem 1)
In vertical microdramas (1–2 minute episodes like Kuku TV, ReelShort, DramaBox), manual selection of promotional clips for Instagram Reels, TikTok, and YouTube Shorts is a bottleneck.

**PromoAI** automates this by reading microdrama screenplays and mining the highest-converting 20–60 second promos:
1. **0–3s Hook Detection:** Flags immediate physical/status shocks (slaps, gunshots, wine throws, secret reveals).
2. **Cliffhanger Boundary Calibration:** Cuts at peak unresolved tension before narrative catharsis to drive app installs.
3. **Standalone Coherence Scoring:** Ensures cold viewers with zero prior lore understand the conflict.
4. **Virality Ranking Engine:** Produces a prioritized posting order with multi-objective weighted scoring.
5. **Quality Audit & Failure Analysis:** Pinpoints exactly where the model fails (exposition shouting, silent visual prop reveals, cross-cut wardrobe continuity) and how to mitigate them.

---

## 🚀 Live Demo & Structure

### Files in this Repository:
- `index.html`: Clean, responsive studio interface with dark-mode aesthetic, Kuku branding, metric counters, and tabs.
- `app.js`: Interactive promo miner engine, real-time 9:16 vertical phone simulator, dynamic re-ranking sliders, and CSV/JSON exporter.
- `styles.css`: Glassmorphic styling, iOS 9:16 phone mockup, animated ambient mesh.
- `promos_output.json`: Unedited raw output dataset with exact episode timestamps, hooks, cliffhangers, and virality scores.
- `solution_doc.md`: 2-page complete assignment response covering system architecture, assumptions, ranking rationale, failure modes, and unit economics (<$0.01 per show).
- `vercel.json`: Zero-config instant deployment for Vercel.

---

## 🛠️ Quick Start & Local Run
Zero build steps or dependencies needed! Simply open `index.html` in any browser:

```bash
# Clone the repository
git clone https://github.com/Parvjain19/kuku-promo-ai.git
cd kuku-promo-ai

# Open directly in browser
open index.html

# Or run a local lightweight server
npx serve .
# or
python3 -m http.server 3000
```

---

## ☁️ 1-Minute Vercel Deployment
Deploying to Vercel takes 30 seconds:

```bash
# Using Vercel CLI:
npx vercel deploy --prod
```
Or import this repository directly into your [Vercel Dashboard](https://vercel.com/new).

---

## 📊 Summary of Extracted Promos
| Rank | Title | Episode | Timestamps | Duration | Virality Index | Best Channel |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **#1** | **The Slap & The Black Card** | Ep 1 | `00:04 - 00:46` | 42s | **9.7 / 10** | TikTok |
| **#2** | **The DNA Test at the Altar** | Ep 5 | `00:02 - 00:49` | 47s | **9.6 / 10** | Instagram Reels |
| **#3** | **The Fake Janitor Boardroom** | Ep 12 | `00:03 - 00:41` | 38s | **9.4 / 10** | TikTok |
| **#4** | **Poisoned Champagne Swap** | Ep 18 | `00:01 - 00:43` | 42s | **9.3 / 10** | Instagram Reels |
| **#5** | **Divorce Papers in the Rain** | Ep 24 | `00:05 - 00:52` | 47s | **9.2 / 10** | Instagram Reels |
| **#6** | **Cross-Episode: Heir Returns** | Ep 29-30 | `00:35 - 00:25` | 47s | **8.9 / 10** | YouTube Shorts |
