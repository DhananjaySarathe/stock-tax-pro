import { useStore } from '@/store/useStore';
import { SectionHeader } from '@/components/SectionHeader';
import { GlowCard } from '@/components/GlowCard';
import { AlertTriangle, ClipboardList } from 'lucide-react';

export default function CarryForward() {
  const { carryForwardLosses, computedTax } = useStore();

  const totalBenefit = carryForwardLosses.reduce((s, l) => {
    const stcOffset = Math.min(l.stcl, Math.max(0, computedTax.stcgGains - computedTax.stcgLosses));
    const ltcOffset = Math.min(l.ltcl, Math.max(0, computedTax.ltcgGains - computedTax.ltcgLosses));
    return s + stcOffset * 0.2 + ltcOffset * 0.125;
  }, 0);

  if (carryForwardLosses.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] text-center space-y-4 animate-fade-in">
        <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center">
          <ClipboardList className="w-8 h-8 text-primary" />
        </div>
        <h3 className="text-lg font-semibold text-foreground">No carry forward losses</h3>
        <p className="text-sm text-muted-foreground max-w-sm">You can add carry forward losses from the upload screen to see how they offset your current year gains.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <SectionHeader title="Carry Forward Loss Manager" subtitle="Track losses from prior years and their offset against current gains" />

      {/* Timeline */}
      <div className="card-finance p-4">
        <div className="flex items-center justify-center gap-2">
          {carryForwardLosses.map((l, i) => (
            <div key={l.fy} className="flex items-center gap-2">
              <div className="flex flex-col items-center">
                <div className={`w-4 h-4 rounded-full ${l.expiryFY <= '2025-26' ? 'bg-warning-amber animate-pulse' : 'bg-primary'}`} />
                <span className="text-[10px] text-muted-foreground mt-1">FY {l.fy}</span>
              </div>
              {i < carryForwardLosses.length - 1 && <div className="w-12 h-px bg-border" />}
            </div>
          ))}
        </div>
      </div>

      {/* Loss cards */}
      <div className="space-y-4">
        {carryForwardLosses.map(l => {
          const isExpiring = l.expiryFY <= '2026-27';
          return (
            <div key={l.fy} className="card-finance p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-foreground">FY {l.fy}</h3>
                <span className={`text-xs px-2 py-0.5 rounded-full inline-flex items-center gap-1 ${isExpiring ? 'bg-warning-amber/15 text-warning-amber' : 'bg-primary/15 text-primary'}`}>
                  Expires FY {l.expiryFY}
                  {isExpiring && <AlertTriangle className="w-3 h-3" />}
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <div className="text-[10px] text-muted-foreground uppercase">STCL</div>
                  <div className="font-mono text-sm text-foreground">₹{l.stcl.toLocaleString('en-IN')}</div>
                </div>
                <div>
                  <div className="text-[10px] text-muted-foreground uppercase">LTCL</div>
                  <div className="font-mono text-sm text-foreground">₹{l.ltcl.toLocaleString('en-IN')}</div>
                </div>
                <div>
                  <div className="text-[10px] text-muted-foreground uppercase">Speculative</div>
                  <div className="font-mono text-sm text-foreground">₹{l.speculativeLoss.toLocaleString('en-IN')}</div>
                </div>
                <div>
                  <div className="text-[10px] text-muted-foreground uppercase">Non-Spec</div>
                  <div className="font-mono text-sm text-foreground">₹{l.nonSpeculativeLoss.toLocaleString('en-IN')}</div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Total benefit */}
      <GlowCard color="teal" className="text-center">
        <div className="text-sm text-muted-foreground mb-2">Your carry-forward losses are saving you</div>
        <div className="text-3xl font-mono font-bold text-primary">₹{Math.round(totalBenefit).toLocaleString('en-IN')}</div>
        <div className="text-xs text-muted-foreground mt-1">in total tax this year</div>
      </GlowCard>
    </div>
  );
}
