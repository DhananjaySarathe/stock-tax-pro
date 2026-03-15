import type { Holding, TaxSummary } from '@/lib/types';

// ─── Constants ────────────────────────────────────────────────────────────────
const STCG_TAX_RATE   = 0.2;
const LTCG_TAX_RATE   = 0.125;
const LTCG_EXEMPTION  = 125_000;
const BROKERAGE_RATE  = 0.001;   // 0.1% per leg
const BROKERAGE_MAX   = 20;      // ₹20 per leg cap
const MIN_NET_SAVING  = 200;     // positions saving < ₹200 not worth it
const NEAR_LTCG_LOW   = 335;     // holdingPeriod days — start of near-LTCG window
const NEAR_LTCG_HIGH  = 365;     // exclusive upper bound
const WASH_SALE_DAYS  = 30;      // recently-bought threshold

// ─── Public types ─────────────────────────────────────────────────────────────

export type EfficiencyLabel = 'High Efficiency' | 'Medium Efficiency' | 'Low Efficiency';
export type SkipType = 'ltcl_no_target' | 'near_ltcg' | 'low_net_saving' | 'wash_sale';

export interface SelectedPosition {
  symbol: string;
  category: 'STCG' | 'LTCG';
  totalQty: number;
  harvestQty: number;
  lossAmount: number;    // loss for harvestQty
  taxSaving: number;
  brokerage: number;
  netSaving: number;
  score: number;
  efficiencyLabel: EfficiencyLabel;
  rebuySafeDate: string; // ISO date string
}

export interface SkippedPosition {
  symbol: string;
  category: 'STCG' | 'LTCG';
  skipType: SkipType;
  detail: string;
  daysToConvert?: number;   // near_ltcg only
  daysSinceBuy?: number;    // wash_sale only
  ltcgSaving?: number;      // near_ltcg: saving from waiting (lower LTCG rate)
}

export interface OptimalHarvestResult {
  selected: SelectedPosition[];
  skipped: SkippedPosition[];
  stcgTarget: number;
  ltcgTarget: number;
  totalLossHarvested: number;
  totalTaxSaved: number;
  totalBrokerage: number;
  netSaving: number;
  carryForward: number;
  stcgTaxAfter: number;
  ltcgTaxAfter: number;
  ltcgExemptionTip: boolean;   // show "LTCG fully covered" tip
  ltcgGains: number;
  ltcgExemptionRemaining: number;
  noPositionsQualify: boolean;
  emptyReason?: string;
}

// ─── Internal helpers ─────────────────────────────────────────────────────────

function getBrokerage(qty: number, cmp: number): number {
  const perLeg = Math.min(qty * cmp * BROKERAGE_RATE, BROKERAGE_MAX);
  return Math.round(perLeg * 2); // buy leg + sell leg
}

function getEfficiencyLabel(score: number): EfficiencyLabel {
  if (score > 20) return 'High Efficiency';
  if (score >= 5) return 'Medium Efficiency';
  return 'Low Efficiency';
}

function getRebuySafeDate(): string {
  const d = new Date();
  d.setDate(d.getDate() + 31); // 30+1 days from today
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

/** Check if any credit date is within WASH_SALE_DAYS from today */
function isRecentlyBought(holding: Holding): { recent: boolean; daysSince: number } {
  const today = Date.now();
  const msPerDay = 86_400_000;

  if (holding.creditDates && holding.creditDates.length > 0) {
    let minDays = Infinity;
    for (const cd of holding.creditDates) {
      const days = Math.floor((today - new Date(cd.date).getTime()) / msPerDay);
      if (days >= 0 && days < minDays) minDays = days;
    }
    if (minDays < WASH_SALE_DAYS) return { recent: true, daysSince: minDays };
  }

  // Fallback: if entire holding is younger than WASH_SALE_DAYS
  if (holding.holdingPeriod < WASH_SALE_DAYS) {
    return { recent: true, daysSince: holding.holdingPeriod };
  }

  return { recent: false, daysSince: holding.holdingPeriod };
}

// ─── Main algorithm ───────────────────────────────────────────────────────────

export function autoSelectOptimalHarvest(
  holdings: Holding[],
  computedTax: TaxSummary,
  fyDaysLeft: number,
): OptimalHarvestResult {
  // ── Step 1: Compute exact targets ───────────────────────────────────────────
  const stcgTarget = Math.max(0, computedTax.stcgGains - computedTax.stcgLosses);
  const ltcgTarget = Math.max(
    0,
    computedTax.ltcgGains - LTCG_EXEMPTION - computedTax.ltcgLosses,
  );
  const ltcgExemptionRemaining = Math.max(0, LTCG_EXEMPTION - computedTax.ltcgGains + computedTax.ltcgLosses);
  const ltcgExemptionTip       = ltcgTarget === 0 && computedTax.ltcgGains > 0;

  // If nothing to offset → signal empty early
  if (stcgTarget === 0 && ltcgTarget === 0) {
    return {
      selected: [], skipped: [],
      stcgTarget: 0, ltcgTarget: 0,
      totalLossHarvested: 0, totalTaxSaved: 0, totalBrokerage: 0,
      netSaving: 0, carryForward: 0, stcgTaxAfter: computedTax.stcgTax,
      ltcgTaxAfter: computedTax.ltcgTax,
      ltcgExemptionTip, ltcgGains: computedTax.ltcgGains, ltcgExemptionRemaining,
      noPositionsQualify: true,
      emptyReason:
        'Your realized gains are fully offset by existing losses — no harvesting needed.',
    };
  }

  // Only look at loss positions
  const lossHoldings = holdings.filter(h => h.unrealizedPnL < 0);

  const skipped: SkippedPosition[] = [];
  const candidates: Array<{
    holding: Holding;
    lossPerShare: number;
    taxRate: number;
    fullLoss: number;
    fullBrok: number;
    fullTaxSaving: number;
    fullNetSaving: number;
    score: number;
  }> = [];

  // ── Step 2: Apply hard filters ──────────────────────────────────────────────
  for (const h of lossHoldings) {
    const fullLoss = Math.abs(h.unrealizedPnL);
    const taxRate  = h.category === 'LTCG' ? LTCG_TAX_RATE : STCG_TAX_RATE;

    // Filter 1 — LTCL when LTCG target is zero
    if (h.category === 'LTCG' && ltcgTarget === 0) {
      skipped.push({
        symbol: h.symbol,
        category: h.category,
        skipType: 'ltcl_no_target',
        detail: 'LTCL position — cannot offset your STCG gains under Indian tax rules',
      });
      continue;
    }

    // Filter 2 — Near LTCG conversion (STCG positions only, since LTCG are already long)
    if (h.category === 'STCG' && h.holdingPeriod >= NEAR_LTCG_LOW && h.holdingPeriod < NEAR_LTCG_HIGH) {
      const daysToConvert = NEAR_LTCG_HIGH - h.holdingPeriod;
      const ltcgSaving    = fullLoss * (STCG_TAX_RATE - LTCG_TAX_RATE);
      skipped.push({
        symbol:   h.symbol,
        category: h.category,
        skipType: 'near_ltcg',
        detail: `Converts to LTCG in ${daysToConvert} day${daysToConvert !== 1 ? 's' : ''} — waiting saves ₹${Math.round(ltcgSaving).toLocaleString('en-IN')} more`,
        daysToConvert,
        ltcgSaving,
      });
      continue;
    }

    // Filter 3 — Brokerage threshold
    const fullBrok       = getBrokerage(h.quantity, h.currentPrice);
    const fullTaxSaving  = fullLoss * taxRate;
    const fullNetSaving  = fullTaxSaving - fullBrok;
    if (fullNetSaving < MIN_NET_SAVING) {
      skipped.push({
        symbol:   h.symbol,
        category: h.category,
        skipType: 'low_net_saving',
        detail: `Not worth harvesting — net saving (₹${Math.round(fullNetSaving).toLocaleString('en-IN')}) below ₹200 threshold`,
      });
      continue;
    }

    // Filter 4 — Wash sale risk
    const { recent, daysSince } = isRecentlyBought(h);
    if (recent) {
      skipped.push({
        symbol:      h.symbol,
        category:    h.category,
        skipType:    'wash_sale',
        detail:      `Wash sale risk — shares bought ${daysSince} day${daysSince !== 1 ? 's' : ''} ago`,
        daysSinceBuy: daysSince,
      });
      continue;
    }

    // ── Step 3: Score ────────────────────────────────────────────────────────
    const baseScore     = fullTaxSaving / Math.max(1, fullBrok);
    const catBonus      = h.category === 'STCG' && stcgTarget > 0 ? 1.5 : 1.0;
    const urgencyBonus  = fyDaysLeft < 30 ? 2.0 : fyDaysLeft < 60 ? 1.5 : 1.0;
    const score         = baseScore * catBonus * urgencyBonus;

    candidates.push({
      holding: h,
      lossPerShare: fullLoss / h.quantity,
      taxRate,
      fullLoss,
      fullBrok,
      fullTaxSaving,
      fullNetSaving,
      score,
    });
  }

  if (candidates.length === 0) {
    const reasons = skipped.map(s => s.skipType);
    const hasNearLTCG = reasons.includes('near_ltcg');
    return {
      selected: [], skipped,
      stcgTarget, ltcgTarget,
      totalLossHarvested: 0, totalTaxSaved: 0, totalBrokerage: 0,
      netSaving: 0, carryForward: 0,
      stcgTaxAfter: computedTax.stcgTax, ltcgTaxAfter: computedTax.ltcgTax,
      ltcgExemptionTip, ltcgGains: computedTax.ltcgGains, ltcgExemptionRemaining,
      noPositionsQualify: true,
      emptyReason: hasNearLTCG
        ? 'All loss positions are near LTCG conversion — better to wait a few days for lower tax rate.'
        : 'No positions qualify after applying filters (brokerage, wash-sale, offset rules).',
    };
  }

  // Sort candidates by score desc
  candidates.sort((a, b) => b.score - a.score);

  // ── Step 4: Fill targets with minimum stocks ─────────────────────────────
  const selected: SelectedPosition[] = [];
  let remainingSTCG = stcgTarget;
  let remainingLTCG = ltcgTarget;

  for (const c of candidates) {
    const isSTCL = c.holding.category === 'STCG';
    let remaining = isSTCL ? remainingSTCG : remainingLTCG;

    if (remaining <= 0) continue;

    let harvestQty: number;
    let lossAmount: number;

    if (c.fullLoss <= remaining) {
      // Take full position
      harvestQty = c.holding.quantity;
      lossAmount = c.fullLoss;
    } else {
      // Partial — minimum shares to cover remaining target
      harvestQty = Math.ceil(remaining / c.lossPerShare);
      harvestQty = Math.min(harvestQty, c.holding.quantity); // clamp
      lossAmount = harvestQty * c.lossPerShare;
    }

    const brokerage = getBrokerage(harvestQty, c.holding.currentPrice);
    const taxSaving = lossAmount * c.taxRate;
    const netSaving = taxSaving - brokerage;

    selected.push({
      symbol:    c.holding.symbol,
      category:  c.holding.category as 'STCG' | 'LTCG',
      totalQty:  c.holding.quantity,
      harvestQty,
      lossAmount: Math.round(lossAmount),
      taxSaving:  Math.round(taxSaving),
      brokerage:  Math.round(brokerage),
      netSaving:  Math.round(netSaving),
      score:      Math.round(c.score * 10) / 10,
      efficiencyLabel: getEfficiencyLabel(c.score),
      rebuySafeDate:   getRebuySafeDate(),
    });

    // Subtract from remaining
    if (isSTCL) {
      remainingSTCG = Math.max(0, remainingSTCG - lossAmount);
      // Remaining STCL after covering STCG can flow to LTCG target
      const overflow = lossAmount - (stcgTarget - (remainingSTCG + lossAmount > stcgTarget ? 0 : lossAmount - remaining));
      if (overflow > 0 && remainingLTCG > 0) {
        remainingLTCG = Math.max(0, remainingLTCG - overflow);
      }
    } else {
      remainingLTCG = Math.max(0, remainingLTCG - lossAmount);
    }

    if (remainingSTCG <= 0 && remainingLTCG <= 0) break;
  }

  // ── Step 5: Post-selection checks ────────────────────────────────────────
  const totalLossHarvested = selected.reduce((s, p) => s + p.lossAmount, 0);
  const totalBrokerage     = selected.reduce((s, p) => s + p.brokerage, 0);
  const carryForward       = Math.max(0, totalLossHarvested - stcgTarget - ltcgTarget);

  // Recalculate after-harvest taxes
  const stcgNet      = Math.max(0, stcgTarget - selected.filter(p => p.category === 'STCG').reduce((s, p) => s + p.lossAmount, 0));
  const ltcgNet      = Math.max(0, ltcgTarget - selected.filter(p => p.category === 'LTCG').reduce((s, p) => s + p.lossAmount, 0));
  const stcgTaxAfter = Math.round(stcgNet * STCG_TAX_RATE);
  const ltcgTaxAfter = Math.round(ltcgNet * LTCG_TAX_RATE);

  const totalTaxSaved = (computedTax.stcgTax - stcgTaxAfter) + (computedTax.ltcgTax - ltcgTaxAfter);
  const netSaving     = Math.round(totalTaxSaved - totalBrokerage);

  return {
    selected,
    skipped,
    stcgTarget,
    ltcgTarget,
    totalLossHarvested,
    totalTaxSaved: Math.round(totalTaxSaved),
    totalBrokerage,
    netSaving,
    carryForward,
    stcgTaxAfter,
    ltcgTaxAfter,
    ltcgExemptionTip,
    ltcgGains: computedTax.ltcgGains,
    ltcgExemptionRemaining,
    noPositionsQualify: false,
  };
}
