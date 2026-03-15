import { useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check, ChevronDown, TrendingUp, FileText, FileSpreadsheet, Lock, Lightbulb, BarChart3 } from 'lucide-react';
import { parsePnLFile, pnlToTrades } from '@/lib/pnlParser';
import { parsePortfolioFile, mergePortfolioWithPnlHoldings, PortfolioParseResult } from '@/lib/portfolioParser';
import { readExcelFile, parseHoldingsFile } from '@/lib/angelOneHoldingsParser';
import { useStore } from '@/store/useStore';
import { useSimulationStore } from '@/store/simulationStore';
import { generateMockTrades, generateMockHoldings, generateMockCarryForwardLosses, generateMockOtherIncome, generateMockAdvanceTaxPaid } from '@/lib/mockData';
import { PnLSummary, Holding } from '@/lib/types';
import { Input } from '@/components/ui/input';

type UploadStep = 'pnl' | 'portfolio' | 'review';

export default function UploadPage() {
  const navigate = useNavigate();
  const { loadData, setCarryForwardLosses } = useStore();

  const [step, setStep] = useState<UploadStep>('pnl');

  // P&L file state
  const [pnlDragOver, setPnlDragOver] = useState(false);
  const [pnlUploading, setPnlUploading] = useState(false);
  const [pnlFileName, setPnlFileName] = useState('');
  const [pnlDone, setPnlDone] = useState(false);
  const [pnlData, setPnlData] = useState<PnLSummary | null>(null);

  // Portfolio file state
  const [portDragOver, setPortDragOver] = useState(false);
  const [portUploading, setPortUploading] = useState(false);
  const [portFileName, setPortFileName] = useState('');
  const [portDone, setPortDone] = useState(false);
  const [portData, setPortData] = useState<PortfolioParseResult | null>(null);

  // Password prompt state
  const [needsPassword, setNeedsPassword] = useState(false);
  const [password, setPassword] = useState('');
  const [pendingPortFile, setPendingPortFile] = useState<File | null>(null);

  // Common state
  const [error, setError] = useState('');
  const [fy, setFy] = useState('2024-25');
  const [showCF, setShowCF] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const [cfLosses, setCfLosses] = useState<Record<string, Record<string, number>>>({
    '2021-22': { stcl: 0, ltcl: 0, spec: 0, nonspec: 0 },
    '2022-23': { stcl: 0, ltcl: 0, spec: 0, nonspec: 0 },
    '2023-24': { stcl: 0, ltcl: 0, spec: 0, nonspec: 0 },
  });

  // Process P&L Excel file
  const processPnlFile = useCallback(async (file: File) => {
    setError('');
    setPnlFileName(file.name);
    setPnlUploading(true);
    try {
      const pnl = await parsePnLFile(file);
      if (pnl.deliveryTrades.length === 0 && pnl.intradayTrades.length === 0 && pnl.derivativeTrades.length === 0) {
        setError("We couldn't read this file. Make sure it's an AngelOne Tax P&L Statement export (.xlsx).");
        setPnlUploading(false);
        return;
      }
      setPnlData(pnl);

      // Auto-detect FY from the file if available
      if (pnl.financialYear) {
        const fyMatch = pnl.financialYear.match(/(\d{4})-(\d{4})/);
        if (fyMatch) {
          const startYear = fyMatch[1];
          const endYear = fyMatch[2].slice(-2);
          setFy(`${startYear}-${endYear}`);
        }
      }

      setTimeout(() => {
        setPnlUploading(false);
        setPnlDone(true);
      }, 1000);
    } catch (e) {
      console.error('P&L parse error:', e);
      setError("We couldn't read this file. Make sure it's an AngelOne Tax P&L Statement export (.xlsx).");
      setPnlUploading(false);
    }
  }, []);

  // Process Portfolio Excel file
  const processPortfolioFile = useCallback(async (file: File, pwd?: string) => {
    setError('');
    setPortFileName(file.name);
    setPortUploading(true);
    setNeedsPassword(false);
    try {
      // Try the new Angel One holdings parser first
      try {
        const workbook = await readExcelFile(file);
        const { summary, holdings } = parseHoldingsFile(workbook);
        
        // Convert holdings format to legacy Holding format for compatibility
        const convertedHoldings: Holding[] = holdings.map(h => ({
          symbol: h.companyName,
          isin: h.isin,
          quantity: h.totalQty,
          avgBuyPrice: h.avgPrice,
          currentPrice: h.ltp,
          unrealizedPnL: h.gainLoss,
          holdingPeriod: 0, // Will be calculated elsewhere if needed
          category: h.ltcgQty > 0 ? 'LTCG' : 'STCG',
          requiresManualInput: false,
        }));

        const result: PortfolioParseResult = {
          holdings: convertedHoldings,
          totalInvestment: summary.totalInvested,
          totalCurrentValue: summary.totalMarketValue,
          totalPnL: summary.overallGainLoss,
        };

        if (result.holdings.length === 0) {
          setError("No holdings found in this file. Make sure it's your AngelOne Portfolio / Holding Details export.");
          setPortUploading(false);
          return;
        }
        setPortData(result);
        setPendingPortFile(null);
        setPassword('');
        setTimeout(() => {
          setPortUploading(false);
          setPortDone(true);
        }, 1000);
        return;
      } catch (e) {
        // If the new parser fails, fall back to the old parser
        console.log('New holdings parser failed, trying legacy parser:', e);
        const result = await parsePortfolioFile(file, pwd);
        if (result.holdings.length === 0) {
          setError("No holdings found in this file. Make sure it's your AngelOne Portfolio / Holding Details export.");
          setPortUploading(false);
          return;
        }
        setPortData(result);
        setPendingPortFile(null);
        setPassword('');
        setTimeout(() => {
          setPortUploading(false);
          setPortDone(true);
        }, 1000);
      }
    } catch (e: any) {
      if (e.message === 'PASSWORD_REQUIRED') {
        setPortUploading(false);
        setNeedsPassword(true);
        setPendingPortFile(file);
        setError('');
        return;
      }
      console.error('Portfolio parse error:', e);
      setError("We couldn't read this file. Make sure it's an AngelOne Holding Details export (.xlsx/.csv).");
      setPortUploading(false);
    }
  }, []);

  const handlePasswordSubmit = useCallback(() => {
    if (pendingPortFile && password) {
      processPortfolioFile(pendingPortFile, password);
    }
  }, [pendingPortFile, password, processPortfolioFile]);

  const handlePnlDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setPnlDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) processPnlFile(file);
  }, [processPnlFile]);

  const handlePortDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setPortDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) processPortfolioFile(file);
  }, [processPortfolioFile]);

  const handleContinue = () => {
    if (step === 'pnl' && pnlDone) {
      setStep('portfolio');
      setError('');
      return;
    }

    if (step === 'portfolio') {
      setStep('review');
      setError('');
      return;
    }

    if (step === 'review') {
      finalizeDashboard();
      return;
    }
  };

  const finalizeDashboard = () => {
    if (!pnlData) return;

    const trades = pnlToTrades(pnlData);

    // Build holdings: prefer portfolio file, enrich with PnL open holdings classification
    let holdings: Holding[];
    if (portData && portData.holdings.length > 0) {
      // Portfolio file is primary source for holdings
      const pnlOpenHoldings = pnlData.openHoldings || [];
      holdings = mergePortfolioWithPnlHoldings(portData.holdings, pnlOpenHoldings);
    } else if (pnlData.openHoldings && pnlData.openHoldings.length > 0) {
      holdings = pnlData.openHoldings;
    } else {
      holdings = generateMockHoldings();
    }

    // Apply carry forward losses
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
    useStore.getState().setPnlSummary(pnlData);
    loadData(trades, holdings, cfData);
    useStore.getState().setIsDemoData(false);
    if (cfData.length > 0) {
      setCarryForwardLosses(cfData);
    }
    navigate('/dashboard/overview');
  };

  const handleDemo = () => {
    // Ensure mock trades (FY 2024-25) are loaded against the correct year
    useStore.getState().setSelectedFY('2024-25');
    loadData(generateMockTrades(), generateMockHoldings(), generateMockCarryForwardLosses());
    useStore.getState().setIsDemoData(true);

    // Seed simulation store so Simulation page sections render with realistic data
    const { totalTaxLiability } = useStore.getState().computedTax;
    const sim = useSimulationStore.getState();
    sim.clearSimulatedTrades();
    sim.setOtherIncome(generateMockOtherIncome());
    sim.setAdvanceTaxPaid(generateMockAdvanceTaxPaid(totalTaxLiability));
    sim.setTaxBudget(Math.round(totalTaxLiability * 1.2));

    navigate('/dashboard/overview');
  };

  const totalTradeCount = pnlData
    ? pnlData.deliveryTrades.length + pnlData.intradayTrades.length + pnlData.derivativeTrades.length
    : 0;

  const lossHoldings = portData ? portData.holdings.filter(h => h.unrealizedPnL < 0) : [];

  return (
    <div className="flex flex-col min-h-screen bg-background grid-bg">
      {/* Header */}
      <div className="flex items-center gap-2 px-6 py-4">
        <TrendingUp className="w-5 h-5 text-primary" />
        <span className="font-bold text-foreground">StockTax Pro</span>
      </div>

      <div className="flex items-center justify-center flex-1 px-6 py-12">
        <div className="w-full max-w-2xl space-y-8">
          {/* Progress Steps */}
          <div className="flex items-center justify-center gap-2">
            <StepPill number={1} label="Tax P&L" active={step === 'pnl'} done={pnlDone} />
            <div className="w-8 h-px bg-border" />
            <StepPill number={2} label="Portfolio" active={step === 'portfolio'} done={portDone} />
            <div className="w-8 h-px bg-border" />
            <StepPill number={3} label="Dashboard" active={step === 'review'} done={false} />
          </div>

          {/* Step 1: P&L Statement Upload */}
          {step === 'pnl' && (
            <>
              <div className="space-y-2 text-center">
                <h1 className="text-3xl font-bold text-foreground">Upload your Tax P&L Statement</h1>
                <p className="text-muted-foreground">This gives us your realized gains, losses, and trade history across Delivery, Intraday, and F&O.</p>
              </div>

              <UploadZone
                accept=".csv,.xlsx,.xls"
                dragOver={pnlDragOver}
                uploading={pnlUploading}
                done={pnlDone}
                fileName={pnlFileName}
                error={error}
                icon={<FileSpreadsheet className={`w-12 h-12 text-primary transition-transform ${pnlDragOver ? 'scale-110' : ''}`} />}
                label="Drop your AngelOne Tax P&L Statement (Excel .xlsx)"
                successLabel={`${totalTradeCount} trades loaded — ₹${pnlData?.totalNetPnl?.toLocaleString('en-IN') ?? 0} net P&L`}
                onDragOver={() => setPnlDragOver(true)}
                onDragLeave={() => setPnlDragOver(false)}
                onDrop={handlePnlDrop}
                onFileChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) processPnlFile(file);
                }}
                inputId="pnl-file-input"
              />

              {pnlDone && pnlData && (
                <div className="p-4 space-y-3 card-finance animate-fade-in">
                  <h3 className="text-xs font-medium tracking-wider uppercase text-muted-foreground">Parsed Summary</h3>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <SummaryCard label="Delivery Trades" value={pnlData.deliveryTrades.length} />
                    <SummaryCard label="Intraday Trades" value={pnlData.intradayTrades.length} />
                    <SummaryCard label="F&O Trades" value={pnlData.derivativeTrades.length} />
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <SummaryCard label="Short Term P&L" value={`₹${pnlData.shortTermNetPnl.toLocaleString('en-IN')}`} isPositive={pnlData.shortTermNetPnl >= 0} />
                    <SummaryCard label="Long Term P&L" value={`₹${pnlData.longTermNetPnl.toLocaleString('en-IN')}`} isPositive={pnlData.longTermNetPnl >= 0} />
                    <SummaryCard label="Intraday P&L" value={`₹${pnlData.intradayNetPnl.toLocaleString('en-IN')}`} isPositive={pnlData.intradayNetPnl >= 0} />
                  </div>
                </div>
              )}
            </>
          )}

          {/* Step 2: Portfolio Upload */}
          {step === 'portfolio' && (
            <>
              <div className="space-y-2 text-center">
                <h1 className="text-3xl font-bold text-foreground">
                  {portDone ? 'Portfolio Loaded' : 'Upload your Portfolio / Holding Details'}
                </h1>
                <p className="text-muted-foreground">
                  {portDone
                    ? `${portData?.holdings.length} holdings loaded with accurate buy prices and current values.`
                    : 'This tells us what you currently hold — essential for Tax Loss Harvesting suggestions.'}
                </p>
              </div>

              {!needsPassword && (
                <UploadZone
                  accept=".csv,.xlsx,.xls"
                  dragOver={portDragOver}
                  uploading={portUploading}
                  done={portDone}
                  fileName={portFileName}
                  error={error}
                  icon={<FileText className={`w-12 h-12 text-primary transition-transform ${portDragOver ? 'scale-110' : ''}`} />}
                  label="Drop your AngelOne Holding Details (Excel .xlsx / .csv)"
                  successLabel={`${portData?.holdings.length ?? 0} holdings — ₹${portData?.totalPnL?.toLocaleString('en-IN') ?? 0} unrealized P&L`}
                  onDragOver={() => setPortDragOver(true)}
                  onDragLeave={() => setPortDragOver(false)}
                  onDrop={handlePortDrop}
                  onFileChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) processPortfolioFile(file);
                  }}
                  inputId="port-file-input"
                />
              )}

              {/* Password prompt */}
              {needsPassword && (
                <div className="p-6 space-y-4 card-finance animate-fade-in">
                  <div className="flex items-center gap-3">
                    <div className="flex items-center justify-center w-10 h-10 rounded-full bg-warning/10">
                      <Lock className="w-5 h-5 text-warning" />
                    </div>
                    <div>
                      <h3 className="text-sm font-semibold text-foreground">File is Password Protected</h3>
                      <p className="text-xs text-muted-foreground">AngelOne typically uses your PAN number or Client ID as the password.</p>
                    </div>
                  </div>
                  <div className="flex gap-3">
                    <Input
                      type="password"
                      placeholder="Enter file password (e.g., your PAN)"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && handlePasswordSubmit()}
                      className="flex-1"
                      autoFocus
                    />
                    <button
                      onClick={handlePasswordSubmit}
                      disabled={!password}
                      className="px-5 py-2 text-sm font-medium transition-opacity rounded-lg bg-primary text-primary-foreground hover:opacity-90 disabled:opacity-30"
                    >
                      Unlock
                    </button>
                  </div>
                  {error && <p className="text-xs text-destructive">{error}</p>}
                  <button
                    onClick={() => {
                      setNeedsPassword(false);
                      setPendingPortFile(null);
                      setPassword('');
                      setPortFileName('');
                    }}
                    className="text-xs transition-colors text-muted-foreground hover:text-foreground"
                  >
                    ← Try a different file
                  </button>
                </div>
              )}

              {/* Portfolio summary */}
              {portDone && portData && (
                <div className="p-4 space-y-3 card-finance animate-fade-in">
                  <h3 className="text-xs font-medium tracking-wider uppercase text-muted-foreground">Portfolio Summary</h3>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <SummaryCard label="Total Holdings" value={portData.holdings.length} />
                    <SummaryCard label="Invested Value" value={`₹${portData.totalInvestment.toLocaleString('en-IN')}`} />
                    <SummaryCard label="Current Value" value={`₹${portData.totalCurrentValue.toLocaleString('en-IN')}`} />
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <SummaryCard label="Overall P&L" value={`₹${portData.totalPnL.toLocaleString('en-IN')}`} isPositive={portData.totalPnL >= 0} />
                    <SummaryCard label="Loss Positions" value={`${lossHoldings.length} stocks`} isPositive={false} />
                  </div>

                  {lossHoldings.length > 0 && (
                    <div className="pt-2 border-t border-border">
                      <p className="text-xs text-primary font-medium inline-flex items-center gap-1.5">
                        <Lightbulb className="w-3.5 h-3.5" />
                        {lossHoldings.length} positions with unrealized losses — Tax Harvesting opportunities ahead!
                      </p>
                    </div>
                  )}
                </div>
              )}
            </>
          )}

          {/* Step 3: Review / Final Config */}
          {step === 'review' && (
            <>
              <div className="space-y-2 text-center">
                <h1 className="text-3xl font-bold text-foreground">Almost there!</h1>
                <p className="text-muted-foreground">Configure your financial year and carry-forward losses before viewing your dashboard.</p>
              </div>

              <div className="p-4 space-y-3 card-finance">
                <h3 className="text-xs font-medium tracking-wider uppercase text-muted-foreground">Data Loaded</h3>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="flex items-center gap-2 p-3 border rounded-lg bg-primary/5 border-primary/10">
                    <FileSpreadsheet className="w-5 h-5 text-primary" />
                    <div>
                      <p className="text-sm font-medium text-foreground">{totalTradeCount} Realized Trades</p>
                      <p className="text-xs text-muted-foreground">{pnlFileName}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 p-3 border rounded-lg bg-primary/5 border-primary/10">
                    <FileText className="w-5 h-5 text-primary" />
                    <div>
                      <p className="text-sm font-medium text-foreground">{portData?.holdings.length ?? 0} Current Holdings</p>
                      <p className="text-xs text-muted-foreground">{portFileName || 'Not uploaded'}</p>
                    </div>
                  </div>
                </div>
              </div>
            </>
          )}

          {/* Help toggle */}
          {step === 'pnl' && (
            <>
              <button onClick={() => setShowHelp(!showHelp)} className="flex items-center gap-1 text-sm text-primary hover:underline">
                How to export from AngelOne <ChevronDown className={`w-3 h-3 transition-transform ${showHelp ? 'rotate-180' : ''}`} />
              </button>
              {showHelp && (
                <div className="p-4 space-y-3 text-sm card-finance text-muted-foreground">
                  <div>
                    <p className="font-medium text-foreground mb-1 inline-flex items-center gap-1.5">
                      <BarChart3 className="w-4 h-4 text-primary" />
                      Tax P&L Statement:
                    </p>
                    <p>1. Log in to AngelOne web → Go to My Account → Tax P&L</p>
                    <p>2. Select the Financial Year</p>
                    <p>3. Click "Download" to get the .xlsx file</p>
                  </div>
                  <div>
                    <p className="font-medium text-foreground mb-1 inline-flex items-center gap-1.5">
                      <FileText className="w-4 h-4 text-primary" />
                      Portfolio / Holding Details:
                    </p>
                    <p>1. Go to Portfolio → Holdings</p>
                    <p>2. Click "Download" or "Export" to get your holding details Excel</p>
                    <p className="mt-1 text-xs text-muted-foreground/70">Note: This file may be password-protected with your PAN number.</p>
                  </div>
                </div>
              )}
            </>
          )}

          <div className="flex items-center gap-4 text-sm text-muted-foreground">
            <div className="flex-1 h-px bg-border" />
            <span>OR</span>
            <div className="flex-1 h-px bg-border" />
          </div>

          <button onClick={handleDemo} className="w-full text-sm text-center text-primary hover:underline">
            Try with Demo Data →
          </button>

          {/* FY Selector + Carry Forward (on review step) */}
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
                  <span className="text-sm text-foreground">Do you have carry forward losses from previous years?</span>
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

          {/* CTA Buttons */}
          <div className="flex gap-3">
            {step !== 'pnl' && (
              <button
                onClick={() => setStep(step === 'review' ? 'portfolio' : 'pnl')}
                className="px-6 py-3.5 rounded-xl font-semibold text-sm border border-border text-muted-foreground hover:bg-muted transition-colors"
              >
                ← Back
              </button>
            )}
            <button
              onClick={handleContinue}
              disabled={(step === 'pnl' && !pnlDone) || (step === 'portfolio' && !portDone)}
              className="flex-1 bg-primary text-primary-foreground py-3.5 rounded-xl font-semibold text-base hover:opacity-90 transition-opacity disabled:opacity-30 disabled:cursor-not-allowed"
            >
              {step === 'pnl' ? 'Continue to Portfolio →' :
               step === 'portfolio' ? 'Review & Continue →' :
               'Go to Dashboard →'}
            </button>
          </div>

          {step === 'portfolio' && !portDone && (
            <button
              onClick={() => { setStep('review'); setError(''); }}
              className="w-full text-xs text-center transition-colors text-muted-foreground hover:text-foreground"
            >
              Skip — I don't have a portfolio file (Tax Harvesting will use limited data)
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

// --- Sub-components ---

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

function UploadZone({
  accept, dragOver, uploading, done, fileName, error, icon, label, successLabel,
  onDragOver, onDragLeave, onDrop, onFileChange, inputId,
}: {
  accept: string;
  dragOver: boolean;
  uploading: boolean;
  done: boolean;
  fileName: string;
  error: string;
  icon: React.ReactNode;
  label: string;
  successLabel: string;
  onDragOver: () => void;
  onDragLeave: () => void;
  onDrop: (e: React.DragEvent) => void;
  onFileChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  inputId: string;
}) {
  return (
    <div
      onDragOver={(e) => { e.preventDefault(); onDragOver(); }}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
      className={`relative rounded-xl min-h-[200px] flex flex-col items-center justify-center gap-4 transition-all cursor-pointer
        ${dragOver
          ? 'border-2 border-primary bg-primary/5'
          : done
            ? 'border-2 border-primary/30 bg-primary/5'
            : 'border-2 border-dashed border-primary/20 hover:border-primary/40'}`}
      onClick={() => !done && document.getElementById(inputId)?.click()}
    >
      <input id={inputId} type="file" accept={accept} className="hidden" onChange={onFileChange} />

      {!uploading && !done && (
        <>
          {icon}
          <div className="text-center">
            <p className="font-medium text-foreground">{label}</p>
            <p className="text-sm text-muted-foreground">or click to browse</p>
          </div>
        </>
      )}

      {uploading && (
        <div className="space-y-3 text-center">
          <p className="text-sm text-muted-foreground">{fileName}</p>
          <div className="w-48 h-2 overflow-hidden rounded-full bg-muted">
            <div className="h-full bg-primary rounded-full animate-[pulse_1s_ease-in-out_infinite]" style={{ width: '70%' }} />
          </div>
          <p className="text-xs text-muted-foreground">Parsing file...</p>
        </div>
      )}

      {done && (
        <div className="space-y-2 text-center">
          <div className="flex items-center justify-center w-12 h-12 mx-auto rounded-full bg-primary/10">
            <Check className="w-6 h-6 text-primary" />
          </div>
          <p className="font-medium text-primary">{successLabel}</p>
          <p className="text-xs text-muted-foreground">{fileName}</p>
        </div>
      )}

      {error && (
        <div className="space-y-2 text-center">
          <p className="text-sm text-destructive">{error}</p>
        </div>
      )}
    </div>
  );
}

function SummaryCard({ label, value, isPositive }: { label: string; value: string | number; isPositive?: boolean }) {
  return (
    <div className="p-3 text-center rounded-lg bg-muted/30">
      <p className="text-[10px] text-muted-foreground uppercase tracking-wider">{label}</p>
      <p className={`text-lg font-mono font-bold ${
        isPositive === undefined ? 'text-foreground' :
        isPositive ? 'text-primary' : 'text-destructive'
      }`}>{value}</p>
    </div>
  );
}
