import { motion, useInView } from 'framer-motion';
import { useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Database, GitBranch, LucideIcon, Zap } from 'lucide-react';

const steps: {
  icon: LucideIcon;
  iconColor: string;
  title: string;
  description: string;
  borderColor: string;
  accentColor: string;
  side: 'left' | 'right';
}[] = [
  {
    icon: Database,
    iconColor: 'text-purple',
    title: 'Ingestion',
    description: 'Upload P&L exports from Angel One, Kite (Zerodha), or Upstox — even multiple brokers together. All trade data parsed and normalized instantly.',
    borderColor: 'border-purple',
    accentColor: 'bg-purple',
    side: 'right' as const,
  },
  {
    icon: GitBranch,
    iconColor: 'text-foreground/80',
    title: 'FIFO Matching & Classification',
    description: 'Cross-references holding periods for every trade. Automatic STCG/LTCG classification per Section 112A/111A.',
    borderColor: 'border-foreground/40',
    accentColor: 'bg-foreground/40',
    side: 'left' as const,
  },
  {
    icon: Zap,
    iconColor: 'text-primary',
    title: 'Tax Computation & Harvesting',
    description: 'Complete tax engine with carry-forward loss offset, grandfathering, and real-time harvesting recommendations.',
    borderColor: 'border-primary',
    accentColor: 'bg-primary',
    side: 'right' as const,
  },
];

export default function AlgorithmSection() {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: '-100px' });
  const navigate = useNavigate();

  return (
    <section ref={ref} className="py-20 px-6 relative">
      {/* Background glows */}
      <div className="fixed top-0 left-1/4 w-96 h-96 bg-purple/10 rounded-full blur-[120px] pointer-events-none" />
      <div className="fixed bottom-0 right-1/4 w-96 h-96 bg-primary/10 rounded-full blur-[120px] pointer-events-none" />

      <div className="max-w-[1200px] mx-auto relative z-10">
        {/* Header */}
        <motion.div
          className="text-center mb-16"
          initial={{ opacity: 0, y: 20 }}
          animate={isInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6 }}
        >
          <h2 className="text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight mb-4 text-foreground">
            Algorithm & Architecture Flow
          </h2>
          <p className="text-muted-foreground text-lg max-w-2xl mx-auto mt-4">
            Deep-dive visual explainer of the tax computation engine. Explore the proprietary logic that maximizes your post-tax returns.
          </p>
        </motion.div>

        {/* Timeline */}
        <div className="relative w-full max-w-4xl mx-auto mt-12 px-4">
          {/* Central Spine */}
          <div
            className="absolute left-8 md:left-1/2 top-0 bottom-0 w-[2px] -ml-[1px] opacity-50 shadow-[0_0_15px_hsl(var(--purple)/0.5)]"
            style={{ background: 'linear-gradient(to bottom, hsl(var(--purple)) 0%, hsl(var(--primary)) 100%)' }}
          />

          {steps.map((step, i) => (
            <motion.div
              key={step.title}
              className={`relative flex flex-col ${step.side === 'left' ? 'md:flex-row-reverse' : 'md:flex-row'} justify-between items-center w-full mb-24 group`}
              initial={{ opacity: 0, y: 30 }}
              animate={isInView ? { opacity: 1, y: 0 } : {}}
              transition={{ delay: 0.3 + i * 0.2, duration: 0.6 }}
            >
              <div className="hidden md:block w-5/12" />

              {/* Node */}
              <motion.div
                className={`absolute left-8 md:left-1/2 -ml-5 w-10 h-10 rounded-full bg-background border-2 ${step.borderColor} flex items-center justify-center z-10`}
                style={{ boxShadow: `0 0 20px hsl(var(--${["purple","foreground","primary"][i]}) / 0.3)` }}
                initial={{ scale: 0 }}
                animate={isInView ? { scale: 1 } : {}}
                transition={{ delay: 0.5 + i * 0.2, type: 'spring', stiffness: 200 }}
              >
                <step.icon className={`w-4 h-4 ${step.iconColor}`} />
              </motion.div>

              <div className={`w-full md:w-5/12 pl-20 md:pl-0 ${step.side === 'left' ? 'md:pr-0 md:text-right flex flex-col items-start md:items-end' : ''}`}>
                <div className="glassmorphism p-6 rounded-lg relative overflow-hidden group-hover:border-primary/50 transition-colors w-full text-left">
                  <div className={`absolute top-0 ${step.side === 'left' ? 'right-0 hidden md:block' : 'left-0'} w-1 h-full ${step.accentColor}`} />
                  {step.side === 'left' && <div className={`absolute top-0 left-0 w-1 h-full ${step.accentColor} md:hidden block`} />}

                  <div className={`flex items-center gap-4 mb-3 ${step.side === 'left' ? 'md:flex-row-reverse' : ''}`}>
                    <step.icon className={`w-7 h-7 ${step.iconColor}`} />
                    <h3 className="text-2xl font-bold text-foreground">{step.title}</h3>
                  </div>
                  <p className={`text-muted-foreground font-mono text-sm leading-relaxed ${step.side === 'left' ? 'md:text-right' : ''}`}>
                    {step.description}
                  </p>
                </div>
              </div>
            </motion.div>
          ))}
        </div>

        {/* Bottom CTA */}
        <motion.div
          className="flex flex-col justify-center items-center gap-8 px-4 py-20 mt-12 glassmorphism rounded-xl border-t border-primary/20"
          style={{ background: 'linear-gradient(to bottom, transparent, hsl(var(--primary) / 0.05))' }}
          initial={{ opacity: 0, y: 30 }}
          animate={isInView ? { opacity: 1, y: 0 } : {}}
          transition={{ delay: 1, duration: 0.6 }}
        >
          <h2 className="text-3xl md:text-4xl font-bold text-center max-w-[720px] text-foreground drop-shadow-[0_0_10px_hsl(var(--primary)/0.3)]">
            Stop Overpaying Taxes. Start Harvesting Smarter.
          </h2>
          <button
            onClick={() => navigate('/upload')}
            className="h-14 px-8 bg-primary text-primary-foreground font-bold text-lg rounded-lg glow-teal hover:scale-[1.02] transition-all duration-300 flex items-center gap-2 group"
          >
            Get Started Free
            <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
          </button>
        </motion.div>
      </div>
    </section>
  );
}
