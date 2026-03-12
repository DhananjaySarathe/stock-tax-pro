import { supabase } from "@/lib/supabaseClient";
import type { CarryForwardLoss } from "@/lib/types";

export type CarryForwardLossRow = {
  id: string;
  user_id: string;
  fy: string;
  stcl: number;
  ltcl: number;
  speculative_loss: number;
  non_speculative_loss: number;
  expiry_fy: string;
  created_at: string;
  updated_at: string;
};

function fromRow(r: CarryForwardLossRow): CarryForwardLoss {
  return {
    fy: r.fy,
    stcl: r.stcl,
    ltcl: r.ltcl,
    speculativeLoss: r.speculative_loss,
    nonSpeculativeLoss: r.non_speculative_loss,
    expiryFY: r.expiry_fy,
  };
}

function toRow(userId: string, loss: CarryForwardLoss) {
  return {
    user_id: userId,
    fy: loss.fy,
    stcl: loss.stcl,
    ltcl: loss.ltcl,
    speculative_loss: loss.speculativeLoss,
    non_speculative_loss: loss.nonSpeculativeLoss,
    expiry_fy: loss.expiryFY,
  };
}

export async function listCarryForwardLosses(userId: string): Promise<CarryForwardLoss[]> {
  const { data, error } = await supabase
    .from("carry_forward_losses")
    .select("*")
    .eq("user_id", userId)
    .order("fy", { ascending: true });
  if (error) throw error;
  return (data as CarryForwardLossRow[]).map(fromRow);
}

export async function replaceCarryForwardLosses(
  userId: string,
  losses: CarryForwardLoss[]
): Promise<void> {
  const { error: delErr } = await supabase
    .from("carry_forward_losses")
    .delete()
    .eq("user_id", userId);
  if (delErr) throw delErr;

  if (losses.length === 0) return;
  const rows = losses.map((l) => toRow(userId, l));
  const { error } = await supabase.from("carry_forward_losses").insert(rows);
  if (error) throw error;
}

