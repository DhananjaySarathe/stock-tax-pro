import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { TrendingUp, Upload, BarChart3, Scissors, ArrowRight, Clock } from 'lucide-react';
import { useStore } from '@/store/useStore';
import { generateMockTrades, generateMockHoldings, generateMockCarryForwardLosses } from '@/lib/mockData';

export default function Landing() {
  const navigate = useNavigate();
  const loadData = useStore(s => s.loadData);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 50);
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleDemo = () => {
    loadData(generateMockTrades(), generateMockHoldings(), generateMockCarryForwardLosses());
    navigate('/dashboard/overview');
  };

  return (
    <div className="min-h-screen bg-background grid-bg">
      {/* Navbar */}
      <nav className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${scrolled ? 'bg-background/90 backdrop-blur-xl border-b border-border' : ''}`}>
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <TrendingUp className="w-6 h-6 text-primary" />
            <span className="font-bold text-lg text-foreground">StockTax Pro</span>
          </div>
          <div className="flex items-center gap-3">
            <button onClick={() => navigate('/auth')} className="text-sm text-muted-foreground hover:text-foreground transition-colors px-4 py-2">Sign In</button>
            <button onClick={() => navigate('/upload')} className="text-sm bg-primary text-primary-foreground px-5 py-2 rounded-full font-medium hover:opacity-90 transition-opacity">
              Get Started Free
            </button>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="pt-32 pb-20 px-6">
        <div className="max-w-7xl mx-auto flex flex-col lg:flex-row items-center gap-12">
          <div className="lg:w-[55%] space-y-8">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-primary/10 border border-primary/20">
              <span className="text-primary text-sm">✦ Built for Indian Traders</span>
            </div>

            <h1 className="text-5xl lg:text-7xl font-bold leading-tight">
              <span className="text-foreground">Know Exactly</span>
              <br />
              <span className="bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">What You Owe.</span>
            </h1>

            <p className="text-lg text-muted-foreground max-w-xl leading-relaxed">
              Upload your AngelOne trades. Get your complete tax picture — STCG, LTCG, F&O, harvesting opportunities, and exactly what to do before March 31st.
            </p>

            <div className="flex flex-wrap gap-4">
              <button onClick={() => navigate('/upload')} className="bg-primary text-primary-foreground px-8 py-3.5 rounded-full font-semibold text-base hover:opacity-90 transition-opacity flex items-center gap-2">
                Upload Trades Free <ArrowRight className="w-4 h-4" />
              </button>
              <button onClick={handleDemo} className="border border-border text-foreground px-8 py-3.5 rounded-full font-medium text-base hover:bg-muted/30 transition-colors">
                See a Demo
              </button>
            </div>

            <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
              <span>🔒 No permanent storage</span>
              <span>·</span>
              <span>📊 AngelOne supported</span>
              <span>·</span>
              <span>✅ AY 2025-26 ready</span>
            </div>
          </div>

          {/* Floating preview card */}
          <div className="lg:w-[45%] flex justify-center">
            <div className="animate-float relative">
              <div className="absolute inset-0 bg-primary/10 rounded-3xl blur-3xl -z-10" />
              <div className="glassmorphism rounded-2xl p-6 w-80 space-y-4">
                <div className="text-xs text-muted-foreground uppercase tracking-wider">Tax Liability FY 2024-25</div>
                <div className="text-3xl font-mono font-bold text-foreground">₹48,240</div>
                <div className="flex gap-2">
                  <div className="flex-1 bg-primary/20 rounded-lg p-3">
                    <div className="text-xs text-muted-foreground">STCG</div>
                    <div className="font-mono text-sm text-foreground">₹32,100</div>
                  </div>
                  <div className="flex-1 bg-secondary/20 rounded-lg p-3">
                    <div className="text-xs text-muted-foreground">LTCG</div>
                    <div className="font-mono text-sm text-foreground">₹16,140</div>
                  </div>
                </div>
                <div className="bg-primary/10 rounded-lg p-3 flex items-center gap-2">
                  <Scissors className="w-4 h-4 text-primary" />
                  <span className="text-sm text-primary font-medium">Save ₹14,300 with harvesting</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="py-20 px-6 border-t border-border">
        <div className="max-w-5xl mx-auto">
          <h2 className="text-3xl font-bold text-center mb-16 text-foreground">How It Works</h2>
          <div className="grid md:grid-cols-3 gap-8">
            {[
              { step: '01', icon: Upload, title: 'Upload AngelOne CSV', desc: 'Export your trades from AngelOne and drop the file here.' },
              { step: '02', icon: BarChart3, title: 'AI Maps Every Trade', desc: 'FIFO matching, STCG/LTCG classification, all automated.' },
              { step: '03', icon: Scissors, title: 'Get Your Tax Breakdown', desc: 'Complete tax picture with harvesting recommendations.' },
            ].map(s => (
              <div key={s.step} className="relative card-finance p-8 text-center">
                <div className="absolute top-4 left-4 text-5xl font-mono font-bold text-muted/30">{s.step}</div>
                <s.icon className="w-10 h-10 text-primary mx-auto mb-4" />
                <h3 className="font-semibold text-foreground mb-2">{s.title}</h3>
                <p className="text-sm text-muted-foreground">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Feature Cards */}
      <section className="py-20 px-6">
        <div className="max-w-5xl mx-auto grid md:grid-cols-3 gap-6">
          <div className="card-finance p-6 glow-teal">
            <BarChart3 className="w-8 h-8 text-primary mb-4" />
            <h3 className="font-semibold text-foreground mb-2">Tax Breakdown</h3>
            <p className="text-sm text-muted-foreground">STCG, LTCG, Intraday, F&O — every category computed automatically.</p>
          </div>
          <div className="card-finance p-6 glow-purple relative">
            <span className="absolute top-3 right-3 bg-secondary/15 text-secondary text-xs px-2 py-0.5 rounded-full">✦ Core Feature</span>
            <Scissors className="w-8 h-8 text-secondary mb-4" />
            <h3 className="font-semibold text-foreground mb-2">Tax Harvesting Simulator</h3>
            <p className="text-sm text-muted-foreground">Drag sliders to simulate selling positions and see tax savings instantly.</p>
          </div>
          <div className="card-finance p-6 glow-amber">
            <Clock className="w-8 h-8 text-warning-amber mb-4" />
            <h3 className="font-semibold text-foreground mb-2">Carry Forward Manager</h3>
            <p className="text-sm text-muted-foreground">Track losses from prior years and see how they offset this year's gains.</p>
          </div>
        </div>
      </section>

      {/* Urgency Banner */}
      <section className="py-5 px-6 bg-warning-amber/5 border-y border-warning-amber/10">
        <div className="max-w-5xl mx-auto flex items-center justify-center gap-4 text-sm">
          <span className="text-warning-amber">⏳ Your tax harvesting window is closing before March 31st.</span>
          <button onClick={() => navigate('/upload')} className="text-warning-amber font-medium hover:underline flex items-center gap-1">
            Start Now <ArrowRight className="w-3 h-3" />
          </button>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-12 px-6 border-t border-border">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-primary" />
            <span className="font-semibold text-foreground">StockTax Pro</span>
          </div>
          <p className="text-xs text-muted-foreground">Not tax advice — consult a CA for complex situations.</p>
        </div>
      </footer>
    </div>
  );
}
