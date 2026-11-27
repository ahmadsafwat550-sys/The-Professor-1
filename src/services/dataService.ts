import { SEED_DATA } from '../data/seedData';
import {
  AppStateSnapshot,
  Exam,
  ExamAttempt,
  ExamQuestion,
  GradeLevel,
  Lesson,
  PracticeProgress,
  PublicUser,
  QAItem,
  Question,
  QuestionType,
  Unit,
  User,
} from '../types';

const STORAGE_KEY = 'the_professor_app_db_v1';
const SESSION_KEY = 'the_professor_session_user_id';

function cloneSeed(): AppStateSnapshot {
  return JSON.parse(JSON.stringify(SEED_DATA)) as AppStateSnapshot;
}

function readDb(): AppStateSnapshot {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const initial = cloneSeed();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
      return initial;
    }
    const parsed = JSON.parse(raw) as Partial<AppStateSnapshot>;
    const seed = cloneSeed();
    return {
      users: Array.isArray(parsed.users) && parsed.users.length > 0 ? parsed.users : seed.users,
      units: Array.isArray(parsed.units) ? parsed.units : seed.units,
      lessons: Array.isArray(parsed.lessons) ? parsed.lessons : seed.lessons,
      questions: Array.isArray(parsed.questions) ? parsed.questions : seed.questions,
      exams: Array.isArray(parsed.exams) ? parsed.exams : seed.exams,
      examAttempts: Array.isArray(parsed.examAttempts) ? parsed.examAttempts : seed.examAttempts,
      qaItems: Array.isArray(parsed.qaItems) ? parsed.qaItems : seed.qaItems,
      practiceByUser: parsed.practiceByUser && typeof parsed.practiceByUser === 'object' ? parsed.practiceByUser : seed.practiceByUser,
    };
  } catch {
    const fallback = cloneSeed();
    localStorage.setItem(STORAGE_KEY, JSON.stringify(fallback));
    return fallback;
  }
}

function writeDb(state: AppStateSnapshot): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function toPublicUser(user: User): PublicUser {
  const { password: _removed, ...rest } = user;
  return rest;
}

function makeId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export function normalizeAnswer(val: string): string {
  return val.trim().replace(/\s+/g, ' ').toLowerCase();
}

export const dataService = {
  // ---------------- AUTHENTICATION ----------------
  async getCurrentSessionUser(): Promise<PublicUser | null> {
    const userId = localStorage.getItem(SESSION_KEY);
    if (!userId) return null;
    const db = readDb();
    const found = db.users.find((u) => u.id === userId);
    return found ? toPublicUser(found) : null;
  },

  async login(email: string, password: string): Promise<PublicUser> {
    const cleanEmail = email.trim().toLowerCase();
    const db = readDb();
    const found = db.users.find((u) => u.email.toLowerCase() === cleanEmail);
    if (!found || found.password !== password) {
      throw new Error('Invalid email address or password.');
    }
    localStorage.setItem(SESSION_KEY, found.id);
    return toPublicUser(found);
  },

  async signup(payload: {
    fullName: string;
    email: string;
    phone: string;
    grade: GradeLevel;
    password: string;
  }): Promise<PublicUser> {
    const db = readDb();
    const cleanEmail = payload.email.trim().toLowerCase();
    if (db.users.some((u) => u.email.toLowerCase() === cleanEmail)) {
      throw new Error('An account with this email address already exists.');
    }
    const newUser: User = {
      id: makeId('user'),
      fullName: payload.fullName.trim(),
      email: cleanEmail,
      phone: payload.phone.trim(),
      grade: payload.grade,
      password: payload.password,
      role: 'student',
      createdAt: new Date().toISOString(),
    };
    db.users.push(newUser);
    writeDb(db);
    localStorage.setItem(SESSION_KEY, newUser.id);
    return toPublicUser(newUser);
  },

  async logout(): Promise<void> {
    localStorage.removeItem(SESSION_KEY);
  },

  async updateProfile(
    userId: string,
    updates: { fullName: string; email: string; phone: string; grade: GradeLevel }
  ): Promise<PublicUser> {
    const db = readDb();
    const cleanEmail = updates.email.trim().toLowerCase();
    const duplicate = db.users.find((u) => u.email.toLowerCase() === cleanEmail && u.id !== userId);
    if (duplicate) {
      throw new Error('Another account is already using this email address.');
    }
    const idx = db.users.findIndex((u) => u.id === userId);
    if (idx === -1) throw new Error('Account not found.');
    db.users[idx] = {
      ...db.users[idx],
      fullName: updates.fullName.trim(),
      email: cleanEmail,
      phone: updates.phone.trim(),
      grade: updates.grade,
    };
    writeDb(db);
    return toPublicUser(db.users[idx]);
  },

  async changePassword(userId: string, currentPassword: string, newPassword: string): Promise<void> {
    const db = readDb();
    const idx = db.users.findIndex((u) => u.id === userId);
    if (idx === -1) throw new Error('Account not found.');
    if (db.users[idx].password !== currentPassword) {
      throw new Error('Current password is incorrect.');
    }
    db.users[idx].password = newPassword;
    writeDb(db);
  },

  // ---------------- CURRICULUM: UNITS & LESSONS ----------------
  async getUnits(grade?: GradeLevel): Promise<Unit[]> {
    const db = readDb();
    const list = grade ? db.units.filter((u) => u.grade === grade) : db.units;
    return [...list].sort((a, b) => a.order - b.order);
  },

  async saveUnit(unit: Omit<Unit, 'id'> & { id?: string }): Promise<Unit> {
    const db = readDb();
    if (unit.id) {
      const idx = db.units.findIndex((u) => u.id === unit.id);
      if (idx === -1) throw new Error('Unit not found.');
      db.units[idx] = { ...unit, id: unit.id };
      writeDb(db);
      return db.units[idx];
    }
    const created: Unit = { ...unit, id: makeId('unit') };
    db.units.push(created);
    writeDb(db);
    return created;
  },

  async deleteUnit(unitId: string): Promise<void> {
    const db = readDb();
    db.units = db.units.filter((u) => u.id !== unitId);
    const removedLessonIds = new Set(db.lessons.filter((l) => l.unitId === unitId).map((l) => l.id));
    db.lessons = db.lessons.filter((l) => l.unitId !== unitId);
    db.questions = db.questions.filter((q) => q.unitId !== unitId && !removedLessonIds.has(q.lessonId));
    writeDb(db);
  },

  async getLessons(unitId?: string): Promise<Lesson[]> {
    const db = readDb();
    const list = unitId ? db.lessons.filter((l) => l.unitId === unitId) : db.lessons;
    return [...list].sort((a, b) => a.order - b.order);
  },

  async saveLesson(lesson: Omit<Lesson, 'id'> & { id?: string }): Promise<Lesson> {
    const db = readDb();
    if (lesson.id) {
      const idx = db.lessons.findIndex((l) => l.id === lesson.id);
      if (idx === -1) throw new Error('Lesson not found.');
      db.lessons[idx] = { ...lesson, id: lesson.id };
      writeDb(db);
      return db.lessons[idx];
    }
    const created: Lesson = { ...lesson, id: makeId('lesson') };
    db.lessons.push(created);
    writeDb(db);
    return created;
  },

  async deleteLesson(lessonId: string): Promise<void> {
    const db = readDb();
    db.lessons = db.lessons.filter((l) => l.id !== lessonId);
    db.questions = db.questions.filter((q) => q.lessonId !== lessonId);
    writeDb(db);
  },

  // ---------------- TEXTBOOK QUESTIONS ----------------
  async getQuestions(filters?: { grade?: GradeLevel; unitId?: string; lessonId?: string }): Promise<Question[]> {
    const db = readDb();
    return db.questions.filter((q) => {
      if (filters?.grade && q.grade !== filters.grade) return false;
      if (filters?.unitId && q.unitId !== filters.unitId) return false;
      if (filters?.lessonId && q.lessonId !== filters.lessonId) return false;
      return true;
    });
  },

  async saveQuestion(question: Omit<Question, 'id'> & { id?: string }): Promise<Question> {
    const db = readDb();
    if (question.id) {
      const idx = db.questions.findIndex((q) => q.id === question.id);
      if (idx === -1) throw new Error('Question not found.');
      db.questions[idx] = { ...question, id: question.id };
      writeDb(db);
      return db.questions[idx];
    }
    const created: Question = { ...question, id: makeId('q') };
    db.questions.push(created);
    writeDb(db);
    return created;
  },

  async deleteQuestion(questionId: string): Promise<void> {
    const db = readDb();
    db.questions = db.questions.filter((q) => q.id !== questionId);
    writeDb(db);
  },

  async importQuestionsFromCSV(
    rows: Array<{
      grade: GradeLevel;
      unitId: string;
      lessonId: string;
      type: QuestionType;
      prompt: string;
      errorTarget?: string;
      options?: string[];
      correctAnswer: string;
      explanation: string;
    }>
  ): Promise<number> {
    const db = readDb();
    const created: Question[] = rows.map((row) => ({
      ...row,
      id: makeId('q'),
    }));
    db.questions.push(...created);
    writeDb(db);
    return created.length;
  },

  // ---------------- PRACTICE PROGRESS & BOOKMARKS ----------------
  async getPracticeProgress(userId: string): Promise<PracticeProgress> {
    const db = readDb();
    return (
      db.practiceByUser[userId] || {
        answered: {},
        bookmarks: [],
        qaBookmarks: [],
      }
    );
  },

  async recordPracticeAnswer(userId: string, questionId: string, userAnswer: string, isCorrect: boolean): Promise<PracticeProgress> {
    const db = readDb();
    const existing = db.practiceByUser[userId] || { answered: {}, bookmarks: [], qaBookmarks: [] };
    existing.answered[questionId] = {
      isCorrect,
      userAnswer,
      answeredAt: new Date().toISOString(),
    };
    db.practiceByUser[userId] = existing;
    writeDb(db);
    return existing;
  },

  async toggleBookmark(userId: string, questionId: string): Promise<PracticeProgress> {
    const db = readDb();
    const existing = db.practiceByUser[userId] || { answered: {}, bookmarks: [], qaBookmarks: [] };
    if (existing.bookmarks.includes(questionId)) {
      existing.bookmarks = existing.bookmarks.filter((id) => id !== questionId);
    } else {
      existing.bookmarks = [...existing.bookmarks, questionId];
    }
    db.practiceByUser[userId] = existing;
    writeDb(db);
    return existing;
  },

  async toggleQABookmark(userId: string, qaId: string): Promise<PracticeProgress> {
    const db = readDb();
    const existing = db.practiceByUser[userId] || { answered: {}, bookmarks: [], qaBookmarks: [] };
    if (existing.qaBookmarks.includes(qaId)) {
      existing.qaBookmarks = existing.qaBookmarks.filter((id) => id !== qaId);
    } else {
      existing.qaBookmarks = [...existing.qaBookmarks, qaId];
    }
    db.practiceByUser[userId] = existing;
    writeDb(db);
    return existing;
  },

  // ---------------- EXAMS & ATTEMPTS ----------------
  async getExams(type?: 'weekly' | 'monthly'): Promise<Exam[]> {
    const db = readDb();
    const list = type ? db.exams.filter((e) => e.type === type) : db.exams;
    return [...list].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  },

  async getExamById(examId: string): Promise<Exam | null> {
    const db = readDb();
    return db.exams.find((e) => e.id === examId) || null;
  },

  async saveExam(exam: Omit<Exam, 'id' | 'createdAt'> & { id?: string; createdAt?: string }): Promise<Exam> {
    const db = readDb();
    const normalizedQuestions: ExamQuestion[] = exam.questions.map((q) => ({
      ...q,
      id: q.id || makeId('eq'),
    }));
    if (exam.id) {
      const idx = db.exams.findIndex((e) => e.id === exam.id);
      if (idx === -1) throw new Error('Exam not found.');
      db.exams[idx] = {
        ...db.exams[idx],
        ...exam,
        id: exam.id,
        questions: normalizedQuestions,
      };
      writeDb(db);
      return db.exams[idx];
    }
    const created: Exam = {
      ...exam,
      id: makeId('exam'),
      questions: normalizedQuestions,
      createdAt: new Date().toISOString(),
    };
    db.exams.push(created);
    writeDb(db);
    return created;
  },

  async deleteExam(examId: string): Promise<void> {
    const db = readDb();
    db.exams = db.exams.filter((e) => e.id !== examId);
    writeDb(db);
  },

  async submitExamAttempt(payload: {
    userId: string;
    exam: Exam;
    answers: Record<string, string>;
    timeTakenSeconds: number;
  }): Promise<ExamAttempt> {
    const db = readDb();
    let score = 0;
    for (const q of payload.exam.questions) {
      const given = payload.answers[q.id] || '';
      if (normalizeAnswer(given) === normalizeAnswer(q.correctAnswer)) {
        score += 1;
      }
    }
    const total = payload.exam.questions.length;
    const percentage = total > 0 ? Math.round((score / total) * 100) : 0;
    const attempt: ExamAttempt = {
      id: makeId('att'),
      userId: payload.userId,
      examId: payload.exam.id,
      examTitle: payload.exam.title,
      examType: payload.exam.type,
      grade: payload.exam.grade,
      score,
      totalQuestions: total,
      percentage,
      timeTakenSeconds: payload.timeTakenSeconds,
      answers: payload.answers,
      submittedAt: new Date().toISOString(),
    };
    db.examAttempts.push(attempt);
    writeDb(db);
    return attempt;
  },

  async getExamAttemptsByUser(userId: string): Promise<ExamAttempt[]> {
    const db = readDb();
    return db.examAttempts
      .filter((a) => a.userId === userId)
      .sort((a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime());
  },

  async getExamAttemptById(attemptId: string): Promise<ExamAttempt | null> {
    const db = readDb();
    return db.examAttempts.find((a) => a.id === attemptId) || null;
  },

  // ---------------- THIS YEAR'S Q&A ----------------
  async getQAItems(grade?: GradeLevel): Promise<QAItem[]> {
    const db = readDb();
    const list = grade ? db.qaItems.filter((item) => item.grade === grade) : db.qaItems;
    return [...list].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  },

  async saveQAItem(item: Omit<QAItem, 'id' | 'createdAt'> & { id?: string; createdAt?: string }): Promise<QAItem> {
    const db = readDb();
    if (item.id) {
      const idx = db.qaItems.findIndex((q) => q.id === item.id);
      if (idx === -1) throw new Error('Q&A item not found.');
      db.qaItems[idx] = { ...db.qaItems[idx], ...item, id: item.id };
      writeDb(db);
      return db.qaItems[idx];
    }
    const created: QAItem = {
      ...item,
      id: makeId('qa'),
      createdAt: new Date().toISOString(),
    };
    db.qaItems.push(created);
    writeDb(db);
    return created;
  },

  async deleteQAItem(qaId: string): Promise<void> {
    const db = readDb();
    db.qaItems = db.qaItems.filter((q) => q.id !== qaId);
    writeDb(db);
  },

  // ---------------- ADMIN ANALYTICS ----------------
  async getStudentsWithScores(): Promise<
    Array<{
      student: PublicUser;
      attempts: ExamAttempt[];
      averagePercentage: number;
      practiceCount: number;
      practiceAccuracy: number;
    }>
  > {
    const db = readDb();
    const students = db.users.filter((u) => u.role === 'student').map(toPublicUser);
    return students.map((student) => {
      const attempts = db.examAttempts
        .filter((a) => a.userId === student.id)
        .sort((a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime());
      const averagePercentage =
        attempts.length > 0
          ? Math.round(attempts.reduce((sum, a) => sum + a.percentage, 0) / attempts.length)
          : 0;
      const practice = db.practiceByUser[student.id];
      const entries = practice ? Object.values(practice.answered) : [];
      const practiceCount = entries.length;
      const practiceAccuracy =
        practiceCount > 0 ? Math.round((entries.filter((e) => e.isCorrect).length / practiceCount) * 100) : 0;
      return {
        student,
        attempts,
        averagePercentage,
        practiceCount,
        practiceAccuracy,
      };
    });
  },
};
