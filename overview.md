# StockTax Pro — App Overview

## What is StockTax Pro?

**StockTax Pro** is a personal, open-source tax visualisation tool built for individual Indian stock traders and investors. It parses broker export files from **Angel One**, **Kite (Zerodha)**, and **Upstox**, calculates capital gains tax liability under the Indian Income Tax Act (Section 111A / 112A), surfaces tax-loss harvesting opportunities, and generates ITR-ready summaries — all locally in the browser with no data leaving the device.

> This is a personal project. It is not a registered financial or tax advisory service. Always consult a CA for complex situations.

---

## Supported Brokers

| Broker | P&L File | Holdings File |
|--------|----------|---------------|
| **Angel One** | Tax P&L Statement (.xlsx) | Holding Details (.xlsx) |
| **Kite (Zerodha)** | Tax P&L Report (.xlsx) | Holdings Export (.csv) |
| **Upstox** | Tax Report (.xlsx) | Holdings Report (.xlsx) |

Multiple brokers can be uploaded together. Holdings are merged using ISIN-based deduplication with weighted-average cost basis.

---

## Application Routes

| Path | Component | Description |
|------|-----------|-------------|
| `/` | redirect | Redirects to `/landing` |
| `/landing` | `Landing` / `MobileLanding` | Marketing / info page (responsive) |
| `/upload` | `UploadPage` | Broker file upload flow |
| `/dashboard/overview` | `Overview` | KPIs, donut chart, monthly P&L |
| `/dashboard/portfolio` | `Portfolio` | Holdings analysis with charts |
| `/dashboard/stcg-ltcg` | `StcgLtcg` | STCG / LTCG trade-level breakdown |
| `/dashboard/categories` | `Categories` | Filter trades by type (Delivery / Intraday / F&O) |
| `/dashboard/harvesting` | `Harvesting` | Tax-loss harvesting simulator |
| `/dashboard/carry-forward` | `CarryForward` | Multi-year carry-forward loss tracker |
| `/dashboard/simulation` | `Simulation` | What-if tax projection (PRO feature) |
| `/dashboard/itr-summary` | `ItrSummary` | Schedule 112A / ITR-ready data |
| `/dashboard/year-comparison` | `YearComparison` | Year-over-year performance trends |
| `/dashboard/guide` | `Guide` | Quick tax filing reference guide |
| `/dashboard/learning` | `LearningGuide` | 10-chapter interactive learning guide |
| `/privacy` | `PrivacyPolicy` | Privacy policy (footer-only page) |
| `/terms` | `TermsOfService` | Terms of service (footer-only page) |
| `/risk-disclosure` | `RiskDisclosure` | Risk disclosure (footer-only page) |

---

## Key Features

### 1. Multi-Broker File Upload (`/upload`)

- Three broker cards displayed upfront (Angel One, Kite, Upstox) — no dropdowns or "Add Broker" button
- Each card has two drop zones: **P&L file** and **Holdings file**
- Files can be cleared and re-uploaded individually using a per-zone  button
- **ValidationModal**: if only one of the two files is uploaded for a broker when the user clicks "Review & Continue", the proceed is blocked and a modal explains what is missing and offers to skip that broker
- Financial year selector (default: 2024-25)
- Carry-forward losses input for FY 2021-22 through 2023-24 (expandable panel)
- Password-protected holdings files (Angel One) supported via a PIN input dialog

### 2. Tax Calculation Engine (`taxEngine.ts`)

Calculations follow Indian income tax rules:

- **STCG** (Section 111A): 20% on net short-term gains (holding < 1 year)
- **LTCG** (Section 112A): 12.5% on net long-term gains above ₹1,25,000 annual exemption
- **Intraday**: treated as speculative business income, taxed at slab rate
- **F&O**: treated as non-speculative business income, taxed at slab rate
- **Loss offset rules**: STCL offsets STCG first, then LTCG; LTCL offsets LTCG only
- **Carry-forward losses**: applied from store, reduce taxable amounts; losses track expiry by FY
- **Grandfathering**: Jan 31, 2018 valuation rules for pre-2018 LTCG assets

### 3. Overview Dashboard (`/dashboard/overview`)

- **KPI row**: Total Tax Liability, Net Realized P&L, STCG Tax, LTCG Tax (with remaining ₹1.25L exemption)
- **Tax Breakdown Donut**: ApexCharts donut showing STCG / LTCG / Intraday / F&O share
- **Monthly P&L bar chart**: April–March financial year progression
- **Action Items panel**: harvestable amount from unrealized losses, LTCG exemption remaining
- **Financial Year selector**: switches the active FY, retriggers tax recomputation

### 4. Portfolio Analysis (`/dashboard/portfolio`)

- Holdings table with unrealized P&L, category (STCG/LTCG), sector
- Portfolio composition charts (sector allocation, STCG vs LTCG split)
- Tabs for different views (list / charts)

### 5. STCG / LTCG Breakdown (`/dashboard/stcg-ltcg`)

- Trade-level table with symbol, buy/sell dates, cost basis, gains, tax category
- Separate tabs for STCG and LTCG trades
- Aggregate totals per category

### 6. Trade Categories (`/dashboard/categories`)

- Filter trades by type: Delivery, Intraday, F&O
- Stats per category: total P&L, win rate, average profit, brokerage cost
- ApexCharts bar charts per category

### 7. Tax Loss Harvesting — USP (`/dashboard/harvesting`)

The primary differentiator of the app:

- **Harvest Slider**: choose how aggressively to harvest (% of available losses)
- **Position table**: filter by all / loss / gain / STCG / LTCG
- **Priority labels**: High / Medium / Low based on loss size and days-to-FY-end
- **Real-time impact panel**: tax saved, net saving after brokerage, carry-forward created, post-harvest STCG and LTCG tax
- **Harvest Optimizer** (`harvestOptimizer.ts`): auto-selects the optimal set of positions to close using a scoring algorithm that accounts for brokerage (0.1%, capped at ₹20/leg), wash-sale avoidance (30-day rule), near-LTCG conversion window (335–365 days), and minimum net saving threshold (₹200)
- **HarvestOptimalModal**: shows selected positions, skipped positions with reasons (ltcl_no_target, near_ltcg, low_net_saving, wash_sale), carry-forward created, rebuy-safe dates
- **AI Insights Modal** (via Supabase Edge Function proxy + response caching in Zustand):
  - Section 1: Harvest Scorecard (overall grade A–F, 4 scoring dimensions)
  - Section 2: Stock Intelligence (per-stock verdict: Harvest Now / Wait for LTCG / Hold & Monitor, business health, sector outlook, quarterly trend)
  - Section 3: Opportunity Scanner (tax_saving / timing / rebalance / exemption / carry_forward opportunities)
  - Section 4: Risk Radar
  - Responses cached in `aiInsightsCache` by portfolio fingerprint to avoid redundant API calls
- **PDF Export**: generates a downloadable harvest report using `@react-pdf/renderer`

### 8. Carry Forward Losses (`/dashboard/carry-forward`)

- Input and display losses from FY 2021-22 onwards
- Four loss types per year: STCL, LTCL, Speculative Loss, Non-Speculative Loss
- 8-year expiry tracking per loss entry
- Visual summary of losses being utilised in the current year

### 9. Tax Simulation — PRO (`/dashboard/simulation`)

Multiple sub-components:

- **Current Tax Status**: live summary from `computedTax`
- **Income Slab Expander**: adds salary / business / rental / other income to determine intraday & F&O slab rate
- **What-If Simulator**: simulate selling additional holdings at different prices; tax impact shown in real time
- **Scenario Comparison**: side-by-side current vs simulated tax
- **Advance Tax Calculator**: quarterly installment amounts based on projected tax
- **Wait vs Sell**: compares tax cost of selling now (STCG) vs waiting for LTCG conversion
- **Tax Projection Chart**: projects year-end tax at current run rate
- **Tax Budget Tracker**: set a tax budget and track remaining headroom

### 10. ITR Summary (`/dashboard/itr-summary`)

- Schedule 112A-ready data (LTCG trade list with ISIN, buy/sell dates, quantities, values)
- Schedule 111A totals
- Intraday and F&O income summary
- Carry-forward loss utilisation table
- Excel export via `itrExportUtils.ts`
- PDF export via `ItrPdfDocument` (`@react-pdf/renderer`)
- Share with CA modal

### 11. Year Comparison (`/dashboard/year-comparison`)

- Multi-year P&L trend charts
- Tax liability change year-over-year

### 12. Guide (`/dashboard/guide`)

- Quick-reference cheat sheet for capital gains tax rules
- STCG / LTCG / Intraday / F&O rates and rules
- ITR filing checklist
- Supported brokers: Angel One, Kite (Zerodha), Upstox

### 13. Learning Guide (`/dashboard/learning`)

- 10-chapter interactive accordion-based guide on tax-loss harvesting
- Progress tracking stored in `localStorage` (by chapter ID)
- "New" badge + notification dot in sidebar until first visit
- Full-text search with highlighted matches
- Key Takeaway boxes (green / amber / red / blue variants)
- Trophy reward when all chapters completed
- External reference links

---

## Demo Mode

- The **"Try Demo"** button on the landing page loads realistic mock data (trades, holdings, carry-forward losses, other income, advance tax) using `mockData.ts`
- Sets `isDemoData = true` in the store
- **BrokerManager** in the sidebar detects `isDemoData` and renders a "Demo mode active — Connect Broker" CTA instead of the normal add/remove broker UI
- Clicking "Connect Broker" sets `isDemoData = false` and navigates to `/upload`
- AI Insights in demo mode uses a set of pre-defined `DEMO_AI_RESPONSES` (no live API calls)

---

## State Management (`useStore.ts`)

Zustand store with `persist` middleware (localStorage, date-aware JSON reviver to restore `Date` objects after rehydration):

| State field | Type | Description |
|-------------|------|-------------|
| `allTrades` | `Trade[]` | All trades across all FYs and brokers |
| `trades` | `Trade[]` | Filtered to `selectedFY` |
| `holdings` | `Holding[]` | Merged holdings from all brokers |
| `carryForwardLosses` | `CarryForwardLoss[]` | Multi-year carry-forward entries |
| `selectedFY` | `string` | Active financial year (default: `2024-25`) |
| `computedTax` | `TaxSummary` | Recomputed on every FY/data change |
| `simulatedTax` | `TaxSummary` | Reflects simulation state |
| `simulationState` | `SimulationState` | Symbol  qty map for simulated sells |
| `brokerData` | `Record<string, BrokerDataEntry>` | Per-broker parsed data |
| `pnlSummary` | `PnLSummary \| null` | Aggregate P&L from all brokers |
| `aiInsightsCache` | `Record<string, object>` | Cached AI responses by fingerprint |
| `isDemoData` | `boolean` | Whether current data is demo data |

Key actions: `loadData`, `setBrokerData`, `removeBrokerData`, `rebuildFromBrokers`, `setSelectedFY`, `clearData`, `setIsDemoData`, `setAiInsightsCache`

`rebuildFromBrokers()` merges all `brokerData` entries into unified `allTrades` + `holdings` + `pnlSummary` and recomputes tax. If 0 brokers remain, it resets all data to empty state.

---

## Data Parsers (`src/lib/`)

| File | Broker | Parses |
|------|--------|--------|
| `pnlParser.ts` | Angel One | Tax P&L .xlsx  `PnLSummary` + `Trade[]` |
| `angelOneParser.ts` | Angel One | Legacy P&L parser |
| `angelOneHoldingsParser.ts` | Angel One | Holdings .xlsx  `Holding[]` |
| `kitePnlParser.ts` | Kite (Zerodha) | Tax P&L .xlsx  `PnLSummary` + `Trade[]` |
| `kiteHoldingsParser.ts` | Kite (Zerodha) | Holdings .csv  `Holding[]` |
| `upstoxPnlParser.ts` | Upstox | Tax Report .xlsx  `PnLSummary` + `Trade[]` |
| `upstoxHoldingsParser.ts` | Upstox | Holdings .xlsx  `Holding[]` |
| `portfolioParser.ts` | Angel One (legacy) | DP statement (password-protected .xlsx) |
| `dpParser.ts` | Generic | Demat DP PDF parser |
| `brokerParser.ts` | All | Unified routing layer dispatching to the correct parser |

---

## Landing Page

- **Desktop** (`Landing.tsx`): split into 6 sections — HeroSection, TaxBreakdownSection, DashboardIntelligenceSection, HarvestingSimulatorSection, AuditReportsSection, AlgorithmSection
- **Mobile** (`MobileLanding.tsx`): single-page mobile-optimised layout with interactive sliders, feature cards, and trust badges
- Both versions show multi-broker support (Angel One  Kite  Upstox pills/badges)
- Footer includes: Features, Simulator, Architecture anchor links + Privacy Policy, Terms of Service, Risk Disclosure links (all navigable)
- Urgency banner: "Your tax harvesting window is closing before March 31st"

---

## Legal Pages (Footer-Only)

| Route | Page | Key Content |
|-------|------|-------------|
| `/privacy` | Privacy Policy | All processing happens locally; no data collection; no third-party analytics |
| `/terms` | Terms of Service | Personal learning project; no financial/tax advice; no warranties |
| `/risk-disclosure` | Risk Disclosure | Estimation risks; Section 111A/112A accuracy note; not SEBI/IRDA registered; consult a CA |

All three pages have a  Back button and are not linked from the main navbar.

---

## Deployment

- Hosted on **Vercel**
- `vercel.json` contains a catch-all SPA rewrite rule (`/(.*)  /index.html`) to fix 404s on direct URL access or page refresh
- AI Insights call goes through a **Supabase Edge Function** (`ai-proxy`) to keep API keys server-side

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | React 18 + TypeScript |
| Build | Vite 5 |
| Styling | Tailwind CSS |
| UI Components | shadcn/ui (Radix UI primitives) |
| Charts | ApexCharts (`react-apexcharts`) |
| Animations | Framer Motion |
| State | Zustand + persist middleware |
| Routing | React Router v6 |
| PDF Generation | @react-pdf/renderer |
| Excel Parsing | SheetJS (xlsx) |
| Testing | Vitest |
| Edge Functions | Supabase (AI proxy) |
| Deployment | Vercel |

---

## How It Works

1. **Upload**  Import P&L and Holdings exports from Angel One, Kite, or Upstox (or all three together)
2. **Parse**  Broker-specific parsers extract trades and holdings; multi-broker data is merged
3. **Calculate**  Tax engine computes STCG, LTCG, Intraday, F&O liability under Indian tax rules
4. **Explore**  Navigate the dashboard to see breakdowns, portfolio analysis, and monthly trends
5. **Harvest**  Use the harvesting page to identify loss positions, run the optimizer, and see AI insights
6. **Simulate**  Model different exit scenarios, add income context, and project year-end tax
7. **Export**  Download ITR-ready Excel/PDF summaries or a harvest report PDF

---

*StockTax Pro — Simplifying taxes for Indian traders and investors.*
*Personal project. Not tax advice. Consult a CA for complex situations.  2026*
