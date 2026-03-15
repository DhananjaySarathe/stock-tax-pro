import { useState } from 'react';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Copy, Download, Check } from 'lucide-react';
import { buildCASummaryText, type ItrExportData } from '@/lib/itrExportUtils';

interface Props {
  open: boolean;
  onClose: () => void;
  exportData: ItrExportData;
  onDownloadPdf: () => void;
  isPdfLoading: boolean;
}

export function ShareCAModal({ open, onClose, exportData, onDownloadPdf, isPdfLoading }: Props) {
  const [copied, setCopied] = useState(false);
  const summaryText = buildCASummaryText(exportData);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(summaryText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback for browsers without clipboard API
      const ta = document.createElement('textarea');
      ta.value = summaryText;
      ta.style.position = 'fixed';
      ta.style.left = '-9999px';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) onClose(); }}>
      <DialogContent className="max-w-2xl w-full">
        <DialogHeader>
          <DialogTitle>Share with Chartered Accountant</DialogTitle>
          <DialogDescription>
            A formatted summary of your FY {exportData.selectedFY} tax data — ready to forward via email.
          </DialogDescription>
        </DialogHeader>

        {/* Instructions */}
        <div className="rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          <strong>How to use:</strong> Copy the summary below and paste it into an email to your CA,
          or use the PDF download for a branded report.
        </div>

        {/* Preview */}
        <ScrollArea className="h-64 rounded-md border bg-muted/30">
          <pre className="p-4 text-xs font-mono text-foreground/80 whitespace-pre">{summaryText}</pre>
        </ScrollArea>

        {/* Actions */}
        <div className="flex flex-col sm:flex-row gap-2 pt-1">
          <Button
            variant="outline"
            className="flex-1 gap-2"
            onClick={handleCopy}
          >
            {copied ? <Check className="h-4 w-4 text-green-600" /> : <Copy className="h-4 w-4" />}
            {copied ? 'Copied!' : 'Copy Summary Text'}
          </Button>

          <Button
            className="flex-1 gap-2 bg-primary text-primary-foreground hover:bg-primary/90"
            onClick={() => { onDownloadPdf(); onClose(); }}
            disabled={isPdfLoading}
          >
            {isPdfLoading ? (
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
            ) : (
              <Download className="h-4 w-4" />
            )}
            {isPdfLoading ? 'Generating PDF…' : 'Download PDF Report'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
