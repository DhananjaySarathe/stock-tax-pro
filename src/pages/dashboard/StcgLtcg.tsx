import { useStore } from '@/store/useStore';
import { GlowCard } from '@/components/GlowCard';
import { MoneyDisplay } from '@/components/MoneyDisplay';
import { TaxBadge } from '@/components/TaxBadge';
import { SectionHeader } from '@/components/SectionHeader';
import { classifyTrade } from '@/lib/taxEngine';
import { useState, useMemo, useCallback } from 'react';
import { Search, Download, ChevronDown, ChevronUp, Leaf, FileText, Zap } from 'lucide-react';

type ViewMode = 'trade' | 'stock';
type CategoryFilter = 'all' | 'stcg' | 'ltcg';
type GainLossFilter = 'all' | 'gains' | 'losses';
type QuarterFilter = 'fy' | 'q1' | 'q2' | 'q3' | 'q4';
type HoldingBucket = 'all' | '0-30' | '31-180' | '181-365' | '365+';

interface TradeWithMetrics {
  id: string;
  symbol: string;
  exchange: 'NSE' | 'BSE';
  tradeType: 'DELIVERY' | 'INTRADAY' | 'FNO';
  buyDate: Date;
  sellDate: Date | null;
  buyPrice: number;
  sellPrice: number | null;
  quantity: number;
  brokerage: number;
  holdingPeriod?: number;
  category: 'STCG' | 'LTCG';
  pnl: number;
  tax: number;
  taxImpact: number;
  isLoss: boolean;
  isGrandfathered: boolean;
  hoursUntilLTCG?: number;
  holdingBucket: string;
}

interface StockAggregated {
  symbol: string;
  stcgGains: number;
  ltcgGains: number;
  totalPnL: number;
  lotCount: number;
  taxEfficiency: number;
  trades: TradeWithMetrics[];
}

function calculateGrandfathering(trade: TradeWithMetrics): boolean {
  const jan31_2018 = new Date(2018, 0, 31);
  return trade.buyDate <= jan31_2018 && trade.category === 'LTCG';
}

function calculateHoldingBucket(days: number): string {
  if (days <= 30) return '0-30';
  if (days <= 180) return '31-180';
  if (days <= 365) return '181-365';
  return '365+';
}

function getTaxEfficiencyBadgeClass(efficiency: number): string {
  const baseClass = 'inline-block px-2 py-0.5 text-xs font-medium rounded';
  if (efficiency >= 90) return `${baseClass} bg-primary/20 text-primary`;
  if (efficiency >= 70) return `${baseClass} bg-warning-amber/20 text-warning-amber`;
  return `${baseClass} bg-destructive/20 text-destructive`;
}

function getTaxEfficiencyLabel(efficiency: number): string {
  if (efficiency >= 90) return 'Excellent';
  if (efficiency >= 70) return 'Good';
  return 'High Tax';
}

function getCategoryLabel(category: 'all' | 'stcg' | 'ltcg'): string {
  if (category === 'all') return 'All';
  if (category === 'stcg') return 'STCG Only';
  return 'LTCG Only';
}

function getGainLossLabel(type: 'all' | 'gains' | 'losses'): string {
  if (type === 'all') return 'All P&L';
  if (type === 'gains') return 'Gains';
  return 'Losses';
}

export default function StcgLtcg() {
  const { trades, computedTax } = useStore();
  
  // Filter states
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('all');
  const [gainLossFilter, setGainLossFilter] = useState<GainLossFilter>('all');
  const [quarterFilter, setQuarterFilter] = useState<QuarterFilter>('fy');
  const [holdingBucketFilter, setHoldingBucketFilter] = useState<HoldingBucket>('all');
  const [approachingLTCGWindow, setApproachingLTCGWindow] = useState<30 | 60 | 90>(30);
  const [showApproachingOnly, setShowApproachingOnly] = useState(false);
  
  // View & sort states
  const [viewMode, setViewMode] = useState<ViewMode>('trade');
  const [sortKey, setSortKey] = useState<'symbol' | 'pnl' | 'tax' | 'holding'>('pnl');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(new Set());
  const [page, setPage] = useState(1);
  
  // Schedule 112A preview
  const [showSchedulePreview, setShowSchedulePreview] = useState(false);
  
  const perPage = 20;
  const ltcgExemptionRemaining = 125000 - computedTax.ltcgExemptionUsed;

  // Build enriched trades
  const enrichedTrades = useMemo(() => {
    return trades
      .filter(t => t.tradeType === 'DELIVERY' && t.sellPrice !== null)
      .map(t => {
        const category = classifyTrade(t) as 'STCG' | 'LTCG';
        const sellPrice = t.sellPrice ?? 0;
        const pnl = (sellPrice - t.buyPrice) * t.quantity - t.brokerage;
        const holdingPeriod = t.holdingPeriod ?? 0;
        const isGrandfathered = category === 'LTCG' && new Date(2018, 0, 31) >= t.buyDate;
        
        let tax = 0;
        if (pnl > 0) {
          if (category === 'STCG') {
            tax = pnl * 0.2;
          } else {
            tax = Math.max(0, (pnl - Math.max(0, computedTax.ltcgExemptionUsed))) * 0.125;
          }
        }
        
        const hoursUntilLTCG = holdingPeriod > 365 ? undefined : Math.ceil((365 - holdingPeriod) * 24);
        
        return {
          ...t,
          category,
          pnl,
          tax,
          taxImpact: tax,
          isLoss: pnl < 0,
          isGrandfathered,
          hoursUntilLTCG,
          holdingBucket: calculateHoldingBucket(holdingPeriod),
        } as TradeWithMetrics;
      });
  }, [trades, computedTax]);

  // Apply filters
  const filteredTrades = useMemo(() => {
    let result = enrichedTrades;

    // Search filter
    if (search) {
      result = result.filter(t => t.symbol.toLowerCase().includes(search.toLowerCase()));
    }

    // Category filter
    if (categoryFilter === 'stcg') {
      result = result.filter(t => t.category === 'STCG');
    } else if (categoryFilter === 'ltcg') {
      result = result.filter(t => t.category === 'LTCG');
    }

    // Gain/Loss filter
    if (gainLossFilter === 'gains') {
      result = result.filter(t => !t.isLoss);
    } else if (gainLossFilter === 'losses') {
      result = result.filter(t => t.isLoss);
    }

    // Quarter filter
    if (quarterFilter !== 'fy' && result.length > 0) {
      result = result.filter(t => {
        if (!t.sellDate) return false;
        const month = t.sellDate.getMonth();
        const fiscalMonth = month < 3 ? month + 9 : month - 3;
        
        if (quarterFilter === 'q1') return fiscalMonth >= 0 && fiscalMonth <= 2;
        if (quarterFilter === 'q2') return fiscalMonth >= 3 && fiscalMonth <= 5;
        if (quarterFilter === 'q3') return fiscalMonth >= 6 && fiscalMonth <= 8;
        if (quarterFilter === 'q4') return fiscalMonth >= 9 && fiscalMonth <= 11;
        return true;
      });
    }

    // Holding period bucket filter
    if (holdingBucketFilter !== 'all') {
      result = result.filter(t => t.holdingBucket === holdingBucketFilter);
    }

    // Approaching LTCG filter
    if (showApproachingOnly) {
      result = result.filter(t => {
        const hp = t.holdingPeriod ?? 0;
        return hp < 365 && (365 - hp) <= (approachingLTCGWindow / 24);
      });
    }

    return result;
  }, [enrichedTrades, search, categoryFilter, gainLossFilter, quarterFilter, holdingBucketFilter, showApproachingOnly, approachingLTCGWindow]);

  // Stock-wise aggregation
  const stockAggregated = useMemo(() => {
    const grouped: Record<string, StockAggregated> = {};

    filteredTrades.forEach(t => {
      if (!grouped[t.symbol]) {
        grouped[t.symbol] = {
          symbol: t.symbol,
          stcgGains: 0,
          ltcgGains: 0,
          totalPnL: 0,
          lotCount: 0,
          taxEfficiency: 0,
          trades: [],
        };
      }
      grouped[t.symbol].trades.push(t);
      grouped[t.symbol].lotCount += 1;
      grouped[t.symbol].totalPnL += t.pnl;
      
      if (t.category === 'STCG' && t.pnl > 0) {
        grouped[t.symbol].stcgGains += t.pnl;
      } else if (t.category === 'LTCG' && t.pnl > 0) {
        grouped[t.symbol].ltcgGains += t.pnl;
      }
    });

    const result = Object.values(grouped).map(stock => {
      const taxPaid = stock.trades.reduce((sum, t) => sum + t.tax, 0);
      stock.taxEfficiency = stock.totalPnL > 0 ? ((stock.totalPnL - taxPaid) / stock.totalPnL) * 100 : 0;
      return stock;
    });

    result.sort((a, b) => {
      const mul = sortDir === 'asc' ? 1 : -1;
      if (sortKey === 'symbol') return mul * a.symbol.localeCompare(b.symbol);
      if (sortKey === 'pnl') return mul * (a.totalPnL - b.totalPnL);
      if (sortKey === 'tax') return mul * ((a.trades.reduce((s, t) => s + t.tax, 0)) - (b.trades.reduce((s, t) => s + t.tax, 0)));
      return 0;
    });

    return result;
  }, [filteredTrades, sortDir, sortKey]);

  // Sorting
  const sortedTrades = useMemo(() => {
    const arr = [...filteredTrades];
    arr.sort((a, b) => {
      const mul = sortDir === 'asc' ? 1 : -1;
      if (sortKey === 'symbol') return mul * a.symbol.localeCompare(b.symbol);
      if (sortKey === 'pnl') return mul * (a.pnl - b.pnl);
      if (sortKey === 'tax') return mul * (a.tax - b.tax);
      if (sortKey === 'holding') return mul * ((a.holdingPeriod ?? 0) - (b.holdingPeriod ?? 0));
      return 0;
    });
    return arr;
  }, [filteredTrades, sortKey, sortDir]);

  // Calculate summary for filtered view
  const filteredSummary = useMemo(() => {
    const stcgGains = filteredTrades.filter(t => t.category === 'STCG' && t.pnl > 0).reduce((s, t) => s + t.pnl, 0);
    const stcgLosses = filteredTrades.filter(t => t.category === 'STCG' && t.pnl < 0).reduce((s, t) => s + Math.abs(t.pnl), 0);
    const ltcgGains = filteredTrades.filter(t => t.category === 'LTCG' && t.pnl > 0).reduce((s, t) => s + t.pnl, 0);
    const ltcgLosses = filteredTrades.filter(t => t.category === 'LTCG' && t.pnl < 0).reduce((s, t) => s + Math.abs(t.pnl), 0);
    const totalTax = filteredTrades.reduce((s, t) => s + t.tax, 0);

    return { stcgGains, stcgLosses, ltcgGains, ltcgLosses, totalTax };
  }, [filteredTrades]);

  const toggleSort = (key: typeof sortKey) => {
    if (sortKey === key) setSortDir(d => d === 'asc' ? 'desc' : 'asc');
    else { setSortKey(key); setSortDir('desc'); }
  };

  const toggleGroup = (symbol: string) => {
    const newSet = new Set(expandedGroups);
    if (newSet.has(symbol)) newSet.delete(symbol);
    else newSet.add(symbol);
    setExpandedGroups(newSet);
  };

  // Export functionality
  const handleExport = useCallback((format: 'csv' | 'xlsx') => {
    const data = sortedTrades.map(t => ({
      'Symbol': t.symbol,
      'Buy Date': t.buyDate.toLocaleDateString('en-IN'),
      'Sell Date': t.sellDate?.toLocaleDateString('en-IN') || '',
      'Holding (Days)': t.holdingPeriod || 0,
      'Qty': t.quantity,
      'Buy Price': t.buyPrice,
      'Sell Price': t.sellPrice || 0,
      'P&L': Math.round(t.pnl),
      'Tax Impact': Math.round(t.tax),
      'Category': t.category,
      'Grandfathered': t.isGrandfathered ? 'Yes' : 'No',
    }));

    const csv = [
      Object.keys(data[0]).join(','),
      ...data.map(row => Object.values(row).map(v => `"${v}"`).join(',')),
    ].join('\n');

    const blob = new Blob([csv], { type: 'text/csv' });
    const url = globalThis.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `stcg-ltcg-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
  }, [sortedTrades]);

  const totalPages = Math.ceil(sortedTrades.length / perPage);
  const paginated = sortedTrades.slice((page - 1) * perPage, page * perPage);

  return (
    <div className="space-y-6 animate-fade-in">
      <SectionHeader title="STCG / LTCG Breakdown" subtitle="Detailed view of all delivery trades classified by holding period" />

      {/* Summary cards (updated based on filters) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <GlowCard color="red">
          <div className="text-xs text-muted-foreground mb-1">STCG Gains</div>
          <div className="font-mono text-xl font-bold text-foreground">₹{Math.round(filteredSummary.stcgGains).toLocaleString('en-IN')}</div>
        </GlowCard>
        <GlowCard color="red">
          <div className="text-xs text-muted-foreground mb-1">STCG Losses</div>
          <div className="font-mono text-xl font-bold text-destructive">₹{Math.round(filteredSummary.stcgLosses).toLocaleString('en-IN')}</div>
        </GlowCard>
        <GlowCard color="teal">
          <div className="text-xs text-muted-foreground mb-1">LTCG Gains</div>
          <div className="font-mono text-xl font-bold text-foreground">₹{Math.round(filteredSummary.ltcgGains).toLocaleString('en-IN')}</div>
        </GlowCard>
        <GlowCard color="teal">
          <div className="text-xs text-muted-foreground mb-1">Filtered Tax</div>
          <div className="font-mono text-xl font-bold text-primary">₹{Math.round(filteredSummary.totalTax).toLocaleString('en-IN')}</div>
        </GlowCard>
      </div>

      {/* LTCG Exemption bar + Simulator */}
      <div className="card-finance p-4">
        <div className="flex justify-between text-sm mb-2">
          <span className="text-muted-foreground">LTCG Exemption Used</span>
          <span className="font-mono text-foreground">₹{Math.round(computedTax.ltcgExemptionUsed).toLocaleString('en-IN')} of ₹1,25,000</span>
        </div>
        <div className="w-full h-3 bg-muted rounded-full overflow-hidden">
          <div 
            className="h-full bg-primary rounded-full transition-all" 
            style={{ width: `${Math.min((computedTax.ltcgExemptionUsed / 125000) * 100, 100)}%` }} 
          />
        </div>
        <p className="text-xs text-primary mt-1">₹{Math.round(ltcgExemptionRemaining).toLocaleString('en-IN')} remaining before tax applies</p>
      </div>

      {/* Filter Bar */}
      <div className="space-y-3">
        {/* Row 1: Search + View Toggle + Export */}
        <div className="flex flex-col md:flex-row gap-3 items-start md:items-center justify-between">
          <div className="relative flex-1 max-w-xs">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <input
              value={search} 
              onChange={e => { setSearch(e.target.value); setPage(1); }}
              placeholder="Search by stock name..."
              className="w-full pl-9 pr-3 py-2 bg-muted border border-border rounded-lg text-sm text-foreground placeholder:text-muted-foreground"
            />
          </div>

          <div className="flex gap-2">
            <div className="flex bg-muted rounded-lg p-1">
              <button
                onClick={() => setViewMode('trade')}
                className={`px-3 py-1 text-xs font-medium rounded transition-colors ${viewMode === 'trade' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground'}`}
              >
                Trade View
              </button>
              <button
                onClick={() => setViewMode('stock')}
                className={`px-3 py-1 text-xs font-medium rounded transition-colors ${viewMode === 'stock' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground'}`}
              >
                Stock View
              </button>
            </div>

            <button
              onClick={() => handleExport('csv')}
              className="px-3 py-2 text-xs bg-muted hover:bg-muted/80 text-foreground rounded-lg flex items-center gap-1 transition-colors"
            >
              <Download className="w-4 h-4" />
              Export
            </button>

            <button
              onClick={() => setShowSchedulePreview(!showSchedulePreview)}
              className="px-3 py-2 text-xs bg-muted hover:bg-muted/80 text-foreground rounded-lg flex items-center gap-1 transition-colors"
            >
              <FileText className="w-4 h-4" />
              Schedule 112A
            </button>
          </div>
        </div>

        {/* Row 2: Category Filter */}
        <div className="flex gap-2 flex-wrap">
          <div className="flex gap-1 bg-muted rounded-lg p-1">
            {(['all', 'stcg', 'ltcg'] as const).map(cat => (
              <button
                key={cat}
                onClick={() => { setCategoryFilter(cat); setPage(1); }}
                className={`px-3 py-1 text-xs font-medium rounded transition-colors ${
                  categoryFilter === cat 
                    ? 'bg-primary text-primary-foreground' 
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                {getCategoryLabel(cat)}
              </button>
            ))}
          </div>

          {/* Gain/Loss Filter */}
          <div className="flex gap-1 bg-muted rounded-lg p-1">
            {(['all', 'gains', 'losses'] as const).map(type => (
              <button
                key={type}
                onClick={() => { setGainLossFilter(type); setPage(1); }}
                className={`px-3 py-1 text-xs font-medium rounded transition-colors ${
                  gainLossFilter === type 
                    ? 'bg-primary text-primary-foreground' 
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                {getGainLossLabel(type)}
              </button>
            ))}
          </div>

          {/* Holding Period Filter */}
          <div className="flex gap-1 bg-muted rounded-lg p-1">
            {(['all', '0-30', '31-180', '181-365', '365+'] as const).map(bucket => (
              <button
                key={bucket}
                onClick={() => { setHoldingBucketFilter(bucket as any); setPage(1); }}
                className={`px-2 py-1 text-xs font-medium rounded transition-colors ${
                  holdingBucketFilter === bucket 
                    ? 'bg-primary text-primary-foreground' 
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                {bucket === 'all' ? 'All Holding' : `${bucket}d`}
              </button>
            ))}
          </div>
        </div>

        {/* Row 3: Quarter + Approaching LTCG */}
        <div className="flex gap-2 flex-wrap items-center">
          <div className="flex gap-1 bg-muted rounded-lg p-1">
            {(['fy', 'q1', 'q2', 'q3', 'q4'] as const).map(q => (
              <button
                key={q}
                onClick={() => { setQuarterFilter(q); setPage(1); }}
                className={`px-2 py-1 text-xs font-medium rounded transition-colors ${
                  quarterFilter === q 
                    ? 'bg-primary text-primary-foreground' 
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                {q === 'fy' ? 'FY' : q.toUpperCase()}
              </button>
            ))}
          </div>

          {/* Approaching LTCG Window */}
          <button
            onClick={() => setShowApproachingOnly(!showApproachingOnly)}
            className={`px-3 py-1 text-xs font-medium rounded flex items-center gap-1 transition-colors ${
              showApproachingOnly 
                ? 'bg-warning-amber/20 text-warning-amber border border-warning-amber/50' 
                : 'bg-muted text-muted-foreground hover:text-foreground'
            }`}
          >
            <Leaf className="w-3.5 h-3.5" />
            Converting in {approachingLTCGWindow}d
          </button>
          {showApproachingOnly && (
            <select
              value={approachingLTCGWindow}
              onChange={(e) => setApproachingLTCGWindow(Number(e.target.value) as any)}
              className="px-2 py-1 text-xs bg-muted border border-border rounded text-foreground"
            >
              <option value={30}>30 days</option>
              <option value={60}>60 days</option>
              <option value={90}>90 days</option>
            </select>
          )}
        </div>
      </div>

      {/* Schedule 112A Preview */}
      {showSchedulePreview && (
        <div className="card-finance p-4">
          <h3 className="font-medium text-foreground mb-3 flex items-center gap-2">
            <FileText className="w-4 h-4" />
            Schedule 112A Preview
          </h3>
          <div className="overflow-x-auto text-xs">
            <table className="w-full">
              <thead>
                <tr className="border-b border-border">
                  <th className="px-3 py-2 text-left text-muted-foreground">ISIN / Stock</th>
                  <th className="px-3 py-2 text-left text-muted-foreground">Qty</th>
                  <th className="px-3 py-2 text-right text-muted-foreground">Sale Price</th>
                  <th className="px-3 py-2 text-right text-muted-foreground">Cost Acq.</th>
                  <th className="px-3 py-2 text-right text-muted-foreground">Gain/(Loss)</th>
                  <th className="px-3 py-2 text-right text-muted-foreground">Tax @ Rate</th>
                </tr>
              </thead>
              <tbody>
                {sortedTrades.map(t => (
                  <tr key={t.id} className="border-b border-border/50">
                    <td className="px-3 py-2 font-mono">{t.symbol}</td>
                    <td className="px-3 py-2 font-mono">{t.quantity}</td>
                    <td className="px-3 py-2 text-right font-mono">₹{(t.sellPrice || 0).toLocaleString('en-IN', {maximumFractionDigits: 2})}</td>
                    <td className="px-3 py-2 text-right font-mono">₹{(t.buyPrice * t.quantity).toLocaleString('en-IN', {maximumFractionDigits: 0})}</td>
                    <td className="px-3 py-2 text-right">
                      <MoneyDisplay value={Math.round(t.pnl)} className="text-xs" />
                    </td>
                    <td className="px-3 py-2 text-right">
                      <span className="font-mono text-xs text-primary">₹{Math.round(t.tax).toLocaleString('en-IN')}</span>
                      <span className="text-xs text-muted-foreground ml-1">({t.category === 'STCG' ? '20%' : '12.5%'})</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Trade Table */}
      <div className="card-finance overflow-hidden">
        {viewMode === 'trade' ? (
          <>
            {/* Trade View */}
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border">
                    <th className="px-4 py-3 text-left text-xs text-muted-foreground font-medium">Symbol</th>
                    <th className="px-4 py-3 text-left text-xs text-muted-foreground font-medium">Buy Date</th>
                    <th className="px-4 py-3 text-left text-xs text-muted-foreground font-medium">Sell Date</th>
                    <th
                      onClick={() => toggleSort('holding')}
                      className="px-4 py-3 text-left text-xs text-muted-foreground font-medium cursor-pointer hover:text-foreground"
                    >
                      Holding {sortKey === 'holding' && (sortDir === 'asc' ? '↑' : '↓')}
                    </th>
                    <th className="px-4 py-3 text-left text-xs text-muted-foreground font-medium">Qty</th>
                    <th className="px-4 py-3 text-left text-xs text-muted-foreground font-medium">Buy Price</th>
                    <th className="px-4 py-3 text-left text-xs text-muted-foreground font-medium">Sell Price</th>
                    <th
                      onClick={() => toggleSort('pnl')}
                      className="px-4 py-3 text-left text-xs text-muted-foreground font-medium cursor-pointer hover:text-foreground"
                    >
                      P&L {sortKey === 'pnl' && (sortDir === 'asc' ? '↑' : '↓')}
                    </th>
                    <th
                      onClick={() => toggleSort('tax')}
                      className="px-4 py-3 text-left text-xs text-muted-foreground font-medium cursor-pointer hover:text-foreground"
                    >
                      Tax Impact {sortKey === 'tax' && (sortDir === 'asc' ? '↑' : '↓')}
                    </th>
                    <th className="px-4 py-3 text-left text-xs text-muted-foreground font-medium">Category</th>
                    <th className="px-4 py-3 text-center text-xs text-muted-foreground font-medium">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {paginated.map(t => (
                    <tr key={t.id} className="border-b border-border/50 hover:bg-muted/20 transition-colors">
                      <td className="px-4 py-3 font-medium text-foreground">
                        {t.symbol}
                        {t.isGrandfathered && <span className="ml-1 inline-block px-1.5 py-0.5 text-xs bg-primary/20 text-primary rounded font-mono font-bold">GF</span>}
                      </td>
                      <td className="px-4 py-3 text-muted-foreground font-mono text-xs">{t.buyDate.toLocaleDateString('en-IN')}</td>
                      <td className="px-4 py-3 text-muted-foreground font-mono text-xs">{t.sellDate?.toLocaleDateString('en-IN')}</td>
                      <td className="px-4 py-3 font-mono text-xs text-muted-foreground">
                        {t.holdingPeriod}d
                        {t.hoursUntilLTCG !== undefined && t.hoursUntilLTCG <= (approachingLTCGWindow * 24) && (
                          <div className="text-warning-amber text-xs mt-0.5 inline-flex items-center gap-1" title={`Will convert to LTCG in ${Math.ceil(t.hoursUntilLTCG/24)} days. Save ₹${Math.round(t.pnl * (0.2 - 0.125)).toLocaleString('en-IN')}`}>
                            <Zap className="w-3 h-3" />
                            {Math.ceil(t.hoursUntilLTCG / 24)}d to LTCG
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-foreground">{t.quantity}</td>
                      <td className="px-4 py-3 font-mono text-xs text-muted-foreground">₹{t.buyPrice.toLocaleString('en-IN')}</td>
                      <td className="px-4 py-3 font-mono text-xs text-foreground">₹{t.sellPrice?.toLocaleString('en-IN')}</td>
                      <td className="px-4 py-3">
                        <MoneyDisplay value={Math.round(t.pnl)} showSign className="text-xs" />
                      </td>
                      <td className="px-4 py-3">
                        <MoneyDisplay value={Math.round(t.tax)} className="text-xs" />
                      </td>
                      <td className="px-4 py-3">
                        <TaxBadge category={t.category} />
                      </td>
                      <td className="px-4 py-3 text-center">
                        {t.isLoss && (
                          <button
                            title="Harvest this loss"
                            className="inline-flex items-center justify-center px-2 py-1 text-xs bg-destructive/10 text-destructive rounded hover:bg-destructive/20 transition-colors"
                          >
                            <Leaf className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div className="flex items-center justify-between px-4 py-3 border-t border-border">
              <span className="text-xs text-muted-foreground">
                Showing {(page - 1) * perPage + 1}–{Math.min(page * perPage, sortedTrades.length)} of {sortedTrades.length} trades
              </span>
              <div className="flex gap-2">
                <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1} className="px-3 py-1 text-xs bg-muted text-muted-foreground rounded disabled:opacity-30">Prev</button>
                <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages} className="px-3 py-1 text-xs bg-muted text-muted-foreground rounded disabled:opacity-30">Next</button>
              </div>
            </div>
          </>
        ) : (
          <>
            {/* Stock View */}
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border">
                    <th className="px-4 py-3 text-left text-xs text-muted-foreground font-medium w-12"></th>
                    <th
                      onClick={() => toggleSort('symbol')}
                      className="px-4 py-3 text-left text-xs text-muted-foreground font-medium cursor-pointer hover:text-foreground"
                    >
                      Stock {sortKey === 'symbol' && (sortDir === 'asc' ? '↑' : '↓')}
                    </th>
                    <th className="px-4 py-3 text-right text-xs text-muted-foreground font-medium">STCG Gains</th>
                    <th className="px-4 py-3 text-right text-xs text-muted-foreground font-medium">LTCG Gains</th>
                    <th
                      onClick={() => toggleSort('pnl')}
                      className="px-4 py-3 text-right text-xs text-muted-foreground font-medium cursor-pointer hover:text-foreground"
                    >
                      Total P&L {sortKey === 'pnl' && (sortDir === 'asc' ? '↑' : '↓')}
                    </th>
                    <th className="px-4 py-3 text-center text-xs text-muted-foreground font-medium">Lots</th>
                    <th className="px-4 py-3 text-center text-xs text-muted-foreground font-medium">Tax Efficiency</th>
                  </tr>
                </thead>
                <tbody>
                  {stockAggregated.map(stock => (
                    <tbody key={stock.symbol}>
                      <tr className="border-b border-border/50 hover:bg-muted/20 transition-colors">
                        <td className="px-4 py-3">
                          <button
                            onClick={() => toggleGroup(stock.symbol)}
                            className="inline-flex items-center justify-center w-6 h-6 hover:bg-muted rounded transition-colors"
                          >
                            {expandedGroups.has(stock.symbol) ? (
                              <ChevronUp className="w-4 h-4 text-muted-foreground" />
                            ) : (
                              <ChevronDown className="w-4 h-4 text-muted-foreground" />
                            )}
                          </button>
                        </td>
                        <td className="px-4 py-3 font-medium text-foreground">{stock.symbol}</td>
                        <td className="px-4 py-3 text-right">
                          <MoneyDisplay value={Math.round(stock.stcgGains)} className="text-xs" />
                        </td>
                        <td className="px-4 py-3 text-right">
                          <MoneyDisplay value={Math.round(stock.ltcgGains)} className="text-xs" />
                        </td>
                        <td className="px-4 py-3 text-right">
                          <MoneyDisplay value={Math.round(stock.totalPnL)} showSign className="text-xs font-medium" />
                        </td>
                        <td className="px-4 py-3 text-center text-xs text-muted-foreground font-mono">{stock.lotCount}</td>
                        <td className="px-4 py-3 text-center">
                          <span className={getTaxEfficiencyBadgeClass(stock.taxEfficiency)}>
                            {getTaxEfficiencyLabel(stock.taxEfficiency)}
                          </span>
                        </td>
                      </tr>
                      {expandedGroups.has(stock.symbol) && (
                        stock.trades.map(t => (
                          <tr key={t.id} className="border-b border-border/50 bg-muted/30">
                            <td></td>
                            <td className="px-4 py-3 text-xs text-muted-foreground flex items-center gap-1">
                              <span className="text-muted-foreground ml-2">└─</span>
                              {t.buyDate.toLocaleDateString('en-IN')} → {t.sellDate?.toLocaleDateString('en-IN')}
                            </td>
                            <td className="px-4 py-3 text-right text-xs">
                              {t.category === 'STCG' && t.pnl > 0 ? <MoneyDisplay value={Math.round(t.pnl)} className="text-xs" /> : '-'}
                            </td>
                            <td className="px-4 py-3 text-right text-xs">
                              {t.category === 'LTCG' && t.pnl > 0 ? <MoneyDisplay value={Math.round(t.pnl)} className="text-xs" /> : '-'}
                            </td>
                            <td className="px-4 py-3 text-right text-xs">
                              <MoneyDisplay value={Math.round(t.pnl)} showSign className="text-xs" />
                            </td>
                            <td className="px-4 py-3 text-center text-xs text-muted-foreground">{t.quantity} @ ₹{t.buyPrice.toLocaleString('en-IN')}</td>
                            <td></td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
