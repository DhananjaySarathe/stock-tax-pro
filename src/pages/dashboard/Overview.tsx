import { useStore } from '@/store/useStore';
import { GlowCard } from '@/components/GlowCard';
import { CountUpNumber } from '@/components/CountUpNumber';
import Chart from 'react-apexcharts';
import { useNavigate } from 'react-router-dom';
import { Scissors, TrendingUp, AlertTriangle } from 'lucide-react';

const COLORS = { STCG: '#F43F5E', LTCG: '#00D4AA', INTRADAY: '#F59E0B', FNO: '#6366F1' };

export default function Overview() {
  const { computedTax, trades, holdings } = useStore();
  const navigate = useNavigate();

  const totalPnL = trades.reduce((sum, t) => {
    if (!t.sellPrice) return sum;
    return sum + (t.sellPrice - t.buyPrice) * t.quantity - t.brokerage;
  }, 0);

  // Donut data
  const donutData = [
    { name: 'STCG', value: Math.max(0, computedTax.stcgGains - computedTax.stcgLosses) },
    { name: 'LTCG', value: Math.max(0, computedTax.ltcgGains - computedTax.ltcgLosses) },
    { name: 'Intraday', value: Math.max(0, computedTax.intradayIncome) },
    { name: 'F&O', value: Math.max(0, computedTax.fnoIncome) },
  ].filter(d => d.value > 0);

  // Monthly P&L
  const monthlyPnL = Array.from({ length: 12 }, (_, i) => {
    const month = (i + 3) % 12; // FY starts April
    const monthTrades = trades.filter(t => t.sellDate?.getMonth() === month);
    const pnl = monthTrades.reduce((s, t) => s + (t.sellPrice - t.buyPrice) * t.quantity - t.brokerage, 0);
    const names = ['Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec', 'Jan', 'Feb', 'Mar'];
    return { month: names[i], pnl: Math.round(pnl) };
  });

  // Action items
  const harvestable = holdings.filter(h => h.unrealizedPnL < 0);
  const totalHarvestable = harvestable.reduce((s, h) => s + Math.abs(h.unrealizedPnL), 0);
  const ltcgExemptionRemaining = 125000 - computedTax.ltcgExemptionUsed;

  return (
    <div className="space-y-6 animate-fade-in">
      {/* KPI Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <GlowCard color="teal">
          <div className="text-xs text-muted-foreground uppercase tracking-wider mb-2">Total Tax Liability</div>
          <CountUpNumber target={computedTax.totalTaxLiability} className="text-3xl font-bold text-primary" />
        </GlowCard>
        <GlowCard>
          <div className="text-xs text-muted-foreground uppercase tracking-wider mb-2">Net Realized P&L</div>
          <CountUpNumber target={Math.round(totalPnL)} className={`text-3xl font-bold ${totalPnL >= 0 ? 'text-primary' : 'text-destructive'}`} />
        </GlowCard>
        <GlowCard color="red">
          <div className="text-xs text-muted-foreground uppercase tracking-wider mb-2">STCG Tax</div>
          <CountUpNumber target={Math.round(computedTax.stcgTax)} className="text-3xl font-bold text-destructive" />
        </GlowCard>
        <GlowCard color="amber">
          <div className="text-xs text-muted-foreground uppercase tracking-wider mb-2">LTCG Tax</div>
          <CountUpNumber target={Math.round(computedTax.ltcgTax)} className="text-3xl font-bold text-foreground" />
          {ltcgExemptionRemaining > 0 && (
            <div className="text-xs text-primary mt-1 font-mono">₹{ltcgExemptionRemaining.toLocaleString('en-IN')} exemption remaining</div>
          )}
        </GlowCard>
      </div>

      {/* Middle Row */}
      <div className="grid lg:grid-cols-5 gap-6">
        {/* Donut */}
        <div className="lg:col-span-3 card-finance p-5">
          <h3 className="text-sm font-medium text-foreground mb-4">Tax Breakdown by Category</h3>
          <div className="h-64">
            <Chart
              type="donut"
              series={donutData.map(d => d.value)}
              options={{
                theme: {
                  mode: 'dark',
                },
                chart: {
                  toolbar: { show: false },
                  background: 'transparent',
                },
                labels: donutData.map(d => d.name),
                colors: donutData.map(d => COLORS[d.name as keyof typeof COLORS] || COLORS.STCG),
                legend: {
                  position: 'bottom',
                  labels: { colors: '#94a3b8' },
                },
                tooltip: {
                  theme: 'dark',
                  y: {
                    formatter: (value: number) => `₹${value.toLocaleString('en-IN')}`,
                  },
                },
                plotOptions: {
                  pie: {
                    donut: {
                      size: '65%',
                    },
                  },
                },
              } as any}
              height="100%"
            />
          </div>
          <div className="flex flex-wrap gap-4 justify-center">
            {donutData.map(d => (
              <div key={d.name} className="flex items-center gap-2 text-xs">
                <div className="w-2.5 h-2.5 rounded-full" style={{ background: COLORS[d.name as keyof typeof COLORS] }} />
                <span className="text-muted-foreground">{d.name}</span>
                <span className="font-mono text-foreground">₹{d.value.toLocaleString('en-IN')}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Action Items */}
        <div className="lg:col-span-2 card-finance p-5">
          <h3 className="text-sm font-medium text-primary mb-4">What To Do Now</h3>
          <div className="space-y-3">
            {harvestable.length > 0 && (
              <button onClick={() => navigate('/dashboard/harvesting')} className="w-full text-left p-3 rounded-lg bg-destructive/5 hover:bg-destructive/10 transition-colors">
                <div className="flex items-center gap-2">
                  <Scissors className="w-4 h-4 text-destructive" />
                  <span className="text-sm text-foreground">Harvest {harvestable.length} positions to save tax</span>
                </div>
                <p className="text-xs text-muted-foreground mt-1 font-mono">₹{totalHarvestable.toLocaleString('en-IN')} in unrealized losses</p>
              </button>
            )}
            {ltcgExemptionRemaining > 0 && (
              <button onClick={() => navigate('/dashboard/stcg-ltcg')} className="w-full text-left p-3 rounded-lg bg-primary/5 hover:bg-primary/10 transition-colors">
                <div className="flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-primary" />
                  <span className="text-sm text-foreground">LTCG exemption available</span>
                </div>
                <p className="text-xs text-muted-foreground mt-1 font-mono">₹{ltcgExemptionRemaining.toLocaleString('en-IN')} remaining</p>
              </button>
            )}
            <button onClick={() => navigate('/dashboard/categories')} className="w-full text-left p-3 rounded-lg bg-warning-amber/5 hover:bg-warning-amber/10 transition-colors">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-warning-amber" />
                <span className="text-sm text-foreground">Review F&O turnover</span>
              </div>
              <p className="text-xs text-muted-foreground mt-1">Check audit threshold status</p>
            </button>
          </div>
        </div>
      </div>

      {/* Monthly P&L */}
      <div className="card-finance p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-medium text-foreground">Monthly P&L — FY {useStore.getState().selectedFY}</h3>
          <div className="flex gap-3 text-xs">
            <div className="flex items-center gap-1.5">
              <div className="w-3 h-3 rounded-sm" style={{ background: '#00D4AA' }} />
              <span className="text-muted-foreground">Profit</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="w-3 h-3 rounded-sm" style={{ background: '#F43F5E' }} />
              <span className="text-muted-foreground">Loss</span>
            </div>
          </div>
        </div>
        <div className="h-80">
          <Chart
            type="bar"
            series={[{
              name: 'P&L',
              data: monthlyPnL.map(m => m.pnl),
            }]}
            options={{
              theme: {
                mode: 'dark',
              },
              chart: {
                toolbar: { show: false },
                background: 'transparent',
                sparkline: {
                  enabled: false,
                },
              },
              xaxis: {
                categories: monthlyPnL.map(m => m.month),
                labels: {
                  style: { colors: '#94a3b8', fontSize: '12px', fontWeight: 500 },
                },
                axisBorder: { show: false },
                axisTicks: { show: false },
              },
              yaxis: {
                labels: {
                  formatter: (value: number) => `₹${(value / 1000).toFixed(0)}k`,
                  style: { colors: '#94a3b8', fontSize: '11px' },
                },
                axisBorder: { show: false },
                axisTicks: { show: false },
              },
              plotOptions: {
                bar: {
                  borderRadius: 6,
                  columnWidth: '50%',
                  distributed: true,
                  dataLabels: {
                    position: 'top',
                    maxHeight: 300,
                  },
                },
              },
              dataLabels: {
                enabled: true,
                formatter: (value: number) => {
                  if (value === 0) return '';
                  return `₹${(value / 1000).toFixed(1)}k`;
                },
                offsetY: -25,
                style: {
                  fontSize: '11px',
                  fontWeight: 600,
                  colors: ['#00D4AA'],
                },
              },
              colors: monthlyPnL.map(d => d.pnl >= 0 ? '#00D4AA' : '#F43F5E'),
              grid: {
                show: true,
                strokeDashArray: 3,
                borderColor: 'rgba(255,255,255,0.04)',
                padding: {
                  bottom: 20,
                },
              },
              states: {
                hover: {
                  filter: {
                    type: 'darken',
                    value: 0.15,
                  },
                },
                active: {
                  filter: {
                    type: 'darken',
                    value: 0.15,
                  },
                },
              },
              tooltip: {
                theme: 'dark',
                y: {
                  formatter: (value: number) => `₹${value.toLocaleString('en-IN')}`,
                  title: {
                    formatter: () => '',
                  },
                },
                x: {
                  show: true,
                },
              },
            } as any}
            height="100%"
          />
        </div>
      </div>
    </div>
  );
}
