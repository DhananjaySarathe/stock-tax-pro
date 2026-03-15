import React from 'react';

export default function IntelligenceDashboard() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 my-24">
      <div className="text-center mb-16">
        <h2 className="text-4xl md:text-5xl font-bold font-display mb-6 tracking-tight text-white">
          Intelligence for the <span className="text-brand-neon drop-shadow-[0_0_8px_rgba(0,255,102,0.4)]">Tax-Aware</span> Trader
        </h2>
        <p className="text-muted-foreground max-w-2xl mx-auto text-lg font-body">
          Real-time capital gains tracking, automated loss harvesting, and seamless multi-broker integration for professional portfolio compliance.
        </p>
      </div>

      {/* High-Fidelity Dashboard Mockup */}
      <div className="glass-panel rounded-xl p-6 lg:p-8 shadow-2xl relative border border-white/5 bg-brand-surface">
        {/* Dashboard Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 mb-12 border-b border-white/10 pb-8">
          <div>
            <h2 className="text-sm font-mono text-brand-neon uppercase tracking-widest mb-1">Fiscal Year 2024-25</h2>
            <h3 className="text-2xl font-bold font-display text-white">Consolidated Tax Dashboard</h3>
          </div>
          <div className="flex gap-3">
            <div className="bg-white/5 px-4 py-2 rounded-lg border border-white/10 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-brand-neon animate-pulse shadow-glow-primary"></span>
              <span className="text-xs font-medium text-white">Syncing Data</span>
            </div>
            <div className="bg-white/5 px-4 py-2 rounded-lg border border-white/10 flex items-center gap-2 text-white">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
              <span className="text-xs font-medium">Mar 31 Target</span>
            </div>
          </div>
        </div>

        {/* Main Intelligence Grid */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
          {/* Tax Liability Counter (Left Column) */}
          <div className="md:col-span-4 flex flex-col gap-6">
            <div className="glass-panel p-6 rounded-xl border-l-4 border-l-brand-neon bg-black/40">
              <p className="text-sm text-muted-foreground mb-2 font-medium">Estimated Tax Liability</p>
              <div className="flex items-baseline gap-2">
                <span className="text-4xl font-mono font-bold text-brand-neon neon-glow tabular-nums">₹1,42,850.20</span>
              </div>
              <div className="mt-4 flex items-center gap-2 text-xs text-brand-neon/80">
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
                </svg>
                <span>+12.4% vs last quarter</span>
              </div>
            </div>

            {/* LTCG Exemption Tracker */}
            <div className="glass-panel p-6 rounded-xl bg-black/40">
              <div className="flex justify-between items-center mb-4">
                <p className="text-sm font-medium text-white">LTCG Exemption Tracker</p>
                <span className="text-xs font-mono text-muted-foreground">₹85,000 / ₹1,25,000</span>
              </div>
              <div className="w-full bg-white/10 h-3 rounded-full overflow-hidden">
                <div className="bg-brand-neon h-full rounded-full" style={{ width: '68%' }}></div>
              </div>
              <p className="mt-3 text-[11px] text-muted-foreground leading-relaxed uppercase tracking-tighter">
                You have <span className="text-white">₹40,000</span> remaining in your annual LTCG tax-free limit.
              </p>
            </div>
          </div>

          {/* P&L Breakdown (Right Column) */}
          <div className="md:col-span-8">
            <div className="glass-panel rounded-xl overflow-hidden border border-white/10 bg-black/40">
              <div className="bg-white/5 px-6 py-4 border-b border-white/10 flex justify-between items-center">
                <h4 className="text-xs font-bold uppercase tracking-widest text-white">Category-wise P&L Breakdown</h4>
                <svg className="w-5 h-5 text-muted-foreground" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-white/10">
                <div className="p-6 hover:bg-white/5 transition-colors">
                  <p className="text-[10px] text-muted-foreground font-bold uppercase mb-2 tracking-tighter">LTCG (Equities)</p>
                  <p className="text-xl font-mono text-white mb-1">₹8,45,200</p>
                  <p className="text-[10px] text-brand-neon">Tax: 12.5%</p>
                </div>
                <div className="p-6 hover:bg-white/5 transition-colors">
                  <p className="text-[10px] text-muted-foreground font-bold uppercase mb-2 tracking-tighter">STCG (Equities)</p>
                  <p className="text-xl font-mono text-white mb-1">₹2,12,450</p>
                  <p className="text-[10px] text-brand-neon">Tax: 20%</p>
                </div>
                <div className="p-6 hover:bg-white/5 transition-colors">
                  <p className="text-[10px] text-muted-foreground font-bold uppercase mb-2 tracking-tighter">Intraday (Spec.)</p>
                  <p className="text-xl font-mono text-white mb-1">₹42,100</p>
                  <p className="text-[10px] text-muted-foreground">Tax: Slab Rate</p>
                </div>
                <div className="p-6 hover:bg-white/5 transition-colors">
                  <p className="text-[10px] text-muted-foreground font-bold uppercase mb-2 tracking-tighter">F&O (Business)</p>
                  <p className="text-xl font-mono text-brand-neon mb-1">₹3,90,000</p>
                  <p className="text-[10px] text-muted-foreground">Tax: Slab Rate</p>
                </div>
              </div>
            </div>

            {/* Mini Chart/Activity Feed Area */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-6">
              <div className="glass-panel p-5 rounded-xl flex items-center gap-4 bg-black/40 border-white/5">
                <div className="w-12 h-12 rounded-lg bg-brand-neon/20 flex items-center justify-center text-brand-neon">
                  <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" />
                  </svg>
                </div>
                <div>
                  <p className="text-xs font-bold text-brand-neon uppercase">Smart Harvest Alert</p>
                  <p className="text-sm text-muted-foreground">Sell 40 units of RELIANCE to offset STCG by ₹12,400.</p>
                </div>
              </div>

              <div className="glass-panel p-5 rounded-xl flex items-center gap-4 bg-black/40 border-white/5">
                <div className="w-12 h-12 rounded-lg bg-brand-accent/20 flex items-center justify-center text-brand-accent">
                  <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                </div>
                <div>
                  <p className="text-xs font-bold text-brand-accent uppercase">Compliance Status</p>
                  <p className="text-sm text-muted-foreground">Quarterly advance tax payment due in 14 days.</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer Dashboard Decoration */}
        <div className="mt-8 pt-6 border-t border-white/10 flex items-center justify-between opacity-50">
          <div className="flex gap-4">
            <div className="flex items-center gap-1">
              <div className="w-1 h-1 rounded-full bg-brand-neon"></div>
              <span className="text-[9px] font-mono text-white">ENCRYPTED_AES_256</span>
            </div>
            <div className="flex items-center gap-1">
              <div className="w-1 h-1 rounded-full bg-brand-neon"></div>
              <span className="text-[9px] font-mono text-white">NODE_CLUSTER_TX_04</span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[10px] uppercase font-bold tracking-widest text-white">Powered by StockTax Intelligence Engine</span>
          </div>
        </div>
      </div>
    </div>
  );
}
