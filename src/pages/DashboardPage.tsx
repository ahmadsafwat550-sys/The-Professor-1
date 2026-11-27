import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  CalendarClock,
  ClipboardCheck,
  HelpCircle,
} from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { ErrorState, LoadingState } from '../components/StateViews';
import { useAuth } from '../context/AuthContext';
import { dataService } from '../services/dataService';
import { ExamAttempt, PracticeProgress } from '../types';

const BANNER_IMAGE = '/src/assets/images/dashboard_academic_banner_1795804100808.jpg';

export function DashboardPage() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [attempts, setAttempts] = useState<ExamAttempt[]>([]);
  const [progress, setProgress] = useState<PracticeProgress>({ answered: {}, bookmarks: [], qaBookmarks: [] });
  const [totalQuestions, setTotalQuestions] = useState(0);
  const [bannerError, setBannerError] = useState(false);

  const loadDashboard = async () => {
    if (!user) return;
    setLoading(true);
    setError('');
    try {
      const [userAttempts, userProgress, questions] = await Promise.all([
        dataService.getExamAttemptsByUser(user.id),
        dataService.getPracticeProgress(user.id),
        dataService.getQuestions(),
      ]);
      setAttempts(userAttempts);
      setProgress(userProgress);
      setTotalQuestions(questions.length);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load dashboard data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, [user?.id]);

  const answeredList = Object.values(progress.answered);
  const answeredCount = answeredList.length;
  const correctPracticeCount = answeredList.filter((a) => a.isCorrect).length;
  const practiceAccuracy = answeredCount > 0 ? Math.round((correctPracticeCount / answeredCount) * 100) : 0;
  const avgExamScore =
    attempts.length > 0
      ? Math.round(attempts.reduce((sum, a) => sum + a.percentage, 0) / attempts.length)
      : 0;

  const firstName = user?.fullName.split(' ')[0] || 'Student';

  const moduleCards = [
    {
      title: 'Textbook Questions',
      description: 'Browse units and lessons with MCQ, True/False, Complete, and Error Correction drills.',
      to: '/questions',
      icon: BookOpen,
      meta: `${totalQuestions} questions available`,
    },
    {
      title: 'Weekly Exams',
      description: 'Short timed unit assessments with countdown timer and instant answer review.',
      to: '/exams/weekly',
      icon: CalendarClock,
      meta: '15-minute focused tests',
    },
    {
      title: 'Monthly Exams',
      description: 'Comprehensive multi-unit evaluations mirroring Thanaweya Amma exam standards.',
      to: '/exams/monthly',
      icon: ClipboardCheck,
      meta: 'Full-length benchmark',
    },
    {
      title: "This Year's Q&A",
      description: 'Essential grammar traps, Great Expectations questions, and academic writing models.',
      to: '/qa',
      icon: HelpCircle,
      meta: 'High-yield model answers',
    },
    {
      title: 'My Results',
      description: 'Track your exam scores over time, inspect your progress chart, and review past answers.',
      to: '/results',
      icon: BarChart3,
      meta: `${attempts.length} exam${attempts.length === 1 ? '' : 's'} completed`,
    },
  ];

  return (
    <AppShell
      title="Home Dashboard"
      subtitle="Your daily English study hub for grammar, literature, and timed assessments."
    >
      {loading ? (
        <LoadingState message="Preparing your study dashboard..." />
      ) : error ? (
        <ErrorState message={error} onRetry={loadDashboard} />
      ) : (
        <div className="space-y-6">
          {/* Greeting + Academic Banner Card */}
          <section className="overflow-hidden rounded-2xl bg-[#101827] text-white shadow-sm">
            <div className="grid grid-cols-1 items-stretch md:grid-cols-12">
              <div className="flex flex-col justify-between p-6 sm:p-7 md:col-span-7">
                <div>
                  <p className="text-xs font-semibold tracking-wide text-[#D4AF37]">
                    {user?.role === 'admin' ? 'Instructor Account' : `${user?.grade} Track`}
                  </p>
                  <h2 className="mt-2 font-display text-2xl font-bold text-white sm:text-3xl">
                    Welcome back, {firstName}
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-slate-300">
                    Stay consistent with daily textbook drills and weekly timed tests supervised by Mr. Safwat Mohamed Qutb.
                  </p>
                </div>

                <div className="mt-6 flex flex-wrap items-center gap-3">
                  <Link
                    to="/questions"
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#D4AF37] px-4 py-2 text-sm font-bold text-[#101827] transition-colors hover:bg-[#C19B26]"
                  >
                    Start Practicing
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link
                    to="/exams/weekly"
                    className="inline-flex min-h-[44px] items-center rounded-xl border border-white/20 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-white/10"
                  >
                    Take Weekly Exam
                  </Link>
                </div>
              </div>

              <div className="relative hidden min-h-[210px] md:block md:col-span-5">
                {!bannerError ? (
                  <img
                    src={BANNER_IMAGE}
                    alt="Student studying English literature under a warm brass desk lamp"
                    referrerPolicy="no-referrer"
                    onError={() => setBannerError(true)}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center bg-[#1a2438] p-6 text-center text-sm text-[#D4AF37]">
                    The Professor Academic Hub
                  </div>
                )}
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#101827] via-[#101827]/40 to-transparent" />
              </div>
            </div>
          </section>

          {/* Progress Summary Metrics */}
          <section aria-label="Progress Summary" className="grid grid-cols-2 gap-3.5 sm:grid-cols-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
              <p className="text-xs font-medium text-slate-500">Questions Solved</p>
              <p className="mt-1.5 font-mono text-2xl font-bold text-[#101827] tabular-nums">
                {answeredCount}
                <span className="text-sm font-normal text-slate-400">/{totalQuestions}</span>
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
              <p className="text-xs font-medium text-slate-500">Practice Accuracy</p>
              <p className="mt-1.5 font-mono text-2xl font-bold text-[#101827] tabular-nums">
                {practiceAccuracy}%
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
              <p className="text-xs font-medium text-slate-500">Exams Taken</p>
              <p className="mt-1.5 font-mono text-2xl font-bold text-[#101827] tabular-nums">
                {attempts.length}
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
              <p className="text-xs font-medium text-slate-500">Average Exam Score</p>
              <p className="mt-1.5 font-mono text-2xl font-bold text-[#D4AF37] tabular-nums">
                {attempts.length > 0 ? `${avgExamScore}%` : '—'}
              </p>
            </div>
          </section>

          {/* Primary Study Module Cards */}
          <section aria-label="Study Modules">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-display text-xl font-bold text-[#101827]">Study Sections</h2>
              <span className="text-xs font-medium text-slate-500">
                {progress.bookmarks.length} bookmarked question{progress.bookmarks.length === 1 ? '' : 's'}
              </span>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {moduleCards.map((card) => {
                const Icon = card.icon;
                return (
                  <Link
                    key={card.to}
                    to={card.to}
                    className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition-all duration-150 hover:border-[#D4AF37] hover:shadow-md"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#101827] text-[#D4AF37] transition-colors group-hover:bg-[#D4AF37] group-hover:text-[#101827]">
                          <Icon className="h-5 w-5" />
                        </div>
                        <ArrowRight className="h-4 w-4 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-[#101827]" />
                      </div>
                      <h3 className="mt-4 font-display text-lg font-bold text-[#101827]">{card.title}</h3>
                      <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{card.description}</p>
                    </div>
                    <p className="mt-4 border-t border-slate-100 pt-3 text-xs font-medium text-slate-500">
                      {card.meta}
                    </p>
                  </Link>
                );
              })}
            </div>
          </section>
        </div>
      )}
    </AppShell>
  );
}
