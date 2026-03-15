import { motion, useInView } from 'framer-motion';
import { useRef } from 'react';
import { CalendarDays, ClipboardCheck, Sparkles, TrendingUp } from 'lucide-react';

const categories = [
  { label: 'LTCG (Equities)', value: '₹8,45,200', tax: 'Tax: 10%', highlight: false },
  { label: 'STCG (Equities)', value: '₹2,12,450', tax: 'Tax: 15%', highlight: false },
  { label: 'Intraday (Spec.)', value: '₹42,100', tax: 'Tax: Slab Rate', highlight: false },
  { label: 'F&O (Business)', value: '₹3,90,000', tax: 'Tax: Slab Rate', highlight: true },
];

export default function DashboardIntelligenceSection() {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: '-100px' });

  return (
    <section ref={ref} className="py-20 px-6 relative overflow-hidden">
      {/* Background pattern */}
      <div className="absolute inset-0 opacity-30 pointer-events-none"
        style={{
          backgroundSize: '30px 30px',
          backgroundImage: 'linear-gradient(to right, hsl(var(--foreground) / 0.02) 1px, transparent 1px), linear-gradient(to bottom, hsl(var(--foreground) / 0.02) 1px, transparent 1px)',
        }}
      />
      <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-primary/10 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[30%] h-[30%] bg-purple/15 rounded-full blur-[100px] pointer-events-none" />

      <div className="max-w-7xl mx-auto relative z-10">
        <motion.div
          className="text-center mb-16"
          initial={{ opacity: 0, y: 20 }}
          animate={isInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6 }}
        >
          <h2 className="text-4xl md:text-6xl font-bold tracking-tight mb-6">
            Intelligence for the <span className="text-primary">Tax-Aware</span> Trader
          </h2>
          <p className="text-muted-foreground max-w-2xl mx-auto text-lg">
            Real-time capital gains tracking, automated loss harvesting, and seamless broker integration for professional portfolio compliance.
          </p>
        </motion.div>

        {/* Dashboard Mockup */}
        <motion.div
          className="glassmorphism rounded-xl p-6 lg:p-8 shadow-2xl relative"
          initial={{ opacity: 0, y: 40 }}
          animate={isInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.7, delay: 0.2 }}
        >
          {/* Dashboard Header */}
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 mb-12 border-b border-border pb-8">
            <div>
              <h3 className="text-sm font-mono text-primary uppercase tracking-widest mb-1">Fiscal Year 2024-25</h3>
              <h4 className="text-2xl font-bold text-foreground">Consolidated Tax Dashboard</h4>
            </div>
            <div className="flex gap-3">
              <div className="bg-foreground/5 px-4 py-2 rounded-lg border border-border flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-primary animate-pulse" />
                <span className="text-xs font-medium text-foreground">Syncing Data</span>
              </div>
              <div className="bg-foreground/5 px-4 py-2 rounded-lg border border-border flex items-center gap-2">
                <CalendarDays className="w-4 h-4 text-foreground" />
                <span className="text-xs font-medium text-foreground">Mar 31 Target</span>
              </div>
            </div>
          </div>

          {/* Intelligence Grid */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
            {/* Left: Tax Liability + LTCG Tracker */}
            <div className="md:col-span-4 flex flex-col gap-6">
              <motion.div
                className="glassmorphism p-6 rounded-xl border-l-4 border-l-primary"
                initial={{ opacity: 0, x: -20 }}
                animate={isInView ? { opacity: 1, x: 0 } : {}}
                transition={{ delay: 0.4 }}
              >
                <p className="text-sm text-muted-foreground mb-2 font-medium">Estimated Tax Liability</p>
                <motion.span
                  className="text-4xl font-mono font-bold text-primary drop-shadow-[0_0_10px_hsl(var(--primary)/0.5)] block"
                  initial={{ opacity: 0 }}
                  animate={isInView ? { opacity: 1 } : {}}
                  transition={{ delay: 0.8 }}
                >
                  ₹1,42,850
                </motion.span>
                <div className="mt-4 flex items-center gap-2 text-xs text-primary/80">
                  <TrendingUp className="w-4 h-4" />
                  <span>+12.4% vs last quarter</span>
                </div>
              </motion.div>

              <motion.div
                className="glassmorphism p-6 rounded-xl"
                initial={{ opacity: 0, x: -20 }}
                animate={isInView ? { opacity: 1, x: 0 } : {}}
                transition={{ delay: 0.5 }}
              >
                <div className="flex justify-between items-center mb-4">
                  <p className="text-sm font-medium text-foreground">LTCG Exemption Tracker</p>
                  <span className="text-xs font-mono text-muted-foreground">₹85,000 / ₹1,25,000</span>
                </div>
                <div className="w-full bg-foreground/10 h-3 rounded-full overflow-hidden">
                  <motion.div
                    className="bg-primary h-full rounded-full"
                    initial={{ width: '0%' }}
                    animate={isInView ? { width: '68%' } : {}}
                    transition={{ delay: 0.8, duration: 1, ease: 'easeOut' }}
                  />
                </div>
                <p className="mt-3 text-[11px] text-muted-foreground leading-relaxed uppercase tracking-tighter">
                  You have <span className="text-foreground">₹40,000</span> remaining in your annual LTCG tax-free limit.
                </p>
              </motion.div>
            </div>

            {/* Right: P&L Breakdown */}
            <div className="md:col-span-8">
              <motion.div
                className="glassmorphism rounded-xl overflow-hidden"
                initial={{ opacity: 0, y: 20 }}
                animate={isInView ? { opacity: 1, y: 0 } : {}}
                transition={{ delay: 0.5 }}
              >
                <div className="bg-foreground/5 px-6 py-4 border-b border-border flex justify-between items-center">
                  <h4 className="text-xs font-bold uppercase tracking-widest text-foreground">Category-wise P&L Breakdown</h4>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-border">
                  {categories.map((cat, i) => (
                    <motion.div
                      key={cat.label}
                      className="p-6 hover:bg-foreground/5 transition-colors"
                      initial={{ opacity: 0, y: 15 }}
                      animate={isInView ? { opacity: 1, y: 0 } : {}}
                      transition={{ delay: 0.6 + i * 0.1 }}
                    >
                      <p className="text-[10px] text-muted-foreground font-bold uppercase mb-2 tracking-tighter">{cat.label}</p>
                      <p className={`text-xl font-mono mb-1 ${cat.highlight ? 'text-primary' : 'text-foreground'}`}>{cat.value}</p>
                      <p className={`text-[10px] ${cat.highlight ? 'text-muted-foreground' : 'text-primary'}`}>{cat.tax}</p>
                    </motion.div>
                  ))}
                </div>
              </motion.div>

              {/* Alert Cards */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-6">
                <motion.div
                  className="glassmorphism p-5 rounded-xl flex items-center gap-4"
                  initial={{ opacity: 0, y: 20 }}
                  animate={isInView ? { opacity: 1, y: 0 } : {}}
                  transition={{ delay: 0.8 }}
                >
                  <div className="w-12 h-12 rounded-lg bg-primary/20 flex items-center justify-center">
                    <Sparkles className="w-5 h-5 text-primary" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-primary uppercase">Smart Harvest Alert</p>
                    <p className="text-sm text-muted-foreground">Sell 40 units of RELIANCE to offset STCG by ₹12,400.</p>
                  </div>
                </motion.div>
                <motion.div
                  className="glassmorphism p-5 rounded-xl flex items-center gap-4"
                  initial={{ opacity: 0, y: 20 }}
                  animate={isInView ? { opacity: 1, y: 0 } : {}}
                  transition={{ delay: 0.9 }}
                >
                  <div className="w-12 h-12 rounded-lg bg-purple/20 flex items-center justify-center">
                    <ClipboardCheck className="w-5 h-5 text-purple" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-purple uppercase">Compliance Status</p>
                    <p className="text-sm text-muted-foreground">Quarterly advance tax payment due in 14 days.</p>
                  </div>
                </motion.div>
              </div>
            </div>
          </div>

          {/* Footer decoration */}
          <div className="mt-8 pt-6 border-t border-border flex items-center justify-between opacity-50">
            <div className="flex gap-4">
              <div className="flex items-center gap-1">
                <div className="w-1 h-1 rounded-full bg-primary" />
                <span className="text-[9px] font-mono text-muted-foreground">AES_256_ENCRYPTED</span>
              </div>
              <div className="flex items-center gap-1">
                <div className="w-1 h-1 rounded-full bg-primary" />
                <span className="text-[9px] font-mono text-muted-foreground">FIFO_ENGINE_V4</span>
              </div>
            </div>
            <span className="text-[10px] uppercase font-bold tracking-widest text-muted-foreground">Powered by StockTax Intelligence</span>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
