export type GradeLevel = '2nd Secondary' | '3rd Secondary' | 'Baccalaureate';

export type UserRole = 'student' | 'admin';

export interface User {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  grade: GradeLevel;
  password: string;
  role: UserRole;
  createdAt: string;
}

export type PublicUser = Omit<User, 'password'>;

export interface Unit {
  id: string;
  grade: GradeLevel;
  order: number;
  title: string;
  description: string;
}

export interface Lesson {
  id: string;
  unitId: string;
  order: number;
  title: string;
  summary: string;
}

export type QuestionType = 'mcq' | 'true_false' | 'complete' | 'error_correction';

export interface Question {
  id: string;
  grade: GradeLevel;
  unitId: string;
  lessonId: string;
  type: QuestionType;
  prompt: string;
  errorTarget?: string;
  options?: string[];
  correctAnswer: string;
  explanation: string;
}

export type ExamType = 'weekly' | 'monthly';

export interface ExamQuestion {
  id: string;
  type: QuestionType;
  prompt: string;
  errorTarget?: string;
  options?: string[];
  correctAnswer: string;
  explanation: string;
}

export interface Exam {
  id: string;
  title: string;
  type: ExamType;
  grade: GradeLevel;
  durationMinutes: number;
  description: string;
  questions: ExamQuestion[];
  createdAt: string;
}

export interface ExamAttempt {
  id: string;
  userId: string;
  examId: string;
  examTitle: string;
  examType: ExamType;
  grade: GradeLevel;
  score: number;
  totalQuestions: number;
  percentage: number;
  timeTakenSeconds: number;
  answers: Record<string, string>;
  submittedAt: string;
}

export interface PracticeProgress {
  answered: Record<string, { isCorrect: boolean; userAnswer: string; answeredAt: string }>;
  bookmarks: string[];
  qaBookmarks: string[];
}

export interface QAItem {
  id: string;
  grade: GradeLevel;
  category: 'Grammar' | 'Novel: Great Expectations' | 'Vocabulary & Usage' | 'Academic Writing';
  unitTag: string;
  question: string;
  modelAnswer: string;
  createdAt: string;
}

export interface AppStateSnapshot {
  users: User[];
  units: Unit[];
  lessons: Lesson[];
  questions: Question[];
  exams: Exam[];
  examAttempts: ExamAttempt[];
  qaItems: QAItem[];
  practiceByUser: Record<string, PracticeProgress>;
}
