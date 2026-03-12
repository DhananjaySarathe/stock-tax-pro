import * as XLSX from "xlsx";
import { Trade } from "./types";

interface RawTrade {
  date: Date;
  exchange: string;
  symbol: string;
  type: "B" | "S";
  quantity: number;
  price: number;
}

function parseDate(dateStr: string): Date {
  // Angel One exports often use DD-MMM-YYYY, but fall back gracefully.
  const trimmed = (dateStr || "").toString().trim();
  if (!trimmed) return new Date(NaN);

  const months: Record<string, number> = {
    JAN: 0,
    FEB: 1,
    MAR: 2,
    APR: 3,
    MAY: 4,
    JUN: 5,
    JUL: 6,
    AUG: 7,
    SEP: 8,
    OCT: 9,
    NOV: 10,
    DEC: 11,
  };

  const parts = trimmed.split(/[-/ ]/);
  if (parts.length === 3) {
    const [p1, p2, p3] = parts;
    const maybeMonth = months[p2.toUpperCase()];
    if (
      !Number.isNaN(Number(p1)) &&
      maybeMonth !== undefined &&
      !Number.isNaN(Number(p3))
    ) {
      const day = parseInt(p1, 10);
      const month = maybeMonth;
      const year = parseInt(p3, 10);
      return new Date(year, month, day);
    }
  }

  const asDate = new Date(trimmed);
  return asDate;
}

function normalizeKey(key: string): string {
  return key.trim().toLowerCase();
}

function pickField<T extends Record<string, any>>(
  row: T,
  candidates: string[]
): any {
  const lookup = new Map<string, string>();
  Object.keys(row).forEach((k) => {
    lookup.set(normalizeKey(k), k);
  });

  for (const cand of candidates) {
    const norm = normalizeKey(cand);
    if (lookup.has(norm)) {
      return row[lookup.get(norm)!];
    }
  }

  // Also try substring-based match for slightly different headers
  const lowerCandidates = candidates.map((c) => normalizeKey(c));
  for (const [normKey, originalKey] of lookup.entries()) {
    if (lowerCandidates.some((c) => normKey.includes(c))) {
      return row[originalKey];
    }
  }

  return undefined;
}

export function parseCSV(content: string): RawTrade[] {
  const lines = content.trim().split("\n");
  if (lines.length < 2) return [];

  return lines
    .slice(1)
    .map((line) => {
      const cols = line.split(",").map((c) => c.trim().replace(/"/g, ""));
      return {
        date: parseDate(cols[0]),
        exchange: cols[1]?.toUpperCase() || "NSE",
        symbol: cols[2] || "",
        type: (cols[3]?.toUpperCase() === "S" ? "S" : "B") as "B" | "S",
        quantity: parseInt(cols[4], 10) || 0,
        price: parseFloat(cols[5]) || 0,
      };
    })
    .filter(
      (t) => t.symbol && t.quantity > 0 && Number.isFinite(t.date.getTime())
    );
}

export function parseExcel(buffer: ArrayBuffer): RawTrade[] {
  const wb = XLSX.read(buffer, { type: "array" });
  const ws = wb.Sheets[wb.SheetNames[0]];
  const data = XLSX.utils.sheet_to_json<Record<string, any>>(ws, {
    defval: "",
  });

  if (!data.length) return [];

  return data
    .map((row) => {
      // Support multiple Angel One variants, including Tax PnL FY 2023-24.
      const rawDate =
        pickField(row, [
          "Trade Date",
          "trade_date",
          "Date",
          "Transaction Date",
        ]) ?? "";
      const rawExchange =
        pickField(row, ["Exchange", "Exch", "Segment"]) ?? "NSE";
      const rawSymbol =
        pickField(row, [
          "Symbol",
          "symbol",
          "Trading Symbol",
          "Scrip Name",
          "Security Name",
        ]) ?? "";
      const rawType =
        pickField(row, [
          "Trade Type",
          "trade_type",
          "Buy/Sell",
          "B/S",
          "Transaction Type",
        ]) ?? "B";
      const rawQty =
        pickField(row, ["Quantity", "quantity", "Qty", "Net Qty"]) ?? "0";
      const rawPrice =
        pickField(row, [
          "Price",
          "price",
          "Rate",
          "Trade Price",
          "Avg Price",
        ]) ?? "0";

      const date = parseDate(String(rawDate));
      const exchange = String(rawExchange || "NSE").toUpperCase();
      const symbol = String(rawSymbol || "").trim();
      const typeChar = String(rawType || "B")
        .trim()
        .toUpperCase()
        .charAt(0);
      const quantity = parseInt(String(rawQty).replace(/,/g, ""), 10) || 0;
      const price = parseFloat(String(rawPrice).replace(/,/g, "")) || 0;

      const type: "B" | "S" = typeChar === "S" ? "S" : "B";

      return {
        date,
        exchange,
        symbol,
        type,
        quantity,
        price,
      };
    })
    .filter(
      (t) =>
        t.symbol &&
        t.quantity > 0 &&
        t.price > 0 &&
        Number.isFinite(t.date.getTime())
    );
}

export function matchTrades(rawTrades: RawTrade[]): Trade[] {
  const buys: Record<string, RawTrade[]> = {};
  const sells: Record<string, RawTrade[]> = {};

  rawTrades.forEach((t) => {
    const key = t.symbol;
    if (t.type === "B") {
      (buys[key] = buys[key] || []).push(t);
    } else {
      (sells[key] = sells[key] || []).push(t);
    }
  });

  const trades: Trade[] = [];
  let id = 0;

  Object.keys(sells).forEach((symbol) => {
    const symbolSells = sells[symbol] || [];
    const symbolBuys = [...(buys[symbol] || [])].sort(
      (a, b) => a.date.getTime() - b.date.getTime()
    );
    let buyIdx = 0;
    let remainingBuyQty = symbolBuys[buyIdx]?.quantity || 0;

    symbolSells.forEach((sell) => {
      let remainingSellQty = sell.quantity;

      while (remainingSellQty > 0 && buyIdx < symbolBuys.length) {
        const buy = symbolBuys[buyIdx];
        const matchQty = Math.min(remainingSellQty, remainingBuyQty);
        const sameDay = buy.date.toDateString() === sell.date.toDateString();
        const holdingPeriod = Math.floor(
          (sell.date.getTime() - buy.date.getTime()) / 86400000
        );

        trades.push({
          id: `parsed-${++id}`,
          symbol,
          exchange: (sell.exchange === "BSE" ? "BSE" : "NSE") as "NSE" | "BSE",
          tradeType: sameDay ? "INTRADAY" : "DELIVERY",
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
  if (file.name.endsWith(".csv") || file.name.endsWith(".txt")) {
    const text = await file.text();
    const raw = parseCSV(text);
    return matchTrades(raw);
  } else {
    const buffer = await file.arrayBuffer();
    const raw = parseExcel(buffer);
    return matchTrades(raw);
  }
}
