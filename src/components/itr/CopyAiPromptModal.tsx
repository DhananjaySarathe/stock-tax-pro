import { useEffect, useState } from 'react';
import { Copy, Check, Sparkles, ArrowRight } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';

export function CopyAiPromptModal({
  open,
  onClose,
  detailedPrompt,
  visualPrompt,
}: {
  open: boolean;
  onClose: () => void;
  detailedPrompt: string;
  visualPrompt: string;
}) {
  const { toast } = useToast();
  const [copied, setCopied] = useState(false);
  const [tab, setTab] = useState<'detailed' | 'visual'>('detailed');

  const activePrompt = tab === 'detailed' ? detailedPrompt : visualPrompt;

  useEffect(() => {
    if (open) {
      setCopied(false);
      setTab('detailed');
    }
  }, [open]);

  useEffect(() => {
    if (open) setCopied(false);
  }, [open, tab]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(activePrompt);
      setCopied(true);
      toast({
        title: 'Prompt copied',
        description: 'Paste into Claude for best results (Gemini/ChatGPT also works).',
      });
    } catch (e) {
      console.error(e);
      toast({
        title: 'Copy failed',
        description: 'Your browser blocked clipboard access. Select all text and copy manually.',
        variant: 'destructive',
      });
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        if (!v) onClose();
      }}
    >
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <DialogTitle>Copy AI Prompt</DialogTitle>
          <DialogDescription>
            Choose a prompt style, copy it, and paste into Claude for best results. Gemini or ChatGPT also works.
            Prompts are intentionally compact (top positions + optimizer output), not your entire portfolio.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-2">
          <Tabs value={tab} onValueChange={(v) => setTab(v as any)} className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="detailed" className="text-xs">Detailed</TabsTrigger>
              <TabsTrigger value="visual" className="text-xs">Visual / Diagram</TabsTrigger>
            </TabsList>
          </Tabs>

          <div className="flex items-center justify-between gap-3">
            <div className="text-xs text-muted-foreground">Prompt ({tab === 'detailed' ? 'Detailed' : 'Visual / Diagram'})</div>
            <Button size="sm" onClick={handleCopy} className="gap-2">
              {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              {copied ? 'Copied' : 'Copy'}
            </Button>
          </div>
          <Textarea
            readOnly
            value={activePrompt}
            className="h-[420px] font-mono text-xs leading-relaxed"
          />

          {/* Visual guidance (NOT copied) */}
          <div className="p-3 text-xs border rounded-lg border-slate-800 bg-slate-900/30">
            <div className="flex items-center gap-2 font-semibold text-slate-200">
              <Sparkles className="w-4 h-4 text-primary" />
              Quick steps (for you)
            </div>
            <div className="mt-2 space-y-1.5 text-slate-400">
              <div className="flex items-start gap-2">
                <ArrowRight className="w-4 h-4 mt-0.5 text-slate-500" />
                <span>Paste into <span className="font-semibold text-slate-200">Claude</span> for best results (Gemini/ChatGPT also works).</span>
              </div>
              <div className="flex items-start gap-2">
                <ArrowRight className="w-4 h-4 mt-0.5 text-slate-500" />
                <span>Use <span className="font-semibold text-slate-200">Visual / Diagram</span> to get a dashboard-style answer on the first try.</span>
              </div>
              <div className="flex items-start gap-2">
                <ArrowRight className="w-4 h-4 mt-0.5 text-slate-500" />
                <span>After pasting, add: <span className="font-mono text-slate-200">"Give a sell list table + checklist. Keep it practical."</span></span>
              </div>
              <div className="flex items-start gap-2">
                <ArrowRight className="w-4 h-4 mt-0.5 text-slate-500" />
                <span>Ask the AI to list assumptions first (if any).</span>
              </div>
            </div>
            <div className="mt-2 text-[11px] text-slate-500 leading-relaxed">
              This box is just guidance for you — it is not included in the copied prompt.
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Close</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
