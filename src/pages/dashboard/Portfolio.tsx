import { useMemo, useState } from 'react';
import Chart from 'react-apexcharts';
import { useStore } from '@/store/useStore';
import { Card } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { TrendingUp, TrendingDown, PieChart as PieChartIcon, BarChart3 } from 'lucide-react';
import { Button } from '@/components/ui/button';

const SECTOR_COLORS = [
  '#06b6d4', '#3b82f6', '#8b5cf6', '#ec4899', '#f59e0b',
  '#10b981', '#ef4444', '#6366f1', '#14b8a6', '#f97316',
];

const baseChartOptions = {
  theme: {
    mode: 'dark' as const,
  },
  chart: {
    toolbar: { show: false },
    background: 'transparent',
  },
  tooltip: {
    theme: 'dark' as const,
  },
};

export default function PortfolioPage() {
  const holdings = useStore(s => s.holdings);
  const [sortBy, setSortBy] = useState<'value' | 'return' | 'qty' | 'allocation'>('value');
  const [categoryFilter, setCategoryFilter] = useState<'all' | 'ltcg' | 'stcg'>('all');

  // Summary calculations
  const summary = useMemo(() => {
    const totalInvested = holdings.reduce((sum, h) => sum + (h.avgBuyPrice * h.quantity), 0);
    const totalMarketValue = holdings.reduce((sum, h) => sum + (h.currentPrice * h.quantity), 0);
    const totalGainLoss = totalMarketValue - totalInvested;
    const totalReturnPct = totalInvested > 0 ? (totalGainLoss / totalInvested) * 100 : 0;

    const ltcgHoldings = holdings.filter(h => h.category === 'LTCG');
    const stcgHoldings = holdings.filter(h => h.category === 'STCG');

    const ltcgValue = ltcgHoldings.reduce((sum, h) => sum + (h.currentPrice * h.quantity), 0);
    const stcgValue = stcgHoldings.reduce((sum, h) => sum + (h.currentPrice * h.quantity), 0);

    const ltcgInvested = ltcgHoldings.reduce((sum, h) => sum + (h.avgBuyPrice * h.quantity), 0);
    const stcgInvested = stcgHoldings.reduce((sum, h) => sum + (h.avgBuyPrice * h.quantity), 0);

    return {
      totalInvested,
      totalMarketValue,
      totalGainLoss,
      totalReturnPct,
      ltcgValue,
      stcgValue,
      ltcgInvested,
      stcgInvested,
      ltcgQty: ltcgHoldings.reduce((sum, h) => sum + h.quantity, 0),
      stcgQty: stcgHoldings.reduce((sum, h) => sum + h.quantity, 0),
      totalHoldings: holdings.length,
      ltcgHoldings: ltcgHoldings.length,
      stcgHoldings: stcgHoldings.length,
    };
  }, [holdings]);

  // Sector distribution
  const sectorData = useMemo(() => {
    const sectorMap: Record<string, { value: number; qty: number; gainLoss: number; return: number }> = {};

    holdings.forEach(h => {
      const sector = h.symbol?.trim() || 'Other';
      if (!sectorMap[sector]) {
        sectorMap[sector] = { value: 0, qty: 0, gainLoss: 0, return: 0 };
      }
      const currentVal = h.currentPrice * h.quantity;
      const investedVal = h.avgBuyPrice * h.quantity;
      const gainLoss = currentVal - investedVal;

      sectorMap[sector].value += currentVal;
      sectorMap[sector].qty += h.quantity;
      sectorMap[sector].gainLoss += gainLoss;
      sectorMap[sector].return += investedVal > 0 ? (gainLoss / investedVal) * 100 : 0;
    });

    return Object.entries(sectorMap)
      .map(([name, data]) => ({
        name,
        value: Math.round(data.value),
        qty: data.qty,
        gainLoss: Math.round(data.gainLoss),
        return: Math.round(data.return * 100) / 100,
      }))
      .sort((a, b) => b.value - a.value);
  }, [holdings]);

  // LTCG vs STCG breakdown
  const categoryData = useMemo(() => {
    return [
      { name: 'LTCG', value: Math.round(summary.ltcgValue), qty: summary.ltcgQty, fill: '#10b981' },
      { name: 'STCG', value: Math.round(summary.stcgValue), qty: summary.stcgQty, fill: '#f59e0b' },
    ];
  }, [summary]);

  // Top 10 holdings
  const topHoldings = useMemo(() => {
    return [...holdings]
      .sort((a, b) => {
        const aVal = a.currentPrice * a.quantity;
        const bVal = b.currentPrice * b.quantity;
        return bVal - aVal;
      })
      .slice(0, 10)
      .map(h => ({
        symbol: h.symbol,
        value: Math.round(h.currentPrice * h.quantity),
        qty: h.quantity,
        return: Math.round(((h.currentPrice - h.avgBuyPrice) / h.avgBuyPrice * 100) * 100) / 100,
        category: h.category,
      }));
  }, [holdings]);

  // Gain/Loss breakdown
  const gainLossData = useMemo(() => {
    const gains = holdings.filter(h => (h.currentPrice - h.avgBuyPrice) * h.quantity > 0);
    const losses = holdings.filter(h => (h.currentPrice - h.avgBuyPrice) * h.quantity < 0);

    return [
      {
        name: 'Gains',
        value: Math.round(gains.reduce((sum, h) => sum + ((h.currentPrice - h.avgBuyPrice) * h.quantity), 0)),
        count: gains.length,
      },
      {
        name: 'Losses',
        value: Math.abs(Math.round(losses.reduce((sum, h) => sum + ((h.currentPrice - h.avgBuyPrice) * h.quantity), 0))),
        count: losses.length,
      },
    ];
  }, [holdings]);

  // Sorted holdings for table
  const sortedHoldings = useMemo(() => {
    let filtered = [...holdings];
    
    // Apply category filter
    if (categoryFilter === 'ltcg') {
      filtered = filtered.filter(h => h.category === 'LTCG');
    } else if (categoryFilter === 'stcg') {
      filtered = filtered.filter(h => h.category === 'STCG');
    }
    
    // Create new sorted array without mutating
    const sorted = [...filtered];
    sorted.sort((a, b) => {
      switch (sortBy) {
        case 'value':
          return (b.currentPrice * b.quantity) - (a.currentPrice * a.quantity);
        case 'return': {
          const aReturn = ((a.currentPrice - a.avgBuyPrice) / a.avgBuyPrice) * 100;
          const bReturn = ((b.currentPrice - b.avgBuyPrice) / b.avgBuyPrice) * 100;
          return bReturn - aReturn;
        }
        case 'qty':
          return b.quantity - a.quantity;
        case 'allocation':
          return (b.currentPrice * b.quantity / summary.totalMarketValue) - (a.currentPrice * a.quantity / summary.totalMarketValue);
        default:
          return 0;
      }
    });
    return sorted;
  }, [holdings, sortBy, summary.totalMarketValue, categoryFilter]);

  const formatCurrency = (val: number) => `₹${(val / 100000).toFixed(1)}L`;
  const formatPercent = (val: number) => `${val > 0 ? '+' : ''}${val.toFixed(2)}%`;
  
  const getSortButtonLabel = (key: 'value' | 'return' | 'qty' | 'allocation') => {
    switch (key) {
      case 'value': return 'Value';
      case 'return': return 'Return';
      case 'qty': return 'Qty';
      case 'allocation': return 'Allocation';
      default: return '';
    }
  };

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card className="p-4 bg-gradient-to-br from-slate-900 to-slate-800 border-slate-700">
          <div className="mb-2 text-xs text-muted-foreground">Total Invested</div>
          <div className="text-2xl font-bold text-white">{formatCurrency(summary.totalInvested)}</div>
          <div className="mt-1 text-xs text-slate-400">{summary.totalHoldings} holdings</div>
        </Card>

        <Card className="p-4 bg-gradient-to-br from-slate-900 to-slate-800 border-slate-700">
          <div className="mb-2 text-xs text-muted-foreground">Current Value</div>
          <div className="text-2xl font-bold text-white">{formatCurrency(summary.totalMarketValue)}</div>
          <div className="mt-1 text-xs text-slate-400">Real-time market prices</div>
        </Card>

        <Card className="p-4 bg-gradient-to-br from-slate-900 to-slate-800 border-slate-700">
          <div className="mb-2 text-xs text-muted-foreground">Overall Gain/Loss</div>
          <div className={`text-2xl font-bold ${summary.totalGainLoss >= 0 ? 'text-green-400' : 'text-red-400'}`}>
            {formatCurrency(Math.abs(summary.totalGainLoss))}
          </div>
          <div className={`text-xs mt-1 flex items-center gap-1 ${summary.totalGainLoss >= 0 ? 'text-green-400' : 'text-red-400'}`}>
            {summary.totalGainLoss >= 0 ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
            {formatPercent(summary.totalReturnPct)}
          </div>
        </Card>

        <Card className="p-4 bg-gradient-to-br from-slate-900 to-slate-800 border-slate-700">
          <div className="mb-2 text-xs text-muted-foreground">Taxable Categories</div>
          <div className="space-y-1">
            <div className="flex justify-between text-sm">
              <span className="text-green-400">LTCG</span>
              <span className="font-semibold text-white">{summary.ltcgHoldings}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-amber-400">STCG</span>
              <span className="font-semibold text-white">{summary.stcgHoldings}</span>
            </div>
          </div>
        </Card>
      </div>

      {/* Charts */}
      <Tabs defaultValue="allocation" className="space-y-4">
        <TabsList className="grid w-full grid-cols-2 sm:grid-cols-4">
          <TabsTrigger value="allocation" className="text-xs">
            <PieChartIcon className="w-3 h-3 mr-2" />
            Allocation
          </TabsTrigger>
          <TabsTrigger value="top-holdings" className="text-xs">
            <BarChart3 className="w-3 h-3 mr-2" />
            Top Holdings
          </TabsTrigger>
          <TabsTrigger value="category-split" className="text-xs">
            <PieChartIcon className="w-3 h-3 mr-2" />
            Category Split
          </TabsTrigger>
          <TabsTrigger value="performance" className="text-xs">
            <TrendingUp className="w-3 h-3 mr-2" />
            Performance
          </TabsTrigger>
        </TabsList>

        {/* Allocation by Symbol */}
        <TabsContent value="allocation">
          <Card className="p-6 bg-slate-900/50 border-slate-800">
            <h3 className="mb-4 text-sm font-semibold">Holdings Distribution (Top 10)</h3>
            <div style={{ height: '300px' }}>
              <Chart
                type="pie"
                series={sectorData.slice(0, 10).map(d => d.value)}
                options={{
                  ...baseChartOptions,
                  colors: sectorData.slice(0, 10).map((_, idx) => SECTOR_COLORS[idx % SECTOR_COLORS.length]),
                  labels: sectorData.slice(0, 10).map(d => `${d.name}`),
                  legend: {
                    position: 'bottom',
                    labels: { colors: '#94a3b8' },
                  },
                  tooltip: {
                    theme: 'dark',
                    y: {
                      formatter: (value: number) => `₹${value.toLocaleString()}`,
                    },
                  },
                } as any}
                height="100%"
              />
            </div>
          </Card>
        </TabsContent>

        {/* Top 10 Holdings */}
        <TabsContent value="top-holdings">
          <Card className="p-6 bg-slate-900/50 border-slate-800">
            <h3 className="mb-4 text-sm font-semibold">Top 10 Holdings by Market Value</h3>
            <div style={{ height: '300px' }}>
              <Chart
                type="bar"
                series={[{
                  name: 'Value',
                  data: topHoldings.map(h => h.value),
                }]}
                options={{
                  ...baseChartOptions,
                  xaxis: {
                    categories: topHoldings.map(h => h.symbol),
                  },
                  yaxis: {
                    labels: {
                      formatter: (value: number) => `₹${(value / 100000).toFixed(0)}L`,
                      style: { colors: '#94a3b8' },
                    },
                  },
                  colors: ['#3b82f6'],
                  plotOptions: {
                    bar: { borderRadius: 4 },
                  },
                } as any}
                height="100%"
              />
            </div>
          </Card>
        </TabsContent>

        {/* LTCG vs STCG */}
        <TabsContent value="category-split">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <Card className="p-6 bg-slate-900/50 border-slate-800">
              <h3 className="mb-4 text-sm font-semibold">Market Value Distribution</h3>
              <div style={{ height: '300px' }}>
                <Chart
                  type="pie"
                  series={categoryData.map(d => d.value)}
                  options={{
                    ...baseChartOptions,
                    labels: categoryData.map(d => d.name),
                    colors: categoryData.map(d => d.fill),
                    legend: {
                      position: 'bottom',
                      labels: { colors: '#94a3b8' },
                    },
                    tooltip: {
                      theme: 'dark',
                      y: {
                        formatter: (value: number) => `₹${value.toLocaleString()}`,
                      },
                    },
                  } as any}
                  height="100%"
                />
              </div>
            </Card>

            <Card className="p-6 bg-slate-900/50 border-slate-800">
              <h3 className="mb-4 text-sm font-semibold">Quantity Distribution</h3>
              <div className="space-y-4">
                <div>
                  <div className="flex justify-between mb-2">
                    <span className="text-sm text-green-400">LTCG Holdings</span>
                    <span className="text-sm font-semibold">{summary.ltcgQty.toLocaleString()}</span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-slate-700">
                    <div
                      className="h-2 bg-green-500 rounded-full"
                      style={{ width: `${(summary.ltcgQty / (summary.ltcgQty + summary.stcgQty)) * 100}%` }}
                    />
                  </div>
                </div>
                <div>
                  <div className="flex justify-between mb-2">
                    <span className="text-sm text-amber-400">STCG Holdings</span>
                    <span className="text-sm font-semibold">{summary.stcgQty.toLocaleString()}</span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-slate-700">
                    <div
                      className="h-2 rounded-full bg-amber-500"
                      style={{ width: `${(summary.stcgQty / (summary.ltcgQty + summary.stcgQty)) * 100}%` }}
                    />
                  </div>
                </div>
              </div>

              <div className="pt-6 mt-6 space-y-2 text-sm border-t border-slate-700">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">LTCG Value</span>
                  <span className="font-semibold text-green-400">{formatCurrency(summary.ltcgValue)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">STCG Value</span>
                  <span className="font-semibold text-amber-400">{formatCurrency(summary.stcgValue)}</span>
                </div>
              </div>
            </Card>
          </div>
        </TabsContent>

        {/* Performance */}
        <TabsContent value="performance">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <Card className="p-6 bg-slate-900/50 border-slate-800">
              <h3 className="mb-4 text-sm font-semibold">Gains vs Losses</h3>
              <div style={{ height: '300px' }}>
                <Chart
                  type="bar"
                  series={[{
                    name: 'Value',
                    data: gainLossData.map(d => d.value),
                  }]}
                  options={{
                    ...baseChartOptions,
                    xaxis: {
                      categories: gainLossData.map(d => d.name),
                    },
                    yaxis: {
                      labels: {
                        formatter: (value: number) => `₹${(value / 100000).toFixed(0)}L`,
                        style: { colors: '#94a3b8' },
                      },
                    },
                    colors: ['#10b981'],
                    plotOptions: {
                      bar: { borderRadius: 4 },
                    },
                  } as any}
                  height="100%"
                />
              </div>
            </Card>

            <Card className="p-6 bg-slate-900/50 border-slate-800">
              <h3 className="mb-4 text-sm font-semibold">Return Distribution</h3>
              <div className="space-y-3">
                {gainLossData.map((item) => (
                  <div key={item.name}>
                    <div className="flex justify-between mb-2">
                      <span className="text-sm">{item.name}</span>
                      <span className={`text-sm font-semibold ${item.name === 'Gains' ? 'text-green-400' : 'text-red-400'}`}>
                        {formatCurrency(item.value)} ({item.count} holdings)
                      </span>
                    </div>
                    <div className="w-full h-3 rounded-full bg-slate-700">
                      <div
                        className={`h-3 rounded-full ${item.name === 'Gains' ? 'bg-green-500' : 'bg-red-500'}`}
                        style={{
                          width: `${(item.value / Math.max(...gainLossData.map(d => d.value))) * 100}%`
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        </TabsContent>
      </Tabs>

      {/* Holdings Table */}
      <Card className="p-6 bg-slate-900/50 border-slate-800">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-semibold">All Holdings</h3>
          <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center">
            <Select value={categoryFilter} onValueChange={(value) => setCategoryFilter(value as 'all' | 'ltcg' | 'stcg')}>
              <SelectTrigger className="w-32 text-xs h-9">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All</SelectItem>
                <SelectItem value="ltcg">LTCG Only</SelectItem>
                <SelectItem value="stcg">STCG Only</SelectItem>
              </SelectContent>
            </Select>

            <div className="flex flex-wrap gap-2">
              {(['value', 'return', 'qty', 'allocation'] as const).map(key => (
                <Button
                  key={key}
                  size="sm"
                  variant={sortBy === key ? 'default' : 'outline'}
                  onClick={() => setSortBy(key)}
                  className="text-xs"
                >
                  {getSortButtonLabel(key)}
                </Button>
              ))}
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="border-b border-slate-700">
              <tr className="text-muted-foreground">
                <th className="px-3 py-2 text-left">Symbol</th>
                <th className="px-3 py-2 text-right">Qty</th>
                <th className="hidden px-3 py-2 text-right md:table-cell">Avg Price</th>
                <th className="hidden px-3 py-2 text-right md:table-cell">Current Price</th>
                <th className="hidden px-3 py-2 text-right lg:table-cell">Invested</th>
                <th className="hidden px-3 py-2 text-right lg:table-cell">Current Value</th>
                <th className="px-3 py-2 text-right">Gain/Loss</th>
                <th className="px-3 py-2 text-right">Return %</th>
                <th className="px-3 py-2 text-center">Allocation</th>
                <th className="px-3 py-2 text-center">Category</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-700">
              {sortedHoldings.map((h) => {
                const invested = h.avgBuyPrice * h.quantity;
                const current = h.currentPrice * h.quantity;
                const gainLoss = current - invested;
                const returnPct = invested > 0 ? (gainLoss / invested) * 100 : 0;
                const allocation = (current / summary.totalMarketValue) * 100;

                return (
                  <tr key={h.symbol} className="transition-colors hover:bg-slate-800/50">
                    <td className="px-3 py-3 font-medium">{h.symbol}</td>
                    <td className="px-3 py-3 text-right">{h.quantity.toLocaleString()}</td>
                    <td className="hidden px-3 py-3 text-right md:table-cell">₹{h.avgBuyPrice.toFixed(2)}</td>
                    <td className="hidden px-3 py-3 text-right md:table-cell">₹{h.currentPrice.toFixed(2)}</td>
                    <td className="hidden px-3 py-3 text-right lg:table-cell">{formatCurrency(invested)}</td>
                    <td className="hidden px-3 py-3 text-right lg:table-cell">{formatCurrency(current)}</td>
                    <td className={`py-3 px-3 text-right font-semibold ${gainLoss >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                      {gainLoss >= 0 ? '+' : ''}{formatCurrency(gainLoss)}
                    </td>
                    <td className={`py-3 px-3 text-right font-semibold ${returnPct >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                      {returnPct >= 0 ? '+' : ''}{returnPct.toFixed(2)}%
                    </td>
                    <td className="px-3 py-3 text-center text-muted-foreground">{allocation.toFixed(1)}%</td>
                    <td className="px-3 py-3 text-center">
                      <span className={`px-2 py-1 rounded text-xs font-semibold ${
                        h.category === 'LTCG' ? 'bg-green-500/20 text-green-400' : 'bg-amber-500/20 text-amber-400'
                      }`}>
                        {h.category}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
