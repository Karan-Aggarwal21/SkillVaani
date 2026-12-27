'use client';

import { AppShell } from '@/components/AppShell';
import { AskDoubtView } from '@/components/AskDoubtView';
import { CommunityView } from '@/components/CommunityView';
import { CreateLessonView } from '@/components/CreateLessonView';
import { DashboardView } from '@/components/DashboardView';
import { HomeShowcaseView } from '@/components/HomeShowcaseView';
import { Icon } from '@/components/Icon';
import { LessonPlayerView } from '@/components/LessonPlayerView';
import { OnboardingView } from '@/components/OnboardingView';
import { QuizView } from '@/components/QuizView';
import { localize, skillVaaniApi, synthesizeSpeech } from '@/lib/api';
import type {
  Catalog,
  ContributorStats,
  CourseDetail,
  ExpertContribution,
  LearnerProgress,
  Lesson,
  ScreenId,
} from '@/types/skillvaani';
import { useCallback, useEffect, useRef, useState } from 'react';

export default function SkillVaaniApp() {
  const [screen, setScreen] = useState<ScreenId>('home');
  const [catalog, setCatalog] = useState<Catalog | null>(null);
  const [progress, setProgress] = useState<LearnerProgress | null>(null);
  const [course, setCourse] = useState<CourseDetail | null>(null);
  const [activeLesson, setActiveLesson] = useState<Lesson | null>(null);
  const [generatedLessons, setGeneratedLessons] = useState<Lesson[]>([]);
  const [communityEntries, setCommunityEntries] = useState<ExpertContribution[]>([]);
  const [leaderboard, setLeaderboard] = useState<ContributorStats[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const [partIndex, setPartIndex] = useState(0);
  const [pace, setPace] = useState(1);
  const [playing, setPlaying] = useState(false);
  const [hasAudio, setHasAudio] = useState(false);
  const [audioLabel, setAudioLabel] = useState('Lesson Audio');
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(null), 4200);
  }, []);

  const stopAudio = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.onended = null;
      audioRef.current = null;
    }
    setPlaying(false);
    setHasAudio(false);
  }, []);

  const toggleGlobalAudio = useCallback(async () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (playing) {
      audio.pause();
      setPlaying(false);
    } else {
      await audio.play();
      setPlaying(true);
    }
  }, [playing]);

  const speak = useCallback(
    async (text: string, label = 'Voice Audio', customPace = 1) => {
      stopAudio();
      if (!text.trim() || !progress) return;
      try {
        const src = await synthesizeSpeech(text, progress.languageCode, customPace);
        const audio = new Audio(src);
        audioRef.current = audio;
        setAudioLabel(label);
        setHasAudio(true);
        setPlaying(true);
        audio.onended = () => setPlaying(false);
        await audio.play();
      } catch (err) {
        setPlaying(false);
        setHasAudio(false);
        showToast(err instanceof Error ? err.message : 'Audio playback failed');
      }
    },
    [progress, showToast, stopAudio],
  );

  const refreshCommunity = useCallback(async () => {
    const [entries, board] = await Promise.all([
      skillVaaniApi.getCommunity(),
      skillVaaniApi.getLeaderboard(),
    ]);
    setCommunityEntries(entries);
    setLeaderboard(board);
  }, []);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const [cat, prog, gen, entries, board] = await Promise.all([
          skillVaaniApi.getCatalog(),
          skillVaaniApi.getProgress(),
          skillVaaniApi.getGeneratedLessons().catch(() => []),
          skillVaaniApi.getCommunity().catch(() => []),
          skillVaaniApi.getLeaderboard().catch(() => []),
        ]);
        const detail = await skillVaaniApi.getCourse(prog.courseId);
        if (!mounted) return;
        setCatalog(cat);
        setProgress(prog);
        setCourse(detail);
        setGeneratedLessons(gen);
        setCommunityEntries(entries);
        setLeaderboard(board);
        setActiveLesson(
          detail.lessons.find((l) => l.id === prog.currentLessonId) ?? detail.lessons[0],
        );
      } catch (err) {
        if (mounted) {
          setError(err instanceof Error ? err.message : 'Could not connect to SkillVaani backend');
        }
      }
    })();
    return () => {
      mounted = false;
      stopAudio();
    };
  }, [stopAudio]);

  function navigate(next: ScreenId) {
    stopAudio();
    setScreen(next);
  }

  async function handlePickLanguage(code: string) {
    try {
      const updated = await skillVaaniApi.updatePreferences({ languageCode: code });
      setProgress(updated);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to update language');
    }
  }

  async function handlePickCourse(courseId: string) {
    try {
      const updated = await skillVaaniApi.updatePreferences({ courseId });
      const detail = await skillVaaniApi.getCourse(updated.courseId);
      setProgress(updated);
      setCourse(detail);
      setActiveLesson(detail.lessons[0]);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to update course');
    }
  }

  async function openLesson(lessonId: string) {
    if (!course) return;
    stopAudio();
    const found = course.lessons.find((l) => l.id === lessonId) ?? course.lessons[0];
    setActiveLesson(found);
    setPartIndex(0);
    setPace(1);
    const updated = await skillVaaniApi.updatePreferences({ currentLessonId: found.id });
    setProgress(updated);
    setScreen('lesson');
  }

  function openGenerated(lesson: Lesson) {
    stopAudio();
    setActiveLesson(lesson);
    setPartIndex(0);
    setPace(1);
    setScreen('lesson');
  }

  async function playPart(idx: number, customPace = pace) {
    if (!activeLesson || !progress) return;
    const part = activeLesson.parts[idx] ?? activeLesson.parts[0];
    setPartIndex(idx);
    await speak(
      localize(part?.script, progress.languageCode),
      `${activeLesson.title} (Part ${idx + 1})`,
      customPace,
    );
  }

  async function toggleLessonPlay() {
    if (audioRef.current) {
      await toggleGlobalAudio();
    } else {
      await playPart(partIndex, pace);
    }
  }

  function seekAudio(delta: number) {
    if (!audioRef.current) return;
    audioRef.current.currentTime = Math.max(0, audioRef.current.currentTime + delta);
  }

  async function handleCompleteLesson() {
    if (!activeLesson) return;
    try {
      const updated = await skillVaaniApi.completeLesson(activeLesson.id);
      setProgress(updated);
      navigate('dashboard');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not save progress');
    }
  }

  if (error) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 p-6 text-center">
        <Icon name="cloud_off" className="text-[48px] text-light-primary" />
        <h1 className="font-headline text-[24px] font-bold">SkillVaani could not connect</h1>
        <p className="font-body text-[14px] text-light-on-surface-variant">{error}</p>
        <button
          type="button"
          onClick={() => location.reload()}
          className="min-h-[48px] px-6 rounded-2xl bg-light-primary text-light-on-primary font-label text-[15px] font-bold"
        >
          Retry
        </button>
      </div>
    );
  }

  if (!catalog || !progress || !course) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-3 p-6 text-center">
        <Icon name="record_voice_over" className="text-[40px] text-light-primary" fill />
        <p className="font-title text-[16px] text-light-on-surface">Loading SkillVaani...</p>
      </div>
    );
  }

  const languageLabel =
    catalog.languages.find((l) => l.code === progress.languageCode)?.label ?? progress.languageCode;
  const selectedCourse =
    catalog.courses.find((c) => c.id === progress.courseId) ?? catalog.courses[0];
  const lesson = activeLesson ?? course.lessons[0];

  if (screen === 'home') {
    return (
      <HomeShowcaseView
        catalog={catalog}
        communityCount={communityEntries.filter((e) => e.status === 'approved').length}
        selectedLanguageLabel={languageLabel}
        onGetStarted={() => navigate('onboarding')}
        onTryDemo={() => navigate('create')}
        onExploreCourses={() => navigate('dashboard')}
      />
    );
  }

  if (screen === 'onboarding') {
    return (
      <>
        <OnboardingView
          catalog={catalog}
          progress={progress}
          selectedCourse={selectedCourse}
          onPickLanguage={(code) => void handlePickLanguage(code)}
          onPickCourse={(id) => void handlePickCourse(id)}
          onStartDashboard={() => navigate('dashboard')}
          onStartCreate={() => navigate('create')}
          onBackHome={() => navigate('home')}
        />
        {toast && (
          <div
            role="status"
            className="fixed bottom-6 left-1/2 -translate-x-1/2 max-w-md w-[calc(100%-32px)] bg-light-on-surface text-light-surface px-4 py-3 rounded-2xl shadow-lg font-body text-[13px] z-30"
          >
            {toast}
          </div>
        )}
      </>
    );
  }

  return (
    <AppShell
      active={screen}
      languageLabel={languageLabel}
      hasAudio={hasAudio}
      playing={playing}
      audioLabel={audioLabel}
      onNavigate={navigate}
      onToggleGlobalAudio={() => void toggleGlobalAudio()}
      onStopAudio={stopAudio}
    >
      {screen === 'dashboard' && (
        <DashboardView
          course={course}
          progress={progress}
          languageLabel={languageLabel}
          generatedLessons={generatedLessons}
          onNavigate={navigate}
          onOpenLesson={(id) => void openLesson(id)}
          onOpenGenerated={openGenerated}
        />
      )}

      {screen === 'lesson' && (
        <LessonPlayerView
          lesson={lesson}
          languageCode={progress.languageCode}
          playing={playing}
          pace={pace}
          partIndex={partIndex}
          onSelectPart={(idx) => void playPart(idx)}
          onTogglePlay={() => void toggleLessonPlay()}
          onRepeat={() => void playPart(partIndex)}
          onSeek={seekAudio}
          onChangePace={(p) => {
            setPace(p);
            if (playing) void playPart(partIndex, p);
          }}
          onSpeakText={(t, lbl) => void speak(t, lbl)}
          onComplete={() => void handleCompleteLesson()}
          onNavigate={navigate}
        />
      )}

      {screen === 'create' && (
        <CreateLessonView
          languageCode={progress.languageCode}
          languageLabel={languageLabel}
          onGenerated={(gen) => {
            setGeneratedLessons((prev) => [gen, ...prev]);
            openGenerated(gen);
          }}
          onError={showToast}
        />
      )}

      {screen === 'ask' && (
        <AskDoubtView
          lesson={lesson}
          languageCode={progress.languageCode}
          playing={playing}
          onSpeak={(t, lbl) => void speak(t, lbl)}
          onTogglePlay={() => void toggleGlobalAudio()}
          onError={showToast}
        />
      )}

      {screen === 'quiz' && (
        <QuizView
          lesson={lesson}
          languageCode={progress.languageCode}
          onFinish={(score, total) => {
            void skillVaaniApi
              .recordQuizScore(lesson.id, score, total)
              .then(setProgress)
              .catch((err) => showToast(err.message));
          }}
          onNavigate={navigate}
          onError={showToast}
        />
      )}

      {screen === 'community' && (
        <CommunityView
          entries={communityEntries}
          leaderboard={leaderboard}
          languageCode={progress.languageCode}
          onRefresh={refreshCommunity}
          onToast={showToast}
        />
      )}

      {toast && (
        <div
          role="status"
          className="fixed bottom-24 left-1/2 -translate-x-1/2 max-w-md w-[calc(100%-32px)] bg-light-on-surface text-light-surface px-4 py-3 rounded-2xl shadow-lg font-body text-[13px] z-40"
        >
          {toast}
        </div>
      )}
    </AppShell>
  );
}
