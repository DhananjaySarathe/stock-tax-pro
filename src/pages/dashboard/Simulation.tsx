import { useStore } from '@/store/useStore';
import { useSimulationStore, getSlabLabel, getSlabRate } from '@/store/simulationStore';
import { SectionHeader } from '@/components/SectionHeader';
import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BarChart3 } from 'lucide-react';
import CurrentTaxStatus from '@/components/simulation/CurrentTaxStatus';
import IncomeSlabExpander from '@/components/simulation/IncomeSlabExpander';
import ScenarioComparison from '@/components/simulation/ScenarioComparison';
import WhatIfSimulator from '@/components/simulation/WhatIfSimulator';
import AdvanceTaxCalculator from '@/components/simulation/AdvanceTaxCalculator';
import WaitVsSell from '@/components/simulation/WaitVsSell';
import TaxProjectionChart from '@/components/simulation/TaxProjectionChart';
import TaxBudgetTracker from '@/components/simulation/TaxBudgetTracker';

export default function Simulation() {
  const { computedTax, trades, holdings } = useStore();
  const { simulatedTrades, otherIncome } = useSimulationStore();
  const hasData = trades.length > 0;

  // Compute custom scenario tax impact from simulated trades
  const customScenarioTax = useMemo(() => {
    let additionalSTCG = 0;
    let additionalLTCG = 0;
    simulatedTrades.forEach((t) => {
      if (t.action === 'SELL') {
        const pnl = (t.price - t.avgBuyPrice) * t.qty;
        if (t.category === 'STCG' || t.category === 'NEW') additionalSTCG += pnl;
        else additionalLTCG += pnl;
      }
    });

    const totalOtherIncome = otherIncome.salary + otherIncome.business + otherIncome.rental + otherIncome.other;
    const slabRate = totalOtherIncome > 0 ? getSlabRate(totalOtherIncome + Math.max(0, computedTax.intradayIncome) + Math.max(0, computedTax.fnoIncome)) : 0.3;

    const stcgNet = Math.max(0, computedTax.stcgGains - computedTax.stcgLosses + additionalSTCG);
    const ltcgNet = Math.max(0, computedTax.ltcgGains - computedTax.ltcgLosses + additionalLTCG);
    const stcgTax = stcgNet * 0.2;
    const ltcgTax = Math.max(0, ltcgNet - 125000) * 0.125;
    const intradayTax = Math.max(0, computedTax.intradayIncome) * slabRate;
    const fnoTax = Math.max(0, computedTax.fnoIncome) * slabRate;

    return {
      stcgTax: Math.round(stcgTax),
      ltcgTax: Math.round(ltcgTax),
      intradayTax: Math.round(intradayTax),
      fnoTax: Math.round(fnoTax),
      totalTaxLiability: Math.round(stcgTax + ltcgTax + intradayTax + fnoTax),
    };
  }, [computedTax, simulatedTrades, otherIncome]);

  if (!hasData) {
    return (
      <div className="space-y-6 animate-fade-in">
        <SectionHeader title="Tax Simulation" subtitle="Project your year-end tax and explore what-if scenarios" />
        <div className="card-finance p-12 text-center space-y-4">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-primary/20 bg-primary/10">
            <BarChart3 className="h-7 w-7 text-primary" />
          </div>
          <h3 className="text-lg font-semibold text-foreground">Upload your P&L to see projections</h3>
          <p className="text-sm text-muted-foreground max-w-md mx-auto">
            Upload your Tax P&L and Portfolio files to unlock powerful tax simulation, what-if analysis, and year-end planning tools.
          </p>
          <Link to="/upload" className="inline-flex items-center gap-2 mt-2 px-6 py-2 bg-primary text-primary-foreground rounded-lg font-medium text-sm hover:bg-primary/90 transition-colors">
            Upload Files <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-fade-in">
      <SectionHeader
        title="Tax Simulation"
        subtitle="Project your year-end tax and explore what-if scenarios"
        badge={`FY ${useStore.getState().selectedFY}`}
      />

      {/* Section 1 */}
      <CurrentTaxStatus />

      {/* Section 2 */}
      <IncomeSlabExpander />

      {/* Section 3 */}
      <ScenarioComparison customScenarioTax={customScenarioTax} />

      {/* Section 4 */}
      <WhatIfSimulator />

      {/* Section 5 */}
      <AdvanceTaxCalculator />

      {/* Section 6 */}
      <WaitVsSell />

      {/* Section 7 */}
      <TaxProjectionChart />

      {/* Section 8 */}
      <TaxBudgetTracker />
    </div>
  );
}
