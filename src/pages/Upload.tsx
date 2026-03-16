import { useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check, ChevronDown, TrendingUp, FileSpreadsheet, FileText, Lock, Lightbulb, BarChart3, AlertTriangle, X } from 'lucide-react';
import { parseBrokerPnL, parseBrokerHoldings, buildBrokerTradesAndHoldings } from '@/lib/brokerParser';
import { useStore, BrokerDataEntry } from '@/store/useStore';
import { useSimulationStore } from '@/store/simulationStore';
import { generateMockTrades, generateMockHoldings, generateMockCarryForwardLosses, generateMockOtherIncome, generateMockAdvanceTaxPaid } from '@/lib/mockData';
import { PnLSummary, Holding } from '@/lib/types';
import { BrokerType, BROKERS, BrokerInfo } from '@/lib/brokerTypes';
import { Input } from '@/components/ui/input';

interface BrokerUploadState {
  broker: BrokerType;
  pnlFile: File | null;
  pnlFileName: string;
  pnlDone: boolean;
  pnlUploading: boolean;
  pnlData: PnLSummary | null;
  holdingsFile: File | null;
  holdingsFileName: string;
  holdingsDone: boolean;
  holdingsUploading: boolean;
  holdingsData: { holdings: Holding[]; totalInvestment: number; totalCurrentValue: number; totalPnL: number } | null;
  needsPassword: boolean;
  pendingFile: File | null;
  password: string;
  error: string;
}

function createEmptyBrokerState(broker: BrokerType): BrokerUploadState {
  return {
    broker,
    pnlFile: null, pnlFileName: '', pnlDone: false, pnlUploading: false, pnlData: null,
    holdingsFile: null, holdingsFileName: '', holdingsDone: false, holdingsUploading: false, holdingsData: null,
    needsPassword: false, pendingFile: null, password: '', error: '',
  };
}

type UploadStep = 'brokers' | 'review';

export default function UploadPage() {
  const navigate = useNavigate();
  const { loadData, setCarryForwardLosses, setBrokerData } = useStore();

  const [step, setStep] = useState<UploadStep>('brokers');
  const [brokerStates, setBrokerStates] = useState<BrokerUploadState[]>([
    createEmptyBrokerState('angelone'),
    createEmptyBrokerState('kite'),
    createEmptyBrokerState('upstox'),
  ]);
  const [validationModal, setValidationModal] = useState<{
    open: boolean;
    items: Array<{ index: number; brokerName: string; missing: 'pnl' | 'holdings' }>;
  }>({ open: false, items: [] });
  const [fy, setFy] = useState('2024-25');
  const [showCF, setShowCF] = useState(false);
  const [showHelp, setShowHelp] = useState<string | null>(null);
  const [cfLosses, setCfLosses] = useState<Record<string, Record<string, number>>>({
    '2021-22': { stcl: 0, ltcl: 0, spec: 0, nonspec: 0 },
    '2022-23': { stcl: 0, ltcl: 0, spec: 0, nonspec: 0 },
    '2023-24': { stcl: 0, ltcl: 0, spec: 0, nonspec: 0 },
  });

  const updateBrokerState = useCallback((index: number, patch: Partial<BrokerUploadState>) => {
    setBrokerStates(prev => prev.map((s, i) => i === index ? { ...s, ...patch } : s));
  }, []);

  const clearPnlFile = useCallback((index: number) => {
    setBrokerStates(prev => prev.map((s, i) => i === index
      ? { ...s, pnlFile: null, pnlFileName: '', pnlDone: false, pnlData: null, pnlUploading: false, error: '' }
      : s));
  }, []);

  const clearHoldingsFile = useCallback((index: number) => {
    setBrokerStates(prev => prev.map((s, i) => i === index
      ? { ...s, holdingsFile: null, holdingsFileName: '', holdingsDone: false, holdingsData: null, holdingsUploading: false, needsPassword: false, pendingFile: null, error: '' }
      : s));
  }, []);

  const processPnlFile = useCallback(async (index: number, file: File) => {
    const state = brokerStates[index];
    updateBrokerState(index, { pnlFileName: file.name, pnlUploading: true, error: '' });
    try {
      const pnl = await parseBrokerPnL(file, state.broker);
      if (pnl.deliveryTrades.length === 0 && pnl.intradayTrades.length === 0 && pnl.derivativeTrades.length === 0) {
        updateBrokerState(index, { error: `No trades found. Make sure it's a ${BROKERS[state.broker].name} Tax P&L file.`, pnlUploading: false });
        return;
      }
      // Auto-detect FY
      if (pnl.financialYear) {
        const m = pnl.financialYear.match(/(\d{4})-(\d{4})/);
        if (m) setFy(`${m[1]}-${m[2].slice(-2)}`);
      }
      updateBrokerState(index, { pnlData: pnl, pnlFile: file, pnlUploading: false, pnlDone: true });
    } catch (e) {
      console.error('P&L parse error:', e);
      updateBrokerState(index, { error: `Failed to parse file. Ensure it's from ${BROKERS[state.broker].name}.`, pnlUploading: false });
    }
  }, [brokerStates, updateBrokerState]);

  const processHoldingsFile = useCallback(async (index: number, file: File, password?: string) => {
    const state = brokerStates[index];
    updateBrokerState(index, { holdingsFileName: file.name, holdingsUploading: true, error: '', needsPassword: false });
    try {
      const result = await parseBrokerHoldings(file, state.broker, password);
      if (result.holdings.length === 0) {
        updateBrokerState(index, { error: `No holdings found. Ensure it's a ${BROKERS[state.broker].name} holdings file.`, holdingsUploading: false });
        return;
      }
      updateBrokerState(index, { holdingsData: result, holdingsFile: file, holdingsUploading: false, holdingsDone: true, pendingFile: null, password: '' });
    } catch (e: any) {
      if (e.message === 'PASSWORD_REQUIRED') {
        updateBrokerState(index, { holdingsUploading: false, needsPassword: true, pendingFile: file, error: '' });
        return;
      }
      console.error('Holdings parse error:', e);
      updateBrokerState(index, { error: `Failed to parse holdings file.`, holdingsUploading: false });
    }
  }, [brokerStates, updateBrokerState]);

  const hasAnyData = brokerStates.some(s => s.pnlDone);

  const handleContinue = () => {
    if (step === 'brokers') {
      const incomplete = brokerStates
        .map((s, i) => {
          if (s.pnlDone && !s.holdingsDone)
            return { index: i, brokerName: BROKERS[s.broker].name, missing: 'holdings' as const };
          if (!s.pnlDone && s.holdingsDone)
            return { index: i, brokerName: BROKERS[s.broker].name, missing: 'pnl' as const };
          return null;
        })
        .filter(Boolean) as Array<{ index: number; brokerName: string; missing: 'pnl' | 'holdings' }>;
      if (incomplete.length > 0) {
        setValidationModal({ open: true, items: incomplete });
        return;
      }
      if (hasAnyData) setStep('review');
      return;
    }
    if (step === 'review') finalizeDashboard();
  };

  const finalizeDashboard = () => {
    const allBrokerResults: BrokerDataEntry[] = [];

    for (const state of brokerStates) {
      if (!state.pnlData) continue;
      const portfolioHoldings = state.holdingsData?.holdings || [];
      const { trades, holdings } = buildBrokerTradesAndHoldings(state.pnlData, portfolioHoldings);

      const entry: BrokerDataEntry = {
        broker: state.broker,
        pnl: state.pnlData,
        holdings,
        trades,
        pnlFileName: state.pnlFileName,
        holdingsFileName: state.holdingsFileName,
      };

      allBrokerResults.push(entry);
      setBrokerData(state.broker, entry);
    }

    if (allBrokerResults.length === 0) return;

    // Aggregate all broker data
    const allTrades = allBrokerResults.flatMap(b => b.trades);
    const allHoldings = allBrokerResults.flatMap(b => b.holdings);

    // Build merged PnL
    let cfData: any[] = [];
    if (showCF) {
      cfData = Object.entries(cfLosses).map(([fyYear, vals]) => ({
        fy: fyYear,
        stcl: vals.stcl,
        ltcl: vals.ltcl,
        speculativeLoss: vals.spec,
        nonSpeculativeLoss: vals.nonspec,
        expiryFY: `${parseInt('20' + fyYear.split('-')[0].slice(-2)) + 8}-${parseInt(fyYear.split('-')[1]) + 8}`,
      })).filter(l => l.stcl + l.ltcl + l.speculativeLoss + l.nonSpeculativeLoss > 0);
    }

    useStore.getState().setSelectedFY(fy);
    // Set merged PnL summary
    const mergedPnl: PnLSummary = {
      totalGrossPnl: allBrokerResults.reduce((s, b) => s + (b.pnl?.totalGrossPnl || 0), 0),
      totalNetPnl: allBrokerResults.reduce((s, b) => s + (b.pnl?.totalNetPnl || 0), 0),
      intradayNetPnl: allBrokerResults.reduce((s, b) => s + (b.pnl?.intradayNetPnl || 0), 0),
      shortTermNetPnl: allBrokerResults.reduce((s, b) => s + (b.pnl?.shortTermNetPnl || 0), 0),
      longTermNetPnl: allBrokerResults.reduce((s, b) => s + (b.pnl?.longTermNetPnl || 0), 0),
      totalBrokerage: allBrokerResults.reduce((s, b) => s + (b.pnl?.totalBrokerage || 0), 0),
      totalSTT: allBrokerResults.reduce((s, b) => s + (b.pnl?.totalSTT || 0), 0),
      deliveryTrades: allBrokerResults.flatMap(b => b.pnl?.deliveryTrades || []),
      intradayTrades: allBrokerResults.flatMap(b => b.pnl?.intradayTrades || []),
      derivativeTrades: allBrokerResults.flatMap(b => b.pnl?.derivativeTrades || []),
      derivativeNetPnl: allBrokerResults.reduce((s, b) => s + (b.pnl?.derivativeNetPnl || 0), 0),
      openHoldings: allHoldings,
    };
    useStore.getState().setPnlSummary(mergedPnl);
    loadData(allTrades, allHoldings, cfData);
    useStore.getState().setIsDemoData(false);
    if (cfData.length > 0) setCarryForwardLosses(cfData);
    navigate('/dashboard/overview');
  };

  const handleDemo = () => {
    useStore.getState().setSelectedFY('2024-25');
    loadData(generateMockTrades(), generateMockHoldings(), generateMockCarryForwardLosses());
    useStore.getState().setIsDemoData(true);
    const { totalTaxLiability } = useStore.getState().computedTax;
    const sim = useSimulationStore.getState();
    sim.clearSimulatedTrades();
    sim.setOtherIncome(generateMockOtherIncome());
    sim.setAdvanceTaxPaid(generateMockAdvanceTaxPaid(totalTaxLiability));
    sim.setTaxBudget(Math.round(totalTaxLiability * 1.2));
    navigate('/dashboard/overview');
  };

  return (
    <div className="flex flex-col min-h-screen bg-background grid-bg">
      {/* Header */}
      <div className="flex items-center gap-2 px-6 py-4">
        <TrendingUp className="w-5 h-5 text-primary" />
        <span className="font-bold text-foreground">StockTax Pro</span>
      </div>

      <div className="flex items-center justify-center flex-1 px-6 py-8">
        <div className="w-full max-w-3xl space-y-6">
          {/* Progress Steps */}
          <div className="flex items-center justify-center gap-2">
            <StepPill number={1} label="Upload Files" active={step === 'brokers'} done={step === 'review'} />
            <div className="w-8 h-px bg-border" />
            <StepPill number={2} label="Review & Go" active={step === 'review'} done={false} />
          </div>

          {/* Step 1: Multi-broker upload */}
          {step === 'brokers' && (
            <>
              <div className="space-y-2 text-center">
                <h1 className="text-3xl font-bold text-foreground">Upload your broker files</h1>
                <p className="text-muted-foreground">Add Tax P&L and Portfolio files from one or more brokers. Same PAN, multiple brokers? Add them all!</p>
              </div>

              {brokerStates.map((state, index) => (
                <BrokerUploadCard
                  key={`${state.broker}-${index}`}
                  state={state}
                  index={index}
                  onPnlFile={(f) => processPnlFile(index, f)}
                  onHoldingsFile={(f) => processHoldingsFile(index, f)}
                  onClearPnl={() => clearPnlFile(index)}
                  onClearHoldings={() => clearHoldingsFile(index)}
                  onPasswordSubmit={(pwd) => {
                    if (state.pendingFile) processHoldingsFile(index, state.pendingFile, pwd);
                  }}
                  onPasswordChange={(pwd) => updateBrokerState(index, { password: pwd })}
                  onCancelPassword={() => updateBrokerState(index, { needsPassword: false, pendingFile: null, password: '', holdingsFileName: '' })}
                  showHelp={showHelp}
                  setShowHelp={setShowHelp}
                />
              ))}
            </>
          )}

          {/* Step 2: Review */}
          {step === 'review' && (
            <>
              <div className="space-y-2 text-center">
                <h1 className="text-3xl font-bold text-foreground">Almost there!</h1>
                <p className="text-muted-foreground">Review your data and configure financial year before viewing the dashboard.</p>
              </div>

              <div className="p-4 space-y-3 card-finance">
                <h3 className="text-xs font-medium tracking-wider uppercase text-muted-foreground">Loaded Data</h3>
                {brokerStates.filter(s => s.pnlDone).map((state, i) => {
                  const info = BROKERS[state.broker];
                  const tradeCount = state.pnlData
                    ? state.pnlData.deliveryTrades.length + state.pnlData.intradayTrades.length + state.pnlData.derivativeTrades.length
                    : 0;
                  return (
                    <div key={i} className="flex items-center gap-3 p-3 border rounded-lg bg-primary/5 border-primary/10">
                      <div className="w-2 h-8 rounded-full" style={{ backgroundColor: info.color }} />
                      <div className="flex-1">
                        <p className="text-sm font-medium text-foreground">{info.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {tradeCount} trades • {state.holdingsData?.holdings.length ?? 0} holdings
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-mono text-sm text-foreground">₹{state.pnlData?.totalNetPnl?.toLocaleString('en-IN') ?? 0}</p>
                        <p className="text-[10px] text-muted-foreground">Net P&L</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}

          {/* Demo link */}
          <div className="flex items-center gap-4 text-sm text-muted-foreground">
            <div className="flex-1 h-px bg-border" />
            <span>OR</span>
            <div className="flex-1 h-px bg-border" />
          </div>
          <button onClick={handleDemo} className="w-full text-sm text-center text-primary hover:underline">
            Try with Demo Data →
          </button>

          {/* FY + CF (review step) */}
          {step === 'review' && (
            <>
              <div className="flex items-center justify-between p-4 card-finance">
                <span className="text-sm text-muted-foreground">Financial Year</span>
                <select
                  value={fy}
                  onChange={(e) => setFy(e.target.value)}
                  className="bg-muted border border-border rounded-lg px-3 py-1.5 text-sm text-foreground"
                >
                  <option value="2022-23">2022-23</option>
                  <option value="2023-24">2023-24</option>
                  <option value="2024-25">2024-25</option>
                  <option value="2025-26">2025-26</option>
                  <option value="2026-27">2026-27</option>
                </select>
              </div>

              <div className="p-4 space-y-4 card-finance">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-foreground">Carry forward losses from previous years?</span>
                  <button
                    onClick={() => setShowCF(!showCF)}
                    className={`w-11 h-6 rounded-full transition-colors ${showCF ? 'bg-primary' : 'bg-muted'} relative`}
                  >
                    <span className={`absolute top-0.5 w-5 h-5 rounded-full bg-foreground transition-transform ${showCF ? 'left-[22px]' : 'left-0.5'}`} />
                  </button>
                </div>
                {showCF && (
                  <div className="space-y-3 animate-fade-in">
                    {Object.entries(cfLosses).map(([fyYear, vals]) => (
                      <div key={fyYear} className="space-y-2">
                        <span className="text-xs font-medium text-muted-foreground">FY {fyYear}</span>
                        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                          {(['stcl', 'ltcl', 'spec', 'nonspec'] as const).map(key => (
                            <div key={key}>
                              <label className="text-[10px] text-muted-foreground uppercase">{key === 'spec' ? 'Speculative' : key === 'nonspec' ? 'Non-Spec' : key.toUpperCase()}</label>
                              <input
                                type="number"
                                value={vals[key] || ''}
                                onChange={e => setCfLosses(prev => ({
                                  ...prev,
                                  [fyYear]: { ...prev[fyYear], [key]: parseFloat(e.target.value) || 0 }
                                }))}
                                className="w-full px-2 py-1 font-mono text-xs border rounded bg-muted border-border text-foreground"
                                placeholder="0"
                              />
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}

          {/* CTA */}
          <div className="flex gap-3">
            {step === 'review' && (
              <button
                onClick={() => setStep('brokers')}
                className="px-6 py-3.5 rounded-xl font-semibold text-sm border border-border text-muted-foreground hover:bg-muted transition-colors"
              >
                ← Back
              </button>
            )}
            <button
              onClick={handleContinue}
              disabled={!hasAnyData}
              className="flex-1 bg-primary text-primary-foreground py-3.5 rounded-xl font-semibold text-base hover:opacity-90 transition-opacity disabled:opacity-30 disabled:cursor-not-allowed"
            >
              {step === 'brokers' ? 'Review & Continue →' : 'Go to Dashboard →'}
            </button>
          </div>
        </div>
      </div>
      {validationModal.open && (
        <ValidationModal
          items={validationModal.items}
          onClose={() => setValidationModal({ open: false, items: [] })}
          onRemoveFile={(index, which) => {
            if (which === 'pnl') clearPnlFile(index);
            else clearHoldingsFile(index);
            setValidationModal({ open: false, items: [] });
          }}
        />
      )}
    </div>
  );
}

// ─── Broker Upload Card ──────────────────────────────────────────────────

function BrokerUploadCard({
  state, index,
  onPnlFile, onHoldingsFile, onClearPnl, onClearHoldings,
  onPasswordSubmit, onPasswordChange, onCancelPassword,
  showHelp, setShowHelp,
}: {
  state: BrokerUploadState;
  index: number;
  onPnlFile: (f: File) => void;
  onHoldingsFile: (f: File) => void;
  onClearPnl: () => void;
  onClearHoldings: () => void;
  onPasswordSubmit: (pwd: string) => void;
  onPasswordChange: (pwd: string) => void;
  onCancelPassword: () => void;
  showHelp: string | null;
  setShowHelp: (id: string | null) => void;
}) {
  const info = BROKERS[state.broker];
  const helpId = `${state.broker}-${index}`;
  const totalTrades = state.pnlData
    ? state.pnlData.deliveryTrades.length + state.pnlData.intradayTrades.length + state.pnlData.derivativeTrades.length
    : 0;

  return (
    <div className="p-5 space-y-4 border rounded-xl border-border bg-card/50">
      {/* Broker header — static name, no dropdown */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-3 h-8 rounded-full" style={{ backgroundColor: info.color }} />
          <span className="text-sm font-semibold text-foreground">{info.name}</span>
        </div>
        {state.pnlDone && (
          <span className="text-[10px] px-2 py-1 rounded-full bg-primary/10 text-primary">
            {totalTrades} trades
          </span>
        )}
      </div>

      {/* File uploads grid */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {/* P&L Upload */}
        <MiniUploadZone
          label={info.pnlLabel}
          accept={info.pnlAccept}
          done={state.pnlDone}
          uploading={state.pnlUploading}
          fileName={state.pnlFileName}
          icon={<FileSpreadsheet className="w-5 h-5 text-primary" />}
          successLabel={`₹${state.pnlData?.totalNetPnl?.toLocaleString('en-IN') ?? 0} net P&L`}
          onFile={onPnlFile}
          onClear={onClearPnl}
        />

        {/* Holdings Upload */}
        {!state.needsPassword ? (
          <MiniUploadZone
            label={info.holdingsLabel}
            accept={info.holdingsAccept}
            done={state.holdingsDone}
            uploading={state.holdingsUploading}
            fileName={state.holdingsFileName}
            icon={<FileText className="w-5 h-5 text-primary" />}
            successLabel={`${state.holdingsData?.holdings.length ?? 0} holdings loaded`}
            onFile={onHoldingsFile}
            onClear={onClearHoldings}
          />
        ) : (
          <div className="p-4 space-y-3 border rounded-lg border-warning/30 bg-warning/5">
            <div className="flex items-center gap-2">
              <Lock className="w-4 h-4 text-warning" />
              <span className="text-xs font-medium text-foreground">Password Required</span>
            </div>
            <div className="flex gap-2">
              <Input
                type="password"
                placeholder="PAN / Client ID"
                value={state.password}
                onChange={(e) => onPasswordChange(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && onPasswordSubmit(state.password)}
                className="flex-1 h-8 text-xs"
                autoFocus
              />
              <button
                onClick={() => onPasswordSubmit(state.password)}
                disabled={!state.password}
                className="px-3 py-1 text-xs rounded-lg bg-primary text-primary-foreground hover:opacity-90 disabled:opacity-30"
              >
                Unlock
              </button>
            </div>
            <button onClick={onCancelPassword} className="text-[10px] text-muted-foreground hover:text-foreground">← Cancel</button>
          </div>
        )}
      </div>

      {/* Error */}
      {state.error && <p className="text-xs text-destructive">{state.error}</p>}

      {/* Help toggle */}
      <button
        onClick={() => setShowHelp(showHelp === helpId ? null : helpId)}
        className="flex items-center gap-1 text-xs text-primary hover:underline"
      >
        How to export from {info.name} <ChevronDown className={`w-3 h-3 transition-transform ${showHelp === helpId ? 'rotate-180' : ''}`} />
      </button>
      {showHelp === helpId && (
        <div className="p-3 space-y-2 text-xs card-finance text-muted-foreground animate-fade-in">
          <p className="font-medium text-foreground flex items-center gap-1.5">
            <BarChart3 className="w-3.5 h-3.5 text-primary" />
            Tax P&L:
          </p>
          {info.pnlHelp.map((step, i) => <p key={i}>{i + 1}. {step}</p>)}
          <p className="font-medium text-foreground flex items-center gap-1.5 mt-2">
            <FileText className="w-3.5 h-3.5 text-primary" />
            Holdings:
          </p>
          {info.holdingsHelp.map((step, i) => <p key={i}>{i + 1}. {step}</p>)}
        </div>
      )}

      {/* Summary if loaded */}
      {state.pnlDone && state.pnlData && (
        <div className="grid grid-cols-3 gap-2 animate-fade-in">
          <SummaryCard label="Delivery" value={state.pnlData.deliveryTrades.length} />
          <SummaryCard label="Intraday" value={state.pnlData.intradayTrades.length} />
          <SummaryCard label="F&O" value={state.pnlData.derivativeTrades.length} />
        </div>
      )}

      {state.holdingsDone && state.holdingsData && state.holdingsData.holdings.filter(h => h.unrealizedPnL < 0).length > 0 && (
        <p className="text-xs text-primary font-medium flex items-center gap-1.5">
          <Lightbulb className="w-3.5 h-3.5" />
          {state.holdingsData.holdings.filter(h => h.unrealizedPnL < 0).length} loss positions — Tax Harvesting opportunities!
        </p>
      )}
    </div>
  );
}

// ─── Mini Upload Zone ────────────────────────────────────────────────────

function MiniUploadZone({
  label, accept, done, uploading, fileName, icon, successLabel, onFile, onClear,
}: {
  label: string;
  accept: string;
  done: boolean;
  uploading: boolean;
  fileName: string;
  icon: React.ReactNode;
  successLabel: string;
  onFile: (f: File) => void;
  onClear?: () => void;
}) {
  const [dragOver, setDragOver] = useState(false);
  const inputId = `upload-${label.replace(/\s/g, '-')}`;

  return (
    <div
      onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
      onDragLeave={() => setDragOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragOver(false);
        const f = e.dataTransfer.files[0];
        if (f) onFile(f);
      }}
      onClick={() => !done && document.getElementById(inputId)?.click()}
      className={`relative p-4 rounded-lg flex flex-col items-center justify-center gap-2 min-h-[100px] cursor-pointer transition-all
        ${dragOver ? 'border-2 border-primary bg-primary/5' :
        done ? 'border border-primary/30 bg-primary/5' :
        'border border-dashed border-primary/20 hover:border-primary/40'}`}
    >
      <input id={inputId} type="file" accept={accept} className="hidden" onChange={(e) => {
        const f = e.target.files?.[0];
        if (f) onFile(f);
      }} />

      {!uploading && !done && (
        <>
          {icon}
          <p className="text-xs text-center text-muted-foreground">{label}</p>
        </>
      )}

      {uploading && (
        <div className="space-y-1 text-center">
          <div className="w-24 h-1.5 rounded-full bg-muted overflow-hidden">
            <div className="h-full bg-primary rounded-full animate-[pulse_1s_ease-in-out_infinite]" style={{ width: '70%' }} />
          </div>
          <p className="text-[10px] text-muted-foreground">Parsing...</p>
        </div>
      )}

      {done && (
        <div className="relative space-y-1 text-center">
          {onClear && (
            <button
              onClick={(e) => { e.stopPropagation(); onClear(); }}
              className="absolute top-0 right-0 flex items-center justify-center w-5 h-5 transition-colors rounded-full bg-muted hover:bg-destructive/20 hover:text-destructive text-muted-foreground"
            >
              <X className="w-3 h-3" />
            </button>
          )}
          <div className="flex items-center justify-center w-6 h-6 mx-auto rounded-full bg-primary/10">
            <Check className="w-3.5 h-3.5 text-primary" />
          </div>
          <p className="text-xs font-medium text-primary">{successLabel}</p>
          <p className="text-[10px] text-muted-foreground truncate max-w-full">{fileName}</p>
        </div>
      )}
    </div>
  );
}

// ─── Validation Modal ────────────────────────────────────────────────────

function ValidationModal({
  items, onClose, onRemoveFile,
}: {
  items: Array<{ index: number; brokerName: string; missing: 'pnl' | 'holdings' }>;
  onClose: () => void;
  onRemoveFile: (index: number, which: 'pnl' | 'holdings') => void;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
      <div className="w-full max-w-md p-6 mx-4 space-y-5 border shadow-2xl bg-card border-border rounded-2xl">
        <div className="flex items-center gap-2">
          <AlertTriangle className="w-5 h-5 text-amber-400" />
          <h2 className="text-base font-bold text-foreground">Incomplete uploads</h2>
        </div>
        <div className="space-y-3">
          {items.map((item) => {
            const existingFile = item.missing === 'holdings' ? 'P&L' : 'Holdings';
            const missingFile = item.missing === 'holdings' ? 'Holdings' : 'P&L';
            return (
              <div key={item.index} className="p-3 space-y-2 border rounded-lg border-amber-500/20 bg-amber-500/5">
                <p className="text-sm font-semibold text-foreground">{item.brokerName}</p>
                <p className="text-xs text-muted-foreground">
                  You uploaded the {existingFile} file but the {missingFile} file is missing.
                </p>
                <button
                  onClick={() => onRemoveFile(item.index, item.missing === 'holdings' ? 'pnl' : 'holdings')}
                  className="text-xs text-destructive hover:underline"
                >
                  Remove {existingFile} file to skip this broker →
                </button>
              </div>
            );
          })}
        </div>
        <p className="text-xs text-muted-foreground">Upload the missing file(s) to proceed, or remove the existing file to skip that broker.</p>
        <button
          onClick={onClose}
          className="w-full py-2.5 rounded-xl text-sm font-semibold bg-primary text-primary-foreground hover:opacity-90 transition-opacity"
        >
          Go back &amp; fix
        </button>
      </div>
    </div>
  );
}

// ─── Shared components ───────────────────────────────────────────────────

function StepPill({ number, label, active, done }: { number: number; label: string; active: boolean; done: boolean }) {
  return (
    <div className={`flex items-center gap-2 px-4 py-1.5 rounded-full text-sm font-medium transition-colors ${
      active ? 'bg-primary/10 text-primary' :
      done ? 'bg-primary/5 text-primary' :
      'bg-muted text-muted-foreground'
    }`}>
      <span className={`w-5 h-5 rounded-full flex items-center justify-center text-xs ${
        done ? 'bg-primary text-primary-foreground' :
        active ? 'bg-primary text-primary-foreground' :
        'bg-muted-foreground/20'
      }`}>
        {done ? <Check className="w-3 h-3" /> : number}
      </span>
      {label}
    </div>
  );
}

function SummaryCard({ label, value, isPositive }: { label: string; value: string | number; isPositive?: boolean }) {
  return (
    <div className="p-2 text-center rounded-lg bg-muted/30">
      <p className="text-[10px] text-muted-foreground uppercase tracking-wider">{label}</p>
      <p className={`text-sm font-mono font-bold ${
        isPositive === undefined ? 'text-foreground' :
        isPositive ? 'text-primary' : 'text-destructive'
      }`}>{value}</p>
    </div>
  );
}
