import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { Trade, Holding, CarryForwardLoss, TaxSummary, SimulationState, PnLSummary } from '@/lib/types';
import { computeFullTax, simulateSale, applyCarryForwardLosses } from '@/lib/taxEngine';
import { BrokerType } from '@/lib/brokerTypes';

// ─── Constants ───────────────────────────────────────────────────────────────

const emptyTax: TaxSummary = {
  stcgGains: 0, stcgLosses: 0, stcgTax: 0,
  ltcgGains: 0, ltcgLosses: 0, ltcgExemptionUsed: 0, ltcgTax: 0,
  intradayIncome: 0, fnoIncome: 0,
  totalTaxLiability: 0, effectiveTaxRate: 0,
};

// ─── Date-aware storage ───────────────────────────────────────────────────────
// JSON.stringify turns Date → ISO string. This reviver restores them back to Date
// objects so date comparisons in filterTradesByFY() work after rehydration.

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/;

const dateAwareStorage = createJSONStorage(() => localStorage, {
  reviver: (_key: string, value: unknown): unknown => {
    if (typeof value === 'string' && ISO_DATE_RE.test(value)) {
      return new Date(value);
    }
    return value;
  },
});

// ─── Helpers ─────────────────────────────────────────────────────────────────

export function getFYDateRange(fy: string): { start: Date; end: Date } {
  const parts = fy.split('-');
  const startYear = Number.parseInt(parts[0].length === 2 ? '20' + parts[0] : parts[0]);
  const endYear = startYear + 1;
  return {
    start: new Date(startYear, 3, 1),                    // April 1
    end: new Date(endYear, 2, 31, 23, 59, 59, 999),      // March 31
  };
}

function filterTradesByFY(trades: Trade[], fy: string): Trade[] {
  const { start, end } = getFYDateRange(fy);
  return trades.filter(t => {
    if (!t.sellDate) return false;
    // Guard: dates may survive as ISO strings even with reviver on nested objects
    const d = t.sellDate instanceof Date ? t.sellDate : new Date(t.sellDate as unknown as string);
    return d >= start && d <= end;
  });
}

function recomputeTax(
  allTrades: Trade[],
  fy: string,
  losses: CarryForwardLoss[],
): { filteredTrades: Trade[]; computedTax: TaxSummary } {
  const filteredTrades = filterTradesByFY(allTrades, fy);
  const tax = computeFullTax(filteredTrades);
  const taxWithCF = losses.length > 0 ? applyCarryForwardLosses(tax, losses) : tax;
  return { filteredTrades, computedTax: taxWithCF };
}

// ─── Broker data type ────────────────────────────────────────────────────

export interface BrokerDataEntry {
  broker: BrokerType;
  pnl: PnLSummary | null;
  holdings: Holding[];
  trades: Trade[];
  pnlFileName: string;
  holdingsFileName: string;
}

// ─── Store interface ──────────────────────────────────────────────────────────

interface StoreState {
  allTrades: Trade[];           // all FYs — never filtered
  trades: Trade[];              // filtered to selectedFY — use this in UI
  holdings: Holding[];
  carryForwardLosses: CarryForwardLoss[];
  selectedFY: string;
  salaryIncome: number | null;
  simulationState: SimulationState;
  computedTax: TaxSummary;
  simulatedTax: TaxSummary;
  pnlSummary: PnLSummary | null;

  // Multi-broker support
  brokerData: Record<string, BrokerDataEntry>;

  setTrades: (trades: Trade[]) => void;
  setHoldings: (holdings: Holding[]) => void;
  setCarryForwardLosses: (losses: CarryForwardLoss[]) => void;
  setSelectedFY: (fy: string) => void;
  setSalaryIncome: (income: number | null) => void;
  setSimulationQty: (symbol: string, qty: number) => void;
  resetSimulation: () => void;
  loadData: (trades: Trade[], holdings: Holding[], losses: CarryForwardLoss[]) => void;
  setPnlSummary: (pnl: PnLSummary) => void;
  clearData: () => void;
  aiInsightsCache: Record<string, object>;
  setAiInsightsCache: (key: string, data: object) => void;
  isDemoData: boolean;
  setIsDemoData: (v: boolean) => void;

  // Multi-broker actions
  setBrokerData: (brokerId: string, data: BrokerDataEntry) => void;
  removeBrokerData: (brokerId: string) => void;
  rebuildFromBrokers: () => void;
}

// ─── Store ────────────────────────────────────────────────────────────────────

export const useStore = create<StoreState>()(
  persist(
    (set, get) => ({
      // Initial state — overwritten by rehydration when data exists in localStorage
      allTrades: [],
      trades: [],
      holdings: [],
      carryForwardLosses: [],
      selectedFY: '2024-25',
      salaryIncome: null,
      simulationState: {},
      computedTax: emptyTax,
      simulatedTax: emptyTax,
      pnlSummary: null,
      aiInsightsCache: {},
      isDemoData: false,
      brokerData: {},

      setTrades: (trades) => {
        const { selectedFY, carryForwardLosses } = get();
        const { filteredTrades, computedTax } = recomputeTax(trades, selectedFY, carryForwardLosses);
        set({ allTrades: trades, trades: filteredTrades, computedTax, simulatedTax: computedTax });
      },

      setHoldings: (holdings) => set({ holdings }),

      setCarryForwardLosses: (losses) => {
        const { allTrades, selectedFY } = get();
        const { computedTax } = recomputeTax(allTrades, selectedFY, losses);
        set({ carryForwardLosses: losses, computedTax, simulatedTax: computedTax });
      },

      setSelectedFY: (fy) => {
        const { allTrades, carryForwardLosses } = get();
        const { filteredTrades, computedTax } = recomputeTax(allTrades, fy, carryForwardLosses);
        set({ selectedFY: fy, trades: filteredTrades, computedTax, simulatedTax: computedTax, simulationState: {} });
      },

      setSalaryIncome: (income) => set({ salaryIncome: income }),

      setSimulationQty: (symbol, qty) => {
        const { holdings, simulationState, computedTax } = get();
        const newSim = { ...simulationState, [symbol]: qty };
        const simTax = simulateSale(holdings, newSim, computedTax);
        set({ simulationState: newSim, simulatedTax: simTax });
      },

      resetSimulation: () => {
        const { computedTax } = get();
        set({ simulationState: {}, simulatedTax: computedTax });
      },

      loadData: (trades, holdings, losses) => {
        const { selectedFY } = get();
        const { filteredTrades, computedTax } = recomputeTax(trades, selectedFY, losses);
        set({
          allTrades: trades,
          trades: filteredTrades,
          holdings,
          carryForwardLosses: losses,
          computedTax,
          simulatedTax: computedTax,
          simulationState: {},
        });
      },

      setPnlSummary: (pnl) => set({ pnlSummary: pnl }),

      setAiInsightsCache: (key, data) =>
        set(s => ({ aiInsightsCache: { ...s.aiInsightsCache, [key]: data } })),

      setIsDemoData: (v) => set({ isDemoData: v }),

      setBrokerData: (brokerId, data) =>
        set(s => ({ brokerData: { ...s.brokerData, [brokerId]: data } })),

      removeBrokerData: (brokerId) =>
        set(s => {
          const next = { ...s.brokerData };
          delete next[brokerId];
          return { brokerData: next };
        }),

      rebuildFromBrokers: () => {
        const { brokerData, selectedFY, carryForwardLosses } = get();
        const entries = Object.values(brokerData);
        if (entries.length === 0) {
          set({
            allTrades: [],
            trades: [],
            holdings: [],
            computedTax: emptyTax,
            simulatedTax: emptyTax,
            simulationState: {},
            pnlSummary: null,
          });
          return;
        }

        const allTrades: Trade[] = [];
        const holdingsMap = new Map<string, Holding>();
        const allDelivery: PnLSummary['deliveryTrades'] = [];
        const allIntraday: PnLSummary['intradayTrades'] = [];
        const allDerivative: PnLSummary['derivativeTrades'] = [];
        let totalGrossPnl = 0, totalNetPnl = 0, intradayNetPnl = 0;
        let shortTermNetPnl = 0, longTermNetPnl = 0, derivativeNetPnl = 0;
        let totalBrokerage = 0, totalSTT = 0;

        for (const entry of entries) {
          allTrades.push(...entry.trades);
          for (const h of entry.holdings) {
            const key = h.isin || h.symbol;
            const existing = holdingsMap.get(key);
            if (existing) {
              const totalQty = existing.quantity + h.quantity;
              const weightedAvg = totalQty > 0
                ? (existing.avgBuyPrice * existing.quantity + h.avgBuyPrice * h.quantity) / totalQty
                : 0;
              holdingsMap.set(key, {
                ...existing,
                quantity: totalQty,
                avgBuyPrice: weightedAvg,
                currentPrice: h.currentPrice || existing.currentPrice,
                unrealizedPnL: existing.unrealizedPnL + h.unrealizedPnL,
              });
            } else {
              holdingsMap.set(key, { ...h });
            }
          }
          if (entry.pnl) {
            totalGrossPnl += entry.pnl.totalGrossPnl;
            totalNetPnl += entry.pnl.totalNetPnl;
            intradayNetPnl += entry.pnl.intradayNetPnl;
            shortTermNetPnl += entry.pnl.shortTermNetPnl;
            longTermNetPnl += entry.pnl.longTermNetPnl;
            derivativeNetPnl += entry.pnl.derivativeNetPnl;
            totalBrokerage += entry.pnl.totalBrokerage;
            totalSTT += entry.pnl.totalSTT;
            allDelivery.push(...entry.pnl.deliveryTrades);
            allIntraday.push(...entry.pnl.intradayTrades);
            allDerivative.push(...entry.pnl.derivativeTrades);
          }
        }

        const mergedHoldings = Array.from(holdingsMap.values());
        const mergedPnl: PnLSummary = {
          totalGrossPnl, totalNetPnl, intradayNetPnl, shortTermNetPnl,
          longTermNetPnl, totalBrokerage, totalSTT,
          deliveryTrades: allDelivery, intradayTrades: allIntraday,
          derivativeTrades: allDerivative, derivativeNetPnl,
          openHoldings: mergedHoldings,
        };

        const { filteredTrades, computedTax } = recomputeTax(allTrades, selectedFY, carryForwardLosses);
        set({
          allTrades,
          trades: filteredTrades,
          holdings: mergedHoldings,
          computedTax,
          simulatedTax: computedTax,
          simulationState: {},
          pnlSummary: mergedPnl,
          isDemoData: false,
        });
      },

      clearData: () => {
        set({
          allTrades: [],
          trades: [],
          holdings: [],
          carryForwardLosses: [],
          selectedFY: '2024-25',
          salaryIncome: null,
          simulationState: {},
          computedTax: emptyTax,
          simulatedTax: emptyTax,
          pnlSummary: null,
          aiInsightsCache: {},
          isDemoData: false,
          brokerData: {},
        });
      },
    }),

    // ── Persist config ────────────────────────────────────────
    {
      name: 'stocktax-pro-data',
      storage: dateAwareStorage,

      // Persist only raw data. Computed/derived fields are reconstructed by onRehydrateStorage.
      partialize: (state) => ({
        allTrades: state.allTrades,
        holdings: state.holdings,
        carryForwardLosses: state.carryForwardLosses,
        selectedFY: state.selectedFY,
        salaryIncome: state.salaryIncome,
        aiInsightsCache: state.aiInsightsCache,
        isDemoData: state.isDemoData,
        brokerData: state.brokerData,
      }),

      // After rehydration: rebuild derived state from the restored raw data
      onRehydrateStorage: () => (state) => {
        if (!state) return;
        const trades = state.allTrades ?? [];
        const fy = state.selectedFY ?? '2024-25';
        const losses = state.carryForwardLosses ?? [];
        if (trades.length > 0) {
          const { filteredTrades, computedTax } = recomputeTax(trades, fy, losses);
          state.trades = filteredTrades;
          state.computedTax = computedTax;
          state.simulatedTax = computedTax;
        }
      },
    },
  ),
);
