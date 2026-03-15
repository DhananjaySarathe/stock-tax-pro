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
  status: 'harvest' | 'wait' | 'skip' | 'opportunity';
  confidenceLevel: number; // 1–5
  primaryReason: string;
  rebuySuggestion: string;
  watchOut: string;
  alternativeAction: string;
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
  optimalResult: OptimalHarvestResult | null,
  holdings: Holding[],
) {
  const holdingMap = new Map(holdings.map(h => [h.symbol, h]));

  const selected = (optimalResult?.selected ?? []).map(p => ({
    symbol: p.symbol,
    category: p.category,
    holdingDays: holdingMap.get(p.symbol)?.holdingPeriod ?? 0,
    lossAmount: p.lossAmount,
    harvestQty: p.harvestQty,
    totalQty: p.totalQty,
    taxSaving: p.taxSaving,
  }));

  const skipped = (optimalResult?.skipped ?? []).map(s => ({
    symbol: s.symbol,
    skipType: s.skipType,
    daysToConvert: s.daysToConvert,
  }));

  return { selected, skipped };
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

// ─── OpenAI API caller ────────────────────────────────────────────────────────

async function callOpenAI<T>(systemPrompt: string, userPayload: object): Promise<T> {
  const apiKey = import.meta.env.VITE_OPENAI_API_KEY as string | undefined;
  if (!apiKey) throw new Error('VITE_OPENAI_API_KEY is not configured in .env');

  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: 'gpt-4o-mini',
      max_tokens: 600,
      temperature: 0.3,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: JSON.stringify(userPayload) },
      ],
    }),
  });

  if (!response.ok) {
    const body = await response.text().catch(() => '');
    throw new Error(`OpenAI API error ${response.status}: ${body.slice(0, 200)}`);
  }

  const json = await response.json() as {
    choices: Array<{ message: { content: string } }>;
  };

  const raw = json.choices?.[0]?.message?.content ?? '';
  if (!raw.trim()) throw new Error('Empty response from OpenAI');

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
    if (endIdx > 0) jsonStr = jsonStr.slice(0, endIdx + 1);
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

const STOCK_INTEL_PROMPT = `You are an Indian stock market advisor. Analyze each stock in this harvest plan.
Return ONLY a JSON object. No markdown, no extra text.
{
  "stocks": [
    {
      "symbol": "SYMBOL",
      "status": "harvest|wait|skip|opportunity",
      "confidenceLevel": 1-5,
      "primaryReason": "1 sentence specific reason",
      "rebuySuggestion": "when and how to rebuy",
      "watchOut": "1 risk to watch for this stock",
      "alternativeAction": "what else the user could do instead"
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
  return callOpenAI<StockIntelResponse>(STOCK_INTEL_PROMPT, payload);
}

export async function callOpportunityScanner(payload: object): Promise<OpportunityResponse> {
  return callOpenAI<OpportunityResponse>(OPPORTUNITY_PROMPT, payload);
}

export async function callRiskRadar(payload: object): Promise<RiskRadarResponse> {
  return callOpenAI<RiskRadarResponse>(RISK_PROMPT, payload);
}
