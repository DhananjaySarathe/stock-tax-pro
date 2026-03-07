import * as XLSX from 'xlsx';
import { Trade } from './types';

interface RawTrade {
  date: Date;
  exchange: string;
  symbol: string;
  type: 'B' | 'S';
  quantity: number;
  price: number;
}

function parseDate(dateStr: string): Date {
  // DD-MMM-YYYY format
  const months: Record<string, number> = {
    JAN: 0, FEB: 1, MAR: 2, APR: 3, MAY: 4, JUN: 5,
    JUL: 6, AUG: 7, SEP: 8, OCT: 9, NOV: 10, DEC: 11
  };
  const parts = dateStr.split('-');
  if (parts.length === 3) {
    const day = parseInt(parts[0]);
    const month = months[parts[1].toUpperCase()] ?? 0;
    const year = parseInt(parts[2]);
    return new Date(year, month, day);
  }
  return new Date(dateStr);
}

export function parseCSV(content: string): RawTrade[] {
  const lines = content.trim().split('\n');
  if (lines.length < 2) return [];
  
  return lines.slice(1).map(line => {
    const cols = line.split(',').map(c => c.trim().replace(/"/g, ''));
    return {
      date: parseDate(cols[0]),
      exchange: cols[1]?.toUpperCase() || 'NSE',
      symbol: cols[2] || '',
      type: (cols[3]?.toUpperCase() === 'S' ? 'S' : 'B') as 'B' | 'S',
      quantity: parseInt(cols[4]) || 0,
      price: parseFloat(cols[5]) || 0,
    };
  }).filter(t => t.symbol && t.quantity > 0);
}

export function parseExcel(buffer: ArrayBuffer): RawTrade[] {
  const wb = XLSX.read(buffer, { type: 'array' });
  const ws = wb.Sheets[wb.SheetNames[0]];
  const data = XLSX.utils.sheet_to_json<Record<string, string>>(ws);

  return data.map(row => ({
    date: parseDate(row['Trade Date'] || row['trade_date'] || ''),
    exchange: (row['Exchange'] || 'NSE').toUpperCase(),
    symbol: row['Symbol'] || row['symbol'] || '',
    type: ((row['Trade Type'] || row['trade_type'] || 'B').toUpperCase() === 'S' ? 'S' : 'B') as 'B' | 'S',
    quantity: parseInt(row['Quantity'] || row['quantity'] || '0'),
    price: parseFloat(row['Price'] || row['price'] || '0'),
  })).filter(t => t.symbol && t.quantity > 0);
}

export function matchTrades(rawTrades: RawTrade[]): Trade[] {
  const buys: Record<string, RawTrade[]> = {};
  const sells: Record<string, RawTrade[]> = {};

  rawTrades.forEach(t => {
    const key = t.symbol;
    if (t.type === 'B') {
      (buys[key] = buys[key] || []).push(t);
    } else {
      (sells[key] = sells[key] || []).push(t);
    }
  });

  const trades: Trade[] = [];
  let id = 0;

  Object.keys(sells).forEach(symbol => {
    const symbolSells = sells[symbol] || [];
    const symbolBuys = [...(buys[symbol] || [])].sort((a, b) => a.date.getTime() - b.date.getTime());
    let buyIdx = 0;
    let remainingBuyQty = symbolBuys[buyIdx]?.quantity || 0;

    symbolSells.forEach(sell => {
      let remainingSellQty = sell.quantity;

      while (remainingSellQty > 0 && buyIdx < symbolBuys.length) {
        const buy = symbolBuys[buyIdx];
        const matchQty = Math.min(remainingSellQty, remainingBuyQty);
        const sameDay = buy.date.toDateString() === sell.date.toDateString();
        const holdingPeriod = Math.floor((sell.date.getTime() - buy.date.getTime()) / 86400000);

        trades.push({
          id: `parsed-${++id}`,
          symbol,
          exchange: (sell.exchange === 'BSE' ? 'BSE' : 'NSE') as 'NSE' | 'BSE',
          tradeType: sameDay ? 'INTRADAY' : 'DELIVERY',
          buyDate: buy.date,
          sellDate: sell.date,
          buyPrice: buy.price,
          sellPrice: sell.price,
          quantity: matchQty,
          brokerage: Math.round(matchQty * buy.price * 0.0003 * 100) / 100,
          holdingPeriod,
        });

        remainingSellQty -= matchQty;
        remainingBuyQty -= matchQty;
        if (remainingBuyQty <= 0) {
          buyIdx++;
          remainingBuyQty = symbolBuys[buyIdx]?.quantity || 0;
        }
      }
    });
  });

  return trades;
}

export async function parseAngelOneFile(file: File): Promise<Trade[]> {
  if (file.name.endsWith('.csv') || file.name.endsWith('.txt')) {
    const text = await file.text();
    const raw = parseCSV(text);
    return matchTrades(raw);
  } else {
    const buffer = await file.arrayBuffer();
    const raw = parseExcel(buffer);
    return matchTrades(raw);
  }
}
