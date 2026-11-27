import React from 'react';
import { MessageCircle, Phone, X } from 'lucide-react';

export const TEACHER_CONTACTS = [
  {
    id: 'line-1',
    display: '0114 280 7919',
    tel: '+201142807919',
    wa: '201142807919',
    label: 'Primary Line',
  },
  {
    id: 'line-2',
    display: '0122 917 4386',
    tel: '+201229174386',
    wa: '201229174386',
    label: 'Secondary Line',
  },
];

function ContactListBody() {
  return (
    <div className="space-y-4">
      <p className="text-sm leading-relaxed text-slate-600">
        Reach Mr. Safwat Mohamed Qutb directly for lesson inquiries, exam schedules, and academic guidance.
      </p>

      <div className="space-y-3">
        {TEACHER_CONTACTS.map((item) => (
          <div
            key={item.id}
            className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 transition-colors hover:border-[#D4AF37]/60"
          >
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#101827] text-[#D4AF37]">
                <Phone className="h-5 w-5 text-[#D4AF37]" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-medium text-slate-500">{item.label}</p>
                <p className="font-mono text-base font-semibold tracking-tight text-[#101827] tabular-nums">
                  {item.display}
                </p>
              </div>
            </div>

            <div className="mt-3 grid grid-cols-2 gap-2.5">
              <a
                href={`tel:${item.tel}`}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-[#101827] px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#1a2438] whitespace-nowrap"
              >
                <Phone className="h-4 w-4 text-[#D4AF37]" />
                Call
              </a>
              <a
                href={`https://wa.me/${item.wa}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-[#D4AF37] px-3 py-2 text-xs font-semibold text-[#101827] transition-colors hover:bg-[#C19B26] whitespace-nowrap"
              >
                <MessageCircle className="h-4 w-4 text-[#101827]" />
                WhatsApp
              </a>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function ContactSidebarCard() {
  return (
    <aside
      aria-label="Contact Mr. Safwat Mohamed Qutb"
      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
    >
      <div className="mb-4 flex items-center gap-3 border-b border-slate-100 pb-4">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#101827] text-[#D4AF37]">
          <Phone className="h-5 w-5" />
        </div>
        <div className="min-w-0">
          <h3 className="font-display text-base font-bold leading-snug text-[#101827]">
            Contact Mr. Safwat Mohamed Qutb
          </h3>
          <p className="text-xs text-slate-500">Senior English Instructor</p>
        </div>
      </div>

      <ContactListBody />
    </aside>
  );
}

interface ContactDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

export function ContactDrawer({ isOpen, onClose }: ContactDrawerProps) {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-labelledby="contact-drawer-title"
    >
      <div
        className="fixed inset-0 bg-[#101827]/60 backdrop-blur-xs transition-opacity"
        onClick={onClose}
      />

      <div className="relative z-10 flex h-full w-full max-w-sm flex-col bg-white shadow-2xl">
        <div className="flex items-center justify-between gap-4 bg-[#101827] px-5 py-4 text-white">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#D4AF37]/15 text-[#D4AF37]">
              <Phone className="h-5 w-5 text-[#D4AF37]" />
            </div>
            <h2 id="contact-drawer-title" className="font-display text-base font-bold leading-tight text-white">
              Contact Mr. Safwat Mohamed Qutb
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close contact panel"
            className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-lg text-slate-300 transition-colors hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          <ContactListBody />
        </div>
      </div>
    </div>
  );
}
