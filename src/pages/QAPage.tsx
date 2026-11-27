import React, { useEffect, useMemo, useState } from 'react';
import { Bookmark, ChevronDown, ChevronUp, Search } from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { EmptyState, ErrorState, LoadingState } from '../components/StateViews';
import { useAuth } from '../context/AuthContext';
import { dataService } from '../services/dataService';
import { GradeLevel, PracticeProgress, QAItem } from '../types';

const CATEGORIES = [
  'All',
  'Grammar',
  'Novel: Great Expectations',
  'Vocabulary & Usage',
  'Academic Writing',
] as const;

export function QAPage() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [items, setItems] = useState<QAItem[]>([]);
  const [progress, setProgress] = useState<PracticeProgress>({ answered: {}, bookmarks: [], qaBookmarks: [] });

  const [selectedGrade, setSelectedGrade] = useState<'All' | GradeLevel>('All');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});
  const [savedOnly, setSavedOnly] = useState(false);

  const loadQA = async () => {
    if (!user) return;
    setLoading(true);
    setError('');
    try {
      const [qaList, userProgress] = await Promise.all([
        dataService.getQAItems(),
        dataService.getPracticeProgress(user.id),
      ]);
      setItems(qaList);
      setProgress(userProgress);
      if (qaList.length > 0) {
        setExpandedIds({ [qaList[0].id]: true });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load Q&A bank.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadQA();
  }, [user?.id]);

  const filteredItems = useMemo(() => {
    const qLower = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      if (selectedGrade !== 'All' && item.grade !== selectedGrade) return false;
      if (selectedCategory !== 'All' && item.category !== selectedCategory) return false;
      if (savedOnly && !progress.qaBookmarks.includes(item.id)) return false;
      if (qLower) {
        const text = `${item.question} ${item.modelAnswer} ${item.unitTag} ${item.category}`.toLowerCase();
        if (!text.includes(qLower)) return false;
      }
      return true;
    });
  }, [items, selectedGrade, selectedCategory, savedOnly, progress.qaBookmarks, searchQuery]);

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleToggleBookmark = async (qaId: string) => {
    if (!user) return;
    const updated = await dataService.toggleQABookmark(user.id, qaId);
    setProgress(updated);
  };

  const expandAll = () => {
    const next: Record<string, boolean> = {};
    for (const item of filteredItems) next[item.id] = true;
    setExpandedIds(next);
  };

  const collapseAll = () => setExpandedIds({});

  return (
    <AppShell
      title="This Year's Q&A"
      subtitle="High-yield model questions and answers curated for the current academic year."
    >
      {loading ? (
        <LoadingState message="Loading this year's Q&A..." />
      ) : error ? (
        <ErrorState message={error} onRetry={loadQA} />
      ) : (
        <div className="space-y-6">
          {/* Controls */}
          <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1.5 rounded-xl bg-slate-100 p-1">
                {(['All', '2nd Secondary', '3rd Secondary', 'Baccalaureate'] as const).map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => setSelectedGrade(g)}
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
                onClick={() => setSavedOnly((prev) => !prev)}
                className={`inline-flex min-h-[40px] items-center gap-2 rounded-xl border px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                  savedOnly
                    ? 'border-[#D4AF37] bg-[#F7F1DC] text-[#101827]'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                }`}
              >
                <Bookmark className={`h-4 w-4 ${savedOnly ? 'fill-[#D4AF37] text-[#D4AF37]' : 'text-slate-500'}`} />
                Saved ({progress.qaBookmarks.length})
              </button>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="qa-category" className="block text-xs font-medium text-slate-500">
                  Topic Category
                </label>
                <select
                  id="qa-category"
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="mt-1 block w-full min-h-[44px] rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-[#101827] focus:border-[#D4AF37] focus:outline-none"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c === 'All' ? 'All Categories' : c}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="qa-search" className="block text-xs font-medium text-slate-500">
                  Search Questions &amp; Answers
                </label>
                <div className="relative mt-1">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="qa-search"
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search Great Expectations, inversion, essays..."
                    className="block w-full min-h-[44px] rounded-xl border border-slate-200 bg-white pl-9 pr-3 py-2 text-sm text-[#101827] placeholder:text-slate-400 focus:border-[#D4AF37] focus:outline-none"
                  />
                </div>
              </div>
            </div>
          </section>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-medium text-slate-500">
            <span>
              <strong className="text-[#101827] tabular-nums">{filteredItems.length}</strong> Q&amp;A item
              {filteredItems.length === 1 ? '' : 's'}
            </span>
            {filteredItems.length > 0 && (
              <div className="flex items-center gap-3">
                <button type="button" onClick={expandAll} className="font-semibold text-[#101827] hover:text-[#C19B26]">
                  Expand All
                </button>
                <span aria-hidden="true">·</span>
                <button type="button" onClick={collapseAll} className="font-semibold text-slate-600 hover:text-[#101827]">
                  Collapse All
                </button>
              </div>
            )}
          </div>

          {filteredItems.length === 0 ? (
            <EmptyState
              title="No matching Q&A items"
              description="Try adjusting your grade, topic category, or search keywords."
            />
          ) : (
            <div className="space-y-3.5">
              {filteredItems.map((item) => {
                const isExpanded = Boolean(expandedIds[item.id]);
                const isSaved = progress.qaBookmarks.includes(item.id);

                return (
                  <article
                    key={item.id}
                    className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition-colors hover:border-slate-300"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                          <span className="font-semibold text-[#101827]">{item.grade}</span>
                          <span aria-hidden="true">·</span>
                          <span>{item.category}</span>
                          <span aria-hidden="true">·</span>
                          <span>{item.unitTag}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => toggleExpand(item.id)}
                          className="mt-2 flex w-full items-start justify-between gap-3 text-left"
                        >
                          <h3 className="text-base font-semibold leading-snug text-[#101827]">
                            {item.question}
                          </h3>
                          <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-[#101827]">
                            {isExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                          </span>
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleToggleBookmark(item.id)}
                        aria-label={isSaved ? 'Remove from saved Q&A' : 'Save Q&A'}
                        className="flex min-h-[44px] min-w-[44px] -mt-1 -mr-1 shrink-0 items-center justify-center rounded-xl text-slate-400 hover:bg-slate-100 hover:text-[#D4AF37]"
                      >
                        <Bookmark className={`h-5 w-5 ${isSaved ? 'fill-[#D4AF37] text-[#D4AF37]' : ''}`} />
                      </button>
                    </div>

                    {isExpanded && (
                      <div className="mt-4 rounded-xl border border-[#D4AF37]/30 bg-[#F7F1DC]/40 p-4">
                        <p className="text-xs font-bold uppercase tracking-wide text-[#101827]">
                          Model Answer
                        </p>
                        <p className="mt-1.5 text-sm leading-relaxed text-slate-800">
                          {item.modelAnswer}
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
