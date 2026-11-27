import React, { useEffect, useMemo, useState } from 'react';
import { Navigate } from 'react-router-dom';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Download,
  Edit3,
  FileSpreadsheet,
  Plus,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { EmptyState, ErrorState, LoadingState } from '../components/StateViews';
import { useAuth } from '../context/AuthContext';
import { dataService } from '../services/dataService';
import {
  Exam,
  ExamAttempt,
  ExamQuestion,
  ExamType,
  GradeLevel,
  Lesson,
  PublicUser,
  QAItem,
  Question,
  QuestionType,
  Unit,
} from '../types';

type AdminTab = 'curriculum' | 'questions' | 'exams' | 'qa' | 'students';
const GRADES: GradeLevel[] = ['2nd Secondary', '3rd Secondary', 'Baccalaureate'];
const QA_CATEGORIES: QAItem['category'][] = [
  'Grammar',
  'Novel: Great Expectations',
  'Vocabulary & Usage',
  'Academic Writing',
];

function parseCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

export function AdminPage() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<AdminTab>('curriculum');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');

  const [units, setUnits] = useState<Unit[]>([]);
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [exams, setExams] = useState<Exam[]>([]);
  const [qaItems, setQaItems] = useState<QAItem[]>([]);
  const [studentRows, setStudentRows] = useState<
    Array<{
      student: PublicUser;
      attempts: ExamAttempt[];
      averagePercentage: number;
      practiceCount: number;
      practiceAccuracy: number;
    }>
  >([]);

  // Unit Form
  const [editingUnitId, setEditingUnitId] = useState<string | undefined>(undefined);
  const [unitGrade, setUnitGrade] = useState<GradeLevel>('3rd Secondary');
  const [unitOrder, setUnitOrder] = useState(1);
  const [unitTitle, setUnitTitle] = useState('');
  const [unitDesc, setUnitDesc] = useState('');

  // Lesson Form
  const [editingLessonId, setEditingLessonId] = useState<string | undefined>(undefined);
  const [lessonUnitId, setLessonUnitId] = useState('');
  const [lessonOrder, setLessonOrder] = useState(1);
  const [lessonTitle, setLessonTitle] = useState('');
  const [lessonSummary, setLessonSummary] = useState('');

  // Question Form
  const [editingQId, setEditingQId] = useState<string | undefined>(undefined);
  const [qGrade, setQGrade] = useState<GradeLevel>('3rd Secondary');
  const [qUnitId, setQUnitId] = useState('');
  const [qLessonId, setQLessonId] = useState('');
  const [qType, setQType] = useState<QuestionType>('mcq');
  const [qPrompt, setQPrompt] = useState('');
  const [qErrorTarget, setQErrorTarget] = useState('');
  const [qOptionsText, setQOptionsText] = useState('');
  const [qCorrectAnswer, setQCorrectAnswer] = useState('');
  const [qExplanation, setQExplanation] = useState('');

  // CSV Import
  const [csvText, setCsvText] = useState('');
  const [csvDefaultUnitId, setCsvDefaultUnitId] = useState('');
  const [csvDefaultLessonId, setCsvDefaultLessonId] = useState('');
  const [csvError, setCsvError] = useState('');

  // Exam Form
  const [editingExamId, setEditingExamId] = useState<string | undefined>(undefined);
  const [examTitle, setExamTitle] = useState('');
  const [examType, setExamType] = useState<ExamType>('weekly');
  const [examGrade, setExamGrade] = useState<GradeLevel>('3rd Secondary');
  const [examDuration, setExamDuration] = useState(15);
  const [examDesc, setExamDesc] = useState('');
  const [examQuestions, setExamQuestions] = useState<ExamQuestion[]>([]);
  const [eqType, setEqType] = useState<QuestionType>('mcq');
  const [eqPrompt, setEqPrompt] = useState('');
  const [eqOptionsText, setEqOptionsText] = useState('');
  const [eqCorrect, setEqCorrect] = useState('');
  const [eqExplanation, setEqExplanation] = useState('');

  // Q&A Form
  const [editingQaId, setEditingQaId] = useState<string | undefined>(undefined);
  const [qaGrade, setQaGrade] = useState<GradeLevel>('3rd Secondary');
  const [qaCategory, setQaCategory] = useState<QAItem['category']>('Grammar');
  const [qaUnitTag, setQaUnitTag] = useState('');
  const [qaQuestion, setQaQuestion] = useState('');
  const [qaModelAnswer, setQaModelAnswer] = useState('');

  // Student Search / Expand
  const [studentSearch, setStudentSearch] = useState('');
  const [expandedStudentId, setExpandedStudentId] = useState<string | null>(null);

  if (user?.role !== 'admin') {
    return <Navigate to="/dashboard" replace />;
  }

  const notify = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(''), 3500);
  };

  const loadAll = async () => {
    setLoading(true);
    setError('');
    try {
      const [u, l, q, ex, qa, st] = await Promise.all([
        dataService.getUnits(),
        dataService.getLessons(),
        dataService.getQuestions(),
        dataService.getExams(),
        dataService.getQAItems(),
        dataService.getStudentsWithScores(),
      ]);
      setUnits(u);
      setLessons(l);
      setQuestions(q);
      setExams(ex);
      setQaItems(qa);
      setStudentRows(st);

      if (u.length > 0) {
        setLessonUnitId((prev) => prev || u[0].id);
        setQUnitId((prev) => prev || u[0].id);
        setCsvDefaultUnitId((prev) => prev || u[0].id);
      }
      if (l.length > 0) {
        setQLessonId((prev) => prev || l[0].id);
        setCsvDefaultLessonId((prev) => prev || l[0].id);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load admin workspace.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const lessonsForSelectedQUnit = useMemo(
    () => lessons.filter((l) => l.unitId === qUnitId),
    [lessons, qUnitId]
  );

  const lessonsForCsvUnit = useMemo(
    () => lessons.filter((l) => l.unitId === csvDefaultUnitId),
    [lessons, csvDefaultUnitId]
  );

  // -------- UNIT HANDLERS --------
  const handleSaveUnit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!unitTitle.trim()) return;
    await dataService.saveUnit({
      id: editingUnitId,
      grade: unitGrade,
      order: Number(unitOrder) || 1,
      title: unitTitle.trim(),
      description: unitDesc.trim(),
    });
    setEditingUnitId(undefined);
    setUnitTitle('');
    setUnitDesc('');
    await loadAll();
    notify(editingUnitId ? 'Unit updated.' : 'Unit added.');
  };

  const handleDeleteUnit = async (id: string) => {
    await dataService.deleteUnit(id);
    await loadAll();
    notify('Unit and its lessons deleted.');
  };

  // -------- LESSON HANDLERS --------
  const handleSaveLesson = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!lessonTitle.trim() || !lessonUnitId) return;
    await dataService.saveLesson({
      id: editingLessonId,
      unitId: lessonUnitId,
      order: Number(lessonOrder) || 1,
      title: lessonTitle.trim(),
      summary: lessonSummary.trim(),
    });
    setEditingLessonId(undefined);
    setLessonTitle('');
    setLessonSummary('');
    await loadAll();
    notify(editingLessonId ? 'Lesson updated.' : 'Lesson added.');
  };

  const handleDeleteLesson = async (id: string) => {
    await dataService.deleteLesson(id);
    await loadAll();
    notify('Lesson deleted.');
  };

  // -------- QUESTION HANDLERS --------
  const handleSaveQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!qPrompt.trim() || !qCorrectAnswer.trim() || !qUnitId || !qLessonId) return;
    const options =
      qType === 'mcq'
        ? qOptionsText
            .split('|')
            .map((s) => s.trim())
            .filter(Boolean)
        : qType === 'true_false'
          ? ['True', 'False']
          : undefined;

    await dataService.saveQuestion({
      id: editingQId,
      grade: qGrade,
      unitId: qUnitId,
      lessonId: qLessonId,
      type: qType,
      prompt: qPrompt.trim(),
      errorTarget: qType === 'error_correction' && qErrorTarget.trim() ? qErrorTarget.trim() : undefined,
      options,
      correctAnswer: qCorrectAnswer.trim(),
      explanation: qExplanation.trim() || 'Review the textbook rule for this structure.',
    });
    setEditingQId(undefined);
    setQPrompt('');
    setQErrorTarget('');
    setQOptionsText('');
    setQCorrectAnswer('');
    setQExplanation('');
    await loadAll();
    notify(editingQId ? 'Question updated.' : 'Question added.');
  };

  const handleDeleteQuestion = async (id: string) => {
    await dataService.deleteQuestion(id);
    await loadAll();
    notify('Question deleted.');
  };

  // -------- CSV IMPORT HANDLERS --------
  const handleDownloadTemplate = () => {
    const sample = [
      'grade,type,prompt,options,correctAnswer,explanation,errorTarget',
      '"3rd Secondary","mcq","A ________ newspaper prints serious international news.","tabloid|broadsheet|leaflet|pamphlet","broadsheet","Broadsheets carry serious journalism on large pages.",""',
      '"3rd Secondary","true_false","Stative verbs are commonly used in continuous tenses.","True|False","False","Stative verbs describe states rather than actions.",""',
      '"3rd Secondary","complete","She waited with ________ breath for the exam results.","","bated","With bated breath is a fixed idiom.",""',
      '"3rd Secondary","error_correction","While he was walked home, it started to rain.","","was walking","Ongoing past actions require Past Continuous.","was walked"',
    ].join('\n');
    const blob = new Blob([sample], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'the_professor_questions_template.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleCsvFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setCsvText(String(reader.result || ''));
    };
    reader.readAsText(file);
  };

  const handleImportCsv = async () => {
    setCsvError('');
    if (!csvDefaultUnitId || !csvDefaultLessonId) {
      setCsvError('Please select a target Unit and Lesson for imported questions.');
      return;
    }
    const lines = csvText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length === 0) {
      setCsvError('Paste CSV rows or upload a CSV file first.');
      return;
    }

    const startIdx = lines[0].toLowerCase().startsWith('grade,') ? 1 : 0;
    const parsedRows: Array<{
      grade: GradeLevel;
      unitId: string;
      lessonId: string;
      type: QuestionType;
      prompt: string;
      errorTarget?: string;
      options?: string[];
      correctAnswer: string;
      explanation: string;
    }> = [];

    for (let i = startIdx; i < lines.length; i++) {
      const cols = parseCsvLine(lines[i]);
      if (cols.length < 5) {
        setCsvError(`Row ${i + 1} has fewer than 5 columns.`);
        return;
      }
      const [rawGrade, rawType, prompt, rawOptions, correctAnswer, explanation, errorTarget] = cols;
      const grade: GradeLevel = GRADES.includes(rawGrade as GradeLevel)
        ? (rawGrade as GradeLevel)
        : '3rd Secondary';
      const validTypes: QuestionType[] = ['mcq', 'true_false', 'complete', 'error_correction'];
      const type: QuestionType = validTypes.includes(rawType as QuestionType)
        ? (rawType as QuestionType)
        : 'mcq';

      if (!prompt || !correctAnswer) {
        setCsvError(`Row ${i + 1} is missing prompt or correctAnswer.`);
        return;
      }

      const options =
        type === 'mcq'
          ? rawOptions
              .split('|')
              .map((o) => o.trim())
              .filter(Boolean)
          : type === 'true_false'
            ? ['True', 'False']
            : undefined;

      parsedRows.push({
        grade,
        unitId: csvDefaultUnitId,
        lessonId: csvDefaultLessonId,
        type,
        prompt,
        options,
        correctAnswer,
        explanation: explanation || 'Imported via CSV.',
        errorTarget: errorTarget || undefined,
      });
    }

    if (parsedRows.length === 0) {
      setCsvError('No valid question rows found to import.');
      return;
    }

    const count = await dataService.importQuestionsFromCSV(parsedRows);
    setCsvText('');
    await loadAll();
    notify(`Imported ${count} question${count === 1 ? '' : 's'} from CSV.`);
  };

  // -------- EXAM HANDLERS --------
  const handleAddQuestionToDraftExam = () => {
    if (!eqPrompt.trim() || !eqCorrect.trim()) return;
    const options =
      eqType === 'mcq'
        ? eqOptionsText
            .split('|')
            .map((s) => s.trim())
            .filter(Boolean)
        : eqType === 'true_false'
          ? ['True', 'False']
          : undefined;
    const newEq: ExamQuestion = {
      id: `eq-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
      type: eqType,
      prompt: eqPrompt.trim(),
      options,
      correctAnswer: eqCorrect.trim(),
      explanation: eqExplanation.trim() || 'See curriculum notes for details.',
    };
    setExamQuestions((prev) => [...prev, newEq]);
    setEqPrompt('');
    setEqOptionsText('');
    setEqCorrect('');
    setEqExplanation('');
  };

  const handleSaveExam = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!examTitle.trim() || examQuestions.length === 0) return;
    await dataService.saveExam({
      id: editingExamId,
      title: examTitle.trim(),
      type: examType,
      grade: examGrade,
      durationMinutes: Number(examDuration) || 15,
      description: examDesc.trim() || `${examType} assessment for ${examGrade}.`,
      questions: examQuestions,
    });
    setEditingExamId(undefined);
    setExamTitle('');
    setExamDesc('');
    setExamQuestions([]);
    await loadAll();
    notify(editingExamId ? 'Exam updated.' : 'Exam published.');
  };

  const handleDeleteExam = async (id: string) => {
    await dataService.deleteExam(id);
    await loadAll();
    notify('Exam deleted.');
  };

  // -------- Q&A HANDLERS --------
  const handleSaveQA = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!qaQuestion.trim() || !qaModelAnswer.trim()) return;
    await dataService.saveQAItem({
      id: editingQaId,
      grade: qaGrade,
      category: qaCategory,
      unitTag: qaUnitTag.trim() || qaCategory,
      question: qaQuestion.trim(),
      modelAnswer: qaModelAnswer.trim(),
    });
    setEditingQaId(undefined);
    setQaUnitTag('');
    setQaQuestion('');
    setQaModelAnswer('');
    await loadAll();
    notify(editingQaId ? 'Q&A item updated.' : 'Q&A item added.');
  };

  const handleDeleteQA = async (id: string) => {
    await dataService.deleteQAItem(id);
    await loadAll();
    notify('Q&A item deleted.');
  };

  const filteredStudents = useMemo(() => {
    const q = studentSearch.trim().toLowerCase();
    if (!q) return studentRows;
    return studentRows.filter(
      ({ student }) =>
        student.fullName.toLowerCase().includes(q) ||
        student.email.toLowerCase().includes(q) ||
        student.phone.includes(q) ||
        student.grade.toLowerCase().includes(q)
    );
  }, [studentRows, studentSearch]);

  return (
    <AppShell
      title="Admin Dashboard"
      subtitle="Manage units, lessons, textbook questions, CSV imports, exams, Q&A, and student scores."
    >
      {toast && (
        <div className="mb-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-900">
          <CheckCircle2 className="h-4 w-4 text-emerald-700" />
          {toast}
        </div>
      )}

      {/* Admin Section Tabs */}
      <div className="mb-6 flex flex-wrap gap-1.5 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xs">
        {[
          { id: 'curriculum', label: 'Units & Lessons' },
          { id: 'questions', label: 'Questions & CSV' },
          { id: 'exams', label: 'Weekly / Monthly Exams' },
          { id: 'qa', label: "This Year's Q&A" },
          { id: 'students', label: `Students (${studentRows.length})` },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id as AdminTab)}
            className={`min-h-[42px] rounded-xl px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
              activeTab === tab.id
                ? 'bg-[#101827] text-white'
                : 'text-slate-600 hover:bg-slate-100 hover:text-[#101827]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {loading ? (
        <LoadingState message="Loading administration records..." />
      ) : error ? (
        <ErrorState message={error} onRetry={loadAll} />
      ) : (
        <>
          {/* ---------------- TAB 1: UNITS & LESSONS ---------------- */}
          {activeTab === 'curriculum' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                {/* Unit Form */}
                <form
                  onSubmit={handleSaveUnit}
                  className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-3.5"
                >
                  <h2 className="font-display text-lg font-bold text-[#101827]">
                    {editingUnitId ? 'Edit Unit' : 'Add New Unit'}
                  </h2>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-600">Grade</label>
                      <select
                        value={unitGrade}
                        onChange={(e) => setUnitGrade(e.target.value as GradeLevel)}
                        className="mt-1 w-full min-h-[42px] rounded-xl border border-slate-200 px-3 text-sm"
                      >
                        {GRADES.map((g) => (
                          <option key={g} value={g}>
                            {g}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600">Order</label>
                      <input
                        type="number"
                        min={1}
                        value={unitOrder}
                        onChange={(e) => setUnitOrder(Number(e.target.value))}
                        className="mt-1 w-full min-h-[42px] rounded-xl border border-slate-200 px-3 text-sm"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600">Unit Title</label>
                    <input
                      type="text"
                      value={unitTitle}
                      onChange={(e) => setUnitTitle(e.target.value)}
                      placeholder="e.g. Unit 4: Taking Care of Ourselves"
                      className="mt-1 w-full min-h-[42px] rounded-xl border border-slate-200 px-3 text-sm"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600">Description</label>
                    <textarea
                      rows={2}
                      value={unitDesc}
                      onChange={(e) => setUnitDesc(e.target.value)}
                      placeholder="Key grammar and vocabulary overview..."
                      className="mt-1 w-full rounded-xl border border-slate-200 p-3 text-sm"
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="submit"
                      className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-[#D4AF37] px-4 py-2 text-xs font-bold text-[#101827] hover:bg-[#C19B26]"
                    >
                      <Plus className="h-4 w-4" />
                      {editingUnitId ? 'Update Unit' : 'Add Unit'}
                    </button>
                    {editingUnitId && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingUnitId(undefined);
                          setUnitTitle('');
                          setUnitDesc('');
                        }}
                        className="min-h-[42px] rounded-xl border border-slate-200 px-3 text-xs font-semibold text-slate-600"
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                </form>

                {/* Lesson Form */}
                <form
                  onSubmit={handleSaveLesson}
                  className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-3.5"
                >
                  <h2 className="font-display text-lg font-bold text-[#101827]">
                    {editingLessonId ? 'Edit Lesson' : 'Add New Lesson'}
                  </h2>
                  <div className="grid grid-cols-3 gap-3">
                    <div className="col-span-2">
                      <label className="block text-xs font-semibold text-slate-600">Parent Unit</label>
                      <select
                        value={lessonUnitId}
                        onChange={(e) => setLessonUnitId(e.target.value)}
                        className="mt-1 w-full min-h-[42px] rounded-xl border border-slate-200 px-3 text-sm"
                      >
                        {units.map((u) => (
                          <option key={u.id} value={u.id}>
                            {u.grade} · {u.title}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600">Order</label>
                      <input
                        type="number"
                        min={1}
                        value={lessonOrder}
                        onChange={(e) => setLessonOrder(Number(e.target.value))}
                        className="mt-1 w-full min-h-[42px] rounded-xl border border-slate-200 px-3 text-sm"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600">Lesson Title</label>
                    <input
                      type="text"
                      value={lessonTitle}
                      onChange={(e) => setLessonTitle(e.target.value)}
                      placeholder="e.g. Lesson 1: Reported Speech"
                      className="mt-1 w-full min-h-[42px] rounded-xl border border-slate-200 px-3 text-sm"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600">Summary</label>
                    <textarea
                      rows={2}
                      value={lessonSummary}
                      onChange={(e) => setLessonSummary(e.target.value)}
                      placeholder="Short lesson objective..."
                      className="mt-1 w-full rounded-xl border border-slate-200 p-3 text-sm"
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="submit"
                      className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-[#101827] px-4 py-2 text-xs font-bold text-white hover:bg-[#1a2438]"
                    >
                      <Plus className="h-4 w-4 text-[#D4AF37]" />
                      {editingLessonId ? 'Update Lesson' : 'Add Lesson'}
                    </button>
                    {editingLessonId && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingLessonId(undefined);
                          setLessonTitle('');
                          setLessonSummary('');
                        }}
                        className="min-h-[42px] rounded-xl border border-slate-200 px-3 text-xs font-semibold text-slate-600"
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                </form>
              </div>

              {/* Units & Lessons Directory */}
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
                <h3 className="font-display text-lg font-bold text-[#101827]">
                  Curriculum Directory ({units.length} Units · {lessons.length} Lessons)
                </h3>
                <div className="space-y-4">
                  {units.map((u) => {
                    const unitLessons = lessons.filter((l) => l.unitId === u.id);
                    return (
                      <div key={u.id} className="rounded-xl border border-slate-200 p-4">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div>
                            <p className="text-xs font-medium text-slate-500">
                              {u.grade} · Order {u.order}
                            </p>
                            <h4 className="font-semibold text-[#101827]">{u.title}</h4>
                            <p className="text-xs text-slate-600">{u.description}</p>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingUnitId(u.id);
                                setUnitGrade(u.grade);
                                setUnitOrder(u.order);
                                setUnitTitle(u.title);
                                setUnitDesc(u.description);
                              }}
                              aria-label="Edit unit"
                              className="flex min-h-[38px] min-w-[38px] items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:border-[#D4AF37] hover:text-[#101827]"
                            >
                              <Edit3 className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteUnit(u.id)}
                              aria-label="Delete unit"
                              className="flex min-h-[38px] min-w-[38px] items-center justify-center rounded-lg border border-slate-200 text-red-600 hover:bg-red-50"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </div>

                        {unitLessons.length > 0 && (
                          <div className="mt-3 divide-y divide-slate-100 border-t border-slate-100 pt-2">
                            {unitLessons.map((l) => (
                              <div key={l.id} className="flex items-center justify-between gap-2 py-2 text-sm">
                                <div className="min-w-0">
                                  <span className="font-medium text-[#101827]">{l.title}</span>
                                  <p className="truncate text-xs text-slate-500">{l.summary}</p>
                                </div>
                                <div className="flex items-center gap-1 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEditingLessonId(l.id);
                                      setLessonUnitId(l.unitId);
                                      setLessonOrder(l.order);
                                      setLessonTitle(l.title);
                                      setLessonSummary(l.summary);
                                    }}
                                    aria-label="Edit lesson"
                                    className="flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-[#101827]"
                                  >
                                    <Edit3 className="h-3.5 w-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteLesson(l.id)}
                                    aria-label="Delete lesson"
                                    className="flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg text-red-600 hover:bg-red-50"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* ---------------- TAB 2: QUESTIONS & CSV IMPORT ---------------- */}
          {activeTab === 'questions' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                {/* Add / Edit Question */}
                <form
                  onSubmit={handleSaveQuestion}
                  className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-3.5"
                >
                  <h2 className="font-display text-lg font-bold text-[#101827]">
                    {editingQId ? 'Edit Textbook Question' : 'Add Textbook Question'}
                  </h2>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-600">Grade</label>
                      <select
                        value={qGrade}
                        onChange={(e) => setQGrade(e.target.value as GradeLevel)}
                        className="mt-1 w-full min-h-[42px] rounded-xl border border-slate-200 px-3 text-sm"
                      >
                        {GRADES.map((g) => (
                          <option key={g} value={g}>
                            {g}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600">Question Type</label>
                      <select
                        value={qType}
                        onChange={(e) => setQType(e.target.value as QuestionType)}
                        className="mt-1 w-full min-h-[42px] rounded-xl border border-slate-200 px-3 text-sm"
                      >
                        <option value="mcq">Multiple Choice</option>
                        <option value="true_false">True / False</option>
                        <option value="complete">Complete</option>
                        <option value="error_correction">Error Correction</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-600">Unit</label>
                      <select
                        value={qUnitId}
                        onChange={(e) => {
                          const nextU = e.target.value;
                          setQUnitId(nextU);
                          const firstL = lessons.find((l) => l.unitId === nextU);
                          if (firstL) setQLessonId(firstL.id);
                        }}
                        className="mt-1 w-full min-h-[42px] rounded-xl border border-slate-200 px-3 text-sm"
                      >
                        {units.map((u) => (
                          <option key={u.id} value={u.id}>
                            {u.title}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600">Lesson</label>
                      <select
                        value={qLessonId}
                        onChange={(e) => setQLessonId(e.target.value)}
                        className="mt-1 w-full min-h-[42px] rounded-xl border border-slate-200 px-3 text-sm"
                      >
                        {lessonsForSelectedQUnit.map((l) => (
                          <option key={l.id} value={l.id}>
                            {l.title}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-600">Question Text</label>
                    <textarea
                      rows={2}
                      value={qPrompt}
                      onChange={(e) => setQPrompt(e.target.value)}
                      placeholder="Enter question prompt..."
                      className="mt-1 w-full rounded-xl border border-slate-200 p-3 text-sm"
                      required
                    />
                  </div>

                  {qType === 'mcq' && (
                    <div>
                      <label className="block text-xs font-semibold text-slate-600">
                        Options (separate with |)
                      </label>
                      <input
                        type="text"
                        value={qOptionsText}
                        onChange={(e) => setQOptionsText(e.target.value)}
                        placeholder="option A | option B | option C | option D"
                        className="mt-1 w-full min-h-[42px] rounded-xl border border-slate-200 px-3 text-sm"
                      />
                    </div>
                  )}

                  {qType === 'error_correction' && (
                    <div>
                      <label className="block text-xs font-semibold text-slate-600">
                        Mistake Phrase to Highlight (Optional)
                      </label>
                      <input
                        type="text"
                        value={qErrorTarget}
                        onChange={(e) => setQErrorTarget(e.target.value)}
                        placeholder="Exact phrase inside prompt to highlight"
                        className="mt-1 w-full min-h-[42px] rounded-xl border border-slate-200 px-3 text-sm"
                      />
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-semibold text-slate-600">Correct Answer</label>
                    <input
                      type="text"
                      value={qCorrectAnswer}
                      onChange={(e) => setQCorrectAnswer(e.target.value)}
                      placeholder="Exact correct option or word"
                      className="mt-1 w-full min-h-[42px] rounded-xl border border-slate-200 px-3 text-sm"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-600">Explanation</label>
                    <textarea
                      rows={2}
                      value={qExplanation}
                      onChange={(e) => setQExplanation(e.target.value)}
                      placeholder="Short grammar or curriculum explanation..."
                      className="mt-1 w-full rounded-xl border border-slate-200 p-3 text-sm"
                    />
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="submit"
                      className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-[#D4AF37] px-4 py-2 text-xs font-bold text-[#101827] hover:bg-[#C19B26]"
                    >
                      <Plus className="h-4 w-4" />
                      {editingQId ? 'Update Question' : 'Save Question'}
                    </button>
                    {editingQId && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingQId(undefined);
                          setQPrompt('');
                          setQOptionsText('');
                          setQCorrectAnswer('');
                          setQExplanation('');
                        }}
                        className="min-h-[42px] rounded-xl border border-slate-200 px-3 text-xs font-semibold text-slate-600"
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                </form>

                {/* CSV Import Panel */}
                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <FileSpreadsheet className="h-5 w-5 text-[#D4AF37]" />
                      <h2 className="font-display text-lg font-bold text-[#101827]">CSV Bulk Import</h2>
                    </div>
                    <button
                      type="button"
                      onClick={handleDownloadTemplate}
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-[#101827] hover:border-[#D4AF37]"
                    >
                      <Download className="h-3.5 w-3.5 text-[#D4AF37]" />
                      Download Template
                    </button>
                  </div>

                  <p className="text-xs leading-relaxed text-slate-600">
                    Columns: <code className="rounded bg-slate-100 px-1 py-0.5">grade,type,prompt,options,correctAnswer,explanation,errorTarget</code>. Use <code className="rounded bg-slate-100 px-1 py-0.5">|</code> between MCQ options.
                  </p>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-600">Target Unit</label>
                      <select
                        value={csvDefaultUnitId}
                        onChange={(e) => {
                          const nextU = e.target.value;
                          setCsvDefaultUnitId(nextU);
                          const firstL = lessons.find((l) => l.unitId === nextU);
                          if (firstL) setCsvDefaultLessonId(firstL.id);
                        }}
                        className="mt-1 w-full min-h-[42px] rounded-xl border border-slate-200 px-3 text-sm"
                      >
                        {units.map((u) => (
                          <option key={u.id} value={u.id}>
                            {u.title}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600">Target Lesson</label>
                      <select
                        value={csvDefaultLessonId}
                        onChange={(e) => setCsvDefaultLessonId(e.target.value)}
                        className="mt-1 w-full min-h-[42px] rounded-xl border border-slate-200 px-3 text-sm"
                      >
                        {lessonsForCsvUnit.map((l) => (
                          <option key={l.id} value={l.id}>
                            {l.title}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-2 text-xs font-semibold text-[#101827] hover:border-[#D4AF37]">
                      <Upload className="h-4 w-4 text-[#D4AF37]" />
                      Upload .csv File
                      <input type="file" accept=".csv,text/csv" onChange={handleCsvFileUpload} className="sr-only" />
                    </label>
                  </div>

                  <textarea
                    rows={5}
                    value={csvText}
                    onChange={(e) => setCsvText(e.target.value)}
                    placeholder="Or paste CSV rows here..."
                    className="w-full rounded-xl border border-slate-200 p-3 font-mono text-xs text-[#101827]"
                  />

                  {csvError && (
                    <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
                      {csvError}
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={handleImportCsv}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#101827] px-5 py-2 text-xs font-bold text-white hover:bg-[#1a2438]"
                  >
                    Import Questions
                  </button>
                </div>
              </div>

              {/* Existing Questions List */}
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                <h3 className="mb-4 font-display text-lg font-bold text-[#101827]">
                  Question Bank ({questions.length})
                </h3>
                <div className="divide-y divide-slate-100">
                  {questions.map((q) => (
                    <div key={q.id} className="flex items-start justify-between gap-4 py-3">
                      <div className="min-w-0">
                        <p className="text-xs text-slate-500">
                          {q.grade} · {q.type} · Answer: <strong className="text-[#101827]">{q.correctAnswer}</strong>
                        </p>
                        <p className="mt-1 text-sm font-medium text-[#101827]">{q.prompt}</p>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingQId(q.id);
                            setQGrade(q.grade);
                            setQUnitId(q.unitId);
                            setQLessonId(q.lessonId);
                            setQType(q.type);
                            setQPrompt(q.prompt);
                            setQErrorTarget(q.errorTarget || '');
                            setQOptionsText(q.options ? q.options.join(' | ') : '');
                            setQCorrectAnswer(q.correctAnswer);
                            setQExplanation(q.explanation);
                          }}
                          aria-label="Edit question"
                          className="flex min-h-[38px] min-w-[38px] items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-[#101827]"
                        >
                          <Edit3 className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteQuestion(q.id)}
                          aria-label="Delete question"
                          className="flex min-h-[38px] min-w-[38px] items-center justify-center rounded-lg text-red-600 hover:bg-red-50"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ---------------- TAB 3: EXAMS ---------------- */}
          {activeTab === 'exams' && (
            <div className="space-y-6">
              <form
                onSubmit={handleSaveExam}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4"
              >
                <h2 className="font-display text-lg font-bold text-[#101827]">
                  {editingExamId ? 'Edit Exam' : 'Create Weekly / Monthly Exam'}
                </h2>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-slate-600">Exam Title</label>
                    <input
                      type="text"
                      value={examTitle}
                      onChange={(e) => setExamTitle(e.target.value)}
                      placeholder="e.g. Weekly Exam 3: Conditionals & Essay"
                      className="mt-1 w-full min-h-[42px] rounded-xl border border-slate-200 px-3 text-sm"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600">Type</label>
                    <select
                      value={examType}
                      onChange={(e) => setExamType(e.target.value as ExamType)}
                      className="mt-1 w-full min-h-[42px] rounded-xl border border-slate-200 px-3 text-sm"
                    >
                      <option value="weekly">Weekly</option>
                      <option value="monthly">Monthly</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600">Duration (min)</label>
                    <input
                      type="number"
                      min={5}
                      value={examDuration}
                      onChange={(e) => setExamDuration(Number(e.target.value))}
                      className="mt-1 w-full min-h-[42px] rounded-xl border border-slate-200 px-3 text-sm"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600">Grade</label>
                    <select
                      value={examGrade}
                      onChange={(e) => setExamGrade(e.target.value as GradeLevel)}
                      className="mt-1 w-full min-h-[42px] rounded-xl border border-slate-200 px-3 text-sm"
                    >
                      {GRADES.map((g) => (
                        <option key={g} value={g}>
                          {g}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-slate-600">Description</label>
                    <input
                      type="text"
                      value={examDesc}
                      onChange={(e) => setExamDesc(e.target.value)}
                      placeholder="Brief coverage summary..."
                      className="mt-1 w-full min-h-[42px] rounded-xl border border-slate-200 px-3 text-sm"
                    />
                  </div>
                </div>

                {/* Add Question inside Exam */}
                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
                  <h3 className="text-xs font-bold uppercase tracking-wide text-[#101827]">
                    Add Question to Exam ({examQuestions.length} added)
                  </h3>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <select
                      value={eqType}
                      onChange={(e) => setEqType(e.target.value as QuestionType)}
                      className="min-h-[40px] rounded-lg border border-slate-200 bg-white px-3 text-sm"
                    >
                      <option value="mcq">Multiple Choice</option>
                      <option value="true_false">True / False</option>
                      <option value="complete">Complete</option>
                      <option value="error_correction">Error Correction</option>
                    </select>
                    <input
                      type="text"
                      value={eqCorrect}
                      onChange={(e) => setEqCorrect(e.target.value)}
                      placeholder="Correct answer"
                      className="min-h-[40px] rounded-lg border border-slate-200 bg-white px-3 text-sm"
                    />
                    <input
                      type="text"
                      value={eqExplanation}
                      onChange={(e) => setEqExplanation(e.target.value)}
                      placeholder="Short explanation"
                      className="min-h-[40px] rounded-lg border border-slate-200 bg-white px-3 text-sm"
                    />
                  </div>
                  <input
                    type="text"
                    value={eqPrompt}
                    onChange={(e) => setEqPrompt(e.target.value)}
                    placeholder="Question text..."
                    className="w-full min-h-[40px] rounded-lg border border-slate-200 bg-white px-3 text-sm"
                  />
                  {eqType === 'mcq' && (
                    <input
                      type="text"
                      value={eqOptionsText}
                      onChange={(e) => setEqOptionsText(e.target.value)}
                      placeholder="Options separated by | (e.g. choice A | choice B | choice C | choice D)"
                      className="w-full min-h-[40px] rounded-lg border border-slate-200 bg-white px-3 text-sm"
                    />
                  )}
                  <button
                    type="button"
                    onClick={handleAddQuestionToDraftExam}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#101827] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#1a2438]"
                  >
                    <Plus className="h-3.5 w-3.5 text-[#D4AF37]" />
                    Append Question
                  </button>

                  {examQuestions.length > 0 && (
                    <ul className="divide-y divide-slate-200 rounded-lg border border-slate-200 bg-white">
                      {examQuestions.map((q, i) => (
                        <li key={q.id} className="flex items-center justify-between gap-2 px-3 py-2 text-xs">
                          <span className="truncate">
                            <strong>Q{i + 1}:</strong> {q.prompt} ({q.correctAnswer})
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              setExamQuestions((prev) => prev.filter((item) => item.id !== q.id))
                            }
                            className="text-red-600 hover:underline shrink-0"
                          >
                            Remove
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="submit"
                    disabled={examQuestions.length === 0}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#D4AF37] px-5 py-2 text-sm font-bold text-[#101827] hover:bg-[#C19B26] disabled:opacity-50"
                  >
                    {editingExamId ? 'Update Exam' : 'Publish Exam'}
                  </button>
                  {editingExamId && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingExamId(undefined);
                        setExamTitle('');
                        setExamDesc('');
                        setExamQuestions([]);
                      }}
                      className="min-h-[44px] rounded-xl border border-slate-200 px-4 text-xs font-semibold text-slate-600"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </form>

              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                <h3 className="mb-4 font-display text-lg font-bold text-[#101827]">
                  Published Exams ({exams.length})
                </h3>
                <div className="divide-y divide-slate-100">
                  {exams.map((ex) => (
                    <div key={ex.id} className="flex items-center justify-between gap-4 py-3">
                      <div className="min-w-0">
                        <p className="text-xs text-slate-500 capitalize">
                          {ex.type} · {ex.grade} · {ex.durationMinutes} min · {ex.questions.length} Qs
                        </p>
                        <h4 className="font-semibold text-[#101827]">{ex.title}</h4>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingExamId(ex.id);
                            setExamTitle(ex.title);
                            setExamType(ex.type);
                            setExamGrade(ex.grade);
                            setExamDuration(ex.durationMinutes);
                            setExamDesc(ex.description);
                            setExamQuestions(ex.questions);
                          }}
                          aria-label="Edit exam"
                          className="flex min-h-[38px] min-w-[38px] items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-[#101827]"
                        >
                          <Edit3 className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteExam(ex.id)}
                          aria-label="Delete exam"
                          className="flex min-h-[38px] min-w-[38px] items-center justify-center rounded-lg text-red-600 hover:bg-red-50"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ---------------- TAB 4: THIS YEAR'S Q&A ---------------- */}
          {activeTab === 'qa' && (
            <div className="space-y-6">
              <form
                onSubmit={handleSaveQA}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-3.5"
              >
                <h2 className="font-display text-lg font-bold text-[#101827]">
                  {editingQaId ? 'Edit Q&A Item' : "Add This Year's Q&A Item"}
                </h2>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600">Grade</label>
                    <select
                      value={qaGrade}
                      onChange={(e) => setQaGrade(e.target.value as GradeLevel)}
                      className="mt-1 w-full min-h-[42px] rounded-xl border border-slate-200 px-3 text-sm"
                    >
                      {GRADES.map((g) => (
                        <option key={g} value={g}>
                          {g}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600">Category</label>
                    <select
                      value={qaCategory}
                      onChange={(e) => setQaCategory(e.target.value as QAItem['category'])}
                      className="mt-1 w-full min-h-[42px] rounded-xl border border-slate-200 px-3 text-sm"
                    >
                      {QA_CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600">Unit / Topic Tag</label>
                    <input
                      type="text"
                      value={qaUnitTag}
                      onChange={(e) => setQaUnitTag(e.target.value)}
                      placeholder="e.g. Unit 3 · Future Clauses"
                      className="mt-1 w-full min-h-[42px] rounded-xl border border-slate-200 px-3 text-sm"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600">Question</label>
                  <input
                    type="text"
                    value={qaQuestion}
                    onChange={(e) => setQaQuestion(e.target.value)}
                    placeholder="Enter key question..."
                    className="mt-1 w-full min-h-[42px] rounded-xl border border-slate-200 px-3 text-sm"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600">Model Answer</label>
                  <textarea
                    rows={3}
                    value={qaModelAnswer}
                    onChange={(e) => setQaModelAnswer(e.target.value)}
                    placeholder="Enter comprehensive model answer..."
                    className="mt-1 w-full rounded-xl border border-slate-200 p-3 text-sm"
                    required
                  />
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="submit"
                    className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-[#D4AF37] px-4 py-2 text-xs font-bold text-[#101827] hover:bg-[#C19B26]"
                  >
                    <Plus className="h-4 w-4" />
                    {editingQaId ? 'Update Q&A' : 'Add Q&A'}
                  </button>
                  {editingQaId && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingQaId(undefined);
                        setQaUnitTag('');
                        setQaQuestion('');
                        setQaModelAnswer('');
                      }}
                      className="min-h-[42px] rounded-xl border border-slate-200 px-3 text-xs font-semibold text-slate-600"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </form>

              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                <h3 className="mb-4 font-display text-lg font-bold text-[#101827]">
                  Published Q&amp;A Items ({qaItems.length})
                </h3>
                <div className="divide-y divide-slate-100">
                  {qaItems.map((item) => (
                    <div key={item.id} className="flex items-start justify-between gap-4 py-3">
                      <div className="min-w-0">
                        <p className="text-xs text-slate-500">
                          {item.grade} · {item.category} · {item.unitTag}
                        </p>
                        <h4 className="mt-0.5 text-sm font-semibold text-[#101827]">{item.question}</h4>
                        <p className="mt-1 line-clamp-2 text-xs text-slate-600">{item.modelAnswer}</p>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingQaId(item.id);
                            setQaGrade(item.grade);
                            setQaCategory(item.category);
                            setQaUnitTag(item.unitTag);
                            setQaQuestion(item.question);
                            setQaModelAnswer(item.modelAnswer);
                          }}
                          aria-label="Edit Q&A"
                          className="flex min-h-[38px] min-w-[38px] items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-[#101827]"
                        >
                          <Edit3 className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteQA(item.id)}
                          aria-label="Delete Q&A"
                          className="flex min-h-[38px] min-w-[38px] items-center justify-center rounded-lg text-red-600 hover:bg-red-50"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ---------------- TAB 5: STUDENTS & SCORES ---------------- */}
          {activeTab === 'students' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
                <div className="relative flex-1 min-w-[220px]">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="search"
                    value={studentSearch}
                    onChange={(e) => setStudentSearch(e.target.value)}
                    placeholder="Search students by name, email, phone, or grade..."
                    className="w-full min-h-[42px] rounded-xl border border-slate-200 pl-9 pr-3 text-sm"
                  />
                </div>
                <span className="text-xs font-medium text-slate-500 tabular-nums">
                  {filteredStudents.length} student{filteredStudents.length === 1 ? '' : 's'}
                </span>
              </div>

              {filteredStudents.length === 0 ? (
                <EmptyState
                  title="No students matched"
                  description="Try clearing the search query or wait for students to sign up."
                />
              ) : (
                <div className="space-y-3">
                  {filteredStudents.map(({ student, attempts, averagePercentage, practiceCount, practiceAccuracy }) => {
                    const isExpanded = expandedStudentId === student.id;
                    return (
                      <div key={student.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                          <div>
                            <h3 className="font-display text-lg font-bold text-[#101827]">{student.fullName}</h3>
                            <p className="text-xs text-slate-500">
                              {student.grade} · {student.email} · <span className="font-mono">{student.phone}</span>
                            </p>
                          </div>

                          <div className="flex flex-wrap items-center gap-4 text-xs">
                            <div>
                              <span className="text-slate-500">Exams:</span>{' '}
                              <strong className="font-mono text-[#101827] tabular-nums">{attempts.length}</strong>
                            </div>
                            <div>
                              <span className="text-slate-500">Avg Score:</span>{' '}
                              <strong className="font-mono text-[#D4AF37] tabular-nums">
                                {attempts.length > 0 ? `${averagePercentage}%` : '—'}
                              </strong>
                            </div>
                            <div>
                              <span className="text-slate-500">Practice:</span>{' '}
                              <strong className="font-mono text-[#101827] tabular-nums">
                                {practiceCount} Qs ({practiceAccuracy}%)
                              </strong>
                            </div>
                            <button
                              type="button"
                              onClick={() => setExpandedStudentId(isExpanded ? null : student.id)}
                              className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 font-semibold text-[#101827] hover:border-[#D4AF37]"
                            >
                              {isExpanded ? 'Hide Scores' : 'View Scores'}
                              {isExpanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                            </button>
                          </div>
                        </div>

                        {isExpanded && (
                          <div className="mt-4 border-t border-slate-100 pt-3">
                            {attempts.length === 0 ? (
                              <p className="text-xs text-slate-500">This student has not completed any timed exams yet.</p>
                            ) : (
                              <div className="divide-y divide-slate-100">
                                {attempts.map((att) => (
                                  <div key={att.id} className="flex items-center justify-between gap-3 py-2 text-xs">
                                    <div>
                                      <span className="font-semibold text-[#101827]">{att.examTitle}</span>
                                      <span className="ml-2 text-slate-500">
                                        {new Date(att.submittedAt).toLocaleDateString('en-GB', {
                                          day: 'numeric',
                                          month: 'short',
                                          year: 'numeric',
                                        })}
                                      </span>
                                    </div>
                                    <span className="font-mono font-bold text-[#101827] tabular-nums">
                                      {att.score}/{att.totalQuestions} ({att.percentage}%)
                                    </span>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </>
      )}
    </AppShell>
  );
}
