export type AssetType = 'STCG' | 'LTCG' | 'STCL' | 'LTCL';

export interface RealizedGain {
  isin: string;
  symbol: string;
  amount: number; // Positive for gain, negative for loss
  type: 'STCG' | 'LTCG';
}

export interface HoldingLot {
  id: string; // Unique lot ID
  isin: string;
  symbol: string;
  quantity: number;
  acquisitionDate: string; // ISO Date
  costPrice: number | null; // Null if DP statement lacks it
  currentMarketPrice: number;
  requiresManualInput: boolean;
}

export interface TaxLiability {
  totalSTCG: number;
  totalLTCG: number;
  stcgTax: number; // @ 20%
  ltcgTax: number; // @ 12.5% above 1.25L
  totalTax: number;
}

export interface HarvestRecommendation {
  isin: string;
  symbol: string;
  quantityToSell: number;
  realizedLoss: number;
  lossType: 'STCL' | 'LTCL';
  taxSaved: number;
}

export interface TaxEngineOutput {
  currentTaxLiability: TaxLiability;
  totalPotentialSavings: number;
  recommendedTrades: HarvestRecommendation[];
}
