import { Trade, Holding, TaxSummary, CarryForwardLoss, SimulationState } from './types';

const STCG_RATE = 0.2;
const LTCG_RATE = 0.125;
const LTCG_EXEMPTION = 125000;

const FMV_MAP: Record<string, number> = {
  RELIANCE: 886, HDFCBANK: 1843, INFY: 1117, TCS: 2876,
  BAJFINANCE: 1690, TATAMOTORS: 385, WIPRO: 295, ICICIBANK: 294,
  SBIN: 292, ADANIENT: 168,
};

export function classifyTrade(trade: Trade): "STCG" | "LTCG" | "INTRADAY" | "FNO" {
  if (trade.tradeType === "INTRADAY") return "INTRADAY";
  if (trade.tradeType === "FNO") return "FNO";
  const hp = trade.holdingPeriod ?? (trade.sellDate
    ? Math.floor((trade.sellDate.getTime() - trade.buyDate.getTime()) / 86400000)
    : 0);
  return hp >= 365 ? "LTCG" : "STCG";
}

export function calculateSTCG(trades: Trade[]): { gains: number; losses: number; tax: number } {
  const stcg = trades.filter(t => classifyTrade(t) === "STCG" && t.sellPrice !== null);
  let gains = 0, losses = 0;
  stcg.forEach(t => {
    const pnl = (t.sellPrice! - t.buyPrice) * t.quantity - t.brokerage;
    if (pnl >= 0) gains += pnl; else losses += Math.abs(pnl);
  });
  const net = Math.max(0, gains - losses);
  return { gains, losses, tax: net * STCG_RATE };
}

export function calculateLTCG(trades: Trade[]): { gains: number; losses: number; exemptionUsed: number; tax: number } {
  const ltcg = trades.filter(t => classifyTrade(t) === "LTCG" && t.sellPrice !== null);
  let gains = 0, losses = 0;
  ltcg.forEach(t => {
    const costBasis = calculateGrandfathering(t);
    const pnl = (t.sellPrice! - costBasis) * t.quantity - t.brokerage;
    if (pnl >= 0) gains += pnl; else losses += Math.abs(pnl);
  });
  const net = Math.max(0, gains - losses);
  const exemptionUsed = Math.min(net, LTCG_EXEMPTION);
  const taxable = Math.max(0, net - LTCG_EXEMPTION);
  return { gains, losses, exemptionUsed, tax: taxable * LTCG_RATE };
}

export function calculateIntraday(trades: Trade[]): number {
  return trades
    .filter(t => t.tradeType === "INTRADAY" && t.sellPrice !== null)
    .reduce((sum, t) => sum + (t.sellPrice! - t.buyPrice) * t.quantity - t.brokerage, 0);
}

export function calculateFNO(trades: Trade[]): number {
  return trades
    .filter(t => t.tradeType === "FNO" && t.sellPrice !== null)
    .reduce((sum, t) => sum + (t.sellPrice! - t.buyPrice) * t.quantity - t.brokerage, 0);
}

export function calculateGrandfathering(trade: Trade): number {
  const jan31_2018 = new Date(2018, 0, 31);
  if (trade.buyDate <= jan31_2018) {
    const fmv = FMV_MAP[trade.symbol] ?? trade.buyPrice;
    return Math.max(trade.buyPrice, fmv);
  }
  return trade.buyPrice;
}

export function calculateTurnover(trades: Trade[]): { total: number; exceedsLimit: boolean } {
  const fno = trades.filter(t => t.tradeType === "FNO" && t.sellPrice !== null);
  const total = fno.reduce((sum, t) => sum + Math.abs((t.sellPrice! - t.buyPrice) * t.quantity), 0);
  return { total, exceedsLimit: total > 100000000 };
}

export function computeFullTax(trades: Trade[]): TaxSummary {
  const stcg = calculateSTCG(trades);
  const ltcg = calculateLTCG(trades);
  const intradayIncome = calculateIntraday(trades);
  const fnoIncome = calculateFNO(trades);

  const intradayTax = intradayIncome > 0 ? intradayIncome * 0.3 : 0;
  const fnoTax = fnoIncome > 0 ? fnoIncome * 0.3 : 0;

  const totalTax = stcg.tax + ltcg.tax + intradayTax + fnoTax;
  const totalGains = stcg.gains + ltcg.gains + Math.max(0, intradayIncome) + Math.max(0, fnoIncome);

  return {
    stcgGains: stcg.gains,
    stcgLosses: stcg.losses,
    stcgTax: stcg.tax,
    ltcgGains: ltcg.gains,
    ltcgLosses: ltcg.losses,
    ltcgExemptionUsed: ltcg.exemptionUsed,
    ltcgTax: ltcg.tax,
    intradayIncome,
    fnoIncome,
    totalTaxLiability: Math.max(0, totalTax),
    effectiveTaxRate: totalGains > 0 ? (totalTax / totalGains) * 100 : 0,
  };
}

export function applyCarryForwardLosses(tax: TaxSummary, losses: CarryForwardLoss[]): TaxSummary {
  const sorted = [...losses].sort((a, b) => a.fy.localeCompare(b.fy));
  
  let stcgNet = tax.stcgGains - tax.stcgLosses;
  let ltcgNet = tax.ltcgGains - tax.ltcgLosses;

  sorted.forEach(l => {
    // India's carry-forward offset rules:
    // STCL offset against STCG first, then LTCG
    if (l.stcl > 0) {
      const offsetToSTCG = Math.min(l.stcl, stcgNet);
      stcgNet -= offsetToSTCG;
      const remainingSTCL = l.stcl - offsetToSTCG;
      
      // Remaining STCL offsets LTCG
      const offsetToLTCG = Math.min(remainingSTCL, ltcgNet);
      ltcgNet -= offsetToLTCG;
    }
    
    // LTCL only offsets LTCG (not STCG)
    if (l.ltcl > 0 && ltcgNet > 0) {
      const offset = Math.min(l.ltcl, ltcgNet);
      ltcgNet -= offset;
    }
  });

  const stcgTax = Math.max(0, stcgNet) * STCG_RATE;
  const ltcgTaxable = Math.max(0, ltcgNet - LTCG_EXEMPTION);
  const ltcgTax = ltcgTaxable * LTCG_RATE;

  const totalTax = stcgTax + ltcgTax + (tax.intradayIncome > 0 ? tax.intradayIncome * 0.3 : 0) + (tax.fnoIncome > 0 ? tax.fnoIncome * 0.3 : 0);

  return {
    ...tax,
    stcgTax,
    ltcgTax,
    totalTaxLiability: Math.max(0, totalTax),
  };
}

export function simulateSale(holdings: Holding[], simState: SimulationState, currentTax: TaxSummary): TaxSummary {
  let additionalSTCL = 0;  // Short-term capital losses
  let additionalLTCL = 0;  // Long-term capital losses

  Object.entries(simState).forEach(([symbol, qty]) => {
    if (qty <= 0) return;
    const h = holdings.find(h => h.symbol === symbol);
    if (!h) return;
    const pnlPerShare = h.currentPrice - h.avgBuyPrice;
    const totalPnl = pnlPerShare * qty;
    if (totalPnl < 0) {
      if (h.category === "STCG") additionalSTCL += Math.abs(totalPnl);
      else additionalLTCL += Math.abs(totalPnl);
    }
  });

  // India's loss offset rules:
  // STCL offsets STCG first, then remaining STCL offsets LTCG
  // LTCL offsets only LTCG (not STCG)
  
  // Step 1: STCL offsets STCG net gains
  const stcgNetGains = currentTax.stcgGains - currentTax.stcgLosses;
  const stclUsedForSTCG = Math.min(additionalSTCL, stcgNetGains);
  const stclRemaining = additionalSTCL - stclUsedForSTCG;
  const newSTCGNet = Math.max(0, stcgNetGains - stclUsedForSTCG);

  // Step 2: Remaining STCL offsets LTCG net gains
  const ltcgNetGains = currentTax.ltcgGains - currentTax.ltcgLosses;
  const stclUsedForLTCG = Math.min(stclRemaining, ltcgNetGains);
  
  // Step 3: LTCL offsets remaining LTCG gains
  const ltcgRemainingAfterSTCL = ltcgNetGains - stclUsedForLTCG;
  const ltclUsedForLTCG = Math.min(additionalLTCL, ltcgRemainingAfterSTCL);
  const newLTCGNet = Math.max(0, ltcgRemainingAfterSTCL - ltclUsedForLTCG);

  // Calculate taxes
  const stcgTax = newSTCGNet * STCG_RATE;
  const ltcgExemption = Math.min(newLTCGNet, LTCG_EXEMPTION);
  const ltcgTax = Math.max(0, newLTCGNet - LTCG_EXEMPTION) * LTCG_RATE;

  const intradayTax = currentTax.intradayIncome > 0 ? currentTax.intradayIncome * 0.3 : 0;
  const fnoTax = currentTax.fnoIncome > 0 ? currentTax.fnoIncome * 0.3 : 0;

  return {
    ...currentTax,
    stcgTax,
    ltcgTax,
    ltcgExemptionUsed: ltcgExemption,
    totalTaxLiability: Math.max(0, stcgTax + ltcgTax + intradayTax + fnoTax),
    effectiveTaxRate: 0,
  };
}

export function calculateHarvestSaving(holding: Holding, qtyToSell: number, currentTax: TaxSummary): number {
  if (qtyToSell <= 0) return 0;
  const pnl = (holding.currentPrice - holding.avgBuyPrice) * qtyToSell;
  if (pnl >= 0) return 0;
  
  const loss = Math.abs(pnl);
  
  // India's loss offset rules:
  // STCL (short-term capital loss) can offset STCG (20% rate) and LTCG (12.5% rate)
  // LTCL (long-term capital loss) can ONLY offset LTCG (12.5% rate)
  
  if (holding.category === 'STCG') {
    // STCL: First offset STCG gains, then LTCG gains
    const stcgGainsAvailable = Math.max(0, currentTax.stcgGains - currentTax.stcgLosses);
    const offsetToSTCG = Math.min(loss, stcgGainsAvailable);
    const remainingLoss = loss - offsetToSTCG;
    
    const ltcgGainsAvailable = Math.max(0, currentTax.ltcgGains - currentTax.ltcgLosses - LTCG_EXEMPTION);
    const offsetToLTCG = Math.min(remainingLoss, ltcgGainsAvailable);
    
    const savings = (offsetToSTCG * STCG_RATE) + (offsetToLTCG * LTCG_RATE);
    return savings;
  } else {
    // LTCL: Can ONLY offset LTCG gains (not STCG)
    const ltcgGainsAvailable = Math.max(0, currentTax.ltcgGains - currentTax.ltcgLosses - LTCG_EXEMPTION);
    const offsetable = Math.min(loss, ltcgGainsAvailable);
    return offsetable * LTCG_RATE;
  }
}
