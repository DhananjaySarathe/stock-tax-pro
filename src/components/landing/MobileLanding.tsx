import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  TrendingUp,
  Upload,
  CloudUpload,
  Wallet,
  TrendingDown,
  ShieldCheck,
  Sliders,
  Leaf,
  Database,
  Brain,
  FileText,
  Download,
  ArrowRight,
  Clock3,
  CheckCircle2,
} from 'lucide-react';
import WalkthroughSection from '@/components/landing/WalkthroughSection';
import LearningSection from '@/components/landing/LearningSection';

// ── helpers ──────────────────────────────────────────────────────────────────
function GlowDot({ pulse = false }: { pulse?: boolean }) {
  return (
    <span
      className={`inline-block w-2 h-2 rounded-full bg-primary ${pulse ? 'animate-pulse' : ''}`}
    />
  );
}

// ── component ─────────────────────────────────────────────────────────────────
export default function MobileLanding({ onOpenIntro }: { onOpenIntro?: () => void }) {
  const navigate = useNavigate();
  const [tradeVolume, setTradeVolume] = useState(60);
  const [exitPrice, setExitPrice] = useState(45);

  const projectedSavings = Math.round((tradeVolume * exitPrice * 12) / 100);
  const circumference = 2 * Math.PI * 44; // r=44 on viewBox 100
  const offset = circumference - (Math.max(tradeVolume, exitPrice) / 100) * circumference;

  return (
    <div className="min-h-screen font-sans antialiased bg-background text-foreground">

      {/* ── NAV ─────────────────────────────────────────────────────────────── */}
      <nav className="sticky top-0 z-50 bg-background/85 backdrop-blur-md border-b border-border px-5 py-3.5 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <TrendingUp className="w-5 h-5 text-primary" />
          <span className="text-base font-bold tracking-tight text-foreground">StockTax Pro</span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenIntro}
            className="px-3 py-2 text-[11px] font-bold transition-colors rounded-md border border-border text-foreground hover:bg-muted/30"
          >
            Tax Loss Harvesting
          </button>
          <button
            type="button"
            onClick={() => navigate('/learning')}
            className="px-3 py-2 text-[11px] font-bold transition-colors rounded-md border border-emerald-500/30 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/15"
          >
            Learn
          </button>
          <button
            onClick={() => navigate('/upload')}
            className="px-4 py-2 text-xs font-bold transition-all rounded-md bg-primary text-primary-foreground glow-teal hover:brightness-110"
          >
            Get Started
          </button>
        </div>
      </nav>

      {/* ── HERO ────────────────────────────────────────────────────────────── */}
      <section className="relative flex flex-col items-center px-5 pb-16 overflow-hidden text-center pt-14">
        {/* grid perspective bg */}
        <div
          className="pointer-events-none absolute bottom-0 left-[-10%] right-[-10%] h-[55%]"
          style={{
            backgroundImage:
              'linear-gradient(to right,rgba(0,255,102,0.06) 1px,transparent 1px),linear-gradient(to bottom,rgba(0,255,102,0.06) 1px,transparent 1px)',
            backgroundSize: '36px 36px',
            transform: 'perspective(400px) rotateX(55deg)',
            maskImage: 'linear-gradient(to top,black,transparent)',
            WebkitMaskImage: 'linear-gradient(to top,black,transparent)',
          }}
        />

        <div className="relative z-10 w-full max-w-sm">
          <h1 className="mb-5 text-4xl font-extrabold leading-none tracking-tighter">
            Master Your Indian{' '}
            <br />
            <span className="italic text-primary">Stock Taxes.</span>
            <br />
            Automatically.
          </h1>
          <p className="max-w-xs mx-auto mb-8 text-sm leading-relaxed text-muted-foreground">
            The high-velocity tax engine for active traders. Wash-sale compliance, P&L ingestion,
            and LTCG optimisation in milliseconds.
          </p>

          <button
            onClick={() => navigate('/upload')}
            className="w-full py-4 mb-6 text-base font-bold transition-all rounded-md bg-primary text-primary-foreground glow-teal hover:brightness-110"
          >
            Optimise My Portfolio
          </button>

          {/* upload widget */}
          <div className="p-4 text-left border rounded-lg bg-card/60 backdrop-blur border-border">
            <div className="flex items-center gap-2 mb-3">
              <Upload className="w-4 h-4 text-primary" />
              <span className="text-[10px] font-bold uppercase tracking-widest text-primary">
                Document Ingestion
              </span>
            </div>
            <div className="flex flex-col items-center gap-1 py-6 border-2 border-dashed rounded-md border-border">
              <CloudUpload className="w-6 h-6 text-muted-foreground" />
              <p className="text-[11px] text-muted-foreground">Drop Zerodha / Upstox P&amp;L PDF</p>
            </div>
          </div>
        </div>
      </section>

      {/* ── WALKTHROUGH VIDEO ─────────────────────────────────────────────── */}
      <WalkthroughSection />

      {/* ── DASHBOARD INTELLIGENCE ──────────────────────────────────────────── */}
      <section className="px-5 py-12">
        <div className="flex items-end justify-between mb-7">
          <h2 className="text-2xl font-bold leading-tight tracking-tight">
            Dashboard
            <br />
            Intelligence
          </h2>
          <div className="flex items-center gap-1.5 text-[10px] font-mono text-primary">
            <GlowDot pulse />
            LIVE FEED
          </div>
        </div>

        <div className="space-y-4">
          {/* Total Tax Liability */}
          <div className="relative p-5 overflow-hidden border rounded-lg bg-card border-border">
            <div className="absolute top-3 right-3 opacity-10">
              <Wallet className="w-12 h-12 text-primary" />
            </div>
            <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground mb-2">
              Total Tax Liability
            </p>
            <h3 className="font-mono text-4xl font-bold text-primary">₹4,82,190</h3>
            <div className="mt-3 flex items-center gap-1.5 text-destructive text-xs font-mono">
              <TrendingDown className="w-3.5 h-3.5" />
              +12.4% vs last scan
            </div>
          </div>

          {/* STCG/LTCG Breakdown */}
          <div className="p-5 border rounded-lg bg-card border-border">
            <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground mb-5">
              Tax Structure Breakdown
            </p>
            <div className="space-y-5">
              <div>
                <div className="flex justify-between text-xs font-mono mb-1.5">
                  <span>STCG (15%)</span>
                  <span>₹3,12,000</span>
                </div>
                <div className="h-1 rounded-full bg-muted">
                  <div className="h-1 bg-primary rounded-full w-[65%]" />
                </div>
              </div>
              <div>
                <div className="flex justify-between text-xs font-mono mb-1.5">
                  <span>LTCG (10%)</span>
                  <span>₹1,70,190</span>
                </div>
                <div className="h-1 rounded-full bg-muted">
                  <div className="h-1 bg-secondary rounded-full w-[35%]" />
                </div>
              </div>
            </div>
          </div>

          {/* LTCG Exemption Tracker */}
          <div className="p-5 border rounded-lg bg-card border-border">
            <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground mb-3">
              LTCG Exemption Tracker
            </p>
            <div className="flex items-baseline justify-between mb-2">
              <span className="font-mono text-lg font-bold">
                ₹84,200{' '}
                <span className="text-xs font-normal text-muted-foreground">/ ₹1,25,000</span>
              </span>
              <span className="font-mono text-xs text-primary">67% Utilised</span>
            </div>
            <div className="h-2.5 bg-muted rounded-full overflow-hidden">
              <div className="h-full bg-primary rounded-full w-[67%] glow-teal" />
            </div>
            <p className="text-[11px] text-muted-foreground mt-3 italic">
              Remaining exemption: ₹40,800
            </p>
          </div>
        </div>
      </section>

      {/* ── WHAT-IF SIMULATION ──────────────────────────────────────────────── */}
      <section className="relative px-5 py-12 overflow-hidden bg-card/30">
        <div
          className="absolute inset-0 pointer-events-none opacity-20"
          style={{
            background: 'radial-gradient(circle at 70% 50%,hsl(var(--purple)/0.5) 0%,transparent 60%)',
          }}
        />
        <div className="relative z-10">
          <span className="text-[10px] font-bold tracking-[0.3em] uppercase text-secondary border-b border-secondary pb-1">
            Simulation Zone
          </span>
          <h2 className="mt-4 mb-8 text-3xl font-bold tracking-tight">What-If Scenarios</h2>

          <div className="mb-8 space-y-8">
            <div>
              <div className="flex items-center justify-between mb-3">
                <label className="text-xs font-bold tracking-widest uppercase">Trade Volume</label>
                <span className="font-mono text-sm text-secondary">{tradeVolume * 50} Units</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={tradeVolume}
                onChange={(e) => setTradeVolume(Number(e.target.value))}
                className="w-full h-1 rounded-full appearance-none cursor-pointer bg-muted accent-secondary"
              />
            </div>
            <div>
              <div className="flex items-center justify-between mb-3">
                <label className="text-xs font-bold tracking-widest uppercase">Exit Price (INR)</label>
                <span className="font-mono text-sm text-secondary">
                  ₹{(exitPrice * 142).toLocaleString('en-IN')}.00
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={exitPrice}
                onChange={(e) => setExitPrice(Number(e.target.value))}
                className="w-full h-1 rounded-full appearance-none cursor-pointer bg-muted accent-secondary"
              />
            </div>
          </div>

          {/* Circular savings */}
          <div className="flex flex-col items-center p-8 border rounded-lg bg-card/60 border-secondary/30">
            <p className="text-[10px] uppercase tracking-[0.5em] text-muted-foreground mb-6">
              Projected Savings
            </p>
            <div className="relative flex items-center justify-center w-44 h-44">
              <svg className="absolute inset-0 w-full h-full -rotate-90" viewBox="0 0 100 100">
                <circle cx="50" cy="50" r="44" fill="none" stroke="hsl(var(--purple)/0.15)" strokeWidth="3" />
                <circle
                  cx="50"
                  cy="50"
                  r="44"
                  fill="none"
                  stroke="hsl(var(--purple))"
                  strokeWidth="3"
                  strokeDasharray={circumference}
                  strokeDashoffset={offset}
                  strokeLinecap="round"
                  style={{ transition: 'stroke-dashoffset 0.4s ease' }}
                />
              </svg>
              <div className="text-center">
                <h4 className="font-mono text-3xl font-bold">
                  ₹{projectedSavings > 999 ? `${(projectedSavings / 1000).toFixed(1)}k` : projectedSavings}
                </h4>
                <p className="text-[9px] tracking-widest text-secondary font-bold uppercase mt-1">
                  Saved via Harvesting
                </p>
              </div>
            </div>
            <p className="max-w-xs mt-5 text-xs text-center text-muted-foreground">
              Simulate exit strategies to visualise tax impact before you click sell. Powered by
              the StockTax neural engine.
            </p>
            <button
              onClick={() => navigate('/upload')}
              className="px-6 py-3 mt-5 text-xs font-bold tracking-widest uppercase transition-all border rounded-md border-secondary text-secondary hover:bg-secondary hover:text-secondary-foreground"
            >
              Run Calculation
            </button>
          </div>
        </div>
      </section>

      {/* ── LEARNING GUIDE ───────────────────────────────────────────────── */}
      <LearningSection className="px-5 py-12" />

      {/* ── HARVESTING OPPORTUNITIES ─────────────────────────────────────────── */}
      <section className="px-5 py-12">
        <h2 className="flex items-center gap-2 text-2xl font-bold mb-7">
          <Leaf className="w-6 h-6 text-primary" />
          Harvesting Opportunities
        </h2>

        <div className="space-y-3">
          {[
            { ticker: 'IDEA', name: 'Vodafone Idea', qty: '1,200', avg: '₹7.40', pnl: '-₹15,600', credit: '₹2,340', days: '214 days' },
            { ticker: 'YESBANK', name: 'Yes Bank Ltd', qty: '800', avg: '₹16.50', pnl: '-₹22,400', credit: '₹3,360', days: '98 days' },
          ].map((stock) => (
            <div
              key={stock.ticker}
              className="p-4 border border-l-4 rounded-lg bg-card border-destructive border-border"
            >
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-3">
                  <div className="flex items-center justify-center font-mono text-xs font-bold rounded w-9 h-9 bg-muted">
                    {stock.ticker.slice(0, 4)}
                  </div>
                  <div>
                    <p className="font-mono text-sm font-bold">{stock.name}</p>
                    <p className="text-[10px] text-muted-foreground font-mono">
                      QTY: {stock.qty} | AVG: {stock.avg}
                    </p>
                  </div>
                </div>
                <span className="font-mono text-sm font-bold text-destructive">{stock.pnl}</span>
              </div>
              <div className="flex items-center justify-between">
                <div className="font-mono text-xs text-muted-foreground">{stock.days}</div>
                <div className="flex items-center gap-3">
                  <span className="font-mono text-sm font-bold text-primary">{stock.credit}</span>
                  <button
                    onClick={() => navigate('/upload')}
                    className="bg-primary/10 text-primary border border-primary/30 px-3 py-1.5 text-[10px] font-bold uppercase rounded hover:bg-primary hover:text-primary-foreground transition-all"
                  >
                    Execute
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ── NEURAL ENGINE FLOW ──────────────────────────────────────────────── */}
      <section className="px-5 py-12 bg-card/30">
        <div className="mb-10 text-center">
          <h2 className="mb-2 text-2xl font-bold">Neural Engine Architecture</h2>
          <p className="max-w-xs mx-auto text-sm text-muted-foreground">
            Proprietary logic mapping every transaction to Income Tax Act rules (Sec 111A & 112A).
          </p>
        </div>

        <div className="relative">
          {/* vertical line */}
          <div className="absolute w-px left-5 top-5 bottom-5 bg-gradient-to-b from-primary via-secondary to-destructive" />

          <div className="space-y-8">
            {[
              {
                icon: Database,
                color: 'bg-primary text-primary-foreground glow-teal',
                label: 'Ingestion',
                desc: 'Direct API sync with top brokers and bulk PDF OCR extraction. Data is sanitised and normalised.',
              },
              {
                icon: Brain,
                color: 'bg-secondary text-secondary-foreground glow-purple',
                label: 'Analysis',
                labelColor: 'text-secondary',
                desc: 'Wash-sale checks, FIFO mapping, and corporate action adjustments (Splits, Bonuses, Mergers).',
              },
              {
                icon: FileText,
                color: 'bg-destructive text-destructive-foreground glow-red',
                label: 'Execution',
                labelColor: 'text-destructive',
                desc: 'One-click ITR-ready JSON generation and capital gains schedules for direct filing.',
              },
            ].map(({ icon: Icon, color, label, labelColor, desc }) => (
              <div key={label} className="flex items-start gap-5 pl-1">
                <div
                  className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 relative z-10 ${color}`}
                >
                  <Icon className="w-4 h-4" />
                </div>
                <div className="pt-1">
                  <h3 className={`font-bold text-base mb-1 ${labelColor ?? ''}`}>{label}</h3>
                  <p className="text-xs leading-relaxed text-muted-foreground">{desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── AUDIT-READY REPORTS ──────────────────────────────────────────────── */}
      <section className="px-5 py-12">
        <h2 className="mb-3 text-2xl italic font-bold">Audit-Ready Reports</h2>
        <p className="text-sm text-muted-foreground mb-7">
          Precision-crafted summaries verified against Section 111A and 112A of the Income Tax Act.
        </p>

        {/* report cards */}
        <div className="mb-8 space-y-3">
          {[
            {
              icon: FileText,
              title: 'Tax Summary (Detailed)',
              meta: 'PDF | 1.2 MB | Verified',
            },
            {
              icon: ShieldCheck,
              title: 'ITR Filing Summary (JSON)',
              meta: 'JSON | 42 KB | Schema v2.1',
            },
          ].map(({ icon: Icon, title, meta }) => (
            <div
              key={title}
              className="flex items-center justify-between p-4 transition-all border rounded-lg cursor-pointer bg-card border-border hover:border-primary/40"
            >
              <div className="flex items-center gap-3">
                <div className="flex items-center justify-center w-10 h-10 rounded-md bg-muted text-primary">
                  <Icon className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-sm font-bold">{title}</h4>
                  <p className="text-[10px] text-muted-foreground font-mono">{meta}</p>
                </div>
              </div>
              <Download className="w-5 h-5 text-primary" />
            </div>
          ))}
        </div>

        {/* terminal */}
        <div className="p-4 bg-black border rounded-lg shadow-2xl border-border">
          <div className="flex items-center gap-1.5 mb-4 pb-3 border-b border-border">
            <span className="w-2.5 h-2.5 rounded-full bg-destructive" />
            <span className="w-2.5 h-2.5 rounded-full bg-secondary" />
            <span className="w-2.5 h-2.5 rounded-full bg-primary" />
            <span className="ml-3 font-mono text-[10px] text-muted-foreground">
              terminal — stocktax-engine
            </span>
          </div>
          <div className="font-mono text-[11px] space-y-2">
            <p className="text-muted-foreground">[09:41:22] Initializing Secure Vault Ingestion...</p>
            <p className="text-primary">[SUCCESS] API Sync complete with Zerodha (1,240 records)</p>
            <p className="text-muted-foreground">[INFO] Mapping cost basis using FIFO protocols...</p>
            <p className="text-secondary">[SIMULATION] Harvesting potential detected: ₹12.4k</p>
            <p className="text-primary">[SUCCESS] Audit report hash: 0x82f...a12c</p>
            <span className="inline-block w-1.5 h-3.5 bg-primary animate-pulse" />
          </div>
        </div>
      </section>

      {/* ── TRUST BADGES ────────────────────────────────────────────────────── */}
      <section className="px-5 pb-10">
        <div className="grid grid-cols-3 gap-3">
          {[
            { icon: ShieldCheck, label: 'IT Act\nAligned' },
            { icon: CheckCircle2, label: 'AY 2025-26\nReady' },
            { icon: Sliders, label: 'Zero\nData Stored' },
          ].map(({ icon: Icon, label }) => (
            <div
              key={label}
              className="bg-card border border-border rounded-lg p-3 flex flex-col items-center gap-1.5 text-center"
            >
              <Icon className="w-5 h-5 text-primary" />
              <span className="text-[10px] font-bold leading-tight whitespace-pre-line text-muted-foreground">
                {label}
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* ── URGENCY BANNER ──────────────────────────────────────────────────── */}
      <section className="px-5 py-4 bg-warning/5 border-y border-warning/15">
        <div className="flex items-center justify-between text-sm">
          <span className="inline-flex items-center gap-2 text-xs text-warning-amber">
            <Clock3 className="w-4 h-4" />
            Tax harvesting window closes March 31st.
          </span>
          <button
            onClick={() => navigate('/upload')}
            className="flex items-center gap-1 text-xs font-semibold text-warning-amber hover:underline"
          >
            Start <ArrowRight className="w-3 h-3" />
          </button>
        </div>
      </section>

      {/* ── FOOTER ──────────────────────────────────────────────────────────── */}
      <footer className="px-5 py-10 border-t border-border">
        <div className="flex items-center gap-2 mb-4">
          <TrendingUp className="w-5 h-5 text-primary" />
          <span className="text-base font-bold tracking-tight">StockTax Pro</span>
        </div>
        <p className="text-[11px] text-muted-foreground leading-relaxed mb-8 max-w-xs">
          The ultimate tax automation platform for individual traders and investors in the Indian
          markets.
        </p>
        <div className="grid grid-cols-2 gap-6 mb-8">
          <div>
            <h4 className="mb-3 text-xs font-bold">Product</h4>
            <ul className="space-y-2.5 text-xs text-muted-foreground">
              <li><a href="#" className="transition-colors hover:text-primary">Features</a></li>
              <li><a href="#" className="transition-colors hover:text-primary">Simulator</a></li>
              <li><a href="#" className="transition-colors hover:text-primary">Architecture</a></li>
            </ul>
          </div>
          <div>
            <h4 className="mb-3 text-xs font-bold">Support</h4>
            <ul className="space-y-2.5 text-xs text-muted-foreground">
              <li><Link to="/privacy" className="transition-colors hover:text-primary">Privacy Policy</Link></li>
              <li><Link to="/terms" className="transition-colors hover:text-primary">Terms of Service</Link></li>
              <li><Link to="/risk-disclosure" className="transition-colors hover:text-primary">Risk Disclosure</Link></li>
            </ul>
          </div>
        </div>
        <p className="text-[10px] text-muted-foreground">
          Not tax advice — consult a CA for complex situations. © 2026 StockTax Pro.
        </p>
      </footer>
    </div>
  );
}
