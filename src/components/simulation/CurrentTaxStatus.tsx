import { useStore } from '@/store/useStore';
import { CountUpNumber } from '@/components/CountUpNumber';
import { GlowCard } from '@/components/GlowCard';
import { Link } from 'react-router-dom';
import { BarChart3, Sprout } from 'lucide-react';

const fmt = (n: number) => `₹${Math.round(n).toLocaleString('en-IN')}`;

export default function CurrentTaxStatus() {
  const { computedTax, trades } = useStore();
  const closedTrades = trades.filter((t) => t.sellDate);

  return (
    <GlowCard color="teal" className="text-center py-8">
      <div className="text-sm text-muted-foreground mb-3">
        If you make no more trades before March 31st, your final tax will be:
      </div>
      <CountUpNumber
        target={computedTax.totalTaxLiability}
        className="text-4xl font-bold text-primary"
      />

      <div className="mt-4 grid grid-cols-2 md:grid-cols-4 gap-4 max-w-lg mx-auto">
        {[
          { label: 'STCG', value: computedTax.stcgTax },
          { label: 'LTCG', value: computedTax.ltcgTax },
          { label: 'Intraday', value: Math.max(0, computedTax.intradayIncome * 0.3) },
          { label: 'F&O', value: Math.max(0, computedTax.fnoIncome * 0.3) },
        ].map((item) => (
          <div key={item.label}>
            <div className="text-[10px] text-muted-foreground">{item.label}</div>
            <div className="font-mono text-sm text-foreground">{fmt(item.value)}</div>
          </div>
        ))}
      </div>

      <div className="mt-4 flex items-center justify-center gap-4 text-xs text-muted-foreground">
        <span>
          Effective tax rate:{' '}
          <span className="text-primary font-mono font-medium">
            {computedTax.effectiveTaxRate.toFixed(2)}%
          </span>
        </span>
        <span className="text-border">|</span>
        <span>Based on {closedTrades.length} closed trades</span>
      </div>

      <div className="mt-4 flex items-center justify-center gap-3">
        <Link
          to="/dashboard/stcg-ltcg"
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-muted hover:bg-accent text-sm text-foreground transition-colors"
        >
          <BarChart3 className="w-3.5 h-3.5" /> See Full Breakdown
        </Link>
        <Link
          to="/dashboard/harvesting"
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-primary/10 hover:bg-primary/20 text-sm text-primary transition-colors"
        >
          <Sprout className="w-3.5 h-3.5" /> Go to Tax Harvesting
        </Link>
      </div>
    </GlowCard>
  );
}
