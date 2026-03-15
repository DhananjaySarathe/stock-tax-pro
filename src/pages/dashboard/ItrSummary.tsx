import { useStore } from '@/store/useStore';
import { SectionHeader } from '@/components/SectionHeader';
import { calculateTurnover, classifyTrade } from '@/lib/taxEngine';
import { useMemo } from 'react';
import { ItrExportToolbar } from '@/components/itr/ItrExportToolbar';
import type { ItrExportData } from '@/lib/itrExportUtils';

export default function ItrSummary() {
  const { trades, computedTax, carryForwardLosses, selectedFY } = useStore();

  const hasFNO = trades.some(t => t.tradeType === 'FNO');
  const hasIntraday = trades.some(t => t.tradeType === 'INTRADAY');
  const itrForm = hasFNO || hasIntraday ? 'ITR-3' : 'ITR-2';
  const reason = hasFNO || hasIntraday
    ? 'Because you have F&O and/or intraday trades which are treated as business income.'
    : 'Because you have capital gains from equity delivery trades.';

  const ltcgTrades = useMemo(() =>
    trades.filter(t => t.tradeType === 'DELIVERY' && t.sellPrice && classifyTrade(t) === 'LTCG'),
    [trades]
  );

  const stcgTrades = useMemo(() =>
    trades.filter(t => t.tradeType === 'DELIVERY' && t.sellPrice && classifyTrade(t) === 'STCG'),
    [trades]
  );

  const exportData: ItrExportData = {
    selectedFY,
    itrForm,
    ltcgTrades,
    stcgTrades,
    carryForwardLosses,
    computedTax,
    hasFNO,
    hasIntraday,
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <SectionHeader title="ITR Summary" subtitle="Pre-formatted data ready for your income tax return filing" />

      {/* ITR Form Recommendation */}
      <div className="card-finance p-6 text-center space-y-3">
        <div className="text-xs text-muted-foreground uppercase tracking-wider">Recommended Form</div>
        <div className="text-4xl font-bold text-primary">{itrForm}</div>
        <p className="text-sm text-muted-foreground max-w-md mx-auto">{reason}</p>
      </div>

      {/* Schedule 112A - LTCG */}
      <div className="card-finance overflow-hidden">
        <div className="p-4 border-b border-border">
          <h3 className="font-semibold text-foreground">Schedule 112A — Long Term Capital Gains</h3>
          <p className="text-xs text-muted-foreground mt-1">Enter this in → Schedule CG → Section 112A</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-border">
                <th className="px-4 py-2 text-left text-muted-foreground">Symbol</th>
                <th className="px-4 py-2 text-left text-muted-foreground">ISIN</th>
                <th className="px-4 py-2 text-left text-muted-foreground">Buy Date</th>
                <th className="px-4 py-2 text-left text-muted-foreground">Sell Date</th>
                <th className="px-4 py-2 text-right text-muted-foreground">Cost</th>
                <th className="px-4 py-2 text-right text-muted-foreground">Sale Price</th>
                <th className="px-4 py-2 text-right text-muted-foreground">Gain</th>
              </tr>
            </thead>
            <tbody>
              {ltcgTrades.slice(0, 20).map(t => {
                const gain = (t.sellPrice! - t.buyPrice) * t.quantity - t.brokerage;
                return (
                  <tr key={t.id} className="border-b border-border/30">
                    <td className="px-4 py-2 font-medium text-foreground">{t.symbol}</td>
                    <td className="px-4 py-2 font-mono text-muted-foreground">INE{t.symbol.slice(0, 3)}01234</td>
                    <td className="px-4 py-2 font-mono text-muted-foreground">{t.buyDate.toLocaleDateString('en-IN')}</td>
                    <td className="px-4 py-2 font-mono text-muted-foreground">{t.sellDate?.toLocaleDateString('en-IN')}</td>
                    <td className="px-4 py-2 font-mono text-right text-muted-foreground">₹{Math.round(t.buyPrice * t.quantity).toLocaleString('en-IN')}</td>
                    <td className="px-4 py-2 font-mono text-right text-foreground">₹{Math.round(t.sellPrice! * t.quantity).toLocaleString('en-IN')}</td>
                    <td className={`px-4 py-2 font-mono text-right ${gain >= 0 ? 'text-primary' : 'text-destructive'}`}>
                      ₹{Math.round(gain).toLocaleString('en-IN')}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Summary cards */}
      <div className="grid md:grid-cols-2 gap-4">
        <div className="card-finance p-5">
          <h3 className="text-sm font-medium text-foreground mb-3">Schedule CG — Short Term</h3>
          <p className="text-xs text-muted-foreground mb-3">Enter this in → Schedule CG → Row 5(a)</p>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">STCG (Equity)</span>
              <span className="font-mono text-foreground">₹{Math.round(computedTax.stcgGains - computedTax.stcgLosses).toLocaleString('en-IN')}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Tax @ 20%</span>
              <span className="font-mono text-primary">₹{Math.round(computedTax.stcgTax).toLocaleString('en-IN')}</span>
            </div>
          </div>
        </div>

        {(hasFNO || hasIntraday) && (
          <div className="card-finance p-5">
            <h3 className="text-sm font-medium text-foreground mb-3">PGBP / Speculative Schedule</h3>
            <div className="space-y-2 text-sm">
              {hasFNO && (
                <div className="flex justify-between">
                  <span className="text-muted-foreground">F&O Income (Non-Speculative)</span>
                  <span className="font-mono text-foreground">₹{Math.round(computedTax.fnoIncome).toLocaleString('en-IN')}</span>
                </div>
              )}
              {hasIntraday && (
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Intraday Income (Speculative)</span>
                  <span className="font-mono text-foreground">₹{Math.round(computedTax.intradayIncome).toLocaleString('en-IN')}</span>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Export toolbar */}
      <ItrExportToolbar exportData={exportData} />
    </div>
  );
}
