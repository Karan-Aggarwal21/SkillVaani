'use client';

import { localize, skillVaaniApi } from '@/lib/api';
import type { GradeResult, Lesson, ScreenId } from '@/types/skillvaani';
import { useState } from 'react';
import { Icon } from './Icon';

export function QuizView({
  lesson,
  languageCode,
  onFinish,
  onNavigate,
  onError,
}: {
  lesson: Lesson;
  languageCode: string;
  onFinish: (score: number, total: number) => void;
  onNavigate: (screen: ScreenId) => void;
  onError: (msg: string) => void;
}) {
  const [index, setIndex] = useState(0);
  const [result, setResult] = useState<GradeResult | null>(null);
  const [score, setScore] = useState(0);

  const questions = lesson.quiz;
  if (!questions.length) {
    return (
      <div className="px-4 pt-6 md:px-0">
        <p className="font-body text-[15px] text-light-on-surface-variant">
          No quiz questions available for this lesson.
        </p>
      </div>
    );
  }

  if (index >= questions.length) {
    return (
      <div className="flex flex-col gap-5 px-4 pt-4 md:px-0 md:pt-0">
        <header className="pb-3 border-b border-light-outline-variant">
          <span className="font-label text-[12px] text-light-primary block">Step 4 of 4</span>
          <h1 className="font-headline text-[24px] font-semibold text-light-on-surface">
            Quick Quiz Complete
          </h1>
        </header>
        <section className="bg-success-container text-on-success-container rounded-3xl p-6 flex flex-col items-center text-center gap-2 border border-success">
          <Icon name="verified" className="text-[44px] text-success" fill />
          <h2 className="font-headline text-[24px] font-bold">Well done!</h2>
          <p className="font-body text-[16px]">
            You got {score} out of {questions.length} right on {lesson.title}.
          </p>
        </section>
        <button
          type="button"
          onClick={() => onNavigate('dashboard')}
          className="w-full min-h-[56px] rounded-2xl bg-light-primary text-light-on-primary font-label text-[15px] font-bold inline-flex items-center justify-center gap-2"
        >
          <Icon name="arrow_back" className="text-[20px]" />
          Back to Home
        </button>
      </div>
    );
  }

  const q = questions[index];

  async function pickOption(optionId: string) {
    try {
      const graded = await skillVaaniApi.gradeQuiz({
        lessonId: lesson.id,
        questionId: q.id,
        optionId,
        languageCode,
      });
      setResult(graded);
      if (graded.correct) setScore((s) => s + 1);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Failed to grade quiz');
    }
  }

  function nextQuestion() {
    const next = index + 1;
    setIndex(next);
    setResult(null);
    if (next >= questions.length) {
      onFinish(score, questions.length);
    }
  }

  return (
    <div className="flex flex-col gap-5 px-4 pt-4 md:px-0 md:pt-0">
      <header className="pb-3 flex flex-col gap-3 border-b border-light-outline-variant">
        <div className="flex items-center justify-between gap-2">
          <div>
            <span className="font-label text-[12px] text-light-primary block">
              Step 4 of 4 · {lesson.title}
            </span>
            <h1 className="font-headline text-[24px] font-semibold text-light-on-surface">
              Quick Quiz
            </h1>
          </div>
          <span className="font-mono text-[13px] text-light-primary tabular-nums">
            Question {index + 1} / {questions.length}
          </span>
        </div>
        <div className="flex gap-1.5">
          {questions.map((_, i) => (
            <div
              key={i}
              className={`h-2.5 flex-1 rounded-full ${
                i < index
                  ? 'bg-success'
                  : i === index
                  ? 'bg-light-primary'
                  : 'bg-light-surface-container-high'
              }`}
            />
          ))}
        </div>
      </header>

      <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-3xl p-5 shadow-sm">
        <h2 className="font-title text-[18px] font-bold text-light-on-surface">
          {localize(q.question, languageCode)}
        </h2>
      </section>

      <section className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
        {q.options.map((opt) => {
          const selected = result?.selectedOptionId === opt.id;
          const isCorrect = result && opt.id === result.correctOptionId;
          const cls = isCorrect
            ? 'bg-success-container border-2 border-success'
            : selected && !result.correct
            ? 'bg-light-error-container border-2 border-light-error'
            : 'bg-light-surface-container-lowest border border-light-outline-variant hover:bg-light-surface-container-low';
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => void pickOption(opt.id)}
              className={`w-full ${cls} rounded-[20px] p-3.5 flex items-center gap-3 text-left`}
            >
              <div
                className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 border border-light-outline-variant ${
                  isCorrect
                    ? 'bg-success text-on-success'
                    : 'bg-light-surface-container-low text-light-on-surface-variant'
                }`}
              >
                <Icon name={opt.icon || 'build'} className="text-[22px]" fill />
              </div>
              <div className="flex-1 min-w-0">
                <span className="font-title text-[15px] font-semibold text-light-on-surface block">
                  {opt.label}
                </span>
                {isCorrect && (
                  <span className="font-label text-[12px] text-on-success-container">
                    Correct Answer
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </section>

      {result && (
        <section
          className={`rounded-2xl p-4 flex items-start gap-3 border ${
            result.correct
              ? 'bg-success-container text-on-success-container border-success'
              : 'bg-warning-container text-on-warning-container border-warning'
          }`}
        >
          <Icon name={result.correct ? 'verified' : 'lightbulb'} className="text-[22px]" fill />
          <div className="flex-1">
            <h3 className="font-title text-[15px] font-bold">
              {result.correct ? 'Well done! That’s right' : 'Not quite — remember this'}
            </h3>
            <p className="font-body text-[14px] mt-0.5">{result.explanation}</p>
          </div>
        </section>
      )}

      <button
        type="button"
        onClick={nextQuestion}
        className="w-full min-h-[54px] rounded-2xl bg-light-primary text-light-on-primary font-label text-[15px] font-bold inline-flex items-center justify-center gap-2"
      >
        <span>{index + 1 === questions.length ? 'Finish Quiz' : 'Next Question'}</span>
        <Icon name="arrow_forward" className="text-[20px]" />
      </button>
    </div>
  );
}
