import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, CheckCircle2, ChevronLeft, ChevronRight, TrendingUp } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { LEARNING_CHAPTERS } from '@/pages/dashboard/LearningGuide';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import LessonVideo from '@/components/learning/LessonVideo';

const PROGRESS_KEY = 'tlh-learning-progress';
const VISITED_KEY = 'tlh-learning-visited';

function useCourseProgress() {
  const [readIds, setReadIds] = useState<Set<string>>(() => {
    try {
      const raw = localStorage.getItem(PROGRESS_KEY);
      return raw ? new Set(JSON.parse(raw) as string[]) : new Set();
    } catch {
      return new Set();
    }
  });

  const markRead = useCallback((id: string) => {
    setReadIds((prev) => {
      if (prev.has(id)) return prev;
      const next = new Set(prev);
      next.add(id);
      try {
        localStorage.setItem(PROGRESS_KEY, JSON.stringify([...next]));
      } catch {
        // noop
      }
      return next;
    });
  }, []);

  return { readIds, markRead };
}

export default function LearningCourse() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { readIds, markRead } = useCourseProgress();

  useEffect(() => {
    try {
      localStorage.setItem(VISITED_KEY, '1');
    } catch {
      // noop
    }
  }, []);

  const chapters = LEARNING_CHAPTERS;

  const totalLessons = chapters.length;
  const lessonFromUrl = Number(searchParams.get('lesson') || '1');
  const currentLessonNumber = Number.isFinite(lessonFromUrl)
    ? Math.min(Math.max(1, lessonFromUrl), totalLessons)
    : 1;
  const currentIndex = currentLessonNumber - 1;

  const current = chapters[currentIndex];

  const progress = useMemo(() => {
    if (totalLessons === 0) return 0;
    return Math.round((readIds.size / totalLessons) * 100);
  }, [readIds.size, totalLessons]);

  useEffect(() => {
    if (!current) return;
    markRead(current.id);
  }, [current?.id, markRead]);

  const goToLesson = (n: number) => {
    setSearchParams({ lesson: String(n) });
  };

  const goPrev = () => {
    if (currentLessonNumber <= 1) return;
    goToLesson(currentLessonNumber - 1);
  };

  const goNext = () => {
    if (currentLessonNumber >= totalLessons) return;
    goToLesson(currentLessonNumber + 1);
  };

  return (
    <div className="min-h-screen bg-background grid-bg">
      <header className="sticky top-0 z-40 bg-background/85 backdrop-blur-xl border-b border-border">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Button
              type="button"
              variant="ghost"
              className="gap-2"
              onClick={() => navigate('/landing')}
            >
              <ArrowLeft className="w-4 h-4" />
              Back
            </Button>

            <Link to="/landing" className="flex items-center gap-2 min-w-0">
              <TrendingUp className="w-5 h-5 text-primary shrink-0" />
              <span className="text-sm font-bold tracking-tight text-foreground truncate">
                StockTax Pro
              </span>
            </Link>
          </div>

          <Button type="button" onClick={() => navigate('/upload')} className="shrink-0">
            Get Started
          </Button>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-6 py-8 space-y-6">
        <div className="space-y-2">
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-foreground">
            No idea about Tax Loss Harvesting? Learn it in 10 easy lessons.
          </h1>
          <p className="text-sm md:text-base text-muted-foreground">
            Watch the video for each lesson, then read the explanation.
          </p>
        </div>

        <div className="rounded-xl border border-border bg-card/40 p-4 space-y-2">
          <div className="flex items-center justify-between gap-3">
            <p className="text-sm text-muted-foreground">Progress</p>
            <p className="text-sm font-semibold text-foreground">
              {readIds.size} / {totalLessons} lessons
            </p>
          </div>
          <Progress value={progress} className="h-2" />
        </div>

        <div className="flex gap-2 overflow-x-auto pb-1">
          {chapters.map((ch, idx) => {
            const n = idx + 1;
            const active = n === currentLessonNumber;
            const isRead = readIds.has(ch.id);
            return (
              <button
                key={ch.id}
                type="button"
                onClick={() => goToLesson(n)}
                className={`shrink-0 rounded-lg border px-3 py-2 text-left transition-colors ${
                  active
                    ? 'border-primary/40 bg-primary/[0.10]'
                    : 'border-border bg-card/30 hover:bg-card/50'
                }`}
                aria-current={active ? 'page' : undefined}
              >
                <div className="flex items-center gap-2">
                  <span className={`text-xs font-mono tabular-nums ${active ? 'text-primary' : 'text-muted-foreground'}`}>
                    {ch.n}
                  </span>
                  <span className="text-xs text-muted-foreground">{ch.readTime}</span>
                  {isRead && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />}
                </div>
                <p className="mt-1 text-sm font-semibold text-foreground max-w-[220px] truncate">
                  {ch.title}
                </p>
              </button>
            );
          })}
        </div>

        {current && (
          <div className="rounded-xl border border-border bg-card/40 p-5 md:p-6 space-y-4">
            <div className="space-y-1">
              <p className="text-xs font-mono text-muted-foreground">
                Lesson {current.n} of {String(totalLessons).padStart(2, '0')}
              </p>
              <h2 className="text-xl md:text-2xl font-bold text-foreground tracking-tight">
                {current.title}
              </h2>
              <p className="text-sm text-muted-foreground">{current.teaser}</p>
            </div>

            <LessonVideo lessonNumber={Number(current.n)} title={current.title} />

            <div>{current.content}</div>

            <div className="flex items-center justify-between gap-3 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={goPrev}
                disabled={currentLessonNumber <= 1}
                className="gap-2"
              >
                <ChevronLeft className="w-4 h-4" />
                Previous
              </Button>
              <Button
                type="button"
                onClick={goNext}
                disabled={currentLessonNumber >= totalLessons}
                className="gap-2"
              >
                Next
                <ChevronRight className="w-4 h-4" />
              </Button>
            </div>

            <div className="flex items-center justify-between gap-3 border-t border-border/50 pt-4">
              <Button type="button" variant="ghost" onClick={() => navigate('/landing')} className="gap-2">
                <ArrowLeft className="w-4 h-4" />
                Back to Landing
              </Button>
              <Button type="button" variant="secondary" onClick={() => navigate('/upload')} className="gap-2">
                Start using the app <ArrowRight className="w-4 h-4" />
              </Button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
