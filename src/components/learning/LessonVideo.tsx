import { useMemo, useState } from 'react';

type LessonVideoProps = {
  lessonNumber: number;
  title: string;
};

export default function LessonVideo({ lessonNumber, title }: LessonVideoProps) {
  const [missing, setMissing] = useState(lessonNumber === 8);

  const src = useMemo(
    () => `${import.meta.env.BASE_URL}videos/${lessonNumber}.mp4`,
    [lessonNumber],
  );

  if (missing) {
    return (
      <div className="rounded-xl border border-border bg-card/40 p-4">
        <p className="text-sm font-semibold text-foreground">{title} — lesson video</p>
        <p className="text-sm text-muted-foreground mt-1">
          Video is not available for this lesson yet.
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-border bg-card/40 p-4 space-y-3">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-semibold text-foreground">Lesson video</p>
        <p className="text-[11px] text-muted-foreground truncate">{title}</p>
      </div>

      <div className="aspect-video w-full overflow-hidden rounded-lg border border-border bg-muted/10">
        <video
          className="h-full w-full"
          src={src}
          controls
          playsInline
          preload="metadata"
          onError={() => setMissing(true)}
        />
      </div>
    </div>
  );
}
