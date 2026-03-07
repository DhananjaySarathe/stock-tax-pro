import { useStore } from '@/store/useStore';
import { SectionHeader } from '@/components/SectionHeader';
import { GlowCard } from '@/components/GlowCard';
import { CountUpNumber } from '@/components/CountUpNumber';
import { useState } from 'react';

export default function Simulation() {
  const { computedTax, simulatedTax, salaryIncome, setSalaryIncome } = useStore();
  const [showSalary, setShowSalary] = useState(false);
  const saving = computedTax.totalTaxLiability - simulatedTax.totalTaxLiability;

  return (
    <div className="space-y-6 animate-fade-in">
      <SectionHeader title="Tax Simulation" subtitle="Project your year-end tax and explore what-if scenarios" />

      {/* Year-end projection */}
      <GlowCard color="teal" className="text-center py-8">
        <div className="text-sm text-muted-foreground mb-3">If you make no more trades before March 31st, your final tax will be:</div>
        <CountUpNumber target={computedTax.totalTaxLiability} className="text-4xl font-bold text-primary" />
        <div className="mt-4 grid grid-cols-2 md:grid-cols-4 gap-4 max-w-lg mx-auto">
          <div>
            <div className="text-[10px] text-muted-foreground">STCG</div>
            <div className="font-mono text-sm text-foreground">₹{Math.round(computedTax.stcgTax).toLocaleString('en-IN')}</div>
          </div>
          <div>
            <div className="text-[10px] text-muted-foreground">LTCG</div>
            <div className="font-mono text-sm text-foreground">₹{Math.round(computedTax.ltcgTax).toLocaleString('en-IN')}</div>
          </div>
          <div>
            <div className="text-[10px] text-muted-foreground">Intraday</div>
            <div className="font-mono text-sm text-foreground">₹{Math.round(Math.max(0, computedTax.intradayIncome * 0.3)).toLocaleString('en-IN')}</div>
          </div>
          <div>
            <div className="text-[10px] text-muted-foreground">F&O</div>
            <div className="font-mono text-sm text-foreground">₹{Math.round(Math.max(0, computedTax.fnoIncome * 0.3)).toLocaleString('en-IN')}</div>
          </div>
        </div>
      </GlowCard>

      {/* Salary toggle */}
      <div className="card-finance p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-medium text-foreground">Add Other Income for Accurate Slab Rate</h3>
            <p className="text-xs text-muted-foreground">Intraday and F&O income is taxed at your income slab rate</p>
          </div>
          <button
            onClick={() => setShowSalary(!showSalary)}
            className={`w-11 h-6 rounded-full transition-colors ${showSalary ? 'bg-primary' : 'bg-muted'} relative`}
          >
            <span className={`absolute top-0.5 w-5 h-5 rounded-full bg-foreground transition-transform ${showSalary ? 'left-[22px]' : 'left-0.5'}`} />
          </button>
        </div>

        {showSalary && (
          <div className="space-y-3 animate-fade-in">
            <div>
              <label className="text-xs text-muted-foreground">Annual Salary / Other Income</label>
              <input
                type="number"
                value={salaryIncome || ''}
                onChange={e => setSalaryIncome(parseFloat(e.target.value) || null)}
                className="w-full mt-1 bg-muted border border-border rounded-lg px-4 py-2 font-mono text-foreground"
                placeholder="e.g. 1200000"
              />
            </div>
            {salaryIncome && (
              <div className="bg-muted/30 rounded-lg p-3 text-sm">
                <span className="text-muted-foreground">Your effective slab rate: </span>
                <span className="text-primary font-mono font-medium">
                  {salaryIncome > 1500000 ? '30%' : salaryIncome > 1200000 ? '20%' : salaryIncome > 900000 ? '15%' : salaryIncome > 600000 ? '10%' : '5%'}
                </span>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Do nothing vs harvest */}
      <div className="grid md:grid-cols-2 gap-4">
        <div className="card-finance p-5 border-l-4 border-destructive">
          <h3 className="text-sm font-medium text-destructive mb-4">If You Do Nothing</h3>
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">STCG Tax</span>
              <span className="font-mono text-foreground">₹{Math.round(computedTax.stcgTax).toLocaleString('en-IN')}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">LTCG Tax</span>
              <span className="font-mono text-foreground">₹{Math.round(computedTax.ltcgTax).toLocaleString('en-IN')}</span>
            </div>
            <div className="flex justify-between text-sm font-semibold pt-2 border-t border-border">
              <span className="text-foreground">Total</span>
              <span className="font-mono text-destructive">₹{Math.round(computedTax.totalTaxLiability).toLocaleString('en-IN')}</span>
            </div>
          </div>
        </div>

        <div className="card-finance p-5 border-l-4 border-primary">
          <h3 className="text-sm font-medium text-primary mb-4">With Optimal Harvesting</h3>
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">STCG Tax</span>
              <span className="font-mono text-foreground">₹{Math.round(simulatedTax.stcgTax).toLocaleString('en-IN')}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">LTCG Tax</span>
              <span className="font-mono text-foreground">₹{Math.round(simulatedTax.ltcgTax).toLocaleString('en-IN')}</span>
            </div>
            <div className="flex justify-between text-sm font-semibold pt-2 border-t border-border">
              <span className="text-foreground">Total</span>
              <span className="font-mono text-primary">₹{Math.round(simulatedTax.totalTaxLiability).toLocaleString('en-IN')}</span>
            </div>
          </div>
        </div>
      </div>

      {saving > 0 && (
        <div className="text-center text-sm text-primary font-medium py-3">
          You could save ₹{Math.round(saving).toLocaleString('en-IN')} with tax harvesting →
        </div>
      )}
    </div>
  );
}
