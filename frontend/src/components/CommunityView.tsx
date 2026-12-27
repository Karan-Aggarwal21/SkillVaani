'use client';

import { skillVaaniApi } from '@/lib/api';
import type { ContributorStats, ExpertContribution } from '@/types/skillvaani';
import { useRef, useState } from 'react';
import { Icon } from './Icon';

export function CommunityView({
  entries,
  leaderboard,
  languageCode,
  onRefresh,
  onToast,
}: {
  entries: ExpertContribution[];
  leaderboard: ContributorStats[];
  languageCode: string;
  onRefresh: () => Promise<void>;
  onToast: (msg: string) => void;
}) {
  const [tab, setTab] = useState<'browse' | 'submit' | 'review'>('browse');
  const [name, setName] = useState('');
  const [exp, setExp] = useState('');
  const [niche, setNiche] = useState('');
  const [equip, setEquip] = useState('');
  const [brand, setBrand] = useState('');
  const [model, setModel] = useState('');
  const [obs, setObs] = useState('');
  const [recording, setRecording] = useState(false);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const recorderRef = useRef<MediaRecorder | null>(null);

  const approved = entries.filter((e) => e.status === 'approved');
  const pending = entries.filter((e) => e.status === 'pending');

  async function toggleRecord() {
    if (recording && recorderRef.current) {
      recorderRef.current.stop();
      setRecording(false);
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      onToast('Microphone recording is unavailable in this browser.');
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
      recorder.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        setRecording(false);
        const blob = new Blob(chunks, { type: recorder.mimeType || 'audio/webm' });
        if (blob.size) {
          setAudioBlob(blob);
          onToast('Voice note recorded! Tap Submit to transcribe and share.');
        }
      };
      recorder.start();
      setRecording(true);
    } catch {
      onToast('Microphone permission denied.');
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || !exp.trim() || !niche.trim() || !equip.trim() || (!obs.trim() && !audioBlob)) {
      onToast('Fill contributor details and record or write your tip.');
      return;
    }
    setSubmitting(true);
    try {
      const form = new FormData();
      form.append('contributorName', name.trim());
      form.append('yearsExperience', exp.trim());
      form.append('niche', niche.trim());
      form.append('equipmentType', equip.trim());
      if (brand.trim()) form.append('brand', brand.trim());
      if (model.trim()) form.append('model', model.trim());
      form.append('languageCode', languageCode);
      if (obs.trim()) form.append('practicalObservations', obs.trim());
      if (audioBlob) form.append('file', audioBlob, 'expert-note.webm');
      await skillVaaniApi.submitCommunity(form);
      setAudioBlob(null);
      setObs('');
      await onRefresh();
      setTab('review');
      onToast('Submitted for review! +50 pts awarded on approval.');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Submission failed');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleReview(id: string, status: 'approved' | 'rejected') {
    try {
      await skillVaaniApi.reviewCommunity(id, status);
      await onRefresh();
      onToast(status === 'approved' ? 'Approved! +50 reward points awarded.' : 'Submission rejected.');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Review failed');
    }
  }

  return (
    <div className="flex flex-col gap-5 px-4 pt-4 md:px-0 md:pt-0">
      <header className="pb-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-light-outline-variant">
        <div>
          <span className="font-label text-[12px] text-light-secondary block">
            Practical Field Wisdom
          </span>
          <h1 className="font-headline text-[24px] font-semibold text-light-on-surface">
            Expert Knowledge Base
          </h1>
        </div>
        <div className="grid grid-cols-3 gap-1 bg-light-surface-container-low p-1 rounded-xl sm:w-80">
          {[
            { id: 'browse' as const, label: `Tips (${approved.length})` },
            { id: 'submit' as const, label: 'Share Tip' },
            { id: 'review' as const, label: `Review (${pending.length})` },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`min-h-[40px] rounded-lg font-label text-[12px] font-semibold ${
                tab === t.id
                  ? 'bg-light-primary text-light-on-primary'
                  : 'text-light-on-surface-variant'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </header>

      {tab === 'browse' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {approved.map((e) => (
            <article
              key={e.id}
              className="bg-light-surface-container-lowest border border-light-outline-variant rounded-3xl p-4 flex flex-col justify-between gap-2.5 shadow-sm"
            >
              <div>
                <span className="font-label text-[12px] text-light-secondary">
                  {e.niche} · {e.brand} {e.model}
                </span>
                <h2 className="font-title text-[16px] font-semibold text-light-on-surface">
                  {e.equipmentType}
                </h2>
                <p className="font-body text-[14px] text-light-on-surface mt-1.5">
                  {e.recommendations || e.transcript}
                </p>
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-light-outline-variant font-label text-[12px] text-light-on-surface-variant">
                <span>
                  {e.contributorName} ({e.yearsExperience} yrs exp)
                </span>
                <span className="text-success font-semibold">+{e.rewardPoints} pts</span>
              </div>
            </article>
          ))}
        </div>
      )}

      {tab === 'submit' && (
        <form
          onSubmit={handleSubmit}
          className="bg-light-surface-container-lowest border border-light-outline-variant rounded-3xl p-5 flex flex-col gap-3 max-w-2xl"
        >
          <h2 className="font-title text-[16px] font-semibold text-light-on-surface">
            Record or Write a Field Tip
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your Name"
              className="min-h-[44px] rounded-xl bg-light-surface-container-low border border-light-outline-variant px-3 text-[14px]"
            />
            <input
              type="number"
              min="1"
              required
              value={exp}
              onChange={(e) => setExp(e.target.value)}
              placeholder="Years Exp."
              className="min-h-[44px] rounded-xl bg-light-surface-container-low border border-light-outline-variant px-3 text-[14px]"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <input
              type="text"
              required
              value={niche}
              onChange={(e) => setNiche(e.target.value)}
              placeholder="Niche (e.g. AC Repair)"
              className="min-h-[44px] rounded-xl bg-light-surface-container-low border border-light-outline-variant px-3 text-[14px]"
            />
            <input
              type="text"
              required
              value={equip}
              onChange={(e) => setEquip(e.target.value)}
              placeholder="Equipment (e.g. Split AC)"
              className="min-h-[44px] rounded-xl bg-light-surface-container-low border border-light-outline-variant px-3 text-[14px]"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <input
              type="text"
              value={brand}
              onChange={(e) => setBrand(e.target.value)}
              placeholder="Brand (e.g. Godrej)"
              className="min-h-[44px] rounded-xl bg-light-surface-container-low border border-light-outline-variant px-3 text-[14px]"
            />
            <input
              type="text"
              value={model}
              onChange={(e) => setModel(e.target.value)}
              placeholder="Model"
              className="min-h-[44px] rounded-xl bg-light-surface-container-low border border-light-outline-variant px-3 text-[14px]"
            />
          </div>
          <div className="flex items-center justify-between gap-2 pt-1">
            <span className="font-label text-[13px] font-semibold text-light-on-surface">
              Voice Note (Sarvam STT)
            </span>
            <button
              type="button"
              onClick={toggleRecord}
              className={`inline-flex items-center gap-1 min-h-[40px] px-3 rounded-full ${
                recording
                  ? 'bg-light-error text-light-on-error listening-ring'
                  : 'bg-saffron-soft text-light-on-secondary-container'
              }`}
            >
              <Icon name={recording ? 'stop' : 'mic'} className="text-[18px]" fill />
              <span className="font-label text-[12px] font-semibold">
                {recording ? 'Stop Recording' : audioBlob ? 'Re-record Voice' : 'Record Voice Note'}
              </span>
            </button>
          </div>
          <textarea
            rows={3}
            value={obs}
            onChange={(e) => setObs(e.target.value)}
            placeholder="Practical observations & fix (or leave blank if recorded above)..."
            className="w-full rounded-xl bg-light-surface-container-low border border-light-outline-variant p-3 text-[14px]"
          />
          <button
            type="submit"
            disabled={submitting}
            className="w-full min-h-[52px] rounded-2xl bg-light-primary text-light-on-primary font-label text-[15px] font-bold"
          >
            {submitting ? 'Transcribing & Submitting...' : 'Submit for Review (+50 pts)'}
          </button>
        </form>
      )}

      {tab === 'review' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <section className="flex flex-col gap-2.5">
            <h2 className="font-title text-[16px] font-semibold text-light-on-surface">
              Pending Review ({pending.length})
            </h2>
            {pending.length === 0 ? (
              <p className="font-body text-[14px] text-light-on-surface-variant">
                No pending submissions right now.
              </p>
            ) : (
              pending.map((e) => (
                <article
                  key={e.id}
                  className="bg-light-surface-container-lowest border border-light-outline-variant rounded-3xl p-4 flex flex-col gap-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-label text-[12px] text-light-secondary">
                      {e.niche} · {e.brand}
                    </span>
                    {e.prismScore?.isSafeAndPractical != null && (
                      <span className="font-mono text-[12px] text-light-primary">
                        Prism: {Math.round(e.prismScore.isSafeAndPractical * 100)}%
                      </span>
                    )}
                  </div>
                  <p className="font-body text-[14px] text-light-on-surface">
                    {e.transcript || e.practicalObservations}
                  </p>
                  <span className="font-label text-[12px] text-light-on-surface-variant">
                    By {e.contributorName} ({e.yearsExperience} yrs)
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => void handleReview(e.id, 'approved')}
                      className="min-h-[44px] rounded-xl bg-success text-on-success font-label text-[13px] font-semibold"
                    >
                      Approve (+50 pts)
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleReview(e.id, 'rejected')}
                      className="min-h-[44px] rounded-xl bg-light-error-container text-light-on-error-container font-label text-[13px] font-semibold"
                    >
                      Reject
                    </button>
                  </div>
                </article>
              ))
            )}
          </section>

          <section className="flex flex-col gap-2.5">
            <h2 className="font-title text-[16px] font-semibold text-light-on-surface">
              Top Contributors
            </h2>
            {leaderboard.map((row, idx) => (
              <div
                key={row.contributorName}
                className="bg-light-surface-container-lowest border border-light-outline-variant rounded-2xl px-4 py-3 flex items-center justify-between"
              >
                <span className="font-title text-[15px] text-light-on-surface">
                  {idx + 1}. {row.contributorName}
                </span>
                <span className="font-mono text-[13px] text-light-primary font-semibold">
                  {row.totalPoints} pts
                </span>
              </div>
            ))}
          </section>
        </div>
      )}
    </div>
  );
}
