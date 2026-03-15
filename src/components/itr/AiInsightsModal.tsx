import { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import {
  CheckCircle2, RefreshCw, X,
  AlertTriangle, TrendingUp, Lightbulb, Gem, WifiOff,
  Bot, XCircle, Clock, SkipForward, Zap, Pin, Sparkles,
} from 'lucide-react';
import type { AiInsightsResponse, AiInsight, AiStockAdvice } from '@/lib/aiInsights';

// ─── Helpers ──────────────────────────────────────────────────────────────────

function insightConfig(type: AiInsight['type']) {
  const map = {
    positive:    { border: 'border-l-emerald-500', icon: 'text-emerald-400', bg: 'bg-emerald-950/30', Icon: TrendingUp },
    warning:     { border: 'border-l-amber-500',   icon: 'text-amber-400',   bg: 'bg-amber-950/30',   Icon: AlertTriangle },
    tip:         { border: 'border-l-blue-500',    icon: 'text-blue-400',    bg: 'bg-blue-950/30',    Icon: Lightbulb },
    opportunity: { border: 'border-l-teal-500',    icon: 'text-teal-400',    bg: 'bg-teal-950/30',    Icon: Gem },
  };
  return map[type] ?? map.tip;
}

type VerdictIcon = typeof CheckCircle2;
function verdictConfig(v: AiInsightsResponse['overallVerdict']): {
  bg: string; text: string; Icon: VerdictIcon; iconCls: string;
} {
  const map = {
    approve:    { bg: 'bg-emerald-950/70 border-emerald-700/50', text: 'text-emerald-200', Icon: CheckCircle2 as VerdictIcon, iconCls: 'text-emerald-400' },
    caution:    { bg: 'bg-amber-950/70 border-amber-700/50',     text: 'text-amber-200',   Icon: AlertTriangle as VerdictIcon, iconCls: 'text-amber-400' },
    reconsider: { bg: 'bg-red-950/70 border-red-700/50',         text: 'text-red-200',     Icon: XCircle as VerdictIcon,      iconCls: 'text-red-400' },
  };
  return map[v] ?? map.caution;
}

type ActionCfg = { cls: string; Icon: typeof CheckCircle2; label: string };
function ActionBadge({ action }: { readonly action: AiStockAdvice['action'] }) {
  const cfg: ActionCfg = (
    {
      harvest: { cls: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30', Icon: CheckCircle2, label: 'Harvest' },
      wait:    { cls: 'bg-amber-500/20 text-amber-300 border-amber-500/30',       Icon: Clock,        label: 'Wait' },
      skip:    { cls: 'bg-slate-500/20 text-slate-300 border-slate-500/30',       Icon: SkipForward,  label: 'Skip' },
    } as Record<string, ActionCfg>
  )[action] ?? { cls: 'bg-slate-500/20 text-slate-300 border-slate-500/30', Icon: SkipForward, label: action };
  return (
    <span className={`shrink-0 inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full border ${cfg.cls}`}>
      <cfg.Icon className="w-3 h-3" />
      {cfg.label}
    </span>
  );
}

// ─── Loading skeleton ─────────────────────────────────────────────────────────

const LOADING_MESSAGES = [
  'Analyzing your portfolio...',
  'Applying Indian tax rules...',
  'Identifying opportunities...',
  'Generating personalized insights...',
];

function SkeletonPane() {
  const [idx, setIdx] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setIdx(i => (i + 1) % LOADING_MESSAGES.length), 800);
    return () => clearInterval(id);
  }, []);

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3 py-2">
        <span className="h-5 w-5 shrink-0 rounded-full border-2 border-t-violet-400 border-r-transparent border-b-transparent border-l-transparent animate-spin" />
        <span className="text-violet-300 text-sm font-medium">{LOADING_MESSAGES[idx]}</span>
      </div>
      {/* Wide headline skeleton */}
      <div className="h-14 rounded-xl bg-slate-800 animate-pulse" />
      {/* Narrative */}
      <div className="space-y-2">
        <div className="h-4 rounded bg-slate-800 animate-pulse" />
        <div className="h-4 rounded bg-slate-800 animate-pulse w-5/6" />
        <div className="h-4 rounded bg-slate-800 animate-pulse w-3/4" />
      </div>
      {/* Insight cards */}
      <div className="grid grid-cols-2 gap-3">
        {[1, 2, 3, 4].map(i => <div key={i} className="h-28 rounded-xl bg-slate-800 animate-pulse" />)}
      </div>
      {/* Stock advice */}
      <div className="flex gap-3">
        {[1, 2].map(i => <div key={i} className="h-24 rounded-xl bg-slate-800 animate-pulse flex-1" />)}
      </div>
    </div>
  );
}

// ─── Error state ──────────────────────────────────────────────────────────────

function ErrorPane({ message, onRetry }: { readonly message: string; readonly onRetry: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center gap-4 py-10 text-center px-4">
      <div className="w-14 h-14 rounded-full bg-red-900/30 flex items-center justify-center">
        <WifiOff className="w-7 h-7 text-red-400" />
      </div>
      <div>
        <p className="font-semibold text-white mb-2">AI insights unavailable right now</p>
        <p className="text-sm text-slate-400 max-w-sm leading-relaxed">
          Your harvest plan is still fully calculated and ready to apply.
        </p>
        {message && (
          <p className="text-xs text-red-400 mt-3 font-mono bg-red-950/30 rounded px-3 py-2 max-w-sm break-all text-left">
            {message}
          </p>
        )}
      </div>
      <Button variant="outline" size="sm" onClick={onRetry} className="gap-2 border-slate-700">
        <RefreshCw className="w-3.5 h-3.5" /> Try again
      </Button>
    </div>
  );
}

// ─── Main modal ───────────────────────────────────────────────────────────────

export interface AiInsightsModalProps {
  open: boolean;
  onClose: () => void;
  data: AiInsightsResponse | null;
  loading: boolean;
  error: string | null;
  onApplyPlan: () => void;
  onRegenerate: () => void;
  hasHarvestPlan: boolean;
}

export function AiInsightsModal({
  open, onClose, data, loading, error,
  onApplyPlan, onRegenerate, hasHarvestPlan,
}: AiInsightsModalProps) {
  const [showAllInsights, setShowAllInsights] = useState(false);

  const vc = data ? verdictConfig(data.overallVerdict) : null;
  const visibleInsights = data?.keyInsights
    ? showAllInsights ? data.keyInsights : data.keyInsights.slice(0, 4)
    : [];
  const hiddenCount = Math.max(0, (data?.keyInsights?.length ?? 0) - 4);
  const showFooter = !loading && (data !== null || error !== null);

  return (
    <Dialog open={open} onOpenChange={v => { if (!v) onClose(); }}>
      <DialogContent className="flex flex-col p-0 gap-0 bg-gray-900 border border-gray-700 overflow-hidden max-w-none w-full h-[100dvh] rounded-none sm:rounded-xl sm:max-w-3xl sm:h-[88vh]">

        {/* ── Header ── */}
        <DialogHeader className="px-6 py-4 border-b border-gray-800 shrink-0">
          <div className="flex items-center gap-2.5">
            <DialogTitle className="flex items-center gap-2.5 text-white text-base font-bold flex-1 min-w-0">
              <Bot className="w-5 h-5 text-violet-400 shrink-0" />
              AI Tax Insights
              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 uppercase tracking-wide">
                BETA
              </span>
            </DialogTitle>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Powered by GPT-4o-mini · Based on your FY {data?.tokensUsed ? '2025-26' : '—'} data
          </p>
        </DialogHeader>

        {/* ── Scrollable body ── */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">

          {loading && <SkeletonPane />}

          {!loading && error && <ErrorPane message={error} onRetry={onRegenerate} />}

          {!loading && !error && data && vc && (
            <>
              {/* 1. Headline banner */}
              <div className={`rounded-xl border px-5 py-4 ${vc.bg}`}>
                <p className={`font-bold text-lg leading-snug flex items-center gap-2.5 ${vc.text}`}>
                  <vc.Icon className={`w-5 h-5 shrink-0 ${vc.iconCls}`} />
                  {data.headline}
                </p>
              </div>

              {/* 2. Narrative summary */}
              <p className="text-slate-300 text-sm leading-relaxed">
                {data.narrativeSummary}
              </p>

              {/* 3. Key insights */}
              {visibleInsights.length > 0 && (
                <div className="space-y-3">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    Key Insights
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {visibleInsights.map((ins, i) => {
                      const cfg = insightConfig(ins.type);
                      return (
                        <div
                          key={i}
                          className={`rounded-xl border border-l-4 border-gray-700 ${cfg.border} ${cfg.bg} p-4 space-y-1.5`}
                        >
                          <div className={`flex items-center gap-2 font-semibold text-sm ${cfg.icon}`}>
                            <cfg.Icon className="w-4 h-4 shrink-0" />
                            {ins.title}
                          </div>
                          <p className="text-xs text-slate-400 leading-relaxed">{ins.detail}</p>
                        </div>
                      );
                    })}
                  </div>
                  {hiddenCount > 0 && (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-xs text-slate-400 hover:text-slate-200 -ml-1"
                      onClick={() => setShowAllInsights(v => !v)}
                    >
                      {showAllInsights
                        ? 'Show less'
                        : `Show ${hiddenCount} more insight${hiddenCount === 1 ? '' : 's'}`}
                    </Button>
                  )}
                </div>
              )}

              {/* 4. Stock-specific advice */}
              {data.stockSpecificAdvice.length > 0 && (
                <div className="space-y-3">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    Stock Advice
                  </h3>
                  <div className="flex gap-3 overflow-x-auto pb-1 -mx-1 px-1 snap-x">
                    {data.stockSpecificAdvice.map((s, i) => (
                      <div
                        key={i}
                        className="shrink-0 w-64 snap-start rounded-xl bg-slate-800/80 border border-slate-700 p-4 space-y-2.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-sm text-white truncate">{s.symbol}</span>
                          <ActionBadge action={s.action} />
                        </div>
                        <p className="text-xs text-slate-400 leading-relaxed line-clamp-3">
                          {s.reasoning}
                        </p>
                        {s.rebuySuggestion && (
                          <div className="rounded-lg bg-slate-900/60 px-3 py-2 text-[11px] text-slate-400 flex items-start gap-1.5">
                            <RefreshCw className="w-3 h-3 shrink-0 mt-0.5 text-slate-500" />
                            <span className="line-clamp-2">{s.rebuySuggestion}</span>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* 5. Unused opportunity */}
              {data.unusedOpportunity && (
                <div className="rounded-xl bg-teal-950/40 border border-teal-700/40 p-4 flex gap-3">
                  <Gem className="w-5 h-5 text-teal-400 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs font-bold text-teal-300 mb-1 flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5" />
                      Opportunity You're Missing
                    </p>
                    <p className="text-sm text-teal-200/80 leading-relaxed">{data.unusedOpportunity}</p>
                  </div>
                </div>
              )}

              {/* Rebuy caution */}
              {data.rebuyCaution && (
                <div className="rounded-xl bg-amber-950/30 border border-amber-700/30 p-4 flex gap-3">
                  <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                  <p className="text-xs text-amber-300/90 leading-relaxed">{data.rebuyCaution}</p>
                </div>
              )}

              {/* 6. Final recommendation */}
              <div className="rounded-xl bg-gray-800/60 border border-gray-700 p-5">
                <p className="text-base font-bold text-white leading-snug flex items-start gap-2.5">
                  <Pin className="w-5 h-5 text-slate-400 shrink-0 mt-0.5" />
                  {data.finalRecommendation}
                </p>
              </div>

              {/* Token display */}
              {(data.tokensUsed ?? 0) > 0 && (
                <p className="text-center text-[11px] text-slate-600">
                  ~{data.tokensUsed} tokens used · GPT-4o-mini
                </p>
              )}
            </>
          )}
        </div>

        {/* ── Footer actions ── */}
        {showFooter && (
          <div className="px-6 py-4 border-t border-gray-800 shrink-0 space-y-2">
            {data && (
              <p className="text-[11px] text-slate-600 text-center flex items-center justify-center gap-1">
                <Zap className="w-3 h-3" />
                Using AI credits — regenerate only if your data changed
              </p>
            )}
            <div className="flex flex-col sm:flex-row gap-2">
              {hasHarvestPlan && (
                <Button
                  className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white gap-2"
                  onClick={onApplyPlan}
                >
                  <CheckCircle2 className="w-4 h-4" />
                  Apply Harvest Plan
                </Button>
              )}
              <Button
                variant="outline"
                className="flex-1 gap-2 border-slate-700 hover:border-slate-500"
                onClick={onRegenerate}
              >
                <RefreshCw className="w-4 h-4" />
                Regenerate Insights
              </Button>
              <Button
                variant="ghost"
                className="sm:w-10 sm:px-0 text-slate-400 hover:text-slate-200"
                onClick={onClose}
              >
                <X className="w-4 h-4" />
                <span className="sm:hidden ml-2">Close</span>
              </Button>
            </div>
          </div>
        )}

      </DialogContent>
    </Dialog>
  );
}
