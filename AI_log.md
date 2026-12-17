# AI & Development Log — TechDesk AI

**Event:** ATLAS Hackathon 2026
**Team / Solo:** [Apna Name / Team Name]
**Project Name:** TechDesk AI — Smart Shop Quotation & Repair Assistant
**Live Demo URL:** https://tech-ai-phi.vercel.app
**Repository:** [GitHub Repo Link — Private/Public]
**Last Updated:** December 17, 2026

---

## 1. Project Overview
- **Problem Statement:** Local computer & printing shops spend too much time manually drafting GST quotations, looking up part prices, and tracking customer repair tickets.
- **Solution:** TechDesk AI is a fast web assistant with a searchable **Shop Catalog**, **Quotation Builder**, and **Repair Tracker** built to generate customer quotes in seconds.

---

## 2. Tech Stack & AI Tools Used
| Category | Tool / Technology | Purpose |
| :--- | :--- | :--- |
| **Frontend** | React, Vite, TypeScript, Tailwind CSS | Fast responsive UI (`Shop Catalog`, `Quotation Builder`, `Repair Tracker`) |
| **AI Prototyping** | Google AI Studio / Gemini | Initial app generation & smart assistant workflows |
| **Local Dev & Git** | VS Code, GitHub Desktop, Node.js | Version control, file organization, and local testing |
| **Deployment** | Vercel (Hobby Plan) | Instant frontend hosting with zero cold-start delay |

---

## 3. Key Prompts & AI-Assisted Development
- **App Scaffolding (Google AI Studio):** Prompted for a dark-themed shop quotation & repair tracker dashboard with INR pricing, category filters (`Storage`, `Power & Battery`, `Peripherals`, `Networking`, `Printers`, `Laptops`, `Services`), and one-click `+ Add to Quote`.
- **Deployment Debugging (AI Assistant):** Used AI to diagnose Git tracking warnings, subfolder root directory mapping on Vercel, and npm peer dependency conflicts.
- **[Hackathon Day Prompt]:** [Yahan woh 1–2 main prompts add karo jo final round mein use karo]

---

## 4. Bugs, Challenges & How We Fixed Them
| Issue / Error | Root Cause | Fix Applied |
| :--- | :--- | :--- |
| **Vercel `404: DEPLOYMENT_NOT_FOUND`** | Project files were nested inside a subfolder (`techdesk-ai---smart-shop-quotation-&-repair-assistant`) instead of repo root. | Set Vercel **Root Directory** to the exact subfolder name. |
| **Build Failed (`ERESOLVE` / `esbuild` conflict)** | `esbuild@^0.25.0` conflicted with `vite@8.4.4`'s peer dependency requirement (`^0.27.0 \|\| ^0.28.0`). | Added Install Command override `npm install --legacy-peer-deps` in Vercel **Build & Development Settings** and redeployed without build cache. |
| **Offline Demo Reliability** | Live Gemini API calls can hit rate limits during judging. | Kept an offline fallback/static catalog so the quotation workflow works smoothly even without an active API key. |

---

## 5. Human Decisions vs. AI Output
- **What AI helped with:** Initial component layout, catalog structure, and rapid error diagnosis.
- **What I decided & verified:**
  - Chose a clean dark UI with high-contrast yellow action buttons for quick shop counter usage.
  - Managed private GitHub repo publishing so source code stays private while the live Vercel URL remains accessible for judges.
  - Tested the live production build (`https://tech-ai-phi.vercel.app`) end-to-end and fixed browser zoom/layout issues before recording the demo.

---

## 6. Next Steps / Demo Readiness
- [x] GitHub repository published (`tech-ai`)
- [x] Vercel production deployment live & verified (`Ready`)
- [ ] Record 60–90 second demo video (`Win + G` screen recording)
- [ ] Final check of live URL in Incognito window before submission