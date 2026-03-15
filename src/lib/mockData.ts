import { Trade, Holding, CarryForwardLoss } from './types';

const stocks = [
  { symbol: 'RELIANCE', prices: [2400, 2850] },
  { symbol: 'HDFCBANK', prices: [1520, 1680] },
  { symbol: 'INFY', prices: [1350, 1580] },
  { symbol: 'TCS', prices: [3200, 3750] },
  { symbol: 'BAJFINANCE', prices: [6200, 7400] },
  { symbol: 'TATAMOTORS', prices: [620, 780] },
  { symbol: 'WIPRO', prices: [420, 510] },
  { symbol: 'ICICIBANK', prices: [920, 1080] },
  { symbol: 'SBIN', prices: [580, 680] },
  { symbol: 'ADANIENT', prices: [2200, 2800] },
];

function randomDate(start: Date, end: Date): Date {
  return new Date(start.getTime() + Math.random() * (end.getTime() - start.getTime()));
}

function randomInt(min: number, max: number): number {
  return Math.floor(Math.random() + (max - min + 1)) + min;
}

let idCounter = 0;
function makeId(): string {
  return `trade-${++idCounter}`;
}

export function generateMockTrades(): Trade[] {
  const trades: Trade[] = [];
  const fyStart = new Date(2024, 3, 1);
  const fyEnd = new Date(2025, 2, 15);

  // Delivery trades (STCG) - 20 trades
  // Ensure first few are guaranteed profit-booking trades for better demo simulation
  for (let i = 0; i < 20; i++) {
    const stock = stocks[i % stocks.length];
    const buyDate = randomDate(fyStart, new Date(2024, 10, 30));
    const sellDate = randomDate(new Date(buyDate.getTime() + 30 * 86400000), fyEnd);
    const buyPrice = stock.prices[0] * (0.9 + Math.random() * 0.2);
    const isGuaranteedStcgProfit = i < 6;
    const change = isGuaranteedStcgProfit
      ? 0.06 + Math.random() * 0.12
      : (Math.random() - 0.48) * 0.16;
    const sellPrice = buyPrice * (1 + change);
    const qty = isGuaranteedStcgProfit
      ? [75, 100, 150][Math.floor(Math.random() * 3)]
      : [10, 25, 50, 75, 100, 150][Math.floor(Math.random() * 6)];
    trades.push({
      id: makeId(), symbol: stock.symbol, exchange: Math.random() > 0.3 ? "NSE" : "BSE",
      tradeType: "DELIVERY", buyDate, sellDate, buyPrice: Math.round(buyPrice * 100) / 100,
      sellPrice: Math.round(sellPrice * 100) / 100, quantity: qty,
      brokerage: Math.round(qty * buyPrice * 0.0003 * 100) / 100,
      holdingPeriod: Math.floor((sellDate.getTime() - buyDate.getTime()) / 86400000),
    });
  }

  // LTCG trades - 8 trades (bought > 1 year ago)
  // Ensure first few are guaranteed profit-booking trades for better demo simulation
  for (let i = 0; i < 8; i++) {
    const stock = stocks[i % stocks.length];
    const buyDate = randomDate(new Date(2023, 0, 1), new Date(2023, 8, 30));
    const sellDate = randomDate(new Date(2024, 5, 1), fyEnd);
    const buyPrice = stock.prices[0] * (0.8 + Math.random() * 0.15);
    const isGuaranteedLtcgProfit = i < 4;
    const change = isGuaranteedLtcgProfit
      ? 0.08 + Math.random() * 0.14
      : (Math.random() - 0.35) * 0.2;
    const sellPrice = buyPrice * (1 + change);
    const qty = isGuaranteedLtcgProfit
      ? [50, 100][Math.floor(Math.random() * 2)]
      : [20, 50, 100][Math.floor(Math.random() * 3)];
    trades.push({
      id: makeId(), symbol: stock.symbol, exchange: "NSE",
      tradeType: "DELIVERY", buyDate, sellDate, buyPrice: Math.round(buyPrice * 100) / 100,
      sellPrice: Math.round(sellPrice * 100) / 100, quantity: qty,
      brokerage: Math.round(qty * buyPrice * 0.0003 * 100) / 100,
      holdingPeriod: Math.floor((sellDate.getTime() - buyDate.getTime()) / 86400000),
    });
  }

  // Intraday trades - 12 trades
  for (let i = 0; i < 12; i++) {
    const stock = stocks[i % stocks.length];
    const tradeDate = randomDate(fyStart, fyEnd);
    const buyPrice = stock.prices[0] * (0.95 + Math.random() * 0.1);
    const change = (Math.random() - 0.5) * 0.03;
    const sellPrice = buyPrice * (1 + change);
    const qty = [100, 200, 500][Math.floor(Math.random() * 3)];
    trades.push({
      id: makeId(), symbol: stock.symbol, exchange: "NSE",
      tradeType: "INTRADAY", buyDate: tradeDate, sellDate: tradeDate,
      buyPrice: Math.round(buyPrice * 100) / 100,
      sellPrice: Math.round(sellPrice * 100) / 100, quantity: qty,
      brokerage: Math.round(qty * buyPrice * 0.0003 * 100) / 100,
      holdingPeriod: 0,
    });
  }

  // FNO trades - 10 trades
  for (let i = 0; i < 10; i++) {
    const stock = stocks[i % 5];
    const buyDate = randomDate(fyStart, new Date(2024, 11, 30));
    const sellDate = randomDate(new Date(buyDate.getTime() + 86400000), fyEnd);
    const buyPrice = stock.prices[0] * 0.05 * (0.8 + Math.random() * 0.4);
    const change = (Math.random() - 0.45) * 0.4;
    const sellPrice = buyPrice * (1 + change);
    const qty = [25, 50, 75, 100][Math.floor(Math.random() * 4)];
    trades.push({
      id: makeId(), symbol: stock.symbol, exchange: "NSE",
      tradeType: "FNO", buyDate, sellDate,
      buyPrice: Math.round(buyPrice * 100) / 100,
      sellPrice: Math.round(sellPrice * 100) / 100, quantity: qty,
      brokerage: Math.round(qty * buyPrice * 0.001 * 100) / 100,
      holdingPeriod: Math.floor((sellDate.getTime() - buyDate.getTime()) / 86400000),
    });
  }

  return trades;
}

export function generateMockHoldings(): Holding[] {
  return [
    { symbol: 'RELIANCE', quantity: 150, avgBuyPrice: 2680, currentPrice: 2520, unrealizedPnL: -24000, holdingPeriod: 180, category: 'STCG' },
    { symbol: 'HDFCBANK', quantity: 100, avgBuyPrice: 1590, currentPrice: 1480, unrealizedPnL: -11000, holdingPeriod: 90, category: 'STCG' },
    { symbol: 'INFY', quantity: 200, avgBuyPrice: 1420, currentPrice: 1540, unrealizedPnL: 24000, holdingPeriod: 420, category: 'LTCG' },
    { symbol: 'TCS', quantity: 50, avgBuyPrice: 3580, currentPrice: 3320, unrealizedPnL: -13000, holdingPeriod: 200, category: 'STCG' },
    { symbol: 'BAJFINANCE', quantity: 30, avgBuyPrice: 7100, currentPrice: 6800, unrealizedPnL: -9000, holdingPeriod: 150, category: 'STCG' },
    { symbol: 'TATAMOTORS', quantity: 300, avgBuyPrice: 720, currentPrice: 680, unrealizedPnL: -12000, holdingPeriod: 500, category: 'LTCG' },
    { symbol: 'WIPRO', quantity: 400, avgBuyPrice: 460, currentPrice: 495, unrealizedPnL: 14000, holdingPeriod: 60, category: 'STCG' },
    { symbol: 'ICICIBANK', quantity: 120, avgBuyPrice: 1020, currentPrice: 960, unrealizedPnL: -7200, holdingPeriod: 280, category: 'STCG' },
    { symbol: 'SBIN', quantity: 250, avgBuyPrice: 640, currentPrice: 590, unrealizedPnL: -12500, holdingPeriod: 45, category: 'STCG' },
    { symbol: 'ADANIENT', quantity: 40, avgBuyPrice: 2550, currentPrice: 2700, unrealizedPnL: 6000, holdingPeriod: 400, category: 'LTCG' },
  ];
}

export function generateMockCarryForwardLosses(): CarryForwardLoss[] {
  return [
    { fy: '2021-22', stcl: 15000, ltcl: 12000, speculativeLoss: 5000, nonSpeculativeLoss: 0, expiryFY: '2029-30' },
    { fy: '2022-23', stcl: 8000, ltcl: 25000, speculativeLoss: 0, nonSpeculativeLoss: 3000, expiryFY: '2030-31' },
    { fy: '2023-24', stcl: 0, ltcl: 18000, speculativeLoss: 7000, nonSpeculativeLoss: 0, expiryFY: '2031-32' },
  ];
}

/** Demo: realistic other-income mix (₹12L salary + ₹1.2L rental + ₹30k misc) → 20% slab */
export function generateMockOtherIncome() {
  return { salary: 1200000, business: 0, rental: 120000, other: 30000 };
}

/**
 * Demo: advance-tax paid values based on computed total liability.
 * Q1 & Q2 fully paid, Q3 partially paid (60% cumulative vs 75% threshold),
 * Q4 unpaid — shows realistic interest penalties, compelling for demo.
 */
export function generateMockAdvanceTaxPaid(totalTax: number) {
  return {
    q1: Math.round(totalTax * 0.15),
    q2: Math.round(totalTax * 0.3),
    q3: Math.round(totalTax * 0.15),
    q4: 0,
  };
}
