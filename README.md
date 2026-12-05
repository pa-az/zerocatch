# ZeroCatch

**Canadian bank & brokerage sign-up bonus radar — stripped of the fine-print traps.**

ZeroCatch watches official Canadian promotional pages, extracts the real requirements and fine-print strings using AI, and computes your **True Net Profit**, **Friction Score (0–100)**, **Effective $/Hour**, and a clean **Exit Playbook** with one-click `.ics` calendar reminders.

## What Makes ZeroCatch Different
- **Honest Strategy Math:** Automatically compares paying monthly fees vs. locking up a minimum balance to waive them, deducting lost HISA interest based on your preferred savings rate.
- **Zero Affiliate Bias:** Offers are ranked purely by true net cash value, friction, and time required.
- **Live Fine-Print Decoder:** Paste any Canadian promo URL or ad copy directly in the web app to calculate whether it's actually worth doing.
- **No Account Required:** Checklists save locally in your browser and `.ics` calendar downloads remind you when to check your bonus payout and when your clawback window safely ends.

## Project Structure
- `sources/canada.json` — Official Canadian bank & brokerage promo URLs monitored by the watcher.
- `scripts/scan-offers.ts` — Daily/on-demand watcher CLI (`npm run scan`) that fetches live pages, detects content-hash changes, extracts structured terms via Vertex AI / Gemini, and writes `data/offers.json` + `data/scan-log.json`.
- `src/lib/scoring.ts` — 100% deterministic net-profit, opportunity-cost, friction, red-flag, and playbook engine.
- `src/lib/analyzer.ts` — Shared HTML fetcher + Vertex AI (`gcloud`) / Gemini API (`GEMINI_API_KEY`) structured extractor.
- `src/lib/ics.ts` — RFC 5545 `.ics` calendar reminder generator.
- `src/app/` — Next.js App Router website + `/api/analyze`, `/api/offers`, `/api/alerts`.

## Local Development

```bash
npm install
npm test          # Run deterministic scoring & ICS unit tests
npm run scan      # Scan Canadian promo sources and update data/offers.json
npm run dev       # Start web app on http://localhost:3040
```

### AI Provider Configuration
By default, ZeroCatch uses your authenticated local `gcloud` CLI against Google Cloud Vertex AI (`GCP_PROJECT`, `VERTEX_LOCATION`, `VERTEX_MODEL`). For CI or serverless deployments (Vercel, GitHub Actions), set `GEMINI_API_KEY` instead.
