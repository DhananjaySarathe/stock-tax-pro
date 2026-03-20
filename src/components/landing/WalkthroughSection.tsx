import { useEffect, useMemo, useRef, useState } from 'react';
import { motion, useInView } from 'framer-motion';
import { Volume2 } from 'lucide-react';

export default function WalkthroughSection() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const wasMutedRef = useRef(true);
  const isInView = useInView(sectionRef, { once: true, margin: '-120px' });
  const [isMuted, setIsMuted] = useState(true);

  const videoSrc = useMemo(() => `${import.meta.env.BASE_URL}videos/walkthrough.mp4`, []);

  useEffect(() => {
    if (!isInView) return;

    const v = videoRef.current;
    if (!v) return;

    void v.play().catch(() => {
      // Autoplay should work (muted), but ignore if blocked.
    });
  }, [isInView]);

  const restartAndPlay = () => {
    const v = videoRef.current;
    if (!v) return;

    try {
      v.currentTime = 0;
    } catch {
      // noop
    }

    void v.play().catch(() => {
      // ignore
    });
  };

  const handleVolumeChange = () => {
    const v = videoRef.current;
    if (!v) return;

    const nowMuted = v.muted || v.volume === 0;

    // If the user unmuted from the built-in controls, restart from beginning.
    if (wasMutedRef.current && !nowMuted) {
      restartAndPlay();
    }

    wasMutedRef.current = nowMuted;
    setIsMuted(nowMuted);
  };

  const handleUnmuteClick = () => {
    const v = videoRef.current;
    if (!v) return;

    v.muted = false;
    if (v.volume === 0) v.volume = 1;
    restartAndPlay();
    wasMutedRef.current = false;
    setIsMuted(false);
  };

  return (
    <section ref={sectionRef} className="py-20 px-6 relative overflow-hidden">
      <div className="max-w-7xl mx-auto relative">
        <motion.div
          className="text-center mb-10"
          initial={{ opacity: 0, y: 18 }}
          animate={isInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.55 }}
        >
          <h2 className="text-3xl md:text-5xl font-bold tracking-tight mb-4">
            Watch a quick <span className="text-primary">walkthrough</span>
          </h2>
          <p className="text-muted-foreground max-w-2xl mx-auto text-base md:text-lg">
            See how StockTax Pro turns raw broker files into a clean tax dashboard.
          </p>
        </motion.div>

        <motion.div
          className="glassmorphism rounded-xl p-3 md:p-4 border border-border/60"
          initial={{ opacity: 0, y: 28 }}
          animate={isInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6, delay: 0.08 }}
        >
          <div className="relative aspect-video w-full overflow-hidden rounded-lg border border-border bg-muted/10">
            <video
              ref={videoRef}
              className="h-full w-full"
              src={videoSrc}
              muted
              playsInline
              controls
              preload="metadata"
              onVolumeChange={handleVolumeChange}
            />

            {isMuted && (
              <button
                type="button"
                onClick={handleUnmuteClick}
                className="absolute left-4 bottom-4 inline-flex items-center gap-2 rounded-lg border border-border bg-background/80 backdrop-blur px-3 py-2 text-sm font-semibold text-foreground hover:bg-background"
              >
                <Volume2 className="w-4 h-4" />
                Unmute & restart
              </button>
            )}
          </div>
        </motion.div>
      </div>
    </section>
  );
}
