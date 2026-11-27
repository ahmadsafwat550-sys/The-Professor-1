import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  Grid,
  Send,
  XCircle,
} from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { ErrorState, LoadingState } from '../components/StateViews';
import { useAuth } from '../context/AuthContext';
import { dataService, normalizeAnswer } from '../services/dataService';
import { Exam, ExamAttempt } from '../types';

function formatTimer(seconds: number): string {
  const safe = Math.max(0, seconds);
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function ExamRunnerPage() {
  const { examId } = useParams<{ examId: string }>();
  const [searchParams] = useSearchParams();
  const attemptIdParam = searchParams.get('attemptId');
  const navigate = useNavigate();
  const { user } = useAuth();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [exam, setExam] = useState<Exam | null>(null);
  const [reviewAttempt, setReviewAttempt] = useState<ExamAttempt | null>(null);

  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [showNavigator, setShowNavigator] = useState(false);
  const [confirmSubmit, setConfirmSubmit] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const answersRef = useRef(answers);
  answersRef.current = answers;
  const secondsLeftRef = useRef(secondsLeft);
  secondsLeftRef.current = secondsLeft;
  const hasAutoSubmitted = useRef(false);

  useEffect(() => {
    let active = true;
    async function load() {
      if (!examId) {
        setError('Exam identifier is missing.');
        setLoading(false);
        return;
      }
      setLoading(true);
      setError('');
      try {
        const loadedExam = await dataService.getExamById(examId);
        if (!loadedExam) {
          throw new Error('This exam could not be found.');
        }
        if (!active) return;
        setExam(loadedExam);
        setSecondsLeft(loadedExam.durationMinutes * 60);

        if (attemptIdParam) {
          const att = await dataService.getExamAttemptById(attemptIdParam);
          if (att && active) {
            setReviewAttempt(att);
            setAnswers(att.answers);
          }
        }
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : 'Unable to load exam.');
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [examId, attemptIdParam]);

  const handleFinalizeExam = async () => {
    if (!exam || !user || submitting || reviewAttempt) return;
    setSubmitting(true);
    setConfirmSubmit(false);
    try {
      const totalDuration = exam.durationMinutes * 60;
      const timeTaken = Math.max(1, totalDuration - secondsLeftRef.current);
      const attempt = await dataService.submitExamAttempt({
        userId: user.id,
        exam,
        answers: answersRef.current,
        timeTakenSeconds: timeTaken,
      });
      setReviewAttempt(attempt);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to submit exam.');
    } finally {
      setSubmitting(false);
    }
  };

  useEffect(() => {
    if (loading || !exam || reviewAttempt) return;
    const interval = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(interval);
          if (!hasAutoSubmitted.current) {
            hasAutoSubmitted.current = true;
            handleFinalizeExam();
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [loading, exam, reviewAttempt]);

  const answeredCount = useMemo(() => {
    if (!exam) return 0;
    return exam.questions.filter((q) => Boolean(answers[q.id]?.trim())).length;
  }, [exam, answers]);

  if (loading) {
    return (
      <AppShell title="Timed Exam">
        <LoadingState message="Preparing exam room..." />
      </AppShell>
    );
  }

  if (error || !exam) {
    return (
      <AppShell title="Timed Exam">
        <ErrorState
          message={error || 'Exam unavailable.'}
          onRetry={() => navigate('/exams/weekly')}
        />
      </AppShell>
    );
  }

  // ---------------- REVIEW & SCORE SCREEN ----------------
  if (reviewAttempt) {
    const passed = reviewAttempt.percentage >= 50;
    return (
      <AppShell
        title="Exam Results & Review"
        subtitle={exam.title}
      >
        <div className="space-y-6">
          <div className="rounded-2xl bg-[#101827] p-6 text-white shadow-sm sm:p-8">
            <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#D4AF37]">
                  {exam.type === 'weekly' ? 'Weekly Exam Summary' : 'Monthly Exam Summary'}
                </p>
                <h2 className="mt-2 font-display text-2xl font-bold text-white sm:text-3xl">
                  {passed ? 'Strong Performance' : 'Keep Practicing'}
                </h2>
                <p className="mt-1.5 text-sm text-slate-300">
                  Completed in {formatTimer(reviewAttempt.timeTakenSeconds)} · {exam.grade}
                </p>
              </div>

              <div className="flex items-center gap-6 rounded-2xl border border-[#D4AF37]/30 bg-white/5 px-6 py-4">
                <div>
                  <p className="text-xs text-slate-300">Score</p>
                  <p className="font-mono text-2xl font-bold text-white tabular-nums">
                    {reviewAttempt.score}/{reviewAttempt.totalQuestions}
                  </p>
                </div>
                <div className="h-10 w-px bg-white/15" />
                <div>
                  <p className="text-xs text-slate-300">Percentage</p>
                  <p className="font-mono text-3xl font-bold text-[#D4AF37] tabular-nums">
                    {reviewAttempt.percentage}%
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Link
                to="/results"
                className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-[#D4AF37] px-5 py-2 text-sm font-bold text-[#101827] transition-colors hover:bg-[#C19B26]"
              >
                View My Results
              </Link>
              <Link
                to={`/exams/${exam.type}`}
                className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-white/20 px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-white/10"
              >
                Back to Exams
              </Link>
            </div>
          </div>

          <div className="space-y-4">
            <h3 className="font-display text-xl font-bold text-[#101827]">
              Answer Review ({reviewAttempt.totalQuestions} Questions)
            </h3>

            {exam.questions.map((q, idx) => {
              const userAns = reviewAttempt.answers[q.id] || '';
              const isRight = normalizeAnswer(userAns) === normalizeAnswer(q.correctAnswer);

              return (
                <article
                  key={q.id}
                  className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-500 tabular-nums">
                      Question {idx + 1}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1.5 text-xs font-bold ${
                        isRight ? 'text-emerald-700' : 'text-red-700'
                      }`}
                    >
                      {isRight ? (
                        <>
                          <CheckCircle2 className="h-4 w-4" /> Correct
                        </>
                      ) : (
                        <>
                          <XCircle className="h-4 w-4" /> Incorrect
                        </>
                      )}
                    </span>
                  </div>

                  <p className="mt-2 text-base font-semibold text-[#101827]">{q.prompt}</p>

                  <div className="mt-4 grid grid-cols-1 gap-2.5 text-sm sm:grid-cols-2">
                    <div
                      className={`rounded-xl border px-4 py-3 ${
                        isRight
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-950'
                          : 'border-red-200 bg-red-50 text-red-950'
                      }`}
                    >
                      <span className="block text-xs font-medium opacity-80">Your Answer</span>
                      <span className="font-semibold">{userAns || 'No answer submitted'}</span>
                    </div>

                    <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-3 text-emerald-950">
                      <span className="block text-xs font-medium opacity-80">Correct Answer</span>
                      <span className="font-semibold">{q.correctAnswer}</span>
                    </div>
                  </div>

                  <p className="mt-3 text-sm leading-relaxed text-slate-700">
                    <strong className="font-semibold text-[#101827]">Explanation:</strong> {q.explanation}
                  </p>
                </article>
              );
            })}
          </div>
        </div>
      </AppShell>
    );
  }

  // ---------------- ACTIVE TIMED EXAM SCREEN ----------------
  const currentQ = exam.questions[currentIdx];
  const isLowTime = secondsLeft <= 120;

  return (
    <AppShell title={exam.title} subtitle={`${exam.grade} · ${exam.questions.length} Questions`}>
      <div className="space-y-5">
        {/* Sticky Timer & Navigator Control Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex items-center gap-3">
            <div
              className={`inline-flex min-h-[42px] items-center gap-2 rounded-xl px-3.5 py-2 font-mono text-sm font-bold tabular-nums ${
                isLowTime
                  ? 'border border-red-300 bg-red-50 text-red-800'
                  : 'bg-[#101827] text-[#D4AF37]'
              }`}
            >
              <Clock className="h-4 w-4" />
              <span>{formatTimer(secondsLeft)}</span>
              {isLowTime && <span className="font-sans text-xs font-semibold">Low Time</span>}
            </div>

            <span className="text-xs font-medium text-slate-600 tabular-nums">
              {answeredCount}/{exam.questions.length} answered
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowNavigator((prev) => !prev)}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-[#101827] transition-colors hover:border-[#D4AF37]"
            >
              <Grid className="h-4 w-4 text-[#D4AF37]" />
              Navigator
            </button>

            <button
              type="button"
              onClick={() => setConfirmSubmit(true)}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#D4AF37] px-4 py-2 text-xs font-bold text-[#101827] transition-colors hover:bg-[#C19B26]"
            >
              <Send className="h-3.5 w-3.5" />
              Submit Exam
            </button>
          </div>
        </div>

        {/* Question Navigator Grid */}
        {showNavigator && (
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
            <p className="mb-3 text-xs font-semibold text-slate-500">
              Jump to Question (Gold = Current · Navy = Answered)
            </p>
            <div className="grid grid-cols-6 gap-2 sm:grid-cols-10">
              {exam.questions.map((q, idx) => {
                const isCurrent = idx === currentIdx;
                const isAnswered = Boolean(answers[q.id]?.trim());
                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => setCurrentIdx(idx)}
                    className={`flex min-h-[44px] items-center justify-center rounded-xl font-mono text-sm font-bold tabular-nums transition-colors ${
                      isCurrent
                        ? 'bg-[#D4AF37] text-[#101827] ring-2 ring-[#101827]/20'
                        : isAnswered
                          ? 'bg-[#101827] text-white'
                          : 'border border-slate-200 bg-slate-50 text-slate-600 hover:border-[#D4AF37]'
                    }`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Current Question Card */}
        {currentQ && (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span className="tabular-nums">
                Question {currentIdx + 1} of {exam.questions.length}
              </span>
              <span>
                {currentQ.type === 'mcq'
                  ? 'Multiple Choice'
                  : currentQ.type === 'true_false'
                    ? 'True / False'
                    : currentQ.type === 'complete'
                      ? 'Complete'
                      : 'Error Correction'}
              </span>
            </div>

            <h2 className="mt-3 text-lg font-semibold leading-relaxed text-[#101827]">
              {currentQ.prompt}
            </h2>

            {(currentQ.type === 'mcq' || currentQ.type === 'true_false') && currentQ.options ? (
              <div className="mt-5 space-y-2.5">
                {currentQ.options.map((opt) => {
                  const selected = answers[currentQ.id] === opt;
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setAnswers((prev) => ({ ...prev, [currentQ.id]: opt }))}
                      className={`flex min-h-[48px] w-full items-center justify-between rounded-xl border px-4 py-3 text-left text-sm transition-colors ${
                        selected
                          ? 'border-[#101827] bg-[#101827] font-semibold text-white'
                          : 'border-slate-200 bg-white text-[#101827] hover:border-[#D4AF37] hover:bg-slate-50'
                      }`}
                    >
                      <span>{opt}</span>
                      {selected && <CheckCircle2 className="h-4 w-4 shrink-0 text-[#D4AF37]" />}
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="mt-5">
                <input
                  type="text"
                  value={answers[currentQ.id] || ''}
                  onChange={(e) => setAnswers((prev) => ({ ...prev, [currentQ.id]: e.target.value }))}
                  placeholder="Type your answer here..."
                  className="min-h-[48px] w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-[#101827] placeholder:text-slate-400 focus:border-[#D4AF37] focus:outline-none"
                />
              </div>
            )}

            {/* Next / Prev Controls */}
            <div className="mt-8 flex items-center justify-between gap-3 border-t border-slate-100 pt-5">
              <button
                type="button"
                disabled={currentIdx === 0}
                onClick={() => setCurrentIdx((prev) => Math.max(0, prev - 1))}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-[#101827] transition-colors hover:bg-slate-50 disabled:opacity-40"
              >
                <ArrowLeft className="h-4 w-4" />
                Previous
              </button>

              {currentIdx < exam.questions.length - 1 ? (
                <button
                  type="button"
                  onClick={() => setCurrentIdx((prev) => Math.min(exam.questions.length - 1, prev + 1))}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#101827] px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#1a2438]"
                >
                  Next Question
                  <ArrowRight className="h-4 w-4" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmSubmit(true)}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#D4AF37] px-5 py-2 text-sm font-bold text-[#101827] transition-colors hover:bg-[#C19B26]"
                >
                  Finish &amp; Submit
                  <Send className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Submit Confirmation Modal */}
      {confirmSubmit && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#101827]/60 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F7F1DC] text-[#101827]">
                <AlertTriangle className="h-5 w-5 text-[#D4AF37]" />
              </div>
              <h3 className="font-display text-lg font-bold text-[#101827]">Submit Exam?</h3>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-slate-600">
              You have answered <strong className="text-[#101827]">{answeredCount}</strong> out of{' '}
              <strong className="text-[#101827]">{exam.questions.length}</strong> questions.
              {answeredCount < exam.questions.length
                ? ' Unanswered questions will be marked incorrect.'
                : ' All questions are answered and ready for grading.'}
            </p>
            <div className="mt-6 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setConfirmSubmit(false)}
                className="min-h-[44px] rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Continue Exam
              </button>
              <button
                type="button"
                onClick={handleFinalizeExam}
                className="min-h-[44px] rounded-xl bg-[#D4AF37] px-5 py-2 text-sm font-bold text-[#101827] hover:bg-[#C19B26]"
              >
                Submit Now
              </button>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
