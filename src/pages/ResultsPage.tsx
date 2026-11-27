import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Award, BarChart3, CheckCircle2 } from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { EmptyState, ErrorState, LoadingState } from '../components/StateViews';
import { useAuth } from '../context/AuthContext';
import { dataService } from '../services/dataService';
import { ExamAttempt, PracticeProgress } from '../types';

function formatDuration(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}m ${String(s).padStart(2, '0')}s`;
}

function ScoreProgressChart({ attempts }: { attempts: ExamAttempt[] }) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const chronological = useMemo(() => {
    return [...attempts].sort(
      (a, b) => new Date(a.submittedAt).getTime() - new Date(b.submittedAt).getTime()
    );
  }, [attempts]);

  if (chronological.length === 0) return null;

  const width = 640;
  const height = 220;
  const padLeft = 44;
  const padRight = 24;
  const padTop = 20;
  const padBottom = 36;
  const innerW = width - padLeft - padRight;
  const innerH = height - padTop - padBottom;

  const points = chronological.map((att, idx) => {
    const x =
      chronological.length === 1
        ? padLeft + innerW / 2
        : padLeft + (idx / (chronological.length - 1)) * innerW;
    const y = padTop + ((100 - att.percentage) / 100) * innerH;
    return { x, y, att };
  });

  const polylinePoints = points.map((p) => `${p.x},${p.y}`).join(' ');
  const areaPoints =
    points.length > 1
      ? `${points[0].x},${padTop + innerH} ${polylinePoints} ${points[points.length - 1].x},${padTop + innerH}`
      : '';

  const activePoint = hoveredIdx !== null ? points[hoveredIdx] : points[points.length - 1];

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-display text-lg font-bold text-[#101827]">Score Progress Chart</h2>
          <p className="text-xs text-slate-500">Chronological exam percentages across Weekly and Monthly tests</p>
        </div>
        {activePoint && (
          <div className="rounded-xl bg-[#101827] px-3.5 py-1.5 text-xs text-white">
            <span className="text-slate-300">{activePoint.att.examTitle.split(':')[0]}:</span>{' '}
            <strong className="font-mono text-[#D4AF37] tabular-nums">{activePoint.att.percentage}%</strong>
          </div>
        )}
      </div>

      <div className="w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="h-auto w-full min-w-[440px]"
          role="img"
          aria-label="Exam score progress chart"
        >
          {/* Horizontal gridlines */}
          {[0, 25, 50, 75, 100].map((tick) => {
            const y = padTop + ((100 - tick) / 100) * innerH;
            return (
              <g key={tick}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={width - padRight}
                  y2={y}
                  stroke="#E2E8F0"
                  strokeDasharray={tick === 0 ? undefined : '4 4'}
                  strokeWidth="1"
                />
                <text
                  x={padLeft - 8}
                  y={y + 4}
                  textAnchor="end"
                  className="fill-slate-400 font-mono text-[10px]"
                >
                  {tick}%
                </text>
              </g>
            );
          })}

          {/* Gold shaded area */}
          {areaPoints && (
            <polygon points={areaPoints} fill="#D4AF37" fillOpacity="0.14" />
          )}

          {/* Trend Line */}
          {points.length > 1 && (
            <polyline
              fill="none"
              stroke="#101827"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              points={polylinePoints}
            />
          )}

          {/* Data nodes */}
          {points.map((p, idx) => {
            const isActive = hoveredIdx === idx;
            const shortDate = new Date(p.att.submittedAt).toLocaleDateString('en-GB', {
              day: '2-digit',
              month: 'short',
            });
            return (
              <g
                key={p.att.id}
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
                className="cursor-pointer"
              >
                <circle
                  cx={p.x}
                  cy={p.y}
                  r={isActive ? 7 : 5}
                  fill="#D4AF37"
                  stroke="#101827"
                  strokeWidth="2"
                />
                <text
                  x={p.x}
                  y={height - 10}
                  textAnchor="middle"
                  className="fill-slate-500 text-[10px] font-medium"
                >
                  {shortDate}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}

export function ResultsPage() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [attempts, setAttempts] = useState<ExamAttempt[]>([]);
  const [progress, setProgress] = useState<PracticeProgress>({ answered: {}, bookmarks: [], qaBookmarks: [] });

  const loadResults = async () => {
    if (!user) return;
    setLoading(true);
    setError('');
    try {
      const [userAttempts, userProgress] = await Promise.all([
        dataService.getExamAttemptsByUser(user.id),
        dataService.getPracticeProgress(user.id),
      ]);
      setAttempts(userAttempts);
      setProgress(userProgress);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load your results.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadResults();
  }, [user?.id]);

  const avgPercentage =
    attempts.length > 0
      ? Math.round(attempts.reduce((sum, a) => sum + a.percentage, 0) / attempts.length)
      : 0;
  const bestPercentage =
    attempts.length > 0 ? Math.max(...attempts.map((a) => a.percentage)) : 0;

  const practiceEntries = Object.values(progress.answered);
  const practiceAccuracy =
    practiceEntries.length > 0
      ? Math.round((practiceEntries.filter((e) => e.isCorrect).length / practiceEntries.length) * 100)
      : 0;

  return (
    <AppShell
      title="My Results"
      subtitle="Review your weekly and monthly exam history, score progression, and textbook practice accuracy."
    >
      {loading ? (
        <LoadingState message="Calculating your performance history..." />
      ) : error ? (
        <ErrorState message={error} onRetry={loadResults} />
      ) : (
        <div className="space-y-6">
          {/* KPI Summary Strip */}
          <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
              <p className="text-xs font-medium text-slate-500">Exams Completed</p>
              <p className="mt-1.5 font-mono text-2xl font-bold text-[#101827] tabular-nums">
                {attempts.length}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
              <p className="text-xs font-medium text-slate-500">Average Score</p>
              <p className="mt-1.5 font-mono text-2xl font-bold text-[#101827] tabular-nums">
                {attempts.length > 0 ? `${avgPercentage}%` : '—'}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
              <p className="text-xs font-medium text-slate-500">Highest Score</p>
              <p className="mt-1.5 font-mono text-2xl font-bold text-[#D4AF37] tabular-nums">
                {attempts.length > 0 ? `${bestPercentage}%` : '—'}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
              <p className="text-xs font-medium text-slate-500">Textbook Accuracy</p>
              <p className="mt-1.5 font-mono text-2xl font-bold text-[#101827] tabular-nums">
                {practiceEntries.length > 0 ? `${practiceAccuracy}%` : '—'}
              </p>
            </div>
          </div>

          {attempts.length === 0 ? (
            <EmptyState
              title="No exam results yet"
              description="Complete a Weekly or Monthly exam to track your progress chart and review your answers."
              action={
                <Link
                  to="/exams/weekly"
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#D4AF37] px-5 py-2.5 text-sm font-bold text-[#101827] hover:bg-[#C19B26]"
                >
                  Take Your First Exam
                  <ArrowRight className="h-4 w-4" />
                </Link>
              }
            />
          ) : (
            <>
              <ScoreProgressChart attempts={attempts} />

              {/* Score History List */}
              <section className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
                <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
                  <div className="flex items-center gap-2.5">
                    <BarChart3 className="h-5 w-5 text-[#D4AF37]" />
                    <h2 className="font-display text-lg font-bold text-[#101827]">Exam Score History</h2>
                  </div>
                  <span className="text-xs font-medium text-slate-500 tabular-nums">
                    {attempts.length} submission{attempts.length === 1 ? '' : 's'}
                  </span>
                </div>

                <div className="divide-y divide-slate-100">
                  {attempts.map((att) => {
                    const passed = att.percentage >= 50;
                    return (
                      <div
                        key={att.id}
                        className="flex flex-col justify-between gap-4 px-5 py-4 sm:flex-row sm:items-center"
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                            <span className="font-semibold capitalize text-[#101827]">
                              {att.examType} Exam
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{att.grade}</span>
                            <span aria-hidden="true">·</span>
                            <span>
                              {new Date(att.submittedAt).toLocaleDateString('en-GB', {
                                day: 'numeric',
                                month: 'short',
                                year: 'numeric',
                              })}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="tabular-nums">{formatDuration(att.timeTakenSeconds)}</span>
                          </div>
                          <h3 className="mt-1 truncate text-base font-semibold text-[#101827]">
                            {att.examTitle}
                          </h3>
                        </div>

                        <div className="flex items-center justify-between gap-4 sm:justify-end shrink-0">
                          <div className="flex items-center gap-2">
                            {passed ? (
                              <Award className="h-4 w-4 text-[#D4AF37]" />
                            ) : (
                              <CheckCircle2 className="h-4 w-4 text-slate-400" />
                            )}
                            <span className="font-mono text-sm font-bold text-[#101827] tabular-nums">
                              {att.score}/{att.totalQuestions} ({att.percentage}%)
                            </span>
                          </div>

                          <Link
                            to={`/exam/${att.examId}?attemptId=${att.id}`}
                            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 px-3.5 py-1.5 text-xs font-semibold text-[#101827] transition-colors hover:border-[#D4AF37] hover:bg-slate-50 whitespace-nowrap"
                          >
                            Review Answers
                          </Link>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            </>
          )}
        </div>
      )}
    </AppShell>
  );
}
