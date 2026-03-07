import { useStore } from '@/store/useStore';
import { GlowCard } from '@/components/GlowCard';
import { CountUpNumber } from '@/components/CountUpNumber';
import { HarvestSlider } from '@/components/HarvestSlider';
import { SectionHeader } from '@/components/SectionHeader';
import { useState, useMemo } from 'react';
import { Download } from 'lucide-react';

export default function Harvesting() {
  const { holdings, computedTax, simulatedTax, simulationState } = useStore();
  const [filter, setFilter] = useState<'all' | 'loss' | 'gain' | 'stcg' | 'ltcg'>('all');

  const saving = computedTax.totalTaxLiability - simulatedTax.totalTaxLiability;

  const maxPossibleSaving = useMemo(() => {
    // Rough estimate: all loss positions sold at current prices
    const lossHoldings = holdings.filter(h => h.unrealizedPnL < 0);
    const totalLoss = lossHoldings.reduce((s, h) => s + Math.abs(h.unrealizedPnL), 0);
    return Math.round(totalLoss * 0.2); // approximate
  }, [holdings]);

  const filteredHoldings = useMemo(() => {
    let h = [...holdings];
    switch (filter) {
      case 'loss': h = h.filter(x => x.unrealizedPnL < 0); break;
      case 'gain': h = h.filter(x => x.unrealizedPnL >= 0); break;
      case 'stcg': h = h.filter(x => x.category === 'STCG'); break;
      case 'ltcg': h = h.filter(x => x.category === 'LTCG'); break;
    }
    // Sort: loss positions first, by saving potential
    return h.sort((a, b) => a.unrealizedPnL - b.unrealizedPnL);
  }, [holdings, filter]);

  const totalSimQty = Object.values(simulationState).reduce((s, v) => s + v, 0);

  // Estimate brokerage
  const estimatedBrokerage = Math.round(totalSimQty * 15); // rough estimate

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <SectionHeader
          title="Tax Loss Harvesting"
          subtitle="Drag sliders to simulate selling positions. Watch your tax liability change in real time."
          badge="✦ Smart Simulator"
          badgeColor="bg-secondary/15 text-secondary"
        />
        <div className="text-right">
          <div className="text-xs text-muted-foreground uppercase tracking-wider">Potential Savings</div>
          <CountUpNumber target={maxPossibleSaving} className="text-2xl font-bold text-primary" />
        </div>
      </div>

      <div className="flex flex-col lg:flex-row gap-6">
        {/* Left Panel - Holdings */}
        <div className="lg:w-[55%] space-y-4">
          {/* Filters */}
          <div className="flex flex-wrap gap-2">
            {(['all', 'loss', 'gain', 'stcg', 'ltcg'] as const).map(f => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
                  filter === f ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground hover:bg-muted/80'
                }`}
              >
                {f === 'all' ? 'All' : f === 'loss' ? 'Loss Positions' : f === 'gain' ? 'Gain Positions' : f.toUpperCase()}
              </button>
            ))}
          </div>

          {/* Holdings list */}
          <div className="space-y-3 max-h-[calc(100vh-300px)] overflow-y-auto pr-2">
            {filteredHoldings.map(h => (
              <HarvestSlider key={h.symbol} holding={h} />
            ))}
          </div>
        </div>

        {/* Right Panel - Live Impact */}
        <div className="lg:w-[45%] space-y-4 lg:sticky lg:top-20 lg:self-start">
          {/* Main savings card */}
          <GlowCard color={saving > 0 ? 'teal' : undefined} className="space-y-4">
            <div>
              <div className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Current Tax Liability</div>
              <div className={`text-2xl font-mono font-bold ${saving > 0 ? 'line-through text-muted-foreground' : 'text-foreground'}`}>
                ₹{computedTax.totalTaxLiability.toLocaleString('en-IN')}
              </div>
            </div>

            {saving > 0 && (
              <>
                <div>
                  <div className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Simulated Tax</div>
                  <div className="text-3xl font-mono font-bold text-primary">
                    ₹{simulatedTax.totalTaxLiability.toLocaleString('en-IN')}
                  </div>
                </div>

                <div className="pt-3 border-t border-border">
                  <div className="text-xs text-muted-foreground uppercase tracking-wider mb-1">You Save</div>
                  <div className="text-3xl font-mono font-bold text-primary animate-scale-pulse" key={saving}>
                    ₹{Math.round(saving).toLocaleString('en-IN')}
                  </div>
                </div>
              </>
            )}

            {saving === 0 && (
              <p className="text-sm text-muted-foreground">Drag the sliders on loss positions to see potential tax savings.</p>
            )}
          </GlowCard>

          {/* Offset visualizer */}
          {saving > 0 && (
            <div className="card-finance p-4 space-y-3">
              <h4 className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Offset Visualizer</h4>
              <div>
                <div className="flex justify-between text-xs text-muted-foreground mb-1">
                  <span>Gains Being Offset</span>
                  <span className="font-mono">₹{Math.round(saving / 0.2).toLocaleString('en-IN')}</span>
                </div>
                <div className="w-full h-3 bg-muted rounded-full overflow-hidden">
                  <div
                    className="h-full bg-primary rounded-full transition-all duration-200"
                    style={{ width: `${Math.min(100, (saving / computedTax.totalTaxLiability) * 100 * 5)}%` }}
                  />
                </div>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-muted-foreground">Remaining Taxable</span>
                <span className="font-mono text-foreground">₹{simulatedTax.totalTaxLiability.toLocaleString('en-IN')}</span>
              </div>
            </div>
          )}

          {/* Cost reality */}
          {saving > 0 && (
            <div className="card-finance p-4 space-y-2">
              <h4 className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Net Saving After Exit Costs</h4>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Gross Tax Saving</span>
                <span className="font-mono text-primary">₹{Math.round(saving).toLocaleString('en-IN')}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Est. Brokerage + STT</span>
                <span className="font-mono text-destructive">-₹{estimatedBrokerage.toLocaleString('en-IN')}</span>
              </div>
              <div className="flex justify-between text-sm font-semibold pt-2 border-t border-border">
                <span className="text-foreground">Net Real Saving</span>
                <span className="font-mono text-primary">₹{(Math.round(saving) - estimatedBrokerage).toLocaleString('en-IN')}</span>
              </div>
            </div>
          )}

          {/* Export */}
          <button className="w-full bg-primary text-primary-foreground py-3 rounded-xl font-medium flex items-center justify-center gap-2 hover:opacity-90 transition-opacity">
            <Download className="w-4 h-4" />
            Download Harvest Plan PDF
          </button>
        </div>
      </div>
    </div>
  );
}
