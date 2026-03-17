import type { Holding, TaxSummary } from '@/lib/types';
import { autoSelectOptimalHarvest, type OptimalHarvestResult } from '@/lib/harvestOptimizer';

const fmtINR = (n: number) =>
  '₹' + Math.round(n).toLocaleString('en-IN', { maximumFractionDigits: 0 });

function safeNum(n: unknown): number {
  return typeof n === 'number' && Number.isFinite(n) ? n : 0;
}

function holdingDays(h: Holding): number {
  return safeNum((h as any).holdingPeriod);
}

function holdingLine(h: Holding) {
  const days = holdingDays(h);
  const loss = safeNum((h as any).unrealizedPnL);
  return `${h.symbol} | ${h.category} | qty ${Math.round(safeNum(h.quantity))} | avg ${fmtINR(safeNum((h as any).avgBuyPrice))} | cmp ${fmtINR(safeNum((h as any).currentPrice))} | P&L ${loss < 0 ? '-' : ''}${fmtINR(Math.abs(loss))} | ${days}d`;
}

function selectedLine(p: OptimalHarvestResult['selected'][number]) {
  return `${p.symbol} | ${p.category} | sell ${Math.round(p.harvestQty)}/${Math.round(p.totalQty)} | loss -${fmtINR(p.lossAmount)} | taxSave +${fmtINR(p.taxSaving)} | net +${fmtINR(p.netSaving)} | rebuy ${p.rebuySafeDate} | ${p.efficiencyLabel}`;
}

function skippedLine(p: OptimalHarvestResult['skipped'][number]) {
  return `${p.symbol} | ${p.category} | ${p.skipType} | ${p.detail}`;
}

export function buildHarvestDetailPrompt(params: {
  holdings: Holding[];
  computedTax: TaxSummary;
  selectedFY: string;
  fyDaysLeft: number;
  optimalResult: OptimalHarvestResult | null;
  maxTopLoss?: number;
  maxTopGain?: number;
  maxSelected?: number;
  maxSkipped?: number;
}): string {
  const {
    holdings,
    computedTax,
    selectedFY,
    fyDaysLeft,
    optimalResult,
    maxTopLoss = 12,
    maxTopGain = 5,
    maxSelected = 15,
    maxSkipped = 12,
  } = params;

  const daysLeft = Math.max(0, Math.floor(safeNum(fyDaysLeft)));

  let plan: OptimalHarvestResult | null = optimalResult;
  try {
    if (!plan) plan = autoSelectOptimalHarvest(holdings, computedTax, daysLeft);
  } catch {
    plan = null;
  }

  const stcgCount = holdings.filter(h => h.category === 'STCG').length;
  const ltcgCount = holdings.filter(h => h.category === 'LTCG').length;
  const manualCount = holdings.filter(h => !!(h as any).requiresManualInput).length;

  const losses = holdings.filter(h => safeNum((h as any).unrealizedPnL) < 0);
  const gains = holdings.filter(h => safeNum((h as any).unrealizedPnL) >= 0);

  const totalUnrealizedLoss = losses.reduce((s, h) => s + Math.abs(safeNum((h as any).unrealizedPnL)), 0);
  const totalUnrealizedGain = gains.reduce((s, h) => s + Math.max(0, safeNum((h as any).unrealizedPnL)), 0);
  const totalUnrealizedPnL = holdings.reduce((s, h) => s + safeNum((h as any).unrealizedPnL), 0);

  const topLoss = [...losses]
    .sort((a, b) => safeNum((a as any).unrealizedPnL) - safeNum((b as any).unrealizedPnL))
    .slice(0, maxTopLoss);

  const topGain = [...gains]
    .sort((a, b) => safeNum((b as any).unrealizedPnL) - safeNum((a as any).unrealizedPnL))
    .slice(0, maxTopGain);

  const nearLtcg = [...losses]
    .map(h => ({ h, daysToLtcg: Math.max(0, 365 - holdingDays(h)) }))
    .filter(x => x.daysToLtcg > 0 && x.daysToLtcg <= 90)
    .sort((a, b) => a.daysToLtcg - b.daysToLtcg)
    .slice(0, 8);

  const selected = (plan?.selected ?? []).slice(0, maxSelected);
  const skipped = (plan?.skipped ?? []).slice(0, maxSkipped);

  const selectedBlock = selected.length
    ? selected.map(selectedLine).map((l, i) => `${i + 1}) ${l}`).join('\n')
    : '(none)';

  const skippedBlock = skipped.length
    ? skipped.map(skippedLine).map((l, i) => `${i + 1}) ${l}`).join('\n')
    : '(none)';

  const topLossBlock = topLoss.length
    ? topLoss.map(holdingLine).map((l, i) => `${i + 1}) ${l}`).join('\n')
    : '(none)';

  const topGainBlock = topGain.length
    ? topGain.map(holdingLine).map((l, i) => `${i + 1}) ${l}`).join('\n')
    : '(none)';

  const nearLtcgBlock = nearLtcg.length
    ? nearLtcg
        .map(x => `${x.h.symbol} | STCG (near LTCG) | daysToLTCG ${x.daysToLtcg} | P&L -${fmtINR(Math.abs(safeNum((x.h as any).unrealizedPnL)))}`)
        .map((l, i) => `${i + 1}) ${l}`)
        .join('\n')
    : '(none)';

  const ltcgExemptionRemaining = Math.max(0, 125000 - safeNum((computedTax as any).ltcgExemptionUsed));

  const header =
`You are a careful Indian equity capital-gains tax assistant specialising in tax-loss harvesting.

Goal: Give a detailed tax-harvesting suggestion for FY ${selectedFY} using ONLY the compact context below (do not ask for my full portfolio unless absolutely necessary).

Rules / assumptions to follow:
- STCL offsets STCG first, then any remaining STCL offsets LTCG.
- LTCL offsets LTCG only (never STCG).
- LTCG exemption: ₹1,25,000 per FY (Section 112A); only gains above this are taxable.
- Tax rates used in my app: STCG 20%, LTCG 12.5%.
- Wash-sale risk: if suggesting a rebuy, wait 30+ days before buying the same stock again.
- Brokerage/slippage: mention it, but keep estimates conservative.

Output format (please follow):
1) A recommended sell list table (symbol, STCL/LTCL, qty, loss booked, est tax saving, key reason)
2) A step-by-step execution checklist for the next ${daysLeft} days
3) What to avoid / defer (near-LTCG, low net saving, exemption effects)
4) Risks & verification checklist (data quality, missing cost basis, etc.)
`;

  const context =
`CONTEXT (compact)

FY: ${selectedFY}
Days left in FY: ${daysLeft}

Computed tax (realised):
- STCG gains: ${fmtINR(safeNum(computedTax.stcgGains))}
- STCG losses: ${fmtINR(safeNum(computedTax.stcgLosses))}
- STCG tax: ${fmtINR(safeNum(computedTax.stcgTax))}
- LTCG gains: ${fmtINR(safeNum(computedTax.ltcgGains))}
- LTCG losses: ${fmtINR(safeNum(computedTax.ltcgLosses))}
- LTCG exemption used: ${fmtINR(safeNum((computedTax as any).ltcgExemptionUsed))}
- LTCG exemption remaining: ${fmtINR(ltcgExemptionRemaining)}
- LTCG tax: ${fmtINR(safeNum(computedTax.ltcgTax))}
- Intraday income: ${fmtINR(safeNum(computedTax.intradayIncome))}
- F&O income: ${fmtINR(safeNum(computedTax.fnoIncome))}
- Total tax liability: ${fmtINR(safeNum(computedTax.totalTaxLiability))}

Portfolio snapshot:
- Holdings: ${holdings.length} (STCG: ${stcgCount}, LTCG: ${ltcgCount})
- Requires manual input: ${manualCount}
- Total unrealised loss (sum): ${fmtINR(totalUnrealizedLoss)}
- Total unrealised gain (sum): ${fmtINR(totalUnrealizedGain)}
- Total unrealised P&L (net): ${totalUnrealizedPnL < 0 ? '-' : ''}${fmtINR(Math.abs(totalUnrealizedPnL))}

Top unrealised LOSS positions (max ${maxTopLoss}):
${topLossBlock}

Near-LTCG loss positions (<=90 days to LTCG, max 8):
${nearLtcgBlock}

Top unrealised GAIN positions (max ${maxTopGain}):
${topGainBlock}

Optimizer output (Auto Select Optimal Harvest):
- noPositionsQualify: ${plan?.noPositionsQualify ?? false}
- stcgTarget: ${fmtINR(plan?.stcgTarget ?? 0)}
- ltcgTarget: ${fmtINR(plan?.ltcgTarget ?? 0)}
- totalLossHarvested: ${fmtINR(plan?.totalLossHarvested ?? 0)}
- totalTaxSaved: ${fmtINR(plan?.totalTaxSaved ?? 0)}
- netSaving (after brokerage): ${fmtINR(plan?.netSaving ?? 0)}
- carryForward created: ${fmtINR(plan?.carryForward ?? 0)}

Selected sells (max ${maxSelected}):
${selectedBlock}

Skipped (max ${maxSkipped}):
${skippedBlock}
`;

  const supporting =
`SUPPORTING PROMPTS (optional follow-ups)
- If LTCG exemption remaining is high, explain whether harvesting LTCL is pointless right now.
- If I still want to maintain exposure after selling, suggest simple "proxy" alternatives (same sector/theme) and how to execute without a wash-sale risk.
- Tell me the minimum extra info you need (if any) to increase accuracy (e.g., my income slab for intraday/F&O, actual brokerage model).
`;

  return [header, context, supporting].join('\n');
}
