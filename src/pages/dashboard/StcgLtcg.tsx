import { useStore } from '@/store/useStore';
import { GlowCard } from '@/components/GlowCard';
import { MoneyDisplay } from '@/components/MoneyDisplay';
import { TaxBadge } from '@/components/TaxBadge';
import { SectionHeader } from '@/components/SectionHeader';
import { classifyTrade } from '@/lib/taxEngine';
import { useState, useMemo } from 'react';
import { Search } from 'lucide-react';

export default function StcgLtcg() {
  const { trades, computedTax } = useStore();
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [sortKey, setSortKey] = useState<'symbol' | 'holdingPeriod' | 'pnl'>('pnl');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const perPage = 20;

  const deliveryTrades = useMemo(() => {
    return trades
      .filter(t => t.tradeType === 'DELIVERY' && t.sellPrice !== null)
      .map(t => ({
        ...t,
        category: classifyTrade(t) as 'STCG' | 'LTCG',
        pnl: (t.sellPrice! - t.buyPrice) * t.quantity - t.brokerage,
        tax: 0,
      }))
      .map(t => ({
        ...t,
        tax: t.category === 'STCG' ? Math.max(0, t.pnl * 0.2) : Math.max(0, t.pnl * 0.125),
      }))
      .filter(t => !search || t.symbol.toLowerCase().includes(search.toLowerCase()))
      .sort((a, b) => {
        const mul = sortDir === 'asc' ? 1 : -1;
        if (sortKey === 'symbol') return mul * a.symbol.localeCompare(b.symbol);
        if (sortKey === 'holdingPeriod') return mul * ((a.holdingPeriod ?? 0) - (b.holdingPeriod ?? 0));
        return mul * (a.pnl - b.pnl);
      });
  }, [trades, search, sortKey, sortDir]);

  const totalPages = Math.ceil(deliveryTrades.length / perPage);
  const paginated = deliveryTrades.slice((page - 1) * perPage, page * perPage);
  const ltcgExemptionRemaining = 125000 - computedTax.ltcgExemptionUsed;

  const toggleSort = (key: typeof sortKey) => {
    if (sortKey === key) setSortDir(d => d === 'asc' ? 'desc' : 'asc');
    else { setSortKey(key); setSortDir('desc'); }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <SectionHeader title="STCG / LTCG Breakdown" subtitle="Detailed view of all delivery trades classified by holding period" />

      {/* Summary cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <GlowCard color="red">
          <div className="text-xs text-muted-foreground mb-1">STCG Gains</div>
          <div className="font-mono text-xl font-bold text-foreground">₹{Math.round(computedTax.stcgGains).toLocaleString('en-IN')}</div>
        </GlowCard>
        <GlowCard color="red">
          <div className="text-xs text-muted-foreground mb-1">STCG Losses</div>
          <div className="font-mono text-xl font-bold text-destructive">₹{Math.round(computedTax.stcgLosses).toLocaleString('en-IN')}</div>
        </GlowCard>
        <GlowCard color="teal">
          <div className="text-xs text-muted-foreground mb-1">LTCG Gains</div>
          <div className="font-mono text-xl font-bold text-foreground">₹{Math.round(computedTax.ltcgGains).toLocaleString('en-IN')}</div>
        </GlowCard>
        <GlowCard color="teal">
          <div className="text-xs text-muted-foreground mb-1">LTCG Tax</div>
          <div className="font-mono text-xl font-bold text-primary">₹{Math.round(computedTax.ltcgTax).toLocaleString('en-IN')}</div>
        </GlowCard>
      </div>

      {/* LTCG Exemption bar */}
      <div className="card-finance p-4">
        <div className="flex justify-between text-sm mb-2">
          <span className="text-muted-foreground">LTCG Exemption Used</span>
          <span className="font-mono text-foreground">₹{computedTax.ltcgExemptionUsed.toLocaleString('en-IN')} of ₹1,25,000</span>
        </div>
        <div className="w-full h-3 bg-muted rounded-full overflow-hidden">
          <div className="h-full bg-primary rounded-full transition-all" style={{ width: `${(computedTax.ltcgExemptionUsed / 125000) * 100}%` }} />
        </div>
        <p className="text-xs text-primary mt-1">₹{ltcgExemptionRemaining.toLocaleString('en-IN')} remaining before tax applies</p>
      </div>

      {/* Search */}
      <div className="flex items-center gap-3">
        <div className="relative flex-1 max-w-xs">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <input
            value={search} onChange={e => { setSearch(e.target.value); setPage(1); }}
            placeholder="Search by stock name..."
            className="w-full pl-9 pr-3 py-2 bg-muted border border-border rounded-lg text-sm text-foreground placeholder:text-muted-foreground"
          />
        </div>
      </div>

      {/* Trade Table */}
      <div className="card-finance overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border">
                {[
                  { key: 'symbol', label: 'Symbol' },
                  { key: null, label: 'Buy Date' },
                  { key: null, label: 'Sell Date' },
                  { key: 'holdingPeriod', label: 'Holding' },
                  { key: null, label: 'Qty' },
                  { key: null, label: 'Buy Price' },
                  { key: null, label: 'Sell Price' },
                  { key: 'pnl', label: 'P&L' },
                  { key: null, label: 'Category' },
                ].map((col, i) => (
                  <th
                    key={i}
                    onClick={() => col.key && toggleSort(col.key as any)}
                    className={`px-4 py-3 text-left text-xs text-muted-foreground font-medium ${col.key ? 'cursor-pointer hover:text-foreground' : ''}`}
                  >
                    {col.label}
                    {sortKey === col.key && (sortDir === 'asc' ? ' ↑' : ' ↓')}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {paginated.map(t => (
                <tr
                  key={t.id}
                  onClick={() => setExpandedId(expandedId === t.id ? null : t.id)}
                  className="border-b border-border/50 hover:bg-muted/20 cursor-pointer transition-colors"
                >
                  <td className="px-4 py-3 font-medium text-foreground">{t.symbol}</td>
                  <td className="px-4 py-3 text-muted-foreground font-mono text-xs">{t.buyDate.toLocaleDateString('en-IN')}</td>
                  <td className="px-4 py-3 text-muted-foreground font-mono text-xs">{t.sellDate?.toLocaleDateString('en-IN')}</td>
                  <td className="px-4 py-3 font-mono text-xs text-muted-foreground">{t.holdingPeriod}d</td>
                  <td className="px-4 py-3 font-mono text-xs text-foreground">{t.quantity}</td>
                  <td className="px-4 py-3 font-mono text-xs text-muted-foreground">₹{t.buyPrice.toLocaleString('en-IN')}</td>
                  <td className="px-4 py-3 font-mono text-xs text-foreground">₹{t.sellPrice?.toLocaleString('en-IN')}</td>
                  <td className="px-4 py-3"><MoneyDisplay value={Math.round(t.pnl)} showSign className="text-xs" /></td>
                  <td className="px-4 py-3"><TaxBadge category={t.category} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="flex items-center justify-between px-4 py-3 border-t border-border">
          <span className="text-xs text-muted-foreground">
            Showing {(page - 1) * perPage + 1}–{Math.min(page * perPage, deliveryTrades.length)} of {deliveryTrades.length} trades
          </span>
          <div className="flex gap-2">
            <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1} className="px-3 py-1 text-xs bg-muted text-muted-foreground rounded disabled:opacity-30">Prev</button>
            <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages} className="px-3 py-1 text-xs bg-muted text-muted-foreground rounded disabled:opacity-30">Next</button>
          </div>
        </div>
      </div>
    </div>
  );
}
