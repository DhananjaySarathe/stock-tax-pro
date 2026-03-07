export interface Trade {
  id: string;
  symbol: string;
  exchange: "NSE" | "BSE";
  tradeType: "DELIVERY" | "INTRADAY" | "FNO";
  buyDate: Date;
  sellDate: Date | null;
  buyPrice: number;
  sellPrice: number | null;
  quantity: number;
  brokerage: number;
  holdingPeriod?: number;
}

export interface Holding {
  symbol: string;
  quantity: number;
  avgBuyPrice: number;
  currentPrice: number;
  unrealizedPnL: number;
  holdingPeriod: number;
  category: "STCG" | "LTCG";
}

export interface CarryForwardLoss {
  fy: string;
  stcl: number;
  ltcl: number;
  speculativeLoss: number;
  nonSpeculativeLoss: number;
  expiryFY: string;
}

export interface TaxSummary {
  stcgGains: number;
  stcgLosses: number;
  stcgTax: number;
  ltcgGains: number;
  ltcgLosses: number;
  ltcgExemptionUsed: number;
  ltcgTax: number;
  intradayIncome: number;
  fnoIncome: number;
  totalTaxLiability: number;
  effectiveTaxRate: number;
}

export interface SimulationState {
  [stockSymbol: string]: number;
}
