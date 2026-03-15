import { useStore } from '@/store/useStore';
import { useSimulationStore } from '@/store/simulationStore';
import { useState } from 'react';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';

const fmt = (n: number) => `₹${Math.round(n).toLocaleString('en-IN')}`;

export default function TaxBudgetTracker() {
  const { computedTax } = useStore();
  const { taxBudget, setTaxBudget } = useSimulationStore();
  const [view, setView] = useState<'stcg' | 'ltcg' | 'combined'>('combined');

  const budget = taxBudget || computedTax.totalTaxLiability * 3; // default: 3x current
  const used = computedTax.totalTaxLiability;
  const remaining = Math.max(0, budget - used);
  const pct = budget > 0 ? Math.min(100, (used / budget) * 100) : 0;

  const STCG_RATE = 0.2;
  const LTCG_RATE = 0.125;

  const headroomSTCG = remaining / STCG_RATE;
  const headroomLTCG = remaining / LTCG_RATE;
  const headroomCombined = remaining / ((STCG_RATE + LTCG_RATE) / 2);

  const headroom = view === 'stcg' ? headroomSTCG : view === 'ltcg' ? headroomLTCG : headroomCombined;
  const headroomLabel = view === 'stcg' ? 'STCG' : view === 'ltcg' ? 'LTCG' : 'combined';

  return (
    <div className="card-finance p-5 space-y-4">
      <div>
        <h3 className="text-sm font-semibold text-foreground">Tax Budget Tracker</h3>
        <p className="text-xs text-muted-foreground mt-0.5">
          How much more can you trade before hitting your tax limit?
        </p>
      </div>

      {/* Budget input */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
        <span className="text-sm text-muted-foreground">My tax budget for this year:</span>
        <div className="relative">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">₹</span>
          <input
            type="number"
            value={taxBudget || ''}
            onChange={(e) => setTaxBudget(parseFloat(e.target.value) || 0)}
            placeholder={Math.round(budget).toString()}
            className="bg-muted border border-border rounded-lg pl-7 pr-3 py-2 font-mono text-sm text-foreground w-full sm:w-40"
          />
        </div>
      </div>

      {/* Progress bar */}
      <div className="space-y-2">
        <div className="flex justify-between text-xs text-muted-foreground">
          <span>Tax used: {fmt(used)}</span>
          <span>Budget: {fmt(budget)}</span>
        </div>
        <div className="w-full h-4 bg-muted rounded-full overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-500 ${
              pct >= 90 ? 'bg-destructive' : pct >= 60 ? 'bg-warning' : 'bg-primary'
            }`}
            style={{ width: `${pct}%` }}
          />
        </div>
        <div className="flex justify-between text-sm">
          <span className="text-muted-foreground">
            {Math.round(pct)}% used
          </span>
          <span className="font-mono font-semibold text-foreground">
            {fmt(remaining)} remaining
          </span>
        </div>
      </div>

      {/* Headroom */}
      <Tabs value={view} onValueChange={(v) => setView(v as typeof view)} className="w-full">
        <TabsList className="grid w-full grid-cols-3 h-auto">
          <TabsTrigger value="stcg" className="text-xs py-1.5">STCG Headroom</TabsTrigger>
          <TabsTrigger value="ltcg" className="text-xs py-1.5">LTCG Headroom</TabsTrigger>
          <TabsTrigger value="combined" className="text-xs py-1.5">Combined</TabsTrigger>
        </TabsList>
      </Tabs>

      <div className="bg-muted/30 rounded-lg p-4 text-sm">
        <p className="text-muted-foreground">
          You can book approximately{' '}
          <span className="text-foreground font-mono font-semibold">{fmt(headroom)}</span>
          {' '}more in {headroomLabel} gains before hitting your {fmt(budget)} budget.
        </p>
        <p className="text-xs text-muted-foreground mt-2">
          Calculated as: remaining budget ({fmt(remaining)}) ÷ {view === 'stcg' ? '20%' : view === 'ltcg' ? '12.5%' : '~16.25%'} tax rate
        </p>
      </div>
    </div>
  );
}
