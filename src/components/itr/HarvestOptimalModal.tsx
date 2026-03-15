import { useState, useEffect } from 'react';
import {
  Sheet, SheetContent, SheetHeader, SheetTitle,
} from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import {
  CheckCircle2, XCircle, AlertTriangle, Info, Lightbulb,
  Clock, TrendingUp, Sparkles, X, Pencil,
} from 'lucide-react';
import { CountUpNumber } from '@/components/CountUpNumber';
import type { OptimalHarvestResult, SelectedPosition, SkippedPosition, EfficiencyLabel } from '@/lib/harvestOptimizer';

// ─── Helpers ──────────────────────────────────────────────────────────────────
const fmt = (n: number) => n.toLocaleString('en-IN', { maximumFractionDigits: 0 });

// ─── Sub-components ───────────────────────────────────────────────────────────

function EfficiencyBadge({ label }: { label: EfficiencyLabel }) {
  const cls =
    label === 'High Efficiency'   ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30' :
    label === 'Medium Efficiency' ? 'bg-yellow-500/20 text-yellow-300 border-yellow-500/30'  :
                                    'bg-red-500/20 text-red-300 border-red-500/30';
  return (
    <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${cls}`}>
      {label}
    </span>
  );
}

function CategoryBadge({ cat }: { cat: 'STCG' | 'LTCG' }) {
  return (
    <span className={`text-[10px] font-bold px-2 py-0.5 rounded border ${
      cat === 'STCG'
        ? 'bg-amber-500/20 text-amber-300 border-amber-500/30'
        : 'bg-green-500/20 text-green-300 border-green-500/30'
    }`}>
      {cat === 'STCG' ? 'STCL' : 'LTCL'}
    </span>
  );
}

function SkipIcon({ type }: { type: SkippedPosition['skipType'] }) {
  if (type === 'ltcl_no_target')  return <XCircle     className="w-4 h-4 text-red-400 shrink-0"    />;
  if (type === 'near_ltcg')       return <Clock        className="w-4 h-4 text-blue-400 shrink-0"   />;
  if (type === 'low_net_saving')  return <AlertTriangle className="w-4 h-4 text-yellow-400 shrink-0" />;
  if (type === 'wash_sale')       return <AlertTriangle className="w-4 h-4 text-orange-400 shrink-0" />;
  return null;
}

function SelectedCard({ pos, animate }: { pos: SelectedPosition; animate: boolean }) {
  const isPartial = pos.harvestQty < pos.totalQty;
  return (
    <div className="rounded-xl border border-emerald-700/40 bg-emerald-950/30 p-4 space-y-3">
      {/* Header */}
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-2 flex-wrap mb-1">
            <span className="font-bold text-sm text-white">{pos.symbol}</span>
            <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-700 text-slate-300">NSE</span>
            <CategoryBadge cat={pos.category} />
            <EfficiencyBadge label={pos.efficiencyLabel} />
          </div>
          {isPartial ? (
            <p className="text-xs text-emerald-300 font-medium">
              Sell {fmt(pos.harvestQty)} of {fmt(pos.totalQty)} shares
              <span className="ml-1 text-slate-400">(partial — just enough to cover target)</span>
            </p>
          ) : (
            <p className="text-xs text-emerald-300 font-medium">
              Sell all {fmt(pos.totalQty)} shares
            </p>
          )}
        </div>
      </div>

      {/* Metrics grid */}
      <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-xs border-t border-slate-700/50 pt-3">
        <div>
          <div className="text-slate-400 mb-0.5">Loss to harvest</div>
          <div className="font-mono font-semibold text-red-400">
            {animate
              ? <CountUpNumber target={pos.lossAmount} prefix="₹" />
              : `₹${fmt(pos.lossAmount)}`}
          </div>
        </div>
        <div>
          <div className="text-slate-400 mb-0.5">Tax saving</div>
          <div className="font-mono font-semibold text-emerald-400">
            {animate
              ? <CountUpNumber target={pos.taxSaving} prefix="₹" />
              : `₹${fmt(pos.taxSaving)}`}
          </div>
        </div>
        <div>
          <div className="text-slate-400 mb-0.5">Brokerage</div>
          <div className="font-mono text-slate-300">-₹{fmt(pos.brokerage)}</div>
        </div>
        <div>
          <div className="text-slate-400 mb-0.5">Net real saving</div>
          <div className="font-mono font-semibold text-emerald-300">
            ₹{fmt(pos.netSaving)} <CheckCircle2 className="inline w-3 h-3" />
          </div>
        </div>
      </div>

      {/* Why + Rebuy */}
      <div className="border-t border-slate-700/50 pt-2 space-y-1 text-[11px] text-slate-400">
        <div>
          <span className="text-slate-300">Efficiency score:</span>{' '}
          <span className="text-emerald-300 font-semibold">{pos.score}:1 ratio</span>
        </div>
        <div>
          <span className="text-slate-300">Safe to rebuy after:</span>{' '}
          <span className="font-medium text-slate-200">{pos.rebuySafeDate}</span>
        </div>
      </div>
    </div>
  );
}

function SkippedRow({ pos }: { pos: SkippedPosition }) {
  return (
    <div className="flex items-start gap-2.5 py-2.5 border-b border-slate-800/60 last:border-0">
      <SkipIcon type={pos.skipType} />
      <div className="min-w-0">
        <div className="flex items-center gap-2 mb-0.5">
          <span className="text-xs font-semibold text-slate-200">{pos.symbol}</span>
          <CategoryBadge cat={pos.category} />
        </div>
        <p className="text-[11px] text-slate-400 leading-relaxed">{pos.detail}</p>
      </div>
    </div>
  );
}

// ─── Loading phase ────────────────────────────────────────────────────────────

const LOADING_MESSAGES = [
  'Analyzing your portfolio...',
  'Applying India tax rules...',
  'Finding optimal combination...',
];

function LoadingPane() {
  const [msgIdx, setMsgIdx] = useState(0);

  useEffect(() => {
    const id = setInterval(() => setMsgIdx(i => Math.min(i + 1, LOADING_MESSAGES.length - 1)), 180);
    return () => clearInterval(id);
  }, []);

  return (
    <div className="flex flex-col items-center justify-center h-60 gap-5">
      <div className="relative w-12 h-12">
        <div className="absolute inset-0 rounded-full border-2 border-emerald-500/20 animate-ping" />
        <div className="absolute inset-0 rounded-full border-2 border-t-emerald-500 border-r-transparent border-b-transparent border-l-transparent animate-spin" />
        <Sparkles className="absolute inset-0 m-auto w-5 h-5 text-emerald-400" />
      </div>
      <div className="text-center space-y-1">
        <p className="text-sm font-semibold text-emerald-300 transition-all duration-300 min-h-[20px]">
          {LOADING_MESSAGES[msgIdx]}
        </p>
        <p className="text-xs text-slate-500">Running algorithm on your holdings</p>
      </div>
    </div>
  );
}

// ─── Empty state ──────────────────────────────────────────────────────────────

function EmptyPane({
  result,
  onClose,
}: {
  result: OptimalHarvestResult;
  onClose: () => void;
}) {
  return (
    <div className="flex flex-col items-center justify-center h-60 gap-4 text-center px-4">
      <div className="w-14 h-14 rounded-full bg-emerald-500/10 flex items-center justify-center">
        <CheckCircle2 className="w-7 h-7 text-emerald-400" />
      </div>
      <div>
        <p className="font-semibold text-white mb-1">No harvesting needed right now</p>
        <p className="text-sm text-slate-400 leading-relaxed">{result.emptyReason}</p>
      </div>
      {result.ltcgExemptionTip && (
        <div className="rounded-lg bg-blue-900/30 border border-blue-600/30 p-3 text-xs text-blue-300 text-left">
          <span className="inline-flex items-center gap-1.5 font-semibold mb-1">
            <Lightbulb className="w-3.5 h-3.5" /> Tip
          </span>
          <p>
            Your LTCG gains (₹{fmt(result.ltcgGains)}) are fully covered by the ₹1,25,000 exemption.
            You have ₹{fmt(result.ltcgExemptionRemaining)} unused — consider booking more LTCG gains tax-free.
          </p>
        </div>
      )}
      <Button variant="outline" size="sm" onClick={onClose}>Close</Button>
    </div>
  );
}

// ─── Main modal ───────────────────────────────────────────────────────────────

interface Props {
  open: boolean;
  loading: boolean;
  result: OptimalHarvestResult | null;
  onApply: (result: OptimalHarvestResult) => void;
  onCustomize: (result: OptimalHarvestResult) => void;
  onClose: () => void;
}

export function HarvestOptimalModal({ open, loading, result, onApply, onCustomize, onClose }: Props) {
  const [animate, setAnimate] = useState(false);

  // Trigger count-up once result arrives
  useEffect(() => {
    if (result && !loading) {
      const t = setTimeout(() => setAnimate(true), 100);
      return () => clearTimeout(t);
    }
    setAnimate(false);
  }, [result, loading]);

  const taxBefore = result
    ? result.stcgTaxAfter + result.ltcgTaxAfter + result.totalTaxSaved
    : 0;

  return (
    <Sheet open={open} onOpenChange={v => { if (!v) onClose(); }}>
      <SheetContent
        side="right"
        className="w-full sm:w-[520px] sm:max-w-[520px] p-0 bg-gray-950 border-slate-800 flex flex-col overflow-hidden"
      >
        {/* ── Header ── */}
        <SheetHeader className="px-6 py-4 border-b border-slate-800 shrink-0">
          <SheetTitle className="flex items-center gap-2 text-white">
            <Sparkles className="w-5 h-5 text-emerald-400" />
            Optimal Harvest Plan
          </SheetTitle>
        </SheetHeader>

        {/* ── Body ── */}
        <div className="flex-1 overflow-y-auto px-6 py-4 space-y-5">

          {/* Loading */}
          {loading && <LoadingPane />}

          {/* Empty state */}
          {!loading && result?.noPositionsQualify && (
            <EmptyPane result={result} onClose={onClose} />
          )}

          {/* Result */}
          {!loading && result && !result.noPositionsQualify && (
            <>
              {/* ── Summary banner ── */}
              <div className="rounded-xl bg-emerald-950/60 border border-emerald-700/40 p-4 space-y-3">
                <div className="text-emerald-300 font-semibold text-sm flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4" />
                  Sell {result.selected.length} stock{result.selected.length === 1 ? '' : 's'} to save{' '}
                  {animate
                    ? <CountUpNumber target={result.netSaving} prefix="₹" className="text-emerald-300 font-bold" />
                    : <span className="text-emerald-300 font-bold">₹{fmt(result.netSaving)}</span>}{' '}
                  in tax
                </div>

                <div className="grid grid-cols-2 text-xs gap-y-1.5 gap-x-4 text-slate-300">
                  <div className="flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    <span>
                      Target met: ₹{fmt(Math.min(result.totalLossHarvested, result.stcgTarget))} of ₹{fmt(result.stcgTarget)}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Info className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span>
                      {result.selected.length} selected · {result.skipped.length} skipped
                    </span>
                  </div>
                </div>
              </div>

              {/* ── Selected positions ── */}
              {result.selected.length > 0 && (
                <div className="space-y-3">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    Recommended to Sell
                  </h3>
                  {result.selected.map(pos => (
                    <SelectedCard key={pos.symbol} pos={pos} animate={animate} />
                  ))}
                </div>
              )}

              {/* ── Skipped positions ── */}
              {result.skipped.length > 0 && (
                <div className="space-y-1">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                    Skipped — Here's Why
                  </h3>
                  <div className="rounded-xl bg-slate-900/60 border border-slate-800 px-4 py-2">
                    {result.skipped.map(pos => (
                      <SkippedRow key={pos.symbol} pos={pos} />
                    ))}
                  </div>
                </div>
              )}

              {/* ── Impact summary ── */}
              <div className="rounded-xl bg-slate-900/60 border border-slate-800 p-4 space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Harvest Impact
                </h3>

                <div className="space-y-2 text-sm">
                  <div className="flex justify-between text-slate-300">
                    <span>Tax before harvest</span>
                    <span className="font-mono text-red-400">₹{fmt(taxBefore)}</span>
                  </div>
                  <div className="flex justify-between text-slate-300">
                    <span>Tax after harvest</span>
                    <span className="font-mono text-emerald-400">
                      {animate
                        ? <CountUpNumber target={result.stcgTaxAfter + result.ltcgTaxAfter} prefix="₹" />
                        : `₹${fmt(result.stcgTaxAfter + result.ltcgTaxAfter)}`}
                      <span className="ml-1 text-emerald-500">↓</span>
                    </span>
                  </div>
                  <div className="flex justify-between font-semibold pt-1 border-t border-slate-700">
                    <span className="text-white">You save</span>
                    <span className="font-mono text-emerald-400">
                      {animate
                        ? <CountUpNumber target={result.totalTaxSaved} prefix="₹" />
                        : `₹${fmt(result.totalTaxSaved)}`}
                    </span>
                  </div>
                </div>

                <div className="border-t border-slate-700/60 pt-3 space-y-2 text-xs text-slate-400">
                  <div className="flex justify-between">
                    <span>Losses harvested</span>
                    <span className="font-mono text-slate-300">₹{fmt(result.totalLossHarvested)}</span>
                  </div>
                  {result.carryForward > 0 && (
                    <div className="flex justify-between">
                      <span>Carry forward created</span>
                      <span className="font-mono text-yellow-400">₹{fmt(result.carryForward)} (used next FY)</span>
                    </div>
                  )}
                </div>

                {/* Tips */}
                <div className="space-y-2 pt-1">
                  {result.ltcgExemptionTip && (
                    <div className="rounded-lg bg-blue-900/20 border border-blue-700/30 p-3 text-xs text-blue-300 flex items-start gap-2">
                      <Lightbulb className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                      <span>
                        Your LTCG gains (₹{fmt(result.ltcgGains)}) are fully covered by the ₹1,25,000 exemption — no need to harvest LTCG losses.
                      </span>
                    </div>
                  )}
                  {result.carryForward > 0 && (
                    <div className="rounded-lg bg-yellow-900/20 border border-yellow-700/30 p-3 text-xs text-yellow-300 flex items-start gap-2">
                      <TrendingUp className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                      <span>
                        You'll create ₹{fmt(result.carryForward)} carry-forward loss — usable against gains in the next 8 FYs.
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </>
          )}
        </div>

        {/* ── Footer actions ── */}
        {!loading && result && !result.noPositionsQualify && (
          <div className="px-6 py-4 border-t border-slate-800 shrink-0 flex flex-col sm:flex-row gap-2">
            <Button
              className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white gap-2"
              onClick={() => onApply(result)}
            >
              <CheckCircle2 className="w-4 h-4" />
              Apply This Plan
            </Button>
            <Button
              variant="outline"
              className="flex-1 gap-2 border-slate-700"
              onClick={() => onCustomize(result)}
            >
              <Pencil className="w-4 h-4" />
              Customize
            </Button>
            <Button
              variant="ghost"
              className="sm:w-10 sm:px-0 text-slate-400 hover:text-slate-200"
              onClick={onClose}
            >
              <X className="w-4 h-4" />
              <span className="sm:hidden ml-2">Cancel</span>
            </Button>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}
