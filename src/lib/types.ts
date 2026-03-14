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

export interface RealizedGain {
  symbol: string;
  companyName: string;
  isin?: string;
  quantity: number;
  buyDate: string | null;
  sellDate: string | null;
  avgBuyPrice: number;
  buyValue: number;
  avgSellPrice: number;
  sellValue: number;
  costOfAcquisition?: number;
  grossPnl: number;
  netPnl: number;
  longTermPnl: number;
  shortTermPnl: number;
  brokerage: number;
  stt: number;
}

export interface DerivativeGain {
  symbol: string;
  quantity: number;
  avgBuyPrice: number;
  buyValue: number;
  avgSellPrice: number;
  sellValue: number;
  grossPnl: number;
  netPnl: number;
  brokerage: number;
  stt: number;
}

export interface IntradayGain {
  symbol: string;
  companyName: string;
  quantity: number;
  avgBuyPrice: number;
  buyValue: number;
  avgSellPrice: number;
  sellValue: number;
  grossPnl: number;
  netPnl: number;
  brokerage: number;
  stt: number;
}

export interface PnLSummary {
  totalGrossPnl: number;
  totalNetPnl: number;
  intradayNetPnl: number;
  shortTermNetPnl: number;
  longTermNetPnl: number;
  totalBrokerage: number;
  totalSTT: number;
  deliveryTrades: RealizedGain[];
  intradayTrades: IntradayGain[];
  derivativeTrades: DerivativeGain[];
  derivativeNetPnl: number;
  openHoldings?: Holding[];
  financialYear?: string;
}

export interface HoldingLot {
  id: string;
  isin: string;
  scriptName: string;
  symbol: string; // cleaned symbol for display
  quantity: number; // closing balance
  earliestCreditDate: string | null; // for STCG/LTCG classification
  creditDates: { date: string; quantity: number }[]; // individual credit entries
  costPrice: number | null; // null = needs manual input
  currentMarketPrice: number;
  requiresManualInput: boolean;
  holdingPeriodDays: number;
  category: "STCG" | "LTCG";
}

export interface Holding {
  symbol: string;
  quantity: number;
  avgBuyPrice: number;
  currentPrice: number;
  unrealizedPnL: number;
  holdingPeriod: number;
  category: "STCG" | "LTCG";
  isin?: string;
  requiresManualInput?: boolean;
  creditDates?: { date: string; quantity: number }[];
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

export interface Dividend {
  isin: string;
  scripName: string;
  dividendDate: string;
  qty: number;
  dividendRate: number;
  dividendAmount: number;
}

export interface TaxPnlSummary {
  netPnl: number;
  ltcg: number;
  stcg: number;
  intradayPnl: number;
  totalCharges: number;
  totalStt: number;
}

export interface PortfolioSummary {
  clientName: string;
  clientId: string;
  totalInvested: number;
  totalMarketValue: number;
  overallGainLoss: number;
  overallGainLossPct: number;
  totalScrips: number;
  downloadDate: string;
}

export interface HoldingsFileHolding {
  companyName: string;
  isin: string;
  marketCap: string;
  sector: string;
  totalQty: number;
  freeQty: number;
  avgPrice: number;
  ltp: number;
  investedValue: number;
  marketValue: number;
  gainLoss: number;
  ltcgQty: number;
  ltcgValue: number;
  stcgQty: number;
  stcgValue: number;
}

export interface TaxPnlTrade {
  isin: string;
  scripName: string;
  qty: number;
  buyDate: string;
  sellDate: string;
  avgBuyPrice: number;
  buyValue: number;
  avgSellPrice: number;
  sellValue: number;
  charges: number;
  stt: number;
  netPnl: number;
  ltcgTaxable: number;
  stcgTaxable: number;
  purchaseType: string;
}
