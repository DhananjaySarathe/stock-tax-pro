import { useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, useInView } from 'framer-motion';
import { ArrowRight, BookOpen, CheckCircle2, GraduationCap, Video } from 'lucide-react';
import { cn } from '@/lib/utils';

const LESSONS = [
  { n: 1, title: 'What is Tax Loss Harvesting?' },
  { n: 2, title: 'How Capital Gains Tax Works in India' },
  { n: 3, title: 'The Offset Rules (Most Important)' },
  { n: 4, title: 'Using the ₹1,25,000 LTCG Exemption' },
  { n: 5, title: 'Carry Forward Losses — 8-Year Rule' },
  { n: 6, title: 'Wash Sale Rule — 30-Day Rebuy' },
  { n: 7, title: 'Grandfathering (Jan 31, 2018 Cost)' },
  { n: 8, title: 'Timing Your Harvest Right' },
  { n: 9, title: 'Common Mistakes to Avoid' },
  { n: 10, title: 'How to Harvest Using StockTax Pro' },
];

export default function LearningSection({ className }: { className?: string }) {
  const ref = useRef<HTMLElement | null>(null);
  const isInView = useInView(ref, { once: true, margin: '-120px' });
  const navigate = useNavigate();

  return (
    <section ref={ref} className={cn('py-20 px-6 relative overflow-hidden', className)}>
      <div className="max-w-7xl mx-auto relative z-10">
        <motion.div
          className="text-center mb-12"
          initial={{ opacity: 0, y: 18 }}
          animate={isInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.55 }}
        >
          <h2 className="text-3xl md:text-5xl font-bold tracking-tight mb-4">
            No idea about Tax Loss Harvesting?
          </h2>
          <p className="text-muted-foreground max-w-2xl mx-auto text-base md:text-lg">
            Learn it in 10 easy lessons — short videos + clean explanations.
          </p>
        </motion.div>

        <motion.div
          className="glassmorphism rounded-xl border border-border/60 p-6 md:p-8"
          initial={{ opacity: 0, y: 24 }}
          animate={isInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6, delay: 0.08 }}
        >
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
            <div className="md:col-span-7 space-y-4">
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-muted/30 border border-border w-fit">
                <GraduationCap className="w-4 h-4 text-primary" />
                <span className="text-xs font-mono uppercase tracking-widest text-muted-foreground">Learning Guide</span>
              </div>

              <h3 className="text-2xl md:text-3xl font-bold text-foreground tracking-tight">
                Tax Loss Harvesting — 10 Lesson Course
              </h3>
              <p className="text-sm md:text-base text-muted-foreground leading-relaxed">
                Understand offset rules, timing, common mistakes, and how to apply everything inside StockTax Pro.
              </p>

              <div className="space-y-2">
                {[
                  { icon: Video, text: 'Lesson videos mapped to each chapter' },
                  { icon: BookOpen, text: 'Structured chapters + searchable content' },
                  { icon: CheckCircle2, text: 'Progress tracking saved locally' },
                ].map(({ icon: Icon, text }) => (
                  <div key={text} className="flex items-start gap-2">
                    <Icon className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                    <p className="text-sm text-muted-foreground">{text}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="md:col-span-5">
              <div className="rounded-xl border border-border bg-card/40 p-5 space-y-3">
                <p className="text-sm font-semibold text-foreground">Start learning now</p>
                <p className="text-sm text-muted-foreground">
                  Open the course in a dedicated page (no dashboard sidebar).
                </p>
                <button
                  type="button"
                  onClick={() => navigate('/learning')}
                  className="w-full h-11 px-4 bg-primary text-primary-foreground font-semibold rounded-lg hover:opacity-90 transition-opacity flex items-center justify-center gap-2"
                >
                  Open Learning Guide <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          <div className="mt-6 pt-6 border-t border-border/50">
            <div className="flex items-center justify-between gap-3 mb-3">
              <p className="text-sm font-semibold text-foreground">Jump to a lesson</p>
              <p className="text-xs text-muted-foreground">10 lessons</p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
              {LESSONS.map((l) => (
                <button
                  key={l.n}
                  type="button"
                  onClick={() => navigate(`/learning?lesson=${l.n}`)}
                  className="rounded-lg border border-border bg-card/30 hover:bg-card/50 transition-colors px-3 py-2 text-left"
                >
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-mono text-primary tabular-nums">
                      {String(l.n).padStart(2, '0')}
                    </span>
                    <span className="text-xs text-muted-foreground truncate">{l.title}</span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
