import { useStore } from '@/store/useStore';
import { useSimulationStore } from '@/store/simulationStore';
import { useMemo, useState } from 'react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
} from 'recharts';

const fmt = (n: number) => `₹${Math.round(n).toLocaleString('en-IN')}`;
const MONTHS = ['Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec', 'Jan', 'Feb', 'Mar'];

export default function TaxProjectionChart() {
  const { trades, computedTax, selectedFY } = useStore();
  const { simulatedTrades } = useSimulationStore();
  const [includeSimulated, setIncludeSimulated] = useState(false);

  const chartData = useMemo(() => {
    const fyParts = selectedFY.split('-');
    const startYear = parseInt(fyParts[0].length === 2 ? '20' + fyParts[0] : fyParts[0]);
    const today = new Date();

    // Build monthly cumulative tax from actual trades
    const monthlyTax: number[] = new Array(12).fill(0);

    trades.forEach((t) => {
      if (!t.sellDate) return;
      const d = t.sellDate instanceof Date ? t.sellDate : new Date(t.sellDate as unknown as string);
      const m = d.getMonth();
      // Map to FY month index: Apr=0, ..., Mar=11
      const fyMonth = m >= 3 ? m - 3 : m + 9;
      const pnl = t.sellPrice ? (t.sellPrice - t.buyPrice) * t.quantity - t.brokerage : 0;
      const hp = t.holdingPeriod ?? Math.floor((d.getTime() - t.buyDate.getTime()) / 86400000);
      const rate = hp >= 365 ? 0.125 : 0.2;
      if (pnl > 0) monthlyTax[fyMonth] += pnl * rate;
    });

    // Cumulative
    let cumTax = 0;
    const currentFYMonth = today.getMonth() >= 3 ? today.getMonth() - 3 : today.getMonth() + 9;

    // Average monthly tax for projection
    const monthsTraded = currentFYMonth + 1;
    const totalActualTax = monthlyTax.slice(0, monthsTraded).reduce((a, b) => a + b, 0);
    const avgMonthly = monthsTraded > 0 ? totalActualTax / monthsTraded : 0;

    // Simulated trade impact
    const simImpact = includeSimulated
      ? simulatedTrades.reduce((s, t) => s + t.taxImpact, 0)
      : 0;

    const data = MONTHS.map((month, i) => {
      const isActual = i <= currentFYMonth;
      cumTax += monthlyTax[i] || 0;
      const projected = isActual ? null : cumTax + avgMonthly * (i - currentFYMonth) + (i === 11 ? simImpact : 0);

      return {
        month,
        actual: isActual ? Math.round(cumTax) : null,
        projected: isActual ? Math.round(cumTax) : Math.round(projected!),
      };
    });

    return { data, projectedEnd: data[11]?.projected || Math.round(cumTax + avgMonthly * (11 - currentFYMonth) + simImpact) };
  }, [trades, selectedFY, simulatedTrades, includeSimulated]);

  return (
    <div className="card-finance p-5 space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold text-foreground">Projected Tax by March 31st</h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            Based on your trading velocity so far this year
          </p>
        </div>
        <label className="flex items-center gap-2 text-xs text-muted-foreground cursor-pointer">
          <input
            type="checkbox"
            checked={includeSimulated}
            onChange={(e) => setIncludeSimulated(e.target.checked)}
            className="rounded border-border"
          />
          Include simulated trades
        </label>
      </div>

      <div className="h-48 md:h-64">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={chartData.data} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id="actualGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="hsl(163, 100%, 42%)" stopOpacity={0.3} />
                <stop offset="95%" stopColor="hsl(163, 100%, 42%)" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="projGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="hsl(239, 84%, 67%)" stopOpacity={0.2} />
                <stop offset="95%" stopColor="hsl(239, 84%, 67%)" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(220, 26%, 14%)" />
            <XAxis dataKey="month" tick={{ fill: 'hsl(215, 20%, 65%)', fontSize: 11 }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fill: 'hsl(215, 20%, 65%)', fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={(v) => `₹${(v / 1000).toFixed(0)}k`} />
            <Tooltip
              contentStyle={{
                backgroundColor: 'hsl(220, 33%, 10%)',
                border: '1px solid hsl(0, 0%, 100%, 0.06)',
                borderRadius: '8px',
                fontSize: '12px',
              }}
              formatter={(value: number) => [fmt(value), '']}
              labelStyle={{ color: 'hsl(215, 20%, 65%)' }}
            />
            <ReferenceLine
              y={computedTax.totalTaxLiability}
              stroke="hsl(349, 91%, 61%)"
              strokeDasharray="4 4"
              strokeWidth={1}
            />
            <Area type="monotone" dataKey="actual" stroke="hsl(163, 100%, 42%)" fill="url(#actualGrad)" strokeWidth={2} connectNulls={false} dot={false} />
            <Area type="monotone" dataKey="projected" stroke="hsl(239, 84%, 67%)" fill="url(#projGrad)" strokeWidth={2} strokeDasharray="6 3" connectNulls dot={false} />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      <div className="text-center text-sm text-muted-foreground">
        At your current pace, your year-end tax will be{' '}
        <span className="text-foreground font-mono font-semibold">{fmt(chartData.projectedEnd)}</span>
      </div>
    </div>
  );
}
