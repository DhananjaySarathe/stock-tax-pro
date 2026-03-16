import { Holding } from './types';
import { PortfolioParseResult } from './portfolioParser';

/**
 * Parse Zerodha Kite Holdings CSV export.
 *
 * CSV columns:
 *   "Instrument","Qty.","Avg. cost","LTP","Invested","Cur. val","P&L","Net chg.","Day chg.",""
 */

function parseNum(val: string): number {
  const cleaned = val.replace(/,/g, '').replace(/₹/g, '').replace(/"/g, '').trim();
  const n = parseFloat(cleaned);
  return isNaN(n) ? 0 : n;
}

export function parseKiteHoldingsCSV(content: string): PortfolioParseResult {
  const lines = content.trim().split('\n');
  if (lines.length < 2) return { holdings: [], totalInvestment: 0, totalCurrentValue: 0, totalPnL: 0 };

  // Parse header
  const headerLine = lines[0];
  const headers = headerLine.split(',').map(h => h.replace(/"/g, '').trim().toLowerCase());

  const col = (name: string): number => {
    return headers.findIndex(h => h.includes(name));
  };

  const instrumentCol = col('instrument');
  const qtyCol = col('qty');
  const avgCostCol = col('avg. cost') >= 0 ? col('avg. cost') : col('avg cost');
  const ltpCol = col('ltp');
  const investedCol = col('invested');
  const curValCol = col('cur. val') >= 0 ? col('cur. val') : col('cur val');
  const pnlCol = col('p&l') >= 0 ? col('p&l') : col('pnl');

  const holdings: Holding[] = [];
  let totalInvestment = 0;
  let totalCurrentValue = 0;
  let totalPnL = 0;

  for (let i = 1; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;

    // Parse CSV respecting quoted values
    const cols: string[] = [];
    let current = '';
    let inQuotes = false;
    for (const ch of line) {
      if (ch === '"') { inQuotes = !inQuotes; continue; }
      if (ch === ',' && !inQuotes) { cols.push(current.trim()); current = ''; continue; }
      current += ch;
    }
    cols.push(current.trim());

    const symbol = (cols[instrumentCol] || '').toUpperCase().replace(/-EQ$/i, '').trim();
    if (!symbol) continue;

    const qty = parseNum(cols[qtyCol] || '0');
    if (qty <= 0) continue;

    const avgBuyPrice = parseNum(cols[avgCostCol] || '0');
    const currentPrice = parseNum(cols[ltpCol] || '0');
    const invested = parseNum(cols[investedCol] || '0');
    const curVal = parseNum(cols[curValCol] || '0');
    const pnl = parseNum(cols[pnlCol] || '0');

    holdings.push({
      symbol,
      quantity: qty,
      avgBuyPrice,
      currentPrice,
      unrealizedPnL: pnl,
      holdingPeriod: 0, // Unknown from CSV
      category: 'STCG', // Default, will be enriched
    });

    totalInvestment += invested || (avgBuyPrice * qty);
    totalCurrentValue += curVal || (currentPrice * qty);
    totalPnL += pnl;
  }

  return { holdings, totalInvestment, totalCurrentValue, totalPnL };
}

export async function parseKiteHoldingsFile(file: File): Promise<PortfolioParseResult> {
  if (file.name.endsWith('.csv')) {
    const text = await file.text();
    return parseKiteHoldingsCSV(text);
  }

  // If xlsx, try generic portfolio parser
  const { parsePortfolioExcel } = await import('./portfolioParser');
  const buffer = await file.arrayBuffer();
  return parsePortfolioExcel(buffer);
}
