import { HoldingLot, Holding } from './types';

/**
 * Parse AngelOne DP Transaction Cum Holding Statement PDF.
 * Since PDF parsing in browser is complex, we accept the PDF as text
 * extracted via pdf.js and parse the structured data.
 * 
 * The PDF structure per ISIN:
 * - ISIN line (e.g., "INE002A01018 | RELIANCE INDUS-EQ")
 * - OPENING BALANCE row
 * - Transaction rows (date, description, debit, credit, balance, amount)
 * - CLOSING BALANCE row with final balance
 */

interface DPEntry {
  isin: string;
  scriptName: string;
  closingBalance: number;
  creditDates: { date: string; quantity: number }[];
  earliestCreditDate: string | null;
}

export async function parseDPPdf(file: File): Promise<HoldingLot[]> {
  // Use pdf.js to extract text
  const arrayBuffer = await file.arrayBuffer();
  const pdfjsLib = await import('pdfjs-dist');
  
  // Set worker source
  pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.mjs`;
  
  const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
  
  let fullText = '';
  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const textContent = await page.getTextContent();
    const pageText = textContent.items
      .map((item: any) => item.str)
      .join(' ');
    fullText += pageText + '\n';
  }

  return parseDPText(fullText);
}

export function parseDPText(text: string): HoldingLot[] {
  const entries: DPEntry[] = [];
  
  // Split by ISIN pattern (INExxxxx)
  const isinPattern = /\b(INE[A-Z0-9]{6,9})\b/g;
  const lines = text.split('\n').join(' ');
  
  // Find all ISINs and their positions
  const isinMatches: { isin: string; index: number }[] = [];
  let match;
  while ((match = isinPattern.exec(lines)) !== null) {
    isinMatches.push({ isin: match[1], index: match.index });
  }

  // Process each ISIN section
  for (let i = 0; i < isinMatches.length; i++) {
    const currentIsin = isinMatches[i].isin;
    const startIdx = isinMatches[i].index;
    const endIdx = i + 1 < isinMatches.length ? isinMatches[i + 1].index : lines.length;
    const section = lines.substring(startIdx, endIdx);

    // Skip duplicate ISINs (same ISIN may appear multiple times, take the one with closing balance)
    const existingIdx = entries.findIndex(e => e.isin === currentIsin);

    // Extract script name (text right after ISIN)
    const nameMatch = section.match(/INE[A-Z0-9]+\s+(.+?)(?:\s+OPENING|\s+CLOSING|\s+\d{2}-)/);
    let scriptName = nameMatch ? nameMatch[1].trim() : '';
    // Clean up script name
    scriptName = scriptName.replace(/\s+/g, ' ').replace(/[-]?EQ[-\s]?\d*\/?[-]?/, '').trim();

    // Find closing balance
    const closingMatch = section.match(/CLOSING\s*BALANCE\s+(\d+)\s+(\d+)\s+(\d+)/);
    let closingBalance = 0;
    if (closingMatch) {
      closingBalance = parseInt(closingMatch[3]) || 0;
    }

    // Find credit transactions (ON-CR or NSCCL-CR or INTDEP-CR = buy/credit)
    const creditDates: { date: string; quantity: number }[] = [];
    const creditPattern = /(\d{2}-\d{2}-\d{4})\s+\d+\s+(?:ON-CR|NSCCL-CR|INTDEP-CR)[^0-9]*\d+\s+(\d+)/g;
    let creditMatch;
    while ((creditMatch = creditPattern.exec(section)) !== null) {
      creditDates.push({
        date: creditMatch[1],
        quantity: parseInt(creditMatch[2]) || 0,
      });
    }

    // Simpler credit extraction - look for patterns with 0 in debit and >0 in credit
    if (creditDates.length === 0) {
      const simplePattern = /(\d{2}-\d{2}-\d{4})\s+\S+\s+\S+[^0-9]*0\s+(\d+)\s+/g;
      let simpleMatch;
      while ((simpleMatch = simplePattern.exec(section)) !== null) {
        const qty = parseInt(simpleMatch[2]);
        if (qty > 0) {
          creditDates.push({ date: simpleMatch[1], quantity: qty });
        }
      }
    }

    const earliestCreditDate = creditDates.length > 0
      ? creditDates.sort((a, b) => parseDPDate(a.date).getTime() - parseDPDate(b.date).getTime())[0].date
      : null;

    if (existingIdx >= 0) {
      // Update existing entry if this one has a closing balance
      if (closingBalance > 0) {
        entries[existingIdx].closingBalance = closingBalance;
        if (creditDates.length > 0) {
          entries[existingIdx].creditDates = [...entries[existingIdx].creditDates, ...creditDates];
        }
        if (earliestCreditDate) {
          const existing = entries[existingIdx].earliestCreditDate;
          if (!existing || parseDPDate(earliestCreditDate).getTime() < parseDPDate(existing).getTime()) {
            entries[existingIdx].earliestCreditDate = earliestCreditDate;
          }
        }
      }
    } else {
      entries.push({
        isin: currentIsin,
        scriptName,
        closingBalance,
        creditDates,
        earliestCreditDate,
      });
    }
  }

  // Filter to only holdings with closing balance > 0
  const holdings = entries.filter(e => e.closingBalance > 0);

  let lotId = 0;
  return holdings.map(entry => {
    const holdingDays = entry.earliestCreditDate
      ? Math.floor((new Date().getTime() - parseDPDate(entry.earliestCreditDate).getTime()) / 86400000)
      : 0;

    const symbol = cleanSymbol(entry.scriptName);

    return {
      id: `dp-${++lotId}`,
      isin: entry.isin,
      scriptName: entry.scriptName,
      symbol,
      quantity: entry.closingBalance,
      earliestCreditDate: entry.earliestCreditDate,
      creditDates: entry.creditDates,
      costPrice: null, // DP statement doesn't have buy prices
      currentMarketPrice: 0, // Will need user input or API
      requiresManualInput: true,
      holdingPeriodDays: holdingDays,
      category: holdingDays >= 365 ? 'LTCG' : 'STCG',
    };
  });
}

function parseDPDate(dateStr: string): Date {
  // DD-MM-YYYY format
  const parts = dateStr.split('-');
  if (parts.length === 3) {
    return new Date(parseInt(parts[2]), parseInt(parts[1]) - 1, parseInt(parts[0]));
  }
  return new Date(dateStr);
}

function cleanSymbol(scriptName: string): string {
  return scriptName
    .replace(/-?EQ[-\s]?\d*\/?[-]?/i, '')
    .replace(/\s*RS\.?\s*\d+\/?[-]?/i, '')
    .replace(/\s*RE\.?\s*\d+\/?[-]?/i, '')
    .replace(/LIMITED/i, '')
    .replace(/LTD/i, '')
    .replace(/\s+/g, ' ')
    .trim()
    .split(' ')[0] // Take first word as symbol
    .toUpperCase();
}

/**
 * Convert HoldingLots to Holding[] for compatibility with existing store
 */
export function holdingLotsToHoldings(lots: HoldingLot[]): Holding[] {
  return lots.map(lot => ({
    symbol: lot.symbol,
    quantity: lot.quantity,
    avgBuyPrice: lot.costPrice ?? 0,
    currentPrice: lot.currentMarketPrice,
    unrealizedPnL: lot.costPrice
      ? (lot.currentMarketPrice - lot.costPrice) * lot.quantity
      : 0,
    holdingPeriod: lot.holdingPeriodDays,
    category: lot.category,
    isin: lot.isin,
    requiresManualInput: lot.requiresManualInput,
    creditDates: lot.creditDates,
  }));
}
