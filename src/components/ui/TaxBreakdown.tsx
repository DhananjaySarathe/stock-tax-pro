import React from 'react';

export default function TaxBreakdown() {
  return (
    <div className="w-full max-w-[1400px] mx-auto p-6 md:p-10 font-body relative z-10 my-24">
      {/* Header */}
      <header className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
        <div>
          <h2 className="font-display text-4xl md:text-5xl font-bold tracking-tight text-white mb-2 shadow-glow-primary inline-block" style={{ textShadow: '0 0 20px rgba(6,249,103,0.3)' }}>
            Tax Breakdown
          </h2>
          <p className="text-muted-foreground font-mono text-sm uppercase tracking-widest">YTD Capital Gains vs. Harvested Losses</p>
        </div>
        <div className="flex items-center gap-4">
          <span className="flex items-center gap-2 text-sm font-mono text-muted-foreground bg-brand-surface border border-white/10 px-4 py-2 rounded">
            <span className="w-2 h-2 rounded-full bg-brand-neon animate-pulse" style={{ boxShadow: '0 0 10px #06f967' }}></span>
            Live Sync: Plaid API
          </span>
          <button className="bg-brand-neon/10 text-brand-neon border border-brand-neon/30 hover:bg-brand-neon/20 px-6 py-2 rounded font-display font-semibold transition-all duration-200 neon-glow">
            Run Manual Sweep
          </button>
        </div>
      </header>

      {/* 3x2 Grid Layout */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 auto-rows-fr">
        {/* YTD Gains Card (Span 2 cols on md+) */}
        <div className="glass-panel p-6 flex flex-col justify-between col-span-1 md:col-span-2 lg:col-span-2 bg-black/40">
          <div className="flex justify-between items-start mb-6">
            <h3 className="font-display text-2xl font-semibold text-white">YTD Performance</h3>
            <svg className="w-6 h-6 text-muted-foreground" fill="none" viewBox="0 0 24 24" stroke="currentColor">
               <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
            </svg>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-8 mb-8">
            <div>
              <p className="text-muted-foreground font-mono text-xs uppercase tracking-wider mb-2">Total Realized Gains</p>
              <p className="font-mono text-3xl font-bold text-white tracking-tight">$142,590.00</p>
            </div>
            <div>
              <p className="text-muted-foreground font-mono text-xs uppercase tracking-wider mb-2">Harvested Losses</p>
              <p className="font-mono text-3xl font-bold text-brand-loss tracking-tight">-$48,210.50</p>
            </div>
            <div>
              <p className="text-muted-foreground font-mono text-xs uppercase tracking-wider mb-2">Net Est. Tax Offset</p>
              <p className="font-mono text-3xl font-bold text-brand-neon tracking-tight drop-shadow-[0_0_15px_rgba(6,249,103,0.4)]">$16,873.67</p>
            </div>
          </div>
          
          {/* Abstract Visual representation */}
          <div className="h-32 w-full relative overflow-hidden rounded border border-white/10 bg-black/60">
            <div className="absolute bottom-0 left-0 w-full h-[2px] bg-white/10"></div>
            <svg className="absolute inset-0 h-full w-full" preserveAspectRatio="none" viewBox="0 0 100 100">
              <path d="M0,80 Q20,70 40,85 T80,40 T100,20" fill="none" opacity="0.6" stroke="#F43F5E" strokeDasharray="4 4" strokeWidth="1.5"></path>
              <path d="M0,90 Q30,60 50,40 T80,10 T100,5" fill="none" stroke="#00FF66" strokeWidth="2" style={{ filter: 'drop-shadow(0 0 8px rgba(6,249,103,0.5))' }}></path>
              <path d="M0,90 Q30,60 50,40 T80,10 T100,5 L100,100 L0,100 Z" fill="url(#greenGrad)" opacity="0.2"></path>
              <defs>
                <linearGradient id="greenGrad" x1="0" x2="0" y1="0" y2="1">
                  <stop offset="0%" stopColor="#00FF66" stopOpacity="1"></stop>
                  <stop offset="100%" stopColor="#00FF66" stopOpacity="0"></stop>
                </linearGradient>
              </defs>
            </svg>
          </div>
        </div>

        {/* Tax Liability Overview */}
        <div className="glass-panel p-6 flex flex-col col-span-1 bg-black/40">
          <div className="flex justify-between items-start mb-6">
            <h3 className="font-display text-xl font-semibold text-white">Current Liability</h3>
            <svg className="w-6 h-6 text-muted-foreground" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M7 15h1m4 0h1m-7 4h12a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
            </svg>
          </div>
          <div className="flex-1 flex flex-col justify-center items-center text-center">
            <div className="relative inline-flex items-center justify-center w-40 h-40 rounded-full border-4 border-white/10 mb-4">
              <div 
                className="absolute inset-0 rounded-full border-4 border-t-brand-neon border-r-brand-neon border-b-transparent border-l-transparent" 
                style={{ transform: 'rotate(45deg)', filter: 'drop-shadow(0 0 10px rgba(6,249,103,0.3))' }}
              ></div>
              <div className="flex flex-col items-center">
                <span className="font-mono text-2xl font-bold text-white">65%</span>
                <span className="text-xs font-mono text-muted-foreground uppercase">Offset</span>
              </div>
            </div>
            <p className="text-sm text-muted-foreground mt-2">Remaining Estimated Owed</p>
            <p className="font-mono text-xl text-white mt-1">$33,033.00</p>
          </div>
        </div>

        {/* Harvesting Opportunities List (Span 2 cols on lg) */}
        <div className="glass-panel p-0 flex flex-col col-span-1 md:col-span-2 lg:col-span-2 overflow-hidden bg-black/40">
          <div className="p-6 border-b border-white/10 flex justify-between items-center bg-white/[0.02]">
            <h3 className="font-display text-xl font-semibold text-white">Active Harvesting Opportunities</h3>
            <span className="bg-brand-accent/20 text-brand-accent text-xs font-mono px-2 py-1 rounded border border-brand-accent/30">3 Identified</span>
          </div>
          
          <div className="flex flex-col w-full">
            <div className="flex justify-between px-6 py-3 border-b border-white/5 text-xs font-mono text-muted-foreground uppercase tracking-wider bg-black/60">
              <div className="w-1/4">Asset</div>
              <div className="w-1/4 text-right">Current Price</div>
              <div className="w-1/4 text-right">Unrealized Loss</div>
              <div className="w-1/4 text-right">Action</div>
            </div>
            
            <div className="flex flex-col">
              <div className="flex justify-between items-center px-6 py-4 border-b border-white/5 hover:bg-white/5 transition-colors group cursor-pointer border-l-2 border-l-transparent hover:border-l-brand-neon">
                <div className="w-1/4 flex items-center gap-3">
                  <div className="w-8 h-8 rounded bg-white/10 flex items-center justify-center font-display font-bold text-sm">TSLA</div>
                  <div>
                    <p className="font-display font-semibold text-white">Tesla Inc.</p>
                    <p className="text-xs font-mono text-muted-foreground">Equity</p>
                  </div>
                </div>
                <div className="w-1/4 text-right font-mono text-sm text-white">$175.22</div>
                <div className="w-1/4 text-right font-mono text-sm text-brand-loss">-$12,450.00</div>
                <div className="w-1/4 text-right flex justify-end">
                  <button className="bg-white/10 text-white group-hover:bg-brand-neon group-hover:text-brand-deep font-display font-semibold text-sm px-4 py-1.5 rounded transition-colors">
                    Harvest
                  </button>
                </div>
              </div>

              <div className="flex justify-between items-center px-6 py-4 border-b border-white/5 hover:bg-white/5 transition-colors group cursor-pointer border-l-2 border-l-transparent hover:border-l-brand-neon">
                <div className="w-1/4 flex items-center gap-3">
                  <div className="w-8 h-8 rounded bg-white/10 flex items-center justify-center font-display font-bold text-sm text-[#F7931A]">BTC</div>
                  <div>
                    <p className="font-display font-semibold text-white">Bitcoin</p>
                    <p className="text-xs font-mono text-muted-foreground">Crypto</p>
                  </div>
                </div>
                <div className="w-1/4 text-right font-mono text-sm text-white">$64,210.50</div>
                <div className="w-1/4 text-right font-mono text-sm text-brand-loss">-$8,120.25</div>
                <div className="w-1/4 text-right flex justify-end">
                  <button className="bg-white/10 text-white group-hover:bg-brand-neon group-hover:text-brand-deep font-display font-semibold text-sm px-4 py-1.5 rounded transition-colors">
                    Harvest
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Terminal Activity Log */}
        <div className="glass-panel p-6 flex flex-col col-span-1 h-[400px] bg-black/40">
          <div className="flex justify-between items-center mb-4">
            <h3 className="font-display text-xl font-semibold text-white flex items-center gap-2">
              <svg className="w-5 h-5 text-brand-accent" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l3 3-3 3m5 0h3M5 20h14a2 2 0 002-2V6a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
              Activity Feed
            </h3>
          </div>
          
          <div className="bg-black/60 rounded border border-white/10 p-4 flex-1 overflow-hidden relative font-mono text-xs">
            {/* Using inline mask for tailwind port */}
            <div className="h-full flex flex-col gap-2 text-muted-foreground" style={{ WebkitMaskImage: 'linear-gradient(to bottom, black 50%, transparent 100%)' }}>
              <div className="flex gap-3">
                <span className="text-brand-neon/70">[10:42:05]</span>
                <span className="text-white">SYS: Wash-sale check passed for TSLA.</span>
              </div>
              <div className="flex gap-3">
                <span className="text-brand-neon/70">[10:41:12]</span>
                <span className="text-brand-accent">EXEC: Swapped BTC -&gt; ETH (0 fee route).</span>
              </div>
              <div className="flex gap-3">
                <span className="text-brand-neon/70">[10:35:00]</span>
                <span className="text-white">API: Plaid sync complete. Delta updated.</span>
              </div>
              <div className="flex gap-3">
                <span className="text-brand-neon/70">[09:15:22]</span>
                <span className="text-brand-loss">WARN: High volatility detected in ARKK.</span>
              </div>
              <div className="flex gap-3 opacity-80">
                <span className="text-brand-neon/70">[09:00:01]</span>
                <span className="text-white">SYS: Daily market open routine initialized.</span>
              </div>
              <div className="flex gap-3 opacity-60">
                <span className="text-brand-neon/70">[08:45:10]</span>
                <span className="text-white">API: Pre-market data cached.</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
