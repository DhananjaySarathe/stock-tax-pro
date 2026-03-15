import React, { useState } from 'react';

export default function HarvestingSimulator() {
  const [harvestVolume, setHarvestVolume] = useState(85);
  const maxSavings = 168000;
  
  const projectedSavings = Math.round((harvestVolume / 100) * maxSavings);

  return (
    <section className="relative w-full max-w-[1400px] mx-auto z-10 my-24 px-4 sm:px-6">
      <div className="absolute top-1/2 left-1/4 w-[500px] h-[500px] bg-brand-accent/5 rounded-full blur-[120px] pointer-events-none" />
      
      <div className="w-full mb-12 flex flex-col items-center text-center">
        <h2 className="font-display text-4xl md:text-5xl lg:text-5xl font-bold tracking-tight mb-4 drop-shadow-md text-white">
          Harvesting <span className="text-brand-neon">Simulator</span>
        </h2>
        <p className="text-muted-foreground text-base md:text-lg max-w-2xl font-body">
          Interactive sandbox mapping your trade history to harvestable losses. Adjust parameters to project your potential tax offset before executing.
        </p>
      </div>

      <div className="w-full glass-panel rounded-lg flex flex-col lg:flex-row overflow-hidden shadow-2xl relative border-brand-neon/30 p-[1px] bg-gradient-to-b from-brand-neon/20 to-transparent">
        <div className="w-full bg-brand-surface rounded-lg flex flex-col lg:flex-row h-full">
          {/* Left Panel: Controls (40%) */}
          <div className="w-full lg:w-[40%] p-6 md:p-8 border-b lg:border-b-0 lg:border-r border-white/10 flex flex-col gap-8 bg-black/40">
            <div className="flex items-center gap-3 border-b border-white/10 pb-4">
              <svg className="w-6 h-6 text-brand-accent" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4" />
              </svg>
              <h3 className="font-display text-xl font-bold text-white tracking-wide">Simulation Parameters</h3>
            </div>

            <div className="flex flex-col gap-4">
              <div className="flex justify-between items-end">
                <label className="font-mono text-xs uppercase tracking-widest text-muted-foreground">Harvest Volume</label>
                <span className="font-mono text-2xl font-bold text-white tabular-nums">{harvestVolume}%</span>
              </div>
              <div className="relative pt-2 pb-4">
                <input 
                  type="range" 
                  min="0" 
                  max="100" 
                  value={harvestVolume} 
                  onChange={(e) => setHarvestVolume(parseInt(e.target.value))}
                  className="w-full h-2 bg-white/20 rounded-lg appearance-none cursor-pointer accent-brand-neon" 
                />
              </div>
            </div>

            <div className="flex flex-col gap-3">
              <label className="font-mono text-xs uppercase tracking-widest text-muted-foreground mb-1">Asset Classes</label>
              <div className="grid grid-cols-3 gap-2">
                <button className="bg-black/60 border border-brand-neon text-brand-neon font-display text-sm font-semibold py-3 rounded shadow-glow-primary transition-all flex flex-col items-center gap-1">
                  Equities
                </button>
                <button className="bg-black/60 border border-white/10 text-white hover:border-white/50 font-display text-sm font-semibold py-3 rounded transition-all flex flex-col items-center gap-1 opacity-60 hover:opacity-100">
                  Crypto
                </button>
                <button className="bg-black/60 border border-white/10 text-white hover:border-white/50 font-display text-sm font-semibold py-3 rounded transition-all flex flex-col items-center gap-1 opacity-60 hover:opacity-100">
                  Options
                </button>
              </div>
            </div>
            
            <div className="flex flex-col gap-3 mt-auto pt-6 border-t border-white/10">
              <label className="font-mono text-xs uppercase tracking-widest text-muted-foreground">Algorithm Aggressiveness</label>
              <div className="flex bg-black/40 rounded border border-white/10 p-1">
                <button className="flex-1 py-2 text-xs font-mono uppercase tracking-wider text-muted-foreground hover:text-white transition-colors rounded">Conservative</button>
                <button className="flex-1 py-2 text-xs font-mono uppercase tracking-wider bg-brand-surface border border-white/10 text-white shadow-sm rounded">Balanced</button>
                <button className="flex-1 py-2 text-xs font-mono uppercase tracking-wider text-muted-foreground hover:text-white transition-colors rounded">Aggressive</button>
              </div>
            </div>
          </div>

          {/* Right Panel: Visualization (60%) */}
          <div className="w-full lg:w-[60%] flex flex-col relative bg-brand-surface">
            {/* Data Readout */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-px bg-white/5 border-b border-white/10">
              <div className="bg-black/20 p-6 flex flex-col justify-center relative overflow-hidden group">
                <div className="flex items-center gap-2 mb-2 relative z-10">
                  <div className="w-2 h-2 rounded-full bg-brand-neon shadow-glow-primary animate-pulse" />
                  <span className="font-mono text-xs uppercase tracking-widest text-muted-foreground">Estimated Tax Savings</span>
                </div>
                <div className="flex items-baseline gap-2 relative z-10">
                  <span className="font-mono text-4xl md:text-5xl font-bold text-brand-neon tracking-tight tabular-nums drop-shadow-[0_0_12px_rgba(0,255,102,0.4)]">
                    ₹{projectedSavings.toLocaleString()}
                  </span>
                </div>
              </div>
              
              <div className="bg-black/20 p-6 flex flex-col justify-center">
                <div className="flex items-center gap-2 mb-2">
                  <span className="font-mono text-xs uppercase tracking-widest text-muted-foreground">Wash-Sale Risks Mitigated</span>
                </div>
                <div className="flex items-baseline gap-2">
                  <span className="font-mono text-3xl md:text-4xl font-bold text-white tracking-tight tabular-nums">
                    {Math.round((harvestVolume / 100) * 128)}
                  </span>
                  <span className="font-body text-sm text-muted-foreground">events avoided</span>
                </div>
              </div>
            </div>

            {/* Chart Area */}
            <div className="flex-1 p-6 flex flex-col min-h-[350px] relative justify-end">
              <div className="absolute top-6 left-6 right-6 flex justify-between items-center mb-6">
                <h4 className="font-display text-lg font-semibold text-white">Projected Cumulative Alpha</h4>
              </div>
              
              <div className="w-full h-full relative" style={{ minHeight: '200px' }}>
                <svg className="absolute bottom-0 w-full h-[80%]" preserveAspectRatio="none" viewBox="0 0 800 300">
                  <defs>
                    <linearGradient id="chartGradSim" x1="0%" x2="0%" y1="0%" y2="100%">
                      <stop offset="0%" stopColor="#00FF66" stopOpacity="0.4" />
                      <stop offset="100%" stopColor="#00FF66" stopOpacity="0" />
                    </linearGradient>
                  </defs>
                  
                  {/* Dynamic path scaling based on harvest volume */}
                  <path 
                    d={`M0,280 C100,270 150,220 250,200 C350,180 400,100 500,${280 - (harvestVolume * 2)} C600,60 700,40 800,${300 - (harvestVolume * 2.8)} L800,300 L0,300 Z`}
                    fill="url(#chartGradSim)"
                    className="transition-all duration-300"
                  />
                  <path 
                    d={`M0,280 C100,270 150,220 250,200 C350,180 400,100 500,${280 - (harvestVolume * 2)} C600,60 700,40 800,${300 - (harvestVolume * 2.8)}`}
                    fill="none" 
                    stroke="#00FF66" 
                    strokeWidth="3"
                    className="transition-all duration-300 drop-shadow-[0_0_8px_rgba(0,255,102,0.8)]"
                  />
                </svg>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
