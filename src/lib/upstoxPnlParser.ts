import * as XLSX from 'xlsx';
import { PnLSummary, RealizedGain, IntradayGain, DerivativeGain } from './types';

/**
 * Parse Upstox Tax Report Excel file.
 *
 * Structure (multi-sheet, each sheet has same pattern):
 *   - Header rows: Company info, UCC, Name, PAN, Financial Year
 *   - Summary: Description/Amount pairs (Gross P&L, Net P&L)
 *   - Charges section
 *   - Trade table with columns:
 *     Scrip Name, Scrip Code, Symbol, ISIN, Scrip Opt, Qty, Buy Date, Buy Rate,
 *     Buy Amt, Sell Date, Sell Rate, Sell Amt, Days, Total PL, Short Term,
 *     Long Term, Speculation, Turn Over, Strike Price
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

  // DD-MM-YYYY or DD/MM/YYYY
  const dmyMatch = s.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/);
  if (dmyMatch) {
    return `${dmyMatch[3]}-${dmyMatch[2].padStart(2, '0')}-${dmyMatch[1].padStart(2, '0')}`;
  }

  // DD-MMM-YYYY
  const months: Record<string, string> = {
    JAN: '01', FEB: '02', MAR: '03', APR: '04', MAY: '05', JUN: '06',
    JUL: '07', AUG: '08', SEP: '09', OCT: '10', NOV: '11', DEC: '12',
  };
  const mmmMatch = s.match(/^(\d{1,2})-([A-Za-z]{3})-(\d{4})$/);
  if (mmmMatch) {
    return `${mmmMatch[3]}-${months[mmmMatch[2].toUpperCase()] || '01'}-${mmmMatch[1].padStart(2, '0')}`;
  }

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

export function parseUpstoxPnLExcel(buffer: ArrayBuffer): PnLSummary {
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
  let totalNetPnl = 0;
  let totalGrossPnl = 0;
  let financialYear = '';

  for (const sheetName of wb.SheetNames) {
    const ws = wb.Sheets[sheetName];
    const data: (string | number)[][] = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' });

    let inTradeTable = false;
    let tradeHeaderCols: Record<string, number> = {};
    let sheetType: 'equities' | 'fno' | 'unknown' = 'unknown';

    for (let i = 0; i < data.length; i++) {
      const row = data[i];
      if (!row || row.length === 0) continue;

      const first = String(row[0] || '').trim();

      // Detect FY
      if (first === 'Financial Year') {
        const fyVal = String(row[1] || '').trim();
        // "2526" -> "2025-26"
        if (/^\d{4}$/.test(fyVal)) {
          const startYear = '20' + fyVal.slice(0, 2);
          const endYear = fyVal.slice(2, 4);
          financialYear = `${startYear}-20${endYear}`;
        } else {
          financialYear = fyVal;
        }
        continue;
      }

      // Detect sheet type
      if (first === 'Equities') { sheetType = 'equities'; continue; }

      // Parse summary values
      if (first === 'Gross P&L' || first === 'Gross P\\&L') {
        totalGrossPnl += parseNum(row[1]);
        continue;
      }
      if (first === 'Net P&L' || first === 'Net P\\&L') {
        totalNetPnl += parseNum(row[1]);
        continue;
      }

      // Charges parsing
      if (first === 'BROKERAGE') { totalBrokerage += parseNum(row[1]); continue; }
      if (first.includes('SECURITIES TRANSACTION TAX') || first === 'STT') {
        totalSTT += parseNum(row[1]);
        continue;
      }

      // Detect trade table header
      if (first === 'Scrip Name' && !inTradeTable) {
        const headers = row.map(c => String(c).trim().toLowerCase());
        headers.forEach((h, idx) => { tradeHeaderCols[h] = idx; });
        inTradeTable = true;
        continue;
      }

      if (first === 'TOTAL' && inTradeTable) {
        inTradeTable = false;
        tradeHeaderCols = {};
        continue;
      }

      // Parse trade rows
      if (inTradeTable && first && first !== 'TOTAL') {
        const col = (name: string): number => tradeHeaderCols[name] ?? -1;
        const numAt = (name: string): number => {
          const idx = col(name);
          return idx >= 0 ? parseNum(row[idx]) : 0;
        };

        const scripName = first;
        const isin = col('isin') >= 0 ? String(row[col('isin')] || '').trim() : '';
        const symbol = col('symbol') >= 0 ? String(row[col('symbol')] || '').trim() : scripName;
        const qty = numAt('qty');
        const buyRate = numAt('buy rate');
        const buyAmt = numAt('buy amt');
        const sellRate = numAt('sell rate');
        const sellAmt = numAt('sell amt');
        const days = numAt('days');
        const totalPL = numAt('total pl');
        const shortTerm = numAt('short term');
        const longTerm = numAt('long term');
        const speculation = numAt('speculation');

        const avgBuyPrice = qty > 0 ? buyAmt / qty : buyRate;
        const avgSellPrice = qty > 0 ? sellAmt / qty : sellRate;

        if (speculation !== 0) {
          // Intraday/speculative
          intradayNetPnl += speculation;
          intradayTrades.push({
            symbol, companyName: scripName,
            quantity: qty, avgBuyPrice, buyValue: buyAmt, avgSellPrice, sellValue: sellAmt,
            grossPnl: totalPL, netPnl: totalPL, brokerage: 0, stt: 0,
          });
        } else if (longTerm !== 0) {
          longTermNetPnl += longTerm;
          if (shortTerm !== 0) shortTermNetPnl += shortTerm;
          deliveryTrades.push({
            symbol, companyName: scripName, isin, quantity: qty,
            buyDate: parseDateStr(row[col('buy date')]),
            sellDate: parseDateStr(row[col('sell date')]),
            avgBuyPrice, buyValue: buyAmt, avgSellPrice, sellValue: sellAmt,
            grossPnl: totalPL, netPnl: totalPL, brokerage: 0, stt: 0,
            longTermPnl: longTerm, shortTermPnl: shortTerm,
          });
        } else {
          shortTermNetPnl += shortTerm || totalPL;
          deliveryTrades.push({
            symbol, companyName: scripName, isin, quantity: qty,
            buyDate: parseDateStr(row[col('buy date')]),
            sellDate: parseDateStr(row[col('sell date')]),
            avgBuyPrice, buyValue: buyAmt, avgSellPrice, sellValue: sellAmt,
            grossPnl: totalPL, netPnl: totalPL, brokerage: 0, stt: 0,
            longTermPnl: 0, shortTermPnl: shortTerm || totalPL,
          });
        }
      }
    }
  }

  if (totalNetPnl === 0) {
    totalNetPnl = shortTermNetPnl + longTermNetPnl + intradayNetPnl + derivativeNetPnl;
  }
  if (totalGrossPnl === 0) {
    totalGrossPnl = totalNetPnl + totalBrokerage + totalSTT;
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
    openHoldings: [],
    financialYear,
  };
}

export async function parseUpstoxPnLFile(file: File): Promise<PnLSummary> {
  const buffer = await file.arrayBuffer();
  return parseUpstoxPnLExcel(buffer);
}
