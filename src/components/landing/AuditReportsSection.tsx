import { motion, useInView } from 'framer-motion';
import { useRef } from 'react';
import { ArrowRight, BarChart3, CheckCircle2, FileText, Rocket, ShieldCheck } from 'lucide-react';

const auditLogs = [
  { time: '[14:02:11]', level: 'INFO', levelColor: 'text-blue-400', msg: 'Syncing brokers: Angel One · Kite · Upstox... Done' },
  { time: '[14:02:15]', level: 'INFO', levelColor: 'text-blue-400', msg: 'Validating Section 112A limits...' },
  { time: '[14:02:18]', level: 'PASS', levelColor: 'text-primary', msg: 'LTCG threshold verification OK' },
  { time: '[14:02:22]', level: 'WARN', levelColor: 'text-warning-amber', msg: 'Speculative loss detected: ₹520' },
  { time: '[14:02:25]', level: 'AUDIT', levelColor: 'text-primary', msg: 'Audit trail locked and encrypted' },
];

export default function AuditReportsSection() {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: '-100px' });

  return (
    <section ref={ref} className="py-20 px-6 relative">
      <div className="max-w-[1200px] mx-auto relative z-10">
        {/* Hero Title */}
        <motion.div
          className="mb-16"
          initial={{ opacity: 0, y: 20 }}
          animate={isInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6 }}
        >
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-primary/30 bg-primary/5 mb-6">
            <span className="w-2 h-2 rounded-full bg-primary animate-pulse" />
            <span className="text-[10px] font-mono uppercase tracking-widest text-primary">System Status: Optimal</span>
          </div>
          <h2 className="text-5xl md:text-6xl font-extrabold tracking-tight mb-4">
            Ready for ITR in <span className="text-primary underline decoration-primary/30">One Click.</span>
          </h2>
          <p className="text-muted-foreground max-w-2xl text-lg font-light leading-relaxed">
            Automated tax finalization engine. Verified compliance across 50,000+ transaction types. Your financial integrity, mathematically proven.
          </p>
        </motion.div>

        {/* Bento Grid */}
        <div className="grid grid-cols-12 gap-6">
          {/* Large Verification Card */}
          <motion.div
            className="col-span-12 lg:col-span-8 glassmorphism rounded-xl p-8 glow-teal relative overflow-hidden group"
            initial={{ opacity: 0, y: 30 }}
            animate={isInView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.6, delay: 0.2 }}
          >
            <div className="absolute top-0 right-0 p-6">
              <span className="font-mono text-[10px] text-muted-foreground">REF: ST-PRO-2025-AUDIT</span>
            </div>
            <div className="flex flex-col md:flex-row items-center gap-12 py-8">
              {/* Checkmark */}
              <motion.div
                className="relative flex-shrink-0"
                initial={{ scale: 0 }}
                animate={isInView ? { scale: 1 } : {}}
                transition={{ delay: 0.5, type: 'spring', stiffness: 200 }}
              >
                <div className="w-48 h-48 rounded-full border-4 border-primary/20 flex items-center justify-center bg-primary/5">
                  <CheckCircle2 className="w-24 h-24 text-primary drop-shadow-[0_0_10px_hsl(var(--primary)/0.5)]" />
                </div>
                <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 bg-background px-4 py-1 border border-primary rounded-full">
                  <span className="text-primary font-mono text-xs font-bold tracking-tighter">VERIFIED</span>
                </div>
              </motion.div>

              <div className="space-y-6 flex-grow">
                <div>
                  <h3 className="text-3xl font-bold mb-1 text-foreground">Ready for Filing</h3>
                  <p className="text-muted-foreground font-mono text-xs">All checks passed: Section 111A / 112A, Income Tax Act, Internal Logic V4.2</p>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="p-4 border border-border rounded-lg bg-foreground/5">
                    <span className="block text-muted-foreground text-[10px] uppercase tracking-wider mb-1 font-mono">Short-term Gain</span>
                    <motion.span
                      className="text-xl font-bold text-foreground"
                      initial={{ opacity: 0 }}
                      animate={isInView ? { opacity: 1 } : {}}
                      transition={{ delay: 0.8 }}
                    >
                      ₹12,48,202
                    </motion.span>
                  </div>
                  <div className="p-4 border border-border rounded-lg bg-foreground/5">
                    <span className="block text-muted-foreground text-[10px] uppercase tracking-wider mb-1 font-mono">Tax Payable</span>
                    <motion.span
                      className="text-xl font-bold text-foreground"
                      initial={{ opacity: 0 }}
                      animate={isInView ? { opacity: 1 } : {}}
                      transition={{ delay: 0.9 }}
                    >
                      ₹1,87,230
                    </motion.span>
                  </div>
                </div>
                <button className="w-full bg-primary text-primary-foreground font-bold py-4 rounded-lg flex items-center justify-center gap-2 hover:scale-[1.01] transition-transform">
                  <Rocket className="w-4 h-4" />
                  DOWNLOAD FINAL ITR-3 REPORT
                </button>
              </div>
            </div>
            <div className="mt-8 pt-8 border-t border-border/50">
              <div className="flex justify-between items-center text-xs text-muted-foreground font-mono uppercase tracking-widest">
                <span>Data Integrity Hash</span>
                <span className="text-primary">0x8823...AF21</span>
              </div>
            </div>
          </motion.div>

          {/* Tax Summary Card */}
          <motion.div
            className="col-span-12 md:col-span-6 lg:col-span-4 glassmorphism rounded-xl p-6 flex flex-col justify-between"
            initial={{ opacity: 0, y: 30 }}
            animate={isInView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.6, delay: 0.3 }}
          >
            <div>
              <div className="w-10 h-10 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center mb-4">
                <FileText className="w-5 h-5 text-primary" />
              </div>
              <h3 className="text-lg font-bold mb-2 text-foreground">Tax Summary Report</h3>
              <p className="text-muted-foreground text-sm leading-relaxed">Consolidated view of all realized gains, dividend income, and carried forward losses.</p>
            </div>
            <div className="mt-6 flex items-center gap-2 text-primary text-xs font-mono font-bold cursor-pointer group">
              VIEW DETAILS
              <ArrowRight className="w-3 h-3 group-hover:translate-x-1 transition-transform" />
            </div>
          </motion.div>

          {/* Terminal / Audit Trail */}
          <motion.div
            className="col-span-12 md:col-span-6 lg:col-span-4 bg-background/80 rounded-xl p-6 border border-border overflow-hidden"
            initial={{ opacity: 0, y: 30 }}
            animate={isInView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.6, delay: 0.4 }}
          >
            <div className="flex items-center gap-2 mb-4 border-b border-border pb-2">
              <div className="flex gap-1.5">
                <div className="w-2.5 h-2.5 rounded-full bg-loss-red/30" />
                <div className="w-2.5 h-2.5 rounded-full bg-warning-amber/30" />
                <div className="w-2.5 h-2.5 rounded-full bg-primary/30" />
              </div>
              <span className="text-[10px] font-mono text-muted-foreground ml-4">COMPLIANCE_AUDIT_TRAIL.LOG</span>
            </div>
            <div className="font-mono text-[11px] space-y-2">
              {auditLogs.map((log, i) => (
                <motion.div
                  key={i}
                  className="flex gap-3"
                  initial={{ opacity: 0, x: -10 }}
                  animate={isInView ? { opacity: 1, x: 0 } : {}}
                  transition={{ delay: 0.6 + i * 0.1 }}
                >
                  <span className="text-muted-foreground/50">{log.time}</span>
                  <span className={log.levelColor}>{log.level}</span>
                  <span className="text-foreground/80">{log.msg}</span>
                </motion.div>
              ))}
              <motion.div
                className="flex gap-3"
                animate={{ opacity: [1, 0.3, 1] }}
                transition={{ repeat: Infinity, duration: 1.5 }}
              >
                <span className="text-muted-foreground/50">_</span>
              </motion.div>
            </div>
          </motion.div>

          {/* Trade Analysis Card */}
          <motion.div
            className="col-span-12 md:col-span-6 lg:col-span-4 glassmorphism rounded-xl p-6 flex flex-col justify-between"
            initial={{ opacity: 0, y: 30 }}
            animate={isInView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.6, delay: 0.5 }}
          >
            <div>
              <div className="w-10 h-10 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center mb-4">
                <BarChart3 className="w-5 h-5 text-primary" />
              </div>
              <h3 className="text-lg font-bold mb-2 text-foreground">Trade Analysis</h3>
              <p className="text-muted-foreground text-sm leading-relaxed">Deep-dive into every buy/sell event with FIFO matching logic verification.</p>
            </div>
            <div className="mt-6 flex items-center gap-2 text-primary text-xs font-mono font-bold cursor-pointer group">
              EXPLORE DATA
              <ArrowRight className="w-3 h-3 group-hover:translate-x-1 transition-transform" />
            </div>
          </motion.div>

          {/* ITR Filing Card */}
          <motion.div
            className="col-span-12 md:col-span-6 lg:col-span-4 glassmorphism rounded-xl p-6 flex flex-col justify-between"
            initial={{ opacity: 0, y: 30 }}
            animate={isInView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.6, delay: 0.6 }}
          >
            <div>
              <div className="w-10 h-10 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center mb-4">
                <ShieldCheck className="w-5 h-5 text-primary" />
              </div>
              <h3 className="text-lg font-bold mb-2 text-foreground">ITR Filing Summary</h3>
              <p className="text-muted-foreground text-sm leading-relaxed">The final JSON/XML generation status for hassle-free upload to the IT portal.</p>
            </div>
            <div className="mt-6 flex items-center gap-2 text-primary text-xs font-mono font-bold cursor-pointer group">
              VIEW SUMMARY
              <ArrowRight className="w-3 h-3 group-hover:translate-x-1 transition-transform" />
            </div>
          </motion.div>
        </div>

        {/* Trust Badges */}
        <motion.div
          className="mt-20 py-12 border-y border-border flex flex-wrap justify-center md:justify-between items-center gap-8 opacity-50"
          initial={{ opacity: 0 }}
          animate={isInView ? { opacity: 0.5 } : {}}
          transition={{ delay: 0.8 }}
        >
          <span className="font-mono text-sm tracking-widest text-muted-foreground">ISO 27001 CERTIFIED</span>
          <span className="font-mono text-sm tracking-widest text-muted-foreground">BANK-GRADE ENCRYPTION</span>
          <span className="font-mono text-sm tracking-widest text-muted-foreground">ICAI COMPLIANT</span>
          <span className="font-mono text-sm tracking-widest text-muted-foreground">256-BIT SSL PROTECTED</span>
        </motion.div>
      </div>
    </section>
  );
}
