import type { Holding, TaxSummary } from '@/lib/types';
import type { OptimalHarvestResult } from '@/lib/harvestOptimizer';

// ─── Section 1: Harvest Scorecard ────────────────────────────────────────────

export interface ScorecardDimension {
  name: string;
  score: number; // 0–100
  label: string; // e.g. "Excellent", "Good", "Fair", "Poor"
  insight: string;
}

export interface ScorecardResponse {
  overallGrade: 'A' | 'B' | 'C' | 'D' | 'F';
  overallScore: number; // 0–100
  headline: string;
  dimensions: ScorecardDimension[];
}

// ─── Section 2: Stock Intelligence ───────────────────────────────────────────

export interface StockIntelItem {
  symbol: string;
  unrealizedLoss: number;            // INR — filled from payload, not AI
  holdingDays: number;               // filled from payload
  category: 'STCG' | 'LTCG';
  verdict: 'Harvest Now' | 'Wait for LTCG' | 'Hold & Monitor';
  confidenceLevel: number;           // 1–5
  businessHealth: 'Strong' | 'Moderate' | 'Weak' | 'Declining';
  sectorOutlook: 'Positive' | 'Neutral' | 'Negative';
  quarterlyTrend: string;            // e.g. "Revenue up 12% YoY in Q3, margins compressed"
  marketPosition: string;            // e.g. "#2 in FMCG oral care, strong retail moat"
  verdictReason: string;             // 2–3 sentence explanation
  keyRisk: string;                   // biggest risk to the stock
  rebuySuggestion: string;           // when/how to rebuy after harvesting
}

export interface StockIntelResponse {
  stocks: StockIntelItem[];
}

// ─── Section 3: Opportunity Scanner ──────────────────────────────────────────

export interface OpportunityItem {
  type: 'tax_saving' | 'timing' | 'rebalance' | 'exemption' | 'carry_forward';
  priority: 'High' | 'Medium' | 'Low';
  title: string;
  description: string;
  potentialSaving?: number; // INR
  actionRequired: string;
  deadline?: string;
}

export interface OpportunityResponse {
  opportunities: OpportunityItem[];
  biggestMissedSaving: number; // INR
  summaryLine: string;
}

// ─── Section 4: Risk Radar ────────────────────────────────────────────────────

export interface RiskItem {
  category: 'wash_sale' | 'timing' | 'liquidity' | 'tax_rule' | 'market';
  severity: 'High' | 'Medium' | 'Low';
  title: string;
  description: string;
  mitigation: string;
}

export interface RiskRadarResponse {
  riskLevel: 'High' | 'Medium' | 'Low';
  risks: RiskItem[];
  clearanceChecklist: string[];
}

// ─── Aggregate cache shape ────────────────────────────────────────────────────

export interface AiSectionsResult {
  scorecard: ScorecardResponse;
  stockIntel: StockIntelResponse;
  opportunities: OpportunityResponse;
  riskRadar: RiskRadarResponse;
}

// ─── Cache key ────────────────────────────────────────────────────────────────

export function buildCacheKey(optimalResult: OptimalHarvestResult | null, fyDaysLeft: number): string {
  const slim = {
    stcgTarget: optimalResult?.stcgTarget ?? 0,
    ltcgTarget: optimalResult?.ltcgTarget ?? 0,
    selectedSymbols: (optimalResult?.selected ?? []).map(p => p.symbol).sort(),
    daysLeftInFY: fyDaysLeft,
  };
  return hashPayload(slim);
}

export function hashPayload(payload: object): string {
  const str = JSON.stringify(payload);
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = ((hash << 5) - hash) + str.charCodeAt(i);
    hash |= 0;
  }
  return hash.toString(36);
}

// ─── Payload builders ─────────────────────────────────────────────────────────

export function buildScorecardPayload(
  optimalResult: OptimalHarvestResult | null,
  fyDaysLeft: number,
  computedTax: TaxSummary,
) {
  return {
    harvestPlan: {
      stcgTarget: optimalResult?.stcgTarget ?? 0,
      ltcgTarget: optimalResult?.ltcgTarget ?? 0,
      totalTaxSaved: optimalResult?.totalTaxSaved ?? 0,
      selectedCount: (optimalResult?.selected ?? []).length,
      skippedCount: (optimalResult?.skipped ?? []).length,
      carryForward: optimalResult?.carryForward ?? 0,
    },
    taxSituation: {
      stcgGains: computedTax.stcgGains,
      ltcgGains: computedTax.ltcgGains,
      totalTaxLiability: computedTax.totalTaxLiability,
      ltcgExemptionUsed: computedTax.ltcgExemptionUsed,
    },
    fyDaysLeft,
  };
}

export function buildStockIntelPayload(
  _optimalResult: OptimalHarvestResult | null,
  holdings: Holding[],
) {
  // Pick top 3 stocks with the largest unrealized losses
  const top3 = [...holdings]
    .filter(h => h.unrealizedPnL < 0)
    .sort((a, b) => a.unrealizedPnL - b.unrealizedPnL) // most negative first
    .slice(0, 3)
    .map(h => ({
      symbol: h.symbol,
      unrealizedLoss: Math.round(Math.abs(h.unrealizedPnL)),
      holdingDays: h.holdingPeriod ?? 0,
      category: h.category,
      quantity: h.quantity,
      avgBuyPrice: Math.round(h.avgBuyPrice),
      currentPrice: Math.round(h.currentPrice),
    }));

  return { top3LossStocks: top3 };
}

export function buildOpportunityPayload(
  computedTax: TaxSummary,
  holdings: Holding[],
  fyDaysLeft: number,
  optimalResult: OptimalHarvestResult | null,
) {
  const LTCG_EXEMPTION = 125_000;
  const ltcgExemptionRemaining = Math.max(0, LTCG_EXEMPTION - (computedTax.ltcgExemptionUsed ?? 0));

  const nearLtcgHoldings = holdings.filter(h => {
    const daysToLtcg = Math.max(0, 365 - (h.holdingPeriod ?? 0));
    return daysToLtcg > 0 && daysToLtcg <= 90 && h.unrealizedPnL < 0;
  }).map(h => ({
    symbol: h.symbol,
    daysToLTCG: Math.max(0, 365 - (h.holdingPeriod ?? 0)),
    unrealizedLoss: h.unrealizedPnL,
  }));

  return {
    taxSituation: {
      stcgGains: computedTax.stcgGains,
      ltcgGains: computedTax.ltcgGains,
      totalTaxLiability: computedTax.totalTaxLiability,
      ltcgExemptionRemaining,
    },
    harvestPlan: {
      totalTaxSaved: optimalResult?.totalTaxSaved ?? 0,
      carryForward: optimalResult?.carryForward ?? 0,
    },
    nearLtcgHoldings,
    fyDaysLeft,
  };
}

export function buildRiskPayload(
  optimalResult: OptimalHarvestResult | null,
  holdings: Holding[],
  fyDaysLeft: number,
) {
  const holdingMap = new Map(holdings.map(h => [h.symbol, h]));

  const selected = (optimalResult?.selected ?? []).map(p => ({
    symbol: p.symbol,
    category: p.category,
    holdingDays: holdingMap.get(p.symbol)?.holdingPeriod ?? 0,
    harvestQty: p.harvestQty,
    totalQty: p.totalQty,
  }));

  return {
    selected,
    fyDaysLeft,
    totalSelected: selected.length,
  };
}

// ─── Pre-baked demo responses (shown instead of calling GPT for mock data) ───

export const DEMO_AI_RESPONSES: {
  scorecard: ScorecardResponse;
  stocks: StockIntelResponse;
  opportunities: OpportunityResponse;
  risks: RiskRadarResponse;
} = {
  scorecard: {
    overallGrade: 'B',
    overallScore: 73,
    headline: 'Strong harvest plan — 3 positions identified to offset ₹48,500 in capital gains this FY',
    dimensions: [
      { name: 'Tax Efficiency',  score: 80, label: 'Good',      insight: 'STCG losses from RELIANCE and SBIN directly offset your 20% STCG gains — maximum tax efficiency.' },
      { name: 'Timing Quality',  score: 68, label: 'Good',      insight: 'TATAMOTORS at 500+ holding days is deep in LTCG territory — harvesting now locks in a useful LTCL offset.' },
      { name: 'Loss Coverage',   score: 78, label: 'Good',      insight: 'Combined harvest covers 91% of net taxable gains, leaving only a small residual liability.' },
      { name: 'Risk Balance',    score: 72, label: 'Good',      insight: 'All 3 targets are large-cap NSE stocks with excellent daily liquidity — execution slippage risk is minimal.' },
      { name: 'Compliance',      score: 66, label: 'Good',      insight: 'No wash-sale concerns detected. Allow 30+ days before rebuying RELIANCE or SBIN to avoid AO scrutiny.' },
    ],
  },

  stocks: {
    stocks: [
      {
        symbol: 'RELIANCE',
        unrealizedLoss: 24000,
        holdingDays: 180,
        category: 'STCG',
        verdict: 'Harvest Now',
        confidenceLevel: 4,
        businessHealth: 'Strong',
        sectorOutlook: 'Neutral',
        quarterlyTrend: 'Revenue grew 11% YoY in Q3 FY25, driven by Jio Platforms and retail, but refinery margins remain under pressure from global crude price volatility.',
        marketPosition: '#1 Indian private-sector company by market cap — dominant three-way moat across telecom, retail, and petrochemicals.',
        verdictReason: 'Despite Reliance\'s strong fundamentals, the ₹24,000 STCG loss saves ₹4,800 in tax at 20% immediately. The diversified business model means the stock will likely recover — a 31-day wait and rebuy is strongly recommended. Harvesting now is the optimal tax move without meaningful fundamental risk.',
        keyRisk: 'Energy segment margins may compress further if Brent crude falls below $70 — impacting refinery EBITDA in H1 FY26.',
        rebuySuggestion: 'Rebuy after 31 days. Alternatively, buy Indian Oil or BPCL immediately as a refining sector substitute to maintain portfolio exposure.',
      },
      {
        symbol: 'SBIN',
        unrealizedLoss: 12500,
        holdingDays: 45,
        category: 'STCG',
        verdict: 'Harvest Now',
        confidenceLevel: 3,
        businessHealth: 'Moderate',
        sectorOutlook: 'Neutral',
        quarterlyTrend: 'Net interest margins compressed to 3.1% in Q3 FY25 as the RBI rate-cut cycle begins, though credit growth remains healthy at 14% YoY.',
        marketPosition: 'India\'s largest bank by assets with unmatched branch network and sovereign backing — but faces near-term margin headwinds from falling rates.',
        verdictReason: 'SBIN has only been held 45 days and is firmly in STCG territory. The ₹12,500 loss saves ₹2,500 in tax. PSU banking faces margin pressure from the RBI rate-cut cycle, making this a good time to harvest and reassess entry at a later date.',
        keyRisk: 'Rate cuts could compress NIM further over 2 quarters, delaying a meaningful price recovery past the March FY deadline.',
        rebuySuggestion: 'Rebuy after 31 days. Or immediately buy ICICI Bank or Kotak Bank as private-sector substitutes with better margin resilience in a falling rate environment.',
      },
      {
        symbol: 'TATAMOTORS',
        unrealizedLoss: 12000,
        holdingDays: 500,
        category: 'LTCG',
        verdict: 'Harvest Now',
        confidenceLevel: 3,
        businessHealth: 'Moderate',
        sectorOutlook: 'Neutral',
        quarterlyTrend: 'JLR delivered record Q3 FY25 revenue, but domestic EV segment growth slowed and the commercial vehicle cycle appears to be peaking after 3 years of upcycle.',
        marketPosition: 'India\'s leading CV and passenger vehicle maker alongside JLR\'s luxury brand — but EV transition and JLR\'s UK/Europe demand dependency add FY26 execution risk.',
        verdictReason: 'At 500 days this is LTCG territory — harvesting saves ₹1,500 in tax (12.5%). EV segment uncertainty and a softening domestic CV cycle make the near-term outlook mixed. Harvesting now is prudent tax management without sacrificing a high-conviction position.',
        keyRisk: 'A JLR volume miss in Q4 FY25 could cause further price decline — but that also increases the loss available to harvest.',
        rebuySuggestion: 'Rebuy after 31 days or immediately switch to M&M as a domestic EV substitute with a stronger current order book.',
      },
    ],
  },

  opportunities: {
    opportunities: [
      {
        type: 'exemption',
        priority: 'High',
        title: 'Use Remaining LTCG Exemption Headroom',
        description: 'Your LTCG gains may be below ₹1,25,000 after this harvest. You hold INFY (+₹24,000) and ADANIENT (+₹6,000) with unrealized LTCG gains — book these tax-free within the exemption limit.',
        potentialSaving: 3750,
        actionRequired: 'Check the STCG/LTCG tab for remaining exemption headroom. Book INFY or ADANIENT gains up to the limit before March 31.',
        deadline: 'Before March 31',
      },
      {
        type: 'carry_forward',
        priority: 'High',
        title: 'File ITR to Lock In ₹55,000 Carry-Forward Losses',
        description: 'You have ₹55,000 in existing carry-forward losses from FY 2021–22 to FY 2023–24. Filing ITR before July 31 preserves these and adds this year\'s harvested losses for up to 8 future years.',
        potentialSaving: 6875,
        actionRequired: 'File your ITR before July 31 — even if net tax due is ₹0. Missing this date permanently destroys carry-forward benefits.',
        deadline: 'July 31',
      },
      {
        type: 'timing',
        priority: 'Medium',
        title: 'BAJFINANCE — ₹9,000 Additional Loss Available',
        description: 'BAJFINANCE has an unrealized loss of ₹9,000 at 150 days holding. If residual STCG liability remains after the current plan, adding BAJFINANCE saves an additional ₹1,800 in tax.',
        potentialSaving: 1800,
        actionRequired: 'Review residual STCG liability after the current harvest plan. If positive, add BAJFINANCE to the harvest list.',
        deadline: 'Before March 31',
      },
      {
        type: 'rebalance',
        priority: 'Low',
        title: 'ICICIBANK Sector Swap Opportunity',
        description: 'ICICIBANK shows a ₹7,200 unrealized loss. Selling ICICIBANK and immediately buying HDFCBANK maintains banking sector exposure while booking a useful additional loss — no 30-day wait required.',
        potentialSaving: 1440,
        actionRequired: 'Execute as a simultaneous sector-neutral swap: sell ICICIBANK, buy HDFCBANK or Kotak Bank to maintain allocation.',
      },
    ],
    biggestMissedSaving: 3750,
    summaryLine: 'Booking remaining LTCG exemption headroom using INFY or ADANIENT gains is your highest-value untapped opportunity this FY.',
  },

  risks: {
    riskLevel: 'Low',
    risks: [
      {
        category: 'timing',
        severity: 'Medium',
        title: 'FY Settlement Deadline — Last Trading Day March 28',
        description: 'T+1 settlement means trades on March 29 or later settle in the next FY, making those losses invalid for this year\'s tax filing. Your effective last trading day is March 28.',
        mitigation: 'Complete all harvest trades by end of day March 28 to ensure T+1 settlement lands within this financial year.',
      },
      {
        category: 'wash_sale',
        severity: 'Low',
        title: '30-Day Rebuy Scrutiny for Sold Stocks',
        description: 'Selling RELIANCE, SBIN, or TATAMOTORS and rebuying the same stock within 30 days could attract AO scrutiny as a sham transaction without commercial purpose.',
        mitigation: 'Wait 31 days before rebuying the exact same stock, or immediately buy sector substitutes (IOC for Reliance, ICICI Bank for SBI, M&M for Tata Motors).',
      },
      {
        category: 'liquidity',
        severity: 'Low',
        title: 'TATAMOTORS — Large Position Size',
        description: 'Selling 300 shares of TATAMOTORS in a single order could cause minor slippage during weak market sessions. This is a low concern for a large-cap NSE stock.',
        mitigation: 'Split the TATAMOTORS sell into 2 tranches across 2 trading sessions if you are concerned about market impact cost.',
      },
    ],
    clearanceChecklist: [
      'Execute all harvest trades by March 28 — T+1 settlement must fall within this FY',
      'Verify demat account holdings match the quantities shown in the harvest plan',
      'Do NOT rebuy the same symbols within 30 days — use sector substitutes if you need immediate re-entry',
      'After execution, download the harvest plan PDF from the app for ITR documentation',
      'File ITR by July 31 to preserve carry-forward losses — mandatory even if net tax due is ₹0',
    ],
  },
};

// ─── OpenAI API caller ────────────────────────────────────────────────────────

async function callOpenAI<T>(systemPrompt: string, userPayload: object, maxTokens = 700): Promise<T> {
  const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
  const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;
  if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error('VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY is not configured in .env');
  }

  const response = await fetch(`${supabaseUrl}/functions/v1/ai-proxy`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'apikey': supabaseAnonKey,
      'Authorization': `Bearer ${supabaseAnonKey}`,
    },
    body: JSON.stringify({ systemPrompt, userPayload, maxTokens }),
  });

  if (!response.ok) {
    const body = await response.text().catch(() => '');
    throw new Error(`AI proxy error ${response.status}: ${body.slice(0, 200)}`);
  }

  const json = await response.json() as { content?: string; finishReason?: string; error?: string };
  if (json.error) throw new Error(json.error);

  const raw = json.content ?? '';
  if (!raw.trim()) throw new Error('Empty response from AI proxy');

  // Robust JSON extraction: handle code fences, extra text before/after JSON
  let jsonStr = raw;

  // Strip markdown code fences (```json ... ```)
  const fenceMatch = jsonStr.match(/```(?:json)?\s*\n?([\s\S]*?)\n?\s*```/i);
  if (fenceMatch) {
    jsonStr = fenceMatch[1];
  }

  // If still not valid JSON, try to extract first { ... } block
  jsonStr = jsonStr.trim();
  if (!jsonStr.startsWith('{')) {
    const braceStart = jsonStr.indexOf('{');
    if (braceStart >= 0) {
      jsonStr = jsonStr.slice(braceStart);
    }
  }

  // Find matching closing brace
  if (jsonStr.startsWith('{')) {
    let depth = 0;
    let endIdx = -1;
    for (let i = 0; i < jsonStr.length; i++) {
      if (jsonStr[i] === '{') depth++;
      else if (jsonStr[i] === '}') { depth--; if (depth === 0) { endIdx = i; break; } }
    }
    if (endIdx > 0) {
      jsonStr = jsonStr.slice(0, endIdx + 1);
    } else {
      // Response was truncated (finish_reason: "length") — repair by finding the last
      // complete array item: scan backwards for the last `},` pattern and close the structure.
      let lastCompleteEnd = -1;
      for (let i = jsonStr.length - 1; i >= 1; i--) {
        if (jsonStr[i] === ',') {
          let j = i - 1;
          while (j >= 0 && ' \n\r\t'.includes(jsonStr[j])) j--;
          if (j >= 0 && jsonStr[j] === '}') {
            lastCompleteEnd = j;
            break;
          }
        }
      }
      if (lastCompleteEnd > 0) {
        jsonStr = jsonStr.slice(0, lastCompleteEnd + 1) + ']}';
      }
    }
  }

  try {
    return JSON.parse(jsonStr) as T;
  } catch (parseErr) {
    throw new Error(`Failed to parse AI response: ${(parseErr as Error).message}\nRaw: ${raw.slice(0, 200)}`);
  }
}

// ─── 4 focused API calls ──────────────────────────────────────────────────────

const SCORECARD_PROMPT = `You are an Indian tax expert. Score this tax-loss harvesting plan.
Return ONLY a JSON object. No markdown, no extra text.
{
  "overallGrade": "A|B|C|D|F",
  "overallScore": 0-100,
  "headline": "one powerful sentence summarizing the harvest quality",
  "dimensions": [
    {"name": "Tax Efficiency", "score": 0-100, "label": "Excellent|Good|Fair|Poor", "insight": "1 sentence"},
    {"name": "Timing Quality", "score": 0-100, "label": "Excellent|Good|Fair|Poor", "insight": "1 sentence"},
    {"name": "Loss Coverage", "score": 0-100, "label": "Excellent|Good|Fair|Poor", "insight": "1 sentence"},
    {"name": "Risk Balance", "score": 0-100, "label": "Excellent|Good|Fair|Poor", "insight": "1 sentence"},
    {"name": "Compliance", "score": 0-100, "label": "Excellent|Good|Fair|Poor", "insight": "1 sentence"}
  ]
}`;

const STOCK_INTEL_PROMPT = `You are a senior Indian equity analyst and tax advisor. You will receive the top 3 loss-making stocks from a portfolio.
For EACH stock, use your training knowledge to do a deep analysis — business health, recent quarterly trend, sector position, and market outlook.
Then combine that with the tax data (unrealized loss amount, holding days, STCG vs LTCG) to give a clear harvest verdict.

Verdict rules:
- "Harvest Now" — stock is fundamentally weak OR sector declining OR the unrealized loss is large enough that harvesting the tax benefit outweighs waiting
- "Wait for LTCG" — holdingDays is close to 365 (within 90 days), stock is moderately OK, waiting converts STCG loss to LTCG loss for better tax offset
- "Hold & Monitor" — stock is fundamentally strong, temporary dip, harvesting now would be a mistake

Return ONLY a valid JSON object. No markdown, no extra text.
{
  "stocks": [
    {
      "symbol": "SYMBOL",
      "verdict": "Harvest Now|Wait for LTCG|Hold & Monitor",
      "confidenceLevel": 1-5,
      "businessHealth": "Strong|Moderate|Weak|Declining",
      "sectorOutlook": "Positive|Neutral|Negative",
      "quarterlyTrend": "1-2 sentences on recent quarterly performance based on your knowledge",
      "marketPosition": "1 sentence on the company's competitive position in its sector",
      "verdictReason": "2-3 sentences explaining why you recommend this verdict combining fundamentals + tax logic",
      "keyRisk": "1 sentence on the biggest risk if user follows your recommendation",
      "rebuySuggestion": "Specific advice on when and how to re-enter if harvesting (or N/A)"
    }
  ]
}`;

const OPPORTUNITY_PROMPT = `You are an Indian tax advisor. Find missed tax-saving opportunities.
Return ONLY a JSON object. No markdown, no extra text.
{
  "opportunities": [
    {
      "type": "tax_saving|timing|rebalance|exemption|carry_forward",
      "priority": "High|Medium|Low",
      "title": "short title",
      "description": "2 sentences",
      "potentialSaving": 0,
      "actionRequired": "1 clear action step",
      "deadline": "optional - specific deadline like '30 days' or 'Before March 31'"
    }
  ],
  "biggestMissedSaving": 0,
  "summaryLine": "1 sentence summarizing the biggest opportunity"
}`;

const RISK_PROMPT = `You are an Indian tax compliance expert. Identify risks in executing this harvest plan.
Return ONLY a JSON object. No markdown, no extra text.
{
  "riskLevel": "High|Medium|Low",
  "risks": [
    {
      "category": "wash_sale|timing|liquidity|tax_rule|market",
      "severity": "High|Medium|Low",
      "title": "short title",
      "description": "1-2 sentences",
      "mitigation": "1 clear mitigation step"
    }
  ],
  "clearanceChecklist": [
    "Checklist item 1 — what to verify before executing",
    "Checklist item 2",
    "Checklist item 3",
    "Checklist item 4",
    "Checklist item 5"
  ]
}`;

export async function callHarvestScorecard(payload: object): Promise<ScorecardResponse> {
  return callOpenAI<ScorecardResponse>(SCORECARD_PROMPT, payload);
}

export async function callStockIntelligence(payload: object): Promise<StockIntelResponse> {
  return callOpenAI<StockIntelResponse>(STOCK_INTEL_PROMPT, payload, 2000);
}

export async function callOpportunityScanner(payload: object): Promise<OpportunityResponse> {
  return callOpenAI<OpportunityResponse>(OPPORTUNITY_PROMPT, payload);
}

export async function callRiskRadar(payload: object): Promise<RiskRadarResponse> {
  return callOpenAI<RiskRadarResponse>(RISK_PROMPT, payload);
}
