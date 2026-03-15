import { useStore } from '@/store/useStore';
import { useState, useMemo } from 'react';
import { pdf } from '@react-pdf/renderer';
import { Download, Zap, AlertCircle, CalendarDays, CheckCircle2, ClipboardList, Info, Lightbulb, MapPin, Sparkles, XCircle, Bot } from 'lucide-react';
import { HarvestPdfDocument, type HarvestRow } from '@/components/itr/HarvestPdfDocument';
import { autoSelectOptimalHarvest, type OptimalHarvestResult } from '@/lib/harvestOptimizer';
import { HarvestOptimalModal } from '@/components/itr/HarvestOptimalModal';
import { buildAiPayload, hashPayload, fetchAiInsights, type AiInsightsResponse } from '@/lib/aiInsights';
import { AiInsightsModal } from '@/components/itr/AiInsightsModal';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Slider } from '@/components/ui/slider';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import Chart from 'react-apexcharts';

interface HarvestStats {
  totalHarvested: number;
  totalTaxSaved: number;
  totalBrokerage: number;
  netSaving: number;
  carryForwardCreated: number;
  stcgTaxAfter: number;
  ltcgTaxAfter: number;
  selectedStocks: number;
}

const STCG_TAX_RATE = 0.2;
const LTCG_TAX_RATE = 0.125;
const BROKERAGE_RATE = 0.001; // 0.1%
const LTCG_EXEMPTION = 125000; // ₹1,25,000 annual limit under Section 112A

const getEstimatedBrokerage = (qty: number, cmp: number) => {
  const tradeCost = qty * cmp;
  const brokerage = Math.max(0, Math.min(tradeCost * BROKERAGE_RATE, 200));
  return Math.round(brokerage * 2); // buy + sell
};

const getPriority = (holding: any, fyDaysLeft: number) => {
  const loss = Math.abs(holding.unrealizedPnL);
  if (holding.category === 'STCG' && loss > 20000 && fyDaysLeft < 60) return { level: 'high', label: 'High Priority' };
  if (holding.category === 'STCG' && loss > 5000) return { level: 'medium', label: 'Medium' };
  if (loss > 5000 && holding.category === 'LTCG') return { level: 'medium', label: 'Medium' };
  return { level: 'low', label: 'Low' };
};

const formatIndian = (num: number) => {
  return num.toLocaleString('en-IN', { maximumFractionDigits: 0 });
};

export default function Harvesting() {
  const { holdings, computedTax, selectedFY, aiInsightsCache, setAiInsightsCache } = useStore();
  const { toast } = useToast();
  const [filter, setFilter] = useState<'all' | 'loss' | 'gain' | 'stcg' | 'ltcg'>('loss');
  const [sortBy, setSortBy] = useState<'priority' | 'loss' | 'saving' | 'name'>('priority');
  const [selections, setSelections] = useState<Record<string, number>>({});
  const [pdfLoading, setPdfLoading] = useState(false);
  const [optimalResult, setOptimalResult] = useState<OptimalHarvestResult | null>(null);
  const [showOptimalModal, setShowOptimalModal] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analyzeStep, setAnalyzeStep] = useState(0);

  const analyzeMessages = [
    'Analyzing your portfolio...',
    'Applying India tax rules...',
    'Finding optimal combination...',
  ];

  const [showAiModal, setShowAiModal] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiResult, setAiResult] = useState<AiInsightsResponse | null>(null);

  // Calculate dates
  const fyStart = Number.parseInt(selectedFY.split('-')[0], 10);
  const fyStartYear = fyStart < 100 ? 2000 + fyStart : fyStart;
  const fyEndDate = new Date(fyStartYear + 1, 2, 31); // March 31
  const today = new Date();
  fyEndDate.setHours(0, 0, 0, 0);
  today.setHours(0, 0, 0, 0);

  const millisecondsInDay = 1000 * 60 * 60 * 24;
  const daysUntilFyEnd = Math.floor((fyEndDate.getTime() - today.getTime()) / millisecondsInDay);
  const fyDaysLeft = Math.max(0, daysUntilFyEnd - 1);
  const isFyClosed = daysUntilFyEnd < 0;
  const dayWord = fyDaysLeft === 1 ? 'day' : 'days';

  // Filter and sort holdings
  const filteredHoldings = useMemo(() => {
    let h = [...holdings];
    switch (filter) {
      case 'loss': h = h.filter(x => x.unrealizedPnL < 0); break;
      case 'gain': h = h.filter(x => x.unrealizedPnL >= 0); break;
      case 'stcg': h = h.filter(x => x.category === 'STCG' && x.unrealizedPnL < 0); break;
      case 'ltcg': h = h.filter(x => x.category === 'LTCG' && x.unrealizedPnL < 0); break;
    }

    const withPriority = h.map(x => ({
      ...x,
      priority: getPriority(x, fyDaysLeft),
      loss: Math.abs(x.unrealizedPnL),
      brokerage: getEstimatedBrokerage(x.quantity, x.currentPrice),
      taxSaving: Math.abs(x.unrealizedPnL) * (x.category === 'STCG' ? STCG_TAX_RATE : LTCG_TAX_RATE),
    }));

    switch (sortBy) {
      case 'loss':
        return withPriority.sort((a, b) => {
          // STCG (STCL) first, LTCG (LTCL) at bottom
          if (a.category !== b.category) return a.category === 'STCG' ? -1 : 1;
          return b.loss - a.loss;
        });
      case 'saving':
        return withPriority.sort((a, b) => {
          // STCG (STCL) first, LTCG (LTCL) at bottom
          if (a.category !== b.category) return a.category === 'STCG' ? -1 : 1;
          return b.taxSaving - a.taxSaving;
        });
      case 'name':
        return withPriority.sort((a, b) => {
          // STCG (STCL) first, LTCG (LTCL) at bottom
          if (a.category !== b.category) return a.category === 'STCG' ? -1 : 1;
          return a.symbol.localeCompare(b.symbol);
        });
      case 'priority':
      default: {
        const priorityOrder = { high: 0, medium: 1, low: 2 };
        return withPriority.sort((a, b) => {
          // STCG (STCL) first, LTCG (LTCL) at bottom
          if (a.category !== b.category) return a.category === 'STCG' ? -1 : 1;
          const pa = priorityOrder[a.priority.level as 'high' | 'medium' | 'low'];
          const pb = priorityOrder[b.priority.level as 'high' | 'medium' | 'low'];
          if (pa !== pb) return pa - pb;
          return b.loss - a.loss;
        });
      }
    }
  }, [holdings, filter, sortBy, fyDaysLeft]);

  // Calculate harvest stats with correct India tax loss offset rules
  // STCL (short-term loss) can offset STCG + LTCG
  // LTCL (long-term loss) can ONLY offset LTCG
  const stats: HarvestStats = useMemo(() => {
    let totalSTCLHarvested = 0; // Short-term losses (can offset both STCG & LTCG)
    let totalLTCLHarvested = 0; // Long-term losses (can only offset LTCG)
    let totalTaxSaved = 0;
    let totalBrokerage = 0;
    let selectedCount = 0;

    Object.entries(selections).forEach(([symbol, qty]) => {
      if (qty > 0) {
        const holding = holdings.find(h => h.symbol === symbol);
        if (holding) {
          const harvestedLoss = Math.abs((holding.unrealizedPnL / holding.quantity) * qty);
          const brokerage = getEstimatedBrokerage(qty, holding.currentPrice);
          
          totalBrokerage += brokerage;
          selectedCount++;

          if (holding.category === 'STCG') {
            totalSTCLHarvested += harvestedLoss;
          } else {
            totalLTCLHarvested += harvestedLoss;
          }
        }
      }
    });

    // India's loss offset rules (STRICT):
    // STCL → offsets STCG FIRST, then remaining STCL offsets LTCG
    // LTCL → offsets LTCG ONLY (never STCG)
    
    // Step 1: STCL offsets STCG gains (maximum damage to STCG tax)
    const availableSTCGGains = Math.max(0, computedTax.stcgGains - computedTax.stcgLosses);
    const stclOffsetToSTCG = Math.min(totalSTCLHarvested, availableSTCGGains);
    const stcgNetAfterSTCL = availableSTCGGains - stclOffsetToSTCG;
    
    // Step 2: Remaining STCL that couldn't offset STCG can now offset LTCG
    const stclRemainingForLTCG = totalSTCLHarvested - stclOffsetToSTCG;
    
    // Step 3: Calculate LTCG net gains AFTER LTCG exemption (this is what LTCL can offset)
    const ltcgGainsAfterExemption = Math.max(0, computedTax.ltcgGains - computedTax.ltcgLosses - LTCG_EXEMPTION);
    
    // Step 4: Both remaining STCL and LTCL offset the LTCG gains (but LTCL NEVER offsets STCG)
    const totalLossesForLTCG = stclRemainingForLTCG + totalLTCLHarvested;
    const ltcgOffsetTotal = Math.min(totalLossesForLTCG, ltcgGainsAfterExemption);
    const ltcgNetAfterLosses = ltcgGainsAfterExemption - ltcgOffsetTotal;
    
    // Step 5: Calculate taxes with proper separation
    const stcgTaxAfter = stcgNetAfterSTCL * STCG_TAX_RATE;
    const ltcgTaxAfter = ltcgNetAfterLosses * LTCG_TAX_RATE;

    // Tax saved = reduction in total tax from losses
    const originalSTCGTax = availableSTCGGains * STCG_TAX_RATE;
    const originalLTCGTax = ltcgGainsAfterExemption * LTCG_TAX_RATE;
    totalTaxSaved = Math.max(0, (originalSTCGTax + originalLTCGTax) - (stcgTaxAfter + ltcgTaxAfter));

    // Carry forward: Only LTCL that exceeds available LTCG gains is carried forward
    const ltclCarryForward = Math.max(0, totalLTCLHarvested - ltcgGainsAfterExemption);

    return {
      totalHarvested: Math.round(totalSTCLHarvested + totalLTCLHarvested),
      totalTaxSaved: Math.round(totalTaxSaved),
      totalBrokerage: Math.round(totalBrokerage),
      netSaving: Math.round(totalTaxSaved - totalBrokerage),
      carryForwardCreated: Math.round(ltclCarryForward),
      stcgTaxAfter: Math.round(stcgTaxAfter),
      ltcgTaxAfter: Math.round(ltcgTaxAfter),
      selectedStocks: selectedCount,
    };
  }, [selections, holdings, computedTax]);

  // Build rows for PDF
  const harvestRows: HarvestRow[] = useMemo(() =>
    Object.entries(selections)
      .filter(([, qty]) => qty > 0)
      .map(([symbol, qty]) => {
        const h = holdings.find(x => x.symbol === symbol)!;
        const totalLoss = Math.abs((h.unrealizedPnL / h.quantity) * qty);
        const taxSaving = totalLoss * (h.category === 'STCG' ? STCG_TAX_RATE : LTCG_TAX_RATE);
        const brokerage = getEstimatedBrokerage(qty, h.currentPrice);
        return { symbol, category: h.category as 'STCG' | 'LTCG', qty, totalLoss, taxSaving, brokerage };
      }),
    [selections, holdings]
  );

  const handleDownloadPdf = async () => {
    if (harvestRows.length === 0) {
      toast({ title: 'No stocks selected', description: 'Select at least one stock to harvest before downloading.', variant: 'destructive' });
      return;
    }
    setPdfLoading(true);
    try {
      const blob = await pdf(
        <HarvestPdfDocument
          selectedFY={selectedFY}
          computedTax={computedTax}
          stats={stats}
          rows={harvestRows}
        />
      ).toBlob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `StockTaxPro_HarvestPlan_FY${selectedFY.replace('/', '-')}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
      toast({ title: 'PDF downloaded', description: 'Harvest plan saved to Downloads.' });
    } catch (err) {
      console.error(err);
      toast({ title: 'PDF failed', description: 'Could not generate PDF. Try again.', variant: 'destructive' });
    } finally {
      setPdfLoading(false);
    }
  };

  // Auto-recommend: runs the optimizer algorithm then opens the result modal
  const handleAutoRecommend = async () => {
    setIsAnalyzing(true);
    for (let i = 0; i < 3; i++) {
      setAnalyzeStep(i);
      await new Promise(r => setTimeout(r, 180));
    }
    const result = autoSelectOptimalHarvest(holdings, computedTax, fyDaysLeft);
    await new Promise(r => setTimeout(r, 80));
    setOptimalResult(result);
    setIsAnalyzing(false);
    setShowOptimalModal(true);
  };

  const handleApplyPlan = (result: OptimalHarvestResult) => {
    const sels: Record<string, number> = {};
    for (const pos of result.selected) sels[pos.symbol] = pos.harvestQty;
    setSelections(sels);
    setShowOptimalModal(false);
  };

  // Customize pre-fills sliders identically to Apply — user can then adjust manually
  const handleCustomizePlan = handleApplyPlan;

  const handleAiInsights = async () => {
    const payload = buildAiPayload(selectedFY, fyDaysLeft, computedTax, optimalResult, holdings);
    const key = hashPayload(payload);
    setShowAiModal(true);

    const cached = aiInsightsCache[key] as AiInsightsResponse | undefined;
    if (cached) {
      setAiResult(cached);
      setAiLoading(false);
      setAiError(null);
      return;
    }

    setAiLoading(true);
    setAiError(null);
    setAiResult(null);

    try {
      const { data } = await fetchAiInsights(payload);
      setAiInsightsCache(key, data);
      setAiResult(data);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Failed to reach AI service');
    } finally {
      setAiLoading(false);
    }
  };

  const handleAiRegenerate = async () => {
    const payload = buildAiPayload(selectedFY, fyDaysLeft, computedTax, optimalResult, holdings);
    setAiLoading(true);
    setAiError(null);
    setAiResult(null);
    try {
      const { data } = await fetchAiInsights(payload);
      setAiInsightsCache(hashPayload(payload), data);
      setAiResult(data);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Failed to reach AI service');
    } finally {
      setAiLoading(false);
    }
  };

  const getBannerClass = () => {
    if (isFyClosed) return 'bg-slate-900/20 border-slate-600/40 text-slate-300';
    if (fyDaysLeft < 7) return 'bg-red-900/20 border-red-500/50 text-red-400';
    if (fyDaysLeft < 30) return 'bg-red-900/30 border-red-500/50 text-red-300';
    if (fyDaysLeft < 60) return 'bg-yellow-900/30 border-yellow-600/50 text-yellow-300';
    return 'bg-blue-900/20 border-blue-500/30 text-blue-300';
  };

  const ltcgExemptionRemaining = 125000 - computedTax.ltcgExemptionUsed;

  return (
    <div className="space-y-4 animate-fade-in">
      {/* Urgency Banner */}
      <div className={`border rounded-lg p-4 flex items-start gap-3 ${getBannerClass()}`}>
        <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
        <div>
          <p className="font-semibold text-sm">
            {isFyClosed && `FY ${selectedFY} has already ended.`}
            {!isFyClosed && fyDaysLeft < 7 && `URGENT: ${fyDaysLeft} ${dayWord} left before FY ${selectedFY} closes!`}
            {!isFyClosed && fyDaysLeft >= 7 && fyDaysLeft < 30 && `${fyDaysLeft} ${dayWord} left in FY ${selectedFY} — Harvest before March 31st`}
            {!isFyClosed && fyDaysLeft >= 30 && fyDaysLeft < 60 && `${fyDaysLeft} ${dayWord} left in FY ${selectedFY}`}
            {!isFyClosed && fyDaysLeft >= 60 && `${fyDaysLeft} ${dayWord} until FY ${selectedFY} end`}
          </p>
          <p className="text-xs opacity-75 mt-1">Potential tax saving: ₹{formatIndian(stats.netSaving)}</p>
        </div>
      </div>

      {/* Main Content */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {/* LEFT PANEL */}
        <div className="space-y-4">
          <Card className="p-6 bg-slate-900/50 border-slate-800 space-y-5">
            <h3 className="font-semibold text-sm">Your Tax Situation</h3>

            <div className="space-y-3">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">STCG Gains (Realized)</span>
                <span className="font-mono font-semibold">₹{formatIndian(computedTax.stcgGains)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">LTCG Gains (Realized)</span>
                <span className="font-mono font-semibold">₹{formatIndian(computedTax.ltcgGains)}</span>
              </div>
              <div className="flex justify-between text-sm font-semibold pt-2 border-t border-border">
                <span>Current Tax Liability</span>
                <span className="text-red-400">₹{formatIndian(computedTax.totalTaxLiability)}</span>
              </div>
            </div>

            {/* Harvest Strategy Info */}
            <div className="bg-slate-800/50 rounded-lg p-3 space-y-2 text-xs border-l-2 border-blue-500">
              <div className="font-semibold text-blue-300 inline-flex items-center gap-1.5">
                <Lightbulb className="w-3.5 h-3.5" />
                India's Offset Rules:
              </div>
              <div className="space-y-1 text-muted-foreground">
                <div className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-blue-300" />
                  <span><span className="text-blue-300">STCL</span>: Offsets STCG & LTCG</span>
                </div>
                <div className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-green-300" />
                  <span><span className="text-green-300">LTCL</span>: Offsets LTCG only</span>
                </div>
              </div>
            </div>

            {/* Harvest Targets */}
            <div className="space-y-3">
              <div>
                <h4 className="text-xs font-semibold text-amber-300 mb-2">Priority 1: Offset STCG Gains</h4>
                <p className="text-xs text-muted-foreground mb-2">Need ₹{formatIndian(Math.max(0, computedTax.stcgGains - computedTax.stcgLosses))} STCL</p>
                <div className="w-full h-2 bg-slate-700 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-amber-500 to-orange-400 transition-all duration-300"
                    style={{ width: `${Math.min(100, (stats.totalHarvested / Math.max(1, computedTax.stcgGains - computedTax.stcgLosses)) * 100)}%` }}
                  />
                </div>
              </div>

              {Math.max(0, (computedTax.ltcgGains - computedTax.ltcgLosses) - LTCG_EXEMPTION) > 0 && (
                <div>
                  <h4 className="text-xs font-semibold text-green-300 mb-2">Priority 2: Offset LTCG Gains (After ₹1,25,000 Exemption)</h4>
                  <p className="text-xs text-muted-foreground mb-2">Need ₹{formatIndian(Math.max(0, (computedTax.ltcgGains - computedTax.ltcgLosses) - LTCG_EXEMPTION))} LTCL</p>
                  <div className="w-full h-2 bg-slate-700 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-green-500 to-emerald-400 transition-all duration-300"
                      style={{ width: '0%' }}
                    />
                  </div>
                </div>
              )}
            </div>

            {/* LTCG Exemption */}
            <div className={`border rounded-lg p-3 space-y-2 ${
              ltcgExemptionRemaining >= computedTax.ltcgGains 
                ? 'bg-green-900/20 border-green-600/30' 
                : 'bg-emerald-900/20 border-emerald-600/30'
            }`}>
              <div className={`text-xs font-medium ${
                ltcgExemptionRemaining >= computedTax.ltcgGains 
                  ? 'text-green-300' 
                  : 'text-emerald-300'
              }`}>
                LTCG Exemption Status
              </div>
              <div className="text-sm font-mono">₹{formatIndian(ltcgExemptionRemaining)} remaining</div>
              {ltcgExemptionRemaining >= computedTax.ltcgGains ? (
                <p className="text-xs text-green-300 font-semibold inline-flex items-start gap-1.5">
                  <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" />
                  <span>Your LTCG gains (₹{formatIndian(computedTax.ltcgGains)}) are fully covered by exemption — No need to harvest LTCL yet!</span>
                </p>
              ) : (
                <p className="text-xs text-muted-foreground inline-flex items-start gap-1.5">
                  <MapPin className="w-4 h-4 mt-0.5 shrink-0" />
                  <span>Only ₹{formatIndian(Math.max(0, computedTax.ltcgGains - ltcgExemptionRemaining))} of LTCG gains need offset</span>
                </p>
              )}
            </div>
          </Card>

          {/* Auto Recommend Button */}
          <Button
            onClick={handleAutoRecommend}
            disabled={isAnalyzing}
            className="w-full bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 text-white font-semibold py-6"
          >
            {isAnalyzing ? (
              <>
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent mr-2" />
                {analyzeMessages[analyzeStep]}
              </>
            ) : (
              <>
                <Zap className="w-4 h-4 mr-2" />
                Auto Select Optimal Harvest
              </>
            )}
          </Button>

          {/* AI Insights Button */}
          <Button
            onClick={handleAiInsights}
            className="w-full bg-gradient-to-r from-violet-600 to-purple-600 hover:from-violet-700 hover:to-purple-700 text-white font-semibold py-6 gap-2"
          >
            <Bot className="w-4 h-4" />
            AI Insights
          </Button>
        </div>

        {/* CENTER PANEL */}
        <div className="lg:col-span-1 space-y-4">
          {/* Controls */}
          <div className="space-y-3">
            <Select value={sortBy} onValueChange={(v) => setSortBy(v as any)}>
              <SelectTrigger className="h-9 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="priority">Sort: Priority</SelectItem>
                <SelectItem value="loss">Sort: Loss Amount</SelectItem>
                <SelectItem value="saving">Sort: Tax Saving</SelectItem>
                <SelectItem value="name">Sort: Stock Name</SelectItem>
              </SelectContent>
            </Select>

            <Tabs defaultValue="loss" value={filter} onValueChange={(v) => setFilter(v as any)} className="w-full">
              <TabsList className="grid w-full grid-cols-2 h-auto">
                <TabsTrigger value="loss" className="text-xs">Losses</TabsTrigger>
                <TabsTrigger value="gain" className="text-xs">Gains</TabsTrigger>
              </TabsList>
            </Tabs>
          </div>

          {/* Stock Cards */}
          <div className="space-y-3 max-h-[calc(100vh-400px)] overflow-y-auto pr-2">
            {filteredHoldings.map((holding) => {
              const selected = selections[holding.symbol] || 0;
              const taxSavingForSelected = (Math.abs((holding.unrealizedPnL / holding.quantity) * selected)) * 
                (holding.category === 'STCG' ? STCG_TAX_RATE : LTCG_TAX_RATE);

              return (
                <Card
                  key={holding.symbol}
                  className={`p-4 bg-slate-900/50 border-slate-800 space-y-3 transition-all ${
                    selected > 0 ? 'border-emerald-600/50 bg-emerald-900/10' : ''
                  }`}
                >
                  {/* Header */}
                  <div className="flex justify-between items-start">
                    <div>
                      <h4 className="font-semibold text-sm">{holding.symbol}</h4>
                      <div className="flex gap-2 mt-1 flex-wrap">
                        <span className="text-xs bg-slate-800 px-2 py-1 rounded">{'NSE'}</span>
                        <span className={`text-xs px-2 py-1 rounded font-semibold ${
                          holding.category === 'LTCG' 
                            ? 'bg-green-500/30 text-green-300 border border-green-500/30' 
                            : 'bg-amber-500/30 text-amber-300 border border-amber-500/30'
                        }`}>
                          {holding.category === 'LTCG' ? 'LTCL' : 'STCL'}
                        </span>
                        <span className="text-xs px-2 py-1 rounded bg-slate-800 text-slate-300">{holding.priority?.label}</span>
                      </div>
                    </div>
                  </div>

                  {/* Holdings Info */}
                  <div className="grid grid-cols-3 gap-2 text-xs border-t border-border pt-3">
                    <div>
                      <div className="text-muted-foreground">Qty</div>
                      <div className="font-mono font-semibold">{holding.quantity}</div>
                    </div>
                    <div>
                      <div className="text-muted-foreground">Avg Price</div>
                      <div className="font-mono font-semibold">₹{holding.avgBuyPrice?.toFixed(1) || '0'}</div>
                    </div>
                    <div>
                      <div className="text-muted-foreground">CMP</div>
                      <div className="font-mono font-semibold">₹{holding.currentPrice.toFixed(1)}</div>
                    </div>
                  </div>

                  {/* P&L */}
                  <div className="text-sm">
                    <div className="text-muted-foreground mb-1">Unrealized Loss</div>
                    <div className="font-mono font-semibold text-red-400">-₹{formatIndian(Math.abs(holding.unrealizedPnL))}</div>
                  </div>

                  {/* Tax Impact */}
                  {holding.category === 'STCG' ? (
                    <div className="bg-slate-800/50 rounded p-3 space-y-2 text-xs">
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Tax Saving (Full)</span>
                        <span className="text-green-400 font-semibold">+₹{formatIndian(holding.taxSaving)}</span>
                      </div>
                    </div>
                  ) : (
                    <div className="bg-slate-800/50 rounded p-3 space-y-2 text-xs">
                      <div className="text-muted-foreground text-xs">
                        Tax saving applies only if LTCG gains exceed ₹1,25,000 exemption
                      </div>
                    </div>
                  )}


                  {/* Slider - Disabled for LTCL */}
                  <div className="space-y-2 border-t border-border pt-3">
                    <div className="flex justify-between items-center text-xs">
                      <span className="text-muted-foreground">Qty to Harvest</span>
                      <span className="font-semibold">{selected} / {holding.quantity}</span>
                      {holding.category === 'LTCG' && (
                        <span
                          className="text-red-400 text-xs font-semibold cursor-help" 
                          title="LTCL (Long-Term Capital Loss) can only offset LTCG gains beyond the ₹1,25,000 exemption. It cannot reduce STCG tax."
                        >
                          <span className="inline-flex items-center gap-1">
                            <Info className="w-3 h-3" />
                            LTCL restricted
                          </span>
                        </span>
                      )}
                    </div>
                    
                    {holding.category === 'LTCG' ? (
                      <div className="p-3 bg-red-900/20 border border-red-600/30 rounded text-xs text-red-300 space-y-1">
                        <p className="font-semibold inline-flex items-center gap-1.5">
                          <XCircle className="w-4 h-4" />
                          Cannot harvest yet
                        </p>
                        <p>LTCL can only offset LTCG gains that exceed the ₹1,25,000 exemption limit.</p>
                        <p>Harvest STCL first to reduce STCG tax.</p>
                      </div>
                    ) : (
                      <>
                        <Slider
                          value={[selected]}
                          onValueChange={(v) => setSelections({ ...selections, [holding.symbol]: v[0] })}
                          max={holding.quantity}
                          step={1}
                          className="w-full"
                        />
                        {selected > 0 && (
                          <div className="text-xs text-emerald-400 font-mono">
                            Loss: ₹{formatIndian(Math.abs((holding.unrealizedPnL / holding.quantity) * selected))} | Tax: ₹{formatIndian(taxSavingForSelected)}
                          </div>
                        )}
                      </>
                    )}
                  </div>

                  {/* Action Buttons - Disabled for LTCL */}
                  <div className="flex gap-2 pt-2 border-t border-border">
                    <Button
                      size="sm"
                      variant="outline"
                      className="flex-1 text-xs h-8"
                      onClick={() => setSelections({ ...selections, [holding.symbol]: holding.quantity })}
                      disabled={holding.category === 'LTCG'}
                    >
                      All
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      className="flex-1 text-xs h-8"
                      onClick={() => setSelections({ ...selections, [holding.symbol]: 0 })}
                      disabled={holding.category === 'LTCG'}
                    >
                      Clear
                    </Button>
                  </div>

                  {/* Rebuy Info */}
                  {selected > 0 && (
                    <div className="text-xs text-muted-foreground bg-slate-800/30 rounded p-2 inline-flex items-center gap-1.5">
                      <CalendarDays className="w-3.5 h-3.5" />
                      Safe to rebuy: {new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toLocaleDateString('en-IN')}
                    </div>
                  )}
                </Card>
              );
            })}
          </div>
        </div>

        {/* RIGHT PANEL */}
        <div className="space-y-4">
          <Card className="p-6 bg-slate-900/50 border-slate-800 space-y-5">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-sm">Live Tax Impact</h3>
              <div className="text-xs bg-slate-800/50 px-2 py-1 rounded text-muted-foreground inline-flex items-center gap-1" title="STCL offsets STCG first, then remaining STCL offsets LTCG. LTCL offsets LTCG only.">
                <ClipboardList className="w-3 h-3" />
                India Rules
              </div>
            </div>

            {/* Before/After */}
            <div className="space-y-4">
              <div>
                <div className="text-xs text-muted-foreground uppercase font-semibold mb-2">Before Harvest</div>
                <div className="space-y-1 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">STCG Tax</span>
                    <span className="font-mono">₹{formatIndian(computedTax.stcgTax)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">LTCG Tax</span>
                    <span className="font-mono">₹{formatIndian(computedTax.ltcgTax)}</span>
                  </div>
                  <div className="flex justify-between font-semibold pt-1 border-t border-border">
                    <span>Total</span>
                    <span className="text-red-400">₹{formatIndian(computedTax.totalTaxLiability)}</span>
                  </div>
                </div>
              </div>

              <hr className="border-border/30" />

              <div>
                <div className="text-xs text-muted-foreground uppercase font-semibold mb-2">After Harvest</div>
                <div className="space-y-1 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">STCG Tax</span>
                    <span className="font-mono">
                      ₹{formatIndian(stats.stcgTaxAfter)}
                      {stats.stcgTaxAfter < computedTax.stcgTax && (
                        <span className="text-green-400 ml-2">↓</span>
                      )}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">LTCG Tax</span>
                    <span className="font-mono">₹{formatIndian(stats.ltcgTaxAfter)}</span>
                  </div>
                  <div className="flex justify-between font-semibold pt-1 border-t border-border">
                    <span>Total</span>
                    <span className="text-orange-400">₹{formatIndian(stats.stcgTaxAfter + stats.ltcgTaxAfter)}</span>
                  </div>
                </div>
              </div>

              <div className="bg-green-900/30 border border-green-600/30 rounded-lg p-4">
                <div className="text-xs text-green-300 uppercase font-semibold mb-1">You Save</div>
                <div className="text-3xl font-bold text-green-400 font-mono">
                  ₹{formatIndian(computedTax.totalTaxLiability - (stats.stcgTaxAfter + stats.ltcgTaxAfter))}
                </div>
                <div className="text-xs text-green-300 mt-2 inline-flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" />
                  Tax reduction
                </div>
              </div>
            </div>

            {/* Harvest Summary */}
            <div className="bg-slate-800/50 rounded-lg p-4 space-y-3 text-sm">
              <div className="flex justify-between text-muted-foreground text-xs uppercase font-semibold mb-2">Summary</div>
              
              {/* Breakdown by loss type */}
              <div className="space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">STCL (Short-term losses)</span>
                  <span className="font-mono text-amber-400">
                    {Object.entries(selections).reduce((sum, [symbol, qty]) => {
                      if (qty > 0) {
                        const h = holdings.find(h => h.symbol === symbol);
                        if (h?.category === 'STCG') return sum + Math.abs((h.unrealizedPnL / h.quantity) * qty);
                      }
                      return sum;
                    }, 0) > 0 ? '₹' + formatIndian(Object.entries(selections).reduce((sum, [symbol, qty]) => {
                      if (qty > 0) {
                        const h = holdings.find(h => h.symbol === symbol);
                        if (h?.category === 'STCG') return sum + Math.abs((h.unrealizedPnL / h.quantity) * qty);
                      }
                      return sum;
                    }, 0)) : '-'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">LTCL (Long-term losses)</span>
                  <span className="font-mono text-green-400">
                    {Object.entries(selections).reduce((sum, [symbol, qty]) => {
                      if (qty > 0) {
                        const h = holdings.find(h => h.symbol === symbol);
                        if (h?.category === 'LTCG') return sum + Math.abs((h.unrealizedPnL / h.quantity) * qty);
                      }
                      return sum;
                    }, 0) > 0 ? '₹' + formatIndian(Object.entries(selections).reduce((sum, [symbol, qty]) => {
                      if (qty > 0) {
                        const h = holdings.find(h => h.symbol === symbol);
                        if (h?.category === 'LTCG') return sum + Math.abs((h.unrealizedPnL / h.quantity) * qty);
                      }
                      return sum;
                    }, 0)) : '-'}
                  </span>
                </div>
              </div>

              <hr className="border-border/30" />

              <div className="flex justify-between">
                <span className="text-muted-foreground">Total Brokerage</span>
                <span className="font-mono text-red-400">-₹{formatIndian(stats.totalBrokerage)}</span>
              </div>
              <div className="flex justify-between font-semibold pt-2 border-t border-border">
                <span>Net Saving</span>
                <span className="font-mono text-green-400">₹{formatIndian(stats.netSaving)}</span>
              </div>
              {stats.carryForwardCreated > 0 && (
                <div className="text-xs text-muted-foreground pt-1 bg-slate-900/50 p-2 rounded">
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5" />
                    <span><span className="text-yellow-300">LTCL Carry Forward:</span> ₹{formatIndian(stats.carryForwardCreated)} (for next 8 FY)</span>
                  </span>
                </div>
              )}
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>Stocks Selected</span>
                <span className="font-mono">{stats.selectedStocks}</span>
              </div>
            </div>

            {/* Actions */}
            <div className="pt-2 border-t border-border">
              <Button
                className="w-full bg-primary hover:bg-primary/90 text-sm"
                onClick={handleDownloadPdf}
                disabled={pdfLoading || harvestRows.length === 0}
              >
                {pdfLoading ? (
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent mr-2" />
                ) : (
                  <Download className="w-4 h-4 mr-2" />
                )}
                {pdfLoading ? 'Generating PDF...' : 'Download Harvest Plan PDF'}
              </Button>
            </div>
          </Card>

          {/* Gain vs Loss Visualizer */}
          {stats.totalHarvested > 0 && (
            <Card className="p-4 bg-slate-900/50 border-slate-800">
              <div className="text-xs text-muted-foreground uppercase font-semibold mb-3">Gain Offset Breakdown</div>
              <div className="h-32">
                <Chart
                  type="bar"
                  series={[
                    {
                      name: 'STCG Gains',
                      data: [Math.min(computedTax.stcgGains, stats.totalHarvested)],
                    },
                    {
                      name: 'Losses Offsetting',
                      data: [Math.min(computedTax.stcgGains, stats.totalHarvested)],
                    },
                  ]}
                  options={{
                    theme: { mode: 'dark' },
                    chart: { toolbar: { show: false }, background: 'transparent' },
                    xaxis: { categories: ['Tax Offset'] },
                    plotOptions: { bar: { horizontal: true, borderRadius: 4 } },
                    colors: ['#ef4444', '#10b981'],
                    legend: { position: 'bottom', labels: { colors: '#94a3b8' } },
                    tooltip: { theme: 'dark' },
                  } as any}
                  height="100%"
                />
              </div>
            </Card>
          )}
        </div>
      </div>

      <HarvestOptimalModal
        open={showOptimalModal}
        loading={isAnalyzing}
        result={optimalResult}
        onApply={handleApplyPlan}
        onCustomize={handleCustomizePlan}
        onClose={() => setShowOptimalModal(false)}
      />

      <AiInsightsModal
        open={showAiModal}
        onClose={() => setShowAiModal(false)}
        data={aiResult}
        loading={aiLoading}
        error={aiError}
        onApplyPlan={() => {
          if (optimalResult) handleApplyPlan(optimalResult);
          setShowAiModal(false);
        }}
        onRegenerate={handleAiRegenerate}
        hasHarvestPlan={!!optimalResult && !optimalResult.noPositionsQualify}
      />
    </div>
  );
}
