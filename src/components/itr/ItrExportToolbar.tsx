import { useState } from 'react';
import { pdf } from '@react-pdf/renderer';
import { FileText, FileSpreadsheet, ClipboardList, Share2, ChevronDown } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useToast } from '@/hooks/use-toast';
import { useIsMobile } from '@/hooks/use-mobile';
import { ItrPdfDocument } from './ItrPdfDocument';
import { ShareCAModal } from './ShareCAModal';
import {
  exportToExcel, copySchedule112AToClipboard, type ItrExportData,
} from '@/lib/itrExportUtils';

interface Props {
  exportData: ItrExportData;
}

export function ItrExportToolbar({ exportData }: Props) {
  const { toast } = useToast();
  const isMobile = useIsMobile();

  const [pdfLoading,   setPdfLoading]   = useState(false);
  const [excelLoading, setExcelLoading] = useState(false);
  const [copyLoading,  setCopyLoading]  = useState(false);
  const [shareOpen,    setShareOpen]    = useState(false);

  const handlePdf = async () => {
    setPdfLoading(true);
    try {
      const blob = await pdf(<ItrPdfDocument {...exportData} />).toBlob();
      const url  = URL.createObjectURL(blob);
      const a    = document.createElement('a');
      a.href     = url;
      a.download = `StockTaxPro_ITR_FY${exportData.selectedFY.replace('/', '-')}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
      toast({ title: 'PDF downloaded', description: 'ITR Summary PDF saved to Downloads.' });
    } catch (err) {
      console.error(err);
      toast({ title: 'PDF generation failed', description: 'Please try again.', variant: 'destructive' });
    } finally {
      setPdfLoading(false);
    }
  };

  const handleExcel = () => {
    setExcelLoading(true);
    try {
      exportToExcel(exportData);
      toast({ title: 'Excel exported', description: '4-sheet workbook saved to Downloads.' });
    } catch (err) {
      console.error(err);
      toast({ title: 'Excel export failed', description: 'Please try again.', variant: 'destructive' });
    } finally {
      setExcelLoading(false);
    }
  };

  const handleCopy112A = async () => {
    setCopyLoading(true);
    try {
      await copySchedule112AToClipboard(exportData.ltcgTrades);
      toast({
        title: '112A data copied',
        description: 'Paste into ITR portal or Excel to complete Schedule 112A.',
      });
    } catch {
      toast({ title: 'Copy failed', description: 'Browser blocked clipboard access.', variant: 'destructive' });
    } finally {
      setCopyLoading(false);
    }
  };

  const handleShare = () => setShareOpen(true);

  // Mobile: single dropdown
  if (isMobile) {
    return (
      <>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button className="w-full gap-2 bg-primary text-primary-foreground hover:bg-primary/90">
              Export ITR Data
              <ChevronDown className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent className="w-52">
            <DropdownMenuItem onSelect={handlePdf} disabled={pdfLoading} className="gap-2">
              <FileText className="h-4 w-4" />
              {pdfLoading ? 'Generating PDF...' : 'Download PDF'}
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={handleExcel} disabled={excelLoading} className="gap-2">
              <FileSpreadsheet className="h-4 w-4" />
              {excelLoading ? 'Exporting...' : 'Export to Excel'}
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={handleCopy112A} disabled={copyLoading} className="gap-2">
              <ClipboardList className="h-4 w-4" />
              {copyLoading ? 'Copying...' : 'Copy Schedule 112A'}
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={handleShare} className="gap-2">
              <Share2 className="h-4 w-4" />
              Share with CA
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        <ShareCAModal
          open={shareOpen}
          onClose={() => setShareOpen(false)}
          exportData={exportData}
          onDownloadPdf={handlePdf}
          isPdfLoading={pdfLoading}
        />
      </>
    );
  }

  // Desktop: card with 4 inline buttons
  return (
    <>
      <Card className="border-border/50 bg-card/50 backdrop-blur-sm">
        <CardContent className="flex flex-wrap items-center gap-3 py-4">
          <span className="text-sm font-medium text-muted-foreground mr-2">Export ITR Data:</span>

          <Button
            className="gap-2 bg-primary text-primary-foreground hover:bg-primary/90"
            onClick={handlePdf}
            disabled={pdfLoading}
          >
            {pdfLoading ? (
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
            ) : (
              <FileText className="h-4 w-4" />
            )}
            {pdfLoading ? 'Generating...' : 'PDF'}
          </Button>

          <Button variant="outline" className="gap-2" onClick={handleExcel} disabled={excelLoading}>
            {excelLoading ? (
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
            ) : (
              <FileSpreadsheet className="h-4 w-4" />
            )}
            {excelLoading ? 'Exporting...' : 'Excel'}
          </Button>

          <Button variant="outline" className="gap-2" onClick={handleCopy112A} disabled={copyLoading}>
            {copyLoading ? (
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
            ) : (
              <ClipboardList className="h-4 w-4" />
            )}
            {copyLoading ? 'Copying...' : 'Copy 112A'}
          </Button>

          <Button variant="outline" className="gap-2" onClick={handleShare}>
            <Share2 className="h-4 w-4" />
            Share with CA
          </Button>
        </CardContent>
      </Card>

      <ShareCAModal
        open={shareOpen}
        onClose={() => setShareOpen(false)}
        exportData={exportData}
        onDownloadPdf={handlePdf}
        isPdfLoading={pdfLoading}
      />
    </>
  );
}
