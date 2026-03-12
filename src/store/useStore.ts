import { create } from 'zustand';
import { Trade, Holding, CarryForwardLoss, TaxSummary, SimulationState, PnLSummary } from '@/lib/types';
import { computeFullTax, simulateSale, applyCarryForwardLosses } from '@/lib/taxEngine';

const emptyTax: TaxSummary = {
  stcgGains: 0, stcgLosses: 0, stcgTax: 0,
  ltcgGains: 0, ltcgLosses: 0, ltcgExemptionUsed: 0, ltcgTax: 0,
  intradayIncome: 0, fnoIncome: 0,
  totalTaxLiability: 0, effectiveTaxRate: 0,
};

interface StoreState {
  trades: Trade[];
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
    const tax = computeFullTax(trades);
    set({ trades, computedTax: tax, simulatedTax: tax });
  },
  setHoldings: (holdings) => set({ holdings }),
  setCarryForwardLosses: (losses) => {
    const state = get();
    const taxWithCF = applyCarryForwardLosses(state.computedTax, losses);
    set({ carryForwardLosses: losses, computedTax: taxWithCF, simulatedTax: taxWithCF });
  },
  setSelectedFY: (fy) => set({ selectedFY: fy }),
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
    const tax = computeFullTax(trades);
    const taxWithCF = losses.length > 0 ? applyCarryForwardLosses(tax, losses) : tax;
    set({
      trades, holdings, carryForwardLosses: losses,
      computedTax: taxWithCF, simulatedTax: taxWithCF,
      simulationState: {},
    });
  },
  setPnlSummary: (pnl) => set({ pnlSummary: pnl }),
}));
