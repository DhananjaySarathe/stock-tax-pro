import React from 'react';
import { NavLink } from 'react-router-dom';

export default function HeroSection() {
  return (
    <section className="flex-grow flex items-center relative z-10 pt-20 pb-12 min-h-screen">
      <div className="max-w-[1200px] w-full mx-auto px-6 grid grid-cols-1 lg:grid-cols-2 gap-16 lg:gap-8 items-center">
        {/* Left Column: Typography & CTA */}
        <div className="flex flex-col gap-8 max-w-xl relative">
          <div className="absolute -left-6 top-2 bottom-4 w-[2px] bg-gradient-to-b from-brand-neon via-brand-neon/20 to-transparent hidden md:block" />
          
          <div className="flex flex-col gap-6">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-brand-surface border border-white/10 w-fit">
              <span className="w-2 h-2 rounded-full bg-brand-neon animate-pulse shadow-glow-primary" />
              <span className="font-mono text-xs uppercase tracking-widest text-muted-foreground">System Online v2.4</span>
            </div>
            
            <h1 className="font-display text-5xl sm:text-6xl font-bold leading-[1.1] tracking-tight text-white">
              Stop Tipping the IRS.<br/>
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-white to-muted-foreground">Harvest Your Alpha.</span>
            </h1>
            
            <p className="text-lg text-muted-foreground font-body leading-relaxed max-w-md">
              Automate loss harvesting and recoup thousands in capital gains tax instantly. Built for high-volume equity and crypto traders.
            </p>
          </div>
          
          <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center">
            <NavLink 
              to="/dashboard"
              className="h-12 px-8 bg-brand-neon text-brand-deep font-display font-semibold text-[15px] rounded border border-brand-neon/50 neon-glow hover:-translate-y-[2px] transition-all duration-300 flex items-center gap-2 group"
            >
              Calculate My Alpha
              <svg className="w-5 h-5 group-hover:translate-x-1 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" />
              </svg>
            </NavLink>
            <div className="flex items-center gap-2 text-sm text-muted-foreground font-mono">
              <svg className="w-5 h-5 text-brand-neon" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
              </svg>
              Wash-Sale Compliant
            </div>
          </div>
        </div>
        
        {/* Right Column: Interactive Demo Card */}
        <div className="relative w-full max-w-md mx-auto lg:ml-auto lg:mr-0" style={{ perspective: '1000px' }}>
          <div className="absolute inset-0 bg-brand-neon/10 blur-[80px] rounded-full" />
          <div 
            className="relative w-full glass-panel rounded-lg p-8 shadow-2xl animate-float" 
            style={{ transformStyle: 'preserve-3d', transform: 'rotateY(-5deg) rotateX(5deg)' }}
          >
            <div className="flex justify-between items-center mb-8 border-b border-white/10 pb-4">
              <h3 className="font-display font-semibold text-lg text-white flex items-center gap-2">
                <svg className="w-5 h-5 text-brand-accent" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
                </svg>
                Live Projection
              </h3>
              <div className="flex gap-1.5">
                <div className="w-2.5 h-2.5 rounded-full bg-white/20" />
                <div className="w-2.5 h-2.5 rounded-full bg-white/20" />
                <div className="w-2.5 h-2.5 rounded-full bg-white/20" />
              </div>
            </div>
            
            <div className="flex flex-col gap-2 mb-8">
              <p className="font-mono text-xs text-muted-foreground uppercase tracking-widest">Projected Tax Offset</p>
              <div className="flex items-baseline gap-1">
                {/* Simulated CSS-only counter animation using Tailwind from the HTML file logic logic roughly applied */}
                <span className="font-mono text-4xl sm:text-5xl font-medium text-brand-neon drop-shadow-[0_0_15px_rgba(0,255,102,0.4)] tabular-nums">
                  $14,290.00
                </span>
                <span className="font-mono text-sm text-muted-foreground">/YR</span>
              </div>
            </div>
            
            <div className="h-32 w-full bg-black/40 rounded border border-white/5 relative overflow-hidden flex items-end mb-6">
              <div className="absolute inset-0 opacity-20 bg-gradient-to-t from-brand-neon to-transparent" />
              <div className="absolute inset-0 flex flex-col justify-between py-2 pointer-events-none">
                <div className="w-full h-px bg-white/5" />
                <div className="w-full h-px bg-white/5" />
                <div className="w-full h-px bg-white/5" />
                <div className="w-full h-px bg-white/5" />
              </div>
              <svg className="w-full h-full" preserveAspectRatio="none" viewBox="0 0 100 40">
                <path className="text-brand-neon opacity-80" d="M0,35 Q10,35 20,25 T40,15 T60,20 T80,5 T100,2" fill="none" stroke="currentColor" strokeWidth="1.5" vectorEffect="non-scaling-stroke"/>
                <path className="text-brand-neon opacity-40 blur-[4px]" d="M0,35 Q10,35 20,25 T40,15 T60,20 T80,5 T100,2" fill="none" stroke="currentColor" strokeWidth="3" vectorEffect="non-scaling-stroke"/>
              </svg>
            </div>
            
            <div className="flex justify-between items-center bg-black/30 rounded p-3 border border-white/5">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-brand-neon animate-pulse" />
                <span className="font-mono text-[10px] text-muted-foreground uppercase tracking-wider">Syncing Brokerages...</span>
              </div>
              <span className="font-mono text-[10px] text-white">94% CONFIDENCE</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
