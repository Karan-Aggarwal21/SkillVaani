'use client';

import { localize, skillVaaniApi } from '@/lib/api';
import { t } from '@/lib/i18n';
import type { AskHistoryTurn, AskResult, Lesson } from '@/types/skillvaani';
import { useEffect, useRef, useState } from 'react';
import { Icon } from './Icon';

export function AskDoubtView({
  lesson,
  languageCode,
  playing,
  onSpeak,
  onTogglePlay,
  onError,
}: {
  lesson: Lesson;
  languageCode: string;
  playing: boolean;
  onSpeak: (text: string, label?: string) => void;
  onTogglePlay: () => void;
  onError: (msg: string) => void;
}) {
  const [questionDraft, setQuestionDraft] = useState('');
  const [askResult, setAskResult] = useState<AskResult | null>(null);
  const [history, setHistory] = useState<AskHistoryTurn[]>([]);
  const [listening, setListening] = useState(false);
  const [loading, setLoading] = useState(false);
  const recorderRef = useRef<MediaRecorder | null>(null);

  useEffect(() => {
    setHistory([]);
    setAskResult(null);
  }, [lesson.id, languageCode]);

  const suggestions = askResult?.suggestions ?? [
    ...lesson.quiz.slice(0, 2).map((q) => localize(q.question, languageCode)),
    ...lesson.keyTerms.slice(0, 1).map((tItem) => `What is ${tItem.term}?`),
  ];

  async function submitText(q: string) {
    if (!q.trim()) return;
    setLoading(true);
    try {
      const res = await skillVaaniApi.askText({
        lessonId: lesson.id,
        languageCode,
        question: q.trim(),
        history: history.slice(-6),
      });
      setAskResult(res);
      setHistory((prev) => [
        ...prev,
        { role: 'user', content: res.question },
        { role: 'assistant', content: res.answer },
      ]);
      setQuestionDraft('');
      onSpeak(res.answer, t(languageCode, 'simpleAnswer'));
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Failed to answer doubt');
    } finally {
      setLoading(false);
    }
  }

  async function toggleMic() {
    if (listening && recorderRef.current) {
      recorderRef.current.stop();
      setListening(false);
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      onError('Microphone recording is unavailable in this browser.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const chunks: Blob[] = [];
      const recorder = new MediaRecorder(stream);
      recorderRef.current = recorder;
      recorder.ondataavailable = (e) => {
        if (e.data.size) chunks.push(e.data);
      };
      recorder.onstop = async () => {
        stream.getTracks().forEach((tr) => tr.stop());
        setListening(false);
        const blob = new Blob(chunks, { type: recorder.mimeType || 'audio/webm' });
        if (!blob.size) return;
        setLoading(true);
        try {
          const res = await skillVaaniApi.askVoice({
            blob,
            lessonId: lesson.id,
            languageCode,
            history: history.slice(-6),
          });
          setAskResult(res);
          setHistory((prev) => [
            ...prev,
            { role: 'user', content: res.question },
            { role: 'assistant', content: res.answer },
          ]);
          onSpeak(res.answer, t(languageCode, 'simpleAnswer'));
        } catch (err) {
          onError(err instanceof Error ? err.message : 'Voice doubt failed');
        } finally {
          setLoading(false);
        }
      };
      recorder.start();
      setListening(true);
    } catch {
      onError('Microphone permission denied. Type your doubt instead.');
    }
  }

  return (
    <div className="flex flex-col gap-5 px-4 pt-4 md:px-0 md:pt-0">
      <header className="pb-3 flex items-center justify-between gap-2 border-b border-light-outline-variant">
        <div className="min-w-0">
          <span className="font-label text-[12px] text-light-primary block truncate">
            {t(languageCode, 'step3Header')} ·{' '}
            {lesson.isGenerated
              ? t(languageCode, 'customAiLesson')
              : `${t(languageCode, 'lessonWord')} ${lesson.number}`}
            : {lesson.title}
          </span>
          <h1 className="font-headline text-[24px] font-semibold text-light-on-surface">
            {t(languageCode, 'askDoubtTitle')}
          </h1>
        </div>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
        <section className="md:col-span-6 bg-light-surface-container-lowest border border-light-outline-variant rounded-3xl p-5 flex flex-col items-center gap-3 text-center shadow-sm">
          <div
            className={`w-28 h-28 rounded-full bg-saffron-soft flex items-center justify-center border-2 border-light-secondary-container ${
              listening ? 'listening-ring' : ''
            }`}
          >
            <button
              type="button"
              onClick={toggleMic}
              aria-label={listening ? 'Stop recording' : 'Tap to speak your doubt'}
              className="w-20 h-20 rounded-full bg-light-secondary text-light-on-secondary flex items-center justify-center shadow-sm active:scale-95 transition-transform"
            >
              <Icon name={listening ? 'mic' : 'mic_none'} className="text-[32px]" fill />
            </button>
          </div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-saffron-soft text-light-on-secondary-container">
            <Icon name={listening ? 'graphic_eq' : 'record_voice_over'} className="text-[16px]" fill />
            <span className="font-label text-[13px] font-semibold">
              {listening
                ? t(languageCode, 'listeningNow')
                : loading
                ? t(languageCode, 'thinking')
                : t(languageCode, 'tapMicAsk')}
            </span>
          </span>
          {askResult && (
            <p className="font-title text-[15px] text-light-on-surface">“{askResult.question}”</p>
          )}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void submitText(questionDraft);
            }}
            className="w-full flex items-center gap-2 pt-1"
          >
            <input
              type="text"
              value={questionDraft}
              onChange={(e) => setQuestionDraft(e.target.value)}
              placeholder={t(languageCode, 'typeDoubtPlaceholder')}
              className="flex-1 min-h-[44px] rounded-full bg-light-surface-container-low border border-light-outline-variant px-4 text-[14px]"
            />
            <button
              type="submit"
              disabled={loading}
              aria-label="Send question"
              className="inline-flex items-center justify-center w-11 h-11 rounded-full bg-light-primary text-light-on-primary shrink-0"
            >
              <Icon name="send" className="text-[18px]" fill />
            </button>
          </form>
        </section>

        <div className="md:col-span-6 flex flex-col gap-4">
          <section className="flex flex-col gap-2">
            <h2 className="font-label text-[13px] font-semibold text-light-on-surface-variant">
              {t(languageCode, 'quickQuestions')}
            </h2>
            <div className="flex flex-wrap gap-2">
              {suggestions.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => void submitText(q)}
                  className="inline-flex items-center gap-1.5 min-h-[42px] px-3.5 py-1.5 rounded-full bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface hover:bg-primary-soft text-left"
                >
                  <Icon name="help" className="text-[16px]" />
                  <span className="font-label text-[13px] font-semibold">{q}</span>
                </button>
              ))}
            </div>
          </section>

          {askResult && (
            <article className="w-full bg-primary-soft border border-light-primary rounded-3xl p-4 flex flex-col gap-3">
              <header className="flex items-center justify-between gap-2">
                <span className="font-label text-[13px] font-semibold text-light-primary">
                  {askResult.aiGenerated
                    ? t(languageCode, 'aiMentor')
                    : askResult.matched
                    ? t(languageCode, 'simpleAnswer')
                    : t(languageCode, 'fromLesson')}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    playing
                      ? onTogglePlay()
                      : onSpeak(askResult.answer, t(languageCode, 'simpleAnswer'))
                  }
                  className="inline-flex items-center gap-1.5 min-h-[40px] px-3 rounded-full bg-light-primary text-light-on-primary"
                >
                  <Icon name={playing ? 'pause' : 'volume_up'} className="text-[18px]" fill />
                  <span className="font-label text-[13px] font-semibold">
                    {playing ? t(languageCode, 'pause') : t(languageCode, 'listenAnswer')}
                  </span>
                </button>
              </header>
              <p className="font-body text-[15px] leading-relaxed text-light-on-surface">
                {askResult.answer}
              </p>
              {askResult.communitySources?.length > 0 && (
                <div className="pt-2 border-t border-light-outline-variant flex flex-wrap gap-1.5">
                  {askResult.communitySources.map((s) => (
                    <span
                      key={s.id}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-saffron-soft text-light-on-secondary-container font-label text-[12px]"
                    >
                      <Icon name="verified_user" className="text-[14px]" fill />
                      {s.contributorName} ({s.yearsExperience} yrs)
                    </span>
                  ))}
                </div>
              )}
            </article>
          )}
        </div>
      </div>
    </div>
  );
}
