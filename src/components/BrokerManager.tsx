import { useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { FileSpreadsheet, FileText, Plus, Trash2, X, Lock, Check, ChevronDown, Plug } from 'lucide-react';
import { useStore, BrokerDataEntry } from '@/store/useStore';
import { BrokerType, BROKERS } from '@/lib/brokerTypes';
import { parseBrokerPnL, parseBrokerHoldings, buildBrokerTradesAndHoldings } from '@/lib/brokerParser';
import { PnLSummary, Holding } from '@/lib/types';
import { Input } from '@/components/ui/input';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';

export default function BrokerManager() {
  const brokerData = useStore(s => s.brokerData);
  const setBrokerData = useStore(s => s.setBrokerData);
  const removeBrokerData = useStore(s => s.removeBrokerData);
  const rebuildFromBrokers = useStore(s => s.rebuildFromBrokers);
  const isDemoData = useStore(s => s.isDemoData);

  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [removeDialog, setRemoveDialog] = useState<string | null>(null);
  const [selectedBroker, setSelectedBroker] = useState<BrokerType>('kite');

  // Upload state within dialog
  const [pnlUploading, setPnlUploading] = useState(false);
  const [pnlDone, setPnlDone] = useState(false);
  const [pnlData, setPnlData] = useState<PnLSummary | null>(null);
  const [pnlFileName, setPnlFileName] = useState('');
  const [holdingsUploading, setHoldingsUploading] = useState(false);
  const [holdingsDone, setHoldingsDone] = useState(false);
  const [holdingsResult, setHoldingsResult] = useState<{ holdings: Holding[]; totalInvestment: number; totalCurrentValue: number; totalPnL: number } | null>(null);
  const [holdingsFileName, setHoldingsFileName] = useState('');
  const [needsPassword, setNeedsPassword] = useState(false);
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const navigate = useNavigate();

  const existingBrokers = Object.keys(brokerData) as BrokerType[];
  const availableBrokers = (['angelone', 'kite', 'upstox'] as BrokerType[]).filter(b => !existingBrokers.includes(b));

  const resetAddDialog = useCallback(() => {
    setPnlUploading(false);
    setPnlDone(false);
    setPnlData(null);
    setPnlFileName('');
    setHoldingsUploading(false);
    setHoldingsDone(false);
    setHoldingsResult(null);
    setHoldingsFileName('');
    setNeedsPassword(false);
    setPendingFile(null);
    setPassword('');
    setError('');
    if (availableBrokers.length > 0) setSelectedBroker(availableBrokers[0]);
  }, [availableBrokers]);

  const handlePnlFile = useCallback(async (file: File) => {
    setError('');
    setPnlFileName(file.name);
    setPnlUploading(true);
    try {
      const pnl = await parseBrokerPnL(file, selectedBroker);
      if (pnl.deliveryTrades.length === 0 && pnl.intradayTrades.length === 0 && pnl.derivativeTrades.length === 0) {
        setError('No trades found in file.');
        setPnlUploading(false);
        return;
      }
      setPnlData(pnl);
      setPnlUploading(false);
      setPnlDone(true);
    } catch {
      setError('Failed to parse P&L file.');
      setPnlUploading(false);
    }
  }, [selectedBroker]);

  const handleHoldingsFile = useCallback(async (file: File, pwd?: string) => {
    setError('');
    setHoldingsFileName(file.name);
    setHoldingsUploading(true);
    setNeedsPassword(false);
    try {
      const result = await parseBrokerHoldings(file, selectedBroker, pwd);
      if (result.holdings.length === 0) {
        setError('No holdings found.');
        setHoldingsUploading(false);
        return;
      }
      setHoldingsResult(result);
      setHoldingsUploading(false);
      setHoldingsDone(true);
      setPendingFile(null);
      setPassword('');
    } catch (e: any) {
      if (e.message === 'PASSWORD_REQUIRED') {
        setHoldingsUploading(false);
        setNeedsPassword(true);
        setPendingFile(file);
        return;
      }
      setError('Failed to parse holdings file.');
      setHoldingsUploading(false);
    }
  }, [selectedBroker]);

  const handleSave = useCallback(() => {
    if (!pnlData) return;
    const portfolioHoldings = holdingsResult?.holdings || [];
    const { trades, holdings } = buildBrokerTradesAndHoldings(pnlData, portfolioHoldings);

    const entry: BrokerDataEntry = {
      broker: selectedBroker,
      pnl: pnlData,
      holdings,
      trades,
      pnlFileName,
      holdingsFileName,
    };

    setBrokerData(selectedBroker, entry);
    rebuildFromBrokers();
    setAddDialogOpen(false);
    resetAddDialog();
  }, [pnlData, holdingsResult, selectedBroker, pnlFileName, holdingsFileName, setBrokerData, rebuildFromBrokers, resetAddDialog]);

  const handleRemove = useCallback((brokerId: string) => {
    removeBrokerData(brokerId);
    // Rebuild from remaining brokers
    setTimeout(() => {
      useStore.getState().rebuildFromBrokers();
    }, 0);
    setRemoveDialog(null);
  }, [removeBrokerData]);

  if (isDemoData) {
    return (
      <div className="space-y-2">
        <h3 className="text-xs font-medium tracking-wider uppercase text-muted-foreground">Connected Brokers</h3>
        <div className="flex items-center gap-3 p-3 border border-dashed rounded-lg border-primary/30 bg-primary/5">
          <Plug className="w-4 h-4 text-primary shrink-0" />
          <div className="flex-1 min-w-0">
            <p className="text-xs font-medium text-foreground">Demo mode</p>
          </div>
          <button
            onClick={() => {
              useStore.getState().setIsDemoData(false);
              navigate('/upload');
            }}
            className="shrink-0 text-[10px] font-semibold px-2.5 py-1.5 rounded-lg bg-primary text-primary-foreground hover:opacity-90 transition-opacity whitespace-nowrap"
          >
            Connect Broker
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-xs font-medium tracking-wider uppercase text-muted-foreground">Connected Brokers</h3>
        {availableBrokers.length > 0 && (
          <button
            onClick={() => { resetAddDialog(); setAddDialogOpen(true); }}
            className="flex items-center gap-1 text-xs text-primary hover:underline"
          >
            <Plus className="w-3 h-3" />
            Add Broker
          </button>
        )}
      </div>

      {existingBrokers.length === 0 && (
        <p className="text-xs text-muted-foreground">No broker data loaded.</p>
      )}

      {existingBrokers.map(brokerId => {
        const entry = brokerData[brokerId];
        const info = BROKERS[brokerId];
        const tradeCount = entry.pnl
          ? entry.pnl.deliveryTrades.length + entry.pnl.intradayTrades.length + entry.pnl.derivativeTrades.length
          : 0;

        return (
          <div key={brokerId} className="flex items-center gap-3 p-3 border rounded-lg border-border bg-muted/20">
            <div className="w-2 h-6 rounded-full" style={{ backgroundColor: info.color }} />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-foreground">{info.name}</p>
              <p className="text-[10px] text-muted-foreground truncate">
                {tradeCount} trades • {entry.holdings.length} holdings
              </p>
            </div>
            <button
              onClick={() => setRemoveDialog(brokerId)}
              className="p-1.5 rounded-lg hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-colors"
              title="Remove broker data"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        );
      })}

      {/* Add Broker Dialog */}
      <Dialog open={addDialogOpen} onOpenChange={setAddDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Add Broker</DialogTitle>
            <DialogDescription>Upload Tax P&L and Holdings files from a new broker.</DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div>
              <label className="text-xs text-muted-foreground">Broker</label>
              <select
                value={selectedBroker}
                onChange={(e) => setSelectedBroker(e.target.value as BrokerType)}
                disabled={pnlDone}
                className="w-full px-3 py-2 mt-1 text-sm border rounded-lg bg-muted border-border text-foreground"
              >
                {availableBrokers.map(b => (
                  <option key={b} value={b}>{BROKERS[b].name}</option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <MiniUpload
                label={BROKERS[selectedBroker].pnlLabel}
                accept={BROKERS[selectedBroker].pnlAccept}
                done={pnlDone}
                uploading={pnlUploading}
                fileName={pnlFileName}
                onFile={handlePnlFile}
              />
              {!needsPassword ? (
                <MiniUpload
                  label={BROKERS[selectedBroker].holdingsLabel}
                  accept={BROKERS[selectedBroker].holdingsAccept}
                  done={holdingsDone}
                  uploading={holdingsUploading}
                  fileName={holdingsFileName}
                  onFile={handleHoldingsFile}
                  optional
                />
              ) : (
                <div className="p-3 space-y-2 border rounded-lg border-warning/30 bg-warning/5">
                  <div className="flex items-center gap-1">
                    <Lock className="w-3 h-3 text-warning" />
                    <span className="text-[10px] font-medium">Password</span>
                  </div>
                  <Input
                    type="password"
                    placeholder="PAN"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && pendingFile && handleHoldingsFile(pendingFile, password)}
                    className="text-xs h-7"
                    autoFocus
                  />
                  <button
                    onClick={() => pendingFile && handleHoldingsFile(pendingFile, password)}
                    disabled={!password}
                    className="w-full py-1 text-xs rounded bg-primary text-primary-foreground disabled:opacity-30"
                  >
                    Unlock
                  </button>
                </div>
              )}
            </div>

            {error && <p className="text-xs text-destructive">{error}</p>}

            <button
              onClick={handleSave}
              disabled={!pnlDone}
              className="w-full py-2.5 rounded-lg bg-primary text-primary-foreground text-sm font-medium hover:opacity-90 disabled:opacity-30"
            >
              Add {BROKERS[selectedBroker].name} Data
            </button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Remove Confirmation */}
      <AlertDialog open={!!removeDialog} onOpenChange={() => setRemoveDialog(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <Trash2 className="w-4 h-4 text-destructive" />
              Remove {removeDialog ? BROKERS[removeDialog as BrokerType]?.name : ''} data?
            </AlertDialogTitle>
            <AlertDialogDescription>
              This will remove all trades and holdings from this broker. Your data from other brokers will be preserved.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => removeDialog && handleRemove(removeDialog)}
            >
              Remove
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function MiniUpload({
  label, accept, done, uploading, fileName, onFile, optional,
}: {
  label: string;
  accept: string;
  done: boolean;
  uploading: boolean;
  fileName: string;
  onFile: (f: File) => void;
  optional?: boolean;
}) {
  const inputId = `dialog-upload-${label.replace(/\s/g, '-')}`;

  return (
    <div
      onClick={() => !done && document.getElementById(inputId)?.click()}
      className={`p-3 rounded-lg flex flex-col items-center justify-center gap-1.5 min-h-[80px] cursor-pointer transition-all
        ${done ? 'border border-primary/30 bg-primary/5' : 'border border-dashed border-primary/20 hover:border-primary/40'}`}
    >
      <input id={inputId} type="file" accept={accept} className="hidden" onChange={(e) => {
        const f = e.target.files?.[0];
        if (f) onFile(f);
      }} />

      {!uploading && !done && (
        <>
          <FileSpreadsheet className="w-4 h-4 text-primary" />
          <p className="text-[10px] text-center text-muted-foreground">{label}</p>
          {optional && <p className="text-[8px] text-muted-foreground/50">(Optional)</p>}
        </>
      )}

      {uploading && (
        <div className="w-16 h-1 overflow-hidden rounded-full bg-muted">
          <div className="h-full bg-primary rounded-full animate-[pulse_1s_ease-in-out_infinite]" style={{ width: '70%' }} />
        </div>
      )}

      {done && (
        <>
          <Check className="w-4 h-4 text-primary" />
          <p className="text-[10px] text-primary font-medium truncate max-w-full">{fileName}</p>
        </>
      )}
    </div>
  );
}
