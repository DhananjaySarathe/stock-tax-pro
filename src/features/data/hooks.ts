import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/auth/AuthProvider";
import { queryKeys } from "@/features/data/queryKeys";
import { deleteAllTrades, listTrades, upsertTrades } from "@/features/data/tradeApi";
import {
  listCarryForwardLosses,
  replaceCarryForwardLosses,
} from "@/features/data/carryForwardApi";
import type { CarryForwardLoss, Trade } from "@/lib/types";

export function useTradesQuery() {
  const { user } = useAuth();
  return useQuery({
    queryKey: user ? queryKeys.trades(user.id) : ["trades", "anon"],
    queryFn: () => listTrades(user!.id),
    enabled: !!user,
  });
}

export function useUpsertTradesMutation() {
  const { user } = useAuth();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: (trades: Trade[]) => upsertTrades(user!.id, trades),
    onSuccess: async () => {
      if (!user) return;
      await qc.invalidateQueries({ queryKey: queryKeys.trades(user.id) });
    },
  });
}

export function useDeleteAllTradesMutation() {
  const { user } = useAuth();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: () => deleteAllTrades(user!.id),
    onSuccess: async () => {
      if (!user) return;
      await qc.invalidateQueries({ queryKey: queryKeys.trades(user.id) });
    },
  });
}

export function useCarryForwardLossesQuery() {
  const { user } = useAuth();
  return useQuery({
    queryKey: user ? queryKeys.carryForwardLosses(user.id) : ["carryForwardLosses", "anon"],
    queryFn: () => listCarryForwardLosses(user!.id),
    enabled: !!user,
  });
}

export function useReplaceCarryForwardLossesMutation() {
  const { user } = useAuth();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: (losses: CarryForwardLoss[]) => replaceCarryForwardLosses(user!.id, losses),
    onSuccess: async () => {
      if (!user) return;
      await qc.invalidateQueries({ queryKey: queryKeys.carryForwardLosses(user.id) });
    },
  });
}

