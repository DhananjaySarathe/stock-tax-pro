import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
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

// ── helpers ──────────────────────────────────────────────────────────────────
function GlowDot({ pulse = false }: { pulse?: boolean }) {
  return (
    <span
      className={`inline-block w-2 h-2 rounded-full bg-primary ${pulse ? 'animate-pulse' : ''}`}
    />
  );
}

// ── component ─────────────────────────────────────────────────────────────────
export default function MobileLanding() {
  const navigate = useNavigate();
  const [tradeVolume, setTradeVolume] = useState(60);
  const [exitPrice, setExitPrice] = useState(45);

  const projectedSavings = Math.round((tradeVolume * exitPrice * 12) / 100);
  const circumference = 2 * Math.PI * 44; // r=44 on viewBox 100
  const offset = circumference - (Math.max(tradeVolume, exitPrice) / 100) * circumference;

  return (
    <div className="min-h-screen bg-background text-foreground font-sans antialiased">

      {/* ── NAV ─────────────────────────────────────────────────────────────── */}
      <nav className="sticky top-0 z-50 bg-background/85 backdrop-blur-md border-b border-border px-5 py-3.5 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <TrendingUp className="w-5 h-5 text-primary" />
          <span className="font-bold text-base tracking-tight text-foreground">StockTax Pro</span>
        </div>
        <button
          onClick={() => navigate('/upload')}
          className="bg-primary text-primary-foreground px-4 py-2 text-xs font-bold rounded-md glow-teal hover:brightness-110 transition-all"
        >
          Get Started
        </button>
      </nav>

      {/* ── HERO ────────────────────────────────────────────────────────────── */}
      <section className="relative overflow-hidden px-5 pt-14 pb-16 flex flex-col items-center text-center">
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
          <h1 className="text-4xl font-extrabold leading-none tracking-tighter mb-5">
            Master Your Indian{' '}
            <br />
            <span className="text-primary italic">Stock Taxes.</span>
            <br />
            Automatically.
          </h1>
          <p className="text-sm text-muted-foreground leading-relaxed mb-8 max-w-xs mx-auto">
            The high-velocity tax engine for active traders. Wash-sale compliance, P&L ingestion,
            and LTCG optimisation in milliseconds.
          </p>

          <button
            onClick={() => navigate('/upload')}
            className="w-full bg-primary text-primary-foreground py-4 font-bold text-base rounded-md glow-teal hover:brightness-110 transition-all mb-6"
          >
            Optimise My Portfolio
          </button>

          {/* upload widget */}
          <div className="bg-card/60 backdrop-blur border border-border rounded-lg p-4 text-left">
            <div className="flex items-center gap-2 mb-3">
              <Upload className="w-4 h-4 text-primary" />
              <span className="text-[10px] font-bold uppercase tracking-widest text-primary">
                Document Ingestion
              </span>
            </div>
            <div className="border-2 border-dashed border-border rounded-md py-6 flex flex-col items-center gap-1">
              <CloudUpload className="w-6 h-6 text-muted-foreground" />
              <p className="text-[11px] text-muted-foreground">Drop Zerodha / Upstox P&amp;L PDF</p>
            </div>
          </div>
        </div>
      </section>

      {/* ── DASHBOARD INTELLIGENCE ──────────────────────────────────────────── */}
      <section className="px-5 py-12">
        <div className="flex items-end justify-between mb-7">
          <h2 className="text-2xl font-bold tracking-tight leading-tight">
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
          <div className="bg-card border border-border rounded-lg p-5 relative overflow-hidden">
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
          <div className="bg-card border border-border rounded-lg p-5">
            <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground mb-5">
              Tax Structure Breakdown
            </p>
            <div className="space-y-5">
              <div>
                <div className="flex justify-between text-xs font-mono mb-1.5">
                  <span>STCG (15%)</span>
                  <span>₹3,12,000</span>
                </div>
                <div className="h-1 bg-muted rounded-full">
                  <div className="h-1 bg-primary rounded-full w-[65%]" />
                </div>
              </div>
              <div>
                <div className="flex justify-between text-xs font-mono mb-1.5">
                  <span>LTCG (10%)</span>
                  <span>₹1,70,190</span>
                </div>
                <div className="h-1 bg-muted rounded-full">
                  <div className="h-1 bg-secondary rounded-full w-[35%]" />
                </div>
              </div>
            </div>
          </div>

          {/* LTCG Exemption Tracker */}
          <div className="bg-card border border-border rounded-lg p-5">
            <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground mb-3">
              LTCG Exemption Tracker
            </p>
            <div className="flex justify-between items-baseline mb-2">
              <span className="font-mono text-lg font-bold">
                ₹84,200{' '}
                <span className="text-muted-foreground text-xs font-normal">/ ₹1,25,000</span>
              </span>
              <span className="text-primary font-mono text-xs">67% Utilised</span>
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
      <section className="px-5 py-12 bg-card/30 relative overflow-hidden">
        <div
          className="pointer-events-none absolute inset-0 opacity-20"
          style={{
            background: 'radial-gradient(circle at 70% 50%,hsl(var(--purple)/0.5) 0%,transparent 60%)',
          }}
        />
        <div className="relative z-10">
          <span className="text-[10px] font-bold tracking-[0.3em] uppercase text-secondary border-b border-secondary pb-1">
            Simulation Zone
          </span>
          <h2 className="text-3xl font-bold tracking-tight mt-4 mb-8">What-If Scenarios</h2>

          <div className="space-y-8 mb-8">
            <div>
              <div className="flex justify-between items-center mb-3">
                <label className="text-xs font-bold uppercase tracking-widest">Trade Volume</label>
                <span className="font-mono text-secondary text-sm">{tradeVolume * 50} Units</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={tradeVolume}
                onChange={(e) => setTradeVolume(Number(e.target.value))}
                className="w-full h-1 bg-muted appearance-none cursor-pointer accent-secondary rounded-full"
              />
            </div>
            <div>
              <div className="flex justify-between items-center mb-3">
                <label className="text-xs font-bold uppercase tracking-widest">Exit Price (INR)</label>
                <span className="font-mono text-secondary text-sm">
                  ₹{(exitPrice * 142).toLocaleString('en-IN')}.00
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={exitPrice}
                onChange={(e) => setExitPrice(Number(e.target.value))}
                className="w-full h-1 bg-muted appearance-none cursor-pointer accent-secondary rounded-full"
              />
            </div>
          </div>

          {/* Circular savings */}
          <div className="bg-card/60 border border-secondary/30 rounded-lg p-8 flex flex-col items-center">
            <p className="text-[10px] uppercase tracking-[0.5em] text-muted-foreground mb-6">
              Projected Savings
            </p>
            <div className="relative w-44 h-44 flex items-center justify-center">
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
            <p className="text-xs text-muted-foreground text-center mt-5 max-w-xs">
              Simulate exit strategies to visualise tax impact before you click sell. Powered by
              the StockTax neural engine.
            </p>
            <button
              onClick={() => navigate('/upload')}
              className="mt-5 border border-secondary text-secondary px-6 py-3 text-xs font-bold uppercase tracking-widest rounded-md hover:bg-secondary hover:text-secondary-foreground transition-all"
            >
              Run Calculation
            </button>
          </div>
        </div>
      </section>

      {/* ── HARVESTING OPPORTUNITIES ─────────────────────────────────────────── */}
      <section className="px-5 py-12">
        <h2 className="text-2xl font-bold mb-7 flex items-center gap-2">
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
              className="bg-card border-l-4 border-destructive border border-border rounded-lg p-4"
            >
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 bg-muted rounded flex items-center justify-center font-mono text-xs font-bold">
                    {stock.ticker.slice(0, 4)}
                  </div>
                  <div>
                    <p className="font-mono text-sm font-bold">{stock.name}</p>
                    <p className="text-[10px] text-muted-foreground font-mono">
                      QTY: {stock.qty} | AVG: {stock.avg}
                    </p>
                  </div>
                </div>
                <span className="font-mono text-destructive font-bold text-sm">{stock.pnl}</span>
              </div>
              <div className="flex items-center justify-between">
                <div className="text-xs text-muted-foreground font-mono">{stock.days}</div>
                <div className="flex items-center gap-3">
                  <span className="font-mono text-primary font-bold text-sm">{stock.credit}</span>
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
        <div className="text-center mb-10">
          <h2 className="text-2xl font-bold mb-2">Neural Engine Architecture</h2>
          <p className="text-sm text-muted-foreground max-w-xs mx-auto">
            Proprietary logic mapping every transaction to SEBI-compliant tax rules.
          </p>
        </div>

        <div className="relative">
          {/* vertical line */}
          <div className="absolute left-5 top-5 bottom-5 w-px bg-gradient-to-b from-primary via-secondary to-destructive" />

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
                  <p className="text-xs text-muted-foreground leading-relaxed">{desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── AUDIT-READY REPORTS ──────────────────────────────────────────────── */}
      <section className="px-5 py-12">
        <h2 className="text-2xl font-bold italic mb-3">Audit-Ready Reports</h2>
        <p className="text-sm text-muted-foreground mb-7">
          Precision-crafted summaries verified against Section 111A and 112A of the Income Tax Act.
        </p>

        {/* report cards */}
        <div className="space-y-3 mb-8">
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
              className="bg-card border border-border rounded-lg p-4 flex items-center justify-between hover:border-primary/40 transition-all cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-muted rounded-md flex items-center justify-center text-primary">
                  <Icon className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-bold text-sm">{title}</h4>
                  <p className="text-[10px] text-muted-foreground font-mono">{meta}</p>
                </div>
              </div>
              <Download className="w-5 h-5 text-primary" />
            </div>
          ))}
        </div>

        {/* terminal */}
        <div className="bg-black border border-border rounded-lg p-4 shadow-2xl">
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
            { icon: ShieldCheck, label: 'SEBI\nCompliant' },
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
          <span className="inline-flex items-center gap-2 text-warning-amber text-xs">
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
          <span className="font-bold text-base tracking-tight">StockTax Pro</span>
        </div>
        <p className="text-[11px] text-muted-foreground leading-relaxed mb-8 max-w-xs">
          The ultimate tax automation platform for individual traders and investors in the Indian
          markets.
        </p>
        <div className="grid grid-cols-2 gap-6 mb-8">
          <div>
            <h4 className="text-xs font-bold mb-3">Product</h4>
            <ul className="space-y-2.5 text-xs text-muted-foreground">
              <li><a href="#" className="hover:text-primary transition-colors">Features</a></li>
              <li><a href="#" className="hover:text-primary transition-colors">Simulator</a></li>
              <li><a href="#" className="hover:text-primary transition-colors">Architecture</a></li>
            </ul>
          </div>
          <div>
            <h4 className="text-xs font-bold mb-3">Support</h4>
            <ul className="space-y-2.5 text-xs text-muted-foreground">
              <li className="hover:text-primary transition-colors cursor-pointer">Privacy Policy</li>
              <li className="hover:text-primary transition-colors cursor-pointer">Terms of Service</li>
              <li className="hover:text-primary transition-colors cursor-pointer">Risk Disclosure</li>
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
