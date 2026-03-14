import * as XLSX from "xlsx";
import { HoldingsFileHolding, TaxPnlTrade, Dividend, TaxPnlSummary, PortfolioSummary } from "@/lib/types";

/**
 * Parses Angel One "Holding Details" XLSX file.
 *
 * Expected structure:
 *  - Sheet "Equity" (or second sheet):
 *    - Rows 1-14: Metadata (client info, section headers)
 *    - Row 15 (0-indexed: 14): Column headers
 *    - Rows 16+: Data rows (last row is "Total" — skipped)
 *
 * Columns (by header name):
 *  Company Name, ISIN, MarketCap, Sector, Total Quantity, Free Quantity,
 *  Avg Trading Price, LTP, Invested Value, Market Value, Overall Gain/Loss,
 *  LTCG Quantity, LTCG Value, STCG Quantity, STCG Value
 */
export function parseHoldingsFile(workbook: XLSX.WorkBook): {
  summary: PortfolioSummary;
  holdings: HoldingsFileHolding[];
} {
  // Find the equity sheet (usually named "Equity" or the 2nd sheet)
  const equitySheet =
    workbook.Sheets["Equity"] ||
    workbook.Sheets[workbook.SheetNames[1]] ||
    workbook.Sheets[workbook.SheetNames[0]];

  const raw: (string | number | null)[][] = XLSX.utils.sheet_to_json(equitySheet, {
    header: 1,
    defval: null,
  });

  // Find the header row by looking for "Company Name" or "ISIN"
  let headerIdx = -1;
  for (let i = 0; i < Math.min(raw.length, 25); i++) {
    const row = raw[i];
    if (row && row.some((cell) => String(cell).includes("Company Name") || String(cell).includes("ISIN"))) {
      // Check it's the actual data header, not a summary header
      if (row.some((cell) => String(cell).includes("Avg Trading Price") || String(cell).includes("LTP"))) {
        headerIdx = i;
        break;
      }
    }
  }

  if (headerIdx === -1) {
    throw new Error("Could not find holdings header row. Expected columns: Company Name, ISIN, LTP, etc.");
  }

  const headers = raw[headerIdx].map((h) => String(h ?? "").trim());

  // Map column indices
  const col = (name: string): number => {
    const idx = headers.findIndex((h) => h.toLowerCase().includes(name.toLowerCase()));
    if (idx === -1) throw new Error(`Column "${name}" not found in holdings file. Available: ${headers.join(", ")}`);
    return idx;
  };

  const holdings: HoldingsFileHolding[] = [];
  for (let i = headerIdx + 1; i < raw.length; i++) {
    const row = raw[i];
    if (!row || !row[col("ISIN")] || String(row[col("ISIN")]).trim() === "" || String(row[0]).toLowerCase().includes("total")) {
      continue;
    }

    const num = (idx: number): number => {
      const v = row[idx];
      if (v === null || v === undefined || v === "") return 0;
      return typeof v === "number" ? v : parseFloat(String(v).replace(/,/g, "")) || 0;
    };

    holdings.push({
      companyName: String(row[col("Company Name")] ?? "").trim(),
      isin: String(row[col("ISIN")] ?? "").trim(),
      marketCap: String(row[col("MarketCap")] ?? "").trim(),
      sector: String(row[col("Sector")] ?? "").trim(),
      totalQty: num(col("Total Quantity")),
      freeQty: num(col("Free Quantity")),
      avgPrice: num(col("Avg Trading Price")),
      ltp: num(col("LTP")),
      investedValue: num(col("Invested Value")),
      marketValue: num(col("Market Value")),
      gainLoss: num(col("Overall Gain/Loss")),
      ltcgQty: num(col("LTCG Quantity")),
      ltcgValue: num(col("LTCG Value")),
      stcgQty: num(col("STCG Quantity")),
      stcgValue: num(col("STCG Value")),
    });
  }

  // Extract summary from Summary sheet or compute from data
  const totalInvested = holdings.reduce((s, h) => s + h.investedValue, 0);
  const totalMarket = holdings.reduce((s, h) => s + h.marketValue, 0);
  const totalGainLoss = holdings.reduce((s, h) => s + h.gainLoss, 0);

  // Try to extract client name from metadata rows
  let clientName = "Portfolio";
  let clientId = "";
  let downloadDate = new Date().toISOString().split("T")[0];

  for (let i = 0; i < Math.min(raw.length, 10); i++) {
    const row = raw[i];
    if (!row) continue;
    for (let j = 0; j < row.length; j++) {
      const cell = String(row[j] ?? "");
      if (cell.includes("Client Name") && row[j + 1]) {
        // The name might be in the next cell on the same row, or next row
      }
    }
    if (row[0] && String(row[0]).includes("Client Name") && row[1]) {
      clientName = String(row[1]).trim();
    }
    if (row[0] && String(row[0]).includes("Client Id") && row[1]) {
      clientId = String(row[1]).trim();
    }
    if (row[0] && String(row[0]).includes("Date") && row[1]) {
      const d = row[1] as unknown;
      if (d && typeof d === "object" && d instanceof Date) {
        downloadDate = d.toISOString().split("T")[0];
      } else if (typeof d === "number") {
        // Excel serial date
        const dt = XLSX.SSF.parse_date_code(d);
        downloadDate = `${dt.y}-${String(dt.m).padStart(2, "0")}-${String(dt.d).padStart(2, "0")}`;
      } else if (typeof d === "string" && d.match(/\d/)) {
        downloadDate = d;
      }
    }
  }

  // Also check if client info is in a different pattern (name in row below label)
  for (let i = 0; i < Math.min(raw.length, 10); i++) {
    const row = raw[i];
    if (!row) continue;
    if (String(row[0] ?? "") === "Client Name" && String(row[1] ?? "") === "Client Id") {
      const nextRow = raw[i + 1];
      if (nextRow) {
        clientName = String(nextRow[0] ?? clientName).trim();
        clientId = String(nextRow[1] ?? clientId).trim();
      }
    }
  }

  return {
    summary: {
      clientName,
      clientId,
      totalInvested: totalInvested,
      totalMarketValue: totalMarket,
      overallGainLoss: totalGainLoss,
      overallGainLossPct: totalInvested > 0 ? (totalGainLoss / totalInvested) * 100 : 0,
      totalScrips: holdings.length,
      downloadDate,
    },
    holdings,
  };
}

/**
 * Parses Angel One "Tax PNL" XLSX file.
 *
 * Expected structure:
 *  - Sheet "Equity+Bonds+SGB Trade Details" (or similar):
 *    - Rows 0-7: Equity P&L summary (key-value pairs)
 *    - Row ~12: Intraday header
 *    - Row ~17: Delivery P&L header
 *    - Rows after delivery header: Trade data
 *  - Sheet "Dividend Report":
 *    - Find header row with "ISIN", then data rows follow
 */
export function parseTaxPnlFile(workbook: XLSX.WorkBook): {
  summary: TaxPnlSummary;
  trades: TaxPnlTrade[];
  dividends: Dividend[];
  totalDividend: number;
} {
  // Find the equity trades sheet
  const tradeSheetName = workbook.SheetNames.find(
    (n) => n.toLowerCase().includes("equity") || n.toLowerCase().includes("trade")
  ) || workbook.SheetNames[1] || workbook.SheetNames[0];

  const tradeSheet = workbook.Sheets[tradeSheetName];
  const raw: (string | number | null)[][] = XLSX.utils.sheet_to_json(tradeSheet, {
    header: 1,
    defval: null,
  });

  // Extract summary from first ~10 rows
  const summaryMap: Record<string, number> = {};
  for (let i = 0; i < Math.min(raw.length, 15); i++) {
    const row = raw[i];
    if (!row || !row[0]) continue;
    const key = String(row[0]).trim();
    const val = row[1];
    if (val !== null && val !== undefined && typeof val === "number") {
      summaryMap[key] = val;
    } else if (val !== null && typeof val === "string") {
      const parsed = parseFloat(val.replace(/,/g, ""));
      if (!isNaN(parsed)) summaryMap[key] = parsed;
    }
  }

  const summary: TaxPnlSummary = {
    netPnl: summaryMap["Net P&L"] ?? 0,
    ltcg: summaryMap["Taxable Delivery P&L (LTCG)"] ?? 0,
    stcg: summaryMap["Taxable Delivery P&L (STCG)"] ?? 0,
    intradayPnl: summaryMap["Taxable Intraday  P&L (Speculative)"] ?? summaryMap["Taxable Intraday P&L (Speculative)"] ?? 0,
    totalCharges: summaryMap["Total Charges and Statutory Levies"] ?? 0,
    totalStt: summaryMap["Total STT"] ?? 0,
  };

  // Find delivery trades header — look for row with "ISIN" and "Sell Date" or "Avg Sell Price"
  const trades: TaxPnlTrade[] = [];
  let deliveryHeaderIdx = -1;

  for (let i = 10; i < raw.length; i++) {
    const row = raw[i];
    if (!row) continue;
    const hasIsin = row.some((c) => String(c ?? "").trim() === "ISIN");
    const hasSellDate = row.some((c) => String(c ?? "").toLowerCase().includes("sell date") || String(c ?? "").toLowerCase().includes("sell value"));
    if (hasIsin && hasSellDate) {
      deliveryHeaderIdx = i;
      break;
    }
  }

  if (deliveryHeaderIdx >= 0) {
    const headers = raw[deliveryHeaderIdx].map((h) => String(h ?? "").trim());

    const findCol = (patterns: string[]): number => {
      for (const p of patterns) {
        const idx = headers.findIndex((h) => h.toLowerCase().includes(p.toLowerCase()));
        if (idx >= 0) return idx;
      }
      return -1;
    };

    const isinCol = findCol(["ISIN"]);
    const scripCol = findCol(["Scrip Name", "Scrip"]);
    const qtyCol = findCol(["Qty", "Quantity"]);
    const buyDateCol = findCol(["Buy Date"]);
    const sellDateCol = findCol(["Sell Date"]);
    const avgBuyCol = findCol(["Avg Buy Price", "Buy Price"]);
    const buyValCol = findCol(["Buy Value"]);
    const avgSellCol = findCol(["Avg Sell Price", "Sell Price"]);
    const sellValCol = findCol(["Sell Value"]);
    const chargesCol = findCol(["Charges and Statutory", "Charges"]);
    const sttCol = findCol(["STT"]);
    const pnlCol = findCol(["Net Profit/Loss", "Profit/Loss", "Taxable P&L"]);
    const ltcgCol = findCol(["Long term taxable", "LTCG"]);
    const stcgCol = findCol(["Short term taxable", "STCG"]);
    const typeCol = findCol(["Purchase Type"]);

    // Find the end of this section (look for "Sub total" or "Grand total")
    for (let i = deliveryHeaderIdx + 1; i < raw.length; i++) {
      const row = raw[i];
      if (!row) continue;
      const firstCell = String(row[0] ?? "").trim().toLowerCase();
      if (firstCell.includes("sub total") || firstCell.includes("grand total") || firstCell === "") {
        // Check if it's a genuine empty row or separator
        if (firstCell.includes("total")) continue;
        if (row.every((c) => c === null || c === undefined || String(c).trim() === "")) continue;
      }

      const isin = isinCol >= 0 ? String(row[isinCol] ?? "").trim() : "";
      if (!isin || isin.length < 5 || isin.toLowerCase().includes("total") || isin.toLowerCase().includes("sub")) continue;

      const num = (idx: number): number => {
        if (idx < 0) return 0;
        const v = row[idx];
        if (v === null || v === undefined || v === "") return 0;
        return typeof v === "number" ? v : parseFloat(String(v).replace(/,/g, "")) || 0;
      };

      trades.push({
        isin,
        scripName: scripCol >= 0 ? String(row[scripCol] ?? "").trim() : "",
        qty: Math.round(num(qtyCol)),
        buyDate: buyDateCol >= 0 ? formatExcelDate(row[buyDateCol]) : "",
        sellDate: sellDateCol >= 0 ? formatExcelDate(row[sellDateCol]) : "",
        avgBuyPrice: num(avgBuyCol),
        buyValue: num(buyValCol),
        avgSellPrice: num(avgSellCol),
        sellValue: num(sellValCol),
        charges: num(chargesCol),
        stt: num(sttCol),
        netPnl: num(pnlCol),
        ltcgTaxable: num(ltcgCol),
        stcgTaxable: num(stcgCol),
        purchaseType: typeCol >= 0 ? String(row[typeCol] ?? "").trim() : "",
      });
    }
  }

  // Parse dividends
  const dividends: Dividend[] = [];
  let totalDividend = 0;

  const divSheetName = workbook.SheetNames.find(
    (n) => n.toLowerCase().includes("dividend")
  );

  if (divSheetName) {
    const divSheet = workbook.Sheets[divSheetName];
    const divRaw: (string | number | null)[][] = XLSX.utils.sheet_to_json(divSheet, {
      header: 1,
      defval: null,
    });

    // Extract total dividend from summary rows
    for (let i = 0; i < Math.min(divRaw.length, 10); i++) {
      const row = divRaw[i];
      if (!row) continue;
      if (String(row[0] ?? "").toLowerCase().includes("total dividend")) {
        totalDividend = typeof row[1] === "number" ? row[1] : parseFloat(String(row[1] ?? "0").replace(/,/g, "")) || 0;
      }
    }

    // Find dividend header row
    let divHeaderIdx = -1;
    for (let i = 0; i < divRaw.length; i++) {
      const row = divRaw[i];
      if (!row) continue;
      if (row.some((c) => String(c ?? "").trim() === "ISIN") && row.some((c) => String(c ?? "").toLowerCase().includes("dividend"))) {
        divHeaderIdx = i;
        break;
      }
    }

    if (divHeaderIdx >= 0) {
      const headers = divRaw[divHeaderIdx].map((h) => String(h ?? "").trim());
      const findCol = (patterns: string[]): number => {
        for (const p of patterns) {
          const idx = headers.findIndex((h) => h.toLowerCase().includes(p.toLowerCase()));
          if (idx >= 0) return idx;
        }
        return -1;
      };

      const isinCol = findCol(["ISIN"]);
      const scripCol = findCol(["Scrip"]);
      const dateCol = findCol(["Date", "Dividend Date"]);
      const qtyCol = findCol(["Qty", "Quantity"]);
      const rateCol = findCol(["Rate", "Dividend Rate"]);
      const amtCol = findCol(["Amount", "Dividend Amount"]);

      for (let i = divHeaderIdx + 1; i < divRaw.length; i++) {
        const row = divRaw[i];
        if (!row) continue;
        const isin = isinCol >= 0 ? String(row[isinCol] ?? "").trim() : "";
        if (!isin || isin.length < 5 || isin.toLowerCase().includes("total") || isin.toLowerCase().includes("sub")) continue;

        const num = (idx: number): number => {
          if (idx < 0) return 0;
          const v = row[idx];
          if (v === null || v === undefined || v === "") return 0;
          return typeof v === "number" ? v : parseFloat(String(v).replace(/,/g, "")) || 0;
        };

        dividends.push({
          isin,
          scripName: scripCol >= 0 ? String(row[scripCol] ?? "").trim() : "",
          dividendDate: dateCol >= 0 ? formatExcelDate(row[dateCol]) : "",
          qty: Math.round(num(qtyCol)),
          dividendRate: num(rateCol),
          dividendAmount: num(amtCol),
        });
      }

      if (totalDividend === 0) {
        totalDividend = dividends.reduce((s, d) => s + d.dividendAmount, 0);
      }
    }
  }

  return { summary, trades, dividends, totalDividend };
}

/** Converts an Excel date value (serial or string) to a display string. */
function formatExcelDate(value: unknown): string {
  if (value === null || value === undefined) return "";
  if (typeof value === "number") {
    try {
      const dt = XLSX.SSF.parse_date_code(value);
      return `${String(dt.d).padStart(2, "0")}/${String(dt.m).padStart(2, "0")}/${dt.y}`;
    } catch {
      return String(value);
    }
  }
  return String(value).trim();
}

/** Reads an uploaded File object into an XLSX Workbook. */
export async function readExcelFile(file: File): Promise<XLSX.WorkBook> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target?.result as ArrayBuffer);
        const workbook = XLSX.read(data, { type: "array", cellDates: false });
        resolve(workbook);
      } catch (err) {
        reject(new Error(`Failed to parse file "${file.name}": ${err instanceof Error ? err.message : String(err)}`));
      }
    };
    reader.onerror = () => reject(new Error(`Failed to read file "${file.name}"`));
    reader.readAsArrayBuffer(file);
  });
}
