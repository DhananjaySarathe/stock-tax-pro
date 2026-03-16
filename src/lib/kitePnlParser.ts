import * as XLSX from 'xlsx';
import { PnLSummary, RealizedGain, IntradayGain, DerivativeGain, Holding } from './types';

/**
 * Parse Zerodha Kite Tax P&L Excel file.
 *
 * Structure:
 *   Page 1: Tradewise exits with sections:
 *     - Capital Gains breakup summary
 *     - Equity - Intraday
 *     - Equity - Short Term
 *     - Equity - Long Term
 *     - Non Equity
 *     - F&O
 *   Page 2: Taxpnl Statement with summary
 *
 * Trade columns:
 *   Symbol, ISIN, Entry Date, Exit Date, Quantity, Buy Value, Sell Value,
 *   Profit, Period of Holding, Fair Market Value, Taxable Profit, Turnover,
 *   Brokerage, Exchange Transaction Charges, IPFT, SEBI Charges, CGST, SGST,
 *   IGST, Stamp Duty, STT
 */

function parseNum(val: unknown): number {
  if (typeof val === 'number') return val;
  if (typeof val === 'string') {
    const n = parseFloat(val.replace(/,/g, '').trim());
    return isNaN(n) ? 0 : n;
  }
  return 0;
}

function parseDateStr(val: unknown): string | null {
  if (!val) return null;
  const s = String(val).trim();
  if (!s) return null;

  // YYYY-MM-DD
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;

  // Excel serial
  if (!isNaN(Number(s))) {
    const serial = Number(s);
    if (serial > 40000 && serial < 60000) {
      const date = new Date((serial - 25569) * 86400 * 1000);
      return date.toISOString().split('T')[0];
    }
  }

  return s;
}

type Section = 'none' | 'summary' | 'intraday' | 'short_term' | 'long_term' | 'non_equity' | 'fno' | 'currency' | 'commodity';

export function parseKitePnLExcel(buffer: ArrayBuffer): PnLSummary {
  const wb = XLSX.read(buffer, { type: 'array' });

  const deliveryTrades: RealizedGain[] = [];
  const intradayTrades: IntradayGain[] = [];
  const derivativeTrades: DerivativeGain[] = [];

  let shortTermNetPnl = 0;
  let longTermNetPnl = 0;
  let intradayNetPnl = 0;
  let derivativeNetPnl = 0;
  let totalBrokerage = 0;
  let totalSTT = 0;
  let financialYear = '';

  // Parse Page 1 (tradewise exits)
  for (const sheetName of wb.SheetNames) {
    const ws = wb.Sheets[sheetName];
    const data: (string | number)[][] = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' });

    let section: Section = 'none';
    let headerCols: Record<string, number> = {};

    for (let i = 0; i < data.length; i++) {
      const row = data[i];
      if (!row || row.length === 0) continue;

      const first = String(row[0] || '').trim();

      // Detect FY from "Tradewise Exits from YYYY-MM-DD to YYYY-MM-DD"
      if (first.includes('Tradewise Exits from') || first.includes('Taxpnl Statement')) {
        const m = first.match(/(\d{4})-(\d{2})-\d{2}\s+to\s+(\d{4})/);
        if (m) {
          const startYear = m[1];
          const endYear = m[3];
          financialYear = `${startYear}-${endYear}`;
        }
      }

      // Detect summary values
      if (first.startsWith('STCG before') || first.startsWith('STCG after')) {
        shortTermNetPnl += parseNum(row[1]);
        continue;
      }
      if (first.startsWith('LTCG before') || first.startsWith('LTCG after')) {
        longTermNetPnl += parseNum(row[1]);
        continue;
      }
      if (first === 'Intraday/Speculative profit') {
        intradayNetPnl += parseNum(row[1]);
        continue;
      }
      if (first === 'Short Term profit') {
        if (shortTermNetPnl === 0) shortTermNetPnl = parseNum(row[1]);
        continue;
      }
      if (first === 'Long Term profit') {
        if (longTermNetPnl === 0) longTermNetPnl = parseNum(row[1]);
        continue;
      }
      if (first === 'Options Realized Profit' || first === 'Futures Realized Profit') {
        derivativeNetPnl += parseNum(row[1]);
        continue;
      }
      if (first === 'Non Equity profit') {
        // Non-equity is treated as short-term for simplicity
        shortTermNetPnl += parseNum(row[1]);
        continue;
      }

      // Detect section headers
      if (first === 'Equity - Intraday') { section = 'intraday'; headerCols = {}; continue; }
      if (first === 'Equity - Short Term') { section = 'short_term'; headerCols = {}; continue; }
      if (first === 'Equity - Long Term') { section = 'long_term'; headerCols = {}; continue; }
      if (first === 'Equity - Buyback') { section = 'none'; continue; }
      if (first === 'Non Equity') { section = 'non_equity'; headerCols = {}; continue; }
      if (first === 'F&O' || first === 'F\\&O') { section = 'fno'; headerCols = {}; continue; }
      if (first === 'Currency') { section = 'currency'; continue; }
      if (first === 'Commodity') { section = 'commodity'; continue; }
      if (first === 'Mutual Funds') { section = 'none'; continue; }

      // Detect header row within a section
      if (section !== 'none' && first === 'Symbol' && Object.keys(headerCols).length === 0) {
        const headers = row.map(c => String(c).trim().toLowerCase());
        headers.forEach((h, idx) => { headerCols[h] = idx; });
        continue;
      }

      // Skip if no header mapped yet
      if (Object.keys(headerCols).length === 0) continue;

      // Parse trade rows
      const symbol = String(row[headerCols['symbol'] ?? 0] || '').trim();
      if (!symbol || symbol.toLowerCase() === 'total') continue;

      const col = (name: string): number => headerCols[name] ?? -1;
      const numAt = (name: string): number => {
        const idx = col(name);
        return idx >= 0 ? parseNum(row[idx]) : 0;
      };

      const isin = col('isin') >= 0 ? String(row[col('isin')] || '').trim() : '';
      const qty = numAt('quantity');
      const buyValue = numAt('buy value');
      const sellValue = numAt('sell value');
      const profit = numAt('profit') || numAt('taxable profit');
      const holdingDays = numAt('period of holding');
      const brokerage = numAt('brokerage');
      const stt = numAt('stt');
      const avgBuyPrice = qty > 0 ? buyValue / qty : 0;
      const avgSellPrice = qty > 0 ? sellValue / qty : 0;

      totalBrokerage += brokerage;
      totalSTT += stt;

      if (section === 'intraday') {
        intradayTrades.push({
          symbol, companyName: symbol,
          quantity: qty, avgBuyPrice, buyValue, avgSellPrice, sellValue,
          grossPnl: profit, netPnl: profit, brokerage, stt,
        });
      } else if (section === 'short_term' || section === 'non_equity') {
        deliveryTrades.push({
          symbol, companyName: symbol, isin, quantity: qty,
          buyDate: parseDateStr(row[col('entry date')]),
          sellDate: parseDateStr(row[col('exit date')]),
          avgBuyPrice, buyValue, avgSellPrice, sellValue,
          grossPnl: profit, netPnl: profit, brokerage, stt,
          longTermPnl: 0, shortTermPnl: profit,
        });
      } else if (section === 'long_term') {
        deliveryTrades.push({
          symbol, companyName: symbol, isin, quantity: qty,
          buyDate: parseDateStr(row[col('entry date')]),
          sellDate: parseDateStr(row[col('exit date')]),
          avgBuyPrice, buyValue, avgSellPrice, sellValue,
          grossPnl: profit, netPnl: profit, brokerage, stt,
          longTermPnl: profit, shortTermPnl: 0,
        });
      } else if (section === 'fno') {
        derivativeTrades.push({
          symbol, quantity: qty,
          avgBuyPrice, buyValue, avgSellPrice, sellValue,
          grossPnl: profit, netPnl: profit, brokerage, stt,
        });
      }
    }
  }

  const totalNetPnl = shortTermNetPnl + longTermNetPnl + intradayNetPnl + derivativeNetPnl;
  const totalGrossPnl = totalNetPnl + totalBrokerage + totalSTT;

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
    openHoldings: [],
    financialYear,
  };
}

export async function parseKitePnLFile(file: File): Promise<PnLSummary> {
  const buffer = await file.arrayBuffer();
  return parseKitePnLExcel(buffer);
}
