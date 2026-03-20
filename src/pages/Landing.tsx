import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { TrendingUp, ArrowRight, Clock3, GraduationCap } from 'lucide-react';
import HeroSection from '@/components/landing/HeroSection';
import WalkthroughSection from '@/components/landing/WalkthroughSection';
import TaxBreakdownSection from '@/components/landing/TaxBreakdownSection';
import DashboardIntelligenceSection from '@/components/landing/DashboardIntelligenceSection';
import HarvestingSimulatorSection from '@/components/landing/HarvestingSimulatorSection';
import AuditReportsSection from '@/components/landing/AuditReportsSection';
import AlgorithmSection from '@/components/landing/AlgorithmSection';
import LearningSection from '@/components/landing/LearningSection';
import MobileLanding from '@/components/landing/MobileLanding';
import TaxLossHarvestingIntroPopup from '@/components/landing/TaxLossHarvestingIntroPopup';
import { useIsMobile } from '@/hooks/use-mobile';

export default function Landing() {
  const navigate = useNavigate();
  const isMobile = useIsMobile();
  const [scrolled, setScrolled] = useState(false);
  const [introOpen, setIntroOpen] = useState(false);

  const INTRO_STORAGE_KEY = 'tlh-what-is-harvesting-video-shown:v1';
  const INTRO_OPEN_DELAY_MS = 5000;

  const markIntroShown = () => {
    try {
      localStorage.setItem(INTRO_STORAGE_KEY, '1');
    } catch {
      // noop
    }
  };

  const openIntro = () => {
    markIntroShown();
    setIntroOpen(true);
  };

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 50);
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const hasShown = () => {
      try {
        return !!localStorage.getItem(INTRO_STORAGE_KEY);
      } catch {
        return false;
      }
    };

    if (hasShown()) return;

    const timerId = window.setTimeout(() => {
      if (hasShown()) return;
      markIntroShown();
      setIntroOpen(true);
    }, INTRO_OPEN_DELAY_MS);

    return () => window.clearTimeout(timerId);
  }, []);

  if (isMobile) {
    return (
      <>
        <TaxLossHarvestingIntroPopup open={introOpen} onOpenChange={setIntroOpen} />
        <MobileLanding onOpenIntro={openIntro} />
      </>
    );
  }

  return (
    <>
      <TaxLossHarvestingIntroPopup open={introOpen} onOpenChange={setIntroOpen} />
      <div className="min-h-screen bg-background grid-bg">
      {/* Navbar */}
      <nav className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${scrolled ? 'bg-background/90 backdrop-blur-xl border-b border-border' : 'bg-background/50 backdrop-blur-md'}`}>
        <div className="max-w-[1200px] mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2 cursor-pointer group">
            <TrendingUp className="w-6 h-6 text-primary group-hover:drop-shadow-[0_0_8px_hsl(var(--primary)/0.5)] transition-all" />
            <span className="text-lg font-bold tracking-tight text-foreground">StockTax Pro</span>
          </div>
          <div className="items-center hidden gap-8 md:flex">
            <a href="#breakdown" className="text-sm font-medium transition-colors text-muted-foreground hover:text-foreground">Features</a>
            <a href="#simulator" className="text-sm font-medium transition-colors text-muted-foreground hover:text-foreground">Simulator</a>
            <a href="#architecture" className="text-sm font-medium transition-colors text-muted-foreground hover:text-foreground">Architecture</a>
          </div>
          <div className="flex items-center gap-3">
            {/* <button className="hidden px-4 py-2 text-sm transition-colors text-muted-foreground hover:text-foreground sm:block">Sign In</button> */}
            <button
              type="button"
              onClick={() => navigate('/learning')}
              className="px-4 py-2 text-sm font-semibold transition-colors rounded-lg border border-emerald-500/30 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/15 inline-flex items-center gap-2"
            >
              <GraduationCap className="w-4 h-4" />
              Learn (10 lessons)
            </button>
            <button
              type="button"
              onClick={openIntro}
              className="px-4 py-2 text-sm font-semibold transition-colors rounded-lg border border-border text-foreground hover:bg-muted/30"
            >
              Tax Loss Harvesting
            </button>
            <button onClick={() => navigate('/upload')} className="px-5 py-2 text-sm font-semibold transition-opacity rounded-lg bg-primary text-primary-foreground hover:opacity-90 glow-teal">
              Get Started Free
            </button>
          </div>
        </div>
      </nav>

      {/* 1. Hero & Calculation Demo */}
      <HeroSection />

      {/* Walkthrough video */}
      <WalkthroughSection />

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

      {/* Learning */}
      <LearningSection />

      {/* Urgency Banner */}
      <section className="px-6 py-5 bg-warning-amber/5 border-y border-warning-amber/10">
        <div className="flex items-center justify-center max-w-5xl gap-4 mx-auto text-sm">
          <span className="inline-flex items-center gap-2 text-warning-amber">
            <Clock3 className="w-4 h-4" />
            Your tax harvesting window is closing before March 31st.
          </span>
          <button onClick={() => navigate('/upload')} className="flex items-center gap-1 font-medium text-warning-amber hover:underline">
            Start Now <ArrowRight className="w-3 h-3" />
          </button>
        </div>
      </section>

      {/* Footer */}
      <footer className="px-6 py-16 border-t border-border">
        <div className="max-w-[1200px] mx-auto">
          <div className="grid grid-cols-1 gap-12 mb-16 md:grid-cols-2 lg:grid-cols-4">
            <div className="col-span-1 md:col-span-2">
              <div className="flex items-center gap-2 mb-6">
                <TrendingUp className="w-6 h-6 text-primary" />
                <span className="text-2xl font-bold tracking-tight text-foreground">StockTax Pro</span>
              </div>
              <p className="max-w-sm text-sm leading-relaxed text-muted-foreground">
                The ultimate tax automation platform for individual traders and investors in the Indian markets.
              </p>
            </div>
            <div>
              <h4 className="mb-6 text-sm font-bold text-foreground">Product</h4>
              <ul className="space-y-4 text-sm text-muted-foreground">
                <li><a href="#breakdown" className="transition-colors hover:text-primary">Features</a></li>
                <li><a href="#simulator" className="transition-colors hover:text-primary">Simulator</a></li>
                <li><a href="#architecture" className="transition-colors hover:text-primary">Architecture</a></li>
              </ul>
            </div>
            <div>
              <h4 className="mb-6 text-sm font-bold text-foreground">Support</h4>
              <ul className="space-y-4 text-sm text-muted-foreground">
                <li><Link to="/privacy" className="transition-colors hover:text-primary">Privacy Policy</Link></li>
                <li><Link to="/terms" className="transition-colors hover:text-primary">Terms of Service</Link></li>
                <li><Link to="/risk-disclosure" className="transition-colors hover:text-primary">Risk Disclosure</Link></li>
              </ul>
            </div>
          </div>
          <div className="pt-8 border-t border-border">
            <p className="text-[11px] text-muted-foreground leading-relaxed text-center">
              Not tax advice — consult a CA for complex situations. © 2026 StockTax Pro.
            </p>
          </div>
        </div>
      </footer>
      </div>
    </>
  );
}
