import { create } from 'zustand';
import { Trade, Holding, CarryForwardLoss, TaxSummary, SimulationState, PnLSummary } from '@/lib/types';
import { computeFullTax, simulateSale, applyCarryForwardLosses } from '@/lib/taxEngine';

const emptyTax: TaxSummary = {
  stcgGains: 0, stcgLosses: 0, stcgTax: 0,
  ltcgGains: 0, ltcgLosses: 0, ltcgExemptionUsed: 0, ltcgTax: 0,
  intradayIncome: 0, fnoIncome: 0,
  totalTaxLiability: 0, effectiveTaxRate: 0,
};

/**
 * Get the start and end dates for a given FY string like "2024-25"
 */
export function getFYDateRange(fy: string): { start: Date; end: Date } {
  const parts = fy.split('-');
  const startYear = parseInt(parts[0].length === 2 ? '20' + parts[0] : parts[0]);
  const endYear = startYear + 1;
  return {
    start: new Date(startYear, 3, 1),  // April 1
    end: new Date(endYear, 2, 31, 23, 59, 59, 999),  // March 31
  };
}

/**
 * Filter trades to only those whose sell date falls within the given FY.
 * Unsold trades (sellDate === null) are excluded from realized calculations.
 */
function filterTradesByFY(trades: Trade[], fy: string): Trade[] {
  const { start, end } = getFYDateRange(fy);
  return trades.filter(t => {
    if (!t.sellDate) return false;
    return t.sellDate >= start && t.sellDate <= end;
  });
}

function recomputeTax(allTrades: Trade[], fy: string, losses: CarryForwardLoss[]): { filteredTrades: Trade[]; computedTax: TaxSummary } {
  const filteredTrades = filterTradesByFY(allTrades, fy);
  const tax = computeFullTax(filteredTrades);
  const taxWithCF = losses.length > 0 ? applyCarryForwardLosses(tax, losses) : tax;
  return { filteredTrades, computedTax: taxWithCF };
}

interface StoreState {
  allTrades: Trade[]; // unfiltered, all FYs
  trades: Trade[]; // filtered by selectedFY (use this in UI)
  holdings: Holding[];
  carryForwardLosses: CarryForwardLoss[];
  selectedFY: string;
  salaryIncome: number | null;
  simulationState: SimulationState;
  computedTax: TaxSummary;
  simulatedTax: TaxSummary;
  pnlSummary: PnLSummary | null;
  setTrades: (trades: Trade[]) => void;
  setHoldings: (holdings: Holding[]) => void;
  setCarryForwardLosses: (losses: CarryForwardLoss[]) => void;
  setSelectedFY: (fy: string) => void;
  setSalaryIncome: (income: number | null) => void;
  setSimulationQty: (symbol: string, qty: number) => void;
  resetSimulation: () => void;
  loadData: (trades: Trade[], holdings: Holding[], losses: CarryForwardLoss[]) => void;
  setPnlSummary: (pnl: PnLSummary) => void;
}

export const useStore = create<StoreState>((set, get) => ({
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

  setTrades: (trades) => {
    const state = get();
    const { filteredTrades, computedTax } = recomputeTax(trades, state.selectedFY, state.carryForwardLosses);
    set({ allTrades: trades, trades: filteredTrades, computedTax, simulatedTax: computedTax });
  },
  setHoldings: (holdings) => set({ holdings }),
  setCarryForwardLosses: (losses) => {
    const state = get();
    const { computedTax } = recomputeTax(state.allTrades, state.selectedFY, losses);
    set({ carryForwardLosses: losses, computedTax, simulatedTax: computedTax });
  },
  setSelectedFY: (fy) => {
    const state = get();
    const { filteredTrades, computedTax } = recomputeTax(state.allTrades, fy, state.carryForwardLosses);
    set({ selectedFY: fy, trades: filteredTrades, computedTax, simulatedTax: computedTax, simulationState: {} });
  },
  setSalaryIncome: (income) => set({ salaryIncome: income }),
  setSimulationQty: (symbol, qty) => {
    const state = get();
    const newSim = { ...state.simulationState, [symbol]: qty };
    const simTax = simulateSale(state.holdings, newSim, state.computedTax);
    set({ simulationState: newSim, simulatedTax: simTax });
  },
  resetSimulation: () => {
    const state = get();
    set({ simulationState: {}, simulatedTax: state.computedTax });
  },
  loadData: (trades, holdings, losses) => {
    const state = get();
    const { filteredTrades, computedTax } = recomputeTax(trades, state.selectedFY, losses);
    set({
      allTrades: trades, trades: filteredTrades, holdings,
      carryForwardLosses: losses,
      computedTax, simulatedTax: computedTax,
      simulationState: {},
    });
  },
  setPnlSummary: (pnl) => set({ pnlSummary: pnl }),
}));
