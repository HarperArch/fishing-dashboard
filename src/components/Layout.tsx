import { NavLink, Outlet, Link, useLocation } from 'react-router-dom';
import { UserButton } from '@clerk/clerk-react';
import { Backpack, House, MapPin, MessageCircle, Camera, Scale, HelpCircle, Fish, Newspaper } from 'lucide-react';
import { useAppState } from '../context/AppState';
import { Button } from './ui';

const NAV_ITEMS = [
  { to: '/', label: 'Home', icon: House, end: true },
  { to: '/spots', label: 'Spots', icon: MapPin },
  { to: '/gear', label: 'Gear', icon: Backpack },
  { to: '/log', label: 'Log', icon: Camera, raised: true },
  { to: '/reports', label: 'Reports', icon: Newspaper },
  { to: '/regulations', label: 'Regs', icon: Scale },
  { to: '/chat', label: 'Chat', icon: MessageCircle },
];

export function Layout() {
  const { loading, loadError, activeSpot } = useAppState();
  const { pathname } = useLocation();
  // Home's photo hero runs up behind the header, so the header floats over it
  // there. Every other page keeps the solid sticky bar.
  const overHero = pathname === '/' && !loading && !loadError && !!activeSpot;

  return (
    <div className="flex min-h-svh flex-col">
      <header
        className={`top-0 z-20 flex items-center justify-between px-4 pb-2 pt-[calc(env(safe-area-inset-top)+0.5rem)] ${
          overHero ? 'absolute inset-x-0 mx-auto w-full max-w-2xl' : 'sticky bg-deep-950/90 backdrop-blur'
        }`}
      >
        <Link to="/" className="flex min-h-11 items-center gap-2.5">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-mint text-deep-950">
            <Fish size={18} strokeWidth={2.25} />
          </span>
          <span className="text-base font-bold text-ink">Reel-ality Check</span>
        </Link>
        <div className="flex items-center gap-1">
          <Link to="/help" aria-label="Help" className="grid h-11 w-11 place-items-center text-ink">
            <HelpCircle size={20} />
          </Link>
          <UserButton />
        </div>
      </header>

      <main className="flex-1 px-4 pb-[calc(6rem+env(safe-area-inset-bottom))] pt-4 max-w-2xl w-full mx-auto">
        {loading ? (
          <p className="py-12 text-center text-sm text-ink-muted">Loading your data…</p>
        ) : loadError ? (
          <div className="text-center py-12 space-y-3">
            <p className="text-sm text-coral">{loadError}</p>
            <Button onClick={() => window.location.reload()}>Reload</Button>
          </div>
        ) : (
          <Outlet />
        )}
      </main>

      <nav className="fixed inset-x-0 bottom-0 z-20 bg-deep-900/95 pb-[env(safe-area-inset-bottom)] backdrop-blur">
        <div className="mx-auto flex max-w-2xl px-1">
          {NAV_ITEMS.map(({ to, label, icon: Icon, end, raised }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `flex min-h-14 min-w-0 flex-1 flex-col items-center justify-end gap-1 py-2 text-[11px] font-medium ${
                  isActive ? 'text-accent' : 'text-ink-muted'
                }`
              }
            >
              {raised ? (
                <span className="-mt-7 grid h-14 w-14 place-items-center rounded-full bg-accent text-deep-950 ring-4 ring-deep-900">
                  <Icon size={24} />
                </span>
              ) : (
                <Icon size={20} />
              )}
              <span>{label}</span>
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  );
}
