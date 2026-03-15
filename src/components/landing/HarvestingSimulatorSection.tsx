import { motion, useInView } from 'framer-motion';
import { useRef, useState } from 'react';
import { CandlestickChart, Clock3, LineChart, ShieldCheck, SlidersHorizontal } from 'lucide-react';

export default function HarvestingSimulatorSection() {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: '-100px' });
  const [volume, setVolume] = useState(25);
  const [activeAsset, setActiveAsset] = useState('equities');
  const [aggressiveness, setAggressiveness] = useState('balanced');

  const savings = Math.round(12000 + volume * 1240);

  return (
    <section ref={ref} className="py-20 px-6 relative">
      {/* Background glows */}
      <div className="absolute top-1/4 left-1/4 w-[500px] h-[500px] bg-purple/5 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 w-[600px] h-[600px] bg-primary/5 rounded-full blur-[150px] pointer-events-none" />

      <div className="max-w-[1400px] mx-auto relative z-10">
        {/* Header */}
        <motion.div
          className="w-full mb-10 flex flex-col items-center text-center"
          initial={{ opacity: 0, y: 20 }}
          animate={isInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6 }}
        >
          <h2 className="text-4xl md:text-5xl lg:text-6xl font-bold text-foreground tracking-tight mb-4">
            Harvesting <span className="text-primary">Simulator</span>
          </h2>
          <p className="text-muted-foreground text-base md:text-lg max-w-2xl">
            Interactive sandbox mapping your trade history to harvestable losses. Adjust parameters to project your potential tax offset before executing.
          </p>
        </motion.div>

        {/* Dashboard Container */}
        <motion.div
          className="w-full glassmorphism rounded-xl flex flex-col lg:flex-row overflow-hidden shadow-2xl"
          initial={{ opacity: 0, y: 40 }}
          animate={isInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.7, delay: 0.2 }}
        >
          {/* Left Panel: Controls */}
          <div className="w-full lg:w-[40%] p-6 md:p-8 border-b lg:border-b-0 lg:border-r border-border flex flex-col gap-8 bg-background/20">
            <div className="flex items-center gap-3 border-b border-border pb-4">
              <SlidersHorizontal className="w-5 h-5 text-purple" />
              <h3 className="text-xl font-bold text-foreground tracking-wide">Simulation Parameters</h3>
            </div>

            {/* Volume Slider */}
            <div className="flex flex-col gap-4">
              <div className="flex justify-between items-end">
                <label className="font-mono text-xs uppercase tracking-widest text-muted-foreground">Trading Volume (30D)</label>
                <span className="font-mono text-lg font-bold text-foreground tabular-nums">₹{(volume * 0.1).toFixed(1)}M</span>
              </div>
              <input
                type="range"
                min="1"
                max="100"
                value={volume}
                onChange={e => setVolume(Number(e.target.value))}
                className="w-full accent-purple h-1 bg-muted rounded-lg appearance-none cursor-pointer"
              />
              <div className="flex justify-between text-muted-foreground font-mono text-[10px] uppercase">
                <span>₹100k</span>
                <span>₹10M+</span>
              </div>
            </div>

            {/* Asset Classes */}
            <div className="flex flex-col gap-3">
              <label className="font-mono text-xs uppercase tracking-widest text-muted-foreground mb-1">Asset Classes</label>
              <div className="grid grid-cols-3 gap-2">
                {(['equities', 'intraday', 'fno'] as const).map(asset => (
                  <button
                    key={asset}
                    onClick={() => setActiveAsset(asset)}
                    className={`border text-sm font-semibold py-3 rounded-lg transition-all flex flex-col items-center gap-1
                      ${activeAsset === asset
                        ? 'border-primary text-primary bg-primary/5 glow-teal'
                        : 'border-border text-foreground/60 hover:border-foreground/30 bg-background/40'}`}
                  >
                    {asset === 'equities' && <LineChart className="w-4 h-4" />}
                    {asset === 'intraday' && <Clock3 className="w-4 h-4" />}
                    {asset === 'fno' && <CandlestickChart className="w-4 h-4" />}
                    <span className="capitalize">{asset === 'fno' ? 'F&O' : asset}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Aggressiveness */}
            <div className="flex flex-col gap-3 mt-auto pt-6 border-t border-border">
              <label className="font-mono text-xs uppercase tracking-widest text-muted-foreground">Algorithm Aggressiveness</label>
              <div className="flex bg-background/40 rounded-lg border border-border p-1">
                {['conservative', 'balanced', 'aggressive'].map(mode => (
                  <button
                    key={mode}
                    onClick={() => setAggressiveness(mode)}
                    className={`flex-1 py-2 text-xs font-mono uppercase tracking-wider rounded-lg transition-colors
                      ${aggressiveness === mode ? 'bg-muted text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'}`}
                  >
                    {mode}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Right Panel: Visualization */}
          <div className="w-full lg:w-[60%] flex flex-col relative">
            {/* Data Readout */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-px bg-border border-b border-border">
              <div className="bg-card p-6 flex flex-col justify-center relative overflow-hidden group">
                <div className="absolute inset-0 bg-primary/5 opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                <div className="flex items-center gap-2 mb-2 relative z-10">
                  <div className="w-2 h-2 rounded-full bg-primary shadow-[0_0_8px_hsl(var(--primary))] animate-pulse" />
                  <span className="font-mono text-xs uppercase tracking-widest text-muted-foreground">Estimated Tax Savings</span>
                </div>
                <motion.span
                  className="font-mono text-3xl md:text-5xl font-bold text-primary tracking-tight tabular-nums drop-shadow-[0_0_12px_hsl(var(--primary)/0.4)] relative z-10"
                  key={savings}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3 }}
                >
                  ₹{savings.toLocaleString('en-IN')}
                </motion.span>
              </div>
              <div className="bg-card p-6 flex flex-col justify-center">
                <div className="flex items-center gap-2 mb-2">
                  <ShieldCheck className="w-4 h-4 text-purple" />
                  <span className="font-mono text-xs uppercase tracking-widest text-muted-foreground">Compliance Checks</span>
                </div>
                <span className="font-mono text-3xl md:text-4xl font-bold text-foreground tracking-tight tabular-nums">
                  1,204
                </span>
                <span className="text-sm text-muted-foreground">rules validated</span>
              </div>
            </div>

            {/* Chart Area */}
            <div className="flex-1 p-6 flex flex-col min-h-[400px] relative">
              <div className="flex justify-between items-center mb-6">
                <h4 className="text-lg font-semibold text-foreground">Projected Cumulative Alpha</h4>
                <div className="flex items-center gap-2">
                  <span className="w-3 h-[2px] bg-primary glow-teal" />
                  <span className="font-mono text-[10px] uppercase text-muted-foreground tracking-wider">Harvested Output</span>
                </div>
              </div>

              <div className="flex-1 w-full h-full relative" role="img" aria-label="Projected Alpha Chart">
                {/* Y-Axis */}
                <div className="absolute left-0 top-0 bottom-8 flex flex-col justify-between text-muted-foreground font-mono text-[10px] pointer-events-none z-10">
                  <span>₹50k</span>
                  <span>₹40k</span>
                  <span>₹30k</span>
                  <span>₹20k</span>
                  <span>₹10k</span>
                  <span>₹0</span>
                </div>

                {/* Grid lines */}
                <div className="absolute inset-0 left-8 bottom-8 flex flex-col justify-between pointer-events-none">
                  <div className="w-full h-px bg-border" />
                  <div className="w-full h-px bg-border" />
                  <div className="w-full h-px bg-border" />
                  <div className="w-full h-px bg-border" />
                  <div className="w-full h-px bg-border" />
                  <div className="w-full h-px bg-border" />
                </div>

                {/* SVG Chart */}
                <svg className="absolute inset-0 left-8 pb-8 w-[calc(100%-2rem)] h-full" preserveAspectRatio="none" viewBox="0 0 800 300">
                  <defs>
                    <linearGradient id="simChartGrad" x1="0%" x2="0%" y1="0%" y2="100%">
                      <stop offset="0%" stopColor="hsl(var(--primary))" stopOpacity="0.4" />
                      <stop offset="50%" stopColor="hsl(var(--primary))" stopOpacity="0.1" />
                      <stop offset="100%" stopColor="hsl(var(--primary))" stopOpacity="0" />
                    </linearGradient>
                    <filter id="simGlow">
                      <feGaussianBlur result="coloredBlur" stdDeviation="3" />
                      <feMerge>
                        <feMergeNode in="coloredBlur" />
                        <feMergeNode in="SourceGraphic" />
                      </feMerge>
                    </filter>
                  </defs>
                  <path d="M0,280 C100,270 150,220 250,200 C350,180 400,100 500,80 C600,60 700,40 800,20 L800,300 L0,300 Z" fill="url(#simChartGrad)" />
                  <motion.path
                    d="M0,280 C100,270 150,220 250,200 C350,180 400,100 500,80 C600,60 700,40 800,20"
                    fill="none"
                    filter="url(#simGlow)"
                    stroke="hsl(var(--primary))"
                    strokeLinecap="round"
                    strokeWidth="3"
                    initial={{ pathLength: 0 }}
                    animate={isInView ? { pathLength: 1 } : {}}
                    transition={{ duration: 2.5, delay: 0.5, ease: 'easeInOut' }}
                  />
                  <circle cx="500" cy="80" fill="hsl(var(--background))" r="4" stroke="hsl(var(--primary))" strokeWidth="2" filter="url(#simGlow)" />
                  <line stroke="hsl(var(--muted-foreground))" strokeDasharray="4 4" strokeWidth="1" x1="500" x2="500" y1="80" y2="300" opacity="0.3" />
                </svg>

                {/* Tooltip */}
                <motion.div
                  className="absolute left-[60%] top-[15%] -translate-x-1/2 glassmorphism p-2 rounded-lg border-primary/30 border glow-teal z-20 pointer-events-none"
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={isInView ? { opacity: 1, scale: 1 } : {}}
                  transition={{ delay: 2.5, duration: 0.3 }}
                >
                  <div className="font-mono text-xs text-primary font-bold">+₹22,400</div>
                  <div className="font-mono text-[9px] text-muted-foreground uppercase">Jul 14</div>
                </motion.div>

                {/* X-Axis */}
                <div className="absolute bottom-0 left-8 right-0 flex justify-between text-muted-foreground font-mono text-[10px] uppercase tracking-widest pt-2 border-t border-border">
                  <span>Jan</span><span>Mar</span><span>May</span><span>Jul</span><span>Sep</span><span>Nov</span>
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
