import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Clock, FileCheck2 } from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { EmptyState, ErrorState, LoadingState } from '../components/StateViews';
import { useAuth } from '../context/AuthContext';
import { dataService } from '../services/dataService';
import { Exam, ExamAttempt, ExamType, GradeLevel } from '../types';

interface ExamsPageProps {
  examType: ExamType;
}

export function ExamsPage({ examType }: ExamsPageProps) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [exams, setExams] = useState<Exam[]>([]);
  const [attempts, setAttempts] = useState<ExamAttempt[]>([]);
  const [gradeFilter, setGradeFilter] = useState<'All' | GradeLevel>('All');

  const loadExams = async () => {
    if (!user) return;
    setLoading(true);
    setError('');
    try {
      const [examList, userAttempts] = await Promise.all([
        dataService.getExams(examType),
        dataService.getExamAttemptsByUser(user.id),
      ]);
      setExams(examList);
      setAttempts(userAttempts);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load exams.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadExams();
  }, [examType, user?.id]);

  const filteredExams = useMemo(() => {
    if (gradeFilter === 'All') return exams;
    return exams.filter((e) => e.grade === gradeFilter);
  }, [exams, gradeFilter]);

  const bestScoreByExam = useMemo(() => {
    const map = new Map<string, ExamAttempt>();
    for (const att of attempts) {
      const existing = map.get(att.examId);
      if (!existing || att.percentage > existing.percentage) {
        map.set(att.examId, att);
      }
    }
    return map;
  }, [attempts]);

  const isWeekly = examType === 'weekly';

  return (
    <AppShell
      title={isWeekly ? 'Weekly Exams' : 'Monthly Exams'}
      subtitle={
        isWeekly
          ? 'Focused timed unit evaluations with instant grading and full answer review.'
          : 'Comprehensive multi-unit assessments designed for Thanaweya Amma readiness.'
      }
    >
      {loading ? (
        <LoadingState message={`Loading ${examType} exams...`} />
      ) : error ? (
        <ErrorState message={error} onRetry={loadExams} />
      ) : (
        <div className="space-y-6">
          {/* Switch Weekly / Monthly + Grade Filter */}
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
            <div className="flex items-center gap-1 rounded-xl bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => navigate('/exams/weekly')}
                className={`min-h-[40px] rounded-lg px-4 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                  isWeekly ? 'bg-[#101827] text-white shadow-xs' : 'text-slate-600 hover:text-[#101827]'
                }`}
              >
                Weekly Exams
              </button>
              <button
                type="button"
                onClick={() => navigate('/exams/monthly')}
                className={`min-h-[40px] rounded-lg px-4 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                  !isWeekly ? 'bg-[#101827] text-white shadow-xs' : 'text-slate-600 hover:text-[#101827]'
                }`}
              >
                Monthly Exams
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {(['All', '2nd Secondary', '3rd Secondary', 'Baccalaureate'] as const).map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => setGradeFilter(g)}
                  className={`min-h-[38px] rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                    gradeFilter === g
                      ? 'border-[#D4AF37] bg-[#F7F1DC] text-[#101827]'
                      : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                  }`}
                >
                  {g === 'All' ? 'All Grades' : g}
                </button>
              ))}
            </div>
          </div>

          {/* Exam Cards */}
          {filteredExams.length === 0 ? (
            <EmptyState
              title={`No ${examType} exams available`}
              description="Check back soon or switch the grade filter to view other published exams."
            />
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {filteredExams.map((exam) => {
                const best = bestScoreByExam.get(exam.id);
                return (
                  <article
                    key={exam.id}
                    className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-xs transition-all hover:border-[#D4AF37]"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                        <span className="font-semibold text-[#101827]">{exam.grade}</span>
                        <span aria-hidden="true">·</span>
                        <span>{exam.questions.length} Questions</span>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1 tabular-nums">
                          <Clock className="h-3.5 w-3.5 text-[#D4AF37]" />
                          {exam.durationMinutes} min
                        </span>
                      </div>

                      <h2 className="mt-2.5 font-display text-xl font-bold text-[#101827]">
                        {exam.title}
                      </h2>
                      <p className="mt-2 text-sm leading-relaxed text-slate-600">{exam.description}</p>
                    </div>

                    <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
                      {best ? (
                        <Link
                          to={`/exam/${exam.id}?attemptId=${best.id}`}
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 hover:underline"
                        >
                          <FileCheck2 className="h-4 w-4" />
                          Best Score: <span className="font-mono tabular-nums">{best.percentage}%</span> ({best.score}/{best.totalQuestions})
                        </Link>
                      ) : (
                        <span className="text-xs font-medium text-slate-500">Not attempted yet</span>
                      )}

                      <Link
                        to={`/exam/${exam.id}`}
                        className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#D4AF37] px-5 py-2 text-sm font-bold text-[#101827] transition-colors hover:bg-[#C19B26] whitespace-nowrap"
                      >
                        {best ? 'Retake Exam' : 'Start Exam'}
                        <ArrowRight className="h-4 w-4" />
                      </Link>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}
    </AppShell>
  );
}
