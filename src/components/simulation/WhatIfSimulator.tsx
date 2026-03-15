import { useState } from 'react';
import { useStore } from '@/store/useStore';
import { useSimulationStore, SimulatedTrade } from '@/store/simulationStore';
import { Plus, Trash2, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { toast } from '@/hooks/use-toast';

const fmt = (n: number) => `₹${Math.round(Math.abs(n)).toLocaleString('en-IN')}`;

export default function WhatIfSimulator() {
  const { holdings, computedTax } = useStore();
  const { simulatedTrades, addSimulatedTrade, removeSimulatedTrade, clearSimulatedTrades } = useSimulationStore();

  const [symbol, setSymbol] = useState('');
  const [action, setAction] = useState<'BUY' | 'SELL'>('SELL');
  const [qty, setQty] = useState<number>(0);
  const [price, setPrice] = useState<number>(0);
  const [showSearch, setShowSearch] = useState(false);

  const matchedHolding = holdings.find(
    (h) => h.symbol.toUpperCase() === symbol.toUpperCase()
  );

  const handleAdd = () => {
    if (!symbol || qty <= 0 || price <= 0) return;

    let taxImpact = 0;
    let category: SimulatedTrade['category'] = 'NEW';
    let avgBuyPrice = price;
    let holdingPeriod = 0;

    if (action === 'SELL' && matchedHolding) {
      avgBuyPrice = matchedHolding.avgBuyPrice;
      holdingPeriod = matchedHolding.holdingPeriod;
      category = matchedHolding.category;
      const pnl = (price - matchedHolding.avgBuyPrice) * qty;
      const rate = category === 'STCG' ? 0.2 : 0.125;
      taxImpact = pnl * rate;
    }

    addSimulatedTrade({
      symbol: symbol.toUpperCase(),
      action,
      qty,
      price,
      avgBuyPrice,
      holdingPeriod,
      category,
      taxImpact,
    });

    toast({
      title: 'Custom scenario updated',
      description: `Tax changes by ${taxImpact >= 0 ? '+' : ''}${fmt(taxImpact)}`,
    });

    setSymbol('');
    setQty(0);
    setPrice(0);
  };

  const netTaxChange = simulatedTrades.reduce((sum, t) => sum + t.taxImpact, 0);
  const newProjectedTax = computedTax.totalTaxLiability + netTaxChange;

  const filteredSymbols = holdings
    .filter((h) => h.symbol.toUpperCase().includes(symbol.toUpperCase()))
    .slice(0, 6);

  return (
    <div className="card-finance p-5 space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold text-foreground">Simulate Future Trades</h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            Add hypothetical trades and see how they affect your tax
          </p>
        </div>
        {simulatedTrades.length > 0 && (
          <Button variant="ghost" size="sm" onClick={clearSimulatedTrades} className="text-xs text-destructive">
            <X className="w-3 h-3 mr-1" /> Clear All
          </Button>
        )}
      </div>

      {/* Add trade form */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 items-end">
        <div className="relative col-span-1 sm:col-span-2 lg:col-span-1">
          <label className="text-[10px] text-muted-foreground uppercase">Stock</label>
          <input
            value={symbol}
            onChange={(e) => {
              setSymbol(e.target.value);
              setShowSearch(true);
              const h = holdings.find((x) => x.symbol.toUpperCase() === e.target.value.toUpperCase());
              if (h) setPrice(h.currentPrice);
            }}
            onFocus={() => setShowSearch(true)}
            onBlur={() => setTimeout(() => setShowSearch(false), 200)}
            className="w-full mt-1 bg-muted border border-border rounded-lg px-3 py-2 font-mono text-sm text-foreground"
            placeholder="RELIANCE"
          />
          {showSearch && symbol && filteredSymbols.length > 0 && (
            <div className="absolute z-10 w-full mt-1 bg-card border border-border rounded-lg shadow-lg max-h-40 overflow-auto">
              {filteredSymbols.map((h) => (
                <button
                  key={h.symbol}
                  className="w-full text-left px-3 py-2 text-sm hover:bg-accent transition-colors flex justify-between"
                  onMouseDown={() => {
                    setSymbol(h.symbol);
                    setPrice(h.currentPrice);
                    setShowSearch(false);
                  }}
                >
                  <span className="font-mono text-foreground">{h.symbol}</span>
                  <span className="text-xs text-muted-foreground">
                    {h.category} · ₹{h.currentPrice.toLocaleString('en-IN')}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        <div>
          <label className="text-[10px] text-muted-foreground uppercase">Action</label>
          <div className="mt-1 flex rounded-lg overflow-hidden border border-border">
            {(['SELL', 'BUY'] as const).map((a) => (
              <button
                key={a}
                onClick={() => setAction(a)}
                className={`flex-1 py-2 text-xs font-medium transition-colors ${
                  action === a
                    ? a === 'SELL'
                      ? 'bg-destructive/20 text-destructive'
                      : 'bg-primary/20 text-primary'
                    : 'bg-muted text-muted-foreground'
                }`}
              >
                {a}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="text-[10px] text-muted-foreground uppercase">Qty</label>
          <input
            type="number"
            value={qty || ''}
            onChange={(e) => setQty(parseInt(e.target.value) || 0)}
            max={action === 'SELL' && matchedHolding ? matchedHolding.quantity : undefined}
            className="w-full mt-1 bg-muted border border-border rounded-lg px-3 py-2 font-mono text-sm text-foreground"
            placeholder="10"
          />
          {action === 'SELL' && matchedHolding && (
            <div className="text-[9px] text-muted-foreground mt-0.5">Max: {matchedHolding.quantity}</div>
          )}
        </div>

        <div>
          <label className="text-[10px] text-muted-foreground uppercase">Expected Price</label>
          <input
            type="number"
            value={price || ''}
            onChange={(e) => setPrice(parseFloat(e.target.value) || 0)}
            className="w-full mt-1 bg-muted border border-border rounded-lg px-3 py-2 font-mono text-sm text-foreground"
            placeholder="1520"
          />
        </div>

        <div className="col-span-1 sm:col-span-2 lg:col-span-1">
          <Button onClick={handleAdd} className="w-full mt-1" disabled={!symbol || qty <= 0 || price <= 0}>
            <Plus className="w-3 h-3 mr-1" /> Add
          </Button>
        </div>
      </div>

      {/* Trade list */}
      {simulatedTrades.length > 0 && (
        <div className="space-y-2">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-xs text-muted-foreground border-b border-border">
                  <th className="text-left py-2 font-medium">Stock</th>
                  <th className="text-left py-2 font-medium">Action</th>
                  <th className="text-right py-2 font-medium">Qty</th>
                  <th className="text-right py-2 font-medium">Price</th>
                  <th className="text-right py-2 font-medium">Est. Tax Impact</th>
                  <th className="w-8"></th>
                </tr>
              </thead>
              <tbody>
                {simulatedTrades.map((t) => (
                  <tr key={t.id} className="border-b border-border/50">
                    <td className="py-2.5 font-mono font-medium text-foreground">{t.symbol}</td>
                    <td className="py-2.5">
                      <span
                        className={`text-xs px-2 py-0.5 rounded font-medium ${
                          t.action === 'SELL'
                            ? 'bg-destructive/10 text-destructive'
                            : 'bg-primary/10 text-primary'
                        }`}
                      >
                        {t.action}
                      </span>
                    </td>
                    <td className="py-2.5 text-right font-mono text-foreground">{t.qty}</td>
                    <td className="py-2.5 text-right font-mono text-foreground">₹{t.price.toLocaleString('en-IN')}</td>
                    <td className={`py-2.5 text-right font-mono font-medium ${t.taxImpact > 0 ? 'text-destructive' : t.taxImpact < 0 ? 'text-primary' : 'text-muted-foreground'}`}>
                      {t.action === 'BUY'
                        ? 'No tax yet'
                        : `${t.taxImpact >= 0 ? '+' : ''}${fmt(t.taxImpact)} ${t.category}`}
                    </td>
                    <td className="py-2.5">
                      <button onClick={() => removeSimulatedTrade(t.id)} className="text-muted-foreground hover:text-destructive transition-colors">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Summary */}
          <div className="flex items-center justify-between bg-muted/30 rounded-lg p-3 text-sm">
            <span className="text-muted-foreground">Net tax change from simulated trades:</span>
            <span className={`font-mono font-semibold ${netTaxChange > 0 ? 'text-destructive' : 'text-primary'}`}>
              {netTaxChange >= 0 ? '+' : ''}{fmt(netTaxChange)}
            </span>
          </div>
          <div className="flex items-center justify-between bg-muted/30 rounded-lg p-3 text-sm">
            <span className="text-muted-foreground">New projected total tax:</span>
            <span className="font-mono font-bold text-foreground">{fmt(Math.max(0, newProjectedTax))}</span>
          </div>
        </div>
      )}
    </div>
  );
}
