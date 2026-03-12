export const queryKeys = {
  trades: (userId: string) => ["trades", userId] as const,
  carryForwardLosses: (userId: string) => ["carryForwardLosses", userId] as const,
};

