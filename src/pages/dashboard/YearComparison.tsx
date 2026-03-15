import { SectionHeader } from '@/components/SectionHeader';
import Chart from 'react-apexcharts';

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
        <div className="h-48 md:h-72">
          <Chart
            type="bar"
            series={[
              {
                name: 'Total Gains',
                data: data.map(d => d.gains),
              },
              {
                name: 'Tax Paid',
                data: data.map(d => d.tax),
              },
            ]}
            options={{
              theme: {
                mode: 'dark',
              },
              chart: {
                toolbar: { show: false },
                background: 'transparent',
              },
              xaxis: {
                categories: data.map(d => d.fy),
                labels: {
                  style: { colors: '#94a3b8', fontSize: '12px' },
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
                  borderRadius: 4,
                  columnWidth: '65%',
                },
              },
              colors: ['#00D4AA', '#F43F5E'],
              grid: {
                show: true,
                strokeDashArray: 3,
                borderColor: 'rgba(255,255,255,0.04)',
              },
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
            } as any}
            height="100%"
          />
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
