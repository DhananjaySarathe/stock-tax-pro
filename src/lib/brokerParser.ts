import { PnLSummary, Holding } from './types';
import { BrokerType } from './brokerTypes';
import { parsePnLFile, pnlToTrades } from './pnlParser';
import { parsePortfolioFile, mergePortfolioWithPnlHoldings, PortfolioParseResult } from './portfolioParser';
import { readExcelFile, parseHoldingsFile } from './angelOneHoldingsParser';
import { parseKitePnLFile } from './kitePnlParser';
import { parseKiteHoldingsFile } from './kiteHoldingsParser';
import { parseUpstoxPnLFile } from './upstoxPnlParser';
import { parseUpstoxHoldingsFile } from './upstoxHoldingsParser';
import { Trade } from './types';

/**
 * Unified broker file parser.
 * Routes to the correct parser based on broker type.
 */

export async function parseBrokerPnL(file: File, broker: BrokerType): Promise<PnLSummary> {
  switch (broker) {
    case 'angelone':
      return parsePnLFile(file);
    case 'kite':
      return parseKitePnLFile(file);
    case 'upstox':
      return parseUpstoxPnLFile(file);
    default:
      throw new Error(`Unsupported broker: ${broker}`);
  }
}

export async function parseBrokerHoldings(
  file: File,
  broker: BrokerType,
  password?: string
): Promise<PortfolioParseResult> {
  switch (broker) {
    case 'angelone': {
      // Try new parser first, then legacy
      try {
        const workbook = await readExcelFile(file);
        const { summary, holdings } = parseHoldingsFile(workbook);
        const convertedHoldings: Holding[] = holdings.map(h => ({
          symbol: h.companyName,
          isin: h.isin,
          quantity: h.totalQty,
          avgBuyPrice: h.avgPrice,
          currentPrice: h.ltp,
          unrealizedPnL: h.gainLoss,
          holdingPeriod: 0,
          category: h.ltcgQty > 0 ? 'LTCG' as const : 'STCG' as const,
          requiresManualInput: false,
        }));
        return {
          holdings: convertedHoldings,
          totalInvestment: summary.totalInvested,
          totalCurrentValue: summary.totalMarketValue,
          totalPnL: summary.overallGainLoss,
        };
      } catch {
        return parsePortfolioFile(file, password);
      }
    }
    case 'kite':
      return parseKiteHoldingsFile(file);
    case 'upstox':
      return parseUpstoxHoldingsFile(file);
    default:
      throw new Error(`Unsupported broker: ${broker}`);
  }
}

/**
 * Merge PnL + Holdings data from a single broker into trades and holdings.
 */
export function buildBrokerTradesAndHoldings(
  pnl: PnLSummary,
  portfolioHoldings: Holding[],
): { trades: Trade[]; holdings: Holding[] } {
  const trades = pnlToTrades(pnl);

  let holdings: Holding[];
  if (portfolioHoldings.length > 0) {
    const pnlOpenHoldings = pnl.openHoldings || [];
    holdings = mergePortfolioWithPnlHoldings(portfolioHoldings, pnlOpenHoldings);
  } else if (pnl.openHoldings && pnl.openHoldings.length > 0) {
    holdings = pnl.openHoldings;
  } else {
    holdings = [];
  }

  return { trades, holdings };
}

/**
 * Aggregate trades and holdings from multiple brokers.
 * Trades are concatenated. Holdings are merged by ISIN where possible.
 */
export function aggregateMultiBrokerData(
  brokerResults: Array<{ trades: Trade[]; holdings: Holding[]; pnl: PnLSummary }>
): { allTrades: Trade[]; allHoldings: Holding[]; mergedPnl: PnLSummary } {
  const allTrades: Trade[] = [];
  const holdingsMap = new Map<string, Holding>();

  let totalGrossPnl = 0;
  let totalNetPnl = 0;
  let intradayNetPnl = 0;
  let shortTermNetPnl = 0;
  let longTermNetPnl = 0;
  let derivativeNetPnl = 0;
  let totalBrokerage = 0;
  let totalSTT = 0;

  const allDeliveryTrades: PnLSummary['deliveryTrades'] = [];
  const allIntradayTrades: PnLSummary['intradayTrades'] = [];
  const allDerivativeTrades: PnLSummary['derivativeTrades'] = [];

  for (const { trades, holdings, pnl } of brokerResults) {
    // Prefix trade IDs with broker index to avoid collisions
    allTrades.push(...trades);

    for (const h of holdings) {
      const key = h.isin || h.symbol;
      const existing = holdingsMap.get(key);
      if (existing) {
        // Merge: add quantities and recalculate weighted avg
        const totalQty = existing.quantity + h.quantity;
        const weightedAvg = totalQty > 0
          ? (existing.avgBuyPrice * existing.quantity + h.avgBuyPrice * h.quantity) / totalQty
          : 0;
        holdingsMap.set(key, {
          ...existing,
          quantity: totalQty,
          avgBuyPrice: weightedAvg,
          currentPrice: h.currentPrice || existing.currentPrice,
          unrealizedPnL: existing.unrealizedPnL + h.unrealizedPnL,
        });
      } else {
        holdingsMap.set(key, { ...h });
      }
    }

    totalGrossPnl += pnl.totalGrossPnl;
    totalNetPnl += pnl.totalNetPnl;
    intradayNetPnl += pnl.intradayNetPnl;
    shortTermNetPnl += pnl.shortTermNetPnl;
    longTermNetPnl += pnl.longTermNetPnl;
    derivativeNetPnl += pnl.derivativeNetPnl;
    totalBrokerage += pnl.totalBrokerage;
    totalSTT += pnl.totalSTT;
    allDeliveryTrades.push(...pnl.deliveryTrades);
    allIntradayTrades.push(...pnl.intradayTrades);
    allDerivativeTrades.push(...pnl.derivativeTrades);
  }

  const mergedPnl: PnLSummary = {
    totalGrossPnl,
    totalNetPnl,
    intradayNetPnl,
    shortTermNetPnl,
    longTermNetPnl,
    totalBrokerage,
    totalSTT,
    deliveryTrades: allDeliveryTrades,
    intradayTrades: allIntradayTrades,
    derivativeTrades: allDerivativeTrades,
    derivativeNetPnl,
    openHoldings: Array.from(holdingsMap.values()),
  };

  return {
    allTrades,
    allHoldings: Array.from(holdingsMap.values()),
    mergedPnl,
  };
}
