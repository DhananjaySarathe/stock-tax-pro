import { useState, useEffect, useCallback, useRef } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import {
  CheckCircle2, AlertTriangle, Shield,
  Bot, WifiOff, ChevronDown, ChevronUp, Zap, Clock,
  SkipForward, Gem, Eye, Target, BarChart3, Radar, ArrowRight,
} from 'lucide-react';
import Chart from 'react-apexcharts';
import type {
  ScorecardResponse, StockIntelResponse,
  OpportunityResponse, RiskRadarResponse, StockIntelItem, OpportunityItem, RiskItem,
} from '@/lib/aiInsights';
import {
  callHarvestScorecard, callStockIntelligence, callOpportunityScanner, callRiskRadar,
  buildScorecardPayload, buildStockIntelPayload, buildOpportunityPayload, buildRiskPayload,
  buildCacheKey, DEMO_AI_RESPONSES,
} from '@/lib/aiInsights';
import type { Holding, TaxSummary } from '@/lib/types';
import type { OptimalHarvestResult } from '@/lib/harvestOptimizer';
import { useStore } from '@/store/useStore';

//  Props 

export interface AiInsightsModalProps {
  open: boolean;
  onClose: () => void;
  onApplyPlan: () => void;
  hasHarvestPlan: boolean;
  holdings: Holding[];
  computedTax: TaxSummary;
  optimalResult: OptimalHarvestResult | null;
  fyDaysLeft: number;
  cache: Record<string, object>;
  setCache: (key: string, data: object) => void;
}

const fmtINR = (n: number) => '₹' + n.toLocaleString('en-IN', { maximumFractionDigits: 0 });

//  Skeletons 

const LOADING_MSGS = [
  'Analyzing your portfolio',
  'Applying Indian tax rules',
  'Identifying opportunities',
  'Crunching the numbers',
];

function Spinner() {
  return (
    <span className="inline-block w-4 h-4 rounded-full border-2 border-t-violet-400 border-r-violet-400/30 border-b-violet-400/10 border-l-violet-400/30 animate-spin" />
  );
}

function LoadingBanner() {
  const [idx, setIdx] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setIdx(i => (i + 1) % LOADING_MSGS.length), 1400);
    return () => clearInterval(t);
  }, []);
  return (
    <div className="flex items-center gap-2.5 py-3 px-4 rounded-lg bg-violet-950/40 border border-violet-800/40 mb-4">
      <Spinner />
      <span className="text-sm text-violet-300 font-medium">{LOADING_MSGS[idx]}</span>
    </div>
  );
}

function SkeletonBlock({ h = 'h-8', w = 'w-full' }: { h?: string; w?: string }) {
  return <div className={`${h} ${w} rounded-lg bg-slate-800 animate-pulse`} />;
}

function GaugeSkeleton() {
  return (
    <div className="space-y-5">
      <LoadingBanner />
      <div className="flex gap-6">
        <div className="w-[180px] h-[180px] rounded-full bg-slate-800 animate-pulse shrink-0" />
        <div className="flex-1 space-y-3 pt-2">
          <SkeletonBlock h="h-5" w="w-3/4" />
          <SkeletonBlock h="h-4" w="w-full" />
          <SkeletonBlock h="h-4" w="w-5/6" />
        </div>
      </div>
      <div className="space-y-3">
        {[1,2,3,4,5].map(i => <SkeletonBlock key={i} h="h-10" />)}
      </div>
    </div>
  );
}

function ListSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div className="space-y-4">
      <LoadingBanner />
      {Array.from({ length: rows }).map((_, i) => (
        <SkeletonBlock key={i} h="h-24" />
      ))}
    </div>
  );
}

//  Error 

function SectionError({ message, onRetry }: { readonly message: string; readonly onRetry: () => void }) {
  return (
    <div className="flex flex-col items-center gap-4 py-10 text-center">
      <div className="w-12 h-12 rounded-full bg-red-900/30 border border-red-800/40 flex items-center justify-center">
        <WifiOff className="w-5 h-5 text-red-400" />
      </div>
      <div className="space-y-1">
        <p className="text-sm font-semibold text-white">Could not load this section</p>
        <p className="text-xs text-slate-500">Check your API key or network connection</p>
      </div>
      {message && (
        <p className="text-[11px] font-mono text-red-400/80 bg-red-950/30 border border-red-900/40 px-3 py-2 rounded-lg max-w-xs break-all text-left">
          {message}
        </p>
      )}
      <Button variant="outline" size="sm" onClick={onRetry}
        className="border-slate-700 text-slate-300 hover:text-white hover:border-slate-500 text-xs gap-2">
        Try again
      </Button>
    </div>
  );
}

//  Section 1: Scorecard 

const GRADE_COLOR: Record<string, string> = {
  A: '#10b981', B: '#3b82f6', C: '#f59e0b', D: '#f97316', F: '#ef4444',
};
const DIM_COLORS = ['#8b5cf6', '#3b82f6', '#10b981', '#f59e0b', '#f97316'];

function ScorecardSection({ data }: { readonly data: ScorecardResponse }) {
  const grade = data.overallGrade ?? 'C';
  const score = Math.max(0, Math.min(100, data.overallScore ?? 0));
  const gradeColor = GRADE_COLOR[grade] ?? '#f59e0b';

  return (
    <div className="space-y-6">
      {/* Top: gauge + headline side by side */}
      <div className="flex gap-5 items-start">
        {/* Radial gauge */}
        <div className="relative shrink-0 w-[160px] h-[160px]">
          <Chart
            type="radialBar"
            series={[score]}
            options={{
              theme: { mode: 'dark' },
              chart: { background: 'transparent', animations: { enabled: true, speed: 800 } },
              plotOptions: {
                radialBar: {
                  startAngle: -130,
                  endAngle: 130,
                  hollow: { size: '58%', background: 'transparent' },
                  track: { background: '#1e293b', strokeWidth: '85%' },
                  dataLabels: { name: { show: false }, value: { show: false } },
                },
              },
              fill: { type: 'solid', colors: [gradeColor] },
              stroke: { lineCap: 'round' },
            } as any}
            height={160}
            width={160}
          />
          <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
            <span className="text-5xl font-black leading-none" style={{ color: gradeColor }}>{grade}</span>
            <span className="text-xs font-bold text-slate-400 mt-1">{score}/100</span>
          </div>
        </div>

        {/* Headline + score interpretation */}
        <div className="flex-1 pt-2 space-y-3">
          <p className="text-base font-semibold text-white leading-snug">{data.headline}</p>
          <div className="inline-flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-full border font-semibold"
            style={{ color: gradeColor, borderColor: gradeColor + '50', backgroundColor: gradeColor + '15' }}>
            Grade {grade}  {score >= 75 ? 'Excellent' : score >= 50 ? 'Good' : score >= 30 ? 'Fair' : 'Needs Work'}
          </div>
          <p className="text-xs text-slate-500 leading-relaxed">
            {score >= 75
              ? 'Your harvest plan is well-optimized and ready to execute.'
              : score >= 50
              ? 'Your plan is solid with some room for improvement.'
              : 'Consider reviewing the dimensions below to improve your plan.'}
          </p>
        </div>
      </div>

      {/* Dimension bars */}
      <div className="space-y-3 border-t border-slate-800 pt-4">
        <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Dimension Breakdown</p>
        {(data.dimensions ?? []).map((dim, i) => (
          <div key={dim.name} className="space-y-1.5">
            <div className="flex justify-between items-center">
              <span className="text-sm text-slate-300 font-medium">{dim.name}</span>
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold" style={{ color: DIM_COLORS[i % DIM_COLORS.length] }}>
                  {dim.label}
                </span>
                <span className="text-xs text-slate-600 font-mono w-7 text-right">{dim.score}</span>
              </div>
            </div>
            <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-700 ease-out"
                style={{ width: `${dim.score}%`, backgroundColor: DIM_COLORS[i % DIM_COLORS.length] }}
              />
            </div>
            <p className="text-[11px] text-slate-500 leading-snug">{dim.insight}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

//  Section 2: Stock Intelligence 

const VERDICT_CFG: Record<StockIntelItem['verdict'], { cls: string; dot: string; label: string }> = {
  'Harvest Now':    { cls: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30', dot: 'bg-emerald-400', label: 'Harvest Now' },
  'Wait for LTCG':  { cls: 'bg-amber-500/15 text-amber-300 border-amber-500/30',       dot: 'bg-amber-400',   label: 'Wait for LTCG' },
  'Hold & Monitor': { cls: 'bg-blue-500/15 text-blue-300 border-blue-500/30',          dot: 'bg-blue-400',    label: 'Hold & Monitor' },
};

const HEALTH_CFG: Record<string, string> = {
  Strong: 'text-emerald-400', Moderate: 'text-amber-400', Weak: 'text-orange-400', Declining: 'text-red-400',
};
const OUTLOOK_CFG: Record<string, string> = {
  Positive: 'text-emerald-400', Neutral: 'text-slate-400', Negative: 'text-red-400',
};

function StockCard({ stock }: { readonly stock: StockIntelItem }) {
  const cfg = VERDICT_CFG[stock.verdict] ?? VERDICT_CFG['Hold & Monitor'];
  const confidence = Math.max(1, Math.min(5, stock.confidenceLevel ?? 1));
  const loss = stock.unrealizedLoss > 0 ? stock.unrealizedLoss : 0;

  return (
    <div className="bg-slate-800/40 rounded-xl border border-slate-700/50 overflow-hidden">
      {/* Header */}
      <div className="flex items-center gap-3 px-4 pt-4 pb-2">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <span className={`w-2 h-2 rounded-full shrink-0 ${cfg.dot}`} />
            <span className="font-bold text-white text-[15px]">{stock.symbol}</span>
            <span className="text-[10px] font-semibold text-slate-500 bg-slate-800 px-1.5 py-0.5 rounded">
              {stock.category ?? ''} · {stock.holdingDays ?? 0}d
            </span>
          </div>
          {loss > 0 && (
            <span className="text-xs font-bold text-red-400 pl-4">▼ ₹{loss.toLocaleString('en-IN')} unrealized loss</span>
          )}
        </div>
        <span className={`text-[11px] font-bold px-2.5 py-1 rounded-full border shrink-0 ${cfg.cls}`}>
          {cfg.label}
        </span>
      </div>

      {/* Confidence + signals */}
      <div className="flex items-center gap-4 px-4 pb-3">
        <div className="flex items-center gap-1.5">
          <span className="text-[10px] text-slate-600 uppercase tracking-wider">AI confidence</span>
          <span className="flex gap-0.5">
            {[1,2,3,4,5].map(i => (
              <span key={i} className={`w-1.5 h-1.5 rounded-full ${i <= confidence ? 'bg-violet-400' : 'bg-slate-700'}`} />
            ))}
          </span>
        </div>
        <div className="flex items-center gap-1 text-[11px]">
          <span className="text-slate-500">Business:</span>
          <span className={`font-semibold ${HEALTH_CFG[stock.businessHealth] ?? 'text-slate-400'}`}>{stock.businessHealth}</span>
        </div>
        <div className="flex items-center gap-1 text-[11px]">
          <span className="text-slate-500">Sector:</span>
          <span className={`font-semibold ${OUTLOOK_CFG[stock.sectorOutlook] ?? 'text-slate-400'}`}>{stock.sectorOutlook}</span>
        </div>
      </div>

      {/* Deep analysis rows */}
      <div className="border-t border-slate-700/40 divide-y divide-slate-700/30">
        {[
          { label: 'Market Position', color: 'text-blue-400',    value: stock.marketPosition },
          { label: 'Quarterly Trend',  color: 'text-violet-400', value: stock.quarterlyTrend },
          { label: 'Why This Verdict', color: 'text-emerald-400', value: stock.verdictReason },
          { label: 'Key Risk',         color: 'text-red-400',    value: stock.keyRisk },
          { label: 'Rebuy Strategy',   color: 'text-teal-400',   value: stock.rebuySuggestion },
        ].map(row => (
          <div key={row.label} className="px-4 py-2.5 flex gap-3">
            <span className={`text-[11px] font-bold shrink-0 w-28 ${row.color} pt-0.5`}>{row.label}</span>
            <span className="text-xs text-slate-400 leading-relaxed">{row.value}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function StockIntelSection({ data }: { readonly data: StockIntelResponse }) {
  const stocks = data.stocks ?? [];
  const harvestCount = stocks.filter(s => s.verdict === 'Harvest Now').length;
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3 flex-wrap">
        <span className="text-xs text-slate-500">Top 3 biggest losses · deep AI analysis</span>
        {harvestCount > 0 && (
          <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
            {harvestCount} recommended to harvest
          </span>
        )}
      </div>
      {stocks.length === 0
        ? <p className="text-sm text-slate-500 py-6 text-center">No loss-making holdings found to analyze.</p>
        : stocks.map(s => <StockCard key={s.symbol} stock={s} />)
      }
    </div>
  );
}

//  Section 3: Opportunity Scanner 

const PRI_COLORS: Record<string, { bg: string; text: string; bar: string }> = {
  High:   { bg: 'bg-red-950/50 border-red-800/40',    text: 'text-red-300',    bar: 'bg-red-500' },
  Medium: { bg: 'bg-amber-950/40 border-amber-800/40', text: 'text-amber-300',  bar: 'bg-amber-500' },
  Low:    { bg: 'bg-blue-950/40 border-blue-800/40',   text: 'text-blue-300',   bar: 'bg-blue-500' },
};

function OpportunityCard({ item }: { readonly item: OpportunityItem }) {
  const c = PRI_COLORS[item.priority] ?? PRI_COLORS.Low;
  return (
    <div className={`rounded-xl border p-4 space-y-3 ${c.bg}`}>
      {/* Title row */}
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm font-semibold text-white leading-snug flex-1">{item.title}</p>
        <div className="flex items-center gap-2 shrink-0">
          {(item.potentialSaving ?? 0) > 0 && (
            <span className="text-[11px] font-bold text-emerald-400 bg-emerald-950/60 border border-emerald-800/40 px-2 py-0.5 rounded-full">
              {fmtINR(item.potentialSaving!)}
            </span>
          )}
          <span className={`text-[11px] font-bold uppercase tracking-wide ${c.text}`}>{item.priority}</span>
        </div>
      </div>

      {/* Description */}
      <p className="text-xs text-slate-400 leading-relaxed">{item.description}</p>

      {/* Action */}
      <div className="flex items-center gap-2 text-xs text-teal-300 font-medium">
        <ArrowRight className="w-3.5 h-3.5 shrink-0 text-teal-400" />
        {item.actionRequired}
      </div>

      {item.deadline && (
        <div className="flex items-center gap-1.5 text-[11px] text-slate-500 pt-0.5">
          <Clock className="w-3 h-3" />
          {item.deadline}
        </div>
      )}
    </div>
  );
}

function OpportunitySection({ data }: { readonly data: OpportunityResponse }) {
  const items = data.opportunities ?? [];
  return (
    <div className="space-y-3">
      {data.summaryLine && (
        <div className="bg-teal-950/50 border border-teal-800/40 rounded-xl px-4 py-3 flex items-start gap-2.5">
          <Gem className="w-4 h-4 text-teal-400 shrink-0 mt-0.5" />
          <p className="text-sm text-teal-200 font-medium leading-snug">{data.summaryLine}</p>
        </div>
      )}
      {(data.biggestMissedSaving ?? 0) > 0 && (
        <div className="flex items-center gap-2 text-xs px-1">
          <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0" />
          <span className="text-slate-500">Biggest missed saving: </span>
          <span className="font-bold text-amber-400">{fmtINR(data.biggestMissedSaving)}</span>
        </div>
      )}
      {items.length === 0
        ? <p className="text-sm text-slate-500 py-6 text-center">No missed opportunities found.</p>
        : items.map((item, i) => <OpportunityCard key={i} item={item} />)
      }
    </div>
  );
}

//  Section 4: Risk Radar 

const SEV_CFG: Record<string, { bg: string; text: string; dot: string }> = {
  High:   { bg: 'bg-red-950/40 border-red-800/40',    text: 'text-red-400',    dot: 'bg-red-500' },
  Medium: { bg: 'bg-amber-950/30 border-amber-800/40', text: 'text-amber-400',  dot: 'bg-amber-500' },
  Low:    { bg: 'bg-slate-800/60 border-slate-700/50', text: 'text-slate-400',  dot: 'bg-slate-500' },
};

const RISK_LEVEL_CFG: Record<string, { cls: string; label: string }> = {
  High:   { cls: 'bg-red-500/15 text-red-300 border-red-500/40',     label: 'High Risk' },
  Medium: { cls: 'bg-amber-500/15 text-amber-300 border-amber-500/40', label: 'Medium Risk' },
  Low:    { cls: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40', label: 'Low Risk' },
};

function RiskRow({ risk }: { readonly risk: RiskItem }) {
  const [expanded, setExpanded] = useState(false);
  const c = SEV_CFG[risk.severity] ?? SEV_CFG.Low;

  return (
    <div className={`rounded-xl border overflow-hidden ${c.bg}`}>
      <button
        type="button"
        className="w-full flex items-center gap-3 px-4 py-3 text-left"
        onClick={() => setExpanded(e => !e)}
      >
        <span className={`w-2 h-2 rounded-full shrink-0 ${c.dot}`} />
        <span className={`text-[11px] font-bold uppercase ${c.text} shrink-0 w-12`}>{risk.severity}</span>
        <span className="text-sm text-slate-200 font-medium flex-1 text-left leading-snug">{risk.title}</span>
        {expanded ? <ChevronUp className="w-3.5 h-3.5 text-slate-500 shrink-0" /> : <ChevronDown className="w-3.5 h-3.5 text-slate-500 shrink-0" />}
      </button>
      {expanded && (
        <div className="px-4 pb-4 space-y-2 border-t border-slate-700/30">
          <p className="text-xs text-slate-400 leading-relaxed pt-2">{risk.description}</p>
          <div className="flex items-start gap-2 text-xs text-emerald-300">
            <Shield className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
            <span className="leading-relaxed">{risk.mitigation}</span>
          </div>
        </div>
      )}
    </div>
  );
}

function RiskSection({ data, checkStates, onToggle }: {
  readonly data: RiskRadarResponse;
  readonly checkStates: boolean[];
  readonly onToggle: (i: number) => void;
}) {
  const levelCfg = RISK_LEVEL_CFG[data.riskLevel] ?? RISK_LEVEL_CFG.Medium;
  const checkedCount = checkStates.filter(Boolean).length;
  const totalCheck = checkStates.length;

  return (
    <div className="space-y-4">
      {/* Level badge */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Shield className="w-4 h-4 text-slate-400" />
          <span className="text-sm text-slate-400 font-medium">Overall Risk Level</span>
        </div>
        <span className={`inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1 rounded-full border ${levelCfg.cls}`}>
          {levelCfg.label}
        </span>
      </div>

      {/* Risk rows */}
      <div className="space-y-2">
        {(data.risks ?? []).map((r, i) => <RiskRow key={i} risk={r} />)}
      </div>

      {/* Checklist */}
      {(data.clearanceChecklist ?? []).length > 0 && (
        <div className="space-y-3 bg-slate-800/30 rounded-xl border border-slate-700/40 p-4">
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Before You Execute</p>
            <span className="text-xs text-slate-500 font-mono">{checkedCount}/{totalCheck}</span>
          </div>
          {/* Progress bar */}
          {totalCheck > 0 && (
            <div className="h-1 rounded-full bg-slate-700 overflow-hidden">
              <div
                className="h-full rounded-full bg-emerald-500 transition-all duration-300"
                style={{ width: `${(checkedCount / totalCheck) * 100}%` }}
              />
            </div>
          )}
          <div className="space-y-2.5">
            {data.clearanceChecklist.map((item, i) => (
              <button
                key={i}
                type="button"
                onClick={() => onToggle(i)}
                className="flex items-start gap-3 w-full text-left group"
              >
                <span className={`shrink-0 mt-0.5 w-4 h-4 rounded border-2 flex items-center justify-center transition-all ${
                  checkStates[i]
                    ? 'bg-emerald-500 border-emerald-500'
                    : 'border-slate-600 group-hover:border-violet-500'
                }`}>
                  {checkStates[i] && <CheckCircle2 className="w-3 h-3 text-white" />}
                </span>
                <span className={`text-xs leading-relaxed transition-colors ${
                  checkStates[i] ? 'text-slate-600 line-through' : 'text-slate-300 group-hover:text-white'
                }`}>{item}</span>
              </button>
            ))}
          </div>
          {checkedCount === totalCheck && totalCheck > 0 && (
            <div className="flex items-center gap-2 text-xs text-emerald-400 font-medium">
              <CheckCircle2 className="w-3.5 h-3.5" />
              All checks cleared — you&apos;re ready to execute!
            </div>
          )}
        </div>
      )}
    </div>
  );
}

//  Tab definitions 

type TabId = 'scorecard' | 'stocks' | 'opportunities' | 'risks';
const TABS: { id: TabId; label: string; Icon: typeof Bot }[] = [
  { id: 'scorecard',     label: 'Scorecard',    Icon: BarChart3 },
  { id: 'stocks',        label: 'Stocks',       Icon: Eye },
  { id: 'opportunities', label: 'Opportunity',  Icon: Target },
  { id: 'risks',         label: 'Risk Radar',   Icon: Radar },
];

//  Main modal 

export function AiInsightsModal({
  open, onClose, onApplyPlan, hasHarvestPlan,
  holdings, computedTax, optimalResult, fyDaysLeft,
  cache, setCache,
}: AiInsightsModalProps) {
  const [activeTab, setActiveTab] = useState<TabId>('scorecard');

  const [scorecardData, setScorecardData] = useState<ScorecardResponse | null>(null);
  const [scorecardLoading, setScorecardLoading] = useState(false);
  const [scorecardError, setScorecardError] = useState<string | null>(null);

  const [stockIntelData, setStockIntelData] = useState<StockIntelResponse | null>(null);
  const [stockIntelLoading, setStockIntelLoading] = useState(false);
  const [stockIntelError, setStockIntelError] = useState<string | null>(null);

  const [opportunityData, setOpportunityData] = useState<OpportunityResponse | null>(null);
  const [opportunityLoading, setOpportunityLoading] = useState(false);
  const [opportunityError, setOpportunityError] = useState<string | null>(null);

  const [riskData, setRiskData] = useState<RiskRadarResponse | null>(null);
  const [riskLoading, setRiskLoading] = useState(false);
  const [riskError, setRiskError] = useState<string | null>(null);

  const [checkStates, setCheckStates] = useState<boolean[]>([]);
  const lastKeyRef = useRef<string | null>(null);
  const isDemoData = useStore(s => s.isDemoData);

  // Returns a caller that resolves after a random 3–5 s fake delay (for demo data)
  const fakeCaller = <T,>(data: T): (() => Promise<T>) =>
    () => new Promise(r => setTimeout(() => r(data), 3000 + Math.random() * 2000));

  const fetchAll = useCallback(() => {
    const cacheKey = buildCacheKey(optimalResult, fyDaysLeft);
    const sk = (section: string) => `${cacheKey}:${section}`;

    // Per-section cache check — only call API if that section isn't cached yet
    const loadSection = <T,>(
      section: string,
      setData: (d: T | null) => void,
      setLoading: (b: boolean) => void,
      setError: (s: string | null) => void,
      caller: () => Promise<T>,
      onSuccess?: (r: T) => void,
    ) => {
      const hit = cache[sk(section)] as T | undefined;
      if (hit) { setData(hit); onSuccess?.(hit); return; }
      setLoading(true); setError(null); setData(null);
      caller()
        .then(r => { setData(r); setCache(sk(section), r as object); onSuccess?.(r); })
        .catch(e => setError(e instanceof Error ? e.message : 'Failed'))
        .finally(() => setLoading(false));
    };

    loadSection('scorecard', setScorecardData, setScorecardLoading, setScorecardError,
      isDemoData ? fakeCaller(DEMO_AI_RESPONSES.scorecard) : () => callHarvestScorecard(buildScorecardPayload(optimalResult, fyDaysLeft, computedTax)));

    loadSection('stocks', setStockIntelData, setStockIntelLoading, setStockIntelError,
      isDemoData ? fakeCaller(DEMO_AI_RESPONSES.stocks) : () => callStockIntelligence(buildStockIntelPayload(optimalResult, holdings)));

    loadSection('opportunities', setOpportunityData, setOpportunityLoading, setOpportunityError,
      isDemoData ? fakeCaller(DEMO_AI_RESPONSES.opportunities) : () => callOpportunityScanner(buildOpportunityPayload(computedTax, holdings, fyDaysLeft, optimalResult)));

    loadSection('risks', setRiskData, setRiskLoading, setRiskError,
      isDemoData ? fakeCaller(DEMO_AI_RESPONSES.risks) : () => callRiskRadar(buildRiskPayload(optimalResult, holdings, fyDaysLeft)),
      (r: RiskRadarResponse) => setCheckStates(prev =>
        prev.length === 0 ? new Array(r.clearanceChecklist?.length ?? 0).fill(false) : prev
      ));
  }, [optimalResult, fyDaysLeft, computedTax, holdings, cache, setCache, isDemoData]); // eslint-disable-line react-hooks/exhaustive-deps

  const retryScorecard = useCallback(async () => {
    setScorecardLoading(true); setScorecardError(null);
    try {
      const r = isDemoData
        ? await fakeCaller(DEMO_AI_RESPONSES.scorecard)()
        : await callHarvestScorecard(buildScorecardPayload(optimalResult, fyDaysLeft, computedTax));
      setScorecardData(r);
    }
    catch (e) { setScorecardError(e instanceof Error ? e.message : 'Failed'); }
    finally { setScorecardLoading(false); }
  }, [optimalResult, fyDaysLeft, computedTax, isDemoData]); // eslint-disable-line react-hooks/exhaustive-deps

  const retryStockIntel = useCallback(async () => {
    setStockIntelLoading(true); setStockIntelError(null);
    try {
      const r = isDemoData
        ? await fakeCaller(DEMO_AI_RESPONSES.stocks)()
        : await callStockIntelligence(buildStockIntelPayload(optimalResult, holdings));
      setStockIntelData(r);
    }
    catch (e) { setStockIntelError(e instanceof Error ? e.message : 'Failed'); }
    finally { setStockIntelLoading(false); }
  }, [optimalResult, holdings, isDemoData]); // eslint-disable-line react-hooks/exhaustive-deps

  const retryOpportunity = useCallback(async () => {
    setOpportunityLoading(true); setOpportunityError(null);
    try {
      const r = isDemoData
        ? await fakeCaller(DEMO_AI_RESPONSES.opportunities)()
        : await callOpportunityScanner(buildOpportunityPayload(computedTax, holdings, fyDaysLeft, optimalResult));
      setOpportunityData(r);
    }
    catch (e) { setOpportunityError(e instanceof Error ? e.message : 'Failed'); }
    finally { setOpportunityLoading(false); }
  }, [computedTax, holdings, fyDaysLeft, optimalResult, isDemoData]); // eslint-disable-line react-hooks/exhaustive-deps

  const retryRisk = useCallback(async () => {
    setRiskLoading(true); setRiskError(null);
    try {
      const r = isDemoData
        ? await fakeCaller(DEMO_AI_RESPONSES.risks)()
        : await callRiskRadar(buildRiskPayload(optimalResult, holdings, fyDaysLeft));
      setRiskData(r);
      setCheckStates(new Array(r.clearanceChecklist?.length ?? 0).fill(false));
    }
    catch (e) { setRiskError(e instanceof Error ? e.message : 'Failed'); }
    finally { setRiskLoading(false); }
  }, [optimalResult, holdings, fyDaysLeft, isDemoData]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!open) return;
    const key = buildCacheKey(optimalResult, fyDaysLeft);
    // Reset UI state only when the portfolio key changes (new plan/data)
    if (key !== lastKeyRef.current) {
      lastKeyRef.current = key;
      setActiveTab('scorecard');
      setCheckStates([]);
      setScorecardData(null); setScorecardError(null);
      setStockIntelData(null); setStockIntelError(null);
      setOpportunityData(null); setOpportunityError(null);
      setRiskData(null); setRiskError(null);
    }
    fetchAll();
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  const toggleCheck = (i: number) =>
    setCheckStates(prev => { const n = [...prev]; n[i] = !n[i]; return n; });

  const tabLoading = (tab: TabId) =>
    (tab === 'scorecard' && scorecardLoading) ||
    (tab === 'stocks' && stockIntelLoading) ||
    (tab === 'opportunities' && opportunityLoading) ||
    (tab === 'risks' && riskLoading);

  return (
    <Dialog open={open} onOpenChange={v => { if (!v) onClose(); }}>
      <DialogContent className="max-w-2xl w-full bg-[#0f1117] border border-slate-700/60 text-white p-0 gap-0 flex flex-col max-h-[88vh] rounded-2xl shadow-2xl overflow-hidden">

        {/*  Header  */}
        <DialogHeader className="px-5 pt-5 pb-4 border-b border-slate-800 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-violet-600/20 border border-violet-500/30 flex items-center justify-center shrink-0">
              <Bot className="w-4.5 h-4.5 text-violet-400" style={{ width: 18, height: 18 }} />
            </div>
            <div className="flex-1 min-w-0">
              <DialogTitle className="text-[15px] font-bold text-white leading-none mb-0.5">AI Tax Insights</DialogTitle>
              <p className="text-[11px] text-slate-500">
                4 focused analyses · {isDemoData ? <span className="text-amber-400/80">Demo portfolio · pre-loaded responses</span> : 'GPT-4o-mini'}
              </p>
            </div>
          </div>
        </DialogHeader>

        {/*  Tabs  */}
        <div className="flex shrink-0 border-b border-slate-800 bg-slate-900/50 px-2">
          {TABS.map(tab => {
            const loading = tabLoading(tab.id);
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-1.5 px-3.5 py-3 text-xs font-semibold transition-all relative ${
                  active
                    ? 'text-violet-300'
                    : 'text-slate-500 hover:text-slate-300'
                }`}
              >
                {loading
                  ? <Spinner />
                  : <tab.Icon className="w-3.5 h-3.5" />
                }
                {tab.label}
                {active && (
                  <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-violet-500 rounded-full" />
                )}
              </button>
            );
          })}
        </div>

        {/*  Content  */}
        <div className="flex-1 overflow-y-auto overscroll-contain min-h-0">
          <div className="px-5 py-5">
            {activeTab === 'scorecard' && (
              scorecardLoading ? <GaugeSkeleton /> :
              scorecardError   ? <SectionError message={scorecardError} onRetry={retryScorecard} /> :
              scorecardData    ? <ScorecardSection data={scorecardData} /> :
              null
            )}
            {activeTab === 'stocks' && (
              stockIntelLoading ? <ListSkeleton rows={3} /> :
              stockIntelError   ? <SectionError message={stockIntelError} onRetry={retryStockIntel} /> :
              stockIntelData    ? <StockIntelSection data={stockIntelData} /> :
              null
            )}
            {activeTab === 'opportunities' && (
              opportunityLoading ? <ListSkeleton rows={3} /> :
              opportunityError   ? <SectionError message={opportunityError} onRetry={retryOpportunity} /> :
              opportunityData    ? <OpportunitySection data={opportunityData} /> :
              null
            )}
            {activeTab === 'risks' && (
              riskLoading ? <ListSkeleton rows={3} /> :
              riskError   ? <SectionError message={riskError} onRetry={retryRisk} /> :
              riskData    ? <RiskSection data={riskData} checkStates={checkStates} onToggle={toggleCheck} /> :
              null
            )}
          </div>
        </div>

        {/*  Footer  */}
        {hasHarvestPlan && (
          <div className="px-5 py-4 border-t border-slate-800 shrink-0 bg-slate-900/50">
            <Button
              onClick={() => { onApplyPlan(); onClose(); }}
              className="w-full bg-gradient-to-r from-emerald-600 to-green-600 hover:from-emerald-700 hover:to-green-700 text-white font-semibold gap-2 h-9"
            >
              <Zap className="w-3.5 h-3.5" />
              Apply Harvest Plan
            </Button>
          </div>
        )}

      </DialogContent>
    </Dialog>
  );
}
