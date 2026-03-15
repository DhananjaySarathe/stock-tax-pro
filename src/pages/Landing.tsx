import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { TrendingUp, ArrowRight, ShieldCheck, Zap, BarChart3, Scissors } from 'lucide-react';
import { useStore } from '@/store/useStore';
import { generateMockTrades, generateMockHoldings, generateMockCarryForwardLosses } from '@/lib/mockData';

// Extracted UI Components
import HeroSection from '@/components/ui/HeroSection';
import IntelligenceDashboard from '@/components/ui/IntelligenceDashboard'; 
import HarvestingSimulator from '@/components/ui/HarvestingSimulator';
import TaxBreakdown from '@/components/ui/TaxBreakdown';
import AuditReports from '@/components/ui/AuditReports';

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
    <div className="min-h-screen bg-[#08080C] text-slate-100 font-sans selection:bg-primary/30 selection:text-primary overflow-x-hidden">
      {/* Abstract Background Elements */}
      <div className="fixed inset-0 z-0 pointer-events-none overflow-hidden mix-blend-screen">
        <div className="absolute top-[-20%] left-[-10%] w-[50%] h-[50%] rounded-full bg-purple-600/10 blur-[120px]"></div>
        <div className="absolute bottom-[-20%] right-[-10%] w-[60%] h-[60%] rounded-full bg-primary/10 blur-[150px]"></div>
        <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI0IiBoZWlnaHQ9IjQiPgo8cmVjdCB3aWR0aD0iNCIgaGVpZ2h0PSI0IiBmaWxsPSIjZmZmIiBmaWxsLW9wYWNpdHk9IjAuMDIiLz4KPC9zdmc+')] opacity-20 mix-blend-overlay"></div>
      </div>

      {/* Navigation */}
      <nav className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${scrolled ? 'bg-[#08080C]/80 backdrop-blur-md border-b border-white/5' : ''}`}>
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3 cursor-pointer group">
            <div className="w-8 h-8 flex items-center justify-center relative">
              <div className="absolute inset-0 bg-primary/20 rounded shadow-[0_0_15px_rgba(0,255,102,0.3)] group-hover:bg-primary/40 transition-colors"></div>
              <TrendingUp className="w-5 h-5 relative z-10 text-primary" />
            </div>
            <span className="font-bold text-lg tracking-tight text-white group-hover:text-primary transition-colors">StockTax Pro</span>
          </div>
          <div className="hidden md:flex items-center gap-8 text-sm font-medium">
            <a href="#features" className="text-muted-foreground hover:text-white transition-colors">Intelligence</a>
            <a href="#simulator" className="text-muted-foreground hover:text-white transition-colors">Simulators</a>
            <a href="#reports" className="text-muted-foreground hover:text-white transition-colors">Reports</a>
          </div>
          <div className="flex items-center gap-4">
            <button className="hidden sm:block text-sm font-bold text-white hover:text-primary transition-colors">Log In</button>
            <button onClick={() => navigate('/upload')} className="h-9 px-5 bg-white/10 hover:bg-white/20 text-white text-sm font-bold rounded border border-white/10 transition-all flex items-center gap-2">
              Get Started <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </nav>

      {/* 1. Hero Section Extracted Component */}
      <HeroSection />

      {/* 2. Dashboard Intelligence Extracted Component */}
      <div id="features" className="relative z-10 py-12 border-t border-white/5 bg-black/20">
        <IntelligenceDashboard />
      </div>

      {/* Simulator Segment */}
      <div id="simulator" className="relative z-10 border-t border-white/5 bg-black/20">
        {/* 3. Harvesting Simulator Extracted Component */}
        <HarvestingSimulator />
      </div>

      <div className="relative z-10 bg-[#0A0A0B] pb-24 border-t border-white/5 pt-12">
        {/* 4. Tax Breakdown Extracted Component */}
        <TaxBreakdown />
      </div>

      <div id="reports" className="relative z-10 pb-32 border-t border-white/5 pt-12">
        {/* 5. Audit Reports Extracted Component */}
        <AuditReports />
      </div>

      {/* CTA Section */}
      <section className="relative z-10 py-24 px-6 border-t border-white/5 bg-gradient-to-b from-[#08080C] to-[#0A0A0F]">
        <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI0IiBoZWlnaHQ9IjQiPgo8cmVjdCB3aWR0aD0iNCIgaGVpZ2h0PSI0IiBmaWxsPSIjZmZmIiBmaWxsLW9wYWNpdHk9IjAuMDIiLz4KPC9zdmc+')] opacity-20 mix-blend-overlay"></div>
        <div className="max-w-4xl mx-auto text-center relative z-20">
          <h2 className="text-4xl md:text-5xl font-bold mb-6 text-white">Ready to optimize your taxes?</h2>
          <p className="text-lg text-slate-400 mb-10 max-w-2xl mx-auto">
            Join thousands of traders who are maximizing their after-tax returns with automated precision.
          </p>
          <button onClick={() => navigate('/upload')} className="h-14 px-10 bg-primary text-[#08080C] font-bold text-lg rounded shadow-[0_0_30px_rgba(0,255,102,0.4)] hover:shadow-[0_0_50px_rgba(0,255,102,0.6)] hover:-translate-y-1 transition-all duration-300">
            Start Free Trial
          </button>
        </div>
      </section>

      {/* Footer */}
      <footer className="relative z-10 bg-[#0A0A0B] border-t border-white/5 py-12">
        <div className="max-w-7xl mx-auto px-6">
          <div className="grid grid-cols-1 md:grid-cols-2 justify-between items-start gap-8 mb-12">
            <div>
              <div className="flex items-center gap-2 mb-4">
                <TrendingUp className="w-6 h-6 text-primary" />
                <span className="text-xl font-bold text-white">StockTax Pro</span>
              </div>
              <p className="text-sm text-slate-500 max-w-sm leading-relaxed">
                The ultimate tax automation platform for individual traders and institutional investors in the Indian markets.
              </p>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <a href="#" className="text-xs font-medium text-slate-400 hover:text-white transition-colors">Privacy Policy</a>
              <a href="#" className="text-xs font-medium text-slate-400 hover:text-white transition-colors">Terms of Service</a>
              <a href="#" className="text-xs font-medium text-slate-400 hover:text-white transition-colors">Risk Disclosure</a>
              <a href="#" className="text-xs font-medium text-slate-400 hover:text-white transition-colors">Support</a>
            </div>
          </div>
          <div className="pt-8 border-t border-white/5">
            <p className="text-[10px] text-slate-600 font-medium font-mono uppercase tracking-widest">
              © 2026 StockTax Pro. Not an offer to buy/sell securities. Tax calculations are estimates.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}

