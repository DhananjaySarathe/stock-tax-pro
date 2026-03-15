import { create } from 'zustand';
import { persist } from 'zustand/middleware';

// ─── Types ───────────────────────────────────────────────────────────────

export interface SimulatedTrade {
  id: string;
  symbol: string;
  action: 'BUY' | 'SELL';
  qty: number;
  price: number;
  avgBuyPrice: number;
  holdingPeriod: number;
  category: 'STCG' | 'LTCG' | 'NEW';
  taxImpact: number;
}

export interface OtherIncome {
  salary: number;
  business: number;
  rental: number;
  other: number;
}

export interface AdvanceTaxPaid {
  q1: number;
  q2: number;
  q3: number;
  q4: number;
}

// ─── Slab calculation ────────────────────────────────────────────────────

const SLABS = [
  { limit: 300000, rate: 0 },
  { limit: 700000, rate: 0.05 },
  { limit: 1000000, rate: 0.10 },
  { limit: 1200000, rate: 0.15 },
  { limit: 1500000, rate: 0.20 },
  { limit: Infinity, rate: 0.30 },
];

export function getSlabRate(totalIncome: number): number {
  let remaining = totalIncome;
  let prevLimit = 0;
  for (const slab of SLABS) {
    if (remaining <= 0) break;
    const slabWidth = slab.limit - prevLimit;
    if (remaining <= slabWidth) return slab.rate;
    remaining -= slabWidth;
    prevLimit = slab.limit;
  }
  return 0.30;
}

export function getSlabTax(totalIncome: number): number {
  let remaining = totalIncome;
  let tax = 0;
  let prevLimit = 0;
  for (const slab of SLABS) {
    if (remaining <= 0) break;
    const slabWidth = slab.limit - prevLimit;
    const taxableInSlab = Math.min(remaining, slabWidth);
    tax += taxableInSlab * slab.rate;
    remaining -= taxableInSlab;
    prevLimit = slab.limit;
  }
  return tax;
}

export function getSlabLabel(totalIncome: number): string {
  if (totalIncome <= 300000) return '0%';
  if (totalIncome <= 700000) return '5%';
  if (totalIncome <= 1000000) return '10%';
  if (totalIncome <= 1200000) return '15%';
  if (totalIncome <= 1500000) return '20%';
  return '30%';
}

// ─── Store ───────────────────────────────────────────────────────────────

interface SimulationStoreState {
  simulatedTrades: SimulatedTrade[];
  otherIncome: OtherIncome;
  advanceTaxPaid: AdvanceTaxPaid;
  taxBudget: number;

  addSimulatedTrade: (trade: Omit<SimulatedTrade, 'id'>) => void;
  removeSimulatedTrade: (id: string) => void;
  clearSimulatedTrades: () => void;
  setOtherIncome: (income: Partial<OtherIncome>) => void;
  setAdvanceTaxPaid: (paid: Partial<AdvanceTaxPaid>) => void;
  setTaxBudget: (budget: number) => void;
}

export const useSimulationStore = create<SimulationStoreState>()(
  persist(
    (set) => ({
      simulatedTrades: [],
      otherIncome: { salary: 0, business: 0, rental: 0, other: 0 },
      advanceTaxPaid: { q1: 0, q2: 0, q3: 0, q4: 0 },
      taxBudget: 0,

      addSimulatedTrade: (trade) =>
        set((s) => ({
          simulatedTrades: [...s.simulatedTrades, { ...trade, id: crypto.randomUUID() }],
        })),

      removeSimulatedTrade: (id) =>
        set((s) => ({
          simulatedTrades: s.simulatedTrades.filter((t) => t.id !== id),
        })),

      clearSimulatedTrades: () => set({ simulatedTrades: [] }),

      setOtherIncome: (income) =>
        set((s) => ({ otherIncome: { ...s.otherIncome, ...income } })),

      setAdvanceTaxPaid: (paid) =>
        set((s) => ({ advanceTaxPaid: { ...s.advanceTaxPaid, ...paid } })),

      setTaxBudget: (budget) => set({ taxBudget: budget }),
    }),
    { name: 'stocktax-simulation' },
  ),
);
