import { motion, useInView } from 'framer-motion';
import { useRef } from 'react';
import { Activity } from 'lucide-react';

const opportunities = [
  { ticker: 'INFY', name: 'Infosys Ltd.', type: 'Equity', price: '₹1,872', loss: '-₹12,450' },
  { ticker: 'RELI', name: 'Reliance Ind.', type: 'Equity', price: '₹2,410', loss: '-₹8,120' },
  { ticker: 'TATA', name: 'Tata Motors', type: 'Equity', price: '₹648', loss: '-₹3,405' },
];

export default function TaxBreakdownSection() {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: '-100px' });

  return (
    <section ref={ref} className="py-20 px-6 relative">
      <div className="max-w-[1400px] mx-auto">
        {/* Header */}
        <motion.header
          className="flex flex-col md:flex-row justify-between items-start md:items-center mb-10 gap-4"
          initial={{ opacity: 0, y: 20 }}
          animate={isInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6 }}
        >
          <div>
            <h2 className="text-4xl md:text-5xl font-bold tracking-tight text-foreground mb-2 drop-shadow-[0_0_20px_hsl(var(--primary)/0.3)]">
              Tax Breakdown
            </h2>
            <p className="text-muted-foreground font-mono text-sm uppercase tracking-widest">
              YTD Capital Gains vs. Harvested Losses
            </p>
          </div>
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-2 text-sm font-mono text-muted-foreground glassmorphism px-4 py-2 rounded-lg">
              <span className="w-2 h-2 rounded-full bg-primary animate-pulse shadow-[0_0_10px_hsl(var(--primary))]" />
              Live Sync
            </span>
          </div>
        </motion.header>

        {/* Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {/* YTD Performance (wide card) */}
          <motion.div
            className="glassmorphism rounded-xl p-6 flex flex-col justify-between col-span-1 md:col-span-2"
            initial={{ opacity: 0, y: 30 }}
            animate={isInView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.6, delay: 0.1 }}
          >
            <div className="flex justify-between items-start mb-6">
              <h3 className="text-2xl font-semibold text-foreground">YTD Performance</h3>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-8 mb-8">
              <div>
                <p className="text-muted-foreground font-mono text-xs uppercase tracking-wider mb-2">Total Realized Gains</p>
                <motion.p
                  className="font-mono text-3xl font-bold text-foreground tracking-tight"
                  initial={{ opacity: 0, y: 10 }}
                  animate={isInView ? { opacity: 1, y: 0 } : {}}
                  transition={{ delay: 0.4, duration: 0.5 }}
                >
                  ₹1,42,590
                </motion.p>
              </div>
              <div>
                <p className="text-muted-foreground font-mono text-xs uppercase tracking-wider mb-2">Harvested Losses</p>
                <motion.p
                  className="font-mono text-3xl font-bold text-loss-red tracking-tight"
                  initial={{ opacity: 0, y: 10 }}
                  animate={isInView ? { opacity: 1, y: 0 } : {}}
                  transition={{ delay: 0.5, duration: 0.5 }}
                >
                  -₹48,210
                </motion.p>
              </div>
              <div>
                <p className="text-muted-foreground font-mono text-xs uppercase tracking-wider mb-2">Net Est. Tax Offset</p>
                <motion.p
                  className="font-mono text-3xl font-bold text-primary tracking-tight drop-shadow-[0_0_15px_hsl(var(--primary)/0.4)]"
                  initial={{ opacity: 0, y: 10 }}
                  animate={isInView ? { opacity: 1, y: 0 } : {}}
                  transition={{ delay: 0.6, duration: 0.5 }}
                >
                  ₹16,873
                </motion.p>
              </div>
            </div>

            {/* Chart */}
            <div className="h-32 w-full relative overflow-hidden rounded-lg border border-border bg-background/40">
              <svg className="absolute inset-0 h-full w-full" preserveAspectRatio="none" viewBox="0 0 100 100">
                <defs>
                  <linearGradient id="taxGreenGrad" x1="0" x2="0" y1="0" y2="1">
                    <stop offset="0%" stopColor="hsl(var(--primary))" stopOpacity="1" />
                    <stop offset="100%" stopColor="hsl(var(--primary))" stopOpacity="0" />
                  </linearGradient>
                </defs>
                <motion.path
                  d="M0,90 Q30,60 50,40 T80,10 T100,5"
                  fill="none"
                  stroke="hsl(var(--primary))"
                  strokeWidth="2"
                  style={{ filter: 'drop-shadow(0 0 8px hsl(var(--primary) / 0.5))' }}
                  initial={{ pathLength: 0 }}
                  animate={isInView ? { pathLength: 1 } : {}}
                  transition={{ duration: 2, delay: 0.3, ease: 'easeInOut' }}
                />
                <path
                  d="M0,90 Q30,60 50,40 T80,10 T100,5 L100,100 L0,100 Z"
                  fill="url(#taxGreenGrad)"
                  opacity="0.15"
                />
                <motion.path
                  d="M0,80 Q20,70 40,85 T80,40 T100,20"
                  fill="none"
                  stroke="hsl(var(--loss-red))"
                  strokeWidth="1.5"
                  strokeDasharray="4 4"
                  opacity="0.6"
                  initial={{ pathLength: 0 }}
                  animate={isInView ? { pathLength: 1 } : {}}
                  transition={{ duration: 2, delay: 0.5, ease: 'easeInOut' }}
                />
              </svg>
            </div>
          </motion.div>

          {/* Tax Liability Donut */}
          <motion.div
            className="glassmorphism rounded-xl p-6 flex flex-col"
            initial={{ opacity: 0, y: 30 }}
            animate={isInView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.6, delay: 0.2 }}
          >
            <div className="flex justify-between items-start mb-6">
              <h3 className="text-xl font-semibold text-foreground">Current Liability</h3>
            </div>
            <div className="flex-1 flex flex-col justify-center items-center text-center">
              <div className="relative inline-flex items-center justify-center w-40 h-40 rounded-full border-4 border-border mb-4">
                <motion.div
                  className="absolute inset-0 rounded-full border-4 border-t-primary border-r-primary border-b-transparent border-l-transparent"
                  style={{ filter: 'drop-shadow(0 0 10px hsl(var(--primary) / 0.3))' }}
                  initial={{ rotate: 0 }}
                  animate={isInView ? { rotate: 45 } : {}}
                  transition={{ duration: 1, delay: 0.5 }}
                />
                <div className="flex flex-col items-center">
                  <motion.span
                    className="font-mono text-2xl font-bold text-foreground"
                    initial={{ opacity: 0 }}
                    animate={isInView ? { opacity: 1 } : {}}
                    transition={{ delay: 1 }}
                  >
                    65%
                  </motion.span>
                  <span className="text-xs font-mono text-muted-foreground uppercase">Offset</span>
                </div>
              </div>
              <p className="text-sm text-muted-foreground mt-2">Remaining Estimated Owed</p>
              <p className="font-mono text-xl text-foreground mt-1">₹33,033</p>
            </div>
          </motion.div>

          {/* Harvesting Opportunities */}
          <motion.div
            className="glassmorphism rounded-xl p-0 flex flex-col col-span-1 md:col-span-2 overflow-hidden"
            initial={{ opacity: 0, y: 30 }}
            animate={isInView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.6, delay: 0.3 }}
          >
            <div className="p-6 border-b border-border flex justify-between items-center bg-foreground/[0.02]">
              <h3 className="text-xl font-semibold text-foreground">Active Harvesting Opportunities</h3>
              <span className="bg-purple/20 text-purple text-xs font-mono px-2 py-1 rounded-lg border border-purple/30">3 Identified</span>
            </div>
            <div className="flex flex-col w-full">
              <div className="flex justify-between px-6 py-3 border-b border-border/50 text-xs font-mono text-muted-foreground uppercase tracking-wider bg-background/20">
                <div className="w-1/3">Asset</div>
                <div className="w-1/3 text-right">Current Price</div>
                <div className="w-1/3 text-right">Unrealized Loss</div>
              </div>
              {opportunities.map((item, i) => (
                <motion.div
                  key={item.ticker}
                  className="flex justify-between items-center px-6 py-4 border-b border-border/30 hover:bg-foreground/5 transition-colors border-l-2 border-l-transparent hover:border-l-primary"
                  initial={{ opacity: 0, x: -20 }}
                  animate={isInView ? { opacity: 1, x: 0 } : {}}
                  transition={{ delay: 0.5 + i * 0.1 }}
                >
                  <div className="w-1/3 flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-foreground/10 flex items-center justify-center font-bold text-sm">{item.ticker}</div>
                    <div>
                      <p className="font-semibold text-foreground text-sm">{item.name}</p>
                      <p className="text-xs font-mono text-muted-foreground">{item.type}</p>
                    </div>
                  </div>
                  <div className="w-1/3 text-right font-mono text-sm text-foreground">{item.price}</div>
                  <div className="w-1/3 text-right font-mono text-sm text-loss-red">{item.loss}</div>
                </motion.div>
              ))}
            </div>
          </motion.div>

          {/* Activity Feed */}
          <motion.div
            className="glassmorphism rounded-xl p-6 flex flex-col h-[400px]"
            initial={{ opacity: 0, y: 30 }}
            animate={isInView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.6, delay: 0.4 }}
          >
            <h3 className="text-xl font-semibold text-foreground flex items-center gap-2 mb-4">
              <Activity className="w-5 h-5 text-purple" />
              Activity Feed
            </h3>
            <div className="bg-background/40 rounded-lg border border-border p-4 flex-1 overflow-hidden relative font-mono text-xs"
              style={{ maskImage: 'linear-gradient(to bottom, black 50%, transparent 100%)' }}
            >
              <div className="flex flex-col gap-2 text-muted-foreground">
                {[
                  { time: '[10:42:05]', msg: 'SYS: FIFO matching passed for RELI.', color: 'text-foreground' },
                  { time: '[10:41:12]', msg: 'EXEC: Tax harvesting alert generated.', color: 'text-purple' },
                  { time: '[10:35:00]', msg: 'API: Multi-broker sync complete (AO + Kite + Upstox).', color: 'text-foreground' },
                  { time: '[09:15:22]', msg: 'WARN: High volatility in TATA.', color: 'text-loss-red' },
                  { time: '[09:00:01]', msg: 'SYS: Daily trade import started.', color: 'text-foreground' },
                  { time: '[08:45:10]', msg: 'API: Pre-market data cached.', color: 'text-foreground' },
                  { time: '[YDAY]', msg: 'EXEC: Harvested ₹4,200 loss on ITC.', color: 'text-foreground' },
                ].map((log, i) => (
                  <motion.div
                    key={i}
                    className="flex gap-3"
                    style={{ opacity: 1 - i * 0.12 }}
                    initial={{ opacity: 0, x: -10 }}
                    animate={isInView ? { opacity: 1 - i * 0.12, x: 0 } : {}}
                    transition={{ delay: 0.6 + i * 0.08 }}
                  >
                    <span className="text-primary/70">{log.time}</span>
                    <span className={log.color}>{log.msg}</span>
                  </motion.div>
                ))}
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
