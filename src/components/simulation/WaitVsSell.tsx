import { useStore } from '@/store/useStore';
import { useMemo } from 'react';
import { Clock, CheckCircle2, Lightbulb, Sparkles } from 'lucide-react';

const fmt = (n: number) => `₹${Math.round(n).toLocaleString('en-IN')}`;

export default function WaitVsSell() {
  const { holdings, computedTax } = useStore();

  const gainHoldings = useMemo(() => {
    return holdings
      .filter((h) => h.unrealizedPnL > 0)
      .map((h) => {
        const gain = h.unrealizedPnL;
        const taxNow = h.category === 'STCG' ? gain * 0.2 : Math.max(0, gain - 0) * 0.125; // per-stock
        const daysToLTCG = h.category === 'STCG' ? Math.max(0, 365 - h.holdingPeriod) : 0;

        // If wait → LTCG: check if within exemption
        const ltcgExemptionRemaining = 125000 - computedTax.ltcgExemptionUsed;
        let taxIfWait = taxNow;
        if (h.category === 'STCG') {
          // After waiting it becomes LTCG
          if (gain <= ltcgExemptionRemaining) {
            taxIfWait = 0; // Covered by exemption
          } else {
            taxIfWait = Math.max(0, gain - ltcgExemptionRemaining) * 0.125;
          }
        }

        const saving = taxNow - taxIfWait;

        return {
          ...h,
          gain,
          taxNow: Math.round(taxNow),
          daysToLTCG,
          taxIfWait: Math.round(taxIfWait),
          saving: Math.round(saving),
        };
      })
      .sort((a, b) => b.saving - a.saving);
  }, [holdings, computedTax]);

  const totalSaving = gainHoldings.reduce((s, h) => s + h.saving, 0);
  const stocksWithSaving = gainHoldings.filter((h) => h.saving > 0);

  if (gainHoldings.length === 0) {
    return (
      <div className="card-finance p-5">
        <h3 className="text-sm font-semibold text-foreground">Should I Wait or Sell Now?</h3>
        <p className="text-xs text-muted-foreground mt-1">No holdings with unrealized gains found.</p>
        {holdings.length === 0 && (
          <p className="text-xs text-muted-foreground mt-2">Upload your portfolio to see recommendations.</p>
        )}
      </div>
    );
  }

  return (
    <div className="card-finance p-5 space-y-4">
      <div>
        <h3 className="text-sm font-semibold text-foreground">Should I Wait or Sell Now?</h3>
        <p className="text-xs text-muted-foreground mt-0.5">
          See how holding longer changes your tax on open positions
        </p>
      </div>

      {totalSaving > 0 && (
        <div className="bg-primary/10 border border-primary/20 rounded-lg p-3 flex items-center gap-2 text-sm">
          <Lightbulb className="w-4 h-4 text-primary flex-shrink-0" />
          <span className="text-primary font-medium">
            Waiting on {stocksWithSaving.length} stock{stocksWithSaving.length > 1 ? 's' : ''} could save you {fmt(totalSaving)} in tax
          </span>
        </div>
      )}

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-xs text-muted-foreground border-b border-border">
              <th className="text-left py-2 font-medium">Stock</th>
              <th className="text-right py-2 font-medium">Gain</th>
              <th className="text-right py-2 font-medium">Tax if Sell Now</th>
              <th className="text-center py-2 font-medium hidden md:table-cell">Category</th>
              <th className="text-center py-2 font-medium hidden md:table-cell">LTCG in</th>
              <th className="text-right py-2 font-medium">Tax if Wait</th>
            </tr>
          </thead>
          <tbody>
            {gainHoldings.map((h) => (
              <tr
                key={h.symbol}
                className={`border-b border-border/50 ${h.saving > 0 ? 'bg-primary/5' : ''}`}
              >
                <td className="py-2.5 font-mono font-medium text-foreground">{h.symbol}</td>
                <td className="py-2.5 text-right font-mono text-primary">+{fmt(h.gain)}</td>
                <td className="py-2.5 text-right font-mono text-destructive">{fmt(h.taxNow)}</td>
                <td className="py-2.5 text-center hidden md:table-cell">
                  <span
                    className={`text-xs px-2 py-0.5 rounded font-medium ${
                      h.category === 'LTCG'
                        ? 'bg-primary/10 text-primary'
                        : 'bg-warning/10 text-warning'
                    }`}
                  >
                    {h.category}
                  </span>
                </td>
                <td className="py-2.5 text-center text-xs hidden md:table-cell">
                  {h.category === 'LTCG' ? (
                    <span className="inline-flex items-center gap-1 text-primary">
                      <CheckCircle2 className="w-3 h-3" /> Already
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-muted-foreground">
                      <Clock className="w-3 h-3" /> {h.daysToLTCG} days
                    </span>
                  )}
                </td>
                <td className="py-2.5 text-right">
                  {h.saving > 0 ? (
                    <div>
                      <span className="font-mono text-primary font-medium">{fmt(h.taxIfWait)}</span>
                      <div className="text-[10px] text-primary inline-flex items-center gap-1">
                        <Sparkles className="w-3 h-3" />
                        Save {fmt(h.saving)}
                      </div>
                    </div>
                  ) : h.category === 'LTCG' ? (
                    <span className="text-xs text-muted-foreground">Same</span>
                  ) : (
                    <span className="font-mono text-foreground">{fmt(h.taxIfWait)}</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
