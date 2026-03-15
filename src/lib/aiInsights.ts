import type { Holding, TaxSummary } from '@/lib/types';
import type { OptimalHarvestResult } from '@/lib/harvestOptimizer';

// ─── Response shape ───────────────────────────────────────────────────────────

export interface AiInsight {
  type: 'positive' | 'warning' | 'tip' | 'opportunity';
  title: string;
  detail: string;
}

export interface AiStockAdvice {
  symbol: string;
  action: 'harvest' | 'wait' | 'skip';
  reasoning: string;
  rebuySuggestion: string;
}

export interface AiInsightsResponse {
  headline: string;
  overallVerdict: 'approve' | 'caution' | 'reconsider';
  narrativeSummary: string;
  keyInsights: AiInsight[];
  stockSpecificAdvice: AiStockAdvice[];
  rebuyCaution: string;
  unusedOpportunity: string;
  finalRecommendation: string;
  tokensUsed?: number;
}

// ─── Payload builder — keeps input under ~400 tokens ─────────────────────────

export function buildAiPayload(
  fy: string,
  fyDaysLeft: number,
  computedTax: TaxSummary,
  optimalResult: OptimalHarvestResult | null,
  holdings: Holding[],
) {
  const LTCG_EXEMPTION = 125_000;
  const ltcgExemptionUsed = computedTax.ltcgExemptionUsed ?? 0;
  const ltcgExemptionRemaining = Math.max(0, LTCG_EXEMPTION - ltcgExemptionUsed);

  const holdingMap = new Map(holdings.map(h => [h.symbol, h]));

  const selected = (optimalResult?.selected ?? []).map(p => {
    const h = holdingMap.get(p.symbol);
    return {
      symbol: p.symbol,
      category: p.category === 'STCG' ? 'STCL' : 'LTCL',
      holdingDays: h?.holdingPeriod ?? 0,
      unrealizedLoss: -p.lossAmount,
      recommendedQty: p.harvestQty,
      totalQty: p.totalQty,
      lossToHarvest: p.lossAmount,
      taxSaving: p.taxSaving,
      netSaving: p.netSaving,
      daysToLTCG: Math.max(0, 365 - (h?.holdingPeriod ?? 0)),
    };
  });

  const skipped = (optimalResult?.skipped ?? []).map(s => ({
    symbol: s.symbol,
    reason: s.skipType,
    ...(s.daysToConvert !== undefined ? { daysToLTCG: s.daysToConvert } : {}),
    ...(s.daysSinceBuy !== undefined ? { daysSinceBuy: s.daysSinceBuy } : {}),
  }));

  return {
    fy,
    daysLeftInFY: fyDaysLeft,
    taxSituation: {
      stcgGains: computedTax.stcgGains,
      stcgLosses: computedTax.stcgLosses,
      ltcgGains: computedTax.ltcgGains,
      ltcgExemptionUsed,
      ltcgExemptionRemaining,
      currentTaxLiability: computedTax.totalTaxLiability,
      stcgTaxRate: 0.2,
      ltcgTaxRate: 0.125,
    },
    harvestPlan: {
      stcgTarget: optimalResult?.stcgTarget ?? 0,
      ltcgTarget: optimalResult?.ltcgTarget ?? 0,
      selected,
      skipped,
      totalTaxSaved: optimalResult?.totalTaxSaved ?? 0,
      carryForwardCreated: optimalResult?.carryForward ?? 0,
      targetMet: (optimalResult?.totalTaxSaved ?? 0) > 0,
    },
    portfolioContext: {
      totalHoldings: holdings.length,
    },
  };
}

// ─── Cache key — deterministic hash of the payload ───────────────────────────

export function hashPayload(payload: object): string {
  const str = JSON.stringify(payload);
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = ((hash << 5) - hash) + str.charCodeAt(i);
    hash |= 0;
  }
  return hash.toString(36);
}

// ─── System prompt (verbatim from spec) ──────────────────────────────────────

const SYSTEM_PROMPT = `You are a tax advisor for Indian stock market investors. 
Analyze the tax loss harvesting plan and return ONLY a JSON object.
No markdown, no explanation outside JSON.
Be specific, concise, and use Indian financial context.
All amounts in INR. Respond in this exact structure:

{
  "headline": "one line powerful summary of the situation",
  "overallVerdict": "approve | caution | reconsider",
  "narrativeSummary": "2-3 sentences explaining the plan in plain English for a retail investor",
  "keyInsights": [
    {
      "type": "positive | warning | tip | opportunity",
      "title": "short title",
      "detail": "1-2 sentence explanation"
    }
  ],
  "stockSpecificAdvice": [
    {
      "symbol": "TMPV",
      "action": "harvest | wait | skip",
      "reasoning": "1 sentence specific to this stock",
      "rebuySuggestion": "when and at what condition to consider rebuying"
    }
  ],
  "rebuyCaution": "overall wash sale and rebuy timing advice",
  "unusedOpportunity": "any tax saving opportunity the user is missing",
  "finalRecommendation": "1 clear action sentence"
}`;

// ─── API call ─────────────────────────────────────────────────────────────────

export async function fetchAiInsights(
  payload: object,
): Promise<{ data: AiInsightsResponse; tokensUsed: number }> {
  // Note: API key is read from Vite env — suitable for personal/demo use only.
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
      max_tokens: 800,
      temperature: 0.3,
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: JSON.stringify(payload) },
      ],
    }),
  });

  if (!response.ok) {
    throw new Error(`OpenAI API error ${response.status}: ${await response.text()}`);
  }

  const json = await response.json() as {
    choices: Array<{ message: { content: string } }>;
    usage: { total_tokens: number };
  };

  const content = json.choices?.[0]?.message?.content ?? '';
  const tokensUsed = json.usage?.total_tokens ?? 0;

  let parsed: AiInsightsResponse;
  try {
    // Strip accidental markdown code fences
    const clean = content.replace(/^```[a-z]*\n?/i, '').replace(/\n?```$/i, '').trim();
    parsed = JSON.parse(clean) as AiInsightsResponse;
  } catch {
    // Fallback: wrap raw text in a minimal valid structure
    parsed = {
      headline: 'AI analysis complete',
      overallVerdict: 'caution',
      narrativeSummary: content,
      keyInsights: [],
      stockSpecificAdvice: [],
      rebuyCaution: '',
      unusedOpportunity: '',
      finalRecommendation: 'Please review the summary above.',
    };
  }

  return { data: { ...parsed, tokensUsed }, tokensUsed };
}
