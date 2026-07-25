import { useState } from 'react';
import { useUser } from '@clerk/clerk-react';
import { Cake } from 'lucide-react';
import { storage } from '../lib/storage';

// Only ever meant for one specific new account (a birthday gift) — shows
// once, right after that account is first created, then never again.
const NEW_ACCOUNT_WINDOW_MS = 3 * 24 * 60 * 60 * 1000;
// Self-expiring: after this, the banner never shows for anyone, even a
// brand-new account — no manual cleanup needed once the birthday's passed.
const FEATURE_CUTOFF = new Date('2026-07-26T00:00:00');

export function BirthdayBanner() {
  const { user } = useUser();
  const [dismissed, setDismissed] = useState(() => storage.read(storage.keys.birthdayBannerDismissed, false));

  const isNewAccount = !!user?.createdAt && Date.now() - user.createdAt.getTime() < NEW_ACCOUNT_WINDOW_MS;
  if (dismissed || !isNewAccount || Date.now() >= FEATURE_CUTOFF.getTime()) return null;

  const dismiss = () => {
    storage.write(storage.keys.birthdayBannerDismissed, true);
    setDismissed(true);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-deep-950/90 p-6 backdrop-blur-sm">
      <div className="w-full max-w-sm space-y-5 rounded-2xl border border-deep-700 bg-deep-900 p-6 text-center shadow-xl shadow-black/40">
        <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-gradient-to-br from-teal-300 to-teal-400 text-deep-950">
          <Cake size={28} strokeWidth={2} />
        </span>
        <div className="space-y-1.5">
          <h2 className="font-display text-2xl text-sand-200">Happy Birthday!</h2>
          <p className="text-sm text-sand-200/70">I love you - Harper</p>
        </div>
        <button
          onClick={dismiss}
          className="w-full rounded-lg bg-teal-400 py-2.5 text-sm font-medium text-deep-950"
        >
          Let's go fishing
        </button>
      </div>
    </div>
  );
}
