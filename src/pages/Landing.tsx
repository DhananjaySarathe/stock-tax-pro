import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { TrendingUp, ArrowRight, Clock3 } from 'lucide-react';
import HeroSection from '@/components/landing/HeroSection';
import TaxBreakdownSection from '@/components/landing/TaxBreakdownSection';
import DashboardIntelligenceSection from '@/components/landing/DashboardIntelligenceSection';
import HarvestingSimulatorSection from '@/components/landing/HarvestingSimulatorSection';
import AuditReportsSection from '@/components/landing/AuditReportsSection';
import AlgorithmSection from '@/components/landing/AlgorithmSection';

export default function Landing() {
  const navigate = useNavigate();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 50);
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <div className="min-h-screen bg-background grid-bg">
      {/* Navbar */}
      <nav className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${scrolled ? 'bg-background/90 backdrop-blur-xl border-b border-border' : 'bg-background/50 backdrop-blur-md'}`}>
        <div className="max-w-[1200px] mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2 group cursor-pointer">
            <TrendingUp className="w-6 h-6 text-primary group-hover:drop-shadow-[0_0_8px_hsl(var(--primary)/0.5)] transition-all" />
            <span className="font-bold text-lg text-foreground tracking-tight">StockTax Pro</span>
          </div>
          <div className="hidden md:flex items-center gap-8">
            <a href="#breakdown" className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors">Features</a>
            <a href="#simulator" className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors">Simulator</a>
            <a href="#architecture" className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors">Architecture</a>
          </div>
          <div className="flex items-center gap-3">
            <button className="text-sm text-muted-foreground hover:text-foreground transition-colors px-4 py-2 hidden sm:block">Sign In</button>
            <button onClick={() => navigate('/upload')} className="text-sm bg-primary text-primary-foreground px-5 py-2 rounded-lg font-semibold hover:opacity-90 transition-opacity glow-teal">
              Get Started Free
            </button>
          </div>
        </div>
      </nav>

      {/* 1. Hero & Calculation Demo */}
      <HeroSection />

      {/* 2. Tax Breakdown Dashboard */}
      <div id="breakdown">
        <TaxBreakdownSection />
      </div>

      {/* 3. Dashboard Intelligence */}
      <DashboardIntelligenceSection />

      {/* 4. Harvesting Simulator */}
      <div id="simulator">
        <HarvestingSimulatorSection />
      </div>

      {/* 5. Audit-Ready Reports */}
      <AuditReportsSection />

      {/* 6. Algorithm & Architecture Flow */}
      <div id="architecture">
        <AlgorithmSection />
      </div>

      {/* Urgency Banner */}
      <section className="py-5 px-6 bg-warning-amber/5 border-y border-warning-amber/10">
        <div className="max-w-5xl mx-auto flex items-center justify-center gap-4 text-sm">
          <span className="text-warning-amber inline-flex items-center gap-2">
            <Clock3 className="w-4 h-4" />
            Your tax harvesting window is closing before March 31st.
          </span>
          <button onClick={() => navigate('/upload')} className="text-warning-amber font-medium hover:underline flex items-center gap-1">
            Start Now <ArrowRight className="w-3 h-3" />
          </button>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-16 px-6 border-t border-border">
        <div className="max-w-[1200px] mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-12 mb-16">
            <div className="col-span-1 md:col-span-2">
              <div className="flex items-center gap-2 mb-6">
                <TrendingUp className="w-6 h-6 text-primary" />
                <span className="font-bold text-2xl tracking-tight text-foreground">StockTax Pro</span>
              </div>
              <p className="text-muted-foreground max-w-sm text-sm leading-relaxed">
                The ultimate tax automation platform for individual traders and investors in the Indian markets.
              </p>
            </div>
            <div>
              <h4 className="text-foreground font-bold mb-6 text-sm">Product</h4>
              <ul className="space-y-4 text-muted-foreground text-sm">
                <li><a href="#breakdown" className="hover:text-primary transition-colors">Features</a></li>
                <li><a href="#simulator" className="hover:text-primary transition-colors">Simulator</a></li>
                <li><a href="#architecture" className="hover:text-primary transition-colors">Architecture</a></li>
              </ul>
            </div>
            <div>
              <h4 className="text-foreground font-bold mb-6 text-sm">Support</h4>
              <ul className="space-y-4 text-muted-foreground text-sm">
                <li><span className="hover:text-primary transition-colors cursor-pointer">Privacy Policy</span></li>
                <li><span className="hover:text-primary transition-colors cursor-pointer">Terms of Service</span></li>
                <li><span className="hover:text-primary transition-colors cursor-pointer">Risk Disclosure</span></li>
              </ul>
            </div>
          </div>
          <div className="pt-8 border-t border-border">
            <p className="text-[11px] text-muted-foreground leading-relaxed text-center">
              Not tax advice — consult a CA for complex situations. © 2025 StockTax Pro.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
