import * as XLSX from 'xlsx';
import { PnLSummary, RealizedGain, IntradayGain, DerivativeGain, Trade } from './types';

/**
 * Parse AngelOne Profit & Loss Statement Excel file.
 * The file has two sheets/pages:
 * - Page 1: Client info, Equity P&L Summary, Delivery PnL table, Intraday PnL table
 * - Page 2: Derivative P&L Summary and table
 */
export function parsePnLExcel(buffer: ArrayBuffer): PnLSummary {
  const wb = XLSX.read(buffer, { type: 'array' });

  // Parse all sheets
  const deliveryTrades: RealizedGain[] = [];
  const intradayTrades: IntradayGain[] = [];
  const derivativeTrades: DerivativeGain[] = [];

  let totalGrossPnl = 0;
  let totalNetPnl = 0;
  let intradayNetPnl = 0;
  let shortTermNetPnl = 0;
  let longTermNetPnl = 0;
  let derivativeNetPnl = 0;
  let totalBrokerage = 0;
  let totalSTT = 0;

  for (const sheetName of wb.SheetNames) {
    const ws = wb.Sheets[sheetName];
    const data: (string | number)[][] = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' });

    let mode: 'none' | 'summary' | 'delivery' | 'intraday' | 'derivative_summary' | 'derivative' = 'none';

    for (let i = 0; i < data.length; i++) {
      const row = data[i];
      if (!row || row.length === 0) continue;

      const firstCell = String(row[0] || '').trim();

      // Detect sections
      if (firstCell === 'Equity P&L Summary' || firstCell === 'Equity P\\&L Summary') {
        mode = 'summary';
        continue;
      }
      if (firstCell === 'Derivative P&L Summary' || firstCell === 'Derivative P\\&L Summary') {
        mode = 'derivative_summary';
        continue;
      }
      if (firstCell === 'Delivery PnL') {
        mode = 'delivery';
        continue;
      }
      if (firstCell === 'Intraday PnL') {
        mode = 'intraday';
        continue;
      }
      if (firstCell === 'Disclaimer') {
        mode = 'none';
        continue;
      }

      // Parse summary values
      if (mode === 'summary') {
        if (firstCell === 'Total Gross PnL') totalGrossPnl = parseNum(row[1]);
        if (firstCell === 'Total Brokerage') totalBrokerage += parseNum(row[1]);
        if (firstCell === 'Total STT') totalSTT += parseNum(row[1]);
        if (firstCell === 'Net PnL') totalNetPnl = parseNum(row[1]);
        if (firstCell === 'Intraday Net PnL') intradayNetPnl = parseNum(row[1]);
        if (firstCell === 'Short Term Net PnL') shortTermNetPnl = parseNum(row[1]);
        if (firstCell === 'Long Term Net PnL') longTermNetPnl = parseNum(row[1]);
      }

      if (mode === 'derivative_summary') {
        if (firstCell === 'Total Brokerage') totalBrokerage += parseNum(row[1]);
        if (firstCell === 'Total STT') totalSTT += parseNum(row[1]);
        if (firstCell === 'Net PnL') derivativeNetPnl = parseNum(row[1]);
      }

      // Parse delivery table rows
      if (mode === 'delivery') {
        // Skip header row
        if (firstCell === 'Scrip Symbol' || firstCell === 'Total') continue;
        if (!firstCell || firstCell === '') continue;

        // Delivery PnL columns: 
        // 0: Symbol, 1: Company, 2: Qty, 3: Avg Buy Price, 4: Buy Value,
        // 5: Avg Sell Price, 6: Sell Value, 7: Gross PnL, 8: Brokerage,
        // 9: GST, 10: Exchange Tax, 11: Turnover Tax, 12: SEBI, 13: Stamp,
        // 14: STT, 15: Other, 16: IPFT, 17: Net PnL, 18: Long Term PnL, 19: Short Term PnL
        if (row.length >= 18) {
          deliveryTrades.push({
            symbol: String(row[0]).trim(),
            companyName: String(row[1]).trim(),
            quantity: parseNum(row[2]),
            avgBuyPrice: parseNum(row[3]),
            buyValue: parseNum(row[4]),
            avgSellPrice: parseNum(row[5]),
            sellValue: parseNum(row[6]),
            grossPnl: parseNum(row[7]),
            brokerage: parseNum(row[8]),
            stt: parseNum(row[14]),
            netPnl: parseNum(row[17]),
            longTermPnl: parseNum(row[18]),
            shortTermPnl: parseNum(row[19]),
          });
        }
      }

      // Parse intraday table rows
      if (mode === 'intraday') {
        if (firstCell === 'Scrip Symbol' || firstCell === 'Total') continue;
        if (!firstCell || firstCell === '') continue;

        // Intraday columns:
        // 0: Symbol, 1: Company, 2: Qty, 3: Avg Buy Price, 4: Buy Value,
        // 5: Avg Sell Price, 6: Sell Value, 7: Gross PnL, 8: Brokerage,
        // 9: GST, 10: Exchange Tax, 11: Turnover Tax, 12: SEBI, 13: Stamp,
        // 14: STT, 15: Other, 16: IPFT, 17: Intraday PnL
        if (row.length >= 17) {
          intradayTrades.push({
            symbol: String(row[0]).trim(),
            companyName: String(row[1]).trim(),
            quantity: parseNum(row[2]),
            avgBuyPrice: parseNum(row[3]),
            buyValue: parseNum(row[4]),
            avgSellPrice: parseNum(row[5]),
            sellValue: parseNum(row[6]),
            grossPnl: parseNum(row[7]),
            brokerage: parseNum(row[8]),
            stt: parseNum(row[14]),
            netPnl: parseNum(row[17]),
          });
        }
      }

      // Parse derivative table (page 2)
      if (mode === 'derivative') {
        if (firstCell === 'Scrip Symbol' || firstCell === 'Total') continue;
        if (!firstCell || firstCell === '') continue;

        // Derivative columns:
        // 0: Symbol, 1: Qty, 2: Avg Buy Price, 3: Buy Value,
        // 4: Avg Sell Price, 5: Sell Value, 6: Gross PnL, 7: Brokerage,
        // 8: GST, 9: Turnover Tax, 10: SEBI, 11: Stamp, 12: STT,
        // 13: Other, 14: IPFT, 15: Net PnL
        if (row.length >= 15) {
          derivativeTrades.push({
            symbol: String(row[0]).trim(),
            quantity: parseNum(row[1]),
            avgBuyPrice: parseNum(row[2]),
            buyValue: parseNum(row[3]),
            avgSellPrice: parseNum(row[4]),
            sellValue: parseNum(row[5]),
            grossPnl: parseNum(row[6]),
            brokerage: parseNum(row[7]),
            stt: parseNum(row[12]),
            netPnl: parseNum(row[15]),
          });
        }
      }

      // After derivative summary header row, switch to derivative table parsing
      if (mode === 'derivative_summary' && firstCell === 'Scrip Symbol') {
        mode = 'derivative';
      }
    }
  }

  return {
    totalGrossPnl,
    totalNetPnl,
    intradayNetPnl,
    shortTermNetPnl,
    longTermNetPnl,
    totalBrokerage,
    totalSTT,
    deliveryTrades,
    intradayTrades,
    derivativeTrades,
    derivativeNetPnl,
  };
}

function parseNum(val: unknown): number {
  if (typeof val === 'number') return val;
  if (typeof val === 'string') {
    const cleaned = val.replace(/,/g, '').trim();
    const n = parseFloat(cleaned);
    return isNaN(n) ? 0 : n;
  }
  return 0;
}

/**
 * Convert PnL summary data into Trade objects for compatibility with existing tax engine
 */
export function pnlToTrades(pnl: PnLSummary): Trade[] {
  const trades: Trade[] = [];
  let id = 0;

  // Convert delivery trades
  pnl.deliveryTrades.forEach(d => {
    // Determine if STCG or LTCG based on the PnL split
    const isLongTerm = Math.abs(d.longTermPnl) > 0 && Math.abs(d.shortTermPnl) === 0;
    const isShortTerm = Math.abs(d.shortTermPnl) > 0 && Math.abs(d.longTermPnl) === 0;
    const isMixed = Math.abs(d.longTermPnl) > 0 && Math.abs(d.shortTermPnl) > 0;

    if (isMixed) {
      // Split into two trades
      if (d.shortTermPnl !== 0) {
        const stQty = Math.round(d.quantity * Math.abs(d.shortTermPnl) / (Math.abs(d.shortTermPnl) + Math.abs(d.longTermPnl)));
        trades.push(createDeliveryTrade(++id, d.symbol, stQty, d.avgBuyPrice, d.avgSellPrice, d.brokerage * (stQty / d.quantity), false));
      }
      if (d.longTermPnl !== 0) {
        const ltQty = Math.round(d.quantity * Math.abs(d.longTermPnl) / (Math.abs(d.shortTermPnl) + Math.abs(d.longTermPnl)));
        trades.push(createDeliveryTrade(++id, d.symbol, ltQty, d.avgBuyPrice, d.avgSellPrice, d.brokerage * (ltQty / d.quantity), true));
      }
    } else {
      trades.push(createDeliveryTrade(++id, d.symbol, d.quantity, d.avgBuyPrice, d.avgSellPrice, d.brokerage, isLongTerm));
    }
  });

  // Convert intraday trades
  pnl.intradayTrades.forEach(d => {
    const tradeDate = new Date(2024, 6, 1); // approximate
    trades.push({
      id: `pnl-${++id}`,
      symbol: d.symbol,
      exchange: 'NSE',
      tradeType: 'INTRADAY',
      buyDate: tradeDate,
      sellDate: tradeDate,
      buyPrice: d.avgBuyPrice,
      sellPrice: d.avgSellPrice,
      quantity: d.quantity,
      brokerage: d.brokerage,
      holdingPeriod: 0,
    });
  });

  // Convert derivative trades
  pnl.derivativeTrades.forEach(d => {
    const buyDate = new Date(2024, 6, 1);
    const sellDate = new Date(2024, 6, 2);
    trades.push({
      id: `pnl-${++id}`,
      symbol: d.symbol,
      exchange: 'NSE',
      tradeType: 'FNO',
      buyDate,
      sellDate,
      buyPrice: d.avgBuyPrice,
      sellPrice: d.avgSellPrice,
      quantity: d.quantity,
      brokerage: d.brokerage,
      holdingPeriod: 1,
    });
  });

  return trades;
}

function createDeliveryTrade(id: number, symbol: string, qty: number, buyPrice: number, sellPrice: number, brokerage: number, isLongTerm: boolean): Trade {
  const buyDate = isLongTerm ? new Date(2023, 3, 1) : new Date(2024, 6, 1);
  const sellDate = new Date(2024, 11, 1);
  return {
    id: `pnl-${id}`,
    symbol,
    exchange: 'NSE',
    tradeType: 'DELIVERY',
    buyDate,
    sellDate,
    buyPrice,
    sellPrice,
    quantity: qty,
    brokerage,
    holdingPeriod: isLongTerm ? 600 : 150,
  };
}

export async function parsePnLFile(file: File): Promise<PnLSummary> {
  const buffer = await file.arrayBuffer();
  return parsePnLExcel(buffer);
}
