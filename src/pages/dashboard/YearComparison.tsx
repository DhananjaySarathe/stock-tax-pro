import { SectionHeader } from '@/components/SectionHeader';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';

export default function YearComparison() {
  // Mock multi-year data
  const data = [
    { fy: 'FY22', gains: 120000, tax: 18000 },
    { fy: 'FY23', gains: 85000, tax: 12000 },
    { fy: 'FY24', gains: 210000, tax: 38000 },
    { fy: 'FY25', gains: 280000, tax: 48000 },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      <SectionHeader title="Year-over-Year Comparison" subtitle="Track your trading performance and tax efficiency across financial years" />

      {/* Chart */}
      <div className="card-finance p-5">
        <div className="h-72">
          <ResponsiveContainer>
            <BarChart data={data}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
              <XAxis dataKey="fy" tick={{ fill: '#94A3B8', fontSize: 12 }} axisLine={false} />
              <YAxis tick={{ fill: '#94A3B8', fontSize: 11 }} axisLine={false} tickFormatter={v => `₹${(v / 1000).toFixed(0)}k`} />
              <Tooltip
                contentStyle={{ background: '#111827', border: '1px solid rgba(255,255,255,0.06)', borderRadius: 8 }}
                formatter={(value: number, name: string) => [`₹${value.toLocaleString('en-IN')}`, name === 'gains' ? 'Total Gains' : 'Tax Paid']}
              />
              <Legend />
              <Bar dataKey="gains" fill="#00D4AA" name="Total Gains" radius={[4, 4, 0, 0]} />
              <Bar dataKey="tax" fill="#F43F5E" name="Tax Paid" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Trend cards */}
      <div className="grid md:grid-cols-3 gap-4">
        <div className="card-finance p-5">
          <div className="text-xs text-muted-foreground mb-1">Tax Liability YoY</div>
          <div className="text-xl font-mono font-bold text-destructive">+26% ↑</div>
          <p className="text-xs text-muted-foreground mt-1">₹48,000 vs ₹38,000 last year</p>
        </div>
        <div className="card-finance p-5">
          <div className="text-xs text-muted-foreground mb-1">Trading Volume YoY</div>
          <div className="text-xl font-mono font-bold text-primary">+33% ↑</div>
          <p className="text-xs text-muted-foreground mt-1">₹2.8L vs ₹2.1L in gains</p>
        </div>
        <div className="card-finance p-5">
          <div className="text-xs text-muted-foreground mb-1">Tax Efficiency</div>
          <div className="text-xl font-mono font-bold text-primary">17.1%</div>
          <p className="text-xs text-muted-foreground mt-1">of gains paid as tax (vs 18.1% last year)</p>
        </div>
      </div>
    </div>
  );
}
