import { useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
  Check,
  ChevronDown,
  TrendingUp,
  FileText,
  FileSpreadsheet,
  AlertTriangle,
  Pencil,
} from "lucide-react";
import { parsePnLFile, pnlToTrades } from "@/lib/pnlParser";
import { parseDPPdf, holdingLotsToHoldings } from "@/lib/dpParser";
import { useStore } from "@/store/useStore";
import {
  generateMockTrades,
  generateMockHoldings,
  generateMockCarryForwardLosses,
} from "@/lib/mockData";
import { PnLSummary, HoldingLot } from "@/lib/types";
import { Input } from "@/components/ui/input";

type UploadStep = "pnl" | "dp" | "review";

export default function UploadPage() {
  const navigate = useNavigate();
  const { loadData, setCarryForwardLosses } = useStore();

  // Step tracking
  const [step, setStep] = useState<UploadStep>("pnl");

  // P&L file state
  const [pnlDragOver, setPnlDragOver] = useState(false);
  const [pnlUploading, setPnlUploading] = useState(false);
  const [pnlFileName, setPnlFileName] = useState("");
  const [pnlDone, setPnlDone] = useState(false);
  const [pnlData, setPnlData] = useState<PnLSummary | null>(null);

  // DP file state
  const [dpDragOver, setDpDragOver] = useState(false);
  const [dpUploading, setDpUploading] = useState(false);
  const [dpFileName, setDpFileName] = useState("");
  const [dpDone, setDpDone] = useState(false);
  const [dpHoldings, setDpHoldings] = useState<HoldingLot[]>([]);

  // Common state
  const [error, setError] = useState("");
  const [fy, setFy] = useState("2024-25");
  const [showCF, setShowCF] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const [cfLosses, setCfLosses] = useState<
    Record<string, Record<string, number>>
  >({
    "2021-22": { stcl: 0, ltcl: 0, spec: 0, nonspec: 0 },
    "2022-23": { stcl: 0, ltcl: 0, spec: 0, nonspec: 0 },
    "2023-24": { stcl: 0, ltcl: 0, spec: 0, nonspec: 0 },
  });

  // Process P&L Excel file
  const processPnlFile = useCallback(async (file: File) => {
    setError("");
    setPnlFileName(file.name);
    setPnlUploading(true);
    try {
      const pnl = await parsePnLFile(file);
      if (
        pnl.deliveryTrades.length === 0 &&
        pnl.intradayTrades.length === 0 &&
        pnl.derivativeTrades.length === 0
      ) {
        setError(
          "We couldn't read this P&L file. Make sure it's an AngelOne Profit & Loss Statement export."
        );
        setPnlUploading(false);
        return;
      }
      setPnlData(pnl);
      setTimeout(() => {
        setPnlUploading(false);
        setPnlDone(true);
      }, 1000);
    } catch (e) {
      console.error("P&L parse error:", e);
      setError(
        "We couldn't read this P&L file. Make sure it's an AngelOne Profit & Loss Statement export."
      );
      setPnlUploading(false);
    }
  }, []);

  // Process DP PDF file
  const processDPFile = useCallback(
    async (file: File) => {
      setError("");
      setDpFileName(file.name);
      setDpUploading(true);
      try {
        const holdings = await parseDPPdf(file);
        if (holdings.length === 0) {
          setError(
            "No holdings found in this DP statement. Make sure it's an AngelOne DP Transaction Cum Holding Statement."
          );
          setDpUploading(false);
          return;
        }
        setDpHoldings(holdings);
        setTimeout(() => {
          setDpUploading(false);
          setDpDone(true);
        }, 1000);
      } catch (e) {
        console.error("DP parse error:", e);
        setError(
          "We couldn't read this PDF. Make sure it's an AngelOne DP Transaction Cum Holding Statement."
        );
        setDpUploading(false);
      }
    },
    [upsertTrades]
  );

  const handlePnlDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setPnlDragOver(false);
      const file = e.dataTransfer.files[0];
      if (file) processPnlFile(file);
    },
    [processPnlFile]
  );

  const handleDPDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setDpDragOver(false);
      const file = e.dataTransfer.files[0];
      if (file) processDPFile(file);
    },
    [processDPFile]
  );

  const updateHoldingCost = (lotId: string, costPrice: number) => {
    setDpHoldings((prev) =>
      prev.map((h) =>
        h.id === lotId
          ? {
              ...h,
              costPrice,
              requiresManualInput: false,
              currentMarketPrice: h.currentMarketPrice || costPrice,
            }
          : h
      )
    );
  };

  const updateHoldingCMP = (lotId: string, cmp: number) => {
    setDpHoldings((prev) =>
      prev.map((h) => (h.id === lotId ? { ...h, currentMarketPrice: cmp } : h))
    );
  };

  const handleContinue = () => {
    if (step === "pnl" && pnlDone) {
      setStep("dp");
      setError("");
      return;
    }

    if (step === "dp" && dpDone) {
      setStep("review");
      setError("");
      return;
    }

    if (step === "dp" && !dpDone) {
      // Skip DP upload - proceed with just P&L data
      finalizeDashboard();
      return;
    }

    if (step === "review") {
      finalizeDashboard();
      return;
    }
  };

  const finalizeDashboard = () => {
    if (!pnlData) return;

    const trades = pnlToTrades(pnlData);
    const holdings =
      dpHoldings.length > 0
        ? holdingLotsToHoldings(dpHoldings)
        : generateMockHoldings();

    // Apply carry forward losses
    let cfData: any[] = [];
    if (showCF) {
      cfData = Object.entries(cfLosses)
        .map(([fyYear, vals]) => ({
          fy: fyYear,
          stcl: vals.stcl,
          ltcl: vals.ltcl,
          speculativeLoss: vals.spec,
          nonSpeculativeLoss: vals.nonspec,
          expiryFY: `${parseInt("20" + fyYear.split("-")[0].slice(-2)) + 8}-${
            parseInt(fyYear.split("-")[1]) + 8
          }`,
        }))
        .filter(
          (l) => l.stcl + l.ltcl + l.speculativeLoss + l.nonSpeculativeLoss > 0
        );
    }

    // Set the selected FY BEFORE loading data so filtering applies correctly
    useStore.getState().setSelectedFY(fy);
    useStore.getState().setPnlSummary(pnlData);
    loadData(trades, holdings, cfData);
    if (cfData.length > 0) {
      setCarryForwardLosses(cfData);
    }
    navigate("/dashboard/overview");
  };

  const handleDemo = () => {
    loadData(
      generateMockTrades(),
      generateMockHoldings(),
      generateMockCarryForwardLosses()
    );
    navigate("/dashboard/overview");
  };

  const totalTradeCount = pnlData
    ? pnlData.deliveryTrades.length +
      pnlData.intradayTrades.length +
      pnlData.derivativeTrades.length
    : 0;

  const holdingsNeedingInput = dpHoldings.filter((h) => h.requiresManualInput);

  return (
    <div className="min-h-screen bg-background grid-bg flex flex-col">
      {/* Header */}
      <div className="flex items-center gap-2 px-6 py-4">
        <TrendingUp className="w-5 h-5 text-primary" />
        <span className="font-bold text-foreground">StockTax Pro</span>
      </div>

      <div className="flex-1 flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-2xl space-y-8">
          {/* Progress Steps */}
          <div className="flex items-center gap-2 justify-center">
            <StepPill
              number={1}
              label="P&L Statement"
              active={step === "pnl"}
              done={pnlDone}
            />
            <div className="w-8 h-px bg-border" />
            <StepPill
              number={2}
              label="DP Holdings"
              active={step === "dp"}
              done={dpDone}
            />
            <div className="w-8 h-px bg-border" />
            <StepPill
              number={3}
              label="Dashboard"
              active={step === "review"}
              done={false}
            />
          </div>

          {/* Step 1: P&L Statement Upload */}
          {step === "pnl" && (
            <>
              <div className="text-center space-y-2">
                <h1 className="text-3xl font-bold text-foreground">
                  Upload your Profit & Loss Statement
                </h1>
                <p className="text-muted-foreground">
                  This gives us your realized gains, losses, and trade history
                  across Delivery, Intraday, and F&O.
                </p>
              </div>

              <UploadZone
                accept=".csv,.xlsx,.xls"
                dragOver={pnlDragOver}
                uploading={pnlUploading}
                done={pnlDone}
                fileName={pnlFileName}
                error={error}
                icon={
                  <FileSpreadsheet
                    className={`w-12 h-12 text-primary transition-transform ${
                      pnlDragOver ? "scale-110" : ""
                    }`}
                  />
                }
                label="Drop your AngelOne P&L Statement (Excel/CSV)"
                successLabel={`${totalTradeCount} trades loaded — ₹${
                  pnlData?.totalNetPnl?.toLocaleString("en-IN") ?? 0
                } net P&L`}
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
                <div className="card-finance p-4 space-y-3 animate-fade-in">
                  <h3 className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                    Parsed Summary
                  </h3>
                  <div className="grid grid-cols-3 gap-3">
                    <SummaryCard
                      label="Delivery Trades"
                      value={pnlData.deliveryTrades.length}
                    />
                    <SummaryCard
                      label="Intraday Trades"
                      value={pnlData.intradayTrades.length}
                    />
                    <SummaryCard
                      label="F&O Trades"
                      value={pnlData.derivativeTrades.length}
                    />
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                    <SummaryCard
                      label="Short Term P&L"
                      value={`₹${pnlData.shortTermNetPnl.toLocaleString(
                        "en-IN"
                      )}`}
                      isPositive={pnlData.shortTermNetPnl >= 0}
                    />
                    <SummaryCard
                      label="Long Term P&L"
                      value={`₹${pnlData.longTermNetPnl.toLocaleString(
                        "en-IN"
                      )}`}
                      isPositive={pnlData.longTermNetPnl >= 0}
                    />
                    <SummaryCard
                      label="Intraday P&L"
                      value={`₹${pnlData.intradayNetPnl.toLocaleString(
                        "en-IN"
                      )}`}
                      isPositive={pnlData.intradayNetPnl >= 0}
                    />
                  </div>
                </div>
              )}
            </>
          )}

          {/* Step 2: DP Holdings Upload */}
          {step === "dp" && (
            <>
              <div className="text-center space-y-2">
                <h1 className="text-3xl font-bold text-foreground">
                  Upload your DP Holding Statement
                </h1>
                <p className="text-muted-foreground">
                  This tells us your current unrealized positions — essential
                  for the Tax Loss Harvesting simulator.
                </p>
              </div>

              <UploadZone
                accept=".pdf"
                dragOver={dpDragOver}
                uploading={dpUploading}
                done={dpDone}
                fileName={dpFileName}
                error={error}
                icon={
                  <FileText
                    className={`w-12 h-12 text-primary transition-transform ${
                      dpDragOver ? "scale-110" : ""
                    }`}
                  />
                }
                label="Drop your AngelOne DP Transaction Cum Holding Statement (PDF)"
                successLabel={`${dpHoldings.length} holdings found across ${dpHoldings.length} stocks`}
                onDragOver={() => setDpDragOver(true)}
                onDragLeave={() => setDpDragOver(false)}
                onDrop={handleDPDrop}
                onFileChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) processDPFile(file);
                }}
                inputId="dp-file-input"
              />

              {dpDone && dpHoldings.length > 0 && (
                <div className="card-finance p-4 space-y-3 animate-fade-in">
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-warning" />
                    <h3 className="text-xs font-medium text-warning uppercase tracking-wider">
                      {holdingsNeedingInput.length} holdings need buy price
                      input
                    </h3>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    DP statements don't include purchase prices. Enter them
                    below for accurate harvesting calculations, or skip to use
                    estimates.
                  </p>

                  <div className="space-y-2 max-h-[300px] overflow-y-auto pr-2">
                    {dpHoldings.map((h) => (
                      <div
                        key={h.id}
                        className="flex items-center gap-3 p-2 rounded-lg bg-muted/30"
                      >
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-medium text-foreground truncate">
                              {h.symbol}
                            </span>
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-muted text-muted-foreground">
                              {h.isin}
                            </span>
                            <span
                              className={`text-[10px] px-1.5 py-0.5 rounded ${
                                h.category === "LTCG"
                                  ? "bg-primary/10 text-primary"
                                  : "bg-destructive/10 text-destructive"
                              }`}
                            >
                              {h.category}
                            </span>
                          </div>
                          <span className="text-xs text-muted-foreground">
                            Qty: {h.quantity} ·{" "}
                            {h.earliestCreditDate
                              ? `Since ${h.earliestCreditDate}`
                              : "Date unknown"}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <div className="w-24">
                            <label className="text-[10px] text-muted-foreground">
                              Buy Price
                            </label>
                            <Input
                              type="number"
                              placeholder="₹ Cost"
                              className="h-7 text-xs font-mono"
                              value={h.costPrice ?? ""}
                              onChange={(e) =>
                                updateHoldingCost(
                                  h.id,
                                  parseFloat(e.target.value) || 0
                                )
                              }
                            />
                          </div>
                          <div className="w-24">
                            <label className="text-[10px] text-muted-foreground">
                              Current Price
                            </label>
                            <Input
                              type="number"
                              placeholder="₹ CMP"
                              className="h-7 text-xs font-mono"
                              value={h.currentMarketPrice || ""}
                              onChange={(e) =>
                                updateHoldingCMP(
                                  h.id,
                                  parseFloat(e.target.value) || 0
                                )
                              }
                            />
                          </div>
                        </div>
                        {h.requiresManualInput && (
                          <Pencil className="w-3.5 h-3.5 text-warning flex-shrink-0" />
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}

          {/* Step 3: Review / Final Config */}
          {step === "review" && (
            <>
              <div className="text-center space-y-2">
                <h1 className="text-3xl font-bold text-foreground">
                  Almost there!
                </h1>
                <p className="text-muted-foreground">
                  Configure your financial year and carry-forward losses before
                  viewing your dashboard.
                </p>
              </div>

              {/* Summary of loaded data */}
              <div className="card-finance p-4 space-y-3">
                <h3 className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  Data Loaded
                </h3>
                <div className="grid grid-cols-2 gap-3">
                  <div className="flex items-center gap-2 p-3 rounded-lg bg-primary/5 border border-primary/10">
                    <FileSpreadsheet className="w-5 h-5 text-primary" />
                    <div>
                      <p className="text-sm font-medium text-foreground">
                        {totalTradeCount} Realized Trades
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {pnlFileName}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 p-3 rounded-lg bg-primary/5 border border-primary/10">
                    <FileText className="w-5 h-5 text-primary" />
                    <div>
                      <p className="text-sm font-medium text-foreground">
                        {dpHoldings.length} Current Holdings
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {dpFileName || "Using estimates"}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </>
          )}

          {/* Help toggle */}
          {step === "pnl" && (
            <>
              <button
                onClick={() => setShowHelp(!showHelp)}
                className="text-sm text-primary hover:underline flex items-center gap-1"
              >
                How to export from AngelOne{" "}
                <ChevronDown
                  className={`w-3 h-3 transition-transform ${
                    showHelp ? "rotate-180" : ""
                  }`}
                />
              </button>
              {showHelp && (
                <div className="card-finance p-4 text-sm text-muted-foreground space-y-3">
                  <div>
                    <p className="font-medium text-foreground mb-1">
                      📊 P&L Statement:
                    </p>
                    <p>1. Log in to AngelOne web → Go to Portfolio → Reports</p>
                    <p>2. Select "Profit & Loss" report</p>
                    <p>3. Choose date range and download as Excel (.xlsx)</p>
                  </div>
                  <div>
                    <p className="font-medium text-foreground mb-1">
                      📄 DP Holding Statement:
                    </p>
                    <p>
                      1. Go to Portfolio → Holdings → "DP Transaction Cum
                      Holding Statement"
                    </p>
                    <p>2. Select FY period and download as PDF</p>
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

          <button
            onClick={handleDemo}
            className="text-sm text-primary hover:underline w-full text-center"
          >
            Try with Demo Data →
          </button>

          {/* FY Selector + Carry Forward (only on review step or pnl step) */}
          {(step === "review" || step === "pnl") && (
            <>
              <div className="card-finance p-4 flex items-center justify-between">
                <span className="text-sm text-muted-foreground">
                  Financial Year
                </span>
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

              <div className="card-finance p-4 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-foreground">
                    Do you have carry forward losses from previous years?
                  </span>
                  <button
                    onClick={() => setShowCF(!showCF)}
                    className={`w-11 h-6 rounded-full transition-colors ${
                      showCF ? "bg-primary" : "bg-muted"
                    } relative`}
                  >
                    <span
                      className={`absolute top-0.5 w-5 h-5 rounded-full bg-foreground transition-transform ${
                        showCF ? "left-[22px]" : "left-0.5"
                      }`}
                    />
                  </button>
                </div>

                {showCF && (
                  <div className="space-y-3 animate-fade-in">
                    {Object.entries(cfLosses).map(([fyYear, vals]) => (
                      <div key={fyYear} className="space-y-2">
                        <span className="text-xs font-medium text-muted-foreground">
                          FY {fyYear}
                        </span>
                        <div className="grid grid-cols-4 gap-2">
                          {(["stcl", "ltcl", "spec", "nonspec"] as const).map(
                            (key) => (
                              <div key={key}>
                                <label className="text-[10px] text-muted-foreground uppercase">
                                  {key === "spec"
                                    ? "Speculative"
                                    : key === "nonspec"
                                    ? "Non-Spec"
                                    : key.toUpperCase()}
                                </label>
                                <input
                                  type="number"
                                  value={vals[key] || ""}
                                  onChange={(e) =>
                                    setCfLosses((prev) => ({
                                      ...prev,
                                      [fyYear]: {
                                        ...prev[fyYear],
                                        [key]: parseFloat(e.target.value) || 0,
                                      },
                                    }))
                                  }
                                  className="w-full bg-muted border border-border rounded px-2 py-1 text-xs font-mono text-foreground"
                                  placeholder="0"
                                />
                              </div>
                            )
                          )}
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
            {step !== "pnl" && (
              <button
                onClick={() => setStep(step === "review" ? "dp" : "pnl")}
                className="px-6 py-3.5 rounded-xl font-semibold text-sm border border-border text-muted-foreground hover:bg-muted transition-colors"
              >
                ← Back
              </button>
            )}
            <button
              onClick={handleContinue}
              disabled={step === "pnl" && !pnlDone}
              className="flex-1 bg-primary text-primary-foreground py-3.5 rounded-xl font-semibold text-base hover:opacity-90 transition-opacity disabled:opacity-30 disabled:cursor-not-allowed"
            >
              {step === "pnl"
                ? "Continue to DP Holdings →"
                : step === "dp"
                ? dpDone
                  ? "Review & Continue →"
                  : "Skip DP Upload & Continue →"
                : "Go to Dashboard →"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// --- Sub-components ---

function StepPill({
  number,
  label,
  active,
  done,
}: {
  number: number;
  label: string;
  active: boolean;
  done: boolean;
}) {
  return (
    <div
      className={`flex items-center gap-2 px-4 py-1.5 rounded-full text-sm font-medium transition-colors ${
        active
          ? "bg-primary/10 text-primary"
          : done
          ? "bg-primary/5 text-primary"
          : "bg-muted text-muted-foreground"
      }`}
    >
      <span
        className={`w-5 h-5 rounded-full flex items-center justify-center text-xs ${
          done
            ? "bg-primary text-primary-foreground"
            : active
            ? "bg-primary text-primary-foreground"
            : "bg-muted-foreground/20"
        }`}
      >
        {done ? <Check className="w-3 h-3" /> : number}
      </span>
      {label}
    </div>
  );
}

function UploadZone({
  accept,
  dragOver,
  uploading,
  done,
  fileName,
  error,
  icon,
  label,
  successLabel,
  onDragOver,
  onDragLeave,
  onDrop,
  onFileChange,
  inputId,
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
      onDragOver={(e) => {
        e.preventDefault();
        onDragOver();
      }}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
      className={`relative rounded-xl min-h-[200px] flex flex-col items-center justify-center gap-4 transition-all cursor-pointer
        ${
          dragOver
            ? "border-2 border-primary bg-primary/5"
            : done
            ? "border-2 border-primary/30 bg-primary/5"
            : "border-2 border-dashed border-primary/20 hover:border-primary/40"
        }`}
      onClick={() => !done && document.getElementById(inputId)?.click()}
    >
      <input
        id={inputId}
        type="file"
        accept={accept}
        className="hidden"
        onChange={onFileChange}
      />

      {!uploading && !done && (
        <>
          {icon}
          <div className="text-center">
            <p className="text-foreground font-medium">{label}</p>
            <p className="text-sm text-muted-foreground">or click to browse</p>
          </div>
        </>
      )}

      {uploading && (
        <div className="text-center space-y-3">
          <p className="text-sm text-muted-foreground">{fileName}</p>
          <div className="w-48 h-2 bg-muted rounded-full overflow-hidden">
            <div
              className="h-full bg-primary rounded-full animate-[pulse_1s_ease-in-out_infinite]"
              style={{ width: "70%" }}
            />
          </div>
          <p className="text-xs text-muted-foreground">Parsing file...</p>
        </div>
      )}

      {done && (
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center mx-auto">
            <Check className="w-6 h-6 text-primary" />
          </div>
          <p className="text-primary font-medium">{successLabel}</p>
          <p className="text-xs text-muted-foreground">{fileName}</p>
        </div>
      )}

      {error && (
        <div className="text-center space-y-2">
          <p className="text-destructive text-sm">{error}</p>
        </div>
      )}
    </div>
  );
}

function SummaryCard({
  label,
  value,
  isPositive,
}: {
  label: string;
  value: string | number;
  isPositive?: boolean;
}) {
  return (
    <div className="p-3 rounded-lg bg-muted/30 text-center">
      <p className="text-[10px] text-muted-foreground uppercase tracking-wider">
        {label}
      </p>
      <p
        className={`text-lg font-mono font-bold ${
          isPositive === undefined
            ? "text-foreground"
            : isPositive
            ? "text-primary"
            : "text-destructive"
        }`}
      >
        {value}
      </p>
    </div>
  );
}
