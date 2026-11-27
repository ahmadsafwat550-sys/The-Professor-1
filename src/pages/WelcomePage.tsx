import React, { useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { ArrowRight, BookOpen, CheckCircle2, ClipboardCheck, HelpCircle, Phone } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { ContactDrawer } from '../components/ContactPanel';
import { ProfessorLogo } from '../components/ProfessorLogo';

const HERO_IMAGE = '/src/assets/images/welcome_study_hero_1795804100474.jpg';

export function WelcomePage() {
  const { user, isLoading } = useAuth();
  const [showSplash, setShowSplash] = useState(() => {
    if (typeof window === 'undefined') return false;
    const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return false;
    return !sessionStorage.getItem('professor_splash_seen');
  });
  const [contactOpen, setContactOpen] = useState(false);
  const [heroImgError, setHeroImgError] = useState(false);

  useEffect(() => {
    if (!showSplash) return;
    const timer = window.setTimeout(() => {
      sessionStorage.setItem('professor_splash_seen', '1');
      setShowSplash(false);
    }, 950);
    return () => window.clearTimeout(timer);
  }, [showSplash]);

  if (!isLoading && user) {
    return <Navigate to="/dashboard" replace />;
  }

  return (
    <div className="min-h-screen bg-[#101827] text-white">
      {/* Brief Brand Splash Overlay */}
      {showSplash && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#101827] px-6 text-center">
          <div className="flex flex-col items-center">
            <ProfessorLogo size={84} />
            <h1 className="mt-5 font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
              The Professor
            </h1>
            <p className="mt-2 text-sm font-medium tracking-wide text-[#D4AF37]">
              English Language Mastery · Thanaweya Amma &amp; Baccalaureate
            </p>
            <button
              type="button"
              onClick={() => {
                sessionStorage.setItem('professor_splash_seen', '1');
                setShowSplash(false);
              }}
              className="mt-8 inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#D4AF37]/40 px-5 py-2 text-xs font-semibold text-[#D4AF37] transition-colors hover:bg-[#D4AF37]/10"
            >
              Enter Platform
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Top Bar Contract: 3 zones separated by gap-8 */}
      <header className="mx-auto flex max-w-7xl items-center justify-between gap-8 border-b border-white/10 px-4 py-4 sm:px-6 lg:px-8">
        <Link to="/" className="flex items-center gap-3 whitespace-nowrap shrink-0">
          <ProfessorLogo size={36} className="shrink-0" />
          <span className="font-display text-xl font-bold tracking-tight text-white whitespace-nowrap shrink-0">
            The Professor
          </span>
        </Link>

        <nav className="hidden items-center gap-7 text-sm font-medium text-slate-300 md:flex">
          <a href="#curriculum" className="transition-colors hover:text-[#D4AF37] whitespace-nowrap shrink-0">
            Curriculum
          </a>
          <a href="#tracks" className="transition-colors hover:text-[#D4AF37] whitespace-nowrap shrink-0">
            Study Tracks
          </a>
          <button
            type="button"
            onClick={() => setContactOpen(true)}
            className="transition-colors hover:text-[#D4AF37] whitespace-nowrap shrink-0"
          >
            Contact Teacher
          </button>
          <Link to="/login" className="transition-colors hover:text-[#D4AF37] whitespace-nowrap shrink-0">
            Sign In
          </Link>
        </nav>

        <div className="flex items-center gap-3 shrink-0">
          <Link
            to="/signup"
            className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-[#D4AF37] px-5 py-2 text-sm font-semibold text-[#101827] transition-colors hover:bg-[#C19B26] whitespace-nowrap shrink-0"
          >
            Get Started
          </Link>
        </div>
      </header>

      {/* Hero Split */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
        <div className="grid grid-cols-1 items-stretch gap-10 lg:grid-cols-12">
          <div className="flex flex-col justify-center lg:col-span-6">
            <p className="text-sm font-semibold tracking-wide text-[#D4AF37]">
              Mr. Safwat Mohamed Qutb · Senior English Educator
            </p>
            <h1 className="mt-3 font-display text-4xl font-bold leading-tight text-white sm:text-5xl [text-wrap:balance]">
              Command English with clarity and exam precision.
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-300">
              Built exclusively for Egyptian 2nd Secondary, 3rd Secondary (Thanaweya Amma), and Baccalaureate students. Practise textbook drills, sit timed weekly and monthly exams, and review model answers in one structured studio.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <Link
                to="/signup"
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[#D4AF37] px-6 py-3 text-sm font-bold text-[#101827] transition-colors hover:bg-[#C19B26] whitespace-nowrap"
              >
                Create Student Account
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/login"
                className="inline-flex min-h-[48px] items-center justify-center rounded-xl border border-white/20 bg-white/5 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-white/10 whitespace-nowrap"
              >
                Sign In
              </Link>
              <button
                type="button"
                onClick={() => setContactOpen(true)}
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-[#D4AF37]/40 px-5 py-3 text-sm font-semibold text-[#D4AF37] transition-colors hover:bg-[#D4AF37]/10 whitespace-nowrap"
              >
                <Phone className="h-4 w-4" />
                Contact Mr. Safwat
              </button>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="relative h-full min-h-[280px] overflow-hidden rounded-2xl border border-[#D4AF37]/30 bg-[#1a2438] shadow-2xl">
              {!heroImgError ? (
                <img
                  src={HERO_IMAGE}
                  alt="Open English literature book and gold fountain pen on a midnight navy study desk"
                  referrerPolicy="no-referrer"
                  onError={() => setHeroImgError(true)}
                  className="h-full w-full object-cover lg:min-h-[380px]"
                />
              ) : (
                <div className="flex h-full min-h-[320px] flex-col items-center justify-center bg-gradient-to-br from-[#101827] via-[#1a2438] to-[#101827] p-8 text-center">
                  <ProfessorLogo size={76} />
                  <p className="mt-4 font-display text-2xl font-bold text-white">The Professor</p>
                  <p className="mt-1 text-sm text-[#D4AF37]">English Curriculum Studio</p>
                </div>
              )}
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#101827]/80 via-transparent to-transparent" />
              <div className="absolute bottom-4 left-4 right-4 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-200">
                <span className="font-semibold text-white">Thanaweya Amma &amp; Baccalaureate</span>
                <span className="text-[#D4AF37]">Grammar · Vocabulary · Great Expectations</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Curriculum Highlights (Light White Card Band) */}
      <section id="curriculum" className="bg-slate-50 py-14 text-[#101827]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <h2 className="font-display text-2xl font-bold text-[#101827] sm:text-3xl">
              Structured English Preparation
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600 sm:text-base">
              Every module mirrors the Egyptian Ministry of Education examination blueprint, pairing immediate feedback with clear explanations.
            </p>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-3">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#101827] text-[#D4AF37]">
                <BookOpen className="h-5 w-5" />
              </div>
              <h3 className="mt-4 font-display text-lg font-bold text-[#101827]">Textbook Questions</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Browse unit by unit and lesson by lesson across MCQ, True/False, Sentence Completion, and Error Correction drills with instant explanations.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#101827] text-[#D4AF37]">
                <ClipboardCheck className="h-5 w-5" />
              </div>
              <h3 className="mt-4 font-display text-lg font-bold text-[#101827]">Timed Weekly &amp; Monthly Exams</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Simulate real test pressure with live countdown timers, a visual question navigator, instant grading, and full answer review.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#101827] text-[#D4AF37]">
                <HelpCircle className="h-5 w-5" />
              </div>
              <h3 className="mt-4 font-display text-lg font-bold text-[#101827]">This Year&apos;s Q&amp;A</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Curated high-yield grammar rules, Great Expectations critical responses, and academic essay tips with model answers.
              </p>
            </div>
          </div>

          <div id="tracks" className="mt-10 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
            <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
              {[
                {
                  grade: '2nd Secondary',
                  detail: 'Core grammar foundations, modals, vocabulary collocations, and comprehension practice.',
                },
                {
                  grade: '3rd Secondary',
                  detail: 'Complete Thanaweya Amma units, Great Expectations analysis, and full mock assessments.',
                },
                {
                  grade: 'Baccalaureate',
                  detail: 'Advanced syntax, inversion, formal discourse markers, and academic writing mastery.',
                },
              ].map((track) => (
                <div key={track.grade} className="flex items-start gap-3">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#D4AF37]" />
                  <div>
                    <h4 className="font-semibold text-[#101827]">{track.grade}</h4>
                    <p className="mt-1 text-sm text-slate-600">{track.detail}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <footer className="border-t border-white/10 bg-[#101827] px-4 py-6 text-center text-xs text-slate-400">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 sm:flex-row">
          <span>The Professor · Supervised by Mr. Safwat Mohamed Qutb</span>
          <button
            type="button"
            onClick={() => setContactOpen(true)}
            className="font-semibold text-[#D4AF37] hover:underline"
          >
            0114 280 7919 · 0122 917 4386
          </button>
        </div>
      </footer>

      <ContactDrawer isOpen={contactOpen} onClose={() => setContactOpen(false)} />
    </div>
  );
}
