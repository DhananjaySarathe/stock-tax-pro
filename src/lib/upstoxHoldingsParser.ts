import * as XLSX from 'xlsx';
import { Holding } from './types';
import { PortfolioParseResult } from './portfolioParser';

/**
 * Parse Upstox Holdings Report Excel file.
 *
 * Structure:
 *   - Header rows: Company info, UCC, Name, PAN, Report Date
 *   - Data table columns:
 *     ISIN, Scrip Name, Free Qty, Current Qty, Freeze Qty, Locked Qty,
 *     Pledge Qty, Value Date, Rate, Valuation
 *
 * Note: No buy price is provided, only current "Rate" and "Valuation".
 */

function parseNum(val: unknown): number {
  if (typeof val === 'number') return val;
  if (typeof val === 'string') {
    const n = parseFloat(val.replace(/,/g, '').trim());
    return isNaN(n) ? 0 : n;
  }
  return 0;
}

export function parseUpstoxHoldingsExcel(buffer: ArrayBuffer): PortfolioParseResult {
  const wb = XLSX.read(buffer, { type: 'array' });

  const holdings: Holding[] = [];
  let totalInvestment = 0;
  let totalCurrentValue = 0;
  let totalPnL = 0;

  for (const sheetName of wb.SheetNames) {
    const ws = wb.Sheets[sheetName];
    const data: (string | number)[][] = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' });

    // Find header row with ISIN + Scrip Name
    let headerIdx = -1;
    let colMap: Record<string, number> = {};

    for (let i = 0; i < Math.min(20, data.length); i++) {
      const row = data[i];
      if (!row || row.length < 3) continue;
      const headers = row.map(c => String(c).toLowerCase().trim());

      const hasIsin = headers.some(h => h === 'isin');
      const hasScripName = headers.some(h => h.includes('scrip name') || h.includes('scrip'));
      const hasQty = headers.some(h => h.includes('qty') || h.includes('quantity'));

      if (hasIsin && (hasScripName || hasQty)) {
        headerIdx = i;
        headers.forEach((h, idx) => { colMap[h] = idx; });
        break;
      }
    }

    if (headerIdx < 0) continue;

    const col = (name: string): number => {
      for (const [key, idx] of Object.entries(colMap)) {
        if (key.includes(name)) return idx;
      }
      return -1;
    };

    for (let i = headerIdx + 1; i < data.length; i++) {
      const row = data[i];
      if (!row || row.length < 3) continue;

      const isinIdx = col('isin');
      const isin = isinIdx >= 0 ? String(row[isinIdx] || '').trim() : '';
      if (!isin || isin.length < 5 || isin.toLowerCase().includes('total')) continue;

      const scripIdx = col('scrip');
      const scrip = scripIdx >= 0 ? String(row[scripIdx] || '').trim() : '';

      // Use "Free Qty" or "Current Qty"
      const freeQtyIdx = col('free qty');
      const currentQtyIdx = col('current qty');
      const qty = parseNum(row[freeQtyIdx >= 0 ? freeQtyIdx : (currentQtyIdx >= 0 ? currentQtyIdx : 0)]);
      if (qty <= 0) continue;

      const rateIdx = col('rate');
      const rate = rateIdx >= 0 ? parseNum(row[rateIdx]) : 0;

      const valuationIdx = col('valuation');
      const valuation = valuationIdx >= 0 ? parseNum(row[valuationIdx]) : rate * qty;

      // Clean symbol
      const symbol = scrip
        .replace(/-EQ$/i, '')
        .replace(/\s*LIMITED$/i, '')
        .replace(/\s*LTD$/i, '')
        .split(/\s*[-|]\s*/)[0]
        .trim()
        .toUpperCase() || isin;

      holdings.push({
        symbol,
        quantity: qty,
        avgBuyPrice: 0, // Not available in Upstox holdings
        currentPrice: rate,
        unrealizedPnL: 0, // Can't compute without buy price
        holdingPeriod: 0,
        category: 'STCG', // Default
        isin,
      });

      totalCurrentValue += valuation;
      // totalInvestment unknown without buy prices
    }

    if (holdings.length > 0) break;
  }

  totalInvestment = totalCurrentValue; // Best approximation
  totalPnL = 0;

  return { holdings, totalInvestment, totalCurrentValue, totalPnL };
}

export async function parseUpstoxHoldingsFile(file: File): Promise<PortfolioParseResult> {
  const buffer = await file.arrayBuffer();
  return parseUpstoxHoldingsExcel(buffer);
}
