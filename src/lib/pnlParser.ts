import * as XLSX from 'xlsx';
import { PnLSummary, RealizedGain, IntradayGain, DerivativeGain, Trade, Holding } from './types';

/**
 * Parse AngelOne Tax P&L Statement Excel file (new multi-tab format).
 *
 * Tabs / Sections:
 *   Page 1: Client info, P&L Summary, Non-Trade Charges, Open Holdings summary,
 *           Intraday P&L table, Delivery P&L table, Open Holdings table, Qty Breakup
 *   Page 3: FnO P&L Summary, Futures table, Options table
 *   Page 4: Non Trade Charges Details
 *   Page 5: Dividend Earned
 */
export function parsePnLExcel(buffer: ArrayBuffer): PnLSummary {
  const wb = XLSX.read(buffer, { type: 'array' });

  const deliveryTrades: RealizedGain[] = [];
  const intradayTrades: IntradayGain[] = [];
  const derivativeTrades: DerivativeGain[] = [];
  const openHoldings: Holding[] = [];

  let totalGrossPnl = 0;
  let totalNetPnl = 0;
  let intradayNetPnl = 0;
  let shortTermNetPnl = 0;
  let longTermNetPnl = 0;
  let derivativeNetPnl = 0;
  let totalBrokerage = 0;
  let totalSTT = 0;
  let totalCharges = 0;
  let financialYear = '';

  for (const sheetName of wb.SheetNames) {
    const ws = wb.Sheets[sheetName];
    const data: (string | number)[][] = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' });

    type Mode =
      | 'none'
      | 'summary'
      | 'delivery_header'
      | 'delivery'
      | 'intraday_header'
      | 'intraday'
      | 'open_holdings_header'
      | 'open_holdings'
      | 'qty_breakup'
      | 'fno_summary'
      | 'futures_header'
      | 'futures'
      | 'options_header'
      | 'options'
      | 'open_sell';

    let mode: Mode = 'none';

    for (let i = 0; i < data.length; i++) {
      const row = data[i];
      if (!row || row.length === 0) continue;

      const firstCell = String(row[0] || '').trim();
      const cleanFirst = firstCell.replace(/\\&/g, '&');

      // --- Detect section headers ---
      if (cleanFirst === 'Financial Year') {
        financialYear = String(row[1] || '').trim();
        continue;
      }

      if (cleanFirst.startsWith('P&L Summary') || cleanFirst.startsWith('P\\&L Summary')) {
        mode = 'summary';
        continue;
      }
      if (cleanFirst === 'Delivery P&L' || cleanFirst === 'Delivery P\\&L') {
        mode = 'delivery_header';
        continue;
      }
      if (cleanFirst === 'Intraday P&L' || cleanFirst === 'Intraday P\\&L') {
        mode = 'intraday_header';
        continue;
      }
      if (cleanFirst.startsWith('Open Holdings as of') || cleanFirst.startsWith('Open Holdings')) {
        // Could be summary line or table header
        if (cleanFirst.includes('as of')) {
          mode = 'open_holdings_header';
        }
        continue;
      }
      if (cleanFirst === 'Open Sell') {
        mode = 'open_sell';
        continue;
      }
      if (cleanFirst === 'Qty Breakup') {
        mode = 'qty_breakup';
        continue;
      }
      if (cleanFirst.startsWith('FnO P&L Summary') || cleanFirst.startsWith('FnO P\\&L Summary')) {
        mode = 'fno_summary';
        continue;
      }
      if (cleanFirst === 'Futures') {
        mode = 'futures_header';
        continue;
      }
      if (cleanFirst === 'Options') {
        mode = 'options_header';
        continue;
      }
      if (cleanFirst === 'Disclaimer' || cleanFirst === 'Calculations') {
        mode = 'none';
        continue;
      }
      if (cleanFirst === 'Non Trade Charges Summary' || cleanFirst === 'Charges Details' ||
          cleanFirst === 'Dividend Earned Summary' || cleanFirst === 'Dividend Earned') {
        mode = 'none';
        continue;
      }

      // --- Parse P&L Summary values ---
      if (mode === 'summary') {
        const label = cleanFirst;
        const val = parseNum(row[1]);
        if (label.includes('Total Taxable P&L') || label.includes('Total Taxable P\\&L')) totalNetPnl = val;
        if (label.includes('Taxable Delivery P&L (LTCG)') || label.includes('Taxable Delivery P\\&L (LTCG)')) longTermNetPnl = val;
        if (label.includes('Taxable Delivery P&L (STCG)') || label.includes('Taxable Delivery P\\&L (STCG)')) shortTermNetPnl = val;
        if (label.includes('Taxable Intraday P&L') || label.includes('Taxable Intraday P\\&L')) intradayNetPnl = val;
        if (label.includes('Taxable Futures P&L') || label.includes('Taxable Futures P\\&L')) derivativeNetPnl += val;
        if (label.includes('Taxable Options P&L') || label.includes('Taxable Options P\\&L')) derivativeNetPnl += val;
        if (label.includes('Total Charges and Statutory Levies')) totalCharges = val;
        if (label === 'Total STT') totalSTT = val;
        if (label === 'Additional Brokerage') totalBrokerage = val;
        // End summary on empty row or next section
        if (firstCell === '' && String(row[1] || '') === '') {
          // Check if next non-empty row is a new section
        }
        continue;
      }

      // --- Parse FnO Summary values ---
      if (mode === 'fno_summary') {
        const label = cleanFirst;
        if (label.includes('Taxable Futures P&L') || label.includes('Taxable Futures P\\&L')) derivativeNetPnl += parseNum(row[1]);
        if (label.includes('Taxable Options P&L') || label.includes('Taxable Options P\\&L')) derivativeNetPnl += parseNum(row[1]);
        if (label === 'Total STT') totalSTT += parseNum(row[1]);
        continue;
      }

      // --- Delivery table: detect header row then parse data ---
      if (mode === 'delivery_header') {
        if (cleanFirst === 'ISIN' || cleanFirst === 'Scrip Symbol') {
          mode = 'delivery';
          continue;
        }
        continue;
      }

      if (mode === 'delivery') {
        if (cleanFirst === 'Sub total' || cleanFirst === 'Total' || cleanFirst === '') {
          if (cleanFirst === 'Sub total' || cleanFirst === '') mode = 'none';
          continue;
        }
        // Tax PnL Delivery columns:
        // 0: ISIN, 1: Scrip Name, 2: Qty, 3: Buy Date, 4: Sell Date,
        // 5: Avg Buy Price, 6: Buy Value, 7: Avg Sell Price, 8: Sell Value,
        // 9: Cost Of Acquisition, 10: Charges and Statutory Levies, 11: STT,
        // 12: Net Profit/Loss, 13: Long term taxable income, 14: Short term taxable income,
        // 15: Purchase Type, 16: Type of instrument
        if (row.length >= 13) {
          const longTermPnl = parseNum(row[13]);
          const shortTermPnl = parseNum(row[14]);
          deliveryTrades.push({
            symbol: String(row[1]).trim(),
            companyName: String(row[1]).trim(),
            isin: String(row[0]).trim(),
            quantity: parseNum(row[2]),
            buyDate: parseDateStr(String(row[3])),
            sellDate: parseDateStr(String(row[4])),
            avgBuyPrice: parseNum(row[5]),
            buyValue: parseNum(row[6]),
            avgSellPrice: parseNum(row[7]),
            sellValue: parseNum(row[8]),
            costOfAcquisition: parseNum(row[9]),
            grossPnl: parseNum(row[12]),
            brokerage: parseNum(row[10]),
            stt: parseNum(row[11]),
            netPnl: parseNum(row[12]),
            longTermPnl,
            shortTermPnl,
          });
        }
        continue;
      }

      // --- Intraday table ---
      if (mode === 'intraday_header') {
        if (cleanFirst === 'ISIN' || cleanFirst === 'Scrip Symbol') {
          mode = 'intraday';
          continue;
        }
        continue;
      }

      if (mode === 'intraday') {
        if (cleanFirst === 'Sub total' || cleanFirst === 'Total' || cleanFirst === '') {
          if (cleanFirst === 'Sub total' || cleanFirst === '') mode = 'none';
          continue;
        }
        // Intraday columns may vary; parse what we can
        if (row.length >= 10) {
          intradayTrades.push({
            symbol: String(row[1] || row[0]).trim(),
            companyName: String(row[1] || row[0]).trim(),
            quantity: parseNum(row[2]),
            avgBuyPrice: parseNum(row[5] || row[3]),
            buyValue: parseNum(row[6] || row[4]),
            avgSellPrice: parseNum(row[7] || row[5]),
            sellValue: parseNum(row[8] || row[6]),
            grossPnl: parseNum(row[12] || row[7]),
            brokerage: parseNum(row[10] || row[8]),
            stt: parseNum(row[11] || row[9]),
            netPnl: parseNum(row[12] || row[10]),
          });
        }
        continue;
      }

      // --- Open Holdings table ---
      if (mode === 'open_holdings_header') {
        if (cleanFirst === 'ISIN') {
          mode = 'open_holdings';
          continue;
        }
        continue;
      }

      if (mode === 'open_holdings') {
        if (cleanFirst === '' || cleanFirst === 'Sub total' || cleanFirst === 'Total') {
          mode = 'none';
          continue;
        }
        // Open Holdings columns:
        // 0: ISIN, 1: Scrip Name, 2: Quantity, 3: Avg Buy Price, 4: Buy Value,
        // 5: Charges, 6: STT, 7: Closing rate, 8: Turnover,
        // 9: Short term Unrealised P&L, 10: Long term Unrealised P&L
        if (row.length >= 8) {
          const qty = parseNum(row[2]);
          const avgBuyPrice = parseNum(row[3]);
          const currentPrice = parseNum(row[7]);
          const stUnrealized = parseNum(row[9]);
          const ltUnrealized = parseNum(row[10]);
          const unrealizedPnL = stUnrealized + ltUnrealized;
          const isLongTerm = Math.abs(ltUnrealized) > 0 && stUnrealized === 0;

          openHoldings.push({
            symbol: String(row[1]).trim(),
            quantity: qty,
            avgBuyPrice,
            currentPrice,
            unrealizedPnL,
            holdingPeriod: isLongTerm ? 400 : 100,
            category: isLongTerm ? 'LTCG' : 'STCG',
            isin: String(row[0]).trim(),
          });
        }
        continue;
      }

      // --- Futures table ---
      if (mode === 'futures_header') {
        // Look for header row (starts with "Segment" or "Non Speculation")
        if (cleanFirst === 'Segment') {
          mode = 'futures';
          continue;
        }
        if (cleanFirst.includes('Non Speculation') || cleanFirst.includes('P&L Summary') || cleanFirst.includes('P\\&L Summary')) continue;
        continue;
      }

      if (mode === 'futures') {
        if (cleanFirst === 'Sub total' || cleanFirst === '') {
          mode = 'none';
          continue;
        }
        // Futures columns: 0: Segment, 1: Symbol, 2: Expiry, 3: Qty, 4: Buy Date, 5: Sell Date,
        // 6: Avg Buy Price, 7: Buy Value, 8: Avg Sell Price, 9: Sell Value,
        // 10: Charges, 11: STT, 12: Closing Price prev, 13: Closing Price curr, 14: Taxable P&L, 15: Turnover
        if (row.length >= 10) {
          derivativeTrades.push({
            symbol: String(row[1]).trim(),
            quantity: parseNum(row[3]),
            avgBuyPrice: parseNum(row[6]),
            buyValue: parseNum(row[7]),
            avgSellPrice: parseNum(row[8]),
            sellValue: parseNum(row[9]),
            grossPnl: parseNum(row[14]),
            brokerage: parseNum(row[10]),
            stt: parseNum(row[11]),
            netPnl: parseNum(row[14]),
          });
        }
        continue;
      }

      // --- Options table ---
      if (mode === 'options_header') {
        if (cleanFirst === 'Segment') {
          mode = 'options';
          continue;
        }
        if (cleanFirst.includes('Non Speculation') || cleanFirst.includes('P&L Summary') || cleanFirst.includes('P\\&L Summary')) continue;
        continue;
      }

      if (mode === 'options') {
        if (cleanFirst === 'Sub total' || cleanFirst === '') {
          mode = 'none';
          continue;
        }
        // Options columns: 0: Segment, 1: Symbol, 2: Expiry, 3: Strike, 4: Option Type, 5: Qty,
        // 6: Buy Date, 7: Sell Date, 8: Avg Buy Price, 9: Buy Value, 10: Avg Sell Price, 11: Sell Value,
        // 12: Charges, 13: STT, 14: Taxable P&L, 15: Turnover
        if (row.length >= 12) {
          derivativeTrades.push({
            symbol: String(row[1]).trim(),
            quantity: parseNum(row[5]),
            avgBuyPrice: parseNum(row[8]),
            buyValue: parseNum(row[9]),
            avgSellPrice: parseNum(row[10]),
            sellValue: parseNum(row[11]),
            grossPnl: parseNum(row[14]),
            brokerage: parseNum(row[12]),
            stt: parseNum(row[13]),
            netPnl: parseNum(row[14]),
          });
        }
        continue;
      }
    }
  }

  totalGrossPnl = totalNetPnl + totalCharges + totalSTT;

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
    openHoldings,
    financialYear,
  };
}

/** Parse DD/MM/YYYY or DD-MMM-YYYY date strings */
function parseDateStr(s: string): string | null {
  if (!s || s.trim() === '') return null;
  const trimmed = s.trim();

  // DD/MM/YYYY
  const slashMatch = trimmed.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (slashMatch) {
    const [, d, m, y] = slashMatch;
    return `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`;
  }

  // DD-MMM-YYYY
  const months: Record<string, string> = {
    JAN: '01', FEB: '02', MAR: '03', APR: '04', MAY: '05', JUN: '06',
    JUL: '07', AUG: '08', SEP: '09', OCT: '10', NOV: '11', DEC: '12'
  };
  const mmmMatch = trimmed.match(/^(\d{1,2})-([A-Za-z]{3})-(\d{4})$/);
  if (mmmMatch) {
    const [, d, m, y] = mmmMatch;
    const mm = months[m.toUpperCase()] || '01';
    return `${y}-${mm}-${d.padStart(2, '0')}`;
  }

  // Excel serial number
  if (!isNaN(Number(trimmed))) {
    const serial = Number(trimmed);
    if (serial > 40000 && serial < 60000) {
      const date = new Date((serial - 25569) * 86400 * 1000);
      return date.toISOString().split('T')[0];
    }
  }

  return trimmed;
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

  pnl.deliveryTrades.forEach(d => {
    const isLongTerm = Math.abs(d.longTermPnl) > 0 && Math.abs(d.shortTermPnl) === 0;
    const isMixed = Math.abs(d.longTermPnl) > 0 && Math.abs(d.shortTermPnl) > 0;

    const buyDate = d.buyDate ? new Date(d.buyDate) : (isLongTerm ? new Date(2023, 3, 1) : new Date(2024, 6, 1));
    const sellDate = d.sellDate ? new Date(d.sellDate) : new Date(2024, 11, 1);
    const holdingPeriod = Math.floor((sellDate.getTime() - buyDate.getTime()) / (1000 * 60 * 60 * 24));

    if (isMixed) {
      if (d.shortTermPnl !== 0) {
        const stQty = Math.round(d.quantity * Math.abs(d.shortTermPnl) / (Math.abs(d.shortTermPnl) + Math.abs(d.longTermPnl)));
        trades.push({
          id: `pnl-${++id}`,
          symbol: d.symbol,
          exchange: 'NSE',
          tradeType: 'DELIVERY',
          buyDate,
          sellDate,
          buyPrice: d.avgBuyPrice,
          sellPrice: d.avgSellPrice,
          quantity: stQty,
          brokerage: d.brokerage * (stQty / d.quantity),
          holdingPeriod: Math.min(holdingPeriod, 364),
        });
      }
      if (d.longTermPnl !== 0) {
        const ltQty = Math.round(d.quantity * Math.abs(d.longTermPnl) / (Math.abs(d.shortTermPnl) + Math.abs(d.longTermPnl)));
        trades.push({
          id: `pnl-${++id}`,
          symbol: d.symbol,
          exchange: 'NSE',
          tradeType: 'DELIVERY',
          buyDate,
          sellDate,
          buyPrice: d.avgBuyPrice,
          sellPrice: d.avgSellPrice,
          quantity: ltQty,
          brokerage: d.brokerage * (ltQty / d.quantity),
          holdingPeriod: Math.max(holdingPeriod, 365),
        });
      }
    } else {
      trades.push({
        id: `pnl-${++id}`,
        symbol: d.symbol,
        exchange: 'NSE',
        tradeType: 'DELIVERY',
        buyDate,
        sellDate,
        buyPrice: d.avgBuyPrice,
        sellPrice: d.avgSellPrice,
        quantity: d.quantity,
        brokerage: d.brokerage,
        holdingPeriod,
      });
    }
  });

  pnl.intradayTrades.forEach(d => {
    const tradeDate = new Date(2024, 6, 1);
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

export async function parsePnLFile(file: File): Promise<PnLSummary> {
  const buffer = await file.arrayBuffer();
  return parsePnLExcel(buffer);
}
