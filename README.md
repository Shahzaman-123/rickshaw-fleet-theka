# Rickshaw Fleet Theka Ledger

A complete working web app for a small rickshaw / Mazda fleet owner: daily
theka collection, driver advances, maintenance, fuel, documents, challans and
per-vehicle profit. Built locally with React + Vite + Tailwind. Data persists
in localStorage — no backend needed.

## Run it

```bash
npm install
npm run dev      # dev server
npm run build    # production build -> dist/
npm run preview  # serve the production build
node scripts/verify.mjs   # 93 data-layer checks — all must pass
```

Deploy the built app to Cloudflare Workers (static assets) with
`deploy-cloudflare.py` — worker name `rickshaw-fleet-theka`.

## What is inside (16 modules + Dashboard)

Dashboard (fleet KPIs, top defaulters, workshop now, documents expiring) ·
Fleet (CRUD, status, documents) · Drivers (CRUD, CNIC, licence expiry) ·
Collections (monthly green/red/amber grid, double-submit protection) ·
Advances (daily-deduction recovery, running balance) · Maintenance
(workshop jobs, create/cancel/reschedule, same-vehicle conflict check) ·
Fuel (owner diesel, cost per vehicle) · Documents & Challans (expiry alerts,
challan log) · Money & P&L (per-vehicle profit, money reconciles) ·
Expenses · Staff & Attendance (self-marking, top of page) · Reminders
(WhatsApp templates with real amounts) · Reports (printable HTML tables, no
raw JSON) · Settings (owner-only, Groq key field) · Roles & Access (Owner /
Munshi / Driver) · Fleet Chat (Groq `openai/gpt-oss-120b` with key from
Settings, offline live-data engine fallback).

## Demo data (November 2026 — reconciles exactly)

- Fleet: 9 rickshaws @ Rs 1,000/day + 2 Mazdas @ Rs 2,500/day; R-07 in
  workshop 10–15 Nov (engine overhaul Rs 25,000).
- Theka due Rs 414,000 = collected Rs 352,000 + outstanding Rs 62,000.
- Top outstanding: M-02 Muhammad Hussain Rs 22,000; M-01 Allah Ditta
  Rs 18,000.
- Advances given Rs 32,000, recovered Rs 9,000, outstanding Rs 23,000
  (Ashraf Rs 15,000, Bilal Rs 8,000).
- Maintenance Rs 48,500; owner fuel Rs 60,000; expenses Rs 35,000;
  fleet profit Rs 208,500; worst vehicle R-07 Rs −5,000; downtime loss
  Rs 6,000; challans pending Rs 2,500.
