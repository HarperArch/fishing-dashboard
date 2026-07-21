import { NavLink, Outlet } from 'react-router-dom';
import { Waves, MapPin, MessageCircleQuestion, BookMarked, Backpack } from 'lucide-react';

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: Waves, end: true },
  { to: '/spots', label: 'Spots', icon: MapPin },
  { to: '/regulations', label: 'Regs', icon: MessageCircleQuestion },
  { to: '/log', label: 'Log', icon: BookMarked },
  { to: '/gear', label: 'Gear', icon: Backpack },
];

export function Layout() {
  return (
    <div className="flex min-h-svh flex-col">
      <header className="sticky top-0 z-20 border-b border-deep-800 bg-deep-950/90 backdrop-blur px-4 py-3">
        <h1 className="font-display text-lg tracking-wide text-sand-200">
          🎣 Shel's Fishing Dashboard
        </h1>
      </header>

      <main className="flex-1 px-4 pb-24 pt-4 max-w-2xl w-full mx-auto">
        <Outlet />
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
