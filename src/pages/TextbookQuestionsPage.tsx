import React, { useEffect, useMemo, useState } from 'react';
import {
  Bookmark,
  CheckCircle2,
  RotateCcw,
  Search,
  XCircle,
} from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { EmptyState, ErrorState, LoadingState } from '../components/StateViews';
import { useAuth } from '../context/AuthContext';
import { dataService, normalizeAnswer } from '../services/dataService';
import { GradeLevel, Lesson, PracticeProgress, Question, QuestionType, Unit } from '../types';

const TYPE_LABELS: Record<QuestionType, string> = {
  mcq: 'Multiple Choice',
  true_false: 'True / False',
  complete: 'Complete',
  error_correction: 'Error Correction',
};

const GRADES: Array<'All' | GradeLevel> = ['All', '2nd Secondary', '3rd Secondary', 'Baccalaureate'];

function renderPromptWithHighlight(prompt: string, errorTarget?: string) {
  if (!errorTarget) return prompt;
  const idx = prompt.toLowerCase().indexOf(errorTarget.toLowerCase());
  if (idx === -1) return prompt;
  const before = prompt.slice(0, idx);
  const match = prompt.slice(idx, idx + errorTarget.length);
  const after = prompt.slice(idx + errorTarget.length);
  return (
    <>
      {before}
      <span className="rounded bg-amber-100 px-1.5 py-0.5 font-semibold text-amber-900 underline decoration-amber-600 decoration-wavy underline-offset-4">
        {match}
      </span>
      {after}
    </>
  );
}

export function TextbookQuestionsPage() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [units, setUnits] = useState<Unit[]>([]);
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [progress, setProgress] = useState<PracticeProgress>({ answered: {}, bookmarks: [], qaBookmarks: [] });

  const [selectedGrade, setSelectedGrade] = useState<'All' | GradeLevel>(user?.grade || '3rd Secondary');
  const [selectedUnitId, setSelectedUnitId] = useState<string>('all');
  const [selectedLessonId, setSelectedLessonId] = useState<string>('all');
  const [selectedType, setSelectedType] = useState<'all' | QuestionType>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [bookmarkedOnly, setBookmarkedOnly] = useState(false);

  const [draftInputs, setDraftInputs] = useState<Record<string, string>>({});
  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({});

  const loadData = async () => {
    if (!user) return;
    setLoading(true);
    setError('');
    try {
      const [allUnits, allLessons, allQuestions, userProgress] = await Promise.all([
        dataService.getUnits(),
        dataService.getLessons(),
        dataService.getQuestions(),
        dataService.getPracticeProgress(user.id),
      ]);
      setUnits(allUnits);
      setLessons(allLessons);
      setQuestions(allQuestions);
      setProgress(userProgress);

      const initialRevealed: Record<string, boolean> = {};
      const initialDrafts: Record<string, string> = {};
      for (const [qId, record] of Object.entries(userProgress.answered)) {
        initialRevealed[qId] = true;
        initialDrafts[qId] = record.userAnswer;
      }
      setRevealedIds(initialRevealed);
      setDraftInputs(initialDrafts);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load textbook questions.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [user?.id]);

  const filteredUnits = useMemo(() => {
    if (selectedGrade === 'All') return units;
    return units.filter((u) => u.grade === selectedGrade);
  }, [units, selectedGrade]);

  const filteredLessons = useMemo(() => {
    const unitIds = new Set(filteredUnits.map((u) => u.id));
    if (selectedUnitId === 'all') {
      return lessons.filter((l) => unitIds.has(l.unitId));
    }
    return lessons.filter((l) => l.unitId === selectedUnitId);
  }, [lessons, filteredUnits, selectedUnitId]);

  const unitMap = useMemo(() => new Map(units.map((u) => [u.id, u])), [units]);
  const lessonMap = useMemo(() => new Map(lessons.map((l) => [l.id, l])), [lessons]);

  const filteredQuestions = useMemo(() => {
    const qLower = searchQuery.trim().toLowerCase();
    return questions.filter((q) => {
      if (selectedGrade !== 'All' && q.grade !== selectedGrade) return false;
      if (selectedUnitId !== 'all' && q.unitId !== selectedUnitId) return false;
      if (selectedLessonId !== 'all' && q.lessonId !== selectedLessonId) return false;
      if (selectedType !== 'all' && q.type !== selectedType) return false;
      if (bookmarkedOnly && !progress.bookmarks.includes(q.id)) return false;

      if (qLower) {
        const unitTitle = unitMap.get(q.unitId)?.title.toLowerCase() || '';
        const lessonTitle = lessonMap.get(q.lessonId)?.title.toLowerCase() || '';
        const haystack = `${q.prompt} ${q.explanation} ${unitTitle} ${lessonTitle}`.toLowerCase();
        if (!haystack.includes(qLower)) return false;
      }
      return true;
    });
  }, [
    questions,
    selectedGrade,
    selectedUnitId,
    selectedLessonId,
    selectedType,
    bookmarkedOnly,
    progress.bookmarks,
    searchQuery,
    unitMap,
    lessonMap,
  ]);

  const handleGradeChange = (grade: 'All' | GradeLevel) => {
    setSelectedGrade(grade);
    setSelectedUnitId('all');
    setSelectedLessonId('all');
  };

  const handleUnitChange = (unitId: string) => {
    setSelectedUnitId(unitId);
    setSelectedLessonId('all');
  };

  const submitAnswer = async (q: Question, answerValue: string) => {
    if (!user) return;
    const trimmed = answerValue.trim();
    if (!trimmed) return;
    const isCorrect = normalizeAnswer(trimmed) === normalizeAnswer(q.correctAnswer);
    setDraftInputs((prev) => ({ ...prev, [q.id]: trimmed }));
    setRevealedIds((prev) => ({ ...prev, [q.id]: true }));
    const updated = await dataService.recordPracticeAnswer(user.id, q.id, trimmed, isCorrect);
    setProgress(updated);
  };

  const resetQuestion = (qId: string) => {
    setRevealedIds((prev) => ({ ...prev, [qId]: false }));
    setDraftInputs((prev) => ({ ...prev, [qId]: '' }));
  };

  const handleToggleBookmark = async (qId: string) => {
    if (!user) return;
    const updated = await dataService.toggleBookmark(user.id, qId);
    setProgress(updated);
  };

  return (
    <AppShell
      title="Textbook Questions"
      subtitle="Browse by grade, unit, and lesson. Check answers immediately with detailed explanations."
    >
      {loading ? (
        <LoadingState message="Loading textbook question bank..." />
      ) : error ? (
        <ErrorState message={error} onRetry={loadData} />
      ) : (
        <div className="space-y-6">
          {/* Filters & Search Bar */}
          <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5 space-y-4">
            {/* Grade Segmented Tabs */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1.5 rounded-xl bg-slate-100 p-1">
                {GRADES.map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => handleGradeChange(g)}
                    className={`min-h-[38px] rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                      selectedGrade === g
                        ? 'bg-[#101827] text-white shadow-xs'
                        : 'text-slate-600 hover:text-[#101827]'
                    }`}
                  >
                    {g === 'All' ? 'All Grades' : g}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setBookmarkedOnly((prev) => !prev)}
                className={`inline-flex min-h-[40px] items-center gap-2 rounded-xl border px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                  bookmarkedOnly
                    ? 'border-[#D4AF37] bg-[#F7F1DC] text-[#101827]'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                }`}
              >
                <Bookmark className={`h-4 w-4 ${bookmarkedOnly ? 'fill-[#D4AF37] text-[#D4AF37]' : 'text-slate-500'}`} />
                Bookmarked ({progress.bookmarks.length})
              </button>
            </div>

            {/* Unit, Lesson, Type, Search */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label htmlFor="filter-unit" className="block text-xs font-medium text-slate-500">
                  Unit
                </label>
                <select
                  id="filter-unit"
                  value={selectedUnitId}
                  onChange={(e) => handleUnitChange(e.target.value)}
                  className="mt-1 block w-full min-h-[44px] rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-[#101827] focus:border-[#D4AF37] focus:outline-none"
                >
                  <option value="all">All Units ({filteredUnits.length})</option>
                  {filteredUnits.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.title}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="filter-lesson" className="block text-xs font-medium text-slate-500">
                  Lesson
                </label>
                <select
                  id="filter-lesson"
                  value={selectedLessonId}
                  onChange={(e) => setSelectedLessonId(e.target.value)}
                  className="mt-1 block w-full min-h-[44px] rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-[#101827] focus:border-[#D4AF37] focus:outline-none"
                >
                  <option value="all">All Lessons ({filteredLessons.length})</option>
                  {filteredLessons.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.title}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="filter-type" className="block text-xs font-medium text-slate-500">
                  Question Type
                </label>
                <select
                  id="filter-type"
                  value={selectedType}
                  onChange={(e) => setSelectedType(e.target.value as 'all' | QuestionType)}
                  className="mt-1 block w-full min-h-[44px] rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-[#101827] focus:border-[#D4AF37] focus:outline-none"
                >
                  <option value="all">All Types</option>
                  <option value="mcq">Multiple Choice</option>
                  <option value="true_false">True / False</option>
                  <option value="complete">Complete</option>
                  <option value="error_correction">Error Correction</option>
                </select>
              </div>

              <div>
                <label htmlFor="search-questions" className="block text-xs font-medium text-slate-500">
                  Search
                </label>
                <div className="relative mt-1">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="search-questions"
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search topic or keyword..."
                    className="block w-full min-h-[44px] rounded-xl border border-slate-200 bg-white pl-9 pr-3 py-2 text-sm text-[#101827] placeholder:text-slate-400 focus:border-[#D4AF37] focus:outline-none"
                  />
                </div>
              </div>
            </div>
          </section>

          {/* Count Summary */}
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>
              Showing <strong className="text-[#101827] tabular-nums">{filteredQuestions.length}</strong> question
              {filteredQuestions.length === 1 ? '' : 's'}
            </span>
            {(selectedUnitId !== 'all' || selectedLessonId !== 'all' || selectedType !== 'all' || bookmarkedOnly || searchQuery) && (
              <button
                type="button"
                onClick={() => {
                  setSelectedUnitId('all');
                  setSelectedLessonId('all');
                  setSelectedType('all');
                  setBookmarkedOnly(false);
                  setSearchQuery('');
                }}
                className="font-semibold text-[#101827] underline decoration-[#D4AF37] underline-offset-4"
              >
                Reset Filters
              </button>
            )}
          </div>

          {/* Questions List */}
          {filteredQuestions.length === 0 ? (
            <EmptyState
              title="No matching questions found"
              description="Try switching your grade, unit, or search term to explore other textbook questions."
            />
          ) : (
            <div className="space-y-4">
              {filteredQuestions.map((q, index) => {
                const unitTitle = unitMap.get(q.unitId)?.title || 'Unit';
                const lessonTitle = lessonMap.get(q.lessonId)?.title || 'Lesson';
                const isRevealed = Boolean(revealedIds[q.id]);
                const currentAnswer = draftInputs[q.id] || '';
                const isCorrect =
                  isRevealed && normalizeAnswer(currentAnswer) === normalizeAnswer(q.correctAnswer);
                const isBookmarked = progress.bookmarks.includes(q.id);

                return (
                  <article
                    key={q.id}
                    className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6"
                  >
                    {/* Unboxed Metadata + Bookmark */}
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                        <span className="font-semibold text-[#101827] tabular-nums">Q{index + 1}</span>
                        <span aria-hidden="true">·</span>
                        <span>{q.grade}</span>
                        <span aria-hidden="true">·</span>
                        <span>{unitTitle}</span>
                        <span aria-hidden="true">·</span>
                        <span>{lessonTitle}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-medium text-slate-700">{TYPE_LABELS[q.type]}</span>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleToggleBookmark(q.id)}
                        aria-label={isBookmarked ? 'Remove bookmark' : 'Bookmark question'}
                        className="flex min-h-[44px] min-w-[44px] -mt-2 -mr-2 shrink-0 items-center justify-center rounded-xl text-slate-400 transition-colors hover:bg-slate-100 hover:text-[#D4AF37]"
                      >
                        <Bookmark
                          className={`h-5 w-5 ${isBookmarked ? 'fill-[#D4AF37] text-[#D4AF37]' : ''}`}
                        />
                      </button>
                    </div>

                    {/* Question Prompt */}
                    <h3 className="mt-2 text-base font-semibold leading-relaxed text-[#101827] sm:text-lg">
                      {renderPromptWithHighlight(q.prompt, q.errorTarget)}
                    </h3>

                    {/* Answer Controls */}
                    {(q.type === 'mcq' || q.type === 'true_false') && q.options && (
                      <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                        {q.options.map((opt) => {
                          const isChosen = normalizeAnswer(currentAnswer) === normalizeAnswer(opt);
                          const isRightOption = normalizeAnswer(opt) === normalizeAnswer(q.correctAnswer);

                          let btnStyle =
                            'border-slate-200 bg-white text-[#101827] hover:border-[#D4AF37] hover:bg-slate-50';
                          if (isRevealed) {
                            if (isRightOption) {
                              btnStyle = 'border-emerald-500 bg-emerald-50 text-emerald-950 font-semibold';
                            } else if (isChosen && !isRightOption) {
                              btnStyle = 'border-red-400 bg-red-50 text-red-950';
                            } else {
                              btnStyle = 'border-slate-200 bg-slate-50/70 text-slate-500';
                            }
                          }

                          return (
                            <button
                              key={opt}
                              type="button"
                              disabled={isRevealed}
                              onClick={() => submitAnswer(q, opt)}
                              className={`flex min-h-[46px] items-center justify-between gap-2 rounded-xl border px-4 py-2.5 text-left text-sm transition-colors ${btnStyle}`}
                            >
                              <span>{opt}</span>
                              {isRevealed && isRightOption && (
                                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                              )}
                              {isRevealed && isChosen && !isRightOption && (
                                <XCircle className="h-4 w-4 shrink-0 text-red-600" />
                              )}
                            </button>
                          );
                        })}
                      </div>
                    )}

                    {(q.type === 'complete' || q.type === 'error_correction') && (
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          submitAnswer(q, currentAnswer);
                        }}
                        className="mt-4 flex flex-col gap-2.5 sm:flex-row"
                      >
                        <input
                          type="text"
                          disabled={isRevealed}
                          value={currentAnswer}
                          onChange={(e) =>
                            setDraftInputs((prev) => ({ ...prev, [q.id]: e.target.value }))
                          }
                          placeholder={
                            q.type === 'complete'
                              ? 'Type the missing word or phrase...'
                              : 'Type the corrected word or phrase...'
                          }
                          className="min-h-[46px] flex-1 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-[#101827] placeholder:text-slate-400 focus:border-[#D4AF37] focus:outline-none disabled:bg-slate-50"
                        />
                        {!isRevealed && (
                          <button
                            type="submit"
                            disabled={!currentAnswer.trim()}
                            className="inline-flex min-h-[46px] items-center justify-center rounded-xl bg-[#D4AF37] px-5 py-2.5 text-sm font-bold text-[#101827] transition-colors hover:bg-[#C19B26] disabled:opacity-50 whitespace-nowrap"
                          >
                            Check Answer
                          </button>
                        )}
                      </form>
                    )}

                    {/* Explanation Reveal */}
                    {isRevealed && (
                      <div
                        className={`mt-4 rounded-xl border p-4 ${
                          isCorrect
                            ? 'border-emerald-200 bg-emerald-50/70'
                            : 'border-amber-200 bg-amber-50/70'
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            {isCorrect ? (
                              <CheckCircle2 className="h-5 w-5 text-emerald-700" />
                            ) : (
                              <XCircle className="h-5 w-5 text-red-700" />
                            )}
                            <span
                              className={`text-sm font-bold ${
                                isCorrect ? 'text-emerald-900' : 'text-red-900'
                              }`}
                            >
                              {isCorrect ? 'Correct Answer' : 'Incorrect Answer'}
                            </span>
                          </div>

                          <button
                            type="button"
                            onClick={() => resetQuestion(q.id)}
                            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-white/80"
                          >
                            <RotateCcw className="h-3.5 w-3.5" />
                            Try Again
                          </button>
                        </div>

                        <p className="mt-2 text-sm text-[#101827]">
                          <strong className="font-semibold">Correct Answer:</strong> {q.correctAnswer}
                        </p>
                        <p className="mt-1.5 text-sm leading-relaxed text-slate-700">
                          <strong className="font-semibold text-[#101827]">Explanation:</strong> {q.explanation}
                        </p>
                      </div>
                    )}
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
