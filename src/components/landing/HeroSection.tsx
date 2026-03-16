import { useNavigate } from 'react-router-dom';
import { ArrowRight, BarChart3, LineChart, Lock, Scissors, ShieldCheck } from 'lucide-react';
import { motion } from 'framer-motion';
import { useStore } from '@/store/useStore';
import { useSimulationStore } from '@/store/simulationStore';
import { generateMockTrades, generateMockHoldings, generateMockCarryForwardLosses, generateMockOtherIncome, generateMockAdvanceTaxPaid } from '@/lib/mockData';

export default function HeroSection() {
  const navigate = useNavigate();

  const handleDemo = () => {
    // Ensure mock trades (FY 2024-25) are loaded against the correct year
    useStore.getState().setSelectedFY('2024-25');
    useStore.getState().loadData(generateMockTrades(), generateMockHoldings(), generateMockCarryForwardLosses());
    useStore.getState().setIsDemoData(true);

    // Seed simulation store so Simulation page sections render with realistic data
    const { totalTaxLiability } = useStore.getState().computedTax;
    const sim = useSimulationStore.getState();
    sim.clearSimulatedTrades();
    sim.setOtherIncome(generateMockOtherIncome());
    sim.setAdvanceTaxPaid(generateMockAdvanceTaxPaid(totalTaxLiability));
    sim.setTaxBudget(Math.round(totalTaxLiability * 1.2));

    navigate('/dashboard/overview');
  };

  return (
    <section className="relative pt-32 pb-20 px-6 overflow-hidden">
      {/* Background glows */}
      <div className="absolute top-[-20%] left-[-10%] w-[50%] h-[50%] rounded-full bg-purple/10 blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[-20%] right-[-10%] w-[60%] h-[60%] rounded-full bg-primary/5 blur-[150px] pointer-events-none" />

      <div className="max-w-[1200px] mx-auto grid grid-cols-1 lg:grid-cols-2 gap-16 lg:gap-8 items-center relative z-10">
        {/* Left Column */}
        <motion.div
          className="flex flex-col gap-8 max-w-xl relative"
          initial={{ opacity: 0, x: -40 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.7, ease: 'easeOut' }}
        >
          {/* Accent line */}
          <div className="absolute -left-6 top-2 bottom-4 w-[2px] bg-gradient-to-b from-primary via-primary/20 to-transparent hidden md:block" />

          <div className="flex flex-col gap-6">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full glassmorphism w-fit">
              <span className="w-2 h-2 rounded-full bg-primary animate-pulse shadow-[0_0_8px_hsl(var(--primary))]" />
              <span className="font-mono text-xs uppercase tracking-widest text-muted-foreground">Built for Indian Traders</span>
            </div>

            <h1 className="text-5xl sm:text-6xl lg:text-7xl font-bold leading-[1.1] tracking-tight">
              <span className="text-foreground">Know Exactly</span>
              <br />
              <span className="bg-gradient-to-r from-primary to-purple bg-clip-text text-transparent">What You Owe.</span>
            </h1>

            <p className="text-lg text-muted-foreground leading-relaxed max-w-md">
              Upload trades from Angel One, Kite, or Upstox. Get your complete tax picture — STCG, LTCG, F&O, harvesting opportunities, and exactly what to do before March 31st.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center">
            <button
              onClick={() => navigate('/upload')}
              className="h-12 px-8 bg-primary text-primary-foreground font-semibold text-[15px] rounded-lg glow-teal hover:scale-[1.02] transition-all duration-300 flex items-center gap-2 group"
            >
              Upload Trades Free
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </button>
            <button
              onClick={handleDemo}
              className="h-12 px-8 border border-border text-foreground rounded-lg font-medium hover:bg-muted/30 transition-colors"
            >
              See a Demo
            </button>
          </div>

          <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <Lock className="w-4 h-4 text-primary" />
              No permanent storage
            </span>
            <span>·</span>
            <span className="inline-flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-primary" />
              <span className="flex items-center gap-1.5">
                <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold" style={{ backgroundColor: 'hsl(210,100%,50%,0.15)', color: 'hsl(210,100%,65%)' }}>Angel One</span>
                <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold" style={{ backgroundColor: 'hsl(140,70%,45%,0.15)', color: 'hsl(140,70%,55%)' }}>Kite</span>
                <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold" style={{ backgroundColor: 'hsl(270,70%,55%,0.15)', color: 'hsl(270,70%,70%)' }}>Upstox</span>
              </span>
            </span>
            <span>·</span>
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-primary" />
              AY 2025-26 ready
            </span>
          </div>
        </motion.div>

        {/* Right Column: Interactive Demo Card */}
        <motion.div
          className="relative w-full max-w-md mx-auto lg:ml-auto lg:mr-0"
          initial={{ opacity: 0, y: 30, rotateY: -10 }}
          animate={{ opacity: 1, y: 0, rotateY: 0 }}
          transition={{ duration: 0.8, delay: 0.3, ease: 'easeOut' }}
        >
          <div className="absolute inset-0 bg-primary/10 blur-[80px] rounded-full" />

          <div className="relative animate-float glassmorphism rounded-2xl p-8 shadow-2xl">
            {/* Card Header */}
            <div className="flex justify-between items-center mb-8 border-b border-border pb-4">
              <h3 className="font-semibold text-lg text-foreground flex items-center gap-2">
                <LineChart className="w-5 h-5 text-purple" />
                Live Projection
              </h3>
              <div className="flex gap-1.5">
                <div className="w-2.5 h-2.5 rounded-full bg-foreground/20" />
                <div className="w-2.5 h-2.5 rounded-full bg-foreground/20" />
                <div className="w-2.5 h-2.5 rounded-full bg-foreground/20" />
              </div>
            </div>

            {/* Counter */}
            <div className="flex flex-col gap-2 mb-8">
              <p className="font-mono text-xs text-muted-foreground uppercase tracking-widest">Tax Liability FY 2024-25</p>
              <div className="flex items-baseline gap-1">
                <motion.span
                  className="font-mono text-4xl sm:text-5xl font-bold text-primary drop-shadow-[0_0_15px_hsl(var(--primary)/0.4)]"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 1, duration: 0.5 }}
                >
                  ₹48,240
                </motion.span>
              </div>
            </div>

            {/* Mini Chart */}
            <div className="h-32 w-full bg-background/40 rounded-lg border border-border relative overflow-hidden mb-6">
              <div className="absolute inset-0 opacity-20" style={{ background: 'linear-gradient(0deg, hsl(var(--primary)) 0%, transparent 100%)' }} />
              <svg className="w-full h-full" preserveAspectRatio="none" viewBox="0 0 100 40">
                <motion.path
                  d="M0,35 Q10,35 20,25 T40,15 T60,20 T80,5 T100,2"
                  fill="none"
                  stroke="hsl(var(--primary))"
                  strokeWidth="1.5"
                  vectorEffect="non-scaling-stroke"
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: 2, delay: 0.5, ease: 'easeInOut' }}
                />
              </svg>
            </div>

            {/* Tax categories */}
            <div className="flex gap-2 mb-4">
              <div className="flex-1 bg-primary/10 rounded-lg p-3">
                <div className="text-xs text-muted-foreground">STCG</div>
                <div className="font-mono text-sm text-foreground">₹32,100</div>
              </div>
              <div className="flex-1 bg-purple/10 rounded-lg p-3">
                <div className="text-xs text-muted-foreground">LTCG</div>
                <div className="font-mono text-sm text-foreground">₹16,140</div>
              </div>
            </div>

            {/* Harvest CTA */}
            <div className="bg-primary/10 rounded-lg p-3 flex items-center gap-2">
              <Scissors className="w-4 h-4 text-primary" />
              <span className="text-sm text-primary font-medium">Save ₹14,300 with harvesting</span>
            </div>

            {/* Status Footer */}
            <div className="flex justify-between items-center mt-4 bg-background/30 rounded-lg p-3 border border-border">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-primary shadow-[0_0_8px_hsl(var(--primary))]" />
                <span className="font-mono text-[10px] text-muted-foreground uppercase tracking-wider">Processing...</span>
              </div>
              <span className="font-mono text-[10px] text-foreground">100% ACCURATE</span>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
