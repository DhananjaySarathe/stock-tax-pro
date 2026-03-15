import { useState } from 'react';
import { useStore } from '@/store/useStore';
import { useSimulationStore, getSlabLabel, getSlabRate } from '@/store/simulationStore';
import { ChevronDown, ChevronUp, Info } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';

const fmt = (n: number) => `₹${Math.round(n).toLocaleString('en-IN')}`;

export default function IncomeSlabExpander() {
  const [expanded, setExpanded] = useState(false);
  const { computedTax } = useStore();
  const { otherIncome, setOtherIncome } = useSimulationStore();

  const totalOther = otherIncome.salary + otherIncome.business + otherIncome.rental + otherIncome.other;
  const tradingIncome = Math.max(0, computedTax.intradayIncome) + Math.max(0, computedTax.fnoIncome);
  const totalIncome = totalOther + tradingIncome;
  const slabLabel = getSlabLabel(totalIncome);
  const slabRate = getSlabRate(totalIncome);

  // Tax impact of adding salary
  const taxWithoutSalary = Math.max(0, computedTax.intradayIncome) * 0.3 + Math.max(0, computedTax.fnoIncome) * 0.3;
  const taxWithSalary = Math.max(0, computedTax.intradayIncome) * slabRate + Math.max(0, computedTax.fnoIncome) * slabRate;
  const taxDiff = taxWithSalary - taxWithoutSalary;

  const fields: { key: keyof typeof otherIncome; label: string; placeholder: string }[] = [
    { key: 'salary', label: 'Salary / Pension Income', placeholder: 'e.g. 1200000' },
    { key: 'business', label: 'Business Income (non-trading)', placeholder: 'e.g. 200000' },
    { key: 'rental', label: 'Rental Income', placeholder: 'e.g. 120000' },
    { key: 'other', label: 'Other Income', placeholder: 'e.g. 50000' },
  ];

  return (
    <div className="card-finance">
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full p-5 flex items-center justify-between text-left"
      >
        <div>
          <h3 className="font-medium text-foreground flex items-center gap-2">
            Add Other Income for Accurate Slab Rate
            <Tooltip>
              <TooltipTrigger asChild>
                <Info className="w-3.5 h-3.5 text-muted-foreground" />
              </TooltipTrigger>
              <TooltipContent className="max-w-xs">
                Intraday and F&O profits are taxed at your income-tax slab rate. Adding your other income helps calculate the correct rate.
              </TooltipContent>
            </Tooltip>
          </h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            Intraday and F&O income is taxed at your income slab rate
          </p>
        </div>
        <div className="flex items-center gap-3">
          {totalOther > 0 && (
            <span className="text-xs bg-primary/10 text-primary px-2 py-1 rounded font-mono">
              {slabLabel} slab
            </span>
          )}
          {expanded ? <ChevronUp className="w-4 h-4 text-muted-foreground" /> : <ChevronDown className="w-4 h-4 text-muted-foreground" />}
        </div>
      </button>

      {expanded && (
        <div className="px-5 pb-5 space-y-4 animate-fade-in border-t border-border pt-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {fields.map((f) => (
              <div key={f.key}>
                <label className="text-xs text-muted-foreground">{f.label}</label>
                <input
                  type="number"
                  value={otherIncome[f.key] || ''}
                  onChange={(e) => setOtherIncome({ [f.key]: parseFloat(e.target.value) || 0 })}
                  className="w-full mt-1 bg-muted border border-border rounded-lg px-4 py-2 font-mono text-foreground text-sm"
                  placeholder={f.placeholder}
                />
              </div>
            ))}
          </div>

          {/* Total and slab info */}
          <div className="bg-muted/30 rounded-lg p-4 space-y-3">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Total other income</span>
              <span className="font-mono font-semibold text-foreground">{fmt(totalOther)}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Trading income (Intraday + F&O)</span>
              <span className="font-mono text-foreground">{fmt(tradingIncome)}</span>
            </div>
            <div className="flex justify-between text-sm font-semibold pt-2 border-t border-border">
              <span className="text-foreground">Total taxable income</span>
              <span className="font-mono text-primary">{fmt(totalIncome)}</span>
            </div>

            {totalOther > 0 && (
              <div className="bg-accent/50 rounded-lg p-3 text-sm">
                <span className="text-muted-foreground">
                  With {fmt(totalOther)} salary + {fmt(tradingIncome)} trading income →{' '}
                </span>
                <span className="text-primary font-mono font-medium">you're in {slabLabel} slab</span>
                {taxDiff !== 0 && (
                  <div className="mt-1 text-xs">
                    <span className={taxDiff > 0 ? 'text-destructive' : 'text-primary'}>
                      {taxDiff > 0 ? 'Adding' : 'Changing'} salary {taxDiff > 0 ? 'increases' : 'reduces'} your trading tax by {fmt(Math.abs(taxDiff))}
                    </span>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Slab table */}
          <div className="text-xs text-muted-foreground space-y-1">
            <div className="font-medium text-foreground mb-2">New Tax Regime FY 2025-26 Slabs</div>
            {[
              ['Up to ₹3L', '0%'],
              ['₹3L – ₹7L', '5%'],
              ['₹7L – ₹10L', '10%'],
              ['₹10L – ₹12L', '15%'],
              ['₹12L – ₹15L', '20%'],
              ['Above ₹15L', '30%'],
            ].map(([range, rate]) => (
              <div key={range} className={`flex justify-between py-1 px-2 rounded ${slabLabel === rate ? 'bg-primary/10 text-primary font-medium' : ''}`}>
                <span>{range}</span>
                <span className="font-mono">{rate}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
