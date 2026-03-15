import React from 'react';

export default function AuditReports() {
  return (
    <div className="w-full max-w-[1200px] mx-auto px-6 py-20 relative z-10">
      {/* Hero Title Section */}
      <div className="mb-16 text-center md:text-left">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-brand-accent/30 bg-brand-accent/5 mb-6">
          <span className="w-2 h-2 rounded-full bg-brand-accent animate-pulse" />
          <span className="text-[10px] font-mono uppercase tracking-widest text-brand-accent">System Status: Optimal</span>
        </div>
        <h2 className="font-display text-5xl md:text-6xl font-extrabold tracking-tight mb-4 text-white">
          Ready for ITR in <span className="text-brand-accent underline decoration-brand-accent/30">One Click.</span>
        </h2>
        <p className="text-slate-400 max-w-2xl text-lg font-light leading-relaxed md:mx-0 mx-auto">
          Automated tax finalization engine. Verified compliance across 50,000+ transaction types. Your financial integrity, mathematically proven.
        </p>
      </div>

      {/* Main Bento Content Area */}
      <div className="grid grid-cols-12 gap-6">
        {/* Technical Report Preview (Large Card) */}
        <div className="col-span-12 lg:col-span-8 glass-panel rounded-xl p-8 neon-border border-brand-accent/30 shadow-[0_0_20px_rgba(191,0,255,0.15)] relative overflow-hidden group">
          <div className="absolute top-0 right-0 p-6">
            <span className="font-mono text-[10px] text-slate-500">REF: ST-PRO-2024-AUDIT</span>
          </div>

          <div className="flex flex-col md:flex-row items-center gap-12 py-8">
            <div className="relative flex-shrink-0">
              <div className="w-48 h-48 rounded-full border-4 border-brand-accent/20 flex items-center justify-center bg-brand-accent/5">
                <svg className="w-24 h-24 text-brand-accent drop-shadow-[0_0_10px_rgba(191,0,255,0.5)]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 bg-brand-deep px-4 py-1 border border-brand-accent rounded-full">
                <span className="text-brand-accent font-mono text-xs font-bold tracking-tighter">VERIFIED</span>
              </div>
            </div>

            <div className="space-y-6 flex-grow text-center md:text-left">
              <div>
                <h3 className="font-display text-3xl font-bold mb-1 text-white">Ready for Filing</h3>
                <p className="text-slate-400 font-mono text-xs">All checks passed: SEBI, Income Tax Dept, Internal Logic V4.2</p>
              </div>

              <div className="grid grid-cols-2 gap-4 text-left">
                <div className="p-4 border border-white/10 rounded-lg bg-white/5">
                  <span className="block text-slate-500 text-[10px] uppercase tracking-wider mb-1 font-mono">Short-term Gain</span>
                  <span className="text-xl font-bold text-white">₹12,48,202</span>
                </div>
                <div className="p-4 border border-white/10 rounded-lg bg-white/5">
                  <span className="block text-slate-500 text-[10px] uppercase tracking-wider mb-1 font-mono">Tax Payable</span>
                  <span className="text-xl font-bold text-white">₹1,87,230</span>
                </div>
              </div>

              <button className="w-full bg-brand-accent text-white font-bold py-4 rounded-lg flex items-center justify-center gap-2 hover:scale-[1.01] transition-transform shadow-glow-accent">
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                </svg>
                DOWNLOAD FINAL ITR-3 REPORT
              </button>
            </div>
          </div>

          <div className="mt-8 pt-8 border-t border-white/10">
            <div className="flex justify-between items-center text-xs text-slate-500 font-mono uppercase tracking-widest">
              <span>Data Integrity Hash</span>
              <span className="text-brand-accent">0x8823...AF21</span>
            </div>
          </div>
        </div>

        {/* Compliance Audit Trail (Terminal Style) */}
        <div className="col-span-12 lg:col-span-4 bg-black/80 rounded-xl p-6 border border-white/10 overflow-hidden flex flex-col">
          <div className="flex items-center gap-2 mb-4 border-b border-white/10 pb-2">
            <div className="flex gap-1.5">
              <div className="w-2.5 h-2.5 rounded-full bg-red-500/30" />
              <div className="w-2.5 h-2.5 rounded-full bg-yellow-500/30" />
              <div className="w-2.5 h-2.5 rounded-full bg-brand-accent/30" />
            </div>
            <span className="text-[10px] font-mono text-slate-500 ml-4">COMPLIANCE_AUDIT_TRAIL.LOG</span>
          </div>

          <div className="font-mono text-[11px] space-y-2 flex-grow flex flex-col justify-end">
            <div className="flex gap-3">
              <span className="text-slate-600">[14:02:11]</span>
              <span className="text-blue-400">INFO</span>
              <span className="text-slate-300">Syncing Broker API... Done</span>
            </div>
            <div className="flex gap-3">
              <span className="text-slate-600">[14:02:15]</span>
              <span className="text-blue-400">INFO</span>
              <span className="text-slate-300">Validating Sec 112A...</span>
            </div>
            <div className="flex gap-3">
              <span className="text-slate-600">[14:02:18]</span>
              <span className="text-brand-accent">PASS</span>
              <span className="text-slate-300">LTCG threshold OK</span>
            </div>
            <div className="flex gap-3">
              <span className="text-slate-600">[14:02:22]</span>
              <span className="text-yellow-400">WARN</span>
              <span className="text-slate-300">Speculative loss: ₹520</span>
            </div>
            <div className="flex gap-3">
              <span className="text-slate-600">[14:02:25]</span>
              <span className="text-brand-accent">AUDIT</span>
              <span className="text-white">Trail locked/encrypted</span>
            </div>
            <div className="animate-pulse flex gap-3 mt-2">
              <span className="text-slate-600">_</span>
            </div>
          </div>
        </div>

      </div>

      {/* Trust Badges */}
      <div className="mt-20 pt-12 border-t border-white/10 flex flex-wrap justify-center md:justify-between items-center gap-8 opacity-50">
        <span className="font-mono text-sm tracking-widest text-slate-400">ISO 27001 CERTIFIED</span>
        <span className="font-mono text-sm tracking-widest text-slate-400">BANK-GRADE ENCRYPTION</span>
        <span className="font-mono text-sm tracking-widest text-slate-400">ICAI COMPLIANT</span>
        <span className="font-mono text-sm tracking-widest text-slate-400">256-BIT SSL PROTECTED</span>
      </div>
    </div>
  );
}
