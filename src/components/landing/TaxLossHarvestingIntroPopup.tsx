import { useEffect, useMemo, useRef } from 'react';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';

type TaxLossHarvestingIntroPopupProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export default function TaxLossHarvestingIntroPopup({
  open,
  onOpenChange,
}: TaxLossHarvestingIntroPopupProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const videoSrc = useMemo(() => `${import.meta.env.BASE_URL}tutorial.mp4`, []);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    if (open) {
      try {
        video.currentTime = 0;
      } catch {
        // noop
      }

      void video.play().catch(() => {
        // Autoplay with sound can be blocked by the browser.
      });
      return;
    }

    video.pause();
    try {
      video.currentTime = 0;
    } catch {
      // noop
    }
  }, [open]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[95vw] max-w-4xl p-0 overflow-hidden">
        <div className="p-6 pb-4">
          <DialogHeader>
            <DialogTitle>What is Tax Loss Harvesting?</DialogTitle>
            <DialogDescription>
              A quick explainer so you can decide what to sell, and when.
            </DialogDescription>
          </DialogHeader>
        </div>

        <div className="px-6 pb-4">
          <div className="aspect-video w-full overflow-hidden rounded-lg border border-border bg-muted/20">
            <video
              ref={videoRef}
              className="h-full w-full"
              src={videoSrc}
              autoPlay
              playsInline
              controls
              preload="auto"
            />
          </div>
        </div>

        <DialogFooter className="px-6 pb-6">
          <DialogClose asChild>
            <Button type="button" variant="secondary">
              Close
            </Button>
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
