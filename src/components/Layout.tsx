import { NavLink, Outlet, Link } from 'react-router-dom';
import { UserButton } from '@clerk/clerk-react';
import { Waves, MapPin, MessageCircle, BookMarked, Backpack, Scale, HelpCircle, Fish } from 'lucide-react';
import { useAppState } from '../context/AppState';
import { BirthdayBanner } from './BirthdayBanner';

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: Waves, end: true },
  { to: '/spots', label: 'Spots', icon: MapPin },
  { to: '/chat', label: 'Chat', icon: MessageCircle },
  { to: '/log', label: 'Log', icon: BookMarked },
  { to: '/gear', label: 'Gear', icon: Backpack },
  { to: '/regulations', label: 'Regs', icon: Scale },
];

export function Layout() {
  const { loading, loadError } = useAppState();

  return (
    <div className="flex min-h-svh flex-col">
      <BirthdayBanner />
      <header className="sticky top-0 z-20 flex items-center justify-between border-b border-deep-800 bg-deep-950/90 backdrop-blur px-4 pb-3 pt-[calc(env(safe-area-inset-top)+0.75rem)]">
        <Link to="/" className="flex items-center gap-2.5">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-gradient-to-br from-teal-300 to-teal-400 text-deep-950 shadow-[0_2px_14px_-2px_rgba(47,182,168,0.55)]">
            <Fish size={18} strokeWidth={2.25} />
          </span>
          <h1 className="font-display text-lg tracking-wide bg-gradient-to-r from-sand-200 to-teal-300 bg-clip-text text-transparent">
            Reel-ality Check
          </h1>
        </Link>
        <div className="flex items-center gap-3">
          <Link to="/help" aria-label="Help" className="text-sand-200/50 hover:text-sand-200/80">
            <HelpCircle size={20} />
          </Link>
          <UserButton />
        </div>
      </header>

      <main className="flex-1 px-4 pb-24 pt-4 max-w-2xl w-full mx-auto">
        {loading ? (
          <p className="text-center text-sm text-sand-200/50 py-12">Loading your data…</p>
        ) : loadError ? (
          <div className="text-center py-12 space-y-3">
            <p className="text-sm text-sun-400">{loadError}</p>
            <button
              onClick={() => window.location.reload()}
              className="rounded-lg border border-deep-700 px-4 py-2 text-sm text-sand-200/70"
            >
              Reload
            </button>
          </div>
        ) : (
          <Outlet />
        )}
      </main>

      <nav className="fixed bottom-0 left-0 right-0 z-20 border-t border-deep-800 bg-deep-900/95 backdrop-blur pb-[env(safe-area-inset-bottom)]">
        <div className="mx-auto flex max-w-2xl justify-between px-2">
          {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `flex flex-1 flex-col items-center gap-1 py-2.5 text-xs transition-colors ${
                  isActive ? 'text-teal-300' : 'text-sand-200/50 hover:text-sand-200/80'
                }`
              }
            >
              <Icon size={20} strokeWidth={2} />
              <span>{label}</span>
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  );
}
