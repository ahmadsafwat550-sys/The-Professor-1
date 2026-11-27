import React, { useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  BookOpen,
  CalendarClock,
  ClipboardCheck,
  HelpCircle,
  Home,
  LogOut,
  Phone,
  ShieldCheck,
  User,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { ContactDrawer, ContactSidebarCard } from './ContactPanel';
import { ProfessorLogo } from './ProfessorLogo';

interface AppShellProps {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}

export function AppShell({ title, subtitle, children }: AppShellProps) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [contactOpen, setContactOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const navItems = [
    { to: '/dashboard', label: 'Home', icon: Home },
    { to: '/questions', label: 'Textbook Qs', icon: BookOpen },
    { to: '/exams/weekly', label: 'Weekly Exams', icon: CalendarClock },
    { to: '/exams/monthly', label: 'Monthly Exams', icon: ClipboardCheck },
    { to: '/qa', label: "This Year's Q&A", icon: HelpCircle },
    { to: '/results', label: 'My Results', icon: BarChart3 },
    { to: '/profile', label: 'Profile', icon: User },
  ];

  const mobileTabs = [
    { to: '/dashboard', label: 'Home', icon: Home, matchPrefixes: ['/dashboard'] },
    { to: '/questions', label: 'Textbook', icon: BookOpen, matchPrefixes: ['/questions'] },
    { to: '/exams/weekly', label: 'Exams', icon: ClipboardCheck, matchPrefixes: ['/exams', '/exam/'] },
    { to: '/qa', label: 'Q&A', icon: HelpCircle, matchPrefixes: ['/qa'] },
    { to: '/results', label: 'Results', icon: BarChart3, matchPrefixes: ['/results'] },
  ];

  return (
    <div className="min-h-screen bg-slate-50 text-[#101827]">
      {/* Desktop Left Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col bg-[#101827] text-white lg:flex">
        <div className="flex items-center gap-3 border-b border-white/10 px-5 py-5">
          <Link to="/dashboard" className="flex items-center gap-3 min-w-0">
            <ProfessorLogo size={38} className="shrink-0" />
            <span className="font-display text-xl font-bold tracking-tight text-white whitespace-nowrap">
              The Professor
            </span>
          </Link>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-5" aria-label="Main navigation">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `flex min-h-[44px] items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
                    isActive
                      ? 'bg-[#D4AF37] text-[#101827] font-semibold'
                      : 'text-slate-300 hover:bg-white/10 hover:text-white'
                  }`
                }
              >
                <Icon className="h-4.5 w-4.5 shrink-0" />
                <span className="truncate">{item.label}</span>
              </NavLink>
            );
          })}

          {user?.role === 'admin' && (
            <div className="pt-3 mt-3 border-t border-white/10">
              <NavLink
                to="/admin"
                className={({ isActive }) =>
                  `flex min-h-[44px] items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
                    isActive
                      ? 'bg-[#D4AF37] text-[#101827] font-semibold'
                      : 'text-[#D4AF37] hover:bg-[#D4AF37]/15'
                  }`
                }
              >
                <ShieldCheck className="h-4.5 w-4.5 shrink-0" />
                <span className="truncate">Admin Dashboard</span>
              </NavLink>
            </div>
          )}
        </nav>

        <div className="border-t border-white/10 p-4 space-y-3">
          {user && (
            <div className="px-2">
              <p className="truncate text-sm font-semibold text-white">{user.fullName}</p>
              <p className="truncate text-xs text-slate-400">
                {user.role === 'admin' ? 'Administrator' : user.grade}
              </p>
            </div>
          )}
          <button
            type="button"
            onClick={handleLogout}
            className="flex min-h-[44px] w-full items-center gap-3 rounded-xl px-3.5 py-2 text-sm font-medium text-slate-300 transition-colors hover:bg-white/10 hover:text-white"
          >
            <LogOut className="h-4.5 w-4.5 shrink-0" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Mobile Compact Sticky Top Bar (56px) */}
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 bg-[#101827] px-4 text-white shadow-sm lg:hidden">
        <Link to="/dashboard" className="flex items-center gap-2.5 min-w-0">
          <ProfessorLogo size={30} className="shrink-0" />
          <span className="truncate font-display text-base font-bold text-white">{title}</span>
        </Link>

        <div className="flex items-center gap-1.5 shrink-0">
          {user?.role === 'admin' && (
            <Link
              to="/admin"
              aria-label="Admin Dashboard"
              className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-[#D4AF37] hover:bg-white/10"
            >
              <ShieldCheck className="h-5 w-5" />
            </Link>
          )}
          <button
            type="button"
            onClick={() => setContactOpen(true)}
            aria-label="Contact Mr. Safwat Mohamed Qutb"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-[#D4AF37] hover:bg-white/10"
          >
            <Phone className="h-5 w-5" />
          </button>
          <Link
            to="/profile"
            aria-label="Profile"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-slate-200 hover:bg-white/10"
          >
            <User className="h-5 w-5" />
          </Link>
        </div>
      </header>

      {/* Main Content + Desktop Right Contact Sidebar */}
      <div className="lg:pl-64">
        <div className="mx-auto max-w-[1320px] px-4 py-6 pb-24 sm:px-6 lg:px-8 lg:py-8 lg:pb-10">
          {/* Desktop Page Header */}
          <div className="mb-6 hidden items-center justify-between gap-6 border-b border-slate-200 pb-5 lg:flex">
            <div className="min-w-0">
              <h1 className="font-display text-2xl font-bold text-[#101827] sm:text-3xl">{title}</h1>
              {subtitle && <p className="mt-1 text-sm text-slate-600">{subtitle}</p>}
            </div>

            <div className="flex items-center gap-3 shrink-0 xl:hidden">
              <button
                type="button"
                onClick={() => setContactOpen(true)}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#101827] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#1a2438] whitespace-nowrap"
              >
                <Phone className="h-4 w-4 text-[#D4AF37]" />
                Contact Mr. Safwat
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-8 xl:grid-cols-[minmax(0,1fr)_320px] xl:items-start">
            <main className="min-w-0">{children}</main>

            {/* Fixed/Sticky Contact Card on Desktop XL */}
            <div className="hidden xl:block xl:sticky xl:top-8">
              <ContactSidebarCard />
            </div>
          </div>
        </div>
      </div>

      {/* Mobile Fixed Bottom Navigation Bar (60px) */}
      <nav
        aria-label="Mobile bottom navigation"
        className="fixed bottom-0 left-0 right-0 z-30 border-t border-slate-200 bg-white/95 backdrop-blur-md pb-safe lg:hidden"
      >
        <div className="grid h-[60px] grid-cols-5 items-center">
          {mobileTabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = tab.matchPrefixes.some((p) => location.pathname.startsWith(p));
            return (
              <Link
                key={tab.to}
                to={tab.to}
                className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${
                  isActive ? 'text-[#101827] font-semibold' : 'text-slate-500 hover:text-[#101827]'
                }`}
              >
                <Icon className={`h-5 w-5 ${isActive ? 'text-[#D4AF37]' : 'text-slate-500'}`} />
                <span className="truncate">{tab.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>

      {/* Slide-out Contact Drawer */}
      <ContactDrawer isOpen={contactOpen} onClose={() => setContactOpen(false)} />
    </div>
  );
}
