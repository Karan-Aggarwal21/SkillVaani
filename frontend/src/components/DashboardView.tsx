'use client';

import type { CourseDetail, LearnerProgress, Lesson, ScreenId } from '@/types/skillvaani';
import { Icon } from './Icon';

export function DashboardView({
  course,
  progress,
  languageLabel,
  generatedLessons,
  onNavigate,
  onOpenLesson,
  onOpenGenerated,
}: {
  course: CourseDetail;
  progress: LearnerProgress;
  languageLabel: string;
  generatedLessons: Lesson[];
  onNavigate: (screen: ScreenId) => void;
  onOpenLesson: (lessonId: string) => void;
  onOpenGenerated: (lesson: Lesson) => void;
}) {
  const total = course.lessons.length;
  const completed = course.lessons.filter((l) =>
    progress.completedLessonIds.includes(l.id),
  ).length;
  const pct = total ? Math.round((completed / total) * 100) : 0;
  const active =
    course.lessons.find((l) => l.id === progress.currentLessonId) ?? course.lessons[0];

  return (
    <div className="flex flex-col gap-6 px-4 pt-4 md:px-0 md:pt-0">
      {/* Mobile Header */}
      <header className="flex items-center justify-between gap-2 pb-3 border-b border-light-outline-variant md:hidden">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-light-primary text-light-on-primary flex items-center justify-center shrink-0">
            <Icon name={course.icon} className="text-[20px]" fill />
          </div>
          <div className="min-w-0">
            <span className="font-label text-[12px] text-light-on-surface-variant block">
              SkillVaani
            </span>
            <h1 className="font-title text-[17px] font-bold text-light-on-surface leading-tight truncate">
              {course.title}
            </h1>
          </div>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('onboarding')}
          className="inline-flex items-center gap-1.5 min-h-[40px] px-3 rounded-full bg-light-surface-container-low border border-light-outline-variant text-light-on-surface shrink-0"
        >
          <Icon name="translate" className="text-[16px] text-light-primary" />
          <span className="font-label text-[13px] font-semibold">{languageLabel}</span>
        </button>
      </header>

      {/* Simple 3-Step Guide for New Users */}
      <section className="bg-primary-soft border border-light-primary/25 rounded-2xl p-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <Icon name="route" className="text-light-primary text-[22px] shrink-0" fill />
          <p className="font-body text-[13px] text-light-on-surface">
            <strong>How it works:</strong> Create a custom lesson for your machine (or pick one below) → Listen in{' '}
            <strong>{languageLabel}</strong> → Ask follow-up doubts by voice.
          </p>
        </div>
      </section>

      {/* Primary Cards: Custom AI Lesson + Course Progress */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <article className="w-full ivory-blockprint border-2 border-light-secondary-container rounded-3xl p-4 flex flex-col justify-between gap-3 shadow-sm">
          <div className="flex items-start justify-between gap-2">
            <div>
              <span className="font-label text-[12px] font-semibold text-light-secondary uppercase tracking-wide">
                Recommended · Custom Voice Lesson
              </span>
              <h2 className="font-headline text-[22px] font-semibold text-light-on-surface mt-0.5">
                Need help with a specific machine?
              </h2>
              <p className="font-body text-[13px] text-light-on-surface-variant mt-1">
                Tell us your trade, brand &amp; problem — get a custom voice lesson in {languageLabel}.
              </p>
            </div>
            <div className="w-11 h-11 rounded-2xl bg-saffron-soft text-light-secondary flex items-center justify-center shrink-0">
              <Icon name="handyman" className="text-[22px]" fill />
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('create')}
            className="w-full inline-flex items-center justify-center gap-2 min-h-[48px] px-4 rounded-2xl bg-light-secondary text-light-on-secondary hover:opacity-95 active:scale-95"
          >
            <Icon name="auto_awesome" className="text-[20px]" fill />
            <span className="font-label text-[15px] font-bold">Create Custom Voice Lesson</span>
          </button>
        </article>

        <article className="w-full bg-light-primary-container text-light-on-primary-container rounded-3xl p-4 flex flex-col justify-between gap-3 shadow-sm">
          <div className="flex items-start justify-between gap-2">
            <div>
              <span className="font-label text-[13px] text-saffron-soft block">
                Starter Course Progress
              </span>
              <h2 className="font-headline text-[22px] font-semibold text-light-on-primary mt-0.5 tabular-nums">
                {completed} of {total} lessons completed
              </h2>
            </div>
            <div className="w-11 h-11 rounded-full bg-light-primary flex items-center justify-center shrink-0 border border-light-outline-variant">
              <span className="font-mono text-[13px] text-light-on-primary tabular-nums">{pct}%</span>
            </div>
          </div>
          <div className="w-full h-3 rounded-full bg-light-primary overflow-hidden">
            <div
              className="h-full rounded-full bg-light-secondary-container"
              style={{ width: `${pct}%` }}
            />
          </div>
          <button
            type="button"
            onClick={() => onOpenLesson(active.id)}
            className="w-full inline-flex items-center justify-center gap-2 min-h-[48px] px-4 rounded-2xl bg-light-secondary-container text-light-on-secondary-container hover:opacity-95 active:scale-95 transition-all"
          >
            <Icon name="play_circle" className="text-[22px]" fill />
            <span className="font-label text-[15px] font-bold">
              Continue Lesson {active.number}
            </span>
          </button>
        </article>
      </div>

      {/* Saved Custom Lessons */}
      {generatedLessons.length > 0 && (
        <section className="flex flex-col gap-2.5" aria-label="Your Custom Lessons">
          <div className="flex items-center justify-between">
            <h2 className="font-headline text-[22px] font-semibold text-light-on-surface">
              Your Custom Lessons
            </h2>
            <span className="font-label text-[13px] text-light-on-surface-variant">
              {generatedLessons.length} saved
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {generatedLessons.slice(0, 6).map((gl) => (
              <article
                key={gl.id}
                className="w-full bg-light-surface-container-lowest border border-light-outline-variant rounded-2xl p-3 flex items-center gap-3 shadow-sm"
              >
                <div className="w-11 h-11 rounded-xl bg-saffron-soft text-light-secondary flex items-center justify-center shrink-0">
                  <Icon name={gl.icon || 'handyman'} className="text-[20px]" fill />
                </div>
                <div className="flex-1 min-w-0">
                  <span className="font-label text-[12px] text-light-secondary block truncate">
                    {gl.context?.niche || 'Custom'} · {gl.context?.brand || 'AI Lesson'}
                  </span>
                  <h3 className="font-title text-[15px] font-semibold text-light-on-surface truncate">
                    {gl.title}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenGenerated(gl)}
                  aria-label={`Play ${gl.title}`}
                  className="inline-flex items-center justify-center w-11 h-11 rounded-full bg-light-primary text-light-on-primary shrink-0"
                >
                  <Icon name="play_arrow" className="text-[20px]" fill />
                </button>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* Curated Starter Lessons */}
      <section className="flex flex-col gap-3" aria-label="All Lessons">
        <div className="flex items-center justify-between">
          <h2 className="font-headline text-[22px] font-semibold text-light-on-surface">
            {course.title} Lessons
          </h2>
          <span className="font-label text-[13px] text-light-on-surface-variant tabular-nums">
            {total} audio lessons
          </span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {course.lessons.map((lesson) => {
            const isDone = progress.completedLessonIds.includes(lesson.id);
            const isCurrent = lesson.id === active.id;
            return (
              <article
                key={lesson.id}
                className={`w-full bg-light-surface-container-lowest ${
                  isCurrent
                    ? 'border-2 border-light-primary'
                    : 'border border-light-outline-variant'
                } rounded-[20px] p-4 flex items-center justify-between gap-3 shadow-sm`}
              >
                <div className="flex items-start gap-3 flex-1 min-w-0">
                  <div
                    className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${
                      isDone
                        ? 'bg-success-container text-on-success-container'
                        : isCurrent
                        ? 'bg-saffron-soft text-light-secondary'
                        : 'bg-light-surface-container-low text-light-on-surface-variant'
                    }`}
                  >
                    <Icon
                      name={isDone ? 'check_circle' : lesson.icon}
                      className="text-[22px]"
                      fill={isDone}
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <span
                      className={`font-label text-[12px] flex items-center gap-1 ${
                        isDone
                          ? 'text-success'
                          : isCurrent
                          ? 'text-light-secondary'
                          : 'text-light-on-surface-variant'
                      }`}
                    >
                      Lesson {lesson.number} ·{' '}
                      {isDone ? 'Completed' : isCurrent ? 'In Progress' : 'Audio lesson'}
                    </span>
                    <h3 className="font-title text-[16px] font-semibold text-light-on-surface truncate">
                      {lesson.title}
                    </h3>
                    <p className="font-body text-[13px] text-light-on-surface-variant tabular-nums">
                      {lesson.durationLabel}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenLesson(lesson.id)}
                  aria-label={`Play Lesson ${lesson.number}`}
                  className={`inline-flex items-center justify-center w-12 h-12 rounded-full shrink-0 ${
                    isCurrent
                      ? 'bg-light-primary text-light-on-primary'
                      : isDone
                      ? 'bg-primary-soft text-light-primary'
                      : 'bg-light-surface-container-low text-light-on-surface-variant'
                  }`}
                >
                  <Icon name="play_arrow" className="text-[20px]" fill />
                </button>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
