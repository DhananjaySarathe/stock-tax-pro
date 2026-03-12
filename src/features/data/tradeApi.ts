import { supabase } from "@/lib/supabaseClient";
import type { Trade } from "@/lib/types";

export type TradeRow = {
  id: string;
  user_id: string;
  symbol: string;
  exchange: "NSE" | "BSE";
  trade_type: "DELIVERY" | "INTRADAY" | "FNO";
  buy_date: string;
  sell_date: string | null;
  buy_price: number;
  sell_price: number | null;
  quantity: number;
  brokerage: number;
  holding_period: number | null;
  created_at: string;
  updated_at: string;
};

function toRow(userId: string, t: Trade) {
  return {
    id: t.id,
    user_id: userId,
    symbol: t.symbol,
    exchange: t.exchange,
    trade_type: t.tradeType,
    buy_date: t.buyDate.toISOString(),
    sell_date: t.sellDate ? t.sellDate.toISOString() : null,
    buy_price: t.buyPrice,
    sell_price: t.sellPrice,
    quantity: t.quantity,
    brokerage: t.brokerage,
    holding_period: typeof t.holdingPeriod === "number" ? t.holdingPeriod : null,
  };
}

function fromRow(r: TradeRow): Trade {
  return {
    id: r.id,
    symbol: r.symbol,
    exchange: r.exchange,
    tradeType: r.trade_type,
    buyDate: new Date(r.buy_date),
    sellDate: r.sell_date ? new Date(r.sell_date) : null,
    buyPrice: r.buy_price,
    sellPrice: r.sell_price,
    quantity: r.quantity,
    brokerage: r.brokerage,
    holdingPeriod: r.holding_period ?? undefined,
  };
}

export async function listTrades(userId: string): Promise<Trade[]> {
  const { data, error } = await supabase
    .from("trades")
    .select("*")
    .eq("user_id", userId)
    .order("sell_date", { ascending: true, nullsFirst: false });

  if (error) throw error;
  return (data as TradeRow[]).map(fromRow);
}

export async function upsertTrades(userId: string, trades: Trade[]): Promise<void> {
  if (trades.length === 0) return;
  const rows = trades.map((t) => toRow(userId, t));
  const { error } = await supabase.from("trades").upsert(rows, { onConflict: "id" });
  if (error) throw error;
}

export async function deleteAllTrades(userId: string): Promise<void> {
  const { error } = await supabase.from("trades").delete().eq("user_id", userId);
  if (error) throw error;
}

