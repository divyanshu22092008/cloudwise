import React, { useState } from 'react';
import { NavLink, Link } from 'react-router-dom';
import {
  Calculator,
  FolderKanban,
  GitCompareArrows,
  BookOpen,
  Menu,
  X,
  Cloud,
  ShieldCheck,
} from 'lucide-react';

const NAV_ITEMS = [
  { to: '/', label: 'Advisor', icon: Calculator, end: true },
  { to: '/scenarios', label: 'Saved Scenarios', icon: FolderKanban },
  { to: '/compare', label: 'Compare', icon: GitCompareArrows },
  { to: '/how-we-decide', label: 'How We Decide', icon: BookOpen },
];

export default function Layout({ children }) {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div className="min-h-screen flex flex-col bg-[#FFFDF4] text-[#1F1F1F]">
      {/* Premium charcoal navigation bar */}
      <header className="sticky top-0 z-40 bg-[#202020] text-white shadow-md no-print">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex h-16 items-center justify-between">
            <Link
              to="/"
              className="flex items-center gap-2.5 group focus:outline-none"
              onClick={() => setMenuOpen(false)}
            >
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FFFDF4] text-[#202020] shadow-sm transition-transform duration-150 group-hover:scale-105">
                <Cloud className="h-5 w-5" strokeWidth={2.5} />
              </div>
              <div className="leading-tight">
                <div className="text-lg font-extrabold tracking-tight text-white">
                  CloudWise
                </div>
                <div className="text-[10px] font-semibold uppercase tracking-widest text-[#FFF4C2]">
                  Cost and Elasticity Advisor
                </div>
              </div>
            </Link>

            {/* Desktop Nav */}
            <nav className="hidden md:flex items-center gap-1.5" aria-label="Main navigation">
              {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={end}
                  className={({ isActive }) =>
                    [
                      'inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-semibold transition-all duration-150',
                      isActive
                        ? 'bg-[#FFFDF4] text-[#202020] shadow-sm ring-2 ring-[#DC2626]/70'
                        : 'text-[#FFF4C2] hover:bg-white/15 hover:text-white',
                    ].join(' ')
                  }
                >
                  <Icon className="h-4 w-4" />
                  <span>{label}</span>
                </NavLink>
              ))}
            </nav>

            {/* Mobile Toggle */}
            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              className="inline-flex md:hidden items-center justify-center rounded-xl p-2 text-white hover:bg-white/15 focus:outline-none focus:ring-2 focus:ring-white/50"
              aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={menuOpen}
            >
              {menuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
          </div>
        </div>

        {/* Red accent divider */}
        <div className="h-[3px] w-full bg-[#DC2626]" />

        {/* Mobile Nav Drawer */}
        {menuOpen && (
          <nav
            className="md:hidden border-t border-white/15 bg-[#111827] px-4 py-3 space-y-1 animate-fade-up"
            aria-label="Mobile navigation"
          >
            {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                onClick={() => setMenuOpen(false)}
                className={({ isActive }) =>
                  [
                    'flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors',
                    isActive
                      ? 'bg-[#FFFDF4] text-[#202020] border-l-4 border-[#DC2626]'
                      : 'text-[#FFF4C2] hover:bg-white/15 hover:text-white',
                  ].join(' ')
                }
              >
                <Icon className="h-4 w-4" />
                <span>{label}</span>
              </NavLink>
            ))}
          </nav>
        )}
      </header>

      {/* Main Content */}
      <main className="flex-1 mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {children}
      </main>

      {/* Footer */}
      <footer className="border-t border-[#E6DFAF] bg-[#FFF4C2]/60 no-print">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#1F1F1F]">
          <div className="flex items-center gap-2 font-medium">
            <ShieldCheck className="h-4 w-4 text-[#202020] shrink-0" />
            <span>
              CloudWise uses the fictional ABES Cloud rate card. All costs are simulated and nothing is really charged.
            </span>
          </div>
          <div className="flex items-center gap-4 font-semibold text-[#202020]">
            <Link to="/how-we-decide" className="hover:text-[#DC2626] transition-colors">
              Rules and Rate Card
            </Link>
            <Link to="/scenarios" className="hover:text-[#DC2626] transition-colors">
              Saved Scenarios
            </Link>
            <Link to="/compare" className="hover:text-[#DC2626] transition-colors">
              Compare
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
