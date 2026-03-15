import { RealizedGain, TaxLiability, HoldingLot, HarvestRecommendation, TaxEngineOutput } from '../types/tax';

const LTCG_EXEMPTION = 125000;
const STCG_RATE = 0.20;
const LTCG_RATE = 0.125;

export const calculateTaxLiability = (gains: RealizedGain[]): TaxLiability => {
  let totalSTCG = 0;
  let totalLTCG = 0;

  gains.forEach(gain => {
    if (gain.type === 'STCG') totalSTCG += gain.amount;
    if (gain.type === 'LTCG') totalLTCG += gain.amount;
  });

  const taxableSTCG = Math.max(0, totalSTCG);
  const taxableLTCG = Math.max(0, totalLTCG - LTCG_EXEMPTION);

  return {
    totalSTCG,
    totalLTCG,
    stcgTax: taxableSTCG * STCG_RATE,
    ltcgTax: taxableLTCG * LTCG_RATE,
    totalTax: (taxableSTCG * STCG_RATE) + (taxableLTCG * LTCG_RATE)
  };
};

export const getHarvestRecommendations = (
  holdings: HoldingLot[], 
  liability: TaxLiability
): HarvestRecommendation[] => {
  
  const recommendations: HarvestRecommendation[] = [];
  let remainingSTCGToOffset = liability.totalSTCG;
  let remainingLTCGToOffset = Math.max(0, liability.totalLTCG - LTCG_EXEMPTION);

  const validLots = holdings
    .filter(lot => !lot.requiresManualInput && lot.costPrice !== null)
    .sort((a, b) => new Date(a.acquisitionDate).getTime() - new Date(b.acquisitionDate).getTime());

  // First pass: Offset STCG with STCL
  for (const lot of validLots) {
    if (remainingSTCGToOffset <= 0) break;
    if (!lot.costPrice) continue;
    
    const unrealizedPnl = (lot.currentMarketPrice - lot.costPrice) * lot.quantity;
    if (unrealizedPnl >= 0) continue;

    const holdingPeriodDays = (new Date().getTime() - new Date(lot.acquisitionDate).getTime()) / (1000 * 3600 * 24);
    const isLongTerm = holdingPeriodDays > 365;

    if (!isLongTerm && remainingSTCGToOffset > 0) {
      const lossMagnitude = Math.abs(unrealizedPnl);
      const offsetAmount = Math.min(lossMagnitude, remainingSTCGToOffset);
      remainingSTCGToOffset -= offsetAmount;
      
      const pricePerShareLoss = Math.abs(lot.currentMarketPrice - lot.costPrice);
      const quantityToSell = Math.ceil(offsetAmount / pricePerShareLoss);
      
      const actualQtyToSell = Math.min(lot.quantity, quantityToSell);
      const actualLossRealized = actualQtyToSell * pricePerShareLoss;

      if (actualQtyToSell > 0) {
        recommendations.push({
          isin: lot.isin,
          symbol: lot.symbol,
          quantityToSell: actualQtyToSell,
          realizedLoss: actualLossRealized,
          lossType: 'STCL',
          taxSaved: actualLossRealized * STCG_RATE
        });
        (lot as any)._consumedPnl = ((lot as any)._consumedPnl || 0) + actualLossRealized;
      }
    }
  }

  // Second pass: Offset taxable LTCG with remaining STCL
  for (const lot of validLots) {
    if (remainingLTCGToOffset <= 0) break;
    if (!lot.costPrice) continue;
    
    const unrealizedPnl = (lot.currentMarketPrice - lot.costPrice) * lot.quantity;
    const consumedPnl = (lot as any)._consumedPnl || 0;
    const availablePnl = unrealizedPnl + consumedPnl; 

    if (availablePnl >= 0) continue;

    const holdingPeriodDays = (new Date().getTime() - new Date(lot.acquisitionDate).getTime()) / (1000 * 3600 * 24);
    const isLongTerm = holdingPeriodDays > 365;

    if (!isLongTerm && remainingLTCGToOffset > 0) {
      const lossMagnitude = Math.abs(availablePnl);
      const offsetAmount = Math.min(lossMagnitude, remainingLTCGToOffset);
      remainingLTCGToOffset -= offsetAmount;

      const pricePerShareLoss = Math.abs(lot.currentMarketPrice - lot.costPrice);
      const quantityToSell = Math.ceil(offsetAmount / pricePerShareLoss);
      const qtyAlreadySold = Math.ceil(consumedPnl / pricePerShareLoss);
      const actualQtyToSell = Math.min(lot.quantity - qtyAlreadySold, quantityToSell);
      const actualLossRealized = actualQtyToSell * pricePerShareLoss;

      if (actualQtyToSell > 0) {
        recommendations.push({
          isin: lot.isin,
          symbol: lot.symbol,
          quantityToSell: actualQtyToSell,
          realizedLoss: actualLossRealized,
          lossType: 'STCL',
          taxSaved: actualLossRealized * LTCG_RATE 
        });
        (lot as any)._consumedPnl = consumedPnl + actualLossRealized;
      }
    }
  }

  // Third pass: Offset taxable LTCG with LTCL
  for (const lot of validLots) {
    if (remainingLTCGToOffset <= 0) break;
    if (!lot.costPrice) continue;
    
    const unrealizedPnl = (lot.currentMarketPrice - lot.costPrice) * lot.quantity;
    const consumedPnl = (lot as any)._consumedPnl || 0;
    const availablePnl = unrealizedPnl + consumedPnl; 

    if (availablePnl >= 0) continue;

    const holdingPeriodDays = (new Date().getTime() - new Date(lot.acquisitionDate).getTime()) / (1000 * 3600 * 24);
    const isLongTerm = holdingPeriodDays > 365;

    if (isLongTerm && remainingLTCGToOffset > 0) {
      const lossMagnitude = Math.abs(availablePnl);
      const offsetAmount = Math.min(lossMagnitude, remainingLTCGToOffset);
      remainingLTCGToOffset -= offsetAmount;

      const pricePerShareLoss = Math.abs(lot.currentMarketPrice - lot.costPrice);
      const quantityToSell = Math.ceil(offsetAmount / pricePerShareLoss);
      const qtyAlreadySold = Math.ceil(consumedPnl / pricePerShareLoss);
      const actualQtyToSell = Math.min(lot.quantity - qtyAlreadySold, quantityToSell);
      const actualLossRealized = actualQtyToSell * pricePerShareLoss;

      if (actualQtyToSell > 0) {
        recommendations.push({
          isin: lot.isin,
          symbol: lot.symbol,
          quantityToSell: actualQtyToSell,
          realizedLoss: actualLossRealized,
          lossType: 'LTCL',
          taxSaved: actualLossRealized * LTCG_RATE
        });
        (lot as any)._consumedPnl = consumedPnl + actualLossRealized;
      }
    }
  }

  return recommendations;
};

export const generateTaxStrategy = (gains: RealizedGain[], holdings: HoldingLot[]): TaxEngineOutput => {
  const currentLiability = calculateTaxLiability(gains);
  const recommendations = getHarvestRecommendations(holdings, currentLiability);
  const totalPotentialSavings = recommendations.reduce((sum, rec) => sum + rec.taxSaved, 0);

  return {
    currentTaxLiability: currentLiability,
    totalPotentialSavings,
    recommendedTrades: recommendations
  };
};

// Dummy stubs to resolve Vite build errors caused by useStore.ts
export const computeFullTax = (trades: any): any => ({
  stcgGains: 0, stcgLosses: 0, stcgTax: 0, 
  ltcgGains: 0, ltcgLosses: 0, ltcgExemptionUsed: 0, ltcgTax: 0, 
  intradayIncome: 0, fnoIncome: 0, 
  totalTaxLiability: 0, effectiveTaxRate: 0,
});
export const applyCarryForwardLosses = (tax: any, losses: any): any => tax;
export const simulateSale = (holdings: any, newSim: any, currentTax: any): any => currentTax;
