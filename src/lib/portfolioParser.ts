import * as XLSX from 'xlsx';
import { Holding } from './types';

/**
 * Parse AngelOne "Your Holding Details" Excel export.
 * 
 * These files are often password-protected (PAN number).
 * Typical columns:
 *   Stock Name, ISIN, Qty, Avg Buy Price, Current Price, Current Value, 
 *   Investment Value, P&L, P&L %, Day's P&L, etc.
 * 
 * The parser auto-detects column positions from the header row.
 */

export interface PortfolioParseResult {
  holdings: Holding[];
  totalInvestment: number;
  totalCurrentValue: number;
  totalPnL: number;
}

// Known column name variants (lowercase)
const COL_VARIANTS = {
  symbol: ['stock name', 'scrip name', 'script name', 'symbol', 'stock', 'name', 'scrip', 'company name', 'instrument name', 'instrument'],
  isin: ['isin', 'isin no', 'isin number', 'isin code'],
  quantity: ['qty', 'quantity', 'net qty', 'net quantity', 'holding qty', 'total qty', 'balance qty', 'available qty'],
  avgBuyPrice: ['avg price', 'avg buy price', 'average price', 'buy avg', 'buy price', 'avg cost', 'purchase price', 'cost price', 'avg. price', 'avg. buy price', 'buy avg.', 'average buy price', 'weighted avg price'],
  currentPrice: ['current price', 'cmp', 'ltp', 'market price', 'last price', 'close price', 'closing price', 'current market price', 'prev. close price', 'prev close'],
  currentValue: ['current value', 'market value', 'present value', 'current val', 'mkt value'],
  investmentValue: ['investment value', 'invested value', 'cost value', 'buy value', 'invested amount', 'investment'],
  pnl: ['p&l', 'pnl', 'profit & loss', 'profit/loss', 'unrealized p&l', 'unrealised p&l', 'gain/loss', 'overall gain/loss', 'overall p&l', 'unrealised gain', 'unrealized gain'],
  pnlPercent: ['p&l %', 'pnl %', 'pnl%', 'p&l%', 'return %', 'returns %', 'overall return %'],
};

function findColumnIndex(headers: string[], variants: string[]): number {
  for (let i = 0; i < headers.length; i++) {
    const h = headers[i].toLowerCase().trim();
    if (variants.includes(h)) return i;
  }
  return -1;
}

function parseNum(val: unknown): number {
  if (typeof val === 'number') return val;
  if (typeof val === 'string') {
    const cleaned = val.replace(/,/g, '').replace(/₹/g, '').replace(/%/g, '').trim();
    const n = parseFloat(cleaned);
    return isNaN(n) ? 0 : n;
  }
  return 0;
}

export function parsePortfolioExcel(buffer: ArrayBuffer, password?: string): PortfolioParseResult {
  const opts: XLSX.ParsingOptions = { type: 'array' };
  if (password) (opts as any).password = password;

  const wb = XLSX.read(buffer, opts);

  const holdings: Holding[] = [];
  let totalInvestment = 0;
  let totalCurrentValue = 0;
  let totalPnL = 0;

  for (const sheetName of wb.SheetNames) {
    const ws = wb.Sheets[sheetName];
    const data: (string | number)[][] = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' });

    // Find header row - look for a row containing at least 2 known column names
    let headerRowIdx = -1;
    let colMap: Record<string, number> = {};

    for (let i = 0; i < Math.min(20, data.length); i++) {
      const row = data[i];
      if (!row || row.length < 3) continue;

      const headers = row.map(c => String(c).toLowerCase().trim());
      const tempMap: Record<string, number> = {};
      let matches = 0;

      for (const [key, variants] of Object.entries(COL_VARIANTS)) {
        const idx = findColumnIndex(headers, variants);
        if (idx >= 0) {
          tempMap[key] = idx;
          matches++;
        }
      }

      // Need at least symbol + quantity + one price column
      if (matches >= 3 && tempMap.symbol !== undefined && tempMap.quantity !== undefined) {
        headerRowIdx = i;
        colMap = tempMap;
        break;
      }
    }

    if (headerRowIdx < 0) continue;

    // Parse data rows
    for (let i = headerRowIdx + 1; i < data.length; i++) {
      const row = data[i];
      if (!row || row.length < 3) continue;

      const symbolRaw = String(row[colMap.symbol] || '').trim();
      if (!symbolRaw || symbolRaw.toLowerCase() === 'total' || symbolRaw.toLowerCase() === 'grand total') continue;
      // Skip summary/footer rows
      if (symbolRaw.toLowerCase().includes('total') && !symbolRaw.includes('-')) continue;

      const quantity = parseNum(row[colMap.quantity]);
      if (quantity <= 0) continue;

      const avgBuyPrice = colMap.avgBuyPrice >= 0 ? parseNum(row[colMap.avgBuyPrice]) : 0;
      const currentPrice = colMap.currentPrice >= 0 ? parseNum(row[colMap.currentPrice]) : 0;
      const investmentValue = colMap.investmentValue >= 0 ? parseNum(row[colMap.investmentValue]) : avgBuyPrice * quantity;
      const currentValue = colMap.currentValue >= 0 ? parseNum(row[colMap.currentValue]) : currentPrice * quantity;
      
      let pnl = colMap.pnl >= 0 ? parseNum(row[colMap.pnl]) : 0;
      if (pnl === 0 && currentPrice > 0 && avgBuyPrice > 0) {
        pnl = (currentPrice - avgBuyPrice) * quantity;
      }

      const isin = colMap.isin >= 0 ? String(row[colMap.isin]).trim() : '';

      // Clean symbol: take first word, remove -EQ suffix
      const symbol = symbolRaw
        .replace(/-?EQ$/i, '')
        .replace(/\s*LIMITED$/i, '')
        .replace(/\s*LTD$/i, '')
        .split(/\s*[-|]\s*/)[0]
        .trim()
        .toUpperCase();

      // We don't have buy dates from portfolio file, so estimate category
      // Default to STCG unless user's data indicates otherwise
      const category: 'STCG' | 'LTCG' = 'STCG'; // Will be enriched by PnL open holdings data

      holdings.push({
        symbol,
        quantity,
        avgBuyPrice,
        currentPrice,
        unrealizedPnL: pnl,
        holdingPeriod: 0, // Unknown from portfolio file alone
        category,
        isin,
      });

      totalInvestment += investmentValue;
      totalCurrentValue += currentValue;
      totalPnL += pnl;
    }

    // If we found data on this sheet, don't parse more sheets
    if (holdings.length > 0) break;
  }

  return { holdings, totalInvestment, totalCurrentValue, totalPnL };
}

/**
 * Merge portfolio holdings with PnL open holdings data.
 * Portfolio gives us accurate qty + avg buy price + current price.
 * PnL open holdings give us STCG/LTCG classification.
 */
export function mergePortfolioWithPnlHoldings(
  portfolioHoldings: Holding[],
  pnlOpenHoldings: Holding[]
): Holding[] {
  return portfolioHoldings.map(ph => {
    // Try to match by ISIN first, then by symbol
    const match = pnlOpenHoldings.find(
      oh => (ph.isin && oh.isin && ph.isin === oh.isin) ||
            oh.symbol.toUpperCase() === ph.symbol.toUpperCase()
    );

    if (match) {
      return {
        ...ph,
        // Use portfolio's accurate prices but PnL's classification
        category: match.category,
        holdingPeriod: match.holdingPeriod,
        // Recalculate unrealized P&L with portfolio's accurate data
        unrealizedPnL: (ph.currentPrice - ph.avgBuyPrice) * ph.quantity,
      };
    }

    return ph;
  });
}

/**
 * Parse portfolio file from File object, with optional password.
 * Throws specific error for password-protected files.
 */
export async function parsePortfolioFile(
  file: File,
  password?: string
): Promise<PortfolioParseResult> {
  const buffer = await file.arrayBuffer();

  try {
    return parsePortfolioExcel(buffer, password);
  } catch (e: any) {
    if (e.message?.includes('password') || e.message?.includes('Password')) {
      throw new Error('PASSWORD_REQUIRED');
    }
    throw e;
  }
}
