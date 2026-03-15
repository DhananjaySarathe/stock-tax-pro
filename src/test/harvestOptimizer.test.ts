import { describe, it, expect } from 'vitest';
import { autoSelectOptimalHarvest } from '@/lib/harvestOptimizer';
import type { Holding } from '@/lib/types';
import type { TaxSummary } from '@/lib/types';

// ─── Helpers ─────────────────────────────────────────────────────────────────

function makeHolding(overrides: Partial<Holding> & { symbol: string }): Holding {
  return {
    symbol: overrides.symbol,
    quantity: overrides.quantity ?? 100,
    avgBuyPrice: overrides.avgBuyPrice ?? 200,
    currentPrice: overrides.currentPrice ?? 100,
    unrealizedPnL: overrides.unrealizedPnL ?? -10_000,
    holdingPeriod: overrides.holdingPeriod ?? 180,
    category: overrides.category ?? 'STCG',
    isin: overrides.isin,
    requiresManualInput: overrides.requiresManualInput,
    creditDates: overrides.creditDates,
  };
}

function makeTax(overrides: Partial<TaxSummary> = {}): TaxSummary {
  return {
    stcgGains: overrides.stcgGains ?? 20_000,
    stcgLosses: overrides.stcgLosses ?? 0,
    stcgTax: overrides.stcgTax ?? 4_000,
    ltcgGains: overrides.ltcgGains ?? 0,
    ltcgLosses: overrides.ltcgLosses ?? 0,
    ltcgTax: overrides.ltcgTax ?? 0,
    ltcgExemptionUsed: overrides.ltcgExemptionUsed ?? 0,
    intradayIncome: overrides.intradayIncome ?? 0,
    fnoIncome: overrides.fnoIncome ?? 0,
    totalTaxLiability: overrides.totalTaxLiability ?? 4_000,
    effectiveTaxRate: overrides.effectiveTaxRate ?? 0,
  };
}

// ─── Tests ────────────────────────────────────────────────────────────────────

describe('autoSelectOptimalHarvest', () => {
  // Test 1: LTCL positions are skipped when LTCG target is zero
  it('skips all LTCL positions with ltcl_no_target when ltcgTarget is 0', () => {
    const holdings: Holding[] = [
      // STCG loss (should not be skipped — covers STCG target)
      makeHolding({ symbol: 'RELIANCE', category: 'STCG', quantity: 100, currentPrice: 100, unrealizedPnL: -10_000, holdingPeriod: 180 }),
      // LTCG loss (should be skipped — ltcgTarget is 0)
      makeHolding({ symbol: 'INFY', category: 'LTCG', quantity: 100, currentPrice: 100, unrealizedPnL: -8_000, holdingPeriod: 400 }),
    ];
    // stcgTarget = 20000 - 0 = 20000; ltcgTarget = 0 - 125000 = 0
    const tax = makeTax({ stcgGains: 20_000, ltcgGains: 0 });
    const result = autoSelectOptimalHarvest(holdings, tax, 90);

    // INFY (LTCL) must appear in skipped with ltcl_no_target
    const skippedSymbols = result.skipped.map(s => s.symbol);
    expect(skippedSymbols).toContain('INFY');
    const infy = result.skipped.find(s => s.symbol === 'INFY')!;
    expect(infy.skipType).toBe('ltcl_no_target');

    // RELIANCE should be selected (covers STCG target)
    const selectedSymbols = result.selected.map(s => s.symbol);
    expect(selectedSymbols).toContain('RELIANCE');
  });

  // Test 2: Partial quantity selection — only enough shares to cover target
  it('selects partial quantity when full loss exceeds the remaining target', () => {
    // STCG gain = 5000, so stcgTarget = 5000
    // One holding has total loss of 20000 (100 shares × ₹200/share loss)
    // Expected: sell only ceil(5000 / 200) = 25 shares
    const holdings: Holding[] = [
      makeHolding({
        symbol: 'WIPRO',
        category: 'STCG',
        quantity: 100,
        currentPrice: 100,        // 100 shares × ₹100 CMP
        avgBuyPrice: 300,
        unrealizedPnL: -20_000,  // ₹200 loss/share
        holdingPeriod: 180,
      }),
    ];
    const tax = makeTax({ stcgGains: 5_000, stcgLosses: 0, stcgTax: 1_000, ltcgGains: 0 });
    const result = autoSelectOptimalHarvest(holdings, tax, 90);

    expect(result.noPositionsQualify).toBe(false);
    expect(result.selected).toHaveLength(1);

    const wipro = result.selected[0];
    expect(wipro.symbol).toBe('WIPRO');
    // harvestQty = ceil(5000 / 200) = 25
    expect(wipro.harvestQty).toBe(25);
    expect(wipro.harvestQty).toBeLessThan(wipro.totalQty);
  });

  // Test 3: Near-LTCG filter — STCG holding with holdingPeriod = 350 days is skipped
  it('skips STCG holding with holdingPeriod in 335-365 range as near_ltcg', () => {
    const holdings: Holding[] = [
      makeHolding({
        symbol: 'TCS',
        category: 'STCG',
        quantity: 100,
        currentPrice: 200,
        unrealizedPnL: -15_000,
        holdingPeriod: 350,  // 15 days from LTCG conversion (365 - 350 = 15)
      }),
    ];
    const tax = makeTax({ stcgGains: 20_000 });
    const result = autoSelectOptimalHarvest(holdings, tax, 90);

    expect(result.selected).toHaveLength(0);
    expect(result.skipped).toHaveLength(1);

    const tcs = result.skipped[0];
    expect(tcs.symbol).toBe('TCS');
    expect(tcs.skipType).toBe('near_ltcg');
    expect(tcs.daysToConvert).toBe(15);
    expect(result.noPositionsQualify).toBe(true);
  });

  // Test 4: Low net saving filter — small position where brokerage makes saving < ₹200
  it('skips position with low_net_saving when net saving is below ₹200 threshold', () => {
    // Stock: 5 shares × ₹50 CMP = ₹250 trade value
    // Loss: ₹200 total; STCG tax saving = 200 × 0.2 = ₹40
    // Brokerage: min(250 × 0.001, 20) × 2 = 0.25 × 2 = ₹0.50 (per leg) — wait, too low
    // Let's use a bigger holding where taxSaving - brokerage < 200:
    //   qty=10, CMP=1000 → trade=10000 → brokerage/leg=min(10,20)=10 → total=20
    //   loss = 1000 total → taxSaving = 1000 × 0.2 = 200
    //   netSaving = 200 - 20 = 180 < 200 → skip
    const holdings: Holding[] = [
      makeHolding({
        symbol: 'LOWHARVEST',
        category: 'STCG',
        quantity: 10,
        currentPrice: 1000,
        unrealizedPnL: -1_000,  // ₹100/share × 10 shares
        holdingPeriod: 180,
      }),
    ];
    const tax = makeTax({ stcgGains: 5_000 });
    const result = autoSelectOptimalHarvest(holdings, tax, 90);

    expect(result.selected).toHaveLength(0);
    expect(result.skipped).toHaveLength(1);
    expect(result.skipped[0].skipType).toBe('low_net_saving');
  });

  // Test 5: No harvesting needed — stcgTarget and ltcgTarget both zero
  it('returns noPositionsQualify=true with emptyReason when no gains to offset', () => {
    const holdings: Holding[] = [
      makeHolding({ symbol: 'HDFC', category: 'STCG', unrealizedPnL: -5_000, holdingPeriod: 180 }),
    ];
    // stcgGains <= stcgLosses → target = 0
    const tax = makeTax({ stcgGains: 5_000, stcgLosses: 6_000, stcgTax: 0, ltcgGains: 0 });
    const result = autoSelectOptimalHarvest(holdings, tax, 90);

    expect(result.noPositionsQualify).toBe(true);
    expect(result.emptyReason).toBeTruthy();
    expect(result.selected).toHaveLength(0);
  });
});
