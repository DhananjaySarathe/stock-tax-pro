import { useStore } from '@/store/useStore';
import { MoneyDisplay } from '@/components/MoneyDisplay';
import { SectionHeader } from '@/components/SectionHeader';
import { calculateTurnover } from '@/lib/taxEngine';
import { useState, useMemo } from 'react';
import { AlertTriangle, ChevronDown } from 'lucide-react';

export default function Categories() {
  const { trades, computedTax } = useStore();
  const [expanded, setExpanded] = useState<string | null>(null);
  const [showAllTrades, setShowAllTrades] = useState<string | null>(null);

  const getCategoryColor = (color: 'teal' | 'amber' | 'purple') => {
    switch (color) {
      case 'teal': return 'bg-primary';
      case 'amber': return 'bg-warning-amber';
      case 'purple': return 'bg-secondary';
    }
  };

  const categories = useMemo(() => {
    const delivery = trades.filter(t => t.tradeType === 'DELIVERY' && t.sellPrice !== null);
    const intraday = trades.filter(t => t.tradeType === 'INTRADAY' && t.sellPrice !== null);
    const fno = trades.filter(t => t.tradeType === 'FNO' && t.sellPrice !== null);
    const turnover = calculateTurnover(trades);

    const pnl = (list: typeof trades) => list.reduce((s, t) => s + ((t.sellPrice || 0) - t.buyPrice) * t.quantity - t.brokerage, 0);

    return [
      {
        id: 'delivery', label: 'Equity Delivery', color: 'teal' as const,
        count: delivery.length, pnl: pnl(delivery),
        tax: computedTax.stcgTax + computedTax.ltcgTax,
        detail: `STCG: ₹${Math.round(computedTax.stcgGains - computedTax.stcgLosses).toLocaleString('en-IN')} · LTCG: ₹${Math.round(computedTax.ltcgGains - computedTax.ltcgLosses).toLocaleString('en-IN')}`,
        auditRequired: false,
        trades: delivery,
      },
      {
        id: 'intraday', label: 'Intraday', color: 'amber' as const,
        count: intraday.length, pnl: pnl(intraday),
        tax: computedTax.intradayIncome > 0 ? computedTax.intradayIncome * 0.3 : 0,
        detail: 'Speculative business income — taxed at slab rate',
        auditRequired: false,
        trades: intraday,
      },
      {
        id: 'fno', label: 'F&O', color: 'purple' as const,
        count: fno.length, pnl: pnl(fno),
        tax: computedTax.fnoIncome > 0 ? computedTax.fnoIncome * 0.3 : 0,
        detail: `Turnover: ₹${(turnover.total / 10000000).toFixed(2)}Cr ${turnover.exceedsLimit ? 'Audit required' : ''}`,
        auditRequired: turnover.exceedsLimit,
        trades: fno,
        turnover,
      },
    ];
  }, [trades, computedTax]);

  return (
    <div className="space-y-6 animate-fade-in">
      <SectionHeader title="Trade Categories" subtitle="All trades classified by type with individual tax calculations" />

      {categories.map(cat => (
        <div key={cat.id} className="card-finance overflow-hidden">
          <button
            onClick={() => setExpanded(expanded === cat.id ? null : cat.id)}
            className="w-full p-5 flex items-center justify-between hover:bg-muted/10 transition-colors"
          >
            <div className="flex items-center gap-4">
              <div className={`w-3 h-3 rounded-full ${getCategoryColor(cat.color)}`} />
              <div className="text-left">
                <h3 className="font-semibold text-foreground">{cat.label}</h3>
                <p className="text-xs text-muted-foreground inline-flex items-center gap-1.5">
                  <span>{cat.count} trades · {cat.detail}</span>
                  {cat.auditRequired && <AlertTriangle className="w-3 h-3 text-warning-amber" />}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-6">
              <div className="text-right">
                <div className="text-xs text-muted-foreground">P&L</div>
                <MoneyDisplay value={Math.round(cat.pnl)} showSign className="text-sm" />
              </div>
              <div className="text-right">
                <div className="text-xs text-muted-foreground">Tax</div>
                <span className="font-mono text-sm text-foreground">₹{Math.round(cat.tax).toLocaleString('en-IN')}</span>
              </div>
              <ChevronDown className={`w-4 h-4 text-muted-foreground transition-transform ${expanded === cat.id ? 'rotate-180' : ''}`} />
            </div>
          </button>

          {expanded === cat.id && (
            <div className="border-t border-border p-4">
              {cat.id === 'fno' && cat.turnover && (
                <div className="mb-4 p-3 bg-muted/30 rounded-lg">
                  <div className="flex justify-between text-sm mb-2">
                    <span className="text-muted-foreground">F&O Turnover</span>
                    <span className="font-mono text-foreground">₹{(cat.turnover.total / 10000000).toFixed(2)} Cr</span>
                  </div>
                  <div className="w-full h-3 bg-muted rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${cat.turnover.total / 100000000 > 0.7 ? 'bg-warning-amber' : 'bg-primary'}`}
                      style={{ width: `${Math.min(100, (cat.turnover.total / 100000000) * 100)}%` }}
                    />
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">₹{(cat.turnover.total / 10000000).toFixed(2)}Cr of ₹10Cr audit threshold</p>
                </div>
              )}

              <div className={`overflow-x-auto ${showAllTrades === cat.id ? 'overflow-y-auto max-h-96 border border-border/30 rounded-lg' : ''}`}>
                <table className="w-full text-xs min-w-[500px]">
                  <thead className={`${showAllTrades === cat.id ? 'sticky top-0 bg-slate-900/80 backdrop-blur' : ''}`}>
                    <tr className="border-b border-border/50">
                      <th className="px-3 py-2 text-left text-muted-foreground">Symbol</th>
                      <th className="px-3 py-2 text-left text-muted-foreground">Date</th>
                      <th className="px-3 py-2 text-left text-muted-foreground">Qty</th>
                      <th className="px-3 py-2 text-left text-muted-foreground">Buy</th>
                      <th className="px-3 py-2 text-left text-muted-foreground">Sell</th>
                      <th className="px-3 py-2 text-right text-muted-foreground">P&L</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(showAllTrades === cat.id ? cat.trades : cat.trades.slice(0, 10)).map(t => (
                      <tr key={t.id} className="border-b border-border/30 hover:bg-muted/20 transition-colors">
                        <td className="px-3 py-2 font-medium text-foreground">{t.symbol}</td>
                        <td className="px-3 py-2 font-mono text-muted-foreground">{t.sellDate?.toLocaleDateString('en-IN')}</td>
                        <td className="px-3 py-2 font-mono text-foreground">{t.quantity}</td>
                        <td className="px-3 py-2 font-mono text-muted-foreground">₹{t.buyPrice.toFixed(0)}</td>
                        <td className="px-3 py-2 font-mono text-foreground">₹{t.sellPrice?.toFixed(0)}</td>
                        <td className="px-3 py-2 text-right">
                          <MoneyDisplay value={Math.round(((t.sellPrice || 0) - t.buyPrice) * t.quantity - t.brokerage)} showSign className="text-xs" />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {cat.trades.length > 10 && showAllTrades !== cat.id && (
                <button
                  onClick={() => setShowAllTrades(cat.id)}
                  className="w-full text-center py-3 text-xs text-primary hover:bg-muted/30 transition-colors border-t border-border/30 font-medium"
                >
                  + {cat.trades.length - 10} more trades
                </button>
              )}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
