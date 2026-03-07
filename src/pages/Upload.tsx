import { useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { CloudUpload, Check, ChevronDown, TrendingUp } from 'lucide-react';
import { parseAngelOneFile } from '@/lib/angelOneParser';
import { useStore } from '@/store/useStore';
import { generateMockTrades, generateMockHoldings, generateMockCarryForwardLosses } from '@/lib/mockData';

export default function UploadPage() {
  const navigate = useNavigate();
  const { loadData, setCarryForwardLosses } = useStore();
  const [dragOver, setDragOver] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [fileName, setFileName] = useState('');
  const [tradeCount, setTradeCount] = useState(0);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');
  const [fy, setFy] = useState('2024-25');
  const [showCF, setShowCF] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const [cfLosses, setCfLosses] = useState<Record<string, Record<string, number>>>({
    '2021-22': { stcl: 0, ltcl: 0, spec: 0, nonspec: 0 },
    '2022-23': { stcl: 0, ltcl: 0, spec: 0, nonspec: 0 },
    '2023-24': { stcl: 0, ltcl: 0, spec: 0, nonspec: 0 },
  });

  const processFile = useCallback(async (file: File) => {
    setError('');
    setFileName(file.name);
    setUploading(true);
    try {
      const trades = await parseAngelOneFile(file);
      if (trades.length === 0) {
        setError("We couldn't read this file. Make sure it's an AngelOne export.");
        setUploading(false);
        return;
      }
      setTradeCount(trades.length);
      // Store trades temporarily
      useStore.getState().setTrades(trades);
      useStore.getState().setHoldings(generateMockHoldings());
      setTimeout(() => { setUploading(false); setDone(true); }, 1200);
    } catch {
      setError("We couldn't read this file. Make sure it's an AngelOne export.");
      setUploading(false);
    }
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) processFile(file);
  }, [processFile]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) processFile(file);
  };

  const handleContinue = () => {
    if (showCF) {
      const losses = Object.entries(cfLosses).map(([fy, vals]) => ({
        fy,
        stcl: vals.stcl,
        ltcl: vals.ltcl,
        speculativeLoss: vals.spec,
        nonSpeculativeLoss: vals.nonspec,
        expiryFY: `${parseInt('20' + fy.split('-')[0].slice(-2)) + 8}-${parseInt(fy.split('-')[1]) + 8}`,
      })).filter(l => l.stcl + l.ltcl + l.speculativeLoss + l.nonSpeculativeLoss > 0);
      setCarryForwardLosses(losses);
    }
    navigate('/dashboard/overview');
  };

  const handleDemo = () => {
    loadData(generateMockTrades(), generateMockHoldings(), generateMockCarryForwardLosses());
    navigate('/dashboard/overview');
  };

  return (
    <div className="min-h-screen bg-background grid-bg flex flex-col">
      {/* Header */}
      <div className="flex items-center gap-2 px-6 py-4">
        <TrendingUp className="w-5 h-5 text-primary" />
        <span className="font-bold text-foreground">StockTax Pro</span>
      </div>

      <div className="flex-1 flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-xl space-y-8">
          {/* Progress */}
          <div className="flex items-center gap-2 justify-center">
            <div className="flex items-center gap-2 px-4 py-1.5 rounded-full bg-primary/10 text-primary text-sm font-medium">
              <span className="w-5 h-5 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-xs">1</span>
              Upload
            </div>
            <div className="w-8 h-px bg-border" />
            <div className="flex items-center gap-2 px-4 py-1.5 rounded-full bg-muted text-muted-foreground text-sm">
              <span className="w-5 h-5 rounded-full bg-muted-foreground/20 flex items-center justify-center text-xs">2</span>
              Dashboard
            </div>
          </div>

          <div className="text-center space-y-2">
            <h1 className="text-3xl font-bold text-foreground">Let's get your taxes sorted.</h1>
            <p className="text-muted-foreground">Upload your AngelOne trade file. We handle everything else.</p>
          </div>

          {/* Upload Zone */}
          <div
            onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
            onDragLeave={() => setDragOver(false)}
            onDrop={handleDrop}
            className={`relative rounded-xl min-h-[220px] flex flex-col items-center justify-center gap-4 transition-all cursor-pointer
              ${dragOver
                ? 'border-2 border-primary bg-primary/5'
                : done
                  ? 'border-2 border-primary/30 bg-primary/5'
                  : 'border-2 border-dashed border-primary/20 hover:border-primary/40'}`}
            onClick={() => !done && document.getElementById('file-input')?.click()}
          >
            <input id="file-input" type="file" accept=".csv,.xlsx,.xls" className="hidden" onChange={handleFileChange} />

            {!uploading && !done && (
              <>
                <CloudUpload className={`w-12 h-12 text-primary transition-transform ${dragOver ? 'scale-110' : ''}`} />
                <div className="text-center">
                  <p className="text-foreground font-medium">Drop your AngelOne CSV or Excel here</p>
                  <p className="text-sm text-muted-foreground">or click to browse</p>
                </div>
              </>
            )}

            {uploading && (
              <div className="text-center space-y-3">
                <p className="text-sm text-muted-foreground">{fileName}</p>
                <div className="w-48 h-2 bg-muted rounded-full overflow-hidden">
                  <div className="h-full bg-primary rounded-full animate-[pulse_1s_ease-in-out_infinite]" style={{ width: '70%' }} />
                </div>
              </div>
            )}

            {done && (
              <div className="text-center space-y-2">
                <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center mx-auto">
                  <Check className="w-6 h-6 text-primary" />
                </div>
                <p className="text-primary font-medium">{tradeCount} trades loaded successfully.</p>
                <p className="text-xs text-muted-foreground">{fileName}</p>
              </div>
            )}

            {error && (
              <div className="text-center space-y-2">
                <p className="text-destructive text-sm">{error}</p>
                <p className="text-xs text-muted-foreground">Download a sample format →</p>
              </div>
            )}
          </div>

          {/* Help toggle */}
          <button onClick={() => setShowHelp(!showHelp)} className="text-sm text-primary hover:underline flex items-center gap-1">
            How to export from AngelOne <ChevronDown className={`w-3 h-3 transition-transform ${showHelp ? 'rotate-180' : ''}`} />
          </button>
          {showHelp && (
            <div className="card-finance p-4 text-sm text-muted-foreground space-y-2">
              <p>1. Log in to AngelOne web → Go to Portfolio</p>
              <p>2. Click "Download" or "Export" in the trade book</p>
              <p>3. Select date range and download as CSV/Excel</p>
            </div>
          )}

          <div className="flex items-center gap-4 text-sm text-muted-foreground">
            <div className="flex-1 h-px bg-border" />
            <span>OR</span>
            <div className="flex-1 h-px bg-border" />
          </div>

          <button onClick={handleDemo} className="text-sm text-primary hover:underline w-full text-center">
            Try with Demo Data →
          </button>

          {/* FY Selector */}
          <div className="card-finance p-4 flex items-center justify-between">
            <span className="text-sm text-muted-foreground">Financial Year</span>
            <select
              value={fy}
              onChange={(e) => setFy(e.target.value)}
              className="bg-muted border border-border rounded-lg px-3 py-1.5 text-sm text-foreground"
            >
              <option value="2022-23">2022-23</option>
              <option value="2023-24">2023-24</option>
              <option value="2024-25">2024-25</option>
            </select>
          </div>

          {/* Carry Forward Losses */}
          <div className="card-finance p-4 space-y-4">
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
                    <div className="grid grid-cols-4 gap-2">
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
                            className="w-full bg-muted border border-border rounded px-2 py-1 text-xs font-mono text-foreground"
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

          {/* CTA */}
          <button
            onClick={handleContinue}
            disabled={!done && useStore.getState().trades.length === 0}
            className="w-full bg-primary text-primary-foreground py-3.5 rounded-xl font-semibold text-base hover:opacity-90 transition-opacity disabled:opacity-30 disabled:cursor-not-allowed"
          >
            Continue to Dashboard →
          </button>
        </div>
      </div>
    </div>
  );
}
